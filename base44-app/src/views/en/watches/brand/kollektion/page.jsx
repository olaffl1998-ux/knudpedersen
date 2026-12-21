import { notFound } from "@/lib/next/navigation";
import { CollectionView, collectionMeta, collectionParams, hasCollection } from "@/components/views/BrandView";
export const dynamicParams = false;
export const generateStaticParams = collectionParams;
export function generateMetadata({ params }) {
    const { brand, kollektion } = params;
    return collectionMeta(brand, kollektion, true);
}
export default function CollectionPageEn({ params }) {
    const { brand, kollektion } = params;
    if (!hasCollection(brand, kollektion))
        notFound();
    return <CollectionView brand={brand} k={kollektion} en/>;
}
