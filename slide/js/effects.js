(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let spotlightCanvas = null;
  const grainTileCache = new Map();
  function safeNum(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  L.GRAIN_STYLES = [
    { id: 'none', label: 'Tắt' },
    { id: 'paper', label: 'Vân giấy VOX (6 FPS)' },
    { id: 'film', label: 'Hạt phim báo chí (6 FPS)' }
  ];

  L.SPOTLIGHT_SHAPES = [
    { id: 'circle', label: 'Hình tròn đều' },
    { id: 'ellipse', label: 'Hình Elip (Bầu dục)' },
    { id: 'rect', label: 'Chữ nhật bo góc (Soi báo)' },
    { id: 'pill', label: 'Viên thuốc (Soi dòng chữ)' },
    { id: 'diamond', label: 'Hình thoi' },
    { id: 'hex', label: 'Hình lục giác' },
    { id: 'star', label: 'Ngôi sao 5 cánh' }
  ];

  L.SPOTLIGHT_ANIMS = [
    { id: 'black_turn_on', label: 'Màn đen → Đèn bật → Mở rộng' },
    { id: 'iris_in', label: 'Thu nhỏ vùng sáng dồn chú ý' },
    { id: 'expand', label: 'Mở rộng dần từ tâm' },
    { id: 'flicker_on', label: 'Đèn pin chớp bật công tắc' },
    { id: 'fade', label: 'Tối nền dần (Fade)' }
  ];

  L.SPOTLIGHT_BEAM_ORIGINS = [
    { id: 'none', label: 'Tắt chùm tia (Chỉ vùng sáng)' },
    { id: 'tl', label: 'Chiếu từ góc Trên - Trái' },
    { id: 'tc', label: 'Chiếu từ mép Trên - Giữa' },
    { id: 'tr', label: 'Chiếu từ góc Trên - Phải' },
    { id: 'bl', label: 'Chiếu từ góc Dưới - Trái' },
    { id: 'bc', label: 'Chiếu từ mép Dưới - Giữa' },
    { id: 'br', label: 'Chiếu từ góc Dưới - Phải' }
  ];

  function hexToRgb(hex) {
    const clean = String(hex || '#fff4d2').replace('#', '').trim();
    const parseCh = (str, fb) => {
      const v = parseInt(str, 16);
      return Number.isNaN(v) ? fb : v;
    };
    if (clean.length === 3) {
      return [
        parseCh(clean[0] + clean[0], 255),
        parseCh(clean[1] + clean[1], 244),
        parseCh(clean[2] + clean[2], 210)
      ];
    }
    if (clean.length === 6) {
      return [
        parseCh(clean.slice(0, 2), 255),
        parseCh(clean.slice(2, 4), 244),
        parseCh(clean.slice(4, 6), 210)
      ];
    }
    return [255, 244, 210];
  }

  function getBeamOriginCoords(origin, W, H) {
    if (origin === 'tl') return { x: -12, y: -12 };
    if (origin === 'tc') return { x: W / 2, y: -16 };
    if (origin === 'tr') return { x: W + 12, y: -12 };
    if (origin === 'bl') return { x: -12, y: H + 12 };
    if (origin === 'bc') return { x: W / 2, y: H + 16 };
    if (origin === 'br') return { x: W + 12, y: H + 12 };
    return null;
  }

  // =========================================================================
  // 1. TẠO MỚI ĐÈN RỌI (SPOTLIGHT MASK)
  // =========================================================================
  L.addSpotlightToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.spotlights = sc.spotlights || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const off = (sc.spotlights.length % 4) * 24;
    const item = {
      id: L.uid('spt'),
      shape: 'circle',
      x: Math.round(W / 2 + off),
      y: Math.round(H / 2 + off),
      w: Math.min(280, Math.round(W * 0.32)),
      h: Math.min(280, Math.round(H * 0.4)),
      dimOpacity: 78,
      feather: 28,
      beamOrigin: 'tr',
      beamColor: '#fff4d2',
      beamIntensity: 48,
      anim: 'black_turn_on',
      animDuration: 0.9,
      trackMode: 'none', // 'none' | 'follow' | 'pan'
      targetKey: '',     // 'image:<id>' | 'sticker:<id>' | ...
      panDx: 260,
      panDy: 0,
      panDuration: 2.0,
      startTime: 0.5,
      exitEffect: 'fade',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.spotlights.push(item);
    L.commitHistory();
    L.selectElement('spotlight', item.id, 'red');
    L.showToast('Đã thêm Đèn pin Spotlight (chỉnh chùm tia, hình dạng & lia đèn ở bảng bên phải)');
  };

  // =========================================================================
  // 2. BỘ TÍNH TỌA ĐỘ ĐỐI TƯỢNG ĐỂ ĐÈN PIN LIA BÁM THEO
  // =========================================================================
  function listTrackableTargets(sc) {
    const out = [];
    if (sc.headline && sc.headline.text && sc.headline.text.trim()) {
      out.push({ key: 'headline:headline', label: `Tiêu đề: ${sc.headline.text.slice(0, 22)}` });
    }
    (sc.images || []).forEach((im, i) => {
      out.push({ key: `image:${im.id}`, label: `Ảnh: ${im.name || '#' + (i + 1)}` });
    });
    (sc.stickers || []).forEach((st, i) => {
      out.push({ key: `sticker:${st.id}`, label: `Sticker: ${st.text || '#' + (i + 1)}` });
    });
    (sc.quotes || []).forEach((q, i) => {
      out.push({ key: `quote:${q.id}`, label: `Trích dẫn: ${(q.title || '#' + (i + 1)).slice(0, 20)}` });
    });
    (sc.counters || []).forEach((c, i) => {
      out.push({ key: `counter:${c.id}`, label: `Số đếm: ${(c.label || '#' + (i + 1)).slice(0, 20)}` });
    });
    (sc.charts || []).forEach((c, i) => {
      out.push({ key: `chart:${c.id}`, label: `Biểu đồ cột: ${(c.title || '#' + (i + 1)).slice(0, 18)}` });
    });
    (sc.lineCharts || []).forEach((c, i) => {
      out.push({ key: `linechart:${c.id}`, label: `Biểu đồ đường: ${(c.title || '#' + (i + 1)).slice(0, 18)}` });
    });
    (sc.timelines || []).forEach((t, i) => {
      out.push({ key: `timeline:${t.id}`, label: `Dòng thời gian: ${(t.title || '#' + (i + 1)).slice(0, 18)}` });
    });
    (sc.nodes || []).forEach((n, i) => {
      out.push({ key: `node:${n.id}`, label: `Điểm ghim: ${n.label || '#' + (i + 1)}` });
    });
    (sc.circles || []).forEach((c, i) => {
      out.push({ key: `circle:${c.id}`, label: `Khoanh đỏ #${i + 1}` });
    });
    (sc.pieCharts || []).forEach((p, i) => {
      out.push({ key: `piechart:${p.id}`, label: `Biểu đồ tròn: ${(p.title || '#' + (i + 1)).slice(0, 18)}` });
    });
    (sc.socialCards || []).forEach((s, i) => {
      out.push({ key: `social:${s.id}`, label: `Bài đăng: ${(s.author || s.subreddit || '#' + (i + 1)).slice(0, 18)}` });
    });
    (sc.motionFx || []).forEach((m, i) => {
      out.push({ key: `motionfx:${m.id}`, label: `Hiệu ứng: ${(m.label || '#' + (i + 1)).slice(0, 18)}` });
    });
    (sc.subtitles || []).forEach((s, i) => {
      out.push({ key: `subtitle:${s.id}`, label: `Phụ đề #${i + 1}: ${(s.text || '').slice(0, 16)}` });
    });
    return out;
  }

  function resolveTargetLivePos(sc, targetKey, localT, animating, dur, W, H) {
    if (!targetKey || !targetKey.includes(':')) return null;
    const [type, id] = targetKey.split(':');
    let obj = null;

    if (type === 'headline') obj = sc.headline;
    else if (type === 'image') obj = (sc.images || []).find((x) => x.id === id);
    else if (type === 'sticker') obj = (sc.stickers || []).find((x) => x.id === id);
    else if (type === 'quote') obj = (sc.quotes || []).find((x) => x.id === id);
    else if (type === 'counter') obj = (sc.counters || []).find((x) => x.id === id);
    else if (type === 'chart') obj = (sc.charts || []).find((x) => x.id === id);
    else if (type === 'linechart') obj = (sc.lineCharts || []).find((x) => x.id === id);
    else if (type === 'timeline') obj = (sc.timelines || []).find((x) => x.id === id);
    else if (type === 'piechart') obj = (sc.pieCharts || []).find((x) => x.id === id);
    else if (type === 'social') obj = (sc.socialCards || []).find((x) => x.id === id);
    else if (type === 'motionfx') obj = (sc.motionFx || []).find((x) => x.id === id);
    else if (type === 'node') obj = (sc.nodes || []).find((x) => x.id === id);
    else if (type === 'circle') obj = (sc.circles || []).find((x) => x.id === id);
    else if (type === 'subtitle') obj = (sc.subtitles || []).find((x) => x.id === id);

    if (!obj || obj.hidden) return null;
    let tx = safeNum(obj.x, Math.round(W / 2));
    let ty = safeNum(obj.y, type === 'headline' ? 62 : Math.round(H / 2));

    if (animating && type === 'image') {
      const startT = obj.startTime ?? 0;
      const mot = obj.motion || { type: 'none', dx: 0, dy: 0 };
      if (mot.type && mot.type !== 'none' && localT >= startT) {
        const mt = Math.max(0, localT - startT);
        const mProg = L.clamp(mt / Math.max(0.5, dur - startT), 0, 1);
        if (mot.type === 'float') {
          ty += Math.sin(mt * 2.4) * 10;
        }
        if (mot.type === 'move' || mot.type === 'move_stopmotion') {
          const e = L.easeOutCubic(mProg);
          tx += (mot.dx || 0) * e;
          ty += (mot.dy || 0) * e;
        }
      }
      const exitTf = L.computeExitTransform(obj, localT, dur, W, H);
      if (exitTf && exitTf.visible) {
        tx += exitTf.dx || 0;
        ty += exitTf.dy || 0;
      }
    }

    return { x: tx, y: ty };
  }

  // =========================================================================
  // 3. VẼ HÌNH DẠNG VÙNG SÁNG MỀM & CHÙM TIA ĐÈN PIN HÌNH NÓN
  // =========================================================================
  function ensureSpotlightCanvas(W, H) {
    if (!spotlightCanvas) spotlightCanvas = document.createElement('canvas');
    if (spotlightCanvas.width !== W || spotlightCanvas.height !== H) {
      spotlightCanvas.width = W;
      spotlightCanvas.height = H;
    }
    return spotlightCanvas;
  }

  function traceSpotlightShape(g, shape, x, y, w, h) {
    const hw = Math.max(4, w / 2);
    const hh = Math.max(4, h / 2);

    if (shape === 'circle') {
      const r = Math.max(4, Math.min(hw, hh));
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.closePath();
    } else if (shape === 'ellipse') {
      g.beginPath();
      g.ellipse(x, y, hw, hh, 0, 0, Math.PI * 2);
      g.closePath();
    } else if (shape === 'pill') {
      const r = Math.min(hw, hh);
      L.drawRoundRectPath(g, x - hw, y - hh, w, h, r);
    } else if (shape === 'diamond') {
      g.beginPath();
      g.moveTo(x, y - hh);
      g.lineTo(x + hw, y);
      g.lineTo(x, y + hh);
      g.lineTo(x - hw, y);
      g.closePath();
    } else if (shape === 'hex') {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const px = x + Math.cos(ang) * hw;
        const py = y + Math.sin(ang) * hh;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    } else if (shape === 'star') {
      const spikes = 5;
      const outerR = Math.min(hw, hh);
      const innerR = outerR * 0.45;
      const sx = hw / Math.max(1, outerR);
      const sy = hh / Math.max(1, outerR);
      g.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const ang = (i * Math.PI) / spikes - Math.PI / 2;
        const px = x + Math.cos(ang) * r * sx;
        const py = y + Math.sin(ang) * r * sy;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    } else {
      const r = Math.min(18, Math.min(w, h) * 0.2);
      L.drawRoundRectPath(g, x - hw, y - hh, w, h, r);
    }
  }

  function computeConeGeometry(ox, oy, cx, cy, shape, w, h) {
    const dx = cx - ox;
    const dy = cy - oy;
    const dist = Math.hypot(dx, dy);
    if (!Number.isFinite(dist) || dist < 12) return null;

    const ux = dx / dist;
    const uy = dy / dist;
    const px = -uy;
    const py = ux;

    const hw = Math.max(6, w / 2);
    const hh = Math.max(6, h / 2);
    const targetR = shape === 'circle'
      ? Math.min(hw, hh)
      : Math.hypot(hw * px, hh * py);
    const sourceR = Math.max(8, Math.min(26, targetR * 0.14));

    return {
      ox, oy, cx, cy, dist, ux, uy, px, py, sourceR, targetR,
      s1x: ox + px * sourceR, s1y: oy + py * sourceR,
      s2x: ox - px * sourceR, s2y: oy - py * sourceR,
      t1x: cx + px * targetR, t1y: cy + py * targetR,
      t2x: cx - px * targetR, t2y: cy - py * targetR
    };
  }

  function traceConePolygon(g, cg) {
    g.beginPath();
    g.moveTo(cg.s1x, cg.s1y);
    g.lineTo(cg.t1x, cg.t1y);
    g.lineTo(cg.t2x, cg.t2y);
    g.lineTo(cg.s2x, cg.s2y);
    g.closePath();
  }

  L.drawSpotlights = (g, scene, localT, animating, dur, W, H, showEditHelpers) => {
    const list = scene.spotlights || [];
    if (!list.length) return;
    const isEdit = typeof showEditHelpers === 'boolean'
      ? showEditHelpers
      : (!animating && !L.state.isExporting);

    const active = [];
    for (const s of list) {
      if (s.hidden) continue;
      const startT = s.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(s, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

     const animDur = Math.max(0.2, safeNum(s.animDuration, 0.9));
      const p = animating ? L.clamp((localT - startT) / animDur, 0, 1) : 1;
      const baseW = Math.max(24, safeNum(s.w, 280));
      const baseH = Math.max(24, safeNum(s.h, 280));
      const baseDim = L.clamp(safeNum(s.dimOpacity, 78) / 100, 0.1, 0.96);

      // Tính vị trí trung tâm (Đứng yên / Lia bám đối tượng / Lia tự do A -> B)
      let cx = safeNum(s.x, W / 2);
      let cy = safeNum(s.y, H / 2);
      if (s.trackMode === 'follow' && s.targetKey) {
        const tPos = resolveTargetLivePos(scene, s.targetKey, localT, animating, dur, W, H);
        if (tPos) {
          cx = tPos.x;
          cy = tPos.y;
        }
      } else if (animating && s.trackMode === 'pan') {
        const panDur = Math.max(0.25, safeNum(s.panDuration, 2.0));
        const animType = s.anim || 'expand';
        const autoDelay = animType === 'black_turn_on'
          ? animDur * 0.42
          : (animType === 'flicker_on' ? animDur * 0.56 : 0);
        const panStart = startT + autoDelay;
        const panP = localT <= panStart ? 0 : L.easeOutCubic(L.clamp((localT - panStart) / panDur, 0, 1));
        cx += safeNum(s.panDx, 0) * panP;
        cy += safeNum(s.panDy, 0) * panP;
      }
      cx = safeNum(cx + safeNum(exitTf.dx, 0), W / 2);
      cy = safeNum(cy + safeNum(exitTf.dy, 0), H / 2);

      // Tính kích thước, độ tối màn đen và độ sáng chùm tia theo loại hiệu ứng
      const animType = s.anim || 'expand';
      let curW = baseW;
      let curH = baseH;
      let curDim = baseDim * exitTf.alpha;
      let cutHole = true;
      let lightAlpha = exitTf.alpha;

      if (animating) {
        if (animType === 'black_turn_on') {
          const blackoutDim = Math.max(baseDim, 0.94);
          if (p < 0.28) {
            const fadeBlack = L.clamp(p / 0.14, 0, 1);
            curDim = blackoutDim * fadeBlack * exitTf.alpha;
            cutHole = false;
            lightAlpha = 0;
          } else if (p < 0.42) {
            const sp = (p - 0.28) / 0.14;
            const sc = 0.08 + 0.16 * sp;
            curW = baseW * sc;
            curH = baseH * sc;
            curDim = blackoutDim * exitTf.alpha;
            lightAlpha = sp * 0.75 * exitTf.alpha;
          } else {
            const ep = L.easeOutCubic((p - 0.42) / 0.58);
            const sc = 0.24 + 0.76 * ep;
            curW = baseW * sc;
            curH = baseH * sc;
            curDim = (blackoutDim + (baseDim - blackoutDim) * ep) * exitTf.alpha;
            lightAlpha = (0.75 + 0.25 * ep) * exitTf.alpha;
          }
        } else if (animType === 'iris_in') {
          const maxSpan = Math.hypot(W, H) * 2.15;
          const ep = L.easeOutCubic(p);
          const startW = Math.max(baseW, maxSpan);
          const startH = Math.max(baseH, maxSpan);
          curW = startW + (baseW - startW) * ep;
          curH = startH + (baseH - startH) * ep;
          curDim = baseDim * Math.min(1, p * 3.5) * exitTf.alpha;
          lightAlpha = L.clamp((p - 0.25) / 0.75, 0, 1) * exitTf.alpha;
        } else if (animType === 'flicker_on') {
          const dimFade = Math.min(1, p * 4);
          curDim = baseDim * dimFade * exitTf.alpha;
          const lampOn =
            (p >= 0.14 && p < 0.24) ||
            (p >= 0.34 && p < 0.46) ||
            p >= 0.56;
          cutHole = lampOn;
          const sc = p >= 0.56 ? (0.86 + 0.14 * L.easeOutCubic((p - 0.56) / 0.44)) : 0.85;
          curW = baseW * sc;
          curH = baseH * sc;
          lightAlpha = lampOn ? exitTf.alpha : 0;
        } else if (animType === 'fade') {
          curDim = baseDim * p * exitTf.alpha;
          lightAlpha = p * exitTf.alpha;
        } else {
          const ep = L.easeOutCubic(p);
          const sc = 0.2 + 0.8 * ep;
          curW = baseW * sc;
          curH = baseH * sc;
          curDim = baseDim * Math.min(1, p * 2.2) * exitTf.alpha;
          lightAlpha = ep * exitTf.alpha;
        }
      }

      curW = Math.max(12, curW * (exitTf.dScale || 1));
      curH = Math.max(12, curH * (exitTf.dScale || 1));

      if (curDim <= 0.005) continue;

      lightAlpha = L.clamp(safeNum(lightAlpha, 1), 0, 1);
      const beamOrigin = s.beamOrigin || 'none';
      const origPt = beamOrigin !== 'none' ? getBeamOriginCoords(beamOrigin, W, H) : null;
      const cone = origPt && cutHole
        ? computeConeGeometry(origPt.x, origPt.y, cx, cy, s.shape || 'circle', curW, curH)
        : null;

      active.push({
        item: s,
        x: cx,
        y: cy,
        w: curW,
        h: curH,
        dim: curDim,
        cutHole,
        lightAlpha,
        cone
      });
    }

    if (!active.length) return;

    const maxDim = Math.max(...active.map((a) => a.dim));
    const maxFeather = Math.max(...active.map((a) => safeNum(a.item.feather, 28)));
    const maskScale = maxFeather > 0 ? 0.5 : 1;
    const mW = Math.max(1, Math.round(W * maskScale));
    const mH = Math.max(1, Math.round(H * maskScale));
    const mc = ensureSpotlightCanvas(mW, mH);
    const mg = mc.getContext('2d');
    const hasFilter = typeof mg.filter === 'string';
    mg.clearRect(0, 0, mW, mH);

    // 1. Phủ lớp màn đen / tối nền (render ở tỷ lệ 0.5x khi có blur để tăng tốc 4 lần)
    mg.save();
    mg.scale(maskScale, maskScale);
    mg.fillStyle = `rgba(0, 0, 0, ${maxDim.toFixed(3)})`;
    mg.fillRect(0, 0, W, H);

    // 2. Khoét vùng sáng mềm như ánh đèn thực (dùng blur thực trên mặt nạ)
    mg.globalCompositeOperation = 'destination-out';
    for (const a of active) {
      if (!a.cutHole) continue;
      const feather = L.clamp(safeNum(a.item.feather, 28), 0, 64);
      const scaledFeather = feather * maskScale;

      // Nếu bật chùm tia đèn pin, làm sáng nhẹ đường đi của luồng tia trong bóng tối
      if (a.cone) {
        const beamInt = L.clamp(safeNum(a.item.beamIntensity, 48) / 100, 0.05, 1);
        mg.save();
        if (hasFilter && scaledFeather > 0) {
          mg.filter = `blur(${Math.max(4, Math.round(scaledFeather * 0.7))}px)`;
        }
        const cGrad = mg.createLinearGradient(
          a.cone.ox, a.cone.oy,
          a.cone.cx + a.cone.ux * a.cone.targetR,
          a.cone.cy + a.cone.uy * a.cone.targetR
        );
        cGrad.addColorStop(0, `rgba(0,0,0,${(0.32 * beamInt * a.lightAlpha).toFixed(3)})`);
        cGrad.addColorStop(0.65, `rgba(0,0,0,${(0.18 * beamInt * a.lightAlpha).toFixed(3)})`);
        cGrad.addColorStop(1, 'rgba(0,0,0,0)');
        mg.fillStyle = cGrad;
        traceConePolygon(mg, a.cone);
        mg.fill();
        mg.restore();
      }

      // Khoét vùng sáng chính với biên mềm tự nhiên
      mg.save();
      if (scaledFeather > 0) {
        if (hasFilter) {
          mg.filter = `blur(${scaledFeather}px)`;
        } else {
          mg.shadowColor = 'rgba(0, 0, 0, 1)';
          mg.shadowBlur = scaledFeather * 1.4;
        }
      }
      mg.fillStyle = '#000000';
      traceSpotlightShape(mg, a.item.shape || 'circle', a.x, a.y, a.w, a.h);
      mg.fill();
      mg.restore();
    }
    mg.restore();

    // 3. Ghép lớp mặt nạ tối lên khung chính
    g.drawImage(mc, 0, 0, W, H);

    // 4. Vẽ luồng sáng thể tích đèn pin (chùm tia hình nón) & ánh hắt dịu lên đối tượng
    for (const a of active) {
      if (!a.cutHole || a.lightAlpha <= 0.02) continue;
      const [r, gr, b] = hexToRgb(a.item.beamColor || '#fff4d2');
      const beamInt = L.clamp(safeNum(a.item.beamIntensity, 48) / 100, 0, 1);
      const feather = L.clamp(safeNum(a.item.feather, 28), 0, 64);

      // Ánh hắt đèn nhẹ tại tâm vùng chiếu để tạo độ rọi thực
      if (beamInt > 0.02) {
        const glowR = Math.max(a.w, a.h) * 0.62;
        g.save();
        g.globalCompositeOperation = 'screen';
        const radGrad = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, glowR);
        radGrad.addColorStop(0, `rgba(${r},${gr},${b},${(0.22 * beamInt * a.lightAlpha).toFixed(3)})`);
        radGrad.addColorStop(0.55, `rgba(${r},${gr},${b},${(0.08 * beamInt * a.lightAlpha).toFixed(3)})`);
        radGrad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
        g.fillStyle = radGrad;
        g.beginPath();
        g.arc(a.x, a.y, glowR, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      // Chùm tia hình nón chiếu từ mép màn hình vào đối tượng
      if (a.cone && beamInt > 0.02) {
        g.save();
        g.globalCompositeOperation = 'screen';
        if (hasFilter) {
          g.filter = `blur(${Math.max(6, Math.round(feather * 0.55))}px)`;
        }
        const grad = g.createLinearGradient(
          a.cone.ox, a.cone.oy,
          a.cone.cx + a.cone.ux * (a.cone.targetR * 0.85),
          a.cone.cy + a.cone.uy * (a.cone.targetR * 0.85)
        );
        grad.addColorStop(0, `rgba(${r},${gr},${b},${(0.68 * beamInt * a.lightAlpha).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(${r},${gr},${b},${(0.34 * beamInt * a.lightAlpha).toFixed(3)})`);
        grad.addColorStop(0.78, `rgba(${r},${gr},${b},${(0.14 * beamInt * a.lightAlpha).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
        g.fillStyle = grad;
        traceConePolygon(g, a.cone);
        g.fill();
        g.restore();

        // Quầng sáng nhỏ ngay đầu đèn pin ở mép khung hình
        g.save();
        g.globalCompositeOperation = 'screen';
        const srcGlow = g.createRadialGradient(a.cone.ox, a.cone.oy, 0, a.cone.ox, a.cone.oy, 72);
        srcGlow.addColorStop(0, `rgba(${r},${gr},${b},${(0.72 * beamInt * a.lightAlpha).toFixed(3)})`);
        srcGlow.addColorStop(1, `rgba(${r},${gr},${b},0)`);
        g.fillStyle = srcGlow;
        g.beginPath();
        g.arc(a.cone.ox, a.cone.oy, 72, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }

      // Đường dẫn & 2 tay nắm kéo thả trực tiếp A -> B (chỉ hiện lúc chỉnh sửa)
      if (
        isEdit &&
        L.state.selectedType === 'spotlight' &&
        L.state.selectedId === a.item.id &&
        a.item.trackMode === 'pan'
      ) {
        const ax = a.item.x;
        const ay = a.item.y;
        const tx = ax + (Number(a.item.panDx) || 0);
        const ty = ay + (Number(a.item.panDy) || 0);
        const dist = Math.hypot(tx - ax, ty - ay);

        g.save();
        g.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        g.lineWidth = 2.5;
        g.setLineDash([7, 5]);
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(tx, ty);
        g.stroke();
        g.setLineDash([]);

        // Mũi tên chỉ hướng gần điểm B
        if (dist > 28) {
          const ang = Math.atan2(ty - ay, tx - ax);
          const tipX = tx - Math.cos(ang) * 14;
          const tipY = ty - Math.sin(ang) * 14;
          g.fillStyle = '#38bdf8';
          g.beginPath();
          g.moveTo(tipX, tipY);
          g.lineTo(tipX - 11 * Math.cos(ang - 0.45), tipY - 11 * Math.sin(ang - 0.45));
          g.lineTo(tipX - 11 * Math.cos(ang + 0.45), tipY - 11 * Math.sin(ang + 0.45));
          g.closePath();
          g.fill();
        }

        // Tay nắm A (Điểm bắt đầu)
        g.fillStyle = '#f59e0b';
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(ax, ay, 11, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.font = '800 11px "Be Vietnam Pro", sans-serif';
        g.fillStyle = '#09090b';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('A', ax, ay + 0.5);

        // Tay nắm B (Điểm đích)
        g.fillStyle = '#38bdf8';
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(tx, ty, 11, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#09090b';
        g.fillText('B', tx, ty + 0.5);
        g.restore();
      }
    }
  };

  // =========================================================================
  // 4. LỚP VÂN GIẤY / HẠT PHIM TOÀN KHUNG (6 FPS — ĐỒNG NHẤT KHI XUẤT WEBCODECS)
  // =========================================================================
  function getGrainTiles(style) {
    if (grainTileCache.has(style)) return grainTileCache.get(style);
    const size = 160;
    const frames = [];

    for (let f = 0; f < 4; f++) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const tg = c.getContext('2d');
      const imgData = tg.createImageData(size, size);
      const d = imgData.data;
      let seed = (style === 'paper' ? 101 : 509) + f * 7919;

      for (let i = 0; i < d.length; i += 4) {
        const r = L.seededRand(++seed);
        if (style === 'paper') {
          const isWarmLight = r > 0.5;
          d[i] = isWarmLight ? 245 : 38;
          d[i + 1] = isWarmLight ? 236 : 32;
          d[i + 2] = isWarmLight ? 214 : 24;
          d[i + 3] = Math.round(Math.abs(r - 0.5) * 145);
        } else {
          const lum = r > 0.52 ? 255 : 12;
          d[i] = lum;
          d[i + 1] = lum;
          d[i + 2] = lum;
          d[i + 3] = Math.round(Math.abs(r - 0.5) * 190);
        }
      }
      tg.putImageData(imgData, 0, 0);

      if (style === 'paper') {
        tg.strokeStyle = 'rgba(110, 86, 52, 0.24)';
        tg.lineWidth = 0.8;
        for (let k = 0; k < 14; k++) {
          const x = L.seededRand(++seed) * size;
          const y = L.seededRand(++seed) * size;
          const len = 5 + L.seededRand(++seed) * 10;
          const ang = L.seededRand(++seed) * Math.PI * 2;
          tg.beginPath();
          tg.moveTo(x, y);
          tg.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
          tg.stroke();
        }
      } else {
        tg.fillStyle = 'rgba(255, 255, 255, 0.35)';
        for (let k = 0; k < 8; k++) {
          const x = L.seededRand(++seed) * size;
          const y = L.seededRand(++seed) * size;
          tg.fillRect(x, y, 1.5, 1.5);
        }
      }
      frames.push(c);
    }

    grainTileCache.set(style, frames);
    return frames;
  }

  const grainPatternCache = new WeakMap();

  L.drawGlobalGrain = (g, W, H, localT, animating) => {
    const style = L.state && L.state.grainStyle;
    if (!style || style === 'none') return;
    const opa = L.clamp((Number(L.state.grainOpacity) || 10) / 100, 0.02, 0.3);
    const tiles = getGrainTiles(style);
    if (!tiles || !tiles.length) return;

    const frameIdx = animating ? (Math.floor(Math.max(0, localT) * 6) % tiles.length) : 0;
    let ctxMap = grainPatternCache.get(g);
    if (!ctxMap) {
      ctxMap = new Map();
      grainPatternCache.set(g, ctxMap);
    }
    const pKey = `${style}_${frameIdx}`;
    let pat = ctxMap.get(pKey);
    if (!pat) {
      pat = g.createPattern(tiles[frameIdx], 'repeat');
      if (!pat) return;
      ctxMap.set(pKey, pat);
    }

    g.save();
    g.globalAlpha = opa;
    g.fillStyle = pat;
    g.fillRect(0, 0, W, H);
    g.restore();
  };

  L.releaseEffectsCanvases = () => {
    if (spotlightCanvas) {
      spotlightCanvas.width = 0;
      spotlightCanvas.height = 0;
      spotlightCanvas = null;
    }
  };

  // =========================================================================
  // 5. BẢNG CHỈNH SPOTLIGHT TRONG INSPECTOR (TAB ĐƯỜNG)
  // =========================================================================
  L.renderSpotlightInspectorPanel = (sc, dur, exitOptsFn) => {
    const selSpt = L.state.selectedType === 'spotlight'
      ? (sc.spotlights || []).find((s) => s.id === L.state.selectedId) || null
      : null;
    if (!selSpt) return '';

    const targets = listTrackableTargets(sc);
    const trackMode = selSpt.trackMode || 'none';
    const animDur = typeof selSpt.animDuration === 'number' ? selSpt.animDuration : 0.9;
    const panDur = typeof selSpt.panDuration === 'number' ? selSpt.panDuration : 2.0;
    const beamOrigin = selSpt.beamOrigin || 'none';
    const beamInt = typeof selSpt.beamIntensity === 'number' ? selSpt.beamIntensity : 48;

    return `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-amber-400/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-amber-300 text-xs flex items-center gap-1.5">${L.ico('flare', 'ic-sm')} Đèn Rọi / Đèn Pin (Spotlight)</span>
          <div class="flex items-center gap-1">
            <button id="btnDupSpt" title="Nhân bản đèn rọi" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelSpt" title="Xóa đèn rọi" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          <div>
            <label class="block text-[10px] text-zinc-400 mb-0.5">Hình dạng vùng sáng</label>
            <select id="selSptShape" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${L.SPOTLIGHT_SHAPES.map((sh) => `<option value="${sh.id}" ${(selSpt.shape || 'circle') === sh.id ? 'selected' : ''}>${sh.label}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[10px] text-zinc-400 mb-0.5">Hiệu ứng bật / dẫn mắt</label>
            <select id="selSptAnim" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${L.SPOTLIGHT_ANIMS.map((an) => `<option value="${an.id}" ${(selSpt.anim || 'expand') === an.id ? 'selected' : ''}>${an.label}</option>`).join('')}
            </select>
          </div>
        </div>

        <div>
          <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian hiệu ứng mở / thu nhỏ</span><b id="valSptAnimDur" class="text-amber-300">${animDur.toFixed(2)}s</b></div>
          <input id="rngSptAnimDur" type="range" min="0.25" max="3.0" step="0.05" value="${animDur}" class="w-full" />
        </div>

        <div class="p-2 rounded-lg bg-zinc-900/90 border border-amber-500/25 space-y-1.5">
          <label class="block text-[10px] text-amber-300 font-semibold">Chùm tia đèn pin hình nón</label>
          <select id="selSptBeamOrigin" class="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px]">
            ${L.SPOTLIGHT_BEAM_ORIGINS.map((bo) => `<option value="${bo.id}" ${beamOrigin === bo.id ? 'selected' : ''}>${bo.label}</option>`).join('')}
          </select>
          <div class="grid grid-cols-3 gap-2 items-center">
            <div>
              <span class="block text-[10px] text-zinc-400 mb-0.5">Màu ánh đèn</span>
              <input id="inpSptBeamCol" type="color" value="${selSpt.beamColor || '#fff4d2'}" class="w-full h-7 rounded bg-transparent cursor-pointer" />
            </div>
            <div class="col-span-2">
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Cường độ sáng / tia</span><b id="valSptBeamInt" class="text-amber-300">${beamInt}%</b></div>
              <input id="rngSptBeamInt" type="range" min="0" max="100" step="2" value="${beamInt}" class="w-full" />
            </div>
          </div>
        </div>

        <div class="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-1.5">
          <label class="block text-[10px] text-sky-300 font-semibold">Chế độ lia đèn pin</label>
          <select id="selSptTrack" class="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px]">
            <option value="none" ${trackMode === 'none' ? 'selected' : ''}>Đứng yên tại chỗ</option>
            <option value="follow" ${trackMode === 'follow' ? 'selected' : ''}>Tự động lia bám theo đối tượng</option>
            <option value="pan" ${trackMode === 'pan' ? 'selected' : ''}>Lia đèn pin tự do từ A → B</option>
          </select>

          ${trackMode === 'follow' ? `
            <select id="selSptTarget" class="w-full px-2 py-1 rounded bg-zinc-950 border border-sky-500/40 text-[11px] text-sky-100">
              <option value="">-- Chọn đối tượng cần rọi theo --</option>
              ${targets.map((tg) => `<option value="${L.escapeHtml(tg.key)}" ${selSpt.targetKey === tg.key ? 'selected' : ''}>${L.escapeHtml(tg.label)}</option>`).join('')}
            </select>
          ` : ''}

          ${trackMode === 'pan' ? `
            <div class="grid grid-cols-3 gap-1 text-[10px] font-bold">
              <button data-panpre="lr" class="spt-pan-pre py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-500/40 text-sky-200">Trái → Phải</button>
              <button data-panpre="rl" class="spt-pan-pre py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-500/40 text-sky-200">Phải → Trái</button>
              <button data-panpre="diag" class="spt-pan-pre py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-500/40 text-sky-200">Chéo góc</button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu X</span><b id="valSptStartX" class="text-amber-300">${Math.round(selSpt.x)}px</b></div>
                <input id="rngSptStartX" type="range" min="0" max="${L.state.width}" step="10" value="${Math.round(selSpt.x)}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu Y</span><b id="valSptStartY" class="text-amber-300">${Math.round(selSpt.y)}px</b></div>
                <input id="rngSptStartY" type="range" min="0" max="${L.state.height}" step="10" value="${Math.round(selSpt.y)}" class="w-full" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Lia X</span><b id="valSptPanX" class="text-sky-300">${selSpt.panDx || 0}px</b></div>
                <input id="rngSptPanX" type="range" min="${-L.state.width}" max="${L.state.width}" step="10" value="${selSpt.panDx || 0}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Lia Y</span><b id="valSptPanY" class="text-sky-300">${selSpt.panDy || 0}px</b></div>
                <input id="rngSptPanY" type="range" min="${-L.state.height}" max="${L.state.height}" step="10" value="${selSpt.panDy || 0}" class="w-full" />
              </div>
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian lia</span><b id="valSptPanDur" class="text-sky-300">${panDur.toFixed(1)}s</b></div>
              <input id="rngSptPanDur" type="range" min="0.3" max="${Math.max(6, dur)}" step="0.1" value="${panDur}" class="w-full" />
            </div>
          ` : ''}
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valSptW" class="text-amber-300">${selSpt.w || 280}px</b></div>
            <input id="rngSptW" type="range" min="40" max="${L.state.width - 20}" step="8" value="${selSpt.w || 280}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valSptH" class="text-amber-300">${selSpt.h || 280}px</b></div>
            <input id="rngSptH" type="range" min="40" max="${L.state.height - 20}" step="8" value="${selSpt.h || 280}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Độ tối nền</span><b id="valSptDim">${selSpt.dimOpacity ?? 78}%</b></div>
            <input id="rngSptDim" type="range" min="25" max="96" step="2" value="${selSpt.dimOpacity ?? 78}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Mềm viền sáng</span><b id="valSptFea">${selSpt.feather ?? 28}px</b></div>
            <input id="rngSptFea" type="range" min="0" max="64" step="2" value="${selSpt.feather ?? 28}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valSptStart">${(selSpt.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngSptStart" type="range" min="0" max="${dur}" step="0.1" value="${selSpt.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valSptExit">${(selSpt.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngSptExit" type="range" min="0" max="${dur}" step="0.1" value="${selSpt.exitTime ?? dur}" class="w-full" />
          </div>
        </div>
        <select id="selSptExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
          ${exitOptsFn(selSpt.exitEffect || 'fade')}
        </select>
      </div>
    `;
  };

  let sptPanBound = false;
  let sptPanDrag = null;

  function ensureSpotlightPanDrag() {
    if (sptPanBound) return;
    const canvas = document.getElementById('stageCanvas');
    if (!canvas) return;
    sptPanBound = true;

    const toLogical = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: ((e.clientX - rect.left) / rect.width) * L.state.width,
        y: ((e.clientY - rect.top) / rect.height) * L.state.height
      };
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (!L.state || L.state.isPlaying || L.state.isExporting || L.state.scrubPreview) return;
      if (L.state.pickingFocus || L.state.pickingKeyframeId) return;
      if (L.state.selectedType !== 'spotlight' || !L.state.selectedId) return;

      const sc = L.getActiveScene && L.getActiveScene();
      const s = sc && (sc.spotlights || []).find((x) => x.id === L.state.selectedId);
      if (!s || s.hidden || s.locked || s.trackMode !== 'pan') return;

      const pt = toLogical(e);
      if (!pt) return;

      const ax = s.x;
      const ay = s.y;
      const bx = ax + (Number(s.panDx) || 0);
      const by = ay + (Number(s.panDy) || 0);

      const hitB = L.getTouchHitRadius ? L.getTouchHitRadius(18, e) : 18;
      // Ưu tiên bắt điểm B trước (hữu ích khi B đang trùng A)
      if (Math.hypot(pt.x - bx, pt.y - by) <= hitB) {
        e.preventDefault();
        e.stopImmediatePropagation();
        sptPanDrag = { mode: 'B', s, moved: false };
        document.body.style.cursor = 'grabbing';
        return;
      }
      const hitA = L.getTouchHitRadius ? L.getTouchHitRadius(16, e) : 16;
      if (Math.hypot(pt.x - ax, pt.y - ay) <= hitA) {
        e.preventDefault();
        e.stopImmediatePropagation();
        sptPanDrag = { mode: 'A', s, endBx: bx, endBy: by, moved: false };
        document.body.style.cursor = 'grabbing';
        return;
      }
    }, true);

    window.addEventListener('pointermove', (e) => {
      if (!sptPanDrag) return;
      const pt = toLogical(e);
      if (!pt) return;
      const s = sptPanDrag.s;
      sptPanDrag.moved = true;

      if (sptPanDrag.mode === 'B') {
        s.panDx = Math.round(pt.x - s.x);
        s.panDy = Math.round(pt.y - s.y);
      } else {
        s.x = L.clamp(Math.round(pt.x), 0, L.state.width);
        s.y = L.clamp(Math.round(pt.y), 0, L.state.height);
        s.panDx = Math.round(sptPanDrag.endBx - s.x);
        s.panDy = Math.round(sptPanDrag.endBy - s.y);
      }

      const syncEl = (id, val, suffix = '') => {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.tagName === 'INPUT') el.value = String(val);
        else el.textContent = val + suffix;
      };
      syncEl('valSptStartX', Math.round(s.x), 'px');
      syncEl('rngSptStartX', Math.round(s.x));
      syncEl('valSptStartY', Math.round(s.y), 'px');
      syncEl('rngSptStartY', Math.round(s.y));
      syncEl('valSptPanX', s.panDx, 'px');
      syncEl('rngSptPanX', s.panDx);
      syncEl('valSptPanY', s.panDy, 'px');
      syncEl('rngSptPanY', s.panDy);

      if (L.requestRender) L.requestRender();
    });

   const endPanDrag = () => {
      if (!sptPanDrag) return;
      const moved = sptPanDrag.moved;
      sptPanDrag = null;
      document.body.style.cursor = '';
      if (moved && L.commitHistory) L.commitHistory();
    };
    window.addEventListener('pointerup', endPanDrag);
    window.addEventListener('pointercancel', endPanDrag);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureSpotlightPanDrag);
  } else {
    ensureSpotlightPanDrag();
  }

  L.bindSpotlightInspectorEvents = (sc, blockIfLocked) => {
    ensureSpotlightPanDrag();
    const selSpt = L.state.selectedType === 'spotlight'
      ? (sc.spotlights || []).find((s) => s.id === L.state.selectedId) || null
      : null;
    if (!selSpt) return;

    document.getElementById('btnDupSpt').onclick = () => {
      const copy = JSON.parse(JSON.stringify(selSpt));
      copy.id = L.uid('spt');
      copy.locked = false;
      copy.x += 28; copy.y += 28;
      sc.spotlights.push(copy);
      L.commitHistory();
      L.selectElement('spotlight', copy.id, 'red');
      L.showToast('Đã nhân bản đèn rọi');
    };
    document.getElementById('btnDelSpt').onclick = () => {
      if (blockIfLocked(selSpt)) return;
      sc.spotlights = sc.spotlights.filter((s) => s.id !== selSpt.id);
      L.state.selectedType = 'scene'; L.state.selectedId = null;
      L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
    };

    document.getElementById('selSptShape').onchange = (e) => {
      selSpt.shape = e.target.value;
      if (selSpt.shape === 'circle') {
        const s = Math.round((selSpt.w + selSpt.h) / 2);
        selSpt.w = s;
        selSpt.h = s;
      }
      L.commitHistory(); L.renderInspector(); L.requestRender();
    };
    document.getElementById('selSptAnim').onchange = (e) => { selSpt.anim = e.target.value; L.commitHistory(); L.requestRender(); };
    document.getElementById('rngSptAnimDur').oninput = (e) => {
      selSpt.animDuration = parseFloat(e.target.value);
      document.getElementById('valSptAnimDur').textContent = selSpt.animDuration.toFixed(2) + 's';
      L.requestRender();
    };
    document.getElementById('rngSptAnimDur').onchange = () => L.commitHistory();

    document.getElementById('selSptBeamOrigin').onchange = (e) => {
      selSpt.beamOrigin = e.target.value;
      L.commitHistory(); L.requestRender();
    };
    document.getElementById('inpSptBeamCol').oninput = (e) => {
      selSpt.beamColor = e.target.value;
      L.requestRender();
    };
    document.getElementById('inpSptBeamCol').onchange = () => L.commitHistory();
    document.getElementById('rngSptBeamInt').oninput = (e) => {
      selSpt.beamIntensity = parseInt(e.target.value, 10);
      document.getElementById('valSptBeamInt').textContent = selSpt.beamIntensity + '%';
      L.requestRender();
    };
    document.getElementById('rngSptBeamInt').onchange = () => L.commitHistory();

    document.getElementById('selSptTrack').onchange = (e) => {
      selSpt.trackMode = e.target.value;
      if (selSpt.trackMode === 'follow' && !selSpt.targetKey) {
        const list = listTrackableTargets(sc);
        if (list.length) selSpt.targetKey = list[0].key;
      }
      L.commitHistory(); L.renderInspector(); L.requestRender();
    };

    const selTarget = document.getElementById('selSptTarget');
    if (selTarget) {
      selTarget.onchange = (e) => {
        selSpt.targetKey = e.target.value;
        L.commitHistory(); L.requestRender();
      };
    }

    const rngPanX = document.getElementById('rngSptPanX');
    if (rngPanX) {
      document.querySelectorAll('.spt-pan-pre').forEach((btn) => {
        btn.onclick = () => {
          const W = L.state.width || 1280;
          const H = L.state.height || 720;
          const pre = btn.dataset.panpre;
          if (pre === 'lr') {
            selSpt.x = Math.round(W * 0.12);
            selSpt.y = Math.round(H * 0.5);
            selSpt.panDx = Math.round(W * 0.76);
            selSpt.panDy = 0;
          } else if (pre === 'rl') {
            selSpt.x = Math.round(W * 0.88);
            selSpt.y = Math.round(H * 0.5);
            selSpt.panDx = -Math.round(W * 0.76);
            selSpt.panDy = 0;
          } else if (pre === 'diag') {
            selSpt.x = Math.round(W * 0.14);
            selSpt.y = Math.round(H * 0.22);
            selSpt.panDx = Math.round(W * 0.72);
            selSpt.panDy = Math.round(H * 0.56);
          }
          L.commitHistory();
          L.renderInspector();
          L.requestRender();
        };
      });

      document.getElementById('rngSptStartX').oninput = (e) => {
        selSpt.x = parseInt(e.target.value, 10);
        document.getElementById('valSptStartX').textContent = selSpt.x + 'px';
        L.requestRender();
      };
      document.getElementById('rngSptStartX').onchange = () => L.commitHistory();
      document.getElementById('rngSptStartY').oninput = (e) => {
        selSpt.y = parseInt(e.target.value, 10);
        document.getElementById('valSptStartY').textContent = selSpt.y + 'px';
        L.requestRender();
      };
      document.getElementById('rngSptStartY').onchange = () => L.commitHistory();

      rngPanX.oninput = (e) => { selSpt.panDx = parseInt(e.target.value, 10); document.getElementById('valSptPanX').textContent = selSpt.panDx + 'px'; L.requestRender(); };
      rngPanX.onchange = () => L.commitHistory();
      document.getElementById('rngSptPanY').oninput = (e) => { selSpt.panDy = parseInt(e.target.value, 10); document.getElementById('valSptPanY').textContent = selSpt.panDy + 'px'; L.requestRender(); };
      document.getElementById('rngSptPanY').onchange = () => L.commitHistory();
      document.getElementById('rngSptPanDur').oninput = (e) => { selSpt.panDuration = parseFloat(e.target.value); document.getElementById('valSptPanDur').textContent = selSpt.panDuration.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngSptPanDur').onchange = () => L.commitHistory();
    }

    document.getElementById('rngSptW').oninput = (e) => { selSpt.w = parseInt(e.target.value, 10); document.getElementById('valSptW').textContent = selSpt.w + 'px'; L.requestRender(); };
    document.getElementById('rngSptW').onchange = () => L.commitHistory();
    document.getElementById('rngSptH').oninput = (e) => { selSpt.h = parseInt(e.target.value, 10); document.getElementById('valSptH').textContent = selSpt.h + 'px'; L.requestRender(); };
    document.getElementById('rngSptH').onchange = () => L.commitHistory();
    document.getElementById('rngSptDim').oninput = (e) => { selSpt.dimOpacity = parseInt(e.target.value, 10); document.getElementById('valSptDim').textContent = selSpt.dimOpacity + '%'; L.requestRender(); };
    document.getElementById('rngSptDim').onchange = () => L.commitHistory();
    document.getElementById('rngSptFea').oninput = (e) => { selSpt.feather = parseInt(e.target.value, 10); document.getElementById('valSptFea').textContent = selSpt.feather + 'px'; L.requestRender(); };
    document.getElementById('rngSptFea').onchange = () => L.commitHistory();
    document.getElementById('rngSptStart').oninput = (e) => { selSpt.startTime = parseFloat(e.target.value); document.getElementById('valSptStart').textContent = selSpt.startTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngSptStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('rngSptExit').oninput = (e) => { selSpt.exitTime = parseFloat(e.target.value); document.getElementById('valSptExit').textContent = selSpt.exitTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngSptExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('selSptExit').onchange = (e) => { selSpt.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
  };
  // =========================================================================
  // 6. HIỆU ỨNG ĐỘNG: FACE DETECTION (KHÓA MỤC TIÊU) & RIPPLE (SÓNG LAN TỎA)
  // =========================================================================
  L.addMotionFxToActiveScene = (kind = 'face_detect') => {
    const sc = L.getActiveScene();
    sc.motionFx = sc.motionFx || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const isFace = kind === 'face_detect';
    const item = {
      id: L.uid('mfx'),
      kind, // 'face_detect' | 'ripple'
      label: isFace ? 'SUBJECT #01' : 'Tâm điểm',
      x: Math.round(W / 2),
      y: Math.round(H / 2),
      w: isFace ? 180 : 220,
      h: isFace ? 210 : 220,
      color: isFace ? '#22c55e' : '#ef4444',
      speed: 1.2,
      rings: 3,
      showScanline: true,
      startTime: 0.5,
      exitEffect: 'fade',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.motionFx.push(item);
    L.commitHistory();
    L.selectElement('motionfx', item.id, 'red');
    L.showToast(isFace ? 'Đã thêm khung Face Detection (kéo vào mặt nhân vật)' : 'Đã thêm hiệu ứng Sóng lan tỏa (Ripple)');
  };

  L.drawMotionFx = (g, scene, localT, animating, dur, W, H) => {
    for (const fx of (scene.motionFx || [])) {
      if (fx.hidden) continue;
      const startT = fx.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(fx, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

    const t = Math.max(0, animating ? (localT - startT) : 0.8);
      const col = fx.color || (fx.kind === 'face_detect' ? '#22c55e' : '#ef4444');
      const [cr, cg, cb] = hexToRgb(col);
      const cx = safeNum(fx.x, W / 2) + safeNum(exitTf.dx, 0);
      const cy = safeNum(fx.y, H / 2) + safeNum(exitTf.dy, 0);
      const fw = Math.max(40, safeNum(fx.w, 180) * safeNum(exitTf.dScale, 1));
      const fh = Math.max(40, safeNum(fx.h, 180) * safeNum(exitTf.dScale, 1));

      g.save();
      g.globalAlpha = L.clamp(safeNum(exitTf.alpha, 1), 0, 1);

      if (fx.kind === 'face_detect') {
        // Hoạt ảnh khóa mục tiêu: 4 góc co từ 1.45x vào đúng khung 1.0x
        const lockP = animating ? L.easeOutBack(L.clamp(t / 0.45, 0, 1)) : 1;
        const scLock = 1.45 - 0.45 * lockP;
        const bw = fw * scLock;
        const bh = fh * scLock;
        const x0 = cx - bw / 2;
        const y0 = cy - bh / 2;
        const arm = Math.min(28, Math.min(bw, bh) * 0.24);

        // Nền tint siêu nhẹ
        g.fillStyle = `rgba(${cr},${cg},${cb},0.1)`;
        g.fillRect(x0, y0, bw, bh);

        // 4 ngoặc góc HUD
        g.strokeStyle = col;
        g.lineWidth = 3.5;
        g.lineCap = 'square';
        g.shadowColor = col;
        g.shadowBlur = 10;
        g.beginPath();
        // Trên-trái
        g.moveTo(x0, y0 + arm); g.lineTo(x0, y0); g.lineTo(x0 + arm, y0);
        // Trên-phải
        g.moveTo(x0 + bw - arm, y0); g.lineTo(x0 + bw, y0); g.lineTo(x0 + bw, y0 + arm);
        // Dưới-phải
        g.moveTo(x0 + bw, y0 + bh - arm); g.lineTo(x0 + bw, y0 + bh); g.lineTo(x0 + bw - arm, y0 + bh);
        // Dưới-trái
        g.moveTo(x0 + arm, y0 + bh); g.lineTo(x0, y0 + bh); g.lineTo(x0, y0 + bh - arm);
        g.stroke();
        g.shadowBlur = 0;

        // Tia quét laser chạy lên xuống trong khung
        if (fx.showScanline !== false) {
          const spd = Math.max(0.3, safeNum(fx.speed, 1.2));
          const scanFrac = (Math.sin(t * spd * Math.PI * 1.4 - Math.PI / 2) + 1) / 2;
          const scanY = y0 + 6 + scanFrac * Math.max(4, bh - 12);
          const sGrad = g.createLinearGradient(x0, scanY - 14, x0, scanY + 14);
          sGrad.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
          sGrad.addColorStop(0.5, `rgba(${cr},${cg},${cb},0.55)`);
          sGrad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
          g.fillStyle = sGrad;
          g.fillRect(x0 + 2, scanY - 14, bw - 4, 28);

          g.strokeStyle = col;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(x0 + 2, scanY);
          g.lineTo(x0 + bw - 2, scanY);
          g.stroke();
        }

        // Nhãn định danh phía trên khung
        if (fx.label && fx.label.trim()) {
          const lbl = fx.label.trim();
          g.font = '800 13px "Be Vietnam Pro", monospace';
          const tw = g.measureText(lbl).width;
          const tagW = tw + 26;
          const tagH = 24;
          const ty = y0 - tagH - 6;

          g.fillStyle = 'rgba(9, 9, 11, 0.9)';
          g.strokeStyle = col;
          g.lineWidth = 1.5;
          L.drawRoundRectPath(g, x0, ty, tagW, tagH, 5);
          g.fill();
          g.stroke();

          // Chấm trạng thái nhấp nháy
          const blink = !animating || Math.floor(t * 4) % 2 === 0;
          g.fillStyle = blink ? col : '#ffffff';
          g.beginPath();
          g.arc(x0 + 11, ty + tagH / 2, 3.5, 0, Math.PI * 2);
          g.fill();

          g.fillStyle = '#fafafa';
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillText(lbl, x0 + 20, ty + tagH / 2 + 0.5);
        }
      } else {
        // RIPPLE EFFECT: Vòng sóng lan tỏa đồng tâm
        const maxR = Math.max(24, Math.min(fw, fh) / 2);
        const rings = L.clamp(parseInt(fx.rings, 10) || 3, 1, 6);
        const spd = Math.max(0.25, Number(fx.speed) || 1.2);

        for (let i = 0; i < rings; i++) {
          const phase = ((t * spd * 0.55) + i / rings) % 1;
          const r = 8 + phase * (maxR - 8);
          const alpha = Math.pow(1 - phase, 1.35);

          g.save();
          g.globalAlpha = L.clamp(exitTf.alpha * alpha * 0.85, 0, 1);
          g.strokeStyle = col;
          g.lineWidth = Math.max(1.5, 4.5 * (1 - phase));
          g.beginPath();
          g.arc(cx, cy, r, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        // Chấm lõi phát sáng ở tâm
        g.fillStyle = col;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(cx, cy, 8, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        if (fx.label && fx.label.trim()) {
          g.font = '700 14px "Be Vietnam Pro", sans-serif';
          const tw = g.measureText(fx.label).width;
          g.fillStyle = 'rgba(9, 9, 11, 0.88)';
          g.strokeStyle = col;
          g.lineWidth = 1.5;
          L.drawRoundRectPath(g, cx - tw / 2 - 10, cy + 16, tw + 20, 24, 6);
          g.fill();
          g.stroke();
          g.fillStyle = '#fafafa';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(fx.label, cx, cy + 28);
        }
      }

      g.restore();
    }
  };

  L.renderMotionFxInspectorPanel = (sc, dur, exitOptsFn) => {
    const sel = L.state.selectedType === 'motionfx'
      ? (sc.motionFx || []).find((x) => x.id === L.state.selectedId) || null
      : null;
    if (!sel) return '';
    const isFace = sel.kind === 'face_detect';

    return `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-emerald-400/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-emerald-300 text-xs flex items-center gap-1.5">
            ${L.ico(isFace ? 'face_retouching_natural' : 'radar', 'ic-sm')}
            ${isFace ? 'Khung Face Detection' : 'Sóng Lan Tỏa (Ripple)'}
          </span>
          <div class="flex items-center gap-1">
            <button id="btnDupMfx" title="Nhân bản" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelMfx" title="Xóa" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>
        <input id="inpMfxLabel" type="text" value="${L.escapeHtml(sel.label || '')}" placeholder="Nhãn hiển thị (để trống nếu không cần)..."
          class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white" />
        <div class="grid grid-cols-3 gap-1.5 items-center">
          <input id="inpMfxCol" type="color" value="${sel.color || '#22c55e'}" class="w-full h-7 rounded bg-transparent cursor-pointer" />
          <div class="col-span-2">
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Tốc độ quét / sóng</span><b id="valMfxSpd" class="text-emerald-300">${(sel.speed || 1.2).toFixed(1)}x</b></div>
            <input id="rngMfxSpd" type="range" min="0.3" max="3.0" step="0.1" value="${sel.speed || 1.2}" class="w-full" />
          </div>
        </div>
        ${isFace ? `
          <label class="flex items-center gap-1.5 text-[11px] text-zinc-300 cursor-pointer">
            <input id="chkMfxScan" type="checkbox" ${sel.showScanline !== false ? 'checked' : ''} /> Hiện tia quét laser bên trong khung
          </label>
        ` : `
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Số vòng sóng</span><b id="valMfxRings" class="text-emerald-300">${sel.rings || 3}</b></div>
            <input id="rngMfxRings" type="range" min="1" max="6" step="1" value="${sel.rings || 3}" class="w-full" />
          </div>
        `}
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valMfxW">${sel.w || 180}px</b></div>
            <input id="rngMfxW" type="range" min="50" max="${L.state.width - 40}" step="8" value="${sel.w || 180}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valMfxH">${sel.h || 180}px</b></div>
            <input id="rngMfxH" type="range" min="50" max="${L.state.height - 40}" step="8" value="${sel.h || 180}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valMfxStart">${(sel.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngMfxStart" type="range" min="0" max="${dur}" step="0.1" value="${sel.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valMfxExit">${(sel.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngMfxExit" type="range" min="0" max="${dur}" step="0.1" value="${sel.exitTime ?? dur}" class="w-full" />
          </div>
        </div>
        <select id="selMfxExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
          ${exitOptsFn(sel.exitEffect || 'fade')}
        </select>
      </div>
    `;
  };

  L.bindMotionFxInspectorEvents = (sc, blockIfLocked) => {
    const sel = L.state.selectedType === 'motionfx'
      ? (sc.motionFx || []).find((x) => x.id === L.state.selectedId) || null
      : null;
    if (!sel) return;

    document.getElementById('btnDupMfx').onclick = () => {
      const copy = JSON.parse(JSON.stringify(sel));
      copy.id = L.uid('mfx'); copy.locked = false; copy.x += 24; copy.y += 24;
      sc.motionFx.push(copy); L.commitHistory(); L.selectElement('motionfx', copy.id, 'red');
    };
    document.getElementById('btnDelMfx').onclick = () => {
      if (blockIfLocked(sel)) return;
      sc.motionFx = sc.motionFx.filter((x) => x.id !== sel.id);
      L.state.selectedType = 'scene'; L.state.selectedId = null;
      L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
    };
    document.getElementById('inpMfxLabel').oninput = (e) => { sel.label = e.target.value; L.updateElementRowLabel(sel.id, sel.label || sel.kind); L.requestRender(); };
    document.getElementById('inpMfxLabel').onchange = () => L.commitHistory();
    document.getElementById('inpMfxCol').oninput = (e) => { sel.color = e.target.value; L.requestRender(); };
    document.getElementById('inpMfxCol').onchange = () => L.commitHistory();
    document.getElementById('rngMfxSpd').oninput = (e) => { sel.speed = parseFloat(e.target.value); document.getElementById('valMfxSpd').textContent = sel.speed.toFixed(1) + 'x'; L.requestRender(); };
    document.getElementById('rngMfxSpd').onchange = () => L.commitHistory();
    const chkScan = document.getElementById('chkMfxScan');
    if (chkScan) chkScan.onchange = (e) => { sel.showScanline = e.target.checked; L.commitHistory(); L.requestRender(); };
    const rngRings = document.getElementById('rngMfxRings');
    if (rngRings) {
      rngRings.oninput = (e) => { sel.rings = parseInt(e.target.value, 10); document.getElementById('valMfxRings').textContent = String(sel.rings); L.requestRender(); };
      rngRings.onchange = () => L.commitHistory();
    }
    document.getElementById('rngMfxW').oninput = (e) => { sel.w = parseInt(e.target.value, 10); document.getElementById('valMfxW').textContent = sel.w + 'px'; L.requestRender(); };
    document.getElementById('rngMfxW').onchange = () => L.commitHistory();
    document.getElementById('rngMfxH').oninput = (e) => { sel.h = parseInt(e.target.value, 10); document.getElementById('valMfxH').textContent = sel.h + 'px'; L.requestRender(); };
    document.getElementById('rngMfxH').onchange = () => L.commitHistory();
    document.getElementById('rngMfxStart').oninput = (e) => { sel.startTime = parseFloat(e.target.value); document.getElementById('valMfxStart').textContent = sel.startTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngMfxStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('rngMfxExit').oninput = (e) => { sel.exitTime = parseFloat(e.target.value); document.getElementById('valMfxExit').textContent = sel.exitTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngMfxExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('selMfxExit').onchange = (e) => { sel.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
  };
})();