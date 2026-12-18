// js/config.js — Cấu hình, dữ liệu mẫu chẩn đoán 2 lớp, trạng thái & tiện ích
window.LQZ = window.LQZ || {};

window.LQZ.EMBEDDED_DECK = null;

window.LQZ.SAMPLE_DECK = {
  format: "lathedo-quiz-v1",
  title: "Phương pháp học & Kiến trúc hệ thống",
  source: {
    book: "Active Recall & Thiết kế ứng dụng Offline",
    author: "Quiz Studio",
    scope: "Chương 1–2 (K1–K6)"
  },
  questions: [
    {
      type: "true_false",
      ref: "K1 • Chương 1 - Active Recall",
      question: "Trong kỹ thuật Active Recall (Chủ động gợi nhớ), việc tự kiểm tra lại kiến thức giúp củng cố trí nhớ dài hạn hiệu quả hơn so với việc đọc lại ghi chú nhiều lần.",
      answer: true,
      explanation: "Cốt lõi: Chủ động truy xuất thông tin buộc não bộ tái tạo đường dẫn thần kinh (Testing Effect). | Lưu ý: Đọc lại nhiều lần tạo cảm giác quen mặt chữ nhưng không tạo ra khả năng tự nhớ lại khi cần."
    },
    {
      type: "multiple_choice",
      ref: "K2 • Chương 2 - Tối ưu AI Offline",
      question: "Đâu là thuật ngữ tương đồng với 'Quantization' khi tối ưu mô hình AI chạy offline trên thiết bị di động?",
      options: [
        "Tăng cường dữ liệu (Data Augmentation)",
        "Lượng tử hóa trọng số (Weight Quantization)",
        "Học chuyển giao (Transfer Learning)",
        "Chuẩn hóa theo lô (Batch Normalization)"
      ],
      answer: 1,
      explanation: "Cốt lõi: Quantization (Lượng tử hóa) chuyển trọng số từ FP32 sang INT8 để giảm dung lượng và tăng tốc suy luận. | Lưu ý: Data Augmentation là kỹ thuật nhân bản dữ liệu lúc huấn luyện, không làm nhỏ file mô hình."
    },
    {
      type: "multi_select",
      ref: "K3 • Chương 1 - Spaced Repetition",
      question: "Chọn TẤT CẢ các đặc điểm đúng của phương pháp Lặp lại ngắt quãng (Spaced Repetition):",
      options: [
        "Ôn tập lại kiến thức ngay trước thời điểm đường cong quên lãng chạm đáy",
        "Học dồn toàn bộ kiến thức trong một đêm duy nhất trước kỳ thi",
        "Khoảng cách giữa các lần ôn tập tăng dần khi bạn trả lời đúng",
        "Giảm tổng thời gian ôn tập nhưng vẫn duy trì tỷ lệ ghi nhớ cao"
      ],
      answer: [0, 2, 3],
      explanation: "Cốt lõi: Spaced Repetition giãn cách thời gian ôn theo đường cong quên lãng Ebbinghaus. | Lưu ý: Học dồn một đêm là Cramming (học nhồi nhét), chỉ giữ trí nhớ ngắn hạn và rất nhanh quên."
    },
    {
      type: "fill_blank",
      ref: "K4 • Chương 1 - Trí nhớ dài hạn",
      question: "Thuật ngữ chỉ phương pháp lặp lại ngắt quãng dựa trên đường cong quên lãng của Ebbinghaus là [___].",
      answer: ["Spaced Repetition", "Lặp lại ngắt quãng", "SRS"],
      explanation: "Cốt lõi: Spaced Repetition (Lặp lại ngắt quãng) tối ưu hóa thời điểm ôn tập ngay trước khi kiến thức sắp bị quên. | Lưu ý: Không nhầm với Active Recall (chủ động gợi nhớ — là hành động tự kiểm tra, không phải lịch giãn cách)."
    },
    {
      type: "matching",
      ref: "K5 • Chương 2 - Thuật ngữ song ngữ",
      question: "Ghép mỗi thuật ngữ chuyên môn ở cột trái với từ tương đồng hoặc ý nghĩa tương ứng ở cột phải:",
      pairs: [
        { left: "Active Recall", right: "Chủ động gợi nhớ (Retrieval Practice)" },
        { left: "JNI Bridge", right: "Cầu nối mã Java/Kotlin với C/C++" },
        { left: "ONNX Int8", right: "Mô hình suy luận đã lượng tử hóa" },
        { left: "Offline-First", right: "Hoạt động cục bộ không cần máy chủ" }
      ],
      explanation: "Cốt lõi: Nắm vững các cặp thuật ngữ song ngữ giúp đọc hiểu tài liệu gốc nhanh và chính xác. | Lưu ý: JNI chỉ là cầu nối gọi mã Native C/C++, không phải trình biên dịch hay định dạng mô hình AI."
    },
    {
      type: "ordering",
      ref: "K6 • Quy trình 2 bước Quiz Studio",
      question: "Kéo thả để sắp xếp các bước tạo bộ đề đầy đủ bằng NotebookLM theo đúng trình tự:",
      items: [
        "Nạp tài liệu nguồn vào NotebookLM và chạy Prompt Bước 1 để lọc mã K1..Kn",
        "Kiểm tra mục Độ phủ để chắc chắn AI không bỏ sót phần nào",
        "Chạy Prompt Bước 2 theo từng dải K1–K15, K16–K30 để xuất JSON",
        "Dán và nối các đợt vào Quiz Studio rồi lưu thành tệp .lqz"
      ],
      explanation: "Cốt lõi: Lập bản đồ K1..Kn trước giúp kiểm soát 100% độ phủ kiến thức trước khi sinh câu hỏi. | Lưu ý: Nếu bỏ qua Bước 1 và yêu cầu 50 câu ngay lập tức, AI dễ cắt ngang JSON hoặc bỏ sót các mục nhỏ."
    }
  ]
};

