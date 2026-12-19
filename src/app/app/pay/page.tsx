import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getPayPageData } from "@/lib/data";
import { PayManager } from "@/components/PayManager";

type PayPageProps = {
  searchParams: Promise<{ tab?: string; merchant?: string }>;
};

export const metadata: Metadata = {
  title: "Pay & Scan",
  description: "Pay rent, pay utilities, or pay a nearby merchant with KE-QR.",
};

export default async function PayPage({ searchParams }: PayPageProps) {
  const params = await searchParams;
  const tab = params.tab === "utilities" || params.tab === "scan" ? params.tab : "rent";
  const merchantSlug = typeof params.merchant === "string" ? params.merchant : null;

  const user = await requireUser();
  const data = await getPayPageData(user, merchantSlug);

  return <PayManager data={data} initialTab={tab} initialMerchantSlug={merchantSlug} />;
}
