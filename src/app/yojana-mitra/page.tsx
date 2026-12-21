import type { Metadata } from "next";
import { AiSetupNotice } from "@/components/AiSetupNotice";
import { YojanaMitra } from "@/components/yojana/YojanaMitra";

export const metadata: Metadata = { title: "Yojana Mitra" };

export default function YojanaMitraPage() {
  return (
    <>
      <AiSetupNotice />
      <YojanaMitra />
    </>
  );
}
