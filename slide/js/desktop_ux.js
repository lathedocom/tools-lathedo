(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  function injectDesktopStyles() {
    let style = document.getElementById('lathedoDesktopUxCss');
    if (!style) {
      style = document.createElement('style');
      style.id = 'lathedoDesktopUxCss';
      document.head.appendChild(style);
    }
    style.textContent = `
      /* 1. Tách cụm CẢNH và 3 nút Kịch bản / Mẫu / + Cảnh thành 2 hàng gọn, không cắt chữ */
      .ld-scene-head-fixed {
        display: flex !important;
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 8px !important;
        padding: 10px !important;
      }
      .ld-scene-head-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .ld-scene-head-actions {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
        width: 100%;
      }
      .ld-scene-head-actions > button {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 4px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        min-height: 32px !important;
        padding: 4px 6px !important;
        font-size: 11.5px !important;
        line-height: 1.1 !important;
        border-radius: 8px !important;
        width: 100% !important;
      }

      /* 2. Bố cục Desktop (>= 1024px): ẩn/hiện chuẩn cả 2 cột ngoài cùng & nới kích thước nút */
      @media (min-width: 1024px) {
        .ld-side-left {
          width: 276px !important;
          min-width: 276px !important;
          max-width: 276px !important;
          flex: 0 0 276px !important;
          transition: width 0.2s ease, min-width 0.2s ease, max-width 0.2s ease, flex-basis 0.2s ease, opacity 0.18s ease !important;
        }
        .ld-side-right {
          width: 364px !important;
          min-width: 364px !important;
          max-width: 364px !important;
          flex: 0 0 364px !important;
          transition: width 0.2s ease, min-width 0.2s ease, max-width 0.2s ease, flex-basis 0.2s ease, opacity 0.18s ease !important;
        }
        body.ld-hide-left .ld-side-left,
        body.ld-hide-right .ld-side-right {
          width: 0 !important;
          min-width: 0 !important;
          max-width: 0 !important;
          flex: 0 0 0px !important;
          padding: 0 !important;
          margin: 0 !important;
          border-width: 0 !important;
          overflow: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }

        /* Phóng thoáng chữ, nút và ô nhập trên bản Web */
        #inspectorBody {
          font-size: 12.5px !important;
        }
        #inspectorBody button:not(.icon-btn-sm):not(.map-rphoto-btn):not(.map-set-origin-btn):not(.map-rhatch-btn):not(.w-6) {
          min-height: 32px;
          padding-top: 5px;
          padding-bottom: 5px;
          font-size: 12px;
        }
        #inspectorBody select,
        #inspectorBody input[type="text"],
        #inspectorBody input[type="number"] {
          min-height: 32px;
          font-size: 12px;
        }

        /* 2 Tay cầm ẩn/hiện bám sát mép trong của 2 bảng công cụ */
        .ld-panel-toggle-btn {
          position: fixed;
          top: 50%;
          transform: translateY(-50%);
          z-index: 60;
          width: 24px;
          height: 62px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(24, 24, 27, 0.94);
          border: 1px solid rgba(161, 161, 170, 0.45);
          color: #f4f4f5;
          cursor: pointer;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
          transition: left 0.2s ease, right 0.2s ease, background 0.15s ease, color 0.15s ease;
        }
        .ld-panel-toggle-btn:hover {
          background: #f59e0b;
          color: #09090b;
          border-color: #fbbf24;
        }
        #ldBtnToggleLeft {
          left: 276px;
          border-left: none;
          border-radius: 0 10px 10px 0;
        }
        body.ld-hide-left #ldBtnToggleLeft { left: 0; }
        #ldBtnToggleRight {
          right: 364px;
          border-right: none;
          border-radius: 10px 0 0 10px;
        }
        body.ld-hide-right #ldBtnToggleRight { right: 0; }
      }
      @media (max-width: 1023px) {
        .ld-panel-toggle-btn { display: none !important; }
        .ld-old-mob-bar-hidden { display: none !important; }

        /* Mở khóa cuộn cho bảng Cảnh & Thành Phần trên Mobile để không bị che bởi thanh tab dưới */
        .ld-side-left {
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          padding-bottom: 84px !important;
        }
        .ld-mob-sec-wrap {
          flex: 0 0 auto !important;
          height: auto !important;
          min-height: 0 !important;
          overflow: visible !important;
        }
        .ld-mob-scene-list {
          max-height: 165px !important;
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          flex: 0 0 auto !important;
        }
        .ld-mob-elem-list {
          min-height: 150px !important;
          max-height: 260px !important;
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
          flex: 0 0 auto !important;
          padding-bottom: 24px !important;
        }
      }

      /* Thanh công cụ mini 1 hàng thông minh cho Mobile (không che sân khấu) */
      #ldSmartMobileBar {
        display: none;
        align-items: center;
        gap: 6px;
        padding: 5px 8px;
        background: rgba(18, 18, 22, 0.96);
        border-top: 1px solid rgba(63, 63, 70, 0.75);
        border-bottom: 1px solid rgba(63, 63, 70, 0.55);
        overflow-x: auto;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
        flex-shrink: 0;
        z-index: 35;
      }
      #ldSmartMobileBar::-webkit-scrollbar { display: none; }
      @media (max-width: 1023px) {
        #ldSmartMobileBar.ld-show { display: flex; }
      }
      .ld-mb-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        height: 30px;
        padding: 0 9px;
        border-radius: 999px;
        border: 1px solid rgba(82, 82, 91, 0.7);
        background: #18181b;
        color: #e4e4e7;
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease;
      }
      .ld-mb-btn:active { transform: scale(0.95); }
      .ld-mb-btn.ld-primary {
        background: #f59e0b;
        color: #09090b;
        border-color: #fbbf24;
      }
      .ld-mb-btn.ld-on {
        background: rgba(14, 165, 233, 0.22);
        color: #7dd3fc;
        border-color: #38bdf8;
      }
      .ld-mb-btn.ld-danger {
        background: rgba(239, 68, 68, 0.15);
        color: #fca5a5;
        border-color: rgba(239, 68, 68, 0.45);
      }
      .ld-mb-btn.ld-icon-only {
        width: 30px;
        padding: 0;
      }
      .ld-mb-sep {
        width: 1px;
        height: 18px;
        background: rgba(82, 82, 91, 0.6);
        flex-shrink: 0;
      }
    `;
  }

  // Tìm chính xác 2 cột ngoài cùng bằng cách lấy cha chung gần nhất của <canvas> và #inspectorBody
  function findTrueSidebars() {
    const cv = document.getElementById('stageCanvas') || document.querySelector('canvas');
    const insp = document.getElementById('inspectorBody');
    if (!cv || !insp) return { leftEl: null, rightEl: null };

    const cvAncestors = new Set();
    let p = cv;
    while (p && p !== document.body) {
      cvAncestors.add(p);
      p = p.parentElement;
    }

    // Leo từ #inspectorBody lên tới khi gặp phần tử cha chung với <canvas>
    let rightEl = insp;
    while (rightEl.parentElement && !cvAncestors.has(rightEl.parentElement)) {
      rightEl = rightEl.parentElement;
    }
    const workspace = rightEl.parentElement;
    if (!workspace) return { leftEl: null, rightEl: null };

    const kids = Array.from(workspace.children).filter(
      (el) => el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE'
    );
    const stageChild = kids.find((el) => el.contains(cv));
    const stageIdx = kids.indexOf(stageChild);
    const leftEl = stageIdx > 0
      ? kids[stageIdx - 1]
      : kids.find((el) => el !== stageChild && el !== rightEl) || null;

    return { leftEl, rightEl };
  }

  function fixLeftSceneHeader(leftEl) {
    if (!leftEl) return;
    const btns = Array.from(leftEl.querySelectorAll('button'));
    const refBtn = btns.find((b) => /kịch\s*bản/i.test(b.textContent || ''))
      || btns.find((b) => /mẫu/i.test(b.textContent || ''));
    if (!refBtn) return;

    // Leo lên đúng hàng chứa cả chữ CẢNH và 3 nút (Kịch bản, Mẫu, + Cảnh)
    let row = refBtn.parentElement;
    while (row && row !== leftEl && row.querySelectorAll('button').length < 3) {
      row = row.parentElement;
    }
    if (row && row.parentElement && row.parentElement !== leftEl) {
      const par = row.parentElement;
      if (
        par.querySelectorAll('button').length === row.querySelectorAll('button').length &&
        /cảnh/i.test(par.textContent || '')
      ) {
        row = par;
      }
    }
    if (!row || row.dataset.ldHeadFixed) return;
    row.dataset.ldHeadFixed = '1';

    const rowButtons = Array.from(row.querySelectorAll('button'));
    const titleNodes = Array.from(row.childNodes).filter((n) => {
      if (n.nodeType === 1 && (n.tagName === 'BUTTON' || n.querySelector('button'))) return false;
      return (n.textContent || '').trim().length > 0;
    });

    const topDiv = document.createElement('div');
    topDiv.className = 'ld-scene-head-top';
    titleNodes.forEach((n) => topDiv.appendChild(n));

    const actDiv = document.createElement('div');
    actDiv.className = 'ld-scene-head-actions';
    rowButtons.forEach((b) => {
      b.style.whiteSpace = 'nowrap';
      actDiv.appendChild(b);
    });

    row.innerHTML = '';
    row.classList.add('ld-scene-head-fixed');
    if (topDiv.childNodes.length) row.appendChild(topDiv);
    row.appendChild(actDiv);
  }

  function fixMobileLeftPanelScroll(leftEl) {
    if (!leftEl) return;
    // Mở khóa các khối cha trung gian bên trong bảng trái nếu đang bị khóa flex/overflow
    Array.from(leftEl.children).forEach((ch) => {
      if (ch.tagName !== 'SCRIPT' && ch.tagName !== 'STYLE') {
        ch.classList.add('ld-mob-sec-wrap');
      }
    });

    const sceneList = leftEl.querySelector('#sceneList, [id*="sceneList" i], [id*="scenes" i]');
    if (sceneList) sceneList.classList.add('ld-mob-scene-list');

    let elemList = leftEl.querySelector('#elementList, [id*="elementList" i], [id*="layerList" i]');
    if (!elemList) {
      // Dự phòng: tìm khối danh sách nằm ngay sau tiêu đề "THÀNH PHẦN"
      const allNodes = Array.from(leftEl.querySelectorAll('*'));
      const header = allNodes.find((el) => el.children.length <= 2 && /thành\s*phần/i.test((el.textContent || '').trim()));
      if (header) {
        let cur = header;
        while (cur && cur.parentElement && cur.parentElement !== leftEl) {
          if (cur.nextElementSibling) { elemList = cur.nextElementSibling; break; }
          cur = cur.parentElement;
        }
      }
    }
    if (elemList) elemList.classList.add('ld-mob-elem-list');
  }

  function triggerReflow() {
    const fire = () => {
      window.dispatchEvent(new Event('resize'));
      if (typeof L.requestRender === 'function') L.requestRender();
    };
    fire();
    setTimeout(fire, 230);
  }

  function setSideState(side, hidden) {
    document.body.classList.toggle(side === 'left' ? 'ld-hide-left' : 'ld-hide-right', !!hidden);
    const btnL = document.getElementById('ldBtnToggleLeft');
    const btnR = document.getElementById('ldBtnToggleRight');
    if (btnL) {
      const isH = document.body.classList.contains('ld-hide-left');
      btnL.innerHTML = L.ico ? L.ico(isH ? 'chevron_right' : 'chevron_left', 'ic-sm') : (isH ? '›' : '‹');
      btnL.title = isH ? 'Hiện bảng Cảnh & Thành phần (Phím [)' : 'Ẩn bảng Cảnh & Thành phần (Phím [)';
    }
    if (btnR) {
      const isH = document.body.classList.contains('ld-hide-right');
      btnR.innerHTML = L.ico ? L.ico(isH ? 'chevron_left' : 'chevron_right', 'ic-sm') : (isH ? '‹' : '›');
      btnR.title = isH ? 'Hiện bảng Công cụ (Phím ])' : 'Ẩn bảng Công cụ (Phím ])';
    }
    triggerReflow();
  }

  function initDesktopUx() {
    injectDesktopStyles();
    // Dọn class cũ nếu trước đó từng gắn nhầm vào phần tử con
    document.querySelectorAll('.ld-side-left').forEach((el) => el.classList.remove('ld-side-left'));
    document.querySelectorAll('.ld-side-right').forEach((el) => el.classList.remove('ld-side-right'));

    const { leftEl, rightEl } = findTrueSidebars();
    if (leftEl) {
      leftEl.classList.add('ld-side-left');
      fixLeftSceneHeader(leftEl);
      fixMobileLeftPanelScroll(leftEl);
    }
    if (rightEl) {
      rightEl.classList.add('ld-side-right');
    }

    if (leftEl && !document.getElementById('ldBtnToggleLeft')) {
      const btnL = document.createElement('button');
      btnL.id = 'ldBtnToggleLeft';
      btnL.className = 'ld-panel-toggle-btn';
      btnL.onclick = () => setSideState('left', !document.body.classList.contains('ld-hide-left'));
      document.body.appendChild(btnL);
    }
    if (rightEl && !document.getElementById('ldBtnToggleRight')) {
      const btnR = document.createElement('button');
      btnR.id = 'ldBtnToggleRight';
      btnR.className = 'ld-panel-toggle-btn';
      btnR.onclick = () => setSideState('right', !document.body.classList.contains('ld-hide-right'));
      document.body.appendChild(btnR);
    }
    setSideState('left', false);
    setSideState('right', false);

    // Khi bấm vào bất kỳ thành phần/đối tượng nào -> tự mở bảng công cụ tương ứng bên phải
    if (typeof L.selectElement === 'function' && !L.selectElement._desktopAutoOpen) {
      const origSel = L.selectElement;
      L.selectElement = function (type, id, tab, ...rest) {
        const res = origSel.call(this, type, id, tab, ...rest);
        if (window.innerWidth >= 1024 && type && type !== 'scene') {
          if (document.body.classList.contains('ld-hide-right')) setSideState('right', false);
        }
        return res;
      };
      L.selectElement._desktopAutoOpen = true;
    }

    if (!window._ldDesktopKeyBound) {
      window._ldDesktopKeyBound = true;
      window.addEventListener('keydown', (e) => {
        if (window.innerWidth < 1024) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
        if (e.key === '[') setSideState('left', !document.body.classList.contains('ld-hide-left'));
        else if (e.key === ']') setSideState('right', !document.body.classList.contains('ld-hide-right'));
      });
    }
  }

  // =========================================================================
  // THANH MINI 1 HÀNG THÔNG MINH CHO MOBILE (THEO TỪNG LOẠI ĐỐI TƯỢNG)
  // =========================================================================
  const MOB_ARR_MAP = {
    image: 'images', sticker: 'stickers', quote: 'quotes', highlighter: 'highlighters',
    counter: 'counters', chart: 'charts', linechart: 'lineCharts', timeline: 'timelines',
    piechart: 'pieCharts', spotlight: 'spotlights', motionfx: 'motionFx', social: 'socialCards',
    censor: 'censors', comparison: 'comparisons', lowerthird: 'lowerThirds', vectormap: 'vectorMaps',
    node: 'nodes', circle: 'circles', subtitle: 'subtitles'
  };

  let _origMobEditBtn = null;
  let _nudgeOpen = false;

  function hideLegacyMobileMiniBar() {
    const btns = Array.from(document.querySelectorAll('button'));
    const editBtn = btns.find((b) => {
      if (b.closest('#ldSmartMobileBar') || b.closest('#inspectorBody')) return false;
      const txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
      return txt === 'Sửa' || /tune\s*Sửa/i.test(txt);
    });
    if (!editBtn) return;
    _origMobEditBtn = editBtn;

    // Ẩn thanh nổi cũ (bao gồm cả cụm 4 mũi tên phía trên nó nếu cùng hộp chứa)
    let box = editBtn.parentElement;
    while (box && box !== document.body) {
      const r = box.getBoundingClientRect();
      if (r.height > 150 || box.querySelector('canvas')) break;
      if (box.querySelectorAll('button').length >= 5) {
        box.classList.add('ld-old-mob-bar-hidden');
        // Kiểm tra thêm thanh mũi tên 4 hướng ngay phía trên (nếu là anh em liền kề)
        const prev = box.previousElementSibling;
        if (prev && prev.querySelectorAll('button').length === 4 && prev.getBoundingClientRect().height < 64) {
          prev.classList.add('ld-old-mob-bar-hidden');
        }
        break;
      }
      box = box.parentElement;
    }
  }

  function ensureSmartMobileBarMount() {
    let bar = document.getElementById('ldSmartMobileBar');
    if (bar) return bar;

    bar = document.createElement('div');
    bar.id = 'ldSmartMobileBar';

    // Chèn ngay phía trên thanh Phát / Timeline để không bao giờ che mất sân khấu
    const playBtn = document.getElementById('btnPlay')
      || Array.from(document.querySelectorAll('button')).find((b) => /play_arrow|phát/i.test(b.textContent || ''));
    let timelineWrap = playBtn ? playBtn.closest('div') : null;
    while (timelineWrap && timelineWrap.parentElement && timelineWrap.parentElement !== document.body) {
      if (timelineWrap.querySelector('input[type="range"]')) break;
      timelineWrap = timelineWrap.parentElement;
    }

    if (timelineWrap && timelineWrap.parentElement) {
      timelineWrap.parentElement.insertBefore(bar, timelineWrap);
    } else {
      document.body.appendChild(bar);
    }
    return bar;
  }

  function renderSmartMobileBar() {
    hideLegacyMobileMiniBar();
    const bar = ensureSmartMobileBarMount();
    if (!bar || !L.state) return;

    const type = L.state.selectedType;
    const obj = L.getSelectedObject && L.getSelectedObject();
    if (!obj || !type || type === 'scene' || window.innerWidth >= 1024) {
      bar.classList.remove('ld-show');
      return;
    }

    const ico = (name) => (L.ico ? L.ico(name, 'ic-sm') : name);
    const parts = [];

    // 1. Nút Sửa chi tiết (mở đúng bảng công cụ của đối tượng)
    parts.push(`<button data-ma="edit" class="ld-mb-btn ld-primary">${ico('tune')}<span>Sửa</span></button>`);
    parts.push(`<span class="ld-mb-sep"></span>`);

    // 2. Chế độ dịch 4 hướng gọn ngay trên cùng 1 hàng (chỉ bung khi bấm)
    if (_nudgeOpen) {
      parts.push(`<button data-ma="nudge_l" title="Sang trái" class="ld-mb-btn ld-icon-only">${ico('chevron_left')}</button>`);
      parts.push(`<button data-ma="nudge_u" title="Lên trên" class="ld-mb-btn ld-icon-only">${ico('expand_less')}</button>`);
      parts.push(`<button data-ma="nudge_d" title="Xuống dưới" class="ld-mb-btn ld-icon-only">${ico('expand_more')}</button>`);
      parts.push(`<button data-ma="nudge_r" title="Sang phải" class="ld-mb-btn ld-icon-only">${ico('chevron_right')}</button>`);
      parts.push(`<button data-ma="center" title="Căn giữa khung" class="ld-mb-btn ld-icon-only">${ico('filter_center_focus')}</button>`);
      parts.push(`<button data-ma="toggle_nudge" title="Đóng cụm dịch" class="ld-mb-btn ld-on">${ico('check')}<span>Xong</span></button>`);
    } else {
      // 3. Các nút chuyên sâu theo TỪNG LOẠI đối tượng
      if (type === 'vectormap') {
        const isPick = L._mapPickMode === obj.id;
        const zMode = obj.zoomMode || (obj.autoFocus ? 'cinematic' : 'none');
        const zLbl = zMode === 'cinematic' ? 'Zoom: Bay' : (zMode === 'focus' ? 'Zoom: Sẵn' : 'Toàn cảnh');
        const isoLbl = obj.isolateMode === 'solo' ? 'Chỉ vùng' : (obj.isolateMode === 'popout' ? 'Tách nổi' : 'Tách: Tắt');
        const flowLbl = obj.flowMode === 'hub_out' ? 'A→B,C' : (obj.flowMode === 'hub_in' ? 'B,C→A' : (obj.flowMode === 'chain' ? 'A→B→C' : 'Mũi tên'));
        parts.push(`<button data-ma="map_pick" class="ld-mb-btn ${isPick ? 'ld-on' : ''}">${ico('touch_app')}<span>Chạm tỉnh</span></button>`);
        parts.push(`<button data-ma="map_test" class="ld-mb-btn">${ico('play_arrow')}<span>Chạy thử</span></button>`);
        parts.push(`<button data-ma="map_zmode" class="ld-mb-btn ${zMode !== 'none' ? 'ld-on' : ''}">${ico('zoom_in')}<span>${zLbl}</span></button>`);
        parts.push(`<button data-ma="map_iso" class="ld-mb-btn ${(obj.isolateMode || 'normal') !== 'normal' ? 'ld-on' : ''}">${ico('layers')}<span>${isoLbl}</span></button>`);
        parts.push(`<button data-ma="map_flow" class="ld-mb-btn ${(obj.flowMode || 'off') !== 'off' ? 'ld-on' : ''}">${ico('trending_up')}<span>${flowLbl}</span></button>`);
        parts.push(`<button data-ma="map_radar" class="ld-mb-btn ${obj.radarEnabled ? 'ld-on' : ''}">${ico('radar')}<span>Radar</span></button>`);
        parts.push(`<button data-ma="map_font_dn" title="Giảm cỡ chữ" class="ld-mb-btn">A-</button>`);
        parts.push(`<button data-ma="map_font_up" title="Tăng cỡ chữ" class="ld-mb-btn">A+</button>`);
      } else if (type === 'subtitle' || type === 'quote' || type === 'lowerthird') {
        parts.push(`<button data-ma="size_dn" title="Giảm cỡ chữ" class="ld-mb-btn">A-</button>`);
        parts.push(`<button data-ma="size_up" title="Tăng cỡ chữ" class="ld-mb-btn">A+</button>`);
        parts.push(`<button data-ma="center" title="Căn giữa" class="ld-mb-btn">${ico('filter_center_focus')}<span>Giữa</span></button>`);
      } else {
        parts.push(`<button data-ma="size_dn" title="Thu nhỏ" class="ld-mb-btn ld-icon-only">${ico('remove')}</button>`);
        parts.push(`<button data-ma="size_up" title="Phóng to" class="ld-mb-btn ld-icon-only">${ico('add')}</button>`);
        parts.push(`<button data-ma="center" title="Căn giữa" class="ld-mb-btn">${ico('filter_center_focus')}<span>Giữa</span></button>`);
      }

      parts.push(`<span class="ld-mb-sep"></span>`);
      parts.push(`<button data-ma="toggle_nudge" title="Dịch từng bước 4 hướng" class="ld-mb-btn ld-icon-only">${ico('open_with')}</button>`);
      parts.push(`<button data-ma="dup" title="Nhân bản" class="ld-mb-btn ld-icon-only">${ico('content_copy')}</button>`);
      parts.push(`<button data-ma="lock" title="${obj.locked ? 'Mở khóa' : 'Khóa'}" class="ld-mb-btn ld-icon-only ${obj.locked ? 'ld-on' : ''}">${ico(obj.locked ? 'lock' : 'lock_open')}</button>`);
      parts.push(`<button data-ma="del" title="Xóa" class="ld-mb-btn ld-icon-only ld-danger">${ico('delete')}</button>`);
    }

    bar.innerHTML = parts.join('');
    bar.classList.add('ld-show');

    bar.querySelectorAll('[data-ma]').forEach((btn) => {
      btn.onclick = () => handleSmartMobileAction(btn.dataset.ma, type, obj);
    });
  }

  function handleSmartMobileAction(act, type, obj) {
    const sc = L.getActiveScene && L.getActiveScene();
    if (!sc || !obj) return;

    if (act === 'edit') {
      if (_origMobEditBtn) { _origMobEditBtn.click(); return; }
      const tabBtn = document.querySelector('[data-tab="red"], [data-tab="img"], [data-tab="text"]');
      if (tabBtn) tabBtn.click();
      return;
    }
    if (act === 'toggle_nudge') {
      _nudgeOpen = !_nudgeOpen;
      renderSmartMobileBar();
      return;
    }
    if (act === 'lock') {
      obj.locked = !obj.locked;
      L.commitHistory(); L.renderElementList && L.renderElementList(); renderSmartMobileBar(); L.requestRender();
      return;
    }
    if (obj.locked && act !== 'dup' && !act.startsWith('map_test')) {
      L.showToast && L.showToast('Đối tượng đang bị khóa');
      return;
    }

    // Dịch từng bước 4 hướng
    const step = 8;
    if (act === 'nudge_l') obj.x = Math.round((obj.x || 0) - step);
    else if (act === 'nudge_r') obj.x = Math.round((obj.x || 0) + step);
    else if (act === 'nudge_u') obj.y = Math.round((obj.y || 0) - step);
    else if (act === 'nudge_d') obj.y = Math.round((obj.y || 0) + step);
    else if (act === 'center') {
      if (L.alignSelectedObject) { L.alignSelectedObject('centerAll'); renderSmartMobileBar(); return; }
      obj.x = Math.round((L.state.width || 1280) / 2);
      obj.y = Math.round((L.state.height || 720) / 2);
    }
    // Chuyên sâu cho Bản đồ Vector
    else if (act === 'map_pick') {
      L._mapPickMode = (L._mapPickMode === obj.id) ? null : obj.id;
      L.renderInspector && L.renderInspector(); renderSmartMobileBar(); L.requestRender();
      return;
    } else if (act === 'map_test') {
      obj._previewOverview = false;
      obj._testAnimStart = performance.now();
      L.requestRender();
      return;
    } else if (act === 'map_zmode') {
      const order = ['none', 'cinematic', 'focus'];
      const cur = obj.zoomMode || (obj.autoFocus ? 'cinematic' : 'none');
      obj.zoomMode = order[(order.indexOf(cur) + 1) % order.length];
      obj.autoFocus = obj.zoomMode !== 'none';
      obj._previewOverview = false;
    } else if (act === 'map_iso') {
      const order = ['normal', 'popout', 'solo'];
      const cur = obj.isolateMode || 'normal';
      obj.isolateMode = order[(order.indexOf(cur) + 1) % order.length];
      if (obj.isolateMode !== 'normal' && (!obj.zoomMode || obj.zoomMode === 'none')) {
        obj.zoomMode = 'cinematic'; obj.autoFocus = true;
      }
    } else if (act === 'map_flow') {
      const order = ['off', 'hub_out', 'hub_in', 'chain'];
      const cur = obj.flowMode || 'off';
      obj.flowMode = order[(order.indexOf(cur) + 1) % order.length];
      if (obj.flowMode !== 'off') obj._testAnimStart = performance.now();
    } else if (act === 'map_radar') {
      obj.radarEnabled = !obj.radarEnabled;
      if (obj.radarEnabled) obj._testAnimStart = performance.now();
    } else if (act === 'map_font_dn' || act === 'map_font_up') {
      obj.labelSize = L.clamp(Math.round(Number(obj.labelSize || 12)) + (act === 'map_font_up' ? 2 : -2), 7, 36);
    }
    // Chỉnh cỡ chữ / kích thước nhanh cho các loại đối tượng khác
    else if (act === 'size_dn' || act === 'size_up') {
      const dir = act === 'size_up' ? 1 : -1;
      if (type === 'subtitle' || type === 'quote' || type === 'lowerthird') {
        const key = typeof obj.fontSize === 'number' ? 'fontSize' : 'size';
        obj[key] = L.clamp(Math.round(Number(obj[key] || 32)) + dir * 4, 12, 140);
      } else if (typeof obj.scale === 'number') {
        obj.scale = L.clamp(Number((obj.scale + dir * 0.1).toFixed(2)), 0.15, 5);
      } else if (typeof obj.w === 'number' && typeof obj.h === 'number') {
        const f = dir > 0 ? 1.1 : 0.9;
        obj.w = Math.round(L.clamp(obj.w * f, 60, L.state.width || 1280));
        obj.h = Math.round(L.clamp(obj.h * f, 40, L.state.height || 720));
      } else if (typeof obj.r === 'number') {
        obj.r = L.clamp(Math.round(obj.r + dir * 10), 12, 400);
      } else if (typeof obj.radius === 'number') {
        obj.radius = L.clamp(Math.round(obj.radius + dir * 10), 12, 400);
      }
    }
    // Nhân bản & Xóa
    else if (act === 'dup') {
      const key = MOB_ARR_MAP[type];
      if (key && Array.isArray(sc[key])) {
        const copy = JSON.parse(JSON.stringify(obj));
        copy.id = L.uid(type.slice(0, 3));
        copy.locked = false;
        if (typeof copy.x === 'number') copy.x += 24;
        if (typeof copy.y === 'number') copy.y += 24;
        sc[key].push(copy);
        L.commitHistory();
        L.selectElement(type, copy.id);
        renderSmartMobileBar();
        return;
      }
    } else if (act === 'del') {
      const key = MOB_ARR_MAP[type];
      if (key && Array.isArray(sc[key])) {
        sc[key] = sc[key].filter((it) => it.id !== obj.id);
        L.state.selectedType = 'scene';
        L.state.selectedId = null;
        _nudgeOpen = false;
        L.commitHistory();
        L.renderElementList && L.renderElementList();
        L.renderInspector && L.renderInspector();
        L.renderMiniTimeline && L.renderMiniTimeline();
        renderSmartMobileBar();
        L.requestRender();
        return;
      }
    }

    L.commitHistory();
    L.renderInspector && L.renderInspector();
    renderSmartMobileBar();
    L.requestRender();
  }

  function hookMobileBarLifecycle() {
    if (typeof L.selectElement === 'function' && !L.selectElement._smartMobHooked) {
      const orig = L.selectElement;
      L.selectElement = function (...args) {
        _nudgeOpen = false;
        const res = orig.apply(this, args);
        setTimeout(renderSmartMobileBar, 10);
        return res;
      };
      L.selectElement._smartMobHooked = true;
    }
    if (typeof L.renderInspector === 'function' && !L.renderInspector._smartMobHooked) {
      const orig = L.renderInspector;
      L.renderInspector = function (...args) {
        const res = orig.apply(this, args);
        setTimeout(renderSmartMobileBar, 10);
        return res;
      };
      L.renderInspector._smartMobHooked = true;
    }
    window.addEventListener('resize', () => {
      setTimeout(() => {
        renderSmartMobileBar();
        fixMobileZoomLayout();
      }, 60);
    });
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest && e.target.closest('button');
      if (btn && /^(1|1\.5|2|2\.5|3)x$/i.test((btn.textContent || '').trim())) {
        setTimeout(fixMobileZoomLayout, 30);
      }
    }, true);

    renderSmartMobileBar();
    setTimeout(fixMobileZoomLayout, 50);
  }

  // Khóa cố định nút 1x/1.5x/2x ở góc khung sân khấu & căn giữa canvas chuẩn ở mọi mức zoom
  function fixMobileZoomLayout() {
    if (window.innerWidth >= 1024) {
      document.querySelectorAll('.ld-mob-zoom-pinned').forEach((el) => {
        el.classList.remove('ld-mob-zoom-pinned');
        el.style.removeProperty('position');
        el.style.removeProperty('top');
        el.style.removeProperty('right');
        el.style.removeProperty('left');
        el.style.removeProperty('transform');
        el.style.removeProperty('z-index');
      });
      return;
    }

    const cv = document.getElementById('stageCanvas') || document.querySelector('canvas');
    if (!cv) return;

    // 1. Căn giữa sân khấu bằng margin: auto (giữa đẹp ở 1x, cuộn đủ 4 phía ở 1.5x/2x)
    let scrollWrap = cv.parentElement;
    while (scrollWrap && scrollWrap !== document.body) {
      const cs = getComputedStyle(scrollWrap);
      if (cs.overflow === 'auto' || cs.overflow === 'scroll' || cs.overflowX === 'auto' || cs.overflowX === 'scroll') break;
      scrollWrap = scrollWrap.parentElement;
    }
    const stageFrame = (scrollWrap && scrollWrap !== document.body) ? scrollWrap : cv.parentElement;
    if (scrollWrap && scrollWrap !== document.body) {
      scrollWrap.style.display = 'flex';
      scrollWrap.style.justifyContent = 'flex-start';
      scrollWrap.style.alignItems = 'flex-start';
      let holder = cv;
      while (holder.parentElement && holder.parentElement !== scrollWrap) holder = holder.parentElement;
      if (holder && holder !== scrollWrap) {
        holder.style.margin = 'auto';
        holder.style.flexShrink = '0';
      }
    }

    // 2. Ghim cụm nút 1x / 1.5x / 2x bằng position: fixed theo mép khung sân khấu đang hiển thị
    const zoomBtn = Array.from(document.querySelectorAll('button')).find((b) => {
      if (b.closest('#ldSmartMobileBar') || b.closest('#inspectorBody')) return false;
      return /^(1|1\.5|2|2\.5|3)x$/i.test((b.textContent || '').trim());
    });
    if (zoomBtn && stageFrame) {
      let pillBox = zoomBtn;
      const par = zoomBtn.parentElement;
      if (par && par !== stageFrame && par !== document.body && !par.contains(cv) && par.querySelectorAll('button').length <= 3) {
        pillBox = par;
      }
      const r = stageFrame.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        pillBox.classList.add('ld-mob-zoom-pinned');
        pillBox.style.position = 'fixed';
        pillBox.style.top = `${Math.round(r.top + 8)}px`;
        pillBox.style.right = `${Math.round(Math.max(8, window.innerWidth - r.right + 8))}px`;
        pillBox.style.left = 'auto';
        pillBox.style.transform = 'none';
        pillBox.style.zIndex = '40';
      }
    }
  }

  function bootDesktopAndMobileUx() {
    initDesktopUx();
    hookMobileBarLifecycle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(bootDesktopAndMobileUx, 80));
  } else {
    setTimeout(bootDesktopAndMobileUx, 80);
  }
})();
