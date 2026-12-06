"use client";

import { useEffect, useRef } from "react";

// Phím tắt chung cho mọi màn trắc nghiệm: số 1–9 chọn đáp án, Enter sang câu
// tiếp theo. Nhãn đáp án trên giao diện cũng đánh số 1, 2, 3… cho khớp.

interface ChoiceKeysOptions {
  /** Chỉ bắt phím khi màn trắc nghiệm đang hiện. */
  enabled: boolean;
  choiceCount: number;
  onChoose: (index: number) => void;
  /** Gọi khi nhấn Enter; bỏ qua nếu không truyền. */
  onEnter?: () => void;
}

function isTypingTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT" ||
      target.isContentEditable)
  );
}

export function useChoiceKeys(options: ChoiceKeysOptions) {
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const { enabled, choiceCount, onChoose, onEnter } = optionsRef.current;
      if (!enabled || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      if (/^[1-9]$/.test(event.key)) {
        const index = Number(event.key) - 1;
        if (index < choiceCount) {
          event.preventDefault();
          onChoose(index);
        }
        return;
      }

      if (event.key === "Enter" && onEnter) {
        // Enter trên nút/link đang focus để trình duyệt tự bấm nút đó.
        const target = event.target;
        if (target instanceof HTMLElement && (target.tagName === "BUTTON" || target.tagName === "A")) {
          return;
        }
        event.preventDefault();
        onEnter();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
