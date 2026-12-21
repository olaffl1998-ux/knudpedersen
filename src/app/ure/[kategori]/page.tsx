import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WatchCategoryView, watchCategoryMeta, watchCategoryParams } from "@/components/views/BrandView";
import { getWatchCategory } from "@/data/categories";

type P = { params: Promise<{ kategori: string }> };
export const dynamicParams = false;
export const generateStaticParams = watchCategoryParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return watchCategoryMeta((await params).kategori, false);
}
export default async function WatchCategoryPage({ params }: P) {
  const { kategori } = await params;
  if (!getWatchCategory(kategori)) notFound();
  return <WatchCategoryView slug={kategori} />;
}
