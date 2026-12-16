import dns from 'node:dns/promises';
import net from 'node:net';
import { AppError } from './errors.js';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
]);

function ipv4ToInt(ip) {
  const parts = ip.split('.').map(Number);
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function inCidr4(ip, base, maskBits) {
  const ipInt = ipv4ToInt(ip);
  const baseInt = ipv4ToInt(base);
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isBlockedIPv4(ip) {
  if (!net.isIPv4(ip)) return true;
  return (
    inCidr4(ip, '0.0.0.0', 8) || // Current network
    inCidr4(ip, '10.0.0.0', 8) || // Private RFC 1918
    inCidr4(ip, '100.64.0.0', 10) || // Shared address space / CGNAT
    inCidr4(ip, '127.0.0.0', 8) || // Loopback
    inCidr4(ip, '169.254.0.0', 16) || // Link-local & cloud metadata
    inCidr4(ip, '172.16.0.0', 12) || // Private RFC 1918
    inCidr4(ip, '192.0.0.0', 24) || // IETF protocol assignments
    inCidr4(ip, '192.0.2.0', 24) || // TEST-NET-1
    inCidr4(ip, '192.168.0.0', 16) || // Private RFC 1918
    inCidr4(ip, '198.18.0.0', 15) || // Benchmarking
    inCidr4(ip, '198.51.100.0', 24) || // TEST-NET-2
    inCidr4(ip, '203.0.113.0', 24) || // TEST-NET-3
    inCidr4(ip, '224.0.0.0', 4) || // Multicast
    inCidr4(ip, '240.0.0.0', 4) // Reserved & broadcast
  );
}

export function isBlockedIPv6(ip) {
  const normalized = ip.toLowerCase().split('%')[0];
  if (!net.isIPv6(normalized)) return true;

  if (normalized === '::' || normalized === '::1') return true;

  // IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (normalized.startsWith('::ffff:')) {
    const rest = normalized.slice(7);
    if (net.isIPv4(rest)) {
      return isBlockedIPv4(rest);
    }
    // Hex form e.g. 7f00:0001
    const hexParts = rest.split(':');
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isBlockedIPv4(ipv4);
      }
    }
    return true;
  }

  // Unique local addresses (fc00::/7 -> fc00..fdff)
  if (/^f[cd][0-9a-f]{2}:/i.test(normalized)) return true;
  // Link-local (fe80::/10 -> fe80..febf)
  if (/^fe[89ab][0-9a-f]:/i.test(normalized)) return true;
  // Deprecated site-local (fec0::/10 -> fec0..feff)
  if (/^fe[cdef][0-9a-f]:/i.test(normalized)) return true;
  // NAT64 well-known prefix (64:ff9b::/96)
  if (normalized.startsWith('64:ff9b:')) return true;
  // Multicast (ff00::/8)
  if (/^ff[0-9a-f]{2}:/i.test(normalized)) return true;

  return false;
}

export function isBlockedIP(ip) {
  const family = net.isIP(ip);
  if (family === 4) return isBlockedIPv4(ip);
  if (family === 6) return isBlockedIPv6(ip);
  return true;
}

export function validateAndNormalizeUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError('Invalid endpoint URL format', 400, 'INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError('Only HTTP and HTTPS protocols are permitted', 400, 'UNSUPPORTED_PROTOCOL');
  }

  if (parsed.username || parsed.password) {
    throw new AppError('Embedded URL credentials are not permitted', 400, 'EMBEDDED_CREDENTIALS');
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) {
    throw new AppError('URL hostname is required', 400, 'INVALID_URL');
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new AppError('Target hostname is blocked by SSRF policy', 400, 'SSRF_BLOCKED');
  }

  if (net.isIP(hostname) && isBlockedIP(hostname)) {
    throw new AppError('Target IP address is blocked by SSRF policy', 400, 'SSRF_BLOCKED');
  }

  return parsed.toString();
}

export async function resolveAndValidateHost(hostname) {
  const cleanHost = hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (net.isIP(cleanHost)) {
    if (isBlockedIP(cleanHost)) {
      throw new AppError('Target IP address is blocked by SSRF policy', 400, 'SSRF_BLOCKED');
    }
    return { address: cleanHost, family: net.isIP(cleanHost) };
  }

  let records;
  try {
    records = await dns.lookup(cleanHost, { all: true, verbatim: true });
  } catch {
    throw new AppError(`DNS resolution failed for ${cleanHost}`, 502, 'DNS_RESOLUTION_FAILED');
  }

  if (!records || records.length === 0) {
    throw new AppError(`No DNS records found for ${cleanHost}`, 502, 'DNS_RESOLUTION_FAILED');
  }

  for (const rec of records) {
    if (isBlockedIP(rec.address)) {
      throw new AppError(
        `Resolved IP ${rec.address} is blocked by SSRF policy`,
        400,
        'SSRF_BLOCKED'
      );
    }
  }

  return { address: records[0].address, family: records[0].family };
}
