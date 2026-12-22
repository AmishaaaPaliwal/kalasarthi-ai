import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { aiFailure, jsonError, limited, readJson, text } from "@/lib/api";
import { answerSchemeQuestion } from "@/lib/gemini";
import { describeProfile, parseProfile, schemeFacts } from "@/lib/schemes";

// AI calls can try several models; give them time before the platform cuts them off.
export const maxDuration = 60;

export async function POST(req: Request) {
  const tooMany = limited(req, "yojana", 10);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = await readJson(req);
  const question = text(body?.question, 500).trim();
  if (!question) return jsonError("Please ask a question.", 400);
  const language = body?.language === "en-IN" ? "en-IN" : "hi-IN";

  try {
    const answer = await answerSchemeQuestion({
      question,
      language,
      profile: describeProfile(parseProfile(body?.profile)),
      facts: schemeFacts(),
    });
    return NextResponse.json({ answer });
  } catch (err) {
    return aiFailure(err);
  }
}
