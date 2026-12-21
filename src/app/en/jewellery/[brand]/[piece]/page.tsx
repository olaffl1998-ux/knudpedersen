import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PieceView, hasPiece, pieceMeta, pieceParams } from "@/components/views/JewelleryView";

type P = { params: Promise<{ brand: string; piece: string }> };
export const dynamicParams = false;
export const generateStaticParams = pieceParams;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { brand, piece } = await params;
  return pieceMeta(brand, piece, true);
}
export default async function PiecePageEn({ params }: P) {
  const { brand, piece } = await params;
  if (!hasPiece(brand, piece)) notFound();
  return <PieceView brand={brand} piece={piece} en />;
}
