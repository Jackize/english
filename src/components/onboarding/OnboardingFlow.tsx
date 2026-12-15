"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { LevelCode } from "@/lib/curriculum";
import { daysBetweenKeys } from "@/lib/exam";
import type { StartLevelOption } from "@/lib/first-day";
import { scorePlacement } from "@/lib/placement";
import { ExamStep, type ExamGoal } from "./ExamStep";
import { FirstDayStep } from "./FirstDayStep";
import { PlacementStep } from "./PlacementStep";
import { StepProgress } from "./StepParts";

interface OnboardingInitial {
  pace: number;
  startLevel: LevelCode;
  placementLevel: LevelCode | null;
  targetBand: number | null;
  examDate: string | null;
  returning: boolean;
}

export function OnboardingFlow({
  initial,
  levels,
  todayKey,
}: {
  initial: OnboardingInitial;
  levels: StartLevelOption[];
  todayKey: string;
}) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(0);

  const examPassed = initial.examDate !== null && initial.examDate < todayKey;
  const [step, setStep] = useState(0);
  const [exam, setExam] = useState<ExamGoal>({
    band: initial.targetBand,
    hasDate: initial.examDate !== null && !examPassed,
    date: examPassed ? "" : (initial.examDate ?? ""),
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [tested, setTested] = useState(false);
  const [level, setLevel] = useState<LevelCode>(initial.startLevel);
  const [pace, setPace] = useState(Math.min(5, Math.max(1, initial.pace)));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const placement = scorePlacement(answers);

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  async function save() {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    const plan = levels.find((row) => row.code === level)?.plans[pace] ?? null;
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dailyGoalLessons: pace,
          dailyGoalMinutes: plan?.minutes ?? pace * 10,
          startLevel: level,
          placementLevel: tested ? placement.level : undefined,
          targetBand: exam.band,
          examDate: exam.hasDate ? exam.date : null,
        }),
      });
      if (!response.ok) throw new Error("Cannot save onboarding");
      router.push(plan?.nextLessonId ? `/lesson/${plan.nextLessonId}` : "/");
      router.refresh();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  const suggestion = tested
    ? `Bạn trả lời đúng ${placement.score}/${placement.total} câu. Gợi ý: bắt đầu từ ${placement.level}. Thấy dễ hoặc khó quá thì đổi ngay bên dưới.`
    : initial.placementLevel
      ? `Lần kiểm tra trước gợi ý ${initial.placementLevel}. Đổi cấp độ hoặc số bài, danh sách bài sẽ đổi theo.`
      : "Bạn chưa làm bài kiểm tra. Hãy tự chọn cấp độ và số bài, danh sách bài sẽ đổi theo.";

  return (
    <>
      <StepProgress step={step} />
      <div className="mt-7 md:mt-10">
        {step === 0 ? (
          <ExamStep
            headingRef={headingRef}
            value={exam}
            onChange={setExam}
            todayKey={todayKey}
            expiredDate={examPassed ? initial.examDate : null}
            onNext={() => setStep(1)}
          />
        ) : step === 1 ? (
          <PlacementStep
            headingRef={headingRef}
            answers={answers}
            onAnswer={(questionId, choiceId) =>
              setAnswers((previous) => ({ ...previous, [questionId]: choiceId }))
            }
            onFinish={(finalAnswers) => {
              setLevel(scorePlacement(finalAnswers).level);
              setTested(true);
              setStep(2);
            }}
            onSkip={() => {
              setTested(false);
              setStep(2);
            }}
            onBack={() => setStep(0)}
            skipLabel={
              initial.returning
                ? `Bỏ qua, giữ cấp độ ${level}`
                : "Bỏ qua, để tôi tự chọn cấp độ"
            }
          />
        ) : (
          <FirstDayStep
            headingRef={headingRef}
            levels={levels}
            level={level}
            onLevelChange={setLevel}
            pace={pace}
            onPaceChange={setPace}
            suggestion={suggestion}
            goal={{
              band: exam.band,
              daysToExam: exam.hasDate ? daysBetweenKeys(todayKey, exam.date) : null,
            }}
            returning={initial.returning}
            saving={saving}
            failed={failed}
            onSave={save}
            onBack={() => setStep(1)}
          />
        )}
      </div>
    </>
  );
}
