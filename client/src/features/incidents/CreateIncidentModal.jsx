import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

const createIncidentSchema = z.object({
  serviceId: z.string().min(1, 'Please select an associated service'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().max(2000).optional().default(''),
  severity: z.enum(['critical', 'high', 'medium', 'low']),
});

const inputCls =
  'w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none min-h-[44px]';
const labelCls = 'block text-xs font-medium text-[#94A3B8] mb-1.5';
const errCls = 'mt-1 text-xs text-red-400';

export function CreateIncidentModal({ open, onClose, onSubmit, services = [], loading = false }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createIncidentSchema),
    defaultValues: {
      serviceId: services[0]?._id || '',
      title: '',
      description: '',
      severity: 'high',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        serviceId: services[0]?._id || '',
        title: '',
        description: '',
        severity: 'high',
      });
    }
  }, [open, services, reset]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Open Manual Incident"
      description="Create an operational incident for investigation and timeline tracking."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="inc-service" className={labelCls}>
            Affected Service
          </label>
          <select id="inc-service" className={inputCls} {...register('serviceId')}>
            <option value="">Select a service...</option>
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.currentHealth})
              </option>
            ))}
          </select>
          {errors.serviceId && <p className={errCls}>{errors.serviceId.message}</p>}
        </div>

        <div>
          <label htmlFor="inc-title" className={labelCls}>
            Incident Title
          </label>
          <input
            id="inc-title"
            placeholder="e.g. Elevated 5xx errors on checkout endpoint"
            className={inputCls}
            {...register('title')}
          />
          {errors.title && <p className={errCls}>{errors.title.message}</p>}
        </div>

        <div>
          <label htmlFor="inc-severity" className={labelCls}>
            Severity
          </label>
          <select id="inc-severity" className={inputCls} {...register('severity')}>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div>
          <label htmlFor="inc-desc" className={labelCls}>
            Description
          </label>
          <textarea
            id="inc-desc"
            rows={3}
            placeholder="Describe observed impact, symptoms, or initial triage notes..."
            className="w-full rounded-md border border-[#334155] bg-[#0B0F17] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-emerald-500 focus:outline-none"
            {...register('description')}
          />
          {errors.description && <p className={errCls}>{errors.description.message}</p>}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#1F2937] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Open Incident
          </Button>
        </div>
      </form>
    </Modal>
  );
}
