import type { Metadata } from "next";
import { ProductCreator } from "@/components/creator/ProductCreator";

export const metadata: Metadata = { title: "Product Creator" };

export default function ProductCreatorPage() {
  return <ProductCreator />;
}
