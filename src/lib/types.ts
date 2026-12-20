export const CATEGORIES = ["textiles", "jewelry", "pottery", "handicrafts", "metalwork", "woodwork"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Product = {
  id: string;
  name: string;
  artisanName: string;
  category: Category;
  craft: string;
  region: string;
  price: number; // in rupees
  description: string;
  story: string;
  descriptionHi: string;
  tags: string[];
  imageUrl: string;
  createdAt: number;
};

export type NewProduct = Omit<Product, "id" | "createdAt">;

/** What the AI writer returns for a product photo + notes. */
export type GeneratedCopy = {
  name: string;
  category: Category;
  description: string;
  story: string;
  descriptionHi: string;
  tags: string[];
};

export const PRICE_MAX = 10_00_000;
export const IMAGE_MAX_BYTES = 900_000; // keeps a Firestore document under its 1 MiB cap

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Validates untrusted input for a new listing. Returns the clean product or an error message. */
export function parseNewProduct(body: unknown): NewProduct | string {
  if (!body || typeof body !== "object") return "Invalid request body.";
  const b = body as Record<string, unknown>;

  const product: NewProduct = {
    name: str(b.name, 120),
    artisanName: str(b.artisanName, 80),
    category: (CATEGORIES as readonly string[]).includes(b.category as string)
      ? (b.category as Category)
      : "handicrafts",
    craft: str(b.craft, 80),
    region: str(b.region, 80),
    price: Number(b.price),
    description: str(b.description, 1500),
    story: str(b.story, 1500),
    descriptionHi: str(b.descriptionHi, 1500),
    tags: Array.isArray(b.tags)
      ? b.tags.map((t) => str(t, 30)).filter(Boolean).slice(0, 8)
      : [],
    imageUrl: typeof b.imageUrl === "string" ? b.imageUrl : "",
  };

  if (!product.name) return "Please add a product name.";
  if (!product.artisanName) return "Please add the artisan's name.";
  if (!Number.isFinite(product.price) || product.price <= 0 || product.price > PRICE_MAX)
    return "Please add a price between ₹1 and ₹10,00,000.";
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(product.imageUrl))
    return "Please add a product photo.";
  if (product.imageUrl.length > IMAGE_MAX_BYTES) return "The photo is too large.";

  return product;
}
