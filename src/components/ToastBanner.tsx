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
      className="fixed left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 z-[60] pointer-events-none animate-fade-in"
      style={{ bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))' }}
    >
      <div
        role="status"
        className="pointer-events-auto pl-3.5 pr-2 py-2 rounded-2xl bg-navy text-white shadow-lift flex items-center justify-between gap-2.5"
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
              className="h-8 px-3 rounded-lg bg-brand text-white text-xs font-bold active:scale-95"
            >
              Undo
            </button>
          )}
          <button type="button" onClick={dismissToast} aria-label="Dismiss" className="p-2 text-white/60">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
