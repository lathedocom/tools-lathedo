// js/prompt.js — Trình tạo Prompt 2 bước (Bước 1: Lọc & Kiểm toán độ phủ K1..Kn | Bước 2: Tạo JSON chẩn đoán theo dải K)
window.LQZ = window.LQZ || {};

window.LQZ.promptBuilder = (function () {
  const state = window.LQZ.state;

  function buildStep1Prompt() {
    const targetInput = document.getElementById("scopeTargetInput");
    const target = targetInput ? targetInput.value.trim() : "";
    let scopeText = "";

    if (state.promptScope === "chapter") {
      scopeText = target || "[Nhập tên hoặc số chương của bạn]";
    } else if (state.promptScope === "topic") {
      scopeText = `Vấn đề / Chủ đề: ${target || "[Nhập vấn đề hoặc chủ đề trọng tâm]"}`;
    } else {
      scopeText = "Toàn bộ sách / Tất cả nguồn tài liệu đang chọn";
    }

    return `PHẠM VI TÀI LIỆU: ${scopeText}

NHIỆM VỤ: Chưa tạo câu hỏi vội. Hãy rà soát TUẦN TỰ từ đầu đến cuối từng tiêu đề/mục nhỏ trong phạm vi trên và trích xuất ĐẦY ĐỦ mọi đơn vị kiến thức đáng kiểm tra.

Trình bày danh sách đánh mã liên tiếp K1, K2, K3... theo đúng cấu trúc:
- [Mã K] | [Vị trí: Chương/Mục] | [Mức độ: Cốt lõi / Chi tiết / Ngoại lệ] | [Loại: Thuật ngữ / Cơ chế / Quy trình / So sánh / Số liệu]
  + Kiến thức chuẩn: Tóm tắt súc tích, chính xác theo tài liệu (ghi rõ thuật ngữ tiếng Anh/từ tương đồng nếu có).
  + Điểm dễ nhầm: Chỉ rõ 1 lỗi hiểu sai, khái niệm dễ nhầm lẫn hoặc điều kiện ngoại lệ cần lưu ý (nếu có).

YÊU CẦU KIỂM TOÁN ĐỘ PHỦ:
1. Gộp các đoạn diễn giải lặp lại cùng 1 ý thành 1 mã K duy nhất; tuyệt đối không bỏ qua các ngoại lệ, điều kiện giới hạn hoặc số liệu quan trọng.
2. Cuối phản hồi, lập mục "KIỂM TRA ĐỘ PHỦ":
   - Liệt kê các tiêu đề/phần lớn đã quét qua.
   - Tổng số mã K trích xuất được và chia sẵn thành các dải mã gợi ý (mỗi dải khoảng 12–15 mã K để sinh câu hỏi JSON không bị cắt ngang).`;
  }

  function buildStep2Prompt() {
    const kStart = Math.max(1, parseInt(state.kStart, 10) || 1);
    const kEnd = Math.max(kStart, parseInt(state.kEnd, 10) || (kStart + 14));
    const rangeLabel = `K${kStart}-K${kEnd}`;

    const depthText = state.promptDepth === "deep"
      ? `Ôn sâu (Với các mã K mức Cốt lõi, tạo 2 câu hỏi KHÁC DẠNG cho cùng 1 mã K: 1 câu kiểm tra nhớ thuật ngữ/định nghĩa + 1 câu kiểm tra hiểu bản chất/tình huống bẫy; các mã K còn lại tạo 1 câu).`
      : `Tiêu chuẩn (Tạo đúng 1 câu hỏi sắc nét cho mỗi mã K; riêng nhóm 3–4 mã K Thuật ngữ có thể gộp chung vào 1 câu "matching").`;

    return `Dựa trên danh sách kiến thức K vừa lập ở trên, hãy tạo bộ câu hỏi JSON chẩn đoán kiến thức cho dải mã từ **K${kStart} đến K${kEnd}**.

MỨC ĐỘ ÔN TẬP: ${depthText}

NGUYÊN TẮC RA ĐỀ CHẨN ĐOÁN (Để người học làm sai là biết ngay lỗ hổng):
1. Chọn dạng câu hỏi khớp tự nhiên với loại kiến thức (không ép đều 6 dạng nếu không hợp):
   - Quy trình / Trình tự -> "ordering"
   - Nhóm 3–4 thuật ngữ / từ tương đồng -> gộp thành 1 câu "matching" hoặc hỏi riêng bằng "fill_blank"
   - Tập hợp nhiều đặc điểm / điều kiện -> "multi_select"
   - Cơ chế, so sánh, ngoại lệ dễ nhầm -> "true_false" hoặc "multiple_choice" (tạo tình huống ngắn thay vì chép nguyên văn).
2. Phương án nhiễu (đáp án sai) phải dựa trên "Điểm dễ nhầm" ở Bước 1, không tạo đáp án sai ngớ ngẩn.
3. Trường "ref" BẮT BUỘC ghi dạng: "Mã K • Vị trí mục" (VD: "K${kStart} • Chương 2 - Mục 2.1").
4. Trường "explanation" BẮT BUỘC viết trên 1 dòng (không xuống dòng), gồm đủ 2 phần ngăn cách bằng dấu "|":
   "Cốt lõi: [giải thích vì sao đáp án đúng theo tài liệu] | Tránh nhầm: [chỉ rõ lỗi sai phổ biến hoặc vì sao phương án nhiễu sai]".

QUY TẮC JSON NGHIÊM NGẶT:
1. Chỉ xuất duy nhất 1 đối tượng JSON hợp lệ ({...}), không viết thêm văn bản ngoài JSON.
2. Tự động điền chính xác "title" (tên bộ đề ngắn gọn kèm dải ${rangeLabel}) và "source" (book, author, scope).
3. Mọi trường "answer" tuyệt đối không để trống ("answer":) hoặc null:
   - "true_false": answer là true hoặc false.
   - "multiple_choice": options (4 chuỗi), answer là số nguyên 0..3.
   - "multi_select": options (4 chuỗi), answer là mảng chỉ số đúng, VD [0, 2].
   - "fill_blank": question có [___], answer là mảng thuật ngữ chính và các từ tương đồng.
   - "matching": KHÔNG dùng answer, dùng pairs gồm 3–4 cặp {"left":"Thuật ngữ ngắn","right":"Ý nghĩa súc tích"}.
   - "ordering": KHÔNG dùng answer, dùng items gồm 3–4 bước theo ĐÚNG thứ tự chuẩn.

Cấu trúc mẫu:
{
  "title": "Tên bộ đề ngắn gọn (${rangeLabel})",
  "source": {"book": "Tên đầy đủ sách/tài liệu", "author": "Tác giả", "scope": "Chương / Chủ đề"},
  "questions": [
    {"type":"true_false","ref":"K${kStart} • Chương 1","question":"...","answer":true,"explanation":"Cốt lõi: ... | Tránh nhầm: ..."}
  ]
}`;
  }

  function rebuildNotebookPrompt() {
    const pre = document.getElementById("notebookPromptText");
    const copyLbl = document.getElementById("btnCopyPromptLabel");
    if (!pre) return;

    if (state.promptStep === "1") {
      pre.textContent = buildStep1Prompt();
      if (copyLbl) copyLbl.textContent = "Sao chép Prompt Bước 1 (Lọc K)";
    } else {
      pre.textContent = buildStep2Prompt();
      if (copyLbl) copyLbl.textContent = `Sao chép Prompt Bước 2 (K${state.kStart}–K${state.kEnd})`;
    }
  }

  function switchPromptStep(step) {
    state.promptStep = step;
    document.querySelectorAll("#promptStepTabs .step-tab").forEach(t => {
      t.classList.toggle("active", t.dataset.step === step);
    });
    document.getElementById("promptStep1Controls").classList.toggle("hidden", step !== "1");
    document.getElementById("promptStep2Controls").classList.toggle("hidden", step !== "2");
    rebuildNotebookPrompt();
  }

  function bindEvents() {
    // Step 1 / Step 2 Tabs
    document.querySelectorAll("#promptStepTabs .step-tab").forEach(tab => {
      tab.onclick = () => switchPromptStep(tab.dataset.step);
    });

    // Step 1 Scope Chips
    document.querySelectorAll("#scopeChips .seg-pill").forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll("#scopeChips .seg-pill").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.promptScope = btn.dataset.scope;
        const wrap = document.getElementById("scopeTargetWrap");
        const inp = document.getElementById("scopeTargetInput");
        if (state.promptScope === "book") {
          wrap.classList.add("hidden");
        } else {
          wrap.classList.remove("hidden");
          inp.placeholder = state.promptScope === "chapter"
            ? "Nhập tên/số chương (VD: Chương 1 đến Chương 3)..."
            : "Nhập vấn đề/chủ đề (VD: Luyện thép & Amoniac)...";
        }
        rebuildNotebookPrompt();
      };
    });

    const scopeTargetInput = document.getElementById("scopeTargetInput");
    if (scopeTargetInput) scopeTargetInput.oninput = rebuildNotebookPrompt;

    // Step 2 K-Range & Depth
    const kStartInput = document.getElementById("kStartInput");
    const kEndInput = document.getElementById("kEndInput");
    const btnNextKRange = document.getElementById("btnNextKRange");

    if (kStartInput) {
      kStartInput.oninput = () => {
        state.kStart = Math.max(1, parseInt(kStartInput.value, 10) || 1);
        rebuildNotebookPrompt();
      };
    }
    if (kEndInput) {
      kEndInput.oninput = () => {
        state.kEnd = Math.max(1, parseInt(kEndInput.value, 10) || state.kStart);
        rebuildNotebookPrompt();
      };
    }
    if (btnNextKRange) {
      btnNextKRange.onclick = () => {
        const curEnd = Math.max(1, parseInt(kEndInput.value, 10) || 15);
        state.kStart = curEnd + 1;
        state.kEnd = curEnd + 15;
        kStartInput.value = String(state.kStart);
        kEndInput.value = String(state.kEnd);
        rebuildNotebookPrompt();
      };
    }

    document.querySelectorAll("#depthChips .seg-pill").forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll("#depthChips .seg-pill").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.promptDepth = btn.dataset.depth;
        rebuildNotebookPrompt();
      };
    });
  }

  return { rebuildNotebookPrompt, switchPromptStep, bindEvents };
})();
