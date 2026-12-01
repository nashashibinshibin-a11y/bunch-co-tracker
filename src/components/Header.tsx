import React from 'react';
import { Lock, Settings } from 'lucide-react';
import { DateFilter } from '../types';
import { useTracker } from '../context/TrackerContext';
import { DATE_FILTER_LABEL } from '../lib/format';
import { BrandLogo } from './BrandLogo';

const DATE_OPTIONS: DateFilter[] = ['today', 'week', 'month', 'all'];

export const Header: React.FC<{ onOpenSettings: () => void }> = ({ onOpenSettings }) => {
  const { dateFilter, setDateFilter, lockApp, syncStatus, hasSampleData } = useTracker();

  const sync = {
    live: { dot: 'bg-profit', label: 'Live' },
    connecting: { dot: 'bg-pending animate-pulse', label: 'Syncing' },
    error: { dot: 'bg-loss', label: 'Offline' },
    local: { dot: 'bg-[#94A3B8]', label: 'Local' },
  }[syncStatus];

  return (
    <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-line pt-safe">
      <div className="px-4 pt-3 pb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo height={22} />
            <button
              type="button"
              onClick={onOpenSettings}
              title={`Sync: ${sync.label}`}
              className="inline-flex items-center gap-1.5 h-6 px-2 rounded-full bg-app border border-line text-[10.5px] font-semibold text-muted"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${sync.dot}`} />
              {sync.label}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={lockApp}
              aria-label="Lock app"
              className="w-9 h-9 rounded-full bg-app border border-line flex items-center justify-center text-muted hover:text-navy active:scale-95 transition"
            >
              <Lock className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              className="relative w-9 h-9 rounded-full bg-app border border-line flex items-center justify-center text-muted hover:text-navy active:scale-95 transition"
            >
              <Settings className="w-4 h-4" />
              {(hasSampleData || syncStatus === 'error') && (
                <span
                  className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-card ${
                    syncStatus === 'error' ? 'bg-loss' : 'bg-brand'
                  }`}
                />
              )}
            </button>
          </div>
        </div>

        <div role="tablist" aria-label="Date range" className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#EEF2F7]">
          {DATE_OPTIONS.map((id) => {
            const active = dateFilter === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDateFilter(id)}
                className={`h-8 rounded-lg text-[12px] font-semibold truncate transition ${
                  active ? 'bg-card text-navy shadow-soft' : 'text-muted hover:text-navy'
                }`}
              >
                {DATE_FILTER_LABEL[id]}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
