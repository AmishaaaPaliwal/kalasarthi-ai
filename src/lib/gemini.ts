import "server-only";
import {
  ApiError,
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import { geminiKey } from "./ai-key";
import type { KhataDraft } from "./khata";
import type { DraftCopy } from "./marketing";
import { CATEGORIES, type Category, type EnhancedStory, type GeneratedCopy } from "./types";

/**
 * Models are tried in order. If one is not available to this API key (retired, not yet
 * enabled, or not on the free tier), the next one is used. GEMINI_MODEL / GEMINI_IMAGE_MODEL
 * go first when set.
 */
const chain = (preferred: string | undefined, fallbacks: string[]) =>
  [...new Set([preferred?.trim(), ...fallbacks].filter((m): m is string => !!m))];

// Flash-Lite answers in a few seconds on the free tier; the bigger Flash models are tried next.
// (gemini-2.5-flash is closed to new API keys, so it isn't listed.)
// Flash-Lite answers in a few seconds on the free tier. When Google reports "high demand" on one
// model, the others (including the older 3.1 Flash-Lite) usually still have room. Models the key
// can't use are dropped automatically (see usableModels).
const TEXT_MODELS = chain(process.env.GEMINI_MODEL, [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.8-flash",
  "gemini-3-flash-preview",
]);
const IMAGE_MODELS = chain(process.env.GEMINI_IMAGE_MODEL, [
  "gemini-3.1-flash-image",
  "gemini-3.1-flash-lite-image",
  "gemini-2.5-flash-image",
]);

/** An AI failure with a message that is safe and useful to show the artisan. */
export class AiError extends Error {
  /** What each model answered, for debugging (sent in the JSON, not shown in the UI). */
  details: string[] = [];
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let client: GoogleGenAI | null = null;
function gemini(): GoogleGenAI {
  const found = geminiKey();
  if (!found) {
    throw new AiError("AI is not set up yet: GEMINI_API_KEY is missing on the server. Add it and redeploy.", 503);
  }
  client ??= new GoogleGenAI({ apiKey: found.key });
  return client;
}

/** Google's own short reason, for showing in the app (never contains the key). */
function reason(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // ApiError messages often embed a JSON body; pull out its "message" when there is one.
  const inner = raw.match(/"message"\s*:\s*"([^"]+)"/)?.[1] ?? raw;
  return inner.replace(/\s+/g, " ").slice(0, 180);
}

const isTimeout = (err: unknown) =>
  err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError" || /aborted|timed? ?out/i.test(err.message));

/**
 * True when another model is worth trying: this one isn't available to the key, is overloaded,
 * failed on Google's side, or took too long.
 */
function tryNextModel(err: unknown): boolean {
  if (isTimeout(err)) return true;
  if (!(err instanceof ApiError)) return false;
  if (err.status === 404 || err.status >= 500) return true;
  const msg = err.message.toLowerCase();
  return (
    (err.status === 400 || err.status === 403 || err.status === 429) &&
    /not found|not supported|is not available|no longer available|deprecated|free tier|limit: 0|thinking|overloaded|unavailable/.test(msg)
  );
}

function explain(err: unknown, tried: string[]): AiError {
  if (err instanceof AiError) return err;
  const why = reason(err);
  if (isTimeout(err)) {
    return new AiError(`The AI took too long to answer (tried ${tried.join(", ")}). Please try again.`, 504);
  }
  if (err instanceof ApiError) {
    const msg = err.message.toLowerCase();
    if (/api key not valid|api_key_invalid|invalid api key|api key expired/.test(msg) || err.status === 401) {
      return new AiError(
        `The Gemini API key in ${geminiKey()?.name ?? "GEMINI_API_KEY"} was rejected. Copy it again from Google AI Studio, update it on the server and redeploy.`,
        502,
      );
    }
    if (err.status === 403) {
      return new AiError(`This Gemini API key isn't allowed to use the model. Google said: ${why}`, 502);
    }
    if (err.status === 429) {
      return new AiError(`The AI's free quota is used up or it's busy. Please try again in a minute. Google said: ${why}`, 503);
    }
    if (err.status === 400 && /safety|blocked/.test(msg)) {
      return new AiError("The AI declined this request. Try different wording or another photo.", 422);
    }
    if (err.status >= 500) {
      return new AiError("Google's AI is very busy right now (a temporary rush on their free models). Please try again in a minute.", 503);
    }
    return new AiError(`The AI couldn't do this. Google said: ${why}`, 502);
  }
  return new AiError(`The AI service is unavailable right now: ${why}`, 502);
}

/** Per-model time limit, so a slow model hands over to the next one before the server's own limit. */
const TIME_LIMIT_MS = { text: 12_000, image: 40_000 };
/** Stop trying more models after this long in total. */
const TOTAL_LIMIT_MS = 50_000;

type ModelKind = "text" | "image";

let modelList: { at: number; names: Promise<Set<string> | null> } | null = null;

/**
 * The models this API key can call generateContent on, cached for 10 minutes.
 * null when the list can't be fetched; then every model in the chain is tried.
 */
function listedModels(ai: GoogleGenAI): Promise<Set<string> | null> {
  if (modelList && Date.now() - modelList.at < 10 * 60_000) return modelList.names;
  const names = (async () => {
    try {
      const found = new Set<string>();
      const pager = await ai.models.list({ config: { pageSize: 1000 } });
      for await (const m of pager) {
        if (m.name && (!m.supportedActions || m.supportedActions.includes("generateContent"))) {
          found.add(m.name.replace(/^models\//, ""));
        }
      }
      return found.size ? found : null;
    } catch (err) {
      console.warn("Couldn't list Gemini models:", reason(err));
      modelList = null;
      return null;
    }
  })();
  modelList = { at: Date.now(), names };
  return names;
}

/** The preferred models for this kind of task that the key actually has, in order. */
export async function usableModels(kind: ModelKind): Promise<string[]> {
  const chainFor = kind === "image" ? IMAGE_MODELS : TEXT_MODELS;
  const listed = await listedModels(gemini());
  if (!listed) return chainFor;
  const usable = chainFor.filter((m) => listed.has(m));
  if (usable.length) return usable;
  // None of ours exist for this key: fall back to any Flash model it has.
  const pattern = kind === "image" ? /^gemini-.*flash.*image/ : /^gemini-[\d.]+-flash(-lite)?$/;
  return [...listed].filter((m) => pattern.test(m)).sort().reverse().slice(0, 3);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isBusy = (err: unknown) => err instanceof ApiError && (err.status === 429 || err.status === 503);

async function generate(kind: ModelKind, request: Omit<GenerateContentParameters, "model">): Promise<GenerateContentResponse> {
  const ai = gemini();
  const models = await usableModels(kind);
  if (!models.length) throw new AiError("This Gemini API key has no models available for this task.", 502);
  const image = kind === "image";
  const started = Date.now();
  const tried: string[] = [];
  const details: string[] = [];
  // The most useful failure: a "model not found" only matters if nothing else went wrong.
  let worst: unknown;
  let last: unknown;
  const note = (err: unknown) => {
    last = err;
    const notFound = err instanceof ApiError && err.status === 404;
    if (!worst || (!notFound && worst instanceof ApiError && worst.status === 404)) worst = err;
  };

  for (const model of models) {
    tried.push(model);
    // One quick retry on the same model when it's rate-limited or overloaded for a moment.
    for (let attempt = 0; attempt < 2; attempt++) {
      const left = TOTAL_LIMIT_MS - (Date.now() - started);
      if (left < 5_000) break;
      try {
        return await ai.models.generateContent({
          ...request,
          model,
          config: {
            ...request.config,
            // Gemini 3 text models think before answering; keep that short for snappy replies.
            ...(!image && model.startsWith("gemini-3") ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            abortSignal: AbortSignal.timeout(Math.min(image ? TIME_LIMIT_MS.image : TIME_LIMIT_MS.text, left)),
          },
        });
      } catch (err) {
        note(err);
        const line = `${model} (try ${attempt + 1}): ${err instanceof ApiError ? err.status + " " : ""}${isTimeout(err) ? "timed out" : reason(err)}`;
        details.push(line);
        console.warn(`Gemini ${line}`);
        if (isBusy(err) && attempt === 0) {
          await sleep(1500);
          continue;
        }
        break;
      }
    }
    if (!tryNextModel(last) && !isBusy(last)) break;
  }
  console.error("Gemini request failed", details);
  const error = explain(worst, tried);
  error.details = details;
  throw error;
}

/** Parses the model's JSON answer, tolerating a stray code fence. */
function parseJson<T>(raw: string | undefined): Partial<T> {
  const cleaned = (raw ?? "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(cleaned || "{}") as Partial<T>;
  } catch {
    throw new AiError("The AI gave an answer we couldn't read. Please try again.", 502);
  }
}

export type ImageInput = { mimeType: string; data: string };

/** Splits a data URL into its MIME type and base64 data. */
export function parseDataUrl(url: unknown): ImageInput | null {
  const m = typeof url === "string" && url.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  return m ? { mimeType: m[1], data: m[2] } : null;
}

// ---------- 1. Product photo enhancement ----------

/**
 * Returns a cleaner, studio-style version of the product photo as a data URL.
 * The prompt keeps the product itself unchanged so the listing stays honest.
 */
export async function enhanceProductImage(image: ImageInput): Promise<string> {
  const res = await generate("image", {
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: image },
          {
            text: [
              "Improve this product photo for an online handicraft store.",
              "Keep the product exactly as it is: same shape, carving, colours, patterns and proportions. Do not add or remove details.",
              "Only improve the lighting, white balance, sharpness and framing, and replace the background with a soft, plain, warm neutral backdrop.",
            ].join(" "),
          },
        ],
      },
    ],
    config: { responseModalities: [Modality.IMAGE, Modality.TEXT] },
  });

  const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part?.inlineData?.data) {
    throw new AiError("The AI couldn't produce an enhanced photo this time. Try again or keep your original.", 502);
  }
  return `data:${part.inlineData.mimeType ?? "image/png"};base64,${part.inlineData.data}`;
}

