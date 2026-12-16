import { zodResolver } from '@hookform/resolvers/zod';
import { Activity } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { authApi } from '../api/endpoints.js';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await authApi.login(values);
      setUser(res.user);
      toast.success('Welcome back', `Signed in as ${res.user.email}`);
      navigate('/');
    } catch (err) {
      setServerError(err.message || 'Invalid email or password');
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B0F17] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Activity className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#F8FAFC]">
            Sign in to OpsPulse
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Cloud incident & service monitoring control plane
          </p>
        </div>

        <div className="rounded-lg border border-[#1F2937] bg-[#111827] p-6 shadow-xl">
          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="operator@company.com"
                className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none min-h-[44px]"
                {...register('email')}
              />
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none min-h-[44px]"
                {...register('password')}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign In
            </Button>
          </form>

          <div className="mt-5 border-t border-[#1F2937] pt-4 text-center text-xs text-[#94A3B8]">
            Need an operator account?{' '}
            <Link to="/register" className="font-medium text-emerald-400 hover:text-emerald-300">
              Create account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
