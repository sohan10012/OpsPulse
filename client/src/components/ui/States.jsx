import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button.jsx';

export function LoadingSkeleton({ rows = 4, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full animate-pulse rounded-md bg-[#161E2E]" />
      ))}
    </div>
  );
}

export function EmptyState({ icon = Inbox, title, description, action }) {
  const IconComponent = icon;
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#1F2937] bg-[#111827]/60 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#161E2E] text-[#94A3B8]">
        <IconComponent className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-[#F8FAFC]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-xs text-[#94A3B8]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Failed to load data', message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-red-500/25 bg-red-500/5 px-6 py-10 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10 text-red-400">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#F8FAFC]">{title}</h3>
      {message && <p className="mt-1 max-w-md text-xs text-[#94A3B8]">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}
