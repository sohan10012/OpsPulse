import http from 'node:http';
import https from 'node:https';
import { performance } from 'node:perf_hooks';
import { env } from '../config/env.js';
import { validateAndNormalizeUrl, resolveAndValidateHost } from './ssrf.js';

const MAX_REDIRECTS = 5;

function performSingleRequest(urlString, resolved, timeoutMs, maxBytes) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlString);
    const client = parsed.protocol === 'https:' ? https : http;
    const start = performance.now();

    const options = {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: `${parsed.pathname}${parsed.search}`,
      method: 'GET',
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'OpsPulse-Monitor/1.0',
        Accept: '*/*',
      },
      // Pin socket connection to the exact pre-validated IP to prevent DNS rebinding
      lookup: (_hostname, opts, cb) => {
        if (typeof opts === 'function') {
          return opts(null, resolved.address, resolved.family);
        }
        if (opts && opts.all) {
          return cb(null, [{ address: resolved.address, family: resolved.family }]);
        }
        return cb(null, resolved.address, resolved.family);
      },
    };

    const req = client.request(options, (res) => {
      let bytesRead = 0;
      let abortedForSize = false;

      res.on('data', (chunk) => {
        bytesRead += chunk.length;
        if (bytesRead > maxBytes) {
          abortedForSize = true;
          res.destroy();
          req.destroy();
          const latencyMs = Math.round(performance.now() - start);
          reject(
            Object.assign(new Error(`Response exceeded ${maxBytes} bytes limit`), {
              code: 'RESPONSE_TOO_LARGE',
              latencyMs,
            })
          );
        }
      });

      res.on('end', () => {
        if (abortedForSize) return;
        const latencyMs = Math.round(performance.now() - start);
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          latencyMs,
        });
      });

      res.on('error', (err) => {
        if (abortedForSize) return;
        err.latencyMs = Math.round(performance.now() - start);
        reject(err);
      });
    });

    req.on('timeout', () => {
      req.destroy(Object.assign(new Error('Request timed out'), { code: 'ETIMEDOUT' }));
    });

    req.on('error', (err) => {
      err.latencyMs = Math.round(performance.now() - start);
      reject(err);
    });

    req.end();
  });
}

export async function executeHttpCheck({
  url,
  timeoutMs = 5000,
  expectedStatus = 200,
  maxBytes = env.MONITOR_MAX_RESPONSE_BYTES,
}) {
  let currentUrl = validateAndNormalizeUrl(url);
  let totalLatencyMs = 0;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const parsed = new URL(currentUrl);
    const resolved = await resolveAndValidateHost(parsed.hostname);
    const result = await performSingleRequest(currentUrl, resolved, timeoutMs, maxBytes);
    totalLatencyMs += result.latencyMs;

    const isRedirect =
      result.statusCode >= 300 && result.statusCode < 400 && result.headers.location;

    if (isRedirect) {
      if (hop === MAX_REDIRECTS) {
        return {
          statusCode: result.statusCode,
          latencyMs: totalLatencyMs,
          success: false,
          errorType: 'TOO_MANY_REDIRECTS',
          errorMessage: `Exceeded maximum of ${MAX_REDIRECTS} redirects`,
        };
      }
      const nextUrl = new URL(result.headers.location, currentUrl).toString();
      currentUrl = validateAndNormalizeUrl(nextUrl);
      continue;
    }

    const success = result.statusCode === expectedStatus;
    return {
      statusCode: result.statusCode,
      latencyMs: totalLatencyMs,
      success,
      errorType: success ? null : 'UNEXPECTED_STATUS',
      errorMessage: success
        ? null
        : `Expected HTTP ${expectedStatus}, received ${result.statusCode}`,
    };
  }
}

export async function executeSimulatedCheck({ service }) {
  const behavior = service.simulatedBehavior || 'healthy';
  if (behavior === 'healthy') {
    return {
      statusCode: service.expectedStatus || 200,
      latencyMs: 95,
      success: true,
      errorType: null,
      errorMessage: null,
    };
  }
  if (behavior === 'degraded') {
    return {
      statusCode: service.expectedStatus || 200,
      latencyMs: (service.latencyWarningMs || 1000) + 450,
      success: true,
      errorType: null,
      errorMessage: null,
    };
  }
  return {
    statusCode: 503,
    latencyMs: 320,
    success: false,
    errorType: 'SIMULATED_OUTAGE',
    errorMessage: 'Simulated 503 Service Unavailable',
  };
}
