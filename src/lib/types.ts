export const CATEGORIES = ["textiles", "jewelry", "pottery", "handicrafts", "metalwork", "woodwork"] as const;
export type Category = (typeof CATEGORIES)[number];

export const STATUSES = ["draft", "published", "archived"] as const;
export type ProductStatus = (typeof STATUSES)[number];

export type Pricing = {
  hours: number;
  hourlyRate: number;
  materialCost: number;
  otherCost: number;
  margin: number; // percent
};

export type Product = {
  id: string;
  ownerId: string; // uid of the artisan who listed it
  name: string;
  artisanName: string;
  category: Category;
  craft: string;
  region: string;
  price: number; // in rupees
  stock: number;
  status: ProductStatus;
  description: string;
  story: string;
  storyLanguage: string; // BCP 47, e.g. "hi-IN"
  descriptionHi: string;
  materials: string[];
  tags: string[];
  imageUrl: string;
  pricing?: Pricing;
  instagram?: { mediaId: string; permalink?: string; postedAt: number };
  createdAt: number;
  updatedAt: number;
};

export type NewProduct = Omit<Product, "id" | "ownerId" | "createdAt" | "updatedAt">;

/** What the AI writer returns for a product photo + story. */
export type GeneratedCopy = {
  name: string;
  category: Category;
  description: string;
  descriptionHi: string;
  materials: string[];
  tags: string[];
};

export type EnhancedStory = { story: string; language: string };

export const PRICE_MAX = 10_00_000;
export const STOCK_MAX = 10_000;
export const IMAGE_MAX_BYTES = 900_000; // keeps a Firestore document under its 1 MiB cap

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function list(v: unknown, maxItems: number, maxLen: number): string[] {
  return Array.isArray(v) ? v.map((t) => str(t, maxLen)).filter(Boolean).slice(0, maxItems) : [];
}

function num(v: unknown, min: number, max: number): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

function parsePricing(v: unknown): Pricing | undefined {
  if (!v || typeof v !== "object") return undefined;
  const p = v as Record<string, unknown>;
  const hours = num(p.hours, 0, 10_000);
  const hourlyRate = num(p.hourlyRate, 0, 100_000);
  const materialCost = num(p.materialCost, 0, PRICE_MAX);
  const otherCost = num(p.otherCost, 0, PRICE_MAX);
  const margin = num(p.margin, 0, 500);
  if (hours === null || hourlyRate === null || materialCost === null || otherCost === null || margin === null)
    return undefined;
  return { hours, hourlyRate, materialCost, otherCost, margin };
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
    stock: Math.round(Number(b.stock ?? 1)),
    status: b.status === "published" ? "published" : "draft",
    description: str(b.description, 3000),
    story: str(b.story, 5000),
    storyLanguage: str(b.storyLanguage, 10) || "en-IN",
    descriptionHi: str(b.descriptionHi, 3000),
    materials: list(b.materials, 10, 40),
    tags: list(b.tags, 10, 40),
    imageUrl: typeof b.imageUrl === "string" ? b.imageUrl : "",
  };
  const pricing = parsePricing(b.pricing);
  if (pricing) product.pricing = pricing;

  if (!product.name) return "Please add a product name.";
  if (!product.artisanName) return "Please add the artisan's name.";
  if (!product.description) return "Please add a description.";
  if (!Number.isFinite(product.price) || product.price <= 0 || product.price > PRICE_MAX)
    return "Please add a price between ₹1 and ₹10,00,000.";
  if (!Number.isFinite(product.stock) || product.stock < 0 || product.stock > STOCK_MAX)
    return "Please add a stock quantity between 0 and 10,000.";
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(product.imageUrl)) return "Please add a product photo.";
  if (product.imageUrl.length > IMAGE_MAX_BYTES) return "The photo is too large.";

  return product;
}

export type ProductUpdate = Partial<Pick<Product, "status" | "stock" | "price">>;

/** Validates an inventory update (status, stock or price). */
export function parseProductUpdate(body: unknown): ProductUpdate | string {
  if (!body || typeof body !== "object") return "Invalid request body.";
  const b = body as Record<string, unknown>;
  const update: ProductUpdate = {};
  if (b.status !== undefined) {
    if (!(STATUSES as readonly string[]).includes(b.status as string)) return "Unknown status.";
    update.status = b.status as ProductStatus;
  }
  if (b.stock !== undefined) {
    const stock = num(b.stock, 0, STOCK_MAX);
    if (stock === null) return "Stock must be between 0 and 10,000.";
    update.stock = Math.round(stock);
  }
  if (b.price !== undefined) {
    const price = num(b.price, 1, PRICE_MAX);
    if (price === null) return "Price must be between ₹1 and ₹10,00,000.";
    update.price = price;
  }
  if (!Object.keys(update).length) return "Nothing to update.";
  return update;
}

/** Fair price: labour at the hourly rate plus costs, then the profit margin on top. */
export function fairPrice(p: Pricing) {
  const labour = p.hours * p.hourlyRate;
  const cost = labour + p.materialCost + p.otherCost;
  const price = Math.round(cost * (1 + p.margin / 100));
  return { labour, cost, price, profit: price - cost };
}

export const DEFAULT_HOURLY_RATE = 130;
