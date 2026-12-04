import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { DateFilter, ProductStatus } from '../types';
import { DATE_FILTER_LABEL } from '../lib/format';
import { useTracker } from '../context/TrackerContext';

/* ---------- Status ---------- */

export const STATUSES: {
  id: ProductStatus;
  label: string;
  badge: string;
  dot: string;
  chip: string;
}[] = [
  {
    id: 'testing',
    label: 'Testing',
    badge: 'bg-pending-bg text-[#B45309] border-[#FDE68A]',
    dot: 'bg-pending',
    chip: 'bg-pending-bg border-pending text-[#B45309]',
  },
  {
    id: 'winning',
    label: 'Winning',
    badge: 'bg-profit-bg text-[#047857] border-[#A7F3D0]',
    dot: 'bg-profit',
    chip: 'bg-profit-bg border-profit text-[#047857]',
  },
  {
    id: 'scaling',
    label: 'Scaling',
    badge: 'bg-profit-bg text-[#047857] border-[#A7F3D0]',
    dot: 'bg-profit',
    chip: 'bg-profit-bg border-profit text-[#047857]',
  },
  {
    id: 'paused',
    label: 'Paused',
    badge: 'bg-loss-bg text-[#B91C1C] border-[#FECACA]',
    dot: 'bg-loss',
    chip: 'bg-loss-bg border-loss text-[#B91C1C]',
  },
];

export const statusMeta = (s: ProductStatus) => STATUSES.find((x) => x.id === s) ?? STATUSES[0];

export const StatusBadge: React.FC<{ status: ProductStatus }> = ({ status }) => {
  const m = statusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold whitespace-nowrap ${m.badge}`}
    >
      {status === 'scaling' ? <span aria-hidden>↗</span> : <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />}
      {m.label}
    </span>
  );
};

export const StatusPicker: React.FC<{ value: ProductStatus; onChange: (s: ProductStatus) => void }> = ({
  value,
  onChange,
}) => (
  <div className="grid grid-cols-4 gap-1.5">
    {STATUSES.map((s) => (
      <button
        key={s.id}
        type="button"
        onClick={() => onChange(s.id)}
        className={`h-11 px-1 rounded-xl border text-[11.5px] sm:text-[12px] font-bold truncate select-none cursor-pointer transition active:scale-95 ${
          value === s.id ? s.chip : 'bg-card border-line text-muted'
        }`}
      >
        {s.label}
      </button>
    ))}
  </div>
);

/* ---------- Date filter ---------- */

const DATE_OPTIONS: DateFilter[] = ['today', 'week', 'month', 'all'];

export const DateFilterBar: React.FC = () => {
  const { dateFilter, setDateFilter } = useTracker();
  return (
    <div role="tablist" aria-label="Date range" className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#E8EDF4]">
      {DATE_OPTIONS.map((id) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={dateFilter === id}
          onClick={() => setDateFilter(id)}
          className={`h-10 rounded-xl text-[11.5px] sm:text-[12px] font-semibold truncate px-1 select-none cursor-pointer transition active:scale-[0.97] ${
            dateFilter === id ? 'bg-card text-navy shadow-soft' : 'text-muted'
          }`}
        >
          {DATE_FILTER_LABEL[id]}
        </button>
      ))}
    </div>
  );
};

/* ---------- Bottom sheet ---------- */

export const BottomSheet: React.FC<{
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, footer, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop blocks background scroll on iOS */}
      <div
        className="absolute inset-0 bg-navy/40 backdrop-blur-[2px] touch-none animate-fade-in"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-[480px] max-h-[90dvh] bg-app rounded-t-[28px] shadow-lift flex flex-col animate-fade-in overflow-hidden"
      >
        <div className="bg-card rounded-t-[28px] border-b border-line px-5 pt-2.5 pb-3.5 shrink-0">
          <div className="w-10 h-1 rounded-full bg-line mx-auto mb-3" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-bold text-navy truncate">{title}</h2>
              {subtitle && <div className="text-xs text-muted mt-0.5 truncate">{subtitle}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-11 h-11 -mr-1 shrink-0 rounded-full bg-app border border-line flex items-center justify-center text-muted active:bg-line active:scale-95 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          className="overflow-y-auto overscroll-contain touch-pan-y no-scrollbar px-5 pt-4 flex-1"
          style={{
            paddingBottom: footer
              ? '1.25rem'
              : 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          {children}
        </div>

        {footer && (
          <div
            className="shrink-0 bg-card border-t border-line px-5 pt-3"
            style={{ paddingBottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- Form atoms ---------- */

export const digitsOnly = (raw: string) => raw.replace(/\D/g, '').slice(0, 9);

export const FieldLabel: React.FC<{ children: React.ReactNode; hint?: string; htmlFor?: string }> = ({
  children,
  hint,
  htmlFor,
}) => (
  <label htmlFor={htmlFor} className="flex items-center justify-between text-[12px] font-semibold text-muted mb-1.5">
    <span>{children}</span>
    {hint && <span className="font-medium text-[#94A3B8]">{hint}</span>}
  </label>
);

/** Big numeric field. `money` shows a ₹ prefix; otherwise it's a plain count. */
export const NumberField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  money?: boolean;
  hint?: string;
  placeholder?: string;
  tone?: 'default' | 'loss';
}> = ({ label, value, onChange, money, hint, placeholder = '0', tone = 'default' }) => (
  <label
    className={`block rounded-2xl bg-card border border-line shadow-soft px-3.5 py-3 cursor-text select-none transition focus-within:ring-4 ${
      tone === 'loss'
        ? 'focus-within:border-loss focus-within:ring-loss/15'
        : 'focus-within:border-brand focus-within:ring-brand/15'
    }`}
  >
    <span className="flex items-center justify-between text-[11.5px] font-semibold text-muted">
      <span className="truncate">{label}</span>
      {hint && <span className="font-medium text-[#94A3B8] shrink-0 ml-1">{hint}</span>}
    </span>
    <span className="flex items-baseline gap-1 mt-0.5">
      {money && <span className="text-base font-bold text-[#94A3B8]">₹</span>}
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        enterKeyHint="done"
        value={value}
        onChange={(e) => onChange(digitsOnly(e.target.value))}
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent font-display text-[22px] font-bold text-navy num placeholder:text-[#CBD5E1] select-text focus:outline-none"
      />
    </span>
  </label>
);

export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className = '', ...props }) => (
  <input
    {...props}
    className={`w-full h-12 px-3.5 rounded-xl bg-card border border-line text-[16px] text-navy placeholder:text-[#94A3B8] focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition ${className}`}
  />
);

export const PrimaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <button
    {...props}
    className={`w-full h-[52px] rounded-2xl bg-brand text-white text-[15px] font-bold shadow-cta select-none cursor-pointer hover:brightness-105 active:scale-[0.98] active:brightness-95 transition disabled:opacity-50 ${className}`}
  >
    {children}
  </button>
);

export const FoundersCredit: React.FC<{ className?: string }> = ({ className = '' }) => (
  <p className={`text-center text-[11px] text-[#94A3B8] ${className}`}>
    Founders: <span className="font-semibold text-muted">Shibin &amp; Shamil</span>
  </p>
);
