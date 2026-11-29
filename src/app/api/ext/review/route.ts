import { NextResponse } from "next/server";
import { requireUser, toErrorResponse } from "@/lib/http";
import { getReviewItems } from "@/lib/learning";
import { getVocabularyReview } from "@/lib/vocab-review";

/** A short review round for the extension: due words first, then due questions. */
const ROUND_SIZE = 10;

export async function GET() {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;

  try {
    const [vocab, questions] = await Promise.all([
      getVocabularyReview(guard.value.id),
      getReviewItems(guard.value.id),
    ]);

    const vocabItems = vocab.items.slice(0, ROUND_SIZE);
    const questionItems = questions.slice(0, Math.max(0, ROUND_SIZE - vocabItems.length));

    return NextResponse.json({
      vocab: vocabItems,
      questions: questionItems,
      dueVocab: vocab.stats.dueCount,
      dueQuestions: questions.length,
    });
  } catch (error) {
    return toErrorResponse(error, "Cannot load review");
  }
}
