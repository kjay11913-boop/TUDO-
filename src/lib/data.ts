import type { Prisma } from "@prisma/client";
import { answerHelper, buildAiGreeting, buildInsights, HELPER_SUGGESTIONS, rankMerchants } from "./ai";
import type { SessionUser } from "./auth";
import { cardExpiryLabel } from "./card";
import { MERCHANT_CATEGORIES, ZONE, type MerchantCategory, type RewardState } from "./constants";
import type {
  AiPageData,
  CardDTO,
  CardPageData,
  DashboardData,
  HelperContext,
  HelperReply,
  LedgerAccountRowDTO,
  LedgerPageData,
  LedgerTransactionDTO,
  MerchantDTO,
  MetricDTO,
  ObligationDTO,
  PayPageData,
  PropertyDTO,
  RedemptionDTO,
  RewardLotDTO,
  RewardsPageData,
  RewardSummaryDTO,
  RewardTotalsDTO,
  TransactionDTO,
} from "./dto";
import { distanceFromHomeKm, formatDistance, isInsideNeighborhood } from "./geo";
import { parseMetadata, type DbTx } from "./ledger";
import { prisma } from "./prisma";
import { getRewardSummary, runRewardMaintenance, type RewardSummary } from "./rewards";

const TX_OPTIONS = { timeout: 20_000, maxWait: 10_000 };

function runInTx<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn, TX_OPTIONS);
}

export function firstNameOf(user: { name: string }): string {
  return user.name.split(/\s+/)[0] || user.name;
}

function toRewardTotals(summary: RewardSummary | RewardSummaryDTO): RewardTotalsDTO {
  return {
    spendable: summary.spendable,
    pending: summary.pending,
    expiredLifetime: summary.expiredLifetime,
    lifetimeEarned: summary.lifetimeEarned,
    expiringSoon: summary.expiringSoon,
    billCreditMinor: summary.billCreditMinor,
    spendableValueMinor: summary.spendableValueMinor,
    pendingValueMinor: summary.pendingValueMinor,
    expiredValueMinor: summary.expiredValueMinor,
    nextMaturityAt:
      summary.nextMaturityAt instanceof Date
        ? summary.nextMaturityAt.toISOString()
        : (summary.nextMaturityAt ?? null),
    nextMaturityPoints: summary.nextMaturityPoints,
  };
}

type RawLot = {
  id: string;
  title: string;
  sourceType: string;
  funder: string;
  pointsOriginal: number;
  pointsRemaining: number;
  pointsUsed: number;
  state: string;
  earnedAt: Date;
  maturesAt: Date;
  expiresAt: Date;
  expiredAt: Date | null;
};

function toRewardLot(lot: RawLot): RewardLotDTO {
  return {
    id: lot.id,
    title: lot.title,
    sourceType: lot.sourceType,
    funder: lot.funder,
    pointsOriginal: lot.pointsOriginal,
    pointsRemaining: lot.pointsRemaining,
    pointsUsed: lot.pointsUsed,
    state: lot.state as RewardState,
    earnedAt: lot.earnedAt.toISOString(),
    maturesAt: lot.maturesAt.toISOString(),
    expiresAt: lot.expiresAt.toISOString(),
    expiredAt: lot.expiredAt ? lot.expiredAt.toISOString() : null,
  };
}

