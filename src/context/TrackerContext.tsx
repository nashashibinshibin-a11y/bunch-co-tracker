import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  Condition,
  DashboardMetrics,
  DateFilter,
  Product,
  ProductWithStats,
  SupabaseConnectionConfig,
  SyncStatus,
  TrackerLog,
  WorkspaceSettings,
} from '../types';
import { buildProductStats, computeMetrics, matchesDateFilter } from '../lib/format';
import { createSampleData, DEFAULT_SETTINGS } from '../lib/sampleData';
import {
  buildSupabaseClient,
  DbLogRow,
  DbProductRow,
  DbSettingsRow,
  DEFAULT_WORKSPACE_ID,
  getInitialSupabaseConfig,
  logToRow,
  persistSupabaseConfig,
  productToRow,
  rowToLog,
  rowToProduct,
  rowToSettings,
  settingsToRow,
  TABLES,
} from '../lib/supabase';

const PRODUCTS_KEY = 'bunch_co_products_v2';
const LOGS_KEY = 'bunch_co_logs_v2';
const SETTINGS_KEY = 'bunch_co_settings_v2';
const SEEDED_KEY = 'bunch_co_seeded_v2';
const SESSION_UNLOCK_KEY = 'bunch_co_unlocked_session_v1';
const BROADCAST_NAME = 'bunch_co_tracker_local_v2';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'warning' | 'danger' | 'neutral';
  undoAction?: () => void;
}

type LogDraft = Omit<TrackerLog, 'id' | 'createdAt' | 'updatedAt'>;

interface TrackerContextValue {
  products: Product[];
  logs: TrackerLog[];
  filteredLogs: TrackerLog[];
  productStats: ProductWithStats[];
  metrics: DashboardMetrics;
  settings: WorkspaceSettings;
  dateFilter: DateFilter;
  setDateFilter: (f: DateFilter) => void;

  isUnlocked: boolean;
  unlockWithPin: (pin: string) => boolean;
  lockApp: () => void;

  createProduct: (name: string, condition: Condition) => Product;
  updateProduct: (id: string, patch: Partial<Pick<Product, 'name' | 'condition'>>) => void;
  deleteProduct: (id: string) => void;

  addLog: (draft: LogDraft) => TrackerLog;
  updateLog: (id: string, patch: Partial<TrackerLog>) => void;
  deleteLog: (id: string) => void;

  updateSettings: (patch: Partial<WorkspaceSettings>) => void;
  clearSampleData: () => void;
  restoreSampleData: () => void;
  hasSampleData: boolean;

  syncStatus: SyncStatus;
  syncError: string | null;
  supabaseConfig: SupabaseConnectionConfig | null;
  saveSupabaseConfig: (config: SupabaseConnectionConfig) => void;
  disconnectSupabase: () => void;

  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone'], undo?: () => void) => void;
  dismissToast: () => void;
}

const TrackerContext = createContext<TrackerContextValue | null>(null);

/* ---------- helpers ---------- */

const newId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const sortLogs = (list: TrackerLog[]) =>
  [...list].sort((a, b) =>
    a.date !== b.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)
  );

const sortProducts = (list: Product[]) =>
  [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx === -1) return [item, ...list];
  const next = [...list];
  next[idx] = item;
  return next;
}

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function loadInitialData(): { products: Product[]; logs: TrackerLog[] } {
  const products = readJSON<Product[]>(PRODUCTS_KEY);
  const logs = readJSON<TrackerLog[]>(LOGS_KEY);
  if (Array.isArray(products) && Array.isArray(logs)) {
    return { products: sortProducts(products), logs: sortLogs(logs) };
  }
  if (!localStorage.getItem(SEEDED_KEY)) {
    const sample = createSampleData();
    writeJSON(PRODUCTS_KEY, sample.products);
    writeJSON(LOGS_KEY, sample.logs);
    try {
      localStorage.setItem(SEEDED_KEY, 'true');
    } catch {
      // ignore
    }
    return { products: sortProducts(sample.products), logs: sortLogs(sample.logs) };
  }
  return { products: [], logs: [] };
}

