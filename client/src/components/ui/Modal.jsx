import { X } from 'lucide-react';
import { useEffect } from 'react';

export function Modal({ open, onClose, title, description, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} rounded-lg border border-[#1F2937] bg-[#111827] shadow-2xl max-h-[90dvh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1F2937] px-5 py-4">
          <div>
            <h2 id="modal-title" className="text-base font-semibold text-[#F8FAFC]">
              {title}
            </h2>
            {description && <p className="mt-1 text-xs text-[#94A3B8]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-2 text-[#94A3B8] hover:bg-[#161E2E] hover:text-[#F8FAFC] min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2 -mt-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
