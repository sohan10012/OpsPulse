import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pause, Pencil, Play, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { servicesApi } from '../api/endpoints.js';
import { ResponseTimeChart, UptimeTrendChart } from '../components/charts/DashboardCharts.jsx';
import { HealthBadge, SourceBadge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { ErrorState, LoadingSkeleton } from '../components/ui/States.jsx';
import { ServiceFormModal } from '../features/services/ServiceFormModal.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { formatDateTime, formatLatency, formatUptime } from '../utils/formatters.js';

export function ServiceDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [range, setRange] = useState('24h');
  const [checksPage, setChecksPage] = useState(1);
  const [editOpen, setEditOpen] = useState(false);

  const serviceQuery = useQuery({
    queryKey: ['services', id],
    queryFn: () => servicesApi.get(id),
  });

  const analyticsQuery = useQuery({
    queryKey: ['services', id, 'analytics', range],
    queryFn: () => servicesApi.analytics(id, range),
  });

  const checksQuery = useQuery({
    queryKey: ['services', id, 'checks', checksPage],
    queryFn: () => servicesApi.checks(id, { page: checksPage, limit: 15 }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['services', id] });
    queryClient.invalidateQueries({ queryKey: ['services'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const checkMut = useMutation({
    mutationFn: () => servicesApi.triggerCheck(id),
    onSuccess: (res) => {
      toast.success(
        `Check completed (${res.healthCheck.statusCode || 'ERR'})`,
        `Latency: ${res.healthCheck.latencyMs} ms`
      );
      invalidate();
    },
    onError: (err) => toast.error('Check failed', err.message),
  });

  const toggleMut = useMutation({
    mutationFn: (enabled) => servicesApi.toggleMonitoring(id, enabled),
    onSuccess: (res) => {
      toast.info(res.service.monitoringEnabled ? 'Monitoring resumed' : 'Monitoring paused');
      invalidate();
    },
    onError: (err) => toast.error('Failed to toggle monitoring', err.message),
  });

  const updateMut = useMutation({
    mutationFn: (payload) => servicesApi.update(id, payload),
    onSuccess: () => {
      toast.success('Service updated');
      setEditOpen(false);
      invalidate();
    },
    onError: (err) => toast.error('Update failed', err.message),
  });

  if (serviceQuery.isLoading) return <LoadingSkeleton rows={6} />;
  if (serviceQuery.isError) {
    return (
      <ErrorState
        title="Unable to load service"
        message={serviceQuery.error?.message}
        onRetry={() => serviceQuery.refetch()}
      />
    );
  }

  const svc = serviceQuery.data.service;
  const stats = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Services
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">{svc.name}</h1>
            <HealthBadge status={svc.currentHealth} />
            {svc.isDemo && <SourceBadge label="DEMO" variant="demo" />}
          </div>
          <p className="font-mono text-xs text-[#94A3B8] break-all">{svc.url}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={checkMut.isPending}
            onClick={() => checkMut.mutate()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Run Check
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={toggleMut.isPending}
            onClick={() => toggleMut.mutate(!svc.monitoringEnabled)}
          >
            {svc.monitoringEnabled ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400" /> Resume
              </>
            )}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        </div>
      </div>

      {/* Config & Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatBox label="Observed Uptime" value={formatUptime(stats?.observedUptimePercent)} />
        <StatBox label="Avg Latency" value={formatLatency(stats?.avgLatencyMs)} />
        <StatBox label="Min / Max" value={`${formatLatency(stats?.minLatencyMs)} / ${formatLatency(stats?.maxLatencyMs)}`} />
        <StatBox label="Interval" value={`${svc.intervalSeconds}s`} />
        <StatBox label="Expected HTTP" value={svc.expectedStatus} />
        <StatBox label="Consecutive Fails" value={svc.consecutiveFailures} />
      </div>

      {/* Range Selector + Charts */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[#F8FAFC]">Historical Telemetry</h2>
        <div className="inline-flex rounded-lg border border-[#1F2937] bg-[#111827] p-1">
          {['24h', '7d', '30d'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-md px-3 min-h-[34px] text-xs font-medium cursor-pointer ${
                range === r ? 'bg-emerald-600 text-white' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Response Time" />
          <CardBody>
            <ResponseTimeChart data={stats?.timeSeries} range={range} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Observed Uptime" />
          <CardBody>
            <UptimeTrendChart data={stats?.timeSeries} range={range} />
          </CardBody>
        </Card>
      </div>

      {/* Check History Table */}
      <Card>
        <CardHeader
          title="Health Check History"
          description="Chronological log of completed scheduled, manual, and simulated checks"
        />
        {checksQuery.isLoading ? (
          <CardBody>
            <LoadingSkeleton rows={4} />
          </CardBody>
        ) : !checksQuery.data?.items?.length ? (
          <CardBody>
            <p className="py-6 text-center text-xs text-[#64748B]">
              No health checks recorded yet. Click "Run Check" to execute one now.
            </p>
          </CardBody>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#1F2937] text-xs text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Result</th>
                    <th className="px-4 py-3 font-medium">HTTP Status</th>
                    <th className="px-4 py-3 font-medium">Latency</th>
                    <th className="px-4 py-3 font-medium">Source</th>
                    <th className="px-5 py-3 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2937]">
                  {checksQuery.data.items.map((chk) => (
                    <tr key={chk._id} className="hover:bg-[#161E2E]/50">
                      <td className="px-5 py-3 font-mono text-xs text-[#94A3B8]">
                        {formatDateTime(chk.checkedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            !chk.success
                              ? 'bg-red-500/10 text-red-400'
                              : chk.isDegraded
                                ? 'bg-amber-500/10 text-amber-400'
                                : 'bg-emerald-500/10 text-emerald-400'
                          }`}
                        >
                          {!chk.success ? 'Failed' : chk.isDegraded ? 'Degraded' : 'Passed'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#F8FAFC]">
                        {chk.statusCode ?? '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#F8FAFC]">
                        {formatLatency(chk.latencyMs)}
                      </td>
                      <td className="px-4 py-3">
                        <SourceBadge label={chk.source} />
                      </td>
                      <td className="px-5 py-3 text-xs text-[#94A3B8] max-w-xs truncate">
                        {chk.errorMessage || 'OK'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={checksQuery.data.pagination.page}
              totalPages={checksQuery.data.pagination.totalPages}
              total={checksQuery.data.pagination.total}
              onPageChange={setChecksPage}
            />
          </>
        )}
      </Card>

      <ServiceFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={(values) => updateMut.mutate(values)}
        initialData={svc}
        loading={updateMut.isPending}
      />
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div className="rounded-lg border border-[#1F2937] bg-[#111827] px-4 py-3">
      <p className="text-[11px] font-medium text-[#94A3B8]">{label}</p>
      <p className="mt-1 font-mono text-base font-semibold text-[#F8FAFC]">{value}</p>
    </div>
  );
}
