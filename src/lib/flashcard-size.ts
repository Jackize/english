// Cỡ chữ trang flashcard. Lưu bằng cookie (theo từng thiết bị) thay vì trong DB:
// điện thoại và máy tính thường cần cỡ khác nhau, và server đọc được ngay khi
// render nên trang không bị nháy từ cỡ mặc định sang cỡ đã chọn.
// Giá trị cụ thể của từng cỡ nằm ở [data-flashcard-size] trong globals.css.

export const FLASHCARD_SIZE_COOKIE = "flashcard-size";

export const FLASHCARD_SIZES = [
  { value: "small", label: "Nhỏ" },
  { value: "medium", label: "Vừa" },
  { value: "large", label: "To" },
] as const;

export type FlashcardSize = (typeof FLASHCARD_SIZES)[number]["value"];

export function parseFlashcardSize(value: string | undefined): FlashcardSize {
  return FLASHCARD_SIZES.find((size) => size.value === value)?.value ?? "medium";
}

/** Chỉ gọi ở trình duyệt. */
export function saveFlashcardSize(size: FlashcardSize) {
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${FLASHCARD_SIZE_COOKIE}=${size}; path=/; max-age=${oneYear}; samesite=lax`;
}
