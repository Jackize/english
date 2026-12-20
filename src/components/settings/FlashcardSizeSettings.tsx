"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FLASHCARD_SIZES, saveFlashcardSize, type FlashcardSize } from "@/lib/flashcard-size";

export function FlashcardSizeSettings({ initialSize }: { initialSize: FlashcardSize }) {
  const router = useRouter();
  const [size, setSize] = useState(initialSize);

  function choose(next: FlashcardSize) {
    setSize(next);
    saveFlashcardSize(next);
    // Bỏ các trang đã cache ở trình duyệt để flashcard nhận cỡ mới ngay.
    router.refresh();
  }

  return (
    <div className="card p-6 md:p-7">
      <h2 id="flashcard-size-title" className="display text-2xl text-ink">
        Cỡ chữ flashcard
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Áp dụng cho thẻ từ vựng và bài tập đi kèm. Lưu ngay khi chọn, riêng cho thiết bị này.
      </p>

      <div
        role="group"
        aria-labelledby="flashcard-size-title"
        className="mt-5 flex flex-wrap gap-2"
      >
        {FLASHCARD_SIZES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={size === value}
            onClick={() => choose(value)}
            className={`min-h-11 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors ${
              size === value
                ? "border-brand bg-brand-soft text-brand"
                : "border-line bg-surface text-muted hover:border-brand/30 hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        data-flashcard-size={size}
        className="mt-5 flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-xl bg-surface-muted p-5 text-center"
      >
        <div className="display text-4xl leading-tight text-brand">gia đình</div>
        <p className="text-xl leading-relaxed text-ink">
          My <strong className="font-bold text-brand">family</strong> is very big.
        </p>
      </div>
    </div>
  );
}
