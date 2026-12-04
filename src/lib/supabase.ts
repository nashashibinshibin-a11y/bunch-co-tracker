import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Entry, Product, SupabaseConnectionConfig } from '../types';

const SUPABASE_CONFIG_STORAGE_KEY = 'bunch_co_supabase_config_v1';
export const DEFAULT_WORKSPACE_ID = 'bunch-and-co-main';

export const TABLES = {
  products: 'bunch_products_v4',
  entries: 'bunch_entries_v4',
} as const;

export function getInitialSupabaseConfig(): SupabaseConnectionConfig | null {
  try {
    const saved = localStorage.getItem(SUPABASE_CONFIG_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as SupabaseConnectionConfig;
      if (parsed.url && parsed.anonKey) {
        return {
          url: parsed.url.trim(),
          anonKey: parsed.anonKey.trim(),
          workspaceId: (parsed.workspaceId || DEFAULT_WORKSPACE_ID).trim(),
        };
      }
    }
  } catch {
    // ignore malformed storage
  }

  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  const envWorkspace =
    (import.meta.env.VITE_WORKSPACE_ID as string | undefined) || DEFAULT_WORKSPACE_ID;

  if (
    envUrl &&
    envKey &&
    !envUrl.includes('your-project-id') &&
    !envKey.includes('your-supabase-anon-key')
  ) {
    return { url: envUrl.trim(), anonKey: envKey.trim(), workspaceId: envWorkspace.trim() };
  }
  return null;
}

export function persistSupabaseConfig(config: SupabaseConnectionConfig | null) {
  try {
    if (!config) localStorage.removeItem(SUPABASE_CONFIG_STORAGE_KEY);
    else localStorage.setItem(SUPABASE_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function buildSupabaseClient(config: SupabaseConnectionConfig): SupabaseClient {
  return createClient(config.url, config.anonKey, {
    realtime: { params: { eventsPerSecond: 10 } },
  });
}

/* ---------- Row mappers ---------- */

export interface DbProductRow {
  id: string;
  workspace_id: string;
  name: string;
  selling_price: number;
  supplier_price: number;
  status: Product['status'];
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbEntryRow {
  id: string;
  workspace_id: string;
  kind: Entry['kind'];
  product_id: string;
  date: string;
  note: string | null;
  ad_spend: number | null;
  cod_orders: number | null;
  prepaid_orders: number | null;
  selling_price: number | null;
  supplier_price: number | null;
  rto_loss: number | null;
  revenue_override: number | null;
  supplier_cost_override: number | null;
  amount: number | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

const num = (v: number | null | undefined) =>
  v === null || v === undefined ? undefined : Number(v);

export const productToRow = (p: Product, ws: string): DbProductRow => ({
  id: p.id,
  workspace_id: ws,
  name: p.name,
  selling_price: p.sellingPrice,
  supplier_price: p.supplierPrice,
  status: p.status,
  is_sample: Boolean(p.isSample),
  created_at: p.createdAt,
  updated_at: p.updatedAt,
});

export const rowToProduct = (r: DbProductRow): Product => ({
  id: r.id,
  name: r.name,
  sellingPrice: Number(r.selling_price) || 0,
  supplierPrice: Number(r.supplier_price) || 0,
  status: r.status,
  isSample: Boolean(r.is_sample),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const entryToRow = (e: Entry, ws: string): DbEntryRow => ({
  id: e.id,
  workspace_id: ws,
  kind: e.kind,
  product_id: e.productId,
  date: e.date,
  note: e.note ?? null,
  ad_spend: e.adSpend ?? null,
  cod_orders: e.codOrders ?? null,
  prepaid_orders: e.prepaidOrders ?? null,
  selling_price: e.sellingPrice ?? null,
  supplier_price: e.supplierPrice ?? null,
  rto_loss: e.rtoLoss ?? null,
  revenue_override: e.revenueOverride ?? null,
  supplier_cost_override: e.supplierCostOverride ?? null,
  amount: e.amount ?? null,
  is_sample: Boolean(e.isSample),
  created_at: e.createdAt,
  updated_at: e.updatedAt,
});

export const rowToEntry = (r: DbEntryRow): Entry => ({
  id: r.id,
  kind: r.kind,
  productId: r.product_id,
  date: r.date,
  note: r.note ?? undefined,
  adSpend: num(r.ad_spend),
  codOrders: num(r.cod_orders),
  prepaidOrders: num(r.prepaid_orders),
  sellingPrice: num(r.selling_price),
  supplierPrice: num(r.supplier_price),
  rtoLoss: num(r.rto_loss),
  revenueOverride: num(r.revenue_override),
  supplierCostOverride: num(r.supplier_cost_override),
  amount: num(r.amount),
  isSample: Boolean(r.is_sample),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
