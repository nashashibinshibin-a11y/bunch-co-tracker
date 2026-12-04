import React from 'react';
import { LayoutGrid, Plus, Undo2 } from 'lucide-react';

export type Tab = 'overview' | 'rto';

interface BottomNavProps {
  active: Tab | null;
  onSelect: (t: Tab) => void;
  onPlus: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ active, onSelect, onPlus }) => {
  const item = (id: Tab, label: string, Icon: typeof LayoutGrid) => {
    const isActive = active === id;
    return (
      <button
        type="button"
        onClick={() => onSelect(id)}
        aria-current={isActive ? 'page' : undefined}
        className={`flex flex-col items-center justify-center gap-1 h-full min-h-[56px] min-w-0 select-none cursor-pointer active:scale-95 transition ${
          isActive ? 'text-navy' : 'text-[#94A3B8]'
        }`}
      >
        <Icon className={`w-[22px] h-[22px] ${isActive ? 'text-brand' : ''}`} strokeWidth={isActive ? 2.4 : 2} />
        <span className="text-[11px] font-semibold truncate">{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 pointer-events-none"
    >
      {/* Top 20px transparent strip keeps the entire 58x58 "+" button INSIDE nav bounds so no mobile browser clips taps */}
      <div className="relative pt-5">
        <div
          className="pointer-events-auto bg-card/95 backdrop-blur-md border-t border-line"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="grid grid-cols-3 items-center h-16 px-2">
            {item('overview', 'Overview', LayoutGrid)}
            <div aria-hidden="true" />
            {item('rto', 'RTO Losses', Undo2)}
          </div>
        </div>

        <button
          type="button"
          onClick={onPlus}
          aria-label="Add"
          className="pointer-events-auto absolute top-0 left-1/2 -translate-x-1/2 w-[58px] h-[58px] rounded-full bg-brand text-white flex items-center justify-center shadow-cta ring-[5px] ring-app select-none cursor-pointer active:scale-90 transition"
        >
          <Plus className="w-7 h-7" strokeWidth={2.75} />
        </button>
      </div>
    </nav>
  );
};
