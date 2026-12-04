import React, { useState } from 'react';
import { Entry } from '../types';
import { useTracker } from '../context/TrackerContext';
import { getLocalDateString, toNumber } from '../lib/format';
import { BottomSheet, FieldLabel, NumberField, PrimaryButton, TextInput, statusMeta } from './ui';

interface RtoFormSheetProps {
  editingEntry?: Entry | null;
  presetProductId?: string | null;
  onClose: () => void;
}

export const RtoFormSheet: React.FC<RtoFormSheetProps> = ({ editingEntry, presetProductId, onClose }) => {
  const { products, addEntry, updateEntry, showToast } = useTracker();
  const isEdit = Boolean(editingEntry);

  const [productId, setProductId] = useState<string | null>(
    editingEntry?.productId ?? presetProductId ?? products[0]?.id ?? null
  );
  const [amount, setAmount] = useState(editingEntry?.amount ? String(editingEntry.amount) : '');
  const [date, setDate] = useState(editingEntry?.date ?? getLocalDateString());
  const [note, setNote] = useState(editingEntry?.note ?? '');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) {
      showToast('Select a product', 'danger');
      return;
    }
    if (toNumber(amount) <= 0) {
      showToast('Enter the RTO loss amount', 'danger');
      return;
    }
    const payload = {
      kind: 'rto' as const,
      productId,
      amount: toNumber(amount),
      date: date || getLocalDateString(),
      note: note.trim() || undefined,
    };
    if (editingEntry) {
      updateEntry(editingEntry.id, { ...payload, isSample: false });
      showToast('RTO loss updated', 'success');
    } else {
      addEntry(payload);
      showToast('RTO loss added', 'danger');
    }
    onClose();
  };

  return (
    <BottomSheet
      title={isEdit ? 'Edit RTO Loss' : 'Add RTO Loss'}
      subtitle="Deducted from Net Profit automatically"
      onClose={onClose}
      footer={
        products.length > 0 ? (
          <PrimaryButton type="submit" form="rto-form">
            {isEdit ? 'Save Changes' : 'Save RTO Loss'}
          </PrimaryButton>
        ) : undefined
      }
    >
      {products.length === 0 ? (
        <p className="text-sm text-muted text-center py-6">Create a product first, then log its RTO losses.</p>
      ) : (
        <form id="rto-form" onSubmit={submit} className="space-y-4">
          <div>
            <FieldLabel>Product</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {products.map((p) => {
                const active = productId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProductId(p.id)}
                    className={`max-w-full h-11 pl-3.5 pr-4 rounded-full border text-[13px] font-semibold inline-flex items-center gap-1.5 select-none cursor-pointer transition active:scale-95 ${
                      active ? 'bg-navy border-navy text-white' : 'bg-card border-line text-navy'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta(p.status).dot}`} />
                    <span className="truncate">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <NumberField label="RTO Loss Amount" money value={amount} onChange={setAmount} tone="loss" />

          <div className="space-y-3">
            <div>
              <FieldLabel htmlFor="rto-date">Date</FieldLabel>
              <TextInput id="rto-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="font-semibold" />
            </div>
            <div>
              <FieldLabel htmlFor="rto-note" hint="optional">
                Note
              </FieldLabel>
              <TextInput id="rto-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. 2 parcels returned…" />
            </div>
          </div>
        </form>
      )}
    </BottomSheet>
  );
};
