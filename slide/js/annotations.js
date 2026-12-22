(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});
  const routeImgCache = new Map();

  function getRoutePointImage(dataUrl) {
    if (!dataUrl) return null;
    let img = routeImgCache.get(dataUrl);
    if (img) return (img.complete && img.naturalWidth > 0) ? img : null;
    img = new Image();
    img.onload = () => { if (L.requestRender) L.requestRender(); };
    img.src = dataUrl;
    routeImgCache.set(dataUrl, img);
    return null;
  }

  function compressRoutePointImage(file, maxDim = 180) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.naturalWidth, h = img.naturalHeight;
          if (Math.max(w, h) > maxDim) {
            const r = maxDim / Math.max(w, h);
            w = Math.max(1, Math.round(w * r));
            h = Math.max(1, Math.round(h * r));
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const g = c.getContext('2d');
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          g.drawImage(img, 0, 0, w, h);
          const isPng = /png|webp/i.test(file.type || file.name);
          const out = c.toDataURL(isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : 0.85);
          c.width = 0; c.height = 0;
          resolve(out);
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // 1. TẠO MỚI MŨI TÊN CONG CHÚ THÍCH & LỘ TRÌNH BẢN ĐỒ
  // =========================================================================
  L.addCalloutToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.callouts = sc.callouts || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const off = (sc.callouts.length % 4) * 28;
    const x1 = Math.round(W * 0.28 + off);
    const y1 = Math.round(H * 0.34 + off);
    const x2 = Math.round(W * 0.56 + off);
    const y2 = Math.round(H * 0.52 + off);
    const item = {
      id: L.uid('cal'),
      label: 'Chú thích nổi bật',
      x1, y1,
      x2, y2,
      cx: Math.round((x1 + x2) / 2 + 40),
      cy: Math.round((y1 + y2) / 2 - 90),
      color: '#f59e0b',
      width: 4,
      style: 'solid', // 'solid' | 'dashed'
      startTime: 0.6,
      drawDuration: 0.7,
      fontSize: 18,
      labelMaxWidth: 280,
      labelStartTime: 0.4,
      labelExitTime: sc.duration,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.callouts.push(item);
    L.commitHistory();
    L.selectElement('callout', item.id, 'red');
    L.showToast('Đã thêm mũi tên cong chú thích (kéo 3 chấm trên Canvas để uốn)');
  };

  L.addRouteToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.routes = sc.routes || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const idx = sc.routes.length + 1;
    const item = {
      id: L.uid('rte'),
      name: `Lộ trình #${idx}`,
      points: [
        { x: Math.round(W * 0.2), y: Math.round(H * 0.62), label: 'Khởi hành' },
        { x: Math.round(W * 0.48), y: Math.round(H * 0.36), label: 'Trạm giữa' },
        { x: Math.round(W * 0.78), y: Math.round(H * 0.54), label: 'Đích đến' }
      ],
      color: '#ef4444',
      width: 5,
      style: 'dashed', // 'dashed' | 'solid' | 'dotted'
      smooth: true,
      marker: 'plane', // 'plane' | 'car' | 'ship' | 'dot' | 'none'
      fontSize: 15,
      labelTiming: 'on_reach', // 'before' | 'on_reach' | 'after'
      labelDelay: 0.3,
      imgSize: 54,
      startTime: 0.6,
      drawDuration: 2.2,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.routes.push(item);
    L.commitHistory();
    L.selectElement('route', item.id, 'red');
    L.showToast('Đã thêm lộ trình bản đồ (kéo từng điểm chặng trên Canvas)');
  };

  // =========================================================================
  // 2. BỘ VẼ CANVAS (LỘ TRÌNH BẢN ĐỒ & MŨI TÊN CONG)
  // =========================================================================
  function sampleRoutePoints(pts, smooth) {
    if (!pts || pts.length < 2) return [];
    const out = [];
    const subSteps = 22;

    if (!smooth || pts.length === 2) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        for (let s = 0; s < subSteps; s++) {
          const t = s / subSteps;
          out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        }
      }
      out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
      return out;
    }

    // Nội suy đường cong mượt qua trung điểm các đoạn
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = i === 0 ? pts[0] : { x: (pts[i - 1].x + pts[i].x) / 2, y: (pts[i - 1].y + pts[i].y) / 2 };
      const p1 = pts[i];
      const p2 = i === pts.length - 2 ? pts[pts.length - 1] : { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
      if (i === 0) {
        segs.push({ a: pts[0], c: pts[0], b: p2, linear: true });
      } else {
        segs.push({ a: p0, c: p1, b: p2, linear: false });
      }
    }

    for (const seg of segs) {
      for (let s = 0; s < subSteps; s++) {
        const t = s / subSteps;
        if (seg.linear) {
          out.push({ x: seg.a.x + (seg.b.x - seg.a.x) * t, y: seg.a.y + (seg.b.y - seg.a.y) * t });
        } else {
          const inv = 1 - t;
          out.push({
            x: inv * inv * seg.a.x + 2 * inv * t * seg.c.x + t * t * seg.b.x,
            y: inv * inv * seg.a.y + 2 * inv * t * seg.c.y + t * t * seg.b.y
          });
        }
      }
    }
    const last = pts[pts.length - 1];
    out.push({ x: last.x, y: last.y });
    return out;
  }

  function drawRouteMarker(g, kind, x, y, ang, color) {
    if (!kind || kind === 'none') return;
    g.save();
    g.translate(x, y);

    if (kind === 'dot') {
      g.fillStyle = color || '#ef4444';
      g.globalAlpha *= 0.28;
      g.beginPath();
      g.arc(0, 0, 16, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      g.fillStyle = '#ffffff';
      g.strokeStyle = color || '#ef4444';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(0, 0, 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
      return;
    }

    g.rotate(ang);
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 3;

    if (kind === 'plane') {
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#09090b';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(16, 0);
      g.lineTo(4, -3.5);
      g.lineTo(-4, -15);
      g.lineTo(-8, -15);
      g.lineTo(-3, -3.5);
      g.lineTo(-12, -3);
      g.lineTo(-16, -8);
      g.lineTo(-18, -8);
      g.lineTo(-15, 0);
      g.lineTo(-18, 8);
      g.lineTo(-16, 8);
      g.lineTo(-12, 3);
      g.lineTo(-3, 3.5);
      g.lineTo(-8, 15);
      g.lineTo(-4, 15);
      g.lineTo(4, 3.5);
      g.closePath();
      g.fill();
      g.stroke();
    } else if (kind === 'ship') {
      g.fillStyle = '#ffffff';
      g.strokeStyle = color || '#0ea5e9';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(15, 0);
      g.quadraticCurveTo(6, -8, -12, -6);
      g.lineTo(-14, 0);
      g.lineTo(-12, 6);
      g.quadraticCurveTo(6, 8, 15, 0);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = color || '#0ea5e9';
      g.fillRect(-6, -3, 8, 6);
    } else if (kind === 'car') {
      g.fillStyle = color || '#f59e0b';
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      L.drawRoundRectPath(g, -13, -8, 26, 16, 5);
      g.fill();
      g.stroke();
      g.fillStyle = '#09090b';
      g.fillRect(-4, -6, 9, 12);
    }

    g.restore();
  }

  L.drawRoutes = (g, scene, localT, animating, dur, W, H, showEditHelpers) => {
    const state = L.state;
    for (const r of (scene.routes || [])) {
      if (r.hidden || !Array.isArray(r.points) || r.points.length < 2) continue;
      const startT = r.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(r, localT, dur, W, H) : { visible: true, alpha: 1 };
      if (!exitTf.visible) continue;

      const drawDur = Math.max(0.2, Number(r.drawDuration) || 2.2);
      const drawP = animating ? L.easeOutCubic(L.clamp((localT - startT) / drawDur, 0, 1)) : 1;
      const sig = `${r.smooth !== false ? 1 : 0}|${r.points.map((p) => `${p.x},${p.y}`).join(';')}`;
      let geom = r._geomCache;
      if (!geom || geom.sig !== sig) {
        const sPts = sampleRoutePoints(r.points, r.smooth !== false);
        const cArr = [0];
        for (let i = 1; i < sPts.length; i++) {
          cArr.push(cArr[i - 1] + Math.hypot(sPts[i].x - sPts[i - 1].x, sPts[i].y - sPts[i - 1].y));
        }
        const tLen = Math.max(1, cArr[cArr.length - 1]);
        const wFracs = [];
        let sFrom = 0;
        for (let idx = 0; idx < r.points.length; idx++) {
          if (idx === 0) { wFracs.push(0); continue; }
          if (idx === r.points.length - 1) { wFracs.push(1); continue; }
          const pt = r.points[idx];
          let bestK = sFrom, bestD = Infinity;
          for (let k = sFrom; k < sPts.length; k++) {
            const d = Math.hypot(sPts[k].x - pt.x, sPts[k].y - pt.y);
            if (d < bestD) { bestD = d; bestK = k; }
          }
          sFrom = bestK;
          wFracs.push(L.clamp(cArr[bestK] / tLen, 0, 1));
        }
        geom = { sig, sampled: sPts, cum: cArr, totalLen: tLen, waypointFracs: wFracs };
        Object.defineProperty(r, '_geomCache', { value: geom, writable: true, enumerable: false, configurable: true });
      }
      const { sampled, cum, totalLen, waypointFracs } = geom;
      if (sampled.length < 2) continue;
      const targetLen = totalLen * drawP;

      const visPts = [sampled[0]];
      let headX = sampled[0].x;
      let headY = sampled[0].y;
      let headAng = Math.atan2(sampled[1].y - sampled[0].y, sampled[1].x - sampled[0].x);

      for (let i = 1; i < sampled.length; i++) {
        if (cum[i] <= targetLen) {
          visPts.push(sampled[i]);
          headX = sampled[i].x;
          headY = sampled[i].y;
          headAng = Math.atan2(sampled[i].y - sampled[i - 1].y, sampled[i].x - sampled[i - 1].x);
        } else {
          const segLen = Math.max(0.001, cum[i] - cum[i - 1]);
          const f = L.clamp((targetLen - cum[i - 1]) / segLen, 0, 1);
          headX = sampled[i - 1].x + (sampled[i].x - sampled[i - 1].x) * f;
          headY = sampled[i - 1].y + (sampled[i].y - sampled[i - 1].y) * f;
          headAng = Math.atan2(sampled[i].y - sampled[i - 1].y, sampled[i].x - sampled[i - 1].x);
          visPts.push({ x: headX, y: headY });
          break;
        }
      }

      const col = r.color || '#ef4444';
      const lw = r.width || 5;
      const applyDash = () => {
        if (r.style === 'dashed') g.setLineDash([14, 10]);
        else if (r.style === 'dotted') g.setLineDash([4, 9]);
        else g.setLineDash([]);
      };

      g.save();
      g.globalAlpha = L.clamp(exitTf.alpha, 0, 1);
      g.lineCap = 'round';
      g.lineJoin = 'round';

      // Đổ bóng đường tuyến
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = lw + 3;
      applyDash();
      g.beginPath();
      visPts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x + 2, p.y + 4) : g.lineTo(p.x + 2, p.y + 4)));
      g.stroke();

      // Nét chính
      g.strokeStyle = col;
      g.lineWidth = lw;
      applyDash();
      g.beginPath();
      visPts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.stroke();
      g.setLineDash([]);

      // waypointFracs đã được cache trong geom ở trên

      // Vẽ các điểm chặng, ảnh minh họa & nhãn chặng đồng bộ tốc độ
      const isSelected = showEditHelpers && state.selectedType === 'route' && state.selectedId === r.id;
      const lblTiming = r.labelTiming || 'on_reach';
      const lblDelay = Math.max(0, Number(r.labelDelay) || 0.3);
      const ptFontSize = L.clamp(Number(r.fontSize) || 15, 11, 34);
      const ptImgSize = L.clamp(Number(r.imgSize) || 54, 28, 120);

      r.points.forEach((pt, idx) => {
        const frac = waypointFracs[idx] ?? 0;
        // Nghịch đảo easeOutCubic để ra đúng giây biểu tượng chạm điểm
        const uReach = 1 - Math.cbrt(Math.max(0, 1 - frac));
        const reachT = startT + uReach * drawDur;
        const dotReached = !animating || localT >= reachT - 0.02 || lblTiming === 'before';

        if (!dotReached) return;

        g.save();
        g.fillStyle = isSelected ? '#f59e0b' : col;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(pt.x, pt.y, isSelected ? 9 : 6.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        if (isSelected) {
          g.font = '800 10px "Be Vietnam Pro", sans-serif';
          g.fillStyle = '#09090b';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(String(idx + 1), pt.x, pt.y + 0.5);
        }

        // Xác định thời điểm hiện chú thích & ảnh: trước / đúng lúc / sau khi chạm
        let showTime = reachT;
        if (lblTiming === 'before') showTime = startT;
        else if (lblTiming === 'after') showTime = reachT + lblDelay;

        const lblVisible = !animating || localT >= showTime;
        if (lblVisible) {
          const popP = animating ? L.easeOutBack(L.clamp((localT - showTime) / 0.28, 0, 1)) : 1;

          // Ảnh minh họa gắn cho điểm chặng (hiện phía trên chấm)
          if (pt.img) {
            const pImg = getRoutePointImage(pt.img);
            if (pImg) {
              const half = ptImgSize / 2;
              const imgCy = pt.y - half - 14;
              g.save();
              g.translate(pt.x, imgCy);
              g.scale(popP, popP);
              g.shadowColor = 'rgba(0,0,0,0.45)';
              g.shadowBlur = 10;
              g.shadowOffsetY = 4;
              g.fillStyle = '#ffffff';
              L.drawRoundRectPath(g, -half - 3, -half - 3, ptImgSize + 6, ptImgSize + 6, 10);
              g.fill();
              g.shadowColor = 'transparent';
              L.drawRoundRectPath(g, -half, -half, ptImgSize, ptImgSize, 8);
              g.clip();
              const scCover = Math.max(ptImgSize / pImg.naturalWidth, ptImgSize / pImg.naturalHeight);
              const dw = pImg.naturalWidth * scCover;
              const dh = pImg.naturalHeight * scCover;
              g.drawImage(pImg, -dw / 2, -dh / 2, dw, dh);
              g.restore();
            }
          }

          // Nhãn chú thích chặng (hiện phía dưới chấm theo cỡ chữ tùy chỉnh)
          if (pt.label && pt.label.trim()) {
            g.save();
            g.translate(pt.x, pt.y + 14);
            g.scale(popP, popP);
            g.font = `700 ${ptFontSize}px "Be Vietnam Pro", sans-serif`;
            const maxW = Math.max(120, ptFontSize * 14);
            const lines = L.getWrappedLines ? L.getWrappedLines(g, pt.label, maxW) : [pt.label];
            const lh = ptFontSize * 1.28;
            const tw = Math.max(...lines.map((ln) => g.measureText(ln).width), 36);
            const bw = tw + 18;
            const bh = lines.length * lh + 10;

            g.fillStyle = 'rgba(9, 9, 11, 0.88)';
            g.strokeStyle = col;
            g.lineWidth = 1.5;
            L.drawRoundRectPath(g, -bw / 2, 0, bw, bh, 7);
            g.fill();
            g.stroke();

            g.fillStyle = '#fafafa';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            lines.forEach((ln, li) => {
              g.fillText(ln, 0, 5 + lh * (li + 0.5));
            });
            g.restore();
          }
        }
        g.restore();
      });
      // Vẽ biểu tượng di chuyển dọc lộ trình
      if (visPts.length >= 2) {
        drawRouteMarker(g, r.marker || 'plane', headX, headY, headAng, col);
      }

      g.restore();
    }
  };

  L.drawCallouts = (g, scene, localT, animating, dur, W, H, showEditHelpers) => {
    const state = L.state;
    for (const c of (scene.callouts || [])) {
      if (c.hidden) continue;
      const startT = c.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(c, localT, dur, W, H) : { visible: true, alpha: 1 };
      if (!exitTf.visible) continue;

      const drawDur = Math.max(0.15, Number(c.drawDuration) || 0.7);
      const drawP = animating ? L.easeOutCubic(L.clamp((localT - startT) / drawDur, 0, 1)) : 1;
      const col = c.color || '#f59e0b';
      const lw = c.width || 4;

      const steps = 32;
      const maxStep = Math.max(1, Math.round(steps * drawP));
      const pts = [];
      for (let i = 0; i <= maxStep; i++) {
        const t = i / steps;
        const inv = 1 - t;
        pts.push({
          x: inv * inv * c.x1 + 2 * inv * t * c.cx + t * t * c.x2,
          y: inv * inv * c.y1 + 2 * inv * t * c.cy + t * t * c.y2
        });
      }

      g.save();
      g.globalAlpha = L.clamp(exitTf.alpha, 0, 1);
      g.lineCap = 'round';
      g.lineJoin = 'round';

      if (c.style === 'dashed') g.setLineDash([12, 8]);
      else g.setLineDash([]);

      // Đổ bóng mũi tên
      g.strokeStyle = 'rgba(0,0,0,0.34)';
      g.lineWidth = lw + 2;
      g.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x + 2, p.y + 4) : g.lineTo(p.x + 2, p.y + 4)));
      g.stroke();

      // Thân mũi tên cong
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.stroke();
      g.setLineDash([]);

      // Đầu mũi tên sắc nét
      if (pts.length >= 2) {
        const pLast = pts[pts.length - 1];
        const pPrev = pts[pts.length - 2];
        const ang = Math.atan2(pLast.y - pPrev.y, pLast.x - pPrev.x);
        const aLen = 15 + lw * 1.4;
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(pLast.x, pLast.y);
        g.lineTo(pLast.x - aLen * Math.cos(ang - 0.44), pLast.y - aLen * Math.sin(ang - 0.44));
        g.lineTo(pLast.x - aLen * Math.cos(ang + 0.44), pLast.y - aLen * Math.sin(ang + 0.44));
        g.closePath();
        g.fill();
      }

      // Nhãn chú thích tại đuôi mũi tên — thời lượng & kích cỡ độc lập với đường cong
      if (c.label && c.label.trim()) {
        const lblStart = typeof c.labelStartTime === 'number' ? c.labelStartTime : startT;
        const lblEnd = typeof c.labelExitTime === 'number' ? c.labelExitTime : (c.exitTime ?? dur);
        const lblActive = !animating || (localT >= lblStart && localT <= lblEnd + 0.35);

        if (lblActive) {
          const popS = animating ? L.easeOutBack(L.clamp((localT - lblStart) / 0.32, 0, 1)) : 1;
          const fadeOutA = (animating && localT > lblEnd) ? L.clamp(1 - (localT - lblEnd) / 0.35, 0, 1) : 1;
          const fSize = L.clamp(Number(c.fontSize) || 18, 12, 42);
          const maxW = L.clamp(Number(c.labelMaxWidth) || 280, 100, W - 80);

          g.save();
          g.globalAlpha = L.clamp(exitTf.alpha * fadeOutA, 0, 1);
          g.translate(c.x1, c.y1);
          g.scale(popS, popS);
          g.font = `700 ${fSize}px "Be Vietnam Pro", sans-serif`;
          const lines = L.getWrappedLines ? L.getWrappedLines(g, c.label, maxW - 22) : [c.label];
          const lh = fSize * 1.3;
          const tw = Math.max(...lines.map((ln) => g.measureText(ln).width), 44);
          const bw = Math.min(maxW, tw + 24);
          const bh = lines.length * lh + 14;

          g.fillStyle = 'rgba(9, 9, 11, 0.92)';
          g.strokeStyle = col;
          g.lineWidth = 2;
          L.drawRoundRectPath(g, -bw / 2, -bh / 2, bw, bh, 9);
          g.fill();
          g.stroke();

          g.fillStyle = '#fafafa';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          lines.forEach((ln, li) => {
            const ly = -((lines.length - 1) * lh) / 2 + li * lh;
            g.fillText(ln, 0, ly);
          });
          L.subBoundsMap.set(c, { w: bw, h: bh });
          g.restore();
        }
      }

      // Tay nắm chỉnh sửa trực tiếp khi đang chọn
      const isSelected = showEditHelpers && state.selectedType === 'callout' && state.selectedId === c.id;
      if (isSelected && !c.locked) {
        g.save();
        g.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        g.lineWidth = 1.4;
        g.setLineDash([5, 4]);
        g.beginPath();
        g.moveTo(c.x1, c.y1);
        g.lineTo(c.cx, c.cy);
        g.lineTo(c.x2, c.y2);
        g.stroke();
        g.setLineDash([]);

        // Chấm đuôi & đầu mũi tên
        [[c.x1, c.y1, '#38bdf8'], [c.x2, c.y2, '#ef4444']].forEach(([px, py, fill]) => {
          g.fillStyle = '#ffffff';
          g.strokeStyle = fill;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(px, py, 7.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        });

        // Chấm hình thoi uốn độ cong
        g.translate(c.cx, c.cy);
        g.rotate(Math.PI / 4);
        g.fillStyle = '#f59e0b';
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2;
        g.fillRect(-6.5, -6.5, 13, 13);
        g.strokeRect(-6.5, -6.5, 13, 13);
        g.restore();
      }

      g.restore();
    }
  };

  // =========================================================================
  // 3. BẮT ĐIỂM KÉO THẢ TRỰC TIẾP TRÊN CANVAS (GỌI TỪ stage.js)
  // =========================================================================
  L.hitTestAnnotation = (sc, pt) => {
    // 1. Kiểm tra các chấm của Mũi tên cong
    for (let i = (sc.callouts || []).length - 1; i >= 0; i--) {
      const c = sc.callouts[i];
      if (c.hidden || c.locked) continue;
      if (Math.hypot(pt.x - c.cx, pt.y - c.cy) <= 18) {
        L.selectElement('callout', c.id, 'red');
        return { mode: 'ann_callout_pt', type: 'callout', obj: c, key: 'c', moved: false };
      }
      if (Math.hypot(pt.x - c.x2, pt.y - c.y2) <= 18) {
        L.selectElement('callout', c.id, 'red');
        return { mode: 'ann_callout_pt', type: 'callout', obj: c, key: '2', moved: false };
      }
      if (Math.hypot(pt.x - c.x1, pt.y - c.y1) <= 18) {
        L.selectElement('callout', c.id, 'red');
        return { mode: 'ann_callout_pt', type: 'callout', obj: c, key: '1', moved: false };
      }
      const bnd = L.subBoundsMap.get(c);
      if (bnd && Math.abs(pt.x - c.x1) <= bnd.w / 2 + 8 && Math.abs(pt.y - c.y1) <= bnd.h / 2 + 8) {
        L.selectElement('callout', c.id, 'red');
        return { mode: 'ann_callout_move', type: 'callout', obj: c, lastX: pt.x, lastY: pt.y, moved: false };
      }
    }

    // 2. Kiểm tra từng điểm chặng của Lộ trình bản đồ
    for (let i = (sc.routes || []).length - 1; i >= 0; i--) {
      const r = sc.routes[i];
      if (r.hidden || r.locked || !Array.isArray(r.points)) continue;
      for (let pIdx = r.points.length - 1; pIdx >= 0; pIdx--) {
        const p = r.points[pIdx];
        if (Math.hypot(pt.x - p.x, pt.y - p.y) <= 20) {
          L.selectElement('route', r.id, 'red');
          return { mode: 'ann_route_pt', type: 'route', obj: r, pIdx, moved: false };
        }
      }
    }
    return null;
  };

  L.dragAnnotation = (dragState, pt) => {
    if (!dragState) return false;
    if (dragState.mode === 'ann_callout_pt') {
      const c = dragState.obj;
      if (dragState.key === '1') { c.x1 = Math.round(pt.x); c.y1 = Math.round(pt.y); }
      else if (dragState.key === '2') { c.x2 = Math.round(pt.x); c.y2 = Math.round(pt.y); }
      else { c.cx = Math.round(pt.x); c.cy = Math.round(pt.y); }
      dragState.moved = true;
      return true;
    }
    if (dragState.mode === 'ann_callout_move') {
      const c = dragState.obj;
      const dx = Math.round(pt.x - dragState.lastX);
      const dy = Math.round(pt.y - dragState.lastY);
      if (dx !== 0 || dy !== 0) {
        c.x1 += dx; c.y1 += dy;
        c.x2 += dx; c.y2 += dy;
        c.cx += dx; c.cy += dy;
        dragState.lastX = pt.x;
        dragState.lastY = pt.y;
        dragState.moved = true;
      }
      return true;
    }
    if (dragState.mode === 'ann_route_pt') {
      const p = dragState.obj.points && dragState.obj.points[dragState.pIdx];
      if (p) {
        p.x = Math.round(pt.x);
        p.y = Math.round(pt.y);
        dragState.moved = true;
      }
      return true;
    }
    return false;
  };

  // =========================================================================
  // 4. BẢNG CHỈNH SỬA TRONG INSPECTOR (TAB ĐƯỜNG)
  // =========================================================================
  L.renderAnnotationInspectorPanels = (sc, dur, exitOptsFn) => {
    const selCal = L.state.selectedType === 'callout'
      ? (sc.callouts || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    const selRte = L.state.selectedType === 'route'
      ? (sc.routes || []).find((r) => r.id === L.state.selectedId) || null
      : null;

    const calloutHtml = selCal ? `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-amber-500/50 space-y-2.5">
        <div class="flex items-center justify-between">
          <span class="font-bold text-amber-300 text-xs flex items-center gap-1.5">${L.ico('redo', 'ic-sm')} Mũi Tên Cong Chú Thích</span>
          <button id="btnDelCallout" title="Xóa mũi tên cong" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
        </div>

        <div class="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-1.5">
          <div class="text-[10px] font-bold text-amber-300">1. Đường cong mũi tên</div>
          <div class="grid grid-cols-3 gap-1.5 items-center">
            <input id="inpCalColor" type="color" value="${selCal.color || '#f59e0b'}" class="w-full h-7 rounded bg-transparent cursor-pointer" />
            <select id="selCalStyle" class="px-1.5 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px]">
              <option value="solid" ${(selCal.style || 'solid') === 'solid' ? 'selected' : ''}>Nét liền</option>
              <option value="dashed" ${selCal.style === 'dashed' ? 'selected' : ''}>Nét đứt</option>
            </select>
            <div class="text-[10px] text-zinc-400 text-right">Dày: <b id="valCalW" class="text-amber-300">${selCal.width || 4}px</b></div>
          </div>
          <input id="rngCalW" type="range" min="2" max="12" step="1" value="${selCal.width || 4}" class="w-full" />
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu vẽ</span><b id="valCalStart">${(selCal.startTime ?? 0).toFixed(1)}s</b></div>
              <input id="rngCalStart" type="range" min="0" max="${dur}" step="0.1" value="${selCal.startTime ?? 0}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Tốc độ vẽ</span><b id="valCalDur">${(selCal.drawDuration || 0.7).toFixed(2)}s</b></div>
              <input id="rngCalDur" type="range" min="0.15" max="4" step="0.05" value="${selCal.drawDuration || 0.7}" class="w-full" />
            </div>
          </div>
        </div>

        <div class="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-1.5">
          <div class="text-[10px] font-bold text-sky-300">2. Hộp chú thích (tùy chỉnh độc lập)</div>
          <textarea id="inpCalLabel" rows="2" placeholder="Nhập chú thích ở đuôi mũi tên..."
            class="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-xs text-white">${L.escapeHtml(selCal.label || '')}</textarea>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ chữ</span><b id="valCalFont" class="text-sky-300">${selCal.fontSize || 18}px</b></div>
              <input id="rngCalFont" type="range" min="12" max="42" step="1" value="${selCal.fontSize || 18}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng hộp</span><b id="valCalMaxW" class="text-sky-300">${selCal.labelMaxWidth || 280}px</b></div>
              <input id="rngCalMaxW" type="range" min="100" max="${Math.max(240, L.state.width - 80)}" step="10" value="${selCal.labelMaxWidth || 280}" class="w-full" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Hiện chữ từ</span><b id="valCalLblStart">${(selCal.labelStartTime ?? selCal.startTime ?? 0).toFixed(1)}s</b></div>
              <input id="rngCalLblStart" type="range" min="0" max="${dur}" step="0.1" value="${selCal.labelStartTime ?? selCal.startTime ?? 0}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Giữ chữ tới</span><b id="valCalLblEnd">${(selCal.labelExitTime ?? selCal.exitTime ?? dur).toFixed(1)}s</b></div>
              <input id="rngCalLblEnd" type="range" min="0" max="${dur}" step="0.1" value="${selCal.labelExitTime ?? selCal.exitTime ?? dur}" class="w-full" />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 items-end">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Ẩn toàn bộ</span><b id="valCalExit">${(selCal.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngCalExit" type="range" min="0" max="${dur}" step="0.1" value="${selCal.exitTime ?? dur}" class="w-full" />
          </div>
          <select id="selCalExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${exitOptsFn(selCal.exitEffect || 'none')}
          </select>
        </div>
      </div>
    ` : '';

    const routeHtml = selRte ? `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-rose-500/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-rose-300 text-xs flex items-center gap-1.5">${L.ico('alt_route', 'ic-sm')} Lộ Trình Bản Đồ</span>
          <button id="btnDelRoute" title="Xóa lộ trình" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
        </div>
        <input id="inpRteName" type="text" value="${L.escapeHtml(selRte.name || '')}" placeholder="Tên lộ trình..."
          class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-semibold" />
        <div class="grid grid-cols-3 gap-1.5 items-center">
          <input id="inpRteColor" type="color" value="${selRte.color || '#ef4444'}" class="w-full h-7 rounded bg-transparent cursor-pointer" />
          <select id="selRteStyle" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="dashed" ${(selRte.style || 'dashed') === 'dashed' ? 'selected' : ''}>Nét đứt</option>
            <option value="solid" ${selRte.style === 'solid' ? 'selected' : ''}>Nét liền</option>
            <option value="dotted" ${selRte.style === 'dotted' ? 'selected' : ''}>Nét chấm</option>
          </select>
          <select id="selRteMarker" title="Biểu tượng di chuyển" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="plane" ${(selRte.marker || 'plane') === 'plane' ? 'selected' : ''}>Máy bay</option>
            <option value="car" ${selRte.marker === 'car' ? 'selected' : ''}>Ô tô</option>
            <option value="ship" ${selRte.marker === 'ship' ? 'selected' : ''}>Tàu thủy</option>
            <option value="dot" ${selRte.marker === 'dot' ? 'selected' : ''}>Chấm sáng</option>
            <option value="none" ${selRte.marker === 'none' ? 'selected' : ''}>Không</option>
          </select>
        </div>
        <div class="flex items-center justify-between gap-2 text-[10px]">
          <label class="flex items-center gap-1.5 cursor-pointer text-zinc-300">
            <input id="chkRteSmooth" type="checkbox" ${selRte.smooth !== false ? 'checked' : ''} /> Đường cong mượt
          </label>
          <div class="flex items-center gap-1.5 flex-1 max-w-[140px]">
            <span class="text-zinc-400">Dày</span>
            <input id="rngRteW" type="range" min="2" max="12" step="1" value="${selRte.width || 5}" class="w-full" />
            <b id="valRteW" class="text-amber-300">${selRte.width || 5}</b>
          </div>
        </div>

        <div class="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-1.5">
          <div class="text-[10px] font-bold text-amber-300">Chú thích &amp; Ảnh điểm chặng</div>
          <div class="grid grid-cols-2 gap-1.5 items-center">
            <select id="selRteLblTiming" class="px-1.5 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px]">
              <option value="on_reach" ${(selRte.labelTiming || 'on_reach') === 'on_reach' ? 'selected' : ''}>Hiện đúng lúc chạm</option>
              <option value="before" ${selRte.labelTiming === 'before' ? 'selected' : ''}>Hiện sẵn từ đầu</option>
              <option value="after" ${selRte.labelTiming === 'after' ? 'selected' : ''}>Hiện sau khi chạm</option>
            </select>
            ${selRte.labelTiming === 'after' ? `
              <div>
                <div class="flex justify-between text-[9px] text-zinc-400"><span>Trễ</span><b id="valRteDelay">${(selRte.labelDelay ?? 0.3).toFixed(2)}s</b></div>
                <input id="rngRteDelay" type="range" min="0.1" max="2.0" step="0.05" value="${selRte.labelDelay ?? 0.3}" class="w-full" />
              </div>
            ` : '<span class="text-[10px] text-zinc-500 text-right">Đồng bộ theo chiều dài tuyến</span>'}
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ chữ chặng</span><b id="valRteFont" class="text-amber-300">${selRte.fontSize || 15}px</b></div>
              <input id="rngRteFont" type="range" min="11" max="32" step="1" value="${selRte.fontSize || 15}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ ảnh điểm</span><b id="valRteImgSz" class="text-amber-300">${selRte.imgSize || 54}px</b></div>
              <input id="rngRteImgSz" type="range" min="28" max="110" step="2" value="${selRte.imgSize || 54}" class="w-full" />
            </div>
          </div>
        </div>

        <div class="space-y-1.5 pt-1 border-t border-zinc-800/80">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold text-zinc-300">Các điểm chặng (${(selRte.points || []).length})</span>
            <button id="btnAddRtePt" class="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/40 text-rose-200 text-[10px] font-bold">+ Điểm</button>
          </div>
          <input id="inpRtePtImgFile" type="file" accept="image/*" class="hidden" />
          <div class="space-y-1 max-h-44 overflow-y-auto">
            ${(selRte.points || []).map((pt, idx) => `
              <div class="flex items-center gap-1">
                <span class="w-4 text-[10px] font-mono text-amber-400 text-center">${idx + 1}</span>
                <button data-pidx="${idx}" title="${pt.img ? 'Đổi ảnh điểm này' : 'Thêm ảnh cho điểm này'}" class="pick-rte-img w-7 h-7 rounded border border-zinc-700 bg-zinc-900 hover:border-amber-400 flex items-center justify-center overflow-hidden shrink-0">
                  ${pt.img ? `<img src="${pt.img}" class="w-full h-full object-cover" />` : L.ico('add_photo_alternate', 'ic-xs text-zinc-400')}
                </button>
                <input data-pidx="${idx}" type="text" value="${L.escapeHtml(pt.label || '')}" placeholder="Nhãn chặng..."
                  class="rte-pt-lbl flex-1 min-w-0 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                ${pt.img ? `<button data-pidx="${idx}" title="Xóa ảnh điểm" class="clr-rte-img icon-btn-xs text-zinc-400 hover:text-amber-300">${L.ico('hide_image', 'ic-xs')}</button>` : ''}
                <button data-pidx="${idx}" title="Xóa điểm chặng" class="del-rte-pt icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valRteStart">${(selRte.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngRteStart" type="range" min="0" max="${dur}" step="0.1" value="${selRte.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian chạy</span><b id="valRteDur">${(selRte.drawDuration || 2.2).toFixed(1)}s</b></div>
            <input id="rngRteDur" type="range" min="0.4" max="${Math.max(6, dur)}" step="0.1" value="${selRte.drawDuration || 2.2}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 items-end">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valRteExit">${(selRte.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngRteExit" type="range" min="0" max="${dur}" step="0.1" value="${selRte.exitTime ?? dur}" class="w-full" />
          </div>
          <select id="selRteExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${exitOptsFn(selRte.exitEffect || 'none')}
          </select>
        </div>
      </div>
    ` : '';

    return calloutHtml + routeHtml;
  };

  L.bindAnnotationInspectorEvents = (sc, body, blockIfLocked) => {
    const selCal = L.state.selectedType === 'callout'
      ? (sc.callouts || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    if (selCal) {
      document.getElementById('btnDelCallout').onclick = () => {
        if (blockIfLocked(selCal)) return;
        sc.callouts = sc.callouts.filter((c) => c.id !== selCal.id);
        L.state.selectedType = 'scene'; L.state.selectedId = null;
        L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };
      document.getElementById('inpCalLabel').oninput = (e) => {
        selCal.label = e.target.value;
        L.updateElementRowLabel(selCal.id, selCal.label || 'Mũi tên cong');
        L.requestRender();
      };
      document.getElementById('inpCalLabel').onchange = () => L.commitHistory();
      document.getElementById('inpCalColor').oninput = (e) => { selCal.color = e.target.value; L.requestRender(); };
      document.getElementById('inpCalColor').onchange = () => L.commitHistory();
      document.getElementById('selCalStyle').onchange = (e) => { selCal.style = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('rngCalW').oninput = (e) => { selCal.width = parseInt(e.target.value, 10); document.getElementById('valCalW').textContent = selCal.width + 'px'; L.requestRender(); };
      document.getElementById('rngCalW').onchange = () => L.commitHistory();
      document.getElementById('rngCalFont').oninput = (e) => { selCal.fontSize = parseInt(e.target.value, 10); document.getElementById('valCalFont').textContent = selCal.fontSize + 'px'; L.requestRender(); };
      document.getElementById('rngCalFont').onchange = () => L.commitHistory();
      document.getElementById('rngCalMaxW').oninput = (e) => { selCal.labelMaxWidth = parseInt(e.target.value, 10); document.getElementById('valCalMaxW').textContent = selCal.labelMaxWidth + 'px'; L.requestRender(); };
      document.getElementById('rngCalMaxW').onchange = () => L.commitHistory();
      document.getElementById('rngCalLblStart').oninput = (e) => { selCal.labelStartTime = parseFloat(e.target.value); document.getElementById('valCalLblStart').textContent = selCal.labelStartTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCalLblStart').onchange = () => L.commitHistory();
      document.getElementById('rngCalLblEnd').oninput = (e) => { selCal.labelExitTime = parseFloat(e.target.value); document.getElementById('valCalLblEnd').textContent = selCal.labelExitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCalLblEnd').onchange = () => L.commitHistory();
      document.getElementById('rngCalStart').oninput = (e) => { selCal.startTime = parseFloat(e.target.value); document.getElementById('valCalStart').textContent = selCal.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCalStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngCalDur').oninput = (e) => { selCal.drawDuration = parseFloat(e.target.value); document.getElementById('valCalDur').textContent = selCal.drawDuration.toFixed(2) + 's'; L.requestRender(); };
      document.getElementById('rngCalDur').onchange = () => L.commitHistory();
      document.getElementById('rngCalExit').oninput = (e) => { selCal.exitTime = parseFloat(e.target.value); document.getElementById('valCalExit').textContent = selCal.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCalExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selCalExit').onchange = (e) => { selCal.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
    }

    const selRte = L.state.selectedType === 'route'
      ? (sc.routes || []).find((r) => r.id === L.state.selectedId) || null
      : null;
    if (selRte) {
      document.getElementById('btnDelRoute').onclick = () => {
        if (blockIfLocked(selRte)) return;
        sc.routes = sc.routes.filter((r) => r.id !== selRte.id);
        L.state.selectedType = 'scene'; L.state.selectedId = null;
        L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };
      document.getElementById('inpRteName').oninput = (e) => {
        selRte.name = e.target.value;
        L.updateElementRowLabel(selRte.id, selRte.name || 'Lộ trình');
        L.requestRender();
      };
      document.getElementById('inpRteName').onchange = () => L.commitHistory();
      document.getElementById('inpRteColor').oninput = (e) => { selRte.color = e.target.value; L.requestRender(); };
      document.getElementById('inpRteColor').onchange = () => L.commitHistory();
      document.getElementById('selRteStyle').onchange = (e) => { selRte.style = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('selRteMarker').onchange = (e) => { selRte.marker = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('chkRteSmooth').onchange = (e) => { selRte.smooth = e.target.checked; L.commitHistory(); L.requestRender(); };
      document.getElementById('rngRteW').oninput = (e) => { selRte.width = parseInt(e.target.value, 10); document.getElementById('valRteW').textContent = String(selRte.width); L.requestRender(); };
      document.getElementById('rngRteW').onchange = () => L.commitHistory();
      document.getElementById('selRteLblTiming').onchange = (e) => { selRte.labelTiming = e.target.value; L.commitHistory(); L.renderInspector(); L.requestRender(); };
      const rngDelay = document.getElementById('rngRteDelay');
      if (rngDelay) {
        rngDelay.oninput = (e) => { selRte.labelDelay = parseFloat(e.target.value); document.getElementById('valRteDelay').textContent = selRte.labelDelay.toFixed(2) + 's'; L.requestRender(); };
        rngDelay.onchange = () => L.commitHistory();
      }
      document.getElementById('rngRteFont').oninput = (e) => { selRte.fontSize = parseInt(e.target.value, 10); document.getElementById('valRteFont').textContent = selRte.fontSize + 'px'; L.requestRender(); };
      document.getElementById('rngRteFont').onchange = () => L.commitHistory();
      document.getElementById('rngRteImgSz').oninput = (e) => { selRte.imgSize = parseInt(e.target.value, 10); document.getElementById('valRteImgSz').textContent = selRte.imgSize + 'px'; L.requestRender(); };
      document.getElementById('rngRteImgSz').onchange = () => L.commitHistory();

      let pendingImgPtIdx = -1;
      const inpPtFile = document.getElementById('inpRtePtImgFile');
      body.querySelectorAll('.pick-rte-img').forEach((b) => {
        b.onclick = () => {
          pendingImgPtIdx = parseInt(b.dataset.pidx, 10);
          if (inpPtFile) inpPtFile.click();
        };
      });
      if (inpPtFile) {
        inpPtFile.onchange = async (e) => {
          const f = e.target.files && e.target.files[0];
          if (f && pendingImgPtIdx >= 0 && selRte.points[pendingImgPtIdx]) {
            try {
              selRte.points[pendingImgPtIdx].img = await compressRoutePointImage(f, 180);
              L.commitHistory(); L.renderInspector(); L.requestRender();
              L.showToast(`Đã gắn ảnh cho điểm #${pendingImgPtIdx + 1}`);
            } catch (_) {
              L.showToast('Không thể đọc ảnh điểm chặng');
            }
          }
          e.target.value = '';
        };
      }
      body.querySelectorAll('.clr-rte-img').forEach((b) => {
        b.onclick = () => {
          const idx = parseInt(b.dataset.pidx, 10);
          if (selRte.points[idx]) {
            selRte.points[idx].img = null;
            L.commitHistory(); L.renderInspector(); L.requestRender();
          }
        };
      });

      document.getElementById('btnAddRtePt').onclick = () => {
        const last = selRte.points[selRte.points.length - 1] || { x: L.state.width / 2, y: L.state.height / 2 };
        selRte.points.push({
          x: L.clamp(Math.round(last.x + 80), 40, L.state.width - 40),
          y: L.clamp(Math.round(last.y - 40), 40, L.state.height - 40),
          label: `Điểm ${selRte.points.length + 1}`,
          img: null
        });
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
      body.querySelectorAll('.rte-pt-lbl').forEach((inp) => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.dataset.pidx, 10);
          if (selRte.points[idx]) selRte.points[idx].label = e.target.value;
          L.requestRender();
        };
        inp.onchange = () => L.commitHistory();
      });
      body.querySelectorAll('.del-rte-pt').forEach((b) => {
        b.onclick = () => {
          if (selRte.points.length <= 2) { L.showToast('Lộ trình cần ít nhất 2 điểm chặng'); return; }
          selRte.points.splice(parseInt(b.dataset.pidx, 10), 1);
          L.commitHistory(); L.renderInspector(); L.requestRender();
        };
      });
      document.getElementById('rngRteStart').oninput = (e) => { selRte.startTime = parseFloat(e.target.value); document.getElementById('valRteStart').textContent = selRte.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngRteStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngRteDur').oninput = (e) => { selRte.drawDuration = parseFloat(e.target.value); document.getElementById('valRteDur').textContent = selRte.drawDuration.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngRteDur').onchange = () => L.commitHistory();
      document.getElementById('rngRteExit').oninput = (e) => { selRte.exitTime = parseFloat(e.target.value); document.getElementById('valRteExit').textContent = selRte.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngRteExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selRteExit').onchange = (e) => { selRte.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
    }
  };
})();