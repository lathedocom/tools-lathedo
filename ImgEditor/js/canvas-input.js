(function (App) {
  'use strict';

  const { CONST, $, clamp, mk, smoothstep, state, cache, dom, rt, invalidateMask, invalidateComplex } = App;
  const { displayCanvas, displayCtx, overlayCanvas, overlayCtx, canvasBox, stageWrapper, fileInput } = dom;

  // 8. OVERLAY (MARCHING ANTS, BRUSH RING) & POINTER EVENTS
  // =========================================================================
  function brushRadiusImg() {
    const rect = overlayCanvas.getBoundingClientRect();
    const k = overlayCanvas.width / Math.max(1, rect.width);
    return Math.max(1, (state.bg.brushSize / 2) * k);
  }

  function drawOverlay() {
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (state.activeTab !== 'removebg') return;
    const bg = state.bg;
    if (bg.removeMode === 'complex' && bg.showScribbles && bg.scribblePreview) {
      overlayCtx.drawImage(bg.scribblePreview, 0, 0);
    }
    if (bg.wandPreview) overlayCtx.drawImage(bg.wandPreview, 0, 0);
    const lw = Math.max(1.5, overlayCanvas.width / 360);

    // Vòng tròn cọ thủ công hoặc cọ quẹt nét nền phức tạp
    const isScribCursor = !bg.manualTool && bg.removeMode === 'complex' && bg.scribbleMode && !state.handTool;
    if (((bg.manualTool === 'eraser' || bg.manualTool === 'restore') || isScribCursor) && bg.hover) {
      const r = isScribCursor ? App.scribbleRadiusImg() : brushRadiusImg();
      const col = isScribCursor
        ? (bg.scribbleMode === 'fg' ? '#16A34A' : '#E5322D')
        : (bg.manualTool === 'eraser' ? '#E5322D' : '#16A34A');
      overlayCtx.save();
      overlayCtx.beginPath();
      overlayCtx.arc(bg.hover.x, bg.hover.y, r, 0, Math.PI * 2);
      overlayCtx.lineWidth = lw;
      overlayCtx.strokeStyle = '#FFFFFF';
      overlayCtx.stroke();
      overlayCtx.beginPath();
      overlayCtx.arc(bg.hover.x, bg.hover.y, r + lw, 0, Math.PI * 2);
      overlayCtx.strokeStyle = col;
      overlayCtx.stroke();
      overlayCtx.restore();
    }

    if (bg.subMode !== 'object') return;
    const hasLasso = bg.selectTool === 'lasso' && bg.lassoPts.length > 1;
    const hasRect = bg.selectTool === 'rect' && bg.rectSel;
    if (!hasLasso && !hasRect) return;

    overlayCtx.save();
    overlayCtx.beginPath();
    if (hasLasso) {
      overlayCtx.moveTo(bg.lassoPts[0].x, bg.lassoPts[0].y);
      for (let i = 1; i < bg.lassoPts.length; i++) overlayCtx.lineTo(bg.lassoPts[i].x, bg.lassoPts[i].y);
      if (!bg.isDrawingSel) overlayCtx.closePath();
    } else {
      const r = bg.rectSel;
      overlayCtx.rect(r.x, r.y, r.w, r.h);
    }
    const lw2 = Math.max(2, Math.round(overlayCanvas.width / 320));
    overlayCtx.lineWidth = lw2;
    overlayCtx.strokeStyle = '#FFFFFF';
    overlayCtx.setLineDash([]);
    overlayCtx.stroke();
    overlayCtx.strokeStyle = '#E5322D';
    overlayCtx.setLineDash([lw2 * 3, lw2 * 3]);
    overlayCtx.lineDashOffset = -rt.antsOffset;
    overlayCtx.stroke();
    overlayCtx.restore();
  }

  function startAnts() {
    if (rt.antsRaf) return;
    const tick = () => {
      rt.antsOffset = (rt.antsOffset + 0.5) % 40;
      drawOverlay();
      rt.antsRaf = requestAnimationFrame(tick);
    };
    rt.antsRaf = requestAnimationFrame(tick);
  }
  function stopAnts() {
    if (rt.antsRaf) { cancelAnimationFrame(rt.antsRaf); rt.antsRaf = null; }
  }

  function getImgPoint(e) {
    const rect = overlayCanvas.getBoundingClientRect();
    const sx = overlayCanvas.width / rect.width;
    const sy = overlayCanvas.height / rect.height;
    return {
      x: clamp((e.clientX - rect.left) * sx, 0, overlayCanvas.width - 1),
      y: clamp((e.clientY - rect.top) * sy, 0, overlayCanvas.height - 1)
    };
  }

  function stamp(cx, cy, r, val) {
    const w = state.origW, h = state.origH, m = state.manualMask;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy <= r2) m[y * w + x] = val;
      }
    }
  }

  function paintStroke(p0, p1) {
    const val = state.bg.manualTool === 'eraser' ? 1 : 2;
    const r = brushRadiusImg();
    const d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const steps = Math.max(1, Math.ceil(d / Math.max(1, r * 0.4)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      stamp(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t, r, val);
    }
    App.scheduleBgProcess();
  }

  // ---- Con trỏ / cảm ứng: vẽ, kéo ảnh (pan), chụm 2 ngón (pinch) ----
  const pointers = new Map();
  let panning = null;
  let pinch = null;

  function cancelCurrentAction() {
    const bg = state.bg;
    if (bg.isDrawingSel) {
      bg.isDrawingSel = false;
      bg.lassoPts = []; bg.rectSel = null; bg.hasSelection = false; bg.cropBounds = null;
      invalidateMask();
      App.renderDisplay();
    }
    if (bg.isPainting) { bg.isPainting = false; bg.lastBrushPt = null; App.runBgPipeline(); }
    if (bg.isScribbling) { bg.isScribbling = false; bg.lastBrushPt = null; invalidateComplex(); App.runBgPipeline(); }
    panning = null;
  }

  function pointerMid() {
    const pts = [...pointers.values()];
    return { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2, d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) };
  }

  overlayCanvas.addEventListener('pointerdown', (e) => {
    if (!state.hasImage) return;
    e.preventDefault();
    try { overlayCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2) {
      cancelCurrentAction();
      const m = pointerMid();
      pinch = { d: m.d, x: m.x, y: m.y };
      return;
    }
    if (pointers.size > 2) return;

    const bg = state.bg;
    const wantPan = state.handTool || e.button === 1 || rt.spaceDown || state.activeTab === 'resize';
    if (wantPan) {
      panning = { sx: e.clientX, sy: e.clientY, vx: state.view.x, vy: state.view.y };
      overlayCanvas.style.cursor = 'grabbing';
      return;
    }
    if (state.activeTab !== 'removebg') return;

    const pt = getImgPoint(e);

    if (bg.manualTool === 'wand') {
      if (bg.subMode === 'object' && !bg.hasSelection) { App.showToast('Hãy chọn đối tượng trước!'); return; }
      const px = App.getOrigData();
      const ix = Math.round(pt.x), iy = Math.round(pt.y);
      const i4 = (iy * state.origW + ix) * 4;
      if (!e.shiftKey && !bg.wandAdd) bg.wandSeeds = [];
      bg.wandSeeds.push({ x: ix, y: iy, r: px[i4], g: px[i4 + 1], b: px[i4 + 2] });
      App.computeWandSelection();
      return;
    }

    if (bg.manualTool === 'eyedropper') {
      if (bg.subMode === 'object' && !bg.hasSelection) { App.showToast('Hãy chọn đối tượng trước!'); return; }
      App.saveUndo();
      const px = App.getOrigData();
      const ix = Math.round(pt.x), iy = Math.round(pt.y);
      const i4 = (iy * state.origW + ix) * 4;
      bg.pickedSeeds.push({ x: ix, y: iy, r: px[i4], g: px[i4 + 1], b: px[i4 + 2] });
      invalidateMask();
      App.runBgPipeline();
      App.showToast('Đã thêm điểm màu nền!');
      return;
    }

    if (bg.manualTool === 'eraser' || bg.manualTool === 'restore') {
      if (bg.subMode === 'object' && !bg.hasSelection) { App.showToast('Hãy chọn đối tượng trước!'); return; }
      App.saveUndo();
      bg.isPainting = true;
      bg.lastBrushPt = pt;
      paintStroke(pt, pt);
      return;
    }

    if (bg.removeMode === 'complex' && bg.scribbleMode && (bg.subMode === 'full' || bg.hasSelection)) {
      App.saveUndo();
      bg.isScribbling = true;
      bg.lastBrushPt = pt;
      App.paintScribbleStroke(pt, pt);
      return;
    }

    if (bg.subMode === 'object') {
      App.saveUndo();
      bg.isDrawingSel = true;
      bg.hasSelection = false;
      bg.cropBounds = null;
      invalidateMask();
      App.renderDisplay();
      if (bg.selectTool === 'lasso') bg.lassoPts = [pt];
      else bg.rectSel = { x: pt.x, y: pt.y, w: 0, h: 0 };
      startAnts();
    }
  });

  overlayCanvas.addEventListener('pointermove', (e) => {
    if (!state.hasImage) return;
    const had = pointers.has(e.pointerId);
    if (had) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const bg = state.bg;

    if (pinch && pointers.size >= 2) {
      e.preventDefault();
      const m = pointerMid();
      if (pinch.d > 0 && m.d > 0) App.zoomAt(m.x, m.y, state.view.zoom * (m.d / pinch.d));
      state.view.x += m.x - pinch.x;
      state.view.y += m.y - pinch.y;
      App.applyView();
      pinch = { d: m.d, x: m.x, y: m.y };
      return;
    }

    if (panning) {
      e.preventDefault();
      state.view.x = panning.vx + (e.clientX - panning.sx);
      state.view.y = panning.vy + (e.clientY - panning.sy);
      App.applyView();
      return;
    }

    if (state.activeTab !== 'removebg') return;
    const pt = getImgPoint(e);

    if (bg.manualTool === 'eraser' || bg.manualTool === 'restore') {
      bg.hover = pt;
      if (bg.isPainting) {
        e.preventDefault();
        paintStroke(bg.lastBrushPt || pt, pt);
        bg.lastBrushPt = pt;
      }
      if (!rt.antsRaf) drawOverlay();
      return;
    }

    if (!bg.manualTool && bg.removeMode === 'complex' && bg.scribbleMode) {
      bg.hover = pt;
      if (bg.isScribbling) {
        e.preventDefault();
        App.paintScribbleStroke(bg.lastBrushPt || pt, pt);
        bg.lastBrushPt = pt;
      }
      if (!rt.antsRaf) drawOverlay();
      return;
    }

    if (bg.isDrawingSel) {
      e.preventDefault();
      if (bg.selectTool === 'lasso') {
        const last = bg.lassoPts[bg.lassoPts.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 3) bg.lassoPts.push(pt);
      } else if (bg.rectSel) {
        bg.rectSel.w = pt.x - bg.rectSel.x;
        bg.rectSel.h = pt.y - bg.rectSel.y;
      }
    }
  });

  function endPointer(e) {
    pointers.delete(e.pointerId);
    try { overlayCanvas.releasePointerCapture(e.pointerId); } catch (_) {}
    if (pointers.size < 2) pinch = null;
    if (panning) {
      panning = null;
      App.updateHint();
      return;
    }
    const bg = state.bg;
    if (bg.isPainting) {
      bg.isPainting = false;
      bg.lastBrushPt = null;
      App.runBgPipeline();
    }
    if (bg.isScribbling) {
      bg.isScribbling = false;
      bg.lastBrushPt = null;
      invalidateComplex();
      App.runBgPipeline();
    }
    if (bg.isDrawingSel) {
      bg.isDrawingSel = false;
      if (bg.selectTool === 'rect' && bg.rectSel) {
        const r = bg.rectSel;
        bg.rectSel = { x: Math.min(r.x, r.x + r.w), y: Math.min(r.y, r.y + r.h), w: Math.abs(r.w), h: Math.abs(r.h) };
      }
      const okLasso = bg.selectTool === 'lasso' && bg.lassoPts.length > 4;
      const okRect = bg.selectTool === 'rect' && bg.rectSel && bg.rectSel.w > 8 && bg.rectSel.h > 8;
      if (okLasso || okRect) {
        bg.hasSelection = true;
        invalidateMask();
        App.updateHint();
        App.runBgPipeline();
        App.showToast('Đã tách nền đối tượng!');
      } else {
        bg.lassoPts = []; bg.rectSel = null; bg.hasSelection = false; bg.cropBounds = null;
        invalidateMask();
        bg.undoStack.pop(); // bỏ bản lưu của thao tác chọn không hợp lệ
        App.updateUndoBtn();
        App.renderDisplay();
      }
    }
  }
  overlayCanvas.addEventListener('pointerup', endPointer);
  overlayCanvas.addEventListener('pointercancel', endPointer);
  overlayCanvas.addEventListener('pointerleave', () => { state.bg.hover = null; if (!rt.antsRaf) drawOverlay(); });

  // Lăn chuột để thu phóng quanh con trỏ
  stageWrapper.addEventListener('wheel', (e) => {
    if (!state.hasImage) return;
    e.preventDefault();
    const f = Math.exp(-e.deltaY * 0.0015);
    App.zoomAt(e.clientX, e.clientY, state.view.zoom * f);
  }, { passive: false });

  Object.assign(App, {
    brushRadiusImg, drawOverlay, startAnts, stopAnts, getImgPoint, stamp, paintStroke, cancelCurrentAction, pointerMid, endPointer
  });
})(window.ImgEditor);
