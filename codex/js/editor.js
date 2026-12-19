/**
 * js/editor.js
 * Quản lý lõi trình soạn thảo 5 lớp đồng bộ:
 * - Cột số thứ tự dòng (Gutter) & vị trí con trỏ
 * - Đường căn lề dọc theo hàm/khối (Indent Guides)
 * - Lớp tô màu cú pháp (Syntax Layer) & khóa cuộn 0px caret drift
 * - Thao tác dòng nhanh, Format code, Undo/Redo, Tự động lưu
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  let syntaxTimer = null;
  let guideTimer = null;
  let saveTimer = null;
  let undoTimer = null;

  function measureCharWidth() {
    if (!PCS.el.charMeasure) return;
    const rect = PCS.el.charMeasure.getBoundingClientRect();
    if (rect.width > 0) {
      PCS.state.charWidth = rect.width / 10;
    }
  }

  function renderIndentGuides(text, activeLine) {
    const { state, el } = PCS;
    if (!state.showIndentGuides || text.length > 80000) {
      el.indentGuidesInner.innerHTML = '';
      return;
    }

    const lines = text.split('\n');
    if (lines.length > 2000) {
      el.indentGuidesInner.innerHTML = '';
      return;
    }
    const tabSize = 2;
    const levels = lines.map(line => {
      if (line.trim().length === 0) return -1;
      let spaces = 0;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === ' ') spaces += 1;
        else if (line[i] === '\t') spaces += tabSize;
        else break;
      }
      return Math.floor(spaces / tabSize);
    });

    // Nối liền đường dọc qua các dòng trống bên trong hàm/khối
    for (let i = 0; i < levels.length; i++) {
      if (levels[i] === -1) {
        let prev = 0;
        for (let p = i - 1; p >= 0; p--) {
          if (levels[p] !== -1) { prev = levels[p]; break; }
        }
        let next = 0;
        for (let n = i + 1; n < levels.length; n++) {
          if (levels[n] !== -1) { next = levels[n]; break; }
        }
        levels[i] = Math.min(prev, next);
      }
    }

    const activeIdx = Math.max(0, Math.min(levels.length - 1, activeLine - 1));
    const activeLvl = levels[activeIdx] || 0;
    let activeScopeStart = -1;
    let activeScopeEnd = -1;

    if (activeLvl > 0) {
      activeScopeStart = activeIdx;
      while (activeScopeStart > 0 && levels[activeScopeStart - 1] >= activeLvl) activeScopeStart--;
      activeScopeEnd = activeIdx;
      while (activeScopeEnd < levels.length - 1 && levels[activeScopeEnd + 1] >= activeLvl) activeScopeEnd++;
    }

    const maxLevel = levels.reduce((m, v) => Math.max(m, v), 0);
    const padLeft = 16;
    const padTop = 12;
    const lh = state.lineHeight;
    const cw = state.charWidth;
    const fragments = [];

    for (let lvl = 1; lvl <= maxLevel; lvl++) {
      let i = 0;
      while (i < levels.length) {
        if (levels[i] >= lvl) {
          const start = i;
          while (i < levels.length && levels[i] >= lvl) i++;
          const end = i - 1;
          const leftPx = Math.round(padLeft + (lvl - 1) * tabSize * cw);
          const topPx = padTop + start * lh;
          const heightPx = (end - start + 1) * lh;
          const isActive = (lvl === activeLvl && start <= activeScopeStart && end >= activeScopeEnd);
          fragments.push(
            `<div class="indent-guide${isActive ? ' active' : ''}" style="left:${leftPx}px;top:${topPx}px;height:${heightPx}px;"></div>`
          );
        } else {
          i++;
        }
      }
    }

    el.indentGuidesInner.innerHTML = fragments.join('');
  }

  function renderSyntaxLayer() {
    const { state, el } = PCS;
    const text = el.codeInput.value;
    const suffix = text.endsWith('\n') ? ' ' : '';
    if (text.length > 80000) {
      el.syntaxLayer.textContent = text + suffix;
    } else {
      const langId = PCS.utils.getLangId(state.activeFile);
      el.syntaxLayer.innerHTML = PCS.highlighter.highlightCode(text, langId) + suffix;
    }
    if (el.codeInput.scrollTop !== 0) el.codeInput.scrollTop = 0;
    if (el.codeInput.scrollLeft !== 0) el.codeInput.scrollLeft = 0;
  }

  function updateGutterIndicators() {
    const { state, el } = PCS;
    if (!PCS.problems || !PCS.problems.getLineSeverityMap) return;
    const sevMap = PCS.problems.getLineSeverityMap(state.activeFile);
    const children = el.gutter.children;
    for (let i = 0; i < children.length; i++) {
      const sev = sevMap[i + 1];
      children[i].classList.toggle('has-error', sev === 'E');
      children[i].classList.toggle('has-warning', sev === 'W');
    }
  }

  function updateGutterAndCursor(rebuildGutter = true) {
    const { state, el } = PCS;
    const text = el.codeInput.value;
    const lineCount = text.split('\n').length;
    const pos = el.codeInput.selectionStart || 0;
    const before = text.slice(0, pos);
    const currentLine = before.split('\n').length;
    const currentCol = pos - before.lastIndexOf('\n');

    if (rebuildGutter || lineCount !== state.lastLineCount) {
      const sevMap = (PCS.problems && PCS.problems.getLineSeverityMap)
        ? PCS.problems.getLineSeverityMap(state.activeFile)
        : {};
      let html = '';
      for (let i = 1; i <= lineCount; i++) {
        const sevCls = sevMap[i] === 'E' ? ' has-error' : (sevMap[i] === 'W' ? ' has-warning' : '');
        html += `<div class="gutter-line${i === currentLine ? ' active' : ''}${sevCls}">${i}</div>`;
      }
      el.gutter.innerHTML = html;
      state.lastLineCount = lineCount;
      state.lastActiveLine = currentLine;
    } else if (currentLine !== state.lastActiveLine) {
      const prevEl = el.gutter.children[state.lastActiveLine - 1];
      const nextEl = el.gutter.children[currentLine - 1];
      if (prevEl) prevEl.classList.remove('active');
      if (nextEl) nextEl.classList.add('active');
      state.lastActiveLine = currentLine;
      renderIndentGuides(text, currentLine);
    }

    el.activeLineBar.style.top = `${12 + (currentLine - 1) * state.lineHeight}px`;
    if (el.statusCursor) {
      el.statusCursor.textContent = `Ln ${currentLine}, Col ${currentCol}`;
    }
  }

  function renderAllEditorLayers() {
    const { state, el } = PCS;
    renderSyntaxLayer();
    if (!el.findBar.classList.contains('hidden') && state.search.query) {
      PCS.search.computeMatches(el.codeInput.selectionStart);
    } else {
      PCS.search.renderSearchLayer();
    }
    updateGutterAndCursor(true);
    renderIndentGuides(el.codeInput.value, state.lastActiveLine);
    if (PCS.problems && PCS.problems.scheduleAnalyze) {
      PCS.problems.scheduleAnalyze(true);
    }
  }

    function syncEditorOnEdit() {
    const { state, el } = PCS;
    const text = el.codeInput.value;

    clearTimeout(syntaxTimer);
    if (text.length > 8000) {
      // Hiện chữ ngay lập tức bằng textContent (< 2ms), tô màu sau 80ms
      el.syntaxLayer.textContent = text + (text.endsWith('\n') ? ' ' : '');
      syntaxTimer = setTimeout(renderSyntaxLayer, 80);
    } else {
      renderSyntaxLayer();
    }

    updateGutterAndCursor(false);

    if (!el.findBar.classList.contains('hidden') && state.search.query) {
      PCS.search.computeMatches(el.codeInput.selectionStart);
    }
    if (PCS.problems && PCS.problems.scheduleAnalyze) {
      PCS.problems.scheduleAnalyze(true);
    }
    clearTimeout(guideTimer);
    guideTimer = setTimeout(() => {
      renderIndentGuides(el.codeInput.value, state.lastActiveLine);
    }, 120);
  }


  function applyFontSize(size) {
    const { state, el } = PCS;
    state.fontSize = Math.max(11, Math.min(24, size));
    state.lineHeight = Math.round(state.fontSize * 1.57);
    document.documentElement.style.setProperty('--editor-font-size', state.fontSize + 'px');
    document.documentElement.style.setProperty('--editor-line-height', state.lineHeight + 'px');
    if (el.fontSizeLabelM) el.fontSizeLabelM.textContent = state.fontSize;
    measureCharWidth();
    updateGutterAndCursor(false);
    renderIndentGuides(el.codeInput.value, state.lastActiveLine);
    PCS.storage.saveWorkspace();
  }

  function pushUndoSnapshot() {
    const { state, el } = PCS;
    const f = state.activeFile;
    if (!f) return;
    if (!state.undoStack[f]) state.undoStack[f] = [];
    const stack = state.undoStack[f];
    if (stack[stack.length - 1] !== el.codeInput.value) {
      stack.push(el.codeInput.value);
      if (stack.length > 60) stack.shift();
      state.redoStack[f] = [];
    }
  }

  function undo() {
    const { state, el } = PCS;
    const f = state.activeFile;
    if (!f) return;
    clearTimeout(undoTimer);
    pushUndoSnapshot(); // Lưu trạng thái hiện tại nếu chưa kịp debounce
    const stack = state.undoStack[f];
    if (stack && stack.length > 1) {
      const cur = stack.pop();
      if (!state.redoStack[f]) state.redoStack[f] = [];
      state.redoStack[f].push(cur);
      const prev = stack[stack.length - 1];
      const pos = Math.min(el.codeInput.selectionStart, prev.length);
      el.codeInput.value = prev;
      el.codeInput.setSelectionRange(pos, pos);
      onEditorInput(false);
    }
  }

  function redo() {
    const { state, el } = PCS;
    const f = state.activeFile;
    if (!f) return;
    const rStack = state.redoStack[f];
    if (rStack && rStack.length > 0) {
      const next = rStack.pop();
      if (!state.undoStack[f]) state.undoStack[f] = [];
      state.undoStack[f].push(next);
      const pos = Math.min(el.codeInput.selectionStart, next.length);
      el.codeInput.value = next;
      el.codeInput.setSelectionRange(pos, pos);
      onEditorInput(false);
    }
  }

  function insertAtCursor(before, after = '') {
    pushUndoSnapshot();
    const ta = PCS.el.codeInput;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);
    ta.value = ta.value.slice(0, start) + before + selected + after + ta.value.slice(end);
    ta.selectionStart = ta.selectionEnd = start + before.length + selected.length;
    onEditorInput(false);
    ta.focus();
  }

  function moveCursor(dir) {
    const ta = PCS.el.codeInput;
    const text = ta.value;
    const pos = ta.selectionStart;

    if (dir === 'left') {
      ta.selectionStart = ta.selectionEnd = Math.max(0, pos - 1);
    } else if (dir === 'right') {
      ta.selectionStart = ta.selectionEnd = Math.min(text.length, pos + 1);
    } else if (dir === 'up' || dir === 'down') {
      const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
      const col = pos - lineStart;
      if (dir === 'up') {
        if (lineStart === 0) {
          ta.selectionStart = ta.selectionEnd = 0;
        } else {
          const prevEnd = lineStart - 1;
          const prevStart = text.lastIndexOf('\n', prevEnd - 1) + 1;
          ta.selectionStart = ta.selectionEnd = Math.min(prevEnd, prevStart + col);
        }
      } else {
        const curEnd = text.indexOf('\n', pos);
        if (curEnd === -1) {
          ta.selectionStart = ta.selectionEnd = text.length;
        } else {
          const nextStart = curEnd + 1;
          const nextEndRaw = text.indexOf('\n', nextStart);
          const nextEnd = nextEndRaw === -1 ? text.length : nextEndRaw;
          ta.selectionStart = ta.selectionEnd = Math.min(nextEnd, nextStart + col);
        }
      }
    }
    ta.focus();
    updateGutterAndCursor(false);
  }

  function performLineAction(action) {
    const ta = PCS.el.codeInput;
    const text = ta.value;
    const pos = ta.selectionStart;
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    const lineEndRaw = text.indexOf('\n', pos);
    const lineEnd = lineEndRaw === -1 ? text.length : lineEndRaw;
    const lineText = text.slice(lineStart, lineEnd);

    if (action === 'hide-kb') {
      ta.blur();
      return;
    }
    if (action === 'select-line') {
      ta.focus();
      ta.selectionStart = lineStart;
      ta.selectionEnd = lineEnd;
      updateGutterAndCursor(false);
      return;
    }
    if (action === 'outdent') {
      if (lineText.startsWith('  ')) {
        pushUndoSnapshot();
        ta.value = text.slice(0, lineStart) + lineText.slice(2) + text.slice(lineEnd);
        ta.selectionStart = ta.selectionEnd = Math.max(lineStart, pos - 2);
        onEditorInput(false);
      } else if (lineText.startsWith('\t') || lineText.startsWith(' ')) {
        pushUndoSnapshot();
        ta.value = text.slice(0, lineStart) + lineText.slice(1) + text.slice(lineEnd);
        ta.selectionStart = ta.selectionEnd = Math.max(lineStart, pos - 1);
        onEditorInput(false);
      }
      ta.focus();
      return;
    }
    if (action === 'comment') {
      const langCfg = PCS.LANGUAGES[PCS.utils.getLangId(PCS.state.activeFile)] || PCS.LANGUAGES.text;
      const cmt = langCfg.comment || '//';
      const prefix = cmt + ' ';
      const leadSpaces = lineText.match(/^\s*/)[0];
      const content = lineText.slice(leadSpaces.length);
      pushUndoSnapshot();
      let updatedLine;
      if (content.startsWith(prefix)) {
        updatedLine = leadSpaces + content.slice(prefix.length);
      } else if (content.startsWith(cmt)) {
        updatedLine = leadSpaces + content.slice(cmt.length);
      } else {
        updatedLine = leadSpaces + prefix + content;
      }
      ta.value = text.slice(0, lineStart) + updatedLine + text.slice(lineEnd);
      ta.selectionStart = ta.selectionEnd = lineStart + updatedLine.length;
      onEditorInput(false);
      ta.focus();
      return;
    }
    if (action === 'dup-line') {
      pushUndoSnapshot();
      ta.value = text.slice(0, lineEnd) + '\n' + lineText + text.slice(lineEnd);
      ta.selectionStart = ta.selectionEnd = lineEnd + 1 + lineText.length;
      onEditorInput(false);
      ta.focus();
    }
  }

  function formatCurrentCode() {
    const VOID_TAGS = /^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i;
    const lines = PCS.el.codeInput.value.split('\n');
    let indent = 0;
    const formatted = lines.map(raw => {
      const trimmed = raw.trim();
      if (!trimmed) return '';
      if (/^[}\])]/.test(trimmed) || /^<\/[^>]+>/.test(trimmed)) {
        indent = Math.max(0, indent - 1);
      }
      const out = '  '.repeat(indent) + trimmed;
      const isOpeningTag = /^<[^/!?][^>]*[^/]>$/.test(trimmed) && !trimmed.includes('</') && !VOID_TAGS.test(trimmed);
      if (/[{\[(]$/.test(trimmed) || isOpeningTag) {
        indent++;
      }
      return out;
    }).join('\n');

    pushUndoSnapshot();
    PCS.el.codeInput.value = formatted;
    onEditorInput(false);
    PCS.utils.showToast('Đã định dạng code');
  }

  function scheduleAutoSave() {
    if (PCS.el.statusSaved) PCS.el.statusSaved.textContent = 'Chưa lưu';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(PCS.storage.saveWorkspace, 800);
  }

  function onEditorInput(pushUndo = true) {
    const { state, el } = PCS;
    if (!state.activeFile) return;
    if (pushUndo) {
      clearTimeout(undoTimer);
      undoTimer = setTimeout(pushUndoSnapshot, 400);
    }
    state.files[state.activeFile] = el.codeInput.value;
    const wasDirty = state.dirtyFiles.has(state.activeFile);
    state.dirtyFiles.add(state.activeFile);
    syncEditorOnEdit();
    if (!wasDirty && PCS.ui && PCS.ui.renderTabs) PCS.ui.renderTabs();
    scheduleAutoSave();
  }

  PCS.editor = {
    measureCharWidth,
    renderIndentGuides,
    renderSyntaxLayer,
    updateGutterAndCursor,
    updateGutterIndicators,
    renderAllEditorLayers,
    syncEditorOnEdit,
    applyFontSize,
    pushUndoSnapshot,
    undo,
    redo,
    insertAtCursor,
    moveCursor,
    performLineAction,
    formatCurrentCode,
    scheduleAutoSave,
    onEditorInput
  };
})();
