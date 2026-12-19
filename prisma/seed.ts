import { PrismaClient } from "@prisma/client";
import {
  MERCHANT_MATURE_HOURS,
  POINT_VALUE_MINOR,
  RENT_MATURE_HOURS,
  REWARD_EXPIRY_MONTHS,
  ZONE,
} from "../src/lib/constants";
import { addDays, addHours, addMonths, monthLabel, nextMonthlyDue } from "../src/lib/dates";
import { distanceFromHomeKm } from "../src/lib/geo";
import { ensureChartOfAccounts, postJournal } from "../src/lib/ledger";
import { payMerchant, payRent, payUtility } from "../src/lib/payments";
import {
  awardTudoPoints,
  getRewardSummary,
  redeemPoints,
  runRewardMaintenance,
} from "../src/lib/rewards";

const prisma = new PrismaClient();

const MERCHANTS = [
  {
    name: "Kahawa Corner",
    slug: "kahawa-corner",
    category: "CAFE",
    area: "Kilimani",
    address: "Argwings Kodhek Road",
    lat: -1.2925,
    lng: 36.783,
    earnMultiplier: 3,
    perk: "Free upsized kahawa with any breakfast order",
    description: "Slow-brewed Kenyan single-origin coffee and fresh mandazi, two streets from home.",
    tillCode: "KHC-2041",
    tillName: "Kahawa Corner · Argwings Kodhek",
  },
  {
    name: "Arboretum Roastery",
    slug: "arboretum-roastery",
    category: "CAFE",
    area: "Kilimani",
    address: "Arboretum Drive",
    lat: -1.286,
    lng: 36.796,
    earnMultiplier: 3,
    perk: "10% off whole-bean bags on Fridays",
    description: "Small-batch roastery and garden café beside the Arboretum.",
    tillCode: "ARB-1187",
    tillName: "Arboretum Roastery · Garden Café",
  },
  {
    name: "Mama Oliech Kitchen",
    slug: "mama-oliech-kitchen",
    category: "DINING",
    area: "Kilimani",
    address: "Lenana Road",
    lat: -1.294,
    lng: 36.791,
    earnMultiplier: 3,
    perk: "Complimentary chapati with family platters",
    description: "Friday nyama choma and homestyle Kenyan classics for the whole household.",
    tillCode: "MOK-3308",
    tillName: "Mama Oliech Kitchen · Lenana",
  },
  {
    name: "Kijani Bowl",
    slug: "kijani-bowl",
    category: "DINING",
    area: "Kilimani",
    address: "Ngong Road",
    lat: -1.3,
    lng: 36.782,
    earnMultiplier: 3,
    perk: "Free fresh juice with any bowl",
    description: "Plant-forward bowls, ugali wraps and cold-pressed juices made to order.",
    tillCode: "KJB-5520",
    tillName: "Kijani Bowl · Ngong Road",
  },
  {
    name: "Jirani Fresh Market",
    slug: "jirani-fresh-market",
    category: "GROCERY",
    area: "Kilimani",
    address: "Dennis Pritt Road",
    lat: -1.291,
    lng: 36.781,
    earnMultiplier: 1.5,
    perk: "Free delivery within 2 km on KES 2,500+",
    description: "Daily produce, butchery and pantry staples sourced from Kenyan farms.",
    tillCode: "JFM-0904",
    tillName: "Jirani Fresh Market · Dennis Pritt",
  },
  {
    name: "Westlands Green Grocer",
    slug: "westlands-green-grocer",
    category: "GROCERY",
    area: "Westlands",
    address: "Parklands Road",
    lat: -1.2728,
    lng: 36.7905,
    earnMultiplier: 1.5,
    perk: "Saturday tastings and 5% off bulk produce",
    description: "Neighbourhood greengrocer at the edge of the 2 km ring.",
    tillCode: "WGG-4412",
    tillName: "Westlands Green Grocer · Parklands",
  },
  {
    name: "Uzima Pharmacy",
    slug: "uzima-pharmacy",
    category: "PHARMACY",
    area: "Kilimani",
    address: "Rose Avenue",
    lat: -1.284,
    lng: 36.788,
    earnMultiplier: 2,
    perk: "Free blood-pressure checks for households",
    description: "Licensed pharmacy with refill reminders and family wellness essentials.",
    tillCode: "UZP-7716",
    tillName: "Uzima Pharmacy · Rose Avenue",
  },
  {
    name: "Suzie Beauty Bar",
    slug: "suzie-beauty-bar",
    category: "SALON",
    area: "Kilimani",
    address: "Galana Road",
    lat: -1.296,
    lng: 36.7845,
    earnMultiplier: 2,
    perk: "10% off mid-week braids and treatments",
    description: "Braids, natural hair care and a calm, kid-friendly waiting lounge.",
    tillCode: "SBB-6280",
    tillName: "Suzie Beauty Bar · Galana",
  },
  {
    name: "Pulse Fitness Studio",
    slug: "pulse-fitness-studio",
    category: "FITNESS",
    area: "Kilimani",
    address: "Wood Avenue",
    lat: -1.2965,
    lng: 36.7935,
    earnMultiplier: 2,
    perk: "First household class free",
    description: "Small-group strength, dance and family weekend classes.",
    tillCode: "PFS-8155",
    tillName: "Pulse Fitness Studio · Wood Avenue",
  },
  {
    name: "SparkleClean Home Services",
    slug: "sparkleclean-home",
    category: "HOME",
    area: "Kilimani",
    address: "Valley Arcade, Gitanga Road",
    lat: -1.283,
    lng: 36.78,
    earnMultiplier: 2,
    perk: "Free oven clean on recurring monthly bookings",
    description: "Vetted home cleaning, laundry and deep-clean crews within 2 km.",
    tillCode: "SPC-3079",
    tillName: "SparkleClean · Valley Arcade",
  },
] as const;

