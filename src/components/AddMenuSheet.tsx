import React from 'react';
import { CalendarPlus, ChevronRight, PackagePlus, Undo2 } from 'lucide-react';
import { useTracker } from '../context/TrackerContext';
import { BottomSheet, StatusBadge } from './ui';

interface AddMenuSheetProps {
  onClose: () => void;
  onLogProduct: (productId: string) => void;
  onNewProduct: () => void;
  onAddRto: () => void;
}

export const AddMenuSheet: React.FC<AddMenuSheetProps> = ({ onClose, onLogProduct, onNewProduct, onAddRto }) => {
  const { productTotals } = useTracker();

  return (
    <BottomSheet title="Add" subtitle="What do you want to log?" onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onNewProduct}
            className="h-20 rounded-2xl bg-card border border-line shadow-soft flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <PackagePlus className="w-5 h-5 text-brand" />
            <span className="text-[13px] font-bold text-navy">New Product</span>
          </button>
          <button
            type="button"
            onClick={onAddRto}
            className="h-20 rounded-2xl bg-card border border-line shadow-soft flex flex-col items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <Undo2 className="w-5 h-5 text-loss" />
            <span className="text-[13px] font-bold text-navy">RTO Loss</span>
          </button>
        </div>

        {productTotals.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-muted mb-2">
              <CalendarPlus className="w-3.5 h-3.5" /> Log today for…
            </div>
            <ul className="rounded-2xl bg-card border border-line shadow-soft divide-y divide-line overflow-hidden">
              {productTotals.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onLogProduct(p.id)}
                    className="w-full px-4 h-14 flex items-center gap-3 text-left active:bg-app"
                  >
                    <span className="flex-1 min-w-0 text-[14px] font-semibold text-navy truncate">{p.name}</span>
                    <StatusBadge status={p.status} />
                    <ChevronRight className="w-4 h-4 text-[#CBD5E1] shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
