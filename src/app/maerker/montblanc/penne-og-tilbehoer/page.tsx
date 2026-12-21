import type { Metadata } from "next";
import { PensView, pensMeta } from "@/components/views/PensView";

export const metadata: Metadata = pensMeta(false);
export default function PensPage() {
  return <PensView />;
}
