import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Product,
  SupabaseConnectionConfig,
  TrackerLog,
  WorkspaceSettings,
} from '../types';

const SUPABASE_CONFIG_STORAGE_KEY = 'bunch_co_supabase_config_v1';
export const DEFAULT_WORKSPACE_ID = 'bunch-and-co-main';

export const TABLES = {
  products: 'bunch_products',
  logs: 'bunch_logs',
  settings: 'bunch_settings',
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
  condition: Product['condition'];
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbLogRow {
  id: string;
  workspace_id: string;
  type: TrackerLog['type'];
  date: string;
  note: string | null;
  is_sample: boolean;
  product_id: string | null;
  revenue: number | null;
  ad_spend: number | null;
  product_cost: number | null;
  waiting_amount: number | null;
  rto_loss: number | null;
  amount: number | null;
  category: TrackerLog['category'] | null;
  paid_by: TrackerLog['paidBy'] | null;
  created_at: string;
  updated_at: string;
}

export interface DbSettingsRow {
  workspace_id: string;
  pin: string;
  is_default_pin: boolean;
  partner1_name: string;
  partner2_name: string;
  updated_at: string;
}

const numOrUndef = (v: number | null) => (v === null || v === undefined ? undefined : Number(v));

export function productToRow(p: Product, workspaceId: string): DbProductRow {
  return {
    id: p.id,
    workspace_id: workspaceId,
    name: p.name,
    condition: p.condition,
    is_sample: Boolean(p.isSample),
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

export function rowToProduct(r: DbProductRow): Product {
  return {
    id: r.id,
    name: r.name,
    condition: r.condition,
    isSample: Boolean(r.is_sample),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function logToRow(l: TrackerLog, workspaceId: string): DbLogRow {
  return {
    id: l.id,
    workspace_id: workspaceId,
    type: l.type,
    date: l.date,
    note: l.note ?? null,
    is_sample: Boolean(l.isSample),
    product_id: l.productId ?? null,
    revenue: l.revenue ?? null,
    ad_spend: l.adSpend ?? null,
    product_cost: l.productCost ?? null,
    waiting_amount: l.waitingAmount ?? null,
    rto_loss: l.rtoLoss ?? null,
    amount: l.amount ?? null,
    category: l.category ?? null,
    paid_by: l.paidBy ?? null,
    created_at: l.createdAt,
    updated_at: l.updatedAt,
  };
}

export function rowToLog(r: DbLogRow): TrackerLog {
  return {
    id: r.id,
    type: r.type,
    date: r.date,
    note: r.note ?? undefined,
    isSample: Boolean(r.is_sample),
    productId: r.product_id ?? undefined,
    revenue: numOrUndef(r.revenue),
    adSpend: numOrUndef(r.ad_spend),
    productCost: numOrUndef(r.product_cost),
    waitingAmount: numOrUndef(r.waiting_amount),
    rtoLoss: numOrUndef(r.rto_loss),
    amount: numOrUndef(r.amount),
    category: r.category ?? undefined,
    paidBy: r.paid_by ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function settingsToRow(s: WorkspaceSettings, workspaceId: string): DbSettingsRow {
  return {
    workspace_id: workspaceId,
    pin: s.pin,
    is_default_pin: s.isDefaultPin,
    partner1_name: s.partner1Name,
    partner2_name: s.partner2Name,
    updated_at: s.updatedAt,
  };
}

export function rowToSettings(r: DbSettingsRow): WorkspaceSettings {
  return {
    pin: r.pin || '1234',
    isDefaultPin: Boolean(r.is_default_pin),
    partner1Name: r.partner1_name || 'Partner 1',
    partner2Name: r.partner2_name || 'Partner 2',
    updatedAt: r.updated_at,
  };
}
