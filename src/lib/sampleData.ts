import { Product, TrackerLog, WorkspaceSettings } from '../types';
import { getDaysAgoDateString, getLocalDateString } from './format';

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  pin: '1234',
  isDefaultPin: true,
  partner1Name: 'Partner 1',
  partner2Name: 'Partner 2',
  updatedAt: new Date(0).toISOString(),
};

export function createSampleData(): { products: Product[]; logs: TrackerLog[] } {
  const now = Date.now();
  const iso = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();
  const today = getLocalDateString();
  const yesterday = getDaysAgoDateString(1);
  const twoDaysAgo = getDaysAgoDateString(2);

  const products: Product[] = [
    {
      id: 'sample-p-hair-comb-main',
      name: 'Hair Comb - Main',
      condition: 'scaling',
      isSample: true,
      createdAt: iso(60 * 72),
      updatedAt: iso(60 * 2),
    },
    {
      id: 'sample-p-hair-comb-english',
      name: 'Hair Comb - English Ad',
      condition: 'testing',
      isSample: true,
      createdAt: iso(60 * 30),
      updatedAt: iso(60 * 3),
    },
    {
      id: 'sample-p-posture-reels',
      name: 'Posture Corrector - Reels',
      condition: 'paused',
      isSample: true,
      createdAt: iso(60 * 96),
      updatedAt: iso(60 * 40),
    },
  ];

  const logs: TrackerLog[] = [
    {
      id: 'sample-l-1',
      type: 'campaign',
      date: today,
      productId: 'sample-p-hair-comb-main',
      revenue: 18450,
      adSpend: 5200,
      productCost: 6100,
      waitingAmount: 7800,
      rtoLoss: 650,
      paidBy: 'store',
      note: 'CBO 3 ad sets • 41 orders',
      isSample: true,
      createdAt: iso(45),
      updatedAt: iso(45),
    },
    {
      id: 'sample-l-2',
      type: 'campaign',
      date: today,
      productId: 'sample-p-hair-comb-english',
      revenue: 3980,
      adSpend: 2600,
      productCost: 1350,
      waitingAmount: 2100,
      rtoLoss: 240,
      paidBy: 'partner2',
      note: 'New English hook creative • 9 orders',
      isSample: true,
      createdAt: iso(120),
      updatedAt: iso(120),
    },
    {
      id: 'sample-l-3',
      type: 'misc_expense',
      date: today,
      amount: 1994,
      category: 'Shopify',
      paidBy: 'partner1',
      note: 'Shopify Basic plan (monthly)',
      isSample: true,
      createdAt: iso(200),
      updatedAt: iso(200),
    },
    {
      id: 'sample-l-4',
      type: 'campaign',
      date: yesterday,
      productId: 'sample-p-hair-comb-main',
      revenue: 15200,
      adSpend: 4800,
      productCost: 5000,
      waitingAmount: 4300,
      rtoLoss: 480,
      paidBy: 'partner1',
      note: 'Broad India • 34 orders',
      isSample: true,
      createdAt: iso(60 * 24),
      updatedAt: iso(60 * 24),
    },
    {
      id: 'sample-l-5',
      type: 'campaign',
      date: twoDaysAgo,
      productId: 'sample-p-posture-reels',
      revenue: 2400,
      adSpend: 3900,
      productCost: 820,
      waitingAmount: 0,
      rtoLoss: 360,
      paidBy: 'partner1',
      note: 'High CPC, low CTR — paused',
      isSample: true,
      createdAt: iso(60 * 48),
      updatedAt: iso(60 * 48),
    },
  ];

  return { products, logs };
}
