/**
 * js/problems.js
 * Bộ kiểm tra lỗi & cảnh báo tĩnh (Problems Panel giống Android Studio):
 * - Hỗ trợ XML / Android Layout Lint, HTML / Vue (kèm inline CSS/JS), CSS / SCSS,
 *   JavaScript (định vị đúng dòng lỗi cú pháp), JSON, Python và họ C/Java/Kotlin/Go/Rust.
 * - Quét chịu lỗi (báo toàn bộ lỗi trong 1 lần, không dừng ở lỗi đầu tiên).
 * - Click để nhảy mượt tới đúng dòng/cột và hiển thị chấm báo lỗi trên Gutter.
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  const MAX_ANALYZE_CHARS = 120000;
  const MAX_ISSUES_PER_FILE = 200;

  let analyzeTimer = null;

  const probState = {
    scope: 'file',   // 'file' | 'project'
    filter: 'ALL',   // 'ALL' | 'E' | 'W'
    byFile: {}       // { [filename]: Array<{ file, severity:'E'|'W', line, col, code, message }> }
  };

  /* -------------------------------------------------------
     1. Helpers
     ------------------------------------------------------- */
  function indexToLineCol(text, index) {
    const safeIdx = Math.max(0, Math.min(text.length, index));
    let line = 1;
    let lastNl = -1;
    for (let i = 0; i < safeIdx; i++) {
      if (text.charCodeAt(i) === 10) {
        line++;
        lastNl = i;
      }
    }
    return { line, col: safeIdx - lastNl };
  }

  function createIssueCollector(filename, issues, lineOffset = 0) {
    const seen = new Set();
    return function addIssue(severity, line, col, codeName, message) {
      if (issues.length >= MAX_ISSUES_PER_FILE) return;
      const finalLine = Math.max(1, (line || 1) + lineOffset);
      const finalCol = Math.max(1, col || 1);
      const key = `${severity}|${finalLine}|${codeName}|${message}`;
      if (seen.has(key)) return;
      seen.add(key);
      issues.push({
        file: filename,
        severity,
        line: finalLine,
        col: finalCol,
        code: codeName,
        message
      });
    };
  }

  /* -------------------------------------------------------
     2. Bracket, String & Comment Checker (có phục hồi Stack)
     ------------------------------------------------------- */
  function checkBrackets(filename, code, addIssue, opts = {}) {
    const {
      hashComment = false,
      slashComment = true,
      backtickStr = true,
      tripleQuotes = false,
      rustLifetimes = false
    } = opts;

    const stack = [];
    const pairs = { '(': ')', '[': ']', '{': '}' };
    const closers = { ')': '(', ']': '[', '}': '{' };

    let inStr = null;       // '"', "'", '`', '"""', "'''"
    let strStartIdx = -1;
    let inLineCmt = false;
    let inBlockCmt = false;
    let blockCmtIdx = -1;

    const len = code.length;
    for (let i = 0; i < len; i++) {
      const ch = code[i];
      const next = code[i + 1];

      if (inLineCmt) {
        if (ch === '\n') inLineCmt = false;
        continue;
      }

      if (inBlockCmt) {
        if (ch === '*' && next === '/') {
          inBlockCmt = false;
          i++;
        }
        continue;
      }

      if (inStr) {
        if (inStr.length === 3) {
          if (ch === '\\') { i++; continue; }
          if (code.startsWith(inStr, i)) {
            inStr = null;
            i += 2;
          }
          continue;
        }
        if (ch === '\\') { i++; continue; }
        if (ch === inStr) {
          inStr = null;
        } else if (ch === '\n' && inStr !== '`') {
          const lc = indexToLineCol(code, strStartIdx);
          addIssue('E', lc.line, lc.col, 'Syntax', `Chuỗi (${inStr}) chưa được đóng trên dòng này.`);
          inStr = null;
        }
        continue;
      }

      if (hashComment && ch === '#') { inLineCmt = true; continue; }
      if (slashComment && ch === '/' && next === '/') { inLineCmt = true; i++; continue; }
      if (slashComment && ch === '/' && next === '*') { inBlockCmt = true; blockCmtIdx = i; i++; continue; }

      // Triple-quoted strings (Python / Kotlin)
      if (tripleQuotes && ((ch === '"' && code.startsWith('"""', i)) || (ch === "'" && code.startsWith("'''", i)))) {
        inStr = ch.repeat(3);
        strStartIdx = i;
        i += 2;
        continue;
      }

      // Bỏ qua lifetime trong Rust (VD: 'a, 'static)
      if (rustLifetimes && ch === "'") {
        if (/[A-Za-z_]/.test(next || '') && code[i + 2] !== "'") {
          continue;
        }
      }

      if (ch === '"' || ch === "'" || (backtickStr && ch === '`')) {
        inStr = ch;
        strStartIdx = i;
        continue;
      }

      if (pairs[ch]) {
        stack.push({ ch, idx: i });
      } else if (closers[ch]) {
        if (stack.length === 0) {
          const lc = indexToLineCol(code, i);
          addIssue('E', lc.line, lc.col, 'Syntax', `Dấu đóng "${ch}" thừa (không có dấu mở tương ứng).`);
        } else if (stack[stack.length - 1].ch === closers[ch]) {
          stack.pop();
        } else {
          // Phục hồi stack: tìm xem dấu mở tương ứng có nằm sâu hơn không
          let matchIdx = -1;
          for (let k = stack.length - 1; k >= 0; k--) {
            if (stack[k].ch === closers[ch]) { matchIdx = k; break; }
          }
          if (matchIdx !== -1) {
            while (stack.length - 1 > matchIdx) {
              const unclosed = stack.pop();
              const ulc = indexToLineCol(code, unclosed.idx);
              addIssue('E', ulc.line, ulc.col, 'Syntax', `Thiếu dấu đóng "${pairs[unclosed.ch]}" cho "${unclosed.ch}".`);
            }
            stack.pop();
          } else {
            const lc = indexToLineCol(code, i);
            const expected = pairs[stack[stack.length - 1].ch];
            addIssue('E', lc.line, lc.col, 'Syntax', `Dấu đóng "${ch}" không khớp, mong đợi "${expected}".`);
          }
        }
      }
    }

    if (inBlockCmt) {
      const lc = indexToLineCol(code, blockCmtIdx);
      addIssue('E', lc.line, lc.col, 'Syntax', 'Comment khối "/*" chưa được đóng bằng "*/".');
    }
    if (inStr) {
      const lc = indexToLineCol(code, strStartIdx);
      addIssue('E', lc.line, lc.col, 'Syntax', `Chuỗi (${inStr}) chưa được đóng.`);
    }
    while (stack.length > 0) {
      const unclosed = stack.pop();
      const lc = indexToLineCol(code, unclosed.idx);
      addIssue('E', lc.line, lc.col, 'Syntax', `Thiếu dấu đóng "${pairs[unclosed.ch]}" cho "${unclosed.ch}".`);
    }
  }

  /* -------------------------------------------------------
     3. XML & Android Layout Analyzer
     ------------------------------------------------------- */
  function analyzeXml(filename, code, addIssue) {
    if (!code.trim()) return;

    const tagStack = [];
    const len = code.length;
    let i = 0;
    let syntaxErrCount = 0;

    while (i < len) {
      const lt = code.indexOf('<', i);
      if (lt === -1) break;

      if (code.startsWith('<!--', lt)) {
        const endCmt = code.indexOf('-->', lt + 4);
        if (endCmt === -1) {
          const lc = indexToLineCol(code, lt);
          addIssue('E', lc.line, lc.col, 'XmlSyntax', 'Comment XML "<!--" chưa được đóng bằng "-->".');
          syntaxErrCount++;
          break;
        }
        i = endCmt + 3;
        continue;
      }

      if (code.startsWith('<![CDATA[', lt)) {
        const endCd = code.indexOf(']]>', lt + 9);
        if (endCd === -1) {
          const lc = indexToLineCol(code, lt);
          addIssue('E', lc.line, lc.col, 'XmlSyntax', 'Khối "<![CDATA[" chưa được đóng bằng "]]>".');
          syntaxErrCount++;
          break;
        }
        i = endCd + 3;
        continue;
      }

      if (code[lt + 1] === '?' || code[lt + 1] === '!') {
        const endPi = code.indexOf('>', lt + 2);
        if (endPi === -1) {
          const lc = indexToLineCol(code, lt);
          addIssue('E', lc.line, lc.col, 'XmlSyntax', 'Thiếu dấu đóng ">" cho thẻ khai báo XML.');
          syntaxErrCount++;
          break;
        }
        i = endPi + 1;
        continue;
      }

      let j = lt + 1;
      let inQuote = null;
      let closedByGt = false;

      while (j < len) {
        const ch = code[j];
        if (inQuote) {
          if (ch === inQuote) inQuote = null;
        } else {
          if (ch === '"' || ch === "'") inQuote = ch;
          else if (ch === '>') { closedByGt = true; break; }
          else if (ch === '<') break;
        }
        j++;
      }

      const rawInner = code.slice(lt + 1, j);
      const trimmedInner = rawInner.trim();
      const isClosing = trimmedInner.startsWith('/');
      const nameMatch = trimmedInner.match(/^\/?\s*([A-Za-z0-9_.:$-]+)/);
      const tagName = nameMatch ? nameMatch[1] : '';

      if (inQuote) {
        const lc = indexToLineCol(code, lt);
        addIssue('E', lc.line, lc.col, 'XmlSyntax', `Chuỗi thuộc tính trong thẻ <${tagName || '?'}> chưa đóng dấu nháy (${inQuote}).`);
        syntaxErrCount++;
      }

      if (!closedByGt) {
        let errPos = j - 1;
        while (errPos > lt && /\s/.test(code[errPos])) errPos--;
        const lc = indexToLineCol(code, Math.max(lt, errPos));
        const label = isClosing ? `</${tagName || '?'}` : `<${tagName || '?'}`;
        addIssue('E', lc.line, lc.col, 'XmlSyntax', `Thiếu dấu đóng ">" cho thẻ ${label}.`);
        syntaxErrCount++;
      }

      const isSelfClosing = !isClosing && /\/\s*$/.test(trimmedInner);

      if (tagName) {
        const openLc = indexToLineCol(code, lt);
        if (isClosing) {
          if (tagStack.length === 0) {
            addIssue('E', openLc.line, openLc.col, 'XmlSyntax', `Thẻ đóng </${tagName}> thừa (không có thẻ mở tương ứng).`);
            syntaxErrCount++;
          } else {
            const top = tagStack[tagStack.length - 1];
            if (top.name === tagName) {
              tagStack.pop();
            } else {
              let matchIdx = -1;
              for (let k = tagStack.length - 1; k >= 0; k--) {
                if (tagStack[k].name === tagName) { matchIdx = k; break; }
              }
              if (matchIdx !== -1) {
                while (tagStack.length - 1 > matchIdx) {
                  const unclosed = tagStack.pop();
                  addIssue('E', unclosed.line, unclosed.col, 'XmlSyntax', `Thẻ mở <${unclosed.name}> chưa được đóng.`);
                  syntaxErrCount++;
                }
                tagStack.pop();
              } else {
                addIssue(
                  'E', openLc.line, openLc.col, 'XmlSyntax',
                  `Thẻ đóng </${tagName}> không khớp với thẻ mở <${top.name}> (dòng ${top.line}).`
                );
                syntaxErrCount++;
              }
            }
          }
        } else if (!isSelfClosing) {
          tagStack.push({ name: tagName, line: openLc.line, col: openLc.col });
        }
      }

      i = closedByGt ? j + 1 : j;
    }

    while (tagStack.length > 0) {
      const unclosed = tagStack.pop();
      addIssue('E', unclosed.line, unclosed.col, 'XmlSyntax', `Thẻ mở <${unclosed.name}> chưa được đóng.`);
      syntaxErrCount++;
    }

    // Đối chiếu DOMParser để bắt lỗi ẩn (ký tự '&' chưa escape, thuộc tính trùng tên...)
    const parser = new DOMParser();
    const doc = parser.parseFromString(code, 'application/xml');
    const errNode = doc.querySelector('parsererror');

    if (errNode && syntaxErrCount === 0) {
      const raw = errNode.textContent
        .replace(/This page contains the following errors:/i, '')
        .replace(/Below is a rendering of the page up to the first error\./i, '')
        .trim();
      const mLine = raw.match(/line\s+(\d+)/i);
      const mCol = raw.match(/column\s+(\d+)/i);
      addIssue(
        'E',
        mLine ? parseInt(mLine[1], 10) : 1,
        mCol ? parseInt(mCol[1], 10) : 1,
        'XmlSyntax',
        raw.split('\n')[0].trim()
      );
    }

    // Android XML Lint
    const isAndroid = code.includes('schemas.android.com/apk/res/android');
    if (isAndroid) {
      const seenIds = new Map();
      const tagRegex = /<([A-Za-z0-9_.:$-]+)([^<>]*?)\/?>/g;
      let match;

      while ((match = tagRegex.exec(code)) !== null) {
        const tagName = match[1].split('.').pop();
        const attrsStr = match[2] || '';
        if (tagName.startsWith('?') || tagName.startsWith('!') || tagName.startsWith('/')) continue;
        const lc = indexToLineCol(code, match.index);

        const getA = (name) => {
          const rx = new RegExp(`(?:android|app):${name}\\s*=\\s*["']([^"']*)["']`);
          const m = attrsStr.match(rx);
          return m ? m[1] : null;
        };

        const isNonViewTag = ['merge', 'include', 'requestFocus', 'tag', 'data', 'variable', 'import'].includes(tagName);
        if (!isNonViewTag) {
          if (getA('layout_width') === null) {
            addIssue('E', lc.line, lc.col, 'RequiredAttr', `<${tagName}> thiếu thuộc tính bắt buộc android:layout_width.`);
          }
          if (getA('layout_height') === null) {
            addIssue('E', lc.line, lc.col, 'RequiredAttr', `<${tagName}> thiếu thuộc tính bắt buộc android:layout_height.`);
          }
        }

        const idVal = getA('id');
        if (idVal) {
          const cleanId = idVal.replace(/^@\+?id\//, '');
          if (seenIds.has(cleanId)) {
            addIssue('E', lc.line, lc.col, 'DuplicateIds', `Trùng lặp android:id "${cleanId}" (đã khai báo ở dòng ${seenIds.get(cleanId)}).`);
          } else {
            seenIds.set(cleanId, lc.line);
          }
        }

        const textVal = getA('text');
        if (textVal && !textVal.startsWith('@') && !textVal.startsWith('?')) {
          addIssue('W', lc.line, lc.col, 'HardcodedText', `Hardcoded string "${textVal.slice(0, 28)}${textVal.length > 28 ? '…' : ''}", nên dùng @string resource.`);
        }

        if ((tagName === 'ImageView' || tagName === 'ImageButton') && getA('contentDescription') === null) {
          addIssue('W', lc.line, lc.col, 'ContentDescription', `<${tagName}> thiếu thuộc tính android:contentDescription.`);
        }

        const textSize = getA('textSize');
        if (textSize && /dp$/i.test(textSize)) {
          addIssue('W', lc.line, lc.col, 'SpUsage', `Nên dùng đơn vị "sp" thay vì "dp" cho android:textSize="${textSize}".`);
        }

        const weight = getA('layout_weight');
        const lw = getA('layout_width');
        const lh = getA('layout_height');
        if (weight && lw !== '0dp' && lh !== '0dp') {
          addIssue('W', lc.line, lc.col, 'InefficientWeight', `Dùng layout_weight="${weight}" nên đặt layout_width hoặc layout_height thành "0dp" để tối ưu hiệu năng.`);
        }
      }

      if (!errNode) {
        let scrollSearchFrom = 0;
        doc.querySelectorAll('ScrollView, NestedScrollView').forEach(sv => {
          if (sv.children.length > 1) {
            const snippet = `<${sv.tagName}`;
            const idx = code.indexOf(snippet, scrollSearchFrom);
            const lc = idx !== -1 ? indexToLineCol(code, idx) : { line: 1, col: 1 };
            if (idx !== -1) scrollSearchFrom = idx + snippet.length;
            addIssue('E', lc.line, lc.col, 'ScrollViewChild', `<${sv.tagName}> chỉ được chứa tối đa 1 View con trực tiếp (hiện có ${sv.children.length}).`);
          }
        });
      }
    }
  }

  /* -------------------------------------------------------
     4. HTML / Vue Analyzer (kèm kiểm tra inline <style> & <script>)
     ------------------------------------------------------- */
  function analyzeHtml(filename, code, issues, addIssue) {
    if (!code.trim()) return;
    const VOID_TAGS = new Set([
      'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
      'link', 'meta', 'param', 'source', 'track', 'wbr'
    ]);
    const tagStack = [];
    const seenIds = new Map();
    const len = code.length;
    let i = 0;

    while (i < len) {
      const lt = code.indexOf('<', i);
      if (lt === -1) break;

      if (code.startsWith('<!--', lt)) {
        const endCmt = code.indexOf('-->', lt + 4);
        if (endCmt === -1) {
          const lc = indexToLineCol(code, lt);
          addIssue('E', lc.line, lc.col, 'HtmlSyntax', 'Comment HTML "<!--" chưa được đóng bằng "-->".');
          break;
        }
        i = endCmt + 3;
        continue;
      }

      if (code[lt + 1] === '!' || code[lt + 1] === '?') {
        const endDecl = code.indexOf('>', lt + 2);
        if (endDecl === -1) {
          const lc = indexToLineCol(code, lt);
          addIssue('E', lc.line, lc.col, 'HtmlSyntax', 'Thiếu dấu đóng ">" cho thẻ khai báo HTML.');
          break;
        }
        i = endDecl + 1;
        continue;
      }

      let j = lt + 1;
      let inQuote = null;
      let closedByGt = false;
      while (j < len) {
        const ch = code[j];
        if (inQuote) {
          if (ch === inQuote) inQuote = null;
        } else {
          if (ch === '"' || ch === "'") inQuote = ch;
          else if (ch === '>') { closedByGt = true; break; }
          else if (ch === '<') break;
        }
        j++;
      }

      const rawInner = code.slice(lt + 1, j);
      const trimmed = rawInner.trim();
      const isClosing = trimmed.startsWith('/');
      const nameMatch = trimmed.match(/^\/?\s*([A-Za-z][A-Za-z0-9:-]*)/);
      const rawTag = nameMatch ? nameMatch[1] : '';
      const tagLower = rawTag.toLowerCase();

      if (inQuote) {
        const lc = indexToLineCol(code, lt);
        addIssue('E', lc.line, lc.col, 'HtmlSyntax', `Thuộc tính trong thẻ <${rawTag || '?'}> chưa đóng dấu nháy (${inQuote}).`);
      }

      if (!closedByGt) {
        let errPos = j - 1;
        while (errPos > lt && /\s/.test(code[errPos])) errPos--;
        const lc = indexToLineCol(code, Math.max(lt, errPos));
        const label = isClosing ? `</${rawTag || '?'}` : `<${rawTag || '?'}`;
        addIssue('E', lc.line, lc.col, 'HtmlSyntax', `Thiếu dấu đóng ">" cho thẻ ${label}.`);
      }

      const isSelfClosing = !isClosing && /\/\s*$/.test(trimmed);

      if (tagLower) {
        const openLc = indexToLineCol(code, lt);

        if (isClosing) {
          if (VOID_TAGS.has(tagLower)) {
            addIssue('W', openLc.line, openLc.col, 'HtmlLint', `Thẻ đơn <${tagLower}> không cần thẻ đóng </${tagLower}>.`);
          } else if (tagStack.length === 0) {
            addIssue('E', openLc.line, openLc.col, 'HtmlSyntax', `Thẻ đóng </${rawTag}> thừa (không có thẻ mở tương ứng).`);
          } else if (tagStack[tagStack.length - 1].name === tagLower) {
            tagStack.pop();
          } else {
            let matchIdx = -1;
            for (let k = tagStack.length - 1; k >= 0; k--) {
              if (tagStack[k].name === tagLower) { matchIdx = k; break; }
            }
            if (matchIdx !== -1) {
              while (tagStack.length - 1 > matchIdx) {
                const unclosed = tagStack.pop();
                addIssue('E', unclosed.line, unclosed.col, 'HtmlSyntax', `Thẻ mở <${unclosed.raw}> chưa được đóng.`);
              }
              tagStack.pop();
            } else {
              const top = tagStack[tagStack.length - 1];
              addIssue('E', openLc.line, openLc.col, 'HtmlSyntax', `Thẻ đóng </${rawTag}> không khớp với thẻ mở <${top.raw}> (dòng ${top.line}).`);
            }
          }
        } else {
          const idM = rawInner.match(/\bid\s*=\s*["']([^"']+)["']/i);
          if (idM) {
            const idVal = idM[1];
            if (seenIds.has(idVal)) {
              addIssue('W', openLc.line, openLc.col, 'DuplicateId', `Trùng thuộc tính id="${idVal}" (đã khai báo ở dòng ${seenIds.get(idVal)}).`);
            } else {
              seenIds.set(idVal, openLc.line);
            }
          }

          if (tagLower === 'img' && !/\balt\s*=/i.test(rawInner)) {
            addIssue('W', openLc.line, openLc.col, 'HtmlLint', 'Thẻ <img> nên có thuộc tính alt mô tả ảnh.');
          }

          // Kiểm tra nội dung bên trong inline <script> hoặc <style>
          if ((tagLower === 'script' || tagLower === 'style') && !isSelfClosing && closedByGt) {
            const closeRx = new RegExp(`<\\/${tagLower}\\s*>`, 'i');
            const rest = code.slice(j + 1);
            const closeMatch = closeRx.exec(rest);
            if (!closeMatch) {
              addIssue('E', openLc.line, openLc.col, 'HtmlSyntax', `Thẻ <${rawTag}> chưa được đóng bằng </${rawTag}>.`);
              break;
            }
            const innerCode = rest.slice(0, closeMatch.index);
            if (innerCode.trim()) {
              const startLc = indexToLineCol(code, j + 1);
              const subAdd = createIssueCollector(filename, issues, startLc.line - 1);
              if (tagLower === 'style') {
                analyzeCss(filename, innerCode, subAdd);
              } else if (!/\bsrc\s*=/i.test(rawInner) && (!/\btype\s*=/i.test(rawInner) || /javascript|module/i.test(rawInner))) {
                analyzeJavaScript(filename, innerCode, subAdd);
              }
            }
            i = j + 1 + closeMatch.index + closeMatch[0].length;
            continue;
          }

          if (!isSelfClosing && !VOID_TAGS.has(tagLower)) {
            tagStack.push({ name: tagLower, raw: rawTag, line: openLc.line, col: openLc.col });
          }
        }
      }

      i = closedByGt ? j + 1 : j;
    }

    while (tagStack.length > 0) {
      const unclosed = tagStack.pop();
      addIssue('E', unclosed.line, unclosed.col, 'HtmlSyntax', `Thẻ mở <${unclosed.raw}> chưa được đóng.`);
    }
  }

  /* -------------------------------------------------------
     5. CSS / SCSS Analyzer
     ------------------------------------------------------- */
  function analyzeCss(filename, code, addIssue) {
    // Phát hiện lỗi comment bị escape dấu '*' (/\* ... \*/)
    const badCmtRx = /\/\\\*/g;
    let bm;
    while ((bm = badCmtRx.exec(code)) !== null) {
      const lc = indexToLineCol(code, bm.index);
      addIssue('E', lc.line, lc.col, 'CssSyntax', 'Cú pháp comment CSS sai ("/\\*"), hãy sửa thành "/* ... */".');
    }

    checkBrackets(filename, code, addIssue, { slashComment: true, backtickStr: false });

    const PSEUDO_RX = /^:[a-z-]+|\b:(hover|focus|active|visited|before|after|first-child|last-child|nth-child|not|is|where|root|checked|disabled|empty|placeholder)\b/i;
    const lines = code.split('\n');
    const blockStack = []; // 'at' | 'rule'
    let inComment = false;

    for (let idx = 0; idx < lines.length; idx++) {
      let line = lines[idx];
      if (inComment) {
        const endIdx = line.indexOf('*/');
        if (endIdx === -1) continue;
        line = line.slice(endIdx + 2);
        inComment = false;
      }
      line = line.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/, '');
      if (line.includes('/*')) {
        line = line.slice(0, line.indexOf('/*'));
        inComment = true;
      }

      const trimmed = line.trim();
      const inRuleBlock = blockStack.length > 0 && blockStack[blockStack.length - 1] === 'rule';

      if (inRuleBlock && trimmed && !trimmed.startsWith('@') && !trimmed.includes('{') && !trimmed.includes('}')) {
        const nextLine = (lines[idx + 1] || '').trim();
        const looksLikeProp = /^(--)?[a-zA-Z-]+\s*:\s*\S/.test(trimmed) && !PSEUDO_RX.test(trimmed);
        if (looksLikeProp && !trimmed.endsWith(';') && !trimmed.endsWith(',') && nextLine !== '{') {
          if (!nextLine || nextLine.startsWith('}') || /^(--)?[a-zA-Z-]+\s*:/.test(nextLine)) {
            addIssue('W', idx + 1, line.length, 'CssSyntax', 'Thiếu dấu chấm phẩy ";" ở cuối khai báo CSS.');
          }
        }
      }

      // Cập nhật ngữ cảnh khối ({ / })
      for (let c = 0; c < line.length; c++) {
        if (line[c] === '{') {
          const beforeBrace = line.slice(0, c).trim();
          const isAt = /^@(media|supports|keyframes|container|layer|document)\b/i.test(beforeBrace);
          blockStack.push(isAt ? 'at' : 'rule');
        } else if (line[c] === '}') {
          if (blockStack.length > 0) blockStack.pop();
        }
      }
    }
  }

  /* -------------------------------------------------------
     6. JavaScript Analyzer (định vị đúng dòng SyntaxError)
     ------------------------------------------------------- */
  function analyzeJavaScript(filename, code, addIssue) {
    let bracketErrs = 0;
    const wrappedAdd = (sev, line, col, codeName, msg) => {
      if (sev === 'E') bracketErrs++;
      addIssue(sev, line, col, codeName, msg);
    };

    checkBrackets(filename, code, wrappedAdd, { slashComment: true, backtickStr: true });

    // Bỏ qua new Function nếu có ES module import/export hoặc đã có lỗi ngoặc
    if (bracketErrs > 0 || !code.trim() || /^\s*(import|export)\b/m.test(code)) return;

    try {
      new Function(code);
    } catch (err) {
      let errLine = 1;
      const lines = code.split('\n');

      // Tìm kiếm nhị phân O(log N) để định vị chính xác dòng gây SyntaxError
      if (lines.length > 1 && code.length <= 40000) {
        let lo = 1;
        let hi = lines.length;
        const isEofErr = (msg) => /unexpected end of input|unterminated/i.test(msg);

        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          try {
            new Function(lines.slice(0, mid).join('\n'));
            lo = mid + 1;
          } catch (subErr) {
            if (isEofErr(subErr.message) && !isEofErr(err.message)) {
              lo = mid + 1;
            } else {
              hi = mid;
            }
          }
        }
        errLine = lo;
      }

      addIssue('E', errLine, 1, 'JsSyntax', err.message);
    }
  }

  /* -------------------------------------------------------
     7. Python Analyzer (hỗ trợ triple quotes & multi-line)
     ------------------------------------------------------- */
  function analyzePython(filename, code, addIssue) {
    checkBrackets(filename, code, addIssue, {
      hashComment: true,
      slashComment: false,
      backtickStr: false,
      tripleQuotes: true
    });

    const lines = code.split('\n');
    const blockStartRx = /^\s*(def|class|if|elif|else|for|while|try|except|finally|with|async\s+def|async\s+for|async\s+with)\b/;
    let hasTab = false;
    let hasSpace = false;
    let inTriple = null;
    let parenDepth = 0;

    for (let idx = 0; idx < lines.length; idx++) {
      const raw = lines[idx];

      // Theo dõi trạng thái docstring nhiều dòng
      if (inTriple) {
        if (raw.includes(inTriple)) inTriple = null;
        continue;
      }
      const tripleMatch = raw.match(/("""|''')/);
      if (tripleMatch) {
        const q = tripleMatch[1];
        const first = raw.indexOf(q);
        const second = raw.indexOf(q, first + 3);
        if (second === -1) {
          inTriple = q;
          continue;
        }
      }

      const indent = raw.match(/^[ \t]*/)[0];
      if (indent.includes('\t')) hasTab = true;
      if (indent.includes(' ')) hasSpace = true;

      if (indent.includes('\t') && indent.includes(' ')) {
        addIssue('E', idx + 1, 1, 'PyIndent', 'Trộn lẫn Tab và Space trong cùng một dòng thụt lề.');
      }

      const noCmt = raw.replace(/#.*$/, '').trim();
      if (parenDepth === 0 && blockStartRx.test(noCmt) && !noCmt.endsWith(':') && !noCmt.endsWith('\\') && !noCmt.endsWith('(') && !noCmt.endsWith(',')) {
        // Bỏ qua câu lệnh 1 dòng hợp lệ (không mở ngoặc chưa đóng)
        const opens = (noCmt.match(/[(\[{]/g) || []).length;
        const closes = (noCmt.match(/[)\]}]/g) || []).length;
        if (opens <= closes) {
          addIssue('E', idx + 1, raw.length, 'PySyntax', 'Thiếu dấu hai chấm ":" ở cuối câu lệnh khối Python.');
        }
      }

      // Cập nhật độ sâu ngoặc để không báo nhầm trong biểu thức xuống dòng
      for (let c = 0; c < noCmt.length; c++) {
        if ('([{'.includes(noCmt[c])) parenDepth++;
        else if (')]}'.includes(noCmt[c])) parenDepth = Math.max(0, parenDepth - 1);
      }
    }

    if (hasTab && hasSpace) {
      addIssue('W', 1, 1, 'PyIndent', 'File Python đang dùng lẫn lộn cả Tab và Space để thụt lề.');
    }
  }

  /* -------------------------------------------------------
     8. File Dispatcher & Public API
     ------------------------------------------------------- */
  function analyzeFile(filename, code) {
    const issues = [];
    const text = String(code || '');

    if (text.length > MAX_ANALYZE_CHARS) {
      probState.byFile[filename] = [];
      return [];
    }

    const addIssue = createIssueCollector(filename, issues, 0);
    const langId = PCS.utils.getLangId(filename);

    if (langId === 'xml' || langId === 'svg') {
      analyzeXml(filename, text, addIssue);
    } else if (langId === 'html' || langId === 'vue') {
      analyzeHtml(filename, text, issues, addIssue);
    } else if (langId === 'css' || langId === 'scss') {
      analyzeCss(filename, text, addIssue);
    } else if (langId === 'json') {
      if (text.trim()) {
        try {
          JSON.parse(text);
        } catch (err) {
          const mLine = err.message.match(/line\s+(\d+)/i);
          const mCol = err.message.match(/column\s+(\d+)/i);
          const mPos = err.message.match(/position\s+(\d+)/i);
          let lc = { line: 1, col: 1 };
          if (mLine) lc = { line: parseInt(mLine[1], 10), col: mCol ? parseInt(mCol[1], 10) : 1 };
          else if (mPos) lc = indexToLineCol(text, parseInt(mPos[1], 10));
          addIssue('E', lc.line, lc.col, 'JsonSyntax', err.message);
        }
      }
    } else if (langId === 'javascript') {
      analyzeJavaScript(filename, text, addIssue);
    } else if (langId === 'python') {
      analyzePython(filename, text, addIssue);
    } else if (['java', 'kotlin', 'c', 'cpp', 'csharp', 'go', 'rust', 'dart', 'swift', 'typescript', 'jsx', 'php'].includes(langId)) {
      checkBrackets(filename, text, addIssue, {
        slashComment: true,
        backtickStr: ['typescript', 'jsx', 'go'].includes(langId),
        tripleQuotes: langId === 'kotlin',
        rustLifetimes: langId === 'rust'
      });
    } else if (['ruby', 'shell'].includes(langId)) {
      checkBrackets(filename, text, addIssue, {
        hashComment: true,
        slashComment: false,
        backtickStr: true
      });
    }

    issues.sort((a, b) => a.line - b.line || a.col - b.col);
    probState.byFile[filename] = issues;
    return issues;
  }

  function analyzeAll() {
    probState.byFile = {};
    Object.entries(PCS.state.files || {}).forEach(([fname, content]) => {
      analyzeFile(fname, content);
    });
    renderProblems();
    if (PCS.editor && PCS.editor.updateGutterIndicators) {
      PCS.editor.updateGutterIndicators();
    }
  }

  function scheduleAnalyze(onlyActive = true) {
    clearTimeout(analyzeTimer);
    analyzeTimer = setTimeout(() => {
      const active = PCS.state.activeFile;
      if (onlyActive && active && active in PCS.state.files) {
        analyzeFile(active, PCS.state.files[active]);
      } else {
        Object.entries(PCS.state.files || {}).forEach(([fname, content]) => {
          analyzeFile(fname, content);
        });
      }
      renderProblems();
      if (PCS.editor && PCS.editor.updateGutterIndicators) {
        PCS.editor.updateGutterIndicators();
      }
    }, 260);
  }

  function getLineSeverityMap(filename) {
    const map = {};
    const list = probState.byFile[filename] || [];
    for (const item of list) {
      if (map[item.line] !== 'E') {
        map[item.line] = item.severity;
      }
    }
    return map;
  }

  function getVisibleProblems() {
    const { state } = PCS;
    const active = state.activeFile;
    let list;
    if (probState.scope === 'file') {
      list = probState.byFile[active] || [];
    } else {
      list = Object.entries(probState.byFile)
        .filter(([fname]) => fname in state.files)
        .flatMap(([, items]) => items);
    }

    if (probState.filter !== 'ALL') {
      list = list.filter(i => i.severity === probState.filter);
    }
    return list;
  }

  function updateBadges() {
    const { el, state } = PCS;
    const activeIssues = probState.byFile[state.activeFile] || [];
    const scopeIssues = probState.scope === 'file'
      ? activeIssues
      : Object.entries(probState.byFile)
          .filter(([fname]) => fname in state.files)
          .flatMap(([, items]) => items);

    const tabErr = scopeIssues.filter(i => i.severity === 'E').length;
    const tabWarn = scopeIssues.filter(i => i.severity === 'W').length;

    if (el.problemsBadgeErr) {
      el.problemsBadgeErr.textContent = tabErr;
      el.problemsBadgeErr.classList.toggle('hidden', tabErr === 0);
    }
    if (el.problemsBadgeWarn) {
      el.problemsBadgeWarn.textContent = tabWarn;
      el.problemsBadgeWarn.classList.toggle('hidden', tabWarn === 0);
    }

    const fileErr = activeIssues.filter(i => i.severity === 'E').length;
    const fileWarn = activeIssues.filter(i => i.severity === 'W').length;
    if (el.statusProblems) {
      el.statusProblems.innerHTML = `
        <span class="${fileErr ? 'text-[#F87171]' : 'text-[#64748B]'}">✕ ${fileErr}</span>
        <span class="${fileWarn ? 'text-[#E5C07B]' : 'text-[#64748B]'} ml-1.5">▲ ${fileWarn}</span>
      `;
    }
  }

  function jumpToProblem(filename, line, col) {
    const { state, el } = PCS;
    if (filename !== state.activeFile && filename in state.files) {
      PCS.ui.openFile(filename);
    }

    const lines = el.codeInput.value.split('\n');
    const targetLine = Math.max(1, Math.min(lines.length, line || 1));
    let offset = 0;
    for (let i = 0; i < targetLine - 1; i++) {
      offset += lines[i].length + 1;
    }
    const lineText = lines[targetLine - 1] || '';
    const targetCol = Math.max(0, Math.min(lineText.length, (col || 1) - 1));
    const pos = offset + targetCol;

    const rest = lineText.slice(targetCol);
    const wordMatch = rest.match(/^[A-Za-z0-9_.:-]+/);
    const endPos = wordMatch ? pos + wordMatch[0].length : pos;

    requestAnimationFrame(() => {
      el.codeInput.focus({ preventScroll: true });
      el.codeInput.setSelectionRange(pos, endPos);
      if (el.codeInput.scrollTop !== 0) el.codeInput.scrollTop = 0;
      if (el.codeInput.scrollLeft !== 0) el.codeInput.scrollLeft = 0;

      PCS.editor.updateGutterAndCursor(false);

      const scrollTop = Math.max(0, 12 + (targetLine - 1) * state.lineHeight - el.editorPane.clientHeight / 3);
      const scrollLeft = Math.max(0, 16 + targetCol * state.charWidth - el.editorPane.clientWidth / 3);
      el.editorPane.scrollTo({ top: scrollTop, left: scrollLeft, behavior: 'smooth' });
    });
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
