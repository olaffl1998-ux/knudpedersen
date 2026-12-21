import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandView, brandMeta, brandParams } from "@/components/views/BrandView";
import { getBrand } from "@/data/catalog";

type P = { params: Promise<{ brand: string }> };
export const dynamicParams = false;
export const generateStaticParams = brandParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return brandMeta((await params).brand, false);
}
export default async function BrandPage({ params }: P) {
  const { brand } = await params;
  const b = getBrand(brand);
  if (!b || b.rolex) notFound();
  return <BrandView slug={brand} />;
}
