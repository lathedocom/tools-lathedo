// js/canvas-engine.js
'use strict';

/* ============================================================================
6. CANVAS ENGINE
   ============================================================================ */
const BLEND_MODES = [
  ['source-over', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'],
  ['overlay', 'Overlay'], ['soft-light', 'Soft Light'], ['hard-light', 'Hard Light'],
  ['darken', 'Darken'], ['lighten', 'Lighten'], ['color-dodge', 'Color Dodge'],
  ['color-burn', 'Color Burn'], ['difference', 'Difference'], ['exclusion', 'Exclusion'],
  ['hue', 'Hue'], ['saturation', 'Saturation'], ['color', 'Color'], ['luminosity', 'Luminosity']
];

class CanvasEngine {
  constructor(canvas, app) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.app = app;
    this.zoom = 1; this.panX = 0; this.panY = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.snapLines = []; this.showGrid = false; this.showSafe = false; this.showRulers = false;
    this.rulerSize = 22; this.activeGuide = null; this.cropRect = null; this._raf = null;
    this.cursor = { x: 0, y: 0, visible: false };
    this.rulerCursor = { x: 0, y: 0, visible: false };
    this._docBuffer = document.createElement('canvas');
    this._docDirty = true;
    this._checkerPattern = null;
    this._maskCache = new Map();
    this._strokeCache = new Map();
    this._adjCompCanvas = document.createElement('canvas');
    this._adjSnapCanvas = document.createElement('canvas');
  }
  clearLayerCaches() {
    for (const c of this._maskCache.values()) { c.width = 0; c.height = 0; }
    this._maskCache.clear();
    for (const c of this._strokeCache.values()) { c.width = 0; c.height = 0; }
    this._strokeCache.clear();
  }
  resizeViewport() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(rect.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * this.dpr));
    this.requestRender();
  }
  fitToScreen() {
    const doc = this.app.doc; if (!doc) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const padX = Utils.isMobile() ? 24 : 72, padY = Utils.isMobile() ? 88 : 80;
    this.zoom = Utils.clamp(Math.min((rect.width - padX) / doc.width, (rect.height - padY) / doc.height), 0.05, 4);
    this.panX = (rect.width - doc.width * this.zoom) / 2;
    this.panY = (rect.height - doc.height * this.zoom) / 2 - (Utils.isMobile() ? 10 : 0);
    this.updateZoomLabel(); this.requestRender();
  }
  setZoom(newZoom, cx, cy) {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const x = cx ?? rect.width / 2, y = cy ?? rect.height / 2;
    const docX = (x - this.panX) / this.zoom, docY = (y - this.panY) / this.zoom;
    this.zoom = Utils.clamp(newZoom, 0.08, 8);
    this.panX = x - docX * this.zoom; this.panY = y - docY * this.zoom;
    this.updateZoomLabel(); this.requestRender();
  }
  updateZoomLabel() { const el = document.getElementById('zoom-label'); if (el) el.textContent = Math.round(this.zoom * 100) + '%'; }
  screenToDoc(sx, sy) { const r = this.canvas.getBoundingClientRect(); return { x: (sx - r.left - this.panX) / this.zoom, y: (sy - r.top - this.panY) / this.zoom }; }
  docToScreen(dx, dy) { return { x: dx * this.zoom + this.panX, y: dy * this.zoom + this.panY }; }
  requestRender() {
    this._docDirty = true;
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); });
  }
  requestOverlayRender() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this.render(); });
  }
  getCheckerPattern(ctx) {
    if (this._checkerPattern) return this._checkerPattern;
    const p = document.createElement('canvas'); p.width = 32; p.height = 32;
    const pCtx = p.getContext('2d');
    pCtx.fillStyle = '#cccccc'; pCtx.fillRect(0, 0, 32, 32);
    pCtx.fillStyle = '#999999'; pCtx.fillRect(0, 0, 16, 16); pCtx.fillRect(16, 16, 16, 16);
    this._checkerPattern = ctx.createPattern(p, 'repeat');
    return this._checkerPattern;
  }

  renderDocumentToContext(ctx, doc, opts = {}) {
    const { transparentBg = false, onlyLayerId = null, forExport = false, exportScale = 1 } = opts;
    const hasAdj = !onlyLayerId && doc.layers.some(l => l.visible && l.type === 'adjustment');

    // Nếu có Adjustment Layer, tái sử dụng buffer tổng hợp và hạ độ phân giải khi đang kéo thả
    let targetCtx = ctx, compCanvas = null, compScale = 1;
    if (hasAdj) {
      const isFast = !forExport && this.app.imgProc.fastPreview;
      const maxDim = forExport
        ? Math.max(doc.width, doc.height)
        : (isFast ? (Utils.isMobile() ? 360 : 480) : (Utils.isMobile() ? 640 : 960));
      compScale = Math.min(1, maxDim / Math.max(1, doc.width, doc.height));
      compCanvas = forExport ? document.createElement('canvas') : this._adjCompCanvas;
      const cw = Math.max(1, Math.round(doc.width * compScale));
      const ch = Math.max(1, Math.round(doc.height * compScale));
      if (compCanvas.width !== cw || compCanvas.height !== ch) { compCanvas.width = cw; compCanvas.height = ch; }
      targetCtx = compCanvas.getContext('2d', { willReadFrequently: true });
      targetCtx.setTransform(1, 0, 0, 1, 0, 0);
      targetCtx.clearRect(0, 0, cw, ch);
      targetCtx.save();
      targetCtx.scale(compScale, compScale);
    }

    if (!transparentBg && !onlyLayerId) {
      const bg = doc.bg || { type: 'solid', color: '#ffffff' };
      if (bg.type === 'gradient') {
        const rad = Utils.degToRad(bg.angle ?? 135), cx = doc.width / 2, cy = doc.height / 2, r = Math.hypot(doc.width, doc.height) / 2;
        const g = targetCtx.createLinearGradient(cx - Math.cos(rad) * r, cy - Math.sin(rad) * r, cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
        g.addColorStop(0, bg.color || '#111827'); g.addColorStop(1, bg.color2 || '#1e3a8a');
        targetCtx.fillStyle = g; targetCtx.fillRect(0, 0, doc.width, doc.height);
      } else if (bg.type !== 'transparent') {
        targetCtx.fillStyle = bg.color || '#ffffff'; targetCtx.fillRect(0, 0, doc.width, doc.height);
      }
    }

    for (const layer of doc.layers) {
      if (!layer.visible) continue;
      if (onlyLayerId && layer.id !== onlyLayerId) continue;

      if (layer.type === 'adjustment') {
        if (!compCanvas) continue;
        const cw = compCanvas.width, ch = compCanvas.height;
        const snap = forExport ? document.createElement('canvas') : this._adjSnapCanvas;
        if (snap.width !== cw || snap.height !== ch) { snap.width = cw; snap.height = ch; }
        const snapCtx = snap.getContext('2d');
        snapCtx.clearRect(0, 0, cw, ch);
        snapCtx.drawImage(compCanvas, 0, 0);

        const adjKeyLayer = { ...layer, id: layer.id + '_live_' + Date.now() };
        const processed = this.app.imgProc.getProcessedCanvas(adjKeyLayer, snap, forExport);
        for (const [k, oldC] of this.app.imgProc.processedCache.entries()) {
          if (k.startsWith(layer.id + '_live_')) {
            if (oldC !== processed) { oldC.width = 0; oldC.height = 0; }
            this.app.imgProc.processedCache.delete(k);
          }
        }

        // Nếu có Blend Mode khác Normal, hòa trộn vào snap trước khi nội suy theo Mask & Opacity
        let blended = processed;
        if (layer.blendMode && layer.blendMode !== 'source-over') {
          const bCan = document.createElement('canvas'); bCan.width = cw; bCan.height = ch;
          const bCtx = bCan.getContext('2d');
          bCtx.drawImage(snap, 0, 0);
          bCtx.globalCompositeOperation = layer.blendMode;
          bCtx.drawImage(processed, 0, 0, cw, ch);
          bCtx.globalCompositeOperation = 'destination-in';
          bCtx.drawImage(snap, 0, 0);
          blended = bCan;
        }

        const op = Utils.clamp(layer.opacity ?? 1, 0, 1);
        const hasAdjMask = !!(layer.mask && layer.mask.enabled);

        targetCtx.save();
        targetCtx.setTransform(1, 0, 0, 1, 0, 0);
        if (!hasAdjMask && op >= 0.999) {
          targetCtx.clearRect(0, 0, cw, ch);
          targetCtx.drawImage(blended, 0, 0, cw, ch);
        } else {
          // Nội suy tuyến tính chính xác: snap * (1 - m) + blended * m (không nhân đôi alpha)
          const factorCanvas = document.createElement('canvas'); factorCanvas.width = cw; factorCanvas.height = ch;
          const fCtx = factorCanvas.getContext('2d');
          fCtx.fillStyle = `rgba(255,255,255,${op})`;
          fCtx.fillRect(0, 0, cw, ch);
          const mFactor = hasAdjMask ? this.applyMaskToCanvas(factorCanvas, layer.mask) : factorCanvas;

          const maskedAdj = document.createElement('canvas'); maskedAdj.width = cw; maskedAdj.height = ch;
          const maCtx = maskedAdj.getContext('2d');
          maCtx.drawImage(blended, 0, 0, cw, ch);
          maCtx.globalCompositeOperation = 'destination-in';
          maCtx.drawImage(mFactor, 0, 0);

          targetCtx.clearRect(0, 0, cw, ch);
          targetCtx.drawImage(snap, 0, 0);
          targetCtx.globalCompositeOperation = 'destination-out';
          targetCtx.drawImage(mFactor, 0, 0);
          targetCtx.globalCompositeOperation = 'lighter';
          targetCtx.drawImage(maskedAdj, 0, 0);
        }
        targetCtx.restore();
        continue;
      }

      targetCtx.save();
      targetCtx.globalAlpha = Utils.clamp(layer.opacity ?? 1, 0, 1);
      targetCtx.globalCompositeOperation = layer.blendMode || 'source-over';
      targetCtx.translate(layer.x, layer.y);
      targetCtx.rotate(Utils.degToRad(layer.rotation || 0));
      targetCtx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
      if (layer.skewX || layer.skewY) {
        targetCtx.transform(1, Math.tan(Utils.degToRad(layer.skewY || 0)), Math.tan(Utils.degToRad(layer.skewX || 0)), 1, 0, 0);
      }

      const hasPersp = !!(layer.type !== 'drawing' && ((layer.perspX || 0) !== 0 || (layer.perspY || 0) !== 0));
      const hasMask = !!(layer.mask && layer.mask.enabled && layer.type !== 'drawing');
      const targetScale = forExport ? Math.max(1, exportScale) : 1;

      if (hasPersp) {
        const packed = this.renderLayerToBuffer(layer, forExport, targetScale, hasMask);
        if (packed) this.drawPerspectiveCanvas(targetCtx, packed.canvas, layer.width, layer.height, layer.perspX || 0, layer.perspY || 0, forExport, packed.padDoc);
      } else if (hasMask) {
        const maskedCanvas = this.renderMaskedLayerBuffer(layer, forExport, targetScale);
        if (maskedCanvas) this.drawStyledImage(targetCtx, layer, maskedCanvas, true);
      } else if (layer.type === 'image') {
        if (layer._liveCanvas) {
          this.drawStyledImage(targetCtx, layer, layer._liveCanvas);
        } else {
          const img = this.app.imgProc.imageCache.get(layer.src);
          if (img) {
            const proc = this.app.imgProc.getProcessedCanvas(layer, img, forExport);
            this.drawStyledImage(targetCtx, layer, proc);
          } else if (layer.src) {
            this.app.imgProc.loadImage(layer.src).then(() => this.requestRender()).catch(() => {});
          }
        }
      } else if (layer.type === 'shape') ShapeEngine.draw(targetCtx, layer);
      else if (layer.type === 'text') TextEngine.draw(targetCtx, layer);
      else if (layer.type === 'drawing') this.drawStrokes(targetCtx, layer);
      targetCtx.restore();
    }

    if (compCanvas) {
      targetCtx.restore();
      ctx.drawImage(compCanvas, 0, 0, doc.width, doc.height);
    }
  }

  drawStyledImage(ctx, layer, sourceCanvas, skipRectStroke = false) {
    const st = layer.style || {};
    const hw = layer.width / 2, hh = layer.height / 2;

    if ((st.glowBlur || 0) > 0) {
      ctx.save();
      ctx.shadowColor = st.glowColor || '#45D968';
      ctx.shadowBlur = st.glowBlur;
      ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
      ctx.drawImage(sourceCanvas, -hw, -hh, layer.width, layer.height);
      ctx.restore();
    }
    ctx.save();
    if ((st.shadowBlur || 0) > 0 || st.shadowX || st.shadowY) {
      ctx.shadowColor = st.shadowColor || 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = st.shadowBlur || 0;
      ctx.shadowOffsetX = st.shadowX || 0;
      ctx.shadowOffsetY = st.shadowY || 0;
    }
    ctx.drawImage(sourceCanvas, -hw, -hh, layer.width, layer.height);
    ctx.restore();

    if (!skipRectStroke && layer.type === 'image' && (st.strokeWidth || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = st.strokeColor || '#ffffff';
      ctx.lineWidth = st.strokeWidth;
      ctx.strokeRect(-hw, -hh, layer.width, layer.height);
      ctx.restore();
    }
  }

  renderMaskedLayerBuffer(layer, forExport = false, targetScale = 1) {
    const isFast = !forExport && this.app.imgProc.fastPreview;
    let bw = Math.max(1, Math.round(layer.width * targetScale)), bh = Math.max(1, Math.round(layer.height * targetScale));
    let scale = targetScale;
    const maxBuf = isFast
      ? (Utils.isMobile() ? 384 : 512)
      : (Utils.isMobile() ? 640 : 900);
    if (!forExport && Math.max(bw, bh) > maxBuf) {
      scale = maxBuf / Math.max(layer.width, layer.height);
      bw = Math.max(1, Math.round(layer.width * scale));
      bh = Math.max(1, Math.round(layer.height * scale));
    }

    // Tạo khóa cache cho Layer có Mask để không phải vẽ lại khi đang thao tác Layer khác
    let cacheKey = null;
    if (!forExport && !layer._liveCanvas) {
      const m = layer.mask || {};
      const mPts = (m.strokes || []).reduce((sum, s) => sum + (s.points?.length || 0), 0);
      const baseSig = m.baseDataUrl ? m.baseDataUrl.length : 0;
      const contentSig = layer.type === 'image'
        ? `${layer.src?.length || 0}:${layer.compareOriginal ? 1 : 0}:${JSON.stringify(layer.adjustments || {})}`
        : `${layer.text || ''}:${layer.color || ''}:${layer.fill || ''}:${layer.strokeWidth || 0}`;
      cacheKey = `${layer.id}|${bw}x${bh}|${m.inverted ? 1 : 0}|${baseSig}|${(m.strokes || []).length}:${mPts}|${contentSig}`;
      if (this._maskCache.has(cacheKey)) return this._maskCache.get(cacheKey);
    }

    const buf = document.createElement('canvas');
    buf.width = bw; buf.height = bh;
    const bCtx = buf.getContext('2d');
    bCtx.save();
    bCtx.translate(bw / 2, bh / 2);
    bCtx.scale(scale, scale);

    if (layer.type === 'image') {
      if (layer._liveCanvas) {
        bCtx.drawImage(layer._liveCanvas, -layer.width / 2, -layer.height / 2, layer.width, layer.height);
      } else {
        const img = this.app.imgProc.imageCache.get(layer.src);
        if (!img) { if (layer.src) this.app.imgProc.loadImage(layer.src).then(() => this.requestRender()).catch(() => {}); return null; }
        bCtx.drawImage(this.app.imgProc.getProcessedCanvas(layer, img, forExport), -layer.width / 2, -layer.height / 2, layer.width, layer.height);
      }
    } else if (layer.type === 'shape') ShapeEngine.draw(bCtx, layer);
    else if (layer.type === 'text') TextEngine.draw(bCtx, layer);
    bCtx.restore();

    const res = this.applyMaskToCanvas(buf, layer.mask);
    buf.width = 0; buf.height = 0;

    if (cacheKey) {
      const prefix = `${layer.id}|`;
      for (const [k, oldC] of this._maskCache.entries()) {
        if (k.startsWith(prefix)) { oldC.width = 0; oldC.height = 0; this._maskCache.delete(k); }
      }
      this._maskCache.set(cacheKey, res);
    }
    return res;
  }

  applyMaskToCanvas(sourceCanvas, mask) {
    const bw = sourceCanvas.width, bh = sourceCanvas.height;
    const out = document.createElement('canvas');
    out.width = bw; out.height = bh;
    const oCtx = out.getContext('2d');
    oCtx.drawImage(sourceCanvas, 0, 0);

    const mCanvas = document.createElement('canvas');
    mCanvas.width = bw; mCanvas.height = bh;
    const mCtx = mCanvas.getContext('2d');

    if (mask.baseDataUrl) {
      const baseImg = this.app.imgProc.imageCache.get(mask.baseDataUrl);
      if (baseImg) mCtx.drawImage(baseImg, 0, 0, bw, bh);
      else {
        mCtx.fillStyle = '#ffffff'; mCtx.fillRect(0, 0, bw, bh);
        this.app.imgProc.loadImage(mask.baseDataUrl).then(() => this.requestRender()).catch(() => {});
      }
    } else {
      mCtx.fillStyle = '#ffffff';
      mCtx.fillRect(0, 0, bw, bh);
    }

    const maxDim = Math.max(bw, bh);
    for (const st of (mask.strokes || [])) {
      if (!st.points?.length) continue;
      mCtx.save();
      mCtx.globalCompositeOperation = st.mode === 'hide' ? 'destination-out' : 'source-over';
      mCtx.globalAlpha = Utils.clamp(st.opacity ?? 1, 0.05, 1);
      const col = st.mode === 'hide' ? '#000000' : '#ffffff';
      mCtx.strokeStyle = col; mCtx.fillStyle = col;
      mCtx.lineCap = 'round'; mCtx.lineJoin = 'round';
      const lw = Math.max(2, (st.rNorm || 0.05) * maxDim);
      mCtx.lineWidth = lw;
      if ((st.softNorm || 0) > 0) { mCtx.shadowColor = col; mCtx.shadowBlur = st.softNorm * maxDim; }

      if (st.points.length === 1) {
        mCtx.beginPath();
        mCtx.arc((st.points[0].nx + 0.5) * bw, (st.points[0].ny + 0.5) * bh, lw / 2, 0, Math.PI * 2);
        mCtx.fill();
      } else {
        mCtx.beginPath();
        mCtx.moveTo((st.points[0].nx + 0.5) * bw, (st.points[0].ny + 0.5) * bh);
        for (let i = 1; i < st.points.length; i++) mCtx.lineTo((st.points[i].nx + 0.5) * bw, (st.points[i].ny + 0.5) * bh);
        mCtx.stroke();
      }
      mCtx.restore();
    }

    let finalMask = mCanvas;
    if (mask.inverted) {
      const inv = document.createElement('canvas');
      inv.width = bw; inv.height = bh;
      const iCtx = inv.getContext('2d');
      iCtx.fillStyle = '#ffffff'; iCtx.fillRect(0, 0, bw, bh);
      iCtx.globalCompositeOperation = 'destination-out';
      iCtx.drawImage(mCanvas, 0, 0);
      finalMask = inv;
    }

    oCtx.globalCompositeOperation = 'destination-in';
    oCtx.drawImage(finalMask, 0, 0);
    return out;
  }

  drawStrokes(ctx, layer) {
    if (!layer.strokes?.length) return;
    const dw = this.app.doc.width, dh = this.app.doc.height;
    const totalPts = layer.strokes.reduce((sum, s) => sum + (s.points?.length || 0), 0);
    const cacheKey = `${layer.id}|${dw}x${dh}|${layer.strokes.length}:${totalPts}`;
    let buf = this._strokeCache.get(cacheKey);

    if (!buf) {
      const prefix = `${layer.id}|`;
      for (const [k, oldC] of this._strokeCache.entries()) {
        if (k.startsWith(prefix)) { oldC.width = 0; oldC.height = 0; this._strokeCache.delete(k); }
      }
      buf = document.createElement('canvas');
      buf.width = dw; buf.height = dh;
      const tCtx = buf.getContext('2d');
      tCtx.translate(dw / 2, dh / 2);

      for (const st of layer.strokes) {
        if (!st.points?.length) continue;
        tCtx.save();
        tCtx.globalCompositeOperation = st.mode === 'eraser' ? 'destination-out' : 'source-over';
        tCtx.globalAlpha = st.opacity ?? 1;
        tCtx.strokeStyle = st.color || '#ffffff';
        tCtx.lineCap = 'round'; tCtx.lineJoin = 'round';
        if (st.softness > 0) { tCtx.shadowColor = st.color || '#ffffff'; tCtx.shadowBlur = st.softness; }

        if (st.points.length === 1) {
          tCtx.fillStyle = st.color || '#ffffff';
          tCtx.beginPath(); tCtx.arc(st.points[0].x, st.points[0].y, (st.size || 8) / 2, 0, Math.PI * 2); tCtx.fill();
        } else {
          // Nếu lực nhấn không đổi (chuột/ngón tay), vẽ cả nét trong 1 lần stroke() duy nhất
          const pFirst = st.points[0].p ?? 0.5;
          const uniformPressure = st.points.every(pt => Math.abs((pt.p ?? 0.5) - pFirst) < 0.04);
          if (uniformPressure) {
            tCtx.lineWidth = Math.max(1, (st.size || 8) * (pFirst ? (0.4 + pFirst * 0.9) : 1));
            tCtx.beginPath();
            tCtx.moveTo(st.points[0].x, st.points[0].y);
            for (let i = 1; i < st.points.length; i++) tCtx.lineTo(st.points[i].x, st.points[i].y);
            tCtx.stroke();
          } else {
            for (let i = 1; i < st.points.length; i++) {
              const p0 = st.points[i - 1], p1 = st.points[i];
              tCtx.lineWidth = Math.max(1, (st.size || 8) * (p1.p ? (0.4 + p1.p * 0.9) : 1));
              tCtx.beginPath(); tCtx.moveTo(p0.x, p0.y); tCtx.lineTo(p1.x, p1.y); tCtx.stroke();
            }
          }
        }
        tCtx.restore();
      }
      this._strokeCache.set(cacheKey, buf);
    }
    ctx.drawImage(buf, -dw / 2, -dh / 2);
  }

  render() {
    const doc = this.app.doc; if (!doc) return;
    const ctx = this.ctx, vw = this.canvas.width / this.dpr, vh = this.canvas.height / this.dpr;

    if (this._docDirty || this._docBuffer.width !== this.canvas.width || this._docBuffer.height !== this.canvas.height) {
      this._docBuffer.width = this.canvas.width;
      this._docBuffer.height = this.canvas.height;
      const bCtx = this._docBuffer.getContext('2d');
      bCtx.save();
      bCtx.scale(this.dpr, this.dpr);
      bCtx.clearRect(0, 0, vw, vh);
      bCtx.translate(this.panX, this.panY);
      bCtx.scale(this.zoom, this.zoom);

      bCtx.shadowColor = 'rgba(0,0,0,0.45)'; bCtx.shadowBlur = 24 / this.zoom;
      bCtx.fillStyle = '#222'; bCtx.fillRect(0, 0, doc.width, doc.height); bCtx.shadowColor = 'transparent';

      bCtx.save(); bCtx.beginPath(); bCtx.rect(0, 0, doc.width, doc.height); bCtx.clip();
      if (doc.bg?.type === 'transparent') {
        bCtx.fillStyle = this.getCheckerPattern(bCtx);
        bCtx.fillRect(0, 0, doc.width, doc.height);
      }
      this.renderDocumentToContext(bCtx, doc, { forExport: false });

      if (this.showGrid) {
        const step = Math.max(40, Math.round(doc.width / 12));
        bCtx.strokeStyle = 'rgba(79,156,249,0.3)'; bCtx.lineWidth = 1 / this.zoom; bCtx.beginPath();
        for (let x = step; x < doc.width; x += step) { bCtx.moveTo(x, 0); bCtx.lineTo(x, doc.height); }
        for (let y = step; y < doc.height; y += step) { bCtx.moveTo(0, y); bCtx.lineTo(doc.width, y); }
        bCtx.stroke();
      }
      if (this.showSafe) {
        const m = Math.round(Math.min(doc.width, doc.height) * 0.06);
        bCtx.strokeStyle = 'rgba(34,197,94,0.85)'; bCtx.lineWidth = 1.5 / this.zoom; bCtx.setLineDash([8 / this.zoom, 6 / this.zoom]);
        bCtx.strokeRect(m, m, doc.width - m * 2, doc.height - m * 2); bCtx.setLineDash([]);
      }
      bCtx.restore();
      bCtx.restore();
      this._docDirty = false;
    }

    ctx.save();
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this._docBuffer, 0, 0);
    ctx.scale(this.dpr, this.dpr);
    ctx.save(); ctx.translate(this.panX, this.panY); ctx.scale(this.zoom, this.zoom);

    if (this.app.showGuides && doc.guides?.length) {
      this.drawGuides(ctx, doc.guides, vw, vh);
    }

    if (this.snapLines.length) {
      ctx.strokeStyle = '#ff2e97'; ctx.lineWidth = 1.4 / this.zoom;
      for (const s of this.snapLines) {
        ctx.beginPath();
        if (s.type === 'v') { ctx.moveTo(s.pos, -200); ctx.lineTo(s.pos, doc.height + 200); }
        else { ctx.moveTo(-200, s.pos); ctx.lineTo(doc.width + 200, s.pos); }
        ctx.stroke();
      }
    }
    if (this.app.selection) {
      this.drawSelectionOverlay(ctx, this.app.selection);
    }
    this.drawPhase3Overlays(ctx);
    if (this.app.activeTool === 'crop' && this.cropRect) {
      const c = this.cropRect;
      ctx.fillStyle = 'rgba(0,0,0,0.58)'; ctx.beginPath(); ctx.rect(0, 0, doc.width, doc.height); ctx.rect(c.x, c.y, c.w, c.h); ctx.fill('evenodd');
      ctx.strokeStyle = '#4F9CF9'; ctx.lineWidth = 2.5 / this.zoom; ctx.strokeRect(c.x, c.y, c.w, c.h);
      const hr = (Utils.isMobile() ? 13 : 8) / this.zoom;
      [[c.x, c.y], [c.x + c.w, c.y], [c.x, c.y + c.h], [c.x + c.w, c.y + c.h]].forEach(([hx, hy]) => {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#4F9CF9'; ctx.lineWidth = 2 / this.zoom; ctx.stroke();
      });
    }
    ctx.restore();

    const sel = this.app.getSelectedLayer();
    if (sel && sel.visible && this.app.activeTool === 'select' && sel.type !== 'drawing' && sel.type !== 'adjustment') this.drawSelectionBox(ctx, sel);
    if (this.showRulers) this.drawRulers(ctx, vw, vh);
    this.drawBrushCursor(ctx);
    ctx.restore();
  }

  drawBrushCursor(ctx) {
    if (!this.cursor.visible) return;
    const t = this.app.activeTool;
    let size = 0, ringColor = '#ffffff', dashed = false;

    if (t === 'brush') {
      size = this.app.brush.size;
      dashed = this.app.brush.mode === 'eraser';
      ringColor = dashed ? '#f05a5a' : '#ffffff';
    } else if (t === 'mask') {
      size = this.app.maskBrush.size;
      ringColor = this.app.maskBrush.mode === 'hide' ? '#f05a5a' : '#45D968';
    } else if (t === 'retouch') {
      if (this.app.retouch.mode === 'clone' && this.app.retouch.pickingSource) return;
      size = this.app.retouch.size;
      ringColor = '#45D968';
    } else {
      return;
    }

    const r = Math.max(2, (size * this.zoom) / 2);
    const { x, y } = this.cursor;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (dashed) ctx.setLineDash([4, 4]);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);

    // Chấm tâm nhỏ giúp căn chuẩn khi cọ nhỏ hoặc lớn
    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawGuides(ctx, guides, vw, vh) {
    const minX = -this.panX / this.zoom - 100;
    const maxX = (vw - this.panX) / this.zoom + 100;
    const minY = -this.panY / this.zoom - 100;
    const maxY = (vh - this.panY) / this.zoom + 100;

    ctx.save();
    for (const g of guides) {
      const isActive = this.activeGuide && this.activeGuide.id === g.id;
      ctx.strokeStyle = isActive ? '#45D968' : (this.app.guidesLocked ? 'rgba(56,189,248,0.45)' : 'rgba(56,189,248,0.88)');
      ctx.lineWidth = (isActive ? 1.8 : 1.2) / this.zoom;
      ctx.beginPath();
      if (g.axis === 'v') { ctx.moveTo(g.pos, minY); ctx.lineTo(g.pos, maxY); }
      else { ctx.moveTo(minX, g.pos); ctx.lineTo(maxX, g.pos); }
      ctx.stroke();

      // Hiển thị nhãn tọa độ px khi đang kéo đường gióng
      if (isActive) {
        const label = `${g.axis === 'v' ? 'X' : 'Y'}: ${Math.round(g.pos)} px`;
        ctx.save();
        const lx = g.axis === 'v' ? g.pos + 8 / this.zoom : (this.rulerSize + 14 - this.panX) / this.zoom;
        const ly = g.axis === 'h' ? g.pos - 10 / this.zoom : (this.rulerSize + 24 - this.panY) / this.zoom;
        ctx.font = `800 ${11 / this.zoom}px "Nunito", sans-serif`;
        const tw = ctx.measureText(label).width + 12 / this.zoom;
        const th = 20 / this.zoom;
        ctx.fillStyle = '#111318';
        ctx.strokeStyle = '#45D968';
        ctx.lineWidth = 1.2 / this.zoom;
        ctx.beginPath();
        ctx.roundRect(lx, ly - th / 2, tw, th, 6 / this.zoom);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#45D968';
        ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillText(label, lx + 6 / this.zoom, ly);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  getRulerStep() {
    const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000];
    for (const s of steps) if (s * this.zoom >= 58) return s;
    return 2000;
  }

  drawRulers(ctx, vw, vh) {
    const rs = this.rulerSize;
    const major = this.getRulerStep();
    const minorCount = major >= 10 ? 5 : 2;
    const minor = major / minorCount;

    ctx.save();
    // Nền thanh thước ngang & dọc
    ctx.fillStyle = '#181b20';
    ctx.fillRect(rs, 0, vw - rs, rs);
    ctx.fillRect(0, rs, rs, vh - rs);
    ctx.strokeStyle = '#323640';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rs, rs - 0.5); ctx.lineTo(vw, rs - 0.5);
    ctx.moveTo(rs - 0.5, rs); ctx.lineTo(rs - 0.5, vh);
    ctx.stroke();

    ctx.font = '700 9.5px "Nunito", sans-serif';
    ctx.fillStyle = '#98A0AE';
    ctx.strokeStyle = '#4a5060';

    // Thước ngang (X)
    ctx.save();
    ctx.beginPath(); ctx.rect(rs, 0, vw - rs, rs); ctx.clip();
    const startX = Math.floor(((rs - this.panX) / this.zoom) / minor) * minor;
    const endX = ((vw - this.panX) / this.zoom) + minor;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    for (let x = startX; x <= endX; x += minor) {
      const sx = x * this.zoom + this.panX;
      if (sx < rs - 2 || sx > vw + 2) continue;
      const isMajor = Math.abs(Math.round(x / major) * major - x) < 0.01;
      const tickH = isMajor ? rs * 0.55 : rs * 0.28;
      ctx.beginPath(); ctx.moveTo(Math.round(sx) + 0.5, rs); ctx.lineTo(Math.round(sx) + 0.5, rs - tickH); ctx.stroke();
      if (isMajor) ctx.fillText(Math.round(x).toString(), sx + 3, 2);
    }
    if (this.rulerCursor.visible && this.rulerCursor.x >= rs) {
      ctx.strokeStyle = '#45D968'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(this.rulerCursor.x, 0); ctx.lineTo(this.rulerCursor.x, rs); ctx.stroke();
    }
    ctx.restore();

    // Thước dọc (Y)
    ctx.save();
    ctx.beginPath(); ctx.rect(0, rs, rs, vh - rs); ctx.clip();
    const startY = Math.floor(((rs - this.panY) / this.zoom) / minor) * minor;
    const endY = ((vh - this.panY) / this.zoom) + minor;
    for (let y = startY; y <= endY; y += minor) {
      const sy = y * this.zoom + this.panY;
      if (sy < rs - 2 || sy > vh + 2) continue;
      const isMajor = Math.abs(Math.round(y / major) * major - y) < 0.01;
      const tickW = isMajor ? rs * 0.55 : rs * 0.28;
      ctx.beginPath(); ctx.moveTo(rs, Math.round(sy) + 0.5); ctx.lineTo(rs - tickW, Math.round(sy) + 0.5); ctx.stroke();
      if (isMajor) {
        ctx.save();
        ctx.translate(2, sy + 3);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'right'; ctx.textBaseline = 'top';
        ctx.fillText(Math.round(y).toString(), 0, 0);
        ctx.restore();
      }
    }
    if (this.rulerCursor.visible && this.rulerCursor.y >= rs) {
      ctx.strokeStyle = '#45D968'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, this.rulerCursor.y); ctx.lineTo(rs, this.rulerCursor.y); ctx.stroke();
    }
    ctx.restore();

    // Ô góc giao nhau (px)
    ctx.fillStyle = '#22252b';
    ctx.fillRect(0, 0, rs, rs);
    ctx.strokeStyle = '#323640';
    ctx.strokeRect(0.5, 0.5, rs - 1, rs - 1);
    ctx.fillStyle = '#45D968';
    ctx.font = '800 9px "Nunito", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('px', rs / 2, rs / 2);
    ctx.restore();
  }

  hitTestRuler(clientX, clientY) {
    if (!this.showRulers) return null;
    const r = this.canvas.getBoundingClientRect();
    const sx = clientX - r.left, sy = clientY - r.top;
    const hitPad = Utils.isMobile() ? this.rulerSize + 8 : this.rulerSize;
    if (sx <= this.rulerSize && sy <= this.rulerSize) return 'corner';
    if (sy <= hitPad && sx > this.rulerSize) return 'h';
    if (sx <= hitPad && sy > this.rulerSize) return 'v';
    return null;
  }

  hitTestGuide(docX, docY) {
    if (!this.app.showGuides || this.app.guidesLocked || !this.app.doc?.guides?.length) return null;
    const tol = (Utils.isMobile() ? 16 : 7) / this.zoom;
    for (let i = this.app.doc.guides.length - 1; i >= 0; i--) {
      const g = this.app.doc.guides[i];
      if (g.axis === 'v' && Math.abs(docX - g.pos) <= tol) return g;
      if (g.axis === 'h' && Math.abs(docY - g.pos) <= tol) return g;
    }
    return null;
  }

  getHandles(layer) {
    const cx = layer.x, cy = layer.y, hw = layer.width / 2, hh = layer.height / 2;
    const rad = Utils.degToRad(layer.rotation || 0), cos = Math.cos(rad), sin = Math.sin(rad);
    const toDoc = (lx, ly) => ({ x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos });
    const rotOffset = (Utils.isMobile() ? 38 : 28) / this.zoom;
    return {
      nw: toDoc(-hw, -hh), n: toDoc(0, -hh), ne: toDoc(hw, -hh), e: toDoc(hw, 0),
      se: toDoc(hw, hh), s: toDoc(0, hh), sw: toDoc(-hw, hh), w: toDoc(-hw, 0), rot: toDoc(0, -hh - rotOffset)
    };
  }

  drawSelectionBox(ctx, layer) {
    const h = this.getHandles(layer), s = {}, mob = Utils.isMobile();
    for (const k in h) s[k] = this.docToScreen(h[k].x, h[k].y);
    ctx.save();
    ctx.strokeStyle = layer.locked ? '#f59e0b' : '#4F9CF9'; ctx.lineWidth = mob ? 2 : 1.5;
    ctx.beginPath(); ctx.moveTo(s.nw.x, s.nw.y); ctx.lineTo(s.ne.x, s.ne.y); ctx.lineTo(s.se.x, s.se.y); ctx.lineTo(s.sw.x, s.sw.y); ctx.closePath(); ctx.stroke();
    if (!layer.locked) {
      ctx.beginPath(); ctx.moveTo(s.n.x, s.n.y); ctx.lineTo(s.rot.x, s.rot.y); ctx.stroke();
      ctx.fillStyle = '#4F9CF9'; ctx.beginPath(); ctx.arc(s.rot.x, s.rot.y, mob ? 11 : 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      ['nw', 'ne', 'se', 'sw'].forEach(k => {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#4F9CF9'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s[k].x, s[k].y, mob ? 9 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      if (!mob) ['n', 's', 'e', 'w'].forEach(k => {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#4F9CF9'; ctx.lineWidth = 1.5;
        ctx.fillRect(s[k].x - 4.5, s[k].y - 4.5, 9, 9); ctx.strokeRect(s[k].x - 4.5, s[k].y - 4.5, 9, 9);
      });
    }
    ctx.restore();
  }

  hitTestLayer(docX, docY) {
    const pad = (Utils.isMobile() ? 14 : 6) / this.zoom;
    for (let i = this.app.doc.layers.length - 1; i >= 0; i--) {
      const l = this.app.doc.layers[i];
      if (!l.visible || l.type === 'drawing' || l.type === 'adjustment') continue;
      const dx = docX - l.x, dy = docY - l.y, rad = -Utils.degToRad(l.rotation || 0);
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad), ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= l.width / 2 + pad && Math.abs(ly) <= l.height / 2 + pad) return l;
    }
    return null;
  }

  hitTestHandle(screenX, screenY, layer) {
    if (!layer || layer.locked || layer.type === 'drawing' || layer.type === 'adjustment') return null;
    const r = this.canvas.getBoundingClientRect(), sx = screenX - r.left, sy = screenY - r.top, h = this.getHandles(layer);
    const radius = Utils.isMobile() ? 24 : 12;
    const keys = Utils.isMobile() ? ['rot', 'nw', 'ne', 'se', 'sw'] : ['rot', 'nw', 'ne', 'se', 'sw', 'n', 's', 'e', 'w'];
    for (const k of keys) {
      const p = this.docToScreen(h[k].x, h[k].y);
      if (Math.hypot(sx - p.x, sy - p.y) <= radius) return k;
    }
    return null;
  }

  drawSelectionOverlay(ctx, sel) {
    ctx.save();
    const dash = 6 / this.zoom;
    const offset = (this.app.antsOffset || 0) / this.zoom;

    if (sel.type === 'wand' && sel.overlayCanvas) {
      ctx.drawImage(sel.overlayCanvas, 0, 0, this.app.doc.width, this.app.doc.height);
      ctx.restore();
      return;
    }

    ctx.beginPath();
    if (sel.type === 'rect' && sel.rect) {
      ctx.rect(sel.rect.x, sel.rect.y, sel.rect.w, sel.rect.h);
    } else if (sel.type === 'ellipse' && sel.rect) {
      ctx.ellipse(sel.rect.x + sel.rect.w / 2, sel.rect.y + sel.rect.h / 2, Math.abs(sel.rect.w / 2), Math.abs(sel.rect.h / 2), 0, 0, Math.PI * 2);
    } else if (sel.type === 'lasso' && sel.points?.length > 1) {
      ctx.moveTo(sel.points[0].x, sel.points[0].y);
      for (let i = 1; i < sel.points.length; i++) ctx.lineTo(sel.points[i].x, sel.points[i].y);
      ctx.closePath();
    }

    ctx.fillStyle = 'rgba(69, 217, 104, 0.14)';
    ctx.fill();
    ctx.lineWidth = 1.6 / this.zoom;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.setLineDash([dash, dash]);
    ctx.lineDashOffset = -offset;
    ctx.stroke();
    ctx.restore();
  }

  drawPhase3Overlays(ctx) {
    // 1. Điểm mẫu Clone Stamp
    if (this.app.activeTool === 'retouch' && this.app.retouch.mode === 'clone' && this.app.retouch.sourceDocPt) {
      const sp = this.app.retouch.sourceDocPt, r = 10 / this.zoom;
      ctx.save();
      ctx.strokeStyle = '#45D968'; ctx.lineWidth = 1.8 / this.zoom;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
      ctx.moveTo(sp.x - r * 1.5, sp.y); ctx.lineTo(sp.x + r * 1.5, sp.y);
      ctx.moveTo(sp.x, sp.y - r * 1.5); ctx.lineTo(sp.x, sp.y + r * 1.5);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Trục kéo Gradient Tool
    if (this.app.activeTool === 'fill' && this.app.gradDrag) {
      const { x0, y0, x1, y1 } = this.app.gradDrag;
      ctx.save();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 / this.zoom;
      ctx.setLineDash([6 / this.zoom, 4 / this.zoom]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.setLineDash([]);
      [[x0, y0, this.app.fillCfg.color1], [x1, y1, this.app.fillCfg.color2]].forEach(([px, py, col]) => {
        ctx.fillStyle = col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 / this.zoom;
        ctx.beginPath(); ctx.arc(px, py, 7 / this.zoom, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      ctx.restore();
    }

    // 3. Đường dẫn Pen Tool (Bézier)
    const pen = this.app.penPath;
    if (this.app.activeTool === 'pen' && pen && pen.points.length) {
      const pts = pen.points;
      ctx.save();
      ctx.strokeStyle = '#45D968'; ctx.lineWidth = 2 / this.zoom;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        ctx.bezierCurveTo(p0.outX, p0.outY, p1.inX, p1.inY, p1.x, p1.y);
      }
      if (pen.closed && pts.length > 2) {
        const p0 = pts[pts.length - 1], p1 = pts[0];
        ctx.bezierCurveTo(p0.outX, p0.outY, p1.inX, p1.inY, p1.x, p1.y);
        ctx.closePath();
      }
      ctx.stroke();

      const sz = 5 / this.zoom;
      pts.forEach((p, idx) => {
        // Thanh điều khiển tiếp tuyến
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2 / this.zoom;
        if (Math.hypot(p.inX - p.x, p.inY - p.y) > 1) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.inX, p.inY); ctx.stroke();
          ctx.fillStyle = '#45D968'; ctx.beginPath(); ctx.arc(p.inX, p.inY, sz * 0.8, 0, Math.PI * 2); ctx.fill();
        }
        if (Math.hypot(p.outX - p.x, p.outY - p.y) > 1) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.outX, p.outY); ctx.stroke();
          ctx.fillStyle = '#45D968'; ctx.beginPath(); ctx.arc(p.outX, p.outY, sz * 0.8, 0, Math.PI * 2); ctx.fill();
        }
        // Điểm neo
        ctx.fillStyle = idx === 0 ? '#45D968' : '#ffffff';
        ctx.strokeStyle = '#111318'; ctx.lineWidth = 1.5 / this.zoom;
        ctx.fillRect(p.x - sz, p.y - sz, sz * 2, sz * 2);
        ctx.strokeRect(p.x - sz, p.y - sz, sz * 2, sz * 2);
      });
      ctx.restore();
    }
  }

  renderLayerToBuffer(layer, forExport = false, targetScale = 1, applyMaskFirst = false) {
    let bw = Math.max(1, Math.round(layer.width * targetScale)), bh = Math.max(1, Math.round(layer.height * targetScale));
    let scale = targetScale;
    const maxBuf = Utils.isMobile() ? 768 : 1024;
    if (!forExport && Math.max(bw, bh) > maxBuf) {
      scale = maxBuf / Math.max(layer.width, layer.height);
      bw = Math.max(1, Math.round(layer.width * scale)); bh = Math.max(1, Math.round(layer.height * scale));
    }
    const st = layer.style || {};
    const padDoc = Math.ceil(Math.max(st.glowBlur || 0, (st.shadowBlur || 0) + Math.max(Math.abs(st.shadowX || 0), Math.abs(st.shadowY || 0)), st.strokeWidth || 0));
    const pad = Math.round(padDoc * scale);

    const buf = document.createElement('canvas');
    buf.width = bw + pad * 2; buf.height = bh + pad * 2;
    const bCtx = buf.getContext('2d');
    bCtx.save(); bCtx.translate(buf.width / 2, buf.height / 2); bCtx.scale(scale, scale);

    if (applyMaskFirst) {
      const masked = this.renderMaskedLayerBuffer(layer, forExport, scale);
      if (!masked) { bCtx.restore(); return null; }
      this.drawStyledImage(bCtx, layer, masked, true);
    } else if (layer.type === 'image') {
      const src = layer._liveCanvas || (() => {
        const img = this.app.imgProc.imageCache.get(layer.src);
        return img ? this.app.imgProc.getProcessedCanvas(layer, img, forExport) : null;
      })();
      if (!src) { bCtx.restore(); if (layer.src) this.app.imgProc.loadImage(layer.src).then(() => this.requestRender()).catch(() => {}); return null; }
      this.drawStyledImage(bCtx, layer, src, false);
    } else if (layer.type === 'shape') ShapeEngine.draw(bCtx, layer);
    else if (layer.type === 'text') TextEngine.draw(bCtx, layer);
    bCtx.restore();
    return { canvas: buf, padDoc };
  }

  drawPerspectiveCanvas(ctx, src, w, h, perspX, perspY, forExport = false, padDoc = 0) {
    const hw = w / 2, hh = h / 2;
    const px = Utils.clamp(perspX / 100, -0.42, 0.42) * w;
    const py = Utils.clamp(perspY / 100, -0.42, 0.42) * h;

    const tl = { x: -hw + Math.max(0, px),  y: -hh + Math.max(0, py) };
    const tr = { x:  hw - Math.max(0, px),  y: -hh + Math.max(0, -py) };
    const br = { x:  hw - Math.max(0, -px), y:  hh - Math.max(0, -py) };
    const bl = { x: -hw + Math.max(0, -px), y:  hh - Math.max(0, py) };

    const segs = forExport ? 8 : (Utils.isMobile() ? 4 : 6), sw = src.width, sh = src.height;
    const padU = padDoc / Math.max(1, w), padV = padDoc / Math.max(1, h);
    const uMin = -padU, uMax = 1 + padU, vMin = -padV, vMax = 1 + padV;

    const bilerp = (u, v) => {
      const tx = tl.x + (tr.x - tl.x) * u, ty = tl.y + (tr.y - tl.y) * u;
      const bx = bl.x + (br.x - bl.x) * u, by = bl.y + (br.y - bl.y) * u;
      return { x: tx + (bx - tx) * v, y: ty + (by - ty) * v };
    };

    for (let r = 0; r < segs; r++) {
      for (let c = 0; c < segs; c++) {
        const t0 = c / segs, t1 = (c + 1) / segs, s0 = r / segs, s1 = (r + 1) / segs;
        const u0 = uMin + (uMax - uMin) * t0, u1 = uMin + (uMax - uMin) * t1;
        const v0 = vMin + (vMax - vMin) * s0, v1 = vMin + (vMax - vMin) * s1;
        const p00 = bilerp(u0, v0), p10 = bilerp(u1, v0), p11 = bilerp(u1, v1), p01 = bilerp(u0, v1);
        this.drawTexturedTriangle(ctx, src, t0 * sw, s0 * sh, t1 * sw, s0 * sh, t1 * sw, s1 * sh, p00.x, p00.y, p10.x, p10.y, p11.x, p11.y);
        this.drawTexturedTriangle(ctx, src, t0 * sw, s0 * sh, t1 * sw, s1 * sh, t0 * sw, s1 * sh, p00.x, p00.y, p11.x, p11.y, p01.x, p01.y);
      }
    }
  }

  drawTexturedTriangle(ctx, img, u0, v0, u1, v1, u2, v2, x0, y0, x1, y1, x2, y2) {
    const denom = (u0 - u2) * (v1 - v2) - (u1 - u2) * (v0 - v2);
    if (Math.abs(denom) < 1e-5) return;
    const a = ((x0 - x2) * (v1 - v2) - (x1 - x2) * (v0 - v2)) / denom;
    const b = ((y0 - y2) * (v1 - v2) - (y1 - y2) * (v0 - v2)) / denom;
    const c = ((u0 - u2) * (x1 - x2) - (u1 - u2) * (x0 - x2)) / denom;
    const d = ((u0 - u2) * (y1 - y2) - (u1 - u2) * (y0 - y2)) / denom;
    const e = x2 - a * u2 - c * v2;
    const f = y2 - b * u2 - d * v2;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }
}