const NEIGHBORHOOD_METRICS = [
  {
    zone: "Kilimani",
    label: "Rent paid on time",
    value: "94%",
    detail: "32 of 34 households cleared rent before the due date last month.",
    householdsIncluded: 34,
    periodLabel: "Last 30 days",
    sortOrder: 1,
  },
  {
    zone: "Kilimani",
    label: "Spent inside the 2 km ring",
    value: "KES 2.4M",
    detail: "Neighbourhood spending that stayed with local merchants instead of large chains.",
    householdsIncluded: 41,
    periodLabel: "Last 30 days",
    sortOrder: 2,
  },
  {
    zone: "Kilimani",
    label: "Average household saving",
    value: "KES 4,850",
    detail: "Estimated monthly saving on bill fees, transport and rewards across the cohort.",
    householdsIncluded: 41,
    periodLabel: "Last 30 days",
    sortOrder: 3,
  },
  {
    zone: "Kilimani",
    label: "Rent routed fee-free",
    value: "KES 18.2M",
    detail: "Residential rent moved over M-Pesa and bank rails at 0% Tudo fees.",
    householdsIncluded: 34,
    periodLabel: "Last 30 days",
    sortOrder: 4,
  },
  {
    zone: "Kilimani",
    label: "Points put back to work",
    value: "KES 386K",
    detail: "TudoPoints redeemed as bill credit by Kilimani households this year.",
    householdsIncluded: 41,
    periodLabel: "This year",
    sortOrder: 5,
  },
  {
    zone: "Kilimani",
    label: "Verified local merchants",
    value: "64",
    detail: "Cafés, groceries, pharmacies, salons and home services inside the ring.",
    householdsIncluded: 41,
    periodLabel: "This month",
    sortOrder: 6,
  },
];

