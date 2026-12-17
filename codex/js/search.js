/**
 * js/search.js
 * Xử lý Tìm kiếm & Thay thế chính xác theo chỉ số (không nhảy từ)
 * kèm lớp Highlight nổi bật kết quả tìm kiếm.
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  function renderSearchLayer() {
    const { state, el } = PCS;
    const text = el.codeInput.value;
    const { matches, activeIndex } = state.search;

    if (el.findBar.classList.contains('hidden') || !matches.length) {
      el.searchLayer.innerHTML = '';
      return;
    }

    let html = '';
    let cursor = 0;
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      if (m.start < cursor) continue;
      html += PCS.utils.escapeHtml(text.slice(cursor, m.start));
      const cls = i === activeIndex ? 'match-active' : 'match';
      html += `<mark class="${cls}">${PCS.utils.escapeHtml(text.slice(m.start, m.end))}</mark>`;
      cursor = m.end;
    }
    html += PCS.utils.escapeHtml(text.slice(cursor));
    el.searchLayer.innerHTML = html + (text.endsWith('\n') ? ' ' : '');
  }

  function computeMatches(preferPos = 0) {
    const { state, el } = PCS;
    const q = el.findInput.value;
    state.search.query = q;
    state.search.matches = [];
    state.search.activeIndex = -1;

    if (!q) {
      el.findCount.textContent = '0/0';
      renderSearchLayer();
      return;
    }

    const text = el.codeInput.value;
    const hay = state.search.matchCase ? text : text.toLowerCase();
    const needle = state.search.matchCase ? q : q.toLowerCase();

    let idx = hay.indexOf(needle, 0);
    while (idx !== -1) {
      state.search.matches.push({ start: idx, end: idx + q.length });
      idx = hay.indexOf(needle, idx + q.length);
    }

    if (state.search.matches.length > 0) {
      let chosen = state.search.matches.findIndex(m => m.start >= preferPos);
      if (chosen === -1) chosen = 0;
      state.search.activeIndex = chosen;
      el.findCount.textContent = `${chosen + 1}/${state.search.matches.length}`;
    } else {
      el.findCount.textContent = '0/0';
    }
    renderSearchLayer();
  }

  function scrollToMatch(match) {
    if (!match) return;
    const { state, el } = PCS;
    const before = el.codeInput.value.slice(0, match.start);
    const lineIdx = before.split('\n').length - 1;
    const colIdx = match.start - (before.lastIndexOf('\n') + 1);
    const targetTop = Math.max(0, 12 + lineIdx * state.lineHeight - el.editorPane.clientHeight / 3);
    const targetLeft = Math.max(0, 16 + colIdx * state.charWidth - el.editorPane.clientWidth / 3);
    el.editorPane.scrollTo({ top: targetTop, left: targetLeft, behavior: 'smooth' });
  }

  function jumpMatch(delta) {
    const { state, el } = PCS;
    const total = state.search.matches.length;
    if (total === 0) {
      PCS.utils.showToast('Không tìm thấy kết quả');
      return;
    }
    state.search.activeIndex = (state.search.activeIndex + delta + total) % total;
    const m = state.search.matches[state.search.activeIndex];
    el.findCount.textContent = `${state.search.activeIndex + 1}/${total}`;
    renderSearchLayer();
    el.codeInput.setSelectionRange(m.start, m.end);
    PCS.editor.updateGutterAndCursor(false);
    scrollToMatch(m);
  }

  function replaceActiveMatch() {
    const { state, el } = PCS;
    const { matches, activeIndex } = state.search;
    if (!matches.length || activeIndex < 0) {
      PCS.utils.showToast('Không có kết quả để thay thế');
      return;
    }
    const m = matches[activeIndex];
    const rep = el.replaceInput.value;
    PCS.editor.pushUndoSnapshot();
    const val = el.codeInput.value;
    el.codeInput.value = val.slice(0, m.start) + rep + val.slice(m.end);
    const nextPos = m.start + rep.length;
    el.codeInput.setSelectionRange(nextPos, nextPos);
    PCS.editor.onEditorInput(false);
    computeMatches(nextPos);
    if (state.search.activeIndex >= 0 && state.search.matches[state.search.activeIndex]) {
      scrollToMatch(state.search.matches[state.search.activeIndex]);
    }
  }

  function replaceAllMatches() {
    const { state, el } = PCS;
    const { matches } = state.search;
    if (!matches.length) {
      PCS.utils.showToast('Không có kết quả để thay thế');
      return;
    }
    const rep = el.replaceInput.value;
    const val = el.codeInput.value;
    let out = '';
    let cursor = 0;
    for (const m of matches) {
      out += val.slice(cursor, m.start) + rep;
      cursor = m.end;
    }
    out += val.slice(cursor);
    const count = matches.length;
    PCS.editor.pushUndoSnapshot();
    el.codeInput.value = out;
    PCS.editor.onEditorInput(false);
    computeMatches(0);
    PCS.utils.showToast(`Đã thay thế ${count} vị trí`);
  }

  function toggleFindBar(forceOpen) {
    const { el } = PCS;
    const show = typeof forceOpen === 'boolean' ? forceOpen : el.findBar.classList.contains('hidden');
    el.findBar.classList.toggle('hidden', !show);
    if (el.stripSearch) el.stripSearch.classList.toggle('active', show);
    if (show) {
      el.findInput.focus();
      el.findInput.select();
      computeMatches(el.codeInput.selectionStart);
    } else {
      PCS.state.search.matches = [];
      PCS.state.search.activeIndex = -1;
      renderSearchLayer();
      el.codeInput.focus();
    }
  }

  PCS.search = {
    renderSearchLayer,
    computeMatches,
    scrollToMatch,
    jumpMatch,
    replaceActiveMatch,
    replaceAllMatches,
    toggleFindBar
  };
})();