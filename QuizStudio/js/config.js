// js/config.js — Cấu hình, dữ liệu mẫu, trạng thái & tiện ích
window.LQZ = window.LQZ || {};

window.LQZ.EMBEDDED_DECK = null;

window.LQZ.SAMPLE_DECK = {
  format: "lathedo-quiz-v1",
  title: "Phương pháp học & Kiến trúc hệ thống",
  source: {
    book: "Active Recall & Thiết kế ứng dụng Offline",
    author: "Lathedo Studio",
    scope: "Chương 1–2"
  },
  questions: [
    {
      type: "true_false",
      ref: "Chương 1 • Active Recall",
      question: "Trong kỹ thuật Active Recall (Chủ động gợi nhớ), việc tự kiểm tra lại kiến thức giúp củng cố trí nhớ dài hạn hiệu quả hơn so với việc đọc lại ghi chú nhiều lần.",
      answer: true,
      explanation: "Đúng. Chủ động truy xuất thông tin buộc não bộ tái tạo đường dẫn thần kinh, tạo hiệu ứng kiểm tra (Testing Effect) vượt trội hơn đọc thụ động."
    },
    {
      type: "multiple_choice",
      ref: "Chương 2 • Tối ưu AI Offline",
      question: "Đâu là thuật ngữ tương đồng với 'Quantization' khi tối ưu mô hình AI chạy offline trên thiết bị di động?",
      options: [
        "Tăng cường dữ liệu (Data Augmentation)",
        "Lượng tử hóa trọng số (Weight Quantization)",
        "Học chuyển giao (Transfer Learning)",
        "Chuẩn hóa theo lô (Batch Normalization)"
      ],
      answer: 1,
      explanation: "Quantization (Lượng tử hóa) chuyển đổi trọng số từ độ chính xác cao (FP32) sang thấp hơn (INT8) để giảm dung lượng và tăng tốc độ suy luận."
    },
    {
      type: "multi_select",
      ref: "Chương 1 • Spaced Repetition",
      question: "Chọn TẤT CẢ các đặc điểm đúng của phương pháp Lặp lại ngắt quãng (Spaced Repetition):",
      options: [
        "Ôn tập lại kiến thức ngay trước thời điểm đường cong quên lãng chạm đáy",
        "Học dồn toàn bộ kiến thức trong một đêm duy nhất trước kỳ thi",
        "Khoảng cách giữa các lần ôn tập tăng dần khi bạn trả lời đúng",
        "Giảm tổng thời gian ôn tập nhưng vẫn duy trì tỷ lệ ghi nhớ cao"
      ],
      answer: [0, 2, 3],
      explanation: "Spaced Repetition tận dụng đường cong quên lãng Ebbinghaus để giãn cách thời gian ôn tập, trái ngược hoàn toàn với việc học nhồi nhét (Cramming)."
    },
    {
      type: "fill_blank",
      ref: "Chương 1 • Trí nhớ dài hạn",
      question: "Thuật ngữ chỉ phương pháp lặp lại ngắt quãng dựa trên đường cong quên lãng của Ebbinghaus là [___].",
      answer: ["Spaced Repetition", "Lặp lại ngắt quãng", "SRS"],
      explanation: "Spaced Repetition (Lặp lại ngắt quãng) tối ưu thời điểm ôn tập ngay trước khi kiến thức sắp bị quên."
    },
    {
      type: "matching",
      ref: "Chương 2 • Thuật ngữ song ngữ",
      question: "Ghép mỗi thuật ngữ chuyên môn ở cột trái với từ tương đồng hoặc ý nghĩa tương ứng ở cột phải:",
      pairs: [
        { left: "Active Recall", right: "Chủ động gợi nhớ (Retrieval Practice)" },
        { left: "JNI Bridge", right: "Cầu nối mã Java/Kotlin với C/C++" },
        { left: "ONNX Int8", right: "Mô hình suy luận đã lượng tử hóa" },
        { left: "Offline-First", right: "Hoạt động cục bộ không cần máy chủ" }
      ],
      explanation: "Nắm vững các cặp thuật ngữ và khái niệm tương đồng giúp hiểu nhanh tài liệu kỹ thuật song ngữ."
    },
    {
      type: "ordering",
      ref: "Quy trình chuẩn Lathedo Quiz",
      question: "Kéo thả để sắp xếp các bước tạo bộ đề ôn tập bằng NotebookLM theo đúng trình tự:",
      items: [
        "Nạp tài liệu nguồn (PDF, sách, ghi chú) vào NotebookLM",
        "Dùng Prompt chuẩn có trích dẫn nguồn để xuất dữ liệu JSON",
        "Dán vào Lathedo Quiz Studio và lưu thành tệp .lqz",
        "Làm bài kiểm tra và xem chú thích giải thích chi tiết"
      ],
      explanation: "Quy trình chuẩn gồm 4 bước tuần tự từ chuẩn bị nguồn, trích xuất JSON, nạp/lưu tệp .lqz cho đến luyện tập chủ động."
    }
  ]
};

window.LQZ.state = {
  deckTitle: "",
  deckSource: "",
  deckId: "default",
  rawQuestions: [],
  quizQueue: [],
  currentIndex: 0,
  score: 0,
  answered: false,
  resultsLog: [],
  selectedFilter: "all",
  selectedPack: "5", // "5", "10", "random", "all"
  shuffleEnabled: true,
  promptScope: "chapter",
  promptBatch: "24_1",
  masteryMap: {}, // { questionKey: "correct" | "wrong" }
  celebratedDeckId: null,
  multiPicked: new Set(),
  matchState: { leftItems: [], rightItems: [], selectedLeft: null, userPairs: {} },
  orderState: []
};

window.LQZ.utils = {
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

  normalizeStr(str) {
    return String(str)
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[.,;:!?()"'`]/g, "");
  },

  questionKey(q) {
    return window.LQZ.utils.normalizeStr(q.question).slice(0, 120);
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
    return String(str || "lathedo-quiz")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "lathedo-quiz";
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
