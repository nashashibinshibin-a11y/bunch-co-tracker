import {
  CampaignTotals,
  DashboardMetrics,
  DateFilter,
  Product,
  ProductWithStats,
  TrackerLog,
} from '../types';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function formatINR(value: number, opts?: { showPlus?: boolean }): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const formatted = inrFormatter.format(Math.abs(safe));
  if (safe < 0) return `-${formatted}`;
  if (safe > 0 && opts?.showPlus) return `+${formatted}`;
  return formatted;
}

/** Compact ₹ for tight grids: ₹1.2L, ₹45.3K, ₹980 */
export function formatINRCompact(value: number, opts?: { showPlus?: boolean }): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  let body: string;
  if (abs >= 1_00_00_000) body = `₹${trim(abs / 1_00_00_000)}Cr`;
  else if (abs >= 1_00_000) body = `₹${trim(abs / 1_00_000)}L`;
  else if (abs >= 10_000) body = `₹${trim(abs / 1000)}K`;
  else body = inrFormatter.format(Math.round(abs));
  if (safe < 0 && Math.round(abs) !== 0) return `-${body}`;
  if (safe > 0 && opts?.showPlus) return `+${body}`;
  return body;
}

function trim(n: number): string {
  return n.toFixed(n >= 100 ? 0 : 1).replace(/\.0$/, '');
}

export function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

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
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: '2-digit' }),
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

  if (filter === 'month') {
    return y === now.getFullYear() && m - 1 === now.getMonth();
  }

  // 'week' — calendar week starting Monday
  const entry = new Date(y, m - 1, d, 12);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow = startOfToday.getDay();
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() - (dow === 0 ? 6 : dow - 1));
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);
  return entry >= startOfWeek && entry < endOfWeek;
}

export function campaignNet(log: Pick<TrackerLog, 'revenue' | 'adSpend' | 'productCost' | 'rtoLoss'>): number {
  return (
    toNumber(log.revenue) -
    toNumber(log.adSpend) -
    toNumber(log.productCost) -
    toNumber(log.rtoLoss)
  );
}

function emptyTotals(): CampaignTotals {
  return { revenue: 0, adSpend: 0, productCost: 0, waiting: 0, rtoLoss: 0, net: 0, logCount: 0 };
}

export function sumCampaignLogs(logs: TrackerLog[]): CampaignTotals {
  const t = emptyTotals();
  for (const log of logs) {
    if (log.type !== 'campaign') continue;
    t.revenue += toNumber(log.revenue);
    t.adSpend += toNumber(log.adSpend);
    t.productCost += toNumber(log.productCost);
    t.waiting += toNumber(log.waitingAmount);
    t.rtoLoss += toNumber(log.rtoLoss);
    t.logCount += 1;
  }
  t.net = t.revenue - t.adSpend - t.productCost - t.rtoLoss;
  return t;
}

const CONDITION_ORDER = { scaling: 0, winning: 1, testing: 2, paused: 3 } as const;

/** Per-product totals for the logs inside the current date filter. */
export function buildProductStats(
  products: Product[],
  filteredLogs: TrackerLog[],
  allLogs: TrackerLog[]
): ProductWithStats[] {
  const byProduct = new Map<string, TrackerLog[]>();
  for (const log of filteredLogs) {
    if (log.type !== 'campaign' || !log.productId) continue;
    const list = byProduct.get(log.productId) ?? [];
    list.push(log);
    byProduct.set(log.productId, list);
  }

  const lastDate = new Map<string, string>();
  for (const log of allLogs) {
    if (log.type !== 'campaign' || !log.productId) continue;
    const prev = lastDate.get(log.productId);
    if (!prev || log.date > prev) lastDate.set(log.productId, log.date);
  }

  return products
    .map((p) => ({
      ...p,
      stats: sumCampaignLogs(byProduct.get(p.id) ?? []),
      lastLoggedDate: lastDate.get(p.id),
    }))
    .sort((a, b) => {
      const c = CONDITION_ORDER[a.condition] - CONDITION_ORDER[b.condition];
      if (c !== 0) return c;
      return b.stats.net - a.stats.net;
    });
}

export function computeMetrics(
  filteredLogs: TrackerLog[],
  productStats: ProductWithStats[]
): DashboardMetrics {
  const totals = sumCampaignLogs(filteredLogs);

  let miscTotal = 0;
  let partner1Paid = 0;
  let partner2Paid = 0;
  let storePaid = 0;

  for (const log of filteredLogs) {
    // Out-of-pocket: ad spend on campaign logs, amount on misc expenses
    const outlay =
      log.type === 'campaign' ? toNumber(log.adSpend) : toNumber(log.amount);
    if (log.type === 'misc_expense') miscTotal += outlay;

    if (log.paidBy === 'partner1') partner1Paid += outlay;
    else if (log.paidBy === 'partner2') partner2Paid += outlay;
    else storePaid += outlay;
  }

  const totalSpend = totals.adSpend + totals.productCost + miscTotal;
  const netProfit = totals.revenue - totalSpend - totals.rtoLoss;
  const costBase = totalSpend + totals.rtoLoss;

  let losingProducts = 0;
  let losingBurn = 0;
  for (const p of productStats) {
    if (p.stats.logCount > 0 && p.stats.net < 0) {
      losingProducts += 1;
      losingBurn += Math.abs(p.stats.net);
    }
  }

  return {
    revenue: totals.revenue,
    adSpend: totals.adSpend,
    productCost: totals.productCost,
    miscTotal,
    totalSpend,
    waiting: totals.waiting,
    rtoLoss: totals.rtoLoss,
    netProfit,
    roas: totals.adSpend > 0 ? totals.revenue / totals.adSpend : null,
    roi: costBase > 0 ? (netProfit / costBase) * 100 : null,
    losingProducts,
    losingBurn,
    partner1Paid,
    partner2Paid,
    storePaid,
  };
}
