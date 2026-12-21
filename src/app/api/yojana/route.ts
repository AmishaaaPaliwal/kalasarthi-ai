import { NextResponse } from "next/server";
import { aiFailure, jsonError, limited, readJson, text } from "@/lib/api";
import { answerSchemeQuestion } from "@/lib/gemini";
import { describeProfile, parseProfile, schemeFacts } from "@/lib/schemes";

export async function POST(req: Request) {
  const tooMany = limited(req, "yojana", 10);
  if (tooMany) return tooMany;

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
