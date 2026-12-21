import { notFound } from "@/lib/next/navigation";
import { BrandView, WatchCategoryView, brandMeta, brandParams, watchCategoryMeta, watchCategoryParams } from "@/components/views/BrandView";
import { getBrand } from "@/data/catalog";
import { getWatchCategory } from "@/data/categories";
export const dynamicParams = false;
export const generateStaticParams = () => [...brandParams(), ...watchCategoryParams().map((c) => ({ brand: c.kategori }))];
export function generateMetadata({ params }) {
    const { brand } = params;
    return getWatchCategory(brand) ? watchCategoryMeta(brand, true) : brandMeta(brand, true);
}
export default function BrandPageEn({ params }) {
    const { brand } = params;
    if (getWatchCategory(brand))
        return <WatchCategoryView slug={brand} en/>;
    const b = getBrand(brand);
    if (!b || b.rolex)
        notFound();
    return <BrandView slug={brand} en/>;
}
