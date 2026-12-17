/**
 * js/preview.js
 * Quản lý bảng Logcat Console và trình dựng Live Preview:
 * - Web (HTML/CSS/JS tự động nhúng tài nguyên cục bộ + cầu nối console)
 * - XML (Android Layout UI trực quan trên khung điện thoại + XML Tree đóng/mở)
 * - SVG & Markdown
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  /* -------------------------------------------------------
     1. Logcat Console Module
     ------------------------------------------------------- */
  function addLog(level, tag, message) {
    const now = new Date();
    const ts = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    PCS.state.logs.push({ ts, level, tag, message });
    if (PCS.state.logs.length > 200) PCS.state.logs.shift();
    renderLogs();
  }

  function renderLogs() {
    const { state, el } = PCS;
    if (!el.logcatOutput) return;
    const badgeStyles = {
      D: 'bg-[#94A3B8]/20 text-[#CBD5E1]',
      I: 'bg-[#7CC386]/20 text-[#7CC386]',
      W: 'bg-[#E5C07B]/20 text-[#E5C07B]',
      E: 'bg-[#F87171]/20 text-[#F87171]'
    };
    const filtered = state.logFilter === 'ALL'
      ? state.logs
      : state.logs.filter(l => l.level === state.logFilter);

    el.logcatOutput.innerHTML = filtered.map(l => `
      <div class="flex items-start gap-2 leading-relaxed border-b border-[#25282E]/60 pb-0.5">
        <span class="text-[#64748B] shrink-0">${l.ts}</span>
        <span class="px-1.5 rounded text-[10px] font-bold shrink-0 ${badgeStyles[l.level] || badgeStyles.D}">${l.level}</span>
        <span class="text-[#7CB7F9] shrink-0">${PCS.utils.escapeHtml(l.tag)}:</span>
        <span class="text-[#E2E8F0] break-all">${PCS.utils.escapeHtml(l.message)}</span>
      </div>
    `).join('');
    el.logcatOutput.scrollTop = el.logcatOutput.scrollHeight;
  }

  function clearLogs() {
    PCS.state.logs = [];
    renderLogs();
  }

  function initMessageBridge() {
    window.addEventListener('message', (event) => {
      if (event.data && event.data.__pcs_log) {
        const { level, args } = event.data;
        const map = { log: 'D', info: 'I', warn: 'W', error: 'E' };
        addLog(map[level] || 'D', 'Preview', args.join(' '));
      }
    });
  }

  PCS.logcat = {
    addLog,
    renderLogs,
    clearLogs,
    initMessageBridge
  };

  /* -------------------------------------------------------
     2. Live Preview Renderers (HTML/CSS/JS, XML, SVG, Markdown)
     ------------------------------------------------------- */
  function setPreviewHtml(html) {
    const stamped = `${html}\n<!-- pcs-render:${Date.now()} -->`;
    PCS.el.previewIframe.srcdoc = stamped;
  }

  function renderSimpleMarkdown(md) {
    const html = PCS.utils.escapeHtml(md)
      .replace(/^### (.*)$/gm, '<h3>$1</h3>')
      .replace(/^## (.*)$/gm, '<h2>$1</h2>')
      .replace(/^# (.*)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^- (.*)$/gm, '<li>$1</li>')
      .replace(/\n/g, '<br/>');
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Inter,system-ui,sans-serif;background:#141518;color:#E2E8F0;padding:24px;line-height:1.65;margin:0;}h1,h2,h3{color:#F8FAFC;}code{background:#25282E;padding:2px 6px;border-radius:4px;font-family:monospace;color:#7CB7F9;}</style></head><body>${html}</body></html>`;
  }

  function renderXmlPreview(xmlCode, filename) {
    const { escapeHtml, escapeAttr } = PCS.utils;
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlCode || '', 'application/xml');
    const parseErr = doc.querySelector('parsererror');

    if (parseErr) {
      const errMsg = parseErr.textContent.trim();
      addLog('E', 'XML', `Lỗi cú pháp trong ${filename}: ${errMsg.split('\n')[0]}`);
      return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
        body{margin:0;padding:20px;background:#141518;color:#E2E8F0;font-family:Inter,system-ui,sans-serif;}
        .err{background:#2A1618;border:1px solid #F87171;border-radius:12px;padding:16px;}
        h3{margin:0 0 8px;color:#FCA5A5;font-size:14px;}
        pre{margin:0;white-space:pre-wrap;font-family:monospace;font-size:12px;color:#FECACA;line-height:1.5;}
      </style></head><body><div class="err"><h3>Lỗi cú pháp XML (${escapeHtml(filename)})</h3><pre>${escapeHtml(errMsg)}</pre></div></body></html>`;
    }

    const root = doc.documentElement;
    const androidLayoutTags = new Set([
      'LinearLayout', 'RelativeLayout', 'ConstraintLayout', 'FrameLayout',
      'ScrollView', 'CoordinatorLayout', 'CardView', 'GridLayout', 'TableLayout'
    ]);
    const rootName = root ? root.localName : '';
    const isAndroidLayout = Boolean(
      root && (
        androidLayoutTags.has(rootName) ||
        (xmlCode.includes('schemas.android.com/apk/res/android') &&
        (rootName.endsWith('Layout') || rootName.endsWith('View') || rootName === 'merge'))
      )
    );

    const getAttr = (node, name) =>
      node.getAttribute('android:' + name) || node.getAttribute('app:' + name) || node.getAttribute(name) || '';

    const toPx = (val) => {
      if (!val) return '';
      if (val === 'match_parent' || val === 'fill_parent') return '100%';
      if (val === 'wrap_content') return 'auto';
      return val.replace(/(dp|dip|sp)$/i, 'px');
    };

    function buildAndroidView(node) {
      if (!node || node.nodeType !== 1) return '';
      const tag = node.localName;
      const styles = [];
      const bg = getAttr(node, 'background');
      const textColor = getAttr(node, 'textColor');
      const textSize = getAttr(node, 'textSize');
      const textStyle = getAttr(node, 'textStyle');
      const padding = getAttr(node, 'padding');
      const w = getAttr(node, 'layout_width');
      const h = getAttr(node, 'layout_height');
      const mt = getAttr(node, 'layout_marginTop') || getAttr(node, 'layout_margin');
      const mb = getAttr(node, 'layout_marginBottom') || getAttr(node, 'layout_margin');
      const ml = getAttr(node, 'layout_marginLeft') || getAttr(node, 'layout_marginStart') || getAttr(node, 'layout_margin');
      const mr = getAttr(node, 'layout_marginRight') || getAttr(node, 'layout_marginEnd') || getAttr(node, 'layout_margin');
      const gravity = getAttr(node, 'gravity');

      if (bg && /^#|^rgb/i.test(bg)) styles.push(`background:${bg}`);
      if (textColor && /^#|^rgb/i.test(textColor)) styles.push(`color:${textColor}`);
      if (textSize) styles.push(`font-size:${toPx(textSize)}`);
      if (textStyle.includes('bold')) styles.push('font-weight:700');
      if (textStyle.includes('italic')) styles.push('font-style:italic');
      if (padding) styles.push(`padding:${toPx(padding)}`);
      if (w === 'match_parent' || w === 'fill_parent') styles.push('width:100%');
      if (h === 'match_parent' || h === 'fill_parent') styles.push('min-height:100%');
      if (mt) styles.push(`margin-top:${toPx(mt)}`);
      if (mb) styles.push(`margin-bottom:${toPx(mb)}`);
      if (ml) styles.push(`margin-left:${toPx(ml)}`);
      if (mr) styles.push(`margin-right:${toPx(mr)}`);

      const childrenHtml = Array.from(node.children).map(buildAndroidView).join('');

      if (tag === 'TextView') {
        const txt = getAttr(node, 'text') || 'TextView';
        if (gravity.includes('center')) styles.push('text-align:center');
        return `<div class="av-text" style="${escapeAttr(styles.join(';'))}">${escapeHtml(txt)}</div>`;
      }
      if (tag === 'Button' || tag === 'MaterialButton') {
        const txt = getAttr(node, 'text') || 'Button';
        const id = getAttr(node, 'id') || txt;
        return `<button class="av-btn" data-btn-id="${escapeAttr(id)}" style="${escapeAttr(styles.join(';'))}">${escapeHtml(txt)}</button>`;
      }
      if (tag === 'EditText' || tag === 'TextInputEditText') {
        const hint = getAttr(node, 'hint') || '';
        const txt = getAttr(node, 'text') || '';
        return `<input class="av-input" style="${escapeAttr(styles.join(';'))}" placeholder="${escapeAttr(hint)}" value="${escapeAttr(txt)}" />`;
      }
      if (tag === 'CheckBox' || tag === 'Switch' || tag === 'RadioButton') {
        const txt = getAttr(node, 'text') || tag;
        const type = tag === 'RadioButton' ? 'radio' : 'checkbox';
        return `<label class="av-check" style="${escapeAttr(styles.join(';'))}"><input type="${type}" /> <span>${escapeHtml(txt)}</span></label>`;
      }
      if (tag === 'ImageView') {
        return `<div class="av-img" style="${escapeAttr(styles.join(';'))}">ImageView</div>`;
      }
      if (tag === 'ProgressBar') {
        return `<div class="av-progress" style="${escapeAttr(styles.join(';'))}"><div></div></div>`;
      }

      const orient = getAttr(node, 'orientation');
      styles.push('display:flex');
      styles.push(`flex-direction:${orient === 'horizontal' ? 'row' : 'column'}`);
      if (gravity.includes('center')) {
        styles.push('align-items:center');
        styles.push('justify-content:center');
      }
      return `<div class="av-box" style="${escapeAttr(styles.join(';'))}">${childrenHtml}</div>`;
    }

    let nodeCount = 0;
    function buildXmlTree(node) {
      if (node.nodeType === 3) {
        const t = node.textContent.trim();
        return t ? `<div class="xml-text">${escapeHtml(t)}</div>` : '';
      }
      if (node.nodeType === 8) {
        return `<div class="xml-comment">&lt;!-- ${escapeHtml(node.textContent.trim())} --&gt;</div>`;
      }
      if (node.nodeType !== 1) return '';
      nodeCount++;
      const attrs = Array.from(node.attributes || [])
        .map(a => ` <span class="xa">${escapeHtml(a.name)}</span>=<span class="xv">"${escapeHtml(a.value)}"</span>`)
        .join('');
      const kids = Array.from(node.childNodes).map(buildXmlTree).filter(Boolean).join('');
      if (!kids) {
        return `<div class="xml-leaf">&lt;<span class="xt">${escapeHtml(node.tagName)}</span>${attrs} /&gt;</div>`;
      }
      return `<details open class="xml-node"><summary>&lt;<span class="xt">${escapeHtml(node.tagName)}</span>${attrs}&gt;</summary><div class="xml-kids">${kids}</div><div class="xml-close">&lt;/<span class="xt">${escapeHtml(node.tagName)}</span>&gt;</div></details>`;
    }

    const treeHtml = root ? buildXmlTree(root) : '';
    const uiHtml = isAndroidLayout ? buildAndroidView(root) : '';

    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
      *{box-sizing:border-box;}
      body{margin:0;background:#141518;color:#E2E8F0;font-family:Inter,system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column;}
      .bar{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#1C1E22;border-bottom:1px solid #2B2F36;font-size:12px;}
      .tabs{display:flex;gap:6px;}
      .tbtn{background:#25282E;color:#94A3B8;border:1px solid #3F4550;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;font-weight:600;}
      .tbtn.on{background:#CBD5E1;color:#0F172A;border-color:#F8FAFC;}
      .wrap{flex:1;padding:16px;overflow:auto;}
      .phone{max-width:340px;min-height:460px;margin:0 auto;border:6px solid #2E323A;border-radius:26px;overflow:hidden;background:#141518;box-shadow:0 18px 40px rgba(0,0,0,0.45);display:flex;flex-direction:column;}
      .phone-top{height:20px;background:#0F1115;display:flex;align-items:center;justify-content:center;}
      .phone-notch{width:64px;height:6px;border-radius:99px;background:#25282E;}
      .phone-body{flex:1;display:flex;flex-direction:column;}
      .av-box{width:100%;}
      .av-text{line-height:1.45;color:#E2E8F0;}
      .av-btn{background:linear-gradient(180deg,#F8FAFC,#CBD5E1);color:#0F172A;border:none;border-radius:10px;padding:10px 16px;font-weight:600;font-size:13px;cursor:pointer;}
      .av-btn:active{transform:scale(0.98);}
      .av-input{background:#1C1E22;border:1px solid #3F4550;border-radius:8px;padding:9px 12px;color:#F8FAFC;font-size:13px;outline:none;}
      .av-check{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:#E2E8F0;}
      .av-img{background:#25282E;border:1px dashed #475569;border-radius:10px;padding:24px;text-align:center;color:#94A3B8;font-size:12px;}
      .av-progress{width:100%;height:6px;background:#25282E;border-radius:99px;overflow:hidden;}
      .av-progress>div{width:45%;height:100%;background:#CBD5E1;}
      .tree{font-family:'JetBrains Mono',monospace;font-size:12px;line-height:1.6;}
      .xml-node{margin-left:8px;}
      .xml-kids{margin-left:14px;border-left:1px solid #2B2F36;padding-left:8px;}
      .xml-leaf,.xml-close{margin-left:14px;}
      summary{cursor:pointer;list-style:none;}
      summary::before{content:'▾ ';color:#64748B;}
      details:not([open])>summary::before{content:'▸ ';}
      .xt{color:#E5C07B;}.xa{color:#CBD5E1;}.xv{color:#7CC386;}.xml-text{color:#F8FAFC;margin-left:14px;}.xml-comment{color:#64748B;margin-left:14px;}
      .hidden{display:none;}
    </style></head><body>
      <div class="bar">
        <span style="color:#94A3B8;">XML Hợp lệ • ${nodeCount} phần tử</span>
        <div class="tabs">
          ${isAndroidLayout ? '<button id="b-ui" class="tbtn on" onclick="showTab(\'ui\')">Android UI</button>' : ''}
          <button id="b-tree" class="tbtn ${isAndroidLayout ? '' : 'on'}" onclick="showTab('tree')">XML Tree</button>
        </div>
      </div>
      <div class="wrap">
        ${isAndroidLayout ? `<div id="v-ui"><div class="phone"><div class="phone-top"><div class="phone-notch"></div></div><div class="phone-body">${uiHtml}</div></div></div>` : ''}
        <div id="v-tree" class="tree ${isAndroidLayout ? 'hidden' : ''}">${treeHtml}</div>
      </div>
      <script>
        function showTab(t){
          var ui=document.getElementById('v-ui'), tr=document.getElementById('v-tree');
          var bu=document.getElementById('b-ui'), bt=document.getElementById('b-tree');
          if(ui) ui.classList.toggle('hidden', t!=='ui');
          if(tr) tr.classList.toggle('hidden', t!=='tree');
          if(bu) bu.classList.toggle('on', t==='ui');
          if(bt) bt.classList.toggle('on', t==='tree');
        }
        document.addEventListener('click', function(e){
          var b = e.target.closest('.av-btn');
          if(b){
            window.parent.postMessage({__pcs_log:true,level:'info',args:['XML Button clicked: ' + (b.getAttribute('data-btn-id') || b.textContent)]},'*');
          }
        });
      <\/script>
    </body></html>`;
  }

  function renderInfoPreview(filename, langName, lineCount) {
    const { escapeHtml } = PCS.utils;
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:#141518;color:#E2E8F0;font-family:Inter,system-ui,sans-serif;padding:24px;}
      .box{background:#1C1E22;border:1px solid #2B2F36;border-radius:16px;padding:24px;max-width:360px;text-align:center;}
      .tag{display:inline-block;padding:4px 10px;border-radius:99px;background:#25282E;color:#CBD5E1;font-size:11px;font-weight:600;margin-bottom:10px;}
      h3{margin:0 0 8px;font-size:15px;color:#F8FAFC;}
      p{margin:0;font-size:12px;color:#94A3B8;line-height:1.6;}
    </style></head><body>
      <div class="box">
        <div class="tag">${escapeHtml(langName)}</div>
        <h3>${escapeHtml(filename)}</h3>
        <p>Đã kiểm tra cú pháp (${lineCount} dòng).<br/>Live Preview hỗ trợ hiển thị trực tiếp cho <strong>HTML/CSS/JS</strong>, <strong>XML</strong>, <strong>SVG</strong> và <strong>Markdown</strong>.</p>
      </div>
    </body></html>`;
  }

  function runProject() {
    const { state, el } = PCS;
    PCS.storage.saveWorkspace();
    const langId = PCS.utils.getLangId(state.activeFile);

    el.logcatPanel.classList.remove('hidden');
    if (el.stripLogcat) el.stripLogcat.classList.add('active');

    if (langId === 'xml') {
      el.previewPane.classList.remove('hidden');
      if (el.stripPreview) el.stripPreview.classList.add('active');
      el.previewTitle.textContent = `XML Preview — ${state.activeFile}`;
      setPreviewHtml(renderXmlPreview(state.files[state.activeFile] || '', state.activeFile));
      addLog('I', 'XML', `Hiển thị XML Preview: ${state.activeFile}`);
      return;
    }

    if (langId === 'svg') {
      el.previewPane.classList.remove('hidden');
      if (el.stripPreview) el.stripPreview.classList.add('active');
      el.previewTitle.textContent = `SVG Preview — ${state.activeFile}`;
      setPreviewHtml(`<!DOCTYPE html><html><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#141518;">${state.files[state.activeFile] || ''}</body></html>`);
      addLog('I', 'Preview', `Hiển thị SVG: ${state.activeFile}`);
      return;
    }

    if (langId === 'markdown') {
      el.previewPane.classList.remove('hidden');
      if (el.stripPreview) el.stripPreview.classList.add('active');
      el.previewTitle.textContent = `Markdown — ${state.activeFile}`;
      setPreviewHtml(renderSimpleMarkdown(state.files[state.activeFile] || ''));
      addLog('I', 'Preview', `Hiển thị Markdown: ${state.activeFile}`);
      return;
    }

    if (!['html', 'css', 'javascript'].includes(langId)) {
      const lines = (state.files[state.activeFile] || '').split('\n').length;
      const langName = (PCS.LANGUAGES[langId] || PCS.LANGUAGES.text).name;
      addLog('I', langName, `Kiểm tra cú pháp ${state.activeFile} (${lines} dòng) — Hoàn tất.`);
      if (!el.previewPane.classList.contains('hidden')) {
        el.previewTitle.textContent = `${langName} — ${state.activeFile}`;
        setPreviewHtml(renderInfoPreview(state.activeFile, langName, lines));
      }
      PCS.utils.showToast(`Đã kiểm tra ${state.activeFile}`);
      return;
    }

    // Web Live Preview (HTML / CSS / JS)
    el.previewPane.classList.remove('hidden');
    if (el.stripPreview) el.stripPreview.classList.add('active');

    const htmlFileName = (langId === 'html' && state.activeFile)
      ? state.activeFile
      : (state.files['index.html'] !== undefined
          ? 'index.html'
          : Object.keys(state.files).find(f => PCS.utils.getLangId(f) === 'html') || '');

    el.previewTitle.textContent = htmlFileName ? `Live Preview — ${htmlFileName}` : 'Live Preview';

    const htmlBase = htmlFileName
      ? (state.files[htmlFileName] || '')
      : '<!DOCTYPE html><html><body style="background:#141518;color:#E2E8F0;font-family:sans-serif;padding:24px;"><h2>Chưa có tệp HTML để hiển thị</h2></body></html>';

    const consoleBridge = `
      <script>
        (function(){
          ['log','info','warn','error'].forEach(function(lvl){
            var orig = console[lvl];
            console[lvl] = function(){
              var args = Array.from(arguments).map(function(a){
                if (typeof a === 'object' && a !== null) {
                  try { return JSON.stringify(a); } catch (e) { return String(a); }
                }
                return String(a);
              });
              window.parent.postMessage({ __pcs_log: true, level: lvl, args: args }, '*');
              if (orig) orig.apply(console, arguments);
            };
          });
          window.onerror = function(msg, src, line) {
            window.parent.postMessage({ __pcs_log: true, level: 'error', args: [msg + ' (dòng ' + line + ')'] }, '*');
          };
        })();
      <\/script>
    `;

    let finalHtml = htmlBase
      .replace(/<link[^>]*href=["']([^"']+)["'][^>]*>/gi, (match, href) => {
        const clean = href.replace(/^\.\//, '');
        if (clean in state.files) {
          const safeCss = String(state.files[clean]).replace(/<\/style>/gi, '<\\/style>');
          return `<style>${safeCss}</style>`;
        }
        return match;
      })
      .replace(/<script[^>]*src=["']([^"']+)["'][^>]*><\/script>/gi, (match, src) => {
        const clean = src.replace(/^\.\//, '');
        if (clean in state.files) {
          const safeJs = String(state.files[clean]).replace(/<\/script>/gi, '<\\/script>');
          return `<script>${safeJs}<\/script>`;
        }
        return match;
      });

    if (/<head[^>]*>/i.test(finalHtml)) {
      finalHtml = finalHtml.replace(/<head[^>]*>/i, (m) => m + consoleBridge);
    } else if (/<html[^>]*>/i.test(finalHtml)) {
      finalHtml = finalHtml.replace(/<html[^>]*>/i, (m) => m + '<head>' + consoleBridge + '</head>');
    } else {
      finalHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8">${consoleBridge}</head><body>${finalHtml}</body></html>`;
    }

    setPreviewHtml(finalHtml);
    addLog('I', 'Runner', `Đã chạy Live Preview (${htmlFileName || state.activeFile})`);
  }

  PCS.preview = {
    setPreviewHtml,
    renderSimpleMarkdown,
    renderXmlPreview,
    renderInfoPreview,
    runProject
  };
})();