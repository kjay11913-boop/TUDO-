import {
  CATEGORY_META,
  EXTERNAL_CARD_FEE_BPS,
  MERCHANT_BASE_EARN_RATE,
  MERCHANT_NETWORK_FEE_BPS,
  MIN_REDEMPTION_POINTS,
  RENT_EARN_RATE,
  type MerchantCategory,
} from "./constants";
import { dueInLabel, formatDayMonth, formatLongDate } from "./dates";
import type {
  HelperContext,
  HelperReply,
  InsightDTO,
  MerchantDTO,
  ObligationDTO,
} from "./dto";
import { formatKes, formatNumber, formatPoints, percentLabel } from "./money";

export const HELPER_SUGGESTIONS = [
  "When is my rent due?",
  "Where should I buy coffee nearby?",
  "Summarize my utilities",
  "How do I use my TudoPoints?",
  "What fees does Tudo charge?",
];

const CATEGORY_KEYWORDS: Array<{ category: MerchantCategory; pattern: RegExp }> = [
  { category: "CAFE", pattern: /\b(coffee|cafe|café|kahawa|espresso|latte|cappuccino|breakfast|roastery|pastry)\b/ },
  { category: "DINING", pattern: /\b(dining|dinner|lunch|restaurant|eat|food|nyama|choma|bowl|supper|meal)\b/ },
  { category: "GROCERY", pattern: /\b(grocery|groceries|grocer|market|produce|supermarket|butcher|vegetables|fruit)\b/ },
  { category: "PHARMACY", pattern: /\b(pharmacy|medicine|chemist|prescription|drugs|wellness|refill)\b/ },
  { category: "SALON", pattern: /\b(salon|hair|braids|braid|barber|beauty|manicure|pedicure)\b/ },
  { category: "FITNESS", pattern: /\b(gym|fitness|workout|classes|pilates|exercise|training)\b/ },
  { category: "HOME", pattern: /\b(cleaning|cleaner|laundry|home service|home services|house help|housekeeper|plumber|deep clean)\b/ },
];

function sortByDueDate(obligations: ObligationDTO[]): ObligationDTO[] {
  return [...obligations].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
}

export function openRentObligations(context: HelperContext): ObligationDTO[] {
  return sortByDueDate(context.obligations.filter((item) => item.type === "RENT" && item.status !== "PAID"));
}

export function openUtilityObligations(context: HelperContext): ObligationDTO[] {
  return sortByDueDate(context.obligations.filter((item) => item.type !== "RENT" && item.status !== "PAID"));
}

export function rankMerchants(
  merchants: MerchantDTO[],
  category?: MerchantCategory | null,
): MerchantDTO[] {
  return merchants
    .filter((merchant) => merchant.isInsideRadius)
    .filter((merchant) => (category ? merchant.category === category : true))
    .sort((a, b) => {
      if (b.earnMultiplier !== a.earnMultiplier) return b.earnMultiplier - a.earnMultiplier;
      return a.distanceKm - b.distanceKm;
    });
}

export function formatMultiplier(multiplier: number): string {
  return Number.isInteger(multiplier) ? `${multiplier}×` : `${multiplier.toFixed(1)}×`;
}

export function maturityLabel(iso: string, now: Date = new Date()): string {
  const target = new Date(iso);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return "any moment now";
  const hours = diffMs / 3_600_000;
  if (hours < 24) {
    const rounded = Math.max(1, Math.round(hours));
    return `in about ${rounded} hour${rounded === 1 ? "" : "s"}`;
  }
  const days = Math.max(1, Math.round(hours / 24));
  return `in about ${days} day${days === 1 ? "" : "s"} (${formatDayMonth(iso)})`;
}

function rentSentence(obligation: ObligationDTO): string {
  const property = obligation.propertyName ? ` for ${obligation.propertyName}` : "";
  return `${formatKes(obligation.amountDueMinor)}${property} · ${obligation.periodLabel} · ${dueInLabel(obligation.dueDate).toLowerCase()}`;
}

function utilitySentence(obligation: ObligationDTO): string {
  return `${obligation.providerName} (${obligation.periodLabel.toLowerCase()}): ${formatKes(obligation.amountDueMinor)}, ${dueInLabel(obligation.dueDate).toLowerCase()}`;
}

