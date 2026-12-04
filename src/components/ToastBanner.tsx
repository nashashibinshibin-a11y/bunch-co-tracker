import React from 'react';
import { X } from 'lucide-react';
import { useTracker } from '../context/TrackerContext';

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useTracker();
  if (!toast) return null;

  const dot = {
    success: 'bg-profit',
    warning: 'bg-pending',
    danger: 'bg-loss',
    neutral: 'bg-brand',
  }[toast.tone ?? 'neutral'];

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 w-full max-w-[460px] px-4 z-[70] pointer-events-none animate-fade-in"
      style={{ top: 'calc(12px + env(safe-area-inset-top, 0px))' }}
    >
      <div
        role="status"
        className="pointer-events-auto pl-3.5 pr-2 py-2.5 rounded-2xl bg-navy text-white shadow-lift flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
          <span className="text-[13px] font-semibold truncate num">{toast.text}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                dismissToast();
              }}
              className="h-9 px-3.5 rounded-xl bg-brand text-white text-xs font-bold active:scale-95 cursor-pointer"
            >
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss"
            className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 active:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
