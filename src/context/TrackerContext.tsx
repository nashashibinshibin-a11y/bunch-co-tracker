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
  DateFilter,
  Entry,
  Product,
  ProductWithTotals,
  RtoItem,
  SupabaseConnectionConfig,
  SyncStatus,
  Totals,
} from '../types';
import {
  buildProductTotals,
  buildRtoItems,
  matchesDateFilter,
  sumEntries,
} from '../lib/format';
import { createSampleData } from '../lib/sampleData';
import {
  buildSupabaseClient,
  DbEntryRow,
  DbProductRow,
  DEFAULT_WORKSPACE_ID,
  entryToRow,
  getInitialSupabaseConfig,
  persistSupabaseConfig,
  productToRow,
  rowToEntry,
  rowToProduct,
  TABLES,
} from '../lib/supabase';

const PRODUCTS_KEY = 'bunch_co_products_v4';
const ENTRIES_KEY = 'bunch_co_entries_v4';
const SEEDED_KEY = 'bunch_co_seeded_v4';
const BROADCAST_NAME = 'bunch_co_tracker_local_v4';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'warning' | 'danger' | 'neutral';
  undoAction?: () => void;
}

export type ProductDraft = Pick<Product, 'name' | 'sellingPrice' | 'supplierPrice' | 'status'>;
export type EntryDraft = Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>;

interface TrackerContextValue {
  products: Product[];
  entries: Entry[];
  filteredEntries: Entry[];
  totals: Totals;
  productTotals: ProductWithTotals[];
  rtoItems: RtoItem[];
  dateFilter: DateFilter;
  setDateFilter: (f: DateFilter) => void;

  addProduct: (draft: ProductDraft) => Product;
  updateProduct: (id: string, patch: Partial<ProductDraft>) => void;
  deleteProduct: (id: string) => void;

