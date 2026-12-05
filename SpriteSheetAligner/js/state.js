/**
 * state.js — Quản lý trạng thái toàn cục, tham chiếu DOM, Toast & Undo/Redo
 */
(function (global) {
  const App = (global.SpriteApp = global.SpriteApp || {});
  const $ = (id) => document.getElementById(id);

  App.$ = $;

  App.dom = {
    fileInput: $('fileInput'),
    btnOpenFile: $('btnOpenFile'),
    loadedFileName: $('loadedFileName'),
    colsInput: $('colsInput'),
    rowsInput: $('rowsInput'),
    btnInit: $('btnInit'),
    btnUndo: $('btnUndo'),
    btnRedo: $('btnRedo'),

    exportFormat: $('exportFormat'),
    qualityGroup: $('qualityGroup'),
    webpQuality: $('webpQuality'),
    webpQualityVal: $('webpQualityVal'),
    chkExportSmooth: $('chkExportSmooth'),
    btnExport: $('btnExport'),

    sheetDimBadge: $('sheetDimBadge'),
    resizeFrameW: $('resizeFrameW'),
    resizeFrameH: $('resizeFrameH'),
    chkKeepAspect: $('chkKeepAspect'),
    btnPreset50: $('btnPreset50'),
    btnPreset75: $('btnPreset75'),
    resizeMode: $('resizeMode'),
    btnApplySheetResize: $('btnApplySheetResize'),
    resizePreviewTotal: $('resizePreviewTotal'),

    rowSelect: $('rowSelect'),
    btnPrevRow: $('btnPrevRow'),
    btnNextRow: $('btnNextRow'),
    curFrameLabel: $('curFrameLabel'),

    alignBox: $('alignBox'),
    alignCanvas: $('alignCanvas'),
    alignCtx: $('alignCanvas').getContext('2d'),
    canvasZoom: $('canvasZoom'),
    btnTogCross: $('btnTogCross'),
    btnTogGround: $('btnTogGround'),
    btnTogBBox: $('btnTogBBox'),
    btnTogOnion: $('btnTogOnion'),

    autoAlignScope: $('autoAlignScope'),
    groundMarginRange: $('groundMarginRange'),
    groundMarginInput: $('groundMarginInput'),
    btnAutoBottomCenter: $('btnAutoBottomCenter'),
    btnAutoCenter: $('btnAutoCenter'),
    btnMatchF1Pos: $('btnMatchF1Pos'),
    btnMatchF1Height: $('btnMatchF1Height'),

    offsetXInput: $('offsetXInput'),
    offsetYInput: $('offsetYInput'),
    scaleRange: $('scaleRange'),
    scaleInput: $('scaleInput'),
    btnFlipFrame: $('btnFlipFrame'),
    btnFlipRow: $('btnFlipRow'),
    btnResetTransform: $('btnResetTransform'),
    btnApplyOffsetRow: $('btnApplyOffsetRow'),

    onionMode: $('onionMode'),
    chkOnionTint: $('chkOnionTint'),
    onionAlpha: $('onionAlpha'),
    onionAlphaVal: $('onionAlphaVal'),
    onionInfo: $('onionInfo'),

    btnCopyFrame: $('btnCopyFrame'),
    btnPasteFrame: $('btnPasteFrame'),
    clipboardStatus: $('clipboardStatus'),
    btnSwapLeft: $('btnSwapLeft'),
    btnSwapRight: $('btnSwapRight'),
    btnMarkSwap: $('btnMarkSwap'),
    btnCancelSwap: $('btnCancelSwap'),
    swapStatus: $('swapStatus'),

    replaceFileInput: $('replaceFileInput'),
    btnReplaceImg: $('btnReplaceImg'),
    btnRemoveBgFrame: $('btnRemoveBgFrame'),
    btnRemoveBgAll: $('btnRemoveBgAll'),
    btnRestoreRaw: $('btnRestoreRaw'),
    bgTolerance: $('bgTolerance'),
    bgToleranceVal: $('bgToleranceVal'),
    chkFloodFill: $('chkFloodFill'),

    animCanvas: $('animCanvas'),
    animCtx: $('animCanvas').getContext('2d'),
    btnPlayAnim: $('btnPlayAnim'),
    playIco: $('playIco'),
    playLbl: $('playLbl'),
    animRowName: $('animRowName'),
    animFrameIdx: $('animFrameIdx'),
    fpsRange: $('fpsRange'),
    fpsVal: $('fpsVal'),
    previewZoom: $('previewZoom'),
    chkPreviewCrosshair: $('chkPreviewCrosshair'),
    stripContainer: $('stripContainer'),
    dropOverlay: $('dropOverlay'),
    toastEl: $('toast'),
  };

  App.state = {
    baseImage: null,
    frameWidth: 0,
    frameHeight: 0,
    cols: 4,
    rows: 8,
    groundMargin: 6,
    matrix: [],
    selectedRow: 0,
    selectedCol: 0,

    showCrosshair: true,
    showGround: true,
    showBBox: false,
    showOnion: true,
    nudgeStep: 1,

    clipboardFrame: null,
    swapMarked: null,
    dragSource: null,

    isPlaying: true,
    animCol: 0,
    lastAnimTime: 0,

    isDraggingCanvas: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    initOx: 0,
    initOy: 0,

    MAX_HISTORY: 35,
    historyStack: [],
    historyIndex: -1,
  };

  let toastTimer = null;
  App.showToast = function (msg) {
    const el = App.dom.toastEl;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
  };

  App.openModal = function (id) {
    const el = $(id);
    if (el) el.classList.add('open');
  };

  App.closeModal = function (id) {
    const el = $(id);
    if (el) el.classList.remove('open');
  };

  App.pushHistory = function () {
    const st = App.state;
    if (!st.matrix.length) return;
    const snap = {
      frameWidth: st.frameWidth,
      frameHeight: st.frameHeight,
      matrix: st.matrix.map((row) =>
        row.map((f) => ({
          rawCanvas: f.rawCanvas,
          backupCanvas: f.backupCanvas,
          offsetX: f.offsetX,
          offsetY: f.offsetY,
          scale: f.scale,
          defaultScale: f.defaultScale,
          flipH: f.flipH,
        }))
      ),
    };
    st.historyStack = st.historyStack.slice(0, st.historyIndex + 1);
    st.historyStack.push(snap);
    if (st.historyStack.length > st.MAX_HISTORY) st.historyStack.shift();
    else st.historyIndex++;
    App.updateHistoryButtons();
  };

  App.restoreHistory = function (idx) {
    const st = App.state;
    if (idx < 0 || idx >= st.historyStack.length) return;
    st.historyIndex = idx;
    const snap = st.historyStack[idx];
    st.frameWidth = snap.frameWidth;
    st.frameHeight = snap.frameHeight;
    st.matrix = snap.matrix.map((row) => row.map((f) => ({ ...f })));
    App.updateHistoryButtons();
    App.sheetIO.updateSheetDimUI();
    App.canvas.updateCanvasSizes();
    App.canvas.updateRowUI();
  };

  App.updateHistoryButtons = function () {
    const st = App.state;
    App.dom.btnUndo.disabled = st.historyIndex <= 0;
    App.dom.btnRedo.disabled =
      st.historyIndex < 0 || st.historyIndex >= st.historyStack.length - 1;
  };
})(window);
