import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';
import { useState } from 'react';
import { activityApi } from '../api/endpoints.js';
import { SourceBadge } from '../components/ui/Badge.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/States.jsx';
import { formatDateTime } from '../utils/formatters.js';

export function ActivityLogsPage() {
  const [entityType, setEntityType] = useState('');
  const [eventType, setEventType] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['activity', { entityType, eventType, page }],
    queryFn: () => activityApi.list({ entityType, eventType, page, limit: 20 }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">Activity Logs</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Immutable reverse-chronological audit trail of service and incident events.
        </p>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
          <select
            aria-label="Filter by entity type"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="">All Entities</option>
            <option value="service">Services</option>
            <option value="incident">Incidents</option>
          </select>

          <select
            aria-label="Filter by event type"
            value={eventType}
            onChange={(e) => {
              setEventType(e.target.value);
              setPage(1);
            }}
            className="rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
          >
            <option value="">All Event Types</option>
            <option value="service.created">service.created</option>
            <option value="service.updated">service.updated</option>
            <option value="service.deleted">service.deleted</option>
            <option value="service.monitoring_toggled">service.monitoring_toggled</option>
            <option value="service.health_changed">service.health_changed</option>
            <option value="incident.created">incident.created</option>
            <option value="incident.acknowledged">incident.acknowledged</option>
            <option value="incident.updated">incident.updated</option>
            <option value="incident.note_added">incident.note_added</option>
            <option value="incident.resolved">incident.resolved</option>
          </select>
        </div>
      </Card>

      <Card>
        {isLoading ? (
          <div className="p-5">
            <LoadingSkeleton rows={6} />
          </div>
        ) : isError ? (
          <div className="p-5">
            <ErrorState
              title="Failed to load activity logs"
              message={error?.message}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.items?.length ? (
          <div className="p-5">
            <EmptyState
              icon={Activity}
              title="No activity recorded"
              description="Operational events will appear here as services and incidents are managed."
            />
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#1F2937]">
              {data.items.map((act) => (
                <div
                  key={act._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 hover:bg-[#161E2E]/40"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <SourceBadge label={act.eventType} />
                      <span className="text-xs font-medium text-[#F8FAFC]">{act.entityName}</span>
                      {act.isDemo && <SourceBadge label="DEMO" variant="demo" />}
                    </div>
                    <p className="text-sm text-[#94A3B8]">{act.description}</p>
                  </div>
                  <span className="font-mono text-xs text-[#64748B] shrink-0">
                    {formatDateTime(act.createdAt)}
                  </span>
                </div>
              ))}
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
    </div>
  );
}
