import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Condition, PaidBy } from '../types';

/* ---------- Condition badge ---------- */

export const CONDITIONS: {
  id: Condition;
  label: string;
  badge: string;
  dot: string;
  chipActive: string;
}[] = [
  {
    id: 'testing',
    label: 'Testing',
    badge: 'bg-pending-bg text-[#B45309] border-[#FDE68A]',
    dot: 'bg-pending',
    chipActive: 'bg-pending-bg border-pending text-[#B45309]',
  },
  {
    id: 'winning',
    label: 'Winning',
    badge: 'bg-profit-bg text-[#047857] border-[#A7F3D0]',
    dot: 'bg-profit',
    chipActive: 'bg-profit-bg border-profit text-[#047857]',
  },
  {
    id: 'scaling',
    label: 'Scaling',
    badge: 'bg-profit-bg text-[#047857] border-[#A7F3D0]',
    dot: 'bg-profit',
    chipActive: 'bg-profit-bg border-profit text-[#047857]',
  },
  {
    id: 'paused',
    label: 'Paused',
    badge: 'bg-loss-bg text-[#B91C1C] border-[#FECACA]',
    dot: 'bg-loss',
    chipActive: 'bg-loss-bg border-loss text-[#B91C1C]',
  },
];

export const conditionMeta = (c: Condition) => CONDITIONS.find((x) => x.id === c) ?? CONDITIONS[0];

export const ConditionBadge: React.FC<{ condition: Condition; size?: 'sm' | 'md' }> = ({
  condition,
  size = 'sm',
}) => {
  const meta = conditionMeta(condition);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold whitespace-nowrap ${meta.badge} ${
        size === 'sm' ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      {condition === 'scaling' ? (
        <span aria-hidden>↗</span>
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      )}
      {meta.label}
    </span>
  );
};

export const ConditionPicker: React.FC<{
  value: Condition;
  onChange: (c: Condition) => void;
}> = ({ value, onChange }) => (
  <div className="grid grid-cols-4 gap-1.5">
    {CONDITIONS.map((c) => {
      const active = value === c.id;
      return (
        <button
          key={c.id}
          type="button"
          onClick={() => onChange(c.id)}
          className={`h-10 rounded-xl border text-xs font-bold transition active:scale-95 ${
            active ? c.chipActive : 'bg-card border-line text-muted'
          }`}
        >
          {c.label}
        </button>
      );
    })}
  </div>
);

/* ---------- Bottom sheet shell ---------- */

export const BottomSheet: React.FC<{
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  headerExtra?: React.ReactNode;
}> = ({ title, subtitle, onClose, children, headerExtra }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-navy/35 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-[430px] max-h-[92dvh] bg-app rounded-t-[28px] shadow-lift flex flex-col animate-slide-up pb-safe"
      >
        <div className="bg-card rounded-t-[28px] border-b border-line px-5 pt-2.5 pb-3.5 shrink-0">
          <div className="w-10 h-1 rounded-full bg-line mx-auto mb-3" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-bold text-navy truncate">{title}</h2>
              {subtitle && <div className="text-xs text-muted mt-0.5">{subtitle}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 shrink-0 rounded-full bg-app border border-line flex items-center justify-center text-muted hover:text-navy active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {headerExtra}
        </div>
        <div className="overflow-y-auto no-scrollbar px-5 py-4">{children}</div>
      </div>
    </div>
  );
};

/* ---------- Form atoms ---------- */

export function sanitizeAmount(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
}

export const FieldLabel: React.FC<{ children: React.ReactNode; hint?: string }> = ({ children, hint }) => (
  <label className="flex items-center justify-between text-[11.5px] font-semibold text-muted mb-1.5">
    <span>{children}</span>
    {hint && <span className="font-medium text-[#94A3B8]">{hint}</span>}
  </label>
);

export const MoneyInput: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  size?: 'lg' | 'md';
  autoFocus?: boolean;
  tone?: 'default' | 'pending' | 'loss';
}> = ({ label, value, onChange, hint, size = 'md', autoFocus, tone = 'default' }) => {
  const focusRing =
    tone === 'pending'
      ? 'focus-within:border-pending focus-within:ring-pending/15'
      : tone === 'loss'
        ? 'focus-within:border-loss focus-within:ring-loss/15'
        : 'focus-within:border-brand focus-within:ring-brand/15';
  return (
    <div
      className={`rounded-2xl bg-card border border-line shadow-soft px-3.5 transition focus-within:ring-4 ${focusRing} ${
        size === 'lg' ? 'py-3' : 'py-2.5'
      }`}
    >
      <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
        <span>{label}</span>
        {hint && <span className="font-medium text-[#94A3B8]">{hint}</span>}
      </div>
      <div className="flex items-baseline gap-1 mt-0.5">
        <span className={`font-bold text-[#94A3B8] ${size === 'lg' ? 'text-xl' : 'text-base'}`}>₹</span>
        <input
          type="text"
          inputMode="decimal"
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(sanitizeAmount(e.target.value))}
          placeholder="0"
          className={`w-full min-w-0 bg-transparent font-display font-bold text-navy num placeholder:text-[#CBD5E1] focus:outline-none ${
            size === 'lg' ? 'text-[26px]' : 'text-xl'
          }`}
        />
      </div>
    </div>
  );
};

export const PaidByToggle: React.FC<{
  value: PaidBy;
  onChange: (p: PaidBy) => void;
  partner1Name: string;
  partner2Name: string;
}> = ({ value, onChange, partner1Name, partner2Name }) => {
  const options: { id: PaidBy; label: string }[] = [
    { id: 'partner1', label: partner1Name },
    { id: 'partner2', label: partner2Name },
    { id: 'store', label: 'Store' },
  ];
  return (
    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF2F7]">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`h-9 px-2 rounded-lg text-xs font-bold truncate transition ${
            value === o.id ? 'bg-card text-navy shadow-soft' : 'text-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};

export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className = '', ...props }) => (
  <input
    {...props}
    className={`w-full h-11 px-3.5 rounded-xl bg-card border border-line text-sm text-navy placeholder:text-[#94A3B8] focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition ${className}`}
  />
);
