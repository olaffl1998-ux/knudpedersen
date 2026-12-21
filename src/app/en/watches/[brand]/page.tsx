import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandView, WatchCategoryView, brandMeta, brandParams, watchCategoryMeta, watchCategoryParams } from "@/components/views/BrandView";
import { getBrand } from "@/data/catalog";
import { getWatchCategory } from "@/data/categories";

/** Engelske mærkesider og ure-kategorier deler adresseniveau: /en/watches/tudor og /en/watches/herreure */
type P = { params: Promise<{ brand: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [...brandParams(), ...watchCategoryParams().map((c) => ({ brand: c.kategori }))];
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { brand } = await params;
  return getWatchCategory(brand) ? watchCategoryMeta(brand, true) : brandMeta(brand, true);
}
export default async function BrandPageEn({ params }: P) {
  const { brand } = await params;
  if (getWatchCategory(brand)) return <WatchCategoryView slug={brand} en />;
  const b = getBrand(brand);
  if (!b || b.rolex) notFound();
  return <BrandView slug={brand} en />;
}