// ---------- 2. Story enhancement ----------

const storySchema = {
  type: Type.OBJECT,
  properties: {
    story: { type: Type.STRING, description: "The enhanced story, in the same language as the original" },
    language: { type: Type.STRING, description: "BCP 47 code of the story's language, e.g. hi-IN or en-IN" },
  },
  required: ["story", "language"],
};

export async function enhanceStory(story: string, craft: string): Promise<EnhancedStory> {
  const res = await generate("text", {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              "An Indian artisan recorded this short story about a product they made. Rewrite it as a warm, vivid",
              "product story of 80 to 150 words that would draw in buyers.",
              "Write in the same language and script the artisan used (for example Hindi in Devanagari).",
              "Only use facts the artisan gave or that are general knowledge about the craft. Do not invent prices,",
              "awards, dimensions, people or places.",
              "",
              `Craft: ${craft || "not given"}`,
              `Artisan's story: ${story}`,
            ].join("\n"),
          },
        ],
      },
    ],
    config: { responseMimeType: "application/json", responseSchema: storySchema, temperature: 0.8 },
  });

  const parsed = parseJson<EnhancedStory>(res.text);
  if (!parsed.story) throw new AiError("The AI returned an empty story. Please try again.", 502);
  return { story: parsed.story, language: parsed.language || "en-IN" };
}

