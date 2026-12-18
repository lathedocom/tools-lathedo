// js/parser.js — Phân tích, tự sửa lỗi JSON từ NotebookLM & tự động trích xuất tên/nguồn bộ đề
window.LQZ = window.LQZ || {};

window.LQZ.parser = (function () {
  const { normalizeStr, formatSourceObj } = window.LQZ.utils;

  function sanitizeJsonOutsideStrings(raw) {
    let out = "";
    let inString = false;
    let escapeNext = false;

    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (escapeNext) {
        out += ch;
        escapeNext = false;
        continue;
      }
      if (ch === "\\" && inString) {
        out += ch;
        escapeNext = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        out += ch;
        continue;
      }
      if (!inString && ch === ":") {
        out += ch;
        let j = i + 1;
        while (j < raw.length && /\s/.test(raw[j])) j++;
        if (j < raw.length && (raw[j] === "," || raw[j] === "}" || raw[j] === "]")) {
          out += " null";
        }
        continue;
      }
      out += ch;
    }
    return out.replace(/,\s*([\]}])/g, "$1");
  }

  function extractTopLevelJsonBlocks(raw) {
    const blocks = [];
    let inString = false;
    let escapeNext = false;
    let depth = 0;
    let startIdx = -1;
    let openChar = "";

    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (escapeNext) {
        escapeNext = false;
        continue;
      }
      if (ch === "\\" && inString) {
        escapeNext = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (depth === 0 && (ch === "{" || ch === "[")) {
          startIdx = i;
          openChar = ch;
          depth = 1;
        } else if (depth > 0) {
          if (ch === "{" || ch === "[") depth++;
          else if (ch === "}" || ch === "]") {
            depth--;
            if (depth === 0 && startIdx !== -1) {
              const closeMatch = (openChar === "{" && ch === "}") || (openChar === "[" && ch === "]");
              if (closeMatch) blocks.push(raw.slice(startIdx, i + 1));
              startIdx = -1;
              openChar = "";
            }
          }
        }
      }
    }
    return blocks;
  }

  function normalizeItem(item) {
    if (!item || typeof item !== "object" || !item.question) return null;
    let type = item.type;
    if (!type) {
      if (Array.isArray(item.pairs)) type = "matching";
      else if (Array.isArray(item.items)) type = "ordering";
      else if (typeof item.answer === "boolean") type = "true_false";
      else if (Array.isArray(item.options) && Array.isArray(item.answer)) type = "multi_select";
      else if (Array.isArray(item.options)) type = "multiple_choice";
      else type = "fill_blank";
    }

    const ref = item.ref ? String(item.ref).trim() : "";

    if (type === "matching") {
      if (!Array.isArray(item.pairs) || item.pairs.length < 2) return null;
      const validPairs = item.pairs.filter(p => p && p.left !== undefined && p.right !== undefined);
      if (validPairs.length < 2) return null;
      return {
        type,
        ref,
        question: String(item.question).trim(),
        options: [],
        answer: null,
        pairs: validPairs.map(p => ({ left: String(p.left).trim(), right: String(p.right).trim() })),
        items: [],
        explanation: item.explanation ? String(item.explanation).trim() : "Không có chú thích giải thích."
      };
    }

    if (type === "ordering") {
      if (!Array.isArray(item.items) || item.items.length < 2) return null;
      return {
        type,
        ref,
        question: String(item.question).trim(),
        options: [],
        answer: null,
        pairs: [],
        items: item.items.map(x => String(x).trim()).filter(Boolean),
        explanation: item.explanation ? String(item.explanation).trim() : "Không có chú thích giải thích."
      };
    }

    if (item.answer === undefined || item.answer === null || item.answer === "") return null;

    if (type === "true_false") {
      let boolAns = item.answer;
      if (typeof boolAns === "string") {
        const low = boolAns.toLowerCase().trim();
        if (low === "true" || low === "đúng") boolAns = true;
        else if (low === "false" || low === "sai") boolAns = false;
        else return null;
      }
      if (typeof boolAns !== "boolean") return null;
      return {
        type,
        ref,
        question: String(item.question).trim(),
        options: [],
        answer: boolAns,
        pairs: [],
        items: [],
        explanation: item.explanation ? String(item.explanation).trim() : "Không có chú thích giải thích."
      };
    }

    if (type === "multiple_choice") {
      if (!Array.isArray(item.options) || item.options.length < 2) return null;
      const idxAns = Number(item.answer);
      if (Number.isNaN(idxAns) || idxAns < 0 || idxAns >= item.options.length) return null;
      return {
        type,
        ref,
        question: String(item.question).trim(),
        options: item.options.map(String),
        answer: idxAns,
        pairs: [],
        items: [],
        explanation: item.explanation ? String(item.explanation).trim() : "Không có chú thích giải thích."
      };
    }

    if (type === "multi_select") {
      if (!Array.isArray(item.options) || item.options.length < 2 || !Array.isArray(item.answer)) return null;
      const validIndices = item.answer.map(Number).filter(n => !Number.isNaN(n) && n >= 0 && n < item.options.length);
      if (validIndices.length === 0) return null;
      return {
        type,
        ref,
        question: String(item.question).trim(),
        options: item.options.map(String),
        answer: validIndices,
        pairs: [],
        items: [],
        explanation: item.explanation ? String(item.explanation).trim() : "Không có chú thích giải thích."
      };
    }

    const ansArr = Array.isArray(item.answer)
      ? item.answer.map(x => String(x).trim()).filter(Boolean)
      : [String(item.answer).trim()].filter(Boolean);
    if (ansArr.length === 0) return null;

    return {
      type: "fill_blank",
      ref,
      question: String(item.question).trim(),
      options: [],
      answer: ansArr,
      pairs: [],
      items: [],
      explanation: item.explanation ? String(item.explanation).trim() : "Không có chú thích giải thích."
    };
  }

  function parseSmartDeck(raw) {
    if (!raw || !raw.trim()) throw new Error("Vui lòng dán JSON hoặc mở tệp .lqz.");
    const blocks = extractTopLevelJsonBlocks(raw);
    if (blocks.length === 0) {
      throw new Error("Không tìm thấy dữ liệu JSON hợp lệ ({...} hoặc [...]).");
    }

    const combined = [];
    let skippedCount = 0;
    let detectedTitle = "";
    let detectedSource = "";
    const seenQuestions = new Set();

    for (const blk of blocks) {
      const cleaned = sanitizeJsonOutsideStrings(blk);
      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch (e) {
        continue;
      }

      let itemsArr = [];
      if (Array.isArray(parsed)) {
        itemsArr = parsed;
      } else if (parsed && typeof parsed === "object") {
        if (parsed.title && !detectedTitle) detectedTitle = String(parsed.title).trim();
        const sText = formatSourceObj(parsed.source);
        if (sText && !detectedSource) detectedSource = sText;
        if (Array.isArray(parsed.questions)) itemsArr = parsed.questions;
      }

      for (const rawItem of itemsArr) {
        const norm = normalizeItem(rawItem);
        if (!norm) {
          skippedCount++;
          continue;
        }
        const sig = normalizeStr(norm.question);
        if (!seenQuestions.has(sig)) {
          seenQuestions.add(sig);
          combined.push(norm);
        }
      }
    }

    if (combined.length === 0) {
      throw new Error("Không có câu hỏi hợp lệ nào sau khi lọc dữ liệu.");
    }

    // Tự động suy luận tên nếu JSON dạng mảng cũ không có trường title
    if (!detectedTitle) {
      const firstRef = combined.find(q => q.ref)?.ref;
      detectedTitle = firstRef ? `Ôn tập: ${firstRef}` : "Bộ Đề Ôn Tập Lathedo";
    }

    return {
      title: detectedTitle,
      source: detectedSource,
      questions: combined,
      skipped: skippedCount
    };
  }

  function buildDeckObject(questions) {
    const state = window.LQZ.state;
    return {
      format: "lathedo-quiz-v1",
      title: state.deckTitle || "Bộ Đề Ôn Tập Lathedo",
      source: state.deckSource || "",
      updatedAt: new Date().toISOString().slice(0, 10),
      questions
    };
  }

  return {
    sanitizeJsonOutsideStrings,
    extractTopLevelJsonBlocks,
    normalizeItem,
    parseSmartDeck,
    buildDeckObject
  };
})();
