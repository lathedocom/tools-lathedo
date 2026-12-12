/**
 * RenderEngine – Panel-Centric Two-Pass SVG Renderer + Pop-Out Clipping Engine (Rect, Polygon, Circle/Ellipse/Oval) + Pro Tools:
 *   - Panel Knife live cut line (horizontal, vertical, diagonal + Shift 45° snap)
 *   - Eyedropper pixel sampler with floating color loupe & clean canvas disposal
 *   - SVG Image Color Grading filters (Manga B&W, Sepia, High Contrast, Brightness/Contrast/Saturate) + Outline
 *   - Connected Bubbles seamless two-pass union rendering + 2-point Bézier tail handle
 *   - On-demand <clipPath> generation & split scene/overlay layers for smooth 60fps interaction
 */
class RenderEngine {
  static POP_MODES = [
    'pop-top', 'pop-bottom', 'pop-left', 'pop-right',
    'pop-top-left', 'pop-top-right', 'pop-bottom-left', 'pop-bottom-right'
  ];

  constructor(app) {
    this.app = app;
    this.svg = document.getElementById('comic-svg');
    this.viewport = document.getElementById('canvas-viewport');
    this.stage = document.getElementById('canvas-stage');
    this.inlineEditor = document.getElementById('inline-text-editor');
    this.modeBanner = document.getElementById('canvas-mode-banner');
    this.loupeEl = document.getElementById('eyedropper-loupe');

    this.zoom = 0.72;
    this.panX = 60;
    this.panY = 24;
    this.snapToGrid = true;
    this.snapToObjects = true;
    this.panMode = false;
    this.knifeMode = false;
    this.eyedropperMode = false;
    this.tailPointTargetId = null;
    this._eyedropperCallback = null;
    this._eyedropperCanvas = null;
    this._eyedropperCtx = null;

    this.gridSize = 10;
    this.editingPolygonId = null;

    this.dragState = null;
    this.guides = [];
    this._hadGuides = false;
    this._snapTargets = null;
    this._rafId = null;
    this._pendingMove = null;
    this._lastTouchTime = 0;

    this._bindEvents();
  }

  escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  _isEllipsePanel(obj) {
    return !!(
      obj &&
      obj.type === 'panel' &&
      ['circle', 'ellipse', 'oval'].includes(obj.shape) &&
      !(obj.points && obj.points.length >= 3)
    );
  }

  _isTouchDevice() {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
           ('ontouchstart' in window) ||
           window.innerWidth <= 768;
  }

  _getInvZoom() {
    return Math.min(4, Math.max(0.5, 1 / Math.max(0.15, this.zoom)));
  }

  _getObjTransform(obj) {
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;
    const rot = obj.rotation ? `rotate(${obj.rotation} ${cx} ${cy})` : '';
    return `${rot} translate(${obj.x} ${obj.y})`.trim();
  }

  _measureTextWidth(text, fontSize = 15, fontFamily = 'sans-serif', fontWeight = '600', fontStyle = 'normal') {
    if (!text) return 0;
    if (!this._measureCtx) {
      const c = document.createElement('canvas');
      this._measureCtx = c.getContext('2d');
    }
    if (this._measureCtx) {
      this._measureCtx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
      return this._measureCtx.measureText(text).width;
    }
    return text.length * fontSize * 0.56;
  }

