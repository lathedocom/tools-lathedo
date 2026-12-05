(function (App) {
  'use strict';

  const { CONST, $, clamp, mk, smoothstep, state, cache, dom, rt, invalidateMask, invalidateComplex } = App;
  const { displayCanvas, displayCtx, overlayCanvas, overlayCtx, canvasBox, stageWrapper, fileInput } = dom;

  // 3. IMAGE LOADING & HISTORY
  // =========================================================================
  function triggerUpload() { fileInput.click(); }

  function handleFile(file) {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      App.showToast('Vui lòng chọn tệp ảnh PNG, JPG hoặc WEBP.');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      state.fileName = (file.name || 'lathedo').replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 40) || 'lathedo';
      loadSourceImage(img);
      App.showToast('Đã tải ảnh lên thành công!');
    };
    img.onerror = () => { URL.revokeObjectURL(url); App.showToast('Không thể đọc tệp ảnh này.'); };
    img.src = url;
  }

  function loadSourceImage(source) {
    let w = source.naturalWidth || source.width;
    let h = source.naturalHeight || source.height;
    if (!w || !h) { App.showToast('Ảnh không hợp lệ.'); return; }
    let s = Math.min(1, CONST.MAX_FULL_SIDE / Math.max(w, h), Math.sqrt(CONST.MAX_FULL_AREA / (w * h)));
    const fw = Math.max(1, Math.round(w * s));
    const fh = Math.max(1, Math.round(h * s));
    const full = mk(fw, fh);
    full.getContext('2d').drawImage(source, 0, 0, fw, fh);
    setSource(full, false);
  }

  // Đặt ảnh gốc mới (xoay/lật/áp dụng đối tượng/tải mới) và đặt lại mọi trạng thái phụ thuộc kích thước
  function setSource(full, keepHistory) {
    state.hasImage = true;
    state.fullCanvas = full;
    state.fullW = full.width;
    state.fullH = full.height;

    const s = Math.min(1, CONST.MAX_WORK / Math.max(full.width, full.height));
    if (s >= 1) {
      state.origCanvas = full;
    } else {
      state.origCanvas = App.resampleHQ(full, 0, 0, full.width, full.height, Math.round(full.width * s), Math.round(full.height * s));
    }
    state.origW = state.origCanvas.width;
    state.origH = state.origCanvas.height;
    state.workCanvas = mk(state.origW, state.origH);
    state.manualMask = new Uint8Array(state.origW * state.origH);
    state.scribbleMask = new Uint8Array(state.origW * state.origH);
    cache.orig = null;
    if (!keepHistory) state.imgHistory = [];

    // reset resize
    state.resize.w = state.fullW;
    state.resize.h = state.fullH;
    state.resize.pct = 100;
    $('inWidth').value = state.fullW;
    $('inHeight').value = state.fullH;
    $('sliderPct').value = 100;
    $('valPct').textContent = '100%';
    $('lblOrigDim').textContent = `${state.fullW} × ${state.fullH} px`;
    $('lblNewDim').textContent = `${state.fullW} × ${state.fullH} px`;

    // reset remove-bg
    const bg = state.bg;
    bg.pickedSeeds = []; bg.undoStack = []; bg.lassoPts = []; bg.rectSel = null;
    bg.hasSelection = false; bg.cropBounds = null; bg.isDrawingSel = false; bg.isPainting = false;
    bg.hover = null; bg.lastBrushPt = null;
    bg.wandSeeds = []; bg.wandMask = null; bg.wandPreview = null;
    bg.isScribbling = false; bg.scribblePreview = null;
    $('wandActionRow').classList.add('hidden');
    invalidateMask();

    const note = $('bgResNote');
    if (s < 1) {
      note.textContent = `Ảnh lớn được xử lý tách nền ở ${state.origW} × ${state.origH} px để chạy mượt. Đổi kích thước vẫn dùng ảnh gốc ${state.fullW} × ${state.fullH} px.`;
      note.classList.remove('hidden');
    } else {
      note.classList.add('hidden');
    }

    $('emptyState').classList.add('hidden');
    stageWrapper.classList.remove('hidden');
    $('btnHeaderDownload').disabled = false;
    $('btnHeaderCompare').disabled = false;

    App.resetView();
    App.updateUndoBtn();
    App.refreshWorkspace();
  }

  function pushHistory() {
    state.imgHistory.push(state.fullCanvas); // canvas gốc không bao giờ bị sửa nên chỉ cần giữ tham chiếu
    if (state.imgHistory.length > CONST.MAX_HISTORY) state.imgHistory.shift();
    App.updateUndoBtn();
  }

  function transformImage(kind) {
    if (!state.hasImage) return;
    const src = state.fullCanvas;
    const w = src.width, h = src.height;
    let out;
    if (kind === 'rotL') {
      out = mk(h, w); const c = out.getContext('2d'); c.translate(0, w); c.rotate(-Math.PI / 2); c.drawImage(src, 0, 0);
    } else if (kind === 'rotR') {
      out = mk(h, w); const c = out.getContext('2d'); c.translate(h, 0); c.rotate(Math.PI / 2); c.drawImage(src, 0, 0);
    } else if (kind === 'flipH') {
      out = mk(w, h); const c = out.getContext('2d'); c.translate(w, 0); c.scale(-1, 1); c.drawImage(src, 0, 0);
    } else {
      out = mk(w, h); const c = out.getContext('2d'); c.translate(0, h); c.scale(1, -1); c.drawImage(src, 0, 0);
    }
    pushHistory();
    setSource(out, true);
    App.showToast('Đã áp dụng! (Vùng chọn tách nền được đặt lại)');
  }

  Object.assign(App, {
    triggerUpload, handleFile, loadSourceImage, setSource, pushHistory, transformImage
  });
})(window.ImgEditor);
