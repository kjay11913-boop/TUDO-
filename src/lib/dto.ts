import type { MerchantCategory, RewardState } from "./constants";

export type RewardLotDTO = {
  id: string;
  title: string;
  sourceType: string;
  funder: string;
  pointsOriginal: number;
  pointsRemaining: number;
  pointsUsed: number;
  state: RewardState;
  earnedAt: string;
  maturesAt: string;
  expiresAt: string;
  expiredAt: string | null;
};

export type RewardTotalsDTO = {
  spendable: number;
  pending: number;
  expiredLifetime: number;
  lifetimeEarned: number;
  expiringSoon: number;
  billCreditMinor: number;
  spendableValueMinor: number;
  pendingValueMinor: number;
  expiredValueMinor: number;
  nextMaturityAt: string | null;
  nextMaturityPoints: number;
};

export type RewardSummaryDTO = RewardTotalsDTO & {
  lots: RewardLotDTO[];
};

export type RedemptionDTO = {
  id: string;
  points: number;
  valueMinor: number;
  remainingMinor: number;
  status: string;
  createdAt: string;
  appliedAt: string | null;
};

export type PropertyDTO = {
  id: string;
  name: string;
  unitLabel: string;
  address: string;
  area: string;
  landlordName: string;
  landlordPhone: string;
  monthlyRentMinor: number;
  dueDay: number;
  isPrimary: boolean;
};

export type ObligationDTO = {
  id: string;
  propertyId: string | null;
  propertyName: string | null;
  type: string;
  providerName: string;
  periodLabel: string;
  amountDueMinor: number;
  dueDate: string;
  status: string;
  autopay: boolean;
  paidAt: string | null;
};

export type RentOptionDTO = {
  property: PropertyDTO;
  obligation: ObligationDTO | null;
};

export type MerchantDTO = {
  id: string;
  name: string;
  slug: string;
  category: MerchantCategory;
  area: string;
  address: string;
  lat: number;
  lng: number;
  earnMultiplier: number;
  perk: string;
  description: string;
  tillCode: string;
  tillName: string;
  distanceKm: number;
  distanceLabel: string;
  isInsideRadius: boolean;
};

export type MetricDTO = {
  id: string;
  label: string;
  value: string;
  detail: string;
  householdsIncluded: number;
  periodLabel: string;
};

export type TransactionDTO = {
  id: string;
  reference: string;
  kind: string;
  rail: string;
  status: string;
  amountMinor: number;
  feeMinor: number;
  creditAppliedMinor: number;
  totalMinor: number;
  pointsDelta: number;
  description: string;
  createdAt: string;
  metadata: Record<string, unknown>;
  merchantName: string | null;
};

export type LedgerEntryDTO = {
  id: string;
  direction: "DEBIT" | "CREDIT";
  amountMinor: number;
  accountCode: string;
  accountName: string;
  accountType: string;
  memo: string | null;
};

export type LedgerTransactionDTO = TransactionDTO & {
  entries: LedgerEntryDTO[];
};

export type LedgerAccountRowDTO = {
  id: string;
  code: string;
  name: string;
  type: string;
  description: string;
  debitMinor: number;
  creditMinor: number;
  netBalanceMinor: number;
  normalSide: "DR" | "CR";
};

export type CardDTO = {
  last4: string;
  brand: string;
  product: string;
  expMonth: number;
  expYear: number;
  expiry: string;
  frozen: boolean;
  status: string;
};

export type InsightDTO = {
  id: string;
  tone: "maroon" | "sage" | "gold" | "ink";
  eyebrow: string;
  title: string;
  body: string;
  actionLabel: string;
  actionHref: string;
};

export type HelperContext = {
  firstName: string;
  area: string;
  rewards: RewardTotalsDTO;
  obligations: ObligationDTO[];
  merchants: MerchantDTO[];
};

export type HelperReply = {
  reply: string;
  suggestions: string[];
  intent: string;
};

export type DashboardData = {
  firstName: string;
  area: string;
  rewards: RewardTotalsDTO;
  properties: PropertyDTO[];
  obligations: ObligationDTO[];
  recentTransactions: TransactionDTO[];
  metrics: MetricDTO[];
  topMerchants: MerchantDTO[];
  insights: InsightDTO[];
};

export type PayPageData = {
  firstName: string;
  rewards: RewardTotalsDTO;
  rentOptions: RentOptionDTO[];
  bills: ObligationDTO[];
  merchants: MerchantDTO[];
  defaultMerchantSlug: string | null;
};

export type RewardsPageData = {
  firstName: string;
  rewards: RewardSummaryDTO;
  merchants: MerchantDTO[];
  metrics: MetricDTO[];
  redemptions: RedemptionDTO[];
};

export type CardPageData = {
  firstName: string;
  card: CardDTO;
  recentCardTransactions: TransactionDTO[];
  cardSpendMinor: number;
  cardTransactionsCount: number;
  rewards: RewardTotalsDTO;
};

export type LedgerPageData = {
  accounts: LedgerAccountRowDTO[];
  totals: {
    debitMinor: number;
    creditMinor: number;
    netDebitMinor: number;
    netCreditMinor: number;
    transactionCount: number;
    entryCount: number;
    balanced: boolean;
  };
  transactions: LedgerTransactionDTO[];
};

export type PaymentReceiptDTO = {
  id: string;
  reference: string;
  kind: string;
  rail: string;
  status: string;
  amountMinor: number;
  feeMinor: number;
  creditAppliedMinor: number;
  totalMinor: number;
  pointsDelta: number;
  description: string;
  createdAt: string;
};

export type RewardEarnedDTO = {
  title: string;
  points: number;
  state: string;
  maturesAt: string;
  expiresAt: string;
  pointsValueMinor: number;
  earnMultiplier: number | null;
  networkFeeMinor: number;
  merchantPayoutMinor: number;
  funder: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestions?: string[];
};

export type AiPageData = {
  context: HelperContext;
  insights: InsightDTO[];
  greeting: HelperReply;
  suggestions: string[];
};
