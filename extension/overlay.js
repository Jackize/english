// Lớp học hiện trên trang đang xem: 3 cột dọc, hai bên làm mờ trang phía sau,
// cột giữa nền trắng chữ đen cho bài học. Dùng chung cho ngữ pháp, từ vựng
// (flashcard + bài tập) và ôn tập. Mọi request đi qua service worker để dùng
// cookie đăng nhập của eng-growth.
(() => {
  if (window.__egOverlay) return;

  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.root {
  position: fixed; inset: 0; z-index: 2147483647;
  display: grid; grid-template-columns: 1fr minmax(0, 680px) 1fr;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  color: #0e1e15; -webkit-font-smoothing: antialiased;
}
.side {
  background: rgba(14, 30, 21, 0.28);
  -webkit-backdrop-filter: blur(18px) saturate(0.85);
  backdrop-filter: blur(18px) saturate(0.85);
}
.col {
  background: #ffffff; display: flex; flex-direction: column; min-height: 0;
  box-shadow: 0 0 0 1px rgba(14,30,21,.08), 0 30px 80px rgba(14,30,21,.25);
}
.top {
  display: flex; align-items: center; gap: 12px;
  padding: 14px 28px; border-bottom: 1px solid #e1e7dd; background: #fff;
}
.brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; color: #17663d; letter-spacing: -0.01em; }
.brand-dot { width: 22px; height: 22px; border-radius: 8px; background: #17663d; display: grid; place-items: center; color: #fff; font-size: 13px; }
.top-meta { flex: 1; min-width: 0; font-size: 12px; color: #5a6860; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bar { height: 4px; background: #eef1ea; }
.bar > span { display: block; height: 100%; background: #17663d; transition: width .2s; }
.body { flex: 1; overflow-y: auto; padding: 32px 28px 48px; scroll-behavior: smooth; }
.body:focus { outline: none; }

.eyebrow { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; color: #5a6860; }
h1 { font-size: 30px; line-height: 1.15; font-weight: 700; letter-spacing: -0.025em; margin: 10px 0 8px; color: #0e1e15; }
h2 { font-size: 19px; line-height: 1.3; font-weight: 700; letter-spacing: -0.015em; margin: 0 0 10px; color: #0e1e15; }
p { margin: 0; }
.lead { font-size: 15px; line-height: 1.6; color: #2b3a31; }
.muted { color: #5a6860; }
.small { font-size: 12px; }

.section { padding: 26px 0; border-top: 1px solid #e1e7dd; }
.section:first-of-type { border-top: 0; }
.lesson-body p { font-size: 15.5px; line-height: 1.75; color: #111a14; }
.lesson-body .gap { height: 8px; }
.lesson-body .bullet { position: relative; padding-left: 18px; }
.lesson-body .bullet::before { content: ""; position: absolute; left: 4px; top: .72em; width: 6px; height: 6px; border-radius: 50%; background: #17663d; }
.lesson-body .numbered { padding-left: 4px; }
.lesson-body strong { font-weight: 700; color: #000; }
.remember { margin-top: 16px; padding: 14px 16px; border-radius: 14px; background: #f0fbf3; border: 1px solid #cfe9d8; }
.remember .label { font-size: 11px; font-weight: 700; color: #17663d; text-transform: uppercase; letter-spacing: .1em; }
.remember p { margin-top: 4px; font-size: 14.5px; line-height: 1.6; }

.btn {
  appearance: none; border: 0; cursor: pointer; font: inherit; font-weight: 600; font-size: 14px;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 11px 22px; border-radius: 999px; background: #17663d; color: #fff;
  transition: background .15s, transform .1s;
}
.btn:hover { background: #0f4d2c; }
.btn:active { transform: scale(.98); }
.btn:disabled { opacity: .5; cursor: default; }
.btn.ghost { background: #fff; color: #0e1e15; border: 1px solid #e1e7dd; }
.btn.ghost:hover { border-color: #17663d; color: #17663d; }
.btn.small { padding: 7px 14px; font-size: 13px; }
.btn:focus-visible, .choice:focus-visible, input:focus-visible, .card:focus-visible { outline: 2px solid #17663d; outline-offset: 2px; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
.actions.center { justify-content: center; }

.qhead { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: #5a6860; margin-bottom: 14px; }
.prompt { font-size: 21px; line-height: 1.4; font-weight: 600; letter-spacing: -0.01em; margin-bottom: 20px; color: #0e1e15; }
.choices { display: grid; gap: 10px; }
.choice {
  appearance: none; font: inherit; text-align: left; cursor: pointer;
  display: flex; gap: 12px; align-items: flex-start;
  padding: 14px 16px; border-radius: 14px; border: 1.5px solid #e1e7dd; background: #fff;
  font-size: 15px; line-height: 1.5; color: #0e1e15; transition: border-color .15s, background .15s;
}
.choice:hover:not(:disabled) { border-color: #17663d; background: #f7fbf8; }
.choice:disabled { cursor: default; }
.choice .key { flex: none; width: 24px; height: 24px; border-radius: 8px; background: #eef1ea; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: #5a6860; }
.choice.selected { border-color: #17663d; background: #e6f3ea; }
.choice.correct { border-color: #17663d; background: #e6f3ea; }
.choice.correct .key { background: #17663d; color: #fff; }
.choice.wrong { border-color: #b42318; background: #fdf1ef; }
.choice.wrong .key { background: #b42318; color: #fff; }

.feedback { margin-top: 18px; padding: 14px 16px; border-radius: 14px; font-size: 14.5px; line-height: 1.6; }
.feedback.ok { background: #e6f3ea; color: #0f4d2c; }
.feedback.bad { background: #fdf1ef; color: #7a1a12; }
.feedback strong { font-weight: 700; }

input[type=text] {
  width: 100%; font: inherit; font-size: 17px; padding: 13px 16px; border-radius: 14px;
  border: 1.5px solid #e1e7dd; color: #0e1e15; background: #fff;
}
input[type=text].ok { border-color: #17663d; background: #f0fbf3; }
input[type=text].bad { border-color: #b42318; background: #fdf1ef; }
.field { margin-top: 14px; }
.field label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 6px; }

/* Flashcard giữ như trên trang: thẻ lật 3D, mặt trước là từ, mặt sau là nghĩa. */
.scene { perspective: 1400px; }
.card { position: relative; min-height: 360px; transform-style: preserve-3d; transition: transform .5s; cursor: pointer; }
.card.flipped { transform: rotateY(180deg); }
.face {
  position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  border-radius: 24px; border: 1px solid #e1e7dd; background: #fff;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  padding: 32px; text-align: center;
}
.face.back { transform: rotateY(180deg); background: #fbfdfb; }
.word { font-size: 46px; line-height: 1.1; font-weight: 700; letter-spacing: -0.03em; }
.meaning { font-size: 32px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; color: #17663d; }
.chip { display: inline-block; border-radius: 6px; background: #eef1ea; padding: 2px 8px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: #5a6860; }
.speak { width: 40px; height: 40px; border-radius: 50%; border: 0; background: #e6f3ea; color: #17663d; cursor: pointer; font-size: 18px; display: grid; place-items: center; }
.speak:hover { background: #17663d; color: #fff; }
.example { font-style: italic; color: #5a6860; font-size: 14.5px; line-height: 1.6; max-width: 460px; }

.center-box { text-align: center; padding: 40px 0; }
.big-num { font-size: 56px; font-weight: 700; letter-spacing: -0.03em; color: #17663d; line-height: 1; }
.badge { width: 64px; height: 64px; border-radius: 20px; margin: 0 auto; background: #e6f3ea; color: #17663d; display: grid; place-items: center; font-size: 30px; }
.list { margin-top: 20px; text-align: left; display: grid; gap: 8px; }
.list .item { padding: 12px 14px; border-radius: 12px; background: #fdf1ef; font-size: 14px; line-height: 1.5; }
.results { margin-top: 22px; text-align: left; display: grid; gap: 8px; list-style: none; padding: 0; }
.results li { display: flex; gap: 12px; align-items: flex-start; padding: 11px 14px; border-radius: 12px; border: 1px solid #e1e7dd; background: #fff; }
.results li.bad { border-color: #f0c7c1; background: #fdf1ef; }
.results .mark { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: #fff; background: #17663d; margin-top: 1px; }
.results li.bad .mark { background: #b42318; }
.results .term { font-weight: 600; color: #0e1e15; }
.results li.bad .term { color: #b42318; }
.results .sub { font-size: 13.5px; color: #5a6860; line-height: 1.5; }
.results li.bad .sub { color: #0e1e15; }
.results .yours { font-size: 12.5px; color: #b42318; margin-top: 2px; }
.result-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.result-head .big-num { font-size: 44px; }
.spinner { width: 28px; height: 28px; border-radius: 50%; border: 3px solid #e6f3ea; border-top-color: #17663d; margin: 60px auto 14px; animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 760px) {
  .root { grid-template-columns: 0 1fr 0; }
  .body { padding: 24px 18px 40px; }
  .top { padding: 12px 18px; }
  .word { font-size: 38px; }
}
@media (prefers-reduced-motion: reduce) {
  .card, .bar > span, .btn { transition: none; }
  .body { scroll-behavior: auto; }
  .spinner { animation-duration: 2s; }
}
`;

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "class") el.className = value;
      else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
      else if (key === "html") continue;
      else el.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      el.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return el;
  }

  /** Giống LessonBody trên trang: dòng "- " là gạch đầu dòng, **đậm** là nhấn mạnh. */
  function inline(text) {
    return text
      .split(/(\*\*[^*]+\*\*)/g)
      .filter(Boolean)
      .map((part) =>
        part.startsWith("**") && part.endsWith("**") ? h("strong", null, part.slice(2, -2)) : part,
      );
  }

  function lessonBody(body) {
    return h(
      "div",
      { class: "lesson-body" },
      body.split("\n").map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return h("div", { class: "gap" });
        if (trimmed.startsWith("- ")) return h("p", { class: "bullet" }, inline(trimmed.slice(2)));
        if (/^\d+\.\s/.test(trimmed)) return h("p", { class: "numbered" }, inline(trimmed));
        return h("p", null, inline(trimmed));
      }),
    );
  }

  // Chọn giọng giống hệt src/lib/speech.ts của web, để phát âm trùng nhau.
  // Sửa một bên thì sửa cả bên kia.
  let cachedVoices = null;

  function refreshVoices() {
    try {
      const list = speechSynthesis.getVoices();
      if (list.length > 0) cachedVoices = list;
    } catch {
      /* trình duyệt không hỗ trợ đọc */
    }
  }

  // Chrome nạp danh sách giọng bất đồng bộ. Dùng addEventListener để không
  // ghi đè onvoiceschanged của trang đang xem.
  if (typeof speechSynthesis !== "undefined") {
    refreshVoices();
    speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
  }

  const VOICE_PREFERENCES = [
    (v) => /(Samantha|Ava|Evan|Allison|Serena|Daniel|Karen|Moira|Tessa|Kate|Oliver|Siri)/i.test(v.name),
    (v) => /Microsoft .* Online \(Natural\) - English/i.test(v.name),
    (v) => v.name === "Google US English",
    (v) => v.name === "Google UK English Female",
    (v) => v.name === "Google UK English Male",
  ];

  function pickBestVoice() {
    const pool = (cachedVoices ?? []).filter(
      (v) => v.lang.toLowerCase().startsWith("en") && !/espeak/i.test(v.name),
    );
    if (pool.length === 0) return null;
    for (const matches of VOICE_PREFERENCES) {
      const found = pool.find(matches);
      if (found) return found;
    }
    return (
      pool.find((v) => v.localService) ??
      pool.find((v) => v.lang.toLowerCase() === "en-us") ??
      pool.find((v) => v.lang.toLowerCase() === "en-gb") ??
      pool[0] ??
      null
    );
  }

  function speak(word) {
    try {
      const value = String(word ?? "").trim();
      if (!value) return;
      refreshVoices();
      const utterance = new SpeechSynthesisUtterance(value);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      const voice = pickBestVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
      speechSynthesis.resume();
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    } catch {
      /* trình duyệt không hỗ trợ đọc */
    }
  }

  function call(path, method, body) {
    return chrome.runtime.sendMessage({ type: "eg:api", path, method, body });
  }

  function normalize(value) {
    return value.trim().toLowerCase().replace(/\s+/g, " ");
  }

  const TRACK_LABEL = { grammar: "Ngữ pháp", vocabulary: "Từ vựng" };

  // ---------------------------------------------------------------------------
  // Shell
  // ---------------------------------------------------------------------------

  let host = null;
  let ui = null;
  let savedOverflow = "";

  // Giống web (useChoiceKeys): số 1–9 chọn đáp án trên mọi màn trắc nghiệm.
  // Bắt ở pha capture của window để chạy trước phím tắt của trang (YouTube...).
  function onChoiceKey(event) {
    if (!ui || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!/^[1-9]$/.test(event.key)) return;
    const target = event.composedPath()[0];
    if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
    const choice = ui.body.querySelectorAll(".choice")[Number(event.key) - 1];
    if (!choice) return;
    event.preventDefault();
    event.stopPropagation();
    if (choice.disabled) return;
    choice.click();
    // Đáp án đã chọn xong thì chuyển focus sang nút chính để Enter đi tiếp.
    ui?.body.querySelector(".actions .btn:not(:disabled)")?.focus({ preventScroll: true });
  }

  function mount() {
    host = document.createElement("eg-growth-overlay");
    const shadow = host.attachShadow({ mode: "open" });
    // Chặn phím tắt của trang (YouTube, Gmail...) khi đang gõ trong lớp học.
    for (const type of ["keydown", "keyup", "keypress"]) {
      host.addEventListener(type, (event) => event.stopPropagation());
    }

    const meta = h("div", { class: "top-meta" });
    const fill = h("span", { style: "width:0%" });
    const body = h("div", { class: "body", tabindex: "-1" });
    const closeBtn = h("button", { class: "btn ghost small", type: "button", onclick: close }, "Để sau");

    shadow.append(
      h("style", null, CSS),
      h(
        "div",
        { class: "root", role: "dialog", "aria-modal": "true", "aria-label": "Bài học eng-growth" },
        h("div", { class: "side", onclick: () => {} }),
        h(
          "main",
          { class: "col" },
          h("div", { class: "top" }, h("div", { class: "brand" }, h("span", { class: "brand-dot", "aria-hidden": "true" }, "🌱"), "eng-growth"), meta, closeBtn),
          h("div", { class: "bar" }, fill),
          body,
        ),
        h("div", { class: "side" }),
      ),
    );

    document.documentElement.append(host);
    savedOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    window.addEventListener("keydown", onChoiceKey, true);

    ui = {
      body,
      closeBtn,
      setMeta: (text) => (meta.textContent = text),
      setProgress: (percent) => (fill.style.width = `${Math.max(0, Math.min(100, percent))}%`),
      render: (...nodes) => {
        body.replaceChildren(...nodes.flat(2).filter((node) => node !== null && node !== undefined && node !== false));
        body.scrollTop = 0;
        const focusable = body.querySelector("input, .choice, .card, .btn");
        (focusable || body).focus({ preventScroll: true });
      },
    };
  }

  function close() {
    if (!host) return;
    window.removeEventListener("keydown", onChoiceKey, true);
    host.remove();
    host = null;
    ui = null;
    document.documentElement.style.overflow = savedOverflow;
    speechSynthesis?.cancel?.();
    window.__egOnClose?.();
  }

  function loading(text = "Đang tải bài học...") {
    ui.render(h("div", { class: "center-box" }, h("div", { class: "spinner" }), h("p", { class: "muted small" }, text)));
  }

  function errorView(result) {
    if (result?.status === 401) {
      chrome.storage.local.get({ apiBase: "https://english.sanbong.cloud" }).then(({ apiBase }) => {
        ui?.render(
          h(
            "div",
            { class: "center-box" },
            h("div", { class: "badge", "aria-hidden": "true" }, "🔑"),
            h("h2", { style: "margin-top:18px" }, "Bạn chưa đăng nhập"),
            h("p", { class: "lead muted" }, "Đăng nhập eng-growth trên trình duyệt này, rồi bấm nhắc lại từ biểu tượng tiện ích."),
            h("div", { class: "actions center" }, h("a", { class: "btn", href: `${apiBase}/login`, target: "_blank", rel: "noopener" }, "Mở trang đăng nhập")),
          ),
        );
      });
      return;
    }
    ui.render(
      h(
        "div",
        { class: "center-box" },
        h("h2", null, "Chưa tải được bài học"),
        h("p", { class: "lead muted" }, "Kiểm tra kết nối mạng rồi thử lại."),
        h("div", { class: "actions center" }, h("button", { class: "btn", type: "button", onclick: () => start() }, "Thử lại")),
      ),
    );
  }

  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function finished() {
    chrome.runtime.sendMessage({ type: "eg:done" }).catch(() => {});
  }

  // ---------------------------------------------------------------------------
  // Entry
  // ---------------------------------------------------------------------------

  async function open(focus, track) {
    if (host) return;
    mount();
    await start(focus, track);
  }

  /** Bài tiếp theo của track được chọn; máy chủ cũ chưa có nextLessons thì dùng nextLesson. */
  function pickLesson(data, track) {
    const lessons = data.nextLessons;
    if (!lessons) return data.nextLesson;
    if (track && lessons[track]) return lessons[track];
    return data.nextLesson || lessons.grammar || lessons.vocabulary;
  }

  async function start(focus, track) {
    loading();
    const summary = await call("/api/ext/summary");
    if (!summary?.ok) return errorView(summary);
    const data = summary.data;
    const mode = focus && focus !== "done" ? focus : data.focus;
    const next = mode === "lesson" ? pickLesson(data, track) : null;

    if (next) {
      const lesson = await call(`/api/ext/lessons/${next.id}`);
      if (!lesson?.ok) return errorView(lesson);
      // Ghi lại track vừa học để lần nhắc sau đổi sang track còn lại.
      chrome.storage.local.set({ lastTrack: lesson.data.track }).catch(() => {});
      ui.setMeta(`${TRACK_LABEL[lesson.data.track]} · ${lesson.data.level.code} · ${lesson.data.title}`);
      if (lesson.data.track === "vocabulary" && lesson.data.vocab.length > 0) return vocabFlow(lesson.data);
      return grammarRead(lesson.data);
    }

    if (mode === "review" || (mode === "lesson" && data.review.total > 0)) {
      const review = await call("/api/ext/review");
      if (!review?.ok) return errorView(review);
      return reviewFlow(review.data);
    }

    allDone(data);
  }

  function allDone(data) {
    ui.setMeta("Hôm nay");
    ui.setProgress(100);
    ui.render(
      h(
        "div",
        { class: "center-box" },
        h("div", { class: "badge", "aria-hidden": "true" }, "🌿"),
        h("h2", { style: "margin-top:18px" }, "Hôm nay đã xong"),
        h("p", { class: "lead muted" }, `Mục tiêu đạt ${data.dailyGoal.percent}% và không còn mục nào cần ôn. Hẹn bạn ngày mai.`),
        h("div", { class: "actions center" }, h("button", { class: "btn", type: "button", onclick: close }, "Đóng")),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // Grammar: đọc bài theo chiều dọc, rồi làm trắc nghiệm
  // ---------------------------------------------------------------------------

  function grammarRead(lesson) {
    ui.setProgress(0);
    const count = lesson.questions.length;
    ui.render(
      h("div", { class: "eyebrow" }, `${TRACK_LABEL.grammar} · ${lesson.level.code} · ${lesson.estimatedMinutes} phút`),
      h("h1", null, lesson.title),
      lesson.summary ? h("p", { class: "lead muted" }, lesson.summary) : null,
      h(
        "div",
        { style: "margin-top:18px" },
        lesson.sections.map((section) =>
          h(
            "section",
            { class: "section" },
            h("h2", null, section.title),
            lessonBody(section.body),
            section.remember
              ? h("div", { class: "remember" }, h("div", { class: "label" }, "Ghi nhớ"), h("p", null, section.remember))
              : null,
          ),
        ),
      ),
      h(
        "div",
        { class: "actions" },
        count > 0
          ? h("button", { class: "btn", type: "button", onclick: () => choiceQuiz(lesson, { onDone: (answers) => submitQuiz(lesson, answers) }) }, `Làm bài tập (${count} câu) →`)
          : h("button", { class: "btn", type: "button", onclick: close }, "Đã đọc xong"),
      ),
    );
  }

  /**
   * Trắc nghiệm từng câu: chọn đáp án rồi bấm "Kiểm tra" mới chấm qua /answer. Dùng cho bài
   * ngữ pháp và phần trắc nghiệm của bài kiểm tra từ vựng.
   */
  function choiceQuiz(lesson, { onDone, label = "Bài tập" }) {
    const questions = lesson.questions;
    const answers = {};
    let index = 0;

    function show() {
      const question = questions[index];
      ui.setProgress((index / questions.length) * 100);
      // Chọn đáp án chỉ đánh dấu; bấm "Kiểm tra" (hoặc Enter) mới chấm.
      let selected = null;
      let checked = false;
      const feedback = h("div");
      const nextBtn = h("button", { class: "btn", type: "button", disabled: true }, "Kiểm tra");

      const buttons = question.choices.map((choice, i) =>
        h(
          "button",
          {
            class: "choice",
            type: "button",
            onclick: () => {
              if (checked) return;
              selected = i;
              buttons.forEach((b, j) => b.classList.toggle("selected", j === i));
              nextBtn.disabled = false;
            },
          },
          h("span", { class: "key" }, i + 1),
          h("span", null, choice.label),
        ),
      );

      nextBtn.addEventListener("click", async () => {
        if (checked) return index + 1 < questions.length ? (index++, show()) : onDone(answers);
        if (selected === null) return;
        checked = true;
        nextBtn.disabled = true;
        const choice = question.choices[selected];
        answers[question.id] = choice.id;
        buttons.forEach((b) => (b.disabled = true));
        const result = await call(`/api/lessons/${lesson.id}/answer`, "POST", { questionId: question.id, choiceId: choice.id });
        if (result?.ok) {
          const r = result.data;
          buttons.forEach((b, j) => {
            const id = question.choices[j].id;
            if (id === r.correctChoiceId) b.classList.add("correct");
            else if (id === choice.id) b.classList.add("wrong");
          });
          feedback.replaceChildren(
            h(
              "div",
              { class: `feedback ${r.correct ? "ok" : "bad"}` },
              h("strong", null, r.correct ? "Chính xác. " : `Chưa đúng. Đáp án: ${r.correctLabel}. `),
              r.explanation ? inline(r.explanation) : null,
            ),
          );
        }
        nextBtn.textContent = index + 1 < questions.length ? "Câu tiếp →" : "Nộp bài";
        nextBtn.disabled = false;
        nextBtn.focus();
      });

      ui.render(
        h("div", { class: "qhead" }, h("span", null, `${label} · Câu ${index + 1}/${questions.length}`), h("span", null, "Chọn một đáp án")),
        h("div", { class: "prompt" }, inline(question.prompt)),
        h("div", { class: "choices" }, buttons),
        feedback,
        h("div", { class: "actions" }, nextBtn),
      );
    }

    show();
  }

  async function submitQuiz(lesson, answers, writtenAnswers) {
    ui.setProgress(100);
    loading("Đang nộp bài...");
    const result = await call(`/api/lessons/${lesson.id}/quiz`, "POST", { answers, writtenAnswers });
    if (!result?.ok) return errorView(result);
    const r = result.data;
    finished();

    const wrong = [
      ...r.details.filter((d) => !d.correct).map((d) => `${d.prompt} → ${d.correctLabel}`),
      ...(r.writtenDetails || []).filter((d) => !d.correct).map((d) => `${d.prompt} → ${d.expectedAnswer}${d.answer ? ` (bạn viết: ${d.answer})` : ""}`),
    ];

    ui.render(
      h(
        "div",
        { class: "center-box" },
        h("div", { class: "big-num" }, `${r.score}/${r.total}`),
        h("h2", { style: "margin-top:14px" }, r.passed ? "Bạn đã qua bài này" : "Chưa đạt 70%, thử lại nhé"),
        h(
          "p",
          { class: "lead muted" },
          r.xpAwarded > 0 ? `+${r.xpAwarded} XP. ` : "",
          wrong.length ? "Các câu sai đã vào lịch ôn tập." : "Đúng hết, rất chắc tay.",
        ),
        wrong.length ? h("div", { class: "list" }, wrong.map((text) => h("div", { class: "item" }, inline(text)))) : null,
        h(
          "div",
          { class: "actions center" },
          r.passed
            ? h("button", { class: "btn ghost", type: "button", onclick: () => start("lesson", lesson.track === "grammar" ? "vocabulary" : "grammar") }, "Bài tiếp theo")
            : h("button", { class: "btn ghost", type: "button", onclick: () => start("lesson", lesson.track) }, "Làm lại"),
          h("button", { class: "btn", type: "button", onclick: close }, "Đóng"),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // Vocabulary: flashcard + bài tập nhỏ cho từng từ, rồi bài kiểm tra
  // ---------------------------------------------------------------------------

  function vocabFlow(lesson) {
    const words = lesson.vocab;
    const exercises = lesson.exercises;
    let index = 0;

    function card() {
      const entry = words[index];
      ui.setProgress((index / words.length) * 100);
      const cardEl = h("div", { class: "card", role: "button", tabindex: "0", "aria-label": "Lật thẻ từ vựng" });
      const flip = () => cardEl.classList.toggle("flipped");
      cardEl.addEventListener("click", flip);
      cardEl.addEventListener("keydown", (event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          if (cardEl.classList.contains("flipped") && event.key === "Enter") exercise();
          else flip();
        }
      });

      const stop = (fn) => (event) => {
        event.stopPropagation();
        fn();
      };

      cardEl.append(
        h(
          "div",
          { class: "face" },
          h("div", { class: "eyebrow" }, "Từ vựng"),
          h("div", { class: "word" }, entry.word),
          h("div", null, entry.wordForm ? h("span", { class: "chip" }, entry.wordForm) : null, entry.ipa ? h("span", { class: "muted small", style: "margin-left:8px" }, entry.ipa) : null),
          h("button", { class: "speak", type: "button", "aria-label": `Nghe ${entry.word}`, onclick: stop(() => speak(entry.word)) }, "🔊"),
          h("button", { class: "btn", type: "button", onclick: stop(flip) }, "Xem nghĩa"),
          h("p", { class: "muted small" }, "Bấm thẻ hoặc phím Space để lật."),
        ),
        h(
          "div",
          { class: "face back" },
          h("div", { class: "eyebrow", style: "color:#17663d" }, "Nghĩa"),
          h("div", { class: "meaning" }, entry.meaningVi),
          entry.meaningEn ? h("p", { class: "muted small" }, entry.meaningEn) : null,
          entry.example ? h("p", { class: "example" }, `“${entry.example}”`) : null,
          h("button", { class: "btn", type: "button", onclick: stop(exercise) }, "Làm bài tập →"),
        ),
      );

      ui.render(
        h("div", { class: "qhead" }, h("span", null, `Từ ${index + 1}/${words.length}`), h("span", null, "Lật thẻ để xem nghĩa")),
        h("div", { class: "scene" }, cardEl),
      );
      speak(entry.word);
    }

    function exercise() {
      const ex = exercises[index];
      ui.setProgress(((index + 0.5) / words.length) * 100);
      let checked = false;
      let selected = null;
      const feedback = h("div");
      const goNext = () => {
        if (index + 1 < words.length) {
          index++;
          card();
        } else complete();
      };
      const nextBtn = h("button", { class: "btn", type: "button", disabled: true }, "Kiểm tra");

      let content;
      let isCorrect;
      if (ex.kind === "mcq") {
        const buttons = ex.choices.map((label, i) =>
          h(
            "button",
            {
              class: "choice",
              type: "button",
              onclick: () => {
                if (checked) return;
                selected = i;
                buttons.forEach((b, j) => b.classList.toggle("selected", j === i));
                nextBtn.disabled = false;
              },
            },
            h("span", { class: "key" }, i + 1),
            h("span", null, label),
          ),
        );
        content = [h("div", { class: "prompt" }, `“${ex.word}” nghĩa là gì?`), h("div", { class: "choices" }, buttons)];
        isCorrect = () => selected === ex.correctIndex;
        nextBtn.addEventListener("click", () => {
          if (!checked) {
            checked = true;
            buttons.forEach((b, j) => {
              b.disabled = true;
              if (j === ex.correctIndex) b.classList.add("correct");
              else if (j === selected) b.classList.add("wrong");
            });
            showFeedback();
          } else goNext();
        });
      } else {
        const input = h("input", { type: "text", autocomplete: "off", spellcheck: "false", placeholder: "Gõ từ tiếng Anh", "aria-label": "Từ tiếng Anh" });
        input.addEventListener("input", () => (nextBtn.disabled = !input.value.trim()));
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !nextBtn.disabled) nextBtn.click();
        });
        content = [
          h("div", { class: "prompt" }, ex.blank ? ex.blank : `Từ tiếng Anh nào nghĩa là “${ex.meaningVi}”?`),
          ex.blank ? h("p", { class: "muted", style: "margin:-8px 0 14px" }, `Gợi ý: ${ex.meaningVi}`) : null,
          input,
        ];
        isCorrect = () => normalize(input.value) === normalize(ex.word);
        nextBtn.addEventListener("click", () => {
          if (!checked) {
            checked = true;
            input.readOnly = true;
            input.classList.add(isCorrect() ? "ok" : "bad");
            showFeedback();
          } else goNext();
        });
      }

      function showFeedback() {
        const ok = isCorrect();
        feedback.replaceChildren(
          h("div", { class: `feedback ${ok ? "ok" : "bad"}` }, h("strong", null, ok ? "Chính xác. " : "Chưa đúng. "), `${ex.word}: ${ex.meaningVi}`),
        );
        nextBtn.textContent = index + 1 < words.length ? "Từ tiếp theo →" : "Hoàn thành";
        nextBtn.disabled = false;
        nextBtn.focus();
      }

      ui.render(
        h("div", { class: "qhead" }, h("span", null, `Từ ${index + 1}/${words.length} · ${ex.kind === "mcq" ? "Trắc nghiệm" : "Điền vào chỗ trống"}`), h("span", null, ex.kind === "mcq" ? "Chọn nghĩa đúng" : "Gõ từ tiếng Anh")),
        content,
        feedback,
        h("div", { class: "actions" }, nextBtn),
      );
    }

    async function complete() {
      ui.setProgress(100);
      loading("Đang ghi nhận tiến độ...");
      const result = await call(`/api/lessons/${lesson.id}/complete`, "POST");
      if (result?.ok) finished();
      const xp = result?.ok ? result.data.xpAwarded : 0;
      const hasExam = lesson.questions.length > 0 || lesson.writtenPrompts.length > 0;

      ui.render(
        h(
          "div",
          { class: "center-box" },
          h("div", { class: "badge", "aria-hidden": "true" }, "🎉"),
          h("h2", { style: "margin-top:18px" }, `Đã học xong ${words.length} từ`),
          h(
            "p",
            { class: "lead muted" },
            !result?.ok
              ? "Chưa ghi nhận được tiến độ. Hãy kiểm tra kết nối."
              : xp > 0
                ? `+${xp} XP. Các từ đã vào lịch ôn tập.`
                : "Các từ vừa học sẽ xuất hiện trong mục Ôn tập.",
          ),
          h(
            "div",
            { class: "actions center" },
            hasExam ? h("button", { class: "btn", type: "button", onclick: () => vocabExam(lesson) }, "Làm bài kiểm tra →") : null,
            h("button", { class: hasExam ? "btn ghost" : "btn", type: "button", onclick: close }, "Đóng"),
          ),
        ),
      );
    }

    card();
  }

  /** Bài kiểm tra từ vựng như trên trang: trắc nghiệm, rồi tự luận Việt → Anh, rồi Anh → Việt. */
  function vocabExam(lesson) {
    const writtenAnswers = {};
    const steps = [
      { direction: "vi-en", title: "Việt → Anh", hint: "Gõ từ tiếng Anh cho mỗi nghĩa" },
      { direction: "en-vi", title: "Anh → Việt", hint: "Gõ nghĩa tiếng Việt cho mỗi từ" },
    ].filter((step) => lesson.writtenPrompts.some((p) => p.direction === step.direction));

    function written(stepIndex, answers) {
      const step = steps[stepIndex];
      if (!step) return submitQuiz(lesson, answers, lesson.writtenPrompts.length ? writtenAnswers : undefined);
      const prompts = lesson.writtenPrompts.filter((p) => p.direction === step.direction);
      ui.setProgress(60 + stepIndex * 20);

      const inputs = prompts.map((prompt) => {
        const key = `${prompt.vocabId}:${prompt.direction}`;
        const input = h("input", { type: "text", autocomplete: "off", spellcheck: "false", value: writtenAnswers[key] || "" });
        input.addEventListener("input", () => (writtenAnswers[key] = input.value));
        return h("div", { class: "field" }, h("label", null, prompt.prompt), input);
      });

      ui.render(
        h("div", { class: "qhead" }, h("span", null, `Tự luận · ${step.title}`), h("span", null, `${prompts.length} câu`)),
        h("div", { class: "prompt" }, step.hint),
        inputs,
        h(
          "div",
          { class: "actions" },
          h("button", { class: "btn", type: "button", onclick: () => written(stepIndex + 1, answers) }, stepIndex + 1 < steps.length ? "Phần tiếp →" : "Nộp bài"),
        ),
      );
    }

    if (lesson.questions.length > 0) {
      choiceQuiz(lesson, { label: "Kiểm tra", onDone: (answers) => written(0, answers) });
    } else {
      written(0, {});
    }
  }

  // ---------------------------------------------------------------------------
  // Review: từ đến hạn (gõ đáp án) rồi câu sai cần ôn (trắc nghiệm)
  // ---------------------------------------------------------------------------

  // retryQueue: làm lại ngay các mục vừa sai ở vòng trước, không tải lại từ máy chủ.
  function reviewFlow(data, retryQueue) {
    const queue = retryQueue || [
      ...data.vocab.map((item) => ({ kind: "vocab", item })),
      ...data.questions.map((item) => ({ kind: "question", item })),
    ];
    if (queue.length === 0) return allDone({ dailyGoal: { percent: 100 } });

    let index = 0;
    let correctCount = 0;
    const results = [];
    ui.setMeta(
      retryQueue
        ? `Làm lại · ${queue.length} mục sai`
        : `Ôn tập · ${data.dueVocab} từ, ${data.dueQuestions} câu đến hạn`,
    );

    function next() {
      index++;
      if (index < queue.length) show();
      else done();
    }

    function show() {
      const { kind, item } = queue[index];
      ui.setProgress((index / queue.length) * 100);
      const feedback = h("div");
      const nextBtn = h("button", { class: "btn", type: "button", disabled: true }, "Kiểm tra");
      const head = h("div", { class: "qhead" }, h("span", null, `Ôn tập · ${index + 1}/${queue.length}`), h("span", null, kind === "vocab" ? item.levelName : item.lesson.title));

      if (kind === "vocab") {
        const enVi = item.direction === "en-vi";
        const input = h("input", { type: "text", autocomplete: "off", spellcheck: "false", placeholder: enVi ? "Gõ nghĩa tiếng Việt" : "Gõ từ tiếng Anh", "aria-label": "Câu trả lời" });
        let checked = false;
        input.addEventListener("input", () => (nextBtn.disabled = !input.value.trim() && !checked));
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !nextBtn.disabled) nextBtn.click();
        });
        nextBtn.addEventListener("click", async () => {
          if (checked) return next();
          checked = true;
          nextBtn.disabled = true;
          input.readOnly = true;
          const result = await call("/api/review/vocab", "POST", { itemId: item.id, answer: input.value });
          if (result?.ok) {
            const r = result.data;
            // Giống web: đọc từ tiếng Anh sau khi kiểm tra (tránh lộ đáp án trước).
            speak(enVi ? item.prompt : r.expectedAnswer);
            if (r.correct) correctCount++;
            results.push({
              entry: queue[index],
              correct: r.correct,
              term: enVi ? item.prompt : r.expectedAnswer,
              ipa: item.ipa,
              sub: enVi ? r.expectedAnswer : item.prompt,
              yours: input.value.trim(),
            });
            input.classList.add(r.correct ? "ok" : "bad");
            feedback.replaceChildren(
              h(
                "div",
                { class: `feedback ${r.correct ? "ok" : "bad"}` },
                h("strong", null, r.correct ? `Chính xác, lên ${r.levelName}. ` : `Chưa đúng. Đáp án: ${r.expectedAnswer}. `),
                r.explanation || "",
              ),
            );
          }
          nextBtn.textContent = index + 1 < queue.length ? "Tiếp →" : "Xong";
          nextBtn.disabled = false;
          nextBtn.focus();
        });

        ui.render(
          head,
          h("p", { class: "muted small", style: "margin-bottom:6px" }, enVi ? "Từ này nghĩa là gì?" : "Từ tiếng Anh nào có nghĩa:"),
          h("div", { class: "prompt" }, item.prompt, item.ipa ? h("span", { class: "muted small", style: "margin-left:10px;font-weight:400" }, item.ipa) : null),
          enVi ? h("div", { style: "margin:-8px 0 14px" }, h("button", { class: "speak", type: "button", "aria-label": "Nghe", onclick: () => speak(item.prompt) }, "🔊")) : null,
          input,
          feedback,
          h("div", { class: "actions" }, nextBtn),
        );
        return;
      }

      // Chọn đáp án chỉ đánh dấu; bấm "Kiểm tra" (hoặc Enter) mới chấm.
      let selected = null;
      let checked = false;
      const buttons = item.question.choices.map((choice, i) =>
        h(
          "button",
          {
            class: "choice",
            type: "button",
            onclick: () => {
              if (checked) return;
              selected = i;
              buttons.forEach((b, j) => b.classList.toggle("selected", j === i));
              nextBtn.disabled = false;
            },
          },
          h("span", { class: "key" }, i + 1),
          h("span", null, choice.label),
        ),
      );
      nextBtn.addEventListener("click", async () => {
        if (checked) return next();
        if (selected === null) return;
        checked = true;
        nextBtn.disabled = true;
        const choice = item.question.choices[selected];
        buttons.forEach((b) => (b.disabled = true));
        const result = await call("/api/review", "POST", { itemId: item.id, choiceId: choice.id });
        if (result?.ok) {
          const r = result.data;
          if (r.correct) correctCount++;
          results.push({
            entry: queue[index],
            correct: r.correct,
            term: item.question.prompt,
            sub: `Đáp án: ${r.correctLabel}`,
            yours: choice.label,
          });
          buttons.forEach((b, j) => {
            const id = item.question.choices[j].id;
            if (id === r.correctChoiceId) b.classList.add("correct");
            else if (id === choice.id) b.classList.add("wrong");
          });
          feedback.replaceChildren(
            h(
              "div",
              { class: `feedback ${r.correct ? "ok" : "bad"}` },
              h("strong", null, r.correct ? (r.mastered ? "Chính xác, câu này đã thuộc. " : `Chính xác, ôn lại sau ${r.intervalDays} ngày. `) : `Chưa đúng. Đáp án: ${r.correctLabel}. `),
              r.explanation ? inline(r.explanation) : null,
            ),
          );
        }
        nextBtn.textContent = index + 1 < queue.length ? "Tiếp →" : "Xong";
        nextBtn.disabled = false;
        nextBtn.focus();
      });

      ui.render(head, h("div", { class: "prompt" }, inline(item.question.prompt)), h("div", { class: "choices" }, buttons), feedback, h("div", { class: "actions" }, nextBtn));
    }

    function resultRow(row) {
      return h(
        "li",
        { class: row.correct ? "" : "bad" },
        h("span", { class: "mark", "aria-label": row.correct ? "Đúng" : "Sai" }, row.correct ? "✓" : "✕"),
        h(
          "div",
          null,
          h("div", null, h("span", { class: "term" }, inline(row.term)), row.ipa ? h("span", { class: "muted small", style: "margin-left:8px" }, row.ipa) : null),
          h("div", { class: "sub" }, row.sub),
          row.correct ? null : h("div", { class: "yours" }, `Bạn trả lời: ${row.yours || "(để trống)"}`),
        ),
      );
    }

    function done() {
      ui.setProgress(100);
      finished();
      // Mục sai được hẹn lại ngay, nên "còn đến hạn" chỉ tính những mục chưa tải về.
      const remaining = data.dueVocab + data.dueQuestions - data.vocab.length - data.questions.length;
      const wrongEntries = results.filter((row) => !row.correct).map((row) => row.entry);
      const wrong = wrongEntries.length;
      const retryBtn = wrong
        ? h(
            "button",
            { class: "btn", type: "button", onclick: () => reviewFlow(data, shuffle(wrongEntries)) },
            `Làm lại ${wrong} mục sai`,
          )
        : null;
      ui.render(
        h(
          "div",
          { class: "result-head" },
          h(
            "div",
            null,
            h("h2", null, retryQueue ? "Xong vòng làm lại" : "Xong một lượt ôn"),
            h(
              "p",
              { class: "lead muted" },
              wrong > 0 ? `Sai ${wrong} mục, tô đỏ bên dưới. ` : "Đúng hết lượt này. ",
              remaining > 0 ? `Còn ${remaining} mục đến hạn hôm nay.` : "Đã ôn hết các mục đến hạn hôm nay.",
            ),
          ),
          h("div", { class: "big-num" }, `${correctCount}/${queue.length}`),
        ),
        h("ul", { class: "results", "aria-label": "Các mục đã ôn" }, results.map(resultRow)),
        h(
          "div",
          { class: "actions" },
          remaining > 0 ? h("button", { class: "btn ghost", type: "button", onclick: () => start("review") }, "Ôn tiếp") : null,
          h("button", { class: wrong ? "btn ghost" : "btn", type: "button", onclick: close }, "Đóng"),
          retryBtn,
        ),
      );
      // Enter ngay sau khi xem kết quả = làm lại các mục sai.
      retryBtn?.focus();
    }

    show();
  }

  // ---------------------------------------------------------------------------

  window.__egOverlay = { open, close };
  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "eg:open") void open(message.focus, message.track);
  });
})();
