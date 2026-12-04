import { cache } from "react";
import { addDays, endOfToday, startOfToday } from "./dates";
import { NotFoundError } from "./errors";
import { prisma, type Db } from "./prisma";
import { touchStreak } from "./streak";
import type { WrittenDirection } from "./vocabulary-quiz";

/**
 * Leitner 5 hộp cho từ vựng.
 * - Mức 1: nhận biết có chủ đích — ôn mỗi ngày.
 * - Mức 2: tiếp nhận có hiểu — ôn mỗi 2 ngày.
 * - Mức 3: nhớ — ôn mỗi 4 ngày.
 * - Mức 4: vốn từ chủ động — ôn mỗi 7 ngày.
 * - Mức 5: phản xạ có tiềm thức — ôn mỗi 14 ngày.
 * Trả lời đúng thì lên mức; sai ở bất kỳ mức nào thì quay về mức 1.
 */
export const VOCAB_REVIEW_INTERVALS = [1, 2, 4, 7, 14] as const;

/** Words the daily plan asks the learner to review each day. */
export const VOCAB_DAILY_REVIEW_TARGET = 30;
/** Rough time for the daily review, at about 6 words a minute. */
export const VOCAB_DAILY_REVIEW_MINUTES = Math.ceil(VOCAB_DAILY_REVIEW_TARGET / 6);

export const VOCAB_REVIEW_LEVELS = [
  {
    level: 1,
    name: "Nhận biết có chủ đích",
    shortName: "Nhận biết",
    intervalDays: 1,
    description: "Vừa gặp từ, cần nhìn thấy thường xuyên để nhận ra.",
  },
  {
    level: 2,
    name: "Tiếp nhận có hiểu",
    shortName: "Tiếp nhận",
    intervalDays: 2,
    description: "Đã hiểu nghĩa khi gặp từ trong ngữ cảnh.",
  },
  {
    level: 3,
    name: "Nhớ",
    shortName: "Ghi nhớ",
    intervalDays: 4,
    description: "Có thể nhớ lại nghĩa hoặc từ mà không cần gợi ý.",
  },
  {
    level: 4,
    name: "Vốn từ chủ động",
    shortName: "Chủ động",
    intervalDays: 7,
    description: "Chủ động dùng được từ khi nói và viết.",
  },
  {
    level: 5,
    name: "Phản xạ có tiềm thức",
    shortName: "Phản xạ",
    intervalDays: 14,
    description: "Nhớ gần như tự động, chỉ cần ôn duy trì.",
  },
] as const;

export type VocabReviewLevel = 1 | 2 | 3 | 4 | 5;

export interface VocabReviewStats {
  total: number;
  dueCount: number;
  counts: Record<VocabReviewLevel, number>;
  lowestLevel: VocabReviewLevel | null;
  suggestedIntervalDays: number | null;
  nextDueAt: string | null;
}

export function clampLevel(value: number): VocabReviewLevel {
  if (value <= 1) return 1;
  if (value >= 5) return 5;
  return Math.round(value) as VocabReviewLevel;
}

export function vocabLevelMeta(level: number) {
  return VOCAB_REVIEW_LEVELS[clampLevel(level) - 1];
}

/**
 * Luôn ôn theo chiều Việt → Anh: hiển thị nghĩa tiếng Việt, người học gõ từ
 * tiếng Anh để chủ động tái tạo và ghi nhớ.
 */
export function directionForLevel(): WrittenDirection {
  return "vi-en";
}

