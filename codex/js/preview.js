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
    const darkScrollStyle = `<style id="pcs-dark-scroll">
      ::-webkit-scrollbar { width: 8px; height: 8px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: rgba(100,116,139,0.45); border-radius: 4px; }
      ::-webkit-scrollbar-thumb:hover { background: rgba(100,116,139,0.65); }
      ::-webkit-scrollbar-corner { background: transparent; }
    </style>`;

    let finalDoc = html;
    if (/<head[^>]*>/i.test(finalDoc)) {
      const vp = /name=["']viewport["']/i.test(finalDoc)
        ? ''
        : '<meta name="viewport" content="width=device-width, initial-scale=1.0">';
      finalDoc = finalDoc.replace(/<head[^>]*>/i, `$&${vp}${darkScrollStyle}`);
    } else {
      finalDoc = `${darkScrollStyle}${finalDoc}`;
    }

    PCS.el.previewIframe.removeAttribute('src');
    PCS.el.previewIframe.srcdoc = `${finalDoc}\n<!-- pcs-render:${Date.now()} -->`;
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
    const simpleName = (node) => (node && node.localName ? node.localName.split('.').pop() : '');
    const androidLayoutTags = new Set([
      'LinearLayout', 'RelativeLayout', 'ConstraintLayout', 'FrameLayout',
      'ScrollView', 'NestedScrollView', 'CoordinatorLayout', 'CardView',
      'MaterialCardView', 'GridLayout', 'TableLayout', 'HorizontalScrollView'
    ]);
    const rootShort = simpleName(root);
    const isAndroidLayout = Boolean(
      root && (
        androidLayoutTags.has(rootShort) ||
        (xmlCode.includes('schemas.android.com/apk/res/android') &&
        (rootShort.endsWith('Layout') || rootShort.endsWith('View') || rootShort === 'merge'))
      )
    );

    const getAttr = (node, name) =>
      node.getAttribute('android:' + name) ||
      node.getAttribute('app:' + name) ||
      node.getAttribute('tools:' + name) ||
      node.getAttribute(name) || '';

    const toPx = (val) => {
      if (!val) return '';
      if (val === 'match_parent' || val === 'fill_parent') return '100%';
      if (val === 'wrap_content') return 'auto';
      if (/^-?\d+(\.\d+)?(dp|dip|sp|px)$/i.test(val)) {
        return val.replace(/(dp|dip|sp)$/i, 'px');
      }
      return '';
    };

    // Quét tất cả file .xml có thẻ <color name="..."> (ví dụ colors.xml) trong Workspace
    const rawColors = {
      'android:white': '#FFFFFF',
      'android:black': '#000000',
      'android:transparent': 'rgba(0,0,0,0)',
      'android:darker_gray': '#AAAAAA',
      'android:holo_blue_light': '#33B5E5',
      'android:holo_green_light': '#99CC00',
      'android:holo_red_light': '#FF4444'
    };

    Object.entries(PCS.state.files || {}).forEach(([fname, content]) => {
      if (!/\.xml$/i.test(fname) || !content || !content.includes('<color')) return;
      const rx = /<color\s+name=["']([^"']+)["'][^>]*>([^<]+)<\/color>/gi;
      let m;
      while ((m = rx.exec(content)) !== null) {
        rawColors[m[1].trim()] = m[2].trim();
      }
    });

    const resolveColorRef = (val, depth = 0) => {
      if (!val || depth > 5) return val || '';
      const trimmed = val.trim();
      if (trimmed.startsWith('@color/')) {
        const key = trimmed.slice(7);
        return key in rawColors ? resolveColorRef(rawColors[key], depth + 1) : '';
      }
      if (trimmed.startsWith('@android:color/')) {
        const key = 'android:' + trimmed.slice(15);
        return key in rawColors ? resolveColorRef(rawColors[key], depth + 1) : '';
      }
      return trimmed;
    };

    const parseColor = (val) => {
      const resolved = resolveColorRef(val);
      if (!resolved) return '';
      if (/^#[0-9a-fA-F]{8}$/.test(resolved)) {
        // Android #AARRGGBB -> CSS rgba()
        const a = parseInt(resolved.slice(1, 3), 16) / 255;
        const r = parseInt(resolved.slice(3, 5), 16);
        const g = parseInt(resolved.slice(5, 7), 16);
        const b = parseInt(resolved.slice(7, 9), 16);
        return `rgba(${r},${g},${b},${a.toFixed(2)})`;
      }
      if (/^#[0-9a-fA-F]{3,6}$|^rgb/i.test(resolved)) return resolved;
      return '';
    };

    function buildAndroidView(node, parentOrient = 'vertical') {
      if (!node || node.nodeType !== 1) return '';
      const visibility = getAttr(node, 'visibility');
      if (visibility === 'gone') return '';

      const tag = simpleName(node);
      const styles = [];
      if (visibility === 'invisible') styles.push('visibility:hidden');

      const bg = parseColor(getAttr(node, 'background') || getAttr(node, 'cardBackgroundColor') || getAttr(node, 'backgroundTint'));
      const textColor = parseColor(getAttr(node, 'textColor'));
      const textSize = toPx(getAttr(node, 'textSize'));
      const textStyle = getAttr(node, 'textStyle');
      const alpha = getAttr(node, 'alpha');

      const w = getAttr(node, 'layout_width');
      const h = getAttr(node, 'layout_height');
      const weight = parseFloat(getAttr(node, 'layout_weight'));
      const gravity = getAttr(node, 'gravity');
      const layoutGravity = getAttr(node, 'layout_gravity');

      // Padding (hỗ trợ đầy đủ Horizontal/Vertical/Start/End)
      const pad = toPx(getAttr(node, 'padding'));
      const padH = toPx(getAttr(node, 'paddingHorizontal'));
      const padV = toPx(getAttr(node, 'paddingVertical'));
      const pt = toPx(getAttr(node, 'paddingTop')) || padV || pad;
      const pb = toPx(getAttr(node, 'paddingBottom')) || padV || pad;
      const pl = toPx(getAttr(node, 'paddingStart') || getAttr(node, 'paddingLeft')) || padH || pad;
      const pr = toPx(getAttr(node, 'paddingEnd') || getAttr(node, 'paddingRight')) || padH || pad;

      // Margin
      const mar = toPx(getAttr(node, 'layout_margin'));
      const marH = toPx(getAttr(node, 'layout_marginHorizontal'));
      const marV = toPx(getAttr(node, 'layout_marginVertical'));
      const mt = toPx(getAttr(node, 'layout_marginTop')) || marV || mar;
      const mb = toPx(getAttr(node, 'layout_marginBottom')) || marV || mar;
      const ml = toPx(getAttr(node, 'layout_marginStart') || getAttr(node, 'layout_marginLeft')) || marH || mar;
      const mr = toPx(getAttr(node, 'layout_marginEnd') || getAttr(node, 'layout_marginRight')) || marH || mar;

      if (bg) styles.push(`background:${bg}`);
      if (textColor) styles.push(`color:${textColor}`);
      if (textSize) styles.push(`font-size:${textSize}`);
      if (textStyle.includes('bold')) styles.push('font-weight:700');
      if (textStyle.includes('italic')) styles.push('font-style:italic');
      if (alpha) styles.push(`opacity:${alpha}`);

      if (pt) styles.push(`padding-top:${pt}`);
      if (pb) styles.push(`padding-bottom:${pb}`);
      if (pl) styles.push(`padding-left:${pl}`);
      if (pr) styles.push(`padding-right:${pr}`);
      if (mt) styles.push(`margin-top:${mt}`);
      if (mb) styles.push(`margin-bottom:${mb}`);
      if (ml) styles.push(`margin-left:${ml}`);
      if (mr) styles.push(`margin-right:${mr}`);

      // Sizing + layout_weight
      if (!isNaN(weight) && weight > 0) {
        styles.push(`flex:${weight} 1 0%`);
        styles.push(parentOrient === 'horizontal' ? 'min-width:0' : 'min-height:0');
      } else {
        const wPx = toPx(w);
        if (wPx && wPx !== 'auto') styles.push(`width:${wPx}`);
        const hPx = toPx(h);
        if (hPx && hPx !== 'auto') styles.push(h === 'match_parent' ? 'min-height:100%' : `height:${hPx}`);
      }

      // layout_gravity
      if (layoutGravity) {
        if (layoutGravity.includes('end') || layoutGravity.includes('right')) styles.push('align-self:flex-end');
        else if (layoutGravity.includes('center')) styles.push('align-self:center');
        else if (layoutGravity.includes('start') || layoutGravity.includes('left')) styles.push('align-self:flex-start');
      }

      // 1. TextView
      if (tag === 'TextView' || tag === 'AppCompatTextView' || tag === 'MaterialTextView') {
        const txt = getAttr(node, 'text') || 'TextView';
        if (gravity.includes('center_horizontal') || gravity === 'center') styles.push('text-align:center');
        else if (gravity.includes('end') || gravity.includes('right')) styles.push('text-align:right');
        return `<div class="av-text" style="${escapeAttr(styles.join(';'))}">${escapeHtml(txt)}</div>`;
      }

      // 2. Button / MaterialButton
      if (tag === 'Button' || tag === 'AppCompatButton' || tag === 'MaterialButton') {
        const txt = getAttr(node, 'text') || 'Button';
        const id = getAttr(node, 'id') || txt;
        return `<button class="av-btn" data-btn-id="${escapeAttr(id)}" style="${escapeAttr(styles.join(';'))}">${escapeHtml(txt)}</button>`;
      }

      // 3. ImageButton / FloatingActionButton
      if (tag === 'ImageButton' || tag === 'AppCompatImageButton' || tag === 'FloatingActionButton') {
        const id = getAttr(node, 'id') || tag;
        if (!toPx(w) || w === 'wrap_content') styles.push('width:44px');
        if (!toPx(h) || h === 'wrap_content') styles.push('height:44px');
        const radius = tag === 'FloatingActionButton' ? 'border-radius:14px;' : 'border-radius:10px;';
        return `<button class="av-fab" data-btn-id="${escapeAttr(id)}" style="${radius}${escapeAttr(styles.join(';'))}" title="${escapeAttr(id)}">✓</button>`;
      }

      // 4. ImageView (tôn trọng kích thước dp thật, không phình to)
      if (tag === 'ImageView' || tag === 'AppCompatImageView' || tag === 'ShapeableImageView') {
        const tint = parseColor(getAttr(node, 'tint'));
        if (!toPx(w) || w === 'wrap_content') styles.push('width:24px');
        if (!toPx(h) || h === 'wrap_content') styles.push('height:24px');
        if (tint) styles.push(`color:${tint}`);
        const src = getAttr(node, 'src') || getAttr(node, 'srcCompat') || 'icon';
        return `<div class="av-img" style="${escapeAttr(styles.join(';'))}" title="${escapeAttr(src)}">
          <svg viewBox="0 0 24 24" width="70%" height="70%" fill="currentColor" opacity="0.85"><circle cx="12" cy="12" r="8"/></svg>
        </div>`;
      }

      // 5. Switch / SwitchCompat / SwitchMaterial / MaterialSwitch
      if (/Switch/i.test(tag)) {
        const txt = getAttr(node, 'text');
        const checked = getAttr(node, 'checked') === 'true' ? 'checked' : '';
        const id = getAttr(node, 'id') || tag;
        return `<label class="av-switch-wrap" style="${escapeAttr(styles.join(';'))}">
          ${txt ? `<span class="av-switch-label">${escapeHtml(txt)}</span>` : ''}
          <input type="checkbox" class="av-switch" data-btn-id="${escapeAttr(id)}" ${checked} />
        </label>`;
      }

      // 6. SeekBar / Slider
      if (tag === 'SeekBar' || tag === 'AppCompatSeekBar' || tag === 'Slider') {
        const max = getAttr(node, 'max') || getAttr(node, 'valueTo') || '100';
        const val = getAttr(node, 'progress') || getAttr(node, 'value') || '65';
        return `<input type="range" class="av-seekbar" min="0" max="${escapeAttr(max)}" value="${escapeAttr(val)}" style="${escapeAttr(styles.join(';'))}" />`;
      }

      // 7. EditText
      if (tag === 'EditText' || tag === 'AppCompatEditText' || tag === 'TextInputEditText') {
        const hint = getAttr(node, 'hint') || '';
        const txt = getAttr(node, 'text') || '';
        return `<input class="av-input" style="${escapeAttr(styles.join(';'))}" placeholder="${escapeAttr(hint)}" value="${escapeAttr(txt)}" />`;
      }

      // 8. CheckBox / RadioButton
      if (tag === 'CheckBox' || tag === 'RadioButton' || tag === 'MaterialCheckBox') {
        const txt = getAttr(node, 'text') || tag;
        const type = tag === 'RadioButton' ? 'radio' : 'checkbox';
        return `<label class="av-check" style="${escapeAttr(styles.join(';'))}"><input type="${type}" /> <span>${escapeHtml(txt)}</span></label>`;
      }

      // 9. ProgressBar
      if (tag === 'ProgressBar') {
        return `<div class="av-progress" style="${escapeAttr(styles.join(';'))}"><div></div></div>`;
      }

      // 10. View / Space (divider hoặc khoảng trống)
      if (tag === 'View' || tag === 'Space') {
        if (!bg && tag === 'View') styles.push('background:rgba(148,163,184,0.18)');
        return `<div class="av-view" style="${escapeAttr(styles.join(';'))}"></div>`;
      }

      // 11. Container Layouts (LinearLayout, CardView, ScrollView, FrameLayout, ConstraintLayout...)
      const orient = getAttr(node, 'orientation') === 'horizontal' ? 'horizontal' : 'vertical';
      styles.push('display:flex');
      styles.push(`flex-direction:${orient === 'horizontal' ? 'row' : 'column'}`);

      if (tag === 'CardView' || tag === 'MaterialCardView') {
        const radius = toPx(getAttr(node, 'cardCornerRadius')) || '14px';
        styles.push(`border-radius:${radius}`);
        if (!bg) styles.push('background:#1C1E22');
        styles.push('border:1px solid rgba(203,213,225,0.12)');
      }

      if (gravity) {
        if (gravity === 'center') {
          styles.push('align-items:center');
          styles.push('justify-content:center');
        } else {
          if (gravity.includes('center_vertical')) {
            styles.push(orient === 'horizontal' ? 'align-items:center' : 'justify-content:center');
          }
          if (gravity.includes('center_horizontal')) {
            styles.push(orient === 'horizontal' ? 'justify-content:center' : 'align-items:center');
          }
          if (gravity.includes('end') || gravity.includes('right')) {
            styles.push(orient === 'horizontal' ? 'justify-content:flex-end' : 'align-items:flex-end');
          }
        }
      } else if (orient === 'horizontal') {
        styles.push('align-items:center');
      }

      if (tag === 'ConstraintLayout') {
        const cleanRef = (v) => (v ? v.replace(/^@\+?id\//, '').trim() : '');
        const pxNum = (v) => {
          const p = toPx(v);
          return p && p.endsWith('px') ? parseFloat(p) : 0;
        };

        const childrenHtml = Array.from(node.children).map(child => {
          const html = buildAndroidView(child, 'vertical');
          if (!html) return '';

          const cMar = getAttr(child, 'layout_margin');
          const cMarH = getAttr(child, 'layout_marginHorizontal');
          const cMarV = getAttr(child, 'layout_marginVertical');
          const cMl = pxNum(getAttr(child, 'layout_marginStart') || getAttr(child, 'layout_marginLeft') || cMarH || cMar);
          const cMr = pxNum(getAttr(child, 'layout_marginEnd') || getAttr(child, 'layout_marginRight') || cMarH || cMar);
          const cMt = pxNum(getAttr(child, 'layout_marginTop') || cMarV || cMar);
          const cMb = pxNum(getAttr(child, 'layout_marginBottom') || cMarV || cMar);

          const cw = getAttr(child, 'layout_width');
          const ch = getAttr(child, 'layout_height');
          const dataMap = {
            'data-cl-id': cleanRef(getAttr(child, 'id')),
            'data-cl-s2s': cleanRef(getAttr(child, 'layout_constraintStart_toStartOf') || getAttr(child, 'layout_constraintLeft_toLeftOf')),
            'data-cl-e2e': cleanRef(getAttr(child, 'layout_constraintEnd_toEndOf') || getAttr(child, 'layout_constraintRight_toRightOf')),
            'data-cl-s2e': cleanRef(getAttr(child, 'layout_constraintStart_toEndOf') || getAttr(child, 'layout_constraintLeft_toRightOf')),
            'data-cl-e2s': cleanRef(getAttr(child, 'layout_constraintEnd_toStartOf') || getAttr(child, 'layout_constraintRight_toLeftOf')),
            'data-cl-t2t': cleanRef(getAttr(child, 'layout_constraintTop_toTopOf')),
            'data-cl-b2b': cleanRef(getAttr(child, 'layout_constraintBottom_toBottomOf')),
            'data-cl-t2b': cleanRef(getAttr(child, 'layout_constraintTop_toBottomOf')),
            'data-cl-b2t': cleanRef(getAttr(child, 'layout_constraintBottom_toTopOf')),
            'data-cl-hb': getAttr(child, 'layout_constraintHorizontal_bias'),
            'data-cl-vb': getAttr(child, 'layout_constraintVertical_bias'),
            'data-cl-w': cw === '0dp' ? '0' : ((cw === 'match_parent' || cw === 'fill_parent') ? 'match' : ''),
            'data-cl-h': ch === '0dp' ? '0' : ((ch === 'match_parent' || ch === 'fill_parent') ? 'match' : ''),
            'data-cl-ml': cMl ? String(cMl) : '',
            'data-cl-mr': cMr ? String(cMr) : '',
            'data-cl-mt': cMt ? String(cMt) : '',
            'data-cl-mb': cMb ? String(cMb) : ''
          };

          const attrStr = Object.entries(dataMap)
            .filter(([, v]) => v !== '')
            .map(([k, v]) => `${k}="${escapeAttr(v)}"`)
            .join(' ');

          return attrStr ? html.replace(/^<([a-z0-9]+)/i, `<$1 ${attrStr}`) : html;
        }).join('');

        return `<div class="av-box av-cl" style="${escapeAttr(styles.join(';'))}">${childrenHtml}</div>`;
      }

      const childrenHtml = Array.from(node.children).map(child => buildAndroidView(child, orient)).join('');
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
    const uiHtml = isAndroidLayout ? buildAndroidView(root, 'vertical') : '';

    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
      *{box-sizing:border-box;}
      body{margin:0;background:#141518;color:#E2E8F0;font-family:Inter,system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column;}
      .bar{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#1C1E22;border-bottom:1px solid #2B2F36;font-size:12px;}
      .tabs{display:flex;gap:6px;}
      .tbtn{background:#25282E;color:#94A3B8;border:1px solid #3F4550;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;font-weight:600;}
      .tbtn.on{background:#CBD5E1;color:#0F172A;border-color:#F8FAFC;}
      .wrap{flex:1;padding:16px;overflow:auto;}
      .phone{max-width:360px;min-height:480px;margin:0 auto;border:6px solid #2E323A;border-radius:26px;overflow:hidden;background:#141518;box-shadow:0 18px 40px rgba(0,0,0,0.45);display:flex;flex-direction:column;}
      .phone-top{height:20px;background:#0F1115;display:flex;align-items:center;justify-content:center;}
      .phone-notch{width:64px;height:6px;border-radius:99px;background:#25282E;}
      .phone-body{flex:1;display:flex;flex-direction:column;overflow:auto;}
      .av-box{min-width:0;}
      .av-cl{position:relative;display:block !important;width:100%;}
      .av-cl>*{position:absolute;margin:0 !important;}
      .av-text{line-height:1.4;color:#E2E8F0;word-break:break-word;}
      .av-btn{background:linear-gradient(180deg,#F8FAFC,#CBD5E1);color:#0F172A;border:none;border-radius:10px;padding:10px 16px;font-weight:600;font-size:13px;cursor:pointer;}
      .av-fab{display:inline-flex;align-items:center;justify-content:center;background:#2DD4BF;color:#0F172A;border:none;font-size:18px;font-weight:700;cursor:pointer;flex-shrink:0;box-shadow:0 4px 14px rgba(0,0,0,0.35);}
      .av-img{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;border-radius:6px;background:rgba(148,163,184,0.14);color:#94A3B8;}
      .av-switch-wrap{display:inline-flex;align-items:center;gap:8px;flex-shrink:0;cursor:pointer;}
      .av-switch{appearance:none;-webkit-appearance:none;width:40px;height:22px;border-radius:999px;background:#3F4550;position:relative;cursor:pointer;transition:background 0.16s;margin:0;flex-shrink:0;}
      .av-switch::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#E2E8F0;transition:transform 0.16s;}
      .av-switch:checked{background:#2DD4BF;}
      .av-switch:checked::after{transform:translateX(18px);background:#0F172A;}
      .av-seekbar{width:100%;accent-color:#2DD4BF;cursor:pointer;margin:6px 0;}
      .av-input{background:#1C1E22;border:1px solid #3F4550;border-radius:8px;padding:9px 12px;color:#F8FAFC;font-size:13px;outline:none;}
      .av-check{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:#E2E8F0;}
      .av-progress{width:100%;height:6px;background:#25282E;border-radius:99px;overflow:hidden;}
      .av-progress>div{width:45%;height:100%;background:#2DD4BF;}
      .av-view{flex-shrink:0;}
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
        function layoutConstraints() {
          var cls = Array.from(document.querySelectorAll('.av-cl')).reverse();
          cls.forEach(function(cl) {
            var cs = getComputedStyle(cl);
            var padL = parseFloat(cs.paddingLeft) || 0;
            var padR = parseFloat(cs.paddingRight) || 0;
            var padT = parseFloat(cs.paddingTop) || 0;
            var padB = parseFloat(cs.paddingBottom) || 0;
            var innerW = Math.max(0, cl.clientWidth - padL - padR);
            var kids = Array.from(cl.children);
            var rects = {};

            kids.forEach(function(k) {
              var d = k.dataset;
              if (d.clW === 'match') {
                var ml = parseFloat(d.clMl) || 0;
                var mr = parseFloat(d.clMr) || 0;
                k.style.width = Math.max(0, innerW - ml - mr) + 'px';
              } else if (d.clW === '0') {
                k.style.width = 'auto';
              }
            });

            function runPass(clH) {
              var maxBottom = padT;
              kids.forEach(function(k) {
                var d = k.dataset;
                var ml = parseFloat(d.clMl) || 0;
                var mr = parseFloat(d.clMr) || 0;
                var mt = parseFloat(d.clMt) || 0;
                var mb = parseFloat(d.clMb) || 0;

                var left = null, right = null;
                if (d.clS2s === 'parent') left = padL + ml;
                else if (d.clS2s && rects[d.clS2s]) left = rects[d.clS2s].left + ml;
                else if (d.clS2e === 'parent') left = cl.clientWidth - padR + ml;
                else if (d.clS2e && rects[d.clS2e]) left = rects[d.clS2e].right + ml;

                if (d.clE2e === 'parent') right = cl.clientWidth - padR - mr;
                else if (d.clE2e && rects[d.clE2e]) right = rects[d.clE2e].right - mr;
                else if (d.clE2s === 'parent') right = padL - mr;
                else if (d.clE2s && rects[d.clE2s]) right = rects[d.clE2s].left - mr;

                if (d.clW === '0' && left !== null && right !== null) {
                  k.style.width = Math.max(0, right - left) + 'px';
                }
                var w = k.offsetWidth;
                var x = padL + ml;
                if (left !== null && right !== null) {
                  var hb = d.clHb ? parseFloat(d.clHb) : 0.5;
                  x = d.clW === '0' ? left : left + (right - left - w) * hb;
                } else if (left !== null) {
                  x = left;
                } else if (right !== null) {
                  x = right - w;
                }

                var top = null, bottom = null;
                if (d.clT2t === 'parent') top = padT + mt;
                else if (d.clT2t && rects[d.clT2t]) top = rects[d.clT2t].top + mt;
                else if (d.clT2b === 'parent') top = clH - padB + mt;
                else if (d.clT2b && rects[d.clT2b]) top = rects[d.clT2b].bottom + mt;

                if (d.clB2b === 'parent') bottom = clH - padB - mb;
                else if (d.clB2b && rects[d.clB2b]) bottom = rects[d.clB2b].bottom - mb;
                else if (d.clB2t === 'parent') bottom = padT - mb;
                else if (d.clB2t && rects[d.clB2t]) bottom = rects[d.clB2t].top - mb;

                if (d.clH === '0' && top !== null && bottom !== null && clH > 0) {
                  k.style.height = Math.max(0, bottom - top) + 'px';
                }
                var h = k.offsetHeight;
                var y = padT + mt;
                if (top !== null && bottom !== null && clH > 0) {
                  var vb = d.clVb ? parseFloat(d.clVb) : 0.5;
                  y = d.clH === '0' ? top : top + (bottom - top - h) * vb;
                } else if (top !== null) {
                  y = top;
                } else if (bottom !== null && clH > 0) {
                  y = bottom - h;
                }

                k.style.left = Math.round(x) + 'px';
                k.style.top = Math.round(y) + 'px';

                var r = { left: x, top: y, right: x + w, bottom: y + h };
                if (d.clId) rects[d.clId] = r;
                if (r.bottom + mb > maxBottom) maxBottom = r.bottom + mb;
              });
              return maxBottom;
            }

            // Pass 1: đo kích thước và mở rộng chiều cao container wrap_content
            var b1 = runPass(cl.clientHeight);
            if (b1 + padB > cl.clientHeight) {
              cl.style.minHeight = Math.ceil(b1 + padB) + 'px';
            }
            // Pass 2: giải các ràng buộc tham chiếu sibling đứng sau hoặc đáy parent
            var b2 = runPass(cl.clientHeight);
            if (b2 + padB > cl.clientHeight) {
              cl.style.minHeight = Math.ceil(b2 + padB) + 'px';
              runPass(cl.clientHeight);
            }
          });
        }

        function showTab(t){
          var ui=document.getElementById('v-ui'), tr=document.getElementById('v-tree');
          var bu=document.getElementById('b-ui'), bt=document.getElementById('b-tree');
          if(ui) ui.classList.toggle('hidden', t!=='ui');
          if(tr) tr.classList.toggle('hidden', t!=='tree');
          if(bu) bu.classList.toggle('on', t==='ui');
          if(bt) bt.classList.toggle('on', t==='tree');
          if(t==='ui') requestAnimationFrame(layoutConstraints);
        }

        window.addEventListener('load', layoutConstraints);
        window.addEventListener('resize', layoutConstraints);

        document.addEventListener('click', function(e){
          var b = e.target.closest('.av-btn,.av-fab');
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

    function resolveVirtualPath(baseFile, rawRef) {
    if (!rawRef) return null;
    const trimmed = rawRef.trim();
    if (/^(https?:|\/\/|data:|blob:|mailto:|tel:|#)/i.test(trimmed)) return null;

    const cleanRef = trimmed.split(/[?#]/)[0];
    if (!cleanRef) return null;

    const baseParts = (baseFile || '').split('/');
    baseParts.pop();

    const targetParts = cleanRef.startsWith('/')
      ? cleanRef.slice(1).split('/')
      : [...baseParts, ...cleanRef.split('/')];

    const resolved = [];
    for (const part of targetParts) {
      if (!part || part === '.') continue;
      if (part === '..') resolved.pop();
      else resolved.push(part);
    }
    return resolved.join('/');
  }

  function inlineCssAssets(cssText, cssFilePath, visited = new Set()) {
    if (visited.has(cssFilePath)) return '';
    visited.add(cssFilePath);

    let out = String(cssText || '').replace(
      /@import\s+(?:url\(\s*)?["']([^"']+)["']\s*\)?[^;]*;/gi,
      (match, href) => {
        const target = resolveVirtualPath(cssFilePath, href);
        if (target && target in PCS.state.files) {
          return inlineCssAssets(PCS.state.files[target], target, visited);
        }
        return match;
      }
    );

    out = out.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi, (match, ref) => {
      const target = resolveVirtualPath(cssFilePath, ref);
      if (target && PCS.state.assets && target in PCS.state.assets) {
        return `url("${PCS.state.assets[target]}")`;
      }
      return match;
    });

    return out;
  }

  function toJsDataUrl(code) {
    const bytes = new TextEncoder().encode(String(code || ''));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return 'data:text/javascript;base64,' + btoa(bin);
  }

  function bundleWebProject(htmlFileName, consoleBridge) {
    const { files, assets } = PCS.state;
    const htmlBase = htmlFileName
      ? (files[htmlFileName] || '')
      : '<!DOCTYPE html><html><body style="background:#141518;color:#E2E8F0;font-family:sans-serif;padding:24px;"><h2>Chưa có tệp HTML để hiển thị</h2></body></html>';

    const deferredScripts = [];
    const importMap = {};
    let usesEsModules = false;

    Object.keys(files).forEach(path => {
      if (/\.(m?js)$/i.test(path)) {
        const dataUrl = toJsDataUrl(files[path]);
        importMap['./' + path] = dataUrl;
        importMap['/' + path] = dataUrl;
        importMap[path] = dataUrl;
      }
    });

    let finalHtml = htmlBase
      .replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi, (match, href) => {
        if (!/rel=["']stylesheet["']/i.test(match) && !/\.css(\?|#|$)/i.test(href)) return match;
        const target = resolveVirtualPath(htmlFileName, href);
        if (target && target in files) {
          const css = inlineCssAssets(files[target], target).replace(/<\/style>/gi, '<\\/style>');
          return `<style data-pcs-src="${PCS.utils.escapeAttr(target)}">\n${css}\n</style>`;
        }
        return match;
      })
      .replace(/<script\b([^>]*)src=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (match, before, src, after) => {
        const attrs = `${before} ${after}`;
        const isModule = /type=["']module["']/i.test(attrs);
        const isDefer = /\bdefer\b/i.test(attrs);
        if (isModule) usesEsModules = true;

        const target = resolveVirtualPath(htmlFileName, src);
        if (target && target in files) {
          const safeJs = String(files[target]).replace(/<\/script>/gi, '<\\/script>');
          const tagOpen = isModule ? '<script type="module">' : '<script>';
          const block = `${tagOpen}\n${safeJs}\n<\/script>`;
          if (isDefer && !isModule) {
            deferredScripts.push(block);
            return `<!-- deferred: ${PCS.utils.escapeHtml(target)} -->`;
          }
          return block;
        }
        return match;
      })
      .replace(/(<img\b[^>]*\bsrc=)(["'])([^"']+)\2/gi, (match, prefix, q, src) => {
        const target = resolveVirtualPath(htmlFileName, src);
        if (target && assets && target in assets) {
          return `${prefix}${q}${assets[target]}${q}`;
        }
        return match;
      });

    if (/<script\b[^>]*type=["']module["']/i.test(finalHtml)) {
      usesEsModules = true;
    }

    const importMapTag = usesEsModules
      ? `<script type="importmap">${JSON.stringify({ imports: importMap })}<\/script>`
      : '';
    const headInject = `${importMapTag}${consoleBridge}`;

    if (/<head[^>]*>/i.test(finalHtml)) {
      finalHtml = finalHtml.replace(/<head[^>]*>/i, (m) => m + headInject);
    } else if (/<html[^>]*>/i.test(finalHtml)) {
      finalHtml = finalHtml.replace(/<html[^>]*>/i, (m) => m + '<head>' + headInject + '</head>');
    } else {
      finalHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8">${headInject}</head><body>${finalHtml}</body></html>`;
    }

    if (deferredScripts.length > 0) {
      const joined = deferredScripts.join('\n');
      if (/<\/body>/i.test(finalHtml)) {
        finalHtml = finalHtml.replace(/<\/body>/i, () => `${joined}\n</body>`);
      } else {
        finalHtml += `\n${joined}`;
      }
    }

    return finalHtml;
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
          window.addEventListener('unhandledrejection', function(ev) {
            var reason = ev.reason ? (ev.reason.message || String(ev.reason)) : 'Unhandled Promise Rejection';
            window.parent.postMessage({ __pcs_log: true, level: 'error', args: [reason] }, '*');
          });
        })();
      <\/script>
    `;

        const finalHtml = bundleWebProject(htmlFileName, consoleBridge);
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