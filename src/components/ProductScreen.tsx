import React, { useMemo } from 'react';
import { Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import { Entry } from '../types';
import { useTracker } from '../context/TrackerContext';
import {
  calcDaily,
  DATE_FILTER_LABEL,
  formatCount,
  formatINR,
  formatINRShort,
  formatRelativeDate,
  sumEntries,
  toNumber,
} from '../lib/format';
import { DateFilterBar, StatusBadge } from './ui';

interface ProductScreenProps {
  productId: string;
  onLogToday: () => void;
  onEditProduct: () => void;
  onEditEntry: (entry: Entry) => void;
  onAddRto: () => void;
}

export const ProductScreen: React.FC<ProductScreenProps> = ({
  productId,
  onLogToday,
  onEditProduct,
  onEditEntry,
  onAddRto,
}) => {
  const { products, filteredEntries, dateFilter, deleteEntry } = useTracker();
  const product = products.find((p) => p.id === productId);

  const productEntries = useMemo(
    () => filteredEntries.filter((e) => e.productId === productId),
    [filteredEntries, productId]
  );
  const t = useMemo(() => sumEntries(productEntries), [productEntries]);

  if (!product) {
    return <p className="p-8 text-center text-sm text-muted">This product was deleted.</p>;
  }

  return (
    <div className="px-4 pt-3 space-y-3">
      {/* Product header */}
      <section className="rounded-2xl bg-card border border-line shadow-soft p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <StatusBadge status={product.status} />
            <p className="text-[12px] text-muted mt-2 num">
              Sell <span className="font-bold text-navy">{formatINR(product.sellingPrice)}</span> · Supplier{' '}
              <span className="font-bold text-navy">{formatINR(product.supplierPrice)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onEditProduct}
            className="h-11 px-4 rounded-full bg-app border border-line text-[13px] font-bold text-navy inline-flex items-center gap-1.5 shrink-0 select-none cursor-pointer active:bg-line active:scale-95 transition"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        </div>
      </section>

      <DateFilterBar />

      {/* Totals */}
      <section className="rounded-2xl bg-card border border-line shadow-soft overflow-hidden">
        <div className="px-4 pt-4 pb-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
            {t.net < 0 ? 'Net Loss' : 'Net Profit'} · {DATE_FILTER_LABEL[dateFilter]}
          </div>
          <div
            className={`font-display text-[clamp(26px,8.5vw,36px)] font-extrabold num leading-tight mt-1 truncate ${
              t.net > 0 ? 'text-profit' : t.net < 0 ? 'text-loss' : 'text-navy'
            }`}
          >
            {formatINR(t.net, { showPlus: t.net > 0 })}
          </div>
        </div>
        <dl className="grid grid-cols-2 border-t border-line text-[13px]">
          <Cell label="Orders" value={`${formatCount(t.orders)}`} sub={`${t.codOrders} COD · ${t.prepaidOrders} Prepaid`} />
          <Cell label="Ad Spend" value={formatINRShort(t.adSpend)} />
          <Cell label="Revenue" value={formatINRShort(t.revenue)} />
          <Cell label="Supplier Cost" value={formatINRShort(t.supplierCost)} />
          <Cell label="RTO Losses" value={formatINRShort(t.rtoLoss)} valueClass={t.rtoLoss > 0 ? 'text-loss' : undefined} />
          <Cell label="Days Logged" value={formatCount(productEntries.filter((e) => e.kind === 'daily').length)} />
        </dl>
      </section>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onClick={onLogToday}
          className="h-13 rounded-2xl bg-brand text-white text-[15px] font-bold shadow-cta inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          <Plus className="w-5 h-5" strokeWidth={2.75} /> Log Today
        </button>
        <button
          type="button"
          onClick={onAddRto}
          className="h-13 px-4 rounded-2xl bg-card border border-[#FECACA] text-loss text-[13px] font-bold inline-flex items-center gap-1.5 active:scale-[0.98] transition"
        >
          <Undo2 className="w-4 h-4" /> RTO
        </button>
      </div>

      {/* Day-by-day feed */}
      <section className="pt-2">
        <h2 className="font-display text-[15px] font-bold text-navy px-0.5 mb-2">Day by Day</h2>
        {productEntries.length === 0 ? (
          <div className="p-6 rounded-2xl bg-card border border-line text-center">
            <p className="text-sm font-bold text-navy">No logs · {DATE_FILTER_LABEL[dateFilter]}</p>
            <p className="text-xs text-muted mt-1">Tap “Log Today” after checking Ads Manager & orders.</p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {productEntries.map((e) =>
              e.kind === 'rto' ? (
                <li
                  key={e.id}
                  className="rounded-2xl bg-card border border-[#FECACA] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-loss-bg text-loss flex items-center justify-center shrink-0">
                      <Undo2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-bold text-navy">{formatRelativeDate(e.date)} · RTO</div>
                      {e.note && <div className="text-[12px] text-muted truncate">{e.note}</div>}
                    </div>
                    <span className="font-display text-[17px] font-bold text-loss num shrink-0">
                      -{formatINR(toNumber(e.amount))}
                    </span>
                  </div>
                  <div className="flex justify-end pt-2 border-t border-line/70">
                    <Actions onEdit={() => onEditEntry(e)} onDelete={() => deleteEntry(e.id)} />
                  </div>
                </li>
              ) : (
                <DayCard key={e.id} entry={e} onEdit={() => onEditEntry(e)} onDelete={() => deleteEntry(e.id)} />
              )
            )}
          </ul>
        )}
      </section>
    </div>
  );
};

const DayCard: React.FC<{ entry: Entry; onEdit: () => void; onDelete: () => void }> = ({ entry, onEdit, onDelete }) => {
  const c = calcDaily(entry);
  return (
    <li className="rounded-2xl bg-card border border-line shadow-soft p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[14px] font-bold text-navy">{formatRelativeDate(entry.date)}</div>
          <div className="text-[12px] text-muted mt-0.5 num">
            {formatCount(toNumber(entry.codOrders))} COD · {formatCount(toNumber(entry.prepaidOrders))} Prepaid
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className={`font-display text-[18px] font-extrabold num leading-tight ${c.net >= 0 ? 'text-profit' : 'text-loss'}`}>
            {formatINR(c.net, { showPlus: c.net > 0 })}
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            {c.net < 0 ? 'Loss' : 'Profit'}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-line text-[12px]">
        <Stat label="Spend" value={formatINRShort(c.adSpend)} />
        <Stat label="Revenue" value={formatINRShort(c.revenue)} />
        <Stat label="RTO" value={c.rtoLoss > 0 ? `-${formatINRShort(c.rtoLoss)}` : '—'} valueClass={c.rtoLoss > 0 ? 'text-loss' : undefined} />
      </div>
      <div className="flex items-center justify-between gap-2 mt-2">
        <span className="text-[11.5px] text-[#94A3B8] truncate">
          {entry.note ?? ''}
          {(entry.revenueOverride !== undefined || entry.supplierCostOverride !== undefined) && (
            <span className="ml-1 text-[10px] font-bold uppercase text-brand">manual</span>
          )}
        </span>
        <Actions onEdit={onEdit} onDelete={onDelete} />
      </div>
    </li>
  );
};

const Actions: React.FC<{ onEdit: () => void; onDelete: () => void }> = ({ onEdit, onDelete }) => (
  <div className="flex gap-2 shrink-0">
    <button
      type="button"
      onClick={onEdit}
      aria-label="Edit"
      className="h-10 px-3 rounded-xl bg-app border border-line text-[12px] font-semibold text-navy inline-flex items-center gap-1.5 select-none cursor-pointer active:bg-line active:scale-95 transition"
    >
      <Pencil className="w-3.5 h-3.5 text-muted" /> Edit
    </button>
    <button
      type="button"
      onClick={onDelete}
      aria-label="Delete"
      className="w-10 h-10 rounded-xl bg-loss-bg border border-[#FECACA] flex items-center justify-center text-loss select-none cursor-pointer active:scale-95 transition"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  </div>
);

const Cell: React.FC<{ label: string; value: string; sub?: string; valueClass?: string }> = ({
  label,
  value,
  sub,
  valueClass,
}) => (
  <div className="px-4 py-3 border-line border-b odd:border-r min-w-0 [&:nth-last-child(-n+2)]:border-b-0">
    <dt className="text-[11px] text-muted">{label}</dt>
    <dd className={`font-display text-[17px] font-bold num truncate ${valueClass ?? 'text-navy'}`}>{value}</dd>
    {sub && <dd className="text-[10.5px] text-[#94A3B8] num truncate">{sub}</dd>}
  </div>
);

const Stat: React.FC<{ label: string; value: string; valueClass?: string }> = ({ label, value, valueClass }) => (
  <div className="min-w-0">
    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">{label}</div>
    <div className={`font-bold num truncate ${valueClass ?? 'text-navy'}`}>{value}</div>
  </div>
);
