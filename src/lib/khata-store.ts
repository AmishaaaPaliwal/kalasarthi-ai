import "server-only";
import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { demoKhata } from "./demo-khata";
import { firestore } from "./firebase";
import type { KhataEntry, NewKhataEntry } from "./khata";
import { memoryProducts } from "./store";

const COLLECTION = "khata";

const g = globalThis as typeof globalThis & { __kalasarthiKhata?: Map<string, KhataEntry> };
const memory = () => (g.__kalasarthiKhata ??= new Map(demoKhata().map((e) => [e.id, e])));

const newestFirst = (a: KhataEntry, b: KhataEntry) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

export async function listEntries(): Promise<KhataEntry[]> {
  const db = firestore();
  if (!db) return [...memory().values()].sort(newestFirst);
  await seedIfEmpty();
  const snap = await db.collection(COLLECTION).orderBy("date", "desc").limit(500).get();
  return snap.docs.map((d) => ({ ...(d.data() as Omit<KhataEntry, "id">), id: d.id })).sort(newestFirst);
}

export async function addEntry(input: NewKhataEntry): Promise<KhataEntry> {
  const entry: KhataEntry = { ...input, id: randomUUID(), createdAt: Date.now() };
  const db = firestore();
  if (!db) {
    memory().set(entry.id, entry);
    return entry;
  }
  const { id, ...data } = entry;
  await db.collection(COLLECTION).doc(id).set(data);
  return entry;
}

export async function deleteEntry(id: string): Promise<boolean> {
  const db = firestore();
  if (!db) return memory().delete(id);
  const ref = db.collection(COLLECTION).doc(id);
  if (!(await ref.get()).exists) return false;
  await ref.delete();
  return true;
}

export type SaleResult = { entry: KhataEntry; stock: number } | "not-found" | "no-stock";

/** Records a sale of a product: lowers its stock and adds the sale to the khata in one step. */
export async function recordProductSale(
  productId: string,
  sale: Omit<NewKhataEntry, "type" | "productId" | "productName">,
): Promise<SaleResult> {
  const quantity = sale.quantity ?? 1;
  const db = firestore();
  if (!db) {
    const products = memoryProducts();
    const product = products.get(productId);
    if (!product) return "not-found";
    if (product.stock < quantity) return "no-stock";
    products.set(productId, { ...product, stock: product.stock - quantity, updatedAt: Date.now() });
    const entry = await addEntry({ ...sale, type: "sale", quantity, productId, productName: product.name });
    return { entry, stock: product.stock - quantity };
  }

  const productRef = db.collection("products").doc(productId);
  const entryRef = db.collection(COLLECTION).doc(randomUUID());
  return db.runTransaction(async (tx) => {
    const doc = await tx.get(productRef);
    if (!doc.exists) return "not-found" as const;
    const stock = Number(doc.get("stock") ?? 0);
    if (stock < quantity) return "no-stock" as const;
    const entry: KhataEntry = {
      ...sale,
      type: "sale",
      quantity,
      productId,
      productName: String(doc.get("name") ?? ""),
      id: entryRef.id,
      createdAt: Date.now(),
    };
    const data: Omit<KhataEntry, "id"> & { id?: string } = { ...entry };
    delete data.id;
    tx.update(productRef, { stock: FieldValue.increment(-quantity), updatedAt: Date.now() });
    tx.set(entryRef, data);
    return { entry, stock: stock - quantity };
  });
}

let seeded = false;
async function seedIfEmpty(): Promise<void> {
  const db = firestore();
  if (!db || seeded) return;
  seeded = true;
  if (!(await db.collection(COLLECTION).limit(1).get()).empty) return;
  const batch = db.batch();
  for (const { id, ...data } of demoKhata()) batch.set(db.collection(COLLECTION).doc(id), data);
  await batch.commit();
}