  /**
   * Phân tích chuỗi Inline Rich Text:
   *   ***đậm nghiêng*** | **đậm** | *nghiêng* | [#ef4444:chữ màu]
   */
  parseRichTextSegments(rawLine) {
    const str = String(rawLine || '');
    const regex = /\*\*\*([\s\S]+?)\*\*\*|\*\*([\s\S]+?)\*\*|\*([^\*\n]+?)\*|\[(#[0-9a-fA-F]{3,6}):([^\]]+)\]/g;
    const segments = [];
    let lastIdx = 0;
    let match;

    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIdx) {
        segments.push({ text: str.slice(lastIdx, match.index), bold: false, italic: false, color: null });
      }
      if (match[1] !== undefined) {
        segments.push({ text: match[1], bold: true, italic: true, color: null });
      } else if (match[2] !== undefined) {
        segments.push({ text: match[2], bold: true, italic: false, color: null });
      } else if (match[3] !== undefined) {
        segments.push({ text: match[3], bold: false, italic: true, color: null });
      } else if (match[4] !== undefined) {
        segments.push({ text: match[5], bold: false, italic: false, color: match[4] });
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < str.length) {
      segments.push({ text: str.slice(lastIdx), bold: false, italic: false, color: null });
    }
    return segments.length ? segments : [{ text: '', bold: false, italic: false, color: null }];
  }

  wrapRichTextLines(text, maxWidth, fontSize = 15, fontFamily = 'sans-serif', baseWeight = '600', baseStyle = 'normal') {
    const paragraphs = String(text || '').split('\n');
    const lines = [];

    for (const para of paragraphs) {
      const segs = this.parseRichTextSegments(para);
      const tokens = [];
      segs.forEach(seg => {
        const parts = seg.text.split(/(\s+)/).filter(p => p.length > 0);
        parts.forEach(part => {
          tokens.push({ text: part, bold: seg.bold, italic: seg.italic, color: seg.color, isSpace: /^\s+$/.test(part) });
        });
      });

      if (!tokens.length) {
        lines.push([]);
        continue;
      }

      let curLine = [];
      let curWidth = 0;

      for (const tk of tokens) {
        if (tk.isSpace && !curLine.length) continue;
        const w = this._measureTextWidth(
          tk.text,
          fontSize,
          fontFamily,
          tk.bold ? '800' : baseWeight,
          tk.italic ? 'italic' : baseStyle
        );

        if (curLine.length && !tk.isSpace && curWidth + w > maxWidth) {
          while (curLine.length && curLine[curLine.length - 1].isSpace) curLine.pop();
          lines.push(curLine);
          curLine = [tk];
          curWidth = w;
        } else {
          curLine.push(tk);
          curWidth += w;
        }
      }
      while (curLine.length && curLine[curLine.length - 1].isSpace) curLine.pop();
      lines.push(curLine);
    }
    return lines;
  }

  _buildRichTspansMarkup(lines, textX, startY, lh, baseWeight = '600', baseStyle = 'normal') {
    return lines.map((tokens, i) => {
      const y = (startY + i * lh).toFixed(1);
      if (!tokens || !tokens.length) {
        return `<tspan x="${textX}" y="${y}">&#160;</tspan>`;
      }
      // Gộp các token liền kề cùng style để tối ưu DOM SVG
      const merged = [];
      tokens.forEach(tk => {
        const prev = merged[merged.length - 1];
        if (prev && prev.bold === tk.bold && prev.italic === tk.italic && prev.color === tk.color) {
          prev.text += tk.text;
        } else {
          merged.push({ text: tk.text, bold: tk.bold, italic: tk.italic, color: tk.color });
        }
      });

      const inner = merged.map(run => {
        const escaped = this.escapeXml(run.text);
        const attrs = [];
        if (run.bold && String(baseWeight) !== '800' && String(baseWeight) !== '900') attrs.push('font-weight="800"');
        if (run.italic && baseStyle !== 'italic') attrs.push('font-style="italic"');
        if (run.color) attrs.push(`fill="${this.escapeXml(run.color)}"`);
        return attrs.length ? `<tspan ${attrs.join(' ')}>${escaped}</tspan>` : escaped;
      }).join('');

      return `<tspan x="${textX}" y="${y}">${inner}</tspan>`;
    }).join('');
  }

  /**
   * Tự động tính lại chiều rộng/cao bong bóng vừa khít nội dung chữ,
   * giữ nguyên tâm bong bóng và giữ nguyên vị trí đầu đuôi chỉ vào nhân vật.
   */
  autoFitBubble(obj) {
    if (!obj || obj.type !== 'bubble') return false;
    const fontSize = obj.fontSize || 15;
    const fontFamily = obj.fontFamily || '"Be Vietnam Pro", Arial, sans-serif';
    const fontWeight = obj.fontWeight || '600';
    const lh = fontSize * (obj.lineHeight || 1.35);
    const pad = obj.padding || 14;
    const style = obj.bubbleStyle || 'oval';

    let shapeFactorX = 1.06;
    let shapeFactorY = 1.08;
    if (['oval', 'compact', 'gentle', 'whisper', 'secret'].includes(style)) {
      shapeFactorX = 1.28;
      shapeFactorY = 1.28;
    } else if (['shout', 'angry', 'surprise', 'shock', 'distorted', 'thought-cloud', 'crying'].includes(style)) {
      shapeFactorX = 1.42;
      shapeFactorY = 1.40;
    }

    const parentPanel = obj.panelId ? this.app.projectManager.getObjectById(obj.panelId) : null;
    const maxBubbleW = parentPanel ? Math.max(140, Math.min(340, parentPanel.w - 20)) : 320;
    const plainLines = String(obj.text || '').split('\n').map(l =>
      this.parseRichTextSegments(l).map(s => s.text).join('')
    );
    const maxSingleLineW = Math.max(
      40,
      ...plainLines.map(l => this._measureTextWidth(l, fontSize, fontFamily, fontWeight, 'normal'))
    );

    const maxInnerW = Math.max(72, (maxBubbleW - pad * 2) / shapeFactorX);
    const idealInnerW = Math.min(maxInnerW, Math.max(84, Math.min(maxSingleLineW + 8, 220)));

    const wrapped = this.wrapRichTextLines(obj.text, idealInnerW, fontSize, fontFamily, fontWeight, 'normal');
    let actualMaxW = 0;
    wrapped.forEach(tokens => {
      const lineW = tokens.reduce((sum, tk) =>
        sum + this._measureTextWidth(tk.text, fontSize, fontFamily, tk.bold ? '800' : fontWeight, tk.italic ? 'italic' : 'normal')
      , 0);
      if (lineW > actualMaxW) actualMaxW = lineW;
    });

    const totalH = Math.max(1, wrapped.length) * lh;
    const newW = Math.round(Math.max(88, actualMaxW * shapeFactorX + pad * 2));
    const newH = Math.round(Math.max(54, totalH * shapeFactorY + pad * 2));

    const oldX = obj.x, oldY = obj.y;
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;
    obj.w = newW;
    obj.h = newH;
    obj.x = Math.round(cx - newW / 2);
    obj.y = Math.round(cy - newH / 2);

    // Giữ đầu đuôi và điểm cong đứng yên theo tọa độ trang
    const shiftX = oldX - obj.x;
    const shiftY = oldY - obj.y;
    if (obj.hasTail) {
      if (typeof obj.tailX === 'number') obj.tailX = Math.round(obj.tailX + shiftX);
      if (typeof obj.tailY === 'number') obj.tailY = Math.round(obj.tailY + shiftY);
      if (typeof obj.tailCtrlX === 'number') obj.tailCtrlX = Math.round(obj.tailCtrlX + shiftX);
      if (typeof obj.tailCtrlY === 'number') obj.tailCtrlY = Math.round(obj.tailCtrlY + shiftY);
      obj.tailBaseX = Math.round(newW * 0.42);
    }
    return true;
  }

  panelShapePath(obj, useGlobal = false, extraAttrs = '') {
    const ox = useGlobal ? obj.x : 0;
    const oy = useGlobal ? obj.y : 0;
    if (obj.points && obj.points.length >= 3) {
      const pts = obj.points.map(([px, py]) =>
        `${(ox + px * obj.w).toFixed(1)},${(oy + py * obj.h).toFixed(1)}`
      ).join(' ');
      return `<polygon points="${pts}"${extraAttrs} />`;
    }
    if (this._isEllipsePanel(obj)) {
      const rx = (obj.w / 2).toFixed(2);
      const ry = (obj.h / 2).toFixed(2);
      const cx = (ox + obj.w / 2).toFixed(2);
      const cy = (oy + obj.h / 2).toFixed(2);
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${extraAttrs} />`;
    }
    const r = obj.cornerRadius || 0;
    return `<rect x="${ox}" y="${oy}" width="${obj.w}" height="${obj.h}" rx="${r}" ry="${r}"${extraAttrs} />`;
  }

  panelExtendedClipPath(panel, mode, extraAttrs = '') {
    const pad = 2200;
    const openTop = mode.includes('top');
    const openBottom = mode.includes('bottom');
    const openLeft = mode.includes('left');
    const openRight = mode.includes('right');

    if (panel.points && panel.points.length >= 3) {
      const pts = panel.points.map(([px, py]) => {
        let gx = panel.x + px * panel.w;
        let gy = panel.y + py * panel.h;
        if (openTop && py <= 0.35) gy -= pad;
        if (openBottom && py >= 0.65) gy += pad;
        if (openLeft && px <= 0.35) gx -= pad;
        if (openRight && px >= 0.65) gx += pad;
        return `${gx.toFixed(1)},${gy.toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pts}"${extraAttrs} />`;
    }

    if (this._isEllipsePanel(panel)) {
      const x = panel.x, y = panel.y, w = panel.w, h = panel.h;
      const rx = w / 2, ry = h / 2, cx = x + rx, cy = y + ry;
      let d = '';
      if (openTop && openLeft) {
        d = `M ${x + w} ${cy} A ${rx} ${ry} 0 0 1 ${cx} ${y + h} L ${x - pad} ${y + h} L ${x - pad} ${y - pad} L ${x + w} ${y - pad} Z`;
      } else if (openTop && openRight) {
        d = `M ${cx} ${y + h} A ${rx} ${ry} 0 0 1 ${x} ${cy} L ${x} ${y - pad} L ${x + w + pad} ${y - pad} L ${x + w + pad} ${y + h} Z`;
      } else if (openBottom && openLeft) {
        d = `M ${cx} ${y} A ${rx} ${ry} 0 0 1 ${x + w} ${cy} L ${x + w} ${y + h + pad} L ${x - pad} ${y + h + pad} L ${x - pad} ${y} Z`;
      } else if (openBottom && openRight) {
        d = `M ${x} ${cy} A ${rx} ${ry} 0 0 1 ${cx} ${y} L ${x + w + pad} ${y} L ${x + w + pad} ${y + h + pad} L ${x} ${y + h + pad} Z`;
      } else if (openTop) {
        d = `M ${x + w} ${cy} A ${rx} ${ry} 0 0 1 ${x} ${cy} L ${x} ${y - pad} L ${x + w} ${y - pad} Z`;
      } else if (openBottom) {
        d = `M ${x} ${cy} A ${rx} ${ry} 0 0 1 ${x + w} ${cy} L ${x + w} ${y + h + pad} L ${x} ${y + h + pad} Z`;
      } else if (openLeft) {
        d = `M ${cx} ${y} A ${rx} ${ry} 0 0 1 ${cx} ${y + h} L ${x - pad} ${y + h} L ${x - pad} ${y} Z`;
      } else if (openRight) {
        d = `M ${cx} ${y + h} A ${rx} ${ry} 0 0 1 ${cx} ${y} L ${x + w + pad} ${y} L ${x + w + pad} ${y + h} Z`;
      }
      return d ? `<path d="${d}"${extraAttrs} />` : this.panelShapePath(panel, true, extraAttrs);
    }

    let x = panel.x, y = panel.y, w = panel.w, h = panel.h;
    if (openTop) { y -= pad; h += pad; }
    if (openBottom) { h += pad; }
    if (openLeft) { x -= pad; w += pad; }
    if (openRight) { w += pad; }
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${panel.cornerRadius || 0}" ry="${panel.cornerRadius || 0}"${extraAttrs} />`;
  }

  // ============================================================================
  // SVG IMAGE COLOR GRADING + CHARACTER OUTLINE FILTER
  // ============================================================================
  _hasImageEffects(obj) {
    const preset = obj.filterPreset && obj.filterPreset !== 'none';
    const b = obj.brightness !== undefined && obj.brightness !== 100;
    const c = obj.contrast !== undefined && obj.contrast !== 100;
    const s = obj.saturate !== undefined && obj.saturate !== 100;
    const ow = (parseFloat(obj.outlineWidth) || 0) > 0;
    return !!(preset || b || c || s || ow);
  }

  _buildImageFilterDef(obj, idPrefix = '', quality = 'preview') {
    if (!this._hasImageEffects(obj)) return '';
    const ow = parseFloat(obj.outlineWidth) || 0;
    const oc = obj.outlineColor || '#ffffff';
    const preset = obj.filterPreset || 'none';

    let b = (obj.brightness !== undefined ? obj.brightness : 100) / 100;
    let c = (obj.contrast !== undefined ? obj.contrast : 100) / 100;
    let s = (obj.saturate !== undefined ? obj.saturate : 100) / 100;
    let extraMatrix = null;

    if (preset === 'manga-bw') {
      s = 0;
      c *= 1.38;
      b *= 1.06;
    } else if (preset === 'sepia') {
      extraMatrix = '0.393 0.769 0.189 0 0  0.349 0.686 0.168 0 0  0.272 0.534 0.131 0 0  0 0 0 1 0';
    } else if (preset === 'high-contrast') {
      c *= 1.45;
      s *= 1.18;
    } else if (preset === 'warm-sunset') {
      extraMatrix = '1.14 0.04 0 0 0.02  0 1.02 0 0 0.01  0 0 0.84 0 0  0 0 0 1 0';
    } else if (preset === 'cool-night') {
      extraMatrix = '0.84 0 0 0 0  0 0.94 0.04 0 0  0.04 0.06 1.18 0 0.02  0 0 0 1 0';
    } else if (preset === 'dreamy') {
      b *= 1.1;
      c *= 0.88;
      s *= 0.82;
    }

    let primitives = '';
    let curIn = 'SourceGraphic';

    if (Math.abs(s - 1) > 0.005) {
      primitives += `<feColorMatrix in="${curIn}" type="saturate" values="${s.toFixed(3)}" result="SAT"/>`;
      curIn = 'SAT';
    }
    if (extraMatrix) {
      primitives += `<feColorMatrix in="${curIn}" type="matrix" values="${extraMatrix}" result="TONE"/>`;
      curIn = 'TONE';
    }
    if (Math.abs(b - 1) > 0.005 || Math.abs(c - 1) > 0.005) {
      const slope = (b * c).toFixed(4);
      const intercept = (0.5 * (1 - c)).toFixed(4);
      primitives +=
        `<feComponentTransfer in="${curIn}" result="BC">` +
        `<feFuncR type="linear" slope="${slope}" intercept="${intercept}"/>` +
        `<feFuncG type="linear" slope="${slope}" intercept="${intercept}"/>` +
        `<feFuncB type="linear" slope="${slope}" intercept="${intercept}"/>` +
        `</feComponentTransfer>`;
      curIn = 'BC';
    }

    if (ow > 0) {
      if (quality === 'full') {
        primitives +=
          `<feMorphology in="SourceAlpha" result="DILATED" operator="dilate" radius="${ow}"/>` +
          `<feFlood flood-color="${oc}" flood-opacity="1" result="FLOOD"/>` +
          `<feComposite in="FLOOD" in2="DILATED" operator="in" result="OUTLINE"/>` +
          `<feMerge><feMergeNode in="OUTLINE"/><feMergeNode in="${curIn}"/></feMerge>`;
      } else {
        // Viền 8 hướng O(1) nhẹ GPU khi chỉnh sửa trực tiếp trên canvas (nhanh gấp nhiều lần feMorphology)
        const d = Number((ow * 0.707).toFixed(2));
        const r = Number(ow.toFixed(2));
        primitives +=
          `<feOffset in="SourceAlpha" dx="${r}" dy="0" result="O1"/>` +
          `<feOffset in="SourceAlpha" dx="${-r}" dy="0" result="O2"/>` +
          `<feOffset in="SourceAlpha" dx="0" dy="${r}" result="O3"/>` +
          `<feOffset in="SourceAlpha" dx="0" dy="${-r}" result="O4"/>` +
          `<feOffset in="SourceAlpha" dx="${d}" dy="${d}" result="O5"/>` +
          `<feOffset in="SourceAlpha" dx="${-d}" dy="${d}" result="O6"/>` +
          `<feOffset in="SourceAlpha" dx="${d}" dy="${-d}" result="O7"/>` +
          `<feOffset in="SourceAlpha" dx="${-d}" dy="${-d}" result="O8"/>` +
          `<feMerge result="RING">` +
            `<feMergeNode in="O1"/><feMergeNode in="O2"/><feMergeNode in="O3"/><feMergeNode in="O4"/>` +
            `<feMergeNode in="O5"/><feMergeNode in="O6"/><feMergeNode in="O7"/><feMergeNode in="O8"/>` +
          `</feMerge>` +
          `<feFlood flood-color="${oc}" flood-opacity="1" result="FLOOD"/>` +
          `<feComposite in="FLOOD" in2="RING" operator="in" result="OUTLINE"/>` +
          `<feMerge><feMergeNode in="OUTLINE"/><feMergeNode in="${curIn}"/></feMerge>`;
      }
    }

    return (
      `<filter id="${idPrefix}imgfilter_${obj.id}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">` +
      `${primitives}</filter>`
    );
  }

  _buildBubbleTextMarkup(obj) {
    const pad = obj.padding || 14;
    const fontSize = obj.fontSize || 15;
    const fontFamily = obj.fontFamily || 'sans-serif';
    const fontWeight = obj.fontWeight || '600';
    const lines = this.wrapRichTextLines(obj.text, Math.max(40, obj.w - pad * 2), fontSize, fontFamily, fontWeight, 'normal');
    const lh = fontSize * (obj.lineHeight || 1.35);
    const totalH = lines.length * lh;
    const startY = (obj.h - totalH) / 2 + fontSize * 0.82;
    const anchor = obj.textAlign === 'left' ? 'start' : (obj.textAlign === 'right' ? 'end' : 'middle');
    const textX = obj.textAlign === 'left' ? pad : (obj.textAlign === 'right' ? obj.w - pad : obj.w / 2);

    const tspans = this._buildRichTspansMarkup(lines, textX, startY, lh, fontWeight, 'normal');
    return `<text font-family="${this.escapeXml(fontFamily)}" font-size="${fontSize}" font-weight="${fontWeight}" fill="${obj.textColor}" text-anchor="${anchor}">${tspans}</text>`;
  }

  _buildBubbleInnerMarkup(obj) {
    const { bodyMarkup, tailMarkup } = this.app.bubbleManager.buildBubbleSvgParts(obj, 'full');
    return `${tailMarkup}${bodyMarkup}${this._buildBubbleTextMarkup(obj)}`;
  }

  /**
   * Renders a connected bubble chain seamlessly (Pass 1 outer strokes + bridges, Pass 2 inner fills, Pass 3 interactive text).
   */
  _renderBubbleChainSvg(chainBubbles) {
    if (!chainBubbles.length) return '';
    const ref = chainBubbles[0];
    const chainId = ref.bubbleChainId;
    const dash = ref.borderStyle === 'dashed' ? 'stroke-dasharray="7 5"' :
                 ref.borderStyle === 'dotted' ? 'stroke-dasharray="2 4"' : '';
    const bw = (ref.borderWidth ?? 2.5) * 2;
    const strokeAttrs = `fill="none" stroke="${ref.borderColor || '#111111'}" stroke-width="${bw}" stroke-linejoin="round" ${dash}`;
    const fillAttrs = `fill="${ref.fill || '#ffffff'}" stroke="none"`;

    let pass1 = '';
    let pass2 = '';
    let pass3 = '';

    for (let i = 0; i < chainBubbles.length - 1; i++) {
      const b1 = chainBubbles[i];
      const b2 = chainBubbles[i + 1];
      pass1 += this.app.bubbleManager.buildConnectionBridge(b1, b2, strokeAttrs);
      pass2 += this.app.bubbleManager.buildConnectionBridge(b1, b2, fillAttrs);
    }

    chainBubbles.forEach(b => {
      const tf = this._getObjTransform(b);
      const op = b.opacity !== undefined ? b.opacity : 1;
      const stParts = this.app.bubbleManager.buildBubbleSvgParts(b, 'stroke-only');
      const flParts = this.app.bubbleManager.buildBubbleSvgParts(b, 'fill-only');
      pass1 += `<g opacity="${op}" transform="${tf}" pointer-events="none">${stParts.tailMarkup}${stParts.bodyMarkup}</g>`;
      pass2 += `<g opacity="${op}" transform="${tf}" pointer-events="none">${flParts.tailMarkup}${flParts.bodyMarkup}</g>`;
      const hitShape = this.app.bubbleManager._buildBodyOnly(b, 'fill="transparent" stroke="none"');
      pass3 += `<g data-id="${b.id}" data-obj-group="${b.id}" data-chain-member="${chainId}" opacity="${op}" transform="${tf}">${hitShape}${this._buildBubbleTextMarkup(b)}</g>`;
    });

    return `<g data-bubble-chain="${chainId}">${pass1}${pass2}${pass3}</g>`;
  }

  _renderObjectListWithChains(objs, quality = 'preview', idPrefix = '') {
    const renderedChains = new Set();
    let out = '';
    for (const o of objs) {
      if (o.type === 'bubble' && o.bubbleChainId) {
        if (renderedChains.has(o.bubbleChainId)) continue;
        const members = objs.filter(m => m.type === 'bubble' && m.bubbleChainId === o.bubbleChainId && m.visible !== false);
        if (members.length >= 2) {
          renderedChains.add(o.bubbleChainId);
          out += this._renderBubbleChainSvg(members);
          continue;
        }
      }
      out += this._renderChildObjectSvg(o, quality, idPrefix);
    }
    return out;
  }

  _renderChildObjectSvg(obj, quality = 'preview', idPrefix = '') {
    if (obj.visible === false) return '';
    const transform = this._getObjTransform(obj);
    const op = obj.opacity !== undefined ? obj.opacity : 1;

    if (obj.type === 'image') {
      const asset = this.app.assetManager.getById(obj.assetId);
      const href = asset ? this.app.assetManager.getDisplayUrl(asset, quality) : '';
      const flipScale = `translate(${obj.flipH ? obj.w : 0} ${obj.flipV ? obj.h : 0}) scale(${obj.flipH ? -1 : 1} ${obj.flipV ? -1 : 1})`;
      const useFilter = quality !== 'thumb' && href && this._hasImageEffects(obj);
      const filterAttr = useFilter ? ` filter="url(#${idPrefix}imgfilter_${obj.id})"` : '';
      const hasCrop = (obj.cropTop || 0) > 0 || (obj.cropBottom || 0) > 0 || (obj.cropLeft || 0) > 0 || (obj.cropRight || 0) > 0;
      const cropAttr = hasCrop ? ` clip-path="url(#${idPrefix}imgcrop_${obj.id})"` : '';
      const imgContent = href
        ? `<g data-img-wrap="${obj.id}"${filterAttr}><image data-img-el="${obj.id}" data-asset-href="${obj.assetId}" href="${href}" x="0" y="0" width="${obj.w}" height="${obj.h}" preserveAspectRatio="none" decoding="async" transform="${flipScale}"${cropAttr}/></g>`
        : `<rect x="0" y="0" width="${obj.w}" height="${obj.h}" fill="#334155" stroke="#ef4444" stroke-dasharray="6 4"/><text x="${obj.w / 2}" y="${obj.h / 2}" text-anchor="middle" fill="#fff" font-size="13">Thiếu ảnh</text>`;
      return `<g data-id="${obj.id}" data-obj-group="${obj.id}" opacity="${op}" transform="${transform}">${imgContent}</g>`;
    }

    if (obj.type === 'bubble') {
      return `<g data-id="${obj.id}" data-obj-group="${obj.id}" opacity="${op}" transform="${transform}">${this._buildBubbleInnerMarkup(obj)}</g>`;
    }

    if (obj.type === 'text') {
      const pad = obj.padding !== undefined ? obj.padding : 10;
      const bgRect = obj.hasBg
        ? `<rect x="0" y="0" width="${obj.w}" height="${obj.h}" rx="${obj.cornerRadius || 0}" fill="${obj.bgColor || '#ffffff'}" fill-opacity="${obj.bgOpacity ?? 1}" stroke="${obj.borderWidth > 0 ? (obj.borderColor || '#111111') : 'none'}" stroke-width="${obj.borderWidth || 0}"/>`
        : `<rect x="0" y="0" width="${obj.w}" height="${obj.h}" fill="transparent"/>`;
     const fontSize = obj.fontSize || 18;
      const fontFamily = obj.fontFamily || 'sans-serif';
      const fontWeight = obj.fontWeight || '600';
      const fontStyle = obj.fontStyle === 'italic' ? 'italic' : 'normal';
      const lines = this.wrapRichTextLines(obj.text, Math.max(40, obj.w - pad * 2), fontSize, fontFamily, fontWeight, fontStyle);
      const lh = fontSize * (obj.lineHeight || 1.35);
      const totalH = lines.length * lh;
      const startY = (obj.h - totalH) / 2 + fontSize * 0.82;
      const anchor = obj.textAlign === 'left' ? 'start' : (obj.textAlign === 'right' ? 'end' : 'middle');
      const textX = obj.textAlign === 'left' ? pad : (obj.textAlign === 'right' ? obj.w - pad : obj.w / 2);
      const tspans = this._buildRichTspansMarkup(lines, textX, startY, lh, fontWeight, fontStyle);
      const fStyle = fontStyle === 'italic' ? ' font-style="italic"' : '';
      return (
        `<g data-id="${obj.id}" data-obj-group="${obj.id}" opacity="${op}" transform="${transform}">` +
        `${bgRect}` +
        `<text font-family="${this.escapeXml(obj.fontFamily || 'sans-serif')}" font-size="${obj.fontSize || 18}" font-weight="${obj.fontWeight || '600'}"${fStyle} fill="${obj.textColor || '#111111'}" text-anchor="${anchor}">${tspans}</text>` +
        `</g>`
      );
    }

    if (obj.type === 'sfx') {
      const skew = obj.skew ? ` skewX(${obj.skew})` : '';
      const fillPaint = obj.useGradient ? `url(#${idPrefix}grad_${obj.id})` : obj.color;
      let bgMarkup = '';
      if (obj.bgShape === 'burst') {
        const pts = [];
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12;
          const r = i % 2 === 0 ? 0.52 : 0.3;
          pts.push(`${(obj.w / 2 + Math.cos(a) * obj.w * r).toFixed(1)},${(obj.h / 2 + Math.sin(a) * obj.h * r).toFixed(1)}`);
        }
        bgMarkup = `<polygon points="${pts.join(' ')}" fill="${obj.bgColor || '#fff176'}" stroke="#111" stroke-width="2"/>`;
      }
      const shadowTag = obj.shadow
        ? `<text x="${obj.w / 2 + 5}" y="${obj.h * 0.68 + 5}" text-anchor="middle" font-family="${this.escapeXml(obj.fontFamily)}" font-size="${obj.fontSize}" font-weight="900" letter-spacing="${obj.letterSpacing || 0}" fill="rgba(0,0,0,0.35)">${this.escapeXml(obj.text)}</text>`
        : '';
      const doubleOutline = obj.doubleOutlineWidth > 0
        ? `<text x="${obj.w / 2}" y="${obj.h * 0.68}" text-anchor="middle" font-family="${this.escapeXml(obj.fontFamily)}" font-size="${obj.fontSize}" font-weight="900" letter-spacing="${obj.letterSpacing || 0}" fill="none" stroke="${obj.doubleOutlineColor}" stroke-width="${obj.doubleOutlineWidth}" stroke-linejoin="round">${this.escapeXml(obj.text)}</text>`
        : '';
      const mainText =
        `<text x="${obj.w / 2}" y="${obj.h * 0.68}" text-anchor="middle" font-family="${this.escapeXml(obj.fontFamily)}" font-size="${obj.fontSize}" font-weight="900" letter-spacing="${obj.letterSpacing || 0}" fill="${fillPaint}" stroke="${obj.outlineColor}" stroke-width="${obj.outlineWidth}" paint-order="stroke fill" stroke-linejoin="round">${this.escapeXml(obj.text)}</text>`;

      return (
        `<g data-id="${obj.id}" data-obj-group="${obj.id}" opacity="${op}" transform="${transform}">` +
        `${bgMarkup}<g transform="translate(0 0)${skew}">${shadowTag}${doubleOutline}${mainText}</g></g>`
      );
    }

    if (obj.type === 'gfx') {
      const markup = this.app.graphicEffectManager.buildGfxSvgMarkup(obj, idPrefix);
      return `<g data-id="${obj.id}" data-obj-group="${obj.id}" opacity="${op}" transform="${transform}">${markup}</g>`;
    }

    return '';
  }

