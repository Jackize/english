import { levelsFromStart, type LevelCode } from "./curriculum";
import { addDays, startOfToday } from "./dates";
import type { LessonCard, LevelOverview, Overview, TopicGroup } from "./learning";

export type DailyTaskKind = "grammar" | "vocabulary";

/** Share of grammar lessons in each day; the rest is vocabulary. */
export const GRAMMAR_SHARE = 0.4;

/** Số bài mỗi ngày người học chọn được khi thiết lập lộ trình. */
export const PACE_OPTIONS = [1, 2, 3, 4, 5] as const;

export interface DailyTask {
  kind: DailyTaskKind;
  lesson: LessonCard;
  topicName: string | null;
}

export interface DailyDay {
  day: number;
  tasks: DailyTask[];
  isToday: boolean;
  /** Calendar date for today and the days ahead; null for days already behind. */
  date: Date | null;
  completed: boolean;
  started: boolean;
  estimatedMinutes: number;
  questionCount: number;
  wordCount: number;
  xp: number;
}

export interface DailyPlan {
  levelId: string;
  levelCode: LevelCode;
  levelName: string;
  levelTagline: string;
  /** Lessons per day, from the learner's daily goal. */
  target: number;
  /** How a full day of `target` lessons splits between the two tracks. */
  split: { grammar: number; vocabulary: number };
  days: DailyDay[];
  totalDays: number;
  completedDays: number;
  percent: number;
  /** Today's lessons, or null once the level is finished and nothing was done today. */
  currentDay: DailyDay | null;
  /** Next unfinished lesson of today, or null when today's lessons are done. */
  nextTask: DailyTask | null;
  /** First unfinished lesson after today, for learners who want to keep going. */
  extraTask: DailyTask | null;
  totalLessons: number;
  completedLessons: number;
  grammarCount: number;
  vocabularyCount: number;
  estimatedMinutes: number;
}

export function splitDailyTarget(target: number) {
  const grammar = Math.round(target * GRAMMAR_SHARE);
  return { grammar, vocabulary: target - grammar };
}

/** Xen kẽ hai danh sách, giữ tỉ lệ `share` cho `grammar` ở mọi đoạn (kiểu Bresenham). */
function interleave(grammar: DailyTask[], vocabulary: DailyTask[], share: number): DailyTask[] {
  const sequence: DailyTask[] = [];
  let g = 0;
  let v = 0;
  while (g < grammar.length || v < vocabulary.length) {
    const wantGrammar = Math.round((sequence.length + 1) * share) > g;
    if ((wantGrammar && g < grammar.length) || v >= vocabulary.length) {
      sequence.push(grammar[g++]);
    } else {
      sequence.push(vocabulary[v++]);
    }
  }
  return sequence;
}

/**
 * Chuỗi bài cố định của cả cấp độ: từng khối `perDay` bài, mỗi khối đúng
 * `splitDailyTarget(perDay)` bài ngữ pháp và từ vựng. Track nào hết bài thì
 * khối lấy thêm từ track còn lại. Mục tiêu 1 bài/ngày thì xen kẽ theo tỉ lệ 40%.
 */
function buildSequence(grammar: DailyTask[], vocabulary: DailyTask[], perDay: number) {
  if (perDay === 1) return interleave(grammar, vocabulary, GRAMMAR_SHARE);

  const split = splitDailyTarget(perDay);
  const sequence: DailyTask[] = [];
  let g = 0;
  let v = 0;
  while (g < grammar.length || v < vocabulary.length) {
    const vocabTake = Math.min(
      vocabulary.length - v,
      perDay - Math.min(split.grammar, grammar.length - g),
    );
    const grammarTake = Math.min(grammar.length - g, perDay - vocabTake);
    sequence.push(
      ...interleave(
        grammar.slice(g, g + grammarTake),
        vocabulary.slice(v, v + vocabTake),
        grammarTake / (grammarTake + vocabTake),
      ),
    );
    g += grammarTake;
    v += vocabTake;
  }
  return sequence;
}