type RawProperty = {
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

function toProperty(property: RawProperty): PropertyDTO {
  return {
    id: property.id,
    name: property.name,
    unitLabel: property.unitLabel,
    address: property.address,
    area: property.area,
    landlordName: property.landlordName,
    landlordPhone: property.landlordPhone,
    monthlyRentMinor: property.monthlyRentMinor,
    dueDay: property.dueDay,
    isPrimary: property.isPrimary,
  };
}

type RawObligation = {
  id: string;
  propertyId: string | null;
  type: string;
  providerName: string;
  periodLabel: string;
  amountDueMinor: number;
  dueDate: Date;
  status: string;
  autopay: boolean;
  paidAt: Date | null;
  property?: { name: string } | null;
};

function toObligation(obligation: RawObligation): ObligationDTO {
  return {
    id: obligation.id,
    propertyId: obligation.propertyId,
    propertyName: obligation.property?.name ?? null,
    type: obligation.type,
    providerName: obligation.providerName,
    periodLabel: obligation.periodLabel,
    amountDueMinor: obligation.amountDueMinor,
    dueDate: obligation.dueDate.toISOString(),
    status: obligation.status,
    autopay: obligation.autopay,
    paidAt: obligation.paidAt ? obligation.paidAt.toISOString() : null,
  };
}

type RawMerchant = {
  id: string;
  name: string;
  slug: string;
  category: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  earnMultiplier: number;
  perk: string;
  description: string;
  tillCode: string;
  tillName: string;
};

function toMerchant(merchant: RawMerchant): MerchantDTO {
  const distanceKm = distanceFromHomeKm(merchant);
  const category = (MERCHANT_CATEGORIES as readonly string[]).includes(merchant.category)
    ? (merchant.category as MerchantCategory)
    : "HOME";
  return {
    id: merchant.id,
    name: merchant.name,
    slug: merchant.slug,
    category,
    area: merchant.area,
    address: merchant.address,
    lat: merchant.lat,
    lng: merchant.lng,
    earnMultiplier: merchant.earnMultiplier,
    perk: merchant.perk,
    description: merchant.description,
    tillCode: merchant.tillCode,
    tillName: merchant.tillName,
    distanceKm,
    distanceLabel: formatDistance(distanceKm),
    isInsideRadius: isInsideNeighborhood(merchant),
  };
}

function byDistance(a: MerchantDTO, b: MerchantDTO): number {
  return a.distanceKm - b.distanceKm;
}

type RawMetric = {
  id: string;
  label: string;
  value: string;
  detail: string;
  householdsIncluded: number;
  periodLabel: string;
};

function toMetric(metric: RawMetric): MetricDTO {
  return {
    id: metric.id,
    label: metric.label,
    value: metric.value,
    detail: metric.detail,
    householdsIncluded: metric.householdsIncluded,
    periodLabel: metric.periodLabel,
  };
}

type RawTransaction = {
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
  createdAt: Date;
  metadata: string | null;
  merchant?: { name: string } | null;
};

function toTransaction(transaction: RawTransaction): TransactionDTO {
  return {
    id: transaction.id,
    reference: transaction.reference,
    kind: transaction.kind,
    rail: transaction.rail,
    status: transaction.status,
    amountMinor: transaction.amountMinor,
    feeMinor: transaction.feeMinor,
    creditAppliedMinor: transaction.creditAppliedMinor,
    totalMinor: transaction.totalMinor,
    pointsDelta: transaction.pointsDelta,
    description: transaction.description,
    createdAt: transaction.createdAt.toISOString(),
    metadata: parseMetadata(transaction.metadata),
    merchantName: transaction.merchant?.name ?? null,
  };
}

type RawRedemption = {
  id: string;
  points: number;
  valueMinor: number;
  remainingMinor: number;
  status: string;
  createdAt: Date;
  appliedAt: Date | null;
};

function toRedemption(redemption: RawRedemption): RedemptionDTO {
  return {
    id: redemption.id,
    points: redemption.points,
    valueMinor: redemption.valueMinor,
    remainingMinor: redemption.remainingMinor,
    status: redemption.status,
    createdAt: redemption.createdAt.toISOString(),
    appliedAt: redemption.appliedAt ? redemption.appliedAt.toISOString() : null,
  };
}

function makeContext(input: {
  user: SessionUser;
  rewards: RewardTotalsDTO;
  obligations: ObligationDTO[];
  merchants: MerchantDTO[];
}): HelperContext {
  return {
    firstName: firstNameOf(input.user),
    area: input.user.household?.area ?? ZONE.name,
    rewards: input.rewards,
    obligations: input.obligations,
    merchants: input.merchants,
  };
}

async function loadOpenObligations(tx: DbTx, householdId: string) {
  return tx.obligation.findMany({
    where: { householdId, status: { in: ["OPEN", "UPCOMING"] } },
    include: { property: { select: { name: true } } },
    orderBy: { dueDate: "asc" },
  });
}

async function loadActiveMerchants(tx: DbTx) {
  return tx.merchant.findMany({ where: { isActive: true } });
}

/** Used by the app shell for the points pill. */
export async function getRewardTotalsForUser(
  user: Pick<SessionUser, "id" | "householdId">,
): Promise<RewardTotalsDTO> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });
    const summary = await getRewardSummary(tx, { userId: user.id, householdId: user.householdId, now });
    return toRewardTotals(summary);
  });
}