function merchantLine(merchant: MerchantDTO, exampleSpendKes = 1000): string {
  const perThousand = Math.floor(
    exampleSpendKes * MERCHANT_BASE_EARN_RATE * merchant.earnMultiplier,
  );
  return `${merchant.name} — ${merchant.distanceLabel} in ${merchant.area}, ${formatMultiplier(merchant.earnMultiplier)} points (${formatPoints(perThousand)} on a KES ${formatNumber(exampleSpendKes)} spend). ${merchant.perk}.`;
}

/** Data-driven dashboard cards. Pure and deterministic for the given context. */
export function buildInsights(context: HelperContext): InsightDTO[] {
  const insights: InsightDTO[] = [];
  const rents = openRentObligations(context);
  const utilities = openUtilityObligations(context);
  const ranked = rankMerchants(context.merchants);
  const top = ranked[0];

  const nextRent = rents[0];
  if (nextRent) {
    const dueLabel = dueInLabel(nextRent.dueDate);
    const earnPoints = Math.floor((nextRent.amountDueMinor / 100) * RENT_EARN_RATE);
    insights.push({
      id: "rent",
      tone: "maroon",
      eyebrow: "Rent radar",
      title: `Rent is due ${dueLabel.toLowerCase()}`,
      body: `${formatKes(nextRent.amountDueMinor)}${nextRent.propertyName ? ` for ${nextRent.propertyName}` : ""}. Pay by M-Pesa or bank for 0% Tudo fees and earn ${formatPoints(earnPoints)} once it clears.`,
      actionLabel: "Pay rent",
      actionHref: "/app/pay?tab=rent",
    });
  }

  if (context.rewards.billCreditMinor > 0) {
    insights.push({
      id: "bill-credit",
      tone: "sage",
      eyebrow: "Bill credit ready",
      title: `${formatKes(context.rewards.billCreditMinor)} will trim your next bill`,
      body: "Redeemed points are applied automatically to your next rent or utility payment. No codes, no expiry once redeemed.",
      actionLabel: "Use bill credit",
      actionHref: "/app/pay?tab=utilities",
    });
  } else if (context.rewards.pending > 0 && context.rewards.nextMaturityAt) {
    insights.push({
      id: "points-maturing",
      tone: "gold",
      eyebrow: "Points on the way",
      title: `${formatNumber(context.rewards.pending)} TudoPoints are maturing`,
      body: `${formatNumber(context.rewards.nextMaturityPoints)} pts clear ${maturityLabel(context.rewards.nextMaturityAt)}. That's ${formatKes(context.rewards.nextMaturityPoints * 100)} of bill credit waiting to unlock — already worth KES 1 each.`,
      actionLabel: "See points",
      actionHref: "/app/rewards",
    });
  } else if (context.rewards.spendable >= MIN_REDEMPTION_POINTS) {
    insights.push({
      id: "redeem",
      tone: "gold",
      eyebrow: "Points ready",
      title: `${formatNumber(context.rewards.spendable)} pts ready when you are`,
      body: `Convert any amount from ${MIN_REDEMPTION_POINTS} pts into bill credit at KES 1 per point. It lands on your next utility or rent payment.`,
      actionLabel: "Redeem points",
      actionHref: "/app/rewards",
    });
  }

  if (top) {
    insights.push({
      id: "best-merchant",
      tone: "sage",
      eyebrow: "Best nearby earn",
      title: `${formatMultiplier(top.earnMultiplier)} points at ${top.name}`,
      body: `${top.distanceLabel} away in ${top.area}. ${top.perk}. Pay at the till with KE-QR or M-Pesa — no card machine needed.`,
      actionLabel: "Pay with KE-QR",
      actionHref: `/app/pay?tab=scan&merchant=${top.slug}`,
    });
  }

  if (utilities.length > 0) {
    const total = utilities.reduce((sum, item) => sum + item.amountDueMinor, 0);
    const next = utilities[0];
    insights.push({
      id: "utilities",
      tone: "ink",
      eyebrow: "Home bills",
      title: `${utilities.length} utilit${utilities.length === 1 ? "y" : "ies"} total ${formatKes(total)}`,
      body: `Next up: ${next.providerName}, ${dueInLabel(next.dueDate).toLowerCase()}. Utilities earn no points, but M-Pesa and bank payments stay fee-free.${context.rewards.billCreditMinor > 0 ? ` ${formatKes(context.rewards.billCreditMinor)} bill credit applies automatically.` : ""}`,
      actionLabel: "Pay a bill",
      actionHref: "/app/pay?tab=utilities",
    });
  }

  return insights;
}

