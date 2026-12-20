"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ProgressBar } from "@/components/ui/Progress";
import { useToast } from "@/components/ui/Toast";
import { useReturnTarget } from "@/components/layout/ReturnTarget";
import { speakEnglish } from "@/lib/speech";
import { buildExercises, type ExerciseWord } from "@/lib/flashcard-exercises";

// Tô đậm từ đang học trong câu ví dụ (kể cả dạng thêm s/es/ed/ing).
function ExampleSentence({ text, word }: { text: string; word: string }) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`\\b(${escaped}(?:s|es|d|ed|ing)?)\\b`, "i"));
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} className="font-bold text-brand">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

function ListenButton({ word }: { word: string }) {
  return (
    <button
      type="button"
      aria-label={`Nghe ${word}`}
      title="Nghe lại (Shift)"
      onClick={(event) => {
        event.stopPropagation();
        // Bấm bằng chuột thì trả focus lại, để Enter vẫn là "bước tiếp theo".
        if (event.detail > 0) event.currentTarget.blur();
        speakEnglish(word);
      }}
      className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand transition-colors hover:bg-brand hover:text-white"
    >
      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
        volume_up
      </span>
    </button>
  );
}

export function VocabFlashcards({
  vocab,
  lessonId,
  canSave = false,
}: {
  vocab: ExerciseWord[];
  lessonId: string;
  canSave?: boolean;
}) {
  const router = useRouter();
  const returnTarget = useReturnTarget();
  const { showToast } = useToast();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stage, setStage] = useState<"card" | "quiz">("card");
  const [finished, setFinished] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const completedRef = useRef(false);

  const exercises = useMemo(() => buildExercises(vocab), [vocab]);
  const entry = vocab[index];
  const exercise = exercises[index];
  const isLast = index === vocab.length - 1;

  const canSubmit =
    exercise.kind === "mcq" ? selected !== null : typed.trim().length > 0;
  const isCorrect =
    exercise.kind === "mcq"
      ? selected === exercise.correctIndex
      : typed.trim().toLowerCase() === exercise.word.toLowerCase();

  // Tự động đọc từ mới khi mở thẻ.
  useEffect(() => {
    if (!finished) speakEnglish(vocab[index].word);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Học xong toàn bộ thẻ + bài tập => tự ghi nhận hoàn thành (nếu đã đăng nhập).
  useEffect(() => {
    if (!finished || !canSave || completedRef.current) return;
    completedRef.current = true;
    let cancelled = false;
    async function complete() {
      setCompleting(true);
      try {
        const response = await fetch(`/api/lessons/${lessonId}/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) throw new Error("Không thể ghi nhận");
        const data = (await response.json()) as { xpAwarded: number };
        if (!cancelled) {
          setXpAwarded(data.xpAwarded);
          router.refresh();
        }
      } catch {
        if (!cancelled) {
          showToast({
            variant: "error",
            title: "Chưa ghi nhận được tiến độ",
            description: "Bài học vẫn được hoàn thành trên máy bạn. Hãy kiểm tra kết nối.",
          });
        }
      } finally {
        if (!cancelled) setCompleting(false);
      }
    }
    void complete();
    return () => {
      cancelled = true;
    };
  }, [finished, canSave, lessonId, showToast, router]);

  // Tự động focus ô điền khi sang bài điền vào chỗ trống.
  useEffect(() => {
    if (stage === "quiz" && exercise.kind === "fill") {
      inputRef.current?.focus();
    }
  }, [stage, exercise]);

  function goToExercise() {
    setFlipped(false);
    setStage("quiz");
  }

  function choose(choiceIndex: number) {
    if (checked) return;
    setSelected(choiceIndex);
  }

  function next() {
    if (stage === "card") {
      // Luôn cho xem nghĩa trước, rồi mới sang bài tập.
      if (flipped) goToExercise();
      else setFlipped(true);
      return;
    }
    if (!checked) {
      if (!canSubmit) return;
      setChecked(true);
      return;
    }
    if (isLast) {
      setFinished(true);
      return;
    }
    setIndex((value) => value + 1);
    setFlipped(false);
    setStage("card");
    setSelected(null);
    setTyped("");
    setChecked(false);
  }

  // Bàn phím: Space lật thẻ, Enter đi từng bước: xem nghĩa, làm bài, từ tiếp theo.
  const keyHandlerRef = useRef<(event: KeyboardEvent) => void>(() => {});

  useEffect(() => {
    keyHandlerRef.current = (event: KeyboardEvent) => {
      if (finished) return;
      const target = event.target as HTMLElement | null;
      const inField =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      const onControl =
        target instanceof HTMLElement &&
        (target.tagName === "BUTTON" || target.tagName === "A");

      if (event.key === "Shift") {
        // Nhấn Shift (không kèm phím khác) để nghe lại từ.
        if (!event.repeat && !inField) {
          speakEnglish(vocab[index].word);
        }
        return;
      }

      // Phím số 1–4 để chọn nhanh đáp án trắc nghiệm.
      if (/^[1-9]$/.test(event.key)) {
        const choiceIndex = Number(event.key) - 1;
        if (
          stage === "quiz" &&
          exercise.kind === "mcq" &&
          !checked &&
          !inField &&
          choiceIndex < exercise.choices.length
        ) {
          event.preventDefault();
          choose(choiceIndex);
        }
        return;
      }

      if (event.code === "Space") {
        if (stage === "card" && !inField && !onControl) {
          event.preventDefault();
          setFlipped((value) => !value);
        }
        return;
      }

      if (event.key === "Enter") {
        // Giữ phím Enter không được lướt qua phần nghĩa.
        if (event.repeat) {
          event.preventDefault();
          return;
        }
        if (inField) {
          // Trong ô điền từ, Enter nộp đáp án rồi chuyển sang từ tiếp theo.
          if (exercise.kind === "fill") {
            event.preventDefault();
            next();
          }
          return;
        }
        // Nút hoặc link đang focus thì để Enter bấm chính nó, trừ đáp án đã
        // chọn: lúc đó Enter là kiểm tra / sang từ tiếp theo.
        const choice = target?.dataset?.choice;
        const choiceSettled =
          choice !== undefined && (checked || Number(choice) === selected);
        if (onControl && !choiceSettled) return;
        event.preventDefault();
        next();
      }
    };
  });

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      keyHandlerRef.current(event);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (finished) {
    return (
      <div className="card p-8 text-center md:p-12">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <span className="material-symbols-outlined text-[32px]">celebration</span>
        </span>
        <h2 className="display mt-5 text-3xl text-ink">
          Đã học xong {vocab.length} từ!
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          {completing
            ? "Đang ghi nhận tiến độ..."
            : xpAwarded > 0
              ? `Bạn đã nhận +${xpAwarded} XP. Các từ đã vào lịch ôn tập.`
              : "Các từ vừa học sẽ xuất hiện trong mục Ôn tập để bạn ghi nhớ lâu hơn."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setFlipped(false);
              setStage("card");
              setSelected(null);
              setTyped("");
              setChecked(false);
              setFinished(false);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-2.5 text-sm font-semibold text-ink hover:border-brand/30 hover:text-brand"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Học lại
          </button>
          <Link
            href={returnTarget.href}
            className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
          >
            {returnTarget.label}
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-sm font-semibold tabular-nums text-muted">
          {index + 1}/{vocab.length}
        </div>
        <ProgressBar
          value={((index + (stage === "quiz" ? 1 : 0)) / vocab.length) * 100}
          className="mt-2"
        />
      </div>

      {stage === "card" ? (
        <div className="flashcard-scene">
          <div
            className="flashcard-inner"
            style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
            onClick={() => setFlipped((value) => !value)}
          >
            <div
              inert={flipped}
              className="flashcard-face card flex min-h-[400px] flex-col items-center justify-center gap-6 p-6 text-center md:min-h-[480px] md:p-12"
            >
              <div className="display max-w-full break-words text-4xl leading-tight text-ink md:text-7xl">
                {entry.word}
              </div>
              <div className="flex items-center justify-center gap-3">
                {entry.ipa ? (
                  <span className="text-xl text-muted md:text-2xl">{entry.ipa}</span>
                ) : null}
                <ListenButton word={entry.word} />
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setFlipped(true);
                }}
                className="btn-primary mt-4 rounded-full px-8 py-3.5 text-lg font-semibold"
              >
                Xem nghĩa
              </button>
            </div>

            <div
              inert={!flipped}
              className="flashcard-face flashcard-face--back card flex min-h-[400px] flex-col items-center justify-center gap-6 p-6 text-center md:min-h-[480px] md:p-12"
            >
              <div className="flex items-center justify-center gap-3">
                <span className="text-2xl font-semibold text-ink md:text-3xl">{entry.word}</span>
                <ListenButton word={entry.word} />
              </div>
              <div className="display max-w-full break-words text-4xl leading-tight text-brand md:text-6xl">
                {entry.meaningVi}
              </div>
              {entry.example ? (
                <p className="max-w-xl text-balance text-xl leading-relaxed text-ink md:text-2xl">
                  <ExampleSentence text={entry.example} word={entry.word} />
                </p>
              ) : null}
              {entry.meaningEn ? (
                <p className="max-w-xl text-balance text-lg leading-relaxed text-muted md:text-xl">
                  {entry.meaningEn}
                </p>
              ) : null}
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  goToExercise();
                }}
                className="btn-primary mt-2 rounded-full px-8 py-3.5 text-lg font-semibold"
              >
                Làm bài tập
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="card p-6 md:p-8">
          {exercise.kind === "mcq" ? (
            <>
              <h2 className="display break-words text-4xl leading-snug text-ink md:text-5xl">
                {exercise.word}
              </h2>
              <div className="mt-6 space-y-3">
                {exercise.choices.map((choice, choiceIndex) => {
                  const isCorrectChoice = choiceIndex === exercise.correctIndex;
                  const isPicked = selected === choiceIndex;
                  const tone = checked
                    ? isCorrectChoice
                      ? "border-brand bg-brand-soft/60"
                      : isPicked
                        ? "border-danger/40 bg-[#fde8e6]"
                        : "border-line bg-surface opacity-60"
                    : isPicked
                      ? "border-brand bg-brand-soft/60"
                      : "border-line bg-surface hover:border-brand/30";
                  return (
                    <button
                      key={choiceIndex}
                      type="button"
                      data-choice={choiceIndex}
                      aria-pressed={isPicked}
                      onClick={() => choose(choiceIndex)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-4 text-left transition-all ${tone}`}
                    >
                      <span
                        className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          checked && isCorrectChoice
                            ? "bg-brand text-white"
                            : checked && isPicked
                              ? "bg-danger text-white"
                              : "bg-surface-muted text-muted"
                        }`}
                      >
                        {choiceIndex + 1}
                      </span>
                      <span className="text-lg text-ink md:text-xl">{choice}</span>
                      {checked && isCorrectChoice ? (
                        <span className="material-symbols-outlined ml-auto text-[18px] text-brand">
                          check_circle
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <h2 className="display break-words text-4xl leading-snug text-ink md:text-5xl">
                {exercise.meaningVi}
              </h2>
              {exercise.blank ? (
                <p className="mt-3 text-xl leading-relaxed text-ink md:text-2xl">{exercise.blank}</p>
              ) : null}
              <input
                ref={inputRef}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                autoFocus
                readOnly={checked}
                aria-label="Từ tiếng Anh"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Gõ từ tiếng Anh..."
                className="mt-6 w-full rounded-xl border border-line bg-surface px-4 py-4 text-xl text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand"
              />
            </>
          )}

          {checked ? (
            <div
              role="status"
              className={`mt-5 flex items-start gap-2.5 rounded-xl p-4 ${
                isCorrect ? "bg-brand-soft text-brand" : "bg-[#fde8e6] text-danger"
              }`}
            >
              <span className="material-symbols-outlined mt-0.5 text-[24px]" aria-hidden="true">
                {isCorrect ? "check_circle" : "cancel"}
              </span>
              <div className="text-lg leading-relaxed">
                {isCorrect ? (
                  "Chính xác!"
                ) : (
                  <>
                    Chưa đúng, đáp án là{" "}
                    <strong>{exercise.kind === "mcq" ? exercise.meaningVi : exercise.word}</strong>
                  </>
                )}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={next}
              disabled={!checked && !canSubmit}
              className="btn-primary w-full rounded-full px-8 py-3.5 text-lg font-semibold disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              {checked ? (isLast ? "Hoàn thành" : "Từ tiếp theo") : "Kiểm tra"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
