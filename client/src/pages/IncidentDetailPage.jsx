import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { incidentsApi } from '../api/endpoints.js';
import {
  IncidentStatusBadge,
  SeverityBadge,
  SourceBadge,
} from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { ErrorState, LoadingSkeleton } from '../components/ui/States.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { formatDateTime } from '../utils/formatters.js';

export function IncidentDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [note, setNote] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const incidentQuery = useQuery({
    queryKey: ['incidents', id],
    queryFn: () => incidentsApi.get(id),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['incidents', id] });
    queryClient.invalidateQueries({ queryKey: ['incidents'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['activity'] });
  };

  const ackMut = useMutation({
    mutationFn: () => incidentsApi.acknowledge(id),
    onSuccess: () => {
      toast.info('Incident acknowledged');
      invalidate();
    },
    onError: (err) => toast.error('Acknowledge failed', err.message),
  });

  const updateMut = useMutation({
    mutationFn: (payload) => incidentsApi.update(id, payload),
    onSuccess: () => {
      toast.success('Incident updated');
      invalidate();
    },
    onError: (err) => toast.error('Update failed', err.message),
  });

  const noteMut = useMutation({
    mutationFn: (message) => incidentsApi.addNote(id, message),
    onSuccess: () => {
      setNote('');
      toast.success('Investigation note added');
      invalidate();
    },
    onError: (err) => toast.error('Failed to add note', err.message),
  });

  const resolveMut = useMutation({
    mutationFn: (notes) => incidentsApi.resolve(id, notes),
    onSuccess: () => {
      setResolutionNotes('');
      toast.success('Incident resolved');
      invalidate();
    },
    onError: (err) => toast.error('Failed to resolve incident', err.message),
  });

  if (incidentQuery.isLoading) return <LoadingSkeleton rows={6} />;
  if (incidentQuery.isError) {
    return (
      <ErrorState
        title="Unable to load incident"
        message={incidentQuery.error?.message}
        onRetry={() => incidentQuery.refetch()}
      />
    );
  }

  const inc = incidentQuery.data.incident;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Incidents
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">{inc.title}</h1>
            <SeverityBadge severity={inc.severity} />
            <IncidentStatusBadge status={inc.status} />
            <SourceBadge label={inc.source} />
          </div>
          {inc.description && <p className="text-sm text-[#94A3B8] max-w-2xl">{inc.description}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inc.status !== 'resolved' && (
            <Button
              variant="secondary"
              size="sm"
              loading={ackMut.isPending}
              onClick={() => ackMut.mutate()}
            >
              <Check className="h-3.5 w-3.5" />
              Acknowledge
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Timeline & Notes */}
        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardHeader title="Incident Timeline" description="Chronological audit trail of state changes and notes" />
            <CardBody>
              <ol className="space-y-4 border-l border-[#1F2937] pl-4 ml-2">
                {(inc.timeline || []).map((entry, idx) => (
                  <li key={entry._id || idx} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-[#111827]" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F8FAFC]">{entry.actorName}</span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#94A3B8]">{entry.message}</p>
                  </li>
                ))}
              </ol>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!note.trim()) return;
                  noteMut.mutate(note.trim());
                }}
                className="mt-6 border-t border-[#1F2937] pt-4 space-y-3"
              >
                <label htmlFor="inc-note" className="block text-xs font-medium text-[#94A3B8]">
                  Add Investigation Note
                </label>
                <textarea
                  id="inc-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Document findings, mitigation steps, or root cause..."
                  className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none"
                />
                <Button type="submit" size="sm" loading={noteMut.isPending} disabled={!note.trim()}>
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Add Note
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        {/* Right: Lifecycle & Controls */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader title="Lifecycle & Metadata" />
            <CardBody className="space-y-4 text-xs">
              <div>
                <span className="text-[#64748B]">Affected Service</span>
                <p className="mt-0.5 text-sm font-medium text-[#F8FAFC]">
                  {inc.serviceId ? (
                    <Link
                      to={`/services/${inc.serviceId._id}`}
                      className="text-emerald-400 hover:text-emerald-300"
                    >
                      {inc.serviceId.name}
                    </Link>
                  ) : (
                    'Unknown'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-[#1F2937] pt-3">
                <div>
                  <span className="text-[#64748B]">Started At</span>
                  <p className="mt-0.5 font-mono text-[#F8FAFC]">{formatDateTime(inc.startedAt)}</p>
                </div>
                <div>
                  <span className="text-[#64748B]">Acknowledged At</span>
                  <p className="mt-0.5 font-mono text-[#F8FAFC]">
                    {inc.acknowledgedAt ? formatDateTime(inc.acknowledgedAt) : 'Not yet'}
                  </p>
                </div>
                <div>
                  <span className="text-[#64748B]">Resolved At</span>
                  <p className="mt-0.5 font-mono text-[#F8FAFC]">
                    {inc.resolvedAt ? formatDateTime(inc.resolvedAt) : 'Active'}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#1F2937] pt-3 space-y-3">
                <div>
                  <label htmlFor="upd-severity" className="block text-[#94A3B8] mb-1">
                    Severity
                  </label>
                  <select
                    id="upd-severity"
                    value={inc.severity}
                    onChange={(e) => updateMut.mutate({ severity: e.target.value })}
                    className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="upd-status" className="block text-[#94A3B8] mb-1">
                    Status
                  </label>
                  <select
                    id="upd-status"
                    value={inc.status}
                    onChange={(e) => updateMut.mutate({ status: e.target.value })}
                    className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 text-sm text-[#F8FAFC] min-h-[44px]"
                  >
                    <option value="open">Open</option>
                    <option value="investigating">Investigating</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>

              {inc.status !== 'resolved' ? (
                <div className="border-t border-[#1F2937] pt-3 space-y-2.5">
                  <label htmlFor="res-notes" className="block text-[#94A3B8]">
                    Resolution Notes
                  </label>
                  <textarea
                    id="res-notes"
                    rows={2}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Summary of root cause and fix..."
                    className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none"
                  />
                  <Button
                    className="w-full"
                    loading={resolveMut.isPending}
                    onClick={() => resolveMut.mutate(resolutionNotes)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Resolve Incident
                  </Button>
                </div>
              ) : (
                inc.resolutionNotes && (
                  <div className="border-t border-[#1F2937] pt-3">
                    <span className="text-[#64748B]">Resolution Notes</span>
                    <p className="mt-1 text-sm text-[#F8FAFC]">{inc.resolutionNotes}</p>
                  </div>
                )
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
