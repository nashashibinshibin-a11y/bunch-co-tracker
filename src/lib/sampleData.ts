import { Entry, Product } from '../types';
import { getDaysAgoDateString, getLocalDateString } from './format';

export const FOUNDERS = ['Shibin', 'Shamil'] as const;

export function createSampleData(): { products: Product[]; entries: Entry[] } {
  const now = Date.now();
  const iso = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();
  const today = getLocalDateString();
  const yesterday = getDaysAgoDateString(1);
  const twoDaysAgo = getDaysAgoDateString(2);

  const comb = 'sample-p-hair-comb';
  const combEn = 'sample-p-hair-comb-english';
  const posture = 'sample-p-posture';

  const products: Product[] = [
    {
      id: comb,
      name: 'Hair Comb - Main',
      sellingPrice: 499,
      supplierPrice: 165,
      status: 'scaling',
      isSample: true,
      createdAt: iso(60 * 80),
      updatedAt: iso(60 * 2),
    },
    {
      id: combEn,
      name: 'Hair Comb - English Ad',
      sellingPrice: 499,
      supplierPrice: 165,
      status: 'testing',
      isSample: true,
      createdAt: iso(60 * 30),
      updatedAt: iso(60 * 3),
    },
    {
      id: posture,
      name: 'Posture Corrector',
      sellingPrice: 799,
      supplierPrice: 290,
      status: 'paused',
      isSample: true,
      createdAt: iso(60 * 100),
      updatedAt: iso(60 * 40),
    },
  ];

  const daily = (
    id: string,
    productId: string,
    date: string,
    adSpend: number,
    codOrders: number,
    prepaidOrders: number,
    sellingPrice: number,
    supplierPrice: number,
    rtoLoss: number,
    minsAgo: number,
    note?: string
  ): Entry => ({
    id,
    kind: 'daily',
    productId,
    date,
    adSpend,
    codOrders,
    prepaidOrders,
    sellingPrice,
    supplierPrice,
    rtoLoss: rtoLoss || undefined,
    note,
    isSample: true,
    createdAt: iso(minsAgo),
    updatedAt: iso(minsAgo),
  });

  const entries: Entry[] = [
    daily('sample-d-1', comb, today, 5200, 28, 9, 499, 165, 650, 40, 'CBO · 3 ad sets'),
    daily('sample-d-2', combEn, today, 2600, 6, 2, 499, 165, 0, 90, 'New English hook'),
    daily('sample-d-3', comb, yesterday, 4800, 24, 8, 499, 165, 480, 60 * 24),
    daily('sample-d-4', posture, twoDaysAgo, 3900, 3, 1, 799, 290, 0, 60 * 48, 'High CPC — paused'),
    {
      id: 'sample-r-1',
      kind: 'rto',
      productId: posture,
      date: yesterday,
      amount: 360,
      note: '2 COD parcels returned',
      isSample: true,
      createdAt: iso(60 * 20),
      updatedAt: iso(60 * 20),
    },
  ];

  return { products, entries };
}
