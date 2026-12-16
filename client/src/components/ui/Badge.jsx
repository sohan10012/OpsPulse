import {
  HEALTH_BADGE_MAP,
  INCIDENT_STATUS_MAP,
  SEVERITY_BADGE_MAP,
} from '../../utils/formatters.js';

export function HealthBadge({ status }) {
  const cfg = HEALTH_BADGE_MAP[status] || HEALTH_BADGE_MAP.unknown;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const cfg = SEVERITY_BADGE_MAP[severity] || SEVERITY_BADGE_MAP.medium;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-wide ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.label}
    </span>
  );
}

export function IncidentStatusBadge({ status }) {
  const cfg = INCIDENT_STATUS_MAP[status] || INCIDENT_STATUS_MAP.open;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.label}
    </span>
  );
}

export function SourceBadge({ label, variant = 'neutral' }) {
  const styles =
    variant === 'demo'
      ? 'bg-sky-500/10 text-sky-400 border-sky-500/25'
      : 'bg-[#161E2E] text-[#94A3B8] border-[#334155]';
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-mono ${styles}`}>
      {label}
    </span>
  );
}
