(function (App) {
  'use strict';

  const { CONST, $, clamp, mk, smoothstep, state, cache, dom, rt, invalidateMask, invalidateComplex } = App;
  const { displayCanvas, displayCtx, overlayCanvas, overlayCtx, canvasBox, stageWrapper, fileInput } = dom;

  // 6B. PURE-JS COMPLEX BACKGROUND SEGMENTATION (SCRIBBLE -> GEODESIC + MRF + GUIDED FILTER)
  // =========================================================================
  function boxFilter1D(src, dst, w, h, r) {
    const tmp = new Float32Array(w * h);
    const win = 2 * r + 1;
    // Horizontal pass with running sum
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = src[row] * (r + 1);
      for (let k = 1; k <= r; k++) sum += src[row + Math.min(w - 1, k)];
      tmp[row] = sum / win;
      for (let x = 1; x < w; x++) {
        const addX = Math.min(w - 1, x + r);
        const subX = Math.max(0, x - r - 1);
        sum += src[row + addX] - src[row + subX];
        tmp[row + x] = sum / win;
      }
    }
    // Vertical pass with running sum
    for (let x = 0; x < w; x++) {
      let sum = tmp[x] * (r + 1);
      for (let k = 1; k <= r; k++) sum += tmp[Math.min(h - 1, k) * w + x];
      dst[x] = sum / win;
      for (let y = 1; y < h; y++) {
        const addY = Math.min(h - 1, y + r);
        const subY = Math.max(0, y - r - 1);
        sum += tmp[addY * w + x] - tmp[subY * w + x];
        dst[y * w + x] = sum / win;
      }
    }
  }

  function guidedFilterGray(I, p, w, h, r, eps) {
    const n = w * h;
    const meanI = new Float32Array(n);
    const meanP = new Float32Array(n);
    const ip = new Float32Array(n);
    const ii = new Float32Array(n);
    const meanIP = new Float32Array(n);
    const meanII = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      ip[i] = I[i] * p[i];
      ii[i] = I[i] * I[i];
    }
    boxFilter1D(I, meanI, w, h, r);
    boxFilter1D(p, meanP, w, h, r);
    boxFilter1D(ip, meanIP, w, h, r);
    boxFilter1D(ii, meanII, w, h, r);

    const a = ip; // reuse buffer
    const b = ii;
    for (let i = 0; i < n; i++) {
      const cov = meanIP[i] - meanI[i] * meanP[i];
      const vari = meanII[i] - meanI[i] * meanI[i];
      const ai = cov / (vari + eps);
      a[i] = ai;
      b[i] = meanP[i] - ai * meanI[i];
    }
    const meanA = meanIP;
    const meanB = meanII;
    boxFilter1D(a, meanA, w, h, r);
    boxFilter1D(b, meanB, w, h, r);

    const q = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      q[i] = clamp(meanA[i] * I[i] + meanB[i], 0, 1);
    }
    return q;
  }

  function buildColorClusters(samples, maxK) {
    const n = samples.length;
    if (!n) return [];
    const K = Math.min(maxK, n);
    // Khởi tạo chọn điểm xa nhau (farthest-point deterministic)
    const centers = [samples[0].slice()];
    const minD = new Float32Array(n);
    minD.fill(1e12);
    for (let k = 1; k < K; k++) {
      const last = centers[k - 1];
      let bestIdx = 0, bestDist = -1;
      for (let i = 0; i < n; i++) {
        const s = samples[i];
        const dr = s[0] - last[0], dg = s[1] - last[1], db = s[2] - last[2];
        const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
        if (d < minD[i]) minD[i] = d;
        if (minD[i] > bestDist) { bestDist = minD[i]; bestIdx = i; }
      }
      if (bestDist < 60) break;
      centers.push(samples[bestIdx].slice());
    }
    const C = centers.length;
    const sumR = new Float32Array(C), sumG = new Float32Array(C), sumB = new Float32Array(C), cnt = new Int32Array(C);
    for (let it = 0; it < 4; it++) {
      sumR.fill(0); sumG.fill(0); sumB.fill(0); cnt.fill(0);
      for (let i = 0; i < n; i++) {
        const s = samples[i];
        let best = 0, bestD = 1e12;
        for (let k = 0; k < C; k++) {
          const c = centers[k];
          const dr = s[0] - c[0], dg = s[1] - c[1], db = s[2] - c[2];
          const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
          if (d < bestD) { bestD = d; best = k; }
        }
        sumR[best] += s[0]; sumG[best] += s[1]; sumB[best] += s[2]; cnt[best]++;
      }
      for (let k = 0; k < C; k++) {
        if (cnt[k] > 0) {
          centers[k][0] = sumR[k] / cnt[k];
          centers[k][1] = sumG[k] / cnt[k];
          centers[k][2] = sumB[k] / cnt[k];
        }
      }
    }
    return centers;
  }

  function geodesicSweep(dist, sw, sh, gx, gy, gDiag1, gDiag2) {
    for (let pass = 0; pass < 3; pass++) {
      // Forward sweep (top-left -> bottom-right)
      for (let y = 0; y < sh; y++) {
        const row = y * sw;
        for (let x = 0; x < sw; x++) {
          const i = row + x;
          let d = dist[i];
          if (x > 0) { const c = dist[i - 1] + gx[i - 1]; if (c < d) d = c; }
          if (y > 0) {
            const up = i - sw;
            const c = dist[up] + gy[up]; if (c < d) d = c;
            if (x > 0) { const c2 = dist[up - 1] + gDiag1[up - 1]; if (c2 < d) d = c2; }
            if (x < sw - 1) { const c3 = dist[up + 1] + gDiag2[up]; if (c3 < d) d = c3; }
          }
          dist[i] = d;
        }
      }
      // Backward sweep (bottom-right -> top-left)
      for (let y = sh - 1; y >= 0; y--) {
        const row = y * sw;
        for (let x = sw - 1; x >= 0; x--) {
          const i = row + x;
          let d = dist[i];
          if (x < sw - 1) { const c = dist[i + 1] + gx[i]; if (c < d) d = c; }
          if (y < sh - 1) {
            const dn = i + sw;
            const c = dist[dn] + gy[i]; if (c < d) d = c;
            if (x < sw - 1) { const c2 = dist[dn + 1] + gDiag1[i]; if (c2 < d) d = c2; }
            if (x > 0) { const c3 = dist[dn - 1] + gDiag2[i - 1]; if (c3 < d) d = c3; }
          }
          dist[i] = d;
        }
      }
    }
  }

  function computeComplexProb(orig, sel) {
    const bg = state.bg;
    const key = `${bg.autoBorderBg}|${bg.complexRefine}|${cache.ver}`;
    if (cache.complexProb && cache.complexKey === key) return cache.complexProb;

    const w = state.origW, h = state.origH, total = w * h;
    const sm = state.scribbleMask;
    let hasFg = false, hasBg = false;
    for (let i = 0; i < total; i++) {
      if (sm[i] === 1) hasFg = true;
      else if (sm[i] === 2) hasBg = true;
      if (hasFg && hasBg) break;
    }
    if (!hasFg && !hasBg) {
      cache.complexProb = null;
      cache.complexKey = key;
      return null;
    }

    // Bước 1: Hạ độ phân giải lưới tính toán (tối đa 320px mỗi cạnh để chạy siêu nhanh)
    const MAX_S = 320;
    const scale = Math.min(1, MAX_S / Math.max(w, h));
    const sw = Math.max(16, Math.round(w * scale));
    const sh = Math.max(16, Math.round(h * scale));
    const sn = sw * sh;

    const sr = new Float32Array(sn);
    const sg = new Float32Array(sn);
    const sb = new Float32Array(sn);
    const sSeed = new Uint8Array(sn); // 0=none, 1=FG, 2=BG, 3=weak border BG
    const sSel = sel ? new Uint8Array(sn) : null;

    for (let sy = 0; sy < sh; sy++) {
      const y0 = Math.floor((sy * h) / sh);
      const y1 = Math.max(y0 + 1, Math.floor(((sy + 1) * h) / sh));
      const ym = Math.min(h - 1, (y0 + y1) >> 1);
      for (let sx = 0; sx < sw; sx++) {
        const x0 = Math.floor((sx * w) / sw);
        const x1 = Math.max(x0 + 1, Math.floor(((sx + 1) * w) / sw));
        const xm = Math.min(w - 1, (x0 + x1) >> 1);
        const si = sy * sw + sx;
        const o4 = (ym * w + xm) * 4;
        sr[si] = orig[o4]; sg[si] = orig[o4 + 1]; sb[si] = orig[o4 + 2];
        if (sSel) sSel[si] = sel[ym * w + xm] > 128 ? 1 : 0;

        let fgC = 0, bgC = 0;
        for (let y = y0; y < y1; y++) {
          const row = y * w;
          for (let x = x0; x < x1; x++) {
            const v = sm[row + x];
            if (v === 1) fgC++;
            else if (v === 2) bgC++;
          }
        }
        if (fgC > 0 && fgC >= bgC) sSeed[si] = 1;
        else if (bgC > 0) sSeed[si] = 2;
      }
    }

    // Nếu bật tự coi mép ảnh là nền (hoặc người dùng mới chỉ quẹt nét xanh)
    const useBorderBg = bg.autoBorderBg || !hasBg;
    if (useBorderBg) {
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const si = y * sw + x;
          if (sSeed[si] !== 0) continue;
          if (sSel) {
            if (!sSel[si]) continue;
            const isEdge = x === 0 || x === sw - 1 || y === 0 || y === sh - 1 ||
              !sSel[si - 1] || !sSel[si + 1] || !sSel[si - sw] || !sSel[si + sw];
            if (isEdge) sSeed[si] = 3;
          } else if (x <= 1 || x >= sw - 2 || y <= 1 || y >= sh - 2) {
            sSeed[si] = 3;
          }
        }
      }
    }

    // Bước 2: Lấy mẫu & gom cụm màu FG / BG (K-Means)
    const fgSamples = [], bgSamples = [], weakBgSamples = [];
    for (let i = 0; i < sn; i++) {
      if (sSeed[i] === 1) fgSamples.push([sr[i], sg[i], sb[i]]);
      else if (sSeed[i] === 2) bgSamples.push([sr[i], sg[i], sb[i]]);
      else if (sSeed[i] === 3) weakBgSamples.push([sr[i], sg[i], sb[i]]);
    }
    const subsample = (arr, limit) => {
      if (arr.length <= limit) return arr;
      const out = [], step = arr.length / limit;
      for (let i = 0; i < limit; i++) out.push(arr[Math.floor(i * step)]);
      return out;
    };
    const fgClusters = buildColorClusters(subsample(fgSamples, 700), 14);
    const bgPool = bgSamples.length >= 25 ? bgSamples : bgSamples.concat(weakBgSamples);
    const bgClusters = buildColorClusters(subsample(bgPool, 700), 14);

    const pColor = new Float32Array(sn);
    const minClusterDist2 = (r, g, b, cl) => {
      let m = 1e12;
      for (let k = 0; k < cl.length; k++) {
        const c = cl[k];
        const dr = r - c[0], dg = g - c[1], db = b - c[2];
        const d = (2 * dr * dr + 4 * dg * dg + 3 * db * db) / 9;
        if (d < m) m = d;
      }
      return m;
    };
    if (fgClusters.length && bgClusters.length) {
      for (let i = 0; i < sn; i++) {
        const df = minClusterDist2(sr[i], sg[i], sb[i], fgClusters);
        const db = minClusterDist2(sr[i], sg[i], sb[i], bgClusters);
        pColor[i] = db / (df + db + 25);
      }
    } else if (fgClusters.length) {
      pColor.fill(0.5);
    } else {
      // Chỉ có nét xóa nền đỏ -> mọi thứ gần màu nền là 0, xa màu nền là 1
      for (let i = 0; i < sn; i++) {
        const db = Math.sqrt(minClusterDist2(sr[i], sg[i], sb[i], bgClusters));
        pColor[i] = smoothstep(14, 48, db);
      }
    }

    // Bước 3: Tính trọng số biên màu + Khoảng cách Trắc địa (Geodesic Distance)
    const gx = new Float32Array(sn);
    const gy = new Float32Array(sn);
    const gDiag1 = new Float32Array(sn);
    const gDiag2 = new Float32Array(sn);
    let gradSum = 0, gradCnt = 0;
    const cDist = (a, b) => {
      const dr = sr[a] - sr[b], dg = sg[a] - sg[b], db = sb[a] - sb[b];
      return Math.sqrt((2 * dr * dr + 4 * dg * dg + 3 * db * db) / 9);
    };
    for (let y = 0; y < sh; y++) {
      const row = y * sw;
      for (let x = 0; x < sw; x++) {
        const i = row + x;
        if (x < sw - 1) {
          const d = cDist(i, i + 1);
          gx[i] = 0.06 + d * 0.25;
          gradSum += d * d; gradCnt++;
        }
        if (y < sh - 1) {
          const d = cDist(i, i + sw);
          gy[i] = 0.06 + d * 0.25;
          gradSum += d * d; gradCnt++;
          if (x < sw - 1) gDiag1[i] = 0.085 + cDist(i, i + sw + 1) * 0.25;
          if (x > 0) gDiag2[i - 1] = 0.085 + cDist(i, i + sw - 1) * 0.25;
        }
      }
    }

    const pGeo = new Float32Array(sn);
    if (hasFg && (hasBg || useBorderBg)) {
      const dFG = new Float32Array(sn);
      const dBG = new Float32Array(sn);
      dFG.fill(1e9); dBG.fill(1e9);
      for (let i = 0; i < sn; i++) {
        if (sSeed[i] === 1) dFG[i] = 0;
        else if (sSeed[i] === 2) dBG[i] = 0;
        else if (sSeed[i] === 3) dBG[i] = hasBg ? 4.0 : 1.5;
      }
      geodesicSweep(dFG, sw, sh, gx, gy, gDiag1, gDiag2);
      geodesicSweep(dBG, sw, sh, gx, gy, gDiag1, gDiag2);
      for (let i = 0; i < sn; i++) {
        pGeo[i] = dBG[i] / (dFG[i] + dBG[i] + 1e-4);
      }
    } else {
      pGeo.set(pColor);
    }

    // Bước 4: Hợp nhất Màu + Trắc địa & MRF bám biên (anisotropic diffusion)
    const u0 = new Float32Array(sn);
    const u = new Float32Array(sn);
    for (let i = 0; i < sn; i++) {
      let v = hasFg ? (0.48 * pColor[i] + 0.52 * pGeo[i]) : pColor[i];
      if (sSeed[i] === 1) v = 1;
      else if (sSeed[i] === 2) v = 0;
      u0[i] = v;
      u[i] = v;
    }

    const meanGrad2 = Math.max(25, gradSum / Math.max(1, gradCnt));
    const inv2Sigma2 = 1 / (2 * meanGrad2 * 1.15);
    const ax = new Float32Array(sn);
    const ay = new Float32Array(sn);
    for (let y = 0; y < sh; y++) {
      const row = y * sw;
      for (let x = 0; x < sw; x++) {
        const i = row + x;
        if (x < sw - 1) {
          const dr = sr[i] - sr[i + 1], dg = sg[i] - sg[i + 1], db = sb[i] - sb[i + 1];
          ax[i] = Math.exp(-((2 * dr * dr + 4 * dg * dg + 3 * db * db) / 9) * inv2Sigma2);
        }
        if (y < sh - 1) {
          const dr = sr[i] - sr[i + sw], dg = sg[i] - sg[i + sw], db = sb[i] - sb[i + sw];
          ay[i] = Math.exp(-((2 * dr * dr + 4 * dg * dg + 3 * db * db) / 9) * inv2Sigma2);
        }
      }
    }

    const uNext = new Float32Array(sn);
    const lambda = 0.28;
    for (let it = 0; it < 12; it++) {
      for (let y = 0; y < sh; y++) {
        const row = y * sw;
        for (let x = 0; x < sw; x++) {
          const i = row + x;
          if (sSeed[i] === 1) { uNext[i] = 1; continue; }
          if (sSeed[i] === 2) { uNext[i] = 0; continue; }
          let num = lambda * u0[i], den = lambda;
          if (x > 0) { const a = ax[i - 1]; num += a * u[i - 1]; den += a; }
          if (x < sw - 1) { const a = ax[i]; num += a * u[i + 1]; den += a; }
          if (y > 0) { const a = ay[i - sw]; num += a * u[i - sw]; den += a; }
          if (y < sh - 1) { const a = ay[i]; num += a * u[i + sw]; den += a; }
          uNext[i] = num / den;
        }
      }
      u.set(uNext);
    }

    // Bước 5: Phóng lên kích thước thật (song tuyến tính) + Guided Filter bám sắc cạnh
    let probFull = new Float32Array(total);
    for (let y = 0; y < h; y++) {
      const fy = ((y + 0.5) * sh) / h - 0.5;
      const y0 = clamp(Math.floor(fy), 0, sh - 1);
      const y1 = Math.min(sh - 1, y0 + 1);
      const ty = clamp(fy - y0, 0, 1);
      const row0 = y0 * sw, row1 = y1 * sw, outRow = y * w;
      for (let x = 0; x < w; x++) {
        const fx = ((x + 0.5) * sw) / w - 0.5;
        const x0 = clamp(Math.floor(fx), 0, sw - 1);
        const x1 = Math.min(sw - 1, x0 + 1);
        const tx = clamp(fx - x0, 0, 1);
        const v0 = u[row0 + x0] * (1 - tx) + u[row0 + x1] * tx;
        const v1 = u[row1 + x0] * (1 - tx) + u[row1 + x1] * tx;
        probFull[outRow + x] = v0 * (1 - ty) + v1 * ty;
      }
    }

    if (bg.complexRefine) {
      const lum = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        const i4 = i * 4;
        lum[i] = (0.299 * orig[i4] + 0.587 * orig[i4 + 1] + 0.114 * orig[i4 + 2]) / 255;
      }
      const r = clamp(Math.round(Math.min(w, h) / 160), 3, 10);
      probFull = guidedFilterGray(lum, probFull, w, h, r, 0.0022);
    }

    // Đảm bảo nét quẹt cứng luôn tôn trọng ý định người dùng
    for (let i = 0; i < total; i++) {
      if (sm[i] === 1) probFull[i] = 1;
      else if (sm[i] === 2) probFull[i] = 0;
    }

    cache.complexProb = probFull;
    cache.complexKey = key;
    return probFull;
  }

  function rebuildScribblePreview() {
    const w = state.origW, h = state.origH, total = w * h;
    const sm = state.scribbleMask;
    let hasAny = false;
    for (let i = 0; i < total; i++) { if (sm[i]) { hasAny = true; break; } }
    if (!hasAny) { state.bg.scribblePreview = null; return; }
    const pv = mk(w, h);
    const img = new ImageData(w, h);
    const d = img.data;
    for (let i = 0; i < total; i++) {
      const v = sm[i];
      if (!v) continue;
      const i4 = i * 4;
      if (v === 1) { d[i4] = 22; d[i4 + 1] = 163; d[i4 + 2] = 74; d[i4 + 3] = 135; }
      else { d[i4] = 229; d[i4 + 1] = 50; d[i4 + 2] = 45; d[i4 + 3] = 135; }
    }
    pv.getContext('2d').putImageData(img, 0, 0);
    state.bg.scribblePreview = pv;
  }

  function scribbleRadiusImg() {
    const rect = overlayCanvas.getBoundingClientRect();
    const k = overlayCanvas.width / Math.max(1, rect.width);
    return Math.max(1.5, (state.bg.scribbleSize / 2) * k);
  }

  function paintScribbleStroke(p0, p1) {
    const val = state.bg.scribbleMode === 'fg' ? 1 : 2;
    const r = scribbleRadiusImg();
    const w = state.origW, h = state.origH, m = state.scribbleMask;
    const d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const steps = Math.max(1, Math.ceil(d / Math.max(1, r * 0.35)));
    const r2 = r * r;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = p0.x + (p1.x - p0.x) * t;
      const cy = p0.y + (p1.y - p0.y) * t;
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy;
        const row = y * w;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          if (dx * dx + dy * dy <= r2) m[row + x] = val;
        }
      }
    }
    // Vẽ trực tiếp lên preview canvas để mượt 60fps khi kéo cọ
    if (!state.bg.scribblePreview) state.bg.scribblePreview = mk(w, h);
    const pctx = state.bg.scribblePreview.getContext('2d');
    pctx.save();
    pctx.globalCompositeOperation = 'source-over';
    pctx.strokeStyle = val === 1 ? 'rgba(22, 163, 74, 0.55)' : 'rgba(229, 50, 45, 0.55)';
    pctx.fillStyle = pctx.strokeStyle;
    pctx.lineWidth = r * 2;
    pctx.lineCap = 'round';
    pctx.lineJoin = 'round';
    // Nếu nét mới đè nét cũ, xóa nét cũ trước khi vẽ nét mới
    pctx.globalCompositeOperation = 'destination-out';
    pctx.beginPath(); pctx.moveTo(p0.x, p0.y); pctx.lineTo(p1.x, p1.y); pctx.stroke();
    pctx.globalCompositeOperation = 'source-over';
    pctx.beginPath(); pctx.moveTo(p0.x, p0.y); pctx.lineTo(p1.x, p1.y); pctx.stroke();
    pctx.restore();
    if (!rt.antsRaf) App.drawOverlay();
  }

  Object.assign(App, {
    boxFilter1D, guidedFilterGray, buildColorClusters, geodesicSweep, computeComplexProb, rebuildScribblePreview, scribbleRadiusImg, paintScribbleStroke
  });
})(window.ImgEditor);
