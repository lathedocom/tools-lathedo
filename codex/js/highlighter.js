/**
 * js/highlighter.js
 * Bộ tô màu cú pháp 1 lượt (Single-Pass Regex) hỗ trợ gần 30 ngôn ngữ lập trình.
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  function highlightCode(code, langId) {
    const escaped = PCS.utils.escapeHtml(code);
    if (!escaped) return '';

    // Markup: HTML, XML, SVG, Vue
    if (['html', 'xml', 'svg', 'vue'].includes(langId)) {
      const rx = /(&lt;!--[\s\S]*?--&gt;)|(&lt;[\/!?]?[a-zA-Z0-9:_-]+)|([\/?]?&gt;)|([a-zA-Z0-9:_-]+)(=)("[^"]*"|'[^']*')/g;
      return escaped.replace(rx, (m, cmt, open, close, attr, eq, val) => {
        if (cmt) return `<span class="tok-comment">${cmt}</span>`;
        if (open) return `<span class="tok-tag">${open}</span>`;
        if (close) return `<span class="tok-tag">${close}</span>`;
        if (attr) return `<span class="tok-attr">${attr}</span>${eq}<span class="tok-string">${val}</span>`;
        return m;
      });
    }

    // Stylesheets: CSS, SCSS
    if (langId === 'css' || langId === 'scss') {
      const rx = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"])*"|'(?:\\.|[^'])*')|([.#@]?[a-zA-Z_-][a-zA-Z0-9_-]*(?=\s*\{))|([a-zA-Z-]+(?=\s*:))|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|dvh|s|ms|deg)?\b)/g;
      return escaped.replace(rx, (m, cmt, str, sel, prop, num) => {
        if (cmt) return `<span class="tok-comment">${cmt}</span>`;
        if (str) return `<span class="tok-string">${str}</span>`;
        if (sel) return `<span class="tok-tag">${sel}</span>`;
        if (prop) return `<span class="tok-prop">${prop}</span>`;
        if (num) return `<span class="tok-number">${num}</span>`;
        return m;
      });
    }

    // JSON
    if (langId === 'json') {
      const rx = /("(?:\\.|[^"])*")(\s*:)|("(?:\\.|[^"])*")|\b(true|false|null)\b|\b(-?\d+(?:\.\d+)?)\b/g;
      return escaped.replace(rx, (m, key, colon, str, bool, num) => {
        if (key) return `<span class="tok-prop">${key}</span>${colon}`;
        if (str) return `<span class="tok-string">${str}</span>`;
        if (bool) return `<span class="tok-keyword">${bool}</span>`;
        if (num) return `<span class="tok-number">${num}</span>`;
        return m;
      });
    }

    // Markdown
    if (langId === 'markdown') {
      const rx = /(^#{1,6} .*$)|(`[^`]+`)|(\*\*[^*]+\*\*)|(^\s*[-*+] )/gm;
      return escaped.replace(rx, (m, h, codeSpan, bold, bullet) => {
        if (h) return `<span class="tok-tag">${h}</span>`;
        if (codeSpan) return `<span class="tok-function">${codeSpan}</span>`;
        if (bold) return `<span class="tok-keyword">${bold}</span>`;
        if (bullet) return `<span class="tok-number">${bullet}</span>`;
        return m;
      });
    }

    // YAML & TOML
    if (langId === 'yaml' || langId === 'toml') {
      const rx = /(#[^\n]*)|("(?:\\.|[^"])*"|'(?:\\.|[^'])*')|(^[ \t]*[a-zA-Z0-9_.-]+(?=\s*[:=]))|\b(true|false|null)\b|\b(\d+(?:\.\d+)?)\b/gm;
      return escaped.replace(rx, (m, cmt, str, key, bool, num) => {
        if (cmt) return `<span class="tok-comment">${cmt}</span>`;
        if (str) return `<span class="tok-string">${str}</span>`;
        if (key) return `<span class="tok-prop">${key}</span>`;
        if (bool) return `<span class="tok-keyword">${bool}</span>`;
        if (num) return `<span class="tok-number">${num}</span>`;
        return m;
      });
    }

    // SQL
    if (langId === 'sql') {
      const rx = /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'])*')|\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DROP|ALTER|JOIN|LEFT|RIGHT|INNER|ON|GROUP|BY|ORDER|LIMIT|AS|AND|OR|NOT|NULL|PRIMARY|KEY|INDEX)\b|\b(\d+(?:\.\d+)?)\b/gi;
      return escaped.replace(rx, (m, cmt, str, kw, num) => {
        if (cmt) return `<span class="tok-comment">${cmt}</span>`;
        if (str) return `<span class="tok-string">${str}</span>`;
        if (kw) return `<span class="tok-keyword">${kw}</span>`;
        if (num) return `<span class="tok-number">${num}</span>`;
        return m;
      });
    }

    // Hash-comment scripting: Python, Ruby, Shell, Dockerfile
    if (['python', 'ruby', 'shell', 'dockerfile'].includes(langId)) {
      const kw = 'def|class|return|if|elif|else|for|while|break|continue|import|from|as|try|except|finally|with|lambda|yield|pass|raise|in|is|not|and|or|True|False|None|async|await|end|do|module|require|function|local|export|echo|fi|then|esac|FROM|RUN|CMD|COPY|WORKDIR|ENV|EXPOSE|ENTRYPOINT';
      const rx = new RegExp(
        `(#[^\\n]*)|` +
        `("(?:\\\\.|[^"\\n])*"|'(?:\\\\.|[^'\\n])*')|` +
        `(@[A-Za-z_][A-Za-z0-9_]*)|` +
        `\\b(${kw})\\b|` +
        `\\b([0-9]+(?:\\.[0-9]+)?)\\b|` +
        `\\b([A-Za-z_][A-Za-z0-9_]*)(?=\\s*\\()`,
        'g'
      );
      return escaped.replace(rx, (m, cmt, str, anno, k, num, fn) => {
        if (cmt) return `<span class="tok-comment">${cmt}</span>`;
        if (str) return `<span class="tok-string">${str}</span>`;
        if (anno) return `<span class="tok-annotation">${anno}</span>`;
        if (k) return `<span class="tok-keyword">${k}</span>`;
        if (num) return `<span class="tok-number">${num}</span>`;
        if (fn) return `<span class="tok-function">${fn}</span>`;
        return m;
      });
    }

    // Default C-family / JS / TS / Java / Kotlin / Swift / Dart / Go / Rust / PHP
    const kw = 'const|let|var|function|return|if|else|for|while|do|switch|case|default|break|continue|class|struct|enum|extends|implements|interface|public|private|protected|internal|static|final|void|int|long|double|float|boolean|bool|char|string|new|this|super|import|export|from|package|try|catch|finally|throw|throws|async|await|val|fun|fn|mut|pub|use|mod|impl|trait|match|object|companion|override|null|nil|true|false|undefined|typeof|instanceof|type|namespace|using|defer|go|chan|func';
    const rx = new RegExp(
      `(\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*)|` +
      `("(?:\\\\.|[^"\\n])*"|'(?:\\\\.|[^'\\n])*'|\`(?:\\\\.|[^\`])*\`)|` +
      `(@[A-Za-z_][A-Za-z0-9_]*)|` +
      `\\b(${kw})\\b|` +
      `\\b([0-9]+(?:\\.[0-9]+)?)\\b|` +
      `\\b([A-Za-z_][A-Za-z0-9_]*)(?=\\s*\\()`,
      'g'
    );
    return escaped.replace(rx, (m, cmt, str, anno, k, num, fn) => {
      if (cmt) return `<span class="tok-comment">${cmt}</span>`;
      if (str) return `<span class="tok-string">${str}</span>`;
      if (anno) return `<span class="tok-annotation">${anno}</span>`;
      if (k) return `<span class="tok-keyword">${k}</span>`;
      if (num) return `<span class="tok-number">${num}</span>`;
      if (fn) return `<span class="tok-function">${fn}</span>`;
      return m;
    });
  }

  PCS.highlighter = { highlightCode };
})();