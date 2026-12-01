import React, { useMemo, useState } from 'react';
import { Check, Megaphone, Plus, Receipt } from 'lucide-react';
import { Condition, LogType, MiscCategory, PaidBy, TrackerLog } from '../types';
import { useTracker } from '../context/TrackerContext';
import { formatINR, getLocalDateString, toNumber } from '../lib/format';
import {
  BottomSheet,
  ConditionPicker,
  FieldLabel,
  MoneyInput,
  PaidByToggle,
  TextInput,
  conditionMeta,
} from './ui';

const MISC_CATEGORIES: MiscCategory[] = ['Tools', 'Shopify', 'Wallet', 'Other'];

interface QuickAddSheetProps {
  editingLog: TrackerLog | null;
  presetProductId?: string | null;
  onClose: () => void;
}

const str = (n?: number) => (n === undefined || n === null || n === 0 ? '' : String(n));

export const QuickAddSheet: React.FC<QuickAddSheetProps> = ({ editingLog, presetProductId, onClose }) => {
  const { products, settings, createProduct, updateProduct, addLog, updateLog, showToast } = useTracker();
  const isEdit = Boolean(editingLog);

  const initialProductId =
    editingLog?.productId ?? presetProductId ?? products.find((p) => p.condition !== 'paused')?.id ?? products[0]?.id ?? null;
  const initialProduct = products.find((p) => p.id === initialProductId);

  const [tab, setTab] = useState<LogType>(editingLog?.type ?? 'campaign');

  // Campaign
  const [productId, setProductId] = useState<string | null>(initialProduct ? initialProduct.id : null);
  const [isNewProduct, setIsNewProduct] = useState(!initialProduct);
  const [newName, setNewName] = useState('');
  const [condition, setCondition] = useState<Condition>(initialProduct?.condition ?? 'testing');
  const [revenue, setRevenue] = useState(str(editingLog?.revenue));
  const [adSpend, setAdSpend] = useState(str(editingLog?.adSpend));
  const [productCost, setProductCost] = useState(str(editingLog?.productCost));
  const [waiting, setWaiting] = useState(str(editingLog?.waitingAmount));
  const [rto, setRto] = useState(str(editingLog?.rtoLoss));

  // Misc
  const [amount, setAmount] = useState(str(editingLog?.amount));
  const [category, setCategory] = useState<MiscCategory>(editingLog?.category ?? 'Tools');

  // Shared
  const [paidBy, setPaidBy] = useState<PaidBy>(editingLog?.paidBy ?? (tab === 'campaign' ? 'store' : 'partner1'));
  const [date, setDate] = useState(editingLog?.date ?? getLocalDateString());
  const [note, setNote] = useState(editingLog?.note ?? '');

  const preview = useMemo(() => {
    const rev = toNumber(revenue);
    const ad = toNumber(adSpend);
    const cogs = toNumber(productCost);
    const loss = toNumber(rto);
    return { net: rev - ad - cogs - loss, roas: ad > 0 ? rev / ad : null, hasInput: rev + ad + cogs + loss > 0 };
  }, [revenue, adSpend, productCost, rto]);

  const selectProduct = (id: string) => {
    const p = products.find((x) => x.id === id);
    setProductId(id);
    setIsNewProduct(false);
    if (p) setCondition(p.condition);
  };

  const switchTab = (next: LogType) => {
    setTab(next);
    if (!editingLog) setPaidBy(next === 'campaign' ? 'store' : 'partner1');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (tab === 'campaign') {
      if (isNewProduct && !newName.trim()) {
        showToast('Give the product / campaign a name', 'danger');
        return;
      }
      if (!isNewProduct && !productId) {
        showToast('Pick a product / campaign', 'danger');
        return;
      }
      if (!preview.hasInput) {
        showToast('Enter revenue or spend to log a result', 'danger');
        return;
      }

      let targetId = productId as string;
      if (isNewProduct) {
        targetId = createProduct(newName, condition).id;
      } else {
        const current = products.find((p) => p.id === productId);
        if (current && current.condition !== condition) updateProduct(current.id, { condition });
      }

      const payload = {
        type: 'campaign' as const,
        date,
        productId: targetId,
        revenue: toNumber(revenue),
        adSpend: toNumber(adSpend),
        productCost: toNumber(productCost),
        waitingAmount: toNumber(waiting),
        rtoLoss: toNumber(rto),
        paidBy,
        note: note.trim() || undefined,
      };

      if (editingLog) {
        updateLog(editingLog.id, { ...payload, isSample: false });
        showToast('Result updated', 'success');
      } else {
        addLog(payload);
        showToast(
          `Logged · ${preview.net >= 0 ? 'profit' : 'loss'} ${formatINR(preview.net, { showPlus: preview.net > 0 })}`,
          preview.net >= 0 ? 'success' : 'danger'
        );
      }
      onClose();
      return;
    }

    const amt = toNumber(amount);
    if (amt <= 0) {
      showToast('Enter an amount greater than ₹0', 'danger');
      return;
    }
    const payload = {
      type: 'misc_expense' as const,
      date,
      amount: amt,
      category,
      paidBy,
      note: note.trim() || undefined,
    };
    if (editingLog) {
      updateLog(editingLog.id, { ...payload, isSample: false });
      showToast('Expense updated', 'success');
    } else {
      addLog(payload);
      showToast('Misc expense logged', 'success');
    }
    onClose();
  };

  const tabs = !isEdit && (
    <div role="tablist" className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EEF2F7] mt-3.5">
      {(
        [
          { id: 'campaign', label: 'Campaign Result', Icon: Megaphone },
          { id: 'misc_expense', label: 'Misc Expense', Icon: Receipt },
        ] as const
      ).map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          onClick={() => switchTab(id)}
          className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            tab === id ? 'bg-card text-navy shadow-soft' : 'text-muted'
          }`}
        >
          <Icon className={`w-3.5 h-3.5 ${tab === id ? 'text-brand' : ''}`} />
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <BottomSheet
      title={isEdit ? (tab === 'campaign' ? 'Edit Campaign Result' : 'Edit Expense') : 'Quick Add'}
      subtitle={isEdit ? undefined : 'Log today’s numbers in seconds'}
      onClose={onClose}
      headerExtra={tabs}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {tab === 'campaign' ? (
          <>
            {/* Product / campaign selector */}
            <div>
              <FieldLabel>Product / Campaign</FieldLabel>
              <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-0.5">
                {products.map((p) => {
                  const active = !isNewProduct && productId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectProduct(p.id)}
                      className={`shrink-0 h-9 pl-2.5 pr-3 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 ${
                        active ? 'bg-navy border-navy text-white' : 'bg-card border-line text-navy'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${conditionMeta(p.condition).dot}`} />
                      <span className="max-w-[160px] truncate">{p.name}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setIsNewProduct(true);
                    setProductId(null);
                    setCondition('testing');
                  }}
                  className={`shrink-0 h-9 px-3 rounded-full border border-dashed text-xs font-bold flex items-center gap-1 transition active:scale-95 ${
                    isNewProduct ? 'bg-[#FFF1EA] border-brand text-brand' : 'bg-card border-[#CBD5E1] text-muted'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" /> New
                </button>
              </div>
              {isNewProduct && (
                <TextInput
                  autoFocus
                  className="mt-2"
                  value={newName}
                  maxLength={48}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Hair Comb - Hindi Ad"
                />
              )}
            </div>

            <div>
              <FieldLabel>Condition</FieldLabel>
              <ConditionPicker value={condition} onChange={setCondition} />
            </div>

            <MoneyInput label="Total Revenue / Amount" value={revenue} onChange={setRevenue} size="lg" autoFocus={!isNewProduct && !isEdit} />
            <div className="grid grid-cols-2 gap-2.5">
              <MoneyInput label="Ad Spend" value={adSpend} onChange={setAdSpend} />
              <MoneyInput label="Product / Supplier" value={productCost} onChange={setProductCost} />
              <MoneyInput label="Waiting / Pending" hint="optional" value={waiting} onChange={setWaiting} tone="pending" />
              <MoneyInput label="RTO / Loss" hint="optional" value={rto} onChange={setRto} tone="loss" />
            </div>

            {/* Live preview */}
            <div
              className={`rounded-2xl border p-3.5 flex items-center justify-between transition-colors ${
                !preview.hasInput
                  ? 'bg-card border-line'
                  : preview.net >= 0
                    ? 'bg-profit-bg border-[#A7F3D0]'
                    : 'bg-loss-bg border-[#FECACA]'
              }`}
            >
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  {preview.net < 0 ? 'Net Loss' : 'Net Profit'} preview
                </div>
                <div
                  className={`font-display text-[26px] font-extrabold num leading-tight ${
                    !preview.hasInput ? 'text-[#CBD5E1]' : preview.net >= 0 ? 'text-profit' : 'text-loss'
                  }`}
                >
                  {formatINR(preview.net, { showPlus: preview.net > 0 })}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted">ROAS</div>
                <div className="font-display text-lg font-bold text-navy num">
                  {preview.roas === null ? '—' : `${preview.roas.toFixed(2)}x`}
                </div>
              </div>
            </div>

            <div>
              <FieldLabel>Ad spend paid by</FieldLabel>
              <PaidByToggle
                value={paidBy}
                onChange={setPaidBy}
                partner1Name={settings.partner1Name}
                partner2Name={settings.partner2Name}
              />
            </div>
          </>
        ) : (
          <>
            <MoneyInput label="Expense Amount" value={amount} onChange={setAmount} size="lg" autoFocus={!isEdit} />
            <div>
              <FieldLabel>Category</FieldLabel>
              <div className="grid grid-cols-4 gap-1.5">
                {MISC_CATEGORIES.map((c) => {
                  const active = category === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition active:scale-95 ${
                        active ? 'bg-[#FFF1EA] border-brand text-brand' : 'bg-card border-line text-muted'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <FieldLabel>Paid by</FieldLabel>
              <PaidByToggle
                value={paidBy}
                onChange={setPaidBy}
                partner1Name={settings.partner1Name}
                partner2Name={settings.partner2Name}
              />
            </div>
          </>
        )}

        <div className="grid grid-cols-5 gap-2.5">
          <div className="col-span-2">
            <FieldLabel>Date</FieldLabel>
            <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value || getLocalDateString())} className="px-2.5 text-xs font-semibold" />
          </div>
          <div className="col-span-3">
            <FieldLabel hint="optional">Note</FieldLabel>
            <TextInput
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={tab === 'campaign' ? 'Creative, orders…' : 'Canva, Shopify plan…'}
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full h-13 rounded-2xl bg-brand text-white text-[15px] font-bold shadow-cta hover:brightness-105 active:scale-[0.98] transition"
        >
          {isEdit ? 'Save Changes' : tab === 'campaign' ? 'Save Result' : 'Save Expense'}
        </button>
      </form>
    </BottomSheet>
  );
};
