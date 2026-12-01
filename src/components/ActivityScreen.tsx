import React, { useMemo } from 'react';
import { Megaphone, Pencil, Plus, Receipt, Scale, Trash2 } from 'lucide-react';
import { ActivityFilter, PaidBy, TrackerLog } from '../types';
import { useTracker } from '../context/TrackerContext';
import { campaignNet, DATE_FILTER_LABEL, formatINR, formatRelativeDate } from '../lib/format';
import { ConditionBadge } from './ui';

interface ActivityScreenProps {
  filter: ActivityFilter;
  onFilterChange: (f: ActivityFilter) => void;
  onEditLog: (log: TrackerLog) => void;
  onQuickAdd: () => void;
}

const FILTERS: { id: ActivityFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'campaign', label: 'Campaigns' },
  { id: 'misc_expense', label: 'Expenses' },
];

export const ActivityScreen: React.FC<ActivityScreenProps> = ({ filter, onFilterChange, onEditLog, onQuickAdd }) => {
  const { filteredLogs, products, settings, deleteLog, dateFilter } = useTracker();

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const visible = filteredLogs.filter((l) => filter === 'all' || l.type === filter);

  // Group by date for a clean feed
  const groups = useMemo(() => {
    const out: { date: string; items: TrackerLog[] }[] = [];
    for (const log of visible) {
      const last = out[out.length - 1];
      if (last && last.date === log.date) last.items.push(log);
      else out.push({ date: log.date, items: [log] });
    }
    return out;
  }, [visible]);

  const paidByLabel = (p?: PaidBy) =>
    p === 'partner1' ? settings.partner1Name : p === 'partner2' ? settings.partner2Name : 'Store';

  return (
    <div className="px-4 pt-4 pb-32 space-y-3.5">
      <PartnerLedger />

      <div role="tablist" aria-label="Activity filter" className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#E8EDF4]">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => onFilterChange(f.id)}
            className={`h-8 rounded-lg text-xs font-bold transition ${
              filter === f.id ? 'bg-card text-navy shadow-soft' : 'text-muted'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="p-8 rounded-2xl bg-card border border-line shadow-soft text-center">
          <p className="text-sm font-bold text-navy">Nothing logged · {DATE_FILTER_LABEL[dateFilter]}</p>
          <p className="text-xs text-muted mt-1">Tap + to log a campaign result or a misc expense.</p>
          <button
            type="button"
            onClick={onQuickAdd}
            className="mt-4 h-9 px-4 rounded-full bg-brand text-white text-xs font-bold inline-flex items-center gap-1 shadow-cta"
          >
            <Plus className="w-3.5 h-3.5" /> Quick Add
          </button>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.date}>
            <h3 className="px-1 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              {formatRelativeDate(g.date)}
            </h3>
            <ul className="rounded-2xl bg-card border border-line shadow-soft divide-y divide-line overflow-hidden">
              {g.items.map((log) => {
                const isCampaign = log.type === 'campaign';
                const product = log.productId ? productById.get(log.productId) : undefined;
                const net = isCampaign ? campaignNet(log) : -(log.amount ?? 0);

                return (
                  <li key={log.id} className="px-3.5 py-3">
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${
                          isCampaign ? 'bg-[#EEF2FF] text-navy' : 'bg-[#FFF1EA] text-brand'
                        }`}
                      >
                        {isCampaign ? <Megaphone className="w-4 h-4" /> : <Receipt className="w-4 h-4" />}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[13.5px] font-bold text-navy truncate">
                            {isCampaign ? product?.name ?? 'Deleted product' : log.category ?? 'Misc'}
                          </span>
                          {isCampaign && product && <ConditionBadge condition={product.condition} />}
                          {log.isSample && (
                            <span className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8] bg-app border border-line rounded px-1">
                              Sample
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-muted mt-0.5 num leading-snug">
                          {isCampaign ? (
                            <>
                              Rev {formatINR(log.revenue ?? 0)} · Ads {formatINR(log.adSpend ?? 0)} · COGS{' '}
                              {formatINR(log.productCost ?? 0)}
                              {(log.waitingAmount ?? 0) > 0 && (
                                <span className="text-[#B45309]"> · Waiting {formatINR(log.waitingAmount ?? 0)}</span>
                              )}
                              {(log.rtoLoss ?? 0) > 0 && (
                                <span className="text-loss"> · RTO {formatINR(log.rtoLoss ?? 0)}</span>
                              )}
                            </>
                          ) : (
                            <>Paid by {paidByLabel(log.paidBy)}</>
                          )}
                        </p>
                        {log.note && <p className="text-[11.5px] text-[#94A3B8] mt-0.5 truncate">{log.note}</p>}
                      </div>

                      <div className="text-right shrink-0">
                        <div
                          className={`font-display text-[15px] font-bold num ${
                            isCampaign ? (net >= 0 ? 'text-profit' : 'text-loss') : 'text-navy'
                          }`}
                        >
                          {formatINR(net, { showPlus: isCampaign && net > 0 })}
                        </div>
                        <div className="flex justify-end gap-0.5 mt-1">
                          <button
                            type="button"
                            onClick={() => onEditLog(log)}
                            aria-label="Edit"
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-navy hover:bg-app active:scale-95"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLog(log.id)}
                            aria-label="Delete"
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-loss hover:bg-loss-bg active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
};

/* ---------- Partner Ledger ---------- */

const PartnerLedger: React.FC = () => {
  const { metrics, settings, dateFilter } = useTracker();
  const p1 = metrics.partner1Paid;
  const p2 = metrics.partner2Paid;
  const store = metrics.storePaid;
  const diff = Math.abs(p1 - p2) / 2;

  let headline = 'Nothing paid out of pocket';
  let tone = 'bg-app text-muted border-line';
  if (diff >= 1) {
    const [payer, owed] = p1 > p2 ? [settings.partner2Name, settings.partner1Name] : [settings.partner1Name, settings.partner2Name];
    headline = `${payer} owes ${owed} ${formatINR(diff)}`;
    tone = 'bg-[#FFF1EA] text-navy border-[#FED7C3]';
  } else if (p1 > 0) {
    headline = `All square — ${formatINR(p1)} each`;
    tone = 'bg-profit-bg text-[#047857] border-[#A7F3D0]';
  }

  const total = p1 + p2 + store;
  const pct = (v: number) => (total > 0 ? `${(v / total) * 100}%` : '0%');

  return (
    <section aria-label="Partner ledger" className="rounded-2xl bg-card border border-line shadow-soft p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-brand" />
          <h2 className="font-display text-[15px] font-bold text-navy">Partner Ledger</h2>
        </div>
        <span className="text-[11px] text-muted">Out of pocket · {DATE_FILTER_LABEL[dateFilter]}</span>
      </div>

      {/* Split bar */}
      <div className="h-2 rounded-full bg-app overflow-hidden flex mb-3">
        <div className="bg-navy" style={{ width: pct(p1) }} />
        <div className="bg-brand" style={{ width: pct(p2) }} />
        <div className="bg-[#CBD5E1]" style={{ width: pct(store) }} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { label: settings.partner1Name, value: p1, dot: 'bg-navy' },
          { label: settings.partner2Name, value: p2, dot: 'bg-brand' },
          { label: 'Store Account', value: store, dot: 'bg-[#CBD5E1]' },
        ].map((x) => (
          <div key={x.label} className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              <span className={`w-2 h-2 rounded-full shrink-0 ${x.dot}`} />
              <span className="truncate">{x.label}</span>
            </div>
            <div className="font-display text-[16px] font-bold text-navy num mt-0.5">{formatINR(x.value)}</div>
          </div>
        ))}
      </div>

      <div className={`mt-3 px-3 py-2 rounded-xl border text-xs font-bold num ${tone}`}>
        {headline}
        {diff >= 1 && <span className="font-medium text-muted"> · to split 50/50</span>}
      </div>
    </section>
  );
};
