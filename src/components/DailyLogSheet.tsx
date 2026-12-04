import React, { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Entry, Product } from '../types';
import { useTracker } from '../context/TrackerContext';
import { calcDaily, formatCount, formatINR, getLocalDateString, toNumber } from '../lib/format';
import { BottomSheet, FieldLabel, NumberField, PrimaryButton, TextInput } from './ui';

interface DailyLogSheetProps {
  product: Product;
  editingEntry?: Entry | null;
  onClose: () => void;
}

const str = (n?: number) => (n === undefined || n === null || n === 0 ? '' : String(n));

export const DailyLogSheet: React.FC<DailyLogSheetProps> = ({ product, editingEntry, onClose }) => {
  const { addEntry, updateEntry, entries, showToast } = useTracker();
  const isEdit = Boolean(editingEntry);

  // Unit prices are snapshotted on the log; new logs use the product's current prices
  const sellingPrice = editingEntry?.sellingPrice ?? product.sellingPrice;
  const supplierPrice = editingEntry?.supplierPrice ?? product.supplierPrice;

  const [date, setDate] = useState(editingEntry?.date ?? getLocalDateString());
  const [adSpend, setAdSpend] = useState(str(editingEntry?.adSpend));
  const [cod, setCod] = useState(str(editingEntry?.codOrders));
  const [prepaid, setPrepaid] = useState(str(editingEntry?.prepaidOrders));
  const [rto, setRto] = useState(str(editingEntry?.rtoLoss));
  const [note, setNote] = useState(editingEntry?.note ?? '');

  const [showOverride, setShowOverride] = useState(
    editingEntry?.revenueOverride !== undefined || editingEntry?.supplierCostOverride !== undefined
  );
  const [revenueOverride, setRevenueOverride] = useState(
    editingEntry?.revenueOverride !== undefined ? String(editingEntry.revenueOverride) : ''
  );
  const [costOverride, setCostOverride] = useState(
    editingEntry?.supplierCostOverride !== undefined ? String(editingEntry.supplierCostOverride) : ''
  );

  const calc = useMemo(
    () =>
      calcDaily({
        adSpend: toNumber(adSpend),
        codOrders: toNumber(cod),
        prepaidOrders: toNumber(prepaid),
        sellingPrice,
        supplierPrice,
        rtoLoss: toNumber(rto),
        revenueOverride: showOverride && revenueOverride !== '' ? toNumber(revenueOverride) : undefined,
        supplierCostOverride: showOverride && costOverride !== '' ? toNumber(costOverride) : undefined,
      }),
    [adSpend, cod, prepaid, rto, sellingPrice, supplierPrice, showOverride, revenueOverride, costOverride]
  );

  const duplicateDay =
    !isEdit &&
    entries.some((e) => e.kind === 'daily' && e.productId === product.id && e.date === date);

  const hasInput = calc.orders > 0 || calc.adSpend > 0 || calc.rtoLoss > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasInput) {
      showToast('Enter ad spend or orders for the day', 'danger');
      return;
    }
    const payload: Partial<Entry> = {
      kind: 'daily',
      productId: product.id,
      date: date || getLocalDateString(),
      adSpend: toNumber(adSpend),
      codOrders: toNumber(cod),
      prepaidOrders: toNumber(prepaid),
      sellingPrice,
      supplierPrice,
      rtoLoss: toNumber(rto) || undefined,
      revenueOverride: showOverride && revenueOverride !== '' ? toNumber(revenueOverride) : undefined,
      supplierCostOverride: showOverride && costOverride !== '' ? toNumber(costOverride) : undefined,
      note: note.trim() || undefined,
    };

    if (editingEntry) {
      updateEntry(editingEntry.id, { ...payload, isSample: false });
      showToast('Day log updated', 'success');
    } else {
      addEntry(payload as Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>);
      showToast(
        `Logged · ${calc.net >= 0 ? 'profit' : 'loss'} ${formatINR(calc.net, { showPlus: calc.net > 0 })}`,
        calc.net >= 0 ? 'success' : 'danger'
      );
    }
    onClose();
  };

  return (
    <BottomSheet title={isEdit ? 'Edit Day Log' : 'Log Today'} subtitle={product.name} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <FieldLabel htmlFor="log-date">Date</FieldLabel>
          <TextInput
            id="log-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="font-semibold"
          />
          {duplicateDay && (
            <p className="text-[11.5px] text-[#B45309] mt-1.5">
              A log already exists for this day — saving adds a second one.
            </p>
          )}
        </div>

        <NumberField label="Daily Ad Spend" money value={adSpend} onChange={setAdSpend} autoFocus={!isEdit} />
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField label="COD Orders" value={cod} onChange={setCod} />
          <NumberField label="Prepaid Orders" value={prepaid} onChange={setPrepaid} />
        </div>
        <NumberField label="RTO Loss" hint="optional" money value={rto} onChange={setRto} tone="loss" />

        {/* Auto calculation */}
        <div className="rounded-2xl bg-card border border-line shadow-soft overflow-hidden">
          <div className="px-4 py-3 space-y-1.5 text-[13px]">
            <Row label={`Orders`} value={formatCount(calc.orders)} />
            <Row
              label={`Revenue${showOverride && revenueOverride !== '' ? ' (manual)' : ` (${calc.orders} × ${formatINR(sellingPrice)})`}`}
              value={formatINR(calc.revenue)}
            />
            <Row
              label={`Supplier cost${showOverride && costOverride !== '' ? ' (manual)' : ` (${calc.orders} × ${formatINR(supplierPrice)})`}`}
              value={`-${formatINR(calc.supplierCost)}`}
            />
            <Row label="Ad spend" value={`-${formatINR(calc.adSpend)}`} />
            {calc.rtoLoss > 0 && <Row label="RTO loss" value={`-${formatINR(calc.rtoLoss)}`} valueClass="text-loss" />}
          </div>
          <div
            className={`px-4 py-3 flex items-center justify-between border-t ${
              !hasInput ? 'border-line' : calc.net >= 0 ? 'bg-profit-bg border-[#A7F3D0]' : 'bg-loss-bg border-[#FECACA]'
            }`}
          >
            <span className="text-[12px] font-bold uppercase tracking-wider text-muted">
              {calc.net < 0 ? 'Net Loss' : 'Net Profit'}
            </span>
            <span
              className={`font-display text-[24px] font-extrabold num ${
                !hasInput ? 'text-[#CBD5E1]' : calc.net >= 0 ? 'text-profit' : 'text-loss'
              }`}
            >
              {formatINR(calc.net, { showPlus: calc.net > 0 })}
            </span>
          </div>
        </div>

        {/* Manual override */}
        {showOverride ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                label="Revenue"
                money
                value={revenueOverride}
                onChange={setRevenueOverride}
                placeholder={String(calc.autoRevenue)}
              />
              <NumberField
                label="Supplier Cost"
                money
                value={costOverride}
                onChange={setCostOverride}
                placeholder={String(calc.autoSupplierCost)}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setShowOverride(false);
                setRevenueOverride('');
                setCostOverride('');
              }}
              className="text-[12px] font-semibold text-muted inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Use auto calculation
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowOverride(true)}
            className="text-[12px] font-semibold text-brand inline-flex items-center gap-1"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Adjust revenue / supplier cost manually
          </button>
        )}

        <div>
          <FieldLabel htmlFor="log-note" hint="optional">
            Note
          </FieldLabel>
          <TextInput id="log-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Creative, audience…" />
        </div>

        <PrimaryButton type="submit">{isEdit ? 'Save Changes' : 'Save Day Log'}</PrimaryButton>
      </form>
    </BottomSheet>
  );
};

const Row: React.FC<{ label: string; value: string; valueClass?: string }> = ({ label, value, valueClass }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-muted truncate num">{label}</span>
    <span className={`font-semibold num shrink-0 ${valueClass ?? 'text-navy'}`}>{value}</span>
  </div>
);
