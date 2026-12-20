"use client";

import { useId, useState, type Ref } from "react";
import {
  BAND_OPTIONS,
  checkExamDate,
  daysBetweenKeys,
  examCountdown,
  formatBand,
  formatDayKey,
  type ExamDateProblem,
} from "@/lib/exam";
import { OptionRadio, StepActions, StepHeading } from "./StepParts";

const DATE_ERROR: Record<ExamDateProblem, string> = {
  invalid: "Chọn ngày thi, hoặc chọn “Chưa có ngày thi” ở trên.",
  past: "Ngày này đã qua. Chọn một ngày từ hôm nay trở đi.",
  far: "Ngày này còn hơn 3 năm nữa. Kiểm tra lại năm thi.",
};

export interface ExamGoal {
  band: number | null;
  hasDate: boolean;
  date: string;
}

export function ExamStep({
  headingRef,
  value,
  onChange,
  todayKey,
  expiredDate,
  onNext,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  value: ExamGoal;
  onChange: (value: ExamGoal) => void;
  todayKey: string;
  /** Ngày thi đã lưu nhưng đã qua. */
  expiredDate: string | null;
  onNext: () => void;
}) {
  const dateId = useId();
  const [submitted, setSubmitted] = useState(false);
  const problem = value.hasDate ? checkExamDate(value.date, todayKey) : null;
  // Chưa chọn ngày thì đợi tới lúc bấm Tiếp tục mới báo lỗi.
  const error = problem && (submitted || value.date) ? DATE_ERROR[problem] : null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (problem) document.getElementById(dateId)?.focus();
        else onNext();
      }}
    >
      <StepHeading ref={headingRef} title="Bạn nhắm band bao nhiêu, thi khi nào?">
        Cả hai đều không bắt buộc. Chúng giúp bạn theo dõi mục tiêu, còn bài học được chọn theo
        trình độ ở bước sau.
      </StepHeading>

      <fieldset className="mt-8">
        <legend className="text-base font-bold text-ink">Band mục tiêu</legend>
        <div className="mt-3 grid max-w-[640px] grid-cols-4 gap-2 sm:grid-cols-6">
          <OptionRadio
            name="band"
            checked={value.band === null}
            onSelect={() => onChange({ ...value, band: null })}
          >
            Chưa rõ
          </OptionRadio>
          {BAND_OPTIONS.map((band) => (
            <OptionRadio
              key={band}
              name="band"
              checked={value.band === band}
              onSelect={() => onChange({ ...value, band })}
              className="tabular-nums"
            >
              {formatBand(band)}
            </OptionRadio>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-9">
        <legend className="text-base font-bold text-ink">Ngày thi</legend>
        {expiredDate && !value.hasDate ? (
          <p className="mt-1.5 text-sm text-muted">
            Ngày thi đã lưu ({formatDayKey(expiredDate)}) đã qua. Nếu bạn thi tiếp, hãy thêm ngày
            mới.
          </p>
        ) : null}
        <div className="mt-3 grid max-w-[420px] grid-cols-2 gap-2">
          <OptionRadio
            name="has-date"
            checked={!value.hasDate}
            onSelect={() => onChange({ ...value, hasDate: false })}
          >
            Chưa có ngày thi
          </OptionRadio>
          <OptionRadio
            name="has-date"
            checked={value.hasDate}
            onSelect={() => onChange({ ...value, hasDate: true })}
          >
            Đã có ngày thi
          </OptionRadio>
        </div>

        {value.hasDate ? (
          <div className="mt-4 max-w-[420px]">
            <label htmlFor={dateId} className="text-sm font-semibold text-ink">
              Bạn thi ngày nào?
            </label>
            <input
              id={dateId}
              type="date"
              min={todayKey}
              value={value.date}
              onChange={(event) => onChange({ ...value, date: event.target.value })}
              aria-invalid={Boolean(error)}
              aria-describedby={`${dateId}-hint`}
              className={`mt-1.5 block h-12 w-full rounded-xl border bg-surface px-4 text-base text-ink ${
                error ? "border-danger" : "border-line"
              }`}
            />
            <p
              id={`${dateId}-hint`}
              aria-live="polite"
              className={`mt-2 min-h-5 text-sm ${error ? "text-danger" : "text-muted"}`}
            >
              {error ??
                (value.date && !problem
                  ? `${examCountdown(daysBetweenKeys(todayKey, value.date))}.`
                  : "")}
            </p>
          </div>
        ) : null}
      </fieldset>

      <StepActions>
        <button
          type="submit"
          className="btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold md:w-auto"
        >
          Tiếp tục
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </StepActions>
    </form>
  );
}
