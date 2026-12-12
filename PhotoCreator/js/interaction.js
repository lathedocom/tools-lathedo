// js/interaction.js
'use strict';

/* ============================================================================
7. INTERACTION & TOUCH MANAGER
   ============================================================================ */
class InteractionManager {
  constructor(app) {
    this.app = app; this.pointers = new Map(); this.mode = null; this.dragStart = null;
    this.handle = null; this.pinchStart = null; this.lastTap = { time: 0, x: 0, y: 0 };
    this.longPressTimer = null; this.spaceDown = false;
    this.multiTap = { maxFingers: 0, startTime: 0, moved: false };
    this.bind(); this.bindSheetSwipe();
  }
  bindSheetSwipe() {
    const handle = document.getElementById('sheet-handle'), sheet = document.getElementById('rightbar');
    let startY = 0, moved = false;
    handle.addEventListener('pointerdown', (e) => { startY = e.clientY; moved = false; handle.setPointerCapture(e.pointerId); });
    handle.addEventListener('pointermove', (e) => {
      if (!startY) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 26) {
        moved = true;
        if (dy > 45) { sheet.classList.remove('open', 'expanded'); startY = 0; }
        else if (dy < -45) { sheet.classList.add('expanded'); startY = 0; }
      }
    });
    handle.addEventListener('pointerup', () => { if (!moved && startY) sheet.classList.toggle('expanded'); startY = 0; });
  }
  bind() {
    const c = this.app.engine.canvas;
    const syncBrushCursor = (e) => {
      const r = c.getBoundingClientRect();
      const sx = e.clientX - r.left, sy = e.clientY - r.top;
      if (this.app.engine.showRulers) {
        this.app.engine.rulerCursor = { x: sx, y: sy, visible: true };
        this.app.engine.requestOverlayRender();
      }
      const t = this.app.activeTool;
      const isBrushTool = t === 'brush' || t === 'mask' || (t === 'retouch' && !(this.app.retouch.mode === 'clone' && this.app.retouch.pickingSource));
      if (!isBrushTool || this.spaceDown || this.pointers.size >= 2) {
        if (this.app.engine.cursor.visible) { this.app.engine.cursor.visible = false; this.app.engine.requestOverlayRender(); }
        const rHit = this.app.engine.hitTestRuler(e.clientX, e.clientY);
        if (this.spaceDown) c.style.cursor = 'grab';
        else if (rHit === 'h') c.style.cursor = 'ns-resize';
        else if (rHit === 'v') c.style.cursor = 'ew-resize';
        else if (t === 'select' && !this.mode) {
          const docPt = this.app.engine.screenToDoc(e.clientX, e.clientY);
          const gHit = this.app.engine.hitTestGuide(docPt.x, docPt.y);
          c.style.cursor = gHit ? (gHit.axis === 'v' ? 'ew-resize' : 'ns-resize') : 'default';
        } else c.style.cursor = 'default';
        return;
      }
      this.app.engine.cursor = { x: sx, y: sy, visible: true };
      c.style.cursor = e.pointerType === 'mouse' ? 'none' : 'default';
      this.app.engine.requestOverlayRender();
    };
    c.addEventListener('pointermove', syncBrushCursor);
    c.addEventListener('pointerdown', (e) => { syncBrushCursor(e); this.onDown(e); });
    c.addEventListener('pointerleave', () => {
      this.app.engine.cursor.visible = false;
      this.app.engine.rulerCursor.visible = false;
      c.style.cursor = 'default';
      this.app.engine.requestOverlayRender();
    });
    window.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', (e) => this.onUp(e));
    c.addEventListener('wheel', (e) => {
      e.preventDefault(); const r = c.getBoundingClientRect();
      this.app.engine.setZoom(this.app.engine.zoom * (e.deltaY < 0 ? 1.12 : 0.89), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea, select')) return;
      if (e.code === 'Space') { this.spaceDown = true; c.style.cursor = 'grab'; e.preventDefault(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.app.redo() : this.app.undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); this.app.redo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); this.app.duplicateSelected(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        if (this.app.getSelectedLayer()) { this.app.setTool('select'); this.app.openMobileSheet('props'); Utils.toast('Chế độ Biến đổi (Transform)'); }
      }
      else if (e.key === 'Delete' || e.key === 'Backspace') this.app.deleteSelected();
      else if (e.key.toLowerCase() === 'v') this.app.setTool('select');
      else if (e.key.toLowerCase() === 't') this.app.setTool('text');
      else if (e.key.toLowerCase() === 'b') this.app.setTool('brush');
      else if (e.key.toLowerCase() === 'k') this.app.setTool('mask');
      else if (e.key.toLowerCase() === 'm') { this.app.selConfig.mode = 'rect'; this.app.setTool('selection'); }
      else if (e.key.toLowerCase() === 'l') { this.app.selConfig.mode = 'lasso'; this.app.setTool('selection'); }
      else if (e.key.toLowerCase() === 'w') { this.app.selConfig.mode = 'wand'; this.app.setTool('selection'); }
      else if (e.key.toLowerCase() === 'e') { this.app.brush.mode = 'eraser'; this.app.setTool('brush'); }
      else if (e.key.toLowerCase() === 'u') { this.app.setTool('shape'); }
      else if (e.key.toLowerCase() === 's') { this.app.retouch.mode = 'clone'; this.app.setTool('retouch'); }
      else if (e.key.toLowerCase() === 'o') { this.app.retouch.mode = 'dodge'; this.app.setTool('retouch'); }
      else if (e.key.toLowerCase() === 'g') { this.app.fillCfg.mode = 'gradient'; this.app.setTool('fill'); }
      else if (e.key.toLowerCase() === 'p') { this.app.setTool('pen'); }
      else if (e.shiftKey && e.key.toLowerCase() === 'r') { e.preventDefault(); this.app.toggleRulers(); }
      else if (e.key === 'Enter' && this.app.activeTool === 'pen') { this.app.commitPenToShape(); }
      else if (e.key === 'Escape') {
        if (this.app.activeTool === 'pen') this.app.clearPenPath();
        else this.app.clearSelection();
      }
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') { this.spaceDown = false; c.style.cursor = 'default'; } });
  }
  clearLongPress() { clearTimeout(this.longPressTimer); this.longPressTimer = null; }

  onDown(e) {
    document.getElementById('more-menu').classList.add('hidden');
    const engine = this.app.engine;
    engine.canvas.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (this.pointers.size === 1) {
      this.multiTap = { maxFingers: 1, startTime: Date.now(), moved: false };
    } else {
      this.multiTap.maxFingers = Math.max(this.multiTap.maxFingers, this.pointers.size);
    }

    if (this.pointers.size >= 2) {
      this.clearLongPress();
      if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        this.mode = 'pinch';
        this.pinchStart = { dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y), midX: (pts[0].x + pts[1].x) / 2, midY: (pts[0].y + pts[1].y) / 2, zoom: engine.zoom, panX: engine.panX, panY: engine.panY };
      }
      return;
    }

    const docPt = engine.screenToDoc(e.clientX, e.clientY);

    // Kéo từ thanh thước để tạo Đường gióng mới (hoặc chạm ô góc để ẩn/hiện gióng)
    const rulerHit = engine.hitTestRuler(e.clientX, e.clientY);
    if (rulerHit === 'corner') {
      this.app.showGuides = !this.app.showGuides;
      this.app.renderRightPanel(); engine.requestRender();
      Utils.toast(this.app.showGuides ? 'Đã hiện Đường gióng' : 'Đã ẩn Đường gióng');
      return;
    }
    if (rulerHit === 'h' || rulerHit === 'v') {
      if (!Array.isArray(this.app.doc.guides)) this.app.doc.guides = [];
      this.app.showGuides = true;
      const guide = { id: Utils.uid(), axis: rulerHit, pos: Math.round(rulerHit === 'v' ? docPt.x : docPt.y) };
      this.app.doc.guides.push(guide);
      this.mode = 'guide-drag';
      this.dragStart = { guide, isNew: true };
      engine.activeGuide = guide;
      engine.requestRender(); return;
    }

    if (this.app.activeTool === 'hand' || this.spaceDown || e.button === 1) {
      this.mode = 'pan'; this.dragStart = { sx: e.clientX, sy: e.clientY, panX: engine.panX, panY: engine.panY }; return;
    }
    if (this.app.activeTool === 'brush') {
      const layer = this.app.ensureDrawingLayer();
      const stroke = { mode: this.app.brush.mode, color: this.app.brush.color, size: this.app.brush.size, opacity: this.app.brush.opacity, softness: this.app.brush.softness, points: [{ x: docPt.x - layer.x, y: docPt.y - layer.y, p: e.pressure || 0.5 }] };
      layer.strokes.push(stroke); this.mode = 'brush'; this.dragStart = { layer, stroke }; engine.requestRender(); return;
    }
    if (this.app.activeTool === 'mask') {
      const sel = this.app.getSelectedLayer();
      if (!sel || sel.type === 'drawing' || sel.locked) { Utils.toast('Hãy chọn 1 Layer không bị khóa để vẽ Mask'); return; }
      if (!sel.mask) sel.mask = { enabled: true, inverted: false, strokes: [] };
      sel.mask.enabled = true;
      const toLocalNorm = (pt) => {
        const dx = pt.x - sel.x, dy = pt.y - sel.y, rad = -Utils.degToRad(sel.rotation || 0);
        let lx = dx * Math.cos(rad) - dy * Math.sin(rad), ly = dx * Math.sin(rad) + dy * Math.cos(rad);
        if (sel.flipX) lx = -lx; if (sel.flipY) ly = -ly;
        return { nx: lx / Math.max(1, sel.width), ny: ly / Math.max(1, sel.height) };
      };
      const maxD = Math.max(1, sel.width, sel.height);
      const mb = this.app.maskBrush;
      const stroke = { mode: mb.mode, rNorm: mb.size / maxD, softNorm: mb.softness / maxD, opacity: mb.opacity, points: [toLocalNorm(docPt)] };
      sel.mask.strokes.push(stroke);
      this.mode = 'mask'; this.dragStart = { layer: sel, stroke, toLocalNorm };
      engine.requestRender(); return;
    }
    if (this.app.activeTool === 'retouch') {
      const sel = this.app.getSelectedLayer();
      if (!sel || sel.type !== 'image' || sel.locked) { Utils.toast('Hãy chọn 1 Layer ảnh không bị khóa để Retouch'); return; }
      const rt = this.app.retouch;
      const imgPt = this.app.docToImagePx(sel, docPt.x, docPt.y);
      if (!imgPt) return;

      // Clone Stamp: Alt+Click hoặc đang bật chế độ chọn mẫu (cho mobile)
      if (rt.mode === 'clone' && (e.altKey || rt.pickingSource)) {
        rt.sourceImgPt = { x: imgPt.x, y: imgPt.y };
        rt.sourceDocPt = { x: docPt.x, y: docPt.y };
        rt.pickingSource = false;
        this.app.renderRightPanel();
        engine.requestRender();
        Utils.toast('Đã đặt điểm mẫu Clone Stamp');
        return;
      }
      if (rt.mode === 'clone' && !rt.sourceImgPt) {
        Utils.toast('Giữ Alt+Click (hoặc bấm "Chọn điểm mẫu") trước khi vẽ Clone');
        return;
      }

      const buf = this.app.beginImagePixelEdit(sel);
      if (!buf) return;
      const snap = document.createElement('canvas'); snap.width = buf.width; snap.height = buf.height;
      snap.getContext('2d').drawImage(buf, 0, 0);
      const offset = rt.mode === 'clone' ? { dx: rt.sourceImgPt.x - imgPt.x, dy: rt.sourceImgPt.y - imgPt.y } : null;
      this.mode = 'retouch';
      this.dragStart = { layer: sel, buf, snap, offset, lastPt: imgPt, smudgeBuf: null };
      this.app.applyRetouchDab(this.dragStart, imgPt);
      engine.requestRender(); return;
    }

    if (this.app.activeTool === 'fill') {
      if (this.app.fillCfg.mode === 'bucket') {
        this.app.runPaintBucket(docPt.x, docPt.y);
        return;
      }
      this.app.gradDrag = { x0: docPt.x, y0: docPt.y, x1: docPt.x, y1: docPt.y };
      this.mode = 'grad-drag';
      this.dragStart = {};
      engine.requestRender(); return;
    }

    if (this.app.activeTool === 'pen') {
      const pen = this.app.penPath;
      if (pen.closed) { pen.points = []; pen.closed = false; }
      // Chạm gần điểm đầu để khép kín đường dẫn
      if (pen.points.length >= 3 && Math.hypot(docPt.x - pen.points[0].x, docPt.y - pen.points[0].y) <= 14 / engine.zoom) {
        pen.closed = true;
        this.app.renderRightPanel(); engine.requestRender();
        Utils.toast('Đã khép kín đường dẫn Pen');
        return;
      }
      const pt = { x: docPt.x, y: docPt.y, inX: docPt.x, inY: docPt.y, outX: docPt.x, outY: docPt.y };
      pen.points.push(pt);
      this.mode = 'pen-handle';
      this.dragStart = { pt };
      this.app.renderRightPanel(); engine.requestRender(); return;
    }

    if (this.app.activeTool === 'eyedropper') {
      this.app.pickChromaColorAt(docPt.x, docPt.y);
      return;
    }
    if (this.app.activeTool === 'selection') {
      const m = this.app.selConfig.mode;
      if (m === 'wand') {
        this.app.runMagicWand(docPt.x, docPt.y);
        return;
      }
      if (m === 'rect' || m === 'ellipse') {
        this.app.setSelection({ type: m, rect: { x: docPt.x, y: docPt.y, w: 0, h: 0 }, inverted: false });
        this.mode = 'sel-rect'; this.dragStart = { x0: docPt.x, y0: docPt.y };
        engine.requestRender(); return;
      }
      if (m === 'lasso') {
        this.app.setSelection({ type: 'lasso', points: [{ x: docPt.x, y: docPt.y }], inverted: false });
        this.mode = 'sel-lasso'; this.dragStart = {};
        engine.requestRender(); return;
      }
    }
    if (this.app.activeTool === 'crop' && engine.cropRect) {
      const cr = engine.cropRect, tol = (Utils.isMobile() ? 28 : 18) / engine.zoom;
      for (const [k, cx, cy] of [['nw', cr.x, cr.y], ['ne', cr.x + cr.w, cr.y], ['sw', cr.x, cr.y + cr.h], ['se', cr.x + cr.w, cr.y + cr.h]]) {
        if (Math.hypot(docPt.x - cx, docPt.y - cy) <= tol) { this.mode = 'crop-resize'; this.handle = k; this.dragStart = { docPt, rect: { ...cr } }; return; }
      }
      if (docPt.x >= cr.x && docPt.x <= cr.x + cr.w && docPt.y >= cr.y && docPt.y <= cr.y + cr.h) { this.mode = 'crop-move'; this.dragStart = { docPt, rect: { ...cr } }; }
      return;
    }

    const sel = this.app.getSelectedLayer();
    const hitHandle = engine.hitTestHandle(e.clientX, e.clientY, sel);
    if (hitHandle) {
      this.handle = hitHandle; this.mode = hitHandle === 'rot' ? 'rotate' : 'resize';
      this.dragStart = {
        docPt,
        layer: { x: sel.x, y: sel.y, width: sel.width, height: sel.height, rotation: sel.rotation || 0, fontSize: sel.fontSize },
        angle0: Math.atan2(docPt.y - sel.y, docPt.x - sel.x)
      };
      return;
    }

    const hitGuide = engine.hitTestGuide(docPt.x, docPt.y);
    if (hitGuide) {
      this.mode = 'guide-drag';
      this.dragStart = { guide: hitGuide, isNew: false };
      engine.activeGuide = hitGuide;
      engine.requestRender(); return;
    }

    const hit = engine.hitTestLayer(docPt.x, docPt.y);
    if (hit) {
      const now = Date.now();
      if (hit.type === 'text' && now - this.lastTap.time < 360 && Math.hypot(e.clientX - this.lastTap.x, e.clientY - this.lastTap.y) < 32) {
        this.app.selectLayer(hit.id); this.app.openTextModal(hit); this.mode = null; return;
      }
      this.lastTap = { time: now, x: e.clientX, y: e.clientY };
      this.app.selectLayer(hit.id);
      this.longPressTimer = setTimeout(() => { if (Utils.isMobile()) { this.app.openMobileSheet('props'); if (navigator.vibrate) navigator.vibrate(15); } }, 480);
      if (!hit.locked) { this.mode = 'move'; this.dragStart = { docPt, lx: hit.x, ly: hit.y, moved: false }; }
    } else {
      this.app.selectLayer(null);
      if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded');
    }
  }

  onMove(e) {
    if (!this.pointers.has(e.pointerId)) return;
    const prev = this.pointers.get(e.pointerId);
    if (Math.hypot(e.clientX - prev.sx, e.clientY - prev.sy) > 14) this.multiTap.moved = true;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: prev.sx, sy: prev.sy });
    const engine = this.app.engine;

    if (this.mode === 'pinch' && this.pointers.size === 2) {
      const pts = [...this.pointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y), midX = (pts[0].x + pts[1].x) / 2, midY = (pts[0].y + pts[1].y) / 2;
      const r = engine.canvas.getBoundingClientRect(), nz = Utils.clamp(this.pinchStart.zoom * (dist / Math.max(1, this.pinchStart.dist)), 0.08, 8);
      const dx = (this.pinchStart.midX - r.left - this.pinchStart.panX) / this.pinchStart.zoom, dy = (this.pinchStart.midY - r.top - this.pinchStart.panY) / this.pinchStart.zoom;
      engine.zoom = nz; engine.panX = (midX - r.left) - dx * nz; engine.panY = (midY - r.top) - dy * nz;
      engine.updateZoomLabel(); engine.requestRender(); return;
    }
    if (this.mode === 'pan' && this.dragStart) {
      engine.panX = this.dragStart.panX + (e.clientX - this.dragStart.sx);
      engine.panY = this.dragStart.panY + (e.clientY - this.dragStart.sy);
      engine.requestRender(); return;
    }

    const docPt = engine.screenToDoc(e.clientX, e.clientY);
    if (this.mode === 'guide-drag' && this.dragStart) {
      const g = this.dragStart.guide, doc = this.app.doc;
      let pos = g.axis === 'v' ? docPt.x : docPt.y;
      const snapTol = 7 / engine.zoom;
      const targets = g.axis === 'v' ? [0, doc.width / 2, doc.width] : [0, doc.height / 2, doc.height];
      for (const t of targets) if (Math.abs(pos - t) < snapTol) { pos = t; break; }
      g.pos = Math.round(pos);
      engine.requestRender(); return;
    }
    if (this.mode === 'brush' && this.dragStart) {
      const pts = this.dragStart.stroke.points, last = pts[pts.length - 1];
      const nx = docPt.x - this.dragStart.layer.x, ny = docPt.y - this.dragStart.layer.y;
      const minStep = Math.max(1.5, this.app.brush.size * 0.12);
      if (Math.hypot(nx - last.x, ny - last.y) >= minStep) {
        pts.push({ x: nx, y: ny, p: e.pressure || 0.5 });
        engine.requestRender();
      }
      return;
    }
    if (this.mode === 'mask' && this.dragStart) {
      const pts = this.dragStart.stroke.points, last = pts[pts.length - 1];
      const np = this.dragStart.toLocalNorm(docPt);
      if (Math.hypot(np.nx - last.nx, np.ny - last.ny) >= 0.004) {
        this.app.imgProc.fastPreview = true;
        pts.push(np);
        engine.requestRender();
      }
      return;
    }
    if (this.mode === 'retouch' && this.dragStart) {
      const imgPt = this.app.docToImagePx(this.dragStart.layer, docPt.x, docPt.y);
      if (imgPt) {
        const last = this.dragStart.lastPt;
        const dist = Math.hypot(imgPt.x - last.x, imgPt.y - last.y);
        const step = Math.max(2, (this.app.retouch.size * (this.dragStart.buf.width / Math.max(1, this.dragStart.layer.width))) * 0.25);
        const steps = Math.max(1, Math.ceil(dist / step));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          this.app.applyRetouchDab(this.dragStart, { x: last.x + (imgPt.x - last.x) * t, y: last.y + (imgPt.y - last.y) * t });
        }
        this.dragStart.lastPt = imgPt;
        engine.requestRender();
      }
      return;
    }
    if (this.mode === 'grad-drag' && this.app.gradDrag) {
      this.app.gradDrag.x1 = docPt.x; this.app.gradDrag.y1 = docPt.y;
      engine.requestRender(); return;
    }
    if (this.mode === 'pen-handle' && this.dragStart) {
      const p = this.dragStart.pt;
      p.outX = docPt.x; p.outY = docPt.y;
      p.inX = p.x * 2 - docPt.x; p.inY = p.y * 2 - docPt.y;
      engine.requestRender(); return;
    }
    if (this.mode === 'sel-rect' && this.dragStart && this.app.selection) {
      const x0 = this.dragStart.x0, y0 = this.dragStart.y0;
      const x = Math.min(x0, docPt.x), y = Math.min(y0, docPt.y);
      this.app.selection.rect = { x, y, w: Math.abs(docPt.x - x0), h: Math.abs(docPt.y - y0) };
      engine.requestRender(); return;
    }
    if (this.mode === 'sel-lasso' && this.app.selection) {
      const pts = this.app.selection.points, last = pts[pts.length - 1];
      if (Math.hypot(docPt.x - last.x, docPt.y - last.y) > 3 / engine.zoom) pts.push({ x: docPt.x, y: docPt.y });
      engine.requestRender(); return;
    }
    if (this.mode === 'crop-move' && this.dragStart) {
      const r = this.dragStart.rect;
      engine.cropRect.x = Utils.clamp(r.x + (docPt.x - this.dragStart.docPt.x), 0, this.app.doc.width - r.w);
      engine.cropRect.y = Utils.clamp(r.y + (docPt.y - this.dragStart.docPt.y), 0, this.app.doc.height - r.h);
      engine.requestRender(); return;
    }
    if (this.mode === 'crop-resize' && this.dragStart) {
      const r = this.dragStart.rect, dx = docPt.x - this.dragStart.docPt.x, dy = docPt.y - this.dragStart.docPt.y;
      let { x, y, w, h } = r;
      if (this.handle.includes('e')) w = Math.max(40, r.w + dx);
      if (this.handle.includes('s')) h = Math.max(40, r.h + dy);
      if (this.handle.includes('w')) { x = Math.min(r.x + r.w - 40, r.x + dx); w = r.w - (x - r.x); }
      if (this.handle.includes('n')) { y = Math.min(r.y + r.h - 40, r.y + dy); h = r.h - (y - r.y); }
      const ratioSel = document.getElementById('crop-ratio').value;
      if (ratioSel !== 'free') h = w / parseFloat(ratioSel);
      engine.cropRect = { x: Utils.clamp(x, 0, this.app.doc.width - 40), y: Utils.clamp(y, 0, this.app.doc.height - 40), w: Utils.clamp(w, 40, this.app.doc.width - x), h: Utils.clamp(h, 40, this.app.doc.height - y) };
      engine.requestRender(); return;
    }

    const sel = this.app.getSelectedLayer();
    if (!sel || sel.locked) return;
    if (this.mode === 'move' || this.mode === 'rotate' || this.mode === 'resize') {
      this.app.imgProc.fastPreview = true;
    }
    if (this.mode === 'move' && this.dragStart) {
      if (Math.hypot(docPt.x - this.dragStart.docPt.x, docPt.y - this.dragStart.docPt.y) * engine.zoom > 6) this.clearLongPress();
      let nx = this.dragStart.lx + (docPt.x - this.dragStart.docPt.x), ny = this.dragStart.ly + (docPt.y - this.dragStart.docPt.y);
      const snapTol = 9 / engine.zoom, snaps = [], doc = this.app.doc;
      const tX = [doc.width / 2, 0, doc.width], tY = [doc.height / 2, 0, doc.height];
      doc.layers.forEach(o => { if (o.id !== sel.id && o.visible && o.type !== 'drawing' && o.type !== 'adjustment') { tX.push(o.x); tY.push(o.y); } });
      if (this.app.showGuides && doc.guides?.length) {
        doc.guides.forEach(g => { if (g.axis === 'v') tX.push(g.pos); else tY.push(g.pos); });
      }

      const hw = (sel.width || 0) / 2, hh = (sel.height || 0) / 2;
      let bestDx = snapTol, snapXPos = null;
      for (const tx of tX) {
        for (const offset of [0, -hw, hw]) {
          const diff = tx - (nx + offset);
          if (Math.abs(diff) < Math.abs(bestDx)) { bestDx = diff; snapXPos = tx; }
        }
      }
      if (snapXPos !== null) { nx += bestDx; snaps.push({ type: 'v', pos: snapXPos }); }

      let bestDy = snapTol, snapYPos = null;
      for (const ty of tY) {
        for (const offset of [0, -hh, hh]) {
          const diff = ty - (ny + offset);
          if (Math.abs(diff) < Math.abs(bestDy)) { bestDy = diff; snapYPos = ty; }
        }
      }
      if (snapYPos !== null) { ny += bestDy; snaps.push({ type: 'h', pos: snapYPos }); }
      engine.snapLines = snaps; sel.x = Math.round(nx); sel.y = Math.round(ny);
      this.dragStart.moved = true; engine.requestRender();
    } else if (this.mode === 'rotate' && this.dragStart) {
      let deg = this.dragStart.layer.rotation + Utils.radToDeg(Math.atan2(docPt.y - sel.y, docPt.x - sel.x) - this.dragStart.angle0);
      if (Math.abs(deg % 90) < 4) deg = Math.round(deg / 90) * 90;
      sel.rotation = Math.round(deg); this.dragStart.moved = true; engine.requestRender();
    } else if (this.mode === 'resize' && this.dragStart) {
      const o = this.dragStart.layer, rad = -Utils.degToRad(o.rotation || 0);
      const dx0 = docPt.x - o.x, dy0 = docPt.y - o.y;
      const lx = dx0 * Math.cos(rad) - dy0 * Math.sin(rad), ly = dx0 * Math.sin(rad) + dy0 * Math.cos(rad);
      let nw = o.width, nh = o.height;
      if (this.handle.includes('e') || this.handle.includes('w')) nw = Math.max(24, Math.abs(lx) * 2);
      if (this.handle.includes('n') || this.handle.includes('s')) nh = Math.max(24, Math.abs(ly) * 2);
      if (['nw', 'ne', 'sw', 'se'].includes(this.handle) && !e.shiftKey) nh = nw / (o.width / Math.max(1, o.height));
      sel.width = Math.round(nw); sel.height = Math.round(nh);
      if (sel.type === 'text' && ['nw', 'ne', 'sw', 'se'].includes(this.handle)) sel.fontSize = Math.max(10, Math.round((o.fontSize || 48) * (nw / Math.max(1, o.width))));
      this.dragStart.moved = true; engine.requestRender();
    }
  }

  onUp(e) {
    this.clearLongPress(); this.pointers.delete(e.pointerId);
    const engine = this.app.engine; engine.snapLines = [];
    if (this.mode === 'guide-drag' && this.dragStart) {
      const g = this.dragStart.guide;
      const r = engine.canvas.getBoundingClientRect();
      const sx = e.clientX - r.left, sy = e.clientY - r.top;
      const droppedOnRuler = engine.showRulers && ((g.axis === 'v' && sx <= engine.rulerSize) || (g.axis === 'h' && sy <= engine.rulerSize));
      engine.activeGuide = null;
      if (droppedOnRuler) {
        this.app.doc.guides = (this.app.doc.guides || []).filter(x => x.id !== g.id);
        Utils.toast('Đã xóa đường gióng');
      }
      this.app.commitChange();
      this.app.renderRightPanel();
    }
    if (this.mode === 'retouch' && this.dragStart) {
      this.app.finishImagePixelEdit(this.dragStart.layer);
    }
    if (this.mode === 'grad-drag' && this.app.gradDrag) {
      const g = this.app.gradDrag;
      if (Math.hypot(g.x1 - g.x0, g.y1 - g.y0) > 6) this.app.applyGradientFromDrag(g);
      this.app.gradDrag = null;
    }
    if (this.mode === 'sel-rect' || this.mode === 'sel-lasso') {
      const s = this.app.selection;
      if (s && ((s.rect && (s.rect.w < 4 || s.rect.h < 4)) || (s.points && s.points.length < 3))) this.app.clearSelection();
      else this.app.renderRightPanel();
    }
    if (this.app.imgProc.fastPreview) {
      this.app.imgProc.fastPreview = false;
      engine.requestRender();
    }
    if (this.mode === 'brush' || this.mode === 'mask' || (this.dragStart && this.dragStart.moved)) { this.app.commitChange(); this.app.renderRightPanel(); }
    if (this.pointers.size === 0) {
      // Cử chỉ chạm nhanh 2 ngón = Undo, 3 ngón = Redo trên màn hình cảm ứng
      const dt = Date.now() - this.multiTap.startTime;
      if (!this.multiTap.moved && dt < 280) {
        if (this.multiTap.maxFingers === 2) { this.app.undo(); Utils.toast('Hoàn tác (Undo)'); }
        else if (this.multiTap.maxFingers === 3) { this.app.redo(); Utils.toast('Làm lại (Redo)'); }
      }
      this.multiTap = { maxFingers: 0, startTime: 0, moved: false };
      this.mode = null; this.dragStart = null; this.handle = null;
      if (e.pointerType !== 'mouse') engine.cursor.visible = false;
    }
    engine.requestRender();
  }
}