// ---------- 3. Listing details ----------

const copySchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: "Short product title in English, max 8 words" },
    category: { type: Type.STRING, enum: [...CATEGORIES], description: "Best matching category" },
    description: { type: Type.STRING, description: "2-3 sentence buyer-facing description in English" },
    descriptionHi: { type: Type.STRING, description: "The description in natural Hindi (Devanagari)" },
    materials: { type: Type.ARRAY, items: { type: Type.STRING }, description: "1-4 materials, lowercase" },
    tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-6 short lowercase tags" },
  },
  required: ["name", "category", "description", "descriptionHi", "materials", "tags"],
};

export type DescribeInput = {
  image: ImageInput;
  story: string;
  craft: string;
  region: string;
  artisanName: string;
};

export async function writeProductCopy(input: DescribeInput): Promise<GeneratedCopy> {
  const prompt = [
    "You help Indian artisans sell handmade products online.",
    "Look at the product photo and the artisan's story, and write listing details for it.",
    "Be warm and specific, but never invent facts such as dimensions or awards that are not visible or given.",
    "The story may be in Hindi, English or a mix; use it as facts.",
    "",
    `Craft: ${input.craft || "unknown"}`,
    `Region: ${input.region || "unknown"}`,
    `Artisan: ${input.artisanName || "unknown"}`,
    `Artisan's story: ${input.story || "none"}`,
  ].join("\n");

  const res = await generate("text", {
    contents: [{ role: "user", parts: [{ inlineData: input.image }, { text: prompt }] }],
    config: { responseMimeType: "application/json", responseSchema: copySchema, temperature: 0.7 },
  });

  const parsed = parseJson<GeneratedCopy>(res.text);
  const strings = (v: unknown, n: number) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, n) : [];
  return {
    name: parsed.name ?? "",
    category: CATEGORIES.includes(parsed.category as Category) ? (parsed.category as Category) : "handicrafts",
    description: parsed.description ?? "",
    descriptionHi: parsed.descriptionHi ?? "",
    materials: strings(parsed.materials, 4),
    tags: strings(parsed.tags, 6),
  };
}

