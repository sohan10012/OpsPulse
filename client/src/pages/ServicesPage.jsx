import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { servicesApi } from '../api/endpoints.js';
import { HealthBadge, SourceBadge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/States.jsx';
import { ServiceFormModal } from '../features/services/ServiceFormModal.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { formatLatency, formatRelativeTime } from '../utils/formatters.js';

export function ServicesPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [health, setHealth] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [deletingService, setDeletingService] = useState(null);
  const [checkingId, setCheckingId] = useState(null);

  const queryParams = { search, health, category, sortBy, sortOrder, page, limit: 12 };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['services', queryParams],
    queryFn: () => servicesApi.list(queryParams),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['services'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['activity'] });
    queryClient.invalidateQueries({ queryKey: ['incidents'] });
  };

  const createMut = useMutation({
    mutationFn: servicesApi.create,
    onSuccess: () => {
      toast.success('Service registered');
      setModalOpen(false);
      invalidateAll();
    },
    onError: (err) => toast.error('Failed to create service', err.message),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, payload }) => servicesApi.update(id, payload),
    onSuccess: () => {
      toast.success('Service updated');
      setModalOpen(false);
      setEditingService(null);
      invalidateAll();
    },
    onError: (err) => toast.error('Failed to update service', err.message),
  });

  const deleteMut = useMutation({
    mutationFn: servicesApi.remove,
    onSuccess: () => {
      toast.success('Service deleted');
      setDeletingService(null);
      invalidateAll();
    },
    onError: (err) => toast.error('Failed to delete service', err.message),
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, monitoringEnabled }) =>
      servicesApi.toggleMonitoring(id, monitoringEnabled),
    onSuccess: (res) => {
      toast.info(
        res.service.monitoringEnabled ? 'Monitoring resumed' : 'Monitoring paused',
        res.service.name
      );
      invalidateAll();
    },
    onError: (err) => toast.error('Failed to toggle monitoring', err.message),
  });

  const checkMut = useMutation({
    mutationFn: (id) => {
      setCheckingId(id);
      return servicesApi.triggerCheck(id);
    },
    onSuccess: (res) => {
      const hc = res.healthCheck;
      toast.success(
        `Check completed (${hc.statusCode || 'ERR'})`,
        `Latency: ${hc.latencyMs} ms`
      );
      invalidateAll();
    },
    onError: (err) => toast.error('Health check failed', err.message),
    onSettled: () => setCheckingId(null),
  });

  const handleFormSubmit = (values) => {
    if (editingService) {
      updateMut.mutate({ id: editingService._id, payload: values });
    } else {
      createMut.mutate(values);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
            Monitored Services
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage HTTP/HTTPS endpoints, monitoring intervals, and manual health checks.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingService(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Service
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
            <input
              type="search"
              placeholder="Search by name or URL..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-md border border-[#334155] bg-[#0B0F17] pl-9 pr-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none min-h-[44px]"
            />
          </div>

          <select
            aria-label="Filter by health status"
            value={health}
            onChange={(e) => {
              setHealth(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="">All Health States</option>
            <option value="operational">Operational</option>
            <option value="degraded">Degraded</option>
            <option value="down">Down</option>
            <option value="paused">Paused</option>
            <option value="unknown">Unknown</option>
          </select>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="">All Categories</option>
            <option value="api">API</option>
            <option value="web">Web</option>
            <option value="auth">Auth</option>
            <option value="payment">Payment</option>
            <option value="database">Database</option>
            <option value="worker">Worker</option>
            <option value="integration">Integration</option>
            <option value="other">Other</option>
          </select>

          <select
            aria-label="Sort services"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split(':');
              setSortBy(sb);
              setSortOrder(so);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="name:asc">Name (A-Z)</option>
            <option value="lastLatencyMs:desc">Highest Latency</option>
            <option value="lastCheckedAt:desc">Recently Checked</option>
          </select>
        </div>
      </Card>

      {/* Table */}
      <Card>
        {isLoading ? (
          <div className="p-5">
            <LoadingSkeleton rows={5} />
          </div>
        ) : isError ? (
          <div className="p-5">
            <ErrorState
              title="Failed to load services"
              message={error?.message}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.items?.length ? (
          <div className="p-5">
            <EmptyState
              icon={Server}
              title="No matching services"
              description="Register your first HTTP or HTTPS endpoint or adjust your filters."
              action={
                <Button
                  onClick={() => {
                    setEditingService(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Add Service
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#1F2937] text-xs text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Service</th>
                    <th className="px-4 py-3.5 font-medium">Health</th>
                    <th className="px-4 py-3.5 font-medium">Category</th>
                    <th className="px-4 py-3.5 font-medium">Latency</th>
                    <th className="px-4 py-3.5 font-medium">Interval</th>
                    <th className="px-4 py-3.5 font-medium">Last Check</th>
                    <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2937]">
                  {data.items.map((svc) => (
                    <tr key={svc._id} className="hover:bg-[#161E2E]/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/services/${svc._id}`}
                            className="font-medium text-[#F8FAFC] hover:text-emerald-400"
                          >
                            {svc.name}
                          </Link>
                          {svc.isDemo && <SourceBadge label="DEMO" variant="demo" />}
                        </div>
                        <p className="mt-0.5 truncate max-w-[260px] font-mono text-xs text-[#64748B]">
                          {svc.url}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <HealthBadge status={svc.currentHealth} />
                      </td>
                      <td className="px-4 py-4 capitalize text-xs text-[#94A3B8]">
                        {svc.category}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-[#F8FAFC]">
                        {formatLatency(svc.lastLatencyMs)}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-[#94A3B8]">
                        {svc.intervalSeconds}s
                      </td>
                      <td className="px-4 py-4 text-xs text-[#94A3B8]">
                        {formatRelativeTime(svc.lastCheckedAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={checkingId === svc._id}
                            onClick={() => checkMut.mutate(svc._id)}
                            title="Run immediate health check"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Check</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              toggleMut.mutate({
                                id: svc._id,
                                monitoringEnabled: !svc.monitoringEnabled,
                              })
                            }
                            aria-label={svc.monitoringEnabled ? 'Pause monitoring' : 'Resume monitoring'}
                            title={svc.monitoringEnabled ? 'Pause monitoring' : 'Resume monitoring'}
                          >
                            {svc.monitoringEnabled ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4 text-emerald-400" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingService(svc);
                              setModalOpen(true);
                            }}
                            aria-label="Edit service"
                            title="Edit service"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeletingService(svc)}
                            aria-label="Delete service"
                            title="Delete service"
                            className="hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              total={data.pagination.total}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <ServiceFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingService(null);
        }}
        onSubmit={handleFormSubmit}
        initialData={editingService}
        loading={createMut.isPending || updateMut.isPending}
      />

      <ConfirmDialog
        open={Boolean(deletingService)}
        onClose={() => setDeletingService(null)}
        onConfirm={() => deleteMut.mutate(deletingService._id)}
        title="Delete Monitored Service"
        description={`Are you sure you want to delete "${deletingService?.name}"? All historical health checks and associated incidents will be permanently removed.`}
        confirmLabel="Delete Service"
        loading={deleteMut.isPending}
      />
    </div>
  );
}
