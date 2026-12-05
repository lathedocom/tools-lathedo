/**
 * RenderEngine – Panel-Centric Two-Pass SVG Renderer + Pop-Out (Break Frame) Clipping Engine.
 * Layer order per panel:
 *   1. Panel Fill
 *   2. Clipped Children (Background -> Character -> Object -> Bubble -> Effect) inside panel clipPath
 *   3. Panel Border Frame (on top of clipped content)
 *   4. Pop-Out / Break-Frame Children (above panel border, with partial edge clip or unclipped)
 */
class RenderEngine {
  constructor(app) {
    this.app = app;
    this.svg = document.getElementById('comic-svg');
    this.viewport = document.getElementById('canvas-viewport');
    this.stage = document.getElementById('canvas-stage');
    this.inlineEditor = document.getElementById('inline-text-editor');

    this.zoom = 0.72;
    this.panX = 60;
    this.panY = 24;
    this.snapToGrid = true;
    this.snapToObjects = true;
    this.panMode = false;
    this.gridSize = 10;
    this.editingPolygonId = null;

    this.dragState = null;
    this.guides = [];

    this._bindEvents();
  }

  escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  wrapTextLines(text, maxWidth, fontSize) {
    const avgCharW = fontSize * 0.56;
    const maxChars = Math.max(4, Math.floor(maxWidth / Math.max(1, avgCharW)));
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/);
      let cur = '';
      for (const word of words) {
        const candidate = cur ? `${cur} ${word}` : word;
        if (candidate.length <= maxChars) {
          cur = candidate;
        } else {
          if (cur) lines.push(cur);
          cur = word;
        }
      }
      lines.push(cur);
    }
    return lines;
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
    const r = obj.cornerRadius || 0;
    return `<rect x="${ox}" y="${oy}" width="${obj.w}" height="${obj.h}" rx="${r}" ry="${r}"${extraAttrs} />`;
  }

  /**
   * Builds an extended clipPath for partial pop-out (e.g., pop-top lets head/hands break out top
   * while torso/legs remain cleanly clipped along the bottom, left, and right edges).
   */
  panelExtendedClipPath(panel, mode, extraAttrs = '') {
    const pad = 2200;
    if (panel.points && panel.points.length >= 3) {
      const pts = panel.points.map(([px, py]) => {
        let gx = panel.x + px * panel.w;
        let gy = panel.y + py * panel.h;
        if (mode === 'pop-top' && py <= 0.35) gy -= pad;
        if (mode === 'pop-bottom' && py >= 0.65) gy += pad;
        if (mode === 'pop-left' && px <= 0.35) gx -= pad;
        if (mode === 'pop-right' && px >= 0.65) gx += pad;
        return `${gx.toFixed(1)},${gy.toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pts}"${extraAttrs} />`;
    }
    let x = panel.x, y = panel.y, w = panel.w, h = panel.h;
    if (mode === 'pop-top') { y -= pad; h += pad; }
    else if (mode === 'pop-bottom') { h += pad; }
    else if (mode === 'pop-left') { x -= pad; w += pad; }
    else if (mode === 'pop-right') { w += pad; }
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${panel.cornerRadius || 0}" ry="${panel.cornerRadius || 0}"${extraAttrs} />`;
  }

  _renderChildObjectSvg(obj) {
    if (obj.visible === false) return '';
    const cx = obj.x + obj.w / 2;
    const cy = obj.y + obj.h / 2;
    const rot = obj.rotation ? `rotate(${obj.rotation} ${cx} ${cy})` : '';
    const transform = `${rot} translate(${obj.x} ${obj.y})`.trim();
    const op = obj.opacity !== undefined ? obj.opacity : 1;

    if (obj.type === 'image') {
      const asset = this.app.assetManager.getById(obj.assetId);
      const href = asset ? asset.dataUrl : '';
      const flipScale = `translate(${obj.flipH ? obj.w : 0} ${obj.flipV ? obj.h : 0}) scale(${obj.flipH ? -1 : 1} ${obj.flipV ? -1 : 1})`;
      const imgContent = href
        ? `<image href="${href}" x="0" y="0" width="${obj.w}" height="${obj.h}" preserveAspectRatio="none" transform="${flipScale}" clip-path="url(#imgcrop_${obj.id})"/>`
        : `<rect x="0" y="0" width="${obj.w}" height="${obj.h}" fill="#334155" stroke="#ef4444" stroke-dasharray="6 4"/><text x="${obj.w / 2}" y="${obj.h / 2}" text-anchor="middle" fill="#fff" font-size="13">Thiếu ảnh</text>`;
      return `<g data-id="${obj.id}" opacity="${op}" transform="${transform}">${imgContent}</g>`;
    }

    if (obj.type === 'bubble') {
      const { bodyMarkup, tailMarkup } = this.app.bubbleManager.buildBubbleSvgParts(obj);
      const pad = obj.padding || 14;
      const lines = this.wrapTextLines(obj.text, Math.max(40, obj.w - pad * 2), obj.fontSize || 15);
      const lh = (obj.fontSize || 15) * (obj.lineHeight || 1.35);
      const totalH = lines.length * lh;
      const startY = (obj.h - totalH) / 2 + (obj.fontSize || 15) * 0.82;
      const anchor = obj.textAlign === 'left' ? 'start' : (obj.textAlign === 'right' ? 'end' : 'middle');
      const textX = obj.textAlign === 'left' ? pad : (obj.textAlign === 'right' ? obj.w - pad : obj.w / 2);

      const tspans = lines.map((line, i) =>
        `<tspan x="${textX}" y="${(startY + i * lh).toFixed(1)}">${this.escapeXml(line)}</tspan>`
      ).join('');

      return (
        `<g data-id="${obj.id}" opacity="${op}" transform="${transform}">` +
        `${tailMarkup}${bodyMarkup}` +
        `<text font-family="${this.escapeXml(obj.fontFamily)}" font-size="${obj.fontSize}" font-weight="${obj.fontWeight}" fill="${obj.textColor}" text-anchor="${anchor}">${tspans}</text>` +
        `</g>`
      );
    }

    if (obj.type === 'text') {
      const pad = obj.padding !== undefined ? obj.padding : 10;
      const bgRect = obj.hasBg
        ? `<rect x="0" y="0" width="${obj.w}" height="${obj.h}" rx="${obj.cornerRadius || 0}" fill="${obj.bgColor || '#ffffff'}" fill-opacity="${obj.bgOpacity ?? 1}" stroke="${obj.borderWidth > 0 ? (obj.borderColor || '#111111') : 'none'}" stroke-width="${obj.borderWidth || 0}"/>`
        : `<rect x="0" y="0" width="${obj.w}" height="${obj.h}" fill="transparent"/>`;
      const lines = this.wrapTextLines(obj.text, Math.max(40, obj.w - pad * 2), obj.fontSize || 18);
      const lh = (obj.fontSize || 18) * (obj.lineHeight || 1.35);
      const totalH = lines.length * lh;
      const startY = (obj.h - totalH) / 2 + (obj.fontSize || 18) * 0.82;
      const anchor = obj.textAlign === 'left' ? 'start' : (obj.textAlign === 'right' ? 'end' : 'middle');
      const textX = obj.textAlign === 'left' ? pad : (obj.textAlign === 'right' ? obj.w - pad : obj.w / 2);
      const tspans = lines.map((line, i) =>
        `<tspan x="${textX}" y="${(startY + i * lh).toFixed(1)}">${this.escapeXml(line)}</tspan>`
      ).join('');
      const fStyle = obj.fontStyle === 'italic' ? ' font-style="italic"' : '';
      return (
        `<g data-id="${obj.id}" opacity="${op}" transform="${transform}">` +
        `${bgRect}` +
        `<text font-family="${this.escapeXml(obj.fontFamily || 'sans-serif')}" font-size="${obj.fontSize || 18}" font-weight="${obj.fontWeight || '600'}"${fStyle} fill="${obj.textColor || '#111111'}" text-anchor="${anchor}">${tspans}</text>` +
        `</g>`
      );
    }

    if (obj.type === 'sfx') {
      const skew = obj.skew ? ` skewX(${obj.skew})` : '';
      const fillPaint = obj.useGradient ? `url(#grad_${obj.id})` : obj.color;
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
        `<g data-id="${obj.id}" opacity="${op}" transform="${transform}">` +
        `${bgMarkup}<g transform="translate(0 0)${skew}">${shadowTag}${doubleOutline}${mainText}</g></g>`
      );
    }

    if (obj.type === 'gfx') {
      const markup = this.app.graphicEffectManager.buildGfxSvgMarkup(obj);
      return `<g data-id="${obj.id}" opacity="${op}" transform="${transform}">${markup}</g>`;
    }

    return '';
  }

  /**
   * Builds standalone SVG string for a page (used both for live canvas and high-DPI export)
   */
  buildPageSvgString(page, options = { showSelection: true, transparentBg: false }) {
    const defs = [];
    const layers = [];

    const panels = page.objects.filter(o => o.type === 'panel');
    const panelIds = new Set(panels.map(p => p.id));

    // 1. Register clipPaths for panels (strict + partial pop-out modes) and image crops
    panels.forEach(panel => {
      const cx = panel.x + panel.w / 2;
      const cy = panel.y + panel.h / 2;
      const tf = panel.rotation ? ` transform="rotate(${panel.rotation} ${cx} ${cy})"` : '';
      defs.push(`<clipPath id="clip_${panel.id}">${this.panelShapePath(panel, true, tf)}</clipPath>`);
      ['pop-top', 'pop-bottom', 'pop-left', 'pop-right'].forEach(mode => {
        defs.push(`<clipPath id="clip_${panel.id}_${mode}">${this.panelExtendedClipPath(panel, mode, tf)}</clipPath>`);
      });
    });

    page.objects.forEach(obj => {
      if (obj.type === 'image') {
        const ct = (obj.cropTop || 0) / 100 * obj.h;
        const cb = (obj.cropBottom || 0) / 100 * obj.h;
        const cl = (obj.cropLeft || 0) / 100 * obj.w;
        const cr = (obj.cropRight || 0) / 100 * obj.w;
        const cw = Math.max(1, obj.w - cl - cr);
        const ch = Math.max(1, obj.h - ct - cb);
        defs.push(`<clipPath id="imgcrop_${obj.id}"><rect x="${cl}" y="${ct}" width="${cw}" height="${ch}"/></clipPath>`);
      }
      if (obj.type === 'sfx' && obj.useGradient) {
        defs.push(
          `<linearGradient id="grad_${obj.id}" x1="0%" y1="0%" x2="0%" y2="100%">` +
          `<stop offset="0%" stop-color="${obj.color}"/>` +
          `<stop offset="100%" stop-color="${obj.gradientEnd || '#ffffff'}"/>` +
          `</linearGradient>`
        );
      }
    });

    // Background
    if (!options.transparentBg) {
      layers.push(`<rect x="0" y="0" width="${page.width}" height="${page.height}" fill="${page.background || '#ffffff'}"/>`);
    }

    // 2. Render Each Panel in Two-Pass Architecture:
    //    Pass A: Panel Background Fill
    //    Pass B: Clipped Children (Background -> Character -> Object -> Bubble -> Effect)
    //    Pass C: Panel Border / Frame ON TOP of clipped content
    //    Pass D: Pop-Out / Break-Frame Children ABOVE the Panel Border
    panels.forEach(panel => {
      if (panel.visible === false) return;
      const cx = panel.x + panel.w / 2;
      const cy = panel.y + panel.h / 2;
      const rot = panel.rotation ? `rotate(${panel.rotation} ${cx} ${cy})` : '';
      const transform = `${rot} translate(${panel.x} ${panel.y})`.trim();
      const op = panel.opacity !== undefined ? panel.opacity : 1;
      const dash = panel.borderStyle === 'dashed' ? 'stroke-dasharray="10 6"' :
                   panel.borderStyle === 'dotted' ? 'stroke-dasharray="3 5"' : '';

      const makeShape = (fillVal, strokeVal, swVal) => {
        if (panel.points && panel.points.length >= 3) {
          const pts = panel.points.map(([px, py]) => `${(px * panel.w).toFixed(1)},${(py * panel.h).toFixed(1)}`).join(' ');
          return `<polygon points="${pts}" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${swVal}" ${dash}/>`;
        }
        return `<rect x="0" y="0" width="${panel.w}" height="${panel.h}" rx="${panel.cornerRadius || 0}" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${swVal}" ${dash}/>`;
      };

      // Pass A: Panel Fill (clickable background of panel)
      layers.push(`<g data-id="${panel.id}" opacity="${op}" transform="${transform}">${makeShape(panel.fill || '#f8fafc', 'none', 0)}</g>`);

      // Gather children belonging to this panel
      const children = page.objects.filter(o => o.type !== 'panel' && o.panelId === panel.id && o.visible !== false);
      const clippedChildren = children.filter(c => !c.overflowMode || c.overflowMode === 'clipped');
      const popOutChildren = children.filter(c => c.overflowMode && c.overflowMode !== 'clipped');

      // Pass B: Clipped Children strictly masked inside the panel
      if (clippedChildren.length) {
        const clipAttr = panel.clipping !== false ? ` clip-path="url(#clip_${panel.id})"` : '';
        layers.push(`<g${clipAttr}>${clippedChildren.map(c => this._renderChildObjectSvg(c)).join('')}</g>`);
      }

      // Pass C: Panel Border Frame ON TOP of clipped content (pointer-events="none" so inner content remains clickable)
      if ((panel.borderWidth ?? 3) > 0) {
        layers.push(`<g opacity="${op}" transform="${transform}" pointer-events="none">${makeShape('none', panel.borderColor || '#111111', panel.borderWidth ?? 3)}</g>`);
      }

      // Pass D: Pop-Out / Break-Frame Children rendered ABOVE the Panel Frame
      popOutChildren.forEach(c => {
        if (c.overflowMode === 'break-all' || panel.clipping === false) {
          layers.push(this._renderChildObjectSvg(c));
        } else {
          layers.push(`<g clip-path="url(#clip_${panel.id}_${c.overflowMode})">${this._renderChildObjectSvg(c)}</g>`);
        }
      });
    });

    // 3. Free Page-Level Objects (not assigned to any panel)
    const freeObjs = page.objects.filter(o => o.type !== 'panel' && (!o.panelId || !panelIds.has(o.panelId)));
    freeObjs.forEach(o => {
      layers.push(this._renderChildObjectSvg(o));
    });

    // 4. Selection Overlay, Active Panel Halo & Snap Guides (editor only)
    let overlay = '';
    if (options.showSelection) {
      // Active Panel Subtle Gold Halo
      if (this.app.activePanelId) {
        const ap = panels.find(p => p.id === this.app.activePanelId && p.visible !== false);
        if (ap) {
          const cx = ap.x + ap.w / 2;
          const cy = ap.y + ap.h / 2;
          const rot = ap.rotation ? `rotate(${ap.rotation} ${cx} ${cy})` : '';
          overlay += `<g transform="${rot} translate(${ap.x} ${ap.y})" pointer-events="none">` +
            `<rect x="-4" y="-4" width="${ap.w + 8}" height="${ap.h + 8}" rx="${(ap.cornerRadius || 0) + 3}" fill="none" stroke="#f5c518" stroke-width="2" stroke-dasharray="6 4" opacity="0.85"/>` +
            `<rect x="0" y="-22" width="84" height="18" rx="4" fill="#f5c518"/>` +
            `<text x="42" y="-9" text-anchor="middle" font-size="10.5" font-weight="800" fill="#111">${this.escapeXml(ap.name)}</text>` +
            `</g>`;
        }
      }

      // Snap Guides
      this.guides.forEach(g => {
        if (g.type === 'v') {
          overlay += `<line x1="${g.pos}" y1="0" x2="${g.pos}" y2="${page.height}" stroke="#4f9cff" stroke-width="1.2" stroke-dasharray="5 4"/>`;
        } else {
          overlay += `<line x1="0" y1="${g.pos}" x2="${page.width}" y2="${g.pos}" stroke="#4f9cff" stroke-width="1.2" stroke-dasharray="5 4"/>`;
        }
      });

      this.app.selectedIds.forEach(id => {
        const obj = page.objects.find(o => o.id === id);
        if (!obj) return;
        const cx = obj.x + obj.w / 2;
        const cy = obj.y + obj.h / 2;
        const rot = obj.rotation ? `rotate(${obj.rotation} ${cx} ${cy})` : '';
        const lockStroke = obj.locked ? '#ef5350' : '#4f9cff';

        overlay += `<g transform="${rot} translate(${obj.x} ${obj.y})">`;
        if (!obj.locked && obj.type !== 'panel') {
          overlay += `<rect data-id="${obj.id}" x="0" y="0" width="${obj.w}" height="${obj.h}" fill="none" stroke="transparent" stroke-width="14" style="cursor:move"/>`;
        }
        overlay += `<rect x="0" y="0" width="${obj.w}" height="${obj.h}" fill="none" stroke="${lockStroke}" stroke-width="1.8" stroke-dasharray="${obj.locked ? '4 4' : 'none'}" pointer-events="none"/>`;

        if (!obj.locked && this.app.selectedIds.length === 1) {
          const handles = [
            ['nw', 0, 0], ['n', obj.w / 2, 0], ['ne', obj.w, 0],
            ['e', obj.w, obj.h / 2], ['se', obj.w, obj.h], ['s', obj.w / 2, obj.h],
            ['sw', 0, obj.h], ['w', 0, obj.h / 2]
          ];
          handles.forEach(([dir, hx, hy]) => {
            overlay += `<rect data-handle="${dir}" data-target="${obj.id}" x="${hx - 5}" y="${hy - 5}" width="10" height="10" rx="2" fill="#ffffff" stroke="#4f9cff" stroke-width="2" style="cursor:${dir}-resize"/>`;
          });
          // Rotation handle
          overlay += `<line x1="${obj.w / 2}" y1="0" x2="${obj.w / 2}" y2="-26" stroke="#4f9cff" stroke-width="1.6"/>`;
          overlay += `<circle data-handle="rotate" data-target="${obj.id}" cx="${obj.w / 2}" cy="-28" r="6" fill="#f5c518" stroke="#111" stroke-width="1.5" style="cursor:grab"/>`;

          // Draggable Speech Bubble Tail Handle
          if (obj.type === 'bubble' && obj.hasTail) {
            const tx = obj.tailX ?? obj.w * 0.25;
            const ty = obj.tailY ?? obj.h + 42;
            overlay += `<circle data-handle="tail" data-target="${obj.id}" cx="${tx}" cy="${ty}" r="7" fill="#38bdf8" stroke="#111" stroke-width="2" style="cursor:move"/>`;
          }

          // Polygon Vertex Handles
          if (obj.type === 'panel' && this.editingPolygonId === obj.id && obj.points) {
            obj.points.forEach(([px, py], idx) => {
              overlay += `<circle data-handle="vertex" data-vertex="${idx}" data-target="${obj.id}" cx="${px * obj.w}" cy="${py * obj.h}" r="7" fill="#f5c518" stroke="#111" stroke-width="2" style="cursor:move"/>`;
            });
          }
        }
        overlay += `</g>`;
      });
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${page.width}" height="${page.height}" viewBox="0 0 ${page.width} ${page.height}"><defs>${defs.join('')}</defs>${layers.join('')}${overlay}</svg>`;
  }

  render() {
    const page = this.app.projectManager.getCurrentPage();
    if (!page) return;
    this.svg.setAttribute('width', page.width);
    this.svg.setAttribute('height', page.height);
    this.svg.setAttribute('viewBox', `0 0 ${page.width} ${page.height}`);

    const fullSvg = this.buildPageSvgString(page, { showSelection: true, transparentBg: false });
    const innerMatch = fullSvg.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
    this.svg.innerHTML = innerMatch ? innerMatch[1] : '';
    this.applyViewportTransform();
  }

  applyViewportTransform() {
    this.stage.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    document.getElementById('zoom-label').textContent = Math.round(this.zoom * 100) + '%';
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

  screenToPage(clientX, clientY) {
    const rect = this.viewport.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.panX) / this.zoom,
      y: (clientY - rect.top - this.panY) / this.zoom
    };
  }

  setPanMode(enabled) {
    this.panMode = !!enabled;
    this.viewport.classList.toggle('pan-mode', this.panMode);
  }

  _bindEvents() {
    // Wheel Zoom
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

    // Drag & Drop from Left Library onto Canvas
    this.viewport.addEventListener('dragover', (e) => e.preventDefault());
    this.viewport.addEventListener('drop', (e) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('application/comic-item');
      if (!raw) return;
      const item = JSON.parse(raw);
      const pt = this.screenToPage(e.clientX, e.clientY);
      this.app.handleCanvasDrop(item, pt.x, pt.y);
    });

    // Pointer Down
    this.viewport.addEventListener('mousedown', (e) => {
      if (e.target === this.inlineEditor || e.target.closest('#canvas-nav-dock')) return;
      this.closeInlineEditor();

      if (e.button === 1 || (e.button === 0 && (this.app.spacePressed || this.panMode))) {
        this.dragState = { mode: 'pan', startX: e.clientX, startY: e.clientY, origPanX: this.panX, origPanY: this.panY, moved: false };
        this.viewport.classList.add('panning');
        return;
      }
      if (e.button !== 0) return;

      const handleEl = e.target.closest('[data-handle]');
      if (handleEl) {
        const handle = handleEl.getAttribute('data-handle');
        const targetId = handleEl.getAttribute('data-target');
        const obj = this.app.projectManager.getObjectById(targetId);
        if (!obj || obj.locked) return;
        const pt = this.screenToPage(e.clientX, e.clientY);
        this.dragState = {
          mode: handle === 'rotate' ? 'rotate' : (handle === 'tail' ? 'tail' : (handle === 'vertex' ? 'vertex' : 'resize')),
          handle,
          vertexIdx: parseInt(handleEl.getAttribute('data-vertex'), 10),
          obj,
          startPt: pt,
          orig: JSON.parse(JSON.stringify(obj)),
          moved: false
        };
        return;
      }

      const objEl = e.target.closest('[data-id]');
      if (objEl) {
        const id = objEl.getAttribute('data-id');
        const clicked = this.app.projectManager.getObjectById(id);
        if (!clicked) return;

        // Sync active panel context whenever clicking a panel or a child inside a panel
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

        if (e.shiftKey) {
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
          const pt = this.screenToPage(e.clientX, e.clientY);
          this.dragState = {
            mode: 'move',
            startPt: pt,
            items: Array.from(moveMap.values()).map(o => ({ obj: o, origX: o.x, origY: o.y })),
            moved: false
          };
        }
      } else {
        this.editingPolygonId = null;
        this.app.selectObjects([]);
        // Kéo ở vùng nền trống bên ngoài trang sẽ tự động di chuyển (Pan) trang
        this.dragState = { mode: 'pan', startX: e.clientX, startY: e.clientY, origPanX: this.panX, origPanY: this.panY, moved: false };
        this.viewport.classList.add('panning');
      }
    });

    // Double click for inline Vietnamese text editing
    this.viewport.addEventListener('dblclick', (e) => {
      const objEl = e.target.closest('[data-id]');
      if (!objEl) return;
      const obj = this.app.projectManager.getObjectById(objEl.getAttribute('data-id'));
      if (obj && (obj.type === 'bubble' || obj.type === 'text' || obj.type === 'sfx') && !obj.locked) {
        this.openInlineEditor(obj);
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.dragState) return;
      const st = this.dragState;

      if (st.mode === 'pan') {
        this.panX = st.origPanX + (e.clientX - st.startX);
        this.panY = st.origPanY + (e.clientY - st.startY);
        this.applyViewportTransform();
        return;
      }

      const pt = this.screenToPage(e.clientX, e.clientY);
      const dx = pt.x - st.startPt.x;
      const dy = pt.y - st.startPt.y;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) st.moved = true;

      if (st.mode === 'move') {
        this.guides = [];
        const first = st.items[0];
        let nx = first.origX + dx;
        let ny = first.origY + dy;

        if (this.snapToGrid) {
          nx = Math.round(nx / this.gridSize) * this.gridSize;
          ny = Math.round(ny / this.gridSize) * this.gridSize;
        }
        if (this.snapToObjects && st.items.length === 1) {
          const snapped = this._snapToPeers(first.obj, nx, ny);
          nx = snapped.x;
          ny = snapped.y;
        }

        const appliedDx = nx - first.origX;
        const appliedDy = ny - first.origY;
        st.items.forEach(item => {
          item.obj.x = Math.round(item.origX + appliedDx);
          item.obj.y = Math.round(item.origY + appliedDy);
        });
        this.render();
      } else if (st.mode === 'resize') {
        const o = st.obj, orig = st.orig;
        let x = orig.x, y = orig.y, w = orig.w, h = orig.h;
        if (st.handle.includes('e')) w = Math.max(24, orig.w + dx);
        if (st.handle.includes('s')) h = Math.max(24, orig.h + dy);
        if (st.handle.includes('w')) { w = Math.max(24, orig.w - dx); x = orig.x + (orig.w - w); }
        if (st.handle.includes('n')) { h = Math.max(24, orig.h - dy); y = orig.y + (orig.h - h); }
        if (o.type === 'image' && o.lockAspect && orig.w && orig.h) {
          const ratio = orig.w / orig.h;
          if (st.handle.includes('e') || st.handle.includes('w')) h = Math.round(w / ratio);
          else w = Math.round(h * ratio);
        }
        o.x = Math.round(x); o.y = Math.round(y);
        o.w = Math.round(w); o.h = Math.round(h);
        this.render();
      } else if (st.mode === 'rotate') {
        const o = st.obj;
        const cx = o.x + o.w / 2;
        const cy = o.y + o.h / 2;
        const angle = Math.atan2(pt.y - cy, pt.x - cx) * (180 / Math.PI) + 90;
        o.rotation = Math.round(e.shiftKey ? Math.round(angle / 15) * 15 : angle);
        this.render();
      } else if (st.mode === 'tail') {
        const o = st.obj;
        o.tailX = Math.round(pt.x - o.x);
        o.tailY = Math.round(pt.y - o.y);
        this.render();
      } else if (st.mode === 'vertex') {
        const o = st.obj;
        const rx = Math.max(0, Math.min(1, (pt.x - o.x) / o.w));
        const ry = Math.max(0, Math.min(1, (pt.y - o.y) / o.h));
        o.points[st.vertexIdx] = [Number(rx.toFixed(3)), Number(ry.toFixed(3))];
        this.render();
      }
    });

    window.addEventListener('mouseup', () => {
      if (!this.dragState) return;
      const st = this.dragState;
      this.dragState = null;
      this.guides = [];
      this.viewport.classList.remove('panning');
      if (st.moved) {
        this.app.commitChange('Chỉnh sửa đối tượng');
      } else {
        this.render();
      }
    });

    // Touch support for Mobile & Tablet (1-finger drag/select/resize, 2-finger pinch zoom & pan)
    let touchPinch = null;
    const dist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const mid = (t1, t2) => ({ x: (t1.clientX + t2.clientX) / 2, y: (t1.clientY + t2.clientY) / 2 });

    this.viewport.addEventListener('touchstart', (e) => {
      if (e.target === this.inlineEditor || e.target.closest('#canvas-nav-dock')) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        this.dragState = null;
        const m = mid(e.touches[0], e.touches[1]);
        touchPinch = {
          dist: dist(e.touches[0], e.touches[1]),
          zoom: this.zoom,
          midX: m.x,
          midY: m.y,
          panX: this.panX,
          panY: this.panY
        };
      } else if (e.touches.length === 1) {
        touchPinch = null;
        const t = e.touches[0];
        const fakeDown = new MouseEvent('mousedown', {
          bubbles: true, cancelable: true, button: 0,
          clientX: t.clientX, clientY: t.clientY
        });
        e.target.dispatchEvent(fakeDown);
      }
    }, { passive: false });

    this.viewport.addEventListener('touchmove', (e) => {
      if (e.target === this.inlineEditor) return;
      if (e.touches.length === 2 && touchPinch) {
        e.preventDefault();
        const curDist = dist(e.touches[0], e.touches[1]);
        const curMid = mid(e.touches[0], e.touches[1]);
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
        window.dispatchEvent(new MouseEvent('mousemove', {
          bubbles: true, cancelable: true,
          clientX: t.clientX, clientY: t.clientY
        }));
      }
    }, { passive: false });

    this.viewport.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) touchPinch = null;
      if (e.touches.length === 0 && this.dragState) {
        window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      }
    });
  }

  _snapToPeers(obj, x, y) {
    const page = this.app.projectManager.getCurrentPage();
    const threshold = 6;
    let sx = x, sy = y;
    const myXs = [x, x + obj.w / 2, x + obj.w];
    const myYs = [y, y + obj.h / 2, y + obj.h];

    for (const peer of page.objects) {
      if (peer.id === obj.id || !peer.visible) continue;
      const pXs = [peer.x, peer.x + peer.w / 2, peer.x + peer.w];
      const pYs = [peer.y, peer.y + peer.h / 2, peer.y + peer.h];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          if (Math.abs(myXs[i] - pXs[j]) <= threshold) {
            sx = x + (pXs[j] - myXs[i]);
            this.guides.push({ type: 'v', pos: pXs[j] });
          }
          if (Math.abs(myYs[i] - pYs[j]) <= threshold) {
            sy = y + (pYs[j] - myYs[i]);
            this.guides.push({ type: 'h', pos: pYs[j] });
          }
        }
      }
    }
    return { x: sx, y: sy };
  }

  openInlineEditor(obj) {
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
    const newText = this.inlineEditor.innerText.replace(/\r/g, '').trim();
    if (newText !== this.editingTextObj.text) {
      this.editingTextObj.text = newText;
      this.app.commitChange('Sửa văn bản');
    }
    this.editingTextObj = null;
    this.inlineEditor.classList.add('hidden');
  }
}
