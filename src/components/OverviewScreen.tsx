import React from 'react';
import { ChevronRight, Megaphone, PackagePlus, Plus, ShoppingBag, TrendingDown, TrendingUp, Undo2 } from 'lucide-react';
import { ProductWithTotals } from '../types';
import { useTracker } from '../context/TrackerContext';
import { DATE_FILTER_LABEL, formatCount, formatINR, formatINRShort, formatRelativeDate } from '../lib/format';
import { DateFilterBar, FoundersCredit, StatusBadge } from './ui';

interface OverviewScreenProps {
  onOpenProduct: (id: string) => void;
  onNewProduct: () => void;
  onOpenRto: () => void;
}

export const OverviewScreen: React.FC<OverviewScreenProps> = ({ onOpenProduct, onNewProduct, onOpenRto }) => {
  const { totals, productTotals, dateFilter } = useTracker();
  const net = totals.net;
  const isProfit = net > 0;
  const isLoss = net < 0;
  const codPct = totals.orders > 0 ? (totals.codOrders / totals.orders) * 100 : 0;

  return (
    <div className="px-4 pt-3 space-y-3">
      <DateFilterBar />

      {/* Hero: Net Profit / Loss */}
      <section aria-label="Net profit or loss" className="relative overflow-hidden rounded-3xl bg-card border border-line shadow-soft p-5">
        <div
          className={`pointer-events-none absolute -right-14 -top-14 w-44 h-44 rounded-full blur-3xl opacity-70 ${
            isLoss ? 'bg-loss-bg' : isProfit ? 'bg-profit-bg' : 'bg-app'
          }`}
        />
        <div className="relative">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Net Profit / Loss</span>
            <span
              className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11px] font-bold ${
                isProfit ? 'bg-profit-bg text-[#047857]' : isLoss ? 'bg-loss-bg text-[#B91C1C]' : 'bg-app text-muted'
              }`}
            >
              {isProfit ? <TrendingUp className="w-3.5 h-3.5" /> : isLoss ? <TrendingDown className="w-3.5 h-3.5" /> : null}
              {isProfit ? 'Profit' : isLoss ? 'Loss' : 'Even'}
            </span>
          </div>
          <div
            className={`font-display font-extrabold num tracking-tight leading-none mt-3 text-[clamp(28px,9vw,40px)] truncate ${
              isProfit ? 'text-profit' : isLoss ? 'text-loss' : 'text-navy'
            }`}
          >
            {formatINR(net, { showPlus: isProfit })}
          </div>
          <p className="text-[11.5px] text-muted mt-2">{DATE_FILTER_LABEL[dateFilter]} · all products</p>
        </div>
      </section>

      {/* Ad Spend + RTO */}
      <div className="grid grid-cols-2 gap-3">
        <Tile
          icon={<Megaphone className="w-4 h-4" />}
          iconClass="bg-[#FFF1EA] text-brand"
          label="Total Ad Spend"
          value={formatINRShort(totals.adSpend)}
        />
        <Tile
          icon={<Undo2 className="w-4 h-4" />}
          iconClass="bg-loss-bg text-loss"
          label="Total RTO Losses"
          value={formatINRShort(totals.rtoLoss)}
          valueClass={totals.rtoLoss > 0 ? 'text-loss' : undefined}
          onClick={onOpenRto}
        />
      </div>

      {/* Orders */}
      <section aria-label="Total orders" className="rounded-2xl bg-card border border-line shadow-soft p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-navy flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <span className="text-[12px] font-semibold text-muted">Total Orders</span>
          </div>
          <span className="font-display text-[26px] font-bold text-navy num leading-none">{formatCount(totals.orders)}</span>
        </div>
        <div className="h-2 rounded-full bg-app overflow-hidden flex mt-3.5">
          <div className="bg-navy transition-all" style={{ width: `${codPct}%` }} />
          <div className="bg-brand transition-all" style={{ width: `${totals.orders > 0 ? 100 - codPct : 0}%` }} />
        </div>
        <div className="flex items-center justify-between mt-2 text-[12px]">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="w-2 h-2 rounded-full bg-navy" /> COD
            <span className="font-bold text-navy num">{formatCount(totals.codOrders)}</span>
          </span>
          <span className="flex items-center gap-1.5 text-muted">
            <span className="w-2 h-2 rounded-full bg-brand" /> Prepaid
            <span className="font-bold text-navy num">{formatCount(totals.prepaidOrders)}</span>
          </span>
        </div>
      </section>

      {/* Products */}
      <section aria-label="Products" className="pt-3">
        <div className="flex items-center justify-between gap-2 px-0.5 mb-2.5">
          <h2 className="font-display text-[16px] font-bold text-navy">
            Products <span className="text-muted font-semibold text-sm">({productTotals.length})</span>
          </h2>
          <button
            type="button"
            onClick={onNewProduct}
            className="h-11 px-4 rounded-full bg-brand text-white text-[13px] font-bold inline-flex items-center gap-1.5 shadow-cta select-none cursor-pointer active:scale-95 transition"
          >
            <Plus className="w-4 h-4" strokeWidth={2.75} /> New Product
          </button>
        </div>

        {productTotals.length === 0 ? (
          <button
            type="button"
            onClick={onNewProduct}
            className="w-full p-7 rounded-2xl border-2 border-dashed border-line bg-card text-center active:scale-[0.99] transition"
          >
            <PackagePlus className="w-7 h-7 text-brand mx-auto" />
            <p className="text-sm font-bold text-navy mt-2">Add your first product</p>
            <p className="text-xs text-muted mt-0.5">1 campaign = 1 product. Log its numbers daily.</p>
          </button>
        ) : (
          <div className="space-y-2.5">
            {productTotals.map((p) => (
              <ProductCard key={p.id} product={p} onClick={() => onOpenProduct(p.id)} />
            ))}
          </div>
        )}
      </section>

      <FoundersCredit className="pt-5 pb-2" />
    </div>
  );
};

const Tile: React.FC<{
  icon: React.ReactNode;
  iconClass: string;
  label: string;
  value: string;
  valueClass?: string;
  onClick?: () => void;
}> = ({ icon, iconClass, label, value, valueClass, onClick }) => {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={`text-left rounded-2xl bg-card border border-line shadow-soft p-4 min-w-0 ${
        onClick ? 'active:scale-[0.98] transition' : ''
      }`}
    >
      <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconClass}`}>{icon}</span>
      <div className="text-[12px] font-semibold text-muted mt-3 truncate">{label}</div>
      <div className={`font-display text-[clamp(19px,6vw,24px)] font-bold num leading-tight mt-0.5 truncate ${valueClass ?? 'text-navy'}`}>
        {value}
      </div>
    </Comp>
  );
};

