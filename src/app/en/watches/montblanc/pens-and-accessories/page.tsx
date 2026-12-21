import type { Metadata } from "next";
import { PensView, pensMeta } from "@/components/views/PensView";

export const metadata: Metadata = pensMeta(true);
export default function PensPageEn() {
  return <PensView en />;
}
