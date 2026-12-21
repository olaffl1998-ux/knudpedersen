import { notFound } from "@/lib/next/navigation";
import { PieceView, hasPiece, pieceMeta, pieceParams } from "@/components/views/JewelleryView";
export const dynamicParams = false;
export const generateStaticParams = pieceParams;
export function generateMetadata({ params }) {
    const { brand, piece } = params;
    return pieceMeta(brand, piece, true);
}
export default function PiecePageEn({ params }) {
    const { brand, piece } = params;
    if (!hasPiece(brand, piece))
        notFound();
    return <PieceView brand={brand} piece={piece} en/>;
}
