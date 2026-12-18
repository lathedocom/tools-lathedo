// js/quiz.js — Động cơ làm bài 6 dạng, ưu tiên câu sai/chưa làm, gói 5/10/random, ghép cặp cân đối & kéo thả
window.LQZ = window.LQZ || {};

window.LQZ.quiz = (function () {
  const state = window.LQZ.state;
  const { showToast, escapeHtml, normalizeStr, shuffleArray, questionKey } = window.LQZ.utils;
  const { parseSmartDeck, buildDeckObject } = window.LQZ.parser;

  let dragSrcIdx = null;
  let dragOverIdx = null;

  // Xây dựng hàng đợi ưu tiên: Sai -> Chưa làm -> Đã đúng
  function buildPrioritizedQueue(pool, packMode) {
    const wrongList = [];
    const unansweredList = [];
    const correctList = [];

    for (const q of pool) {
      const st = state.masteryMap[questionKey(q)];
      if (st === "wrong") wrongList.push(q);
      else if (st === "correct") correctList.push(q);
      else unansweredList.push(q);
    }

    const mix = (arr) => (state.shuffleEnabled || packMode === "random") ? shuffleArray(arr) : arr;
    const prioritized = [...mix(wrongList), ...mix(unansweredList), ...mix(correctList)];

    if (packMode === "5") return prioritized.slice(0, 5);
    if (packMode === "10") return prioritized.slice(0, 10);
    if (packMode === "random") {
      // Gói ngẫu nhiên nhanh: ưu tiên câu sai/chưa làm nhưng lấy kích thước linh hoạt 7 câu (hoặc ít hơn nếu đề ngắn)
      const count = Math.min(prioritized.length, Math.max(5, Math.min(10, Math.ceil(prioritized.length * 0.4))));
      return shuffleArray(prioritized.slice(0, count));
    }
    return prioritized;
  }

  function updateQuizDockButton(mode) {
    // mode: "hidden" | "check" | "next" | "finish"
    const btn = document.getElementById("btnQuizAction");
    const label = document.getElementById("btnQuizActionLabel");
    const icon = document.getElementById("btnQuizActionIcon");

    if (mode === "hidden") {
      btn.classList.add("hidden");
      return;
    }

    btn.classList.remove("hidden");
    if (mode === "check") {
      label.textContent = "Kiểm tra đáp án";
      icon.innerHTML = `<polyline points="20 6 9 17 4 12"/>`;
      btn.onclick = submitCurrentComplexOrFill;
    } else if (mode === "next") {
      label.textContent = "Câu tiếp theo";
      icon.innerHTML = `<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>`;
      btn.onclick = goNext;
    } else if (mode === "finish") {
      label.textContent = "Xem kết quả";
      icon.innerHTML = `<polyline points="20 6 9 17 4 12"/>`;
      btn.onclick = showSummary;
    }
  }

  function startQuiz(customList = null) {
    const jsonInput = document.getElementById("jsonInput");
    try {
      if (!customList) {
        const res = parseSmartDeck(jsonInput.value);
        state.deckTitle = res.title;
        state.deckSource = res.source;
        state.rawQuestions = res.questions;
        window.LQZ.io.syncDeckIdentityAndMastery();

        const cleanObj = buildDeckObject(state.rawQuestions);
        jsonInput.value = JSON.stringify(cleanObj, null, 2);
        window.LQZ.io.updateLiveCount();
        window.LQZ.io.saveToLocal();
        if (res.skipped > 0) {
          showToast(`Đã tự sửa JSON và lọc ${res.skipped} câu lỗi từ AI`);
        }
      }

      const pool = customList
        ? [...customList]
        : state.rawQuestions.filter(q => state.selectedFilter === "all" || q.type === state.selectedFilter);

      if (pool.length === 0) {
        showToast("Không có câu hỏi thuộc dạng đã chọn");
        return;
      }

      state.quizQueue = customList ? pool : buildPrioritizedQueue(pool, state.selectedPack);
      state.currentIndex = 0;
      state.score = 0;
      state.resultsLog = [];
      window.LQZ.app.syncHeaderMeta();
      window.LQZ.app.switchView("quiz");
      renderQuestion();
    } catch (err) {
      alert("Lỗi dữ liệu: " + err.message);
    }
  }

  function renderQuestion() {
    state.answered = false;
    state.multiPicked = new Set();
    const q = state.quizQueue[state.currentIndex];
    const total = state.quizQueue.length;

    document.getElementById("progressLabel").textContent = `${state.currentIndex + 1}/${total}`;
    document.getElementById("scoreLiveLabel").textContent = `${state.score}`;
    document.getElementById("progressFill").style.width = `${(state.currentIndex / total) * 100}%`;

    const badge = document.getElementById("questionBadge");
    const refTag = document.getElementById("questionRefTag");
    const prevStatusTag = document.getElementById("questionPrevStatus");
    const qText = document.getElementById("questionText");
    const area = document.getElementById("interactiveArea");
    const feedbackBox = document.getElementById("feedbackBox");
    const swipeHint = document.getElementById("swipeHint");

    // Hiển thị nhãn nếu câu này trước đó từng làm sai
    const prevSt = state.masteryMap[questionKey(q)];
    if (prevSt === "wrong") {
      prevStatusTag.textContent = "Ưu tiên • Từng sai";
      prevStatusTag.className = "status-dot-tag prev-wrong";
    } else if (!prevSt) {
      prevStatusTag.textContent = "Mới";
      prevStatusTag.className = "status-dot-tag";
    } else {
      prevStatusTag.className = "status-dot-tag hidden";
    }

    if (q.ref) {
      refTag.innerHTML = `<svg class="icon icon-xs" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span>${escapeHtml(q.ref)}</span>`;
      refTag.classList.remove("hidden");
    } else {
      refTag.classList.add("hidden");
    }

    area.innerHTML = "";
    feedbackBox.classList.add("hidden");
    feedbackBox.classList.remove("ok", "bad");
    swipeHint.classList.add("hidden");

    if (q.type === "true_false") {
      badge.innerHTML = `<svg class="icon icon-xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg><span>Đúng / Sai</span>`;
      qText.textContent = q.question;
      updateQuizDockButton("hidden");

      const row = document.createElement("div");
      row.className = "tf-row";
      [
        { label: "Đúng", val: true, svg: `<svg class="icon icon-lg" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>` },
        { label: "Sai", val: false, svg: `<svg class="icon icon-lg" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>` }
      ].forEach(opt => {
        const btn = document.createElement("button");
        btn.className = "ans-btn";
        btn.dataset.val = String(opt.val);
        btn.innerHTML = `${opt.svg}<span>${opt.label}</span>`;
        btn.onclick = () => evaluateAnswer(opt.val, btn);
        row.appendChild(btn);
      });
      area.appendChild(row);

    } else if (q.type === "multiple_choice") {
      badge.innerHTML = `<svg class="icon icon-xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg><span>1 lựa chọn</span>`;
      qText.textContent = q.question;
      updateQuizDockButton("hidden");

      const letters = ["A", "B", "C", "D", "E", "F"];
      q.options.forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.className = "ans-btn";
        btn.dataset.idx = String(idx);
        btn.innerHTML = `<span class="ans-badge">${letters[idx] || idx + 1}</span><span>${escapeHtml(optText)}</span>`;
        btn.onclick = () => evaluateAnswer(idx, btn);
        area.appendChild(btn);
      });

    } else if (q.type === "multi_select") {
      badge.innerHTML = `<svg class="icon icon-xs" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12l3 3 5-6"/></svg><span>Nhiều lựa chọn</span>`;
      qText.textContent = q.question;
      updateQuizDockButton("check");

      const letters = ["A", "B", "C", "D", "E", "F"];
      q.options.forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.className = "ans-btn";
        btn.dataset.idx = String(idx);
        btn.innerHTML = `<span class="ans-badge square">${letters[idx] || idx + 1}</span><span>${escapeHtml(optText)}</span>`;
        btn.onclick = () => {
          if (state.answered) return;
          if (state.multiPicked.has(idx)) {
            state.multiPicked.delete(idx);
            btn.classList.remove("picked");
          } else {
            state.multiPicked.add(idx);
            btn.classList.add("picked");
          }
        };
        area.appendChild(btn);
      });

    } else if (q.type === "fill_blank") {
      badge.innerHTML = `<svg class="icon icon-xs" viewBox="0 0 24 24"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg><span>Điền thuật ngữ</span>`;
      qText.innerHTML = escapeHtml(q.question).replace(/\[___+\]|_{3,}/g, '<span class="blank-pill">?</span>');
      updateQuizDockButton("check");

      area.innerHTML = `
        <div class="fill-area">
          <input type="text" id="fillAnswerInput" placeholder="Nhập thuật ngữ hoặc từ tương đồng..." autocomplete="off" enterkeyhint="done" />
          <button class="icon-btn" id="btnHintFill" title="Gợi ý 2 ký tự đầu" style="flex-shrink:0;">
            <svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
          </button>
        </div>
      `;
      const input = document.getElementById("fillAnswerInput");
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !state.answered) {
          e.preventDefault();
          evaluateAnswer(input.value);
        }
      };
      document.getElementById("btnHintFill").onclick = () => {
        const firstAns = Array.isArray(q.answer) ? String(q.answer[0]) : String(q.answer);
        input.value = firstAns.slice(0, Math.min(2, firstAns.length));
        input.focus();
      };
      if (window.innerWidth >= 768) setTimeout(() => input.focus(), 60);

    } else if (q.type === "matching") {
      badge.innerHTML = `<svg class="icon icon-xs" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>Ghép cặp (Chạm trái → phải)</span>`;
      qText.textContent = q.question;
      updateQuizDockButton("check");

      const lefts = q.pairs.map((p, i) => ({ id: i, text: p.left }));
      const rights = shuffleArray(q.pairs.map((p, i) => ({ id: i, text: p.right })));
      state.matchState = { leftItems: lefts, rightItems: rights, selectedLeft: 0, userPairs: {} };
      renderMatchingBoard();

    } else if (q.type === "ordering") {
      badge.innerHTML = `<svg class="icon icon-xs" viewBox="0 0 24 24"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg><span>Sắp xếp (Kéo & Thả)</span>`;
      qText.textContent = q.question;
      updateQuizDockButton("check");

      let shuffled = q.items.map((text, idx) => ({ origIdx: idx, text }));
      if (shuffled.length > 1) {
        shuffled = shuffleArray(shuffled);
        if (shuffled.every((it, i) => it.origIdx === i)) {
          [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
        }
      }
      state.orderState = shuffled;
      renderOrderingBoard();
    }
  }

  // Balanced 2-column CSS Grid: row i always renders left[i] and right[i] with IDENTICAL height
  function renderMatchingBoard() {
    const area = document.getElementById("interactiveArea");
    const ms = state.matchState;
    area.innerHTML = `<div class="match-grid-balanced" id="matchGridBalanced"></div>`;
    const grid = document.getElementById("matchGridBalanced");

    const count = Math.max(ms.leftItems.length, ms.rightItems.length);
    for (let i = 0; i < count; i++) {
      // Left cell of row i
      const lItem = ms.leftItems[i];
      const lBtn = document.createElement("button");
      lBtn.className = "match-node match-left";
      lBtn.dataset.lidx = String(i);
      const pairedRightIdx = ms.userPairs[i];
      if (ms.selectedLeft === i) lBtn.classList.add("active");
      else if (pairedRightIdx !== undefined) lBtn.classList.add("paired");

      lBtn.innerHTML = `<span>${escapeHtml(lItem.text)}</span><span class="pair-tag">${i + 1}</span>`;
      lBtn.onclick = () => {
        if (state.answered) return;
        ms.selectedLeft = i;
        renderMatchingBoard();
      };
      grid.appendChild(lBtn);

      // Right cell of row i
      const rItem = ms.rightItems[i];
      const rBtn = document.createElement("button");
      rBtn.className = "match-node match-right";
      rBtn.dataset.ridx = String(i);
      const linkedLeftEntry = Object.entries(ms.userPairs).find(([, r]) => r === i);
      const linkedLeftIdx = linkedLeftEntry ? Number(linkedLeftEntry[0]) : null;
      if (linkedLeftIdx !== null) rBtn.classList.add("paired");

      rBtn.innerHTML = `<span class="pair-tag">${linkedLeftIdx !== null ? linkedLeftIdx + 1 : "?"}</span><span style="flex:1;">${escapeHtml(rItem.text)}</span>`;
      rBtn.onclick = () => {
        if (state.answered) return;
        if (ms.selectedLeft === null) {
          if (linkedLeftIdx !== null) {
            delete ms.userPairs[linkedLeftIdx];
            ms.selectedLeft = linkedLeftIdx;
            renderMatchingBoard();
            return;
          }
          showToast("Chạm chọn 1 mục bên trái trước");
          return;
        }
        for (const k of Object.keys(ms.userPairs)) {
          if (ms.userPairs[k] === i) delete ms.userPairs[k];
        }
        ms.userPairs[ms.selectedLeft] = i;
        const nextUnpaired = ms.leftItems.findIndex((_, idx) => ms.userPairs[idx] === undefined);
        ms.selectedLeft = nextUnpaired !== -1 ? nextUnpaired : null;
        renderMatchingBoard();
      };
      grid.appendChild(rBtn);
    }
  }

  function renderOrderingBoard() {
    const area = document.getElementById("interactiveArea");
    area.innerHTML = `
      <div class="order-hint">
        <svg class="icon icon-xs" style="color:var(--accent-light);" viewBox="0 0 24 24"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>
        <span>Nhấn giữ & kéo thả để sắp xếp</span>
      </div>
      <div class="order-list" id="orderList"></div>
    `;
    const list = document.getElementById("orderList");

    state.orderState.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "order-row";
      row.dataset.idx = String(idx);
      row.innerHTML = `
        <span class="drag-grip" aria-hidden="true">
          <svg class="icon icon-xs" viewBox="0 0 24 24">
            <circle cx="9" cy="6" r="1.2" fill="currentColor" stroke="none"/>
            <circle cx="15" cy="6" r="1.2" fill="currentColor" stroke="none"/>
            <circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none"/>
            <circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none"/>
            <circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none"/>
            <circle cx="15" cy="18" r="1.2" fill="currentColor" stroke="none"/>
          </svg>
        </span>
        <span class="order-num">${idx + 1}</span>
        <span class="order-text">${escapeHtml(item.text)}</span>
      `;

      row.addEventListener("pointerdown", (e) => {
        if (state.answered) return;
        e.preventDefault();
        dragSrcIdx = idx;
        dragOverIdx = idx;
        row.classList.add("dragging");
        try { row.setPointerCapture(e.pointerId); } catch (err) {}

        const onMove = (ev) => {
          if (dragSrcIdx === null) return;
          const rows = [...list.querySelectorAll(".order-row")];
          let targetIdx = dragSrcIdx;
          for (let i = 0; i < rows.length; i++) {
            const rect = rows[i].getBoundingClientRect();
            const midY = rect.top + rect.height / 2;
            if (ev.clientY >= rect.top - 10 && ev.clientY <= rect.bottom + 10) {
              targetIdx = i;
              break;
            }
            if (ev.clientY < midY) {
              targetIdx = i;
              break;
            }
            targetIdx = i;
          }
          if (targetIdx !== dragOverIdx) {
            rows.forEach(r => r.classList.remove("drag-over"));
            if (targetIdx !== dragSrcIdx && rows[targetIdx]) {
              rows[targetIdx].classList.add("drag-over");
            }
            dragOverIdx = targetIdx;
          }
        };

        const onUp = (ev) => {
          row.removeEventListener("pointermove", onMove);
          row.removeEventListener("pointerup", onUp);
          row.removeEventListener("pointercancel", onUp);
          row.classList.remove("dragging");
          try { row.releasePointerCapture(ev.pointerId); } catch (err) {}

          if (dragSrcIdx !== null && dragOverIdx !== null && dragSrcIdx !== dragOverIdx) {
            const [moved] = state.orderState.splice(dragSrcIdx, 1);
            state.orderState.splice(dragOverIdx, 0, moved);
          }
          dragSrcIdx = null;
          dragOverIdx = null;
          renderOrderingBoard();
        };

        row.addEventListener("pointermove", onMove);
        row.addEventListener("pointerup", onUp);
        row.addEventListener("pointercancel", onUp);
      });

      list.appendChild(row);
    });
  }

  function submitCurrentComplexOrFill() {
    if (state.answered) return;
    const q = state.quizQueue[state.currentIndex];
    if (q.type === "multi_select") {
      if (state.multiPicked.size === 0) {
        showToast("Hãy chọn ít nhất 1 đáp án");
        return;
      }
      evaluateAnswer([...state.multiPicked].sort((a, b) => a - b));
    } else if (q.type === "fill_blank") {
      const inp = document.getElementById("fillAnswerInput");
      evaluateAnswer(inp ? inp.value : "");
    } else if (q.type === "matching") {
      if (Object.keys(state.matchState.userPairs).length < q.pairs.length) {
        showToast(`Hãy ghép đủ ${q.pairs.length} cặp trước khi kiểm tra`);
        return;
      }
      evaluateAnswer(state.matchState.userPairs);
    } else if (q.type === "ordering") {
      evaluateAnswer(state.orderState);
    }
  }

  function evaluateAnswer(userVal, clickedBtn = null) {
    if (state.answered) return;
    state.answered = true;
    const q = state.quizQueue[state.currentIndex];
    let isCorrect = false;
    let userDisplay = "";
    let validTerms = [];

    if (q.type === "true_false") {
      isCorrect = Boolean(userVal) === Boolean(q.answer);
      userDisplay = userVal ? "Đúng" : "Sai";
      validTerms = [q.answer ? "Đúng" : "Sai"];

      document.querySelectorAll("#interactiveArea .ans-btn").forEach(btn => {
        btn.disabled = true;
        const bVal = btn.dataset.val === "true";
        if (bVal === Boolean(q.answer)) btn.classList.add("correct");
        else if (btn === clickedBtn && !isCorrect) btn.classList.add("wrong");
      });

    } else if (q.type === "multiple_choice") {
      isCorrect = Number(userVal) === Number(q.answer);
      userDisplay = q.options[userVal] || "";
      validTerms = [q.options[q.answer] || ""];

      document.querySelectorAll("#interactiveArea .ans-btn").forEach(btn => {
        btn.disabled = true;
        const idx = Number(btn.dataset.idx);
        if (idx === Number(q.answer)) btn.classList.add("correct");
        else if (btn === clickedBtn && !isCorrect) btn.classList.add("wrong");
      });

    } else if (q.type === "multi_select") {
      const expected = [...new Set(q.answer.map(Number))].sort((a, b) => a - b);
      const picked = [...userVal].sort((a, b) => a - b);
      isCorrect = expected.length === picked.length && expected.every((v, i) => v === picked[i]);

      const letters = ["A", "B", "C", "D", "E", "F"];
      userDisplay = picked.map(i => `${letters[i]}: ${q.options[i]}`).join("; ");
      validTerms = expected.map(i => `${letters[i]}. ${q.options[i]}`);

      document.querySelectorAll("#interactiveArea .ans-btn").forEach(btn => {
        btn.disabled = true;
        btn.classList.remove("picked");
        const idx = Number(btn.dataset.idx);
        const inExp = expected.includes(idx);
        const inPick = picked.includes(idx);
        if (inExp && inPick) btn.classList.add("correct");
        else if (!inExp && inPick) btn.classList.add("wrong");
        else if (inExp && !inPick) btn.classList.add("missed");
      });

    } else if (q.type === "fill_blank") {
      const input = document.getElementById("fillAnswerInput");
      if (input) {
        input.blur();
        input.disabled = true;
      }
      const hintBtn = document.getElementById("btnHintFill");
      if (hintBtn) hintBtn.disabled = true;

      userDisplay = (input ? input.value.trim() : "") || "(Bỏ trống)";
      validTerms = Array.isArray(q.answer) ? q.answer.map(String) : [String(q.answer)];
      const normUser = normalizeStr(userDisplay);
      isCorrect = normUser.length > 0 && validTerms.some(ans => normalizeStr(ans) === normUser);

      const pill = document.querySelector(".blank-pill");
      if (pill) {
        pill.textContent = validTerms[0];
        pill.style.color = isCorrect ? "#7ee2be" : "#f4a3a3";
        pill.style.borderColor = isCorrect ? "var(--success)" : "var(--danger)";
        pill.style.background = isCorrect ? "var(--success-soft)" : "var(--danger-soft)";
      }

    } else if (q.type === "matching") {
      let correctCount = 0;
      const ms = state.matchState;
      const leftNodes = document.querySelectorAll("#matchGridBalanced .match-left");
      const rightNodes = document.querySelectorAll("#matchGridBalanced .match-right");

      ms.leftItems.forEach((lItem, lIdx) => {
        const rIdx = ms.userPairs[lIdx];
        const rItem = ms.rightItems[rIdx];
        const ok = rItem && rItem.id === lItem.id;
        if (ok) correctCount++;
        leftNodes[lIdx].disabled = true;
        leftNodes[lIdx].classList.remove("active", "paired");
        leftNodes[lIdx].classList.add(ok ? "correct" : "wrong");
        if (rightNodes[rIdx]) {
          rightNodes[rIdx].disabled = true;
          rightNodes[rIdx].classList.remove("paired");
          rightNodes[rIdx].classList.add(ok ? "correct" : "wrong");
        }
      });

      isCorrect = correctCount === q.pairs.length;
      userDisplay = `Ghép đúng ${correctCount}/${q.pairs.length} cặp`;
      validTerms = q.pairs.map(p => `${p.left} ↔ ${p.right}`);

    } else if (q.type === "ordering") {
      let correctPos = 0;
      const rows = document.querySelectorAll("#orderList .order-row");
      state.orderState.forEach((item, idx) => {
        const ok = item.origIdx === idx;
        if (ok) correctPos++;
        rows[idx].classList.add("locked", ok ? "correct" : "wrong");
      });
      isCorrect = correctPos === q.items.length;
      userDisplay = state.orderState.map((it, i) => `${i + 1}. ${it.text}`).join(" → ");
      validTerms = q.items.map((txt, i) => `${i + 1}. ${txt}`);
    }

    // Cập nhật lịch sử đúng / sai vào bộ nhớ tiến độ
    state.masteryMap[questionKey(q)] = isCorrect ? "correct" : "wrong";
    window.LQZ.io.saveMastery();

    if (isCorrect) state.score++;
    document.getElementById("scoreLiveLabel").textContent = `${state.score}`;
    document.getElementById("progressFill").style.width = `${((state.currentIndex + 1) / state.quizQueue.length) * 100}%`;

    state.resultsLog.push({ questionObj: q, isCorrect, userDisplay, validTerms });

    const feedbackBox = document.getElementById("feedbackBox");
    const feedbackTitle = document.getElementById("feedbackTitle");
    const acceptedTermsBox = document.getElementById("acceptedTermsBox");
    const explanationText = document.getElementById("explanationText");

    feedbackBox.classList.remove("hidden");
    feedbackBox.classList.add(isCorrect ? "ok" : "bad");
    feedbackTitle.innerHTML = isCorrect
      ? `<svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg><span>Chính xác!</span>`
      : `<svg class="icon icon-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg><span>Chưa chính xác</span>`;

    if (["fill_blank", "multi_select", "matching", "ordering"].includes(q.type) || !isCorrect) {
      acceptedTermsBox.classList.remove("hidden");
      acceptedTermsBox.innerHTML = validTerms
        .map(t => `<span class="syn-chip">${escapeHtml(t)}</span>`)
        .join("");
    } else {
      acceptedTermsBox.classList.add("hidden");
    }

    explanationText.textContent = q.explanation;

    updateQuizDockButton(state.currentIndex < state.quizQueue.length - 1 ? "next" : "finish");

    if ("ontouchstart" in window) {
      document.getElementById("swipeHint").classList.remove("hidden");
    }
  }

  function goNext() {
    if (!state.answered) return;
    if (state.currentIndex < state.quizQueue.length - 1) {
      state.currentIndex++;
      renderQuestion();
    } else {
      showSummary();
    }
  }

  function checkAllMasteredAndCelebrate() {
    const total = state.rawQuestions.length;
    if (total === 0) return;
    let correctTotal = 0;
    for (const q of state.rawQuestions) {
      if (state.masteryMap[questionKey(q)] === "correct") correctTotal++;
    }
    if (correctTotal === total && state.celebratedDeckId !== state.deckId) {
      state.celebratedDeckId = state.deckId;
      document.getElementById("masteryModalDesc").textContent =
        `Bạn đã trả lời đúng toàn bộ ${total}/${total} câu hỏi trong "${state.deckTitle}". Kiến thức bộ đề này đã được chinh phục hoàn toàn!`;
      document.getElementById("masteryModal").classList.remove("hidden");
    }
  }

  function showSummary() {
    window.LQZ.app.switchView("summary");
    window.LQZ.io.renderMasteryStats();

    const total = state.quizQueue.length;
    const pct = Math.round((state.score / total) * 100);
    document.getElementById("finalScoreCircle").textContent = `${pct}%`;
    document.getElementById("finalScoreRatio").textContent = `${state.score} / ${total}`;
    document.getElementById("finalScoreHeadline").textContent =
      pct === 100 ? "Xuất sắc! Đúng hết lượt này" : pct >= 70 ? "Khá tốt, tiếp tục phát huy!" : "Xem lại các chú thích nhé!";

    // Tiến độ tổng toàn bộ bộ đề
    let allCorrect = 0;
    let allWrong = 0;
    for (const q of state.rawQuestions) {
      const st = state.masteryMap[questionKey(q)];
      if (st === "correct") allCorrect++;
      else if (st === "wrong") allWrong++;
    }
    const allTodo = state.rawQuestions.length - allCorrect - allWrong;
    document.getElementById("summaryMasteryLine").textContent =
      `Tiến độ toàn bộ đề: Đúng ${allCorrect}/${state.rawQuestions.length} • Sai ${allWrong} • Chưa làm ${allTodo}`;

    document.getElementById("summarySourceLine").textContent = state.deckSource ? `Nguồn: ${state.deckSource}` : "";

    const wrongItems = state.resultsLog.filter(r => !r.isCorrect).map(r => r.questionObj);
    const btnRetryWrong = document.getElementById("btnRetryWrong");
    btnRetryWrong.classList.toggle("hidden", wrongItems.length === 0);
    btnRetryWrong.onclick = () => startQuiz(wrongItems);

    const reviewList = document.getElementById("reviewList");
    reviewList.innerHTML = "";
    state.resultsLog.forEach((item, idx) => {
      const div = document.createElement("div");
      div.className = `review-card ${item.isCorrect ? "ok" : "bad"}`;
      const statusSvg = item.isCorrect
        ? `<svg class="icon icon-xs" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>`
        : `<svg class="icon icon-xs" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      const refPart = item.questionObj.ref
        ? `<span style="color:var(--accent-light); font-size:0.76rem; font-weight:600;">[${escapeHtml(item.questionObj.ref)}]</span> `
        : "";
      div.innerHTML = `
        <div class="review-status-icon">${statusSvg}</div>
        <div style="flex:1; min-width:0;">
          <div style="font-weight:700; font-size:0.92rem; margin-bottom:3px;">${idx + 1}. ${refPart}${escapeHtml(item.questionObj.question)}</div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-bottom:4px;">
            Bạn làm: <strong style="color:${item.isCorrect ? "#7ee2be" : "#f4a3a3"}">${escapeHtml(item.userDisplay)}</strong>
            ${!item.isCorrect ? ` • Đáp án: <strong style="color:#7ee2be">${escapeHtml(item.validTerms.join(" | "))}</strong>` : ""}
          </div>
          <div style="font-size:0.85rem; color:var(--text);">${escapeHtml(item.questionObj.explanation)}</div>
        </div>
      `;
      reviewList.appendChild(div);
    });

    checkAllMasteredAndCelebrate();
  }

  return {
    startQuiz,
    renderQuestion,
    submitCurrentComplexOrFill,
    goNext,
    showSummary
  };
})();
