import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PenView, hasPen, penMeta, penParams } from "@/components/views/PensView";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = penParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return penMeta((await params).slug, false);
}
export default async function PenPage({ params }: P) {
  const { slug } = await params;
  if (!hasPen(slug)) notFound();
  return <PenView slug={slug} />;
}
