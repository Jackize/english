/**
 * Mục tiêu thi của người học. Ngày thi là một ngày trên lịch, không có giờ, nên
 * đi qua hệ thống dưới dạng "yyyy-mm-dd" và chỉ đổi sang Date ở UTC khi ghi DB.
 */

export const BAND_OPTIONS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9] as const;

/** Xa hơn mức này gần như chắc chắn là gõ nhầm năm. */
export const MAX_EXAM_DAYS = 365 * 3;

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function formatBand(band: number): string {
  return band.toFixed(1);
}

export function dayKeyToUtc(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function examDateToKey(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null;
}

export function daysBetweenKeys(from: string, to: string): number {
  return Math.round((dayKeyToUtc(to).getTime() - dayKeyToUtc(from).getTime()) / 86_400_000);
}

export function formatDayKey(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return `${day}/${month}/${year}`;
}

export type ExamDateProblem = "invalid" | "past" | "far";

export function checkExamDate(key: string, todayKey: string): ExamDateProblem | null {
  if (!DAY_KEY.test(key)) return "invalid";
  const date = dayKeyToUtc(key);
  // 2027-02-31 bị Date đẩy sang tháng 3, nên so lại với chuỗi gốc.
  if (Number.isNaN(date.getTime()) || examDateToKey(date) !== key) return "invalid";
  const days = daysBetweenKeys(todayKey, key);
  if (days < 0) return "past";
  return days > MAX_EXAM_DAYS ? "far" : null;
}

export function examCountdown(days: number): string {
  if (days === 0) return "Hôm nay là ngày thi";
  return days > 0 ? `Còn ${days} ngày` : "Đã qua ngày thi";
}