function detectCategory(message: string): MerchantCategory | null {
  for (const { category, pattern } of CATEGORY_KEYWORDS) {
    if (pattern.test(message)) return category;
  }
  return null;
}

function pickSuggestions(intent: string): string[] {
  const pool: Record<string, string[]> = {
    rent: ["How much will I earn in points on rent?", "Summarize my utilities", "How do I use my TudoPoints?"],
    utilities: ["When is my rent due?", "What does my bill credit cover?", "Where should I buy groceries nearby?"],
    points: ["Where is the best coffee nearby?", "What fees does Tudo charge?", "When is my rent due?"],
    fees: ["When is my rent due?", "How do I use my TudoPoints?", "Where should I buy groceries nearby?"],
    merchant: ["Where should I buy groceries nearby?", "When is my rent due?", "How do I use my TudoPoints?"],
    budget: ["When is my rent due?", "How do I use my TudoPoints?", "What fees does Tudo charge?"],
    greeting: HELPER_SUGGESTIONS.slice(0, 4),
    fallback: HELPER_SUGGESTIONS.slice(0, 4),
  };
  return (pool[intent] ?? pool.fallback).slice(0, 4);
}

/**
 * Deterministic, local household helper. In production this handler would
 * call an LLM with the same context and guardrails; the MVP keeps all replies
 * on-device with rule-based intent routing over real household data.
 */
