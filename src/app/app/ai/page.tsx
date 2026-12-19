import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getAiPageData } from "@/lib/data";
import { AiChat } from "@/components/AiChat";

export const metadata: Metadata = {
  title: "Tudo AI",
  description: "A local household helper with insights for rent, bills, points, fees, and nearby merchants.",
};

export default async function AiPage() {
  const user = await requireUser();
  const data = await getAiPageData(user);
  return <AiChat data={data} />;
}
