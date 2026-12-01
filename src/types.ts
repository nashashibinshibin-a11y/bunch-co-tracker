export type Condition = 'testing' | 'winning' | 'scaling' | 'paused';

export type LogType = 'campaign' | 'misc_expense';

export type PaidBy = 'partner1' | 'partner2' | 'store';

export type MiscCategory = 'Tools' | 'Shopify' | 'Wallet' | 'Other';

export type DateFilter = 'today' | 'week' | 'month' | 'all';

export type ActiveScreen = 'overview' | 'activity';

export type ActivityFilter = 'all' | 'campaign' | 'misc_expense';

/** A product or campaign line we run ads for, e.g. "Hair Comb - English Ad". */
export interface Product {
  id: string;
  name: string;
  condition: Condition;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** One logged result: either a campaign/daily result for a product, or a misc expense. */
export interface TrackerLog {
  id: string;
  type: LogType;
  /** YYYY-MM-DD local date */
  date: string;
  note?: string;
  isSample?: boolean;

  // Campaign / daily result
  productId?: string;
  revenue?: number;
  adSpend?: number;
  productCost?: number;
  waitingAmount?: number;
  rtoLoss?: number;

  // Misc expense
  amount?: number;
  category?: MiscCategory;

  /** Who paid out of pocket: the ad spend (campaign) or the expense (misc). */
  paidBy?: PaidBy;

  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceSettings {
  pin: string;
  isDefaultPin: boolean;
  partner1Name: string;
  partner2Name: string;
  updatedAt: string;
}

export interface SupabaseConnectionConfig {
  url: string;
  anonKey: string;
  workspaceId: string;
}

export type SyncStatus = 'local' | 'connecting' | 'live' | 'error';

export interface CampaignTotals {
  revenue: number;
  adSpend: number;
  productCost: number;
  waiting: number;
  rtoLoss: number;
  /** revenue − ad spend − product cost − RTO/loss */
  net: number;
  logCount: number;
}

export interface ProductWithStats extends Product {
  stats: CampaignTotals;
  lastLoggedDate?: string;
}

export interface DashboardMetrics {
  revenue: number;
  adSpend: number;
  productCost: number;
  miscTotal: number;
  /** Ad spend + product/COGS + misc */
  totalSpend: number;
  waiting: number;
  rtoLoss: number;
  /** revenue − total spend − RTO/loss */
  netProfit: number;
  /** revenue ÷ ad spend (null when no ad spend) */
  roas: number | null;
  /** net profit ÷ (total spend + RTO/loss) × 100 (null when nothing spent) */
  roi: number | null;
  losingProducts: number;
  losingBurn: number;
  partner1Paid: number;
  partner2Paid: number;
  storePaid: number;
}
