// Digital Khata: a simple sales and expense ledger for an artisan's business.
// Shared by the server and the browser, so no server-only imports here.

export const ENTRY_TYPES = ["sale", "expense"] as const;
export type EntryType = (typeof ENTRY_TYPES)[number];

export const SALE_CATEGORIES = ["marketplace", "local market", "exhibition", "online order", "other"] as const;
export const EXPENSE_CATEGORIES = ["materials", "tools", "transport", "packaging", "stall fees", "other"] as const;

export type KhataEntry = {
  id: string;
  ownerId: string;
  type: EntryType;
  amount: number; // total in rupees
  quantity?: number;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD
  productId?: string;
  productName?: string;
  createdAt: number;
};

export type NewKhataEntry = Omit<KhataEntry, "id" | "ownerId" | "createdAt">;

/** A suggested entry read from a spoken or typed sentence, for the artisan to confirm. */
export type KhataDraft = Pick<KhataEntry, "type" | "amount" | "category" | "note"> & { quantity?: number };

const AMOUNT_MAX = 10_000_000;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));

/** Today's date in India as YYYY-MM-DD, the same on the server (UTC) and in the browser. */
export const todayISO = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthName = (now = new Date()) => MONTHS_LONG[Number(todayISO(now).slice(5, 7)) - 1];

export const categoriesFor = (type: EntryType): readonly string[] =>
  type === "sale" ? SALE_CATEGORIES : EXPENSE_CATEGORIES;

export function parseKhataEntry(body: unknown): NewKhataEntry | string {
  if (!body || typeof body !== "object") return "Invalid request body.";
  const b = body as Record<string, unknown>;
  if (!(ENTRY_TYPES as readonly string[]).includes(b.type as string)) return "Choose sale or expense.";
  const type = b.type as EntryType;
  const amount = Number(b.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > AMOUNT_MAX) return "Enter an amount between ₹1 and ₹1,00,00,000.";
  const category = categoriesFor(type).includes(b.category as string) ? (b.category as string) : "other";
  const quantity = b.quantity === undefined || b.quantity === "" ? undefined : Math.round(Number(b.quantity));
  if (quantity !== undefined && (!Number.isFinite(quantity) || quantity < 1 || quantity > 10_000)) {
    return "Quantity must be between 1 and 10,000.";
  }
  const date = isDate(b.date) ? b.date : todayISO();
  if (date > todayISO(new Date(Date.now() + 86_400_000))) return "The date can't be in the future.";
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 200) : "";
  return {
    type,
    amount: Math.round(amount),
    category,
    note,
    date,
    ...(quantity ? { quantity } : {}),
    ...(typeof b.productId === "string" ? { productId: b.productId.slice(0, 80) } : {}),
    ...(typeof b.productName === "string" ? { productName: b.productName.slice(0, 120) } : {}),
  };
}

/**
 * Reads an entry from a short sentence without AI, as a fallback.
 * Understands English, Hindi and Hinglish words like "sold", "बेचा", "becha", "kharcha".
 */
export function guessKhataDraft(text: string): KhataDraft | null {
  const t = text.toLowerCase().replace(/[,₹]/g, " ");
  const numbers = [...t.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  if (!numbers.length) return null;
  const expense = /(bought|buy|spent|paid|pay|expense|kharch|khareed|kharid|खर्च|खरीद|ख़रीद|दिए|भुगतान|kiraya|किराया|rent|transport|bhada|भाड़ा)/.test(t);
  const type: EntryType = expense ? "expense" : "sale";
  const amount = Math.max(...numbers);
  const others = numbers.filter((n) => n !== amount && Number.isInteger(n) && n > 0 && n < 1000);
  const category =
    type === "expense"
      ? /(transport|bhada|भाड़ा|auto|bus|truck)/.test(t)
        ? "transport"
        : /(tool|औज़ार|औजार|machine)/.test(t)
          ? "tools"
          : /(pack|box|डिब्बा)/.test(t)
            ? "packaging"
            : /(stall|fair|mela|मेला)/.test(t)
              ? "stall fees"
              : "materials"
      : /(mela|मेला|exhibition|fair)/.test(t)
        ? "exhibition"
        : /(online|instagram|whatsapp)/.test(t)
          ? "online order"
          : "local market";
  return { type, amount, category, note: text.trim().slice(0, 200), ...(others[0] ? { quantity: others[0] } : {}) };
}

export type KhataSummary = {
  sales: number;
  expenses: number;
  profit: number;
  salesCount: number;
  months: { key: string; label: string; sales: number; expenses: number }[];
  topProduct?: { name: string; amount: number };
};

/** Totals for the current month plus sales and expenses for the last six months. */
export function summarise(entries: KhataEntry[], now = new Date()): KhataSummary {
  const monthKey = (d: string) => d.slice(0, 7);
  const thisMonth = todayISO(now).slice(0, 7);
  const [year, month] = thisMonth.split("-").map(Number);
  const months = Array.from({ length: 6 }, (_, i) => {
    const index = year * 12 + (month - 1) - 5 + i;
    const y = Math.floor(index / 12);
    const m = index % 12;
    return { key: `${y}-${String(m + 1).padStart(2, "0")}`, label: MONTHS[m], sales: 0, expenses: 0 };
  });
  let sales = 0;
  let expenses = 0;
  let salesCount = 0;
  const byProduct = new Map<string, number>();
  for (const e of entries) {
    const m = months.find((x) => x.key === monthKey(e.date));
    if (m) m[e.type === "sale" ? "sales" : "expenses"] += e.amount;
    if (monthKey(e.date) !== thisMonth) continue;
    if (e.type === "sale") {
      sales += e.amount;
      salesCount++;
      if (e.productName) byProduct.set(e.productName, (byProduct.get(e.productName) ?? 0) + e.amount);
    } else {
      expenses += e.amount;
    }
  }
  const top = [...byProduct.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    sales,
    expenses,
    profit: sales - expenses,
    salesCount,
    months,
    ...(top ? { topProduct: { name: top[0], amount: top[1] } } : {}),
  };
}

export const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
