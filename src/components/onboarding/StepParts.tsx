import type { ReactNode, Ref } from "react";

const STEPS = ["Kỳ thi", "Trình độ", "Ngày học"];

export function StepProgress({ step }: { step: number }) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Các bước thiết lập">
      {STEPS.map((label, index) => (
        <li key={label} aria-current={index === step ? "step" : undefined}>
          <span
            className={`block h-1.5 rounded-full transition-colors duration-200 ${
              index <= step ? "bg-brand" : "bg-line"
            }`}
          />
          <span
            className={`mt-2 block text-xs font-semibold ${index === step ? "text-ink" : "text-muted"}`}
          >
            {label}
            {index < step ? <span className="sr-only"> (đã xong)</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Nhận focus khi sang bước mới để trình đọc màn hình đọc tên bước. */
export function StepHeading({
  ref,
  title,
  children,
}: {
  ref: Ref<HTMLHeadingElement>;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="max-w-[62ch]">
      <h1
        ref={ref}
        tabIndex={-1}
        style={{ outline: "none" }}
        className="display text-[28px] text-ink md:text-[38px]"
      >
        {title}
      </h1>
      {children ? (
        <div className="mt-2.5 text-pretty text-[15px] leading-relaxed text-muted">{children}</div>
      ) : null}
    </header>
  );
}

/** Radio thật, vẽ lại thành ô bấm: có sẵn phím mũi tên và trạng thái cho trình đọc màn hình. */
export function OptionRadio({
  name,
  checked,
  onSelect,
  className = "",
  children,
}: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={`relative flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-2 text-center text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
        checked
          ? "border-brand bg-brand text-white"
          : "border-line bg-surface text-ink hover:border-brand/50 hover:bg-brand-soft/50"
      } ${className}`}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="sr-only" />
      {children}
    </label>
  );
}

/** Thanh hành động: dính đáy màn hình trên điện thoại, nằm trong luồng từ md trở lên. */
export function StepActions({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={`sticky bottom-0 z-10 -mx-5 mt-8 border-t border-line bg-background px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3.5 md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 ${className}`}>
      {children}
    </div>
  );
}

export const textButton =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-brand";
