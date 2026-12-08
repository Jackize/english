import type { LevelCode } from "./curriculum";

// ---------------------------------------------------------------------------
// Kiểu dữ liệu dùng chung cho Reading.
// File này an toàn để import từ client component; phần truy vấn Prisma nằm ở
// `src/lib/reading.ts`.
// ---------------------------------------------------------------------------

export type ReadingQuestionKind =
  | "true-false"
  | "true-false-not-given"
  | "mcq"
  | "matching"
  | "short-answer";

/** Slug của bài kiểm tra đầu ra mỗi level, nằm cùng bảng với các unit. */
export const READING_EXIT_TEST_SLUG = "exit-test";

/** Tỉ lệ câu đúng tối thiểu để qua bài kiểm tra đầu ra. */
export const READING_EXIT_TEST_PASS_RATIO = 0.8;

export function isReadingExitTest(unit: { slug: string }): boolean {
  return unit.slug === READING_EXIT_TEST_SLUG;
}

export function readingExitTestPassMark(total: number): number {
  return Math.ceil(total * READING_EXIT_TEST_PASS_RATIO);
}

/** Dòng bắt đầu bằng "## " trong passage là tiêu đề của một bài đọc con. */
export function readingPassageHeading(paragraph: string): string | null {
  return paragraph.startsWith("## ") ? paragraph.slice(3).trim() : null;
}

interface ReadingQuestionBase {
  id: string;
  number: number;
  prompt: string;
  explanation: string;
  evidence?: string;
}

export interface ReadingTrueFalseQuestion extends ReadingQuestionBase {
  kind: "true-false";
  answer: "T" | "F";
}

export interface ReadingChoiceOption {
  id: string;
  label: string;
  text: string;
}

export interface ReadingTrueFalseNotGivenQuestion extends ReadingQuestionBase {
  kind: "true-false-not-given";
  answer: "T" | "F" | "NG";
}

export interface ReadingMcqQuestion extends ReadingQuestionBase {
  kind: "mcq";
  options: ReadingChoiceOption[];
  answer: string;
}

export interface ReadingMatchingItem {
  id: string;
  label: string;
}

export interface ReadingMatchingQuestion extends ReadingQuestionBase {
  kind: "matching";
  left: ReadingMatchingItem[];
  right: ReadingMatchingItem[];
  answer: Record<string, string>;
}

export interface ReadingShortAnswerQuestion extends ReadingQuestionBase {
  kind: "short-answer";
  acceptedAnswers: string[];
  modelAnswer: string;
}

export type ReadingQuestion =
  | ReadingTrueFalseQuestion
  | ReadingTrueFalseNotGivenQuestion
  | ReadingMcqQuestion
  | ReadingMatchingQuestion
  | ReadingShortAnswerQuestion;

export interface ReadingQuestionGroup {
  id: string;
  badge: string;
  label: string;
  instructionVi: string;
  questions: ReadingQuestion[];
}

export interface ReadingVocabularyEntry {
  word: string;
  ipa: string;
  meaningVi: string;
  example: string;
}

export interface ReadingMistake {
  title: string;
  body: string;
}

export interface ReadingUnit {
  level: LevelCode;
  slug: string;
  unitNumber: number;
  unitTotal: number;
  title: string;
  passageTitle: string;
  goal: string;
  description: string;
  lengthWords: number;
  estimatedMinutes: number;
  timeLabel: string;
  questionTypes: string[];
  warmUp: string[];
  passage: string[];
  groups: ReadingQuestionGroup[];
  vocabulary: ReadingVocabularyEntry[];
  skill: {
    title: string;
    intro: string;
    bullets: string[];
  };
  mistakes: ReadingMistake[];
  source: string;
}

/** Dữ liệu tối thiểu cho trang danh sách unit (không kèm bài đọc, câu hỏi). */
export type ReadingUnitSummary = Pick<
  ReadingUnit,
  | "level"
  | "slug"
  | "unitNumber"
  | "title"
  | "description"
  | "lengthWords"
  | "estimatedMinutes"
  | "questionTypes"
> & { questionCount: number };

export function getReadingQuestions(unit: ReadingUnit): ReadingQuestion[] {
  return unit.groups.flatMap((group) => group.questions);
}

export function getReadingQuestionCount(unit: ReadingUnit): number {
  return getReadingQuestions(unit).length;
}
