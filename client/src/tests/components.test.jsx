import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { HealthBadge, IncidentStatusBadge, SeverityBadge } from '../components/ui/Badge.jsx';
import { EmptyState, ErrorState } from '../components/ui/States.jsx';
import { AuthProvider } from '../hooks/useAuth.jsx';
import { ToastProvider } from '../hooks/useToast.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { formatLatency, formatUptime } from '../utils/formatters.js';

function renderWithProviders(ui) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('Formatters', () => {
  it('displays N/A when latency or uptime is null', () => {
    expect(formatLatency(null)).toBe('N/A');
    expect(formatUptime(null)).toBe('N/A');
    expect(formatLatency(142.4)).toBe('142 ms');
    expect(formatUptime(99.5)).toBe('99.50%');
  });
});

describe('UI Badges & States', () => {
  it('renders health, severity, and incident status badges', () => {
    render(
      <div>
        <HealthBadge status="operational" />
        <HealthBadge status="down" />
        <SeverityBadge severity="critical" />
        <IncidentStatusBadge status="investigating" />
      </div>
    );
    expect(screen.getByText('Operational')).toBeInTheDocument();
    expect(screen.getByText('Down')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('Investigating')).toBeInTheDocument();
  });

  it('renders EmptyState and ErrorState with retry', async () => {
    const onRetry = vi.fn();
    render(
      <div>
        <EmptyState title="No services" description="Add one" />
        <ErrorState title="Load error" message="Network down" onRetry={onRetry} />
      </div>
    );
    expect(screen.getByText('No services')).toBeInTheDocument();
    expect(screen.getByText('Load error')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('LoginPage validation', () => {
  it('shows validation errors on empty submit', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ error: { message: 'Unauthorized' } }),
    });

    renderWithProviders(<LoginPage />);
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/please enter a valid email/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });
});
