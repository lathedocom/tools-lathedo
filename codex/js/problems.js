/**
 * js/problems.js
 * Bộ kiểm tra lỗi & cảnh báo tĩnh (Problems Panel giống Android Studio):
 * - Phân tích File hiện tại hoặc toàn bộ Project
 * - Hỗ trợ Android XML Lint, JSON, JS, CSS và cân bằng dấu ngoặc đa ngôn ngữ
 * - Click để nhảy tới đúng dòng/cột và hiển thị chấm báo lỗi trên Gutter
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  let analyzeTimer = null;

  const probState = {
    scope: 'file',   // 'file' | 'project'
    filter: 'ALL',   // 'ALL' | 'E' | 'W'
    byFile: {}       // { [filename]: Array<{ severity:'E'|'W', line, col, code, message, file }> }
  };

  function indexToLineCol(text, index) {
    const safeIdx = Math.max(0, Math.min(text.length, index));
    const before = text.slice(0, safeIdx);
    const lines = before.split('\n');
    return { line: lines.length, col: lines[lines.length - 1].length + 1 };
  }

  function findLineOfSnippet(text, snippet, startFrom = 0) {
    const idx = text.indexOf(snippet, startFrom);
    if (idx === -1) return { line: 1, col: 1, nextFrom: startFrom };
    const lc = indexToLineCol(text, idx);
    return { line: lc.line, col: lc.col, nextFrom: idx + snippet.length };
  }

  function checkBrackets(filename, code, issues) {
    const stack = [];
    const pairs = { '(': ')', '[': ']', '{': '}' };
    const closers = { ')': '(', ']': '[', '}': '{' };
    let inStr = null;
    let inLineCmt = false;
    let inBlockCmt = false;

    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      const next = code[i + 1];

      if (inLineCmt) {
        if (ch === '\n') inLineCmt = false;
        continue;
      }
      if (inBlockCmt) {
        if (ch === '*' && next === '/') { inBlockCmt = false; i++; }
        continue;
      }
      if (inStr) {
        if (ch === '\\') { i++; continue; }
        if (ch === inStr) inStr = null;
        continue;
      }

      if (ch === '/' && next === '/') { inLineCmt = true; i++; continue; }
      if (ch === '/' && next === '*') { inBlockCmt = true; i++; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }

      if (pairs[ch]) {
        stack.push({ ch, idx: i });
      } else if (closers[ch]) {
        const top = stack.pop();
        if (!top || top.ch !== closers[ch]) {
          const lc = indexToLineCol(code, i);
          issues.push({
            file: filename, severity: 'E', line: lc.line, col: lc.col,
            code: 'Syntax', message: `Dấu đóng "${ch}" không khớp với dấu mở trước đó.`
          });
          return;
        }
      }
    }

    if (stack.length > 0) {
      const unclosed = stack[stack.length - 1];
      const lc = indexToLineCol(code, unclosed.idx);
      issues.push({
        file: filename, severity: 'E', line: lc.line, col: lc.col,
        code: 'Syntax', message: `Thiếu dấu đóng "${pairs[unclosed.ch]}" cho "${unclosed.ch}".`
      });
    }
  }

  function analyzeXml(filename, code, issues) {
    if (!code.trim()) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(code, 'application/xml');
    const errNode = doc.querySelector('parsererror');

    if (errNode) {
      const raw = errNode.textContent.trim();
      const mLine = raw.match(/line\s+(\d+)/i);
      const mCol = raw.match(/column\s+(\d+)/i);
      issues.push({
        file: filename,
        severity: 'E',
        line: mLine ? parseInt(mLine[1], 10) : 1,
        col: mCol ? parseInt(mCol[1], 10) : 1,
        code: 'XmlSyntax',
        message: raw.split('\n')[0].slice(0, 140)
      });
      return;
    }

    const root = doc.documentElement;
    const isAndroid = code.includes('schemas.android.com/apk/res/android');
    if (!root || !isAndroid) return;

    const seenIds = new Map();
    const lines = code.split('\n');

    // Quét từng thẻ mở bằng regex để lấy chính xác số dòng
    const tagRegex = /<([A-Za-z0-9_.:$-]+)([^>]*?)\/?>/g;
    let match;
    while ((match = tagRegex.exec(code)) !== null) {
      const fullTag = match[0];
      const tagName = match[1].split('.').pop();
      const attrsStr = match[2] || '';
      if (tagName.startsWith('?') || tagName.startsWith('!')) continue;
      const lc = indexToLineCol(code, match.index);

      const getA = (name) => {
        const rx = new RegExp(`(?:android|app):${name}\\s*=\\s*["']([^"']*)["']`);
        const m = attrsStr.match(rx);
        return m ? m[1] : null;
      };

      const isNonViewTag = ['merge', 'include', 'requestFocus', 'tag', 'data', 'variable', 'import'].includes(tagName);
      if (!isNonViewTag) {
        const lw = getA('layout_width');
        const lh = getA('layout_height');
        if (lw === null) {
          issues.push({
            file: filename, severity: 'E', line: lc.line, col: lc.col,
            code: 'RequiredAttr', message: `<${tagName}> thiếu thuộc tính bắt buộc android:layout_width.`
          });
        }
        if (lh === null) {
          issues.push({
            file: filename, severity: 'E', line: lc.line, col: lc.col,
            code: 'RequiredAttr', message: `<${tagName}> thiếu thuộc tính bắt buộc android:layout_height.`
          });
        }
      }

      // Kiểm tra trùng android:id
      const idVal = getA('id');
      if (idVal) {
        const cleanId = idVal.replace(/^@\+?id\//, '');
        if (seenIds.has(cleanId)) {
          issues.push({
            file: filename, severity: 'E', line: lc.line, col: lc.col,
            code: 'DuplicateIds', message: `Trùng lặp android:id "${cleanId}" (đã khai báo ở dòng ${seenIds.get(cleanId)}).`
          });
        } else {
          seenIds.set(cleanId, lc.line);
        }
      }

      // Cảnh báo HardcodedText
      const textVal = getA('text');
      if (textVal && !textVal.startsWith('@') && !textVal.startsWith('?')) {
        issues.push({
          file: filename, severity: 'W', line: lc.line, col: lc.col,
          code: 'HardcodedText', message: `Hardcoded string "${textVal.slice(0, 28)}${textVal.length > 28 ? '…' : ''}", nên dùng @string resource.`
        });
      }

      // Cảnh báo ContentDescription cho ImageView/ImageButton
      if ((tagName === 'ImageView' || tagName === 'ImageButton') && getA('contentDescription') === null) {
        issues.push({
          file: filename, severity: 'W', line: lc.line, col: lc.col,
          code: 'ContentDescription', message: `<${tagName}> thiếu thuộc tính android:contentDescription.`
        });
      }

      // Cảnh báo dùng dp thay vì sp cho textSize
      const textSize = getA('textSize');
      if (textSize && /dp$/i.test(textSize)) {
        issues.push({
          file: filename, severity: 'W', line: lc.line, col: lc.col,
          code: 'SpUsage', message: `Nên dùng đơn vị "sp" thay vì "dp" cho android:textSize="${textSize}".`
        });
      }

      // Cảnh báo dùng layout_weight nhưng không đặt 0dp
      const weight = getA('layout_weight');
      const lw = getA('layout_width');
      const lh = getA('layout_height');
      if (weight && lw !== '0dp' && lh !== '0dp') {
        issues.push({
          file: filename, severity: 'W', line: lc.line, col: lc.col,
          code: 'InefficientWeight', message: `Dùng layout_weight="${weight}" nên đặt layout_width hoặc layout_height thành "0dp" để tối ưu hiệu năng.`
        });
      }

      // Tránh warning biến unused
      void fullTag;
      void lines;
    }

    // Kiểm tra ScrollView / NestedScrollView có quá 1 con trực tiếp
    doc.querySelectorAll('ScrollView, NestedScrollView').forEach(sv => {
      if (sv.children.length > 1) {
        const loc = findLineOfSnippet(code, `<${sv.tagName}`);
        issues.push({
          file: filename, severity: 'E', line: loc.line, col: loc.col,
          code: 'ScrollViewChild', message: `<${sv.tagName}> chỉ được chứa tối đa 1 View con trực tiếp (hiện có ${sv.children.length}).`
        });
      }
    });
  }

  function analyzeFile(filename, code) {
    const issues = [];
    const langId = PCS.utils.getLangId(filename);
    const text = String(code || '');

    if (langId === 'xml' || langId === 'svg') {
      analyzeXml(filename, text, issues);
    } else if (langId === 'json') {
      if (text.trim()) {
        try {
          JSON.parse(text);
        } catch (err) {
          const mPos = err.message.match(/position\s+(\d+)/i);
          const lc = mPos ? indexToLineCol(text, parseInt(mPos[1], 10)) : { line: 1, col: 1 };
          issues.push({
            file: filename, severity: 'E', line: lc.line, col: lc.col,
            code: 'JsonSyntax', message: err.message
          });
        }
      }
    } else if (langId === 'javascript') {
      checkBrackets(filename, text, issues);
      if (issues.length === 0 && text.trim()) {
        try {
          // Chỉ kiểm tra cú pháp, không thực thi
          new Function(text);
        } catch (err) {
          issues.push({
            file: filename, severity: 'E', line: 1, col: 1,
            code: 'JsSyntax', message: err.message
          });
        }
      }
    } else if (['css', 'scss', 'java', 'kotlin', 'c', 'cpp', 'csharp', 'go', 'rust', 'dart', 'swift', 'typescript', 'jsx'].includes(langId)) {
      checkBrackets(filename, text, issues);
    }

    probState.byFile[filename] = issues;
    return issues;
  }

  function analyzeAll() {
    probState.byFile = {};
    Object.entries(PCS.state.files).forEach(([fname, content]) => {
      analyzeFile(fname, content);
    });
    renderProblems();
    if (PCS.editor && PCS.editor.updateGutterAndCursor) {
      PCS.editor.updateGutterAndCursor(true);
    }
  }

  function scheduleAnalyze(onlyActive = true) {
    clearTimeout(analyzeTimer);
    analyzeTimer = setTimeout(() => {
      const active = PCS.state.activeFile;
      if (onlyActive && active && active in PCS.state.files) {
        analyzeFile(active, PCS.state.files[active]);
      } else {
        Object.entries(PCS.state.files).forEach(([fname, content]) => {
          analyzeFile(fname, content);
        });
      }
      renderProblems();
      if (PCS.editor && PCS.editor.updateGutterAndCursor) {
        PCS.editor.updateGutterAndCursor(true);
      }
    }, 280);
  }

  function getLineSeverityMap(filename) {
    const map = {};
    const list = probState.byFile[filename] || [];
    for (const item of list) {
      // Ưu tiên Error (E) hơn Warning (W) nếu cùng 1 dòng
      if (map[item.line] !== 'E') {
        map[item.line] = item.severity;
      }
    }
    return map;
  }

  function getVisibleProblems() {
    const active = PCS.state.activeFile;
    let list = probState.scope === 'file'
      ? (probState.byFile[active] || [])
      : Object.values(probState.byFile).flat();

    if (probState.filter !== 'ALL') {
      list = list.filter(i => i.severity === probState.filter);
    }
    return list;
  }

  function updateBadges() {
    const { el, state } = PCS;
    const activeIssues = probState.byFile[state.activeFile] || [];
    const errCount = activeIssues.filter(i => i.severity === 'E').length;
    const warnCount = activeIssues.filter(i => i.severity === 'W').length;

    if (el.problemsBadgeErr) {
      el.problemsBadgeErr.textContent = errCount;
      el.problemsBadgeErr.classList.toggle('hidden', errCount === 0);
    }
    if (el.problemsBadgeWarn) {
      el.problemsBadgeWarn.textContent = warnCount;
      el.problemsBadgeWarn.classList.toggle('hidden', warnCount === 0);
    }
    if (el.statusProblems) {
      el.statusProblems.innerHTML = `
        <span class="${errCount ? 'text-[#F87171]' : 'text-[#64748B]'}">✕ ${errCount}</span>
        <span class="${warnCount ? 'text-[#E5C07B]' : 'text-[#64748B]'} ml-1.5">▲ ${warnCount}</span>
      `;
    }
  }

  function jumpToProblem(filename, line, col) {
    const { state, el } = PCS;
    if (filename !== state.activeFile && filename in state.files) {
      PCS.ui.openFile(filename);
    }
    const lines = el.codeInput.value.split('\n');
    const targetLine = Math.max(1, Math.min(lines.length, line));
    let offset = 0;
    for (let i = 0; i < targetLine - 1; i++) {
      offset += lines[i].length + 1;
    }
    const targetCol = Math.max(0, Math.min((lines[targetLine - 1] || '').length, (col || 1) - 1));
    const pos = offset + targetCol;

    el.codeInput.focus();
    el.codeInput.setSelectionRange(pos, pos);
    PCS.editor.updateGutterAndCursor(false);

    const scrollTop = Math.max(0, 12 + (targetLine - 1) * state.lineHeight - el.editorPane.clientHeight / 3);
    el.editorPane.scrollTo({ top: scrollTop, behavior: 'smooth' });
  }

  function renderProblems() {
    const { el } = PCS;
    updateBadges();
    if (!el.problemsOutput) return;

    const list = getVisibleProblems();
    if (list.length === 0) {
      el.problemsOutput.innerHTML = `
        <div class="h-full flex items-center justify-center text-[#64748B] text-xs gap-1.5 py-6">
          <span class="material-symbols-rounded text-[16px] text-[#7CC386]">check_circle</span>
          <span>Không phát hiện lỗi nào</span>
        </div>
      `;
      return;
    }

    el.problemsOutput.innerHTML = list.map((p, idx) => {
      const isErr = p.severity === 'E';
      const icon = isErr ? 'error' : 'warning';
      const color = isErr ? 'text-[#F87171]' : 'text-[#E5C07B]';
      return `
        <div data-prob-idx="${idx}" data-prob-file="${PCS.utils.escapeAttr(p.file)}" data-prob-line="${p.line}" data-prob-col="${p.col}"
             class="prob-row flex items-start gap-2 px-2 py-1.5 rounded-md hover:bg-[#25282E] cursor-pointer border-b border-[#25282E]/50 transition">
          <span class="material-symbols-rounded text-[15px] ${color} shrink-0 mt-0.5">${icon}</span>
          <div class="min-w-0 flex-1">
            <div class="text-[#E2E8F0] leading-snug break-words">${PCS.utils.escapeHtml(p.message)}</div>
            <div class="text-[10px] text-[#64748B] mt-0.5 flex items-center gap-2">
              <span class="px-1 rounded bg-[#25282E] text-[#94A3B8]">${PCS.utils.escapeHtml(p.code)}</span>
              <span>${PCS.utils.escapeHtml(p.file)} : Ln ${p.line}, Col ${p.col}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function setScope(scope) {
    probState.scope = scope;
    if (scope === 'project') analyzeAll();
    else renderProblems();
  }

  function setFilter(filter) {
    probState.filter = filter;
    renderProblems();
  }

  PCS.problems = {
    state: probState,
    analyzeFile,
    analyzeAll,
    scheduleAnalyze,
    getLineSeverityMap,
    renderProblems,
    jumpToProblem,
    setScope,
    setFilter
  };
})();