  addEntry: (draft: EntryDraft) => Entry;
  updateEntry: (id: string, patch: Partial<Entry>) => void;
  deleteEntry: (id: string) => void;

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

const sortEntries = (list: Entry[]) =>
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

function loadInitialData(): { products: Product[]; entries: Entry[] } {
  const products = readJSON<Product[]>(PRODUCTS_KEY);
  const entries = readJSON<Entry[]>(ENTRIES_KEY);
  if (Array.isArray(products) && Array.isArray(entries)) {
    return { products: sortProducts(products), entries: sortEntries(entries) };
  }
  let seeded = false;
  try {
    seeded = Boolean(localStorage.getItem(SEEDED_KEY));
  } catch {
    // ignore
  }
  if (!seeded) {
    const sample = createSampleData();
    writeJSON(PRODUCTS_KEY, sample.products);
    writeJSON(ENTRIES_KEY, sample.entries);
    try {
      localStorage.setItem(SEEDED_KEY, 'true');
    } catch {
      // ignore
    }
    return { products: sortProducts(sample.products), entries: sortEntries(sample.entries) };
  }
  return { products: [], entries: [] };
}

/* ---------- provider ---------- */

export const TrackerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(loadInitialData, []);
  const [products, setProducts] = useState<Product[]>(initial.products);
  const [entries, setEntries] = useState<Entry[]>(initial.entries);
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');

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
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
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
      toastTimer.current = window.setTimeout(() => setToast(null), undoAction ? 4500 : 2500);
    },
    []
  );

  /* ----- remote helpers (no-ops in local mode) ----- */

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
  const pushEntries = useCallback(
    (list: Entry[]) =>
      void upsertRemote(TABLES.entries, list.map((e) => entryToRow(e, workspaceRef.current))),
    [upsertRemote]
  );

  /* ----- local commit ----- */

  const commitProducts = useCallback((updater: (prev: Product[]) => Product[]) => {
    const next = sortProducts(updater(productsRef.current));
    productsRef.current = next;
    setProducts(next);
    writeJSON(PRODUCTS_KEY, next);
    broadcastRef.current?.postMessage({ kind: 'products', data: next });
  }, []);

  const commitEntries = useCallback((updater: (prev: Entry[]) => Entry[]) => {
    const next = sortEntries(updater(entriesRef.current));
    entriesRef.current = next;
    setEntries(next);
    writeJSON(ENTRIES_KEY, next);
    broadcastRef.current?.postMessage({ kind: 'entries', data: next });
  }, []);

  /* ----- cross-tab sync ----- */

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(BROADCAST_NAME);
    broadcastRef.current = ch;
    ch.onmessage = (ev) => {
      const msg = ev.data as { kind?: string; data?: unknown };
      if (msg?.kind === 'products' && Array.isArray(msg.data)) setProducts(msg.data as Product[]);
      if (msg?.kind === 'entries' && Array.isArray(msg.data)) setEntries(msg.data as Entry[]);
    };
    return () => {
      ch.close();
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

    const applyProducts = (next: Product[]) => {
      const sorted = sortProducts(next);
      productsRef.current = sorted;
      setProducts(sorted);
      writeJSON(PRODUCTS_KEY, sorted);
    };
    const applyEntries = (next: Entry[]) => {
      const sorted = sortEntries(next);
      entriesRef.current = sorted;
      setEntries(sorted);
      writeJSON(ENTRIES_KEY, sorted);
    };

    (async () => {
      try {
        const [pRes, eRes] = await Promise.all([
          client.from(TABLES.products).select('*').eq('workspace_id', ws),
          client.from(TABLES.entries).select('*').eq('workspace_id', ws),
        ]);
        if (cancelled) return;
        const err = pRes.error || eRes.error;
        if (err) throw new Error(err.message);

        const remoteProducts = (pRes.data ?? []) as DbProductRow[];
        const remoteEntries = (eRes.data ?? []) as DbEntryRow[];

        if (remoteProducts.length === 0 && remoteEntries.length === 0) {
          // Fresh workspace → seed it with this phone's data
          await Promise.all([
            client.from(TABLES.products).upsert(productsRef.current.map((p) => productToRow(p, ws))),
            client.from(TABLES.entries).upsert(entriesRef.current.map((e) => entryToRow(e, ws))),
          ]);
        } else {
          applyProducts(remoteProducts.map(rowToProduct));
          applyEntries(remoteEntries.map(rowToEntry));
        }
        if (!cancelled) {
          setSyncStatus('live');
          setSyncError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setSyncStatus('error');
          setSyncError(
            e instanceof Error ? e.message : 'Could not reach Supabase — using local storage.'
          );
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
            if (id) applyProducts(productsRef.current.filter((p) => p.id !== id));
          } else {
            applyProducts(upsertById(productsRef.current, rowToProduct(payload.new as DbProductRow)));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: TABLES.entries, filter: `workspace_id=eq.${ws}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const id = (payload.old as { id?: string })?.id;
            if (id) applyEntries(entriesRef.current.filter((e) => e.id !== id));
          } else {
            applyEntries(upsertById(entriesRef.current, rowToEntry(payload.new as DbEntryRow)));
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

  const addProduct = useCallback(
    (draft: ProductDraft): Product => {
      const now = new Date().toISOString();
      const product: Product = { ...draft, name: draft.name.trim(), id: newId(), createdAt: now, updatedAt: now };
      commitProducts((prev) => [...prev, product]);
      pushProducts([product]);
      return product;
    },
    [commitProducts, pushProducts]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<ProductDraft>) => {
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
      const related = entriesRef.current.filter((e) => e.productId === id);

      commitProducts((prev) => prev.filter((p) => p.id !== id));
      commitEntries((prev) => prev.filter((e) => e.productId !== id));
      void deleteRemote(TABLES.entries, related.map((e) => e.id));
      void deleteRemote(TABLES.products, [id]);

      showToast(`Deleted "${product.name}"`, 'neutral', () => {
        commitProducts((prev) => upsertById(prev, product));
        commitEntries((prev) => [...related, ...prev.filter((e) => e.productId !== id)]);
        pushProducts([product]);
        pushEntries(related);
      });
    },
    [commitEntries, commitProducts, deleteRemote, pushEntries, pushProducts, showToast]
  );

  /* ----- entries ----- */

  const addEntry = useCallback(
    (draft: EntryDraft): Entry => {
      const now = new Date().toISOString();
      const entry: Entry = { ...draft, id: newId(), createdAt: now, updatedAt: now };
      commitEntries((prev) => [entry, ...prev]);
      pushEntries([entry]);
      return entry;
    },
    [commitEntries, pushEntries]
  );

  const updateEntry = useCallback(
    (id: string, patch: Partial<Entry>) => {
      const current = entriesRef.current.find((e) => e.id === id);
      if (!current) return;
      const updated: Entry = { ...current, ...patch, id, updatedAt: new Date().toISOString() };
      commitEntries((prev) => upsertById(prev, updated));
      pushEntries([updated]);
    },
    [commitEntries, pushEntries]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      const removed = entriesRef.current.find((e) => e.id === id);
      if (!removed) return;
      commitEntries((prev) => prev.filter((e) => e.id !== id));
      void deleteRemote(TABLES.entries, [id]);
      showToast(removed.kind === 'rto' ? 'RTO loss deleted' : 'Day log deleted', 'neutral', () => {
        commitEntries((prev) => upsertById(prev, removed));
        pushEntries([removed]);
      });
    },
    [commitEntries, deleteRemote, pushEntries, showToast]
  );

  /* ----- sample data ----- */

  const clearSampleData = useCallback(() => {
    const sampleEntries = entriesRef.current.filter((e) => e.isSample);
    const productsWithRealEntries = new Set(
      entriesRef.current.filter((e) => !e.isSample).map((e) => e.productId)
    );
    // Keep a sample product if real logs were added to it
    const sampleProducts = productsRef.current.filter(
      (p) => p.isSample && !productsWithRealEntries.has(p.id)
    );
    if (sampleEntries.length + sampleProducts.length === 0) return;

    const entryIds = new Set(sampleEntries.map((e) => e.id));
    const productIds = new Set(sampleProducts.map((p) => p.id));
    commitEntries((prev) => prev.filter((e) => !entryIds.has(e.id)));
    commitProducts((prev) => prev.filter((p) => !productIds.has(p.id)));
    void deleteRemote(TABLES.entries, [...entryIds]);
    void deleteRemote(TABLES.products, [...productIds]);
    showToast('Sample data cleared — ready for real numbers', 'success');
  }, [commitEntries, commitProducts, deleteRemote, showToast]);

  const restoreSampleData = useCallback(() => {
    const sample = createSampleData();
    const ids = new Set([...sample.products, ...sample.entries].map((x) => x.id));
    commitProducts((prev) => [...prev.filter((p) => !ids.has(p.id)), ...sample.products]);
    commitEntries((prev) => [...sample.entries, ...prev.filter((e) => !ids.has(e.id))]);
    pushProducts(sample.products);
    pushEntries(sample.entries);
    showToast('Sample products loaded', 'success');
  }, [commitEntries, commitProducts, pushEntries, pushProducts, showToast]);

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
      showToast('Connecting to Supabase…', 'neutral');
    },
    [showToast]
  );

  const disconnectSupabase = useCallback(() => {
    persistSupabaseConfig(null);
    setSupabaseConfig(null);
    showToast('Switched to this-device storage', 'neutral');
  }, [showToast]);

  /* ----- derived ----- */

  const filteredEntries = useMemo(
    () => entries.filter((e) => matchesDateFilter(e.date, dateFilter)),
    [entries, dateFilter]
  );
  const totals = useMemo(() => sumEntries(filteredEntries), [filteredEntries]);
  const productTotals = useMemo(
    () => buildProductTotals(products, filteredEntries, entries),
    [products, filteredEntries, entries]
  );
  const rtoItems = useMemo(() => buildRtoItems(filteredEntries), [filteredEntries]);
  const hasSampleData = useMemo(
    () => entries.some((e) => e.isSample) || products.some((p) => p.isSample),
    [entries, products]
  );

  const value: TrackerContextValue = {
    products,
    entries,
    filteredEntries,
    totals,
    productTotals,
    rtoItems,
    dateFilter,
    setDateFilter,
    addProduct,
    updateProduct,
    deleteProduct,
    addEntry,
    updateEntry,
    deleteEntry,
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