function toDay(day: number, tasks: DailyTask[], date: Date | null, today?: Date): DailyDay {
  return {
    day,
    tasks,
    isToday: Boolean(date && today && date.getTime() === today.getTime()),
    date,
    completed: tasks.length > 0 && tasks.every((task) => task.lesson.completed),
    started: tasks.some((task) => task.lesson.completed || task.lesson.bestScore > 0),
    estimatedMinutes: tasks.reduce((sum, task) => sum + task.lesson.estimatedMinutes, 0),
    questionCount: tasks.reduce((sum, task) => sum + task.lesson.questionCount, 0),
    wordCount: tasks.reduce((sum, task) => sum + task.lesson.wordCount, 0),
    xp: tasks.reduce((sum, task) => sum + task.lesson.xp, 0),
  };
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

/**
 * Chia một cấp độ thành các ngày, mỗi ngày đúng `target` bài (mục tiêu ngày
 * của người học), khoảng 40% ngữ pháp và 60% từ vựng.
 *
 * "Hôm nay" luôn gồm các bài đã xong trong hôm nay cộng các bài tiếp theo cho
 * đủ `target`, giữ đúng tỉ lệ ngữ pháp/từ vựng của một ngày. Học vượt mục tiêu thì các bài đó vẫn thuộc hôm nay, không lấn
 * sang ngày sau. Các ngày trước gom bài đã học từ trước, các ngày sau chia
 * phần bài còn lại.
 */
export function buildDailyPlan(
  level: LevelOverview,
  target: number,
  today: Date = startOfToday(),
): DailyPlan {
  const perDay = Math.max(1, Math.round(target));
  const topicByLessonId = new Map<string, TopicGroup>();
  for (const topic of level.vocabulary.topics) {
    for (const lesson of topic.lessons) topicByLessonId.set(lesson.id, topic);
  }

  const grammarTasks: DailyTask[] = level.grammar.lessons.map((lesson) => ({
    kind: "grammar",
    lesson,
    topicName: null,
  }));
  const vocabularyTasks: DailyTask[] = level.vocabulary.lessons.map((lesson) => ({
    kind: "vocabulary",
    lesson,
    topicName: topicByLessonId.get(lesson.id)?.name ?? null,
  }));
  const split = splitDailyTarget(perDay);
  const byState = (tasks: DailyTask[]) => ({
    earlier: tasks.filter((task) => task.lesson.completed && !task.lesson.completedToday),
    today: tasks.filter((task) => task.lesson.completedToday),
    remaining: tasks.filter((task) => !task.lesson.completed),
  });
  const g = byState(grammarTasks);
  const v = byState(vocabularyTasks);

  // Hôm nay: bài đã xong hôm nay, rồi bù cho đủ `perDay` theo đúng tỉ lệ của
  // ngày, trừ đi phần mỗi track đã học hôm nay. Track nào hết bài thì lấy track kia.
  const doneToday = [...g.today, ...v.today];
  const open = Math.max(0, perDay - doneToday.length);
  const grammarQuota =
    perDay === 1
      ? Number(Math.round((g.earlier.length + v.earlier.length + 1) * GRAMMAR_SHARE) > g.earlier.length)
      : Math.max(0, split.grammar - g.today.length);
  const vocabTake = Math.min(v.remaining.length, open - Math.min(grammarQuota, g.remaining.length, open));
  const grammarTake = Math.min(g.remaining.length, open - vocabTake);
  const newToday = interleave(
    g.remaining.slice(0, grammarTake),
    v.remaining.slice(0, vocabTake),
    grammarTake + vocabTake > 0 ? grammarTake / (grammarTake + vocabTake) : 0,
  );
  const todayTasks = [...interleave(g.today, v.today, GRAMMAR_SHARE), ...newToday];

  // Ngày trước gom bài đã học từ trước; ngày sau chia phần còn lại, đều theo tỉ lệ.
  const earlier = buildSequence(g.earlier, v.earlier, perDay);
  const later = buildSequence(g.remaining.slice(grammarTake), v.remaining.slice(vocabTake), perDay);

  const days: DailyDay[] = [];
  for (const tasks of chunk(earlier, perDay)) days.push(toDay(days.length + 1, tasks, null));
  const currentDay = todayTasks.length > 0 ? toDay(days.length + 1, todayTasks, today, today) : null;
  if (currentDay) days.push(currentDay);
  const firstLater = currentDay ? 1 : 0;
  chunk(later, perDay).forEach((tasks, index) =>
    days.push(toDay(days.length + 1, tasks, addDays(today, firstLater + index))),
  );

  const totalLessons = grammarTasks.length + vocabularyTasks.length;
  const completedDays = days.filter((day) => day.completed).length;
  const completedLessons = earlier.length + doneToday.length;

  return {
    levelId: level.id,
    levelCode: level.code,
    levelName: level.name,
    levelTagline: level.tagline,
    target: perDay,
    split,
    days,
    totalDays: days.length,
    completedDays,
    percent: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
    currentDay,
    nextTask: currentDay?.tasks.find((task) => !task.lesson.completed) ?? null,
    extraTask: later[0] ?? null,
    totalLessons,
    completedLessons,
    grammarCount: grammarTasks.length,
    vocabularyCount: vocabularyTasks.length,
    estimatedMinutes: days.reduce((sum, day) => sum + day.estimatedMinutes, 0),
  };
}

/**
 * Lấy kế hoạch của cấp độ được chọn. Nếu không truyền cấp độ, dùng cấp độ
 * đầu tiên còn bài chưa hoàn thành, tính từ cấp độ bắt đầu của người học.
 */
export function getDailyPlan(
  overview: Overview,
  levelCode?: LevelCode | null,
): DailyPlan | null {
  const target = overview.dailyGoal.targetLessons;
  if (levelCode) {
    const selected = overview.levels.find((level) => level.code === levelCode);
    if (selected) return buildDailyPlan(selected, target);
  }

  const levels = levelsFromStart(overview.levels, overview.onboarding.startLevel).filter(
    (level) => level.total > 0,
  );
  if (levels.length === 0) return null;

  const level = levels.find((row) => row.completed < row.total) ?? levels[levels.length - 1];
  return buildDailyPlan(level, target);
}
