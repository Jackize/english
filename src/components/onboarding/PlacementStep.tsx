"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { useChoiceKeys } from "@/components/ui/useChoiceKeys";
import { PLACEMENT_QUESTIONS } from "@/lib/placement";
import { StepHeading, textButton } from "./StepParts";

/** Đáp án rỗng nghĩa là "chưa biết": tính như câu sai, không buộc người học đoán. */
const UNKNOWN = "";

export function PlacementStep({
  headingRef,
  answers,
  onAnswer,
  onFinish,
  onSkip,
  onBack,
  skipLabel,
}: {
  headingRef: Ref<HTMLHeadingElement>;
  answers: Record<string, string>;
  onAnswer: (questionId: string, choiceId: string) => void;
  /** Nhận đủ đáp án, gồm cả câu vừa chọn. */
  onFinish: (answers: Record<string, string>) => void;
  onSkip: () => void;
  onBack: () => void;
  skipLabel: string;
}) {
  const [index, setIndex] = useState(0);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const lastIndex = useRef(0);
  const question = PLACEMENT_QUESTIONS[index];
  const total = PLACEMENT_QUESTIONS.length;

  // Câu đầu tiên để tiêu đề bước giữ focus; từ câu sau thì đọc câu hỏi mới.
  useEffect(() => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    questionRef.current?.focus();
  }, [index]);

  function forward(latest = answers) {
    if (index === total - 1) onFinish(latest);
    else setIndex(index + 1);
  }

  function answer(choiceId: string) {
    onAnswer(question.id, choiceId);
    forward({ ...answers, [question.id]: choiceId });
  }

  useChoiceKeys({
    enabled: true,
    choiceCount: question.choices.length,
    onChoose: (choiceIndex) => answer(question.choices[choiceIndex].id),
  });

  return (
    <div>
      <StepHeading ref={headingRef} title="Bạn nên bắt đầu từ đâu?">
        {total} câu ngắn từ A1 đến C2, không tính giờ. Kết quả chỉ là gợi ý, bạn vẫn đổi được cấp độ
        ở bước sau.
      </StepHeading>
      <button type="button" onClick={onSkip} className={`${textButton} mt-1 !text-brand hover:underline`}>
        {skipLabel}
      </button>

      <section className="card mt-4 max-w-[680px] p-5 md:p-8" aria-label="Bài kiểm tra trình độ">
        <p className="text-sm font-semibold tabular-nums text-muted">
          Câu {index + 1}/{total}
        </p>
        <h2
          ref={questionRef}
          tabIndex={-1}
          lang="en"
          style={{ outline: "none" }}
          className="display mt-2 min-h-[2.4em] text-[22px] leading-snug text-ink md:text-2xl"
        >
          {question.prompt}
        </h2>

        <ul className="mt-5 grid gap-2.5">
          {question.choices.map((choice, choiceIndex) => {
            const chosen = answers[question.id] === choice.id;
            return (
              <li key={`${question.id}-${choice.id}`}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => answer(choice.id)}
                  className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                    chosen
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface hover:border-brand/50 hover:bg-brand-soft/50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      chosen ? "bg-brand text-white" : "bg-surface-muted text-muted"
                    }`}
                  >
                    {choiceIndex + 1}
                  </span>
                  <span lang="en" className="text-[15px] text-ink">
                    {choice.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={() => (index === 0 ? onBack() : setIndex(index - 1))}
            className={textButton}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            {index === 0 ? "Về mục tiêu thi" : "Câu trước"}
          </button>
          {answers[question.id] ? (
            <button type="button" onClick={() => forward()} className={textButton}>
              Giữ đáp án đã chọn
            </button>
          ) : (
            <button type="button" onClick={() => answer(UNKNOWN)} className={textButton}>
              Chưa biết câu này
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
