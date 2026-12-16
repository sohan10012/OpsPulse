export function formatLatency(ms) {
  if (ms === null || ms === undefined) return 'N/A';
  return `${Math.round(ms)} ms`;
}

export function formatUptime(percent) {
  if (percent === null || percent === undefined) return 'N/A';
  return `${Number(percent).toFixed(2)}%`;
}

export function formatDateTime(dateStr) {
  if (!dateStr) return 'Never';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelativeTime(dateStr) {
  if (!dateStr) return 'Never';
  const d = new Date(dateStr);
  const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
  if (diffSec < 5) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatChartTimestamp(ts, range = '24h') {
  if (!ts) return '';
  if (range === '24h') {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return ts;
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  return ts;
}

export const HEALTH_BADGE_MAP = {
  operational: {
    label: 'Operational',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/25',
    dot: 'bg-emerald-400',
  },
  degraded: {
    label: 'Degraded',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/25',
    dot: 'bg-amber-400',
  },
  down: {
    label: 'Down',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/25',
    dot: 'bg-red-400',
  },
  paused: {
    label: 'Paused',
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/25',
    dot: 'bg-slate-400',
  },
  unknown: {
    label: 'Unknown',
    bg: 'bg-slate-500/10',
    text: 'text-slate-300',
    border: 'border-slate-500/25',
    dot: 'bg-slate-400',
  },
};

export const SEVERITY_BADGE_MAP = {
  critical: {
    label: 'Critical',
    bg: 'bg-red-500/15',
    text: 'text-red-400',
    border: 'border-red-500/30',
  },
  high: {
    label: 'High',
    bg: 'bg-orange-500/15',
    text: 'text-orange-400',
    border: 'border-orange-500/30',
  },
  medium: {
    label: 'Medium',
    bg: 'bg-amber-500/15',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
  },
  low: {
    label: 'Low',
    bg: 'bg-sky-500/15',
    text: 'text-sky-400',
    border: 'border-sky-500/30',
  },
};

export const INCIDENT_STATUS_MAP = {
  open: {
    label: 'Open',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/25',
  },
  investigating: {
    label: 'Investigating',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/25',
  },
  resolved: {
    label: 'Resolved',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/25',
  },
};
