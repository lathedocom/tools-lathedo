(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let canvasZoom = 1; // 1 | 1.5 | 2
  let panMode = false;

  // =========================================================================
  // 1. TỰ ĐỘNG PHÓNG TO VÙNG CHẠM CẢM ỨNG THEO TỶ LỆ THU NHỎ CỦA CANVAS
  // =========================================================================
  L.getTouchHitRadius = (basePx = 16, ev = null) => {
    const isTouch = (ev && ev.pointerType === 'touch') || window.innerWidth < 1024;
    if (!isTouch) return basePx;
    const canvas = document.getElementById('stageCanvas');
    if (!canvas || !L.state || !L.state.width) return Math.round(basePx * 1.8);
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return Math.round(basePx * 1.8);
    // Đảm bảo vùng chạm thực tế dưới ngón tay tối thiểu ~22–26px CSS
    const scaleToLogical = L.state.width / rect.width;
    return Math.max(basePx, Math.round(24 * scaleToLogical));
  };

  // =========================================================================
  // 2. BƠM CSS TỐI ƯU CẢM ỨNG CHO MÀN HÌNH NHỎ (< 1024px)
  // =========================================================================
  function injectMobileCss() {
    if (document.getElementById('lathedo-mobile-ux-css')) return;
    const style = document.createElement('style');
    style.id = 'lathedo-mobile-ux-css';
    style.textContent = `
      #stageCanvas {
        touch-action: none;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }
      @media (max-width: 1023px), (pointer: coarse) {
        /* Thanh trượt (Range Slider) có nút kéo lớn dễ bấm bằng ngón tay */
        input[type="range"] {
          height: 26px;
          touch-action: pan-y;
        }
        input[type="range"]::-webkit-slider-thumb {
          width: 22px;
          height: 22px;
        }
        input[type="range"]::-moz-range-thumb {
          width: 22px;
          height: 22px;
        }
        /* Tăng kích thước nút bấm nhỏ ở cột Thành phần & Inspector */
        .icon-btn-xs {
          min-width: 30px !important;
          min-height: 30px !important;
        }
        .icon-btn-sm {
          min-width: 34px !important;
          min-height: 34px !important;
        }
        /* Tránh thanh điều hướng bị che bởi vạch cử chỉ (Home Indicator) */
        nav, .mobile-bottom-bar {
          padding-bottom: max(6px, env(safe-area-inset-bottom));
        }
        /* Thanh cuộn mượt trong Bottom Sheet */
        #leftSidebar, #rightInspector, #inspectorBody {
          -webkit-overflow-scrolling: touch;
          overscroll-behavior: contain;
        }
                /* Thanh vạch kéo tách riêng 1 hàng trên đỉnh Bottom Sheet */
        .mob-drag-wrap {
          width: 100%;
          padding: 8px 0 2px;
          display: flex;
          justify-content: center;
          flex-shrink: 0;
        }
        .mob-drag-pill {
          width: 40px;
          height: 4px;
          border-radius: 999px;
          background: rgba(161, 161, 170, 0.45);
        }

      }
      /* Thanh thao tác nhanh & nút Zoom neo gọn trong #stageWrap (không che thanh Phát) */
      #mobQuickBar {
        position: absolute;
        left: 50%;
        bottom: 10px;
        transform: translateX(-50%);
        z-index: 25;
        max-width: calc(100% - 16px);
      }
      #mobZoomFab {
        position: absolute;
        right: 10px;
        top: 10px;
        z-index: 25;
      }
      @media (min-width: 1024px) {
        #mobQuickBar, #mobZoomFab { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 3. THANH THAO TÁC NHANH NỔI (THAY THẾ PHÍM TẮT TRÊN ĐIỆN THOẠI)
  // =========================================================================
  const TYPE_TAB_MAP = {
    headline: 'text', quote: 'text', social: 'text', subtitle: 'text',
    image: 'image', sticker: 'image',
    highlighter: 'red', counter: 'red', chart: 'red', node: 'red',
    circle: 'red', callout: 'red', route: 'red', spotlight: 'red',
    linechart: 'red', timeline: 'red', piechart: 'red', motionfx: 'red'
  };

  const TYPE_ARR_MAP = {
    image: ['images', 'img'], sticker: ['stickers', 'stk'], quote: ['quotes', 'qt'],
    social: ['socialCards', 'soc'], subtitle: ['subtitles', 'sub'],
    highlighter: ['highlighters', 'hl'], counter: ['counters', 'cnt'],
    chart: ['charts', 'cht'], node: ['nodes', 'n'], circle: ['circles', 'cir'],
    callout: ['callouts', 'cal'], route: ['routes', 'rte'],
    spotlight: ['spotlights', 'spt'], linechart: ['lineCharts', 'lch'],
    timeline: ['timelines', 'tml'], piechart: ['pieCharts', 'pie'],
    motionfx: ['motionFx', 'mfx']
  };

  function ensureQuickBarDom() {
    if (document.getElementById('mobQuickBar')) return;
    const bar = document.createElement('div');
    bar.id = 'mobQuickBar';
    bar.className = 'hidden flex flex-col items-center gap-1.5';
    bar.innerHTML = `
      <div id="mobNudgeRow" class="hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-zinc-900/95 border border-zinc-700 shadow-xl backdrop-blur">
        <button data-dx="-6" data-dy="0" title="Sang trái" class="mq-nudge w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-100 flex items-center justify-center">${L.ico ? L.ico('chevron_left', 'ic-md') : '◀'}</button>
        <button data-dx="0" data-dy="-6" title="Lên trên" class="mq-nudge w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-100 flex items-center justify-center">${L.ico ? L.ico('expand_less', 'ic-md') : '▲'}</button>
        <button data-dx="0" data-dy="6" title="Xuống dưới" class="mq-nudge w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-100 flex items-center justify-center">${L.ico ? L.ico('expand_more', 'ic-md') : '▼'}</button>
        <button data-dx="6" data-dy="0" title="Sang phải" class="mq-nudge w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-100 flex items-center justify-center">${L.ico ? L.ico('chevron_right', 'ic-md') : '▶'}</button>
      </div>
      <div class="flex items-center gap-1.5 px-2 py-1.5 rounded-2xl bg-zinc-900/95 border border-amber-500/50 shadow-2xl backdrop-blur">
        <button id="mqEdit" title="Mở bảng chỉnh sửa" class="h-10 px-3.5 rounded-xl bg-amber-500 active:bg-amber-400 text-zinc-950 font-extrabold text-xs flex items-center gap-1.5">
          ${L.ico ? L.ico('tune', 'ic-sm') : ''} Sửa
        </button>
        <button id="mqNudgeToggle" title="Mở phím dịch chuyển tinh chỉnh" class="w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-200 flex items-center justify-center">
          ${L.ico ? L.ico('open_with', 'ic-md') : '✥'}
        </button>
        <button id="mqDup" title="Nhân bản" class="w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-200 flex items-center justify-center">
          ${L.ico ? L.ico('content_copy', 'ic-sm') : ''}
        </button>
        <button id="mqLock" title="Khóa / Mở khóa" class="w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-200 flex items-center justify-center">
          ${L.ico ? L.ico('lock_open', 'ic-sm') : ''}
        </button>
        <button id="mqDel" title="Xóa đối tượng" class="w-10 h-10 rounded-xl bg-red-500/20 active:bg-red-500/35 text-red-300 flex items-center justify-center">
          ${L.ico ? L.ico('delete', 'ic-sm') : ''}
        </button>
      </div>
    `;
    const host = document.getElementById('stageWrap') || document.body;
    host.appendChild(bar);

    const btnNudgeToggle = document.getElementById('mqNudgeToggle');
    const nudgeRow = document.getElementById('mobNudgeRow');
    if (btnNudgeToggle && nudgeRow) {
      btnNudgeToggle.onclick = () => {
        const opened = !nudgeRow.classList.toggle('hidden');
        btnNudgeToggle.className = opened
          ? 'w-10 h-10 rounded-xl bg-amber-500/25 border border-amber-400/60 text-amber-300 flex items-center justify-center'
          : 'w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-200 flex items-center justify-center';
      };
    }

    document.getElementById('mqEdit').onclick = () => {
      const tab = TYPE_TAB_MAP[L.state.selectedType] || 'scene';
      if (L.setMobileTab) L.setMobileTab(tab, true);
    };

    document.getElementById('mqLock').onclick = () => {
      const obj = L.getSelectedObject && L.getSelectedObject();
      if (!obj) return;
      obj.locked = !obj.locked;
      L.commitHistory();
      L.renderElementList();
      L.requestRender();
      L.updateMobileQuickBar();
      L.showToast(obj.locked ? 'Đã khóa lớp' : 'Đã mở khóa lớp');
    };

    document.getElementById('mqDup').onclick = () => {
      const sc = L.getActiveScene && L.getActiveScene();
      const t = L.state.selectedType;
      const obj = L.getSelectedObject && L.getSelectedObject();
      if (!sc || !obj || t === 'headline') {
        L.showToast('Không thể nhân bản phần tử này');
        return;
      }
      const meta = TYPE_ARR_MAP[t];
      if (!meta) return;
      const [arrKey, prefix] = meta;
      sc[arrKey] = sc[arrKey] || [];
      const copy = JSON.parse(JSON.stringify(obj));
      copy.id = L.uid(prefix);
      copy.locked = false;
      if (typeof copy.x === 'number') copy.x += 24;
      if (typeof copy.y === 'number') copy.y += 24;
      if (t === 'callout') {
        copy.x1 += 24; copy.y1 += 24; copy.x2 += 24; copy.y2 += 24; copy.cx += 24; copy.cy += 24;
      }
      if (t === 'route' && Array.isArray(copy.points)) {
        copy.points.forEach((p) => { p.x += 24; p.y += 24; });
      }
      sc[arrKey].push(copy);
      L.commitHistory();
      L.selectElement(t, copy.id, TYPE_TAB_MAP[t] || 'scene');
      if (window.innerWidth < 1024 && L.closeMobileSheet) L.closeMobileSheet();
      L.showToast('Đã nhân bản đối tượng');
    };

    document.getElementById('mqDel').onclick = () => {
      const sc = L.getActiveScene && L.getActiveScene();
      const t = L.state.selectedType;
      const id = L.state.selectedId;
      const obj = L.getSelectedObject && L.getSelectedObject();
      if (!sc || !obj) return;
      if (obj.locked) {
        L.showToast('Lớp đang bị khóa, hãy mở khóa trước khi xóa');
        return;
      }
      if (t === 'headline') {
        sc.headline.text = '';
      } else if (t === 'image') {
        sc.images = (sc.images || []).filter((i) => i.id !== id);
        if (L.clearImageCacheForId) L.clearImageCacheForId(id);
        if (L.releaseRawIfUnused) L.releaseRawIfUnused(obj.assetId || obj.src);
      } else if (t === 'node') {
        sc.nodes = (sc.nodes || []).filter((n) => n.id !== id);
        sc.connections = (sc.connections || []).filter((c) => c.from !== id && c.to !== id);
      } else {
        const meta = TYPE_ARR_MAP[t];
        if (meta && Array.isArray(sc[meta[0]])) {
          sc[meta[0]] = sc[meta[0]].filter((x) => x.id !== id);
        }
      }
      L.state.selectedType = 'scene';
      L.state.selectedId = null;
      L.commitHistory();
      L.renderElementList();
      L.renderInspector();
      if (L.renderMiniTimeline) L.renderMiniTimeline();
      L.requestRender();
      L.updateMobileQuickBar();
      L.showToast('Đã xóa đối tượng');
    };

    bar.querySelectorAll('.mq-nudge').forEach((btn) => {
      btn.onclick = () => {
        const obj = L.getSelectedObject && L.getSelectedObject();
        if (!obj || obj.locked) return;
        const dx = parseInt(btn.dataset.dx, 10) || 0;
        const dy = parseInt(btn.dataset.dy, 10) || 0;
        if (L.state.selectedType === 'callout') {
          obj.x1 += dx; obj.y1 += dy; obj.x2 += dx; obj.y2 += dy; obj.cx += dx; obj.cy += dy;
        } else if (L.state.selectedType === 'route' && Array.isArray(obj.points)) {
          obj.points.forEach((p) => { p.x += dx; p.y += dy; });
        } else if (typeof obj.x === 'number' && typeof obj.y === 'number') {
          obj.x += dx; obj.y += dy;
        }
        L.commitHistory();
        L.requestRender();
      };
    });
  }

  L.updateMobileQuickBar = () => {
    const bar = document.getElementById('mobQuickBar');
    if (!bar) return;
    const isMob = window.innerWidth < 1024;
    const obj = L.getSelectedObject && L.getSelectedObject();
    const shouldShow =
      isMob &&
      !L.state.mobileDrawerOpen &&
      !L.state.isPlaying &&
      !L.state.pickingFocus &&
      !L.state.pickingKeyframeId &&
      L.state.selectedType &&
      L.state.selectedType !== 'scene' &&
      !!obj;

    bar.classList.toggle('hidden', !shouldShow);
    if (shouldShow) {
      const btnLock = document.getElementById('mqLock');
      if (btnLock && L.ico) {
        btnLock.innerHTML = L.ico(obj.locked ? 'lock' : 'lock_open', 'ic-sm');
        btnLock.className = obj.locked
          ? 'w-10 h-10 rounded-xl bg-amber-500/25 border border-amber-400/50 text-amber-300 flex items-center justify-center'
          : 'w-10 h-10 rounded-xl bg-zinc-800 active:bg-zinc-700 text-zinc-200 flex items-center justify-center';
      }
    }
  };

  // =========================================================================
  // 4. PHÓNG TO KHUNG CANVAS TRÊN MOBILE (1x / 1.5x / 2x) + LIA KHUNG
  // =========================================================================
     function applyMobileCanvasZoom(recenter = false) {
    const canvas = document.getElementById('stageCanvas');
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (window.innerWidth >= 1024 || canvasZoom <= 1) {
      canvas.style.width = '';
      canvas.style.height = '';
      canvas.style.maxWidth = '';
      canvas.style.maxHeight = '';
      canvas.style.flexShrink = '';
      canvas.style.margin = '';
      canvas.style.touchAction = 'none';
      if (parent) {
        parent.style.overflow = '';
        parent.style.justifyContent = '';
        parent.style.alignItems = '';
        parent.scrollLeft = 0;
        parent.scrollTop = 0;
      }
      panMode = false;
    } else {
      if (parent) {
        parent.style.overflow = 'auto';
        parent.style.webkitOverflowScrolling = 'touch';
        parent.style.justifyContent = 'flex-start';
        parent.style.alignItems = 'flex-start';
      }
      canvas.style.maxWidth = 'none';
      canvas.style.maxHeight = 'none';
      canvas.style.flexShrink = '0';
      canvas.style.margin = 'auto';
      canvas.style.width = Math.round(canvasZoom * 100) + '%';
      canvas.style.height = 'auto';
      canvas.style.touchAction = panMode ? 'pan-x pan-y' : 'none';

            if (recenter && parent) {
        requestAnimationFrame(() => {
          parent.scrollLeft = Math.max(0, (parent.scrollWidth - parent.clientWidth) / 2);
          parent.scrollTop = Math.max(0, (parent.scrollHeight - parent.clientHeight) / 2);
        });
      }
    }

    const zBtn = document.getElementById('btnMobZoom');
    const pBtn = document.getElementById('btnMobPan');
    if (zBtn) zBtn.textContent = canvasZoom === 1 ? '1x' : canvasZoom + 'x';
    if (pBtn) {
      pBtn.className = panMode
        ? 'w-10 h-10 rounded-xl bg-amber-500 text-zinc-950 border border-amber-300 flex items-center justify-center shadow-lg'
        : 'w-10 h-10 rounded-xl bg-zinc-900/90 text-zinc-200 border border-zinc-700 flex items-center justify-center shadow-lg';
      pBtn.classList.toggle('hidden', canvasZoom <= 1);
    }
  }

  function ensureMobileZoomFab() {
    if (document.getElementById('mobZoomFab')) return;
    const wrap = document.createElement('div');
    wrap.id = 'mobZoomFab';
    wrap.className = 'flex flex-col gap-2';
    wrap.innerHTML = `
      <button id="btnMobZoom" title="Phóng to khung Canvas để chỉnh chi tiết" class="w-10 h-10 rounded-xl bg-zinc-900/90 active:bg-zinc-800 border border-zinc-700 text-amber-300 font-mono font-extrabold text-xs flex items-center justify-center shadow-lg">1x</button>
      <button id="btnMobPan" title="Bật/tắt chế độ trượt khung nhìn khi đang phóng to" class="hidden w-10 h-10 rounded-xl bg-zinc-900/90 active:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-center shadow-lg">
        ${L.ico ? L.ico('pan_tool', 'ic-sm') : '✋'}
      </button>
    `;
    const host = document.getElementById('stageWrap') || document.body;
    host.appendChild(wrap);

        document.getElementById('btnMobZoom').onclick = () => {
      canvasZoom = canvasZoom === 1 ? 1.5 : (canvasZoom === 1.5 ? 2 : 1);
      if (canvasZoom === 1) panMode = false;
      applyMobileCanvasZoom(true);
      L.showToast(canvasZoom === 1 ? 'Thu phóng khung: 100%' : `Phóng to khung: ${Math.round(canvasZoom * 100)}%`);
    };

    document.getElementById('btnMobPan').onclick = () => {
      panMode = !panMode;
      applyMobileCanvasZoom();
      L.showToast(panMode ? 'Chế độ trượt khung nhìn (kéo 1 ngón để xem góc khuất)' : 'Chế độ kéo đối tượng');
    };

    // Chặn chọn đối tượng khi đang bật chế độ trượt khung nhìn (panMode)
    const canvas = document.getElementById('stageCanvas');
    if (canvas) {
      canvas.addEventListener('pointerdown', (e) => {
        if (panMode && window.innerWidth < 1024) {
          e.stopImmediatePropagation();
        }
      }, true);
    }
  }

  // =========================================================================
  // 5. VUỐT BOTTOM SHEET LÊN/XUỐNG & TỰ ĐÓNG SHEET KHI CHẤM TÂM ZOOM
  // =========================================================================
  function bindSheetSwipe(sheetId) {
    const sheet = document.getElementById(sheetId);
    if (!sheet || sheet.dataset.swipeBound) return;
    sheet.dataset.swipeBound = '1';

    const header = sheet.firstElementChild;
    if (!header) return;

        const pillWrap = document.createElement('div');
    pillWrap.className = 'mob-drag-wrap lg:hidden';
    pillWrap.innerHTML = '<div class="mob-drag-pill"></div>';
    sheet.insertBefore(pillWrap, header);

    let startY = 0;
    let tracking = false;

    const onTouchStart = (e) => {
      if (window.innerWidth >= 1024 || e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      tracking = true;
    };

    const onTouchEnd = (e) => {
      if (!tracking) return;
      tracking = false;
      const endY = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientY : startY;
      const dy = endY - startY;
      if (dy > 48) {
        if (L.state.mobileSheetTall && L.toggleMobileSheetHeight) L.toggleMobileSheetHeight();
        else if (L.closeMobileSheet) L.closeMobileSheet();
      } else if (dy < -48) {
        if (!L.state.mobileSheetTall && L.toggleMobileSheetHeight) L.toggleMobileSheetHeight();
      }
    };

    [pillWrap, header].forEach((el) => {
      el.addEventListener('touchstart', onTouchStart, { passive: true });
      el.addEventListener('touchend', onTouchEnd, { passive: true });
    });

  }

  // Bọc các hàm điều khiển để đồng bộ thanh nổi & tự ẩn Sheet khi chọn tâm trên Canvas
  function hookMobileLifecycle() {
    ['selectElement', 'closeMobileSheet', 'setMobileTab', 'renderAllUI'].forEach((fnName) => {
      const orig = L[fnName];
      if (typeof orig !== 'function' || orig._mobWrapped) return;
      const wrapped = function (...args) {
        const res = orig.apply(this, args);
        L.updateMobileQuickBar();
        return res;
      };
      wrapped._mobWrapped = true;
      L[fnName] = wrapped;
    });

    const origRenderInsp = L.renderInspector;
    if (typeof origRenderInsp === 'function' && !origRenderInsp._mobWrapped) {
      const wrappedInsp = function (...args) {
        const res = origRenderInsp.apply(this, args);
        // Nếu người dùng vừa bấm "Chọn tâm Zoom" hoặc "Chấm tâm" trên Mobile -> tự đóng Sheet để lộ Canvas
        if (window.innerWidth < 1024 && (L.state.pickingFocus || L.state.pickingKeyframeId) && L.state.mobileDrawerOpen) {
          if (L.closeMobileSheet) L.closeMobileSheet();
        }
        L.updateMobileQuickBar();
        return res;
      };
      wrappedInsp._mobWrapped = true;
      L.renderInspector = wrappedInsp;
    }

    window.addEventListener('resize', () => {
      applyMobileCanvasZoom();
      L.updateMobileQuickBar();
    });
  }

  function initMobileUx() {
    injectMobileCss();
    ensureQuickBarDom();
    ensureMobileZoomFab();
    bindSheetSwipe('leftSidebar');
    bindSheetSwipe('rightInspector');
    hookMobileLifecycle();
    L.updateMobileQuickBar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileUx);
  } else {
    initMobileUx();
  }
})();
