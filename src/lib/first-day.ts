import { LEVEL_META, type LevelCode } from "./curriculum";
import { getDailyPlan, PACE_OPTIONS } from "./daily-plan";
import { getDailySkillUnits, pickDailySkill } from "./daily-skill";
import type { Overview } from "./learning";

export interface FirstDayTask {
  id: string;
  title: string;
  kind: "grammar" | "vocabulary";
  detail: string;
  minutes: number;
  completed: boolean;
}

export interface FirstDayPlan {
  /** Cấp độ thật sự được giao bài; cao hơn cấp độ bắt đầu nếu cấp độ đó đã học xong. */
  levelCode: LevelCode;
  tasks: FirstDayTask[];
  minutes: number;
  nextLessonId: string | null;
  skill: { kind: "reading" | "writing"; title: string; minutes: number | null } | null;
}

export interface StartLevelOption {
  code: LevelCode;
  name: string;
  lessons: number;
  remaining: number;
  vocabularyLessons: number;
  readingUnits: number;
  writingUnits: number;
  /** Kế hoạch hôm nay theo số bài mỗi ngày; null khi không còn bài nào để giao. */
  plans: Record<number, FirstDayPlan | null>;
}

/**
 * Kế hoạch hôm nay cho từng cặp (cấp độ bắt đầu, số bài mỗi ngày). Dùng đúng
 * `getDailyPlan` của trang chủ, nên thứ người học xem trước chính là thứ họ nhận.
 */
export async function getStartLevelOptions(overview: Overview): Promise<StartLevelOption[]> {
  const skillUnits = await Promise.all(
    overview.levels.map((level) => getDailySkillUnits(level.code)),
  );
  const unitsByLevel = new Map(
    overview.levels.map((level, index) => [level.code, skillUnits[index]]),
  );

  return overview.levels.map((level) => {
    const plans: StartLevelOption["plans"] = {};
    for (const pace of PACE_OPTIONS) {
      const plan = getDailyPlan({
        ...overview,
        dailyGoal: { ...overview.dailyGoal, targetLessons: pace },
        onboarding: { ...overview.onboarding, startLevel: level.code },
      });
      const day = plan?.currentDay;
      if (!plan || !day) {
        plans[pace] = null;
        continue;
      }
      const units = unitsByLevel.get(plan.levelCode);
      const skill = units ? pickDailySkill(units, day.day) : null;
      plans[pace] = {
        levelCode: plan.levelCode,
        minutes: day.estimatedMinutes,
        nextLessonId: plan.nextTask?.lesson.id ?? null,
        tasks: day.tasks.map(({ kind, lesson, topicName }) => ({
          id: lesson.id,
          title: lesson.title,
          kind,
          minutes: lesson.estimatedMinutes,
          completed: lesson.completed,
          detail: [
            topicName,
            kind === "vocabulary" ? `${lesson.wordCount} từ` : null,
            `${lesson.questionCount} câu`,
            `${lesson.estimatedMinutes} phút`,
          ]
            .filter(Boolean)
            .join(" · "),
        })),
        skill: skill
          ? { kind: skill.kind, title: skill.title, minutes: skill.estimatedMinutes }
          : null,
      };
    }

    const units = unitsByLevel.get(level.code);
    return {
      code: level.code,
      name: LEVEL_META[level.code].name,
      lessons: level.total,
      remaining: level.total - level.completed,
      vocabularyLessons: level.vocabulary.total,
      readingUnits: units?.reading.length ?? 0,
      writingUnits: units?.writing.length ?? 0,
      plans,
    };
  });
}