export async function getDashboardData(user: SessionUser): Promise<DashboardData> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });
    const summary = await getRewardSummary(tx, { userId: user.id, householdId: user.householdId, now });
    const properties = await tx.property.findMany({
      where: { householdId: user.householdId },
      orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
    });
    const rawObligations = await loadOpenObligations(tx, user.householdId);
    const rawTransactions = await tx.transaction.findMany({
      where: { householdId: user.householdId, kind: { not: "OPENING_BALANCE" } },
      orderBy: [{ createdAt: "desc" }, { kind: "asc" }],
      take: 8,
      include: { merchant: { select: { name: true } } },
    });
    const rawMetrics = await tx.neighborhoodMetric.findMany({ orderBy: { sortOrder: "asc" }, take: 4 });
    const rawMerchants = await loadActiveMerchants(tx);

    const rewards = toRewardTotals(summary);
    const obligations = rawObligations.map(toObligation);
    const merchants = rawMerchants.map(toMerchant).sort(byDistance);
    const metrics = rawMetrics.map(toMetric);
    const context = makeContext({ user, rewards, obligations, merchants });

    return {
      firstName: firstNameOf(user),
      area: user.household?.area ?? ZONE.name,
      rewards,
      properties: properties.map(toProperty),
      obligations,
      recentTransactions: rawTransactions.map(toTransaction),
      metrics,
      topMerchants: rankMerchants(merchants).slice(0, 3),
      insights: buildInsights(context),
    };
  });
}

export async function getPayPageData(
  user: SessionUser,
  preferredMerchantSlug?: string | null,
): Promise<PayPageData> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });
    const summary = await getRewardSummary(tx, { userId: user.id, householdId: user.householdId, now });
    const properties = await tx.property.findMany({
      where: { householdId: user.householdId },
      orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
    });
    const rawObligations = await loadOpenObligations(tx, user.householdId);
    const rawMerchants = await loadActiveMerchants(tx);

    const obligations = rawObligations.map(toObligation);
    const merchants = rawMerchants.map(toMerchant).sort(byDistance);
    const propertiesDto = properties.map(toProperty);

    const rentOptions = propertiesDto.map((property) => ({
      property,
      obligation:
        obligations
          .filter((item) => item.type === "RENT" && item.propertyId === property.id)
          .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0] ?? null,
    }));

    const bills = obligations.filter((item) => item.type !== "RENT");
    const preferred = preferredMerchantSlug
      ? merchants.find((merchant) => merchant.slug === preferredMerchantSlug)
      : undefined;
    const defaultMerchant =
      preferred ?? rankMerchants(merchants)[0] ?? merchants[0] ?? null;

    return {
      firstName: firstNameOf(user),
      rewards: toRewardTotals(summary),
      rentOptions,
      bills,
      merchants,
      defaultMerchantSlug: defaultMerchant?.slug ?? null,
    };
  });
}

export async function getRewardsPageData(user: SessionUser): Promise<RewardsPageData> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });
    const summary = await getRewardSummary(tx, { userId: user.id, householdId: user.householdId, now });
    const rawMerchants = await loadActiveMerchants(tx);
    const rawMetrics = await tx.neighborhoodMetric.findMany({ orderBy: { sortOrder: "asc" } });
    const rawRedemptions = await tx.rewardRedemption.findMany({
      where: { userId: user.id, householdId: user.householdId },
      orderBy: { createdAt: "desc" },
      take: 6,
    });

    const rewards: RewardSummaryDTO = {
      ...toRewardTotals(summary),
      lots: summary.lots.map(toRewardLot),
    };

    return {
      firstName: firstNameOf(user),
      rewards,
      merchants: rawMerchants.map(toMerchant).sort(byDistance),
      metrics: rawMetrics.map(toMetric),
      redemptions: rawRedemptions.map(toRedemption),
    };
  });
}

export async function getCardPageData(user: SessionUser): Promise<CardPageData> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });
    const summary = await getRewardSummary(tx, { userId: user.id, householdId: user.householdId, now });
    const card = await tx.cardAccount.findUnique({ where: { userId: user.id } });
    if (!card) {
      throw new Error("No Tudo Card is attached to this household.");
    }

    const cardStats = await tx.transaction.aggregate({
      where: {
        userId: user.id,
        rail: "TUDO_CARD",
        kind: { in: ["RENT_PAYMENT", "UTILITY_PAYMENT", "KE_QR_PAYMENT"] },
      },
      _sum: { totalMinor: true },
      _count: { _all: true },
    });

    const recent = await tx.transaction.findMany({
      where: {
        userId: user.id,
        rail: "TUDO_CARD",
        kind: { in: ["RENT_PAYMENT", "UTILITY_PAYMENT", "KE_QR_PAYMENT"] },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { merchant: { select: { name: true } } },
    });

    const cardDto: CardDTO = {
      last4: card.last4,
      brand: card.brand,
      product: card.product,
      expMonth: card.expMonth,
      expYear: card.expYear,
      expiry: cardExpiryLabel(card.expMonth, card.expYear),
      frozen: card.frozen,
      status: card.status,
    };

    return {
      firstName: firstNameOf(user),
      card: cardDto,
      recentCardTransactions: recent.map(toTransaction),
      cardSpendMinor: cardStats._sum.totalMinor ?? 0,
      cardTransactionsCount: cardStats._count._all,
      rewards: toRewardTotals(summary),
    };
  });
}

