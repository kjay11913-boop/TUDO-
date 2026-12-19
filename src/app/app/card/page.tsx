import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getCardPageData } from "@/lib/data";
import { CardManager } from "@/components/CardManager";

export const metadata: Metadata = {
  title: "Tudo Card",
  description: "Preview, freeze, and reveal the demo Tudo Card.",
};

export default async function CardPage() {
  const user = await requireUser();
  const data = await getCardPageData(user);
  return <CardManager data={data} />;
}
