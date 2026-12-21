import { PensView, pensMeta } from "@/components/views/PensView";
export const metadata = pensMeta(false);
export default function PensPage() {
    return <PensView />;
}
