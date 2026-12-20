"use client";

import type { ReactNode, Ref } from "react";
import { levelSortValue, levelsFromStart, type LevelCode } from "@/lib/curriculum";
import { examCountdown, formatBand } from "@/lib/exam";
import { PACE_OPTIONS } from "@/lib/daily-plan";
import type { FirstDayPlan, StartLevelOption } from "@/lib/first-day";
import { OptionRadio, StepActions, StepHeading, textButton } from "./StepParts";

/** Dưới mức này thì cấp độ hết bài sau vài ngày, nên phải nói trước. */
const THIN_LEVEL_LESSONS = 20;

const SKILL_NAME = { reading: "Đọc hiểu", writing: "Viết" } as const;

export function FirstDayStep({
  headingRef,
  levels,
  level,
  onLevelChange,
  pace,
  onPaceChange,
  suggestion,
  goal,
  returning,
  saving,
  failed,
  onSave,
  onBack,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  levels: StartLevelOption[];
  level: LevelCode;
  onLevelChange: (level: LevelCode) => void;
  pace: number;
  onPaceChange: (pace: number) => void;
  suggestion: ReactNode;
  goal: { band: number | null; daysToExam: number | null };
  returning: boolean;
  saving: boolean;
  failed: boolean;
  onSave: () => void;
  onBack: () => void;
}) {
  const option = levels.find((row) => row.code === level);
  const plan = option?.plans[pace] ?? null;
  const goalText = [
    goal.band !== null ? `Mục tiêu band ${formatBand(goal.band)}` : null,
    goal.daysToExam !== null ? examCountdown(goal.daysToExam).toLowerCase() : null,
  ].filter(Boolean);

  return (
    <div>
      <StepHeading
        ref={headingRef}
        title={returning ? "Kế hoạch hôm nay của bạn" : "Ngày đầu tiên của bạn"}
      >
        {suggestion}
      </StepHeading>

      {/* Flex trên điện thoại để thanh hành động dính được đáy; lưới từ lg thì nút nằm ngay dưới danh sách bài. */}
      <div className="mt-6 flex flex-col gap-7 lg:grid lg:grid-cols-[1.25fr_1fr] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-7">
        <DayCard plan={plan} startLevel={level} goalText={goalText.join(", ")} />

        <div className="grid gap-7 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <fieldset>
            <legend className="text-base font-bold text-ink">Bắt đầu từ cấp độ</legend>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {levels.map((row) => (
                <OptionRadio
                  key={row.code}
                  name="start-level"
                  checked={level === row.code}
                  onSelect={() => onLevelChange(row.code)}
                >
                  <span className="text-base font-bold">{row.code}</span>
                  <span
                    className={`text-xs font-medium ${level === row.code ? "text-white/90" : "text-muted"}`}
                  >
                    {row.lessons} bài
                  </span>
                </OptionRadio>
              ))}
            </div>
            <ThinLevelNote levels={levels} level={level} pace={pace} onLevelChange={onLevelChange} />
          </fieldset>

          <fieldset>
            <legend className="text-base font-bold text-ink">Số bài mỗi ngày</legend>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {PACE_OPTIONS.map((value) => (
                <OptionRadio
                  key={value}
                  name="pace"
                  checked={pace === value}
                  onSelect={() => onPaceChange(value)}
                >
                  <span>
                    {value}
                    <span className="sr-only"> bài</span>
                  </span>
                </OptionRadio>
              ))}
            </div>
            <p className="mt-2.5 text-sm text-muted">
              {plan ? `Khoảng ${plan.minutes} phút bài mới mỗi ngày. ` : ""}Đổi lại được trong Cài
              đặt.
            </p>
          </fieldset>
        </div>

        <StepActions className="!mt-0 lg:col-start-1 lg:row-start-2">
        {failed ? (
          <p role="alert" className="mb-3 text-sm font-semibold text-danger">
            Chưa lưu được. Các lựa chọn của bạn vẫn còn ở đây, kiểm tra mạng rồi bấm lại.
          </p>
        ) : null}
        {plan ? (
          <p className="mb-2.5 text-sm font-semibold tabular-nums text-ink md:hidden" aria-hidden="true">
            {plan.levelCode} · {plan.tasks.length} bài · khoảng {plan.minutes} phút
          </p>
        ) : null}
        <div className="flex items-center gap-2 md:gap-6">
          <button type="button" onClick={onBack} disabled={saving} className={`${textButton} min-w-11 shrink-0 justify-center`}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span className="sr-only md:not-sr-only">Về bài kiểm tra</span>
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="btn-primary inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold disabled:opacity-60 md:flex-none"
          >
            {saving ? "Đang lưu..." : plan?.nextLessonId ? "Lưu và học bài đầu tiên" : "Lưu kế hoạch"}
            {!saving && plan?.nextLessonId ? (
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            ) : null}
          </button>
        </div>
        </StepActions>
      </div>
    </div>
  );
}

