import "server-only";
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { CATEGORIES, type Category, type EnhancedStory, type GeneratedCopy } from "./types";

const TEXT_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

let client: GoogleGenAI | null = null;
function gemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");
  client ??= new GoogleGenAI({ apiKey });
  return client;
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
  const res = await gemini().models.generateContent({
    model: IMAGE_MODEL,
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
  if (!part?.inlineData?.data) throw new Error("The image model returned no image.");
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
  const res = await gemini().models.generateContent({
    model: TEXT_MODEL,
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

  const parsed = JSON.parse(res.text ?? "{}") as Partial<EnhancedStory>;
  if (!parsed.story) throw new Error("The model returned no story.");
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

  const res = await gemini().models.generateContent({
    model: TEXT_MODEL,
    contents: [{ role: "user", parts: [{ inlineData: input.image }, { text: prompt }] }],
    config: { responseMimeType: "application/json", responseSchema: copySchema, temperature: 0.7 },
  });

  const parsed = JSON.parse(res.text ?? "{}") as Partial<GeneratedCopy>;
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
