import React from 'react';
import { LayoutGrid, Plus, Rows3 } from 'lucide-react';
import { ActiveScreen } from '../types';

interface BottomNavProps {
  activeScreen: ActiveScreen;
  onSelectScreen: (s: ActiveScreen) => void;
  onQuickAdd: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeScreen, onSelectScreen, onQuickAdd }) => {
  const item = (id: ActiveScreen, label: string, Icon: typeof LayoutGrid) => {
    const active = activeScreen === id;
    return (
      <button
        type="button"
        onClick={() => onSelectScreen(id)}
        aria-current={active ? 'page' : undefined}
        className={`flex flex-col items-center justify-center gap-1 h-full transition-colors ${
          active ? 'text-navy' : 'text-[#94A3B8] hover:text-navy'
        }`}
      >
        <Icon className={`w-[22px] h-[22px] ${active ? 'text-brand' : ''}`} strokeWidth={active ? 2.4 : 2} />
        <span className="text-[11px] font-semibold">{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-card/95 backdrop-blur-md border-t border-line pb-safe"
    >
      <div className="grid grid-cols-3 items-center h-[66px] px-6">
        {item('overview', 'Overview', LayoutGrid)}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label="Quick add"
            className="-mt-8 w-[60px] h-[60px] rounded-full bg-brand text-white flex items-center justify-center shadow-cta ring-[5px] ring-app hover:brightness-105 active:scale-95 transition"
          >
            <Plus className="w-7 h-7" strokeWidth={2.75} />
          </button>
        </div>
        {item('activity', 'Activity', Rows3)}
      </div>
    </nav>
  );
};
