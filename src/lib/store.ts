import "server-only";
import { randomUUID } from "node:crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { demoProducts } from "./demo-products";
import type { NewProduct, Product } from "./types";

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

export const usingDemoStore = () => firestore() === null;

export async function listProducts(): Promise<Product[]> {
  const db = firestore();
  if (!db) return [...memory.values()].sort((a, b) => b.createdAt - a.createdAt);

  const snap = await db.collection(COLLECTION).orderBy("createdAt", "desc").limit(60).get();
  const products = snap.docs.map((d) => ({ ...(d.data() as Omit<Product, "id">), id: d.id }));
  return products.length ? products : demoProducts;
}

export async function getProduct(id: string): Promise<Product | null> {
  const db = firestore();
  if (!db) return memory.get(id) ?? null;

  const doc = await db.collection(COLLECTION).doc(id).get();
  if (doc.exists) return { ...(doc.data() as Omit<Product, "id">), id: doc.id };
  return demoProducts.find((p) => p.id === id) ?? null;
}

export async function createProduct(input: NewProduct): Promise<Product> {
  const product: Product = { ...input, id: randomUUID(), createdAt: Date.now() };
  const db = firestore();
  if (!db) {
    memory.set(product.id, product);
    return product;
  }
  const { id, ...data } = product;
  await db.collection(COLLECTION).doc(id).set(data);
  return product;
}
