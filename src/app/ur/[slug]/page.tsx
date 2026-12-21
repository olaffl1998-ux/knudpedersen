import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WatchView, { watchMeta, watchParams } from "@/components/views/WatchView";
import { getModelByKey } from "@/data/catalog";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = watchParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return watchMeta((await params).slug, false);
}
export default async function WatchPage({ params }: P) {
  const { slug } = await params;
  if (!getModelByKey(slug)) notFound();
  return <WatchView slug={slug} />;
}
