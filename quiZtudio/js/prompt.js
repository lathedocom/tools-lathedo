// js/prompt.js — Trình tạo Prompt NotebookLM tự động xuất tên bộ đề & nguồn tài liệu
window.LQZ = window.LQZ || {};

window.LQZ.promptBuilder = (function () {
  const state = window.LQZ.state;

  function rebuildNotebookPrompt() {
    const targetInput = document.getElementById("scopeTargetInput");
    const target = targetInput ? targetInput.value.trim() : "";
    let scopeInstruction = "";

    if (state.promptScope === "chapter") {
      const ch = target || "[Nhập tên hoặc số chương của bạn]";
      scopeInstruction = `PHẠM VI TRÍCH XUẤT: Chỉ tập trung khai thác sâu nội dung thuộc **${ch}** trong tài liệu nguồn.`;
    } else if (state.promptScope === "topic") {
      const tp = target || "[Nhập vấn đề hoặc chủ đề trọng tâm]";
      scopeInstruction = `PHẠM VI TRÍCH XUẤT: Chỉ lọc các kiến thức, định nghĩa và dẫn chứng xoay quanh vấn đề/chủ đề **${tp}** từ tài liệu nguồn.`;
    } else {
      scopeInstruction = `PHẠM VI TRÍCH XUẤT: Bao quát các nguyên lý cốt lõi, số liệu tiêu biểu và thuật ngữ quan trọng trên **toàn bộ sách/nguồn tài liệu** đã chọn.`;
    }

    let batchInstruction = "";
    if (state.promptBatch === "24_1") {
      batchInstruction = `Tạo **24 câu hỏi (Đợt 1 — Nền tảng & Khái niệm cốt lõi)** phân bổ đều 6 dạng (mỗi dạng 4 câu).`;
    } else if (state.promptBatch === "48_1") {
      batchInstruction = `Tạo **48 câu hỏi toàn diện** phân bổ đều 6 dạng (mỗi dạng 8 câu), bám sát các ý quan trọng nhất của phạm vi đã chọn.`;
    } else if (state.promptBatch === "24_2") {
      batchInstruction = `Tạo tiếp **24 câu hỏi MỚI (Đợt 2 — Chi tiết chuyên sâu & So sánh)** phân bổ đều 6 dạng (mỗi dạng 4 câu). TUYỆT ĐỐI không lặp lại câu hỏi đã tạo ở đợt trước.`;
    } else {
      batchInstruction = `Tạo tiếp **24 câu hỏi MỚI (Đợt 3 — Tình huống phản biện & Ngoại lệ)** phân bổ đều 6 dạng (mỗi dạng 4 câu). TUYỆT ĐỐI không trùng lặp với các đợt trước.`;
    }

    const fullPrompt = `${scopeInstruction}

NHIỆM VỤ: ${batchInstruction}

QUY TẮC JSON BẮT BUỘC:
1. Chỉ trả về duy nhất 1 đối tượng JSON hợp lệ bắt đầu bằng { và kết thúc bằng }, KHÔNG viết lời mở đầu hay kết thúc.
2. BẮT BUỘC tự động điền chính xác "title" (tên ngắn gọn cho bộ đề để dùng làm tên tệp) và "source" (tên sách/tài liệu nguồn, tác giả, phạm vi chương/chủ đề).
3. Mỗi câu trong "questions" có "ref" ghi ngắn gọn vị trí trong tài liệu (VD: "Chương 2 • Mục 2.1").
4. Mọi trường "answer" KHÔNG BAO GIỜ được để trống ("answer":) hoặc null:
   - "true_false": "answer" là true hoặc false.
   - "multiple_choice": "options" gồm 4 chuỗi; "answer" là số nguyên 0..3.
   - "multi_select": "options" gồm 4 chuỗi; "answer" là mảng chỉ số đúng, VD [0, 2].
   - "fill_blank": "question" có [___]; "answer" là mảng thuật ngữ chính VÀ các từ tương đồng.
   - "matching": KHÔNG dùng "answer", dùng "pairs" gồm 3-4 cặp {"left":"Thuật ngữ ngắn","right":"Ý nghĩa/Từ tương đồng súc tích"}.
   - "ordering": KHÔNG dùng "answer", dùng "items" gồm 3-4 bước theo ĐÚNG thứ tự chuẩn.
5. Mỗi câu có "explanation" giải thích ngắn gọn (1 câu) dựa theo tài liệu.

Cấu trúc mẫu chuẩn:
{
  "title": "Tên bộ đề ngắn gọn (VD: Vật Liệu Nền Tảng - Vaclav Smil)",
  "source": {
    "book": "Tên đầy đủ của sách / tài liệu nguồn",
    "author": "Tên tác giả",
    "scope": "Phạm vi chương / chủ đề"
  },
  "questions": [
    {"type":"true_false","ref":"Chương 1","question":"...","answer":true,"explanation":"..."},
    {"type":"multiple_choice","ref":"Chương 1","question":"...","options":["A","B","C","D"],"answer":1,"explanation":"..."},
    {"type":"multi_select","ref":"Chương 2","question":"Chọn tất cả ý đúng về...","options":["Ý 1","Ý 2","Ý 3","Ý 4"],"answer":[0,2],"explanation":"..."},
    {"type":"fill_blank","ref":"Chương 2","question":"... [___] ...","answer":["thuật ngữ chính","từ tương đồng"],"explanation":"..."},
    {"type":"matching","ref":"Chương 3","question":"Ghép cặp tương ứng:","pairs":[{"left":"A","right":"1"},{"left":"B","right":"2"},{"left":"C","right":"3"}],"explanation":"..."},
    {"type":"ordering","ref":"Chương 3","question":"Sắp xếp đúng trình tự:","items":["Bước 1","Bước 2","Bước 3"],"explanation":"..."}
  ]
}`;

    const pre = document.getElementById("notebookPromptText");
    if (pre) pre.textContent = fullPrompt;
  }

  function bindEvents() {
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

    document.querySelectorAll("#batchChips .seg-pill").forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll("#batchChips .seg-pill").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        state.promptBatch = btn.dataset.batch;
        rebuildNotebookPrompt();
      };
    });

    const scopeTargetInput = document.getElementById("scopeTargetInput");
    if (scopeTargetInput) scopeTargetInput.oninput = rebuildNotebookPrompt;
  }

  return { rebuildNotebookPrompt, bindEvents };
})();
