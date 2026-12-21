import { notFound } from "@/lib/next/navigation";
import { PenView, hasPen, penMeta, penParams } from "@/components/views/PensView";
export const dynamicParams = false;
export const generateStaticParams = penParams;
export function generateMetadata({ params }) {
    return penMeta(params.slug, true);
}
export default function PenPageEn({ params }) {
    const { slug } = params;
    if (!hasPen(slug))
        notFound();
    return <PenView slug={slug} en/>;
}
