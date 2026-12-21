(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let dragState = null;

  function getStagePoint(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * L.state.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * L.state.height
    };
  }

  function getHandleHitRadius(canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleRatio = L.state.width / Math.max(1, rect.width);
    return L.clamp(16 * scaleRatio, 14, 34);
  }

  function hitTestSelectedHandles(canvas, pt, e) {
    const type = L.state.selectedType;
    const obj = L.getSelectedObject ? L.getSelectedObject() : null;
    if (!obj || obj.locked || obj.hidden) return null;
    const box = L.getElementBox ? L.getElementBox(type, obj) : null;
    const handles = L.getHandlePoints ? L.getHandlePoints(box) : null;
    if (!handles) return null;

    const fallbackR = getHandleHitRadius(canvas);
    const rotateHitR = L.getTouchHitRadius ? L.getTouchHitRadius(16, e) : fallbackR;
    const cornerHitR = L.getTouchHitRadius ? L.getTouchHitRadius(14, e) : fallbackR;

    if (handles.rotate && Math.hypot(pt.x - handles.rotate.x, pt.y - handles.rotate.y) <= rotateHitR) {
      return { kind: 'rotate', obj, type, box };
    }
    for (const c of handles.corners) {
      if (Math.hypot(pt.x - c.x, pt.y - c.y) <= cornerHitR) {
        return { kind: 'corner', cornerId: c.id, obj, type, box };
      }
    }
    return null;
  }

  function collectSnapTargets(sc, excludeObj) {
    const W = L.state.width;
    const H = L.state.height;
    const xs = [W / 2, 60, W - 60];
    const ys = [H / 2, 60, H - 60];

    const addObj = (o) => {
      if (!o || o === excludeObj || o.hidden) return;
      if (typeof o.x === 'number') xs.push(o.x);
      if (typeof o.y === 'number') ys.push(o.y);
    };
    if (sc.headline && sc.headline.text && sc.headline.text.trim()) addObj(sc.headline);
    (sc.images || []).forEach(addObj);
    (sc.stickers || []).forEach(addObj);
    (sc.quotes || []).forEach(addObj);
    (sc.highlighters || []).forEach(addObj);
    (sc.counters || []).forEach(addObj);
    (sc.charts || []).forEach(addObj);
    (sc.nodes || []).forEach(addObj);
    (sc.circles || []).forEach(addObj);
    (sc.subtitles || []).forEach(addObj);
    (sc.spotlights || []).forEach(addObj);
    (sc.lineCharts || []).forEach(addObj);
    (sc.timelines || []).forEach(addObj);
    (sc.pieCharts || []).forEach(addObj);
    (sc.motionFx || []).forEach(addObj);
    (sc.socialCards || []).forEach(addObj);
    (sc.censors || []).forEach(addObj);
    (sc.comparisons || []).forEach(addObj);
    (sc.lowerThirds || []).forEach(addObj);
    (sc.vectorMaps || []).forEach(addObj);
    return { xs, ys };
  }

  function applySmartSnap(rawX, rawY, sc, obj, bypassSnap, cachedTargets = null) {
    if (bypassSnap) {
      L.activeGuides.x = null;
      L.activeGuides.y = null;
      return { x: Math.round(rawX), y: Math.round(rawY) };
    }

    const threshold = 10;
    const { xs, ys } = cachedTargets || collectSnapTargets(sc, obj);

    let bestX = rawX;
    let bestDx = threshold + 1;
    let guideX = null;
    for (const tx of xs) {
      const d = Math.abs(rawX - tx);
      if (d <= threshold && d < bestDx) {
        bestDx = d;
        bestX = tx;
        guideX = tx;
      }
    }

    let bestY = rawY;
    let bestDy = threshold + 1;
    let guideY = null;
    for (const ty of ys) {
      const d = Math.abs(rawY - ty);
      if (d <= threshold && d < bestDy) {
        bestDy = d;
        bestY = ty;
        guideY = ty;
      }
    }

    L.activeGuides.x = guideX;
    L.activeGuides.y = guideY;
    return { x: Math.round(bestX), y: Math.round(bestY) };
  }

  function updateInspectorLiveLabels(type, obj) {
  if (type === 'image') {
    const s = document.getElementById('valImgScale');
    const r = document.getElementById('valImgRot');
    if (s) s.textContent = Math.round((obj.scale || 1) * 100) + '%';
    if (r) r.textContent = (obj.rot || 0) + '°';
  } else if (type === 'sticker') {
    const s = document.getElementById('valStkScale');
    const r = document.getElementById('valStkRot');
    if (s) s.textContent = Math.round((obj.scale || 1) * 100) + '%';
    if (r) r.textContent = (obj.rot || 0) + '°';
  } else if (type === 'quote') {
    const w = document.getElementById('valQtW');
    if (w) w.textContent = (obj.boxWidth || 620) + 'px';
  } else if (type === 'highlighter') {
    const w = document.getElementById('valHlW');
    const h = document.getElementById('valHlH');
    const r = document.getElementById('valHlRot');
    if (w) w.textContent = (obj.w || 280) + 'px';
    if (h) h.textContent = (obj.h || 40) + 'px';
    if (r) r.textContent = (obj.rot || 0) + '°';
  } else if (type === 'counter') {
    const s = document.getElementById('valCntSize');
    if (s) s.textContent = (obj.fontSize || 64) + 'px';
  } else if (type === 'chart') {
    const w = document.getElementById('valChtW');
    const h = document.getElementById('valChtH');
    if (w) w.textContent = (obj.w || 480) + 'px';
    if (h) h.textContent = (obj.h || 290) + 'px';
  } else if (type === 'subtitle') {
    const w = document.getElementById('valSubW');
    const h = document.getElementById('valSubH');
    if (w) w.textContent = obj.boxWidth ? obj.boxWidth + 'px' : 'Tự động';
    if (h) h.textContent = obj.minHeight ? obj.minHeight + 'px' : 'Tự động';
  } else if (type === 'spotlight') {
    const w = document.getElementById('valSptW');
    const h = document.getElementById('valSptH');
    if (w) w.textContent = (obj.w || 360) + 'px';
    if (h) h.textContent = (obj.h || 180) + 'px';
    } else if (type === 'linechart') {
      const w = document.getElementById('valLchW');
      const h = document.getElementById('valLchH');
      if (w) w.textContent = (obj.w || 540) + 'px';
      if (h) h.textContent = (obj.h || 310) + 'px';
    } else if (type === 'timeline') {
      const w = document.getElementById('valTmlW');
      const h = document.getElementById('valTmlH');
      if (w) w.textContent = (obj.w || 780) + 'px';
      if (h) h.textContent = (obj.h || 230) + 'px';
    } else if (type === 'piechart') {
      const w = document.getElementById('valPieW');
      const h = document.getElementById('valPieH');
      if (w) w.textContent = (obj.w || 480) + 'px';
      if (h) h.textContent = (obj.h || 320) + 'px';
    } else if (type === 'motionfx') {
      const w = document.getElementById('valMfxW');
      const h = document.getElementById('valMfxH');
      if (w) w.textContent = (obj.w || 180) + 'px';
      if (h) h.textContent = (obj.h || 180) + 'px';
    } else if (type === 'censor') {
      const w = document.getElementById('valCenW');
      const h = document.getElementById('valCenH');
      if (w) w.textContent = (obj.w || 240) + 'px';
      if (h) h.textContent = (obj.h || 96) + 'px';
    } else if (type === 'comparison') {
      const w = document.getElementById('valCmpW');
      const h = document.getElementById('valCmpH');
      if (w) w.textContent = (obj.w || 680) + 'px';
      if (h) h.textContent = (obj.h || 400) + 'px';
    } else if (type === 'vectormap') {
      const w = document.getElementById('valMapW');
      const h = document.getElementById('valMapH');
      if (w) w.textContent = (obj.w || 780) + 'px';
      if (h) h.textContent = (obj.h || 440) + 'px';
    }
}

  function handlePointerDown(canvas, e) {
    if (L.state.isPlaying || L.state.isExporting) return;
    if (L.state.scrubPreview) {
      L.state.scrubPreview = false;
      L.syncTimelineUI(true);
      L.requestRender();
    }
    const pt = getStagePoint(canvas, e.clientX, e.clientY);
    const sc = L.getActiveScene();

    // Đang ở chế độ chọn tâm Zoom / Focus Point cho cảnh hiện tại
    if (L.state.pickingFocus) {
      const snapped = applySmartSnap(pt.x, pt.y, sc, null, false);
      sc.focusX = L.clamp(snapped.x, 0, L.state.width);
      sc.focusY = L.clamp(snapped.y, 0, L.state.height);
      L.state.pickingFocus = false;
      L.activeGuides.x = null;
      L.activeGuides.y = null;
      L.commitHistory();
      if (L.renderInspector) L.renderInspector();
      L.requestRender();
      L.showToast(`Đã đặt tâm Camera: (${sc.focusX}, ${sc.focusY})`);
      return;
    }

    // 0. Ưu tiên bắt tay nắm Co giãn / Xoay của đối tượng đang chọn
    const hitHandle = hitTestSelectedHandles(canvas, pt, e);
    if (hitHandle) {
      const { kind, obj, type, box } = hitHandle;
      if (kind === 'rotate') {
        const startAngle = Math.atan2(pt.y - box.y, pt.x - box.x);
        const origRot = obj.rot ?? (type === 'sticker' && obj.kind === 'stamp' ? -12 : 0);
        dragState = {
          mode: 'rotate', type, obj,
          cx: box.x, cy: box.y,
          startAngle, origRot, moved: false
        };
        return;
      }
      if (kind === 'corner') {
        const startDist = Math.max(12, Math.hypot(pt.x - box.x, pt.y - box.y));
        const modeMap = {
          box: 'resize_box',
          quote_box: 'resize_quote',
          radius: 'resize_radius',
          wh: 'resize_wh',
          fontSize: 'resize_fontsize',
          scale: 'scale'
        };
        dragState = {
          mode: modeMap[box.mode] || 'scale',
          type, obj,
          cx: box.x, cy: box.y,
          startDist,
          origScale: obj.scale || 1,
          origFontSize: obj.fontSize || 64,
          moved: false
        };
        return;
      }
    }

    // 1. Phụ đề
    for (let i = (sc.subtitles || []).length - 1; i >= 0; i--) {
      const s = sc.subtitles[i];
      if (s.hidden || s.locked) continue;
      const bnd = L.subBoundsMap.get(s) || { w: s.boxWidth || 360, h: Math.max(s.minHeight || 0, 72) };
      if (Math.abs(pt.x - s.x) <= bnd.w / 2 + 8 && Math.abs(pt.y - s.y) <= bnd.h / 2 + 8) {
        L.selectElement('subtitle', s.id, 'text');
        dragState = { mode: 'move', type: 'subtitle', obj: s, ox: pt.x - s.x, oy: pt.y - s.y, moved: false };
        return;
      }
    }

    // 1.4. Trích dẫn báo chí (Quotes)
    for (let i = (sc.quotes || []).length - 1; i >= 0; i--) {
      const q = sc.quotes[i];
      if (q.hidden || q.locked) continue;
      const bnd = L.subBoundsMap.get(q) || { w: q.boxWidth || 560, h: 170 };
      if (Math.abs(pt.x - q.x) <= bnd.w / 2 + 8 && Math.abs(pt.y - q.y) <= bnd.h / 2 + 8) {
        L.selectElement('quote', q.id, 'text');
        dragState = { mode: 'move', type: 'quote', obj: q, ox: pt.x - q.x, oy: pt.y - q.y, moved: false };
        return;
      }
    }

    // 1.5. Tiêu đề chính (Headline)
    const hl = sc.headline;
    if (hl && hl.text && hl.text.trim() && !hl.hidden && !hl.locked) {
      const hx = typeof hl.x === 'number' ? hl.x : Math.round(L.state.width / 2);
      const hy = typeof hl.y === 'number' ? hl.y : 62;
      const bnd = L.subBoundsMap.get(hl) || { w: 460, h: 72 };
      if (Math.abs(pt.x - hx) <= bnd.w / 2 + 10 && Math.abs(pt.y - hy) <= bnd.h / 2 + 10) {
        hl.x = hx;
        hl.y = hy;
        L.selectElement('headline', 'headline', 'text');
        dragState = { mode: 'move', type: 'headline', obj: hl, ox: pt.x - hx, oy: pt.y - hy, moved: false };
        return;
      }
    }

    // 2. Số đếm tăng dần (Counters)
    for (let i = (sc.counters || []).length - 1; i >= 0; i--) {
      const cnt = sc.counters[i];
      if (cnt.hidden || cnt.locked) continue;
      const bnd = L.subBoundsMap.get(cnt) || { w: 260, h: 96 };
      if (Math.abs(pt.x - cnt.x) <= bnd.w / 2 + 10 && Math.abs(pt.y - cnt.y) <= bnd.h / 2 + 10) {
        L.selectElement('counter', cnt.id, 'red');
        dragState = { mode: 'move', type: 'counter', obj: cnt, ox: pt.x - cnt.x, oy: pt.y - cnt.y, moved: false };
        return;
      }
    }

    // 2.5. Biểu đồ cột (Charts)
    for (let i = (sc.charts || []).length - 1; i >= 0; i--) {
      const ch = sc.charts[i];
      if (ch.hidden || ch.locked) continue;
      const cw = ch.w || 480;
      const chH = ch.h || 290;
      if (Math.abs(pt.x - ch.x) <= cw / 2 + 8 && Math.abs(pt.y - ch.y) <= chH / 2 + 8) {
        L.selectElement('chart', ch.id, 'red');
        dragState = { mode: 'move', type: 'chart', obj: ch, ox: pt.x - ch.x, oy: pt.y - ch.y, moved: false };
        return;
      }
    }
    // 2.6. Biểu đồ đường (Line Charts) & Dòng thời gian (Timelines)
    for (let i = (sc.lineCharts || []).length - 1; i >= 0; i--) {
      const lc = sc.lineCharts[i];
      if (lc.hidden || lc.locked) continue;
      if (Math.abs(pt.x - lc.x) <= (lc.w || 540) / 2 + 8 && Math.abs(pt.y - lc.y) <= (lc.h || 310) / 2 + 8) {
        L.selectElement('linechart', lc.id, 'red');
        dragState = { mode: 'move', type: 'linechart', obj: lc, ox: pt.x - lc.x, oy: pt.y - lc.y, moved: false };
        return;
      }
    }
    for (let i = (sc.timelines || []).length - 1; i >= 0; i--) {
      const tl = sc.timelines[i];
      if (tl.hidden || tl.locked) continue;
      if (Math.abs(pt.x - tl.x) <= (tl.w || 780) / 2 + 8 && Math.abs(pt.y - tl.y) <= (tl.h || 230) / 2 + 8) {
        L.selectElement('timeline', tl.id, 'red');
        dragState = { mode: 'move', type: 'timeline', obj: tl, ox: pt.x - tl.x, oy: pt.y - tl.y, moved: false };
        return;
      }
    }
    for (let i = (sc.pieCharts || []).length - 1; i >= 0; i--) {
      const pc = sc.pieCharts[i];
      if (pc.hidden || pc.locked) continue;
      if (Math.abs(pt.x - pc.x) <= (pc.w || 480) / 2 + 8 && Math.abs(pt.y - pc.y) <= (pc.h || 320) / 2 + 8) {
        L.selectElement('piechart', pc.id, 'red');
        dragState = { mode: 'move', type: 'piechart', obj: pc, ox: pt.x - pc.x, oy: pt.y - pc.y, moved: false };
        return;
      }
    }
    for (let i = (sc.motionFx || []).length - 1; i >= 0; i--) {
      const fx = sc.motionFx[i];
      if (fx.hidden || fx.locked) continue;
      if (Math.abs(pt.x - fx.x) <= (fx.w || 180) / 2 + 8 && Math.abs(pt.y - fx.y) <= (fx.h || 180) / 2 + 8) {
        L.selectElement('motionfx', fx.id, 'red');
        dragState = { mode: 'move', type: 'motionfx', obj: fx, ox: pt.x - fx.x, oy: pt.y - fx.y, moved: false };
        return;
      }
    }
    for (let i = (sc.lowerThirds || []).length - 1; i >= 0; i--) {
      const lt = sc.lowerThirds[i];
      if (lt.hidden || lt.locked) continue;
      const b = L.subBoundsMap && L.subBoundsMap.get(lt);
      if (Math.abs(pt.x - lt.x) <= ((b && b.w) || 320) / 2 + 8 && Math.abs(pt.y - lt.y) <= ((b && b.h) || 72) / 2 + 8) {
        L.selectElement('lowerthird', lt.id, 'text');
        dragState = { mode: 'move', type: 'lowerthird', obj: lt, ox: pt.x - lt.x, oy: pt.y - lt.y, moved: false };
        return;
      }
    }
    for (let i = (sc.censors || []).length - 1; i >= 0; i--) {
      const c = sc.censors[i];
      if (c.hidden || c.locked) continue;
      if (Math.abs(pt.x - c.x) <= (c.w || 240) / 2 + 8 && Math.abs(pt.y - c.y) <= (c.h || 96) / 2 + 8) {
        L.selectElement('censor', c.id, 'red');
        dragState = { mode: 'move', type: 'censor', obj: c, ox: pt.x - c.x, oy: pt.y - c.y, moved: false };
        return;
      }
    }
    for (let i = (sc.comparisons || []).length - 1; i >= 0; i--) {
      const cmp = sc.comparisons[i];
      if (cmp.hidden || cmp.locked) continue;
      if (Math.abs(pt.x - cmp.x) <= (cmp.w || 680) / 2 + 8 && Math.abs(pt.y - cmp.y) <= (cmp.h || 400) / 2 + 8) {
        L.selectElement('comparison', cmp.id, 'red');
        dragState = { mode: 'move', type: 'comparison', obj: cmp, ox: pt.x - cmp.x, oy: pt.y - cmp.y, moved: false };
        return;
      }
    }
    for (let i = (sc.socialCards || []).length - 1; i >= 0; i--) {
      const soc = sc.socialCards[i];
      if (soc.hidden || soc.locked) continue;
      const b = L.subBoundsMap && L.subBoundsMap.get(soc);
      const bw = (b && b.w) || soc.boxWidth || 540;
      const bh = (b && b.h) || 200;
      if (Math.abs(pt.x - soc.x) <= bw / 2 + 8 && Math.abs(pt.y - soc.y) <= bh / 2 + 8) {
        L.selectElement('social', soc.id, 'text');
        dragState = { mode: 'move', type: 'social', obj: soc, ox: pt.x - soc.x, oy: pt.y - soc.y, moved: false };
        return;
      }
    }
// 2.8. Mũi tên cong chú thích & Điểm chặng lộ trình bản đồ
    if (L.hitTestAnnotation) {
      const annHit = L.hitTestAnnotation(sc, pt);
      if (annHit) { dragState = annHit; return; }
    }
    // 3. Điểm ghim
    const nodeHitR = L.getTouchHitRadius ? L.getTouchHitRadius(22, e) : 22;
    for (let i = (sc.nodes || []).length - 1; i >= 0; i--) {
      const n = sc.nodes[i];
      if (n.hidden || n.locked) continue;
      if (Math.hypot(pt.x - n.x, pt.y - n.y) <= nodeHitR) {
        L.selectElement('node', n.id, 'red');
        dragState = { mode: 'move', type: 'node', obj: n, ox: pt.x - n.x, oy: pt.y - n.y, moved: false };
        return;
      }
    }

    // 4. Khoanh tròn
    const circleHitR = L.getTouchHitRadius ? L.getTouchHitRadius(20, e) : 20;
    for (let i = (sc.circles || []).length - 1; i >= 0; i--) {
      const c = sc.circles[i];
      if (c.hidden || c.locked) continue;
      const dist = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (Math.abs(dist - (c.r || 90)) <= circleHitR || dist <= circleHitR + 4) {
        L.selectElement('circle', c.id, 'red');
        dragState = { mode: 'move', type: 'circle', obj: c, ox: pt.x - c.x, oy: pt.y - c.y, moved: false };
        return;
      }
    }

    // 5. Sticker & Con dấu
    for (let i = (sc.stickers || []).length - 1; i >= 0; i--) {
      const st = sc.stickers[i];
      if (st.hidden || st.locked) continue;
      const bnd = L.subBoundsMap.get(st) || { w: 120 * (st.scale || 1), h: 76 * (st.scale || 1) };
      const dx = pt.x - st.x;
      const dy = pt.y - st.y;
      const rad = -(((st.rot ?? (st.kind === 'stamp' ? -12 : 0)) * Math.PI) / 180);
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= bnd.w / 2 + 12 && Math.abs(ly) <= bnd.h / 2 + 12) {
        L.selectElement('sticker', st.id, 'image');
        dragState = { mode: 'move', type: 'sticker', obj: st, ox: pt.x - st.x, oy: pt.y - st.y, moved: false };
        return;
      }
    }

    // 5.5. Bút nhớ dòng (Highlighters)
    for (let i = (sc.highlighters || []).length - 1; i >= 0; i--) {
      const h = sc.highlighters[i];
      if (h.hidden || h.locked) continue;
      const dx = pt.x - h.x;
      const dy = pt.y - h.y;
      const rad = -(((h.rot || 0) * Math.PI) / 180);
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= (h.w || 280) / 2 + 10 && Math.abs(ly) <= (h.h || 40) / 2 + 10) {
        L.selectElement('highlighter', h.id, 'red');
        dragState = { mode: 'move', type: 'highlighter', obj: h, ox: pt.x - h.x, oy: pt.y - h.y, moved: false };
        return;
      }
    }
