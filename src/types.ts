export type ProductStatus = 'testing' | 'winning' | 'scaling' | 'paused';

export type EntryKind = 'daily' | 'rto';

export type DateFilter = 'today' | 'week' | 'month' | 'all';

/** 1 campaign = 1 product */
export interface Product {
  id: string;
  name: string;
  sellingPrice: number;
  supplierPrice: number;
  status: ProductStatus;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Either a daily log for a product (kind = 'daily') or a standalone RTO loss (kind = 'rto').
 * Daily logs snapshot the unit prices at the time of logging so editing a product's
 * prices later never rewrites history.
 */
export interface Entry {
  id: string;
  kind: EntryKind;
  productId: string;
  /** YYYY-MM-DD local date */
  date: string;
  note?: string;

  // Daily log
  adSpend?: number;
  codOrders?: number;
  prepaidOrders?: number;
  sellingPrice?: number;
  supplierPrice?: number;
  rtoLoss?: number;
  /** Manual overrides — when set they replace the auto-calculated value */
  revenueOverride?: number;
  supplierCostOverride?: number;

  // Standalone RTO loss
  amount?: number;

  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Totals {
  adSpend: number;
  codOrders: number;
  prepaidOrders: number;
  orders: number;
  revenue: number;
  supplierCost: number;
  rtoLoss: number;
  /** revenue − supplier cost − ad spend − RTO losses */
  net: number;
}

export interface ProductWithTotals extends Product {
  totals: Totals;
  lastLogDate?: string;
}

/** A single row in the RTO Losses log (standalone RTO entry or RTO from a daily log). */
export interface RtoItem {
  key: string;
  entry: Entry;
  productId: string;
  date: string;
  amount: number;
  note?: string;
  source: 'rto' | 'daily';
}

export interface SupabaseConnectionConfig {
  url: string;
  anonKey: string;
  workspaceId: string;
}

export type SyncStatus = 'local' | 'connecting' | 'live' | 'error';
