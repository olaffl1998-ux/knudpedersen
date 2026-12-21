import { notFound } from "@/lib/next/navigation";
import WatchView, { watchMeta, watchParams } from "@/components/views/WatchView";
import { getModelByKey } from "@/data/catalog";
export const dynamicParams = false;
export const generateStaticParams = watchParams;
export function generateMetadata({ params }) {
    return watchMeta(params.slug, true);
}
export default function WatchPageEn({ params }) {
    const { slug } = params;
    if (!getModelByKey(slug))
        notFound();
    return <WatchView slug={slug} en/>;
}