// ---------- 4. Digital Khata: read an entry from speech ----------

const khataSchema = {
  type: Type.OBJECT,
  properties: {
    type: { type: Type.STRING, enum: ["sale", "expense"] },
    amount: { type: Type.NUMBER, description: "Total amount in rupees for the whole entry" },
    quantity: { type: Type.INTEGER, description: "Number of items, if said; otherwise 0" },
    category: { type: Type.STRING, description: "One of the allowed categories for the type" },
    note: { type: Type.STRING, description: "Short note in the speaker's language, e.g. what was sold or bought" },
  },
  required: ["type", "amount", "quantity", "category", "note"],
};

export async function readKhataEntry(
  sentence: string,
  categories: { sale: readonly string[]; expense: readonly string[] },
): Promise<KhataDraft> {
  const res = await generate("text", {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              "An Indian artisan said this to record one entry in their business ledger (khata).",
              "It may be in Hindi, English or Hinglish. Decide if it is a sale (money in) or an expense (money out).",
              "amount is the TOTAL in rupees: if they give a price per item and a count, multiply.",
              `Sale categories: ${categories.sale.join(", ")}. Expense categories: ${categories.expense.join(", ")}.`,
              "",
              `Sentence: ${sentence}`,
            ].join("\n"),
          },
        ],
      },
    ],
    config: { responseMimeType: "application/json", responseSchema: khataSchema, temperature: 0.1 },
  });
  const p = parseJson<KhataDraft>(res.text);
  const type = p.type === "expense" ? "expense" : "sale";
  const amount = Math.round(Number(p.amount));
  if (!Number.isFinite(amount) || amount <= 0) throw new AiError("I couldn't find an amount. Please say the price too.", 422);
  const allowed = categories[type];
  return {
    type,
    amount,
    category: allowed.includes(p.category ?? "") ? p.category! : "other",
    note: (p.note ?? sentence).slice(0, 200),
    ...(p.quantity && p.quantity > 0 ? { quantity: Math.round(p.quantity) } : {}),
  };
}

// ---------- 5. Yojana Mitra: answer questions about schemes ----------

export async function answerSchemeQuestion(input: {
  question: string;
  language: "hi-IN" | "en-IN";
  profile: string;
  facts: string;
}): Promise<string> {
  const res = await generate("text", {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              "You are Yojana Mitra, a friendly helper who explains Indian government schemes to artisans with little formal education.",
              input.language === "hi-IN"
                ? "Answer in simple Hindi (Devanagari), the way you'd speak to a village artisan."
                : "Answer in simple English, short sentences, no jargon.",
              "Use ONLY the scheme facts below. If the answer isn't in them, say you don't know and point to the official portal.",
              "Keep it under 120 words. Use short steps or bullets when explaining how to apply.",
              "Never ask for or mention money to agents; all registrations here are free. End by reminding them to confirm on the official website.",
              "",
              `About the artisan: ${input.profile}`,
              "",
              "Scheme facts:",
              input.facts,
              "",
              `Question: ${input.question}`,
            ].join("\n"),
          },
        ],
      },
    ],
    config: { temperature: 0.4 },
  });
  const answer = res.text?.trim();
  if (!answer) throw new AiError("The AI returned an empty answer. Please ask again.", 502);
  return answer;
}

// ---------- 6. Instagram caption ----------

export async function writeInstagramCaption(input: {
  name: string;
  description: string;
  story: string;
  artisanName: string;
  region: string;
  craft: string;
  price: number;
  tags: string[];
  language: "en" | "hi" | "both";
}): Promise<string> {
  const lang =
    input.language === "hi"
      ? "Write it in Hindi (Devanagari)."
      : input.language === "both"
        ? "Write it in English first, then a short Hindi (Devanagari) version below."
        : "Write it in English.";
  const res = await generate("text", {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              "Write an Instagram caption for a handmade product by an Indian artisan.",
              lang,
              "Start with a hook line, tell the maker's story in 2-3 short lines, give the price and say 'DM to order'.",
              "Use 2-4 fitting emojis. End with 10-15 relevant hashtags including #handmade #madeinindia #kalasarthi.",
              "Use only the facts below; never invent awards, sizes or delivery promises. Plain text only, no markdown.",
              "",
              `Product: ${input.name}`,
              `Craft: ${input.craft || "n/a"}; region: ${input.region || "n/a"}; artisan: ${input.artisanName || "n/a"}`,
              `Price: ₹${input.price}`,
              `Description: ${input.description}`,
              `Story: ${input.story || "n/a"}`,
              `Tags: ${input.tags.join(", ")}`,
            ].join("\n"),
          },
        ],
      },
    ],
    config: { temperature: 0.9 },
  });
  const caption = res.text?.trim();
  if (!caption) throw new AiError("The AI returned an empty caption. Please try again.", 502);
  return caption.slice(0, 2200);
}

