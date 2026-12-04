import type { LevelCode } from "./curriculum";
import { getReadingUnitSummaries } from "./reading";
import { getWritingUnits } from "./writing";

export type DailySkillKind = "reading" | "writing";

export interface DailySkill {
  kind: DailySkillKind;
  levelCode: LevelCode;
  title: string;
  description: string;
  href: string;
  estimatedMinutes: number | null;
}

/** "25–30 phút" -> 25. Writing units store time as free text. */
function firstNumber(text: string): number | null {
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : null;
}

/** Curriculum text keeps markdown emphasis (`*was/were*`); the plan shows plain text. */
function plainText(text: string): string {
  return text.replace(/[*_`]+/g, "").trim();
}

async function unitsFor(kind: DailySkillKind, levelCode: LevelCode): Promise<DailySkill[]> {
  if (kind === "reading") {
    const units = await getReadingUnitSummaries();
    return units
      .filter((unit) => unit.level === levelCode)
      .map((unit) => ({
        kind,
        levelCode,
        title: unit.title,
        description: plainText(unit.description),
        href: `/reading/${unit.level.toLowerCase()}/${unit.slug}`,
        estimatedMinutes: unit.estimatedMinutes,
      }));
  }

  const units = await getWritingUnits(levelCode);
  return units.map((unit) => ({
    kind,
    levelCode,
    title: unit.title,
    description: plainText(unit.goal),
    href: `/writing/${unit.level.toLowerCase()}/${unit.slug}`,
    estimatedMinutes: firstNumber(unit.minutes),
  }));
}

/**
 * Bài kỹ năng IELTS của một ngày trong kế hoạch: ngày lẻ Reading, ngày chẵn
 * Writing, mỗi kỹ năng lần lượt đi qua các unit của cấp độ. Xoay theo số ngày
 * của kế hoạch (không theo lịch), nên bỏ học một hôm thì hôm sau vẫn là bài đó.
 * Không lưu tiến độ. Cấp độ chưa có unit của kỹ năng đó thì dùng kỹ năng còn lại.
 */
export function pickDailySkill(units: DailySkillUnits, planDay: number): DailySkill | null {
  const index = Math.max(0, planDay - 1);
  const preferred: DailySkillKind = index % 2 === 0 ? "reading" : "writing";
  const fallback: DailySkillKind = preferred === "reading" ? "writing" : "reading";

  for (const kind of [preferred, fallback]) {
    const list = units[kind];
    if (list.length > 0) return list[Math.floor(index / 2) % list.length];
  }
  return null;
}

export type DailySkillUnits = Record<DailySkillKind, DailySkill[]>;

export async function getDailySkillUnits(levelCode: LevelCode): Promise<DailySkillUnits> {
  const [reading, writing] = await Promise.all([
    unitsFor("reading", levelCode),
    unitsFor("writing", levelCode),
  ]);
  return { reading, writing };
}
