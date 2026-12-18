// js/parser.js — Phân tích, tự sửa lỗi JSON hiệu năng cao (slice-based) & chuẩn hóa bộ đề
window.LQZ = window.LQZ || {};

window.LQZ.parser = (function () {
  const { normalizeStr, formatSourceObj } = window.LQZ.utils;

  // Dùng mảng lát cắt (slice) thay vì cộng chuỗi từng ký tự để tối ưu GC khi JSON lớn
  function sanitizeJsonOutsideStrings(raw) {
    const len = raw.length;
    const parts = [];
    let lastSlice = 0;
    let inString = false;
    let escapeNext = false;

    for (let i = 0; i < len; i++) {
      const ch = raw.charCodeAt(i);
      if (escapeNext) {
        escapeNext = false;
        continue;
      }
      if (ch === 92 && inString) { // '\'
        escapeNext = true;
        continue;
      }
      if (ch === 34) { // '"'
        inString = !inString;
        continue;
      }
      if (!inString && ch === 58) { // ':'
        let j = i + 1;
        while (j < len && raw.charCodeAt(j) <= 32) j++;
        if (j < len) {
          const nextCh = raw.charCodeAt(j);
          if (nextCh === 44 || nextCh === 125 || nextCh === 93) { // ',' '}' ']'
            parts.push(raw.slice(lastSlice, i + 1), " null");
            lastSlice = i + 1;
          }
        }
      }
    }
    if (lastSlice < len) parts.push(raw.slice(lastSlice));
    const joined = parts.length === 1 ? parts[0] : parts.join("");
    return joined.replace(/,\s*([\]}])/g, "$1");
  }

  function extractTopLevelJsonBlocks(raw) {
    const len = raw.length;
    const blocks = [];
    let inString = false;
    let escapeNext = false;
    let depth = 0;
    let startIdx = -1;
    let openChar = 0;

    for (let i = 0; i < len; i++) {
      const ch = raw.charCodeAt(i);
      if (escapeNext) {
        escapeNext = false;
        continue;
      }
      if (ch === 92 && inString) {
        escapeNext = true;
        continue;
      }
      if (ch === 34) {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (depth === 0 && (ch === 123 || ch === 91)) { // '{' or '['
          startIdx = i;
          openChar = ch;
          depth = 1;
        } else if (depth > 0) {
          if (ch === 123 || ch === 91) depth++;
          else if (ch === 125 || ch === 93) { // '}' or ']'
            depth--;
            if (depth === 0 && startIdx !== -1) {
              const closeMatch = (openChar === 123 && ch === 125) || (openChar === 91 && ch === 93);
              if (closeMatch) blocks.push(raw.slice(startIdx, i + 1));
              startIdx = -1;
              openChar = 0;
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
    const question = String(item.question).trim();
    const explanation = item.explanation ? String(item.explanation).trim() : "Không có chú thích giải thích.";

    if (type === "matching") {
      if (!Array.isArray(item.pairs) || item.pairs.length < 2) return null;
      const validPairs = item.pairs.filter(p => p && p.left !== undefined && p.right !== undefined);
      if (validPairs.length < 2) return null;
      return {
        type, ref, question, options: [], answer: null,
        pairs: validPairs.map(p => ({ left: String(p.left).trim(), right: String(p.right).trim() })),
        items: [], explanation
      };
    }

    if (type === "ordering") {
      if (!Array.isArray(item.items) || item.items.length < 2) return null;
      const validItems = item.items.map(x => String(x).trim()).filter(Boolean);
      if (validItems.length < 2) return null;
      return {
        type, ref, question, options: [], answer: null, pairs: [],
        items: validItems, explanation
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
      return { type, ref, question, options: [], answer: boolAns, pairs: [], items: [], explanation };
    }

    if (type === "multiple_choice") {
      if (!Array.isArray(item.options) || item.options.length < 2) return null;
      const idxAns = Number(item.answer);
      if (Number.isNaN(idxAns) || idxAns < 0 || idxAns >= item.options.length) return null;
      return { type, ref, question, options: item.options.map(String), answer: idxAns, pairs: [], items: [], explanation };
    }

    if (type === "multi_select") {
      if (!Array.isArray(item.options) || item.options.length < 2 || !Array.isArray(item.answer)) return null;
      const validIndices = item.answer.map(Number).filter(n => !Number.isNaN(n) && n >= 0 && n < item.options.length);
      if (validIndices.length === 0) return null;
      return { type, ref, question, options: item.options.map(String), answer: validIndices, pairs: [], items: [], explanation };
    }

    const ansArr = Array.isArray(item.answer)
      ? item.answer.map(x => String(x).trim()).filter(Boolean)
      : [String(item.answer).trim()].filter(Boolean);
    if (ansArr.length === 0) return null;

    return { type: "fill_blank", ref, question, options: [], answer: ansArr, pairs: [], items: [], explanation };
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
        const sig = normalizeStr(norm.question).slice(0, 120);
        if (!seenQuestions.has(sig)) {
          seenQuestions.add(sig);
          norm._key = sig;
          combined.push(norm);
        }
      }
    }

    if (combined.length === 0) {
      throw new Error("Không có câu hỏi hợp lệ nào sau khi lọc dữ liệu.");
    }

    if (!detectedTitle) {
      const firstRef = combined.find(q => q.ref)?.ref;
      detectedTitle = firstRef ? `Ôn tập: ${firstRef}` : "Bộ Đề Ôn Tập";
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
    // Loại bỏ trường nội bộ _key khi xuất file
    const cleanQuestions = questions.map(({ _key, ...rest }) => rest);
    return {
      format: "lathedo-quiz-v1",
      title: state.deckTitle || "Bộ Đề Ôn Tập",
      source: state.deckSource || "",
      updatedAt: new Date().toISOString().slice(0, 10),
      questions: cleanQuestions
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
