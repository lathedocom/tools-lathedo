/**
 * sheet-io.js — Nạp ảnh Sheet, Tách lưới, Đổi kích thước cả Sheet & Xuất WebP/PNG
 */
(function (global) {
  const App = (global.SpriteApp = global.SpriteApp || {});

  function loadSheetFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    App.dom.loadedFileName.textContent = file.name;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        App.state.baseImage = img;
        initGrid();
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  }

  function initGrid() {
    const st = App.state;
    const dom = App.dom;
    if (!st.baseImage) return App.showToast('Vui lòng chọn ảnh Sprite Sheet trước');

    st.cols = Math.max(1, parseInt(dom.colsInput.value) || 4);
    st.rows = Math.max(1, parseInt(dom.rowsInput.value) || 8);
    st.frameWidth = Math.floor(st.baseImage.naturalWidth / st.cols);
    st.frameHeight = Math.floor(st.baseImage.naturalHeight / st.rows);

    st.matrix = [];
    for (let r = 0; r < st.rows; r++) {
      const rowArr = [];
      for (let c = 0; c < st.cols; c++) {
        const cvs = document.createElement('canvas');
        cvs.width = st.frameWidth;
        cvs.height = st.frameHeight;
        const sx = Math.round((c * st.baseImage.naturalWidth) / st.cols);
        const sy = Math.round((r * st.baseImage.naturalHeight) / st.rows);
        cvs.getContext('2d').drawImage(
          st.baseImage,
          sx, sy, st.frameWidth, st.frameHeight,
          0, 0, st.frameWidth, st.frameHeight
        );
        rowArr.push({
          rawCanvas: cvs,
          backupCanvas: null,
          offsetX: 0,
          offsetY: 0,
          scale: 1,
          defaultScale: 1,
          flipH: false,
        });
      }
      st.matrix.push(rowArr);
    }

    dom.rowSelect.innerHTML = '';
    for (let r = 0; r < st.rows; r++) {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = `Hàng ${r + 1} / ${st.rows}`;
      dom.rowSelect.appendChild(opt);
    }

    st.selectedRow = 0;
    st.selectedCol = 0;
    st.animCol = 0;
    st.swapMarked = null;
    st.historyStack = [];
    st.historyIndex = -1;

    dom.groundMarginRange.max = Math.max(50, Math.round(st.frameHeight * 0.5));
    st.groundMargin = Math.min(st.groundMargin, Math.round(st.frameHeight * 0.25));
    dom.groundMarginRange.value = st.groundMargin;
    dom.groundMarginInput.value = st.groundMargin;

    App.pushHistory();
    App.frameTools.updateSwapUI();
    updateSheetDimUI();
    App.canvas.updateCanvasSizes();
    App.canvas.updateRowUI();
    App.showToast(`Đã tách lưới ${st.cols}×${st.rows} (${st.frameWidth}×${st.frameHeight}px/khung)`);
  }

  function updateSheetDimUI() {
    const st = App.state;
    const dom = App.dom;
    if (!st.frameWidth || !st.frameHeight) return;
    dom.sheetDimBadge.textContent = `${st.frameWidth * st.cols}×${st.frameHeight * st.rows} (${st.frameWidth}×${st.frameHeight})`;
    dom.resizeFrameW.value = st.frameWidth;
    dom.resizeFrameH.value = st.frameHeight;
    updateResizePreviewText();
  }

  function updateResizePreviewText() {
    const st = App.state;
    const dom = App.dom;
    const w = parseInt(dom.resizeFrameW.value) || 0;
    const h = parseInt(dom.resizeFrameH.value) || 0;
    dom.resizePreviewTotal.textContent =
      w > 0 && h > 0 ? `Sheet mới: ${w * st.cols}×${h * st.rows} px` : '';
  }

  function applySheetResize() {
    const st = App.state;
    const dom = App.dom;
    if (!st.matrix.length) return;

    const newFW = Math.max(8, Math.min(4096, parseInt(dom.resizeFrameW.value) || st.frameWidth));
    const newFH = Math.max(8, Math.min(4096, parseInt(dom.resizeFrameH.value) || st.frameHeight));
    if (newFW === st.frameWidth && newFH === st.frameHeight) return App.closeModal('modalResize');

    const rx = newFW / st.frameWidth;
    const ry = newFH / st.frameHeight;
    const smooth = dom.resizeMode.value === 'smooth';

    for (let r = 0; r < st.rows; r++) {
      for (let c = 0; c < st.cols; c++) {
        const f = st.matrix[r][c];
        f.rawCanvas = App.canvas.resizeCanvas(f.rawCanvas, f.rawCanvas.width * rx, f.rawCanvas.height * ry, smooth);
        if (f.backupCanvas) {
          f.backupCanvas = App.canvas.resizeCanvas(f.backupCanvas, f.backupCanvas.width * rx, f.backupCanvas.height * ry, smooth);
        }
        f.offsetX = Math.round(f.offsetX * rx);
        f.offsetY = Math.round(f.offsetY * ry);
      }
    }

    st.frameWidth = newFW;
    st.frameHeight = newFH;
    st.groundMargin = Math.round(st.groundMargin * ry);
    dom.groundMarginRange.max = Math.max(50, Math.round(st.frameHeight * 0.5));
    dom.groundMarginRange.value = Math.min(dom.groundMarginRange.max, st.groundMargin);
    dom.groundMarginInput.value = st.groundMargin;

    App.pushHistory();
    updateSheetDimUI();
    App.canvas.updateCanvasSizes();
    App.canvas.updateRowUI();
    App.closeModal('modalResize');
    App.showToast(`Đã đổi khung thành ${newFW}×${newFH}px`);
  }

  function exportSpriteSheet() {
    const st = App.state;
    const dom = App.dom;
    if (!st.matrix.length) return;

    const out = document.createElement('canvas');
    out.width = st.cols * st.frameWidth;
    out.height = st.rows * st.frameHeight;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = dom.chkExportSmooth.checked;
    if (dom.chkExportSmooth.checked) ctx.imageSmoothingQuality = 'high';

    for (let r = 0; r < st.rows; r++) {
      for (let c = 0; c < st.cols; c++) {
        const cx = c * st.frameWidth;
        const cy = r * st.frameHeight;
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx, cy, st.frameWidth, st.frameHeight);
        ctx.clip();
        App.canvas.drawFrameToCtx(ctx, st.matrix[r][c], cx, cy, 1);
        ctx.restore();
      }
    }

    const fmt = dom.exportFormat.value;
    const mime = fmt === 'webp' ? 'image/webp' : 'image/png';
    const q = parseInt(dom.webpQuality.value) / 100;
    const a = document.createElement('a');
    a.download = `aligned-spritesheet-${out.width}x${out.height}.${fmt}`;
    a.href = fmt === 'webp' ? out.toDataURL(mime, q) : out.toDataURL(mime);
    a.click();
    App.closeModal('modalExport');
    App.showToast(`Đã xuất ${a.download}`);
  }

  function initEvents() {
    const dom = App.dom;
    const st = App.state;

    dom.btnOpenFile.addEventListener('click', () => dom.fileInput.click());
    dom.fileInput.addEventListener('change', (e) => loadSheetFile(e.target.files[0]));
    dom.btnInit.addEventListener('click', initGrid);

    // Drag & drop file ảnh vào cửa sổ
    window.addEventListener('dragover', (e) => {
      if (e.dataTransfer.types.includes('Files')) {
        e.preventDefault();
        dom.dropOverlay.style.display = 'flex';
      }
    });
    window.addEventListener('dragleave', (e) => {
      if (e.relatedTarget === null) dom.dropOverlay.style.display = 'none';
    });
    window.addEventListener('drop', (e) => {
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        e.preventDefault();
        dom.dropOverlay.style.display = 'none';
        loadSheetFile(e.dataTransfer.files[0]);
      }
    });

    // Resize modal
    dom.resizeFrameW.addEventListener('input', () => {
      if (dom.chkKeepAspect.checked && st.frameWidth > 0) {
        dom.resizeFrameH.value = Math.max(1, Math.round((parseInt(dom.resizeFrameW.value) || 1) * (st.frameHeight / st.frameWidth)));
      }
      updateResizePreviewText();
    });
    dom.resizeFrameH.addEventListener('input', () => {
      if (dom.chkKeepAspect.checked && st.frameHeight > 0) {
        dom.resizeFrameW.value = Math.max(1, Math.round((parseInt(dom.resizeFrameH.value) || 1) * (st.frameWidth / st.frameHeight)));
      }
      updateResizePreviewText();
    });
    dom.btnPreset50.addEventListener('click', () => {
      dom.resizeFrameW.value = Math.max(8, Math.round(st.frameWidth * 0.5));
      dom.resizeFrameH.value = Math.max(8, Math.round(st.frameHeight * 0.5));
      updateResizePreviewText();
    });
    dom.btnPreset75.addEventListener('click', () => {
      dom.resizeFrameW.value = Math.max(8, Math.round(st.frameWidth * 0.75));
      dom.resizeFrameH.value = Math.max(8, Math.round(st.frameHeight * 0.75));
      updateResizePreviewText();
    });
    dom.btnApplySheetResize.addEventListener('click', applySheetResize);

    // Export modal
    dom.exportFormat.addEventListener('change', () => {
      dom.qualityGroup.style.display = dom.exportFormat.value === 'webp' ? 'flex' : 'none';
    });
    dom.webpQuality.addEventListener('input', (e) => {
      dom.webpQualityVal.textContent = `${e.target.value}%`;
    });
    dom.btnExport.addEventListener('click', exportSpriteSheet);
  }

  App.sheetIO = {
    loadSheetFile,
    initGrid,
    updateSheetDimUI,
    initEvents,
  };
})(window);
