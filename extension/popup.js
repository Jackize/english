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

async function openNow(focus) {
  await chrome.runtime.sendMessage({ type: "eg:open-now", focus });
  window.close();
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

function render(data, apiBase) {
  const { dailyGoal: goal, review, nextLesson, focus, streak } = data;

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
    nextLesson
      ? h("div", { class: "next" }, h("span", { class: "muted" }, `Bài tiếp theo · ${TRACK_LABEL[nextLesson.track]} ${nextLesson.levelCode}`), h("br"), h("b", null, nextLesson.title))
      : null,
  );

  const reviewCard = h(
    "div",
    { class: `card${focus === "review" ? " focus" : ""}` },
    h("div", { class: "label" }, "Cần ôn hôm nay"),
    h("div", { class: "num" }, review.total, " ", h("small", null, "mục")),
    h("div", { class: "sub" }, `${review.dueVocab} từ vựng · ${review.dueQuestions} câu sai cần làm lại`),
  );

  let primary;
  if (focus === "lesson") primary = h("button", { class: "btn", type: "button", onclick: () => openNow("lesson") }, "Học bài tiếp theo →");
  else if (focus === "review") primary = h("button", { class: "btn", type: "button", onclick: () => openNow("review") }, `Ôn ${review.total} mục →`);
  else primary = h("p", { class: "sub", style: "text-align:center;margin:2px 0" }, "Hôm nay đã xong. Hẹn bạn ngày mai.");

  // Mục tiêu chưa xong vẫn cho ôn trước nếu người học muốn.
  const secondary =
    focus === "lesson" && review.total > 0
      ? h("button", { class: "btn ghost", type: "button", onclick: () => openNow("review") }, `Ôn ${review.total} mục trước`)
      : h("a", { class: "btn ghost", href: apiBase, target: "_blank" }, "Mở eng-growth");

  app.replaceChildren(goalCard, reviewCard, primary, secondary);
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
