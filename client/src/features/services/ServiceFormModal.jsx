import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

const serviceFormSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(100),
  description: z.string().trim().max(500).optional().default(''),
  url: z.string().trim().url('Enter a valid HTTP or HTTPS URL'),
  category: z.enum(['api', 'web', 'database', 'auth', 'payment', 'worker', 'integration', 'other']),
  intervalSeconds: z.coerce.number().int().min(15, 'Min 15s').max(86400, 'Max 86400s'),
  timeoutMs: z.coerce.number().int().min(500, 'Min 500ms').max(30000, 'Max 30000ms'),
  expectedStatus: z.coerce.number().int().min(100).max(599),
  latencyWarningMs: z.coerce.number().int().min(50, 'Min 50ms').max(30000, 'Max 30000ms'),
  monitoringEnabled: z.boolean(),
});

const inputCls =
  'w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none min-h-[44px]';
const labelCls = 'block text-xs font-medium text-[#94A3B8] mb-1.5';
const errCls = 'mt-1 text-xs text-red-400';

export function ServiceFormModal({ open, onClose, onSubmit, initialData = null, loading = false }) {
  const isEdit = Boolean(initialData);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: '',
      description: '',
      url: '',
      category: 'api',
      intervalSeconds: 60,
      timeoutMs: 5000,
      expectedStatus: 200,
      latencyWarningMs: 1000,
      monitoringEnabled: true,
    },
  });

  useEffect(() => {
    if (open) {
      if (initialData) {
        reset({
          name: initialData.name || '',
          description: initialData.description || '',
          url: initialData.url || '',
          category: initialData.category || 'api',
          intervalSeconds: initialData.intervalSeconds ?? 60,
          timeoutMs: initialData.timeoutMs ?? 5000,
          expectedStatus: initialData.expectedStatus ?? 200,
          latencyWarningMs: initialData.latencyWarningMs ?? 1000,
          monitoringEnabled: initialData.monitoringEnabled ?? true,
        });
      } else {
        reset({
          name: '',
          description: '',
          url: '',
          category: 'api',
          intervalSeconds: 60,
          timeoutMs: 5000,
          expectedStatus: 200,
          latencyWarningMs: 1000,
          monitoringEnabled: true,
        });
      }
    }
  }, [open, initialData, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Monitored Service' : 'Register Monitored Service'}
      description="Configure an HTTP/HTTPS endpoint for automated health checks and incident detection."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="svc-name" className={labelCls}>
              Service Name
            </label>
            <input
              id="svc-name"
              placeholder="e.g. Payments API"
              className={inputCls}
              {...register('name')}
            />
            {errors.name && <p className={errCls}>{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="svc-category" className={labelCls}>
              Category
            </label>
            <select id="svc-category" className={inputCls} {...register('category')}>
              <option value="api">API</option>
              <option value="web">Web</option>
              <option value="auth">Auth</option>
              <option value="payment">Payment</option>
              <option value="database">Database</option>
              <option value="worker">Worker</option>
              <option value="integration">Integration</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="svc-url" className={labelCls}>
            Endpoint URL (HTTP/HTTPS)
          </label>
          <input
            id="svc-url"
            type="url"
            placeholder="https://api.yourdomain.com/health"
            className={`${inputCls} font-mono text-xs`}
            {...register('url')}
          />
          {errors.url && <p className={errCls}>{errors.url.message}</p>}
        </div>

        <div>
          <label htmlFor="svc-desc" className={labelCls}>
            Description
          </label>
          <textarea
            id="svc-desc"
            rows={2}
            placeholder="Optional description of what this endpoint serves"
            className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none"
            {...register('description')}
          />
          {errors.description && <p className={errCls}>{errors.description.message}</p>}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="svc-interval" className={labelCls}>
              Interval (s)
            </label>
            <input
              id="svc-interval"
              type="number"
              className={`${inputCls} font-mono`}
              {...register('intervalSeconds')}
            />
            {errors.intervalSeconds && <p className={errCls}>{errors.intervalSeconds.message}</p>}
          </div>

          <div>
            <label htmlFor="svc-timeout" className={labelCls}>
              Timeout (ms)
            </label>
            <input
              id="svc-timeout"
              type="number"
              className={`${inputCls} font-mono`}
              {...register('timeoutMs')}
            />
            {errors.timeoutMs && <p className={errCls}>{errors.timeoutMs.message}</p>}
          </div>

          <div>
            <label htmlFor="svc-status" className={labelCls}>
              Expected HTTP
            </label>
            <input
              id="svc-status"
              type="number"
              className={`${inputCls} font-mono`}
              {...register('expectedStatus')}
            />
            {errors.expectedStatus && <p className={errCls}>{errors.expectedStatus.message}</p>}
          </div>

          <div>
            <label htmlFor="svc-latency" className={labelCls}>
              Warn Latency (ms)
            </label>
            <input
              id="svc-latency"
              type="number"
              className={`${inputCls} font-mono`}
              {...register('latencyWarningMs')}
            />
            {errors.latencyWarningMs && <p className={errCls}>{errors.latencyWarningMs.message}</p>}
          </div>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer pt-1">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[#334155] bg-[#0B0F17] text-emerald-500 focus:ring-emerald-500"
            {...register('monitoringEnabled')}
          />
          <span className="text-sm text-[#F8FAFC]">Enable automated monitoring immediately</span>
        </label>

        <div className="flex items-center justify-end gap-3 border-t border-[#1F2937] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {isEdit ? 'Save Changes' : 'Create Service'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
