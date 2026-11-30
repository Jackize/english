import { NextResponse } from "next/server";
import { getDailyPlan, type DailyPlan, type DailyTaskKind } from "@/lib/daily-plan";
import { endOfToday } from "@/lib/dates";
import { requireUser, toErrorResponse } from "@/lib/http";
import { getOverview } from "@/lib/learning";
import { prisma } from "@/lib/prisma";

/**
 * First unfinished lesson of one track in the daily plan. The plan pairs one
 * grammar lesson with one vocabulary lesson per day (same plan as the home
 * page), so each track advances on its own instead of grammar always coming
 * first.
 */
function nextInTrack(plan: DailyPlan | null, kind: DailyTaskKind) {
  if (!plan) return null;
  for (const day of plan.days) {
    const task = day.tasks.find((row) => row.kind === kind && !row.lesson.completed);
    if (task) {
      return {
        id: task.lesson.id,
        title: task.lesson.title,
        track: task.kind,
        levelCode: plan.levelCode,
        levelName: plan.levelName,
        topicName: task.topicName,
        day: day.day,
        estimatedMinutes: task.lesson.estimatedMinutes,
      };
    }
  }
  return null;
}

/**
 * Snapshot for the browser extension: today's goal, what is due for review
 * and the next lesson of each track. `focus` tells the extension what to show
 * next: the daily goal comes first, review only once the goal is met.
 */
export async function GET() {
  const guard = await requireUser();
  if (!guard.ok) return guard.response;
  const userId = guard.value.id;

  try {
    const dueBefore = endOfToday();
    const [overview, dueVocab, dueQuestions, user] = await Promise.all([
      getOverview(userId),
      prisma.vocabReviewItem.count({ where: { userId, dueAt: { lt: dueBefore } } }),
      prisma.reviewItem.count({ where: { userId, resolved: false, dueAt: { lt: dueBefore } } }),
      prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    ]);

    const plan = getDailyPlan(overview);
    const nextLessons = {
      grammar: nextInTrack(plan, "grammar"),
      vocabulary: nextInTrack(plan, "vocabulary"),
    };
    // Same order as the plan: the unfinished task of the current day.
    const nextLesson =
      (plan?.nextTask && nextLessons[plan.nextTask.kind]) ??
      nextLessons.grammar ??
      nextLessons.vocabulary;

    const reviewTotal = dueVocab + dueQuestions;
    const focus =
      !overview.dailyGoal.done && nextLesson ? "lesson" : reviewTotal > 0 ? "review" : "done";

    return NextResponse.json({
      user: { name: user?.name ?? user?.email ?? "" },
      streak: overview.streak,
      dailyGoal: overview.dailyGoal,
      review: { dueVocab, dueQuestions, total: reviewTotal },
      nextLesson,
      nextLessons,
      focus,
    });
  } catch (error) {
    return toErrorResponse(error, "Cannot load summary");
  }
}
