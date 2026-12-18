// js/app.js — Khởi tạo, điều hướng, nhóm giao diện & cử chỉ
window.LQZ = window.LQZ || {};

window.LQZ.app = (function () {
  const state = window.LQZ.state;
  const { showToast } = window.LQZ.utils;

  function syncHeaderMeta() {
    const appTitle = document.getElementById("appTitle");
    const headerSourceText = document.getElementById("headerSourceText");
    appTitle.textContent = "Quiz Studio";
    if (state.deckTitle) {
      headerSourceText.textContent = state.deckSource
        ? `${state.deckTitle} • ${state.deckSource}`
        : state.deckTitle;
      headerSourceText.classList.remove("hidden");
    } else {
      headerSourceText.classList.add("hidden");
    }
  }

  function updateStartLabel() {
    const lbl = document.getElementById("btnStartLabel");
    if (!lbl) return;
    const map = { "5": "Bắt đầu (5 câu)", "10": "Bắt đầu (10 câu)", "random": "Bắt đầu (Ngẫu nhiên)", "all": "Bắt đầu (Tất cả)" };
    lbl.textContent = map[state.selectedPack] || "Bắt đầu làm bài";
  }

  function setJsonDrawerOpen(isOpen) {
    const wrap = document.getElementById("jsonEditorWrap");
    const btn = document.getElementById("btnToggleJsonEditor");
    const lbl = document.getElementById("lblToggleJson");
    if (!wrap || !btn) return;
    wrap.classList.toggle("hidden", !isOpen);
    btn.classList.toggle("active", isOpen);
    btn.setAttribute("aria-expanded", String(isOpen));
    if (lbl) lbl.textContent = isOpen ? "Ẩn JSON" : "Xem JSON";
  }

  function switchView(name) {
    document.getElementById("viewImport").classList.toggle("hidden", name !== "import");
    document.getElementById("viewQuiz").classList.toggle("hidden", name !== "quiz");
    document.getElementById("viewSummary").classList.toggle("hidden", name !== "summary");

    document.getElementById("dockImport").classList.toggle("hidden", name !== "import");
    document.getElementById("dockQuiz").classList.toggle("hidden", name !== "quiz");
    document.getElementById("dockSummary").classList.toggle("hidden", name !== "summary");

    document.getElementById("btnNavImport").classList.toggle("active", name === "import");
    if (name === "import") window.LQZ.io.renderMasteryStats();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindAllEvents() {
    const { io, quiz, promptBuilder } = window.LQZ;
    const jsonInput = document.getElementById("jsonInput");

    promptBuilder.bindEvents();

    // Toggle JSON Drawer
    const btnToggleJson = document.getElementById("btnToggleJsonEditor");
    btnToggleJson.onclick = () => {
      const isHidden = document.getElementById("jsonEditorWrap").classList.contains("hidden");
      setJsonDrawerOpen(isHidden);
    };

    // Pack Size Buttons
    document.querySelectorAll("#packChips .pack-btn").forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll("#packChips .pack-btn").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        state.selectedPack = btn.dataset.pack;
        updateStartLabel();
      };
    });

    // Type Filter Chips
    document.querySelectorAll("#filterChips .filter-chip").forEach(chip => {
      chip.onclick = () => {
        document.querySelectorAll("#filterChips .filter-chip").forEach(c => c.classList.remove("selected"));
        chip.classList.add("selected");
        state.selectedFilter = chip.dataset.type;
      };
    });

    // Shuffle Toggle
    const btnToggleShuffle = document.getElementById("btnToggleShuffle");
    btnToggleShuffle.onclick = () => {
      state.shuffleEnabled = !state.shuffleEnabled;
      btnToggleShuffle.classList.toggle("active", state.shuffleEnabled);
      showToast(state.shuffleEnabled ? "Đã bật trộn câu" : "Giữ nguyên thứ tự");
    };

    // Mastery Reset
    document.getElementById("btnResetMastery").onclick = () => {
      if (confirm("Đặt lại toàn bộ lịch sử đúng/sai của bộ đề hiện tại?")) {
        io.resetMastery();
      }
    };

    // Data Actions
    document.getElementById("btnPasteClipboard").onclick = io.pasteNewFromClipboard;
    document.getElementById("btnAppendClipboard").onclick = io.appendFromClipboard;
    document.getElementById("fileInput").onchange = io.handleFileUpload;
    document.getElementById("btnLoadSample").onclick = io.loadSampleDeck;
    document.getElementById("btnExportLqz").onclick = io.exportLqzFile;
    document.getElementById("btnExportHtml").onclick = io.exportStandaloneHtml;

    document.getElementById("btnClearJson").onclick = () => {
      jsonInput.value = "";
      state.deckTitle = "";
      state.deckSource = "";
      io.updateLiveCount();
      syncHeaderMeta();
    };

    jsonInput.oninput = () => {
      io.updateLiveCount();
      io.saveToLocal();
    };

    // Quiz & Summary Controls
    document.getElementById("btnStartQuiz").onclick = () => quiz.startQuiz();
    document.getElementById("btnNextPack").onclick = () => quiz.startQuiz();
    document.getElementById("btnQuitQuiz").onclick = () => switchView("import");
    document.getElementById("btnNavImport").onclick = () => switchView("import");
    document.getElementById("btnBackToEdit").onclick = () => switchView("import");
    document.getElementById("btnRetryAll").onclick = () => quiz.startQuiz(state.quizQueue);

    // Mobile Swipe Left Gesture
    let touchStartX = 0;
    let touchStartY = 0;
    const questionCard = document.getElementById("questionCard");

    questionCard.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    questionCard.addEventListener("touchend", (e) => {
      if (!state.answered) return;
      const dx = e.changedTouches[0].screenX - touchStartX;
      const dy = e.changedTouches[0].screenY - touchStartY;
      if (dx < -65 && Math.abs(dy) < 55) {
        questionCard.style.transform = "translateX(-16px)";
        questionCard.style.opacity = "0.6";
        setTimeout(() => {
          questionCard.style.transform = "";
          questionCard.style.opacity = "";
          quiz.goNext();
        }, 110);
      }
    }, { passive: true });

    // Prompt Modal
    const promptModal = document.getElementById("promptModal");
    document.getElementById("btnShowPrompt").onclick = () => {
      promptBuilder.rebuildNotebookPrompt();
      promptModal.classList.remove("hidden");
    };
    document.getElementById("btnClosePrompt").onclick = () => promptModal.classList.add("hidden");
    promptModal.onclick = (e) => { if (e.target === promptModal) promptModal.classList.add("hidden"); };

    document.getElementById("btnCopyPrompt").onclick = () => {
      const text = document.getElementById("notebookPromptText").textContent;
      navigator.clipboard.writeText(text).then(() => {
        showToast("Đã sao chép Prompt");
        promptModal.classList.add("hidden");
      });
    };

    // Guide Modal
    const guideModal = document.getElementById("guideModal");
    document.getElementById("btnShowGuide").onclick = () => guideModal.classList.remove("hidden");
    document.getElementById("btnCloseGuide").onclick = () => guideModal.classList.add("hidden");
    document.getElementById("btnDoneGuide").onclick = () => guideModal.classList.add("hidden");
    guideModal.onclick = (e) => { if (e.target === guideModal) guideModal.classList.add("hidden"); };

    // 100% Mastery Celebration Modal
    const masteryModal = document.getElementById("masteryModal");
    document.getElementById("btnMasteryClose").onclick = () => masteryModal.classList.add("hidden");
    document.getElementById("btnMasteryReset").onclick = () => {
      io.resetMastery();
      masteryModal.classList.add("hidden");
    };
    masteryModal.onclick = (e) => { if (e.target === masteryModal) masteryModal.classList.add("hidden"); };

    // Desktop Enter Shortcut
    document.addEventListener("keydown", (e) => {
      if (document.getElementById("viewQuiz").classList.contains("hidden")) return;
      if (e.key === "Enter" && state.answered) {
        e.preventDefault();
        quiz.goNext();
      }
    });
  }

  function init() {
    bindAllEvents();
    updateStartLabel();
    window.LQZ.promptBuilder.rebuildNotebookPrompt();

    const jsonInput = document.getElementById("jsonInput");
    const embedded = window.LQZ.EMBEDDED_DECK;

    if (embedded && Array.isArray(embedded.questions)) {
      jsonInput.value = JSON.stringify(embedded, null, 2);
      window.LQZ.io.updateLiveCount();
      window.LQZ.quiz.startQuiz();
      return;
    }

    const savedJson = localStorage.getItem("lqz_v7_json");
    if (savedJson) {
      jsonInput.value = savedJson;
    } else {
      jsonInput.value = JSON.stringify(window.LQZ.SAMPLE_DECK, null, 2);
    }

    window.LQZ.io.updateLiveCount();
    syncHeaderMeta();
  }

  document.addEventListener("DOMContentLoaded", init);

  return { syncHeaderMeta, switchView, setJsonDrawerOpen, init };
})();
