import "server-only";
import { GoogleGenAI, Type } from "@google/genai";
import { CATEGORIES, type Category, type GeneratedCopy } from "./types";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

let client: GoogleGenAI | null = null;
function gemini(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

const schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: "Short product title, max 8 words" },
    category: { type: Type.STRING, enum: [...CATEGORIES], description: "Best matching category" },
    description: { type: Type.STRING, description: "2-3 sentence buyer-facing description in English" },
    story: { type: Type.STRING, description: "2-3 sentences on the craft tradition and the maker" },
    descriptionHi: { type: Type.STRING, description: "The description translated into natural Hindi" },
    tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-6 short lowercase tags" },
  },
  required: ["name", "category", "description", "story", "descriptionHi", "tags"],
};

export type DescribeInput = {
  imageBase64: string;
  mimeType: string;
  notes: string;
  craft: string;
  region: string;
  artisanName: string;
};

export async function writeProductCopy(input: DescribeInput): Promise<GeneratedCopy> {
  const prompt = [
    "You help Indian artisans sell handmade products online.",
    "Look at the product photo and write listing copy for it.",
    "Be warm and specific, but never invent facts such as materials, dimensions or awards that are not visible or given.",
    "The artisan's notes may be in Hindi, English or a mix; use them as facts.",
    "",
    `Craft: ${input.craft || "unknown"}`,
    `Region: ${input.region || "unknown"}`,
    `Artisan: ${input.artisanName || "unknown"}`,
    `Artisan's notes: ${input.notes || "none"}`,
  ].join("\n");

  const res = await gemini().models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [{ inlineData: { mimeType: input.mimeType, data: input.imageBase64 } }, { text: prompt }],
      },
    ],
    config: { responseMimeType: "application/json", responseSchema: schema, temperature: 0.7 },
  });

  const parsed = JSON.parse(res.text ?? "{}") as Partial<GeneratedCopy>;
  return {
    name: parsed.name ?? "",
    category: CATEGORIES.includes(parsed.category as Category) ? (parsed.category as Category) : "handicrafts",
    description: parsed.description ?? "",
    story: parsed.story ?? "",
    descriptionHi: parsed.descriptionHi ?? "",
    tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 6) : [],
  };
}
