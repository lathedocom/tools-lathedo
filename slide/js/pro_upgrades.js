(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const LAYER_ARR_MAP = {
    image: { key: 'images', name: 'Ảnh', col: '#38bdf8' },
    sticker: { key: 'stickers', name: 'Sticker', col: '#f472b6' },
    quote: { key: 'quotes', name: 'Trích dẫn', col: '#fbbf24' },
    highlighter: { key: 'highlighters', name: 'Bút nhớ', col: '#facc15' },
    counter: { key: 'counters', name: 'Số đếm', col: '#34d399' },
    chart: { key: 'charts', name: 'Biểu đồ cột', col: '#60a5fa' },
    linechart: { key: 'lineCharts', name: 'Biểu đồ đường', col: '#818cf8' },
    timeline: { key: 'timelines', name: 'Dòng thời gian', col: '#fb923c' },
    piechart: { key: 'pieCharts', name: 'Biểu đồ tròn', col: '#a78bfa' },
    spotlight: { key: 'spotlights', name: 'Đèn rọi', col: '#c084fc' },
    motionfx: { key: 'motionFx', name: 'Hiệu ứng', col: '#2dd4bf' },
    social: { key: 'socialCards', name: 'Thẻ MXH', col: '#38bdf8' },
    censor: { key: 'censors', name: 'Che mờ', col: '#94a3b8' },
    comparison: { key: 'comparisons', name: 'Trước/Sau', col: '#f59e0b' },
    lowerthird: { key: 'lowerThirds', name: 'Bảng tên', col: '#f43f5e' },
    vectormap: { key: 'vectorMaps', name: 'Bản đồ', col: '#10b981' },
    node: { key: 'nodes', name: 'Ghim', col: '#ef4444' },
    circle: { key: 'circles', name: 'Khoanh đỏ', col: '#f87171' },
    subtitle: { key: 'subtitles', name: 'Phụ đề', col: '#e4e4e7' },
    callout: { key: 'callouts', name: 'Mũi tên cong', col: '#fb923c' },
    route: { key: 'routes', name: 'Lộ trình', col: '#ec4899' }
  };

  function injectUpgradeStyles() {
    if (document.getElementById('ldProUpgradesCss')) return;
    const st = document.createElement('style');
    st.id = 'ldProUpgradesCss';
    st.textContent = `
      /* Bộ lọc nhóm công cụ tab Đường */
      .ld-tool-pills {
        display: flex; gap: 5px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 6px;
        scrollbar-width: none;
      }
      .ld-tool-pills::-webkit-scrollbar { display: none; }
      .ld-tool-pill {
        padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
        border: 1px solid #3f3f46; background: #18181b; color: #d4d4d8;
        white-space: nowrap; cursor: pointer; flex-shrink: 0; transition: 0.15s;
      }
      .ld-tool-pill.active {
        background: #f59e0b; color: #09090b; border-color: #fbbf24;
      }
      .ld-tool-hidden { display: none !important; }

      /* Multi-track Gantt Mini Timeline */
      #ldGanttDock {
        display: none; flex-direction: column;
        background: #0c0c10; border-top: 1px solid #27272a;
        max-height: 215px; z-index: 38; flex-shrink: 0;
      }
      #ldGanttDock.open { display: flex; }
      .ld-gantt-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 5px 10px; border-bottom: 1px solid #27272a; font-size: 11px; color: #d4d4d8;
      }
      .ld-gantt-body {
        overflow-y: auto; padding: 6px 10px 8px; display: flex; flex-direction: column; gap: 5px;
      }
      .ld-gantt-row {
        display: grid; grid-template-columns: 116px 1fr; align-items: center; gap: 8px;
        height: 24px;
      }
      .ld-gantt-lbl {
        font-size: 10.5px; color: #d4d4d8; white-space: nowrap; overflow: hidden;
        text-overflow: ellipsis; cursor: pointer; padding: 2px 6px; border-radius: 5px;
      }
      .ld-gantt-lbl.sel { background: rgba(245, 158, 11, 0.22); color: #fcd34d; font-weight: 700; }
      .ld-gantt-lane {
        position: relative; height: 22px; background: #18181b;
        border: 1px solid #27272a; border-radius: 6px; overflow: hidden;
      }
      .ld-gantt-bar {
        position: absolute; top: 2px; bottom: 2px; border-radius: 4px;
        cursor: grab; display: flex; align-items: center; justify-content: center;
        font-size: 9.5px; font-weight: 800; color: #09090b; user-select: none; touch-action: none;
        min-width: 14px;
      }
      .ld-gantt-bar:active { cursor: grabbing; }
      .ld-gantt-bar.sel { outline: 2px solid #ffffff; outline-offset: -1px; }
      .ld-gantt-hdl {
        position: absolute; top: 0; bottom: 0; width: 8px; cursor: ew-resize;
        background: rgba(255, 255, 255, 0.35);
      }
      .ld-gantt-hdl.l { left: 0; border-radius: 4px 0 0 4px; }
      .ld-gantt-hdl.r { right: 0; border-radius: 0 4px 4px 0; }
      .ld-gantt-playhead {
        position: absolute; top: 0; bottom: 0; width: 2px; background: #ef4444;
        pointer-events: none; z-index: 4;
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================================
  // 1. PHỤC HỒI ẢNH THIẾU 1 CHẠM (MISSING ASSET RECOVERY)
  // =========================================================================
  let _relinkInput = null;
  let _pendingRelinkId = null;

  function ensureRelinkFileInput() {
    if (_relinkInput) return _relinkInput;
    _relinkInput = document.createElement('input');
    _relinkInput.type = 'file';
    _relinkInput.accept = 'image/*';
    _relinkInput.style.display = 'none';
    _relinkInput.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file || !_pendingRelinkId) return;
      const aid = _pendingRelinkId;
      _pendingRelinkId = null;
      await L.storeImageBlobAsAsset(file, aid);
      if (L.clearAllProcessedImgCache) L.clearAllProcessedImgCache();
      else if (L.processedImgCache) L.processedImgCache.clear();
      L.commitHistory && L.commitHistory();
      L.renderInspector && L.renderInspector();
      L.requestRender && L.requestRender();
      L.showToast && L.showToast('Đã phục hồi ảnh thành công!');
    };
    document.body.appendChild(_relinkInput);
    return _relinkInput;
  }

  function getMissingAssetsInActiveScene() {
    const sc = L.getActiveScene && L.getActiveScene();
    if (!sc) return [];
    const found = [];
    const check = (aid, label) => {
      if (aid && /^ast_/i.test(aid) && !L.imageAssetUrls.has(aid)) {
        found.push({ assetId: aid, label });
      }
    };
    check(sc.bgAssetId, 'Ảnh nền cảnh');
    (sc.images || []).forEach((im, idx) => check(im.assetId, im.name || `Ảnh #${idx + 1}`));
    (sc.comparisons || []).forEach((c, idx) => {
      check(c.assetA, `Trước/Sau #${idx + 1} (Ảnh A)`);
      check(c.assetB, `Trước/Sau #${idx + 1} (Ảnh B)`);
    });
    return found;
  }

  L.refreshMissingAssetUI = () => {
    const body = document.getElementById('inspectorBody');
    if (!body) return;
    const old = document.getElementById('ldMissingAssetBanner');
    if (old) old.remove();

    const missing = getMissingAssetsInActiveScene();
    if (!missing.length) return;

    const box = document.createElement('div');
    box.id = 'ldMissingAssetBanner';
    box.className = 'mb-2 p-2 rounded-xl bg-red-500/12 border border-red-500/45 space-y-1.5 text-[11px]';
    box.innerHTML = `
      <div class="font-bold text-red-300 flex items-center gap-1">
        ${L.ico ? L.ico('broken_image', 'ic-sm') : '⚠'} Thiếu ${missing.length} ảnh trong bộ nhớ trình duyệt
      </div>
      <div class="space-y-1">
        ${missing.map((m) => `
          <div class="flex items-center justify-between gap-2 bg-zinc-950/75 px-2 py-1 rounded-lg border border-zinc-800">
            <span class="truncate text-zinc-200">${L.escapeHtml ? L.escapeHtml(m.label) : m.label}</span>
            <button data-relink="${m.assetId}" class="ld-relink-btn px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold text-[10px] shrink-0">Chọn lại ảnh</button>
          </div>
        `).join('')}
      </div>
    `;
    body.insertBefore(box, body.firstChild);
    box.querySelectorAll('.ld-relink-btn').forEach((b) => {
      b.onclick = () => {
        _pendingRelinkId = b.dataset.relink;
        const inp = ensureRelinkFileInput();
        inp.value = '';
        inp.click();
      };
    });
  };

  // =========================================================================
  // 2. LÀM GỌN BẢNG CÔNG CỤ TAB ĐƯỜNG (3 NHÓM PILL GỌN GÀNG)
  // =========================================================================
  let _activeToolCat = 'all';

  function classifyToolButton(txt) {
    const t = String(txt || '').toLowerCase();
    if (/biểu đồ|số đếm|dòng thời gian|bản đồ|lộ trình/.test(t)) return 'data';
    if (/đèn rọi|face|ripple|che mờ|trước\/sau/.test(t)) return 'fx';
    return 'note';
  }

  function enhanceToolsCategoryFilter(body) {
    if (!body || body.querySelector('#ldToolCatPills')) return;
    const allBtns = Array.from(body.querySelectorAll('button'));
    const pinBtn = allBtns.find((b) => /\+\s*ghim/i.test(b.textContent || ''));
    const mapBtn = allBtns.find((b) => /bản đồ/i.test(b.textContent || '') && !b.closest('[id*="Map"]'));
    if (!pinBtn || !mapBtn) return;

    // Tìm khung chứa chung của lưới nút công cụ
    let gridWrap = pinBtn.parentElement;
    while (gridWrap && gridWrap !== body && !gridWrap.contains(mapBtn)) {
      gridWrap = gridWrap.parentElement;
    }
    if (!gridWrap || gridWrap === body) return;

    const toolBtns = Array.from(gridWrap.querySelectorAll('button')).filter((b) => {
      const t = (b.textContent || '').trim();
      return t.length > 0 && !b.closest('#voxQuickAlignBar');
    });
    if (toolBtns.length < 6) return;

    const pills = document.createElement('div');
    pills.id = 'ldToolCatPills';
    pills.className = 'ld-tool-pills';
    const cats = [
      { id: 'all', label: 'Tất cả' },
      { id: 'note', label: 'Chú thích' },
      { id: 'data', label: 'Biểu đồ & Bản đồ' },
      { id: 'fx', label: 'Hiệu ứng' }
    ];
    pills.innerHTML = cats.map((c) => `
      <button data-tcat="${c.id}" class="ld-tool-pill ${_activeToolCat === c.id ? 'active' : ''}">${c.label}</button>
    `).join('');

    const applyCat = (cat) => {
      _activeToolCat = cat;
      pills.querySelectorAll('.ld-tool-pill').forEach((p) => p.classList.toggle('active', p.dataset.tcat === cat));
      toolBtns.forEach((b) => {
        const c = classifyToolButton(b.textContent);
        b.classList.toggle('ld-tool-hidden', cat !== 'all' && c !== cat);
      });
    };

    pills.querySelectorAll('.ld-tool-pill').forEach((p) => {
      p.onclick = () => applyCat(p.dataset.tcat);
    });
    gridWrap.parentElement.insertBefore(pills, gridWrap);
    applyCat(_activeToolCat);
  }

  // =========================================================================
  // 3. QUẢN LÝ LỚP: ĐƯA LÊN / XUỐNG DƯỚI (Z-INDEX) & CHẾ ĐỘ SOLO LỚP
  // =========================================================================
  function moveSelectedLayer(delta) {
    const type = L.state && L.state.selectedType;
    const id = L.state && L.state.selectedId;
    const meta = LAYER_ARR_MAP[type];
    const sc = L.getActiveScene && L.getActiveScene();
    if (!meta || !sc || !Array.isArray(sc[meta.key])) return;
    const arr = sc[meta.key];
    const idx = arr.findIndex((it) => it && it.id === id);
    if (idx < 0) return;
    const next = idx + delta;
    if (next < 0 || next >= arr.length) {
      L.showToast && L.showToast(delta > 0 ? 'Lớp đã nằm trên cùng' : 'Lớp đã nằm dưới cùng');
      return;
    }
    const [item] = arr.splice(idx, 1);
    arr.splice(next, 0, item);
    L.commitHistory && L.commitHistory();
    L.renderElementList && L.renderElementList();
    L.requestRender && L.requestRender();
    L.showToast && L.showToast(delta > 0 ? 'Đã đưa lên trên 1 lớp' : 'Đã đưa xuống dưới 1 lớp');
  }

  function injectLayerControls(body) {
    if (!body || !L.state) return;
    const type = L.state.selectedType;
    const obj = L.getSelectedObject && L.getSelectedObject();
    if (!obj || !type || type === 'scene') return;
    if (body.querySelector('#ldLayerActionRow')) return;

    const row = document.createElement('div');
    row.id = 'ldLayerActionRow';
    row.className = 'mb-2 grid grid-cols-3 gap-1.5';
    const soloOn = !!L.state.soloLayerMode;
    row.innerHTML = `
      <button id="ldBtnLayerDown" title="Đưa đối tượng xuống dưới 1 lớp" class="py-1 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1">${L.ico ? L.ico('arrow_downward', 'ic-xs') : '↓'} Xuống lớp</button>
      <button id="ldBtnLayerUp" title="Đưa đối tượng lên trên 1 lớp" class="py-1 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1">${L.ico ? L.ico('arrow_upward', 'ic-xs') : '↑'} Lên lớp</button>
      <button id="ldBtnLayerSolo" title="Chỉ hiển thị riêng lớp đang chọn để dễ căn chỉnh" class="py-1 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 ${soloOn ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-amber-300'}">${L.ico ? L.ico(soloOn ? 'visibility' : 'filter_center_focus', 'ic-xs') : '◎'} ${soloOn ? 'Đang Solo' : 'Solo lớp'}</button>
    `;

    const alignBar = body.querySelector('#voxQuickAlignBar');
    if (alignBar && alignBar.parentElement === body) {
      alignBar.insertAdjacentElement('afterend', row);
    } else {
      body.insertBefore(row, body.firstChild);
    }

    document.getElementById('ldBtnLayerDown').onclick = () => moveSelectedLayer(-1);
    document.getElementById('ldBtnLayerUp').onclick = () => moveSelectedLayer(1);
    document.getElementById('ldBtnLayerSolo').onclick = () => {
      L.state.soloLayerMode = !L.state.soloLayerMode;
      L.renderInspector && L.renderInspector();
      L.requestRender && L.requestRender();
    };

    // Thêm hàng Sao chép & Dán phong cách ngay dưới thanh Quản lý lớp
    const hasClip = !!L._styleClipboard;
    const styleRow = document.createElement('div');
    styleRow.id = 'ldStyleCopyRow';
    styleRow.className = 'mb-2 grid grid-cols-2 gap-1.5';
    styleRow.innerHTML = `
      <button id="ldBtnCopyStyle" title="Sao chép màu sắc, font chữ, khung & hiệu ứng của đối tượng này" class="py-1 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-sky-300 flex items-center justify-center gap-1">${L.ico ? L.ico('format_paint', 'ic-xs') : '🎨'} Chép kiểu</button>
      <button id="ldBtnPasteStyle" ${hasClip ? '' : 'disabled'} title="${hasClip ? `Dán kiểu đã chép (${L._styleClipboard.label})` : 'Hãy bấm Chép kiểu ở 1 đối tượng trước'}" class="py-1 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 ${hasClip ? 'bg-sky-500/20 hover:bg-sky-500/35 border-sky-400/50 text-sky-200' : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 cursor-not-allowed'}">${L.ico ? L.ico('content_paste', 'ic-xs') : '📋'} Dán kiểu</button>
    `;
    row.insertAdjacentElement('afterend', styleRow);
    document.getElementById('ldBtnCopyStyle').onclick = () => copySelectedStyle(type, obj);
    document.getElementById('ldBtnPasteStyle').onclick = () => pasteSelectedStyle(type, obj);
  }

  // =========================================================================
  // 5. SAO CHÉP & DÁN PHONG CÁCH (COPY / PASTE STYLE)
  // =========================================================================
  const STYLE_KEYS_BY_TYPE = {
    subtitle: ['font', 'fontSize', 'align', 'vAlign', 'bgStyle', 'bgColor', 'textColor', 'bgOpacity', 'anim', 'karaokeStyle', 'karaokeColor', 'karaokeSpeed', 'karaokeScale', 'exitEffect'],
    quote: ['style', 'font', 'fontSize', 'boxWidth', 'highlightColor', 'markAnim', 'exitEffect'],
    image: ['frame', 'contourSize', 'contourColor', 'filters', 'brightness', 'contrast', 'opacity', 'anim', 'motion', 'midEffect', 'exitEffect'],
    vectormap: ['theme', 'accentColor', 'multiColor', 'borderTrace', 'tacticalGrid', 'paperGrain', 'showGrid', 'showLabels', 'labelSize', 'labelPos', 'labelAnim', 'pinSize', 'flowStyle', 'flowColor', 'flowIcon', 'dataViz', 'dataUnit', 'exitEffect']
  };
  const SHARED_STYLE_KEYS = ['color', 'bgColor', 'textColor', 'bgStyle', 'accentColor', 'highlightColor', 'font', 'fontSize', 'opacity', 'width', 'style', 'anim', 'exitEffect'];

  function copySelectedStyle(type, obj) {
    if (!obj) return;
    const keys = STYLE_KEYS_BY_TYPE[type] || SHARED_STYLE_KEYS;
    const props = {};
    for (const k of keys) {
      if (obj[k] !== undefined) props[k] = JSON.parse(JSON.stringify(obj[k]));
    }
    const meta = LAYER_ARR_MAP[type];
    L._styleClipboard = { type, label: meta ? meta.name : type, props };
    L.renderInspector && L.renderInspector();
    L.showToast && L.showToast(`Đã sao chép phong cách (${L._styleClipboard.label})`);
  }

  function pasteSelectedStyle(type, obj) {
    const clip = L._styleClipboard;
    if (!clip || !obj) return;
    const allowed = clip.type === type ? Object.keys(clip.props) : SHARED_STYLE_KEYS;
    let applied = 0;
    for (const k of allowed) {
      if (clip.props[k] !== undefined) {
        obj[k] = JSON.parse(JSON.stringify(clip.props[k]));
        applied++;
      }
    }
    if (!applied) {
      L.showToast && L.showToast('Không có thuộc tính phong cách tương thích để dán');
      return;
    }
    if (L.clearAllProcessedImgCache) L.clearAllProcessedImgCache();
    L.commitHistory && L.commitHistory();
    L.renderInspector && L.renderInspector();
    L.requestRender && L.requestRender();
    L.showToast && L.showToast(`Đã dán ${applied} thuộc tính phong cách`);
  }

  // =========================================================================
  // 6. TỰ ĐỘNG KHỚP THỜI LƯỢNG CẢNH THEO GIỌNG ĐỌC / .SRT
  // =========================================================================
  L.autoFitSceneDuration = (allScenes = false) => {
    const scenes = L.state && L.state.scenes;
    if (!Array.isArray(scenes) || !scenes.length) return;
    const tracks = (L.state.audioTracks || []).filter((t) => t && t.lane === 'voice' && !t.muted);
    const idxs = allScenes ? scenes.map((_, i) => i) : [L.state.activeSceneIdx || 0];

    let changed = 0;
    let cursorT = 0;
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const origDur = Math.max(1, Number(sc.duration) || 5);
      const scStart = cursorT;
      const scEnd = cursorT + origDur;

      if (idxs.includes(i)) {
        let needed = 0;
        // 1. Tính theo Phụ đề (.SRT / phụ đề tay) trong cảnh
        for (const s of (sc.subtitles || [])) {
          if (!s || s.hidden || !s.text || !s.text.trim()) continue;
          const st = Math.max(0, Number(s.startTime) || 0);
          const words = s.text.trim().split(/\s+/).length;
          const estEnd = typeof s.exitTime === 'number' && s.exitTime > st + 0.2
            ? s.exitTime
            : (st + Math.max(1.4, words / 3.0));
          if (estEnd > needed) needed = estEnd;
        }
        // 2. Tính theo Giọng đọc (Voice) nằm trong khung thời gian của cảnh
        for (const v of tracks) {
          const vs = Math.max(0, Number(v.startTime) || 0);
          const ve = vs + Math.max(0.2, Number(v.duration) || 0);
          if (vs >= scStart - 0.15 && vs < scEnd + 0.35) {
            const relEnd = ve - scStart;
            if (relEnd > needed) needed = relEnd;
          }
        }
        if (needed > 0.4) {
          const nextDur = +L.clamp(needed + 0.35, 1.5, 600).toFixed(1);
          if (Math.abs(nextDur - origDur) >= 0.1) {
            sc.duration = nextDur;
            changed++;
          }
        }
      }
      cursorT += Math.max(1, Number(sc.duration) || 5);
    }

    if (changed > 0) {
      L.commitHistory && L.commitHistory();
      L.renderAllUI && L.renderAllUI();
      L.renderAudioDock && L.renderAudioDock();
      L.renderMiniTimeline && L.renderMiniTimeline();
      L.requestRender && L.requestRender();
      L.showToast && L.showToast(`Đã khớp thời lượng cho ${changed} cảnh theo Giọng đọc/.SRT`);
    } else {
      L.showToast && L.showToast('Không tìm thấy giọng đọc hoặc phụ đề .SRT cần điều chỉnh ở cảnh này');
    }
  };

  // =========================================================================
  // 7. PHÁT LẶP ĐOẠN A–B NGAY TRÊN SÂN KHẤU CHÍNH
  // =========================================================================
  const abLoop = { a: null, b: null, enabled: false, raf: null };

  function syncAbLoopUI() {
    const bA = document.getElementById('ldBtnLoopA');
    const bB = document.getElementById('ldBtnLoopB');
    const bOn = document.getElementById('ldBtnLoopToggle');
    const bClr = document.getElementById('ldBtnLoopClr');
    if (bA) bA.textContent = abLoop.a !== null ? `A ${abLoop.a.toFixed(1)}s` : 'Đặt A';
    if (bB) bB.textContent = abLoop.b !== null ? `B ${abLoop.b.toFixed(1)}s` : 'Đặt B';
    if (bOn) {
      bOn.classList.toggle('!bg-emerald-500', abLoop.enabled);
      bOn.classList.toggle('!text-zinc-950', abLoop.enabled);
      bOn.classList.toggle('!border-emerald-400', abLoop.enabled);
    }
    if (bClr) bClr.classList.toggle('hidden', abLoop.a === null && abLoop.b === null);
  }

  function startAbLoopWatcher() {
    if (abLoop.raf) return;
    const tick = () => {
      if (abLoop.enabled && abLoop.a !== null && abLoop.b !== null && abLoop.b > abLoop.a + 0.15) {
        if (L.state && L.state.isPlaying && !L.state.isExporting) {
          if (L.state.currentTime >= abLoop.b - 0.03) {
            L.state.currentTime = abLoop.a;
            if (L.startAudioPlayback) L.startAudioPlayback(abLoop.a, abLoop.b);
            if (L.syncTimelineUI) L.syncTimelineUI(true);
            if (L.requestRender) L.requestRender();
          }
        }
      }
      abLoop.raf = requestAnimationFrame(tick);
    };
    abLoop.raf = requestAnimationFrame(tick);
  }

  function mountAbLoopAndFitControls() {
    const ganttBtn = document.getElementById('ldBtnOpenGantt');
    if (ganttBtn && ganttBtn.parentElement && !document.getElementById('ldAbLoopGroup')) {
      const grp = document.createElement('div');
      grp.id = 'ldAbLoopGroup';
      grp.className = 'inline-flex items-center gap-1';
      grp.innerHTML = `
        <button id="ldBtnLoopA" title="Đặt điểm bắt đầu lặp A tại vị trí kim phát hiện tại" class="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-zinc-200">Đặt A</button>
        <button id="ldBtnLoopB" title="Đặt điểm kết thúc lặp B tại vị trí kim phát hiện tại" class="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-zinc-200">Đặt B</button>
        <button id="ldBtnLoopToggle" title="Bật/tắt phát lặp đoạn A–B" class="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1">${L.ico ? L.ico('repeat', 'ic-sm') : '🔁'}<span class="hidden md:inline">Lặp A-B</span></button>
        <button id="ldBtnLoopClr" title="Xóa đoạn lặp A–B" class="hidden px-1.5 py-1.5 rounded-lg bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-bold">✕</button>
      `;
      ganttBtn.insertAdjacentElement('afterend', grp);

      document.getElementById('ldBtnLoopA').onclick = () => {
        abLoop.a = +(L.state.currentTime || 0).toFixed(1);
        if (abLoop.b !== null && abLoop.b <= abLoop.a + 0.2) abLoop.b = null;
        syncAbLoopUI();
        L.showToast && L.showToast(`Đã đặt điểm lặp A = ${abLoop.a.toFixed(1)}s`);
      };
      document.getElementById('ldBtnLoopB').onclick = () => {
        const cur = +(L.state.currentTime || 0).toFixed(1);
        if (abLoop.a === null) abLoop.a = Math.max(0, +(cur - 3).toFixed(1));
        if (cur <= abLoop.a + 0.2) {
          L.showToast && L.showToast('Điểm B phải lớn hơn điểm A ít nhất 0.2s');
          return;
        }
        abLoop.b = cur;
        abLoop.enabled = true;
        startAbLoopWatcher();
        syncAbLoopUI();
        L.showToast && L.showToast(`Đang bật lặp đoạn ${abLoop.a.toFixed(1)}s → ${abLoop.b.toFixed(1)}s`);
      };
      document.getElementById('ldBtnLoopToggle').onclick = () => {
        if (abLoop.a === null || abLoop.b === null) {
          // Mặc định lặp 4 giây quanh vị trí kim phát hiện tại
          const cur = +(L.state.currentTime || 0).toFixed(1);
          const total = L.getTotalDuration ? L.getTotalDuration() : cur + 4;
          abLoop.a = cur;
          abLoop.b = +Math.min(total, cur + 4).toFixed(1);
        }
        abLoop.enabled = !abLoop.enabled;
        if (abLoop.enabled) startAbLoopWatcher();
        syncAbLoopUI();
        L.showToast && L.showToast(abLoop.enabled ? `Bật lặp ${abLoop.a.toFixed(1)}s → ${abLoop.b.toFixed(1)}s` : 'Đã tắt lặp A–B');
      };
      document.getElementById('ldBtnLoopClr').onclick = () => {
        abLoop.a = null; abLoop.b = null; abLoop.enabled = false;
        syncAbLoopUI();
      };
    }

    // Thêm nút "Khớp Voice/SRT" ngay trên thanh tiêu đề của Gantt Timeline
    const ganttHead = document.querySelector('#ldGanttDock .ld-gantt-head');
    if (ganttHead && !document.getElementById('ldBtnFitSceneAudio')) {
      const btnFit = document.createElement('button');
      btnFit.id = 'ldBtnFitSceneAudio';
      btnFit.title = 'Tự động chỉnh thời lượng cảnh hiện tại khớp với độ dài Giọng đọc / phụ đề .SRT';
      btnFit.className = 'px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/45 text-[10px] font-bold text-emerald-300';
      btnFit.textContent = '⏱ Khớp cảnh theo Voice/SRT';
      btnFit.onclick = () => L.autoFitSceneDuration(false);
      const closeBtn = document.getElementById('ldBtnCloseGantt');
      if (closeBtn) ganttHead.insertBefore(btnFit, closeBtn);
      else ganttHead.appendChild(btnFit);
    }
  }

  function wrapRenderFrameForSolo() {
    if (typeof L.renderFrame !== 'function' || L.renderFrame._soloWrapped) return;
    const orig = L.renderFrame;
    L.renderFrame = function (...args) {
      const st = L.state;
      const shouldSolo = !!(st && st.soloLayerMode && !st.isPlaying && !st.isExporting && st.selectedType && st.selectedType !== 'scene' && st.selectedId);
      if (!shouldSolo) return orig.apply(this, args);

      const sc = L.getActiveScene && L.getActiveScene();
      if (!sc) return orig.apply(this, args);

      const restored = [];
      const hideOther = (arr, itemType) => {
        if (!Array.isArray(arr)) return;
        for (const it of arr) {
          if (!it) continue;
          const isTarget = (itemType === st.selectedType && it.id === st.selectedId);
          if (!isTarget && !it.hidden) {
            restored.push(it);
            it.hidden = true;
          }
        }
      };
      Object.entries(LAYER_ARR_MAP).forEach(([t, meta]) => hideOther(sc[meta.key], t));
      if (sc.headline && st.selectedType !== 'headline' && !sc.headline.hidden) {
        restored.push(sc.headline);
        sc.headline.hidden = true;
      }

      try {
        return orig.apply(this, args);
      } finally {
        for (const it of restored) it.hidden = false;
      }
    };
    L.renderFrame._soloWrapped = true;
  }

  // =========================================================================
  // 4. MULTI-TRACK GANTT MINI TIMELINE (KÉO TRỰC TIẾP THỜI GIAN BẮT ĐẦU/KẾT THÚC)
  // =========================================================================
  function collectSceneTracks(sc) {
    const tracks = [];
    const dur = Math.max(1, Number(sc.duration) || 5);
    Object.entries(LAYER_ARR_MAP).forEach(([type, meta]) => {
      const arr = sc[meta.key];
      if (!Array.isArray(arr)) return;
      arr.forEach((it, idx) => {
        if (!it) return;
        const label = it.title || it.label || it.name || (it.text ? String(it.text).slice(0, 18) : `${meta.name} #${idx + 1}`);
        tracks.push({
          type, item: it, label, col: meta.col,
          start: L.clamp(Number(it.startTime ?? 0), 0, dur),
          end: L.clamp(typeof it.exitTime === 'number' ? it.exitTime : dur, 0.2, dur)
        });
      });
    });
    return tracks;
  }

  function renderGanttTimeline() {
    const dock = document.getElementById('ldGanttDock');
    if (!dock || !dock.classList.contains('open')) return;
    const sc = L.getActiveScene && L.getActiveScene();
    if (!sc) return;

    const dur = Math.max(1, Number(sc.duration) || 5);
    const tracks = collectSceneTracks(sc);
    const body = dock.querySelector('.ld-gantt-body');
    const info = dock.querySelector('#ldGanttInfo');
    if (info) info.textContent = `${tracks.length} lớp • Tổng ${dur.toFixed(1)}s`;

    if (!tracks.length) {
      body.innerHTML = `<div class="text-[11px] text-zinc-500 text-center py-3">Chưa có đối tượng nào trong cảnh này</div>`;
      return;
    }

    const selType = L.state.selectedType;
    const selId = L.state.selectedId;
    body.innerHTML = tracks.map((tr, idx) => {
      const sPct = (tr.start / dur) * 100;
      const wPct = Math.max(3, ((Math.max(tr.start + 0.15, tr.end) - tr.start) / dur) * 100);
      const isSel = tr.type === selType && tr.item.id === selId;
      return `
        <div class="ld-gantt-row" data-tidx="${idx}">
          <div class="ld-gantt-lbl ${isSel ? 'sel' : ''}" title="${L.escapeHtml ? L.escapeHtml(tr.label) : tr.label}">${L.escapeHtml ? L.escapeHtml(tr.label) : tr.label}</div>
          <div class="ld-gantt-lane">
            <div class="ld-gantt-bar ${isSel ? 'sel' : ''}" style="left:${sPct.toFixed(2)}%;width:${wPct.toFixed(2)}%;background:${tr.col};">
              <div class="ld-gantt-hdl l" data-edge="l"></div>
              <span>${tr.start.toFixed(1)}s–${tr.end.toFixed(1)}s</span>
              <div class="ld-gantt-hdl r" data-edge="r"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    body.querySelectorAll('.ld-gantt-row').forEach((row) => {
      const tr = tracks[parseInt(row.dataset.tidx, 10)];
      const lbl = row.querySelector('.ld-gantt-lbl');
      const lane = row.querySelector('.ld-gantt-lane');
      const bar = row.querySelector('.ld-gantt-bar');

      lbl.onclick = () => {
        L.selectElement && L.selectElement(tr.type, tr.item.id);
        renderGanttTimeline();
      };

      bar.onpointerdown = (e) => {
        e.preventDefault();
        const edge = e.target.dataset.edge || 'move';
        const rect = lane.getBoundingClientRect();
        const startX = e.clientX;
        const initS = tr.start;
        const initE = tr.end;
        const span = Math.max(0.25, initE - initS);

        const onMove = (ev) => {
          const dt = ((ev.clientX - startX) / Math.max(1, rect.width)) * dur;
          if (edge === 'l') {
            const ns = L.clamp(initS + dt, 0, initE - 0.2);
            tr.item.startTime = Number(ns.toFixed(1));
          } else if (edge === 'r') {
            const ne = L.clamp(initE + dt, initS + 0.2, dur);
            tr.item.exitTime = Number(ne.toFixed(1));
            if (!tr.item.exitEffect || tr.item.exitEffect === 'none') tr.item.exitEffect = 'fade';
          } else {
            const ns = L.clamp(initS + dt, 0, Math.max(0, dur - span));
            tr.item.startTime = Number(ns.toFixed(1));
            tr.item.exitTime = Number(Math.min(dur, ns + span).toFixed(1));
          }
          const s = tr.item.startTime ?? 0;
          const en = typeof tr.item.exitTime === 'number' ? tr.item.exitTime : dur;
          bar.style.left = `${(s / dur) * 100}%`;
          bar.style.width = `${Math.max(3, ((en - s) / dur) * 100)}%`;
          const sp = bar.querySelector('span');
          if (sp) sp.textContent = `${s.toFixed(1)}s–${en.toFixed(1)}s`;
          L.requestRender && L.requestRender();
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          L.commitHistory && L.commitHistory();
          L.renderInspector && L.renderInspector();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      };
    });
  }

  function mountGanttTimeline() {
    if (document.getElementById('ldGanttDock')) return;
    const playBtn = document.getElementById('btnPlay')
      || Array.from(document.querySelectorAll('button')).find((b) => /play_arrow|phát/i.test(b.textContent || ''));
    if (!playBtn) return;

    // Thêm nút mở "Timeline" gọn ngay trên thanh Phát
    const barRow = playBtn.parentElement;
    if (barRow && !document.getElementById('ldBtnOpenGantt')) {
      const btn = document.createElement('button');
      btn.id = 'ldBtnOpenGantt';
      btn.title = 'Mở Timeline nhiều tầng (kéo chỉnh thời gian từng đối tượng)';
      btn.className = 'px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-amber-300 inline-flex items-center gap-1';
      btn.innerHTML = `${L.ico ? L.ico('view_timeline', 'ic-sm') : '▤'}<span class="hidden sm:inline">Timeline</span>`;
      btn.onclick = () => {
        const dock = document.getElementById('ldGanttDock');
        if (!dock) return;
        dock.classList.toggle('open');
        btn.classList.toggle('!bg-amber-500', dock.classList.contains('open'));
        btn.classList.toggle('!text-zinc-950', dock.classList.contains('open'));
        renderGanttTimeline();
        window.dispatchEvent(new Event('resize'));
      };
      barRow.appendChild(btn);
    }

    const dock = document.createElement('div');
    dock.id = 'ldGanttDock';
    dock.innerHTML = `
      <div class="ld-gantt-head">
        <span class="font-bold text-amber-300 flex items-center gap-1.5">${L.ico ? L.ico('view_timeline', 'ic-sm') : '▤'} Multi-track Timeline <small id="ldGanttInfo" class="text-zinc-400 font-normal"></small></span>
        <button id="ldBtnCloseGantt" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300">Đóng</button>
      </div>
      <div class="ld-gantt-body"></div>
    `;

    let timelineWrap = playBtn.closest('div');
    while (timelineWrap && timelineWrap.parentElement && timelineWrap.parentElement !== document.body) {
      if (timelineWrap.querySelector('input[type="range"]')) break;
      timelineWrap = timelineWrap.parentElement;
    }
    if (timelineWrap && timelineWrap.parentElement) {
      timelineWrap.parentElement.insertBefore(dock, timelineWrap);
    } else {
      document.body.appendChild(dock);
    }

    document.getElementById('ldBtnCloseGantt').onclick = () => {
      dock.classList.remove('open');
      const b = document.getElementById('ldBtnOpenGantt');
      if (b) b.classList.remove('!bg-amber-500', '!text-zinc-950');
      window.dispatchEvent(new Event('resize'));
    };
  }

  // =========================================================================
  // KHỞI TẠO & GẮN VÒNG ĐỜI TỰ ĐỘNG
  // =========================================================================
  function hookAll() {
    injectUpgradeStyles();
    wrapRenderFrameForSolo();
    mountGanttTimeline();
    mountAbLoopAndFitControls();

    if (typeof L.renderInspector === 'function' && !L.renderInspector._proUpgradesWrapped) {
      const orig = L.renderInspector;
      L.renderInspector = function (...args) {
        const res = orig.apply(this, args);
        const body = document.getElementById('inspectorBody');
        if (body) {
          L.refreshMissingAssetUI();
          enhanceToolsCategoryFilter(body);
          injectLayerControls(body);
          injectMultiSelectToolbar(body);
          injectConnectionLabelsPanel(body);
          injectDocumentScrollPanel(body);
        }
        renderGanttTimeline();
        return res;
      };
      L.renderInspector._proUpgradesWrapped = true;
    }

    if (typeof L.renderMiniTimeline === 'function' && !L.renderMiniTimeline._ganttHooked) {
      const orig = L.renderMiniTimeline;
      L.renderMiniTimeline = function (...args) {
        const res = orig.apply(this, args);
        renderGanttTimeline();
        return res;
      };
      L.renderMiniTimeline._ganttHooked = true;
    }

    mountMultiSelectEngine();
    mountFullscreenPreview();
    mountProQuickBar();

    const body = document.getElementById('inspectorBody');
    if (body) {
      L.refreshMissingAssetUI();
      enhanceToolsCategoryFilter(body);
      injectLayerControls(body);
      injectMultiSelectToolbar(body);
      injectConnectionLabelsPanel(body);
      injectDocumentScrollPanel(body);
    }
  }

  // =========================================================================
  // 8. NHÃN CHỮ TRÊN ĐƯỜNG CHỈ ĐỎ (INSPECTOR)
  // =========================================================================
  function injectConnectionLabelsPanel(body) {
    if (!body || body.querySelector('#ldConnLabelsBox')) return;
    const sc = L.getActiveScene && L.getActiveScene();
    if (!sc || !Array.isArray(sc.connections) || !sc.connections.length) return;
    // Chỉ hiển thị khi đang ở tab Đường (có mục "Đường Nối Điểm") hoặc đang chọn Điểm ghim
    const hasConnSection = /đường nối điểm/i.test(body.textContent || '') || L.state.selectedType === 'node';
    if (!hasConnSection) return;

    const nodeMap = new Map((sc.nodes || []).map((n) => [n.id, n]));
    const box = document.createElement('div');
    box.id = 'ldConnLabelsBox';
    box.className = 'mt-2.5 p-2.5 rounded-xl bg-zinc-950/85 border border-rose-500/35 space-y-2';
    box.innerHTML = `
      <div class="text-[11px] font-bold text-rose-300 flex items-center gap-1.5">
        ${L.ico ? L.ico('label', 'ic-sm') : '🏷'} Nhãn chữ trên Đường chỉ đỏ
      </div>
      <div class="space-y-1.5">
        ${sc.connections.map((conn, idx) => {
          const nA = nodeMap.get(conn.from);
          const nB = nodeMap.get(conn.to);
          const pairName = `${(nA && nA.label) || 'A'} → ${(nB && nB.label) || 'B'}`;
          return `
            <div class="p-1.5 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-1">
              <div class="flex items-center justify-between text-[10px] text-zinc-400">
                <span class="font-semibold text-zinc-200 truncate">${L.escapeHtml ? L.escapeHtml(pairName) : pairName}</span>
                <div class="flex items-center gap-1 shrink-0">
                  <button data-cbg="${idx}" title="Đổi nền nhãn Tối / Sáng" class="ld-cbg-btn px-1.5 py-0.5 rounded border text-[9px] font-bold ${conn.labelBg === 'light' ? 'bg-zinc-100 text-zinc-900 border-zinc-300' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">${conn.labelBg === 'light' ? 'Sáng' : 'Tối'}</button>
                  <input data-csz="${idx}" type="number" min="10" max="26" value="${conn.labelSize || 13}" title="Cỡ chữ nhãn" class="ld-csz-inp w-11 px-1 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[10px] text-white text-center" />
                </div>
              </div>
              <input data-clbl="${idx}" type="text" value="${L.escapeHtml ? L.escapeHtml(conn.label || '') : (conn.label || '')}" placeholder="Nhập nhãn giữa dây (vd: Tài trợ 50M$, Đối tác 2024)..."
                class="ld-clbl-inp w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-white" />
            </div>
          `;
        }).join('')}
      </div>
    `;
    body.appendChild(box);

    box.querySelectorAll('.ld-clbl-inp').forEach((el) => {
      el.oninput = (e) => { sc.connections[+el.dataset.clbl].label = e.target.value; L.requestRender && L.requestRender(); };
      el.onchange = () => L.commitHistory && L.commitHistory();
    });
    box.querySelectorAll('.ld-csz-inp').forEach((el) => {
      el.oninput = (e) => { sc.connections[+el.dataset.csz].labelSize = L.clamp(parseInt(e.target.value, 10) || 13, 10, 26); L.requestRender && L.requestRender(); };
      el.onchange = () => L.commitHistory && L.commitHistory();
    });
    box.querySelectorAll('.ld-cbg-btn').forEach((btn) => {
      btn.onclick = () => {
        const c = sc.connections[+btn.dataset.cbg];
        c.labelBg = c.labelBg === 'light' ? 'dark' : 'light';
        L.commitHistory && L.commitHistory();
        L.renderInspector && L.renderInspector();
        L.requestRender && L.requestRender();
      };
    });
  }

  // =========================================================================
  // 9. CUỘN TÀI LIỆU & QUÉT DÒNG (DOCUMENT SCROLL INSPECTOR)
  // =========================================================================
  function injectDocumentScrollPanel(body) {
    if (!body || !L.state || L.state.selectedType !== 'image' || body.querySelector('#ldDocScrollBox')) return;
    const im = L.getSelectedObject && L.getSelectedObject();
    if (!im) return;

    const ds = im.docScroll || {};
    const on = !!ds.enabled;
    const box = document.createElement('div');
    box.id = 'ldDocScrollBox';
    box.className = 'mt-2.5 p-2.5 rounded-xl bg-zinc-950/85 border border-amber-500/40 space-y-2';
    box.innerHTML = `
      <div class="flex items-center justify-between">
        <label class="flex items-center gap-1.5 text-xs font-bold text-amber-300 cursor-pointer">
          <input id="chkDocScroll" type="checkbox" ${on ? 'checked' : ''} class="accent-amber-400" />
          <span>Cuộn Tài Liệu &amp; Quét Dòng</span>
        </label>
        <span class="text-[9px] text-zinc-400">Trang báo / Văn bản dài</span>
      </div>
      ${on ? `
        <div class="space-y-2 text-[11px]">
          <div class="grid grid-cols-2 gap-2">
            <label class="block">
              <span class="text-zinc-400">Cao khung nhìn: <b id="lblDsVH" class="text-white">${Math.round(ds.viewH || 340)}px</b></span>
              <input id="rngDsVH" type="range" min="120" max="620" step="10" value="${Math.round(ds.viewH || 340)}" class="w-full accent-amber-400" />
            </label>
            <label class="block">
              <span class="text-zinc-400">Trễ bắt đầu: <b id="lblDsDel" class="text-white">${Number(ds.delay ?? 0.4).toFixed(1)}s</b></span>
              <input id="rngDsDel" type="range" min="0" max="5" step="0.1" value="${Number(ds.delay ?? 0.4)}" class="w-full accent-amber-400" />
            </label>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <label class="block">
              <span class="text-zinc-400">Điểm đầu: <b id="lblDsSY" class="text-white">${Math.round(ds.startY ?? 0)}%</b></span>
              <input id="rngDsSY" type="range" min="0" max="100" step="2" value="${Math.round(ds.startY ?? 0)}" class="w-full accent-sky-400" />
            </label>
            <label class="block">
              <span class="text-zinc-400">Điểm cuối: <b id="lblDsEY" class="text-white">${Math.round(ds.endY ?? 100)}%</b></span>
              <input id="rngDsEY" type="range" min="0" max="100" step="2" value="${Math.round(ds.endY ?? 100)}" class="w-full accent-sky-400" />
            </label>
          </div>
          <label class="block">
            <span class="text-zinc-400">Xem trước vị trí cuộn: <b id="lblDsPrev" class="text-amber-300">${Math.round(ds.previewPos ?? ds.startY ?? 0)}%</b></span>
            <input id="rngDsPrev" type="range" min="0" max="100" step="1" value="${Math.round(ds.previewPos ?? ds.startY ?? 0)}" class="w-full accent-emerald-400" />
          </label>
          <div class="pt-1.5 border-t border-zinc-800 space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="flex items-center gap-1.5 text-yellow-300 font-bold cursor-pointer">
                <input id="chkDsHl" type="checkbox" ${ds.hlEnabled ? 'checked' : ''} class="accent-yellow-400" />
                <span>Vệt bút nhớ tự quét dòng</span>
              </label>
              ${ds.hlEnabled ? `<input id="inpDsHlCol" type="color" value="${ds.hlColor || '#facc15'}" title="Màu bút nhớ" class="w-6 h-5 rounded bg-transparent cursor-pointer" />` : ''}
            </div>
            ${ds.hlEnabled ? `
              <div class="grid grid-cols-2 gap-2">
                <label class="block">
                  <span class="text-zinc-400">Vị trí dòng: <b id="lblDsHlPos" class="text-white">${Math.round(ds.hlPos ?? 50)}%</b></span>
                  <input id="rngDsHlPos" type="range" min="5" max="95" step="1" value="${Math.round(ds.hlPos ?? 50)}" class="w-full accent-yellow-400" />
                </label>
                <label class="block">
                  <span class="text-zinc-400">Độ dày nét: <b id="lblDsHlH" class="text-white">${Math.round(ds.hlHeight ?? 32)}px</b></span>
                  <input id="rngDsHlH" type="range" min="12" max="90" step="2" value="${Math.round(ds.hlHeight ?? 32)}" class="w-full accent-yellow-400" />
                </label>
              </div>
              <label class="block">
                <span class="text-zinc-400">Quét lúc cuộn đạt: <b id="lblDsHlAt" class="text-white">${Math.round((ds.hlAt ?? 0.5) * 100)}%</b></span>
                <input id="rngDsHlAt" type="range" min="0" max="90" step="5" value="${Math.round((ds.hlAt ?? 0.5) * 100)}" class="w-full accent-yellow-400" />
              </label>
            ` : ''}
          </div>
        </div>
      ` : ''}
    `;
    body.appendChild(box);

    const ensureDs = () => {
      im.docScroll = im.docScroll || { enabled: false, viewH: 340, startY: 0, endY: 100, delay: 0.4, previewPos: 0, hlEnabled: true, hlPos: 50, hlHeight: 32, hlColor: '#facc15', hlAt: 0.5, hlDur: 0.7 };
      return im.docScroll;
    };
    document.getElementById('chkDocScroll').onchange = (e) => {
      ensureDs().enabled = e.target.checked;
      L.commitHistory && L.commitHistory();
      L.renderInspector && L.renderInspector();
      L.requestRender && L.requestRender();
    };
    const bindDsRange = (id, lblId, key, fmt, parseFn = parseFloat) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.oninput = (e) => {
        const val = parseFn(e.target.value);
        ensureDs()[key] = val;
        const lb = document.getElementById(lblId);
        if (lb) lb.textContent = fmt(val);
        L.requestRender && L.requestRender();
      };
      el.onchange = () => L.commitHistory && L.commitHistory();
    };
    bindDsRange('rngDsVH', 'lblDsVH', 'viewH', (v) => `${Math.round(v)}px`, (v) => parseInt(v, 10));
    bindDsRange('rngDsDel', 'lblDsDel', 'delay', (v) => `${v.toFixed(1)}s`);
    bindDsRange('rngDsSY', 'lblDsSY', 'startY', (v) => `${Math.round(v)}%`, (v) => parseInt(v, 10));
    bindDsRange('rngDsEY', 'lblDsEY', 'endY', (v) => `${Math.round(v)}%`, (v) => parseInt(v, 10));
    bindDsRange('rngDsPrev', 'lblDsPrev', 'previewPos', (v) => `${Math.round(v)}%`, (v) => parseInt(v, 10));
    bindDsRange('rngDsHlPos', 'lblDsHlPos', 'hlPos', (v) => `${Math.round(v)}%`, (v) => parseInt(v, 10));
    bindDsRange('rngDsHlH', 'lblDsHlH', 'hlHeight', (v) => `${Math.round(v)}px`, (v) => parseInt(v, 10));
    bindDsRange('rngDsHlAt', 'lblDsHlAt', 'hlAt', (v) => `${Math.round(v * 100)}%`, (v) => parseInt(v, 10) / 100);

    const chkHl = document.getElementById('chkDsHl');
    if (chkHl) chkHl.onchange = (e) => { ensureDs().hlEnabled = e.target.checked; L.commitHistory && L.commitHistory(); L.renderInspector && L.renderInspector(); L.requestRender && L.requestRender(); };
    const inpCol = document.getElementById('inpDsHlCol');
    if (inpCol) {
      inpCol.oninput = (e) => { ensureDs().hlColor = e.target.value; L.requestRender && L.requestRender(); };
      inpCol.onchange = () => L.commitHistory && L.commitHistory();
    }
  }

  // =========================================================================
  // 10. CHỌN NHIỀU ĐỐI TƯỢNG CÙNG LÚC (MULTI-SELECT: SHIFT+CLICK & SHIFT+KÉO)
  // =========================================================================
  L.getObjectByRef = (sc, type, id) => {
    if (!sc || !type) return null;
    if (type === 'headline') return sc.headline || null;
    const meta = LAYER_ARR_MAP[type];
    if (!meta || !Array.isArray(sc[meta.key])) return null;
    return sc[meta.key].find((it) => it && it.id === id) || null;
  };

  function getSelectableRefsInScene(sc) {
    const out = [];
    if (!sc) return out;
    Object.entries(LAYER_ARR_MAP).forEach(([type, meta]) => {
      if (type === 'callout' || type === 'route') return;
      const arr = sc[meta.key];
      if (!Array.isArray(arr)) return;
      arr.forEach((it) => {
        if (it && !it.hidden && !it.locked && typeof it.x === 'number' && typeof it.y === 'number') {
          out.push({ type, id: it.id, obj: it });
        }
      });
    });
    return out;
  }

  function injectMultiSelectToolbar(body) {
    if (!body || !L.state) return;
    const old = document.getElementById('ldMultiSelectBar');
    if (old) old.remove();
    const list = Array.isArray(L.state.multiSelected) ? L.state.multiSelected : [];
    if (list.length < 2) return;

    const bar = document.createElement('div');
    bar.id = 'ldMultiSelectBar';
    bar.className = 'mb-2.5 p-2 rounded-xl bg-sky-500/12 border border-sky-400/50 space-y-1.5 text-[11px]';
    bar.innerHTML = `
      <div class="flex items-center justify-between">
        <span class="font-bold text-sky-300 flex items-center gap-1">${L.ico ? L.ico('select_all', 'ic-sm') : '▣'} Đang chọn nhóm (${list.length} lớp)</span>
        <button id="ldBtnClearMulti" class="text-[10px] text-red-300 hover:underline font-bold">Bỏ nhóm (Esc)</button>
      </div>
      <div class="grid grid-cols-6 gap-1">
        <button data-maln="left" title="Căn thẳng lề trái cả cụm" class="ld-maln py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200">Trái</button>
        <button data-maln="cx" title="Căn thẳng giữa ngang" class="ld-maln py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200">Giữa X</button>
        <button data-maln="right" title="Căn thẳng lề phải cả cụm" class="ld-maln py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200">Phải</button>
        <button data-maln="top" title="Căn thẳng mép trên" class="ld-maln py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200">Trên</button>
        <button data-maln="cy" title="Căn thẳng giữa dọc" class="ld-maln py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200">Giữa Y</button>
        <button data-maln="bottom" title="Căn thẳng mép dưới" class="ld-maln py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200">Dưới</button>
      </div>
      <div class="flex items-center justify-between gap-1 pt-0.5">
        <span class="text-[10px] text-zinc-400">Dời mốc hiện:</span>
        <div class="flex gap-1">
          <button data-mdt="-0.5" class="ld-mdt px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-amber-300">-0.5s</button>
          <button data-mdt="-0.1" class="ld-mdt px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-amber-300">-0.1s</button>
          <button data-mdt="0.1" class="ld-mdt px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-emerald-300">+0.1s</button>
          <button data-mdt="0.5" class="ld-mdt px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-emerald-300">+0.5s</button>
        </div>
      </div>
    `;
    body.insertBefore(bar, body.firstChild);

    document.getElementById('ldBtnClearMulti').onclick = () => {
      L.state.multiSelected = [];
      L.renderInspector && L.renderInspector();
      L.requestRender && L.requestRender();
    };

    const getGroupObjs = () => {
      const sc = L.getActiveScene && L.getActiveScene();
      return list.map((r) => ({ ref: r, obj: L.getObjectByRef(sc, r.type, r.id) })).filter((x) => x.obj && !x.obj.locked);
    };

    bar.querySelectorAll('.ld-maln').forEach((b) => {
      b.onclick = () => {
        const items = getGroupObjs();
        if (items.length < 2) return;
        const boxes = items.map((it) => ({ ...it, box: (L.getElementBox && L.getElementBox(it.ref.type, it.obj)) || { x: it.obj.x, y: it.obj.y, w: 0, h: 0 } }));
        const act = b.dataset.maln;
        if (act === 'left') {
          const minL = Math.min(...boxes.map((x) => x.box.x - x.box.w / 2));
          boxes.forEach((x) => { x.obj.x = Math.round(minL + x.box.w / 2); });
        } else if (act === 'right') {
          const maxR = Math.max(...boxes.map((x) => x.box.x + x.box.w / 2));
          boxes.forEach((x) => { x.obj.x = Math.round(maxR - x.box.w / 2); });
        } else if (act === 'cx') {
          const avgX = Math.round(boxes.reduce((s, x) => s + x.obj.x, 0) / boxes.length);
          boxes.forEach((x) => { x.obj.x = avgX; });
        } else if (act === 'top') {
          const minT = Math.min(...boxes.map((x) => x.box.y - x.box.h / 2));
          boxes.forEach((x) => { x.obj.y = Math.round(minT + x.box.h / 2); });
        } else if (act === 'bottom') {
          const maxB = Math.max(...boxes.map((x) => x.box.y + x.box.h / 2));
          boxes.forEach((x) => { x.obj.y = Math.round(maxB - x.box.h / 2); });
        } else if (act === 'cy') {
          const avgY = Math.round(boxes.reduce((s, x) => s + x.obj.y, 0) / boxes.length);
          boxes.forEach((x) => { x.obj.y = avgY; });
        }
        L.commitHistory && L.commitHistory();
        L.requestRender && L.requestRender();
      };
    });

    bar.querySelectorAll('.ld-mdt').forEach((b) => {
      b.onclick = () => {
        const dt = parseFloat(b.dataset.mdt);
        const sc = L.getActiveScene && L.getActiveScene();
        const dur = Math.max(1, Number(sc && sc.duration) || 5);
        const items = getGroupObjs();
        items.forEach(({ obj }) => {
          obj.startTime = +L.clamp((Number(obj.startTime) || 0) + dt, 0, Math.max(0, dur - 0.1)).toFixed(1);
          if (typeof obj.exitTime === 'number' && obj.exitEffect && obj.exitEffect !== 'none') {
            obj.exitTime = +L.clamp(obj.exitTime + dt, obj.startTime + 0.2, dur).toFixed(1);
          }
        });
        L.commitHistory && L.commitHistory();
        L.renderInspector && L.renderInspector();
        L.renderMiniTimeline && L.renderMiniTimeline();
        L.requestRender && L.requestRender();
      };
    });
  }

  function mountMultiSelectEngine() {
    if (window._ldMultiSelectBound) return;
    window._ldMultiSelectBound = true;

    const cv = document.getElementById('stageCanvas') || document.querySelector('canvas');
    if (!cv) return;

    const toStage = (e) => {
      const r = cv.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / Math.max(1, r.width)) * (L.state.width || 1280),
        y: ((e.clientY - r.top) / Math.max(1, r.height)) * (L.state.height || 720)
      };
    };

    const hitTestTopItem = (sc, pt) => {
      const items = getSelectableRefsInScene(sc);
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        const b = L.getElementBox ? L.getElementBox(it.type, it.obj) : { x: it.obj.x, y: it.obj.y, w: 90, h: 60 };
        if (b && Math.abs(pt.x - b.x) <= b.w / 2 && Math.abs(pt.y - b.y) <= b.h / 2) return it;
      }
      return null;
    };

    let groupDrag = null;
    let marqueeDrag = null;

    cv.addEventListener('pointerdown', (e) => {
      if (L.state.isPlaying || L.state.isExporting) return;
      const sc = L.getActiveScene && L.getActiveScene();
      if (!sc) return;
      const pt = toStage(e);
      const hit = hitTestTopItem(sc, pt);
      const isMultiTrigger = !!(e.shiftKey || L.state.multiSelectMode);
      const ms = Array.isArray(L.state.multiSelected) ? L.state.multiSelected : [];

      // 1. Kéo 1 đối tượng đã thuộc nhóm Multi-select (>= 2 lớp) -> Kéo cả cụm (chạm nhanh không kéo khi đang bật Chọn nhóm sẽ bỏ chọn lớp đó)
      if (ms.length >= 2 && hit && ms.some((r) => r.type === hit.type && r.id === hit.id)) {
        e.stopImmediatePropagation();
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        const snapshots = ms.map((r) => {
          const obj = L.getObjectByRef(sc, r.type, r.id);
          return obj && !obj.locked ? { obj, ox: obj.x, oy: obj.y } : null;
        }).filter(Boolean);
        groupDrag = { startX: pt.x, startY: pt.y, snapshots, moved: false, toggleHit: isMultiTrigger ? hit : null };
        return;
      }

      // 2. Giữ Shift hoặc bật nút "Chọn nhóm" + Chạm đối tượng -> Thêm/Bớt vào nhóm
      if (isMultiTrigger && hit) {
        e.stopImmediatePropagation();
        e.preventDefault();
        L.state.multiSelected = ms;
        if (L.state.multiSelected.length === 0 && L.state.selectedId && L.state.selectedType && L.state.selectedType !== 'scene') {
          L.state.multiSelected.push({ type: L.state.selectedType, id: L.state.selectedId });
        }
        const exIdx = L.state.multiSelected.findIndex((r) => r.type === hit.type && r.id === hit.id);
        if (exIdx >= 0) L.state.multiSelected.splice(exIdx, 1);
        else L.state.multiSelected.push({ type: hit.type, id: hit.id });
        L.renderInspector && L.renderInspector();
        L.requestRender && L.requestRender();
        return;
      }

      // 3. Giữ Shift hoặc bật nút "Chọn nhóm" + Kéo vùng trống -> Vẽ khung Marquee chọn cả cụm
      if (isMultiTrigger && !hit) {
        e.stopImmediatePropagation();
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        marqueeDrag = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
        L._marqueeBox = marqueeDrag;
        L.requestRender && L.requestRender();
        return;
      }

      if (ms.length > 0 && !isMultiTrigger) {
        L.state.multiSelected = [];
      }
    }, true);

    window.addEventListener('pointermove', (e) => {
      if (marqueeDrag) {
        const pt = toStage(e);
        marqueeDrag.x2 = pt.x;
        marqueeDrag.y2 = pt.y;
        L.requestRender && L.requestRender();
      } else if (groupDrag) {
        const pt = toStage(e);
        const dx = pt.x - groupDrag.startX;
        const dy = pt.y - groupDrag.startY;
        if (Math.hypot(dx, dy) > 2) groupDrag.moved = true;
        if (groupDrag.moved) {
          groupDrag.snapshots.forEach((s) => {
            s.obj.x = Math.round(s.ox + dx);
            s.obj.y = Math.round(s.oy + dy);
          });
          L.requestRender && L.requestRender();
        }
      }
    }, true);

    window.addEventListener('pointerup', () => {
      if (marqueeDrag) {
        const sc = L.getActiveScene && L.getActiveScene();
        const x1 = Math.min(marqueeDrag.x1, marqueeDrag.x2);
        const x2 = Math.max(marqueeDrag.x1, marqueeDrag.x2);
        const y1 = Math.min(marqueeDrag.y1, marqueeDrag.y2);
        const y2 = Math.max(marqueeDrag.y1, marqueeDrag.y2);
        marqueeDrag = null;
        L._marqueeBox = null;
        if (sc && (x2 - x1 > 8 || y2 - y1 > 8)) {
          const picked = getSelectableRefsInScene(sc)
            .filter((it) => it.obj.x >= x1 && it.obj.x <= x2 && it.obj.y >= y1 && it.obj.y <= y2)
            .map((it) => ({ type: it.type, id: it.id }));
          L.state.multiSelected = picked;
          if (picked.length === 1 && L.selectElement) L.selectElement(picked[0].type, picked[0].id);
          else L.renderInspector && L.renderInspector();
          if (picked.length >= 2 && L.showToast) L.showToast(`Đã chọn nhóm ${picked.length} đối tượng`);
        }
        L.requestRender && L.requestRender();
      } else if (groupDrag) {
        const { moved, toggleHit } = groupDrag;
        groupDrag = null;
        if (moved) {
          L.commitHistory && L.commitHistory();
        } else if (toggleHit && Array.isArray(L.state.multiSelected)) {
          L.state.multiSelected = L.state.multiSelected.filter((r) => !(r.type === toggleHit.type && r.id === toggleHit.id));
          L.renderInspector && L.renderInspector();
          L.requestRender && L.requestRender();
        }
      }
    }, true);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && Array.isArray(L.state.multiSelected) && L.state.multiSelected.length) {
        L.state.multiSelected = [];
        L.renderInspector && L.renderInspector();
        L.requestRender && L.requestRender();
      }
    });
  }

  // =========================================================================
  // 11. XEM THỬ TOÀN MÀN HÌNH (FULLSCREEN PREVIEW - PHÍM TẮT F)
  // =========================================================================
  let fsState = { active: false, placeholder: null, origStyle: '', raf: null };

  function syncFullscreenHUD() {
    if (!fsState.active) return;
    const total = Math.max(0.1, L.getTotalDuration ? L.getTotalDuration() : 5);
    const cur = L.clamp(L.state.currentTime || 0, 0, total);
    const rng = document.getElementById('ldFsRange');
    const lbl = document.getElementById('ldFsTime');
    const btnP = document.getElementById('ldFsPlay');
    if (rng && document.activeElement !== rng) {
      rng.max = total.toFixed(2);
      rng.value = cur.toFixed(2);
    }
    if (lbl) lbl.textContent = `${cur.toFixed(1)}s / ${total.toFixed(1)}s`;
    if (btnP) {
      btnP.innerHTML = L.ico ? L.ico(L.state.isPlaying ? 'pause' : 'play_arrow', 'ic-md filled') : (L.state.isPlaying ? '⏸' : '▶');
    }
    fsState.raf = requestAnimationFrame(syncFullscreenHUD);
  }

  L.toggleFullscreenPreview = (forceState = null) => {
    const wantOpen = forceState !== null ? !!forceState : !fsState.active;
    const cv = document.getElementById('stageCanvas') || document.querySelector('canvas');
    if (!cv) return;

    if (wantOpen && !fsState.active) {
      fsState.active = true;
      let ov = document.getElementById('ldFullscreenOverlay');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'ldFullscreenOverlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#050507;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;';
        ov.innerHTML = `
          <div id="ldFsStageSlot" style="flex:1;width:100%;min-height:0;display:flex;align-items:center;justify-content:center;"></div>
          <div id="ldFsBar" style="width:min(760px,96vw);margin-top:10px;padding:8px 12px;border-radius:14px;background:rgba(24,24,27,0.88);border:1px solid rgba(113,113,122,0.45);display:flex;align-items:center;gap:10px;backdrop-filter:blur(8px);">
            <button id="ldFsPlay" title="Phát / Tạm dừng (Space)" style="width:36px;height:36px;border-radius:10px;background:#f59e0b;color:#09090b;display:flex;align-items:center;justify-content:center;font-weight:800;cursor:pointer;flex-shrink:0;"></button>
            <input id="ldFsRange" type="range" min="0" max="10" step="0.05" value="0" style="flex:1;accent-color:#f59e0b;" />
            <span id="ldFsTime" style="font-family:monospace;font-size:12px;color:#e4e4e7;min-width:94px;text-align:right;">0.0s / 0.0s</span>
            <button id="ldFsExit" title="Thoát toàn màn hình (F / Esc)" style="padding:6px 10px;border-radius:9px;background:#27272a;color:#fafafa;border:1px solid #52525b;font-size:11px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:4px;">${L.ico ? L.ico('fullscreen_exit', 'ic-sm') : '✕'} Thoát</button>
          </div>
        `;
        document.body.appendChild(ov);

        document.getElementById('ldFsPlay').onclick = () => {
          if (typeof L.togglePlayback === 'function') { L.togglePlayback(); return; }
          if (L.state && L.state.isPlaying && typeof L.stopPlayback === 'function') { L.stopPlayback(); return; }
          if (L.state && !L.state.isPlaying && typeof L.startPlayback === 'function') { L.startPlayback(); return; }
          const realPlay = document.getElementById('btnPlay')
            || Array.from(document.querySelectorAll('button')).find((b) =>
              b.id !== 'ldFsPlay' && !b.closest('#ldFullscreenOverlay') && /play_arrow|pause|phát/i.test(b.textContent || '')
            );
          if (realPlay) { realPlay.click(); return; }
          window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
        };
        document.getElementById('ldFsExit').onclick = () => L.toggleFullscreenPreview(false);
        const rng = document.getElementById('ldFsRange');
        rng.oninput = (e) => {
          if (L.state.isPlaying && L.stopPlayback) L.stopPlayback();
          L.state.currentTime = parseFloat(e.target.value) || 0;
          L.state.scrubPreview = true;
          L.syncTimelineUI && L.syncTimelineUI(true);
          L.requestRender && L.requestRender();
        };
      }

      fsState.placeholder = document.createComment('ld-fs-placeholder');
      fsState.origStyle = cv.getAttribute('style') || '';
      cv.parentNode.insertBefore(fsState.placeholder, cv);
      document.getElementById('ldFsStageSlot').appendChild(cv);
      cv.style.maxWidth = '100%';
      cv.style.maxHeight = '100%';
      cv.style.width = 'auto';
      cv.style.height = 'auto';
      cv.style.objectFit = 'contain';
      ov.style.display = 'flex';

      if (ov.requestFullscreen) {
        ov.requestFullscreen().catch(() => {});
      }
      L.requestRender && L.requestRender();
      syncFullscreenHUD();
    } else if (!wantOpen && fsState.active) {
      fsState.active = false;
      if (fsState.raf) { cancelAnimationFrame(fsState.raf); fsState.raf = null; }
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      const ov = document.getElementById('ldFullscreenOverlay');
      if (fsState.placeholder && fsState.placeholder.parentNode) {
        fsState.placeholder.parentNode.insertBefore(cv, fsState.placeholder);
        fsState.placeholder.remove();
      }
      if (fsState.origStyle) cv.setAttribute('style', fsState.origStyle);
      else cv.removeAttribute('style');
      if (ov) ov.style.display = 'none';
      window.dispatchEvent(new Event('resize'));
      L.requestRender && L.requestRender();
    }
  };

  function mountFullscreenPreview() {
    if (window._ldFsBound) return;
    window._ldFsBound = true;

    const loopGrp = document.getElementById('ldAbLoopGroup') || document.getElementById('ldBtnOpenGantt');
    if (loopGrp && loopGrp.parentElement && !document.getElementById('ldBtnFullscreen')) {
      const btn = document.createElement('button');
      btn.id = 'ldBtnFullscreen';
      btn.title = 'Xem thử toàn màn hình (Phím tắt F)';
      btn.className = 'px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-sky-300 inline-flex items-center gap-1';
      btn.innerHTML = `${L.ico ? L.ico('fullscreen', 'ic-sm') : '⛶'}<span class="hidden lg:inline">Toàn màn</span>`;
      btn.onclick = () => L.toggleFullscreenPreview();
      loopGrp.insertAdjacentElement('afterend', btn);

      // Nút bật/tắt chế độ Chọn nhiều đối tượng cho Mobile & Web (không cần giữ Shift)
      if (!document.getElementById('ldBtnMultiMode')) {
        const mBtn = document.createElement('button');
        mBtn.id = 'ldBtnMultiMode';
        mBtn.title = 'Bật/tắt chế độ Chọn nhiều đối tượng (chạm nhiều lớp hoặc kéo khung trên Mobile)';
        mBtn.className = 'px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-sky-300 inline-flex items-center gap-1';
        mBtn.innerHTML = `${L.ico ? L.ico('select_all', 'ic-sm') : '▣'}<span class="hidden lg:inline">Chọn nhóm</span>`;
        mBtn.onclick = () => {
          L.state.multiSelectMode = !L.state.multiSelectMode;
          const on = !!L.state.multiSelectMode;
          mBtn.classList.toggle('!bg-sky-500', on);
          mBtn.classList.toggle('!text-zinc-950', on);
          mBtn.classList.toggle('!border-sky-400', on);
          const cv = document.getElementById('stageCanvas') || document.querySelector('canvas');
          if (cv) cv.style.touchAction = on ? 'none' : '';
          if (!on) {
            L.state.multiSelected = [];
            L.renderInspector && L.renderInspector();
            L.requestRender && L.requestRender();
          }
          L.showToast && L.showToast(on ? 'Đã bật Chọn nhóm: chạm nhiều đối tượng hoặc kéo khung trên sân khấu' : 'Đã tắt chế độ Chọn nhóm');
        };
        btn.insertAdjacentElement('afterend', mBtn);
      }
    }

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && fsState.active) {
        L.toggleFullscreenPreview(false);
      }
    });

    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        L.toggleFullscreenPreview();
      } else if (e.key === 'Escape' && fsState.active) {
        L.toggleFullscreenPreview(false);
      }
    });
  }

  // =========================================================================
  // 12. THANH TIỆN ÍCH 1 HÀNG CHO MOBILE & WEB (CHỌN NHÓM • TOÀN MÀN • TIMELINE • LẶP A-B)
  // =========================================================================
  function mountProQuickBar() {
    // Dọn các nút lẻ nếu trước đó bị chèn vào thanh Phát chật hẹp
    ['ldBtnMultiMode', 'ldBtnFullscreen', 'ldBtnOpenGantt', 'ldAbLoopGroup'].forEach((id) => {
      const old = document.getElementById(id);
      if (old && !old.closest('#ldProQuickBar')) old.remove();
    });
    if (document.getElementById('ldProQuickBar')) return;

    const bar = document.createElement('div');
    bar.id = 'ldProQuickBar';
    bar.style.cssText = 'display:flex;align-items:center;gap:6px;padding:4px 8px;background:#111115;border-top:1px solid #27272a;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;flex-shrink:0;z-index:34;';
    bar.innerHTML = `
      <button id="ldBtnMultiMode" type="button" title="Bật/tắt Chọn nhiều đối tượng (chạm nhiều lớp hoặc kéo khung trên Mobile)"
        class="shrink-0 h-7 px-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-sky-300 inline-flex items-center gap-1">
        ${L.ico ? L.ico('select_all', 'ic-xs') : '▣'}<span>Chọn nhóm</span>
      </button>
      <button id="ldBtnFullscreen" type="button" title="Xem thử toàn màn hình (Phím F)"
        class="shrink-0 h-7 px-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-amber-300 inline-flex items-center gap-1">
        ${L.ico ? L.ico('fullscreen', 'ic-xs') : '⛶'}<span>Toàn màn</span>
      </button>
      <button id="ldBtnOpenGantt" type="button" title="Mở Timeline nhiều tầng"
        class="shrink-0 h-7 px-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-amber-300 inline-flex items-center gap-1">
        ${L.ico ? L.ico('view_timeline', 'ic-xs') : '▤'}<span>Timeline</span>
      </button>
      <span style="width:1px;height:16px;background:#3f3f46;flex-shrink:0;"></span>
      <button id="ldBtnLoopA" type="button" title="Đặt điểm bắt đầu lặp A"
        class="shrink-0 h-7 px-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200">Đặt A</button>
      <button id="ldBtnLoopB" type="button" title="Đặt điểm kết thúc lặp B"
        class="shrink-0 h-7 px-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200">Đặt B</button>
      <button id="ldBtnLoopToggle" type="button" title="Bật/tắt phát lặp đoạn A–B"
        class="shrink-0 h-7 px-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1">
        ${L.ico ? L.ico('repeat', 'ic-xs') : '🔁'}<span>Lặp A-B</span>
      </button>
      <button id="ldBtnLoopClr" type="button" title="Xóa đoạn lặp A–B"
        class="hidden shrink-0 h-7 px-2 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-bold">✕</button>
    `;

    // Neo chắc chắn phía trên thanh Phát thông qua nút Âm thanh (#btnToggleAudioDock)
    const anchor = document.getElementById('btnToggleAudioDock')
      || document.getElementById('btnPlay')
      || document.querySelector('input[type="range"]');
    let playbackWrap = anchor ? anchor.closest('div') : null;
    while (playbackWrap && playbackWrap.parentElement && playbackWrap.parentElement !== document.body) {
      if (playbackWrap.querySelector('input[type="range"]')) break;
      playbackWrap = playbackWrap.parentElement;
    }
    if (playbackWrap && playbackWrap.parentElement) {
      playbackWrap.parentElement.insertBefore(bar, playbackWrap);
    } else {
      document.body.appendChild(bar);
    }

    // 1. Nút Chọn nhóm (Multi-select)
    const mBtn = document.getElementById('ldBtnMultiMode');
    mBtn.onclick = () => {
      L.state.multiSelectMode = !L.state.multiSelectMode;
      const on = !!L.state.multiSelectMode;
      mBtn.classList.toggle('!bg-sky-500', on);
      mBtn.classList.toggle('!text-zinc-950', on);
      mBtn.classList.toggle('!border-sky-400', on);
      const cv = document.getElementById('stageCanvas') || document.querySelector('canvas');
      if (cv) cv.style.touchAction = on ? 'none' : '';
      if (!on) {
        L.state.multiSelected = [];
        L.renderInspector && L.renderInspector();
        L.requestRender && L.requestRender();
      }
      L.showToast && L.showToast(on ? 'Đã bật Chọn nhóm: chạm nhiều đối tượng hoặc kéo khung trên sân khấu' : 'Đã tắt Chọn nhóm');
    };

    // 2. Nút Toàn màn hình
    document.getElementById('ldBtnFullscreen').onclick = () => L.toggleFullscreenPreview();

    // 3. Nút Timeline nhiều tầng
    const gBtn = document.getElementById('ldBtnOpenGantt');
    gBtn.onclick = () => {
      if (!document.getElementById('ldGanttDock')) mountGanttTimeline();
      const dock = document.getElementById('ldGanttDock');
      if (!dock) return;
      dock.classList.toggle('open');
      gBtn.classList.toggle('!bg-amber-500', dock.classList.contains('open'));
      gBtn.classList.toggle('!text-zinc-950', dock.classList.contains('open'));
      renderGanttTimeline();
      window.dispatchEvent(new Event('resize'));
    };

    // 4. Cụm Lặp A–B
    document.getElementById('ldBtnLoopA').onclick = () => {
      abLoop.a = +(L.state.currentTime || 0).toFixed(1);
      if (abLoop.b !== null && abLoop.b <= abLoop.a + 0.2) abLoop.b = null;
      syncAbLoopUI();
      L.showToast && L.showToast(`Đã đặt điểm lặp A = ${abLoop.a.toFixed(1)}s`);
    };
    document.getElementById('ldBtnLoopB').onclick = () => {
      const cur = +(L.state.currentTime || 0).toFixed(1);
      if (abLoop.a === null) abLoop.a = Math.max(0, +(cur - 3).toFixed(1));
      if (cur <= abLoop.a + 0.2) { L.showToast && L.showToast('Điểm B phải lớn hơn điểm A ít nhất 0.2s'); return; }
      abLoop.b = cur;
      abLoop.enabled = true;
      startAbLoopWatcher();
      syncAbLoopUI();
      L.showToast && L.showToast(`Đang bật lặp đoạn ${abLoop.a.toFixed(1)}s → ${abLoop.b.toFixed(1)}s`);
    };
    document.getElementById('ldBtnLoopToggle').onclick = () => {
      if (abLoop.a === null || abLoop.b === null) {
        const cur = +(L.state.currentTime || 0).toFixed(1);
        const total = L.getTotalDuration ? L.getTotalDuration() : cur + 4;
        abLoop.a = cur;
        abLoop.b = +Math.min(total, cur + 4).toFixed(1);
      }
      abLoop.enabled = !abLoop.enabled;
      if (abLoop.enabled) startAbLoopWatcher();
      syncAbLoopUI();
      L.showToast && L.showToast(abLoop.enabled ? `Bật lặp ${abLoop.a.toFixed(1)}s → ${abLoop.b.toFixed(1)}s` : 'Đã tắt lặp A–B');
    };
    document.getElementById('ldBtnLoopClr').onclick = () => {
      abLoop.a = null; abLoop.b = null; abLoop.enabled = false;
      syncAbLoopUI();
    };
    syncAbLoopUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(hookAll, 120));
  } else {
    setTimeout(hookAll, 120);
  }
})();
