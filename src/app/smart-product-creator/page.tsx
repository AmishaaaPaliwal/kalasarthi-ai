import type { Metadata } from "next";
import { SmartProductCreator } from "@/components/smart-product-creator";

export const metadata: Metadata = { title: "Smart Product Creator" };

export default function SmartProductCreatorPage() {
  return (
    <div className="min-h-screen w-full bg-background">
      <SmartProductCreator />
    </div>
  );
}