  _buildSelectionGroupInner(obj) {
    const lockStroke = obj.locked ? '#ef5350' : '#4f9cff';
    const inv = this._getInvZoom();
    const isTouch = this._isTouchDevice();
    const strokeW = (1.8 * inv).toFixed(2);
    const hitStrokeW = ((isTouch ? 24 : 14) * inv).toFixed(1);

    let inner = '';
    if (!obj.locked && obj.type !== 'panel') {
      // Với nhân vật/đạo cụ/thoại/chữ/hiệu ứng trên nhân vật: cho phép kéo bằng toàn bộ thân đối tượng
      // kể cả khi phần lớn nhân vật bị khung cắt che khuất. Với nền & tone nền: chỉ bắt viền để không chắn nhân vật phía trên.
      const isBackdropRole = obj.layerRole === 'background' || obj.layerRole === 'bg-effect';
      const fillAttr = isBackdropRole ? 'fill="none"' : 'fill="transparent" pointer-events="all"';
      inner += `<rect data-sel-hit="1" data-id="${obj.id}" x="0" y="0" width="${obj.w}" height="${obj.h}" ${fillAttr} stroke="transparent" stroke-width="${hitStrokeW}" style="cursor:move"/>`;
    }
    inner += `<rect data-sel-box="1" x="0" y="0" width="${obj.w}" height="${obj.h}" fill="none" stroke="${lockStroke}" stroke-width="${strokeW}" stroke-dasharray="${obj.locked ? '4 4' : 'none'}" pointer-events="none"/>`;

    if (!obj.locked && this.app.selectedIds.length === 1) {
      const visSize = isTouch ? 15 : 10;
      const half = visSize / 2;
      const hitR = isTouch ? 24 : 13;
      const rotStemDist = (isTouch ? 34 : 26) * inv;

      const screenW = obj.w * this.zoom;
      const screenH = obj.h * this.zoom;
      const showEdgeX = screenW >= (isTouch ? 86 : 56);
      const showEdgeY = screenH >= (isTouch ? 86 : 56);
      const handles = [
        ['nw', 0, 0, true], ['ne', obj.w, 0, true],
        ['se', obj.w, obj.h, true], ['sw', 0, obj.h, true],
        ['n', obj.w / 2, 0, showEdgeX], ['s', obj.w / 2, obj.h, showEdgeX],
        ['e', obj.w, obj.h / 2, showEdgeY], ['w', 0, obj.h / 2, showEdgeY]
      ];
      handles.forEach(([dir, hx, hy, visible]) => {
        const isCorner = dir.length === 2;
        const rHit = isCorner ? (isTouch ? 22 : 13) : (isTouch ? 18 : 11);
        const disp = visible ? '' : ' style="display:none"';
        inner += `<g data-zoom-fixed="1" data-hdir="${dir}" data-hx="${hx}" data-hy="${hy}" data-handle="${dir}" data-target="${obj.id}" transform="translate(${hx} ${hy}) scale(${inv.toFixed(3)})"${disp} cursor="${dir}-resize">` +
          `<circle cx="0" cy="0" r="${rHit}" fill="transparent"/>` +
          `<rect x="${-half}" y="${-half}" width="${visSize}" height="${visSize}" rx="3" fill="#ffffff" stroke="${isCorner ? '#f5c518' : '#4f9cff'}" stroke-width="2" pointer-events="none"/>` +
          `</g>`;
      });

      inner += `<line data-rot-stem="1" x1="${obj.w / 2}" y1="0" x2="${obj.w / 2}" y2="${(-rotStemDist).toFixed(1)}" stroke="#4f9cff" stroke-width="${(1.6 * inv).toFixed(2)}" pointer-events="none"/>`;
      inner += `<g data-zoom-fixed="1" data-hdir="rotate" data-hx="${obj.w / 2}" data-hy="${(-rotStemDist).toFixed(1)}" data-handle="rotate" data-target="${obj.id}" transform="translate(${obj.w / 2} ${(-rotStemDist).toFixed(1)}) scale(${inv.toFixed(3)})" style="cursor:grab">` +
        `<circle cx="0" cy="0" r="${hitR}" fill="transparent"/>` +
        `<circle cx="0" cy="0" r="${isTouch ? 8.5 : 6.5}" fill="#f5c518" stroke="#111" stroke-width="1.8" pointer-events="none"/>` +
        `</g>`;

      // 2-Point Bézier Tail Handles: Tip (Cyan) + Curve Control Midpoint (Purple)
      if (obj.type === 'bubble' && obj.hasTail) {
        const { bx, by, tx, ty, cx, cy } = this.app.bubbleManager.getTailControlPoint(obj);
        inner += `<path data-tail-guide="1" d="M ${bx.toFixed(1)} ${by.toFixed(1)} L ${cx.toFixed(1)} ${cy.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="#a855f7" stroke-width="${(1.2 * inv).toFixed(2)}" stroke-dasharray="4 3" opacity="0.8" pointer-events="none"/>`;
        inner += `<g data-zoom-fixed="1" data-hdir="tail-ctrl" data-hx="${cx.toFixed(1)}" data-hy="${cy.toFixed(1)}" data-handle="tail-ctrl" data-target="${obj.id}" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${inv.toFixed(3)})" style="cursor:move">` +
          `<circle cx="0" cy="0" r="${hitR}" fill="transparent"/>` +
          `<rect x="${-(isTouch ? 7.5 : 5.5)}" y="${-(isTouch ? 7.5 : 5.5)}" width="${isTouch ? 15 : 11}" height="${isTouch ? 15 : 11}" rx="2" transform="rotate(45)" fill="#a855f7" stroke="#ffffff" stroke-width="1.8" pointer-events="none"/>` +
          `</g>`;
        inner += `<g data-zoom-fixed="1" data-hdir="tail" data-hx="${tx.toFixed(1)}" data-hy="${ty.toFixed(1)}" data-handle="tail" data-target="${obj.id}" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${inv.toFixed(3)})" style="cursor:move">` +
          `<circle cx="0" cy="0" r="${hitR}" fill="transparent"/>` +
          `<circle cx="0" cy="0" r="${isTouch ? 9 : 7}" fill="#38bdf8" stroke="#111" stroke-width="2" pointer-events="none"/>` +
          `</g>`;
      }

      if (obj.type === 'panel' && this.editingPolygonId === obj.id && obj.points) {
        obj.points.forEach(([px, py], idx) => {
          const vx = (px * obj.w).toFixed(1);
          const vy = (py * obj.h).toFixed(1);
          inner += `<g data-zoom-fixed="1" data-hx="${vx}" data-hy="${vy}" data-handle="vertex" data-vertex="${idx}" data-target="${obj.id}" transform="translate(${vx} ${vy}) scale(${inv.toFixed(3)})" style="cursor:move">` +
            `<circle cx="0" cy="0" r="${hitR}" fill="transparent"/>` +
            `<circle cx="0" cy="0" r="${isTouch ? 9 : 7}" fill="#f5c518" stroke="#111" stroke-width="2" pointer-events="none"/>` +
            `</g>`;
        });
      }
    }
    return inner;
  }

