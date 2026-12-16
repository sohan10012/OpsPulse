import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Clock,
  Server,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HealthDistributionChart,
  ResponseTimeChart,
  SeverityDistributionChart,
  UptimeTrendChart,
} from '../components/charts/DashboardCharts.jsx';
import {
  HealthBadge,
  IncidentStatusBadge,
  SeverityBadge,
  SourceBadge,
} from '../components/ui/Badge.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/States.jsx';
import { activityApi, dashboardApi, incidentsApi, servicesApi } from '../api/endpoints.js';
import {
  formatLatency,
  formatRelativeTime,
  formatUptime,
} from '../utils/formatters.js';

const RANGES = [
  { value: '24h', label: '24 Hours' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
];

export function DashboardPage() {
  const [range, setRange] = useState('24h');

  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary', range],
    queryFn: () => dashboardApi.summary(range),
    refetchInterval: 30000,
  });

  const analyticsQuery = useQuery({
    queryKey: ['dashboard', 'analytics', range],
    queryFn: () => dashboardApi.analytics(range),
    refetchInterval: 30000,
  });

  const servicesQuery = useQuery({
    queryKey: ['services', 'overview'],
    queryFn: () => servicesApi.list({ limit: 6, sortBy: 'lastCheckedAt', sortOrder: 'desc' }),
  });

  const incidentsQuery = useQuery({
    queryKey: ['incidents', 'overview'],
    queryFn: () => incidentsApi.list({ limit: 5 }),
  });

  const activityQuery = useQuery({
    queryKey: ['activity', 'overview'],
    queryFn: () => activityApi.list({ limit: 6 }),
  });

  const s = summaryQuery.data;
  const a = analyticsQuery.data;

  return (
    <div className="space-y-6">
      {/* Page Header + Time Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
            Infrastructure Overview
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Observed check-based availability, response latency, and active incident posture.
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-[#1F2937] bg-[#111827] p-1 self-start"
          role="group"
          aria-label="Time range filter"
        >
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRange(r.value)}
              className={`rounded-md px-3 min-h-[36px] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                range === r.value
                  ? 'bg-emerald-600 text-white'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Cards */}
      {summaryQuery.isLoading ? (
        <LoadingSkeleton rows={2} />
      ) : summaryQuery.isError ? (
        <ErrorState
          title="Unable to load dashboard summary"
          message={summaryQuery.error?.message}
          onRetry={() => summaryQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          <KpiCard
            label="Total Services"
            value={s.totalServices}
            sub={`${s.operationalServices} operational`}
            icon={Server}
          />
          <KpiCard
            label="Degraded / Down"
            value={`${s.degradedServices} / ${s.downServices}`}
            sub={s.downServices > 0 ? 'Outage detected' : 'No outages'}
            accent={s.downServices > 0 ? 'red' : s.degradedServices > 0 ? 'amber' : 'emerald'}
            icon={AlertOctagon}
          />
          <KpiCard
            label="Active Incidents"
            value={s.activeIncidents}
            sub="Open or investigating"
            accent={s.activeIncidents > 0 ? 'red' : 'emerald'}
            icon={Activity}
          />
          <KpiCard
            label="Observed Uptime"
            value={formatUptime(s.observedUptimePercent)}
            sub={s.totalChecksInRange > 0 ? `${s.totalChecksInRange} checks` : 'No checks yet'}
            accent="emerald"
            icon={CheckCircle2}
          />
          <KpiCard
            label="Avg Response Time"
            value={formatLatency(s.avgResponseTimeMs)}
            sub={`Last ${range}`}
            icon={Clock}
          />
          <KpiCard
            label="Mean Time to Resolve"
            value={s.mttrMinutes !== null ? `${s.mttrMinutes} min` : 'N/A'}
            sub="Resolved incidents"
            icon={Clock}
          />
        </div>
      )}

      {/* Charts Grid */}
      {analyticsQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : analyticsQuery.isError ? (
        <ErrorState
          title="Unable to load analytics charts"
          message={analyticsQuery.error?.message}
          onRetry={() => analyticsQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8 min-w-0">
            <CardHeader
              title="Response Time Trend"
              description="Average endpoint latency across completed health checks"
            />
            <CardBody>
              <ResponseTimeChart data={a?.responseTimeTrend} range={range} />
            </CardBody>
          </Card>

          <Card className="lg:col-span-4 min-w-0">
            <CardHeader
              title="Service Health Distribution"
              description="Current status across registered endpoints"
            />
            <CardBody>
              <HealthDistributionChart data={a?.serviceHealthDistribution} />
            </CardBody>
          </Card>

          <Card className="lg:col-span-7 min-w-0">
            <CardHeader
              title="Observed Uptime Trend"
              description="Proportion of successful checks per interval (excludes missing data)"
            />
            <CardBody>
              <UptimeTrendChart data={a?.responseTimeTrend} range={range} />
            </CardBody>
          </Card>

          <Card className="lg:col-span-5 min-w-0">
            <CardHeader
              title="Incident Severity Distribution"
              description={`Incidents opened in the last ${range}`}
            />
            <CardBody>
              <SeverityDistributionChart data={a?.incidentSeverityDistribution} />
            </CardBody>
          </Card>
        </div>
      )}

      {/* Monitored Services Table + Recent Incidents & Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-7 min-w-0">
          <CardHeader
            title="Monitored Services"
            description="Latest status and latency from registered endpoints"
            action={
              <Link
                to="/services"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {servicesQuery.isLoading ? (
            <CardBody>
              <LoadingSkeleton rows={4} />
            </CardBody>
          ) : !servicesQuery.data?.items?.length ? (
            <CardBody>
              <EmptyState
                icon={Server}
                title="No services registered"
                description="Register an HTTP or HTTPS endpoint to begin monitoring."
                action={
                  <Link
                    to="/services"
                    className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    Go to Services →
                  </Link>
                }
              />
            </CardBody>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#1F2937] text-xs text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Service</th>
                    <th className="px-4 py-3 font-medium">Health</th>
                    <th className="px-4 py-3 font-medium">Latency</th>
                    <th className="px-5 py-3 font-medium text-right">Last Checked</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2937]">
                  {servicesQuery.data.items.map((svc) => (
                    <tr key={svc._id} className="hover:bg-[#161E2E]/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/services/${svc._id}`}
                            className="font-medium text-[#F8FAFC] hover:text-emerald-400"
                          >
                            {svc.name}
                          </Link>
                          {svc.isDemo && <SourceBadge label="DEMO" variant="demo" />}
                        </div>
                        <p className="mt-0.5 truncate max-w-[240px] font-mono text-xs text-[#64748B]">
                          {svc.url}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <HealthBadge status={svc.currentHealth} />
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#F8FAFC]">
                        {formatLatency(svc.lastLatencyMs)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-[#94A3B8]">
                        {formatRelativeTime(svc.lastCheckedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="xl:col-span-5 space-y-5 min-w-0">
          <Card>
            <CardHeader
              title="Recent Incidents"
              action={
                <Link
                  to="/incidents"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <CardBody className="space-y-3">
              {incidentsQuery.isLoading ? (
                <LoadingSkeleton rows={3} />
              ) : !incidentsQuery.data?.items?.length ? (
                <p className="text-xs text-[#64748B] py-4 text-center">No incidents recorded.</p>
              ) : (
                incidentsQuery.data.items.map((inc) => (
                  <Link
                    key={inc._id}
                    to={`/incidents/${inc._id}`}
                    className="block rounded-md border border-[#1F2937] bg-[#0B0F17]/60 p-3 hover:border-[#334155]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#F8FAFC] line-clamp-1">
                        {inc.title}
                      </p>
                      <SeverityBadge severity={inc.severity} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-[#94A3B8]">
                      <div className="flex items-center gap-2">
                        <IncidentStatusBadge status={inc.status} />
                        <span className="truncate max-w-[140px]">
                          {inc.serviceId?.name || 'Service'}
                        </span>
                      </div>
                      <span>{formatRelativeTime(inc.startedAt)}</span>
                    </div>
                  </Link>
                ))
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Recent Activity"
              action={
                <Link
                  to="/activity"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <CardBody className="space-y-3">
              {activityQuery.isLoading ? (
                <LoadingSkeleton rows={3} />
              ) : !activityQuery.data?.items?.length ? (
                <p className="text-xs text-[#64748B] py-4 text-center">No recent activity.</p>
              ) : (
                activityQuery.data.items.map((act) => (
                  <div
                    key={act._id}
                    className="flex items-start justify-between gap-3 text-xs border-b border-[#1F2937] last:border-0 pb-2.5 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-[#F8FAFC] line-clamp-2">{act.description}</p>
                      <span className="mt-0.5 inline-block font-mono text-[11px] text-[#64748B]">
                        {act.eventType}
                      </span>
                    </div>
                    <span className="shrink-0 text-[#64748B]">
                      {formatRelativeTime(act.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, icon, accent = 'neutral' }) {
  const IconComponent = icon;
  const accentText =
    accent === 'emerald'
      ? 'text-emerald-400'
      : accent === 'amber'
        ? 'text-amber-400'
        : accent === 'red'
          ? 'text-red-400'
          : 'text-[#F8FAFC]';

  return (
    <div className="rounded-lg border border-[#1F2937] bg-[#111827] p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#94A3B8]">{label}</span>
        <IconComponent className="h-4 w-4 text-[#64748B]" />
      </div>
      <div className={`mt-2 text-2xl font-semibold tracking-tight font-mono ${accentText}`}>
        {value}
      </div>
      {sub && <p className="mt-1 text-xs text-[#64748B]">{sub}</p>}
    </div>
  );
}
