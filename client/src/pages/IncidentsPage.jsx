import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertOctagon, Check, Eye, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { incidentsApi, servicesApi } from '../api/endpoints.js';
import {
  IncidentStatusBadge,
  SeverityBadge,
  SourceBadge,
} from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/States.jsx';
import { CreateIncidentModal } from '../features/incidents/CreateIncidentModal.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { formatRelativeTime } from '../utils/formatters.js';

export function IncidentsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  const incidentsQuery = useQuery({
    queryKey: ['incidents', { status, severity, serviceId, page }],
    queryFn: () => incidentsApi.list({ status, severity, serviceId, page, limit: 15 }),
  });

  const servicesQuery = useQuery({
    queryKey: ['services', 'dropdown'],
    queryFn: () => servicesApi.list({ limit: 100 }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['incidents'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['activity'] });
  };

  const createMut = useMutation({
    mutationFn: incidentsApi.create,
    onSuccess: () => {
      toast.success('Incident opened');
      setModalOpen(false);
      invalidate();
    },
    onError: (err) => toast.error('Failed to open incident', err.message),
  });

  const ackMut = useMutation({
    mutationFn: incidentsApi.acknowledge,
    onSuccess: () => {
      toast.info('Incident acknowledged');
      invalidate();
    },
    onError: (err) => toast.error('Acknowledge failed', err.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">Incidents</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Track automatic outage alerts and manual operational incidents through resolution.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Open Incident
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            aria-label="Filter by service"
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="">All Services</option>
            {(servicesQuery.data?.items || []).map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card>
        {incidentsQuery.isLoading ? (
          <div className="p-5">
            <LoadingSkeleton rows={5} />
          </div>
        ) : incidentsQuery.isError ? (
          <div className="p-5">
            <ErrorState
              title="Failed to load incidents"
              message={incidentsQuery.error?.message}
              onRetry={() => incidentsQuery.refetch()}
            />
          </div>
        ) : !incidentsQuery.data?.items?.length ? (
          <div className="p-5">
            <EmptyState
              icon={AlertOctagon}
              title="No incidents found"
              description="No incidents match the selected filters."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#1F2937] text-xs text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Incident</th>
                    <th className="px-4 py-3.5 font-medium">Service</th>
                    <th className="px-4 py-3.5 font-medium">Severity</th>
                    <th className="px-4 py-3.5 font-medium">Status</th>
                    <th className="px-4 py-3.5 font-medium">Source</th>
                    <th className="px-4 py-3.5 font-medium">Started</th>
                    <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2937]">
                  {incidentsQuery.data.items.map((inc) => (
                    <tr key={inc._id} className="hover:bg-[#161E2E]/60">
                      <td className="px-5 py-4">
                        <Link
                          to={`/incidents/${inc._id}`}
                          className="font-medium text-[#F8FAFC] hover:text-emerald-400"
                        >
                          {inc.title}
                        </Link>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#94A3B8]">
                        {inc.serviceId?.name || 'Unknown'}
                      </td>
                      <td className="px-4 py-4">
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td className="px-4 py-4">
                        <IncidentStatusBadge status={inc.status} />
                      </td>
                      <td className="px-4 py-4">
                        <SourceBadge label={inc.source} />
                      </td>
                      <td className="px-4 py-4 text-xs text-[#94A3B8]">
                        {formatRelativeTime(inc.startedAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {inc.status === 'open' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => ackMut.mutate(inc._id)}
                              loading={ackMut.isPending}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Acknowledge
                            </Button>
                          )}
                          <Link to={`/incidents/${inc._id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={incidentsQuery.data.pagination.page}
              totalPages={incidentsQuery.data.pagination.totalPages}
              total={incidentsQuery.data.pagination.total}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <CreateIncidentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(v) => createMut.mutate(v)}
        services={servicesQuery.data?.items || []}
        loading={createMut.isPending}
      />
    </div>
  );
}
