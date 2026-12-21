import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionView, collectionMeta, collectionParams, hasCollection } from "@/components/views/BrandView";

type P = { params: Promise<{ brand: string; kollektion: string }> };
export const dynamicParams = false;
export const generateStaticParams = collectionParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { brand, kollektion } = await params;
  return collectionMeta(brand, kollektion, true);
}
export default async function CollectionPageEn({ params }: P) {
  const { brand, kollektion } = await params;
  if (!hasCollection(brand, kollektion)) notFound();
  return <CollectionView brand={brand} k={kollektion} en />;
}
