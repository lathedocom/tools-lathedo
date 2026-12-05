(function (App) {
  'use strict';

  const { CONST, $, clamp, mk, smoothstep, state, cache, dom, rt, invalidateMask, invalidateComplex } = App;
  const { displayCanvas, displayCtx, overlayCanvas, overlayCtx, canvasBox, stageWrapper, fileInput } = dom;

  // 5. FEATURE 1: RESIZE
  // =========================================================================
  // Thu nhỏ nhiều bước (giảm một nửa mỗi lần) để tránh răng cưa khi giảm ảnh lớn
  function resampleHQ(src, sx, sy, sW, sH, tw, th) {
    tw = Math.max(1, Math.round(tw));
    th = Math.max(1, Math.round(th));
    let cur = src, cx = sx, cy = sy, cw = sW, ch = sH;
    while (cw / 2 >= tw && ch / 2 >= th) {
      const nw = Math.max(tw, Math.floor(cw / 2));
      const nh = Math.max(th, Math.floor(ch / 2));
      const c = mk(nw, nh);
      const cctx = c.getContext('2d');
      cctx.imageSmoothingEnabled = true;
      cctx.imageSmoothingQuality = 'high';
      cctx.drawImage(cur, cx, cy, cw, ch, 0, 0, nw, nh);
      cur = c; cx = 0; cy = 0; cw = nw; ch = nh;
    }
    const out = mk(tw, th);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, cx, cy, cw, ch, 0, 0, tw, th);
    return out;
  }

  function buildResizeCanvas(src, tw, th, maxSide) {
    const f = maxSide ? Math.min(1, maxSide / Math.max(tw, th)) : 1;
    const W = Math.max(1, Math.round(tw * f));
    const H = Math.max(1, Math.round(th * f));
    const fit = state.resize.lockRatio ? 'stretch' : state.resize.fit;
    let sx = 0, sy = 0, sW = src.width, sH = src.height;
    let dx = 0, dy = 0, dW = W, dH = H;
    if (fit === 'contain') {
      const s = Math.min(W / sW, H / sH);
      dW = Math.max(1, Math.round(sW * s));
      dH = Math.max(1, Math.round(sH * s));
      dx = Math.floor((W - dW) / 2);
      dy = Math.floor((H - dH) / 2);
    } else if (fit === 'cover') {
      const s = Math.max(W / sW, H / sH);
      const cw = W / s, ch = H / s;
      sx = (sW - cw) / 2; sy = (sH - ch) / 2;
      sW = cw; sH = ch;
    }
    const piece = resampleHQ(src, sx, sy, sW, sH, dW, dH);
    const out = mk(W, H);
    const ctx = out.getContext('2d');
    if (state.resize.format === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.drawImage(piece, dx, dy);
    return out;
  }

  function renderResizePreview() {
    const out = buildResizeCanvas(state.origCanvas, state.resize.w, state.resize.h, CONST.MAX_PREVIEW);
    displayCanvas.width = out.width;
    displayCanvas.height = out.height;
    overlayCanvas.width = out.width;
    overlayCanvas.height = out.height;
    displayCtx.clearRect(0, 0, out.width, out.height);
    displayCtx.drawImage(out, 0, 0);
  }

  function scheduleResizePreview() {
    App.updateDimBadge();
    if (rt.previewPending) return;
    rt.previewPending = true;
    setTimeout(() => {
      rt.previewPending = false;
      if (state.hasImage && state.activeTab === 'resize' && !state.isComparing) {
        App.renderDisplay();
      }
    }, 30);
  }

  function setResizeMode(mode) {
    state.resize.mode = mode;
    $('btnModePx').classList.toggle('active', mode === 'px');
    $('btnModePct').classList.toggle('active', mode === 'pct');
    $('boxPx').classList.toggle('hidden', mode !== 'px');
    $('boxPct').classList.toggle('hidden', mode !== 'pct');
  }

  function syncResizeInputs() {
    $('inWidth').value = state.resize.w;
    $('inHeight').value = state.resize.h;
    state.resize.pct = Math.round((state.resize.w / state.fullW) * 100);
    const p = clamp(state.resize.pct, 10, 400);
    $('sliderPct').value = p;
    $('valPct').textContent = `${state.resize.pct}%`;
  }

  function toggleLockRatio() {
    state.resize.lockRatio = !state.resize.lockRatio;
    $('btnLockRatio').classList.toggle('unlocked', !state.resize.lockRatio);
    $('boxFit').classList.toggle('hidden', state.resize.lockRatio);
    $('iconLock').innerHTML = state.resize.lockRatio
      ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>'
      : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path>';
    if (state.resize.lockRatio && state.fullW > 0) {
      state.resize.h = Math.max(1, Math.round(state.resize.w * (state.fullH / state.fullW)));
      $('inHeight').value = state.resize.h;
    }
    if (state.hasImage) scheduleResizePreview();
  }

  function applyPct(pct) {
    if (!state.hasImage) return;
    state.resize.pct = pct;
    $('sliderPct').value = clamp(pct, 10, 400);
    $('valPct').textContent = `${pct}%`;
    state.resize.w = clamp(Math.round((state.fullW * pct) / 100), 1, 10000);
    state.resize.h = clamp(Math.round((state.fullH * pct) / 100), 1, 10000);
    $('inWidth').value = state.resize.w;
    $('inHeight').value = state.resize.h;
    scheduleResizePreview();
  }

  function downloadBlob(canvas, filename, mime, quality, onFail) {
    canvas.toBlob((blob) => {
      if (!blob) {
        App.showToast(onFail || 'Không thể tạo tệp. Kích thước có thể vượt giới hạn của trình duyệt.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      const kb = blob.size / 1024;
      const sz = kb > 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.round(kb)} KB`;
      App.showToast(`Đã tải ${canvas.width}×${canvas.height}px (${sz})`);
    }, mime, quality);
  }

  function downloadResized() {
    if (!state.hasImage) return;
    let out;
    try {
      out = buildResizeCanvas(state.fullCanvas, state.resize.w, state.resize.h, 0);
    } catch (err) {
      App.showToast('Kích thước quá lớn, hãy giảm bớt.');
      return;
    }
    const fmt = state.resize.format;
    const ext = fmt === 'image/jpeg' ? 'jpg' : fmt.split('/')[1];
    downloadBlob(out, `${state.fileName}-${out.width}x${out.height}.${ext}`, fmt, state.resize.quality);
  }

  Object.assign(App, {
    resampleHQ, buildResizeCanvas, renderResizePreview, scheduleResizePreview, setResizeMode, syncResizeInputs, toggleLockRatio, applyPct, downloadBlob, downloadResized
  });
})(window.ImgEditor);
