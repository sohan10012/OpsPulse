import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { accountApi } from '../api/endpoints.js';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const inputCls =
  'w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none min-h-[44px]';

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '' },
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const profileMut = useMutation({
    mutationFn: accountApi.updateProfile,
    onSuccess: (data) => {
      setUser(data.user);
      toast.success('Profile updated');
    },
    onError: (err) => toast.error('Update failed', err.message),
  });

  const passwordMut = useMutation({
    mutationFn: ({ currentPassword, newPassword }) =>
      accountApi.updatePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      passwordForm.reset();
      toast.success('Password updated');
    },
    onError: (err) => toast.error('Password update failed', err.message),
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">Account Settings</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Manage your operator profile and authentication credentials.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Operator Profile"
          description="Your display name is recorded on incident timelines and audit logs."
        />
        <CardBody>
          <form
            onSubmit={profileForm.handleSubmit((v) => profileMut.mutate(v))}
            className="space-y-4 max-w-md"
          >
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Email</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className={`${inputCls} opacity-60 cursor-not-allowed`}
              />
            </div>
            <div>
              <label htmlFor="settings-name" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Full Name
              </label>
              <input
                id="settings-name"
                className={inputCls}
                {...profileForm.register('name')}
              />
              {profileForm.formState.errors.name && (
                <p className="mt-1 text-xs text-red-400">
                  {profileForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <Button type="submit" loading={profileMut.isPending}>
              <User className="h-4 w-4" />
              Save Profile
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Change Password"
          description="Update your password. Sessions remain active until expiration."
        />
        <CardBody>
          <form
            onSubmit={passwordForm.handleSubmit((v) => passwordMut.mutate(v))}
            className="space-y-4 max-w-md"
          >
            <div>
              <label htmlFor="cur-pw" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Current Password
              </label>
              <input
                id="cur-pw"
                type="password"
                className={inputCls}
                {...passwordForm.register('currentPassword')}
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="mt-1 text-xs text-red-400">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="new-pw" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                New Password
              </label>
              <input
                id="new-pw"
                type="password"
                className={inputCls}
                {...passwordForm.register('newPassword')}
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="mt-1 text-xs text-red-400">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="conf-pw" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="conf-pw"
                type="password"
                className={inputCls}
                {...passwordForm.register('confirmPassword')}
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-400">
                  {passwordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
            <Button type="submit" variant="secondary" loading={passwordMut.isPending}>
              <KeyRound className="h-4 w-4" />
              Update Password
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
