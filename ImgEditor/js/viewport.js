(function (App) {
  'use strict';

  const { CONST, $, clamp, mk, smoothstep, state, cache, dom, rt, invalidateMask, invalidateComplex } = App;
  const { displayCanvas, displayCtx, overlayCanvas, overlayCtx, canvasBox, stageWrapper, fileInput } = dom;

  // 2. TOAST, VIEW (ZOOM/PAN), BACKDROP, COMPARE
  // =========================================================================
  function showToast(msg) {
    $('toastMsg').textContent = msg;
    $('toast').classList.remove('hidden');
    clearTimeout(rt.toastTimer);
    rt.toastTimer = setTimeout(() => $('toast').classList.add('hidden'), 2600);
  }

  function applyView() {
    const v = state.view;
    canvasBox.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.zoom})`;
    $('zoomLabel').textContent = `${Math.round(v.zoom * 100)}%`;
  }

  function resetView() {
    state.view = { zoom: 1, x: 0, y: 0 };
    applyView();
  }

  // Thu phóng quanh một điểm trên màn hình (giữ nguyên điểm đó đứng yên)
  function zoomAt(cx, cy, newZoom) {
    const v = state.view;
    const z = clamp(newZoom, 0.25, 8);
    const r = canvasBox.getBoundingClientRect();
    const centerX = r.left + r.width / 2 - v.x;
    const centerY = r.top + r.height / 2 - v.y;
    const k = z / v.zoom;
    v.x = (cx - centerX) - k * (cx - centerX - v.x);
    v.y = (cy - centerY) - k * (cy - centerY - v.y);
    v.zoom = z;
    applyView();
  }

  function zoomCenter(factor) {
    const r = stageWrapper.getBoundingClientRect();
    zoomAt(r.left + r.width / 2, r.top + r.height / 2, state.view.zoom * factor);
  }

  function fitCanvas() {
    if (!state.hasImage) return;
    const maxW = Math.max(120, stageWrapper.clientWidth - 40);
    const maxH = Math.max(120, stageWrapper.clientHeight - 92);
    const ratio = Math.min(maxW / displayCanvas.width, maxH / displayCanvas.height, 3);
    canvasBox.style.width = `${Math.max(1, Math.round(displayCanvas.width * ratio))}px`;
    canvasBox.style.height = `${Math.max(1, Math.round(displayCanvas.height * ratio))}px`;
    displayCanvas.style.imageRendering = ratio > 1.5 ? 'pixelated' : 'auto';
  }
  if (window.ResizeObserver) new ResizeObserver(() => fitCanvas()).observe(stageWrapper);
  else window.addEventListener('resize', fitCanvas);

  function setBackdrop(mode) {
    canvasBox.classList.remove('checkerboard');
    canvasBox.style.backgroundColor = '';
    ['swChecker', 'swWhite', 'swDark'].forEach((id) => $(id).classList.remove('active'));
    if (mode === 'checker') { canvasBox.classList.add('checkerboard'); $('swChecker').classList.add('active'); }
    else if (mode === 'white') { canvasBox.style.backgroundColor = '#ffffff'; $('swWhite').classList.add('active'); }
    else { canvasBox.style.backgroundColor = '#111827'; $('swDark').classList.add('active'); }
  }

  function setCompare(active) {
    if (!state.hasImage || state.isComparing === active) return;
    state.isComparing = active;
    if (active) {
      displayCanvas.width = state.origW;
      displayCanvas.height = state.origH;
      displayCtx.drawImage(state.origCanvas, 0, 0);
    } else {
      renderDisplay();
    }
    fitCanvas();
  }

  function setHand(on) {
    state.handTool = on;
    $('btnHand').classList.toggle('active', on);
    if (on) App.setManualTool(null);
    updateHint();
  }

  // 4. TAB & WORKSPACE
  // =========================================================================
  function switchTab(tab) {
    setCompare(false);
    state.activeTab = tab;
    const isResize = tab === 'resize';
    $('deskTabResize').classList.toggle('active', isResize);
    $('deskTabRemoveBg').classList.toggle('active', !isResize);
    $('mobTabResize').classList.toggle('active', isResize);
    $('mobTabRemoveBg').classList.toggle('active', !isResize);
    $('panelResize').classList.toggle('hidden', !isResize);
    $('panelRemoveBg').classList.toggle('hidden', isResize);
    $('drawerTitleText').textContent = isResize ? 'Đổi kích thước' : 'Tách nền';
    App.updateUndoBtn();
    refreshWorkspace();
  }

  function refreshWorkspace() {
    if (!state.hasImage) return;
    updateHint();
    if (state.activeTab === 'resize') {
      App.stopAnts();
      renderDisplay();
    } else if (state.bg.subMode === 'full') {
      App.stopAnts();
      App.runBgPipeline();
    } else {
      if (state.bg.hasSelection) App.runBgPipeline(); else renderDisplay();
      App.startAnts();
    }
    updateDimBadge();
    App.updateObjOutputUI();
    fitCanvas();
    App.drawOverlay();
  }

  function renderDisplay() {
    if (!state.hasImage) return;
    if (state.activeTab === 'resize') {
      App.renderResizePreview();
    } else {
      displayCanvas.width = state.origW;
      displayCanvas.height = state.origH;
      overlayCanvas.width = state.origW;
      overlayCanvas.height = state.origH;
      displayCtx.clearRect(0, 0, state.origW, state.origH);
      if (state.bg.subMode === 'object' && !state.bg.hasSelection) {
        displayCtx.drawImage(state.origCanvas, 0, 0);
      } else {
        displayCtx.drawImage(state.workCanvas, 0, 0);
      }
    }
    fitCanvas();
  }

  function updateDimBadge() {
    if (!state.hasImage) return;
    if (state.activeTab === 'resize') {
      const t = `${state.resize.w} × ${state.resize.h} px`;
      $('badgeDim').textContent = t;
      $('lblNewDim').textContent = t;
    } else {
      $('badgeDim').textContent = `${state.origW} × ${state.origH} px`;
    }
  }

  function updateHint() {
    const hint = $('stageHint');
    const bg = state.bg;
    if (state.activeTab === 'resize' || state.handTool) {
      hint.classList.add('hidden');
      overlayCanvas.style.cursor = state.handTool || state.activeTab === 'resize' ? 'grab' : 'default';
      if (state.handTool && state.activeTab === 'removebg') {
        hint.textContent = 'Kéo để di chuyển ảnh';
        hint.classList.remove('hidden');
      }
      return;
    }
    let text = '';
    let cursor = 'default';
    if (bg.manualTool === 'wand') {
      text = bg.wandMask
        ? 'Bấm Delete để xóa mảng, hoặc chọn Khôi phục mảng (Shift+Click chọn thêm, Esc bỏ chọn)'
        : 'Chạm vào mảng màu cần chọn (như khe trắng ở sừng)';
      cursor = 'crosshair';
    }
    else if (bg.manualTool === 'eyedropper') { text = 'Chạm vào vùng nền muốn xóa thêm'; cursor = 'crosshair'; }
    else if (bg.manualTool === 'eraser') { text = 'Kéo cọ để xóa thủ công'; cursor = 'none'; }
    else if (bg.manualTool === 'restore') { text = 'Kéo cọ để khôi phục vùng ảnh'; cursor = 'none'; }
    else if (bg.removeMode === 'complex' && bg.scribbleMode) {
      text = bg.scribbleMode === 'fg'
        ? 'Quẹt nét XANH lên vật thể cần giữ (thả tay để tách)'
        : 'Quẹt nét ĐỎ lên vùng nền cần xóa (thả tay để tách)';
      cursor = 'none';
    }
    else if (bg.subMode === 'object') {
      text = bg.hasSelection
        ? 'Đã chọn đối tượng — chỉnh thanh trượt hoặc tải PNG'
        : (bg.selectTool === 'lasso' ? 'Vẽ vòng tự do quanh đối tượng' : 'Kéo khung chữ nhật quanh đối tượng');
      cursor = 'crosshair';
    } else {
      text = 'Hai ngón / lăn chuột để thu phóng, giữ Space để kéo';
    }
    hint.textContent = text;
    hint.classList.toggle('hidden', !text);
    overlayCanvas.style.cursor = cursor;
  }

  Object.assign(App, {
    showToast, applyView, resetView, zoomAt, zoomCenter, fitCanvas, setBackdrop, setCompare, setHand, switchTab, refreshWorkspace, renderDisplay, updateDimBadge, updateHint
  });
})(window.ImgEditor);
