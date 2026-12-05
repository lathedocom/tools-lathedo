(function (App) {
  'use strict';

  const { CONST, $, clamp, mk, smoothstep, state, cache, dom, rt, invalidateMask, invalidateComplex } = App;
  const { displayCanvas, displayCtx, overlayCanvas, overlayCtx, canvasBox, stageWrapper, fileInput } = dom;

  // 6. FEATURE 2: REMOVE BACKGROUND PIPELINE
  // =========================================================================
  function getOrigData() {
    if (!cache.orig) {
      cache.orig = state.origCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, state.origW, state.origH).data;
    }
    return cache.orig;
  }

  function getSelMask() {
    if (cache.sel) return cache.sel;
    const w = state.origW, h = state.origH, total = w * h;
    const bg = state.bg;
    const mc = mk(w, h);
    const mctx = mc.getContext('2d');
    mctx.fillStyle = '#FFFFFF';
    mctx.beginPath();
    if (bg.selectTool === 'lasso' && bg.lassoPts.length > 2) {
      mctx.moveTo(bg.lassoPts[0].x, bg.lassoPts[0].y);
      for (let i = 1; i < bg.lassoPts.length; i++) mctx.lineTo(bg.lassoPts[i].x, bg.lassoPts[i].y);
      mctx.closePath();
    } else if (bg.selectTool === 'rect' && bg.rectSel) {
      const r = bg.rectSel;
      mctx.rect(r.x, r.y, r.w, r.h);
    }
    mctx.fill();
    const raw = mctx.getImageData(0, 0, w, h).data;
    const sel = new Uint8Array(total);
    for (let i = 0; i < total; i++) sel[i] = raw[i * 4 + 3];
    cache.sel = sel;
    return sel;
  }

  // Bảng màu nền: lấy mẫu viền, gom cụm, chỉ giữ các cụm xuất hiện đủ nhiều (loại phần đối tượng chạm mép ảnh)
  function getPalette(orig, sel) {
    if (cache.pal) return cache.pal;
    const w = state.origW, h = state.origH;
    const samples = [];
    const floodSeeds = [];
    const add = (x, y) => { const i = (y * w + x) * 4; samples.push([orig[i], orig[i + 1], orig[i + 2]]); };

    if (!sel) {
      const sx = Math.max(2, Math.floor(w / 120));
      const sy = Math.max(2, Math.floor(h / 120));
      for (let x = 0; x < w; x += sx) { add(x, 0); add(x, h - 1); }
      for (let y = 0; y < h; y += sy) { add(0, y); add(w - 1, y); }
      for (let x = 0; x < w; x++) { floodSeeds.push(x); floodSeeds.push((h - 1) * w + x); }
      for (let y = 1; y < h - 1; y++) { floodSeeds.push(y * w); floodSeeds.push(y * w + (w - 1)); }
    } else {
      const step = Math.max(2, Math.floor(Math.min(w, h) / 80));
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = y * w + x;
          if (sel[idx] > 128) {
            const isEdge = x === 0 || x === w - 1 || y === 0 || y === h - 1 ||
              sel[idx - 1] <= 128 || sel[idx + 1] <= 128 || sel[idx - w] <= 128 || sel[idx + w] <= 128;
            if (isEdge) {
              floodSeeds.push(idx);
              if ((x + y) % step === 0) add(x, y);
            }
          }
        }
      }
    }

    const dist2 = (a, b) => {
      const dr = a[0] - b.r, dg = a[1] - b.g, db = a[2] - b.b;
      return (2 * dr * dr + 4 * dg * dg + 3 * db * db) / 9;
    };
    const clusters = [];
    for (const s of samples) {
      let found = null;
      for (const c of clusters) { if (dist2(s, c) < 144) { found = c; break; } }
      if (found) found.n++;
      else if (clusters.length < 40) clusters.push({ r: s[0], g: s[1], b: s[2], n: 1 });
    }
    const minN = Math.max(2, samples.length * 0.04);
    let palette = clusters.filter((c) => c.n >= minN);
    if (!palette.length && clusters.length) {
      clusters.sort((a, b) => b.n - a.n);
      palette = [clusters[0]];
    }
    if (!palette.length) palette = [{ r: 255, g: 255, b: 255, n: 1 }];
    for (const p of state.bg.pickedSeeds) palette.push({ r: p.r, g: p.g, b: p.b, n: 1 });

    let sr = 0, sg = 0, sb = 0;
    for (const p of palette) { sr += p.r; sg += p.g; sb += p.b; }
    cache.pal = { palette, avg: [sr / palette.length, sg / palette.length, sb / palette.length], floodSeeds };
    return cache.pal;
  }

  function getDist(orig, sel, pal) {
    if (cache.dist) return cache.dist;
    const total = state.origW * state.origH;
    const K = pal.palette.length;
    const pr = new Float32Array(K), pg = new Float32Array(K), pb = new Float32Array(K);
    for (let k = 0; k < K; k++) { pr[k] = pal.palette[k].r; pg[k] = pal.palette[k].g; pb[k] = pal.palette[k].b; }
    const dist = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      if (sel && sel[i] === 0) { dist[i] = 999; continue; }
      const i4 = i * 4;
      const r = orig[i4], g = orig[i4 + 1], b = orig[i4 + 2];
      let m = 1e9;
      for (let k = 0; k < K; k++) {
        const dr = r - pr[k], dg = g - pg[k], db = b - pb[k];
        const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
        if (d < m) m = d;
      }
      dist[i] = Math.sqrt(m / 9);
    }
    cache.dist = dist;
    return dist;
  }

  // Giai đoạn 1: alpha cơ sở (phụ thuộc màu nền, độ nhạy, vùng chọn) — được lưu đệm
  function getBaseAlpha(orig, sel) {
    const bg = state.bg;
    const shouldRemove = bg.subMode === 'full' || bg.objRemoveBg;
    const key = `${bg.tolerance}|${bg.removeMode}|${bg.complexBias}|${bg.autoBorderBg}|${bg.complexRefine}|${shouldRemove}|${cache.ver}`;
    if (cache.base && cache.baseKey === key) return cache.base;

    const w = state.origW, h = state.origH, total = w * h;
    const base = new Float32Array(total);

    if (!shouldRemove && sel) {
      for (let i = 0; i < total; i++) base[i] = (sel[i] / 255) * (orig[i * 4 + 3] / 255);
    } else if (bg.removeMode === 'complex') {
      const prob = App.computeComplexProb(orig, sel);
      if (!prob) {
        for (let i = 0; i < total; i++) {
          let a = orig[i * 4 + 3] / 255;
          if (sel) a *= sel[i] / 255;
          base[i] = a;
        }
      } else {
        const thresh = clamp(0.5 - bg.complexBias * 0.0085, 0.08, 0.92);
        const e0 = Math.max(0, thresh - 0.13);
        const e1 = Math.min(1, thresh + 0.13);
        for (let i = 0; i < total; i++) {
          if (sel && sel[i] === 0) { base[i] = 0; continue; }
          let a = smoothstep(e0, e1, prob[i]) * (orig[i * 4 + 3] / 255);
          if (sel) a *= sel[i] / 255;
          base[i] = a;
        }
      }
    } else {
      const pal = getPalette(orig, sel);
      const dist = getDist(orig, sel, pal);
      const tol = bg.tolerance;
      const soft = Math.max(8, tol * 0.35);
      const maxReach = tol + soft;
      const visited = new Uint8Array(total);

      if (bg.removeMode === 'global') {
        for (let i = 0; i < total; i++) if (dist[i] <= maxReach) visited[i] = 1;
      } else {
        const queue = new Int32Array(total);
        let head = 0, tail = 0;
        const seeds = pal.floodSeeds;
        for (let k = 0; k < seeds.length; k++) {
          const p = seeds[k];
          if (!visited[p] && dist[p] <= maxReach) { visited[p] = 1; queue[tail++] = p; }
        }
        for (const s of bg.pickedSeeds) {
          const p = s.y * w + s.x;
          if (p >= 0 && p < total && !visited[p] && dist[p] <= maxReach) { visited[p] = 1; queue[tail++] = p; }
        }
        while (head < tail) {
          const cur = queue[head++];
          const cx = cur % w;
          const cy = (cur - cx) / w;
          let n;
          if (cx > 0) { n = cur - 1; if (!visited[n] && dist[n] <= maxReach) { visited[n] = 1; queue[tail++] = n; } }
          if (cx < w - 1) { n = cur + 1; if (!visited[n] && dist[n] <= maxReach) { visited[n] = 1; queue[tail++] = n; } }
          if (cy > 0) { n = cur - w; if (!visited[n] && dist[n] <= maxReach) { visited[n] = 1; queue[tail++] = n; } }
          if (cy < h - 1) { n = cur + w; if (!visited[n] && dist[n] <= maxReach) { visited[n] = 1; queue[tail++] = n; } }
        }
      }

      const e0 = tol - soft * 0.4, e1 = tol + soft;
      for (let i = 0; i < total; i++) {
        if (sel && sel[i] === 0) { base[i] = 0; continue; }
        const baseA = orig[i * 4 + 3] / 255;
        let a = visited[i] ? smoothstep(e0, e1, dist[i]) * baseA : baseA;
        if (sel) a *= sel[i] / 255;
        base[i] = a;
      }
    }
    cache.base = base;
    cache.baseKey = key;
    return base;
  }

  // Giai đoạn 2: co viền, cọ thủ công, làm mịn, khử ám màu viền
  function runBgPipeline() {
    if (!state.hasImage) return;
    const bg = state.bg;
    const w = state.origW, h = state.origH, total = w * h;
    const orig = getOrigData();
    const sel = bg.subMode === 'object' && bg.hasSelection ? getSelMask() : null;
    const base = getBaseAlpha(orig, sel);
    let alpha = Float32Array.from(base);

    // Choke (xói mòn) — ngoài biên ảnh coi như bằng chính nó để không "ăn" mép ảnh
    for (let pass = 0; pass < bg.choke; pass++) {
      const next = new Float32Array(total);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const idx = row + x;
          let m = alpha[idx];
          if (m > 0) {
            if (x > 0 && alpha[idx - 1] < m) m = alpha[idx - 1];
            if (x < w - 1 && alpha[idx + 1] < m) m = alpha[idx + 1];
            if (y > 0 && alpha[idx - w] < m) m = alpha[idx - w];
            if (y < h - 1 && alpha[idx + w] < m) m = alpha[idx + w];
          }
          next[idx] = m;
        }
      }
      alpha = next;
    }

    // Cọ thủ công
    const mm = state.manualMask;
    for (let i = 0; i < total; i++) {
      const v = mm[i];
      if (v === 1) alpha[i] = 0;
      else if (v === 2) alpha[i] = orig[i * 4 + 3] / 255;
    }

    // Smooth (box blur tách trục, lặp biên để không làm mờ/viền trong suốt ở mép ảnh)
    const R = bg.smooth;
    if (R > 0) {
      const win = R * 2 + 1;
      const tmp = new Float32Array(total);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          let sum = 0;
          for (let k = x - R; k <= x + R; k++) sum += alpha[row + (k < 0 ? 0 : k >= w ? w - 1 : k)];
          tmp[row + x] = sum / win;
        }
      }
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          let sum = 0;
          for (let k = y - R; k <= y + R; k++) sum += tmp[(k < 0 ? 0 : k >= h ? h - 1 : k) * w + x];
          alpha[y * w + x] = smoothstep(0.12, 0.88, sum / win);
        }
      }
    }

    // Defringe + khung bao chặt
    const pal = cache.pal;
    const avg = pal ? pal.avg : [255, 255, 255];
    const dAmt = bg.defringe / 100;
    const out = new Uint8ClampedArray(orig);
    let minX = w, minY = h, maxX = -1, maxY = -1;

    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const i = row + x;
        const a = alpha[i];
        const i4 = i * 4;
        const aByte = Math.round(a * 255);
        out[i4 + 3] = aByte;
        if (aByte > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
        if (dAmt > 0 && a > 0.02 && a < 0.96) {
          let fr = 0, fg = 0, fb = 0, cnt = 0;
          for (let dy = -1; dy <= 1; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= h) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              if (nx < 0 || nx >= w) continue;
              const ni = ny * w + nx;
              if (alpha[ni] >= 0.95) {
                const n4 = ni * 4;
                fr += orig[n4]; fg += orig[n4 + 1]; fb += orig[n4 + 2];
                cnt++;
              }
            }
          }
          let tr, tg, tb;
          if (cnt > 0) { tr = fr / cnt; tg = fg / cnt; tb = fb / cnt; }
          else {
            const inv = Math.max(0.35, a);
            tr = clamp((orig[i4] - avg[0] * (1 - a)) / inv, 0, 255);
            tg = clamp((orig[i4 + 1] - avg[1] * (1 - a)) / inv, 0, 255);
            tb = clamp((orig[i4 + 2] - avg[2] * (1 - a)) / inv, 0, 255);
          }
          out[i4] = Math.round(orig[i4] * (1 - dAmt) + tr * dAmt);
          out[i4 + 1] = Math.round(orig[i4 + 1] * (1 - dAmt) + tg * dAmt);
          out[i4 + 2] = Math.round(orig[i4 + 2] * (1 - dAmt) + tb * dAmt);
        }
      }
    }

    bg.cropBounds = (maxX >= minX && maxY >= minY) ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null;
    state.workCanvas.width = w;
    state.workCanvas.height = h;
    state.workCanvas.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0);

    updateObjOutputUI();
    if (!state.isComparing && state.activeTab === 'removebg') App.renderDisplay();
  }

  function scheduleBgProcess() {
    if (!state.hasImage || state.activeTab !== 'removebg' || rt.procPending) return;
    rt.procPending = true;
    setTimeout(() => {
      rt.procPending = false;
      if (state.activeTab === 'removebg' && (state.bg.subMode === 'full' || state.bg.hasSelection)) runBgPipeline();
    }, 24);
  }

  function clearWandSelection() {
    const bg = state.bg;
    bg.wandSeeds = [];
    bg.wandMask = null;
    bg.wandPreview = null;
    $('wandActionRow').classList.add('hidden');
    App.updateHint();
    if (state.hasImage) App.drawOverlay();
  }

  function computeWandSelection() {
    if (!state.hasImage || !state.bg.wandSeeds.length) { clearWandSelection(); return; }
    const bg = state.bg;
    const w = state.origW, h = state.origH, total = w * h;
    const orig = getOrigData();
    const sel = bg.subMode === 'object' && bg.hasSelection ? getSelMask() : null;
    let mask = new Uint8Array(total);
    const queue = new Int32Array(total);
    const tol2 = bg.wandTol * bg.wandTol * 9;

    let minX = w, minY = h, maxX = -1, maxY = -1;

    for (const s of bg.wandSeeds) {
      const start = s.y * w + s.x;
      if (start < 0 || start >= total || mask[start]) continue;
      if (sel && sel[start] === 0) continue;

      const sr = s.r, sg = s.g, sb = s.b;
      const visited = new Uint8Array(total);
      let head = 0, tail = 0;
      visited[start] = 1;
      mask[start] = 1;
      queue[tail++] = start;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const check = (n) => {
          if (visited[n]) return;
          visited[n] = 1;
          if (sel && sel[n] === 0) return;
          const n4 = n * 4;
          if (orig[n4 + 3] < 10) return;
          const dr = orig[n4] - sr, dg = orig[n4 + 1] - sg, db = orig[n4 + 2] - sb;
          if (2 * dr * dr + 4 * dg * dg + 3 * db * db <= tol2) {
            mask[n] = 1;
            queue[tail++] = n;
          }
        };
        if (cx > 0) check(cur - 1);
        if (cx < w - 1) check(cur + 1);
        if (cy > 0) check(cur - w);
        if (cy < h - 1) check(cur + w);
      }
    }

    if (maxX < minX || maxY < minY) { clearWandSelection(); return; }

    // Mở rộng viền chọn (Grow / Expand) bằng giãn nở 8 hướng trên khung bao
    const grow = bg.wandGrow || 0;
    for (let pass = 0; pass < grow; pass++) {
      const next = new Uint8Array(mask);
      const x0 = Math.max(0, minX - 1), x1 = Math.min(w - 1, maxX + 1);
      const y0 = Math.max(0, minY - 1), y1 = Math.min(h - 1, maxY + 1);
      for (let y = y0; y <= y1; y++) {
        const row = y * w;
        for (let x = x0; x <= x1; x++) {
          const i = row + x;
          if (mask[i]) continue;
          if (sel && sel[i] === 0) continue;
          if (orig[i * 4 + 3] < 10) continue;
          let hit = false;
          for (let dy = -1; dy <= 1 && !hit; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= h) continue;
            const nrow = ny * w;
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              if (nx >= 0 && nx < w && mask[nrow + nx]) { hit = true; break; }
            }
          }
          if (hit) next[i] = 1;
        }
      }
      mask = next;
      minX = x0; maxX = x1; minY = y0; maxY = y1;
    }

    // Tạo ảnh phủ bán trong suốt + viền để vẽ nhanh lên overlayCanvas
    const pv = mk(w, h);
    const pImg = new ImageData(w, h);
    const d = pImg.data;
    for (let y = minY; y <= maxY; y++) {
      const row = y * w;
      for (let x = minX; x <= maxX; x++) {
        const i = row + x;
        if (!mask[i]) continue;
        const isEdge = x === 0 || x === w - 1 || y === 0 || y === h - 1 ||
          !mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w];
        const i4 = i * 4;
        if (isEdge) {
          const dash = ((x + y) >> 2) & 1;
          d[i4] = dash ? 255 : 229;
          d[i4 + 1] = dash ? 255 : 50;
          d[i4 + 2] = dash ? 255 : 45;
          d[i4 + 3] = 255;
        } else {
          d[i4] = 229; d[i4 + 1] = 50; d[i4 + 2] = 45; d[i4 + 3] = 85;
        }
      }
    }
    pv.getContext('2d').putImageData(pImg, 0, 0);
    bg.wandMask = mask;
    bg.wandPreview = pv;
    $('wandActionRow').classList.remove('hidden');
    App.updateHint();
    App.drawOverlay();
  }

  function applyWandMask(val, msg) {
    const bg = state.bg;
    if (!state.hasImage || !bg.wandMask) return;
    saveUndo();
    const mm = state.manualMask;
    const mask = bg.wandMask;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i]) mm[i] = val;
    }
    clearWandSelection();
    runBgPipeline();
    App.showToast(msg);
  }

  function deleteWandSelection() { applyWandMask(1, 'Đã xóa mảng vùng chọn!'); }
  function restoreWandSelection() { applyWandMask(2, 'Đã khôi phục mảng vùng chọn!'); }

  // =========================================================================
  // 7. OBJECT OUTPUT, UNDO, DOWNLOAD
  // =========================================================================
  function updateObjOutputUI() {
    if (!state.hasImage || state.bg.subMode !== 'object') {
      $('lblBtnDownloadBg').textContent = 'Tải xuống PNG';
      return;
    }
    const isCrop = state.bg.outputMode === 'crop';
    $('btnObjOutCrop').classList.toggle('active', isCrop);
    $('btnObjOutKeep').classList.toggle('active', !isCrop);
    if (isCrop) {
      $('lblBtnDownloadBg').textContent = 'Tải xuống PNG (Ảnh mới)';
      if (state.bg.hasSelection && state.bg.cropBounds) {
        const b = state.bg.cropBounds;
        $('lblObjOutDim').textContent = `Kích thước xuất: ${b.w} × ${b.h} px`;
        $('btnApplyObjToEditor').classList.remove('hidden');
      } else {
        $('lblObjOutDim').textContent = 'Kích thước xuất: --';
        $('btnApplyObjToEditor').classList.add('hidden');
      }
    } else {
      $('lblBtnDownloadBg').textContent = 'Tải xuống PNG (Khung cũ)';
      $('lblObjOutDim').textContent = `Kích thước xuất: ${state.origW} × ${state.origH} px`;
      $('btnApplyObjToEditor').classList.add('hidden');
    }
  }

  function saveUndo() {
    if (!state.hasImage) return;
    const bg = state.bg;
    bg.undoStack.push({
      seeds: bg.pickedSeeds.map((s) => ({ ...s })),
      mask: state.manualMask.slice(),
      scribble: state.scribbleMask.slice(),
      lassoPts: bg.lassoPts.map((p) => ({ ...p })),
      rectSel: bg.rectSel ? { ...bg.rectSel } : null,
      hasSelection: bg.hasSelection
    });
    if (bg.undoStack.length > 10) bg.undoStack.shift();
    updateUndoBtn();
  }

  function performUndo() {
    if (!state.hasImage) return;
    if (state.activeTab === 'resize') {
      if (!state.imgHistory.length) return;
      const prev = state.imgHistory.pop();
      App.setSource(prev, true);
      App.showToast('Đã hoàn tác!');
    } else {
      const bg = state.bg;
      if (!bg.undoStack.length) return;
      const snap = bg.undoStack.pop();
      bg.pickedSeeds = snap.seeds;
      state.manualMask = snap.mask;
      state.scribbleMask = snap.scribble || new Uint8Array(state.origW * state.origH);
      App.rebuildScribblePreview();
      bg.lassoPts = snap.lassoPts;
      bg.rectSel = snap.rectSel;
      bg.hasSelection = snap.hasSelection;
      if (!bg.hasSelection) bg.cropBounds = null;
      clearWandSelection();
      invalidateMask();
      updateUndoBtn();
      App.refreshWorkspace();
      App.showToast('Đã hoàn tác!');
    }
  }

  function updateUndoBtn() {
    const n = state.activeTab === 'resize' ? state.imgHistory.length : state.bg.undoStack.length;
    $('btnUndo').disabled = n === 0;
  }

  function composeExport(canvas) {
    const c = state.bg.exportBg;
    if (c === 'transparent') return canvas;
    const out = mk(canvas.width, canvas.height);
    const ctx = out.getContext('2d');
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out;
  }

  function downloadBgResult() {
    if (!state.hasImage) return;
    const bg = state.bg;
    if (bg.subMode === 'object' && !bg.hasSelection) {
      App.showToast('Hãy vẽ chọn một đối tượng trên ảnh trước!');
      return;
    }
    if (state.bg.subMode === 'full') runBgPipeline(); // đảm bảo kết quả mới nhất
    if (bg.subMode === 'object' && bg.outputMode === 'crop') {
      const b = bg.cropBounds;
      if (!b) { App.showToast('Không tìm thấy điểm ảnh đối tượng trong vùng chọn.'); return; }
      const cropped = mk(b.w, b.h);
      cropped.getContext('2d').drawImage(state.workCanvas, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
      App.downloadBlob(composeExport(cropped), `${state.fileName}-object.png`, 'image/png');
    } else {
      const name = bg.subMode === 'object' ? `${state.fileName}-object-full.png` : `${state.fileName}-nobg.png`;
      App.downloadBlob(composeExport(state.workCanvas), name, 'image/png');
    }
  }

  Object.assign(App, {
    getOrigData, getSelMask, getPalette, getDist, getBaseAlpha, runBgPipeline, scheduleBgProcess, clearWandSelection, computeWandSelection, applyWandMask, deleteWandSelection, restoreWandSelection, updateObjOutputUI, saveUndo, performUndo, updateUndoBtn, composeExport, downloadBgResult
  });
})(window.ImgEditor);
