import { NextResponse } from "next/server";
import { endOfToday } from "@/lib/dates";
import { requireUser, toErrorResponse } from "@/lib/http";
import { getContinueLesson, getOverview } from "@/lib/learning";
import { prisma } from "@/lib/prisma";

/**
 * Snapshot for the browser extension: today's goal, what is due for review
 * and the lesson to continue. `focus` tells the extension what to show next:
 * the daily goal comes first, review only once the goal is met.
 */
export async function GET() {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;
  const userId = guard.value.id;

  try {
    const dueBefore = endOfToday();
    const [overview, next, dueVocab, dueQuestions, user] = await Promise.all([
      getOverview(userId),
      getContinueLesson(userId),
      prisma.vocabReviewItem.count({ where: { userId, dueAt: { lt: dueBefore } } }),
      prisma.reviewItem.count({ where: { userId, resolved: false, dueAt: { lt: dueBefore } } }),
      prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    ]);

    const reviewTotal = dueVocab + dueQuestions;
    const focus =
      !overview.dailyGoal.done && next ? "lesson" : reviewTotal > 0 ? "review" : "done";

    return NextResponse.json({
      user: { name: user?.name ?? user?.email ?? "" },
      streak: overview.streak,
      dailyGoal: overview.dailyGoal,
      review: { dueVocab, dueQuestions, total: reviewTotal },
      nextLesson: next,
      focus,
    });
  } catch (error) {
    return toErrorResponse(error, "Cannot load summary");
  }
}