async function main() {
  const now = new Date();
  console.log("Seeding Tudo demo data…");

  const summary = await prisma.$transaction(
    async (tx) => {
      // Wipe in dependency-safe order so the seed is repeatable.
      await tx.ledgerEntry.deleteMany();
      await tx.transaction.deleteMany();
      await tx.rewardRedemption.deleteMany();
      await tx.rewardLot.deleteMany();
      await tx.rewardAccount.deleteMany();
      await tx.cardAccount.deleteMany();
      await tx.obligation.deleteMany();
      await tx.property.deleteMany();
      await tx.user.deleteMany();
      await tx.household.deleteMany();
      await tx.merchant.deleteMany();
      await tx.neighborhoodMetric.deleteMany();
      await tx.ledgerAccount.deleteMany();
      await tx.waitlistEntry.deleteMany();

      await ensureChartOfAccounts(tx);

      const household = await tx.household.create({
        data: {
          name: "Amina's Household",
          area: "Kilimani",
          city: "Nairobi",
          lat: ZONE.lat,
          lng: ZONE.lng,
        },
      });

      const user = await tx.user.create({
        data: {
          name: "Amina Wanjiku",
          email: "amina@tudo.demo",
          phone: "254712345678",
          householdId: household.id,
        },
      });

      await tx.cardAccount.create({
        data: {
          userId: user.id,
          last4: "4821",
          brand: "Mastercard",
          product: "Tudo Card",
          expMonth: 8,
          expYear: 2029,
          frozen: false,
          status: "ACTIVE",
        },
      });

      const primaryProperty = await tx.property.create({
        data: {
          householdId: household.id,
          name: "Kileleshwa Heights",
          unitLabel: "B12 · 2-bedroom",
          address: "Kindaruma Road, Kilimani",
          area: "Kilimani",
          landlordName: "Grace Mwangi",
          landlordPhone: "+254 722 118 440",
          monthlyRentMinor: 5_200_000,
          dueDay: 5,
          lat: -1.2905,
          lng: 36.7862,
          isPrimary: true,
        },
      });

      await tx.property.create({
        data: {
          householdId: household.id,
          name: "Westlands Studio",
          unitLabel: "Studio 4",
          address: "Rhapta Road, Westlands",
          area: "Westlands",
          landlordName: "Peter Otieno",
          landlordPhone: "+254 733 604 219",
          monthlyRentMinor: 3_800_000,
          dueDay: 10,
          lat: -1.2718,
          lng: 36.7962,
          isPrimary: false,
        },
      });

      const merchantRecords = [];
      for (const merchant of MERCHANTS) {
        const distance = distanceFromHomeKm(merchant);
        if (distance > 2) {
          throw new Error(`Merchant ${merchant.name} is outside the 2 km moat (${distance.toFixed(2)} km)`);
        }
        merchantRecords.push(await tx.merchant.create({ data: merchant }));
      }
      const merchantBySlug = new Map(merchantRecords.map((merchant) => [merchant.slug, merchant]));

      await tx.neighborhoodMetric.createMany({ data: NEIGHBORHOOD_METRICS });

      // ---------------------------------------------------------------------
      // Opening equity + clearing float (dated before all demo activity)
      // ---------------------------------------------------------------------
      const promoEarnedAt = addDays(addMonths(now, -12), -20);
      const openingAt = addDays(promoEarnedAt, -10);

      await postJournal(tx, {
        reference: "TDO-OPEN-SEED",
        idempotencyKey: "seed:opening",
        userId: user.id,
        householdId: household.id,
        kind: "OPENING_BALANCE",
        rail: "INTERNAL",
        amountMinor: 0,
        totalMinor: 0,
        pointsDelta: 0,
        description: "Opening clearing float",
        createdAt: openingAt,
        metadata: { note: "Demo clearing float. Not member money." },
        lines: [
          { account: "CASH", direction: "DEBIT", amountMinor: 50_000_000, memo: "Opening clearing float" },
          { account: "OPENING_EQUITY", direction: "CREDIT", amountMinor: 50_000_000, memo: "Seed capital" },
        ],
      });

      // ---------------------------------------------------------------------
      // Welcome points → bill credit redemption (funds the utility credit)
      // ---------------------------------------------------------------------
      const welcomeAt = addDays(now, -55);
      await awardTudoPoints(tx, {
        userId: user.id,
        householdId: household.id,
        points: 500,
        title: "Welcome to Tudo",
        sourceType: "WELCOME_BONUS",
        description: "Welcome bonus · 500 TudoPoints",
        now: welcomeAt,
        earnedAt: welcomeAt,
        matureHours: 24,
        expiresAt: addMonths(welcomeAt, REWARD_EXPIRY_MONTHS),
        idempotencyKey: "seed:welcome-bonus",
      });

      await redeemPoints(tx, {
        userId: user.id,
        householdId: household.id,
        points: 500,
        now: addDays(welcomeAt, 2),
      });

      // ---------------------------------------------------------------------
      // Expired promo lot: Arboretum Roastery 12+ months ago (75 pts, 3×)
      // ---------------------------------------------------------------------
      await payMerchant(tx, {
        userId: user.id,
        householdId: household.id,
        merchantId: merchantBySlug.get("arboretum-roastery")!.id,
        amountMinor: 250_000,
        rail: "MPESA",
        idempotencyKey: "seed:promo-arboretum",
        now: promoEarnedAt,
      });

      // ---------------------------------------------------------------------
      // Rent cycles: last two paid (earn 260 pts each), next cycle open
      // ---------------------------------------------------------------------
      const nextRentDue = nextMonthlyDue(primaryProperty.dueDay, now);
      const previousRentDues = [addMonths(nextRentDue, -2), addMonths(nextRentDue, -1)];

      for (let index = 0; index < previousRentDues.length; index += 1) {
        const dueDate = previousRentDues[index];
        const paidAt = addDays(dueDate, -2);
        const periodLabel = monthLabel(dueDate);
        const obligation = await tx.obligation.create({
          data: {
            householdId: household.id,
            propertyId: primaryProperty.id,
            type: "RENT",
            providerName: primaryProperty.landlordName,
            periodLabel,
            amountDueMinor: primaryProperty.monthlyRentMinor,
            dueDate,
            status: "OPEN",
          },
        });

        await payRent(tx, {
          userId: user.id,
          householdId: household.id,
          propertyId: primaryProperty.id,
          amountMinor: primaryProperty.monthlyRentMinor,
          rail: index === 0 ? "BANK" : "MPESA",
          idempotencyKey: `seed:rent-history-${index}`,
          now: paidAt,
          createNextObligation: false,
        });

        if (obligation.status !== "OPEN") {
          throw new Error("Historical rent obligation did not start open");
        }
      }

      await tx.obligation.create({
        data: {
          householdId: household.id,
          propertyId: primaryProperty.id,
          type: "RENT",
          providerName: primaryProperty.landlordName,
          periodLabel: monthLabel(nextRentDue),
          amountDueMinor: primaryProperty.monthlyRentMinor,
          dueDate: nextRentDue,
          status: "OPEN",
          autopay: false,
        },
      });

      // ---------------------------------------------------------------------
      // Utilities: water paid with KES 500 bill credit, two bills still open
      // ---------------------------------------------------------------------
      const waterObligation = await tx.obligation.create({
        data: {
          householdId: household.id,
          propertyId: primaryProperty.id,
          type: "WATER",
          providerName: "Nairobi Water",
          periodLabel: monthLabel(addMonths(now, -1)),
          amountDueMinor: 245_000,
          dueDate: addDays(now, -9),
          status: "OPEN",
        },
      });

      await payUtility(tx, {
        userId: user.id,
        householdId: household.id,
        obligationId: waterObligation.id,
        rail: "MPESA",
        idempotencyKey: "seed:water-bill",
        now: addDays(now, -10),
      });

      await tx.obligation.create({
        data: {
          householdId: household.id,
          propertyId: primaryProperty.id,
          type: "ELECTRICITY",
          providerName: "Kenya Power",
          periodLabel: monthLabel(now),
          amountDueMinor: 380_000,
          dueDate: addDays(now, 6),
          status: "OPEN",
        },
      });

      await tx.obligation.create({
        data: {
          householdId: household.id,
          propertyId: primaryProperty.id,
          type: "INTERNET",
          providerName: "Safaricom Home Fibre",
          periodLabel: monthLabel(now),
          amountDueMinor: 450_000,
          dueDate: addDays(now, 9),
          status: "OPEN",
        },
      });

      // ---------------------------------------------------------------------
      // KE-QR / M-Pesa merchant history inside the 2 km ring
      // Target spendable points from these + rent = 1,322 pts
      // ---------------------------------------------------------------------
      const merchantHistory: Array<{
        slug: string;
        amountMinor: number;
        daysAgo: number;
        rail: "MPESA" | "TUDO_CARD";
        key: string;
      }> = [
        { slug: "jirani-fresh-market", amountMinor: 520_000, daysAgo: 14, rail: "MPESA", key: "seed:qr-jirani-1" },
        { slug: "jirani-fresh-market", amountMinor: 960_000, daysAgo: 11, rail: "MPESA", key: "seed:qr-jirani-2" },
        { slug: "mama-oliech-kitchen", amountMinor: 400_000, daysAgo: 9, rail: "MPESA", key: "seed:qr-mama-oliech" },
        { slug: "uzima-pharmacy", amountMinor: 300_000, daysAgo: 7, rail: "TUDO_CARD", key: "seed:qr-uzima" },
        { slug: "suzie-beauty-bar", amountMinor: 300_000, daysAgo: 6, rail: "MPESA", key: "seed:qr-suzie" },
        { slug: "pulse-fitness-studio", amountMinor: 500_000, daysAgo: 5, rail: "TUDO_CARD", key: "seed:qr-pulse" },
        { slug: "sparkleclean-home", amountMinor: 600_000, daysAgo: 4, rail: "MPESA", key: "seed:qr-sparkleclean" },
        { slug: "kahawa-corner", amountMinor: 400_000, daysAgo: 3, rail: "MPESA", key: "seed:qr-kahawa-1" },
      ];

      for (const entry of merchantHistory) {
        const merchant = merchantBySlug.get(entry.slug);
        if (!merchant) throw new Error(`Missing merchant ${entry.slug}`);
        await payMerchant(tx, {
          userId: user.id,
          householdId: household.id,
          merchantId: merchant.id,
          amountMinor: entry.amountMinor,
          rail: entry.rail,
          idempotencyKey: entry.key,
          now: addDays(now, -entry.daysAgo),
        });
      }

      // Today's Kahawa Corner visit: 84 pts PENDING (matures in 48h)
      await payMerchant(tx, {
        userId: user.id,
        householdId: household.id,
        merchantId: merchantBySlug.get("kahawa-corner")!.id,
        amountMinor: 280_000,
        rail: "MPESA",
        idempotencyKey: "seed:qr-kahawa-pending",
        now: addHours(now, -4),
      });

      // Referral bonus: 150 pts PENDING (matures in 6 days)
      const referralAt = addDays(now, -1);
      await awardTudoPoints(tx, {
        userId: user.id,
        householdId: household.id,
        points: 150,
        title: "Referral bonus · Njeri joined Tudo",
        sourceType: "REFERRAL",
        description: "Referral bonus · Njeri joined Tudo",
        now: addDays(referralAt, 1),
        earnedAt: referralAt,
        maturesAt: addDays(referralAt, 6),
        expiresAt: addMonths(referralAt, REWARD_EXPIRY_MONTHS),
        idempotencyKey: "seed:referral-bonus",
      });

      // Mature historical lots and expire the 75-pt promo lot.
      const maintenance = await runRewardMaintenance(tx, {
        userId: user.id,
        householdId: household.id,
        now,
      });

      // ---------------------------------------------------------------------
      // Invariant checks — fail the seed if the books don't balance.
      // ---------------------------------------------------------------------
      const rewardSummary = await getRewardSummary(tx, {
        userId: user.id,
        householdId: household.id,
        now,
      });

      const pointsLiability = await tx.ledgerAccount.findUniqueOrThrow({
        where: { code: "2200" },
      });
      const liabilityEntries = await tx.ledgerEntry.findMany({
        where: { accountId: pointsLiability.id },
      });
      let pointsLiabilityMinor = 0;
      for (const entry of liabilityEntries) {
        pointsLiabilityMinor += entry.direction === "CREDIT" ? entry.amountMinor : -entry.amountMinor;
      }

      const expectedPointsLiability = (rewardSummary.spendable + rewardSummary.pending) * POINT_VALUE_MINOR;
      if (pointsLiabilityMinor !== expectedPointsLiability) {
        throw new Error(
          `Points liability mismatch: ledger ${pointsLiabilityMinor} vs lots ${expectedPointsLiability}`,
        );
      }

      if (rewardSummary.spendable !== 1322 || rewardSummary.pending !== 234 || rewardSummary.expiredLifetime !== 75) {
        throw new Error(
          `Reward buckets mismatch: spendable=${rewardSummary.spendable} pending=${rewardSummary.pending} expired=${rewardSummary.expiredLifetime}`,
        );
      }

      const allEntries = await tx.ledgerEntry.findMany();
      let totalDebits = 0;
      let totalCredits = 0;
      for (const entry of allEntries) {
        if (entry.direction === "DEBIT") totalDebits += entry.amountMinor;
        else totalCredits += entry.amountMinor;
      }
      if (totalDebits !== totalCredits) {
        throw new Error(`Ledger out of balance: debits ${totalDebits} vs credits ${totalCredits}`);
      }

      const journalCheck = await tx.ledgerEntry.groupBy({
        by: ["transactionId", "direction"],
        _sum: { amountMinor: true },
      });
      const perJournal = new Map<string, { debit: number; credit: number }>();
      for (const row of journalCheck) {
        const current = perJournal.get(row.transactionId) ?? { debit: 0, credit: 0 };
        if (row.direction === "DEBIT") current.debit += row._sum.amountMinor ?? 0;
        else current.credit += row._sum.amountMinor ?? 0;
        perJournal.set(row.transactionId, current);
      }
      for (const [transactionId, totals] of perJournal) {
        if (totals.debit !== totals.credit) {
          throw new Error(`Unbalanced journal ${transactionId}: ${totals.debit} vs ${totals.credit}`);
        }
      }

      const transactionCount = await tx.transaction.count();

      return {
        userId: user.id,
        householdId: household.id,
        transactionCount,
        entryCount: allEntries.length,
        totalDebits,
        totalCredits,
        spendable: rewardSummary.spendable,
        pending: rewardSummary.pending,
        expired: rewardSummary.expiredLifetime,
        billCreditMinor: rewardSummary.billCreditMinor,
        pointsLiabilityMinor,
        maintenance,
        rentMaturesInHours: RENT_MATURE_HOURS,
        merchantMaturesInHours: MERCHANT_MATURE_HOURS,
      };
    },
    { timeout: 120_000, maxWait: 20_000 },
  );

  console.log("Seed complete.");
  console.log(`  Household: ${summary.householdId} / demo phone +254 712 345 678 / OTP 123456`);
  console.log(`  Transactions: ${summary.transactionCount} · Ledger entries: ${summary.entryCount}`);
  console.log(`  Debits = Credits: ${summary.totalDebits} = ${summary.totalCredits}`);
  console.log(
    `  TudoPoints: spendable ${summary.spendable} · pending ${summary.pending} · expired ${summary.expired}`,
  );
  console.log(
    `  Points liability: KES ${(summary.pointsLiabilityMinor / 100).toLocaleString("en-KE")} · Bill credit: KES ${(summary.billCreditMinor / 100).toLocaleString("en-KE")}`,
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
