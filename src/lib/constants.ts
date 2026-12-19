export const APP_NAME = "Tudo";
export const CURRENCY = "KES";

/** 1 TudoPoint = KES 1 redemption value. */
export const POINTS_PER_KES = 1;
export const POINT_VALUE_MINOR = 100;

/** Residential rent earn: 0.5% back in TudoPoints (Tudo-funded). */
export const RENT_EARN_RATE = 0.005;

/** Neighborhood merchant earn: 1% base x merchant multiplier, merchant-funded. */
export const MERCHANT_BASE_EARN_RATE = 0.01;
export const MERCHANT_NETWORK_FEE_BPS = 250; // 2.5% merchant network fee
export const EXTERNAL_CARD_FEE_BPS = 150; // 1.5% cost recovery on external card-funded payments

export const MIN_REDEMPTION_POINTS = 50;
export const MAX_NEIGHBORHOOD_RADIUS_KM = 2;
export const REWARD_EXPIRY_MONTHS = 12;
export const RENT_MATURE_HOURS = 24;
export const MERCHANT_MATURE_HOURS = 48;
export const REFERRAL_MATURE_DAYS = 6;

export const ZONE = {
  name: "Kilimani",
  city: "Nairobi",
  label: "Kilimani, Nairobi",
  lat: -1.289,
  lng: 36.789,
} as const;

export const RAILS = ["MPESA", "BANK", "TUDO_CARD"] as const;
export type Rail = (typeof RAILS)[number];

export const QR_RAILS = ["MPESA", "TUDO_CARD"] as const;
export type QrRail = (typeof QR_RAILS)[number];

export const RAIL_LABELS: Record<Rail, string> = {
  MPESA: "M-Pesa",
  BANK: "Bank transfer",
  TUDO_CARD: "Tudo Card",
};

export const PAYMENT_KINDS = ["RENT", "UTILITY"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];

export const MERCHANT_CATEGORIES = [
  "CAFE",
  "DINING",
  "GROCERY",
  "PHARMACY",
  "SALON",
  "FITNESS",
  "HOME",
] as const;
export type MerchantCategory = (typeof MERCHANT_CATEGORIES)[number];

export const CATEGORY_META: Record<
  MerchantCategory,
  { label: string; singular: string; pin: string; soft: string; text: string }
> = {
  CAFE: { label: "Cafés", singular: "Café", pin: "#B8752D", soft: "#F7ECDD", text: "#7A4A17" },
  DINING: { label: "Dining", singular: "Dining", pin: "#8C3B2E", soft: "#F7E6E1", text: "#6E2A20" },
  GROCERY: { label: "Groceries", singular: "Grocery", pin: "#3F6B52", soft: "#E5F0E9", text: "#2B523E" },
  PHARMACY: { label: "Pharmacies", singular: "Pharmacy", pin: "#2F6B7A", soft: "#E2F0F3", text: "#214E59" },
  SALON: { label: "Salons", singular: "Salon", pin: "#8A4B6B", soft: "#F4E7EE", text: "#65354E" },
  FITNESS: { label: "Fitness", singular: "Fitness", pin: "#5A1A26", soft: "#F2E3E6", text: "#5A1A26" },
  HOME: { label: "Home services", singular: "Home services", pin: "#6B5B45", soft: "#F1ECE3", text: "#4F4230" },
};

export const LEDGER_TYPES = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"] as const;
export type LedgerAccountType = (typeof LEDGER_TYPES)[number];

export const REWARD_STATES = ["PENDING", "SPENDABLE", "EXPIRED"] as const;
export type RewardState = (typeof REWARD_STATES)[number];

export const TRANSACTION_KINDS = [
  "OPENING_BALANCE",
  "RENT_PAYMENT",
  "UTILITY_PAYMENT",
  "KE_QR_PAYMENT",
  "REWARD_EARN",
  "REWARD_REDEEM",
  "REWARD_EXPIRE",
] as const;
export type TransactionKind = (typeof TRANSACTION_KINDS)[number];

export const TX_KIND_LABELS: Record<TransactionKind, string> = {
  OPENING_BALANCE: "Opening balance",
  RENT_PAYMENT: "Rent payment",
  UTILITY_PAYMENT: "Utility payment",
  KE_QR_PAYMENT: "Neighborhood payment",
  REWARD_EARN: "Points earned",
  REWARD_REDEEM: "Points redeemed",
  REWARD_EXPIRE: "Points expired",
};
