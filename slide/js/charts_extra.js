(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  function fmtVal(val) {
    const n = Number(val) || 0;
    const d = Number.isInteger(n) ? 0 : 1;
    try {
      return new Intl.NumberFormat('vi-VN', {
        minimumFractionDigits: d,
        maximumFractionDigits: d
      }).format(n);
    } catch (_) {
      return n.toFixed(d);
    }
  }

  // =========================================================================
  // 1. TẠO MỚI BIỂU ĐỒ ĐƯỜNG & DÒNG THỜI GIAN LỊCH SỬ
  // =========================================================================
  L.addLineChartToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.lineCharts = sc.lineCharts || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const item = {
      id: L.uid('lch'),
      x: Math.round(W / 2),
      y: Math.round(H / 2 + 16),
      w: Math.min(540, W - 80),
      h: 310,
      title: 'BIẾN ĐỘNG THEO THỜI GIAN',
      color: '#f59e0b',
      areaFill: true,
      smooth: true,
      showValues: true,
      unit: '%',
      bgStyle: 'dark',
      bgColor: '#09090b',
      textColor: '#fafafa',
      items: [
        { label: '2020', value: 24, highlight: false, note: '' },
        { label: '2021', value: 42, highlight: false, note: '' },
        { label: '2022', value: 36, highlight: true, note: 'Đảo chiều' },
        { label: '2023', value: 78, highlight: false, note: '' },
        { label: '2024', value: 112, highlight: true, note: 'Đột phá' }
      ],
      startTime: 0.6,
      growDuration: 1.8,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.lineCharts.push(item);
    L.commitHistory();
    L.selectElement('linechart', item.id, 'red');
    L.showToast('Đã thêm Biểu đồ đường (kéo 4 góc để đổi cỡ khung)');
  };

  L.addTimelineBarToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.timelines = sc.timelines || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const isVertical = H > W;
    const item = {
      id: L.uid('tml'),
      x: Math.round(W / 2),
      y: Math.round(H / 2 + 12),
      w: isVertical ? Math.min(580, W - 64) : Math.min(820, W - 80),
      h: isVertical ? Math.min(620, H - 220) : 230,
      title: 'DÒNG THỜI GIAN SỰ KIỆN',
      orientation: isVertical ? 'vertical' : 'horizontal',
      color: '#f59e0b',
      bgStyle: 'dark',
      bgColor: '#09090b',
      textColor: '#fafafa',
      events: [
        { year: '1995', label: 'Khởi nguồn ý tưởng', color: '#38bdf8' },
        { year: '2008', label: 'Bước ngoặt lớn', color: '#f59e0b' },
        { year: '2020', label: 'Bùng nổ toàn cầu', color: '#10b981' },
        { year: '2026', label: 'Kỷ nguyên mới', color: '#ef4444' }
      ],
      startTime: 0.5,
      growDuration: 2.2,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.timelines.push(item);
    L.commitHistory();
    L.selectElement('timeline', item.id, 'red');
    L.showToast('Đã thêm Thanh Dòng thời gian lịch sử');
  };
  L.addPieChartToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.pieCharts = sc.pieCharts || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const item = {
      id: L.uid('pie'),
      x: Math.round(W / 2),
      y: Math.round(H / 2 + 12),
      w: Math.min(480, W - 80),
      h: 320,
      title: 'CƠ CẤU TỶ TRỌNG',
      donut: true,
      centerLabel: '100%',
      showLegend: true,
      showPercent: true,
      bgStyle: 'dark',
      bgColor: '#09090b',
      textColor: '#fafafa',
      items: [
        { label: 'Nhóm A', value: 45, color: '#f59e0b', explode: true },
        { label: 'Nhóm B', value: 30, color: '#38bdf8', explode: false },
        { label: 'Nhóm C', value: 15, color: '#10b981', explode: false },
        { label: 'Khác', value: 10, color: '#ef4444', explode: false }
      ],
      startTime: 0.6,
      growDuration: 1.4,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.pieCharts.push(item);
    L.commitHistory();
    L.selectElement('piechart', item.id, 'red');
    L.showToast('Đã thêm Biểu đồ tròn / Donut');
  };

  // =========================================================================
  // 2. VẼ BIỂU ĐỒ ĐƯỜNG (LINE CHART)
  // =========================================================================
  function traceSmoothLine(g, pts, smooth) {
    if (!pts.length) return;
    g.moveTo(pts[0].x, pts[0].y);
    if (!smooth || pts.length < 3) {
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      return;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      g.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
  }

  L.drawLineCharts = (g, scene, localT, animating, dur, W, H) => {
    for (const ch of (scene.lineCharts || [])) {
      if (ch.hidden) continue;
      const startT = ch.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(ch, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.35, 0, 1) : 1;
      const growDur = Math.max(0.25, Number(ch.growDuration) || 1.8);
      const drawP = animating ? L.easeOutCubic(L.clamp((localT - startT) / growDur, 0, 1)) : 1;

      const cw = Math.max(220, ch.w || 540);
      const chH = Math.max(160, ch.h || 310);
      const items = Array.isArray(ch.items) ? ch.items : [];
      const isLight = ch.bgStyle === 'light';
      const txtCol = ch.textColor || (isLight ? '#18181b' : '#fafafa');
      const lineCol = ch.color || '#f59e0b';

      g.save();
      g.translate(ch.x + (exitTf.dx || 0), ch.y + (exitTf.dy || 0));
      g.scale(exitTf.dScale || 1, exitTf.dScale || 1);
      g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);

      // Nền thẻ biểu đồ
      if (ch.bgStyle !== 'none') {
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.35)';
        g.shadowBlur = 16;
        g.shadowOffsetY = 6;
        g.fillStyle = isLight ? 'rgba(248, 247, 243, 0.95)' : (ch.bgColor || 'rgba(9, 9, 11, 0.88)');
        L.drawRoundRectPath(g, -cw / 2, -chH / 2, cw, chH, 12);
        g.fill();
        g.restore();

        g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.14)' : 'rgba(255, 255, 255, 0.12)';
        g.lineWidth = 1.5;
        L.drawRoundRectPath(g, -cw / 2, -chH / 2, cw, chH, 12);
        g.stroke();
      }

      const padX = 36;
      const topPad = ch.title ? 54 : 34;
      const botPad = 42;
      const plotW = Math.max(80, cw - padX * 2);
      const plotH = Math.max(50, chH - topPad - botPad);
      const leftX = -cw / 2 + padX;
      const baseY = chH / 2 - botPad;

      if (ch.title) {
        g.font = '800 18px "Oswald", "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtCol;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(ch.title, leftX, -chH / 2 + 24);
      }

      // Lưới ngang nền
      g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.12)' : 'rgba(255, 255, 255, 0.12)';
      g.lineWidth = 1;
      for (let k = 1; k <= 3; k++) {
        const gy = baseY - (plotH * k) / 3;
        g.beginPath();
        g.moveTo(leftX, gy);
        g.lineTo(leftX + plotW, gy);
        g.stroke();
      }
      g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.4)' : 'rgba(255, 255, 255, 0.35)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(leftX, baseY);
      g.lineTo(leftX + plotW, baseY);
      g.stroke();

      if (items.length >= 2) {
        const vals = items.map((it) => Number(it.value) || 0);
        const minV = Math.min(0, ...vals);
        const maxV = Math.max(1, ...vals);
        const span = Math.max(1, maxV - minV);

        const pts = items.map((it, idx) => {
          const t = idx / (items.length - 1);
          const v = Number(it.value) || 0;
          return {
            x: leftX + t * plotW,
            y: baseY - ((v - minV) / span) * (plotH - 18) - 6,
            t,
            item: it
          };
        });

        const revealX = leftX + plotW * drawP;

        // Vẽ vùng tô Area Fill + Đường chính cắt dần từ trái sang phải
        g.save();
        g.beginPath();
        g.rect(leftX - 8, -chH / 2, (revealX - leftX) + 12, chH);
        g.clip();

        if (ch.areaFill) {
          const grad = g.createLinearGradient(0, baseY - plotH, 0, baseY);
          grad.addColorStop(0, lineCol + '55');
          grad.addColorStop(1, lineCol + '05');
          g.fillStyle = grad;
          g.beginPath();
          traceSmoothLine(g, pts, ch.smooth !== false);
          g.lineTo(pts[pts.length - 1].x, baseY);
          g.lineTo(pts[0].x, baseY);
          g.closePath();
          g.fill();
        }

        g.strokeStyle = lineCol;
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        traceSmoothLine(g, pts, ch.smooth !== false);
        g.stroke();
        g.restore();

        // Vẽ từng chấm điểm, nhãn trục X và thẻ Điểm nhấn
        pts.forEach((p) => {
          // Nhãn trục X luôn hiện rõ
          g.font = '700 12px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtCol;
          g.textAlign = 'center';
          g.textBaseline = 'top';
          g.fillText(String(p.item.label || ''), p.x, baseY + 10);

          if (animating && drawP + 0.015 < p.t) return;

          const isHl = !!p.item.highlight;
          const dotR = isHl ? 7 : 4.5;

          if (isHl) {
            g.save();
            g.fillStyle = '#ef4444';
            g.globalAlpha *= 0.28;
            g.beginPath();
            g.arc(p.x, p.y, 14, 0, Math.PI * 2);
            g.fill();
            g.restore();
          }

          g.fillStyle = isHl ? '#ef4444' : lineCol;
          g.strokeStyle = '#ffffff';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(p.x, p.y, dotR, 0, Math.PI * 2);
          g.fill();
          g.stroke();

          const valStr = fmtVal(p.item.value) + (ch.unit || '');
          if (isHl) {
            const badgeTxt = p.item.note && p.item.note.trim()
              ? `${p.item.note.trim()} (${valStr})`
              : valStr;
            g.font = '800 12px "Be Vietnam Pro", sans-serif';
            const bw = g.measureText(badgeTxt).width + 16;
            const bh = 24;
            const bx = L.clamp(p.x, -cw / 2 + bw / 2 + 8, cw / 2 - bw / 2 - 8);
            const by = Math.max(-chH / 2 + 36, p.y - 26);

            g.fillStyle = '#ef4444';
            L.drawRoundRectPath(g, bx - bw / 2, by - bh / 2, bw, bh, 6);
            g.fill();
            g.fillStyle = '#ffffff';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(badgeTxt, bx, by + 0.5);
          } else if (ch.showValues !== false) {
            g.font = '700 12px "Be Vietnam Pro", sans-serif';
            g.fillStyle = txtCol;
            g.textAlign = 'center';
            g.textBaseline = 'bottom';
            g.fillText(valStr, p.x, p.y - 9);
          }
        });
      }

      g.restore();
    }
  };

  // =========================================================================
  // 3. VẼ THANH DÒNG THỜI GIAN LỊCH SỬ (TIMELINE BAR)
  // =========================================================================
  L.drawTimelineBars = (g, scene, localT, animating, dur, W, H) => {
    for (const tl of (scene.timelines || [])) {
      if (tl.hidden) continue;
      const startT = tl.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(tl, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.35, 0, 1) : 1;
      const growDur = Math.max(0.3, Number(tl.growDuration) || 2.2);
      const prog = animating ? L.easeOutCubic(L.clamp((localT - startT) / growDur, 0, 1)) : 1;

      const tw = Math.max(240, tl.w || 780);
      const th = Math.max(150, tl.h || 230);
      const events = Array.isArray(tl.events) ? tl.events : [];
      const isLight = tl.bgStyle === 'light';
      const txtCol = tl.textColor || (isLight ? '#18181b' : '#fafafa');
      const axisCol = tl.color || '#f59e0b';
      const isVert = tl.orientation === 'vertical';

      g.save();
      g.translate(tl.x + (exitTf.dx || 0), tl.y + (exitTf.dy || 0));
      g.scale(exitTf.dScale || 1, exitTf.dScale || 1);
      g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);

      if (tl.bgStyle !== 'none') {
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.35)';
        g.shadowBlur = 16;
        g.shadowOffsetY = 6;
        g.fillStyle = isLight ? 'rgba(248, 247, 243, 0.95)' : (tl.bgColor || 'rgba(9, 9, 11, 0.88)');
        L.drawRoundRectPath(g, -tw / 2, -th / 2, tw, th, 12);
        g.fill();
        g.restore();

        g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.14)' : 'rgba(255, 255, 255, 0.12)';
        g.lineWidth = 1.5;
        L.drawRoundRectPath(g, -tw / 2, -th / 2, tw, th, 12);
        g.stroke();
      }

      if (tl.title) {
        g.font = '800 17px "Oswald", "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtCol;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(tl.title, -tw / 2 + 24, -th / 2 + 24);
      }

      const n = events.length;
      if (n > 0) {
        if (!isVert) {
          // Bố cục NGANG (16:9)
          const padX = 64;
          const x0 = -tw / 2 + padX;
          const x1 = tw / 2 - padX;
          const axisY = (tl.title ? 14 : 0);

          // Trục nền mờ
          g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.18)' : 'rgba(255, 255, 255, 0.18)';
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x0, axisY);
          g.lineTo(x1, axisY);
          g.stroke();

          // Thanh tiến trình chạy màu nhấn
          g.strokeStyle = axisCol;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(x0, axisY);
          g.lineTo(x0 + (x1 - x0) * prog, axisY);
          g.stroke();

          events.forEach((ev, idx) => {
            const frac = n === 1 ? 0.5 : idx / (n - 1);
            const px = x0 + (x1 - x0) * frac;
            const reached = !animating || prog + 0.015 >= frac;
            const evPop = !animating ? 1 : L.easeOutBack(L.clamp((prog - frac + 0.08) / 0.14, 0, 1));
            const dotCol = ev.color || axisCol;
            const above = idx % 2 === 0;

            g.save();
            g.fillStyle = reached ? dotCol : (isLight ? '#d4d4d8' : '#3f3f46');
            g.strokeStyle = '#ffffff';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(px, axisY, reached ? 8.5 : 6, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();

            if (!reached) return;

            // Năm nằm 1 phía, thẻ nội dung nằm phía đối diện xen kẽ
            g.save();
            g.translate(px, axisY);
            g.scale(evPop, evPop);

            g.font = '800 16px "Oswald", "Be Vietnam Pro", sans-serif';
            g.fillStyle = dotCol;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(String(ev.year || ''), 0, above ? 24 : -24);

            // Đường dẫn mảnh lên/xuống thẻ sự kiện
            g.strokeStyle = dotCol;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(0, above ? -10 : 10);
            g.lineTo(0, above ? -26 : 26);
            g.stroke();

            if (ev.label && ev.label.trim()) {
              g.font = '700 13px "Be Vietnam Pro", sans-serif';
              const maxCardW = Math.max(96, Math.min(180, (tw - 40) / Math.max(2, n) * 1.35));
              const lines = L.getWrappedLines(g, ev.label, maxCardW - 14).slice(0, 2);
              const cardW = Math.min(maxCardW, Math.max(...lines.map((l) => g.measureText(l).width), 48) + 16);
              const cardH = lines.length * 17 + 10;
              const cy = above ? (-28 - cardH / 2) : (28 + cardH / 2);

              g.fillStyle = isLight ? 'rgba(24, 24, 27, 0.9)' : 'rgba(24, 24, 27, 0.95)';
              g.strokeStyle = dotCol;
              g.lineWidth = 1.5;
              L.drawRoundRectPath(g, -cardW / 2, cy - cardH / 2, cardW, cardH, 7);
              g.fill();
              g.stroke();

              g.fillStyle = '#fafafa';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              lines.forEach((ln, li) => {
                const ly = cy - ((lines.length - 1) * 17) / 2 + li * 17;
                g.fillText(ln, 0, ly);
              });
            }
            g.restore();
          });
        } else {
          // Bố cục DỌC (9:16)
          const topY = -th / 2 + (tl.title ? 62 : 34);
          const botY = th / 2 - 34;
          const axisX = 0;

          g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.18)' : 'rgba(255, 255, 255, 0.18)';
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(axisX, topY);
          g.lineTo(axisX, botY);
          g.stroke();

          g.strokeStyle = axisCol;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(axisX, topY);
          g.lineTo(axisX, topY + (botY - topY) * prog);
          g.stroke();

          events.forEach((ev, idx) => {
            const frac = n === 1 ? 0.5 : idx / (n - 1);
            const py = topY + (botY - topY) * frac;
            const reached = !animating || prog + 0.015 >= frac;
            const evPop = !animating ? 1 : L.easeOutBack(L.clamp((prog - frac + 0.08) / 0.14, 0, 1));
            const dotCol = ev.color || axisCol;
            const toRight = idx % 2 === 0;

            g.save();
            g.fillStyle = reached ? dotCol : (isLight ? '#d4d4d8' : '#3f3f46');
            g.strokeStyle = '#ffffff';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(axisX, py, reached ? 8.5 : 6, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();

            if (!reached) return;

            g.save();
            g.translate(axisX, py);
            g.scale(evPop, evPop);

            // Năm ở bên đối diện
            g.font = '800 17px "Oswald", "Be Vietnam Pro", sans-serif';
            g.fillStyle = dotCol;
            g.textAlign = toRight ? 'right' : 'left';
            g.textBaseline = 'middle';
            g.fillText(String(ev.year || ''), toRight ? -20 : 20, 0);

            if (ev.label && ev.label.trim()) {
              g.font = '700 13px "Be Vietnam Pro", sans-serif';
              const maxCardW = Math.max(96, tw / 2 - 34);
              const lines = L.getWrappedLines(g, ev.label, maxCardW - 14).slice(0, 2);
              const cardW = Math.min(maxCardW, Math.max(...lines.map((l) => g.measureText(l).width), 48) + 16);
              const cardH = lines.length * 17 + 10;
              const cx = toRight ? (18 + cardW / 2) : (-18 - cardW / 2);

              g.fillStyle = 'rgba(24, 24, 27, 0.94)';
              g.strokeStyle = dotCol;
              g.lineWidth = 1.5;
              L.drawRoundRectPath(g, cx - cardW / 2, -cardH / 2, cardW, cardH, 7);
              g.fill();
              g.stroke();

              g.fillStyle = '#fafafa';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              lines.forEach((ln, li) => {
                const ly = -((lines.length - 1) * 17) / 2 + li * 17;
                g.fillText(ln, cx, ly);
              });
            }
            g.restore();
          });
        }
      }

      g.restore();
    }
  };
  L.drawPieCharts = (g, scene, localT, animating, dur, W, H) => {
    for (const ch of (scene.pieCharts || [])) {
      if (ch.hidden) continue;
      const startT = ch.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(ch, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.35, 0, 1) : 1;
      const growDur = Math.max(0.25, Number(ch.growDuration) || 1.4);
      const drawP = animating ? L.easeOutCubic(L.clamp((localT - startT) / growDur, 0, 1)) : 1;

      const cw = Math.max(240, ch.w || 480);
      const chH = Math.max(180, ch.h || 320);
      const items = Array.isArray(ch.items) ? ch.items : [];
      const isLight = ch.bgStyle === 'light';
      const txtCol = ch.textColor || (isLight ? '#18181b' : '#fafafa');

      g.save();
      g.translate(ch.x + (exitTf.dx || 0), ch.y + (exitTf.dy || 0));
      g.scale(exitTf.dScale || 1, exitTf.dScale || 1);
      g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);

      if (ch.bgStyle !== 'none') {
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.35)';
        g.shadowBlur = 16;
        g.shadowOffsetY = 6;
        g.fillStyle = isLight ? 'rgba(248, 247, 243, 0.95)' : (ch.bgColor || 'rgba(9, 9, 11, 0.88)');
        L.drawRoundRectPath(g, -cw / 2, -chH / 2, cw, chH, 12);
        g.fill();
        g.restore();

        g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.14)' : 'rgba(255, 255, 255, 0.12)';
        g.lineWidth = 1.5;
        L.drawRoundRectPath(g, -cw / 2, -chH / 2, cw, chH, 12);
        g.stroke();
      }

      const topPad = ch.title ? 46 : 20;
      if (ch.title) {
        g.font = '800 18px "Oswald", "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtCol;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(ch.title, -cw / 2 + 24, -chH / 2 + 24);
      }

      const total = items.reduce((sum, it) => sum + Math.max(0, Number(it.value) || 0), 0);
      if (total > 0) {
        const showLeg = ch.showLegend !== false && cw >= 320;
        const availW = showLeg ? cw * 0.56 : cw - 40;
        const availH = chH - topPad - 24;
        const radius = Math.max(36, Math.min(availW, availH) / 2 - 10);
        const cx = showLeg ? (-cw / 2 + 24 + availW / 2) : 0;
        const cy = -chH / 2 + topPad + availH / 2;

        const maxSweep = Math.PI * 2 * drawP;
        const startBase = -Math.PI / 2;
        let acc = 0;

        items.forEach((it) => {
          const val = Math.max(0, Number(it.value) || 0);
          if (val <= 0) return;
          const frac = val / total;
          const sliceAng = frac * Math.PI * 2;
          const a0 = acc;
          const a1 = Math.min(maxSweep, acc + sliceAng);
          acc += sliceAng;
          if (a1 <= a0 + 0.001) return;

          const midAng = startBase + a0 + (a1 - a0) / 2;
          const expOffset = it.explode ? 10 * drawP : 0;
          const sx = cx + Math.cos(midAng) * expOffset;
          const sy = cy + Math.sin(midAng) * expOffset;

          g.save();
          g.beginPath();
          if (ch.donut) {
            const innerR = radius * 0.54;
            g.arc(sx, sy, radius, startBase + a0, startBase + a1, false);
            g.arc(sx, sy, innerR, startBase + a1, startBase + a0, true);
          } else {
            g.moveTo(sx, sy);
            g.arc(sx, sy, radius, startBase + a0, startBase + a1, false);
          }
          g.closePath();
          g.fillStyle = it.color || '#f59e0b';
          g.fill();
          g.strokeStyle = isLight ? '#f8f7f3' : '#09090b';
          g.lineWidth = 2;
          g.stroke();

          // Nhãn % nằm trên lát cắt đủ rộng
          if (ch.showPercent !== false && (a1 - a0) >= 0.34) {
            const lblR = ch.donut ? radius * 0.77 : radius * 0.62;
            const lx = sx + Math.cos(midAng) * lblR;
            const ly = sy + Math.sin(midAng) * lblR;
            g.font = '800 12px "Be Vietnam Pro", sans-serif';
            g.fillStyle = '#ffffff';
            g.shadowColor = 'rgba(0,0,0,0.65)';
            g.shadowBlur = 4;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(`${Math.round(frac * 100)}%`, lx, ly);
          }
          g.restore();
        });

        // Chữ ở tâm Donut
        if (ch.donut && ch.centerLabel && ch.centerLabel.trim()) {
          g.font = '800 22px "Oswald", "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtCol;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(ch.centerLabel, cx, cy);
        }

        // Cột chú giải bên phải
        if (showLeg) {
          const legX = -cw / 2 + 28 + availW;
          const rowH = Math.min(28, (availH - 8) / Math.max(1, items.length));
          const startY = cy - ((items.length - 1) * rowH) / 2;
          items.forEach((it, idx) => {
            const pct = Math.round((Math.max(0, Number(it.value) || 0) / total) * 100);
            const ry = startY + idx * rowH;
            g.fillStyle = it.color || '#f59e0b';
            L.drawRoundRectPath(g, legX, ry - 6, 12, 12, 3);
            g.fill();

            g.font = '700 13px "Be Vietnam Pro", sans-serif';
            g.fillStyle = txtCol;
            g.textAlign = 'left';
            g.textBaseline = 'middle';
            const text = `${it.label || ''} (${pct}%)`;
            g.fillText(text, legX + 18, ry);
          });
        }
      }

      g.restore();
    }
  };

  // =========================================================================
  // 4. BẢNG CHỈNH SỬA TRONG INSPECTOR (TAB ĐƯỜNG)
  // =========================================================================
  L.renderExtraChartsInspectorPanels = (sc, dur, exitOptsFn) => {
    const selLc = L.state.selectedType === 'linechart'
      ? (sc.lineCharts || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    const selTl = L.state.selectedType === 'timeline'
      ? (sc.timelines || []).find((t) => t.id === L.state.selectedId) || null
      : null;
    const selPie = L.state.selectedType === 'piechart'
      ? (sc.pieCharts || []).find((c) => c.id === L.state.selectedId) || null
      : null;

    const lineChartHtml = selLc ? `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-cyan-500/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-cyan-300 text-xs flex items-center gap-1.5">${L.ico('show_chart', 'ic-sm')} Biểu Đồ Đường (Line Chart)</span>
          <div class="flex items-center gap-1">
            <button id="btnDupLch" title="Nhân bản biểu đồ đường" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelLch" title="Xóa biểu đồ đường" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>
        <input id="inpLchTitle" type="text" value="${L.escapeHtml(selLc.title || '')}" placeholder="Tiêu đề biểu đồ..."
          class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-semibold" />
        <div class="grid grid-cols-3 gap-1.5 items-center">
          <select id="selLchBg" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="dark" ${(selLc.bgStyle || 'dark') === 'dark' ? 'selected' : ''}>Nền tối</option>
            <option value="light" ${selLc.bgStyle === 'light' ? 'selected' : ''}>Nền sáng</option>
            <option value="none" ${selLc.bgStyle === 'none' ? 'selected' : ''}>Trong suốt</option>
          </select>
          <input id="inpLchUnit" type="text" value="${L.escapeHtml(selLc.unit || '')}" placeholder="Đơn vị" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
          <input id="inpLchColor" type="color" value="${selLc.color || '#f59e0b'}" title="Màu đường biểu đồ" class="w-full h-7 rounded bg-transparent cursor-pointer" />
        </div>
        <div class="flex items-center justify-between text-[10px] text-zinc-300">
          <label class="flex items-center gap-1 cursor-pointer"><input id="chkLchSmooth" type="checkbox" ${selLc.smooth !== false ? 'checked' : ''} /> Đường cong</label>
          <label class="flex items-center gap-1 cursor-pointer"><input id="chkLchArea" type="checkbox" ${selLc.areaFill ? 'checked' : ''} /> Tô vùng</label>
          <label class="flex items-center gap-1 cursor-pointer"><input id="chkLchVals" type="checkbox" ${selLc.showValues !== false ? 'checked' : ''} /> Hiện số</label>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valLchW" class="text-amber-300">${selLc.w || 540}px</b></div>
            <input id="rngLchW" type="range" min="220" max="${L.state.width - 40}" step="10" value="${selLc.w || 540}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valLchH" class="text-amber-300">${selLc.h || 310}px</b></div>
            <input id="rngLchH" type="range" min="160" max="${L.state.height - 60}" step="10" value="${selLc.h || 310}" class="w-full" />
          </div>
        </div>

        <div class="space-y-1.5 pt-1 border-t border-zinc-800/80">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold text-zinc-300">Các mốc dữ liệu (${(selLc.items || []).length})</span>
            <div class="flex items-center gap-1">
              <button id="btnPasteLchCsv" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 text-[10px] font-bold">Dán CSV</button>
              <button id="btnAddLchPt" class="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/40 text-cyan-300 text-[10px] font-bold">+ Mốc</button>
            </div>
          </div>
          <div class="space-y-1 max-h-44 overflow-y-auto">
            ${(selLc.items || []).map((it, idx) => `
              <div class="p-1.5 rounded bg-zinc-900/80 border border-zinc-800 space-y-1">
                <div class="flex items-center gap-1">
                  <input data-lidx="${idx}" data-lprop="label" type="text" value="${L.escapeHtml(it.label || '')}" placeholder="Trục X" class="lch-pt-inp flex-1 min-w-0 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-white" />
                  <input data-lidx="${idx}" data-lprop="value" type="number" step="any" value="${it.value ?? 0}" class="lch-pt-inp w-16 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-white" />
                  <label title="Đánh dấu điểm đột biến / nổi bật" class="flex items-center gap-0.5 text-[10px] text-red-300 cursor-pointer shrink-0">
                    <input data-lidx="${idx}" type="checkbox" ${it.highlight ? 'checked' : ''} class="lch-pt-hl" /> Nhấn
                  </label>
                  <button data-lidx="${idx}" title="Xóa mốc" class="del-lch-pt icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
                </div>
                ${it.highlight ? `
                  <input data-lidx="${idx}" data-lprop="note" type="text" value="${L.escapeHtml(it.note || '')}" placeholder="Nhãn điểm nhấn (vd: Khủng hoảng)..."
                    class="lch-pt-inp w-full px-1.5 py-0.5 rounded bg-zinc-950 border border-red-500/40 text-[10px] text-red-200" />
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valLchStart">${(selLc.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngLchStart" type="range" min="0" max="${dur}" step="0.1" value="${selLc.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian vẽ</span><b id="valLchDur">${(selLc.growDuration || 1.8).toFixed(1)}s</b></div>
            <input id="rngLchDur" type="range" min="0.3" max="${Math.max(4, dur)}" step="0.1" value="${selLc.growDuration || 1.8}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 items-end">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valLchExit">${(selLc.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngLchExit" type="range" min="0" max="${dur}" step="0.1" value="${selLc.exitTime ?? dur}" class="w-full" />
          </div>
          <select id="selLchExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${exitOptsFn(selLc.exitEffect || 'none')}
          </select>
        </div>
      </div>
    ` : '';

    const timelineHtml = selTl ? `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-amber-500/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-amber-300 text-xs flex items-center gap-1.5">${L.ico('linear_scale', 'ic-sm')} Dòng Thời Gian Lịch Sử</span>
          <div class="flex items-center gap-1">
            <button id="btnDupTml" title="Nhân bản dòng thời gian" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelTml" title="Xóa dòng thời gian" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>
        <input id="inpTmlTitle" type="text" value="${L.escapeHtml(selTl.title || '')}" placeholder="Tiêu đề dòng thời gian..."
          class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-semibold" />
        <div class="grid grid-cols-3 gap-1.5 items-center">
          <select id="selTmlOrient" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="horizontal" ${(selTl.orientation || 'horizontal') === 'horizontal' ? 'selected' : ''}>Trục Ngang</option>
            <option value="vertical" ${selTl.orientation === 'vertical' ? 'selected' : ''}>Trục Dọc</option>
          </select>
          <select id="selTmlBg" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="dark" ${(selTl.bgStyle || 'dark') === 'dark' ? 'selected' : ''}>Nền tối</option>
            <option value="light" ${selTl.bgStyle === 'light' ? 'selected' : ''}>Nền sáng</option>
            <option value="none" ${selTl.bgStyle === 'none' ? 'selected' : ''}>Trong suốt</option>
          </select>
          <input id="inpTmlColor" type="color" value="${selTl.color || '#f59e0b'}" title="Màu trục chính" class="w-full h-7 rounded bg-transparent cursor-pointer" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valTmlW" class="text-amber-300">${selTl.w || 780}px</b></div>
            <input id="rngTmlW" type="range" min="240" max="${L.state.width - 30}" step="10" value="${selTl.w || 780}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valTmlH" class="text-amber-300">${selTl.h || 230}px</b></div>
            <input id="rngTmlH" type="range" min="150" max="${L.state.height - 60}" step="10" value="${selTl.h || 230}" class="w-full" />
          </div>
        </div>

        <div class="space-y-1.5 pt-1 border-t border-zinc-800/80">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold text-zinc-300">Các mốc lịch sử (${(selTl.events || []).length})</span>
            <div class="flex items-center gap-1">
              <button id="btnPasteTmlCsv" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 text-[10px] font-bold">Dán CSV</button>
              <button id="btnAddTmlEv" class="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-amber-300 text-[10px] font-bold">+ Mốc</button>
            </div>
          </div>
          <div class="space-y-1 max-h-40 overflow-y-auto">
            ${(selTl.events || []).map((ev, idx) => `
              <div class="flex items-center gap-1">
                <input data-tidx="${idx}" data-tprop="color" type="color" value="${ev.color || '#f59e0b'}" class="tml-ev-inp w-6 h-6 rounded bg-transparent cursor-pointer shrink-0" />
                <input data-tidx="${idx}" data-tprop="year" type="text" value="${L.escapeHtml(ev.year || '')}" placeholder="Năm" class="tml-ev-inp w-14 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-amber-300" />
                <input data-tidx="${idx}" data-tprop="label" type="text" value="${L.escapeHtml(ev.label || '')}" placeholder="Sự kiện..." class="tml-ev-inp flex-1 min-w-0 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                <button data-tidx="${idx}" title="Xóa mốc" class="del-tml-ev icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valTmlStart">${(selTl.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngTmlStart" type="range" min="0" max="${dur}" step="0.1" value="${selTl.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian chạy</span><b id="valTmlDur">${(selTl.growDuration || 2.2).toFixed(1)}s</b></div>
            <input id="rngTmlDur" type="range" min="0.4" max="${Math.max(4, dur)}" step="0.1" value="${selTl.growDuration || 2.2}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 items-end">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valTmlExit">${(selTl.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngTmlExit" type="range" min="0" max="${dur}" step="0.1" value="${selTl.exitTime ?? dur}" class="w-full" />
          </div>
          <select id="selTmlExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${exitOptsFn(selTl.exitEffect || 'none')}
          </select>
        </div>
      </div>
    ` : '';

    const pieChartHtml = selPie ? `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-emerald-500/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-emerald-300 text-xs flex items-center gap-1.5">${L.ico('pie_chart', 'ic-sm')} Biểu Đồ Tròn / Donut</span>
          <div class="flex items-center gap-1">
            <button id="btnDupPie" title="Nhân bản biểu đồ tròn" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelPie" title="Xóa biểu đồ tròn" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>
        <input id="inpPieTitle" type="text" value="${L.escapeHtml(selPie.title || '')}" placeholder="Tiêu đề biểu đồ..."
          class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-semibold" />
        <div class="grid grid-cols-2 gap-1.5 items-center">
          <select id="selPieBg" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="dark" ${(selPie.bgStyle || 'dark') === 'dark' ? 'selected' : ''}>Nền tối</option>
            <option value="light" ${selPie.bgStyle === 'light' ? 'selected' : ''}>Nền sáng</option>
            <option value="none" ${selPie.bgStyle === 'none' ? 'selected' : ''}>Trong suốt</option>
          </select>
          <input id="inpPieCenter" type="text" value="${L.escapeHtml(selPie.centerLabel || '')}" placeholder="Chữ ở tâm Donut..."
            class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
        </div>
        <div class="flex items-center justify-between text-[10px] text-zinc-300">
          <label class="flex items-center gap-1 cursor-pointer"><input id="chkPieDonut" type="checkbox" ${selPie.donut ? 'checked' : ''} /> Dạng Donut</label>
          <label class="flex items-center gap-1 cursor-pointer"><input id="chkPieLeg" type="checkbox" ${selPie.showLegend !== false ? 'checked' : ''} /> Chú giải</label>
          <label class="flex items-center gap-1 cursor-pointer"><input id="chkPiePct" type="checkbox" ${selPie.showPercent !== false ? 'checked' : ''} /> Hiện %</label>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valPieW" class="text-emerald-300">${selPie.w || 480}px</b></div>
            <input id="rngPieW" type="range" min="240" max="${L.state.width - 40}" step="10" value="${selPie.w || 480}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valPieH" class="text-emerald-300">${selPie.h || 320}px</b></div>
            <input id="rngPieH" type="range" min="180" max="${L.state.height - 60}" step="10" value="${selPie.h || 320}" class="w-full" />
          </div>
        </div>
        <div class="space-y-1.5 pt-1 border-t border-zinc-800/80">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold text-zinc-300">Các lát cắt (${(selPie.items || []).length})</span>
            <div class="flex items-center gap-1">
              <button id="btnPastePieCsv" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 text-[10px] font-bold">Dán CSV</button>
              <button id="btnAddPieIt" class="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">+ Lát</button>
            </div>
          </div>
          <div class="space-y-1 max-h-40 overflow-y-auto">
            ${(selPie.items || []).map((it, idx) => `
              <div class="flex items-center gap-1">
                <input data-pidx="${idx}" data-pprop="color" type="color" value="${it.color || '#f59e0b'}" class="pie-it-inp w-6 h-6 rounded bg-transparent cursor-pointer shrink-0" />
                <input data-pidx="${idx}" data-pprop="label" type="text" value="${L.escapeHtml(it.label || '')}" placeholder="Tên" class="pie-it-inp flex-1 min-w-0 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                <input data-pidx="${idx}" data-pprop="value" type="number" step="any" min="0" value="${it.value ?? 0}" class="pie-it-inp w-14 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                <label title="Tách lát cắt ra ngoài để nhấn mạnh" class="text-[10px] text-amber-300 flex items-center gap-0.5 cursor-pointer shrink-0">
                  <input data-pidx="${idx}" type="checkbox" ${it.explode ? 'checked' : ''} class="pie-it-exp" /> Tách
                </label>
                <button data-pidx="${idx}" title="Xóa lát" class="del-pie-it icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valPieStart">${(selPie.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngPieStart" type="range" min="0" max="${dur}" step="0.1" value="${selPie.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian vẽ</span><b id="valPieDur">${(selPie.growDuration || 1.4).toFixed(1)}s</b></div>
            <input id="rngPieDur" type="range" min="0.3" max="${Math.max(4, dur)}" step="0.1" value="${selPie.growDuration || 1.4}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 items-end">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valPieExit">${(selPie.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngPieExit" type="range" min="0" max="${dur}" step="0.1" value="${selPie.exitTime ?? dur}" class="w-full" />
          </div>
          <select id="selPieExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${exitOptsFn(selPie.exitEffect || 'none')}
          </select>
        </div>
      </div>
    ` : '';

    return lineChartHtml + timelineHtml + pieChartHtml;
  };

 L.bindExtraChartsInspectorEvents = (sc, body, blockIfLocked) => {
    const selLc = L.state.selectedType === 'linechart'
      ? (sc.lineCharts || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    if (selLc) {
      document.getElementById('btnDupLch').onclick = () => {
        const copy = JSON.parse(JSON.stringify(selLc));
        copy.id = L.uid('lch');
        copy.locked = false;
        copy.x += 24; copy.y += 24;
        sc.lineCharts.push(copy);
        L.commitHistory();
        L.selectElement('linechart', copy.id, 'red');
        L.showToast('Đã nhân bản biểu đồ đường');
      };
      document.getElementById('btnDelLch').onclick = () => {
        if (blockIfLocked(selLc)) return;
        sc.lineCharts = sc.lineCharts.filter((c) => c.id !== selLc.id);
        L.state.selectedType = 'scene'; L.state.selectedId = null;
        L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };
      document.getElementById('inpLchTitle').oninput = (e) => {
        selLc.title = e.target.value;
        L.updateElementRowLabel(selLc.id, selLc.title || 'Biểu đồ đường');
        L.requestRender();
      };
      document.getElementById('inpLchTitle').onchange = () => L.commitHistory();
      document.getElementById('selLchBg').onchange = (e) => {
        selLc.bgStyle = e.target.value;
        selLc.textColor = selLc.bgStyle === 'light' ? '#18181b' : '#fafafa';
        L.commitHistory(); L.requestRender();
      };
      document.getElementById('inpLchUnit').oninput = (e) => { selLc.unit = e.target.value; L.requestRender(); };
      document.getElementById('inpLchUnit').onchange = () => L.commitHistory();
      document.getElementById('inpLchColor').oninput = (e) => { selLc.color = e.target.value; L.requestRender(); };
      document.getElementById('inpLchColor').onchange = () => L.commitHistory();
      document.getElementById('chkLchSmooth').onchange = (e) => { selLc.smooth = e.target.checked; L.commitHistory(); L.requestRender(); };
      document.getElementById('chkLchArea').onchange = (e) => { selLc.areaFill = e.target.checked; L.commitHistory(); L.requestRender(); };
      document.getElementById('chkLchVals').onchange = (e) => { selLc.showValues = e.target.checked; L.commitHistory(); L.requestRender(); };
      document.getElementById('rngLchW').oninput = (e) => { selLc.w = parseInt(e.target.value, 10); document.getElementById('valLchW').textContent = selLc.w + 'px'; L.requestRender(); };
      document.getElementById('rngLchW').onchange = () => L.commitHistory();
      document.getElementById('rngLchH').oninput = (e) => { selLc.h = parseInt(e.target.value, 10); document.getElementById('valLchH').textContent = selLc.h + 'px'; L.requestRender(); };
      document.getElementById('rngLchH').onchange = () => L.commitHistory();
      const btnCsvL = document.getElementById('btnPasteLchCsv');
      if (btnCsvL && L.openCsvPasteForChart) btnCsvL.onclick = () => L.openCsvPasteForChart('line', selLc);
      document.getElementById('btnAddLchPt').onclick = () => {
        const last = selLc.items[selLc.items.length - 1];
        selLc.items.push({
          label: `M${selLc.items.length + 1}`,
          value: last ? Math.round((Number(last.value) || 40) + 15) : 50,
          highlight: false,
          note: ''
        });
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
      body.querySelectorAll('.lch-pt-inp').forEach((inp) => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.dataset.lidx, 10);
          const prop = inp.dataset.lprop;
          if (!selLc.items[idx]) return;
          selLc.items[idx][prop] = prop === 'value' ? (parseFloat(e.target.value) || 0) : e.target.value;
          L.requestRender();
        };
        inp.onchange = () => L.commitHistory();
      });
      body.querySelectorAll('.lch-pt-hl').forEach((chk) => {
        chk.onchange = (e) => {
          const idx = parseInt(chk.dataset.lidx, 10);
          if (!selLc.items[idx]) return;
          selLc.items[idx].highlight = e.target.checked;
          L.commitHistory(); L.renderInspector(); L.requestRender();
        };
      });
      body.querySelectorAll('.del-lch-pt').forEach((b) => {
        b.onclick = () => {
          if (selLc.items.length <= 2) { L.showToast('Biểu đồ đường cần ít nhất 2 mốc'); return; }
          selLc.items.splice(parseInt(b.dataset.lidx, 10), 1);
          L.commitHistory(); L.renderInspector(); L.requestRender();
        };
      });
      document.getElementById('rngLchStart').oninput = (e) => { selLc.startTime = parseFloat(e.target.value); document.getElementById('valLchStart').textContent = selLc.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngLchStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngLchDur').oninput = (e) => { selLc.growDuration = parseFloat(e.target.value); document.getElementById('valLchDur').textContent = selLc.growDuration.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngLchDur').onchange = () => L.commitHistory();
      document.getElementById('rngLchExit').oninput = (e) => { selLc.exitTime = parseFloat(e.target.value); document.getElementById('valLchExit').textContent = selLc.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngLchExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selLchExit').onchange = (e) => { selLc.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
    }

    const selTl = L.state.selectedType === 'timeline'
      ? (sc.timelines || []).find((t) => t.id === L.state.selectedId) || null
      : null;
    if (selTl) {
      document.getElementById('btnDupTml').onclick = () => {
        const copy = JSON.parse(JSON.stringify(selTl));
        copy.id = L.uid('tml');
        copy.locked = false;
        copy.x += 24; copy.y += 24;
        sc.timelines.push(copy);
        L.commitHistory();
        L.selectElement('timeline', copy.id, 'red');
        L.showToast('Đã nhân bản dòng thời gian');
      };
      document.getElementById('btnDelTml').onclick = () => {
        if (blockIfLocked(selTl)) return;
        sc.timelines = sc.timelines.filter((t) => t.id !== selTl.id);
        L.state.selectedType = 'scene'; L.state.selectedId = null;
        L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };
      document.getElementById('inpTmlTitle').oninput = (e) => {
        selTl.title = e.target.value;
        L.updateElementRowLabel(selTl.id, selTl.title || 'Dòng thời gian');
        L.requestRender();
      };
      document.getElementById('inpTmlTitle').onchange = () => L.commitHistory();
      document.getElementById('selTmlOrient').onchange = (e) => {
        selTl.orientation = e.target.value;
        if (selTl.orientation === 'vertical' && selTl.w > selTl.h) {
          const tmp = selTl.w;
          selTl.w = Math.min(L.state.width - 40, Math.max(320, selTl.h * 1.6));
          selTl.h = Math.min(L.state.height - 80, Math.max(380, tmp * 0.72));
        } else if (selTl.orientation === 'horizontal' && selTl.h > selTl.w) {
          const tmp = selTl.h;
          selTl.h = Math.min(L.state.height - 80, Math.max(210, selTl.w * 0.55));
          selTl.w = Math.min(L.state.width - 60, Math.max(520, tmp * 1.25));
        }
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
      document.getElementById('selTmlBg').onchange = (e) => {
        selTl.bgStyle = e.target.value;
        selTl.textColor = selTl.bgStyle === 'light' ? '#18181b' : '#fafafa';
        L.commitHistory(); L.requestRender();
      };
      document.getElementById('inpTmlColor').oninput = (e) => { selTl.color = e.target.value; L.requestRender(); };
      document.getElementById('inpTmlColor').onchange = () => L.commitHistory();
      document.getElementById('rngTmlW').oninput = (e) => { selTl.w = parseInt(e.target.value, 10); document.getElementById('valTmlW').textContent = selTl.w + 'px'; L.requestRender(); };
      document.getElementById('rngTmlW').onchange = () => L.commitHistory();
      document.getElementById('rngTmlH').oninput = (e) => { selTl.h = parseInt(e.target.value, 10); document.getElementById('valTmlH').textContent = selTl.h + 'px'; L.requestRender(); };
      document.getElementById('rngTmlH').onchange = () => L.commitHistory();
      const btnCsvT = document.getElementById('btnPasteTmlCsv');
      if (btnCsvT && L.openCsvPasteForChart) btnCsvT.onclick = () => L.openCsvPasteForChart('timeline', selTl);
      document.getElementById('btnAddTmlEv').onclick = () => {
        const palette = ['#38bdf8', '#f59e0b', '#10b981', '#ef4444', '#a78bfa'];
        const n = (selTl.events || []).length;
        selTl.events.push({
          year: String(2020 + n),
          label: `Sự kiện #${n + 1}`,
          color: palette[n % palette.length]
        });
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
      body.querySelectorAll('.tml-ev-inp').forEach((inp) => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.dataset.tidx, 10);
          const prop = inp.dataset.tprop;
          if (selTl.events[idx]) selTl.events[idx][prop] = e.target.value;
          L.requestRender();
        };
        inp.onchange = () => L.commitHistory();
      });
      body.querySelectorAll('.del-tml-ev').forEach((b) => {
        b.onclick = () => {
          if (selTl.events.length <= 2) { L.showToast('Dòng thời gian cần ít nhất 2 mốc'); return; }
          selTl.events.splice(parseInt(b.dataset.tidx, 10), 1);
          L.commitHistory(); L.renderInspector(); L.requestRender();
        };
      });
      document.getElementById('rngTmlStart').oninput = (e) => { selTl.startTime = parseFloat(e.target.value); document.getElementById('valTmlStart').textContent = selTl.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngTmlStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngTmlDur').oninput = (e) => { selTl.growDuration = parseFloat(e.target.value); document.getElementById('valTmlDur').textContent = selTl.growDuration.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngTmlDur').onchange = () => L.commitHistory();
      document.getElementById('rngTmlExit').oninput = (e) => { selTl.exitTime = parseFloat(e.target.value); document.getElementById('valTmlExit').textContent = selTl.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngTmlExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selTmlExit').onchange = (e) => { selTl.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
    }

    const selPie = L.state.selectedType === 'piechart'
      ? (sc.pieCharts || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    if (selPie) {
      document.getElementById('btnDupPie').onclick = () => {
        const copy = JSON.parse(JSON.stringify(selPie));
        copy.id = L.uid('pie');
        copy.locked = false;
        copy.x += 24;
        copy.y += 24;
        sc.pieCharts.push(copy);
        L.commitHistory();
        L.selectElement('piechart', copy.id, 'red');
        L.showToast('Đã nhân bản biểu đồ tròn');
      };
      document.getElementById('btnDelPie').onclick = () => {
        if (blockIfLocked(selPie)) return;
        sc.pieCharts = sc.pieCharts.filter((c) => c.id !== selPie.id);
        L.state.selectedType = 'scene';
        L.state.selectedId = null;
        L.commitHistory();
        L.renderElementList();
        L.renderInspector();
        if (L.renderMiniTimeline) L.renderMiniTimeline();
        L.requestRender();
      };
      document.getElementById('inpPieTitle').oninput = (e) => {
        selPie.title = e.target.value;
        L.updateElementRowLabel(selPie.id, selPie.title || 'Biểu đồ tròn');
        L.requestRender();
      };
      document.getElementById('inpPieTitle').onchange = () => L.commitHistory();
      document.getElementById('selPieBg').onchange = (e) => {
        selPie.bgStyle = e.target.value;
        selPie.textColor = selPie.bgStyle === 'light' ? '#18181b' : '#fafafa';
        L.commitHistory();
        L.requestRender();
      };
      document.getElementById('inpPieCenter').oninput = (e) => { selPie.centerLabel = e.target.value; L.requestRender(); };
      document.getElementById('inpPieCenter').onchange = () => L.commitHistory();
      document.getElementById('chkPieDonut').onchange = (e) => { selPie.donut = e.target.checked; L.commitHistory(); L.requestRender(); };
      document.getElementById('chkPieLeg').onchange = (e) => { selPie.showLegend = e.target.checked; L.commitHistory(); L.requestRender(); };
      document.getElementById('chkPiePct').onchange = (e) => { selPie.showPercent = e.target.checked; L.commitHistory(); L.requestRender(); };
      document.getElementById('rngPieW').oninput = (e) => { selPie.w = parseInt(e.target.value, 10); document.getElementById('valPieW').textContent = selPie.w + 'px'; L.requestRender(); };
      document.getElementById('rngPieW').onchange = () => L.commitHistory();
      document.getElementById('rngPieH').oninput = (e) => { selPie.h = parseInt(e.target.value, 10); document.getElementById('valPieH').textContent = selPie.h + 'px'; L.requestRender(); };
      document.getElementById('rngPieH').onchange = () => L.commitHistory();
      const btnCsvP = document.getElementById('btnPastePieCsv');
      if (btnCsvP && L.openCsvPasteForChart) btnCsvP.onclick = () => L.openCsvPasteForChart('pie', selPie);
      document.getElementById('btnAddPieIt').onclick = () => {
        const pal = ['#f59e0b', '#38bdf8', '#10b981', '#ef4444', '#a78bfa', '#ec4899'];
        selPie.items.push({ label: `Mục ${selPie.items.length + 1}`, value: 20, color: pal[selPie.items.length % pal.length], explode: false });
        L.commitHistory();
        L.renderInspector();
        L.requestRender();
      };
      body.querySelectorAll('.pie-it-inp').forEach((inp) => {
        inp.oninput = (e) => {
          const idx = parseInt(inp.dataset.pidx, 10);
          const prop = inp.dataset.pprop;
          if (selPie.items[idx]) selPie.items[idx][prop] = prop === 'value' ? (parseFloat(e.target.value) || 0) : e.target.value;
          L.requestRender();
        };
        inp.onchange = () => L.commitHistory();
      });
      body.querySelectorAll('.pie-it-exp').forEach((chk) => {
        chk.onchange = (e) => {
          const idx = parseInt(chk.dataset.pidx, 10);
          if (selPie.items[idx]) selPie.items[idx].explode = e.target.checked;
          L.commitHistory();
          L.requestRender();
        };
      });
      body.querySelectorAll('.del-pie-it').forEach((b) => {
        b.onclick = () => {
          if (selPie.items.length <= 2) { L.showToast('Biểu đồ tròn cần ít nhất 2 lát cắt'); return; }
          selPie.items.splice(parseInt(b.dataset.pidx, 10), 1);
          L.commitHistory();
          L.renderInspector();
          L.requestRender();
        };
      });
      document.getElementById('rngPieStart').oninput = (e) => { selPie.startTime = parseFloat(e.target.value); document.getElementById('valPieStart').textContent = selPie.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngPieStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngPieDur').oninput = (e) => { selPie.growDuration = parseFloat(e.target.value); document.getElementById('valPieDur').textContent = selPie.growDuration.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngPieDur').onchange = () => L.commitHistory();
      document.getElementById('rngPieExit').oninput = (e) => { selPie.exitTime = parseFloat(e.target.value); document.getElementById('valPieExit').textContent = selPie.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngPieExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selPieExit').onchange = (e) => { selPie.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
    }
  };
})();