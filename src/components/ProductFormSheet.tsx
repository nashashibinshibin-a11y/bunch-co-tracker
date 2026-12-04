import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Product, ProductStatus } from '../types';
import { useTracker } from '../context/TrackerContext';
import { formatINR, toNumber } from '../lib/format';
import { BottomSheet, FieldLabel, NumberField, PrimaryButton, StatusPicker, TextInput } from './ui';

interface ProductFormSheetProps {
  product?: Product | null;
  onClose: () => void;
  onCreated?: (id: string) => void;
  onDeleted?: () => void;
}

export const ProductFormSheet: React.FC<ProductFormSheetProps> = ({ product, onClose, onCreated, onDeleted }) => {
  const { addProduct, updateProduct, deleteProduct, entries, showToast } = useTracker();
  const isEdit = Boolean(product);

  const [name, setName] = useState(product?.name ?? '');
  const [sellingPrice, setSellingPrice] = useState(product ? String(product.sellingPrice || '') : '');
  const [supplierPrice, setSupplierPrice] = useState(product ? String(product.supplierPrice || '') : '');
  const [status, setStatus] = useState<ProductStatus>(product?.status ?? 'testing');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const margin = toNumber(sellingPrice) - toNumber(supplierPrice);
  const logCount = product ? entries.filter((e) => e.productId === product.id).length : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Enter a product / campaign name', 'danger');
      return;
    }
    if (toNumber(sellingPrice) <= 0) {
      showToast('Enter the selling price', 'danger');
      return;
    }
    const draft = {
      name: name.trim(),
      sellingPrice: toNumber(sellingPrice),
      supplierPrice: toNumber(supplierPrice),
      status,
    };
    if (product) {
      updateProduct(product.id, draft);
      showToast('Product updated', 'success');
      onClose();
    } else {
      const created = addProduct(draft);
      showToast(`"${created.name}" added`, 'success');
      onCreated?.(created.id);
    }
  };

  return (
    <BottomSheet
      title={isEdit ? 'Edit Product' : 'New Product'}
      subtitle={isEdit ? 'Price changes apply to new daily logs' : '1 campaign = 1 product'}
      onClose={onClose}
      footer={
        <PrimaryButton type="submit" form="product-form">
          {isEdit ? 'Save Changes' : 'Create Product'}
        </PrimaryButton>
      }
    >
      <form id="product-form" onSubmit={submit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="product-name">Product / Campaign Name</FieldLabel>
          <TextInput
            id="product-name"
            value={name}
            maxLength={48}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hair Comb - Hindi Ad"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField label="Selling Price" money value={sellingPrice} onChange={setSellingPrice} />
          <NumberField label="Supplier Price / COGS" money value={supplierPrice} onChange={setSupplierPrice} />
        </div>

        {toNumber(sellingPrice) > 0 && (
          <div
            className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-[13px] ${
              margin >= 0 ? 'bg-profit-bg border-[#A7F3D0]' : 'bg-loss-bg border-[#FECACA]'
            }`}
          >
            <span className="text-muted">Margin per order (before ads)</span>
            <span className={`font-bold num ${margin >= 0 ? 'text-[#047857]' : 'text-loss'}`}>
              {formatINR(margin, { showPlus: margin > 0 })}
            </span>
          </div>
        )}

        <div>
          <FieldLabel>Status</FieldLabel>
          <StatusPicker value={status} onChange={setStatus} />
        </div>

        {product && (
          <button
            type="button"
            onClick={() => {
              if (!confirmDelete) {
                setConfirmDelete(true);
                window.setTimeout(() => setConfirmDelete(false), 3500);
                return;
              }
              deleteProduct(product.id);
              onDeleted?.();
            }}
            className={`w-full h-12 rounded-xl border text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer transition ${
              confirmDelete ? 'bg-loss text-white border-loss' : 'bg-card text-loss border-[#FECACA]'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            {confirmDelete ? `Tap again to delete product + ${logCount} logs` : 'Delete product'}
          </button>
        )}
      </form>
    </BottomSheet>
  );
};
