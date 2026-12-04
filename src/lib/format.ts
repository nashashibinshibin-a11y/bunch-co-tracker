import { DateFilter, Entry, Product, ProductWithTotals, RtoItem, Totals } from '../types';

/* ---------- Money ---------- */

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(value: number, opts?: { showPlus?: boolean }): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const body = inr.format(Math.abs(safe));
  if (safe < 0) return `-${body}`;
  if (safe > 0 && opts?.showPlus) return `+${body}`;
  return body;
}

/** Full value under ₹1L, compact above it (₹1.2L, ₹3.4Cr) so tiles never overflow small screens. */
export function formatINRShort(value: number, opts?: { showPlus?: boolean }): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  if (abs < 1_00_000) return formatINR(safe, opts);
  const body =
    abs >= 1_00_00_000
      ? `₹${trimDecimal(abs / 1_00_00_000)}Cr`
      : `₹${trimDecimal(abs / 1_00_000)}L`;
  if (safe < 0) return `-${body}`;
  if (opts?.showPlus) return `+${body}`;
  return body;
}

function trimDecimal(n: number): string {
  const s = n.toFixed(n >= 100 ? 0 : n >= 10 ? 1 : 2);
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

export const formatCount = (n: number) => new Intl.NumberFormat('en-IN').format(Math.round(n));

export function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/* ---------- Dates ---------- */

export function getLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysAgoDateString(daysAgo: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateString(d);
}

export function formatRelativeDate(dateStr: string): string {
  if (dateStr === getLocalDateString()) return 'Today';
  if (dateStr === getDaysAgoDateString(1)) return 'Yesterday';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  const sameYear = dt.getFullYear() === new Date().getFullYear();
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export const DATE_FILTER_LABEL: Record<DateFilter, string> = {
  today: 'Today',
  week: 'This Week',
  month: 'This Month',
  all: 'All Time',
};

export function matchesDateFilter(dateStr: string, filter: DateFilter): boolean {
  if (filter === 'all') return true;
  const now = new Date();
  if (filter === 'today') return dateStr === getLocalDateString(now);

  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return true;
  if (filter === 'month') return y === now.getFullYear() && m - 1 === now.getMonth();

  // 'week' = calendar week starting Monday
  const entry = new Date(y, m - 1, d, 12);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow = today.getDay();
  const start = new Date(today);
  start.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return entry >= start && entry < end;
}

/* ---------- Business math ---------- */

export interface DailyCalc {
  orders: number;
  autoRevenue: number;
  autoSupplierCost: number;
  revenue: number;
  supplierCost: number;
  adSpend: number;
  rtoLoss: number;
  net: number;
}

/** Revenue = orders × selling price, Supplier cost = orders × supplier price, unless overridden. */
export function calcDaily(input: {
  adSpend?: number;
  codOrders?: number;
  prepaidOrders?: number;
  sellingPrice?: number;
  supplierPrice?: number;
  rtoLoss?: number;
  revenueOverride?: number;
  supplierCostOverride?: number;
}): DailyCalc {
  const orders = toNumber(input.codOrders) + toNumber(input.prepaidOrders);
  const autoRevenue = orders * toNumber(input.sellingPrice);
  const autoSupplierCost = orders * toNumber(input.supplierPrice);
  const revenue = input.revenueOverride ?? autoRevenue;
  const supplierCost = input.supplierCostOverride ?? autoSupplierCost;
  const adSpend = toNumber(input.adSpend);
  const rtoLoss = toNumber(input.rtoLoss);
  return {
    orders,
    autoRevenue,
    autoSupplierCost,
    revenue,
    supplierCost,
    adSpend,
    rtoLoss,
    net: revenue - supplierCost - adSpend - rtoLoss,
  };
}

export const emptyTotals = (): Totals => ({
  adSpend: 0,
  codOrders: 0,
  prepaidOrders: 0,
  orders: 0,
  revenue: 0,
  supplierCost: 0,
  rtoLoss: 0,
  net: 0,
});

export function sumEntries(entries: Entry[]): Totals {
  const t = emptyTotals();
  for (const e of entries) {
    if (e.kind === 'rto') {
      t.rtoLoss += toNumber(e.amount);
      continue;
    }
    const c = calcDaily(e);
    t.adSpend += c.adSpend;
    t.codOrders += toNumber(e.codOrders);
    t.prepaidOrders += toNumber(e.prepaidOrders);
    t.revenue += c.revenue;
    t.supplierCost += c.supplierCost;
    t.rtoLoss += c.rtoLoss;
  }
  t.orders = t.codOrders + t.prepaidOrders;
  t.net = t.revenue - t.supplierCost - t.adSpend - t.rtoLoss;
  return t;
}

const STATUS_ORDER = { scaling: 0, winning: 1, testing: 2, paused: 3 } as const;

export function buildProductTotals(
  products: Product[],
  filteredEntries: Entry[],
  allEntries: Entry[]
): ProductWithTotals[] {
  const byProduct = new Map<string, Entry[]>();
  for (const e of filteredEntries) {
    const list = byProduct.get(e.productId) ?? [];
    list.push(e);
    byProduct.set(e.productId, list);
  }
  const last = new Map<string, string>();
  for (const e of allEntries) {
    if (e.kind !== 'daily') continue;
    const prev = last.get(e.productId);
    if (!prev || e.date > prev) last.set(e.productId, e.date);
  }
  return products
    .map((p) => ({
      ...p,
      totals: sumEntries(byProduct.get(p.id) ?? []),
      lastLogDate: last.get(p.id),
    }))
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        b.totals.net - a.totals.net ||
        a.name.localeCompare(b.name)
    );
}

export function buildRtoItems(entries: Entry[]): RtoItem[] {
  const items: RtoItem[] = [];
  for (const e of entries) {
    if (e.kind === 'rto' && toNumber(e.amount) > 0) {
      items.push({
        key: e.id,
        entry: e,
        productId: e.productId,
        date: e.date,
        amount: toNumber(e.amount),
        note: e.note,
        source: 'rto',
      });
    } else if (e.kind === 'daily' && toNumber(e.rtoLoss) > 0) {
      items.push({
        key: `${e.id}-rto`,
        entry: e,
        productId: e.productId,
        date: e.date,
        amount: toNumber(e.rtoLoss),
        note: e.note,
        source: 'daily',
      });
    }
  }
  return items;
}
