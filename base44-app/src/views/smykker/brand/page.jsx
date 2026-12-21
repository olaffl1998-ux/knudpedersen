import { notFound } from "@/lib/next/navigation";
import { JewelleryView, hasJewellery, jewelleryMeta, jewelleryParams } from "@/components/views/JewelleryView";
export const dynamicParams = false;
export const generateStaticParams = jewelleryParams;
export function generateMetadata({ params }) {
    return jewelleryMeta(params.brand, false);
}
export default function JewelleryBrandPage({ params }) {
    const { brand } = params;
    if (!hasJewellery(brand))
        notFound();
    return <JewelleryView slug={brand}/>;
}
