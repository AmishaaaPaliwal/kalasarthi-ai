import "server-only";
import { randomUUID } from "node:crypto";
import { firestore } from "./firebase";
import type { PostDraft } from "./marketing";

const COLLECTION = "postDrafts";

const g = globalThis as typeof globalThis & { __kalasarthiDrafts?: Map<string, PostDraft> };
const memory = () => (g.__kalasarthiDrafts ??= new Map());

const newestFirst = (a: PostDraft, b: PostDraft) => (b.decidedAt ?? b.createdAt) - (a.decidedAt ?? a.createdAt);

export async function listDrafts(ownerId: string): Promise<PostDraft[]> {
  const db = firestore();
  if (!db) return [...memory().values()].filter((d) => d.ownerId === ownerId).sort(newestFirst);
  const snap = await db.collection(COLLECTION).where("ownerId", "==", ownerId).limit(300).get();
  return snap.docs.map((d) => ({ ...(d.data() as Omit<PostDraft, "id">), id: d.id })).sort(newestFirst);
}

export async function getDraft(id: string, ownerId: string): Promise<PostDraft | null> {
  const db = firestore();
  const draft = db
    ? await db
        .collection(COLLECTION)
        .doc(id)
        .get()
        .then((d) => (d.exists ? ({ ...(d.data() as Omit<PostDraft, "id">), id: d.id } as PostDraft) : null))
    : (memory().get(id) ?? null);
  return draft && draft.ownerId === ownerId ? draft : null;
}

export async function createDrafts(drafts: Omit<PostDraft, "id" | "createdAt" | "status">[]): Promise<PostDraft[]> {
  const now = Date.now();
  const created = drafts.map((d, i): PostDraft => ({ ...d, id: randomUUID(), status: "pending", createdAt: now + i }));
  const db = firestore();
  if (!db) {
    for (const d of created) memory().set(d.id, d);
    return created;
  }
  const batch = db.batch();
  for (const { id, ...data } of created) batch.set(db.collection(COLLECTION).doc(id), data);
  await batch.commit();
  return created;
}

export async function updateDraft(id: string, patch: Partial<PostDraft>): Promise<void> {
  const db = firestore();
  if (!db) {
    const current = memory().get(id);
    if (current) memory().set(id, { ...current, ...patch });
    return;
  }
  await db.collection(COLLECTION).doc(id).update(patch);
}
