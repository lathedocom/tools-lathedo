(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let censorCanvas = null;

  function ensureCensorCanvas(w, h) {
    if (!censorCanvas) censorCanvas = document.createElement('canvas');
    if (censorCanvas.width !== w || censorCanvas.height !== h) {
      censorCanvas.width = w;
      censorCanvas.height = h;
    }
    return censorCanvas;
  }

  // =========================================================================
  // 1. NHẬP DỮ LIỆU SIÊU TỐC (PASTE CSV / EXCEL CHO BIỂU ĐỒ & DÒNG THỜI GIAN)
  // =========================================================================
  const CSV_PALETTE = ['#38bdf8', '#f59e0b', '#10b981', '#ef4444', '#a78bfa', '#ec4899', '#14b8a6', '#f97316'];

  function ensureCsvModal() {
    let modal = document.getElementById('voxCsvModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'voxCsvModal';
    modal.className = 'hidden fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-3';
    modal.innerHTML = `
      <div class="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-2xl p-4 space-y-3 shadow-2xl">
        <div class="flex items-center justify-between border-b border-zinc-800 pb-2">
          <h3 id="csvModalTitle" class="font-extrabold text-sm text-amber-400 flex items-center gap-1.5">
            ${L.ico ? L.ico('table_chart', 'ic-md') : ''} Dán Dữ Liệu Bảng (CSV / Excel)
          </h3>
          <button id="btnCloseCsvModal" class="icon-btn-sm">${L.ico ? L.ico('close', 'ic-sm') : '✕'}</button>
        </div>
        <p id="csvModalHint" class="text-[11px] text-zinc-400 leading-relaxed"></p>
        <textarea id="txtCsvInput" rows="7" placeholder="2022, 35&#10;2023, 62&#10;2024, 94"
          class="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-amber-500 outline-none text-xs font-mono text-zinc-100"></textarea>
        <div class="flex items-center justify-end gap-2">
          <button id="btnCancelCsvModal" class="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold">Hủy</button>
          <button id="btnApplyCsvModal" class="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold">Áp dụng dữ liệu</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.classList.add('hidden');
    modal.querySelector('#btnCloseCsvModal').onclick = close;
    modal.querySelector('#btnCancelCsvModal').onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };
    return modal;
  }

  function parseCsvRows(raw) {
    return String(raw || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const sep = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : ',');
        return line.split(sep).map((cell) => cell.trim().replace(/^["']|["']$/g, ''));
      })
      .filter((cols) => cols.length >= 2);
  }

  L.openCsvPasteForChart = (chartType, chartObj) => {
    if (!chartObj) return;
    const modal = ensureCsvModal();
    const titleEl = modal.querySelector('#csvModalTitle');
    const hintEl = modal.querySelector('#csvModalHint');
    const txtEl = modal.querySelector('#txtCsvInput');
    const btnApply = modal.querySelector('#btnApplyCsvModal');

    if (chartType === 'timeline') {
      titleEl.innerHTML = `${L.ico('table_chart', 'ic-md')} Dán Mốc Dòng Thời Gian`;
      hintEl.textContent = 'Mỗi dòng gồm: Năm/Mốc, Sự kiện (ngăn cách bằng dấu phẩy, chấm phẩy hoặc dán thẳng từ Excel/Sheets).';
      txtEl.value = (chartObj.events || []).map((e) => `${e.year || ''}, ${e.label || ''}`).join('\n');
    } else if (chartType === 'line') {
      titleEl.innerHTML = `${L.ico('table_chart', 'ic-md')} Dán Dữ Liệu Biểu Đồ Đường`;
      hintEl.textContent = 'Mỗi dòng gồm: Nhãn trục X, Giá trị [, Ghi chú điểm nhấn] (có thể dán thẳng từ Excel/Sheets).';
      txtEl.value = (chartObj.items || []).map((it) => `${it.label || ''}, ${it.value ?? 0}${it.highlight ? ', ' + (it.note || 'Nổi bật') : ''}`).join('\n');
    } else {
      titleEl.innerHTML = `${L.ico('table_chart', 'ic-md')} Dán Dữ Liệu Biểu Đồ`;
      hintEl.textContent = 'Mỗi dòng gồm: Nhãn, Giá trị (ngăn cách bằng dấu phẩy, chấm phẩy hoặc dán thẳng từ Excel/Sheets).';
      txtEl.value = (chartObj.items || []).map((it) => `${it.label || ''}, ${it.value ?? 0}`).join('\n');
    }

    btnApply.onclick = () => {
      const rows = parseCsvRows(txtEl.value);
      if (rows.length < 2) {
        L.showToast('Cần ít nhất 2 dòng dữ liệu hợp lệ (Nhãn, Giá trị)');
        return;
      }

      if (chartType === 'timeline') {
        chartObj.events = rows.map((cols, idx) => ({
          year: cols[0] || String(2020 + idx),
          label: cols.slice(1).join(', '),
          color: CSV_PALETTE[idx % CSV_PALETTE.length]
        }));
      } else if (chartType === 'line') {
        const parsed = rows
          .map((cols) => ({
            label: cols[0],
            value: parseFloat(String(cols[1]).replace(/[^\d.-]/g, '')),
            highlight: !!(cols[2] && cols[2].trim()),
            note: (cols[2] || '').trim()
          }))
          .filter((r) => !Number.isNaN(r.value));
        if (parsed.length < 2) { L.showToast('Giá trị cột 2 phải là số hợp lệ'); return; }
        chartObj.items = parsed;
      } else if (chartType === 'pie') {
        const parsed = rows
          .map((cols, idx) => ({
            label: cols[0],
            value: Math.max(0, parseFloat(String(cols[1]).replace(/[^\d.-]/g, ''))),
            color: CSV_PALETTE[idx % CSV_PALETTE.length],
            explode: idx === 0
          }))
          .filter((r) => !Number.isNaN(r.value));
        if (parsed.length < 2) { L.showToast('Giá trị cột 2 phải là số hợp lệ'); return; }
        chartObj.items = parsed;
      } else {
        const parsed = rows
          .map((cols, idx) => ({
            label: cols[0],
            value: parseFloat(String(cols[1]).replace(/[^\d.-]/g, '')),
            color: CSV_PALETTE[idx % CSV_PALETTE.length]
          }))
          .filter((r) => !Number.isNaN(r.value));
        if (!parsed.length) { L.showToast('Giá trị cột 2 phải là số hợp lệ'); return; }
        chartObj.items = parsed;
      }

      modal.classList.add('hidden');
      L.commitHistory();
      L.renderInspector();
      L.requestRender();
      L.showToast(`Đã nhập ${rows.length} dòng dữ liệu`);
    };

    modal.classList.remove('hidden');
    setTimeout(() => txtEl.focus(), 40);
  };

  // =========================================================================
  // 2. KHUNG CHE MỜ / KIỂM DUYỆT (BLUR / PIXELATE / CENSOR BAR)
  // =========================================================================
  L.addCensorToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.censors = sc.censors || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const item = {
      id: L.uid('cen'),
      x: Math.round(W / 2),
      y: Math.round(H / 2),
      w: 240,
      h: 96,
      mode: 'pixelate', // 'pixelate' | 'blur' | 'blackbar'
      shape: 'rect',    // 'rect' | 'ellipse'
      strength: 14,
      label: '',
      startTime: 0.3,
      exitEffect: 'fade',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.censors.push(item);
    L.commitHistory();
    L.selectElement('censor', item.id, 'red');
    L.showToast('Đã thêm Khung che mờ (kéo phủ lên mặt hoặc thông tin cần che)');
  };

  L.drawCensors = (g, scene, localT, animating, dur, W, H) => {
    const list = scene.censors || [];
    if (!list.length) return;
    const srcCanvas = g.canvas;

    for (const c of list) {
      if (c.hidden) continue;
      const startT = c.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(c, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.25, 0, 1) : 1;
      const alpha = L.clamp(enterP * exitTf.alpha, 0, 1);
      const cw = Math.max(24, (c.w || 240) * (exitTf.dScale || 1));
      const ch = Math.max(18, (c.h || 96) * (exitTf.dScale || 1));
      const cx = (c.x || W / 2) + (exitTf.dx || 0);
      const cy = (c.y || H / 2) + (exitTf.dy || 0);
      const x0 = cx - cw / 2;
      const y0 = cy - ch / 2;

      const traceShape = () => {
        if (c.shape === 'ellipse') {
          g.beginPath();
          g.ellipse(cx, cy, cw / 2, ch / 2, 0, 0, Math.PI * 2);
          g.closePath();
        } else {
          L.drawRoundRectPath(g, x0, y0, cw, ch, 8);
        }
      };

      g.save();
      g.globalAlpha = alpha;

      if (c.mode === 'blackbar') {
        traceShape();
        g.fillStyle = '#09090b';
        g.fill();
        if (c.label && c.label.trim()) {
          g.font = `800 ${L.clamp(Math.round(ch * 0.42), 12, 34)}px "Oswald", "Be Vietnam Pro", sans-serif`;
          g.fillStyle = '#fafafa';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(c.label.trim().toUpperCase(), cx, cy + 1);
        }
        g.restore();
        continue;
      }

      if (srcCanvas && typeof g.getTransform === 'function') {
        const mat = g.getTransform();
        const p1 = mat.transformPoint(new DOMPoint(x0, y0));
        const p2 = mat.transformPoint(new DOMPoint(x0 + cw, y0 + ch));
        const sx = Math.max(0, Math.floor(Math.min(p1.x, p2.x)));
        const sy = Math.max(0, Math.floor(Math.min(p1.y, p2.y)));
        const ex = Math.min(srcCanvas.width, Math.ceil(Math.max(p1.x, p2.x)));
        const ey = Math.min(srcCanvas.height, Math.ceil(Math.max(p1.y, p2.y)));
        const sw = ex - sx;
        const sh = ey - sy;

        if (sw >= 2 && sh >= 2) {
          const str = L.clamp(Number(c.strength) || 14, 4, 36);
          traceShape();
          g.clip();

          if (c.mode === 'blur') {
            const bw = Math.max(2, Math.round(sw * 0.5));
            const bh = Math.max(2, Math.round(sh * 0.5));
            const tmp = ensureCensorCanvas(bw, bh);
            const tg = tmp.getContext('2d');
            tg.clearRect(0, 0, bw, bh);
            tg.save();
            if (typeof tg.filter === 'string') tg.filter = `blur(${Math.max(2, Math.round(str * 0.55))}px)`;
            tg.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, bw, bh);
            tg.restore();
            g.imageSmoothingEnabled = true;
            g.drawImage(tmp, 0, 0, bw, bh, x0, y0, cw, ch);
          } else {
            const pw = Math.max(2, Math.round(sw / str));
            const ph = Math.max(2, Math.round(sh / str));
            const tmp = ensureCensorCanvas(pw, ph);
            const tg = tmp.getContext('2d');
            tg.imageSmoothingEnabled = false;
            tg.clearRect(0, 0, pw, ph);
            tg.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, pw, ph);
            g.imageSmoothingEnabled = false;
            g.drawImage(tmp, 0, 0, pw, ph, x0, y0, cw, ch);
            g.imageSmoothingEnabled = true;
          }
        }
      }

      g.restore();
    }
  };

  // =========================================================================
  // 3. SO SÁNH TRƯỚC / SAU (BEFORE - AFTER WIPE)
  // =========================================================================
  L.addComparisonToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.comparisons = sc.comparisons || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const item = {
      id: L.uid('cmp'),
      x: Math.round(W / 2),
      y: Math.round(H / 2 + 10),
      w: Math.min(720, W - 80),
      h: Math.min(420, H - 140),
      assetA: null,
      srcA: null,
      assetB: null,
      srcB: null,
      labelA: 'TRƯỚC',
      labelB: 'SAU',
      startPos: 0.15,
      endPos: 0.85,
      animMode: 'sweep', // 'sweep' | 'pingpong' | 'static'
      sweepDuration: 2.2,
      dividerColor: '#f59e0b',
      startTime: 0.4,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.comparisons.push(item);
    L.commitHistory();
    L.selectElement('comparison', item.id, 'red');
    L.showToast('Đã thêm khung So sánh Trước/Sau (chọn 2 ảnh ở bảng bên phải)');
  };

  function drawCoverInBox(g, img, x, y, w, h, fallbackBg, fallbackTxt) {
    if (img && img.naturalWidth > 0) {
      const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * sc;
      const dh = img.naturalHeight * sc;
      g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      g.fillStyle = fallbackBg;
      g.fillRect(x, y, w, h);
      g.font = '700 18px "Be Vietnam Pro", sans-serif';
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(fallbackTxt, x + w / 2, y + h / 2);
    }
  }

  L.drawComparisons = (g, scene, localT, animating, dur, W, H) => {
    for (const cmp of (scene.comparisons || [])) {
      if (cmp.hidden) continue;
      const startT = cmp.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(cmp, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.35, 0, 1) : 1;
      const cw = Math.max(200, cmp.w || 680);
      const ch = Math.max(140, cmp.h || 400);
      const p0 = L.clamp(Number(cmp.startPos) ?? 0.15, 0.02, 0.98);
      const p1 = L.clamp(Number(cmp.endPos) ?? 0.85, 0.02, 0.98);
      const sweepDur = Math.max(0.4, Number(cmp.sweepDuration) || 2.2);

      let ratio = 0.5;
      if (cmp.animMode === 'static') {
        ratio = p0;
      } else if (animating) {
        const elapsed = Math.max(0, localT - startT - 0.35);
        if (cmp.animMode === 'pingpong') {
          const cyc = (elapsed / sweepDur) % 2;
          const t = cyc <= 1 ? cyc : (2 - cyc);
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          ratio = p0 + (p1 - p0) * ease;
        } else {
          const t = L.clamp(elapsed / sweepDur, 0, 1);
          ratio = p0 + (p1 - p0) * L.easeOutCubic(t);
        }
      }

      const imgA = L.loadRawImage(cmp.assetA || cmp.srcA, () => L.requestRender());
      const imgB = L.loadRawImage(cmp.assetB || cmp.srcB, () => L.requestRender());
      const divCol = cmp.dividerColor || '#f59e0b';

      g.save();
      g.translate(cmp.x + (exitTf.dx || 0), cmp.y + (exitTf.dy || 0));
      g.scale(exitTf.dScale || 1, exitTf.dScale || 1);
      g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);

      // Đổ bóng khung
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.45)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 8;
      g.fillStyle = '#09090b';
      L.drawRoundRectPath(g, -cw / 2, -ch / 2, cw, ch, 12);
      g.fill();
      g.restore();

      // Cắt bo góc toàn khung
      g.save();
      L.drawRoundRectPath(g, -cw / 2, -ch / 2, cw, ch, 12);
      g.clip();

      const splitX = -cw / 2 + cw * ratio;

      // Vẽ Ảnh A (Trái)
      drawCoverInBox(g, imgA, -cw / 2, -ch / 2, cw, ch, '#1e293b', 'Chưa chọn Ảnh A (Trước)');

      // Cắt & vẽ Ảnh B (Phải)
      g.save();
      g.beginPath();
      g.rect(splitX, -ch / 2, cw / 2 - splitX, ch);
      g.clip();
      drawCoverInBox(g, imgB, -cw / 2, -ch / 2, cw, ch, '#18181b', 'Chưa chọn Ảnh B (Sau)');
      g.restore();

      // Thanh chia dọc + Nút kéo giữa
      g.fillStyle = divCol;
      g.fillRect(splitX - 2, -ch / 2, 4, ch);

      g.fillStyle = divCol;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(splitX, 0, 16, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#09090b';
      g.font = '900 13px "Be Vietnam Pro", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('◀▶', splitX, 0.5);

      // Nhãn góc Trái (A) & Phải (B)
      const drawTag = (txt, isRight) => {
        if (!txt || !txt.trim()) return;
        g.font = '800 13px "Oswald", "Be Vietnam Pro", sans-serif';
        const tw = g.measureText(txt).width + 18;
        const tx = isRight ? (cw / 2 - tw - 14) : (-cw / 2 + 14);
        const ty = -ch / 2 + 14;
        g.fillStyle = 'rgba(9, 9, 11, 0.85)';
        L.drawRoundRectPath(g, tx, ty, tw, 26, 6);
        g.fill();
        g.fillStyle = isRight ? divCol : '#fafafa';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(txt.toUpperCase(), tx + tw / 2, ty + 13.5);
      };
      drawTag(cmp.labelA, false);
      drawTag(cmp.labelB, true);

      g.restore();

      g.strokeStyle = 'rgba(255,255,255,0.16)';
      g.lineWidth = 1.5;
      L.drawRoundRectPath(g, -cw / 2, -ch / 2, cw, ch, 12);
      g.stroke();

      g.restore();
    }
  };

  // =========================================================================
  // 4. THẺ GIỚI THIỆU NHÂN VẬT (LOWER THIRD)
  // =========================================================================
  L.addLowerThirdToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.lowerThirds = sc.lowerThirds || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const kit = L.getBrandKit ? L.getBrandKit() : null;
    const item = {
      id: L.uid('lth'),
      x: Math.round(W * 0.25),
      y: Math.round(H - 110),
      title: 'NGUYỄN MINH KHÔI',
      subtitle: 'Chuyên gia Phân tích Dữ liệu • Báo cáo 2026',
      style: 'vox', // 'vox' | 'news' | 'minimal'
      theme: 'dark', // 'dark' | 'light'
      accentColor: (kit && kit.primary) || '#f59e0b',
      startTime: 0.5,
      exitEffect: 'fade',
      exitTime: Math.min(sc.duration, 5.5),
      locked: false,
      hidden: false
    };
    sc.lowerThirds.push(item);
    L.commitHistory();
    L.selectElement('lowerthird', item.id, 'text');
    L.showToast('Đã thêm Thẻ giới thiệu nhân vật (Lower Third)');
  };

  L.drawLowerThirds = (g, scene, localT, animating, dur, W, H) => {
    for (const lt of (scene.lowerThirds || [])) {
      if (lt.hidden) continue;
      const startT = lt.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(lt, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const t = Math.max(0, localT - startT);
      const barP = animating ? L.easeOutCubic(L.clamp(t / 0.32, 0, 1)) : 1;
      const slideP = animating ? L.easeOutCubic(L.clamp((t - 0.16) / 0.45, 0, 1)) : 1;

      const title = lt.title || 'TÊN NHÂN VẬT';
      const sub = lt.subtitle || '';
      const accent = lt.accentColor || '#f59e0b';
      const isLight = lt.theme === 'light';
      const titleFont = '800 24px "Oswald", "Be Vietnam Pro", sans-serif';
      const subFont = '600 14px "Be Vietnam Pro", sans-serif';

      g.save();
      g.font = titleFont;
      const tw = g.measureText(title).width;
      g.font = subFont;
      const sw = sub ? g.measureText(sub).width : 0;

      const boxW = Math.min(W - 60, Math.max(220, Math.max(tw, sw) + 46));
      const boxH = sub ? 72 : 48;
      L.subBoundsMap.set(lt, { w: boxW, h: boxH });

      g.translate(lt.x + (exitTf.dx || 0), lt.y + (exitTf.dy || 0));
      g.scale(exitTf.dScale || 1, exitTf.dScale || 1);
      g.globalAlpha = L.clamp(exitTf.alpha, 0, 1);

      const x0 = -boxW / 2;
      const y0 = -boxH / 2;

      // 1. Vạch màu nhấn bên trái mọc từ giữa ra
      const barH = boxH * barP;
      g.fillStyle = accent;
      g.fillRect(x0, -barH / 2, 7, barH);

      // 2. Hộp chữ trượt ra từ sau vạch nhấn
      g.save();
      g.beginPath();
      g.rect(x0 + 7, y0 - 8, boxW, boxH + 16);
      g.clip();

      const shiftX = -(1 - slideP) * (boxW + 20);
      g.translate(shiftX, 0);

      if (lt.style !== 'minimal') {
        g.fillStyle = isLight ? 'rgba(248, 247, 243, 0.96)' : 'rgba(9, 9, 11, 0.9)';
        if (lt.style === 'news') {
          g.fillRect(x0 + 7, y0, boxW - 7, boxH);
          g.fillStyle = accent;
          g.fillRect(x0 + 7, y0 + boxH - 3, boxW - 7, 3);
        } else {
          L.drawRoundRectPath(g, x0 + 7, y0, boxW - 7, boxH, 6);
          g.fill();
        }
      }

      const txtX = x0 + 22;
      g.textAlign = 'left';
      g.textBaseline = 'middle';

      g.font = titleFont;
      g.fillStyle = lt.style === 'minimal' ? '#fafafa' : (isLight ? '#18181b' : '#fafafa');
      if (lt.style === 'minimal') {
        g.shadowColor = 'rgba(0,0,0,0.75)';
        g.shadowBlur = 6;
      }
      g.fillText(title, txtX, sub ? (y0 + 24) : 0);

      if (sub) {
        g.font = subFont;
        g.fillStyle = lt.style === 'minimal' ? accent : (isLight ? '#52525b' : '#d4d4d8');
        g.fillText(sub, txtX, y0 + 52);
      }

      g.restore();
      g.restore();
    }
  };

  // =========================================================================
  // 5. GIAO DIỆN INSPECTOR CHO TAB ĐƯỜNG (CHE MỜ & TRƯỚC/SAU) VÀ TAB CHỮ (LOWER THIRD)
  // =========================================================================
  L.renderVoxProRedPanels = (sc, dur, exitOptsFn) => {
    const selCen = L.state.selectedType === 'censor'
      ? (sc.censors || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    const selCmp = L.state.selectedType === 'comparison'
      ? (sc.comparisons || []).find((c) => c.id === L.state.selectedId) || null
      : null;

    const cenHtml = selCen ? `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-600 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-zinc-200 text-xs flex items-center gap-1.5">${L.ico('blur_on', 'ic-sm text-amber-400')} Khung Che Mờ / Kiểm Duyệt</span>
          <div class="flex items-center gap-1">
            <button id="btnDupCen" title="Nhân bản" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelCen" title="Xóa" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <select id="selCenMode" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="pixelate" ${(selCen.mode || 'pixelate') === 'pixelate' ? 'selected' : ''}>Ô vuông (Pixelate)</option>
            <option value="blur" ${selCen.mode === 'blur' ? 'selected' : ''}>Làm mờ (Gaussian Blur)</option>
            <option value="blackbar" ${selCen.mode === 'blackbar' ? 'selected' : ''}>Thanh đen kiểm duyệt</option>
          </select>
          <select id="selCenShape" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="rect" ${(selCen.shape || 'rect') === 'rect' ? 'selected' : ''}>Hình chữ nhật</option>
            <option value="ellipse" ${selCen.shape === 'ellipse' ? 'selected' : ''}>Hình bầu dục (Che mặt)</option>
          </select>
        </div>
        ${selCen.mode === 'blackbar' ? `
          <input id="inpCenLabel" type="text" value="${L.escapeHtml(selCen.label || '')}" placeholder="Chữ trên thanh đen (vd: ĐÃ CHE)..."
            class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white" />
        ` : `
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Độ mờ / Cỡ hạt ô vuông</span><b id="valCenStr" class="text-amber-300">${selCen.strength || 14}</b></div>
            <input id="rngCenStr" type="range" min="4" max="34" step="1" value="${selCen.strength || 14}" class="w-full" />
          </div>
        `}
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valCenW">${selCen.w || 240}px</b></div>
            <input id="rngCenW" type="range" min="36" max="${L.state.width - 20}" step="6" value="${selCen.w || 240}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valCenH">${selCen.h || 96}px</b></div>
            <input id="rngCenH" type="range" min="24" max="${L.state.height - 20}" step="6" value="${selCen.h || 96}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valCenStart">${(selCen.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngCenStart" type="range" min="0" max="${dur}" step="0.1" value="${selCen.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valCenExit">${(selCen.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngCenExit" type="range" min="0" max="${dur}" step="0.1" value="${selCen.exitTime ?? dur}" class="w-full" />
          </div>
        </div>
        <select id="selCenExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
          ${exitOptsFn(selCen.exitEffect || 'fade')}
        </select>
      </div>
    ` : '';

    const cmpHtml = selCmp ? `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-amber-500/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-amber-300 text-xs flex items-center gap-1.5">${L.ico('compare', 'ic-sm')} So Sánh Trước / Sau (Wipe)</span>
          <div class="flex items-center gap-1">
            <button id="btnDupCmp" title="Nhân bản" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelCmp" title="Xóa" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <button id="btnCmpPickA" class="py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1">
            ${L.ico('add_photo_alternate', 'ic-xs')} ${(selCmp.assetA || selCmp.srcA) ? 'Đổi Ảnh A' : 'Chọn Ảnh A'}
          </button>
          <button id="btnCmpPickB" class="py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-[11px] font-bold text-amber-200 flex items-center justify-center gap-1">
            ${L.ico('add_photo_alternate', 'ic-xs')} ${(selCmp.assetB || selCmp.srcB) ? 'Đổi Ảnh B' : 'Chọn Ảnh B'}
          </button>
          <input id="inpCmpFileA" type="file" accept="image/*" class="hidden" />
          <input id="inpCmpFileB" type="file" accept="image/*" class="hidden" />
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <input id="inpCmpLblA" type="text" value="${L.escapeHtml(selCmp.labelA || '')}" placeholder="Nhãn trái (TRƯỚC)" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
          <input id="inpCmpLblB" type="text" value="${L.escapeHtml(selCmp.labelB || '')}" placeholder="Nhãn phải (SAU)" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
        </div>
        <div class="grid grid-cols-3 gap-1.5 items-center">
          <select id="selCmpAnim" class="col-span-2 px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="sweep" ${(selCmp.animMode || 'sweep') === 'sweep' ? 'selected' : ''}>Gạt 1 chiều (A → B)</option>
            <option value="pingpong" ${selCmp.animMode === 'pingpong' ? 'selected' : ''}>Gạt qua lại liên tục</option>
            <option value="static" ${selCmp.animMode === 'static' ? 'selected' : ''}>Cố định thanh chia</option>
          </select>
          <input id="inpCmpCol" type="color" value="${selCmp.dividerColor || '#f59e0b'}" title="Màu thanh chia" class="w-full h-7 rounded bg-transparent cursor-pointer" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valCmpW">${selCmp.w || 680}px</b></div>
            <input id="rngCmpW" type="range" min="220" max="${L.state.width - 40}" step="10" value="${selCmp.w || 680}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valCmpH">${selCmp.h || 400}px</b></div>
            <input id="rngCmpH" type="range" min="150" max="${L.state.height - 60}" step="10" value="${selCmp.h || 400}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valCmpStart">${(selCmp.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngCmpStart" type="range" min="0" max="${dur}" step="0.1" value="${selCmp.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Tốc độ gạt</span><b id="valCmpDur">${(selCmp.sweepDuration || 2.2).toFixed(1)}s</b></div>
            <input id="rngCmpDur" type="range" min="0.5" max="${Math.max(5, dur)}" step="0.1" value="${selCmp.sweepDuration || 2.2}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 items-end">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valCmpExit">${(selCmp.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngCmpExit" type="range" min="0" max="${dur}" step="0.1" value="${selCmp.exitTime ?? dur}" class="w-full" />
          </div>
          <select id="selCmpExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${exitOptsFn(selCmp.exitEffect || 'none')}
          </select>
        </div>
      </div>
    ` : '';

    return cenHtml + cmpHtml;
  };

  L.bindVoxProRedEvents = (sc, blockIfLocked) => {
    const selCen = L.state.selectedType === 'censor'
      ? (sc.censors || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    if (selCen) {
      document.getElementById('btnDupCen').onclick = () => {
        const copy = JSON.parse(JSON.stringify(selCen));
        copy.id = L.uid('cen'); copy.locked = false; copy.x += 24; copy.y += 24;
        sc.censors.push(copy); L.commitHistory(); L.selectElement('censor', copy.id, 'red');
      };
      document.getElementById('btnDelCen').onclick = () => {
        if (blockIfLocked(selCen)) return;
        sc.censors = sc.censors.filter((c) => c.id !== selCen.id);
        L.state.selectedType = 'scene'; L.state.selectedId = null;
        L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };
      document.getElementById('selCenMode').onchange = (e) => { selCen.mode = e.target.value; L.commitHistory(); L.renderInspector(); L.requestRender(); };
      document.getElementById('selCenShape').onchange = (e) => { selCen.shape = e.target.value; L.commitHistory(); L.requestRender(); };
      const inpLbl = document.getElementById('inpCenLabel');
      if (inpLbl) {
        inpLbl.oninput = (e) => { selCen.label = e.target.value; L.requestRender(); };
        inpLbl.onchange = () => L.commitHistory();
      }
      const rngStr = document.getElementById('rngCenStr');
      if (rngStr) {
        rngStr.oninput = (e) => { selCen.strength = parseInt(e.target.value, 10); document.getElementById('valCenStr').textContent = String(selCen.strength); L.requestRender(); };
        rngStr.onchange = () => L.commitHistory();
      }
      document.getElementById('rngCenW').oninput = (e) => { selCen.w = parseInt(e.target.value, 10); document.getElementById('valCenW').textContent = selCen.w + 'px'; L.requestRender(); };
      document.getElementById('rngCenW').onchange = () => L.commitHistory();
      document.getElementById('rngCenH').oninput = (e) => { selCen.h = parseInt(e.target.value, 10); document.getElementById('valCenH').textContent = selCen.h + 'px'; L.requestRender(); };
      document.getElementById('rngCenH').onchange = () => L.commitHistory();
      document.getElementById('rngCenStart').oninput = (e) => { selCen.startTime = parseFloat(e.target.value); document.getElementById('valCenStart').textContent = selCen.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCenStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngCenExit').oninput = (e) => { selCen.exitTime = parseFloat(e.target.value); document.getElementById('valCenExit').textContent = selCen.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCenExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selCenExit').onchange = (e) => { selCen.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
    }

    const selCmp = L.state.selectedType === 'comparison'
      ? (sc.comparisons || []).find((c) => c.id === L.state.selectedId) || null
      : null;
    if (selCmp) {
      document.getElementById('btnDupCmp').onclick = () => {
        const copy = JSON.parse(JSON.stringify(selCmp));
        copy.id = L.uid('cmp'); copy.locked = false; copy.x += 24; copy.y += 24;
        sc.comparisons.push(copy); L.commitHistory(); L.selectElement('comparison', copy.id, 'red');
      };
      document.getElementById('btnDelCmp').onclick = () => {
        if (blockIfLocked(selCmp)) return;
        sc.comparisons = sc.comparisons.filter((c) => c.id !== selCmp.id);
        L.state.selectedType = 'scene'; L.state.selectedId = null;
        L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };
      document.getElementById('btnCmpPickA').onclick = () => document.getElementById('inpCmpFileA').click();
      document.getElementById('btnCmpPickB').onclick = () => document.getElementById('inpCmpFileB').click();
      const bindCmpFile = (inpId, assetKey, srcKey, tag) => {
        document.getElementById(inpId).onchange = async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try {
            const { assetId, src } = await L.compressUploadedImage(f, 1600);
            selCmp[assetKey] = assetId || null;
            selCmp[srcKey] = assetId ? null : src;
            L.commitHistory(); L.renderInspector(); L.requestRender();
            L.showToast(`Đã nạp ${tag}`);
          } catch (_) {
            L.showToast(`Không thể đọc ${tag}`);
          }
          e.target.value = '';
        };
      };
      bindCmpFile('inpCmpFileA', 'assetA', 'srcA', 'Ảnh A (Trước)');
      bindCmpFile('inpCmpFileB', 'assetB', 'srcB', 'Ảnh B (Sau)');
      document.getElementById('inpCmpLblA').oninput = (e) => { selCmp.labelA = e.target.value; L.requestRender(); };
      document.getElementById('inpCmpLblA').onchange = () => L.commitHistory();
      document.getElementById('inpCmpLblB').oninput = (e) => { selCmp.labelB = e.target.value; L.requestRender(); };
      document.getElementById('inpCmpLblB').onchange = () => L.commitHistory();
      document.getElementById('selCmpAnim').onchange = (e) => { selCmp.animMode = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('inpCmpCol').oninput = (e) => { selCmp.dividerColor = e.target.value; L.requestRender(); };
      document.getElementById('inpCmpCol').onchange = () => L.commitHistory();
      document.getElementById('rngCmpW').oninput = (e) => { selCmp.w = parseInt(e.target.value, 10); document.getElementById('valCmpW').textContent = selCmp.w + 'px'; L.requestRender(); };
      document.getElementById('rngCmpW').onchange = () => L.commitHistory();
      document.getElementById('rngCmpH').oninput = (e) => { selCmp.h = parseInt(e.target.value, 10); document.getElementById('valCmpH').textContent = selCmp.h + 'px'; L.requestRender(); };
      document.getElementById('rngCmpH').onchange = () => L.commitHistory();
      document.getElementById('rngCmpStart').oninput = (e) => { selCmp.startTime = parseFloat(e.target.value); document.getElementById('valCmpStart').textContent = selCmp.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCmpStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngCmpDur').oninput = (e) => { selCmp.sweepDuration = parseFloat(e.target.value); document.getElementById('valCmpDur').textContent = selCmp.sweepDuration.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCmpDur').onchange = () => L.commitHistory();
      document.getElementById('rngCmpExit').oninput = (e) => { selCmp.exitTime = parseFloat(e.target.value); document.getElementById('valCmpExit').textContent = selCmp.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngCmpExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selCmpExit').onchange = (e) => { selCmp.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
    }
  };

  L.renderLowerThirdInspectorSection = (sc, dur, exitOptsFn) => {
    sc.lowerThirds = sc.lowerThirds || [];
    const sel = L.state.selectedType === 'lowerthird'
      ? sc.lowerThirds.find((l) => l.id === L.state.selectedId) || null
      : null;
    return `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border ${sel ? 'border-emerald-500/60' : 'border-zinc-800'} space-y-2">
        <div class="flex items-center justify-between gap-1">
          <span class="font-bold text-emerald-300 text-xs flex items-center gap-1.5">${L.ico('badge', 'ic-sm')} Thẻ Nhân Vật / Lower Third (${sc.lowerThirds.length})</span>
          <button id="btnTabAddLth" class="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[10px] font-bold flex items-center gap-0.5">
            ${L.ico('add', 'ic-xs')} Thẻ tên
          </button>
        </div>
        ${sc.lowerThirds.length > 1 ? `
          <div class="flex flex-wrap gap-1">
            ${sc.lowerThirds.map((l, idx) => `
              <button data-lthid="${l.id}" class="lth-pick px-2 py-0.5 rounded-md border text-[10px] font-semibold ${sel && l.id === sel.id ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-zinc-900 border-zinc-700 text-zinc-300'}">#${idx + 1}</button>
            `).join('')}
          </div>
        ` : ''}
        ${sel ? `
          <div class="space-y-2 pt-1.5 border-t border-zinc-800/80">
            <div class="flex items-center justify-between">
              <span class="text-[10px] text-emerald-300 font-semibold">Kéo trực tiếp trên Canvas để đặt vị trí</span>
              <div class="flex items-center gap-1">
                <button id="btnDupLth" title="Nhân bản" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
                <button id="btnDelLth" title="Xóa" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
              </div>
            </div>
            <input id="inpLthTitle" type="text" value="${L.escapeHtml(sel.title || '')}" placeholder="Tên nhân vật / Chủ đề..." class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold text-white" />
            <input id="inpLthSub" type="text" value="${L.escapeHtml(sel.subtitle || '')}" placeholder="Chức danh / Mô tả ngắn..." class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white" />
            <div class="grid grid-cols-3 gap-1.5 items-center">
              <select id="selLthStyle" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                <option value="vox" ${(sel.style || 'vox') === 'vox' ? 'selected' : ''}>Thẻ VOX</option>
                <option value="news" ${sel.style === 'news' ? 'selected' : ''}>Bản tin News</option>
                <option value="minimal" ${sel.style === 'minimal' ? 'selected' : ''}>Tối giản</option>
              </select>
              <select id="selLthTheme" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                <option value="dark" ${(sel.theme || 'dark') === 'dark' ? 'selected' : ''}>Nền tối</option>
                <option value="light" ${sel.theme === 'light' ? 'selected' : ''}>Nền sáng</option>
              </select>
              <input id="inpLthCol" type="color" value="${sel.accentColor || '#f59e0b'}" title="Màu vạch nhấn" class="w-full h-7 rounded bg-transparent cursor-pointer" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valLthStart">${(sel.startTime ?? 0).toFixed(1)}s</b></div>
                <input id="rngLthStart" type="range" min="0" max="${dur}" step="0.1" value="${sel.startTime ?? 0}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valLthExit">${(sel.exitTime ?? dur).toFixed(1)}s</b></div>
                <input id="rngLthExit" type="range" min="0" max="${dur}" step="0.1" value="${sel.exitTime ?? dur}" class="w-full" />
              </div>
            </div>
            <select id="selLthExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${exitOptsFn(sel.exitEffect || 'fade')}
            </select>
          </div>
        ` : ''}
      </div>
    `;
  };

  L.bindLowerThirdInspectorEvents = (sc, body, blockIfLocked) => {
    const btnAdd = document.getElementById('btnTabAddLth');
    if (btnAdd) btnAdd.onclick = L.addLowerThirdToActiveScene;
    body.querySelectorAll('.lth-pick').forEach((b) => {
      b.onclick = () => L.selectElement('lowerthird', b.dataset.lthid, 'text');
    });
    const sel = L.state.selectedType === 'lowerthird'
      ? (sc.lowerThirds || []).find((l) => l.id === L.state.selectedId) || null
      : null;
    if (!sel) return;

    document.getElementById('btnDupLth').onclick = () => {
      const copy = JSON.parse(JSON.stringify(sel));
      copy.id = L.uid('lth'); copy.locked = false; copy.y -= 84;
      sc.lowerThirds.push(copy); L.commitHistory(); L.selectElement('lowerthird', copy.id, 'text');
    };
    document.getElementById('btnDelLth').onclick = () => {
      if (blockIfLocked(sel)) return;
      sc.lowerThirds = sc.lowerThirds.filter((l) => l.id !== sel.id);
      L.state.selectedType = 'scene'; L.state.selectedId = null;
      L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
    };
    document.getElementById('inpLthTitle').oninput = (e) => {
      sel.title = e.target.value;
      L.updateElementRowLabel(sel.id, sel.title || 'Lower Third');
      L.requestRender();
    };
    document.getElementById('inpLthTitle').onchange = () => L.commitHistory();
    document.getElementById('inpLthSub').oninput = (e) => { sel.subtitle = e.target.value; L.requestRender(); };
    document.getElementById('inpLthSub').onchange = () => L.commitHistory();
    document.getElementById('selLthStyle').onchange = (e) => { sel.style = e.target.value; L.commitHistory(); L.requestRender(); };
    document.getElementById('selLthTheme').onchange = (e) => { sel.theme = e.target.value; L.commitHistory(); L.requestRender(); };
    document.getElementById('inpLthCol').oninput = (e) => { sel.accentColor = e.target.value; L.requestRender(); };
    document.getElementById('inpLthCol').onchange = () => L.commitHistory();
    document.getElementById('rngLthStart').oninput = (e) => { sel.startTime = parseFloat(e.target.value); document.getElementById('valLthStart').textContent = sel.startTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngLthStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('rngLthExit').oninput = (e) => { sel.exitTime = parseFloat(e.target.value); document.getElementById('valLthExit').textContent = sel.exitTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngLthExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('selLthExit').onchange = (e) => { sel.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
  };

  // =========================================================================
  // 6. TỰ ĐỘNG CHIA CẢNH TỪ KỊCH BẢN (SCRIPT-TO-SCENES GENERATOR)
  // =========================================================================
  function splitSubtitleChunks(text, maxWords) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const chunks = [];
    for (let i = 0; i < words.length; i += maxWords) {
      chunks.push(words.slice(i, i + maxWords).join(' '));
    }
    return chunks;
  }

  function ensureScriptModal() {
    let modal = document.getElementById('voxScriptModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'voxScriptModal';
    modal.className = 'hidden fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-3';
    modal.innerHTML = `
      <div class="w-full max-w-xl max-h-[90dvh] bg-zinc-900 border border-zinc-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="material-symbols-rounded ic-lg text-emerald-400">auto_stories</span>
            <div>
              <h3 class="font-extrabold text-sm text-emerald-300">Tự Động Chia Cảnh Từ Kịch Bản</h3>
              <p class="text-[11px] text-zinc-400">Mỗi đoạn cách nhau 1 dòng trống sẽ tạo thành 1 cảnh mới đúng thời lượng đọc</p>
            </div>
          </div>
          <button id="btnCloseScriptModal" class="icon-btn-sm"><span class="material-symbols-rounded ic-sm">close</span></button>
        </div>

        <div class="p-4 space-y-3 overflow-y-auto text-xs">
          <div class="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 text-[11px] text-zinc-400 leading-relaxed">
            <b class="text-emerald-300">Mẹo định dạng:</b> Dòng đầu đoạn bắt đầu bằng <code class="text-amber-300">#</code> sẽ tự đặt làm <b>Tiêu đề chính (Headline)</b>, phần còn lại sẽ tự chia thành từng câu phụ đề vừa màn hình.
          </div>

          <textarea id="txtScriptInput" rows="9" placeholder="# BỐI CẢNH BAN ĐẦU&#10;Ít ai biết rằng chỉ trong vòng 5 năm, thói quen xem video ngắn đã thay đổi hoàn toàn cách chúng ta tiếp nhận thông tin.&#10;&#10;# BƯỚC NGOẶT DỮ LIỆU&#10;Các báo cáo mới nhất cho thấy thời lượng chú ý trung bình giảm mạnh, buộc người kể chuyện phải dùng hình ảnh trực quan hơn."
            class="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-700 focus:border-emerald-500 outline-none text-xs text-zinc-100 leading-relaxed"></textarea>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label class="block text-[10px] text-zinc-400 mb-1">Tốc độ đọc (từ/phút)</label>
              <select id="selScriptWpm" class="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs">
                <option value="135">Chậm rãi (135 từ/phút)</option>
                <option value="160" selected>Chuẩn VOX (160 từ/phút)</option>
                <option value="195">Nhanh Shorts (195 từ/phút)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] text-zinc-400 mb-1">Kiểu phụ đề tạo ra</label>
              <select id="selScriptSubAnim" class="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs">
                <option value="karaoke" selected>Karaoke từng từ (9:16)</option>
                <option value="fade">Hiện dần (Fade)</option>
                <option value="slide">Trượt lên (Slide)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] text-zinc-400 mb-1">Chế độ áp dụng</label>
              <select id="selScriptMode" class="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs">
                <option value="append">Thêm nối tiếp dự án</option>
                <option value="replace">Thay thế toàn bộ cảnh</option>
              </select>
            </div>
          </div>
        </div>

        <div class="px-4 py-3 border-t border-zinc-800 bg-zinc-950/70 flex items-center justify-between gap-2">
          <span id="lblScriptSummary" class="text-[11px] text-zinc-400">Chưa có nội dung</span>
          <div class="flex items-center gap-2">
            <button id="btnCancelScriptModal" class="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold">Hủy</button>
            <button id="btnRunScriptGen" class="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold flex items-center gap-1">
              <span class="material-symbols-rounded ic-sm">bolt</span> Tạo cảnh tự động
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = () => modal.classList.add('hidden');
    modal.querySelector('#btnCloseScriptModal').onclick = close;
    modal.querySelector('#btnCancelScriptModal').onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };

    const txtEl = modal.querySelector('#txtScriptInput');
    const lblSum = modal.querySelector('#lblScriptSummary');
    const updateSummary = () => {
      const blocks = txtEl.value.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
      const words = txtEl.value.trim() ? txtEl.value.trim().split(/\s+/).length : 0;
      const wpm = parseInt(modal.querySelector('#selScriptWpm').value, 10) || 160;
      const estSec = Math.round((words / wpm) * 60 + blocks.length * 0.8);
      lblSum.textContent = blocks.length
        ? `Dự kiến: ${blocks.length} cảnh · ~${estSec}s (${words} từ)`
        : 'Chưa có nội dung';
    };
    txtEl.oninput = updateSummary;
    modal.querySelector('#selScriptWpm').onchange = updateSummary;

    modal.querySelector('#btnRunScriptGen').onclick = () => {
      const blocks = txtEl.value.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
      if (!blocks.length) {
        L.showToast('Hãy dán ít nhất 1 đoạn kịch bản');
        return;
      }

      const wpm = parseInt(modal.querySelector('#selScriptWpm').value, 10) || 160;
      const subAnim = modal.querySelector('#selScriptSubAnim').value || 'karaoke';
      const mode = modal.querySelector('#selScriptMode').value || 'append';
      const W = L.state.width || 1280;
      const H = L.state.height || 720;
      const isVertical = H > W;
      const maxWordsPerChunk = isVertical ? 11 : 18;
      const atms = ['voxgrid', 'corkboard', 'minimal', 'archive'];
      const kit = L.getBrandKit ? L.getBrandKit() : null;
      const karCol = (kit && kit.primary) || '#f59e0b';

      const baseIndex = mode === 'replace' ? 0 : L.state.scenes.length;
      const created = [];

      blocks.forEach((block, idx) => {
        const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        let headlineText = '';
        let bodyText = '';

        if (lines[0] && lines[0].startsWith('#')) {
          headlineText = lines[0].replace(/^#+\s*/, '').trim();
          bodyText = lines.slice(1).join(' ').trim();
        } else {
          bodyText = lines.join(' ').trim();
        }

        const totalWords = Math.max(1, (bodyText || headlineText).split(/\s+/).filter(Boolean).length);
        const dur = +L.clamp((totalWords / wpm) * 60 + 0.9, 3, 45).toFixed(1);

        const sc = L.createDefaultScene(baseIndex + idx + 1);
        if (L.applyBrandDefaultsToNewScene) L.applyBrandDefaultsToNewScene(sc);
        sc.duration = dur;
        sc.atmosphere = atms[(baseIndex + idx) % atms.length];
        sc.transition = (baseIndex + idx === 0) ? 'none' : ((idx % 2 === 0) ? 'paper_wipe' : 'whip_left');
        sc.nodes = [];
        sc.connections = [];
        sc.headline.text = headlineText;
        sc.headline.x = Math.round(W / 2);
        sc.headline.y = isVertical ? Math.round(H * 0.16) : 66;
        sc.headline.exitTime = dur;

        const chunks = splitSubtitleChunks(bodyText, maxWordsPerChunk);
        const totalChunkWords = Math.max(1, chunks.reduce((a, c) => a + c.split(/\s+/).length, 0));
        const usableDur = Math.max(1.5, dur - 0.5);
        let curT = 0.25;

        sc.subtitles = chunks.map((chunk) => {
          const cw = chunk.split(/\s+/).length;
          const segDur = Math.max(0.8, (cw / totalChunkWords) * usableDur);
          const st = +curT.toFixed(2);
          const ex = +Math.min(dur, curT + segDur).toFixed(2);
          curT = ex;
          return {
            id: L.uid('sub'),
            text: chunk,
            x: Math.round(W / 2),
            y: isVertical ? Math.round(H * 0.66) : Math.round(H - 84),
            boxWidth: isVertical ? Math.min(600, W - 72) : Math.min(760, W - 90),
            minHeight: 0,
            align: 'center',
            vAlign: 'middle',
            fontSize: isVertical ? 28 : 24,
            font: 'auto',
            anim: subAnim,
            bgStyle: 'dark',
            bgColor: '#09090b',
            textColor: '#fafafa',
            karaokeColor: karCol,
            bgOpacity: 84,
            startTime: st,
            exitEffect: 'fade',
            exitTime: ex,
            locked: false,
            hidden: false
          };
        });

        created.push(sc);
      });

      if (mode === 'replace') {
        L.state.scenes = created;
        L.state.activeSceneIdx = 0;
      } else {
        L.state.scenes.push(...created);
        L.state.activeSceneIdx = baseIndex;
      }
      L.state.selectedType = 'scene';
      L.state.selectedId = null;
      L.state.currentTime = L.getSceneStartTime(L.state.activeSceneIdx);

      close();
      L.commitHistory();
      L.renderAllUI();
      L.requestRender();
      L.showToast(`Đã tự động tạo ${created.length} cảnh từ kịch bản`);
    };

    return modal;
  }

  L.openScriptToScenesModal = () => {
    const modal = ensureScriptModal();
    modal.classList.remove('hidden');
    setTimeout(() => modal.querySelector('#txtScriptInput')?.focus(), 40);
  };

  const bindScriptGenBtn = () => {
    const btn = document.getElementById('btnOpenScriptGen');
    if (btn) btn.onclick = L.openScriptToScenesModal;
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindScriptGenBtn);
  } else {
    bindScriptGenBtn();
  }
})();
