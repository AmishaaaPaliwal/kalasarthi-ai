import "server-only";
import { randomUUID } from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { demoProducts } from "./demo-products";
import type { NewProduct, Product, ProductStatus, ProductUpdate } from "./types";

const COLLECTION = "products";

function firestore(): Firestore | null {
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) return null;

  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        // Env vars usually store the key with literal "\n" sequences.
        privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
    });
  }
  return getFirestore();
}

// Fallback for local development: lives only as long as the server process.
// Kept on globalThis because route handlers and pages are bundled separately
// and would otherwise each get their own copy.
const g = globalThis as typeof globalThis & { __kalasarthiProducts?: Map<string, Product> };
const memory = (g.__kalasarthiProducts ??= new Map(demoProducts.map((p) => [p.id, p])));

/** Fills fields that older saved documents may not have. */
function normalise(id: string, data: Partial<Product>): Product {
  const defaults: Partial<Product> = {
    stock: 1,
    status: "published",
    storyLanguage: "en-IN",
    materials: [],
    tags: [],
    descriptionHi: "",
    story: "",
    craft: "",
    region: "",
    category: "handicrafts",
    updatedAt: data.createdAt ?? 0,
  };
  return { ...defaults, ...data, id } as Product;
}

const newestFirst = (a: Product, b: Product) => b.createdAt - a.createdAt;

/** All products, optionally only those with one status. */
export async function listProducts(status?: ProductStatus): Promise<Product[]> {
  const db = firestore();
  if (!db) {
    return [...memory.values()].filter((p) => !status || p.status === status).sort(newestFirst);
  }
  await seedIfEmpty();
  // Filter in memory so no composite Firestore index is needed.
  const snap = await db.collection(COLLECTION).orderBy("createdAt", "desc").limit(200).get();
  return snap.docs.map((d) => normalise(d.id, d.data())).filter((p) => !status || p.status === status);
}

export async function getProduct(id: string): Promise<Product | null> {
  const db = firestore();
  if (!db) return memory.get(id) ?? null;

  const doc = await db.collection(COLLECTION).doc(id).get();
  return doc.exists ? normalise(doc.id, doc.data()!) : null;
}

export async function createProduct(input: NewProduct): Promise<Product> {
  const now = Date.now();
  const product: Product = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
  const db = firestore();
  if (!db) {
    memory.set(product.id, product);
    return product;
  }
  const { id, ...data } = product;
  await db.collection(COLLECTION).doc(id).set(data);
  return product;
}

export async function updateProduct(id: string, update: ProductUpdate): Promise<Product | null> {
  const db = firestore();
  if (!db) {
    const current = memory.get(id);
    if (!current) return null;
    const next = { ...current, ...update, updatedAt: Date.now() };
    memory.set(id, next);
    return next;
  }
  const ref = db.collection(COLLECTION).doc(id);
  const doc = await ref.get();
  if (!doc.exists) return null;
  const updatedAt = Date.now();
  await ref.update({ ...update, updatedAt });
  return normalise(id, { ...doc.data(), ...update, updatedAt });
}

let seeded = false;
/** Copies the sample products into an empty Firestore collection so a new deploy isn't blank. */
async function seedIfEmpty(): Promise<void> {
  const db = firestore();
  if (!db || seeded) return;
  seeded = true;
  const any = await db.collection(COLLECTION).limit(1).get();
  if (!any.empty) return;
  const batch = db.batch();
  for (const { id, ...data } of demoProducts) batch.set(db.collection(COLLECTION).doc(id), data);
  await batch.commit();
}