/** Chuẩn hoá câu trả lời: bỏ dấu tiếng Việt, dấu câu, khoảng trắng thừa. */
export function normalizeVocabularyAnswer(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function meaningAlternatives(meaningVi: string) {
  const parts = new Set<string>([meaningVi]);
  for (const part of meaningVi.split(/\s*(?:;|\/|,|\bhoặc\b)\s*/i)) {
    if (part.trim()) parts.add(part.trim());
  }
  return [...parts];
}

export function isVocabularyAnswerCorrect({
  direction,
  answer,
  word,
  meaningVi,
  alternatives = [],
}: {
  direction: WrittenDirection;
  answer: string;
  word: string;
  meaningVi: string;
  alternatives?: string[];
}) {
  const normalized = normalizeVocabularyAnswer(answer);
  if (!normalized) return false;

  const expected =
    direction === "vi-en" ? [word, ...alternatives] : meaningAlternatives(meaningVi);

  return expected.some((candidate) => normalizeVocabularyAnswer(candidate) === normalized);
}

export function vocabularyAnswerExplanation({
  word,
  ipa,
  meaningVi,
  example,
}: {
  word: string;
  ipa?: string | null;
  meaningVi: string;
  example?: string | null;
}) {
  return `${word}${ipa ? ` ${ipa}` : ""} — ${meaningVi}.${example ? ` Ví dụ: ${example}` : ""}`;
}

/** Đếm số từ theo từng mức Leitner (dùng chung cho trang ôn tập và trang chủ). */
export function countByLevel(rows: { level: number; _count: { _all: number } }[]) {
  const counts: Record<VocabReviewLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  for (const row of rows) {
    counts[clampLevel(row.level)] += row._count._all;
    total += row._count._all;
  }
  return { counts, total };
}

/**
 * Đưa toàn bộ từ của một bài từ vựng vào mức 1.
 * createMany + skipDuplicates đảm bảo gọi lại nhiều lần không reset mức của
 * những từ đã có lịch sử ôn.
 */
export async function registerVocabularyForLesson(
  userId: string,
  lessonId: string,
  // Truyền sẵn khi caller đã có dữ liệu bài học, để khỏi query lại.
  preloaded?: { track: string; vocab: { id: string }[] },
  db: Db = prisma,
) {
  const lesson =
    preloaded ??
    (await db.lesson.findUnique({
      where: { id: lessonId },
      select: {
        track: true,
        vocab: { select: { id: true } },
      },
    }));

  if (!lesson || lesson.track !== "vocabulary" || lesson.vocab.length === 0) {
    return 0;
  }

  const now = new Date();
  const result = await db.vocabReviewItem.createMany({
    data: lesson.vocab.map((entry) => ({
      userId,
      vocabId: entry.id,
      level: 1,
      dueAt: now,
    })),
    skipDuplicates: true,
  });

  return result.count;
}

/**
 * Từ viết sai trong bài kiểm tra thật quay về mức 1 và đến hạn ôn ngay.
 * Cập nhật mục đã có rồi tạo mục còn thiếu: 2 câu lệnh thay vì 1 upsert/từ.
 */
export async function resetVocabularyToLevelOne(db: Db, userId: string, vocabIds: string[]) {
  if (vocabIds.length === 0) return;
  const now = new Date();

  await db.vocabReviewItem.updateMany({
    where: { userId, vocabId: { in: vocabIds } },
    data: {
      level: 1,
      correctStreak: 0,
      wrongCount: { increment: 1 },
      lastReviewedAt: now,
      dueAt: now,
    },
  });
  await db.vocabReviewItem.createMany({
    data: vocabIds.map((vocabId) => ({
      userId,
      vocabId,
      level: 1,
      wrongCount: 1,
      lastReviewedAt: now,
      dueAt: now,
    })),
    skipDuplicates: true,
  });
}

/**
 * Danh sách toàn bộ từ người dùng đã học. Một từ được tính là "đã học" khi nó
 * đã được đưa vào lịch ôn (sau khi hoàn thành lý thuyết hoặc làm bài kiểm tra
 * từ vựng của bài tương ứng).
 */
export async function getLearnedVocabulary(userId: string) {
  const rows = await prisma.vocabReviewItem.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: {
      vocab: {
        select: {
          id: true,
          word: true,
          ipa: true,
          wordForm: true,
          meaningVi: true,
          meaningEn: true,
          example: true,
          lesson: {
            select: {
              id: true,
              title: true,
              level: { select: { code: true, name: true } },
              topic: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  return rows.map((row) => {
    const level = clampLevel(row.level);
    const meta = VOCAB_REVIEW_LEVELS[level - 1];

    return {
      id: row.id,
      vocabId: row.vocab.id,
      word: row.vocab.word,
      ipa: row.vocab.ipa,
      wordForm: row.vocab.wordForm,
      meaningVi: row.vocab.meaningVi,
      meaningEn: row.vocab.meaningEn,
      example: row.vocab.example,
      level,
      levelName: meta.name,
      levelShortName: meta.shortName,
      correctStreak: row.correctStreak,
      wrongCount: row.wrongCount,
      lastReviewedAt: row.lastReviewedAt?.toISOString() ?? null,
      dueAt: row.dueAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
      lesson: {
        id: row.vocab.lesson.id,
        title: row.vocab.lesson.title,
        levelCode: row.vocab.lesson.level.code,
        levelName: row.vocab.lesson.level.name,
        topicName: row.vocab.lesson.topic?.name ?? null,
      },
    };
  });
}

export async function getLearnedVocabularyCount(userId: string) {
  return prisma.vocabReviewItem.count({ where: { userId } });
}

export async function getVocabularyReview(userId: string) {
  const dueEnd = endOfToday();

  const [dueItems, grouped, dueCount, aggregate] = await Promise.all([
    prisma.vocabReviewItem.findMany({
      where: { userId, dueAt: { lt: dueEnd } },
      orderBy: [{ dueAt: "asc" }, { level: "asc" }],
      take: 40,
      include: {
        vocab: {
          select: {
            id: true,
            word: true,
            ipa: true,
            wordForm: true,
            meaningVi: true,
            lesson: {
              select: {
                id: true,
                title: true,
                level: { select: { code: true } },
              },
            },
          },
        },
      },
    }),
    prisma.vocabReviewItem.groupBy({
      by: ["level"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.vocabReviewItem.count({
      where: { userId, dueAt: { lt: dueEnd } },
    }),
    prisma.vocabReviewItem.aggregate({
      where: { userId },
      _min: { dueAt: true },
    }),
  ]);

  const { counts, total } = countByLevel(grouped);

  const lowestLevel =
    (VOCAB_REVIEW_LEVELS.find((row) => counts[row.level] > 0)?.level as
      | VocabReviewLevel
      | undefined) ?? null;

  const nextDueAt =
    dueCount > 0 ? new Date().toISOString() : (aggregate._min.dueAt?.toISOString() ?? null);

  const items = dueItems.map((item) => {
    const level = clampLevel(item.level);
    const direction = directionForLevel();
    const meta = VOCAB_REVIEW_LEVELS[level - 1];

    return {
      id: item.id,
      vocabId: item.vocab.id,
      level,
      levelName: meta.name,
      levelShortName: meta.shortName,
      intervalDays: meta.intervalDays,
      direction,
      prompt: direction === "en-vi" ? item.vocab.word : item.vocab.meaningVi,
      ipa: direction === "en-vi" ? item.vocab.ipa : null,
      wordForm: direction === "en-vi" ? item.vocab.wordForm : null,
      wrongCount: item.wrongCount,
      correctStreak: item.correctStreak,
      dueAt: item.dueAt.toISOString(),
      lesson: {
        id: item.vocab.lesson.id,
        title: item.vocab.lesson.title,
        levelCode: item.vocab.lesson.level.code,
      },
    };
  });

  return {
    items,
    stats: {
      total,
      dueCount,
      counts,
      lowestLevel,
      suggestedIntervalDays: lowestLevel
        ? VOCAB_REVIEW_INTERVALS[lowestLevel - 1]
        : null,
      nextDueAt,
    } satisfies VocabReviewStats,
    levels: VOCAB_REVIEW_LEVELS,
  };
}

export async function answerVocabularyReview(
  userId: string,
  reviewItemId: string,
  answer: string,
) {
  const item = await prisma.vocabReviewItem.findFirst({
    where: { id: reviewItemId, userId },
    include: {
      vocab: {
        select: {
          id: true,
          lessonId: true,
          word: true,
          ipa: true,
          meaningVi: true,
          example: true,
        },
      },
    },
  });

  if (!item) throw new NotFoundError("Vocabulary review item not found");

  const previousLevel = clampLevel(item.level);
  const direction = directionForLevel();
  const alternatives =
    direction === "vi-en"
      ? (
          await prisma.vocabEntry.findMany({
            where: {
              lessonId: item.vocab.lessonId,
              meaningVi: item.vocab.meaningVi,
              NOT: { id: item.vocab.id },
            },
            select: { word: true },
          })
        ).map((row) => row.word)
      : [];
  const correct = isVocabularyAnswerCorrect({
    direction,
    answer,
    word: item.vocab.word,
    meaningVi: item.vocab.meaningVi,
    alternatives,
  });

  const now = new Date();
  const level = correct
    ? (Math.min(5, previousLevel + 1) as VocabReviewLevel)
    : (1 as VocabReviewLevel);
  const intervalDays = correct ? VOCAB_REVIEW_INTERVALS[level - 1] : 0;
  const dueAt = correct ? addDays(now, intervalDays) : now;
  const meta = VOCAB_REVIEW_LEVELS[level - 1];

  await Promise.all([
    prisma.vocabReviewItem.update({
      where: { id: item.id },
      data: {
        level,
        correctStreak: correct ? { increment: 1 } : 0,
        wrongCount: correct ? undefined : { increment: 1 },
        lastReviewedAt: now,
        dueAt,
      },
    }),
    correct ? touchStreak(userId) : null,
  ]);

  return {
    correct,
    direction,
    prompt: direction === "en-vi" ? item.vocab.word : item.vocab.meaningVi,
    expectedAnswer: direction === "vi-en" ? item.vocab.word : item.vocab.meaningVi,
    explanation: vocabularyAnswerExplanation(item.vocab),
    previousLevel,
    level,
    levelName: meta.name,
    intervalDays,
    dueAt: dueAt.toISOString(),
  };
}

export interface VocabReviewToday {
  target: number;
  /** Distinct words reviewed since the start of today. */
  reviewed: number;
  /** Words due by the end of today (includes words answered wrong today). */
  due: number;
  /** Every word the learner has met, so the plan can tell "nothing to review yet". */
  learned: number;
}

/** Tiến độ ôn từ của hôm nay cho kế hoạch ngày: mục tiêu 30 từ. */
export const getVocabReviewToday = cache(async (userId: string): Promise<VocabReviewToday> => {
  const [reviewed, due, learned] = await Promise.all([
    prisma.vocabReviewItem.count({ where: { userId, lastReviewedAt: { gte: startOfToday() } } }),
    prisma.vocabReviewItem.count({ where: { userId, dueAt: { lt: endOfToday() } } }),
    prisma.vocabReviewItem.count({ where: { userId } }),
  ]);
  return { target: VOCAB_DAILY_REVIEW_TARGET, reviewed, due, learned };
});