// ---------- 7. Marketing assistant: promotional post drafts ----------

const promoSchema = {
  type: Type.OBJECT,
  properties: {
    drafts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          productId: { type: Type.STRING, description: "id of the product this post is about, from the list" },
          headline: { type: Type.STRING, description: "Short title for the artisan's inbox, max 8 words" },
          caption: { type: Type.STRING, description: "The full Instagram caption" },
          offerPercent: { type: Type.INTEGER, description: "Discount percent mentioned in the caption, or 0 for none" },
        },
        required: ["productId", "headline", "caption", "offerPercent"],
      },
    },
  },
  required: ["drafts"],
};

export type PromoProduct = {
  id: string;
  name: string;
  price: number;
  stock: number;
  craft: string;
  region: string;
  artisanName: string;
  description: string;
  tags: string[];
  /** Why the assistant suggests promoting it, when it isn't the artisan's own request. */
  why?: string;
};

/**
 * Writes Instagram post drafts. With `request`, the artisan described the post they want and the model
 * picks the matching product(s); without it, it writes one post per product using each `why`.
 */
export async function writePromotions(input: {
  products: PromoProduct[];
  request?: string;
  language: "en" | "hi" | "both";
}): Promise<DraftCopy[]> {
  const lang =
    input.language === "hi"
      ? "Write captions in Hindi (Devanagari)."
      : input.language === "both"
        ? "Write each caption in English first, then a short Hindi (Devanagari) version below it."
        : "Write captions in English.";
  const list = input.products
    .map(
      (p) =>
        `- id=${p.id} | ${p.name} | ₹${p.price} | ${p.stock} in stock | ${p.craft || "craft n/a"}, ${p.region || "region n/a"} | by ${p.artisanName || "n/a"} | ${p.description.slice(0, 200)} | tags: ${p.tags.join(", ")}${p.why ? ` | promote because: ${p.why}` : ""}`,
    )
    .join("\n");
  const task = input.request
    ? [
        `The artisan asked for this post (it may be Hindi, English or Hinglish): "${input.request}"`,
        "Pick the product(s) from the list it is about (usually one; at most 3) and write one post per product.",
        "If they mention a sale or discount, use exactly that percent; never invent one they didn't ask for.",
      ].join("\n")
    : "Write one post for each product below, using its 'promote because' reason as the angle. Don't add discounts.";

  const res = await generate("text", {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              "You are the marketing assistant for an Indian artisan who sells handmade products.",
              task,
              lang,
              "Each caption: a hook line, 2-3 short lines about the craft and maker, the price (and offer price if there's a discount),",
              "'DM to order', 2-4 fitting emojis, then 8-12 hashtags including #handmade #madeinindia.",
              "Use only facts from the list. Never invent awards, sizes, delivery promises or deadlines the artisan didn't give.",
              "Plain text, no markdown.",
              "",
              "Products:",
              list,
            ].join("\n"),
          },
        ],
      },
    ],
    config: { responseMimeType: "application/json", responseSchema: promoSchema, temperature: 0.8 },
  });
  const ids = new Set(input.products.map((p) => p.id));
  const drafts = (parseJson<{ drafts: DraftCopy[] }>(res.text).drafts ?? [])
    .filter((d) => d && ids.has(d.productId) && typeof d.caption === "string" && d.caption.trim())
    .slice(0, 3)
    .map((d) => ({
      productId: d.productId,
      headline: (d.headline || "").slice(0, 80),
      caption: d.caption.slice(0, 2200),
      ...(d.offerPercent && d.offerPercent > 0 && d.offerPercent < 90 ? { offerPercent: Math.round(d.offerPercent) } : {}),
    }));
  if (!drafts.length) {
    throw new AiError(
      input.request ? "I couldn't tell which product you mean. Try naming it, like “Diwali sale on my blue pottery vase”." : "The AI didn't write any posts. Please try again.",
      422,
    );
  }
  return drafts;
}