// 5.7. Đèn rọi Spotlight
    for (let i = (sc.spotlights || []).length - 1; i >= 0; i--) {
      const s = sc.spotlights[i];
      if (s.hidden || s.locked) continue;
      if (Math.abs(pt.x - s.x) <= (s.w || 360) / 2 + 8 && Math.abs(pt.y - s.y) <= (s.h || 180) / 2 + 8) {
        L.selectElement('spotlight', s.id, 'red');
        dragState = { mode: 'move', type: 'spotlight', obj: s, ox: pt.x - s.x, oy: pt.y - s.y, moved: false };
        return;
      }
    }
    // 5.9. Bản đồ Vector Offline
    for (let i = (sc.vectorMaps || []).length - 1; i >= 0; i--) {
      const mp = sc.vectorMaps[i];
      if (mp.hidden || mp.locked) continue;
      if (Math.abs(pt.x - mp.x) <= (mp.w || 780) / 2 + 8 && Math.abs(pt.y - mp.y) <= (mp.h || 440) / 2 + 8) {
        L.selectElement('vectormap', mp.id, 'red');
        dragState = { mode: 'move', type: 'vectormap', obj: mp, ox: pt.x - mp.x, oy: pt.y - mp.y, moved: false };
        return;
      }
    }

    // 6. Ảnh
    for (let i = (sc.images || []).length - 1; i >= 0; i--) {
      const im = sc.images[i];
      if (im.hidden || im.locked) continue;
      const off = L.getProcessedImageCache(im);
      const w = off ? ((off._logicalW || off.width) - 84) * (im.scale || 1) : 240;
      const h = off ? ((off._logicalH || off.height) - 84) * (im.scale || 1) : 180;
      const dx = pt.x - im.x;
      const dy = pt.y - im.y;
      const rad = -((im.rot || 0) * Math.PI / 180);
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= w / 2 + 10 && Math.abs(ly) <= h / 2 + 10) {
        L.selectElement('image', im.id, 'image');
        dragState = { mode: 'move', type: 'image', obj: im, ox: pt.x - im.x, oy: pt.y - im.y, moved: false };
        return;
      }
    }

    L.selectElement('scene', null, 'scene');
  }

 function handlePointerMove(canvas, e) {
    const pt = getStagePoint(canvas, e.clientX, e.clientY);
    if (L.state.pickingFocus || L.state.pickingKeyframeId) {
      canvas.style.cursor = 'crosshair';
      return;
    }

    if (!dragState) {
      if (L.state.isPlaying || L.state.isExporting) {
        canvas.style.cursor = 'default';
        return;
      }
      const h = hitTestSelectedHandles(canvas, pt, e);
      if (h) {
        if (h.kind === 'rotate') canvas.style.cursor = 'grab';
        else if (h.cornerId === 'nw' || h.cornerId === 'se') canvas.style.cursor = 'nwse-resize';
        else canvas.style.cursor = 'nesw-resize';
      } else {
        canvas.style.cursor = 'default';
      }
      return;
    }
    if (L.dragAnnotation && L.dragAnnotation(dragState, pt)) {
      L.requestRender();
      return;
    }

    const sc = L.getActiveScene();
    if (dragState.mode === 'move') {
      if (!dragState.snapTargets) {
        dragState.snapTargets = collectSnapTargets(sc, dragState.obj);
      }
      const rawX = pt.x - dragState.ox;
      const rawY = pt.y - dragState.oy;
      const snapped = applySmartSnap(rawX, rawY, sc, dragState.obj, e.altKey, dragState.snapTargets);
      dragState.obj.x = snapped.x;
      dragState.obj.y = snapped.y;
      dragState.moved = true;
    } else if (dragState.mode === 'scale') {
      const curDist = Math.max(10, Math.hypot(pt.x - dragState.cx, pt.y - dragState.cy));
      const newScale = L.clamp(dragState.origScale * (curDist / dragState.startDist), 0.15, 3.0);
      dragState.obj.scale = +newScale.toFixed(2);
      dragState.moved = true;
      updateInspectorLiveLabels(dragState.type, dragState.obj);
    } else if (dragState.mode === 'rotate') {
      const curAngle = Math.atan2(pt.y - dragState.cy, pt.x - dragState.cx);
      let deg = dragState.origRot + ((curAngle - dragState.startAngle) * 180) / Math.PI;
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      if (e.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      } else {
        for (const snapDeg of [-180, -90, -45, 0, 45, 90, 180]) {
          if (Math.abs(deg - snapDeg) <= 3) { deg = snapDeg; break; }
        }
      }
      dragState.obj.rot = Math.round(deg);
      dragState.moved = true;
      updateInspectorLiveLabels(dragState.type, dragState.obj);
    } else if (dragState.mode === 'resize_radius') {
      const curDist = Math.hypot(pt.x - dragState.cx, pt.y - dragState.cy);
      dragState.obj.r = Math.round(L.clamp(curDist / Math.SQRT2, 20, 360));
      dragState.moved = true;
    } else if (dragState.mode === 'resize_quote') {
      dragState.obj.boxWidth = Math.round(L.clamp(Math.abs(pt.x - dragState.cx) * 2, 220, L.state.width - 40));
      dragState.moved = true;
      updateInspectorLiveLabels(dragState.type, dragState.obj);
    } else if (dragState.mode === 'resize_box') {
      const newW = Math.round(L.clamp(Math.abs(pt.x - dragState.cx) * 2, 140, L.state.width - 40));
      const newH = Math.round(L.clamp(Math.abs(pt.y - dragState.cy) * 2, 0, L.state.height - 40));
      dragState.obj.boxWidth = newW;
      dragState.obj.minHeight = newH < 50 ? 0 : newH;
      dragState.moved = true;
      updateInspectorLiveLabels(dragState.type, dragState.obj);
    } else if (dragState.mode === 'resize_wh') {
      const dx = pt.x - dragState.cx;
      const dy = pt.y - dragState.cy;
      const rad = -(((dragState.obj.rot || 0) * Math.PI) / 180);
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
     const isChartLike = ['chart', 'linechart', 'timeline', 'piechart', 'comparison', 'vectormap'].includes(dragState.type);
      const minW = isChartLike ? 220 : (dragState.type === 'motionfx' ? 50 : 40);
      const minH = isChartLike ? 150 : (dragState.type === 'motionfx' ? 50 : 16);
      dragState.obj.w = Math.round(L.clamp(Math.abs(lx) * 2, minW, L.state.width - 20));
      dragState.obj.h = Math.round(L.clamp(Math.abs(ly) * 2, minH, L.state.height - 20));
      dragState.moved = true;
      updateInspectorLiveLabels(dragState.type, dragState.obj);
    } else if (dragState.mode === 'resize_fontsize') {
      const curDist = Math.max(10, Math.hypot(pt.x - dragState.cx, pt.y - dragState.cy));
      dragState.obj.fontSize = Math.round(L.clamp(dragState.origFontSize * (curDist / dragState.startDist), 22, 140));
      dragState.moved = true;
      updateInspectorLiveLabels(dragState.type, dragState.obj);
    }

    L.requestRender();
  }

  function handlePointerUp() {
    L.activeGuides.x = null;
    L.activeGuides.y = null;
    if (dragState && dragState.moved) {
      const needInspectorSync = dragState.mode !== 'move';
      dragState = null;
      L.commitHistory();
      if (needInspectorSync && L.renderInspector) L.renderInspector();
      L.requestRender();
      return;
    }
    dragState = null;
    L.requestRender();
  }

  L.initStage = () => {
    const canvas = document.getElementById('stageCanvas');
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      handlePointerDown(canvas, e);
    });
    canvas.addEventListener('pointermove', (e) => handlePointerMove(canvas, e));
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
  };
})();