import React, { useMemo } from 'react';
import { Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import { RtoItem } from '../types';
import { useTracker } from '../context/TrackerContext';
import { DATE_FILTER_LABEL, formatINR, formatRelativeDate } from '../lib/format';
import { DateFilterBar, FoundersCredit } from './ui';

interface RtoScreenProps {
  onAddRto: () => void;
  onEditItem: (item: RtoItem) => void;
}

export const RtoScreen: React.FC<RtoScreenProps> = ({ onAddRto, onEditItem }) => {
  const { rtoItems, products, totals, dateFilter, deleteEntry, updateEntry, showToast } = useTracker();
  const productName = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);

  const byProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of rtoItems) map.set(item.productId, (map.get(item.productId) ?? 0) + item.amount);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [rtoItems]);

  const removeItem = (item: RtoItem) => {
    if (item.source === 'rto') {
      deleteEntry(item.entry.id);
      return;
    }
    // RTO recorded inside a day log → clear just the RTO amount, keep the day log
    const previous = item.entry.rtoLoss;
    updateEntry(item.entry.id, { rtoLoss: undefined });
    showToast('RTO removed from day log', 'neutral', () => updateEntry(item.entry.id, { rtoLoss: previous }));
  };

  return (
    <div className="px-4 pt-3 space-y-3">
      <DateFilterBar />

      <section className="relative overflow-hidden rounded-3xl bg-card border border-line shadow-soft p-5">
        <div className="pointer-events-none absolute -right-14 -top-14 w-44 h-44 rounded-full blur-3xl opacity-70 bg-loss-bg" />
        <div className="relative">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Total RTO Losses</span>
            <span className="text-[11px] font-semibold text-muted">
              {rtoItems.length} {rtoItems.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          <div
            className={`font-display font-extrabold num leading-none mt-3 text-[clamp(28px,9vw,40px)] truncate ${
              totals.rtoLoss > 0 ? 'text-loss' : 'text-navy'
            }`}
          >
            {totals.rtoLoss > 0 ? `-${formatINR(totals.rtoLoss)}` : formatINR(0)}
          </div>
          <p className="text-[11.5px] text-muted mt-2">
            {DATE_FILTER_LABEL[dateFilter]} · already deducted from Net Profit
          </p>
        </div>

        {byProduct.length > 0 && (
          <div className="relative mt-4 pt-3 border-t border-line space-y-2">
            {byProduct.map(([pid, amount]) => (
              <div key={pid} className="flex items-center gap-3 text-[13px]">
                <span className="flex-1 min-w-0 truncate text-navy font-medium">
                  {productName.get(pid) ?? 'Deleted product'}
                </span>
                <div className="w-16 sm:w-24 h-1.5 rounded-full bg-app overflow-hidden shrink-0">
                  <div className="h-full bg-loss" style={{ width: `${(amount / totals.rtoLoss) * 100}%` }} />
                </div>
                <span className="font-bold text-loss num shrink-0 w-20 text-right">-{formatINR(amount)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={onAddRto}
        className="w-full h-13 rounded-2xl bg-brand text-white text-[15px] font-bold shadow-cta inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
      >
        <Plus className="w-5 h-5" strokeWidth={2.75} /> Add RTO Loss
      </button>

      <section className="pt-2">
        <h2 className="font-display text-[15px] font-bold text-navy px-0.5 mb-2">RTO Log</h2>
        {rtoItems.length === 0 ? (
          <div className="p-6 rounded-2xl bg-card border border-line text-center">
            <p className="text-sm font-bold text-navy">No RTO losses · {DATE_FILTER_LABEL[dateFilter]}</p>
            <p className="text-xs text-muted mt-1">Nice! Returned parcels you log here reduce Net Profit.</p>
          </div>
        ) : (
          <ul className="rounded-2xl bg-card border border-line shadow-soft divide-y divide-line overflow-hidden">
            {rtoItems.map((item) => (
              <li key={item.key} className="px-4 py-3 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-loss-bg text-loss flex items-center justify-center shrink-0">
                  <Undo2 className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-bold text-navy truncate">
                    {productName.get(item.productId) ?? 'Deleted product'}
                  </div>
                  <div className="text-[11.5px] text-muted truncate">
                    {formatRelativeDate(item.date)}
                    {item.source === 'daily' ? ' · from day log' : ''}
                    {item.note ? ` · ${item.note}` : ''}
                  </div>
                </div>
                <span className="font-display font-bold text-loss num shrink-0">-{formatINR(item.amount)}</span>
                <div className="flex shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    aria-label="Edit"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#94A3B8] active:bg-app active:text-navy"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item)}
                    aria-label="Delete"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#94A3B8] active:bg-loss-bg active:text-loss"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <FoundersCredit className="pt-5 pb-2" />
    </div>
  );
};