const ProductCard: React.FC<{ product: ProductWithTotals; onClick: () => void }> = ({ product, onClick }) => {
  const t = product.totals;
  const hasData = t.orders > 0 || t.adSpend > 0 || t.rtoLoss > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-2xl bg-card border border-line shadow-soft p-4 active:scale-[0.99] transition ${
        product.status === 'paused' ? 'opacity-80' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold text-navy truncate">{product.name}</h3>
          <p className="text-[11px] text-[#94A3B8] mt-0.5 truncate num">
            {formatINR(product.sellingPrice)} sell · {formatINR(product.supplierPrice)} cost
            {product.lastLogDate ? ` · ${formatRelativeDate(product.lastLogDate)}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <StatusBadge status={product.status} />
          <ChevronRight className="w-4 h-4 text-[#CBD5E1]" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-line">
        <Mini label="Orders" value={hasData ? formatCount(t.orders) : '—'} />
        <Mini label="Spend" value={hasData ? formatINRShort(t.adSpend) : '—'} />
        <Mini
          label={t.net < 0 ? 'Net Loss' : 'Net Profit'}
          value={hasData ? formatINRShort(t.net, { showPlus: true }) : '—'}
          valueClass={!hasData ? undefined : t.net >= 0 ? 'text-profit' : 'text-loss'}
          right
        />
      </div>
    </button>
  );
};

const Mini: React.FC<{ label: string; value: string; valueClass?: string; right?: boolean }> = ({
  label,
  value,
  valueClass,
  right,
}) => (
  <div className={`min-w-0 ${right ? 'text-right' : ''}`}>
    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] truncate">{label}</div>
    <div className={`text-[15px] font-display font-bold num mt-0.5 truncate ${valueClass ?? 'text-navy'}`}>{value}</div>
  </div>
);
