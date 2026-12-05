(function () {
  'use strict';

  // =========================================================================
  // 1. CONSTANTS, STATE, CACHE, DOM REFS & HELPERS
  // =========================================================================
  const CONST = {
    MAX_FULL_SIDE: 10000,   // cạnh tối đa của ảnh gốc giữ lại
    MAX_FULL_AREA: 50e6,    // diện tích tối đa (điểm ảnh)
    MAX_WORK: 2000,         // độ phân giải tối đa khi tách nền (giữ mượt trên điện thoại)
    MAX_PREVIEW: 1400,      // độ phân giải xem trước khi đổi kích thước
    MAX_HISTORY: 8
  };

  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  const smoothstep = (e0, e1, x) => {
    if (e1 <= e0) return x >= e1 ? 1 : 0;
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  const state = {
    hasImage: false,
    fileName: 'lathedo',
    fullCanvas: null,   // ảnh gốc độ phân giải đầy đủ (không bao giờ bị sửa trực tiếp)
    origCanvas: null,   // bản làm việc cho tách nền (<= MAX_WORK)
    workCanvas: mk(1, 1),
    manualMask: new Uint8Array(1),   // 0 = không, 1 = xóa, 2 = khôi phục
    scribbleMask: new Uint8Array(1), // 0 = không, 1 = giữ vật thể (xanh), 2 = xóa nền (đỏ)
    fullW: 0, fullH: 0,
    origW: 0, origH: 0,
    activeTab: 'resize',
    view: { zoom: 1, x: 0, y: 0 },
    handTool: false,
    isComparing: false,
    imgHistory: [],
    resize: { mode: 'px', w: 0, h: 0, lockRatio: true, pct: 100, format: 'image/png', quality: 0.92, fit: 'stretch' },
    bg: {
      subMode: 'full',
      removeMode: 'edge',  // 'edge' | 'global' | 'complex'
      tolerance: 36, choke: 1, smooth: 1, defringe: 65,
      objRemoveBg: true,
      pickedSeeds: [],
      manualTool: null,
      brushSize: 24,
      wandTol: 28,
      wandGrow: 0,
      wandAdd: false,
      wandSeeds: [],
      wandMask: null,
      wandPreview: null,
      scribbleMode: 'fg',      // 'fg' | 'bg' | null
      scribbleSize: 20,
      complexBias: 0,
      autoBorderBg: true,
      complexRefine: true,
      showScribbles: true,
      isScribbling: false,
      scribblePreview: null,
      undoStack: [],
      selectTool: 'lasso',
      outputMode: 'crop',
      isDrawingSel: false,
      isPainting: false,
      lassoPts: [],
      rectSel: null,
      hasSelection: false,
      cropBounds: null,
      exportBg: 'transparent',
      hover: null,
      lastBrushPt: null
    }
  };

  // Bộ nhớ đệm cho tách nền (tránh tính lại toàn bộ khi kéo thanh trượt / vẽ cọ)
  const cache = {
    ver: 0, orig: null, sel: null, pal: null, dist: null,
    base: null, baseKey: '', complexProb: null, complexKey: ''
  };

  function invalidateMask() {
    cache.ver++;
    cache.sel = null; cache.pal = null; cache.dist = null; cache.base = null; cache.baseKey = '';
    cache.complexProb = null; cache.complexKey = '';
  }

  function invalidateComplex() {
    cache.complexProb = null; cache.complexKey = '';
    cache.base = null; cache.baseKey = '';
  }

  const displayCanvas = $('displayCanvas');
  const overlayCanvas = $('overlayCanvas');
  const dom = {
    displayCanvas,
    displayCtx: displayCanvas.getContext('2d'),
    overlayCanvas,
    overlayCtx: overlayCanvas.getContext('2d'),
    canvasBox: $('canvasBox'),
    stageWrapper: $('stageWrapper'),
    fileInput: $('fileInput')
  };

  const rt = {
    toastTimer: null,
    procPending: false,
    previewPending: false,
    antsOffset: 0,
    antsRaf: null,
    spaceDown: false
  };

  window.ImgEditor = {
    CONST, $, clamp, mk, smoothstep,
    state, cache, dom, rt,
    invalidateMask, invalidateComplex
  };
})();