export async function getLedgerPageData(user: SessionUser): Promise<LedgerPageData> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });

    const accounts = await tx.ledgerAccount.findMany({ orderBy: { code: "asc" } });
    const grouped = await tx.ledgerEntry.groupBy({
      by: ["accountId", "direction"],
      _sum: { amountMinor: true },
    });
    const activity = new Map<string, { debit: number; credit: number }>();
    for (const row of grouped) {
      const current = activity.get(row.accountId) ?? { debit: 0, credit: 0 };
      if (row.direction === "DEBIT") current.debit += row._sum.amountMinor ?? 0;
      else current.credit += row._sum.amountMinor ?? 0;
      activity.set(row.accountId, current);
    }

    const accountRows: LedgerAccountRowDTO[] = accounts.map((account) => {
      const totals = activity.get(account.id) ?? { debit: 0, credit: 0 };
      const net = totals.debit - totals.credit;
      return {
        id: account.id,
        code: account.code,
        name: account.name,
        type: account.type,
        description: account.description,
        debitMinor: totals.debit,
        creditMinor: totals.credit,
        netBalanceMinor: Math.abs(net),
        normalSide: net >= 0 ? "DR" : "CR",
      };
    });

    let debitMinor = 0;
    let creditMinor = 0;
    let netDebitMinor = 0;
    let netCreditMinor = 0;
    for (const row of accountRows) {
      debitMinor += row.debitMinor;
      creditMinor += row.creditMinor;
      if (row.normalSide === "DR") netDebitMinor += row.netBalanceMinor;
      else netCreditMinor += row.netBalanceMinor;
    }

    const rawTransactions = await tx.transaction.findMany({
      where: { householdId: user.householdId },
      orderBy: [{ createdAt: "desc" }, { reference: "desc" }],
      take: 30,
      include: {
        merchant: { select: { name: true } },
        entries: { include: { account: true } },
      },
    });

    const transactionCount = await tx.transaction.count();
    const entryCount = await tx.ledgerEntry.count();

    const transactions: LedgerTransactionDTO[] = rawTransactions.map((transaction) => ({
      ...toTransaction(transaction),
      entries: [...transaction.entries]
        .sort((a, b) => {
          if (a.direction !== b.direction) return a.direction === "DEBIT" ? -1 : 1;
          return a.account.code.localeCompare(b.account.code);
        })
        .map((entry) => ({
          id: entry.id,
          direction: entry.direction === "CREDIT" ? "CREDIT" : "DEBIT",
          amountMinor: entry.amountMinor,
          accountCode: entry.account.code,
          accountName: entry.account.name,
          accountType: entry.account.type,
          memo: entry.memo,
        })),
    }));

    return {
      accounts: accountRows,
      totals: {
        debitMinor,
        creditMinor,
        netDebitMinor,
        netCreditMinor,
        transactionCount,
        entryCount,
        balanced: debitMinor === creditMinor && netDebitMinor === netCreditMinor,
      },
      transactions,
    };
  });
}

export async function getAiPageData(user: SessionUser): Promise<AiPageData> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });
    const summary = await getRewardSummary(tx, { userId: user.id, householdId: user.householdId, now });
    const rawObligations = await loadOpenObligations(tx, user.householdId);
    const rawMerchants = await loadActiveMerchants(tx);

    const context = makeContext({
      user,
      rewards: toRewardTotals(summary),
      obligations: rawObligations.map(toObligation),
      merchants: rawMerchants.map(toMerchant).sort(byDistance),
    });

    return {
      context,
      insights: buildInsights(context),
      greeting: buildAiGreeting(context),
      suggestions: HELPER_SUGGESTIONS,
    };
  });
}

export async function replyAsHelper(user: SessionUser, message: string): Promise<HelperReply> {
  return runInTx(async (tx) => {
    const now = new Date();
    await runRewardMaintenance(tx, { userId: user.id, householdId: user.householdId, now });
    const summary = await getRewardSummary(tx, { userId: user.id, householdId: user.householdId, now });
    const rawObligations = await loadOpenObligations(tx, user.householdId);
    const rawMerchants = await loadActiveMerchants(tx);
    const context = makeContext({
      user,
      rewards: toRewardTotals(summary),
      obligations: rawObligations.map(toObligation),
      merchants: rawMerchants.map(toMerchant).sort(byDistance),
    });
    return answerHelper(message, context);
  });
}

/** Public social proof for the landing page. No household data is exposed. */
export async function getPublicWaitlistCount(): Promise<number> {
  return prisma.waitlistEntry.count();
}
