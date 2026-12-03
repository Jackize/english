// Giả lập chrome.* API với dữ liệu mẫu để xem giao diện overlay/popup ngoài extension.
// Chỉ dùng khi phát triển (mở extension/dev/preview.html trực tiếp trong trình duyệt).
(() => {
  const params = new URLSearchParams(location.search);
  const scenario = params.get("focus") || "lesson";
  const track = params.get("track") || "grammar";

  const grammarLesson = {
    id: "g1", title: "Thì hiện tại đơn (Present Simple)", summary: "Dùng để nói về thói quen, sự thật hiển nhiên và lịch trình cố định.",
    xp: 10, estimatedMinutes: 10, track: "grammar", level: { code: "A1", name: "Hạt giống", tagline: "" }, topic: null,
    sections: [
      { id: "s1", title: "Khi nào dùng?", body: "- Thói quen hằng ngày: **I drink coffee every morning.**\n- Sự thật hiển nhiên: **Water boils at 100°C.**\n- Lịch trình cố định: **The train leaves at 7 a.m.**", remember: "Thấy every day, usually, always, often → nghĩ ngay tới hiện tại đơn." },
      { id: "s2", title: "Cấu trúc", body: "Khẳng định: **S + V(s/es)**\nPhủ định: **S + do/does + not + V**\nNghi vấn: **Do/Does + S + V?**\n\n1. He **works** in a bank.\n2. She **doesn't like** tea.\n3. **Do** you **speak** English?", remember: "Chủ ngữ he/she/it: động từ thêm s/es." },
      { id: "s3", title: "Cách thêm s/es", body: "- Thêm **es** với động từ tận cùng o, s, x, z, ch, sh: goes, watches.\n- Phụ âm + y → **ies**: study → studies.\n- Còn lại thêm **s**: plays, reads.", remember: null },
    ],
    vocab: [], exercises: [], writtenPrompts: [],
    questions: [
      { id: "q1", prompt: "She ___ to school by bus every day.", order: 0, choices: [{ id: "a", label: "go" }, { id: "b", label: "goes" }, { id: "c", label: "going" }, { id: "d", label: "is go" }] },
      { id: "q2", prompt: "___ your brother play football?", order: 1, choices: [{ id: "e", label: "Do" }, { id: "f", label: "Is" }, { id: "g", label: "Does" }, { id: "h", label: "Are" }] },
    ],
    progress: { completed: false, bestScore: 0, quizTotal: 2, attempts: 0 },
  };
  const correct = { q1: "b", q2: "g" };

  const vocab = [
    { id: "v1", word: "commute", ipa: "/kəˈmjuːt/", wordForm: "verb", meaningVi: "đi lại (đi làm) hằng ngày", meaningEn: "travel regularly to work", example: "I commute to work by train." },
    { id: "v2", word: "deadline", ipa: "/ˈdedlaɪn/", wordForm: "noun", meaningVi: "hạn chót", meaningEn: null, example: "The deadline for the report is Friday." },
    { id: "v3", word: "colleague", ipa: "/ˈkɒliːɡ/", wordForm: "noun", meaningVi: "đồng nghiệp", meaningEn: null, example: "My colleague helped me with the project." },
  ];
  const vocabLesson = {
    ...grammarLesson, id: "v-lesson", title: "Công việc hằng ngày", track: "vocabulary", sections: [], vocab,
    exercises: [
      { kind: "mcq", word: "commute", meaningVi: vocab[0].meaningVi, choices: ["hạn chót", "đi lại (đi làm) hằng ngày", "đồng nghiệp"], correctIndex: 1 },
      { kind: "fill", word: "deadline", meaningVi: "hạn chót", example: vocab[1].example, blank: "The ______ for the report is Friday." },
      { kind: "mcq", word: "colleague", meaningVi: "đồng nghiệp", choices: ["đồng nghiệp", "hạn chót", "đi lại (đi làm) hằng ngày"], correctIndex: 0 },
    ],
    writtenPrompts: [
      ...vocab.map((v) => ({ vocabId: v.id, direction: "vi-en", prompt: v.meaningVi })),
      ...vocab.map((v) => ({ vocabId: v.id, direction: "en-vi", prompt: v.word })),
    ],
    questions: [{ id: "q3", prompt: "Từ “deadline” có nghĩa là gì?", order: 0, choices: [{ id: "x", label: "đồng nghiệp" }, { id: "y", label: "hạn chót" }] }],
  };
  correct.q3 = "y";
  let lesson = track === "vocabulary" ? vocabLesson : grammarLesson;

  const summary = {
    user: { name: "Bạn" }, streak: 6,
    dailyGoal: scenario === "lesson" ? { targetLessons: 2, targetMinutes: 20, completedLessons: 1, completedMinutes: 10, percent: 50, done: false }
                                     : { targetLessons: 2, targetMinutes: 20, completedLessons: 2, completedMinutes: 22, percent: 100, done: true },
    review: { dueVocab: 8, dueQuestions: 3, total: 11 },
    nextLesson: { id: grammarLesson.id, title: grammarLesson.title, track: "grammar", levelCode: "A1", levelName: "Hạt giống", day: 3 },
    nextLessons: {
      grammar: { id: grammarLesson.id, title: grammarLesson.title, track: "grammar", levelCode: "A1", levelName: "Hạt giống", day: 3 },
      vocabulary: { id: vocabLesson.id, title: vocabLesson.title, track: "vocabulary", levelCode: "A1", levelName: "Hạt giống", day: 2 },
    },
    focus: scenario,
  };

  const review = {
    dueVocab: 8, dueQuestions: 3,
    vocab: [
      { id: "r1", direction: "en-vi", prompt: "colleague", ipa: "/ˈkɒliːɡ/", levelName: "Mức 2 · Đang nhớ", lesson: { title: "Công việc" } },
      { id: "r2", direction: "vi-en", prompt: "hạn chót", ipa: null, levelName: "Mức 1 · Mới học", lesson: { title: "Công việc" } },
    ],
    questions: [{ id: "r3", question: { id: "q2", prompt: "___ your brother play football?", choices: grammarLesson.questions[1].choices }, lesson: { id: "g1", title: "Thì hiện tại đơn", track: "grammar", levelCode: "A1" } }],
  };

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(path, method, body) {
    await wait(250);
    if (path === "/api/ext/summary") return { ok: true, status: 200, data: summary };
    if (path.startsWith("/api/ext/lessons/")) {
      lesson = path.endsWith(vocabLesson.id) ? vocabLesson : grammarLesson;
      return { ok: true, status: 200, data: lesson };
    }
    if (path === "/api/ext/review") return { ok: true, status: 200, data: review };
    if (path.endsWith("/answer")) {
      const ok = correct[body.questionId] === body.choiceId;
      const q = lesson.questions.find((x) => x.id === body.questionId);
      return { ok: true, status: 200, data: { correct: ok, correctChoiceId: correct[body.questionId], correctLabel: q.choices.find((c) => c.id === correct[body.questionId]).label, explanation: "Chủ ngữ ngôi thứ ba số ít (she/he/it) đi với **does** hoặc động từ thêm **s/es**." } };
    }
    if (path.endsWith("/quiz")) return { ok: true, status: 200, data: { score: 1, total: 2, percent: 50, passed: false, xpAwarded: 0, details: [{ prompt: "___ your brother play football?", correct: false, correctLabel: "Does" }, { correct: true }], writtenDetails: body.writtenAnswers ? [{ prompt: "hạn chót", correct: false, expectedAnswer: "deadline", answer: body.writtenAnswers["v2:vi-en"] || "" }] : [] } };
    if (path.endsWith("/complete")) return { ok: true, status: 200, data: { completed: true, xpAwarded: 10 } };
    if (path === "/api/review/vocab") {
      const item = review.vocab.find((v) => v.id === body.itemId);
      const expected = item.id === "r1" ? "đồng nghiệp" : "deadline";
      const ok = body.answer.trim().toLowerCase() === expected;
      return { ok: true, status: 200, data: { correct: ok, expectedAnswer: expected, levelName: "Mức 3", explanation: item.id === "r1" ? "colleague /ˈkɒliːɡ/: đồng nghiệp." : "deadline: hạn chót." } };
    }
    if (path === "/api/review") return { ok: true, status: 200, data: { correct: body.choiceId === "g", correctChoiceId: "g", correctLabel: "Does", explanation: "brother là ngôi thứ ba số ít → Does.", intervalDays: 3, mastered: false } };
    return { ok: false, status: 404, data: null };
  }

  const store = { apiBase: "https://english.sanbong.cloud", enabled: true, intervalMinutes: 15 };
  window.chrome = {
    runtime: {
      sendMessage: async (m) => {
        if (m.type === "eg:api") return api(m.path, m.method, m.body);
        if (m.type === "eg:summary") return { ok: true, status: 200, data: summary };
        if (m.type === "eg:next-alarm") return { at: Date.now() + 15 * 60000 };
        if (m.type === "eg:open-now") { location.href = `preview.html?focus=${m.focus}&track=${m.track ?? ""}`; return {}; }
        return {};
      },
      onMessage: { addListener() {} },
      getURL: (p) => p,
    },
    storage: { local: { get: async (d) => ({ ...d, ...store }), set: async (v) => Object.assign(store, v) } },
  };
})();
