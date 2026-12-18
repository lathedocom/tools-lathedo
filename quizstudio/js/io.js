// js/io.js — Lưu/đọc LocalStorage & tiến độ đúng/sai, xuất .lqz tự đặt tên theo nguồn, xuất HTML
window.LQZ = window.LQZ || {};

window.LQZ.io = (function () {
  const state = window.LQZ.state;
  const { showToast, makeSlug, questionKey, computeDeckId } = window.LQZ.utils;
  const { parseSmartDeck, buildDeckObject } = window.LQZ.parser;

  function getExportSlug() {
    const baseName = state.deckTitle || "quiz-studio";
    const srcPart = state.deckSource ? "-" + state.deckSource.split("•")[0].trim() : "";
    const combined = baseName.toLowerCase().includes((state.deckSource || "").split("•")[0].trim().toLowerCase())
      ? baseName
      : baseName + srcPart;
    return makeSlug(combined).slice(0, 68);
  }

  function saveToLocal() {
    try {
      localStorage.setItem("lqz_v7_json", document.getElementById("jsonInput").value);
    } catch (e) {}
  }

  function loadMastery() {
    try {
      const raw = localStorage.getItem("lqz_mastery_" + state.deckId);
      state.masteryMap = raw ? JSON.parse(raw) : {};
    } catch (e) {
      state.masteryMap = {};
    }
  }

  function saveMastery() {
    try {
      localStorage.setItem("lqz_mastery_" + state.deckId, JSON.stringify(state.masteryMap));
    } catch (e) {}
  }

  function resetMastery() {
    state.masteryMap = {};
    state.celebratedDeckId = null;
    saveMastery();
    renderMasteryStats();
    showToast("Đã đặt lại tiến độ bộ đề");
  }

  function renderMasteryStats() {
    const total = state.rawQuestions.length;
    let ok = 0;
    let bad = 0;
    for (let i = 0; i < total; i++) {
      const st = state.masteryMap[questionKey(state.rawQuestions[i])];
      if (st === "correct") ok++;
      else if (st === "wrong") bad++;
    }
    const todo = Math.max(0, total - ok - bad);
    document.getElementById("statCorrect").textContent = String(ok);
    document.getElementById("statWrong").textContent = String(bad);
    document.getElementById("statUnanswered").textContent = String(todo);

    const barOk = document.getElementById("masteryBarOk");
    const barBad = document.getElementById("masteryBarBad");
    if (barOk && barBad) {
      barOk.style.width = total > 0 ? `${(ok / total) * 100}%` : "0%";
      barBad.style.width = total > 0 ? `${(bad / total) * 100}%` : "0%";
    }
  }

  function syncDeckIdentityAndMastery() {
    const newId = computeDeckId(state.deckTitle, state.deckSource, state.rawQuestions);
    if (newId !== state.deckId) {
      state.deckId = newId;
      state.celebratedDeckId = null;
    }
    loadMastery();
    renderMasteryStats();
  }

  function updateLiveCount() {
    const badge = document.getElementById("liveQuestionCount");
    const titleEl = document.getElementById("autoMetaTitle");
    const sourceEl = document.getElementById("autoMetaSource");
    const previewEl = document.getElementById("exportNamePreview");
    const jsonInput = document.getElementById("jsonInput");
    const rawVal = jsonInput.value;

    try {
      const res = parseSmartDeck(rawVal);
      state.lastParsedRaw = rawVal;
      state.deckTitle = res.title;
      state.deckSource = res.source;
      state.rawQuestions = res.questions;
      syncDeckIdentityAndMastery();

      titleEl.textContent = state.deckTitle;
      sourceEl.textContent = state.deckSource || "Chưa có nguồn trong JSON (tự tạo khi dùng Prompt ✨)";
      previewEl.textContent = `Tệp xuất: ${getExportSlug()}.lqz`;

      badge.textContent = res.skipped > 0
        ? `${res.questions.length} câu (lọc ${res.skipped} lỗi)`
        : `${res.questions.length} câu`;
      badge.style.color = "#7ee2be";
      window.LQZ.app.syncHeaderMeta();
    } catch (e) {
      state.lastParsedRaw = "";
      state.rawQuestions = [];
      renderMasteryStats();
      titleEl.textContent = "Chưa có bộ đề hợp lệ";
      sourceEl.textContent = "Dán JSON từ NotebookLM hoặc mở tệp .lqz";
      previewEl.textContent = "Tệp xuất: quiz-studio.lqz";
      badge.textContent = rawVal.trim() ? "Lỗi JSON" : "0 câu";
      badge.style.color = rawVal.trim() ? "#f4a3a3" : "var(--text-muted)";
    }
  }

  function exportLqzFile() {
    const jsonInput = document.getElementById("jsonInput");
    try {
      const res = parseSmartDeck(jsonInput.value);
      state.deckTitle = res.title;
      state.deckSource = res.source;
      const deckObj = buildDeckObject(res.questions);
      const filename = `${getExportSlug()}.lqz`;
      const blob = new Blob([JSON.stringify(deckObj, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Đã lưu ${filename}`);
    } catch (err) {
      alert("Không thể xuất tệp .lqz: " + err.message);
    }
  }

  async function exportStandaloneHtml() {
    const jsonInput = document.getElementById("jsonInput");
    try {
      const res = parseSmartDeck(jsonInput.value);
      state.deckTitle = res.title;
      state.deckSource = res.source;
      const deckObj = buildDeckObject(res.questions);
      const payload = JSON.stringify(deckObj);

      const scriptPaths = [
        "js/config.js?v=5",
        "js/parser.js?v=5",
        "js/prompt.js?v=5",
        "js/quiz.js?v=5",
        "js/io.js?v=5",
        "js/app.js?v=5"
      ];

      let cssText = "";
      let scriptsCombined = "";
      try {
        const cssResp = await fetch("style.css?v=5");
        if (!cssResp.ok) throw new Error("CSS fetch failed");
        cssText = await cssResp.text();

        const jsTexts = await Promise.all(
          scriptPaths.map(p => fetch(p).then(r => {
            if (!r.ok) throw new Error("JS fetch failed: " + p);
            return r.text();
          }))
        );
        scriptsCombined = jsTexts.join("\n\n")
          .replace(/window\.LQZ\.EMBEDDED_DECK = null;/, `window.LQZ.EMBEDDED_DECK = ${payload};`);
      } catch (fetchErr) {
        alert("Trình duyệt chặn gom CSS/JS khi mở qua file://. Hãy dùng nút 'Lưu .lqz' hoặc chạy qua Web/GitHub Pages để xuất 1 tệp HTML đóng gói.");
        return;
      }

      const cloneDoc = document.documentElement.cloneNode(true);
      cloneDoc.querySelectorAll('link[rel="stylesheet"]').forEach(el => el.remove());
      cloneDoc.querySelectorAll('script[src^="js/"]').forEach(el => el.remove());

      const styleEl = document.createElement("style");
      styleEl.textContent = cssText;
      cloneDoc.querySelector("head").appendChild(styleEl);

      const scriptEl = document.createElement("script");
      scriptEl.textContent = scriptsCombined;
      cloneDoc.querySelector("body").appendChild(scriptEl);

      const exportedHtml = "<!DOCTYPE html>\n" + cloneDoc.outerHTML;
      const blob = new Blob([exportedHtml], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${getExportSlug()}.html`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Đã xuất ${getExportSlug()}.html`);
    } catch (err) {
      alert("Không thể xuất file HTML: " + err.message);
    }
  }

  async function pasteNewFromClipboard() {
    const jsonInput = document.getElementById("jsonInput");
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        jsonInput.value = text;
        updateLiveCount();
        saveToLocal();
        showToast("Đã dán bộ đề mới");
      } else {
        showToast("Bộ nhớ tạm trống");
      }
    } catch (e) {
      window.LQZ.app.setJsonDrawerOpen(true);
      jsonInput.focus();
      showToast("Chạm giữ và chọn Dán vào ô JSON");
    }
  }

  async function appendFromClipboard() {
    const jsonInput = document.getElementById("jsonInput");
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        showToast("Bộ nhớ tạm trống");
        return;
      }
      const prevCount = state.rawQuestions.length;
      const combinedRaw = jsonInput.value.trim() ? `${jsonInput.value.trim()}\n\n${text.trim()}` : text.trim();
      const res = parseSmartDeck(combinedRaw);
      state.deckTitle = res.title;
      state.deckSource = res.source;
      const cleanObj = buildDeckObject(res.questions);
      jsonInput.value = JSON.stringify(cleanObj, null, 2);
      updateLiveCount();
      saveToLocal();
      const added = res.questions.length - prevCount;
      showToast(`Đã nối thêm ${added > 0 ? added : 0} câu (Tổng: ${res.questions.length})`);
    } catch (err) {
      alert("Không thể nối dữ liệu: " + err.message);
    }
  }

  function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const jsonInput = document.getElementById("jsonInput");
    const reader = new FileReader();
    reader.onload = (ev) => {
      jsonInput.value = ev.target.result;
      updateLiveCount();
      saveToLocal();
      showToast("Đã mở " + file.name);
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  }

  function loadSampleDeck() {
    const sample = window.LQZ.SAMPLE_DECK;
    document.getElementById("jsonInput").value = JSON.stringify(sample, null, 2);
    updateLiveCount();
    saveToLocal();
    showToast("Đã nạp bộ đề mẫu");
  }

  return {
    saveToLocal,
    saveMastery,
    resetMastery,
    renderMasteryStats,
    syncDeckIdentityAndMastery,
    updateLiveCount,
    exportLqzFile,
    exportStandaloneHtml,
    pasteNewFromClipboard,
    appendFromClipboard,
    handleFileUpload,
    loadSampleDeck
  };
})();
