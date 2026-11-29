import { NextResponse } from "next/server";
import { NotFoundError } from "@/lib/errors";
import { buildExercises } from "@/lib/flashcard-exercises";
import { requireUser, toErrorResponse } from "@/lib/http";
import { getLessonForLearner } from "@/lib/learning";
import { buildWrittenPrompts } from "@/lib/vocabulary-quiz";

/**
 * Lesson content for the extension overlay. Answers stay on the server: the
 * quiz is checked through /api/lessons/[id]/answer and /quiz like on the site.
 * Vocabulary lessons also get the flashcard mini exercises and the written
 * exam prompts, built with the same helpers the site uses.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;

  const { id } = await params;

  try {
    const lesson = await getLessonForLearner(id, guard.value.id);
    if (!lesson) throw new NotFoundError("Lesson not found");

    const isVocabulary = lesson.track === "vocabulary" && lesson.vocab.length > 0;

    return NextResponse.json({
      ...lesson,
      exercises: isVocabulary ? buildExercises(lesson.vocab) : [],
      writtenPrompts: isVocabulary ? buildWrittenPrompts(lesson.vocab) : [],
    });
  } catch (error) {
    return toErrorResponse(error, "Cannot load lesson");
  }
}
