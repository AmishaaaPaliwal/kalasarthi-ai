import type { Metadata } from "next";
import { SellForm } from "@/components/SellForm";

export const metadata: Metadata = { title: "List a product" };

export default function SellPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-serif text-3xl">List a product</h1>
        <p className="max-w-2xl text-ink/70">
          Add a photo and a few details. Tap 🎙️ to speak instead of typing. The AI writer drafts the
          listing in English and Hindi, and you can edit anything before you publish.
        </p>
      </div>
      <SellForm />
    </div>
  );
}
