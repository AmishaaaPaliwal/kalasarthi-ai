import type { Product } from "./types";

const tag = (t: string) => `#${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")}`;

/** A ready-to-post caption built from the listing, no AI needed. Instagram allows 2,200 characters and 30 hashtags. */
export function defaultCaption(p: Pick<Product, "name" | "description" | "artisanName" | "region" | "craft" | "price" | "tags" | "category">) {
  const by = [p.artisanName && `Handmade by ${p.artisanName}`, p.region && `in ${p.region}`].filter(Boolean).join(" ");
  const hashtags = [...new Set([...p.tags, p.craft, p.category, "handmade", "madeinindia", "indianhandicrafts", "supportartisans", "kalasarthi"]
    .filter(Boolean)
    .map(tag)
    .filter((t) => t.length > 1))]
    .slice(0, 15);
  return [
    `✨ ${p.name}`,
    "",
    p.description,
    "",
    by && `🧵 ${by}.`,
    `💰 ₹${p.price.toLocaleString("en-IN")}. DM to order.`,
    "",
    hashtags.join(" "),
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n")
    .slice(0, 2200);
}
