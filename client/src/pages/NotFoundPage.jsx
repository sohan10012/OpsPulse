import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';

export function NotFoundPage() {
  return (
    <div className="min-h-[70dvh] flex flex-col items-center justify-center px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#161E2E] text-amber-400">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-[#F8FAFC]">Page not found</h1>
      <p className="mt-1.5 max-w-md text-sm text-[#94A3B8]">
        The route you requested does not exist or has been moved.
      </p>
      <Link to="/" className="mt-6">
        <Button>Return to Overview</Button>
      </Link>
    </div>
  );
}