  _buildOverlayMarkup(page) {
    const panels = page.objects.filter(o => o.type === 'panel');
    let overlay = '';
    if (this.app.activePanelId) {
      const ap = panels.find(p => p.id === this.app.activePanelId && p.visible !== false);
      if (ap) {
        const transform = this._getObjTransform(ap);
        const haloShape = this._isEllipsePanel(ap)
          ? `<ellipse cx="${(ap.w / 2).toFixed(1)}" cy="${(ap.h / 2).toFixed(1)}" rx="${(ap.w / 2 + 4).toFixed(1)}" ry="${(ap.h / 2 + 4).toFixed(1)}" fill="none" stroke="#f5c518" stroke-width="2" stroke-dasharray="6 4" opacity="0.85"/>`
          : `<rect x="-4" y="-4" width="${ap.w + 8}" height="${ap.h + 8}" rx="${(ap.cornerRadius || 0) + 3}" fill="none" stroke="#f5c518" stroke-width="2" stroke-dasharray="6 4" opacity="0.85"/>`;
        overlay += `<g data-active-halo="${ap.id}" transform="${transform}" pointer-events="none">` +
          haloShape +
          `<rect x="0" y="-22" width="90" height="18" rx="4" fill="#f5c518"/>` +
          `<text x="45" y="-9" text-anchor="middle" font-size="10.5" font-weight="800" fill="#111">${this.escapeXml(ap.name)}</text>` +
          `</g>`;
      }
    }

    overlay += `<g id="snap-guides-layer" pointer-events="none">${this._buildGuidesMarkup(page)}</g>`;
    overlay += `<g id="knife-preview-layer" pointer-events="none"></g>`;

    this.app.selectedIds.forEach(id => {
      const obj = page.objects.find(o => o.id === id);
      if (!obj) return;
      const transform = this._getObjTransform(obj);
      overlay += `<g data-sel-id="${obj.id}" transform="${transform}">${this._buildSelectionGroupInner(obj)}</g>`;
    });
    return overlay;
  }

  _buildPageParts(page, options = { showSelection: true, transparentBg: false, quality: 'preview', idPrefix: '' }) {
    const imgQuality = options.quality || 'preview';
    const idPrefix = options.idPrefix || '';
    const defs = [];
    const layers = [];

    const panels = page.objects.filter(o => o.type === 'panel');
    const panelIds = new Set(panels.map(p => p.id));

    // Chỉ sinh clipPath tràn viền cho những mode thực sự đang sử dụng trên từng khung
    const usedPopModesByPanel = new Map();
    page.objects.forEach(o => {
      if (o.type !== 'panel' && o.panelId && o.visible !== false && o.overflowMode && o.overflowMode !== 'clipped' && o.overflowMode !== 'break-all') {
        if (!usedPopModesByPanel.has(o.panelId)) usedPopModesByPanel.set(o.panelId, new Set());
        usedPopModesByPanel.get(o.panelId).add(o.overflowMode);
      }
    });

    panels.forEach(panel => {
      const cx = panel.x + panel.w / 2;
      const cy = panel.y + panel.h / 2;
      const tf = panel.rotation ? ` transform="rotate(${panel.rotation} ${cx} ${cy})"` : '';
      defs.push(`<clipPath id="${idPrefix}clip_${panel.id}">${this.panelShapePath(panel, true, tf)}</clipPath>`);
      const usedModes = usedPopModesByPanel.get(panel.id);
      if (usedModes) {
        usedModes.forEach(mode => {
          defs.push(`<clipPath id="${idPrefix}clip_${panel.id}_${mode}">${this.panelExtendedClipPath(panel, mode, tf)}</clipPath>`);
        });
      }
    });

    page.objects.forEach(obj => {
      if (obj.type === 'image') {
        const hasCrop = (obj.cropTop || 0) > 0 || (obj.cropBottom || 0) > 0 || (obj.cropLeft || 0) > 0 || (obj.cropRight || 0) > 0;
        if (hasCrop) {
          const ct = (obj.cropTop || 0) / 100 * obj.h;
          const cb = (obj.cropBottom || 0) / 100 * obj.h;
          const cl = (obj.cropLeft || 0) / 100 * obj.w;
          const cr = (obj.cropRight || 0) / 100 * obj.w;
          const cw = Math.max(1, obj.w - cl - cr);
          const ch = Math.max(1, obj.h - ct - cb);
          defs.push(`<clipPath id="${idPrefix}imgcrop_${obj.id}"><rect x="${cl}" y="${ct}" width="${cw}" height="${ch}"/></clipPath>`);
        }
        if (imgQuality !== 'thumb') {
          const fDef = this._buildImageFilterDef(obj, idPrefix, imgQuality);
          if (fDef) defs.push(fDef);
        }
      }
      if (obj.type === 'sfx' && obj.useGradient) {
        defs.push(
          `<linearGradient id="${idPrefix}grad_${obj.id}" x1="0%" y1="0%" x2="0%" y2="100%">` +
          `<stop offset="0%" stop-color="${obj.color}"/>` +
          `<stop offset="100%" stop-color="${obj.gradientEnd || '#ffffff'}"/>` +
          `</linearGradient>`
        );
      }
    });

    const proj = this.app.projectManager.project || {};

    if (!options.transparentBg) {
      layers.push(`<rect x="0" y="0" width="${page.width}" height="${page.height}" fill="${page.background || '#ffffff'}"/>`);
    }

    // Watermark cố định "lathedo" màu gradient kem vàng nghiêng 45 độ in chìm dưới các panel
    defs.push(
      `<linearGradient id="${idPrefix}lathedo_wm_grad" x1="0%" y1="0%" x2="100%" y2="100%">` +
      `<stop offset="0%" stop-color="#fff4c2"/>` +
      `<stop offset="50%" stop-color="#f5c518"/>` +
      `<stop offset="100%" stop-color="#f8df81"/>` +
      `</linearGradient>` +
      `<pattern id="${idPrefix}lathedo_wm_pattern" width="190" height="108" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">` +
      `<text x="12" y="40" font-family='"Be Vietnam Pro", Arial, sans-serif' font-size="21" font-weight="800" letter-spacing="3" fill="url(#${idPrefix}lathedo_wm_grad)" opacity="0.34">lathedo</text>` +
      `<text x="106" y="94" font-family='"Be Vietnam Pro", Arial, sans-serif' font-size="21" font-weight="800" letter-spacing="3" fill="url(#${idPrefix}lathedo_wm_grad)" opacity="0.34">lathedo</text>` +
      `</pattern>`
    );
    layers.push(`<rect x="0" y="0" width="${page.width}" height="${page.height}" fill="url(#${idPrefix}lathedo_wm_pattern)" pointer-events="none"/>`);

    // Stage 1: Panels (Fill -> Clipped Children -> Panel Border)
    const globalPopOuts = [];

    panels.forEach(panel => {
      if (panel.visible === false) return;
      const transform = this._getObjTransform(panel);
      const op = panel.opacity !== undefined ? panel.opacity : 1;
      const dash = panel.borderStyle === 'dashed' ? 'stroke-dasharray="10 6"' :
                   panel.borderStyle === 'dotted' ? 'stroke-dasharray="3 5"' : '';

      const makeShape = (fillVal, strokeVal, swVal) => {
        if (panel.points && panel.points.length >= 3) {
          const pts = panel.points.map(([px, py]) => `${(px * panel.w).toFixed(1)},${(py * panel.h).toFixed(1)}`).join(' ');
          return `<polygon points="${pts}" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${swVal}" ${dash}/>`;
        }
        if (this._isEllipsePanel(panel)) {
          const rx = (panel.w / 2).toFixed(2);
          const ry = (panel.h / 2).toFixed(2);
          return `<ellipse cx="${rx}" cy="${ry}" rx="${rx}" ry="${ry}" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${swVal}" ${dash}/>`;
        }
        return `<rect x="0" y="0" width="${panel.w}" height="${panel.h}" rx="${panel.cornerRadius || 0}" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${swVal}" ${dash}/>`;
      };

      layers.push(`<g data-id="${panel.id}" data-obj-group="${panel.id}" opacity="${op}" transform="${transform}">${makeShape(panel.fill || '#f8fafc', 'none', 0)}</g>`);

      const children = page.objects.filter(o => o.type !== 'panel' && o.panelId === panel.id && o.visible !== false);
      const clippedChildren = children.filter(c => !c.overflowMode || c.overflowMode === 'clipped');
      const popOutChildren = children.filter(c => c.overflowMode && c.overflowMode !== 'clipped');

      if (clippedChildren.length) {
        const clipAttr = panel.clipping !== false ? ` clip-path="url(#${idPrefix}clip_${panel.id})"` : '';
        layers.push(`<g${clipAttr}>${this._renderObjectListWithChains(clippedChildren, imgQuality, idPrefix)}</g>`);
      }

      if ((panel.borderWidth ?? 3) > 0) {
        layers.push(`<g data-panel-border="${panel.id}" opacity="${op}" transform="${transform}" pointer-events="none">${makeShape('none', panel.borderColor || '#111111', panel.borderWidth ?? 3)}</g>`);
      }

      popOutChildren.forEach(c => globalPopOuts.push({ panel, child: c }));
    });

    // Exclusion masks for pop-out children with overlayOtherPanels = false
    const builtMasks = new Set();
    globalPopOuts.forEach(({ panel, child }) => {
      if (child.overlayOtherPanels) return;
      if (builtMasks.has(panel.id)) return;
      builtMasks.add(panel.id);
      const otherCutouts = panels
        .filter(other => other.id !== panel.id && other.visible !== false)
        .map(other => {
          const ocx = other.x + other.w / 2;
          const ocy = other.y + other.h / 2;
          const otf = other.rotation ? ` transform="rotate(${other.rotation} ${ocx} ${ocy})"` : '';
          const bw = other.borderWidth ?? 3;
          const attrs = `${otf} fill="#000000" stroke="#000000" stroke-width="${bw}"`;
          return this.panelShapePath(other, true, attrs);
        })
        .join('');
      defs.push(
        `<mask id="${idPrefix}mask_no_other_${panel.id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${page.width}" height="${page.height}">` +
        `<rect x="0" y="0" width="${page.width}" height="${page.height}" fill="#ffffff"/>` +
        `${otherCutouts}</mask>`
      );
    });

    // Stage 2: Global Pop-Out Pass
    const renderedPopChains = new Set();
    globalPopOuts.forEach(({ panel, child }) => {
      if (child.type === 'bubble' && child.bubbleChainId) {
        if (renderedPopChains.has(child.bubbleChainId)) return;
        const chainEntries = globalPopOuts.filter(e => e.child.type === 'bubble' && e.child.bubbleChainId === child.bubbleChainId);
        if (chainEntries.length >= 2) {
          renderedPopChains.add(child.bubbleChainId);
          const maskAttr = child.overlayOtherPanels ? '' : ` mask="url(#${idPrefix}mask_no_other_${panel.id})"`;
          const chainSvg = this._renderBubbleChainSvg(chainEntries.map(e => e.child));
          if (child.overflowMode === 'break-all' || panel.clipping === false) {
            layers.push(maskAttr ? `<g${maskAttr}>${chainSvg}</g>` : chainSvg);
          } else {
            layers.push(`<g clip-path="url(#${idPrefix}clip_${panel.id}_${child.overflowMode})"${maskAttr}>${chainSvg}</g>`);
          }
          return;
        }
      }
      const maskAttr = child.overlayOtherPanels ? '' : ` mask="url(#${idPrefix}mask_no_other_${panel.id})"`;
      if (child.overflowMode === 'break-all' || panel.clipping === false) {
        layers.push(maskAttr
          ? `<g${maskAttr}>${this._renderChildObjectSvg(child, imgQuality, idPrefix)}</g>`
          : this._renderChildObjectSvg(child, imgQuality, idPrefix));
      } else {
        layers.push(`<g clip-path="url(#${idPrefix}clip_${panel.id}_${child.overflowMode})"${maskAttr}>${this._renderChildObjectSvg(child, imgQuality, idPrefix)}</g>`);
      }
    });

    // Stage 3: Free Page-Level Objects (Ngoài khung)
    const freeObjs = page.objects.filter(o => o.type !== 'panel' && (!o.panelId || !panelIds.has(o.panelId)));
    layers.push(this._renderObjectListWithChains(freeObjs, imgQuality, idPrefix));

    // Stage 4: Automatic Page Numbering
    const showPageNum = proj.showPageNumber !== false && proj.pageNumberPos !== 'hidden';
    if (showPageNum && imgQuality !== 'thumb') {
      const pagesArr = proj.pages || [];
      let pIdx = pagesArr.findIndex(p => p.id === page.id);
      if (pIdx === -1) pIdx = this.app.projectManager.currentPageIndex || 0;
      const startNum = parseInt(proj.pageNumberStart, 10);
      const displayNum = (Number.isNaN(startNum) ? 1 : startNum) + pIdx;
      const pos = proj.pageNumberPos || 'bottom-center';
      let nx = page.width / 2;
      let ny = page.height - 14;
      let anchor = 'middle';
      if (pos === 'bottom-right') { nx = page.width - 28; ny = page.height - 14; anchor = 'end'; }
      else if (pos === 'bottom-left') { nx = 28; ny = page.height - 14; anchor = 'start'; }
      else if (pos === 'top-right') { nx = page.width - 28; ny = 22; anchor = 'end'; }
      layers.push(
        `<g pointer-events="none">` +
        `<text x="${nx}" y="${ny}" text-anchor="${anchor}" font-family='"Be Vietnam Pro", Arial, sans-serif' font-size="13" font-weight="700" fill="#475569">${displayNum}</text>` +
        `</g>`
      );
    }

    const overlay = options.showSelection ? this._buildOverlayMarkup(page) : '';
    return {
      defs: defs.join(''),
      scene: layers.join(''),
      overlay
    };
  }