function DayCard({
  plan,
  startLevel,
  goalText,
}: {
  plan: FirstDayPlan | null;
  startLevel: LevelCode;
  goalText: string;
}) {
  if (!plan) {
    return (
      <section className="card-elevated p-5 md:p-7">
        <h2 className="display text-xl text-ink">Không còn bài mới từ {startLevel} trở lên</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Bạn đã học xong phần này. Chọn cấp độ thấp hơn nếu muốn học thêm, hoặc lưu lại để tiếp tục
          ôn tập.
        </p>
      </section>
    );
  }

  return (
    <section className="card-elevated overflow-hidden" aria-label="Bài học hôm nay">
      <div className="p-5 md:px-7 md:pt-6">
        <h2 aria-live="polite" className="display text-xl text-ink md:text-2xl">
          {plan.levelCode}: {plan.tasks.length} bài, khoảng {plan.minutes} phút
        </h2>
        {plan.levelCode !== startLevel ? (
          <p className="mt-1.5 text-sm text-muted">
            Bạn đã học xong {startLevel}, nên kế hoạch đi tiếp từ {plan.levelCode}.
          </p>
        ) : null}
        {goalText ? <p className="mt-1.5 text-sm font-semibold text-brand">{goalText}</p> : null}
      </div>

      <ol className="divide-y divide-line border-t border-line">
        {plan.tasks.map((task) => (
          <li key={task.id} className="flex items-center gap-3.5 px-5 py-3.5 md:px-7">
            <span
              className={`material-symbols-outlined flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                task.completed ? "bg-brand text-white" : "bg-brand-soft text-brand"
              }`}
              style={{ display: "flex" }}
              aria-hidden="true"
            >
              {task.completed ? "check" : task.kind === "grammar" ? "rule" : "auto_stories"}
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-snug text-ink">{task.title}</p>
              <p className="mt-0.5 text-[13px] text-muted">
                {task.completed ? "Đã xong hôm nay · " : ""}
                {task.kind === "grammar" ? "Ngữ pháp" : "Từ vựng"} · {task.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {plan.skill ? (
        <p className="border-t border-line bg-surface-muted/50 px-5 py-3.5 text-sm leading-relaxed text-muted md:px-7">
          Sau đó là bài {SKILL_NAME[plan.skill.kind]}:{" "}
          <span lang="en" className="font-semibold text-ink">
            {plan.skill.title}
          </span>
          {plan.skill.minutes ? `, khoảng ${plan.skill.minutes} phút` : ""}.
        </p>
      ) : null}
    </section>
  );
}

/** Cấp độ ít bài: nói số bài thật, số ngày học hết, và cấp độ thấp hơn có nhiều bài hơn. */
function ThinLevelNote({
  levels,
  level,
  pace,
  onLevelChange,
}: {
  levels: StartLevelOption[];
  level: LevelCode;
  pace: number;
  onLevelChange: (level: LevelCode) => void;
}) {
  const option = levels.find((row) => row.code === level);
  if (!option || option.lessons >= THIN_LEVEL_LESSONS) return null;

  const ahead = levelsFromStart(levels, level);
  const last = ahead[ahead.length - 1];
  const lessonsAhead = ahead.reduce((sum, row) => sum + row.remaining, 0);
  if (lessonsAhead === 0) return null;
  const deeper = levels
    .filter(
      (row) =>
        levelSortValue(row.code) < levelSortValue(level) &&
        row.lessons >= THIN_LEVEL_LESSONS &&
        row.remaining > 0,
    )
    .at(-1);
  const units = [
    option.readingUnits > 0 ? `${option.readingUnits} bài Đọc hiểu` : null,
    option.writingUnits > 0 ? `${option.writingUnits} bài Viết` : null,
  ].filter(Boolean);

  return (
    <div className="mt-3 rounded-xl border border-gold/30 bg-[#fdf3e2] p-4 text-sm leading-relaxed text-ink">
      <p>
        {level} hiện có {option.lessons} bài ngữ pháp và từ vựng
        {units.length > 0 ? `, cùng ${units.join(" và ")}` : ""}.{" "}
        {last.code !== level ? `Từ ${level} đến ${last.code} còn` : "Bạn còn"} {lessonsAhead} bài
        mới, đủ cho khoảng {Math.ceil(lessonsAhead / pace)} ngày ở nhịp này.
      </p>
      {deeper ? (
        <>
          <p className="mt-2">
            Nếu muốn học dày hơn, {deeper.code} có {deeper.lessons} bài, trong đó{" "}
            {deeper.vocabularyLessons} bài từ vựng.
          </p>
          <button
            type="button"
            onClick={() => onLevelChange(deeper.code)}
            className="mt-1 inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4 hover:text-brand-dark"
          >
            Bắt đầu từ {deeper.code}
          </button>
        </>
      ) : null}
    </div>
  );
}
