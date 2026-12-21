import type { Metadata } from "next";
import { AiSetupNotice } from "@/components/AiSetupNotice";
import { ProductCreator } from "@/components/creator/ProductCreator";

export const metadata: Metadata = { title: "Product Creator" };

export default function ProductCreatorPage() {
  return (
    <>
      <AiSetupNotice />
      <ProductCreator />
    </>
  );
}
