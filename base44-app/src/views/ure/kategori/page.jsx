import { notFound } from "@/lib/next/navigation";
import { WatchCategoryView, watchCategoryMeta, watchCategoryParams } from "@/components/views/BrandView";
import { getWatchCategory } from "@/data/categories";
export const dynamicParams = false;
export const generateStaticParams = watchCategoryParams;
export function generateMetadata({ params }) {
    return watchCategoryMeta(params.kategori, false);
}
export default function WatchCategoryPage({ params }) {
    const { kategori } = params;
    if (!getWatchCategory(kategori))
        notFound();
    return <WatchCategoryView slug={kategori}/>;
}
