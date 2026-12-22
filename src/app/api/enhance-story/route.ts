import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { aiFailure, jsonError, limited, readJson, text } from "@/lib/api";
import { enhanceStory } from "@/lib/gemini";

// AI calls can try several models; give them time before the platform cuts them off.
export const maxDuration = 60;

export async function POST(req: Request) {
  const tooMany = limited(req, "enhance-story", 10);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = await readJson(req);
  const story = text(body?.story, 5000).trim();
  if (!story) return jsonError("Please record or type your story first.", 400);

  try {
    return NextResponse.json(await enhanceStory(story, text(body?.craft, 80)));
  } catch (err) {
    return aiFailure(err);
  }
}