  buildPageSvgString(page, options = { showSelection: true, transparentBg: false, quality: 'preview', idPrefix: '' }) {
    const { defs, scene, overlay } = this._buildPageParts(page, options);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${page.width}" height="${page.height}" viewBox="0 0 ${page.width} ${page.height}"><defs>${defs}</defs>${scene}${overlay}</svg>`;
  }

  _buildGuidesMarkup(page) {
    return this.guides.map(g =>
      g.type === 'v'
        ? `<line x1="${g.pos}" y1="0" x2="${g.pos}" y2="${page.height}" stroke="#4f9cff" stroke-width="1.2" stroke-dasharray="5 4"/>`
        : `<line x1="0" y1="${g.pos}" x2="${page.width}" y2="${g.pos}" stroke="#4f9cff" stroke-width="1.2" stroke-dasharray="5 4"/>`
    ).join('');
  }

  _updateSelectionOverlayInPlace(obj) {
    const sel = this.svg.querySelector(`[data-sel-id="${obj.id}"]`);
    if (!sel) return;
    const inv = this._getInvZoom();
    const isTouch = this._isTouchDevice();
    const rotStemDist = (isTouch ? 34 : 26) * inv;

    sel.setAttribute('transform', this._getObjTransform(obj));

    const box = sel.querySelector('[data-sel-box]');
    if (box) {
      box.setAttribute('width', obj.w);
      box.setAttribute('height', obj.h);
      box.setAttribute('stroke-width', (1.8 * inv).toFixed(2));
    }
    const hit = sel.querySelector('[data-sel-hit]');
    if (hit) {
      hit.setAttribute('width', obj.w);
      hit.setAttribute('height', obj.h);
      hit.setAttribute('stroke-width', ((isTouch ? 24 : 14) * inv).toFixed(1));
    }

    const posMap = {
      nw: [0, 0], n: [obj.w / 2, 0], ne: [obj.w, 0],
      e: [obj.w, obj.h / 2], se: [obj.w, obj.h], s: [obj.w / 2, obj.h],
      sw: [0, obj.h], w: [0, obj.h / 2],
      rotate: [obj.w / 2, -rotStemDist]
    };
    if (obj.type === 'bubble' && obj.hasTail) {
      const { bx, by, tx, ty, cx, cy } = this.app.bubbleManager.getTailControlPoint(obj);
      posMap.tail = [tx, ty];
      posMap['tail-ctrl'] = [cx, cy];
      const guide = sel.querySelector('[data-tail-guide]');
      if (guide) {
        guide.setAttribute('d', `M ${bx.toFixed(1)} ${by.toFixed(1)} L ${cx.toFixed(1)} ${cy.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`);
        guide.setAttribute('stroke-width', (1.2 * inv).toFixed(2));
      }
    }

    const showEdgeX = (obj.w * this.zoom) >= (isTouch ? 86 : 56);
    const showEdgeY = (obj.h * this.zoom) >= (isTouch ? 86 : 56);
    sel.querySelectorAll('[data-hdir]').forEach(g => {
      const dir = g.getAttribute('data-hdir');
      const pos = posMap[dir];
      if (!pos) return;
      g.setAttribute('data-hx', pos[0]);
      g.setAttribute('data-hy', pos[1]);
      g.setAttribute('transform', `translate(${pos[0]} ${pos[1]}) scale(${inv.toFixed(3)})`);
      if (dir === 'n' || dir === 's') g.style.display = showEdgeX ? '' : 'none';
      if (dir === 'e' || dir === 'w') g.style.display = showEdgeY ? '' : 'none';
    });

    const stem = sel.querySelector('[data-rot-stem]');
    if (stem) {
      stem.setAttribute('x1', obj.w / 2);
      stem.setAttribute('x2', obj.w / 2);
      stem.setAttribute('y2', (-rotStemDist).toFixed(1));
      stem.setAttribute('stroke-width', (1.6 * inv).toFixed(2));
    }
  }

  _syncHandleZoomScales() {
    const inv = this._getInvZoom();
    const isTouch = this._isTouchDevice();
    const rotStemDist = (isTouch ? 34 : 26) * inv;

    this.svg.querySelectorAll('[data-zoom-fixed]').forEach(g => {
      let hx = parseFloat(g.getAttribute('data-hx')) || 0;
      let hy = parseFloat(g.getAttribute('data-hy')) || 0;
      if (g.getAttribute('data-hdir') === 'rotate') {
        hy = -rotStemDist;
        g.setAttribute('data-hy', hy.toFixed(1));
      }
      g.setAttribute('transform', `translate(${hx} ${hy}) scale(${inv.toFixed(3)})`);
    });

    this.svg.querySelectorAll('[data-sel-box]').forEach(b => {
      b.setAttribute('stroke-width', (1.8 * inv).toFixed(2));
    });
    this.svg.querySelectorAll('[data-sel-hit]').forEach(h => {
      h.setAttribute('stroke-width', ((isTouch ? 24 : 14) * inv).toFixed(1));
    });
    this.svg.querySelectorAll('[data-rot-stem]').forEach(stem => {
      stem.setAttribute('y2', (-rotStemDist).toFixed(1));
      stem.setAttribute('stroke-width', (1.6 * inv).toFixed(2));
    });
  }

  _updateBubbleChainLive(chainId) {
    const page = this.app.projectManager.getCurrentPage();
    if (!page) return;
    const chainGroup = this.svg.querySelector(`[data-bubble-chain="${chainId}"]`);
    if (!chainGroup) return;
    const members = page.objects.filter(o => o.type === 'bubble' && o.bubbleChainId === chainId && o.visible !== false);
    if (members.length < 2) return;
    const newMarkup = this._renderBubbleChainSvg(members);
    const inner = newMarkup.replace(/^<g[^>]*>/, '').replace(/<\/g>$/, '');
    chainGroup.innerHTML = inner;
  }

  _applyLiveMove(items, appliedDx, appliedDy) {
    const page = this.app.projectManager.getCurrentPage();
    const updatedChains = new Set();

    items.forEach(({ obj }) => {
      const tf = this._getObjTransform(obj);
      const sel = this.svg.querySelector(`[data-sel-id="${obj.id}"]`);
      if (sel) sel.setAttribute('transform', tf);

      if (obj.type === 'bubble' && obj.bubbleChainId && this.svg.querySelector(`[data-bubble-chain="${obj.bubbleChainId}"]`)) {
        if (!updatedChains.has(obj.bubbleChainId)) {
          updatedChains.add(obj.bubbleChainId);
          this._updateBubbleChainLive(obj.bubbleChainId);
        }
        return;
      }

      const grp = this.svg.querySelector(`[data-obj-group="${obj.id}"]`);
      if (grp) grp.setAttribute('transform', tf);

      if (obj.type === 'panel') {
        const border = this.svg.querySelector(`[data-panel-border="${obj.id}"]`);
        if (border) border.setAttribute('transform', tf);
        const halo = this.svg.querySelector(`[data-active-halo="${obj.id}"]`);
        if (halo) halo.setAttribute('transform', tf);
        ['', ...RenderEngine.POP_MODES.map(m => '_' + m)].forEach(suffix => {
          const cp = this.svg.getElementById(`clip_${obj.id}${suffix}`);
          if (cp) cp.setAttribute('transform', `translate(${appliedDx} ${appliedDy})`);
        });
      }
    });

    const guideLayer = this.svg.getElementById('snap-guides-layer');
    if (guideLayer && page) {
      if (this.guides.length > 0) {
        guideLayer.innerHTML = this._buildGuidesMarkup(page);
        this._hadGuides = true;
      } else if (this._hadGuides) {
        guideLayer.innerHTML = '';
        this._hadGuides = false;
      }
    }
  }

  _applyLiveRotate(obj) {
    const tf = this._getObjTransform(obj);
    const sel = this.svg.querySelector(`[data-sel-id="${obj.id}"]`);
    if (sel) sel.setAttribute('transform', tf);
    if (obj.type === 'bubble' && obj.bubbleChainId && this.svg.querySelector(`[data-bubble-chain="${obj.bubbleChainId}"]`)) {
      this._updateBubbleChainLive(obj.bubbleChainId);
      return;
    }
    const grp = this.svg.querySelector(`[data-obj-group="${obj.id}"]`);
    if (grp) grp.setAttribute('transform', tf);
    if (obj.type === 'panel') {
      const border = this.svg.querySelector(`[data-panel-border="${obj.id}"]`);
      if (border) border.setAttribute('transform', tf);
      const halo = this.svg.querySelector(`[data-active-halo="${obj.id}"]`);
      if (halo) halo.setAttribute('transform', tf);
    }
  }

  _applyLiveResize(obj, orig) {
    if (obj.type === 'bubble' && obj.bubbleChainId && this.svg.querySelector(`[data-bubble-chain="${obj.bubbleChainId}"]`)) {
      this._updateBubbleChainLive(obj.bubbleChainId);
      this._updateSelectionOverlayInPlace(obj);
      return;
    }
    const grp = this.svg.querySelector(`[data-obj-group="${obj.id}"]`);
    if (obj.type === 'image') {
      const tf = this._getObjTransform(obj);
      if (grp) {
        grp.setAttribute('transform', tf);
        const img = grp.querySelector(`[data-img-el="${obj.id}"]`);
        if (img) {
          img.setAttribute('width', obj.w);
          img.setAttribute('height', obj.h);
          const flipScale = `translate(${obj.flipH ? obj.w : 0} ${obj.flipV ? obj.h : 0}) scale(${obj.flipH ? -1 : 1} ${obj.flipV ? -1 : 1})`;
          img.setAttribute('transform', flipScale);
        }
      }
      const crop = this.svg.getElementById(`imgcrop_${obj.id}`);
      if (crop && crop.firstElementChild) {
        const ct = (obj.cropTop || 0) / 100 * obj.h;
        const cb = (obj.cropBottom || 0) / 100 * obj.h;
        const cl = (obj.cropLeft || 0) / 100 * obj.w;
        const cr = (obj.cropRight || 0) / 100 * obj.w;
        crop.firstElementChild.setAttribute('x', cl);
        crop.firstElementChild.setAttribute('y', ct);
        crop.firstElementChild.setAttribute('width', Math.max(1, obj.w - cl - cr));
        crop.firstElementChild.setAttribute('height', Math.max(1, obj.h - ct - cb));
      }
    } else {
      const sx = obj.w / Math.max(1, orig.w);
      const sy = obj.h / Math.max(1, orig.h);
      const cx = obj.x + obj.w / 2;
      const cy = obj.y + obj.h / 2;
      const rot = obj.rotation ? `rotate(${obj.rotation} ${cx} ${cy})` : '';
      const scaledTf = `${rot} translate(${obj.x} ${obj.y}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`.trim();
      if (grp) grp.setAttribute('transform', scaledTf);
      if (obj.type === 'panel') {
        const border = this.svg.querySelector(`[data-panel-border="${obj.id}"]`);
        if (border) border.setAttribute('transform', scaledTf);
        const halo = this.svg.querySelector(`[data-active-halo="${obj.id}"]`);
        if (halo) halo.setAttribute('transform', scaledTf);
      }
    }
    this._updateSelectionOverlayInPlace(obj);
  }

  _applyLiveBubbleTail(obj) {
    if (obj.bubbleChainId && this.svg.querySelector(`[data-bubble-chain="${obj.bubbleChainId}"]`)) {
      this._updateBubbleChainLive(obj.bubbleChainId);
    } else {
      const grp = this.svg.querySelector(`[data-obj-group="${obj.id}"]`);
      if (grp) grp.innerHTML = this._buildBubbleInnerMarkup(obj);
    }
    this._updateSelectionOverlayInPlace(obj);
  }

