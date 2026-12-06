"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Ghi nhớ trang gần nhất (không phải bài học) mà người học vào bài từ đó, để
// màn kết thúc của mọi bài học đưa họ về đúng chỗ: vào từ Hôm nay thì về Hôm
// nay, vào từ Lộ trình thì về Lộ trình.

const STORAGE_KEY = "eg:return-to";
const SKIP_PREFIXES = ["/lesson/", "/login", "/register", "/onboarding"];

const DEFAULT_TARGET: ReturnTarget = { href: "/daily", label: "Về Hôm nay" };

const LABELS: [prefix: string, label: string][] = [
  ["/daily", "Về Hôm nay"],
  ["/roadmap", "Về lộ trình"],
  ["/grammar", "Về Ngữ pháp"],
  ["/vocabulary/learned", "Về Từ đã học"],
  ["/vocabulary", "Về Từ vựng"],
  ["/reading", "Về Đọc hiểu"],
  ["/writing", "Về Viết"],
  ["/review", "Về Ôn tập"],
];

export interface ReturnTarget {
  href: string;
  label: string;
}

function labelFor(pathname: string): string {
  if (pathname === "/") return "Về trang chủ";
  const match = LABELS.find(
    ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  return match ? match[1] : "Quay lại";
}

/** Đặt một lần trong AppProviders để theo dõi trang người học đang xem. */
export function ReturnTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, `${pathname}${window.location.search}`);
    } catch {
      /* sessionStorage bị chặn: dùng mặc định */
    }
  }, [pathname]);

  return null;
}

/** Nơi màn kết thúc bài học nên đưa người học về. Mặc định là Hôm nay. */
export function useReturnTarget(): ReturnTarget {
  const [target, setTarget] = useState<ReturnTarget>(DEFAULT_TARGET);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(STORAGE_KEY);
    } catch {
      /* sessionStorage bị chặn: dùng mặc định */
    }
    if (!stored || !stored.startsWith("/")) return;
    const pathname = stored.split("?")[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chỉ đọc được sessionStorage sau khi mount
    setTarget({ href: stored, label: labelFor(pathname) });
  }, []);

  return target;
}
