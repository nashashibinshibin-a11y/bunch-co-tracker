import React from 'react';
import { ArrowLeft, Settings } from 'lucide-react';
import { useTracker } from '../context/TrackerContext';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  onOpenSettings: () => void;
  /** When set, shows a back button instead of the logo (product page). */
  onBack?: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings, onBack, title }) => {
  const { syncStatus } = useTracker();
  const syncDot = {
    live: 'bg-profit',
    connecting: 'bg-pending animate-pulse',
    error: 'bg-loss',
    local: '',
  }[syncStatus];

  return (
    <header className="sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b border-line pt-safe">
      <div className="h-14 px-4 flex items-center justify-between gap-3">
        {onBack ? (
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center text-navy active:bg-app active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-display text-[17px] font-bold text-navy truncate">{title}</h1>
          </div>
        ) : (
          <BrandLogo height={22} />
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="relative w-11 h-11 shrink-0 rounded-full bg-app border border-line flex items-center justify-center text-muted hover:text-navy active:bg-line active:scale-95 cursor-pointer transition"
        >
          <Settings className="w-[18px] h-[18px]" />
          {syncDot && (
            <span className={`absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full border-2 border-card ${syncDot}`} />
          )}
        </button>
      </div>
    </header>
  );
};
