import React, { useState } from 'react';
import { ActiveScreen, ActivityFilter, TrackerLog } from './types';
import { TrackerProvider, useTracker } from './context/TrackerContext';
import { PinLockScreen } from './components/PinLockScreen';
import { Header } from './components/Header';
import { OverviewScreen } from './components/OverviewScreen';
import { ActivityScreen } from './components/ActivityScreen';
import { BottomNav } from './components/BottomNav';
import { QuickAddSheet } from './components/QuickAddSheet';
import { ProductSheet } from './components/ProductSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { ToastBanner } from './components/ToastBanner';

type SheetState =
  | { kind: 'none' }
  | { kind: 'quickAdd'; editingLog: TrackerLog | null; presetProductId: string | null; key: number }
  | { kind: 'product'; productId: string }
  | { kind: 'settings' };

const TrackerShell: React.FC = () => {
  const { isUnlocked } = useTracker();
  const [screen, setScreen] = useState<ActiveScreen>('overview');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [sheet, setSheet] = useState<SheetState>({ kind: 'none' });

  if (!isUnlocked) return <PinLockScreen />;

  const close = () => setSheet({ kind: 'none' });
  const openQuickAdd = (editingLog: TrackerLog | null = null, presetProductId: string | null = null) =>
    setSheet({ kind: 'quickAdd', editingLog, presetProductId, key: Date.now() });

  return (
    <div className="min-h-[100dvh] w-full flex justify-center">
      <div className="w-full max-w-[430px] min-h-[100dvh] bg-app sm:border-x sm:border-line sm:shadow-lift flex flex-col relative overflow-x-hidden">
        <Header onOpenSettings={() => setSheet({ kind: 'settings' })} />

        <main className="flex-1">
          {screen === 'overview' ? (
            <OverviewScreen
              onOpenProduct={(productId) => setSheet({ kind: 'product', productId })}
              onAddResult={() => openQuickAdd()}
            />
          ) : (
            <ActivityScreen
              filter={activityFilter}
              onFilterChange={setActivityFilter}
              onEditLog={(log) => openQuickAdd(log)}
              onQuickAdd={() => openQuickAdd()}
            />
          )}
        </main>

        <ToastBanner />

        <BottomNav activeScreen={screen} onSelectScreen={setScreen} onQuickAdd={() => openQuickAdd()} />

        {sheet.kind === 'quickAdd' && (
          <QuickAddSheet
            key={sheet.key}
            editingLog={sheet.editingLog}
            presetProductId={sheet.presetProductId}
            onClose={close}
          />
        )}
        {sheet.kind === 'product' && (
          <ProductSheet
            key={sheet.productId}
            productId={sheet.productId}
            onClose={close}
            onLogResult={(id) => openQuickAdd(null, id)}
            onEditLog={(log) => openQuickAdd(log)}
          />
        )}
        {sheet.kind === 'settings' && <SettingsSheet onClose={close} />}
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
