// Service worker: gọi API của eng-growth (dùng cookie đăng nhập của trang),
// đặt lịch nhắc và mở lớp học (overlay) trên tab đang xem.

const DEFAULT_SETTINGS = {
  apiBase: "https://english.sanbong.cloud",
  enabled: true,
  intervalMinutes: 15,
};
const ALARM = "study-reminder";

async function getSettings() {
  const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

async function api(path, { method = "GET", body } = {}) {
  const { apiBase } = await getSettings();
  try {
    const response = await fetch(`${apiBase}${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { error: String(error) } };
  }
}

async function scheduleAlarm() {
  const { enabled, intervalMinutes } = await getSettings();
  await chrome.alarms.clear(ALARM);
  if (enabled) {
    await chrome.alarms.create(ALARM, {
      delayInMinutes: intervalMinutes,
      periodInMinutes: intervalMinutes,
    });
  }
}

/** Badge = số mục cần ôn, hoặc dấu chấm khi mục tiêu hôm nay chưa xong. */
async function refreshBadge(summary) {
  if (!summary) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }
  const { focus, review } = summary;
  const text = focus === "lesson" ? "•" : focus === "review" ? String(Math.min(review.total, 99)) : "";
  await chrome.action.setBadgeBackgroundColor({ color: focus === "lesson" ? "#a8691a" : "#17663d" });
  await chrome.action.setBadgeText({ text });
}

async function loadSummary() {
  const result = await api("/api/ext/summary");
  await refreshBadge(result.ok ? result.data : null);
  return result;
}

function isInjectable(tab) {
  return Boolean(tab?.id && tab.url && /^https?:\/\//.test(tab.url));
}

/** Mở overlay trên tab đang xem. Trả về false nếu tab không nhận được (trang hệ thống, tab mở trước khi cài). */
async function openOverlay(focus, track) {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!isInjectable(tab)) return false;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "eg:open", focus, track });
    return true;
  } catch {
    return false;
  }
}

/**
 * Mỗi lần nhắc đổi lượt giữa ngữ pháp và từ vựng (theo track học gần nhất),
 * để một bài ngữ pháp chưa qua không chặn phần từ vựng.
 */
async function pickTrack(nextLessons) {
  if (!nextLessons) return undefined;
  const { lastTrack } = await chrome.storage.local.get({ lastTrack: null });
  const other = lastTrack === "grammar" ? "vocabulary" : "grammar";
  if (nextLessons[other]) return other;
  if (lastTrack && nextLessons[lastTrack]) return lastTrack;
  return undefined;
}

async function remind() {
  const summary = await loadSummary();
  if (!summary.ok) return;
  const { focus, review, nextLessons } = summary.data;
  if (focus === "done") return;

  const track = focus === "lesson" ? await pickTrack(nextLessons) : undefined;
  const nextLesson = (track && nextLessons?.[track]) || summary.data.nextLesson;
  const opened = await openOverlay(focus, track);
  if (!opened) {
    await chrome.storage.local.set({ pending: { focus, track: track ?? null } });
    // Không có tab phù hợp: báo bằng thông báo hệ thống, bấm vào sẽ mở trang học.
    const message =
      focus === "lesson"
        ? `Đến giờ học: ${nextLesson?.title ?? "bài tiếp theo"}`
        : `Có ${review.total} mục cần ôn hôm nay`;
    chrome.notifications.create("eg-remind", {
      type: "basic",
      iconUrl: "icons/icon128.png",
      title: "eng-growth",
      message,
    });
  }
}

chrome.notifications.onClicked.addListener(async (id) => {
  if (id !== "eg-remind") return;
  const { pending } = await chrome.storage.local.get({ pending: null });
  const query = new URLSearchParams({ focus: pending?.focus ?? "", track: pending?.track ?? "" });
  chrome.tabs.create({ url: chrome.runtime.getURL(`study.html?${query}`) });
});

chrome.runtime.onInstalled.addListener(async () => {
  await scheduleAlarm();
  await loadSummary();
});

chrome.runtime.onStartup.addListener(async () => {
  await scheduleAlarm();
  await loadSummary();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) void remind();
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled || changes.intervalMinutes) void scheduleAlarm();
  if (changes.apiBase) void loadSummary();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "eg:api":
        return api(message.path, { method: message.method, body: message.body });
      case "eg:summary":
        return loadSummary();
      case "eg:open-now": {
        const opened = await openOverlay(message.focus, message.track);
        if (!opened) {
          const query = new URLSearchParams({ focus: message.focus ?? "", track: message.track ?? "" });
          await chrome.tabs.create({ url: chrome.runtime.getURL(`study.html?${query}`) });
        }
        return { ok: true };
      }
      case "eg:next-alarm": {
        const alarm = await chrome.alarms.get(ALARM);
        return { at: alarm?.scheduledTime ?? null };
      }
      case "eg:done":
        // Học xong một lượt: cập nhật badge và lùi lần nhắc tiếp theo thêm một chu kỳ.
        await scheduleAlarm();
        return loadSummary();
      default:
        return null;
    }
  })().then(sendResponse);
  return true;
});