window.LQZ.state = {
  deckTitle: "",
  deckSource: "",
  deckId: "default",
  lastParsedRaw: "",
  rawQuestions: [],
  quizQueue: [],
  currentIndex: 0,
  score: 0,
  answered: false,
  resultsLog: [],
  selectedFilter: "all",
  selectedPack: "5",
  shuffleEnabled: true,
  promptStep: "1",
  promptScope: "chapter",
  promptDepth: "standard",
  kStart: 1,
  kEnd: 15,
  masteryMap: {},
  celebratedDeckId: null,
  multiPicked: new Set(),
  matchState: { leftItems: [], rightItems: [], selectedLeft: null, userPairs: {} },
  orderState: []
};

window.LQZ.utils = {
  debounce(fn, delay) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  showToast(msg) {
    const t = document.getElementById("toast");
    const m = document.getElementById("toastMsg");
    if (!t || !m) return;
    m.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2400);
  },

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  },

  formatDiagnosticExplanation(raw) {
    const text = String(raw || "").trim();
    if (!text) return `<p class="explain-line">Không có chú thích giải thích.</p>`;
    const idx = text.indexOf("|");
    if (idx !== -1) {
      const part1 = text.slice(0, idx).trim();
      const part2 = text.slice(idx + 1).trim();
      return `<p class="explain-line">${window.LQZ.utils.escapeHtml(part1)}</p>${part2 ? `<p class="explain-note">${window.LQZ.utils.escapeHtml(part2)}</p>` : ""}`;
    }
    return `<p class="explain-line">${window.LQZ.utils.escapeHtml(text)}</p>`;
  },

  normalizeStr(str) {
    return String(str)
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[.,;:!?()"'`]/g, "");
  },

  questionKey(q) {
    if (q._key) return q._key;
    q._key = window.LQZ.utils.normalizeStr(q.question).slice(0, 120);
    return q._key;
  },

  shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  makeSlug(str) {
    return String(str || "quiz-studio")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "quiz-studio";
  },

  formatSourceObj(src) {
    if (!src) return "";
    if (typeof src === "string") return src.trim();
    const parts = [];
    if (src.book) parts.push(String(src.book).trim());
    if (src.author) parts.push(String(src.author).trim());
    if (src.scope) parts.push(String(src.scope).trim());
    if (src.notes) parts.push(String(src.notes).trim());
    return parts.filter(Boolean).join(" • ");
  },

  computeDeckId(title, source, questions) {
    const base = `${title}|${source}|${questions.length ? questions[0].question.slice(0, 40) : ""}`;
    let hash = 0;
    for (let i = 0; i < base.length; i++) {
      hash = ((hash << 5) - hash + base.charCodeAt(i)) | 0;
    }
    return "deck_" + Math.abs(hash).toString(36);
  }
};
