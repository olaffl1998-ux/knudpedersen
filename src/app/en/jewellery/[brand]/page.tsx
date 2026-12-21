import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JewelleryView, hasJewellery, jewelleryMeta, jewelleryParams } from "@/components/views/JewelleryView";

type P = { params: Promise<{ brand: string }> };
export const dynamicParams = false;
export const generateStaticParams = jewelleryParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return jewelleryMeta((await params).brand, true);
}
export default async function JewelleryBrandPageEn({ params }: P) {
  const { brand } = await params;
  if (!hasJewellery(brand)) notFound();
  return <JewelleryView slug={brand} en />;
}
