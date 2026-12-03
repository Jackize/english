// Dashboard nhỏ: tiến độ hôm nay, số mục cần ôn, bài tiếp theo và nút học ngay.

const DEFAULTS = { apiBase: "https://english.sanbong.cloud", enabled: true, intervalMinutes: 15 };
const TRACK_LABEL = { grammar: "Ngữ pháp", vocabulary: "Từ vựng" };
const app = document.getElementById("app");

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") el.className = value;
    else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

function renderLoggedOut(apiBase) {
  app.replaceChildren(
    h(
      "div",
      { class: "card" },
      h("div", { class: "label" }, "Chưa đăng nhập"),
      h("p", { class: "sub" }, "Đăng nhập eng-growth trên trình duyệt này để tiện ích đọc được tiến độ của bạn."),
    ),
    h("a", { class: "btn", href: `${apiBase}/login`, target: "_blank" }, "Đăng nhập"),
  );
}

function renderError() {
  app.replaceChildren(
    h("div", { class: "card" }, h("div", { class: "label" }, "Không kết nối được máy chủ"), h("p", { class: "sub" }, "Kiểm tra mạng hoặc địa chỉ máy chủ bên dưới.")),
    h("button", { class: "btn ghost", type: "button", onclick: load }, "Thử lại"),
  );
}

async function openNow(focus, track) {
  await chrome.runtime.sendMessage({ type: "eg:open-now", focus, track });
  window.close();
}

/** Một dòng bài tiếp theo của một track, bấm để học ngay. */
function lessonRow(lesson, track) {
  const label = TRACK_LABEL[track];
  if (!lesson) {
    return h("div", { class: "lesson done" }, h("span", { class: "lesson-meta" }, label), h("span", { class: "lesson-title muted" }, "Đã học hết ở cấp độ này"));
  }
  const meta = [label, lesson.levelCode, lesson.day ? `Ngày ${lesson.day}` : null].filter(Boolean).join(" · ");
  return h(
    "button",
    { class: "lesson", type: "button", onclick: () => openNow("lesson", track), "aria-label": `Học ${label}: ${lesson.title}` },
    h("span", { class: "lesson-meta" }, meta),
    h("span", { class: "lesson-title" }, lesson.title),
    h("span", { class: "lesson-go", "aria-hidden": "true" }, "Học →"),
  );
}

function render(data, apiBase) {
  const { dailyGoal: goal, review, focus, streak } = data;
  // Máy chủ cũ chỉ trả nextLesson: hiện nó ở đúng track.
  const nextLessons = data.nextLessons ?? {
    grammar: data.nextLesson?.track === "grammar" ? data.nextLesson : null,
    vocabulary: data.nextLesson?.track === "vocabulary" ? data.nextLesson : null,
  };

  const streakEl = document.getElementById("streak");
  streakEl.hidden = !(streak > 0);
  streakEl.textContent = `${streak} ngày liên tiếp`;

  const goalCard = h(
    "div",
    { class: `card${focus === "lesson" ? " focus" : ""}` },
    h("div", { class: "label" }, "Tiến độ hôm nay", goal.done ? h("span", { class: "tag" }, "Đã đạt") : h("span", { class: "tag gold" }, "Ưu tiên")),
    h("div", { class: "num" }, `${goal.percent}%`),
    h("div", { class: "bar" }, h("span", { style: `width:${goal.percent}%` })),
    h("div", { class: "sub" }, `${goal.completedLessons}/${goal.targetLessons} bài · ${goal.completedMinutes}/${goal.targetMinutes} phút`),
    h("div", { class: "lessons" }, lessonRow(nextLessons.grammar, "grammar"), lessonRow(nextLessons.vocabulary, "vocabulary")),
  );

  const reviewCard = h(
    "div",
    { class: `card${focus === "review" ? " focus" : ""}` },
    h("div", { class: "label" }, "Cần ôn hôm nay"),
    h("div", { class: "num" }, review.total, " ", h("small", null, "mục")),
    h("div", { class: "sub" }, `${review.dueVocab} từ vựng · ${review.dueQuestions} câu sai cần làm lại`),
  );

  const primary =
    review.total > 0
      ? h("button", { class: focus === "review" ? "btn" : "btn ghost", type: "button", onclick: () => openNow("review") }, `Ôn ${review.total} mục →`)
      : focus === "done"
        ? h("p", { class: "sub", style: "text-align:center;margin:2px 0" }, "Hôm nay đã xong. Hẹn bạn ngày mai.")
        : null;

  app.replaceChildren(goalCard, reviewCard, primary, h("a", { class: "btn ghost", href: apiBase, target: "_blank" }, "Mở eng-growth"));
}

async function load() {
  const { apiBase } = await chrome.storage.local.get(DEFAULTS);
  const result = await chrome.runtime.sendMessage({ type: "eg:summary" });
  if (result?.ok) render(result.data, apiBase);
  else if (result?.status === 401) renderLoggedOut(apiBase);
  else renderError();
}

async function initSettings() {
  const settings = await chrome.storage.local.get(DEFAULTS);
  const enabled = document.getElementById("enabled");
  const interval = document.getElementById("interval");
  const apiBase = document.getElementById("api-base");

  enabled.checked = settings.enabled;
  interval.value = String(settings.intervalMinutes);
  apiBase.value = settings.apiBase;

  enabled.addEventListener("change", async () => {
    await chrome.storage.local.set({ enabled: enabled.checked });
    setTimeout(showNextAlarm, 200);
  });
  interval.addEventListener("change", async () => {
    await chrome.storage.local.set({ intervalMinutes: Number(interval.value) });
    setTimeout(showNextAlarm, 200);
  });
  apiBase.addEventListener("change", async () => {
    const value = apiBase.value.trim().replace(/\/+$/, "") || DEFAULTS.apiBase;
    await chrome.storage.local.set({ apiBase: value });
    load();
  });
}

async function showNextAlarm() {
  const { at } = (await chrome.runtime.sendMessage({ type: "eg:next-alarm" })) || {};
  document.getElementById("next-alarm").textContent = at
    ? `Lần nhắc tới: ${new Date(at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
    : "Đang tắt nhắc";
}

initSettings();
showNextAlarm();
load();