function loadInitialSettings(): WorkspaceSettings {
  const parsed = readJSON<Partial<WorkspaceSettings>>(SETTINGS_KEY);
  if (!parsed) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    pin: typeof parsed.pin === 'string' && /^\d{4}$/.test(parsed.pin) ? parsed.pin : DEFAULT_SETTINGS.pin,
  };
}

/* ---------- provider ---------- */

export const TrackerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(loadInitialData, []);
  const [products, setProducts] = useState<Product[]>(initial.products);
  const [logs, setLogs] = useState<TrackerLog[]>(initial.logs);
  const [settings, setSettings] = useState<WorkspaceSettings>(loadInitialSettings);
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConnectionConfig | null>(
    getInitialSupabaseConfig
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    getInitialSupabaseConfig() ? 'connecting' : 'local'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const clientRef = useRef<SupabaseClient | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const toastTimer = useRef<number | null>(null);

  const productsRef = useRef(products);
  productsRef.current = products;
  const logsRef = useRef(logs);
  logsRef.current = logs;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const workspaceRef = useRef(supabaseConfig?.workspaceId ?? DEFAULT_WORKSPACE_ID);
  workspaceRef.current = supabaseConfig?.workspaceId ?? DEFAULT_WORKSPACE_ID;

  /* ----- toast ----- */

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = null;
    setToast(null);
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'neutral', undoAction?: () => void) => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      setToast({ id: newId(), text, tone, undoAction });
      toastTimer.current = window.setTimeout(() => setToast(null), undoAction ? 4500 : 2600);
    },
    []
  );

  /* ----- remote write helpers (no-ops in local mode) ----- */

  const reportRemoteError = useCallback((message: string) => {
    setSyncStatus('error');
    setSyncError(message);
  }, []);

  const upsertRemote = useCallback(
    async (table: string, rows: object[]) => {
      const client = clientRef.current;
      if (!client || rows.length === 0) return;
      const { error } = await client.from(table).upsert(rows);
      if (error) reportRemoteError(error.message);
    },
    [reportRemoteError]
  );

  const deleteRemote = useCallback(
    async (table: string, ids: string[]) => {
      const client = clientRef.current;
      if (!client || ids.length === 0) return;
      const { error } = await client
        .from(table)
        .delete()
        .eq('workspace_id', workspaceRef.current)
        .in('id', ids);
      if (error) reportRemoteError(error.message);
    },
    [reportRemoteError]
  );

  const pushProducts = useCallback(
    (list: Product[]) =>
      void upsertRemote(TABLES.products, list.map((p) => productToRow(p, workspaceRef.current))),
    [upsertRemote]
  );
  const pushLogs = useCallback(
    (list: TrackerLog[]) =>
      void upsertRemote(TABLES.logs, list.map((l) => logToRow(l, workspaceRef.current))),
    [upsertRemote]
  );

  /* ----- local commit (state + storage + cross-tab broadcast) ----- */

  const commitProducts = useCallback((updater: (prev: Product[]) => Product[]) => {
    const next = sortProducts(updater(productsRef.current));
    productsRef.current = next;
    setProducts(next);
    writeJSON(PRODUCTS_KEY, next);
    broadcastRef.current?.postMessage({ kind: 'products', data: next });
  }, []);

  const commitLogs = useCallback((updater: (prev: TrackerLog[]) => TrackerLog[]) => {
    const next = sortLogs(updater(logsRef.current));
    logsRef.current = next;
    setLogs(next);
    writeJSON(LOGS_KEY, next);
    broadcastRef.current?.postMessage({ kind: 'logs', data: next });
  }, []);

  /* ----- cross-tab sync (works without Supabase) ----- */

  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(BROADCAST_NAME);
      broadcastRef.current = ch;
      ch.onmessage = (ev) => {
        const msg = ev.data as { kind?: string; data?: unknown };
        if (msg?.kind === 'products' && Array.isArray(msg.data)) setProducts(msg.data as Product[]);
        if (msg?.kind === 'logs' && Array.isArray(msg.data)) setLogs(msg.data as TrackerLog[]);
        if (msg?.kind === 'settings' && msg.data) setSettings(msg.data as WorkspaceSettings);
      };
    }
    return () => {
      broadcastRef.current?.close();
      broadcastRef.current = null;
    };
  }, []);

  /* ----- Supabase bootstrap + realtime ----- */

  useEffect(() => {
    if (!supabaseConfig) {
      clientRef.current = null;
      setSyncStatus('local');
      setSyncError(null);
      return;
    }

    let cancelled = false;
    const ws = supabaseConfig.workspaceId || DEFAULT_WORKSPACE_ID;
    const client = buildSupabaseClient(supabaseConfig);
    clientRef.current = client;
    setSyncStatus('connecting');
    setSyncError(null);

    const applyRemoteProducts = (next: Product[]) => {
      const sorted = sortProducts(next);
      productsRef.current = sorted;
      setProducts(sorted);
      writeJSON(PRODUCTS_KEY, sorted);
    };
    const applyRemoteLogs = (next: TrackerLog[]) => {
      const sorted = sortLogs(next);
      logsRef.current = sorted;
      setLogs(sorted);
      writeJSON(LOGS_KEY, sorted);
    };

    (async () => {
      try {
        const [pRes, lRes, sRes] = await Promise.all([
          client.from(TABLES.products).select('*').eq('workspace_id', ws),
          client.from(TABLES.logs).select('*').eq('workspace_id', ws),
          client.from(TABLES.settings).select('*').eq('workspace_id', ws).maybeSingle(),
        ]);
        if (cancelled) return;
        const err = pRes.error || lRes.error || sRes.error;
        if (err) throw new Error(err.message);

        const remoteProducts = (pRes.data ?? []) as DbProductRow[];
        const remoteLogs = (lRes.data ?? []) as DbLogRow[];

        if (remoteProducts.length === 0 && remoteLogs.length === 0) {
          // Fresh workspace → seed it with whatever this phone has
          await Promise.all([
            client.from(TABLES.products).upsert(productsRef.current.map((p) => productToRow(p, ws))),
            client.from(TABLES.logs).upsert(logsRef.current.map((l) => logToRow(l, ws))),
          ]);
        } else {
          applyRemoteProducts(remoteProducts.map(rowToProduct));
          applyRemoteLogs(remoteLogs.map(rowToLog));
        }

        if (sRes.data) {
          const s = rowToSettings(sRes.data as DbSettingsRow);
          setSettings(s);
          writeJSON(SETTINGS_KEY, s);
        } else {
          await client.from(TABLES.settings).upsert(settingsToRow(settingsRef.current, ws));
        }

        if (!cancelled) {
          setSyncStatus('live');
          setSyncError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setSyncStatus('error');
          setSyncError(e instanceof Error ? e.message : 'Could not reach Supabase — using local storage.');
        }
      }
    })();

    const channel = client
      .channel(`bunch-sync-${ws}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: TABLES.products, filter: `workspace_id=eq.${ws}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const id = (payload.old as { id?: string })?.id;
            if (id) applyRemoteProducts(productsRef.current.filter((p) => p.id !== id));
          } else {
            applyRemoteProducts(upsertById(productsRef.current, rowToProduct(payload.new as DbProductRow)));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: TABLES.logs, filter: `workspace_id=eq.${ws}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const id = (payload.old as { id?: string })?.id;
            if (id) applyRemoteLogs(logsRef.current.filter((l) => l.id !== id));
          } else {
            applyRemoteLogs(upsertById(logsRef.current, rowToLog(payload.new as DbLogRow)));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: TABLES.settings, filter: `workspace_id=eq.${ws}` },
        (payload) => {
          if (payload.eventType !== 'DELETE') {
            const s = rowToSettings(payload.new as DbSettingsRow);
            setSettings(s);
            writeJSON(SETTINGS_KEY, s);
          }
        }
      )
      .subscribe((status) => {
        if (!cancelled && status === 'SUBSCRIBED') {
          setSyncStatus((curr) => (curr === 'error' ? curr : 'live'));
        }
      });

    return () => {
      cancelled = true;
      client.removeChannel(channel);
    };
  }, [supabaseConfig]);

  /* ----- products ----- */

  const createProduct = useCallback(
    (name: string, condition: Condition): Product => {
      const clean = name.trim();
      const existing = productsRef.current.find(
        (p) => p.name.toLowerCase() === clean.toLowerCase()
      );
      const now = new Date().toISOString();
      if (existing) {
        if (existing.condition === condition) return existing;
        const updated = { ...existing, condition, updatedAt: now };
        commitProducts((prev) => upsertById(prev, updated));
        pushProducts([updated]);
        return updated;
      }
      const product: Product = { id: newId(), name: clean, condition, createdAt: now, updatedAt: now };
      commitProducts((prev) => [...prev, product]);
      pushProducts([product]);
      return product;
    },
    [commitProducts, pushProducts]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Pick<Product, 'name' | 'condition'>>) => {
      const current = productsRef.current.find((p) => p.id === id);
      if (!current) return;
      const updated: Product = {
        ...current,
        ...patch,
        name: patch.name !== undefined ? patch.name.trim() || current.name : current.name,
        updatedAt: new Date().toISOString(),
      };
      commitProducts((prev) => upsertById(prev, updated));
      pushProducts([updated]);
    },
    [commitProducts, pushProducts]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const product = productsRef.current.find((p) => p.id === id);
      if (!product) return;
      const relatedLogs = logsRef.current.filter((l) => l.productId === id);

      commitProducts((prev) => prev.filter((p) => p.id !== id));
      commitLogs((prev) => prev.filter((l) => l.productId !== id));
      void deleteRemote(TABLES.logs, relatedLogs.map((l) => l.id));
      void deleteRemote(TABLES.products, [id]);

      showToast(`Deleted "${product.name}"`, 'neutral', () => {
        commitProducts((prev) => upsertById(prev, product));
        commitLogs((prev) => [...relatedLogs, ...prev.filter((l) => l.productId !== id)]);
        pushProducts([product]);
        pushLogs(relatedLogs);
      });
    },
    [commitLogs, commitProducts, deleteRemote, pushLogs, pushProducts, showToast]
  );

  /* ----- logs ----- */

  const addLog = useCallback(
    (draft: LogDraft): TrackerLog => {
      const now = new Date().toISOString();
      const log: TrackerLog = { ...draft, id: newId(), createdAt: now, updatedAt: now };
      commitLogs((prev) => [log, ...prev]);
      pushLogs([log]);
      return log;
    },
    [commitLogs, pushLogs]
  );

  const updateLog = useCallback(
    (id: string, patch: Partial<TrackerLog>) => {
      const current = logsRef.current.find((l) => l.id === id);
      if (!current) return;
      const updated: TrackerLog = { ...current, ...patch, id, updatedAt: new Date().toISOString() };
      commitLogs((prev) => upsertById(prev, updated));
      pushLogs([updated]);
    },
    [commitLogs, pushLogs]
  );

  const deleteLog = useCallback(
    (id: string) => {
      const removed = logsRef.current.find((l) => l.id === id);
      if (!removed) return;
      commitLogs((prev) => prev.filter((l) => l.id !== id));
      void deleteRemote(TABLES.logs, [id]);
      showToast('Entry deleted', 'neutral', () => {
        commitLogs((prev) => upsertById(prev, removed));
        pushLogs([removed]);
      });
    },
    [commitLogs, deleteRemote, pushLogs, showToast]
  );

  /* ----- settings ----- */

  const updateSettings = useCallback(
    (patch: Partial<WorkspaceSettings>) => {
      const next: WorkspaceSettings = {
        ...settingsRef.current,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      settingsRef.current = next;
      setSettings(next);
      writeJSON(SETTINGS_KEY, next);
      broadcastRef.current?.postMessage({ kind: 'settings', data: next });
      void upsertRemote(TABLES.settings, [settingsToRow(next, workspaceRef.current)]);
    },
    [upsertRemote]
  );

  /* ----- sample data ----- */

  const clearSampleData = useCallback(() => {
    const sampleLogs = logsRef.current.filter((l) => l.isSample);
    // Keep a sample product if real (non-sample) results were logged against it
    const productsWithRealLogs = new Set(
      logsRef.current.filter((l) => !l.isSample && l.productId).map((l) => l.productId)
    );
    const sampleProducts = productsRef.current.filter(
      (p) => p.isSample && !productsWithRealLogs.has(p.id)
    );
    const count = sampleLogs.length + sampleProducts.length;
    if (count === 0) return;

    const sampleLogIds = new Set(sampleLogs.map((l) => l.id));
    const sampleProductIds = new Set(sampleProducts.map((p) => p.id));
    commitLogs((prev) => prev.filter((l) => !sampleLogIds.has(l.id)));
    commitProducts((prev) => prev.filter((p) => !sampleProductIds.has(p.id)));
    void deleteRemote(TABLES.logs, [...sampleLogIds]);
    void deleteRemote(TABLES.products, [...sampleProductIds]);
    showToast('Sample data cleared — ready for live numbers', 'success');
  }, [commitLogs, commitProducts, deleteRemote, showToast]);

  const restoreSampleData = useCallback(() => {
    const sample = createSampleData();
    const ids = new Set([...sample.products, ...sample.logs].map((x) => x.id));
    commitProducts((prev) => [...prev.filter((p) => !ids.has(p.id)), ...sample.products]);
    commitLogs((prev) => [...sample.logs, ...prev.filter((l) => !ids.has(l.id))]);
    pushProducts(sample.products);
    pushLogs(sample.logs);
    showToast('Loaded sample campaigns', 'success');
  }, [commitLogs, commitProducts, pushLogs, pushProducts, showToast]);

  /* ----- lock ----- */

  const unlockWithPin = useCallback((pin: string) => {
    if (pin !== settingsRef.current.pin) return false;
    setIsUnlocked(true);
    try {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, 'true');
    } catch {
      // ignore
    }
    return true;
  }, []);

  const lockApp = useCallback(() => {
    setIsUnlocked(false);
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // ignore
    }
  }, []);

  /* ----- supabase config ----- */

  const saveSupabaseConfig = useCallback(
    (config: SupabaseConnectionConfig) => {
      const normalized = {
        url: config.url.trim(),
        anonKey: config.anonKey.trim(),
        workspaceId: (config.workspaceId || DEFAULT_WORKSPACE_ID).trim(),
      };
      persistSupabaseConfig(normalized);
      setSupabaseConfig(normalized);
      showToast('Connecting to Supabase Realtime…', 'neutral');
    },
    [showToast]
  );

  const disconnectSupabase = useCallback(() => {
    persistSupabaseConfig(null);
    setSupabaseConfig(null);
    showToast('Switched to local device storage', 'neutral');
  }, [showToast]);

  /* ----- derived ----- */

  const filteredLogs = useMemo(
    () => logs.filter((l) => matchesDateFilter(l.date, dateFilter)),
    [logs, dateFilter]
  );
  const productStats = useMemo(
    () => buildProductStats(products, filteredLogs, logs),
    [products, filteredLogs, logs]
  );
  const metrics = useMemo(
    () => computeMetrics(filteredLogs, productStats),
    [filteredLogs, productStats]
  );
  const hasSampleData = useMemo(
    () => logs.some((l) => l.isSample) || products.some((p) => p.isSample),
    [logs, products]
  );

  const value: TrackerContextValue = {
    products,
    logs,
    filteredLogs,
    productStats,
    metrics,
    settings,
    dateFilter,
    setDateFilter,
    isUnlocked,
    unlockWithPin,
    lockApp,
    createProduct,
    updateProduct,
    deleteProduct,
    addLog,
    updateLog,
    deleteLog,
    updateSettings,
    clearSampleData,
    restoreSampleData,
    hasSampleData,
    syncStatus,
    syncError,
    supabaseConfig,
    saveSupabaseConfig,
    disconnectSupabase,
    toast,
    showToast,
    dismissToast,
  };

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
};

export function useTracker(): TrackerContextValue {
  const ctx = useContext(TrackerContext);
  if (!ctx) throw new Error('useTracker must be used within a TrackerProvider');
  return ctx;
}
