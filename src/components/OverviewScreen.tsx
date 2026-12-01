import React from 'react';
import {
  ChevronRight,
  Clock3,
  PackagePlus,
  ReceiptIndianRupee,
  TrendingDown,
  TrendingUp,
  Undo2,
  Wallet,
} from 'lucide-react';
import { ProductWithStats } from '../types';
import { useTracker } from '../context/TrackerContext';
import { DATE_FILTER_LABEL, formatINR, formatINRCompact, formatRelativeDate } from '../lib/format';
import { ConditionBadge } from './ui';

interface OverviewScreenProps {
  onOpenProduct: (id: string) => void;
  onAddResult: () => void;
}

export const OverviewScreen: React.FC<OverviewScreenProps> = ({ onOpenProduct, onAddResult }) => {
  const { metrics, productStats, dateFilter, setDateFilter, logs, filteredLogs } = useTracker();

  const net = metrics.netProfit;
  const isProfit = net > 0;
  const isLoss = net < 0;

  return (
    <div className="px-4 pt-4 pb-32 space-y-3">
      {filteredLogs.length === 0 && logs.length > 0 && (
        <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-line shadow-soft">
          <p className="text-xs text-muted">
            Nothing logged for <span className="font-semibold text-navy">{DATE_FILTER_LABEL[dateFilter]}</span> yet.
          </p>
          <button
            type="button"
            onClick={() => setDateFilter('all')}
            className="shrink-0 h-8 px-3 rounded-full bg-navy text-white text-xs font-bold active:scale-95 transition"
          >
            Show All Time
          </button>
        </div>
      )}

      {/* ---------- Hero: Net Profit / Loss ---------- */}
      <section aria-label="Net profit or loss" className="relative overflow-hidden rounded-3xl bg-card border border-line shadow-soft p-5">
        <div
          className={`pointer-events-none absolute -right-16 -top-16 w-48 h-48 rounded-full blur-3xl opacity-60 ${
            isLoss ? 'bg-loss-bg' : isProfit ? 'bg-profit-bg' : 'bg-app'
          }`}
        />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Net Profit / Loss</span>
            <span
              className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11px] font-bold ${
                isProfit
                  ? 'bg-profit-bg text-[#047857]'
                  : isLoss
                    ? 'bg-loss-bg text-[#B91C1C]'
                    : 'bg-app text-muted'
              }`}
            >
              {isProfit ? <TrendingUp className="w-3.5 h-3.5" /> : isLoss ? <TrendingDown className="w-3.5 h-3.5" /> : null}
              {isProfit ? 'In Profit' : isLoss ? 'In Loss' : 'Break-even'}
            </span>
          </div>

          <div className="flex items-end justify-between gap-3 mt-2">
            <div
              className={`font-display font-extrabold num tracking-tight leading-none text-[38px] ${
                isProfit ? 'text-profit' : isLoss ? 'text-loss' : 'text-navy'
              }`}
            >
              {formatINR(net, { showPlus: isProfit })}
            </div>
            <div className="flex gap-1.5 shrink-0 pb-1">
              <div className="text-right px-2.5 py-1.5 rounded-xl bg-app border border-line">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-muted">ROAS</div>
                <div className="text-sm font-display font-bold text-navy num">
                  {metrics.roas === null ? '—' : `${metrics.roas.toFixed(2)}x`}
                </div>
              </div>
              <div className="text-right px-2.5 py-1.5 rounded-xl bg-app border border-line">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-muted">ROI</div>
                <div
                  className={`text-sm font-display font-bold num ${
                    metrics.roi === null ? 'text-navy' : metrics.roi >= 0 ? 'text-profit' : 'text-loss'
                  }`}
                >
                  {metrics.roi === null ? '—' : `${metrics.roi >= 0 ? '+' : ''}${Math.round(metrics.roi)}%`}
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11.5px] text-muted mt-3 num">
            {formatINR(metrics.revenue)} revenue − {formatINR(metrics.totalSpend)} spend
            {metrics.rtoLoss > 0 && <> − {formatINR(metrics.rtoLoss)} RTO</>}
          </p>
        </div>
      </section>

      {/* ---------- 2x2 metric grid ---------- */}
      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3">
        <MetricTile
          icon={<ReceiptIndianRupee className="w-4 h-4" />}
          iconClass="bg-[#EEF2FF] text-navy"
          label="Total Revenue"
          value={formatINRCompact(metrics.revenue)}
          sub={`${metrics.roas === null ? '—' : `${metrics.roas.toFixed(1)}x`} on ads`}
        />
        <MetricTile
          icon={<Wallet className="w-4 h-4" />}
          iconClass="bg-[#FFF1EA] text-brand"
          label="Total Spend"
          value={formatINRCompact(metrics.totalSpend)}
          sub={`Ads ${formatINRCompact(metrics.adSpend)} · COGS ${formatINRCompact(metrics.productCost)}${
            metrics.miscTotal > 0 ? ` · Misc ${formatINRCompact(metrics.miscTotal)}` : ''
          }`}
        />
        <MetricTile
          icon={<Clock3 className="w-4 h-4" />}
          iconClass="bg-pending-bg text-pending"
          label="Waiting / Pending"
          value={formatINRCompact(metrics.waiting)}
          valueClass={metrics.waiting > 0 ? 'text-[#B45309]' : undefined}
          sub="COD & settlements due"
        />
        <MetricTile
          icon={<Undo2 className="w-4 h-4" />}
          iconClass="bg-loss-bg text-loss"
          label="Total Loss / RTO"
          value={formatINRCompact(metrics.rtoLoss)}
          valueClass={metrics.rtoLoss > 0 ? 'text-loss' : undefined}
          sub={
            metrics.losingProducts > 0
              ? `${metrics.losingProducts} losing · ${formatINRCompact(metrics.losingBurn)} burn`
              : 'No losing campaigns'
          }
        />
      </section>

      {/* ---------- Product condition list ---------- */}
      <section aria-label="Product condition" className="pt-2">
        <div className="flex items-center justify-between px-1 mb-2.5">
          <h2 className="font-display text-[15px] font-bold text-navy">Product Condition</h2>
          <span className="text-[11px] font-medium text-muted">
            {productStats.length} {productStats.length === 1 ? 'campaign' : 'campaigns'} · {DATE_FILTER_LABEL[dateFilter]}
          </span>
        </div>

        {productStats.length === 0 ? (
          <button
            type="button"
            onClick={onAddResult}
            className="w-full p-6 rounded-2xl border-2 border-dashed border-line bg-card text-center active:scale-[0.99] transition"
          >
            <PackagePlus className="w-6 h-6 text-brand mx-auto" />
            <p className="text-sm font-bold text-navy mt-2">Add your first product</p>
            <p className="text-xs text-muted mt-0.5">Log a campaign result to start tracking its condition.</p>
          </button>
        ) : (
          <div className="space-y-2.5">
            {productStats.map((p) => (
              <ProductCard key={p.id} product={p} onClick={() => onOpenProduct(p.id)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const MetricTile: React.FC<{
  icon: React.ReactNode;
  iconClass: string;
  label: string;
  value: string;
  valueClass?: string;
  sub: string;
}> = ({ icon, iconClass, label, value, valueClass, sub }) => (
  <div className="rounded-2xl bg-card border border-line shadow-soft p-3.5 min-w-0">
    <div className="flex items-center gap-2">
      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}>{icon}</span>
      <span className="text-[11px] font-semibold text-muted leading-tight">{label}</span>
    </div>
    <div className={`font-display text-[22px] font-bold num mt-2 leading-none truncate ${valueClass ?? 'text-navy'}`}>
      {value}
    </div>
    <div className="text-[10.5px] text-[#94A3B8] mt-1.5 truncate num">{sub}</div>
  </div>
);

const ProductCard: React.FC<{ product: ProductWithStats; onClick: () => void }> = ({ product, onClick }) => {
  const { stats } = product;
  const spend = stats.adSpend + stats.productCost;
  const hasData = stats.logCount > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-2xl bg-card border border-line shadow-soft p-3.5 active:scale-[0.99] transition hover:border-[#CBD5E1] ${
        product.condition === 'paused' ? 'opacity-80' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[14px] font-bold text-navy truncate">{product.name}</h3>
          <p className="text-[10.5px] text-[#94A3B8] mt-0.5">
            {product.lastLoggedDate ? `Last logged ${formatRelativeDate(product.lastLoggedDate)}` : 'No results logged yet'}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <ConditionBadge condition={product.condition} />
          <ChevronRight className="w-4 h-4 text-[#CBD5E1]" />
        </div>
      </div>

      <div className="grid grid-cols-3 mt-3 pt-3 border-t border-line/80">
        <MiniStat label="Spend" value={hasData ? formatINRCompact(spend) : '—'} />
        <MiniStat label="Revenue" value={hasData ? formatINRCompact(stats.revenue) : '—'} />
        <MiniStat
          label={stats.net < 0 ? 'Net Loss' : 'Net Profit'}
          value={hasData ? formatINRCompact(stats.net, { showPlus: true }) : '—'}
          valueClass={!hasData ? undefined : stats.net >= 0 ? 'text-profit' : 'text-loss'}
          align="right"
        />
      </div>
    </button>
  );
};

const MiniStat: React.FC<{ label: string; value: string; valueClass?: string; align?: 'left' | 'right' }> = ({
  label,
  value,
  valueClass,
  align = 'left',
}) => (
  <div className={align === 'right' ? 'text-right' : ''}>
    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">{label}</div>
    <div className={`text-[14px] font-display font-bold num mt-0.5 ${valueClass ?? 'text-navy'}`}>{value}</div>
  </div>
);