  // ============================================================================
  // MODE CONTROLS: PAN, KNIFE, EYEDROPPER
  // ============================================================================
  _updateModeBanner() {
    if (!this.modeBanner) return;
    if (this.tailPointTargetId) {
      this.modeBanner.innerHTML = `<span class="ms">near_me</span><span>Chỉ đuôi bong bóng: Chạm vào miệng nhân vật hoặc hướng cần chỉ (Esc để hủy)</span>`;
      this.modeBanner.classList.remove('hidden');
    } else if (this.knifeMode) {
      this.modeBanner.innerHTML = `<span class="ms">content_cut</span><span>Dao cắt khung: Kéo đường ngang, dọc hoặc chéo qua khung (giữ Shift để cắt thẳng • Esc để thoát)</span>`;
      this.modeBanner.classList.remove('hidden');
    } else if (this.eyedropperMode) {
      this.modeBanner.innerHTML = `<span class="ms">colorize</span><span>Bút hút màu: Chạm vào bất kỳ vị trí nào trên trang để lấy màu (Esc để thoát)</span>`;
      this.modeBanner.classList.remove('hidden');
    } else {
      this.modeBanner.classList.add('hidden');
    }
  }

  startTailPointMode(bubbleObj) {
    if (!bubbleObj || bubbleObj.type !== 'bubble') return;
    this.panMode = false;
    this.knifeMode = false;
    this.stopEyedropper();
    this.tailPointTargetId = bubbleObj.id;
    this.viewport.classList.remove('pan-mode', 'knife-mode');
    this.viewport.classList.add('tail-point-mode');
    this._updateModeBanner();
  }

  stopTailPointMode() {
    this.tailPointTargetId = null;
    this.viewport.classList.remove('tail-point-mode');
    this._updateModeBanner();
  }

  applyTailPointAt(clientX, clientY) {
    const obj = this.app.projectManager.getObjectById(this.tailPointTargetId);
    this.stopTailPointMode();
    if (!obj || obj.type !== 'bubble' || obj.locked) return;

    const pt = this.screenToPage(clientX, clientY);
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;
    let lx = pt.x - cx;
    let ly = pt.y - cy;

    if (obj.rotation) {
      const rad = (-obj.rotation * Math.PI) / 180;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const rx = lx * cos - ly * sin;
      const ry = lx * sin + ly * cos;
      lx = rx;
      ly = ry;
    }
    lx += obj.w / 2;
    ly += obj.h / 2;

    obj.hasTail = true;
    obj.tailX = Math.round(lx);
    obj.tailY = Math.round(ly);
    obj.tailBaseX = Math.round(Math.max(obj.w * 0.22, Math.min(obj.w * 0.78, lx)));
    obj.tailCtrlX = null;
    obj.tailCtrlY = null;
    obj.tailCurve = lx >= obj.w / 2 ? -14 : 14;

    this.app.commitChange('Chỉ hướng đuôi bong bóng');
    this.app.uiManager.toast('Đã hướng đuôi bong bóng tới điểm chạm!');
  }

  setPanMode(enabled) {
    this.panMode = !!enabled;
    if (this.panMode) {
      this.knifeMode = false;
      this.stopEyedropper();
      this.stopTailPointMode();
    }
    this.viewport.classList.toggle('pan-mode', this.panMode);
    this.viewport.classList.toggle('knife-mode', this.knifeMode);
    this._updateModeBanner();
  }

  setKnifeMode(enabled) {
    this.knifeMode = !!enabled;
    if (this.knifeMode) {
      this.panMode = false;
      this.stopEyedropper();
      this.stopTailPointMode();
    }
    this.viewport.classList.toggle('knife-mode', this.knifeMode);
    this.viewport.classList.toggle('pan-mode', this.panMode);
    this._updateModeBanner();
  }

  _releaseEyedropperCanvas() {
    if (this._eyedropperCanvas) {
      this._eyedropperCanvas.width = 0;
      this._eyedropperCanvas.height = 0;
    }
    this._eyedropperCanvas = null;
    this._eyedropperCtx = null;
  }

  async startEyedropper(onPickedCallback = null) {
    this.panMode = false;
    this.knifeMode = false;
    this._releaseEyedropperCanvas();
    this.eyedropperMode = true;
    this._eyedropperCallback = onPickedCallback;
    this.viewport.classList.remove('pan-mode', 'knife-mode');
    this.viewport.classList.add('eyedropper-mode');
    this._updateModeBanner();

    try {
      const page = this.app.projectManager.getCurrentPage();
      if (page) {
        const canvas = await this.app.exportManager.renderPageToCanvas(page, 1, false, 'preview');
        if (!this.eyedropperMode) {
          canvas.width = 0;
          canvas.height = 0;
          return;
        }
        this._eyedropperCanvas = canvas;
        this._eyedropperCtx = canvas.getContext('2d', { willReadFrequently: true });
      }
    } catch (_) {
      this._releaseEyedropperCanvas();
    }
  }

  stopEyedropper() {
    this.eyedropperMode = false;
    this._eyedropperCallback = null;
    this._releaseEyedropperCanvas();
    this.viewport.classList.remove('eyedropper-mode');
    if (this.loupeEl) this.loupeEl.classList.add('hidden');
    this._updateModeBanner();
  }

  _sampleColorAtPage(x, y) {
    if (!this._eyedropperCanvas || !this._eyedropperCtx) return null;
    const ix = Math.max(0, Math.min(this._eyedropperCanvas.width - 1, Math.round(x)));
    const iy = Math.max(0, Math.min(this._eyedropperCanvas.height - 1, Math.round(y)));
    try {
      const [r, g, b] = this._eyedropperCtx.getImageData(ix, iy, 1, 1).data;
      const toHex = (v) => v.toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    } catch (_) {
      return null;
    }
  }

  _updateEyedropperLoupe(clientX, clientY) {
    if (!this.eyedropperMode || !this.loupeEl) return;
    const pt = this.screenToPage(clientX, clientY);
    const hex = this._sampleColorAtPage(pt.x, pt.y);
    if (!hex) return;
    const rect = this.viewport.getBoundingClientRect();
    this.loupeEl.style.left = Math.min(rect.width - 110, Math.max(8, clientX - rect.left + 16)) + 'px';
    this.loupeEl.style.top = Math.max(8, clientY - rect.top - 42) + 'px';
    document.getElementById('loupe-swatch').style.background = hex;
    document.getElementById('loupe-hex').textContent = hex.toUpperCase();
    this.loupeEl.classList.remove('hidden');
  }

  _drawKnifePreview(x1, y1, x2, y2) {
    const layer = this.svg.getElementById('knife-preview-layer');
    if (!layer) return;
    const inv = this._getInvZoom();
    layer.innerHTML =
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#111111" stroke-width="${(4.5 * inv).toFixed(1)}" stroke-linecap="round" opacity="0.6"/>` +
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#f5c518" stroke-width="${(2.5 * inv).toFixed(1)}" stroke-dasharray="${(8 * inv).toFixed(1)} ${(5 * inv).toFixed(1)}" stroke-linecap="round"/>` +
      `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${(5 * inv).toFixed(1)}" fill="#f5c518" stroke="#111" stroke-width="${(1.5 * inv).toFixed(1)}"/>` +
      `<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${(5 * inv).toFixed(1)}" fill="#ef4444" stroke="#fff" stroke-width="${(1.5 * inv).toFixed(1)}"/>`;
  }

  renderOverlayOnly() {
    const page = this.app.projectManager.getCurrentPage();
    if (!page) return;
    const overlayLayer = this.svg.getElementById('svg-overlay-layer');
    if (!overlayLayer) {
      this.render();
      return;
    }
    overlayLayer.innerHTML = this._buildOverlayMarkup(page);
  }

  render() {
    const page = this.app.projectManager.getCurrentPage();
    if (!page) return;
    this.svg.setAttribute('width', page.width);
    this.svg.setAttribute('height', page.height);
    this.svg.setAttribute('viewBox', `0 0 ${page.width} ${page.height}`);

    const { defs, scene, overlay } = this._buildPageParts(page, {
      showSelection: true,
      transparentBg: false,
      quality: 'preview',
      idPrefix: ''
    });

    this.svg.innerHTML = `<defs id="svg-defs">${defs}</defs><g id="svg-scene-layer">${scene}</g><g id="svg-overlay-layer">${overlay}</g>`;
    this._lastSyncedZoom = null;
    this.applyViewportTransform();
  }

  /**
   * Cập nhật trực tiếp opacity và bộ lọc màu ảnh ngay trên DOM SVG hiện có
   * thay vì ghi đè lại toàn bộ innerHTML khi người dùng đang kéo thanh trượt.
   */
  updateObjectVisualInPlace(obj, prop) {
    if (!obj || !this.svg) return false;
    if (prop === 'opacity') {
      const op = obj.opacity !== undefined ? obj.opacity : 1;
      const grp = this.svg.querySelector(`[data-obj-group="${obj.id}"]`);
      if (!grp) return false;
      grp.setAttribute('opacity', op);
      if (obj.type === 'panel') {
        const border = this.svg.querySelector(`[data-panel-border="${obj.id}"]`);
        if (border) border.setAttribute('opacity', op);
      }
      return true;
    }

    if (obj.type === 'image' && ['brightness', 'contrast', 'saturate'].includes(prop)) {
      const defs = this.svg.getElementById('svg-defs');
      const wrap = this.svg.querySelector(`[data-img-wrap="${obj.id}"]`);
      if (!defs || !wrap) return false;

      const filterId = `imgfilter_${obj.id}`;
      const existing = this.svg.getElementById(filterId);
      const markup = this._buildImageFilterDef(obj, '');

      if (!markup) {
        if (existing) existing.remove();
        wrap.removeAttribute('filter');
        return true;
      }

      const temp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      temp.innerHTML = markup;
      const newFilter = temp.firstElementChild;
      if (!newFilter) return false;

      if (existing) existing.replaceWith(newFilter);
      else defs.appendChild(newFilter);
      wrap.setAttribute('filter', `url(#${filterId})`);
      return true;
    }
    return false;
  }

