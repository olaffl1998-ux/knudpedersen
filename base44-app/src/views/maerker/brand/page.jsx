import { notFound } from "@/lib/next/navigation";
import { BrandView, brandMeta, brandParams } from "@/components/views/BrandView";
import { getBrand } from "@/data/catalog";
export const dynamicParams = false;
export const generateStaticParams = brandParams;
export function generateMetadata({ params }) {
    return brandMeta(params.brand, false);
}
export default function BrandPage({ params }) {
    const { brand } = params;
    const b = getBrand(brand);
    if (!b || b.rolex)
        notFound();
    return <BrandView slug={brand}/>;
}