export function answerHelper(message: string, context: HelperContext): HelperReply {
  const text = message.trim().toLowerCase();
  const rents = openRentObligations(context);
  const utilities = openUtilityObligations(context);
  const rewards = context.rewards;

  const isFees = /\b(fee|fees|charge|charges|cost recovery|1\.5%|2\.5%|card fee|why.*(fee|charge)|how much.*(fee|charge))\b/.test(text);
  const isPoints = /\b(points?|tudo ?points|rewards?|redeem|redeeming|cash ?back|bill credit|matur(e|es|ing)|expir(e|es|ing|ed)|points? balance)\b/.test(text);
  const isUtilities = /\b(utilit(y|ies)|bills?|electricity|electric|water|internet|fibre|fiber|power|kplc|kenya power|safaricom|nairobi water)\b/.test(text) && !/bill credit/.test(text);
  const isRent = /\b(rent|landlord|lease|tenant)\b/.test(text);
  const category = detectCategory(text);
  const isMerchant = category !== null || /\b(nearby|near me|merchant|merchants|local|recommend|best place|where.*(buy|eat|drink|shop|go)|shop|dinner|lunch|breakfast|food)\b/.test(text);
  const isBudget = /\b(budget|afford|save|saving|savings|owe|total due|upcoming|spending|expenses|how much.*(pay|owe|due))\b/.test(text);
  const isGreeting = /^(hi|hello|hey|jambo|habari|sasa|good (morning|afternoon|evening))\b/.test(text) && text.length < 30;

  let intent = "fallback";
  if (isFees) intent = "fees";
  else if (isPoints) intent = "points";
  else if (isUtilities) intent = "utilities";
  else if (isRent) intent = "rent";
  else if (isMerchant) intent = "merchant";
  else if (isBudget) intent = "budget";
  else if (isGreeting) intent = "greeting";

  let reply = "";

  if (intent === "fees") {
    const feePct = percentLabel(EXTERNAL_CARD_FEE_BPS);
    const networkPct = percentLabel(MERCHANT_NETWORK_FEE_BPS);
    reply = [
      `Tudo has two sides to its fee sheet, ${context.firstName}:`,
      "",
      `• Residential rails — M-Pesa and bank transfers for rent and utilities carry a 0% Tudo fee. That is the rail we want every household to use.`,
      `• External card method — using the Tudo Card to fund rent or utilities costs ${feePct} (cost recovery), and we show it before you confirm.`,
      `• At neighborhood merchants — you pay the sticker price with no member fee. The merchant funds your points and a ${networkPct} network fee from settlement.`,
      "",
      `Rent on any rail still earns ${(RENT_EARN_RATE * 100).toFixed(1)}% back in TudoPoints; utilities earn no points.`,
    ].join("\n");
  } else if (intent === "points") {
    const next = rewards.nextMaturityAt
      ? `Your next ${formatNumber(rewards.nextMaturityPoints)} pts mature ${maturityLabel(rewards.nextMaturityAt)}.`
      : "No pending points are waiting to mature.";
    const lines = [
      `You have ${formatNumber(rewards.spendable)} TudoPoints ready to spend — worth ${formatKes(rewards.spendableValueMinor)} at KES 1 per point.`,
      "",
      `• Spendable: ${formatNumber(rewards.spendable)} pts`,
      `• Pending: ${formatNumber(rewards.pending)} pts${rewards.nextMaturityAt ? ` (next: ${formatNumber(rewards.nextMaturityPoints)} pts ${maturityLabel(rewards.nextMaturityAt)})` : ""}`,
      `• Bill credit ready: ${formatKes(rewards.billCreditMinor)}`,
      `• Lifetime expired: ${formatNumber(rewards.expiredLifetime)} pts`,
      "",
      next,
      rewards.billCreditMinor > 0
        ? "Your bill credit is applied automatically to your next rent or utility payment — nothing else to do."
        : `You can redeem from ${MIN_REDEMPTION_POINTS} pts into bill credit. Go to Rewards → Redeem, choose an amount, and it will be applied automatically to your next bill or rent payment.`,
    ];
    reply = lines.join("\n");
  } else if (intent === "utilities") {
    if (utilities.length === 0) {
      reply = "All your utility bills are paid — nothing is open right now. Your last payment and bill-credit application are in your activity feed.";
    } else {
      const total = utilities.reduce((sum, item) => sum + item.amountDueMinor, 0);
      const lines = [
        `Here are your open utility bills, ${context.firstName}:`,
        "",
        ...utilities.map((item) => `• ${utilitySentence(item)}`),
        "",
        `Total open: ${formatKes(total)}. M-Pesa and bank transfers are fee-free for utilities.${rewards.billCreditMinor > 0 ? ` Your ${formatKes(rewards.billCreditMinor)} bill credit will be applied automatically when you pay.` : ""}`,
        "Utilities do not earn points — use rent and nearby KE-QR merchants for that.",
      ];
      reply = lines.join("\n");
    }
  } else if (intent === "rent") {
    if (rents.length === 0) {
      reply = "You have no open rent cycle on Tudo right now. When your landlord posts the next cycle it will appear under Pay → Rent.";
    } else {
      const next = rents[0];
      const earnPoints = Math.floor((next.amountDueMinor / 100) * RENT_EARN_RATE);
      const lines = [
        `Here's your rent picture, ${context.firstName}:`,
        "",
        ...rents.map((item) => `• ${rentSentence(item)}`),
        "",
        `Next up is ${next.providerName}${next.propertyName ? ` for ${next.propertyName}` : ""}: ${formatKes(next.amountDueMinor)}, ${dueInLabel(next.dueDate).toLowerCase()}.`,
        `Pay via M-Pesa or bank transfer for a 0% Tudo fee, and you'll earn ${formatPoints(earnPoints)} (0.5% back) once it completes. Using the Tudo Card instead adds a ${percentLabel(EXTERNAL_CARD_FEE_BPS)} external-method fee, so the fee-free rail is the better deal.`,
        rewards.billCreditMinor > 0
          ? `Your ${formatKes(rewards.billCreditMinor)} bill credit will automatically come off this payment.`
          : "Open Pay → Rent to clear this cycle in a few taps.",
      ];
      reply = lines.join("\n");
    }
  } else if (intent === "merchant") {
    const ranked = rankMerchants(context.merchants, category);
    if (ranked.length === 0) {
      reply = "I couldn't find a matching merchant inside your 2 km ring right now. Try another category, or check Rewards to see every verified merchant nearby.";
    } else if (category) {
      const [first, ...rest] = ranked;
      const lines = [
        `Best ${CATEGORY_META[category].label.toLowerCase()} pick inside your 2 km ring, ${context.firstName}:`,
        "",
        `• ${merchantLine(first)}`,
        ...(rest.length > 0
          ? ["", "Also worth a look:", ...rest.slice(0, 2).map((merchant) => `• ${merchantLine(merchant)}`)]
          : []),
        "",
        "Pay at the till with KE-QR or M-Pesa. No card machine, no member fee, and points land as PENDING for 48 hours before they become spendable.",
      ];
      reply = lines.join("\n");
    } else {
      const [first, ...rest] = ranked;
      const lines = [
        `Your strongest nearby earn right now is ${first.name} — ${formatMultiplier(first.earnMultiplier)} TudoPoints and ${first.distanceLabel} from home.`,
        "",
        `• ${merchantLine(first)}`,
        ...rest.slice(0, 2).map((merchant) => `• ${merchantLine(merchant)}`),
        "",
        `I rank merchants by earn multiplier first, then by distance inside the 2 km ring. ${CATEGORY_META[first.category].singular} runs are a great way to stack points on spending you already planned.`,
      ];
      reply = lines.join("\n");
    }
  } else if (intent === "budget") {
    const rentTotal = rents.reduce((sum, item) => sum + item.amountDueMinor, 0);
    const utilityTotal = utilities.reduce((sum, item) => sum + item.amountDueMinor, 0);
    const credit = Math.min(rewards.billCreditMinor, rentTotal + utilityTotal);
    const lines = [
      `Here's what's still open on your household, ${context.firstName}:`,
      "",
      `• Rent: ${rents.length === 0 ? "nothing open" : `${formatKes(rentTotal)} across ${rents.length} cycle${rents.length === 1 ? "" : "s"}`}`,
      `• Utilities: ${utilities.length === 0 ? "nothing open" : `${formatKes(utilityTotal)} across ${utilities.length} bill${utilities.length === 1 ? "" : "s"}`}`,
      `• Total before credit: ${formatKes(rentTotal + utilityTotal)}`,
      `• Bill credit ready: ${formatKes(rewards.billCreditMinor)}${credit > 0 ? ` (up to ${formatKes(credit)} will be applied automatically)` : ""}`,
      "",
      `Your ${formatNumber(rewards.spendable)} spendable TudoPoints are worth another ${formatKes(rewards.spendableValueMinor)} if you redeem them as bill credit.`,
      `Tip: keep rent and utilities on M-Pesa or bank transfer to keep the Tudo fee at 0%, and redeem points before you pay.`,
    ];
    reply = lines.join("\n");
  } else if (intent === "greeting") {
    const next = rents[0];
    reply = [
      `Hi ${context.firstName}! I'm your Tudo household helper.`,
      "",
      `Quick snapshot: ${formatNumber(rewards.spendable)} spendable pts · ${formatKes(rewards.billCreditMinor)} bill credit${next ? ` · rent ${dueInLabel(next.dueDate).toLowerCase()}` : ""}.`,
      "Ask me about rent, utilities, points, fees, or where to spend nearby — I only use your household's data.",
    ].join("\n");
  } else {
    reply = [
      `I can help with your household money, ${context.firstName} — rent reminders, utility summaries, TudoPoints, fees, and the best nearby merchants.`,
      "",
      `Right now: ${formatNumber(rewards.spendable)} pts spendable, ${formatNumber(rewards.pending)} pts pending, ${formatKes(rewards.billCreditMinor)} bill credit ready.`,
      "Try one of the suggestions below, or ask something like “Where should I buy groceries nearby?”",
    ].join("\n");
  }

  return { reply, suggestions: pickSuggestions(intent), intent };
}

export function buildAiGreeting(context: HelperContext): HelperReply {
  const next = openRentObligations(context)[0];
  const reply = [
    `Habari ${context.firstName} — I'm Tudo AI, your household helper.`,
    "",
    `I can see your real Tudo activity in ${context.area}: ${formatNumber(context.rewards.spendable)} spendable points, ${formatNumber(context.rewards.pending)} maturing, ${formatKes(context.rewards.billCreditMinor)} bill credit, ${openUtilityObligations(context).length} open utility bill${openUtilityObligations(context).length === 1 ? "" : "s"}${next ? `, and rent ${dueInLabel(next.dueDate).toLowerCase()}` : ""}.`,
    "",
    "Ask me anything about rent, bills, points, fees or where to spend nearby. Everything here is computed locally from your demo household — no message leaves this app.",
  ].join("\n");

  return { reply, suggestions: HELPER_SUGGESTIONS.slice(0, 4), intent: "greeting" };
}

export function describeToday(date: Date = new Date()): string {
  return formatLongDate(date);
}
