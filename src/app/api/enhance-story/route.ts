import { NextResponse } from "next/server";
import { AI_UNAVAILABLE, jsonError, limited, readJson, text } from "@/lib/api";
import { enhanceStory } from "@/lib/gemini";

export async function POST(req: Request) {
  const tooMany = limited(req, "enhance-story", 10);
  if (tooMany) return tooMany;

  const body = await readJson(req);
  const story = text(body?.story, 5000).trim();
  if (!story) return jsonError("Please record or type your story first.", 400);

  try {
    return NextResponse.json(await enhanceStory(story, text(body?.craft, 80)));
  } catch (err) {
    console.error("enhance-story failed", err);
    return jsonError(AI_UNAVAILABLE, 502);
  }
}
