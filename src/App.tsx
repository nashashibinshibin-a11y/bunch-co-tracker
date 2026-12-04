import React, { useState } from 'react';
import { Entry, Product, RtoItem } from './types';
import { TrackerProvider, useTracker } from './context/TrackerContext';
import { Header } from './components/Header';
import { BottomNav, Tab } from './components/BottomNav';
import { OverviewScreen } from './components/OverviewScreen';
import { ProductScreen } from './components/ProductScreen';
import { RtoScreen } from './components/RtoScreen';
import { ProductFormSheet } from './components/ProductFormSheet';
import { DailyLogSheet } from './components/DailyLogSheet';
import { RtoFormSheet } from './components/RtoFormSheet';
import { AddMenuSheet } from './components/AddMenuSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { ToastBanner } from './components/ToastBanner';

type View =
  | { kind: 'overview' }
  | { kind: 'rto' }
  | { kind: 'product'; productId: string };

type Sheet =
  | { kind: 'none' }
  | { kind: 'addMenu' }
  | { kind: 'productForm'; product: Product | null; key: number }
  | { kind: 'dailyLog'; productId: string; editingEntry: Entry | null; key: number }
  | { kind: 'rtoForm'; editingEntry: Entry | null; presetProductId: string | null; key: number }
  | { kind: 'settings' };

const TrackerShell: React.FC = () => {
  const { products } = useTracker();
  const [view, setView] = useState<View>({ kind: 'overview' });
  const [sheet, setSheet] = useState<Sheet>({ kind: 'none' });

  const closeSheet = () => setSheet({ kind: 'none' });

  const openNewProduct = () =>
    setSheet({ kind: 'productForm', product: null, key: Date.now() });

  const openEditProduct = (product: Product) =>
    setSheet({ kind: 'productForm', product, key: Date.now() });

  const openDailyLog = (productId: string, editingEntry: Entry | null = null) =>
    setSheet({ kind: 'dailyLog', productId, editingEntry, key: Date.now() });

  const openRtoForm = (
    editingEntry: Entry | null = null,
    presetProductId: string | null = null
  ) =>
    setSheet({ kind: 'rtoForm', editingEntry, presetProductId, key: Date.now() });

  const activeProduct =
    view.kind === 'product' ? products.find((p) => p.id === view.productId) ?? null : null;

  const activeTab: Tab | null =
    view.kind === 'overview' ? 'overview' : view.kind === 'rto' ? 'rto' : null;

  const handleSelectTab = (tab: Tab) => {
    setView(tab === 'overview' ? { kind: 'overview' } : { kind: 'rto' });
    window.scrollTo({ top: 0 });
  };

  const handlePlus = () => {
    if (view.kind === 'product' && activeProduct) {
      openDailyLog(activeProduct.id);
    } else if (view.kind === 'rto') {
      openRtoForm();
    } else {
      setSheet({ kind: 'addMenu' });
    }
  };

  const handleEditEntry = (entry: Entry) => {
    if (entry.kind === 'rto') {
      openRtoForm(entry, entry.productId);
    } else {
      openDailyLog(entry.productId, entry);
    }
  };

  const handleEditRtoItem = (item: RtoItem) => {
    if (item.source === 'rto') {
      openRtoForm(item.entry, item.productId);
    } else {
      openDailyLog(item.productId, item.entry);
    }
  };

  const dailyProduct =
    sheet.kind === 'dailyLog' ? products.find((p) => p.id === sheet.productId) ?? null : null;

  return (
    <div className="min-h-screen min-h-[100dvh] w-full flex justify-center overflow-x-hidden">
      <div className="w-full max-w-[480px] min-h-screen min-h-[100dvh] bg-app sm:border-x sm:border-line sm:shadow-lift flex flex-col relative overflow-x-hidden">
        <Header
          onOpenSettings={() => setSheet({ kind: 'settings' })}
          onBack={view.kind === 'product' ? () => setView({ kind: 'overview' }) : undefined}
          title={activeProduct?.name ?? 'Product'}
        />

        <main
          className="flex-1"
          style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }}
        >
          {view.kind === 'overview' && (
            <OverviewScreen
              onOpenProduct={(productId) => {
                setView({ kind: 'product', productId });
                window.scrollTo({ top: 0 });
              }}
              onNewProduct={openNewProduct}
              onOpenRto={() => handleSelectTab('rto')}
            />
          )}

          {view.kind === 'rto' && (
            <RtoScreen onAddRto={() => openRtoForm()} onEditItem={handleEditRtoItem} />
          )}

          {view.kind === 'product' && (
            <ProductScreen
              productId={view.productId}
              onLogToday={() => openDailyLog(view.productId)}
              onEditProduct={() => {
                if (activeProduct) openEditProduct(activeProduct);
              }}
              onEditEntry={handleEditEntry}
              onAddRto={() => openRtoForm(null, view.productId)}
            />
          )}
        </main>

        <ToastBanner />

        <BottomNav active={activeTab} onSelect={handleSelectTab} onPlus={handlePlus} />

        {sheet.kind === 'addMenu' && (
          <AddMenuSheet
            onClose={closeSheet}
            onNewProduct={openNewProduct}
            onAddRto={() => openRtoForm()}
            onLogProduct={(id) => openDailyLog(id)}
          />
        )}

        {sheet.kind === 'productForm' && (
          <ProductFormSheet
            key={sheet.key}
            product={sheet.product}
            onClose={closeSheet}
            onCreated={(id) => {
              closeSheet();
              setView({ kind: 'product', productId: id });
              window.scrollTo({ top: 0 });
            }}
            onDeleted={() => {
              closeSheet();
              setView({ kind: 'overview' });
            }}
          />
        )}

        {sheet.kind === 'dailyLog' && dailyProduct && (
          <DailyLogSheet
            key={sheet.key}
            product={dailyProduct}
            editingEntry={sheet.editingEntry}
            onClose={closeSheet}
          />
        )}

        {sheet.kind === 'rtoForm' && (
          <RtoFormSheet
            key={sheet.key}
            editingEntry={sheet.editingEntry}
            presetProductId={sheet.presetProductId}
            onClose={closeSheet}
          />
        )}

        {sheet.kind === 'settings' && <SettingsSheet onClose={closeSheet} />}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <TrackerProvider>
      <TrackerShell />
    </TrackerProvider>
  );
}
