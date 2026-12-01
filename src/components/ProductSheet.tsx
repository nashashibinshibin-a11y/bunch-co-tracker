import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { TrackerLog } from '../types';
import { useTracker } from '../context/TrackerContext';
import { campaignNet, DATE_FILTER_LABEL, formatINR, formatRelativeDate } from '../lib/format';
import { BottomSheet, ConditionBadge, ConditionPicker, FieldLabel, TextInput } from './ui';

interface ProductSheetProps {
  productId: string;
  onClose: () => void;
  onLogResult: (productId: string) => void;
  onEditLog: (log: TrackerLog) => void;
}

export const ProductSheet: React.FC<ProductSheetProps> = ({ productId, onClose, onLogResult, onEditLog }) => {
  const { productStats, logs, dateFilter, updateProduct, deleteProduct, deleteLog, showToast } = useTracker();
  const product = productStats.find((p) => p.id === productId);
  const [name, setName] = useState(product?.name ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const history = useMemo(
    () => logs.filter((l) => l.type === 'campaign' && l.productId === productId),
    [logs, productId]
  );

  if (!product) return null;
  const { stats } = product;
  const roas = stats.adSpend > 0 ? stats.revenue / stats.adSpend : null;

  const saveName = () => {
    const clean = name.trim();
    if (clean && clean !== product.name) {
      updateProduct(product.id, { name: clean });
      showToast('Renamed', 'success');
    } else {
      setName(product.name);
    }
  };

  return (
    <BottomSheet
      title={product.name}
      subtitle={<ConditionBadge condition={product.condition} />}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div>
          <FieldLabel>Update condition</FieldLabel>
          <ConditionPicker
            value={product.condition}
            onChange={(c) => {
              if (c === product.condition) return;
              updateProduct(product.id, { condition: c });
              showToast(`Marked as ${c.charAt(0).toUpperCase() + c.slice(1)}`, c === 'paused' ? 'danger' : 'success');
            }}
          />
        </div>

        {/* Numbers */}
        <div className="rounded-2xl bg-card border border-line shadow-soft overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-3.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Numbers · {DATE_FILTER_LABEL[dateFilter]}
            </span>
            <span className="text-[11px] text-[#94A3B8]">
              {stats.logCount} {stats.logCount === 1 ? 'log' : 'logs'}
            </span>
          </div>
          <div className="px-4 pt-1 pb-3.5 flex items-end justify-between">
            <div className={`font-display text-[30px] font-extrabold num ${stats.net >= 0 ? 'text-profit' : 'text-loss'}`}>
              {formatINR(stats.net, { showPlus: stats.net > 0 })}
            </div>
            <div className="text-right pb-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted">ROAS</div>
              <div className="font-display font-bold text-navy num">{roas === null ? '—' : `${roas.toFixed(2)}x`}</div>
            </div>
          </div>
          <dl className="grid grid-cols-2 border-t border-line text-sm">
            {[
              ['Revenue', stats.revenue, 'text-navy'],
              ['Ad Spend', stats.adSpend, 'text-navy'],
              ['Product Cost', stats.productCost, 'text-navy'],
              ['Waiting', stats.waiting, stats.waiting > 0 ? 'text-[#B45309]' : 'text-navy'],
              ['RTO / Loss', stats.rtoLoss, stats.rtoLoss > 0 ? 'text-loss' : 'text-navy'],
              ['Total Spend', stats.adSpend + stats.productCost, 'text-navy'],
            ].map(([label, value, cls], i) => (
              <div
                key={label as string}
                className={`px-4 py-2.5 flex items-center justify-between border-line ${i % 2 === 0 ? 'border-r' : ''} ${
                  i < 4 ? 'border-b' : ''
                }`}
              >
                <dt className="text-[11.5px] text-muted">{label}</dt>
                <dd className={`font-semibold num ${cls}`}>{formatINR(value as number)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <button
          type="button"
          onClick={() => onLogResult(product.id)}
          className="w-full h-12 rounded-2xl bg-brand text-white text-sm font-bold shadow-cta flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          <Plus className="w-4 h-4" strokeWidth={2.75} /> Log new result
        </button>

        {/* History */}
        <div>
          <FieldLabel>History · All time</FieldLabel>
          {history.length === 0 ? (
            <p className="text-xs text-muted p-4 rounded-2xl bg-card border border-line text-center">No results logged yet.</p>
          ) : (
            <ul className="rounded-2xl bg-card border border-line shadow-soft divide-y divide-line">
              {history.map((log) => {
                const net = campaignNet(log);
                return (
                  <li key={log.id} className="flex items-center gap-2 px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-navy">{formatRelativeDate(log.date)}</div>
                      <div className="text-[11px] text-muted truncate num">
                        Rev {formatINR(log.revenue ?? 0)} · Ads {formatINR(log.adSpend ?? 0)}
                        {log.note ? ` · ${log.note}` : ''}
                      </div>
                    </div>
                    <span className={`text-sm font-display font-bold num ${net >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {formatINR(net, { showPlus: net > 0 })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditLog(log)}
                      aria-label="Edit result"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-navy hover:bg-app"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLog(log.id)}
                      aria-label="Delete result"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-loss hover:bg-loss-bg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Rename + delete */}
        <div>
          <FieldLabel>Product / campaign name</FieldLabel>
          <TextInput
            value={name}
            maxLength={48}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (!confirmDelete) {
              setConfirmDelete(true);
              window.setTimeout(() => setConfirmDelete(false), 3000);
              return;
            }
            deleteProduct(product.id);
            onClose();
          }}
          className={`w-full h-11 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            confirmDelete ? 'bg-loss text-white border-loss' : 'bg-card text-loss border-[#FECACA]'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          {confirmDelete ? `Tap again to delete product + ${history.length} logs` : 'Delete product'}
        </button>
      </div>
    </BottomSheet>
  );
};
