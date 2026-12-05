(function (App) {
  'use strict';

  const { CONST, $, clamp, mk, smoothstep, state, cache, dom, rt, invalidateMask, invalidateComplex } = App;
  const { displayCanvas, displayCtx, overlayCanvas, overlayCtx, canvasBox, stageWrapper, fileInput } = dom;

  // 9. EVENT LISTENERS
  // =========================================================================
  $('logoBtn').addEventListener('click', App.triggerUpload);
  $('btnOpenNew').addEventListener('click', App.triggerUpload);
  $('btnUploadCenter').addEventListener('click', (e) => { e.stopPropagation(); App.triggerUpload(); });

  const dropZone = $('dropZone');
  dropZone.addEventListener('click', App.triggerUpload);
  dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) App.handleFile(f);
  });

  window.addEventListener('paste', (e) => {
    const items = (e.clipboardData && e.clipboardData.items) || [];
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) { App.handleFile(f); e.preventDefault(); return; }
      }
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) { App.handleFile(e.target.files[0]); fileInput.value = ''; }
  });

  // Hộp thoại hướng dẫn
  const helpModal = $('helpModal');
  function openHelp() { helpModal.classList.remove('hidden'); }
  function closeHelp() { helpModal.classList.add('hidden'); }
  $('btnHelp').addEventListener('click', openHelp);
  $('btnCloseHelp').addEventListener('click', closeHelp);
  $('btnCloseHelpFoot').addEventListener('click', closeHelp);
  helpModal.addEventListener('click', (e) => { if (e.target === helpModal) closeHelp(); });

  // Bàn phím
  document.addEventListener('keydown', (e) => {
    if (!helpModal.classList.contains('hidden')) {
      if (e.key === 'Escape') { e.preventDefault(); closeHelp(); }
      return;
    }
    const tag = e.target && e.target.tagName;
    const typing = tag === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox' && e.target.type !== 'color';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); App.performUndo(); return; }
    if (typing) return;
    if (state.activeTab === 'removebg' && state.bg.wandMask) {
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); App.deleteWandSelection(); return; }
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd')) { e.preventDefault(); App.clearWandSelection(); return; }
    }
    if (e.code === 'Space' && tag !== 'BUTTON') { rt.spaceDown = true; e.preventDefault(); }
    if (state.activeTab === 'removebg' && (e.key === '[' || e.key === ']')) {
      if (!state.bg.manualTool && state.bg.removeMode === 'complex' && state.bg.scribbleMode) {
        const v = clamp(state.bg.scribbleSize + (e.key === ']' ? 4 : -4), 6, 80);
        state.bg.scribbleSize = v;
        $('sliderScribbleSize').value = v;
        $('valScribbleSize').textContent = `${v} px`;
        App.drawOverlay();
      } else {
        const v = clamp(state.bg.brushSize + (e.key === ']' ? 6 : -6), 6, 120);
        state.bg.brushSize = v;
        $('sliderBrush').value = v;
        $('valBrush').textContent = `${v} px`;
        App.drawOverlay();
      }
    }
  });
  document.addEventListener('keyup', (e) => { if (e.code === 'Space') rt.spaceDown = false; });

  // Tabs
  $('deskTabResize').addEventListener('click', () => App.switchTab('resize'));
  $('deskTabRemoveBg').addEventListener('click', () => App.switchTab('removebg'));
  $('mobTabResize').addEventListener('click', () => App.switchTab('resize'));
  $('mobTabRemoveBg').addEventListener('click', () => App.switchTab('removebg'));

  $('drawerHandle').addEventListener('click', () => {
    const sb = $('sidebar');
    sb.classList.toggle('collapsed');
    $('drawerChevron').style.transform = sb.classList.contains('collapsed') ? 'rotate(180deg)' : 'rotate(0deg)';
    setTimeout(App.fitCanvas, 60);
  });

  $('btnUndo').addEventListener('click', App.performUndo);
  $('btnHeaderDownload').addEventListener('click', () => {
    if (state.activeTab === 'resize') App.downloadResized(); else App.downloadBgResult();
  });

  [$('btnHeaderCompare'), $('btnStageCompare')].forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); App.setCompare(true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, () => App.setCompare(false)));
  });

  // Zoom, Hand, Backdrop
  $('btnZoomOut').addEventListener('click', () => App.zoomCenter(1 / 1.25));
  $('btnZoomIn').addEventListener('click', () => App.zoomCenter(1.25));
  $('btnZoomReset').addEventListener('click', () => { App.resetView(); App.fitCanvas(); });
  $('btnHand').addEventListener('click', () => App.setHand(!state.handTool));
  $('swChecker').addEventListener('click', () => App.setBackdrop('checker'));
  $('swWhite').addEventListener('click', () => App.setBackdrop('white'));
  $('swDark').addEventListener('click', () => App.setBackdrop('dark'));

  // ---- Resize controls ----
  $('btnRotL').addEventListener('click', () => App.transformImage('rotL'));
  $('btnRotR').addEventListener('click', () => App.transformImage('rotR'));
  $('btnFlipH').addEventListener('click', () => App.transformImage('flipH'));
  $('btnFlipV').addEventListener('click', () => App.transformImage('flipV'));

  $('btnModePx').addEventListener('click', () => App.setResizeMode('px'));
  $('btnModePct').addEventListener('click', () => App.setResizeMode('pct'));
  $('btnLockRatio').addEventListener('click', App.toggleLockRatio);

  $('inWidth').addEventListener('input', (e) => {
    const w = parseInt(e.target.value, 10);
    if (!w || w < 1 || !state.hasImage) return;
    state.resize.w = Math.min(10000, w);
    if (state.resize.lockRatio) {
      state.resize.h = clamp(Math.round(state.resize.w * (state.fullH / state.fullW)), 1, 10000);
      $('inHeight').value = state.resize.h;
    }
    state.resize.pct = Math.round((state.resize.w / state.fullW) * 100);
    App.scheduleResizePreview();
  });
  $('inHeight').addEventListener('input', (e) => {
    const h = parseInt(e.target.value, 10);
    if (!h || h < 1 || !state.hasImage) return;
    state.resize.h = Math.min(10000, h);
    if (state.resize.lockRatio) {
      state.resize.w = clamp(Math.round(state.resize.h * (state.fullW / state.fullH)), 1, 10000);
      $('inWidth').value = state.resize.w;
    }
    App.scheduleResizePreview();
  });
  ['inWidth', 'inHeight'].forEach((id) => $(id).addEventListener('blur', () => {
    if (state.hasImage) { $('inWidth').value = state.resize.w; $('inHeight').value = state.resize.h; }
  }));

  document.querySelectorAll('[data-px]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.hasImage) return;
      const [pw, ph] = btn.getAttribute('data-px').split(',').map(Number);
      if (state.resize.lockRatio) {
        // Khóa tỷ lệ: vừa lọt trong khung preset
        const s = Math.min(pw / state.fullW, ph / state.fullH);
        state.resize.w = Math.max(1, Math.round(state.fullW * s));
        state.resize.h = Math.max(1, Math.round(state.fullH * s));
      } else {
        state.resize.w = pw;
        state.resize.h = ph;
      }
      App.syncResizeInputs();
      App.scheduleResizePreview();
    });
  });

  document.querySelectorAll('[data-fit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.resize.fit = btn.getAttribute('data-fit');
      document.querySelectorAll('[data-fit]').forEach((b) => b.classList.toggle('active', b === btn));
      App.scheduleResizePreview();
    });
  });

  $('sliderPct').addEventListener('input', (e) => App.applyPct(parseInt(e.target.value, 10)));
  document.querySelectorAll('[data-pct]').forEach((btn) => {
    btn.addEventListener('click', () => App.applyPct(parseInt(btn.getAttribute('data-pct'), 10)));
  });

  document.querySelectorAll('[data-fmt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.resize.format = btn.getAttribute('data-fmt');
      document.querySelectorAll('[data-fmt]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      $('boxQuality').classList.toggle('hidden', state.resize.format === 'image/png');
      App.scheduleResizePreview();
    });
  });

  $('sliderQuality').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    state.resize.quality = v / 100;
    $('valQuality').textContent = `${v}%`;
  });

  $('btnResetSize').addEventListener('click', () => {
    if (!state.hasImage) return;
    state.resize.w = state.fullW;
    state.resize.h = state.fullH;
    App.syncResizeInputs();
    App.scheduleResizePreview();
  });
  $('btnDownloadResize').addEventListener('click', App.downloadResized);

  // ---- Remove BG controls ----
  function setManualTool(tool) {
    state.bg.manualTool = state.bg.manualTool === tool ? null : tool;
    if (state.bg.manualTool && state.handTool) { state.handTool = false; $('btnHand').classList.remove('active'); }
    $('toolWand').classList.toggle('active', state.bg.manualTool === 'wand');
    $('toolEyedropper').classList.toggle('active', state.bg.manualTool === 'eyedropper');
    $('toolEraser').classList.toggle('active', state.bg.manualTool === 'eraser');
    $('toolRestore').classList.toggle('active', state.bg.manualTool === 'restore');
    const showBrush = state.bg.manualTool === 'eraser' || state.bg.manualTool === 'restore';
    $('boxBrushSize').classList.toggle('hidden', !showBrush);
    $('boxWandControls').classList.toggle('hidden', state.bg.manualTool !== 'wand');
    if (state.bg.manualTool) {
      $('btnScribbleFg').classList.remove('active');
      $('btnScribbleBg').classList.remove('active');
    } else if (state.bg.removeMode === 'complex' && state.bg.scribbleMode) {
      $('btnScribbleFg').classList.toggle('active', state.bg.scribbleMode === 'fg');
      $('btnScribbleBg').classList.toggle('active', state.bg.scribbleMode === 'bg');
    }
    if (state.bg.manualTool !== 'wand' && state.bg.wandMask) App.clearWandSelection();
    state.bg.hover = null;
    App.updateHint();
    if (state.hasImage) App.drawOverlay();
  }

  function resetSelection() {
    const bg = state.bg;
    bg.lassoPts = []; bg.rectSel = null; bg.hasSelection = false; bg.cropBounds = null;
    App.clearWandSelection();
    invalidateMask();
  }

  $('btnSubFull').addEventListener('click', () => {
    state.bg.subMode = 'full';
    setManualTool(null);
    $('btnSubFull').classList.add('active');
    $('btnSubObject').classList.remove('active');
    $('objectControls').classList.add('hidden');
    invalidateMask();
    App.refreshWorkspace();
  });
  $('btnSubObject').addEventListener('click', () => {
    state.bg.subMode = 'object';
    setManualTool(null);
    $('btnSubObject').classList.add('active');
    $('btnSubFull').classList.remove('active');
    $('objectControls').classList.remove('hidden');
    invalidateMask();
    App.refreshWorkspace();
  });

  $('btnSelLasso').addEventListener('click', () => {
    state.bg.selectTool = 'lasso';
    setManualTool(null);
    $('btnSelLasso').classList.add('active');
    $('btnSelRect').classList.remove('active');
    resetSelection();
    App.refreshWorkspace();
  });
  $('btnSelRect').addEventListener('click', () => {
    state.bg.selectTool = 'rect';
    setManualTool(null);
    $('btnSelRect').classList.add('active');
    $('btnSelLasso').classList.remove('active');
    resetSelection();
    App.refreshWorkspace();
  });

  $('chkObjRemoveBg').addEventListener('change', (e) => {
    state.bg.objRemoveBg = e.target.checked;
    App.scheduleBgProcess();
  });
  $('btnClearSel').addEventListener('click', () => {
    resetSelection();
    App.refreshWorkspace();
  });

  function setRemoveMode(mode) {
    state.bg.removeMode = mode;
    $('btnRmEdge').classList.toggle('active', mode === 'edge');
    $('btnRmGlobal').classList.toggle('active', mode === 'global');
    $('btnRmComplex').classList.toggle('active', mode === 'complex');
    $('boxComplexControls').classList.toggle('hidden', mode !== 'complex');
    $('boxTolSlider').classList.toggle('hidden', mode === 'complex');
    if (mode === 'complex') {
      setManualTool(null);
      if (!state.bg.scribbleMode) setScribbleMode('fg');
    }
    App.updateHint();
    App.drawOverlay();
    App.scheduleBgProcess();
  }

  function setScribbleMode(m) {
    state.bg.scribbleMode = m;
    if (m) {
      if (state.bg.manualTool) setManualTool(null);
      if (state.handTool) { state.handTool = false; $('btnHand').classList.remove('active'); }
    }
    $('btnScribbleFg').classList.toggle('active', m === 'fg');
    $('btnScribbleBg').classList.toggle('active', m === 'bg');
    App.updateHint();
    if (state.hasImage) App.drawOverlay();
  }

  $('btnRmEdge').addEventListener('click', () => setRemoveMode('edge'));
  $('btnRmGlobal').addEventListener('click', () => setRemoveMode('global'));
  $('btnRmComplex').addEventListener('click', () => setRemoveMode('complex'));

  $('btnScribbleFg').addEventListener('click', () => setScribbleMode('fg'));
  $('btnScribbleBg').addEventListener('click', () => setScribbleMode('bg'));
  $('sliderScribbleSize').addEventListener('input', (e) => {
    state.bg.scribbleSize = parseInt(e.target.value, 10);
    $('valScribbleSize').textContent = `${state.bg.scribbleSize} px`;
  });
  $('sliderComplexBias').addEventListener('input', (e) => {
    state.bg.complexBias = parseInt(e.target.value, 10);
    $('valComplexBias').textContent = state.bg.complexBias > 0 ? `+${state.bg.complexBias}` : `${state.bg.complexBias}`;
    App.scheduleBgProcess();
  });
  $('chkAutoBorderBg').addEventListener('change', (e) => {
    state.bg.autoBorderBg = e.target.checked;
    invalidateComplex();
    App.scheduleBgProcess();
  });
  $('chkComplexRefine').addEventListener('change', (e) => {
    state.bg.complexRefine = e.target.checked;
    invalidateComplex();
    App.scheduleBgProcess();
  });
  $('chkShowScribbles').addEventListener('change', (e) => {
    state.bg.showScribbles = e.target.checked;
    if (state.hasImage) App.drawOverlay();
  });
  $('btnClearScribbles').addEventListener('click', () => {
    if (!state.hasImage) return;
    App.saveUndo();
    state.scribbleMask = new Uint8Array(state.origW * state.origH);
    state.bg.scribblePreview = null;
    invalidateComplex();
    App.runBgPipeline();
    App.drawOverlay();
    App.showToast('Đã xóa toàn bộ nét quẹt.');
  });

  $('btnObjOutCrop').addEventListener('click', () => { state.bg.outputMode = 'crop'; App.updateObjOutputUI(); });
  $('btnObjOutKeep').addEventListener('click', () => { state.bg.outputMode = 'keep'; App.updateObjOutputUI(); });

  $('btnApplyObjToEditor').addEventListener('click', () => {
    const bg = state.bg;
    if (!state.hasImage || !bg.hasSelection || !bg.cropBounds) return;
    const b = bg.cropBounds;
    const cropped = mk(b.w, b.h);
    cropped.getContext('2d').drawImage(state.workCanvas, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    App.pushHistory();
    App.setSource(cropped, true);
    App.showToast(`Đã áp dụng đối tượng (${b.w}×${b.h}px) vào trình chỉnh sửa!`);
  });

  $('sliderTol').addEventListener('input', (e) => {
    state.bg.tolerance = parseInt(e.target.value, 10);
    $('valTol').textContent = state.bg.tolerance;
    App.scheduleBgProcess();
  });
  $('sliderChoke').addEventListener('input', (e) => {
    state.bg.choke = parseInt(e.target.value, 10);
    $('valChoke').textContent = `${state.bg.choke} px`;
    App.scheduleBgProcess();
  });
  $('sliderSmooth').addEventListener('input', (e) => {
    state.bg.smooth = parseInt(e.target.value, 10);
    $('valSmooth').textContent = `${state.bg.smooth} px`;
    App.scheduleBgProcess();
  });
  $('sliderDefringe').addEventListener('input', (e) => {
    state.bg.defringe = parseInt(e.target.value, 10);
    $('valDefringe').textContent = `${state.bg.defringe}%`;
    App.scheduleBgProcess();
  });
  $('sliderBrush').addEventListener('input', (e) => {
    state.bg.brushSize = parseInt(e.target.value, 10);
    $('valBrush').textContent = `${state.bg.brushSize} px`;
  });

  $('toolWand').addEventListener('click', () => setManualTool('wand'));
  $('sliderWandTol').addEventListener('input', (e) => {
    state.bg.wandTol = parseInt(e.target.value, 10);
    $('valWandTol').textContent = state.bg.wandTol;
    if (state.bg.wandSeeds.length) App.computeWandSelection();
  });
  $('sliderWandGrow').addEventListener('input', (e) => {
    state.bg.wandGrow = parseInt(e.target.value, 10);
    $('valWandGrow').textContent = `${state.bg.wandGrow} px`;
    if (state.bg.wandSeeds.length) App.computeWandSelection();
  });
  $('chkWandAdd').addEventListener('change', (e) => { state.bg.wandAdd = e.target.checked; });
  $('btnWandDelete').addEventListener('click', App.deleteWandSelection);
  $('btnWandRestore').addEventListener('click', App.restoreWandSelection);
  $('btnWandClear').addEventListener('click', App.clearWandSelection);

  $('toolEyedropper').addEventListener('click', () => setManualTool('eyedropper'));
  $('toolEraser').addEventListener('click', () => setManualTool('eraser'));
  $('toolRestore').addEventListener('click', () => setManualTool('restore'));
  $('toolResetMask').addEventListener('click', () => {
    if (!state.hasImage) return;
    App.saveUndo();
    state.bg.pickedSeeds = [];
    state.manualMask = new Uint8Array(state.origW * state.origH);
    state.scribbleMask = new Uint8Array(state.origW * state.origH);
    state.bg.scribblePreview = null;
    App.clearWandSelection();
    invalidateMask();
    App.runBgPipeline();
    App.showToast('Đã đặt lại mặt nạ tách nền.');
  });

  // Nền khi tải xuống
  document.querySelectorAll('[data-xbg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.bg.exportBg = btn.getAttribute('data-xbg');
      document.querySelectorAll('[data-xbg]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  $('xbgColor').addEventListener('input', (e) => {
    state.bg.exportBg = e.target.value;
    document.querySelectorAll('[data-xbg]').forEach((b) => b.classList.remove('active'));
  });

  $('btnDownloadBg').addEventListener('click', App.downloadBgResult);

  App.updateHint();

  Object.assign(App, {
    openHelp, closeHelp, setManualTool, resetSelection, setRemoveMode, setScribbleMode
  });
})(window.ImgEditor);