  applyViewportTransform() {
    this.stage.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${this.zoom})`;
    const zoomPct = Math.round(this.zoom * 100);
    if (this._lastZoomPct !== zoomPct) {
      this._lastZoomPct = zoomPct;
      document.getElementById('zoom-label').textContent = zoomPct + '%';
    }
    if (this._lastSyncedZoom !== this.zoom) {
      this._lastSyncedZoom = this.zoom;
      this._syncHandleZoomScales();
    }
  }

  fitCanvas() {
    const page = this.app.projectManager.getCurrentPage();
    if (!page) return;
    const rect = this.viewport.getBoundingClientRect();
    const pad = 44;
    const scaleX = (rect.width - pad * 2) / page.width;
    const scaleY = (rect.height - pad * 2) / page.height;
    this.zoom = Math.max(0.15, Math.min(1.5, Math.min(scaleX, scaleY)));
    this.panX = Math.round((rect.width - page.width * this.zoom) / 2);
    this.panY = Math.round((rect.height - page.height * this.zoom) / 2);
    this.applyViewportTransform();
  }

  focusPanel(panel) {
    if (!panel) return;
    const rect = this.viewport.getBoundingClientRect();
    const isMob = window.innerWidth <= 768;
    const padX = isMob ? 18 : 44;
    const padTop = 58;
    const padBottom = isMob ? 86 : 64;
    const availW = Math.max(120, rect.width - padX * 2);
    const availH = Math.max(120, rect.height - padTop - padBottom);
    const scaleX = availW / Math.max(20, panel.w);
    const scaleY = availH / Math.max(20, panel.h);
    this.zoom = Math.max(0.25, Math.min(3.2, Math.min(scaleX, scaleY)));
    this.panX = Math.round(padX + (availW - panel.w * this.zoom) / 2 - panel.x * this.zoom);
    this.panY = Math.round(padTop + (availH - panel.h * this.zoom) / 2 - panel.y * this.zoom);
    this.applyViewportTransform();
  }

  screenToPage(clientX, clientY) {
    const rect = this.viewport.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.panX) / this.zoom,
      y: (clientY - rect.top - this.panY) / this.zoom
    };
  }

  _hitTestSelectedHandle(clientX, clientY) {
    if (this.app.selectedIds.length !== 1) return null;
    const obj = this.app.projectManager.getObjectById(this.app.selectedIds[0]);
    if (!obj || obj.locked) return null;

    const pt = this.screenToPage(clientX, clientY);
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;

    let lx = pt.x - cx;
    let ly = pt.y - cy;
    if (obj.rotation) {
      const rad = (-obj.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const rx = lx * cos - ly * sin;
      const ry = lx * sin + ly * cos;
      lx = rx;
      ly = ry;
    }
    lx += obj.w / 2;
    ly += obj.h / 2;

    const isTouch = this._isTouchDevice();
    const inv = this._getInvZoom();
    const minSide = Math.max(16, Math.min(obj.w, obj.h));
    const insideBox = lx >= 0 && lx <= obj.w && ly >= 0 && ly <= obj.h;

    // Khi chạm ở bên trong đối tượng nhỏ/khung bị cắt, giới hạn vùng bắt góc resize để chừa vùng giữa cho kéo di chuyển
    const baseCornerR = (isTouch ? 28 : 15) * inv;
    const baseEdgeR = (isTouch ? 18 : 12) * inv;
    const cornerRadiusPage = insideBox ? Math.min(baseCornerR, minSide * 0.28) : baseCornerR;
    const edgeRadiusPage = insideBox ? Math.min(baseEdgeR, minSide * 0.22) : baseEdgeR;
    const rotStemDist = (isTouch ? 34 : 26) * inv;

    // Ưu tiên riêng cho núm xoay, đuôi bong bóng và đỉnh đa giác (không bị bóp nhỏ theo thân)
    const externalHandles = [
      { mode: 'rotate', handle: 'rotate', x: obj.w / 2, y: -rotStemDist }
    ];
    if (obj.type === 'bubble' && obj.hasTail) {
      const { tx, ty, cx: tcx, cy: tcy } = this.app.bubbleManager.getTailControlPoint(obj);
      externalHandles.push({ mode: 'tail', handle: 'tail', x: tx, y: ty });
      externalHandles.push({ mode: 'tail-ctrl', handle: 'tail-ctrl', x: tcx, y: tcy });
    }
    if (obj.type === 'panel' && this.editingPolygonId === obj.id && obj.points) {
      obj.points.forEach(([px, py], idx) => {
        externalHandles.push({ mode: 'vertex', handle: 'vertex', vertexIdx: idx, x: px * obj.w, y: py * obj.h });
      });
    }

    let best = null;
    let bestDist = baseCornerR;
    for (const c of externalHandles) {
      const d = Math.hypot(lx - c.x, ly - c.y);
      if (d <= bestDist) {
        bestDist = d;
        best = c;
      }
    }
    if (best) return { ...best, obj };

    const cornerCandidates = [
      { mode: 'resize', handle: 'nw', x: 0, y: 0 },
      { mode: 'resize', handle: 'ne', x: obj.w, y: 0 },
      { mode: 'resize', handle: 'se', x: obj.w, y: obj.h },
      { mode: 'resize', handle: 'sw', x: 0, y: obj.h }
    ];
    bestDist = cornerRadiusPage;
    for (const c of cornerCandidates) {
      const d = Math.hypot(lx - c.x, ly - c.y);
      if (d <= bestDist) {
        bestDist = d;
        best = c;
      }
    }
    if (best) return { ...best, obj };

    const showEdgeX = (obj.w * this.zoom) >= (isTouch ? 86 : 56);
    const showEdgeY = (obj.h * this.zoom) >= (isTouch ? 86 : 56);
    const edgeCandidates = [];
    if (showEdgeX) {
      edgeCandidates.push({ mode: 'resize', handle: 'n', x: obj.w / 2, y: 0 });
      edgeCandidates.push({ mode: 'resize', handle: 's', x: obj.w / 2, y: obj.h });
    }
    if (showEdgeY) {
      edgeCandidates.push({ mode: 'resize', handle: 'e', x: obj.w, y: obj.h / 2 });
      edgeCandidates.push({ mode: 'resize', handle: 'w', x: 0, y: obj.h / 2 });
    }

    bestDist = edgeRadiusPage;
    for (const c of edgeCandidates) {
      const d = Math.hypot(lx - c.x, ly - c.y);
      if (d <= bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best ? { ...best, obj } : null;
  }

  _buildSnapTargets(excludeId) {
    const page = this.app.projectManager.getCurrentPage();
    const xs = [];
    const ys = [];
    if (!page) return { xs, ys };
    for (const peer of page.objects) {
      if (peer.id === excludeId || !peer.visible) continue;
      xs.push(peer.x, peer.x + peer.w / 2, peer.x + peer.w);
      ys.push(peer.y, peer.y + peer.h / 2, peer.y + peer.h);
    }
    return { xs, ys };
  }

  _snapToCachedTargets(obj, x, y) {
    if (!this._snapTargets) return { x, y };
    const threshold = 6;
    let sx = x, sy = y;
    const { xs, ys } = this._snapTargets;
    const myX0 = x, myXm = x + obj.w / 2, myX1 = x + obj.w;
    const myY0 = y, myYm = y + obj.h / 2, myY1 = y + obj.h;

    for (let i = 0; i < xs.length; i++) {
      const px = xs[i];
      if (Math.abs(myX0 - px) <= threshold) { sx = px; this.guides.push({ type: 'v', pos: px }); break; }
      if (Math.abs(myXm - px) <= threshold) { sx = px - obj.w / 2; this.guides.push({ type: 'v', pos: px }); break; }
      if (Math.abs(myX1 - px) <= threshold) { sx = px - obj.w; this.guides.push({ type: 'v', pos: px }); break; }
    }
    for (let i = 0; i < ys.length; i++) {
      const py = ys[i];
      if (Math.abs(myY0 - py) <= threshold) { sy = py; this.guides.push({ type: 'h', pos: py }); break; }
      if (Math.abs(myYm - py) <= threshold) { sy = py - obj.h / 2; this.guides.push({ type: 'h', pos: py }); break; }
      if (Math.abs(myY1 - py) <= threshold) { sy = py - obj.h; this.guides.push({ type: 'h', pos: py }); break; }
    }
    return { x: sx, y: sy };
  }

  _processDragMove(clientX, clientY, shiftKey) {
    if (!this.dragState) return;
    const st = this.dragState;

    this.viewport.classList.add('is-interacting');

    if (st.mode === 'pan') {
      this.panX = st.origPanX + (clientX - st.startX);
      this.panY = st.origPanY + (clientY - st.startY);
      this.applyViewportTransform();
      return;
    }

    const pt = this.screenToPage(clientX, clientY);

    if (st.mode === 'knife') {
      let ex = pt.x, ey = pt.y;
      if (shiftKey) {
        const dx = ex - st.startPt.x;
        const dy = ey - st.startPt.y;
        const dist = Math.hypot(dx, dy);
        const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        ex = st.startPt.x + Math.cos(angle) * dist;
        ey = st.startPt.y + Math.sin(angle) * dist;
      }
      st.endPt = { x: ex, y: ey };
      st.moved = Math.hypot(ex - st.startPt.x, ey - st.startPt.y) >= 16;
      this._drawKnifePreview(st.startPt.x, st.startPt.y, ex, ey);
      return;
    }

    const dx = pt.x - st.startPt.x;
    const dy = pt.y - st.startPt.y;

    if (st.mode === 'move') {
      if (!st.dragUnlocked) {
        const screenDist = Math.hypot(clientX - st.startClientX, clientY - st.startClientY);
        const deadzone = this._isTouchDevice() ? 8 : 4;
        if (screenDist < deadzone) return;
        st.dragUnlocked = true;
      }
      st.moved = true;
      this.guides = [];
      const first = st.items[0];
      let nx = first.origX + dx;
      let ny = first.origY + dy;

      if (this.snapToGrid) {
        nx = Math.round(nx / this.gridSize) * this.gridSize;
        ny = Math.round(ny / this.gridSize) * this.gridSize;
      }
      if (this.snapToObjects && st.items.length === 1) {
        const snapped = this._snapToCachedTargets(first.obj, nx, ny);
        nx = snapped.x;
        ny = snapped.y;
      }

      const appliedDx = nx - first.origX;
      const appliedDy = ny - first.origY;
      st.items.forEach(item => {
        item.obj.x = Math.round(item.origX + appliedDx);
        item.obj.y = Math.round(item.origY + appliedDy);
      });
      this._applyLiveMove(st.items, appliedDx, appliedDy);
    } else if (st.mode === 'resize') {
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) st.moved = true;
      const o = st.obj, orig = st.orig;

      let ldx = dx, ldy = dy;
      if (orig.rotation) {
        const rad = (-orig.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        ldx = dx * cos - dy * sin;
        ldy = dx * sin + dy * cos;
      }

      const isCorner = st.handle.length === 2;
      let x = orig.x, y = orig.y, w = orig.w, h = orig.h;

      if (isCorner && orig.w > 0 && orig.h > 0) {
        const rawW = st.handle.includes('e') ? (orig.w + ldx) : (orig.w - ldx);
        const rawH = st.handle.includes('s') ? (orig.h + ldy) : (orig.h - ldy);
        const sx = rawW / orig.w;
        const sy = rawH / orig.h;
        const scale = Math.abs(sx - 1) >= Math.abs(sy - 1) ? sx : sy;
        const minScale = Math.max(24 / orig.w, 24 / orig.h);
        const clampedScale = Math.max(minScale, scale);
        w = orig.w * clampedScale;
        h = orig.h * clampedScale;
        x = st.handle.includes('w') ? (orig.x + orig.w - w) : orig.x;
        y = st.handle.includes('n') ? (orig.y + orig.h - h) : orig.y;
      } else {
        if (st.handle === 'e') w = Math.max(24, orig.w + ldx);
        if (st.handle === 's') h = Math.max(24, orig.h + ldy);
        if (st.handle === 'w') { w = Math.max(24, orig.w - ldx); x = orig.x + (orig.w - w); }
        if (st.handle === 'n') { h = Math.max(24, orig.h - ldy); y = orig.y + (orig.h - h); }
      }
      o.x = Math.round(x); o.y = Math.round(y);
      o.w = Math.round(w); o.h = Math.round(h);
      this._applyLiveResize(o, orig);
    } else if (st.mode === 'rotate') {
      st.moved = true;
      const o = st.obj;
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      const angle = Math.atan2(pt.y - cy, pt.x - cx) * (180 / Math.PI) + 90;
      o.rotation = Math.round(shiftKey ? Math.round(angle / 15) * 15 : angle);
      this._applyLiveRotate(o);
    } else if (st.mode === 'tail') {
      st.moved = true;
      const o = st.obj;
      o.tailX = Math.round(pt.x - o.x);
      o.tailY = Math.round(pt.y - o.y);
      this._applyLiveBubbleTail(o);
    } else if (st.mode === 'tail-ctrl') {
      st.moved = true;
      const o = st.obj;
      o.tailCtrlX = Math.round(pt.x - o.x);
      o.tailCtrlY = Math.round(pt.y - o.y);
      this._applyLiveBubbleTail(o);
    } else if (st.mode === 'vertex') {
      st.moved = true;
      const o = st.obj;
      const rx = Math.max(0, Math.min(1, (pt.x - o.x) / o.w));
      const ry = Math.max(0, Math.min(1, (pt.y - o.y) / o.h));
      o.points[st.vertexIdx] = [Number(rx.toFixed(3)), Number(ry.toFixed(3))];
      this.render();
    }
  }

  _scheduleDragMove(clientX, clientY, shiftKey) {
    this._pendingMove = { clientX, clientY, shiftKey };
    if (this._rafId) return;
    this._rafId = requestAnimationFrame(() => {
      this._rafId = null;
      if (this._pendingMove) {
        const { clientX: cx, clientY: cy, shiftKey: sk } = this._pendingMove;
        this._pendingMove = null;
        this._processDragMove(cx, cy, sk);
      }
    });
  }

  _startPointerAt(target, clientX, clientY, shiftKey = false, button = 0) {
    if (
      target === this.inlineEditor ||
      target.closest('#canvas-nav-dock') ||
      target.closest('#canvas-mode-banner') ||
      target.closest('.mob-float-ui')
    ) return;
    this.closeInlineEditor();

    // 0. Tap-to-Point Bubble Tail Mode
    if (this.tailPointTargetId && button === 0) {
      this.applyTailPointAt(clientX, clientY);
      return;
    }

    // 0a. Eyedropper Mode
    if (this.eyedropperMode && button === 0) {
      const pt = this.screenToPage(clientX, clientY);
      const hex = this._sampleColorAtPage(pt.x, pt.y) || '#ffffff';
      const cb = this._eyedropperCallback;
      this.stopEyedropper();
      this.app.handleSampledColor(hex, cb);
      return;
    }

    // 0b. Panel Knife Mode
    if (this.knifeMode && button === 0) {
      const pt = this.screenToPage(clientX, clientY);
      this.dragState = { mode: 'knife', startPt: pt, endPt: pt, moved: false };
      this._drawKnifePreview(pt.x, pt.y, pt.x, pt.y);
      return;
    }

    if (button === 1 || (button === 0 && (this.app.spacePressed || this.panMode))) {
      this.dragState = { mode: 'pan', startX: clientX, startY: clientY, origPanX: this.panX, origPanY: this.panY, moved: false };
      this.viewport.classList.add('panning');
      return;
    }
    if (button !== 0) return;

    const proxHit = this._hitTestSelectedHandle(clientX, clientY);
    if (proxHit) {
      const pt = this.screenToPage(clientX, clientY);
      this.dragState = {
        mode: proxHit.mode,
        handle: proxHit.handle,
        vertexIdx: proxHit.vertexIdx,
        obj: proxHit.obj,
        startPt: pt,
        orig: JSON.parse(JSON.stringify(proxHit.obj)),
        moved: false
      };
      return;
    }

    const handleEl = target.closest('[data-handle]');
    if (handleEl) {
      const handle = handleEl.getAttribute('data-handle');
      const targetId = handleEl.getAttribute('data-target');
      const obj = this.app.projectManager.getObjectById(targetId);
      if (!obj || obj.locked) return;
      const pt = this.screenToPage(clientX, clientY);
      const modeMap = { rotate: 'rotate', tail: 'tail', 'tail-ctrl': 'tail-ctrl', vertex: 'vertex' };
      this.dragState = {
        mode: modeMap[handle] || 'resize',
        handle,
        vertexIdx: parseInt(handleEl.getAttribute('data-vertex'), 10),
        obj,
        startPt: pt,
        orig: JSON.parse(JSON.stringify(obj)),
        moved: false
      };
      return;
    }

    const objEl = target.closest('[data-id]');
    if (objEl) {
      const id = objEl.getAttribute('data-id');
      const clicked = this.app.projectManager.getObjectById(id);
      if (!clicked) return;

      if (clicked.type === 'panel') {
        this.app.setActivePanel(clicked.id, false);
      } else if (clicked.panelId) {
        this.app.setActivePanel(clicked.panelId, false);
      }

      let targetIds = [id];
      if (clicked.groupId) {
        const page = this.app.projectManager.getCurrentPage();
        targetIds = page.objects.filter(o => o.groupId === clicked.groupId).map(o => o.id);
      }

      if (shiftKey) {
        const set = new Set(this.app.selectedIds);
        targetIds.forEach(tid => set.has(tid) ? set.delete(tid) : set.add(tid));
        this.app.selectObjects(Array.from(set));
      } else if (!this.app.selectedIds.includes(id)) {
        this.app.selectObjects(targetIds);
      }

      const movable = this.app.selectedIds
        .map(sid => this.app.projectManager.getObjectById(sid))
        .filter(o => o && !o.locked);

      if (movable.length) {
        const moveMap = new Map();
        const page = this.app.projectManager.getCurrentPage();
        movable.forEach(o => {
          moveMap.set(o.id, o);
          if (o.type === 'panel' && page) {
            page.objects.forEach(child => {
              if (child.type !== 'panel' && child.panelId === o.id && !child.locked) {
                moveMap.set(child.id, child);
              }
            });
          }
        });
        const items = Array.from(moveMap.values()).map(o => ({ obj: o, origX: o.x, origY: o.y }));
        this._snapTargets = items.length === 1 ? this._buildSnapTargets(items[0].obj.id) : null;
        const pt = this.screenToPage(clientX, clientY);
        this.dragState = {
          mode: 'move',
          startPt: pt,
          startClientX: clientX,
          startClientY: clientY,
          dragUnlocked: false,
          items,
          moved: false
        };
      }
    } else {
      this.editingPolygonId = null;
      this.app.selectObjects([]);
      this.dragState = { mode: 'pan', startX: clientX, startY: clientY, origPanX: this.panX, origPanY: this.panY, moved: false };
      this.viewport.classList.add('panning');
    }
  }

  _endPointer() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._pendingMove) {
      const { clientX, clientY, shiftKey } = this._pendingMove;
      this._pendingMove = null;
      this._processDragMove(clientX, clientY, shiftKey);
    }
    if (!this.dragState) return;
    const st = this.dragState;
    this.dragState = null;
    this.guides = [];
    this._snapTargets = null;
    this.viewport.classList.remove('panning', 'is-interacting');

    if (st.mode === 'knife') {
      const layer = this.svg.getElementById('knife-preview-layer');
      if (layer) layer.innerHTML = '';
      if (st.moved && st.endPt) {
        const count = this.app.projectManager.splitPanelsByLine(
          st.startPt.x, st.startPt.y, st.endPt.x, st.endPt.y
        );
        if (count > 0) {
          this.app.selectedIds = [];
          this.app.commitChange('Cắt đôi khung');
          this.app.uiManager.toast(`Đã cắt ${count} khung thành 2 phần kèm rãnh trắng!`);
        } else {
          this.app.uiManager.toast('Kéo đường cắt đi ngang qua khung (không khóa) để chia đôi.');
        }
      }
      return;
    }

    if (st.moved && st.mode !== 'pan') {
      this.app.commitChange('Chỉnh sửa đối tượng');
    } else if (st.mode !== 'pan') {
      this.renderOverlayOnly();
    }
  }

  _bindEvents() {
    this.inlineEditor.addEventListener('blur', () => {
      this.closeInlineEditor();
    });

    this.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const oldZoom = this.zoom;
      const newZoom = Math.max(0.15, Math.min(4, oldZoom * factor));
      const rect = this.viewport.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.panX = mx - (mx - this.panX) * (newZoom / oldZoom);
      this.panY = my - (my - this.panY) * (newZoom / oldZoom);
      this.zoom = newZoom;
      this.applyViewportTransform();
    }, { passive: false });

    this.viewport.addEventListener('dragover', (e) => e.preventDefault());
    this.viewport.addEventListener('drop', (e) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('application/comic-item');
      if (!raw) return;
      const item = JSON.parse(raw);
      const pt = this.screenToPage(e.clientX, e.clientY);
      this.app.handleCanvasDrop(item, pt.x, pt.y);
    });

    this.viewport.addEventListener('mousedown', (e) => {
      if (Date.now() - this._lastTouchTime < 500) return;
      this._startPointerAt(e.target, e.clientX, e.clientY, e.shiftKey, e.button);
    });

    this.viewport.addEventListener('dblclick', (e) => {
      if (Date.now() - this._lastTouchTime < 500 || this.knifeMode || this.eyedropperMode) return;
      const objEl = e.target.closest('[data-id]');
      if (!objEl) return;
      const obj = this.app.projectManager.getObjectById(objEl.getAttribute('data-id'));
      if (obj && (obj.type === 'bubble' || obj.type === 'text' || obj.type === 'sfx') && !obj.locked) {
        this.openInlineEditor(obj);
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (Date.now() - this._lastTouchTime < 500) return;
      if (this.eyedropperMode) {
        this._updateEyedropperLoupe(e.clientX, e.clientY);
        return;
      }
      if (!this.dragState) return;
      this._scheduleDragMove(e.clientX, e.clientY, e.shiftKey);
    });

    window.addEventListener('mouseup', () => {
      if (Date.now() - this._lastTouchTime < 500) return;
      this._endPointer();
    });

   let touchPinch = null;
    let multiTap = null;
    let touchEyedropPt = null;
    let lastTapTime = 0;
    let lastTapId = null;
    const dist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const mid = (t1, t2) => ({ x: (t1.clientX + t2.clientX) / 2, y: (t1.clientY + t2.clientY) / 2 });

    this.viewport.addEventListener('touchstart', (e) => {
      if (
        e.target === this.inlineEditor ||
        e.target.closest('#canvas-nav-dock') ||
        e.target.closest('#canvas-mode-banner') ||
        e.target.closest('.mob-float-ui')
      ) return;
      this._lastTouchTime = Date.now();

      if (e.touches.length >= 2) {
        e.preventDefault();
        this.dragState = null;
        touchEyedropPt = null;
        if (!multiTap) {
          multiTap = { startTime: Date.now(), maxFingers: e.touches.length, moved: false };
        } else {
          multiTap.maxFingers = Math.max(multiTap.maxFingers, e.touches.length);
        }
        if (e.touches.length === 2) {
          const m = mid(e.touches[0], e.touches[1]);
          touchPinch = {
            dist: dist(e.touches[0], e.touches[1]),
            zoom: this.zoom,
            midX: m.x,
            midY: m.y,
            panX: this.panX,
            panY: this.panY
          };
        } else {
          touchPinch = null;
        }
      } else if (e.touches.length === 1) {
        touchPinch = null;
        multiTap = null;
        const t = e.touches[0];

        // Bút hút màu trên cảm ứng: giữ và kéo để soi màu, thả tay để áp dụng
        if (this.eyedropperMode) {
          e.preventDefault();
          touchEyedropPt = { x: t.clientX, y: t.clientY };
          this._updateEyedropperLoupe(t.clientX, t.clientY - 36);
          return;
        }

        if (!this.knifeMode && !this.panMode) {
          const objEl = e.target.closest('[data-id]');
          const isHandle = e.target.closest('[data-handle]') || this._hitTestSelectedHandle(t.clientX, t.clientY);
          const now = Date.now();
          if (objEl && !isHandle) {
            const tid = objEl.getAttribute('data-id');
            if (tid === lastTapId && now - lastTapTime < 320) {
              const obj = this.app.projectManager.getObjectById(tid);
              if (obj && (obj.type === 'bubble' || obj.type === 'text' || obj.type === 'sfx') && !obj.locked) {
                e.preventDefault();
                lastTapTime = 0;
                this.openInlineEditor(obj);
                return;
              }
            }
            lastTapId = tid;
            lastTapTime = now;
          }
        }
        this._startPointerAt(e.target, t.clientX, t.clientY, false, 0);
      }
    }, { passive: false });

    this.viewport.addEventListener('touchmove', (e) => {
      if (e.target === this.inlineEditor || e.target.closest('.mob-float-ui')) return;
      this._lastTouchTime = Date.now();

      if (e.touches.length === 1 && this.eyedropperMode && touchEyedropPt) {
        e.preventDefault();
        const t = e.touches[0];
        touchEyedropPt = { x: t.clientX, y: t.clientY };
        this._updateEyedropperLoupe(t.clientX, t.clientY - 36);
        return;
      }

      if (e.touches.length === 2 && touchPinch) {
        e.preventDefault();
        this.viewport.classList.add('is-interacting');
        const curDist = dist(e.touches[0], e.touches[1]);
        const curMid = mid(e.touches[0], e.touches[1]);
        if (multiTap && (Math.abs(curDist - touchPinch.dist) > 12 || Math.hypot(curMid.x - touchPinch.midX, curMid.y - touchPinch.midY) > 12)) {
          multiTap.moved = true;
        }
        const rect = this.viewport.getBoundingClientRect();
        const scale = curDist / Math.max(10, touchPinch.dist);
        const newZoom = Math.max(0.15, Math.min(4, touchPinch.zoom * scale));
        const mx = curMid.x - rect.left;
        const my = curMid.y - rect.top;
        this.panX = mx - (touchPinch.midX - rect.left - touchPinch.panX) * (newZoom / touchPinch.zoom);
        this.panY = my - (touchPinch.midY - rect.top - touchPinch.panY) * (newZoom / touchPinch.zoom);
        this.zoom = newZoom;
        this.applyViewportTransform();
      } else if (e.touches.length === 1 && this.dragState) {
        e.preventDefault();
        const t = e.touches[0];
        this._scheduleDragMove(t.clientX, t.clientY, false);
      }
    }, { passive: false });

    this.viewport.addEventListener('touchend', (e) => {
      this._lastTouchTime = Date.now();
      if (e.touches.length < 2) {
        touchPinch = null;
        if (!this.dragState) this.viewport.classList.remove('is-interacting');
      }

      if (e.touches.length === 0) {
        if (this.eyedropperMode && touchEyedropPt) {
          const pt = this.screenToPage(touchEyedropPt.x, touchEyedropPt.y);
          const hex = this._sampleColorAtPage(pt.x, pt.y) || '#ffffff';
          const cb = this._eyedropperCallback;
          touchEyedropPt = null;
          this.stopEyedropper();
          this.app.handleSampledColor(hex, cb);
          return;
        }

        if (multiTap && !multiTap.moved && (Date.now() - multiTap.startTime) < 280) {
          if (multiTap.maxFingers === 2) {
            this.app.undo();
            this.app.uiManager.toast('Hoàn tác (2 ngón)');
          } else if (multiTap.maxFingers >= 3) {
            this.app.redo();
            this.app.uiManager.toast('Làm lại (3 ngón)');
          }
        }
        multiTap = null;
        this._endPointer();
      }
    });

    this.viewport.addEventListener('touchcancel', () => {
      this._lastTouchTime = Date.now();
      touchPinch = null;
      this._endPointer();
    });
  }

  openInlineEditor(obj) {
    if (window.innerWidth <= 768 && this.app.mobileUX) {
      this.app.mobileUX.openMobileTextEditor(obj);
      return;
    }
    this.editingTextObj = obj;
    this.inlineEditor.textContent = obj.text || '';
    this.inlineEditor.style.left = obj.x + 'px';
    this.inlineEditor.style.top = obj.y + 'px';
    this.inlineEditor.style.width = obj.w + 'px';
    this.inlineEditor.style.minHeight = obj.h + 'px';
    this.inlineEditor.style.fontSize = (obj.fontSize || 16) + 'px';
    this.inlineEditor.style.fontFamily = obj.fontFamily || 'sans-serif';
    this.inlineEditor.style.textAlign = obj.textAlign || 'center';
    this.inlineEditor.classList.remove('hidden');
    this.inlineEditor.focus();
  }

  closeInlineEditor() {
    if (!this.editingTextObj) return;
    const target = this.editingTextObj;
    this.editingTextObj = null;
    this.inlineEditor.classList.add('hidden');
    const newText = this.inlineEditor.innerText.replace(/\r/g, '').trim();
    if (newText !== target.text) {
      target.text = newText;
      if (target.type === 'bubble' && target.autoFit) {
        this.autoFitBubble(target);
      }
      this.app.commitChange('Sửa văn bản');
    }
  }
}
