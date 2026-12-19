import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { AppError } from "./errors";

export type DbTx = Prisma.TransactionClient;

export const ACCOUNT_DEFS = [
  {
    key: "CASH",
    code: "1000",
    name: "Cash & settlement clearing",
    type: "ASSET",
    description: "Cash and mobile-money float held in Tudo's segregated clearing accounts.",
  },
  {
    key: "LANDLORD_PAYABLE",
    code: "2000",
    name: "Landlord payable",
    type: "LIABILITY",
    description: "Residential rent collected from members and owed to landlords.",
  },
  {
    key: "UTILITY_BILLER_PAYABLE",
    code: "2050",
    name: "Utility biller payable",
    type: "LIABILITY",
    description: "Utility payments collected from members and owed to billers.",
  },
  {
    key: "MERCHANT_PAYABLE",
    code: "2100",
    name: "Merchant payable",
    type: "LIABILITY",
    description: "Settlement balance owed to neighborhood merchants after fees and rewards.",
  },
  {
    key: "MERCHANT_SETTLEMENT_CLEARING",
    code: "2150",
    name: "Merchant settlement clearing",
    type: "LIABILITY",
    description: "Intraday clearing account for KE-QR payments awaiting merchant settlement.",
  },
  {
    key: "TUDO_POINTS_LIABILITY",
    code: "2200",
    name: "TudoPoints liability",
    type: "LIABILITY",
    description: "Outstanding TudoPoints valued at KES 1 per point (100 cents each).",
  },
  {
    key: "BILL_CREDITS_LIABILITY",
    code: "2250",
    name: "Bill credits liability",
    type: "LIABILITY",
    description: "Redeemed points converted to bill credit and awaiting application to a bill.",
  },
  {
    key: "OPENING_EQUITY",
    code: "3000",
    name: "Opening equity",
    type: "EQUITY",
    description: "Seed capital in the demo clearing accounts.",
  },
  {
    key: "MERCHANT_NETWORK_FEE_REVENUE",
    code: "4000",
    name: "Merchant network fees",
    type: "REVENUE",
    description: "2.5% network fee funded by merchants on KE-QR transactions.",
  },
  {
    key: "EXTERNAL_CARD_FEE_REVENUE",
    code: "4050",
    name: "External card cost recovery",
    type: "REVENUE",
    description: "1.5% cost-recovery fee on external Tudo Card funding for rent and bills.",
  },
  {
    key: "REWARD_EXPENSE",
    code: "5000",
    name: "Reward expense",
    type: "EXPENSE",
    description: "Tudo-funded points issued on rent payments and referral bonuses.",
  },
] as const;

export type AccountCode = (typeof ACCOUNT_DEFS)[number]["key"];
export type EntryDirection = "DEBIT" | "CREDIT";

export type JournalLineInput = {
  account: AccountCode;
  direction: EntryDirection;
  amountMinor: number;
  memo?: string;
};

export type PostJournalInput = {
  reference?: string;
  idempotencyKey?: string | null;
  userId: string;
  householdId: string;
  merchantId?: string | null;
  obligationId?: string | null;
  kind: string;
  status?: string;
  rail: string;
  amountMinor: number;
  feeMinor?: number;
  creditAppliedMinor?: number;
  totalMinor: number;
  pointsDelta?: number;
  description: string;
  metadata?: Record<string, unknown> | string | null;
  createdAt?: Date;
  lines: JournalLineInput[];
};

export async function ensureChartOfAccounts(tx: DbTx) {
  for (const account of ACCOUNT_DEFS) {
    await tx.ledgerAccount.upsert({
      where: { code: account.code },
      update: {
        name: account.name,
        type: account.type,
        description: account.description,
      },
      create: {
        code: account.code,
        name: account.name,
        type: account.type,
        description: account.description,
      },
    });
  }
}

const ACCOUNT_BY_KEY = new Map(ACCOUNT_DEFS.map((account) => [account.key, account]));

async function resolveAccounts(tx: DbTx, keys: AccountCode[]) {
  const uniqueKeys = Array.from(new Set(keys));
  const defs = uniqueKeys.map((key) => ACCOUNT_BY_KEY.get(key)!);
  const codes = defs.map((def) => def.code);
  let accounts = await tx.ledgerAccount.findMany({ where: { code: { in: codes } } });
  if (accounts.length !== codes.length) {
    await ensureChartOfAccounts(tx);
    accounts = await tx.ledgerAccount.findMany({ where: { code: { in: codes } } });
  }

  const idByCode = new Map(accounts.map((account) => [account.code, account.id]));
  const idByKey = new Map<AccountCode, string>();
  for (const def of defs) {
    const id = idByCode.get(def.code);
    if (!id) {
      throw new AppError(
        "LEDGER_ACCOUNT_MISSING",
        `Ledger account ${def.code} (${def.name}) is not configured.`,
        500,
      );
    }
    idByKey.set(def.key, id);
  }
  return idByKey;
}

function buildReference(kind: string): string {
  const prefix = kind.replace(/[^A-Z]/g, "").slice(0, 3) || "JRN";
  return `TDO-${prefix}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

/**
 * Posts an immutable, balanced journal to the ledger.
 * Every transaction must have at least one debit and one credit and the
 * debits must equal the credits to the cent.
 */
export async function postJournal(tx: DbTx, input: PostJournalInput) {
  const lines = input.lines
    .filter((line) => line.amountMinor !== 0)
    .map((line) => {
      if (!Number.isInteger(line.amountMinor) || line.amountMinor < 0) {
        throw new AppError("INVALID_JOURNAL_LINE", "Journal line amounts must be non-negative integer cents.", 500);
      }
      return line;
    });

  if (lines.length < 2) {
    throw new AppError("UNBALANCED_JOURNAL", "A journal needs at least two non-zero lines.", 500);
  }

  let debits = 0;
  let credits = 0;
  for (const line of lines) {
    if (line.direction === "DEBIT") debits += line.amountMinor;
    else credits += line.amountMinor;
  }

  if (debits !== credits || debits <= 0) {
    throw new AppError(
      "UNBALANCED_JOURNAL",
      `Journal is not balanced: debits ${debits} vs credits ${credits}.`,
      500,
    );
  }

  const accountIds = await resolveAccounts(
    tx,
    lines.map((line) => line.account),
  );

  const metadata =
    input.metadata === undefined || input.metadata === null
      ? null
      : typeof input.metadata === "string"
        ? input.metadata
        : JSON.stringify(input.metadata);

  const createdAt = input.createdAt ?? new Date();

  return tx.transaction.create({
    data: {
      reference: input.reference ?? buildReference(input.kind),
      idempotencyKey: input.idempotencyKey ?? null,
      userId: input.userId,
      householdId: input.householdId,
      merchantId: input.merchantId ?? null,
      obligationId: input.obligationId ?? null,
      kind: input.kind,
      status: input.status ?? "COMPLETED",
      rail: input.rail,
      amountMinor: input.amountMinor,
      feeMinor: input.feeMinor ?? 0,
      creditAppliedMinor: input.creditAppliedMinor ?? 0,
      totalMinor: input.totalMinor,
      pointsDelta: input.pointsDelta ?? 0,
      description: input.description,
      metadata,
      createdAt,
      entries: {
        create: lines.map((line) => ({
          accountId: accountIds.get(line.account)!,
          direction: line.direction,
          amountMinor: line.amountMinor,
          memo: line.memo ?? null,
          createdAt,
        })),
      },
    },
  });
}

export function parseMetadata(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
