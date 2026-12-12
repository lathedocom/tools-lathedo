// js/image-processor.js
'use strict';

/* ============================================================================
3. PIXEL-LEVEL IMAGE PROCESSOR (Highlights, Shadows, Tint, Vibrance, Sharpen, Grain)
   ============================================================================ */
const FILTER_PRESETS = {
  none:      { name: 'Gốc',       b: 0,   c: 0,   s: 0,    h: 0,   temp: 0,   sepia: 0,   vignette: 0 },
  cinematic: { name: 'Cinematic', b: -5,  c: 18,  s: -12,  h: -4,  temp: -8,  sepia: 8,   vignette: 35 },
  vintage:   { name: 'Vintage',   b: 6,   c: -10, s: -25,  h: 0,   temp: 18,  sepia: 38,  vignette: 30 },
  film:      { name: 'Film',      b: 2,   c: 12,  s: -15,  h: 2,   temp: 8,   sepia: 15,  vignette: 20 },
  warm:      { name: 'Warm',      b: 4,   c: 6,   s: 12,   h: 0,   temp: 28,  sepia: 10,  vignette: 0 },
  cool:      { name: 'Cool',      b: 0,   c: 8,   s: 6,    h: -6,  temp: -28, sepia: 0,   vignette: 0 },
  dramatic:  { name: 'Dramatic',  b: -10, c: 35,  s: -10,  h: 0,   temp: -5,  sepia: 0,   vignette: 45 },
  moody:     { name: 'Moody',     b: -14, c: 22,  s: -28,  h: -8,  temp: -12, sepia: 10,  vignette: 40 },
  pastel:    { name: 'Pastel',    b: 14,  c: -15, s: -18,  h: 4,   temp: 6,   sepia: 5,   vignette: 0 },
  bw:        { name: 'Đen trắng', b: 0,   c: 20,  s: -100, h: 0,   temp: 0,   sepia: 0,   vignette: 15 },
  sepia:     { name: 'Sepia',     b: 4,   c: 6,   s: -30,  h: 0,   temp: 15,  sepia: 85,  vignette: 20 },
  retro:     { name: 'Retro',     b: 8,   c: 14,  s: 18,   h: -12, temp: 16,  sepia: 22,  vignette: 25 }
};

class ImageProcessor {
  constructor() { this.imageCache = new Map(); this.processedCache = new Map(); this.fastPreview = false; }
  loadImage(src) {
    if (this.imageCache.has(src)) return Promise.resolve(this.imageCache.get(src));
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => { this.imageCache.set(src, img); res(img); };
      img.onerror = rej; img.src = src;
    });
  }

  hasActiveAdjustments(adj) {
    if (!adj) return false;
    const nums = ['brightness', 'exposure', 'contrast', 'highlights', 'shadows', 'saturation', 'vibrance', 'temperature', 'tint', 'hue', 'sharpen', 'blur', 'grain', 'vignette'];
    if (nums.some(k => (adj[k] || 0) !== 0)) return true;
    if (adj.filter && adj.filter !== 'none' && (adj.filterIntensity ?? 100) > 0) return true;
    if (adj.fxType && adj.fxType !== 'none' && (adj.fxAmount || 0) > 0) return true;
    if (adj.chromaKey?.enabled) return true;
    const lv = adj.levels;
    if (lv && (lv.inBlack > 0 || lv.inWhite < 255 || Math.abs((lv.gamma ?? 1) - 1) > 0.005 || lv.outBlack > 0 || lv.outWhite < 255)) return true;
    const cv = adj.curves;
    const isId = (pts) => !pts || (pts.length === 2 && pts[0][0] === 0 && pts[0][1] === 0 && pts[1][0] === 255 && pts[1][1] === 255);
    if (cv && (!isId(cv.rgb) || !isId(cv.r) || !isId(cv.g) || !isId(cv.b))) return true;
    return false;
  }

  getProcessedCanvas(layer, img, forExport = false) {
    const adj = Object.assign(Utils.defaultAdjustments(), layer.adjustments || {});
    // Ảnh chưa áp bộ lọc hoặc đang so sánh ảnh gốc: trả về ảnh gốc trực tiếp (nét nguyên bản & không tốn RAM)
    if (layer.type === 'image' && (layer.compareOriginal || !this.hasActiveAdjustments(adj))) {
      return img;
    }
    const isFast = !forExport && this.fastPreview;
    const modeTag = forExport ? 'exp' : (isFast ? 'fst' : 'prv');
    const srcSig = typeof layer.src === 'string' ? `${layer.src.length}:${layer.src.slice(-24)}` : 'buf';
    const key = `${layer.id}|${modeTag}|${srcSig}|${layer.compareOriginal ? '1' : '0'}|${JSON.stringify(adj)}`;
    if (this.processedCache.has(key)) return this.processedCache.get(key);

    // Giải phóng cache preview cũ của layer hiện tại để trả VRAM ngay
    const prefix = forExport ? `${layer.id}|exp|` : `${layer.id}|`;
    for (const [k, oldC] of this.processedCache.entries()) {
      if (k.startsWith(prefix) && (forExport || !k.includes('|exp|'))) {
        oldC.width = 0; oldC.height = 0; this.processedCache.delete(k);
      }
    }
    const maxCache = Utils.isMobile() ? 8 : 16;
    while (this.processedCache.size >= maxCache) {
      const firstKey = this.processedCache.keys().next().value;
      const oldC = this.processedCache.get(firstKey);
      if (oldC) { oldC.width = 0; oldC.height = 0; }
      this.processedCache.delete(firstKey);
    }

    const srcW = img.naturalWidth || img.width || 1;
    const srcH = img.naturalHeight || img.height || 1;
    let w = Math.max(1, srcW);
    let h = Math.max(1, srcH);
    if (!forExport) {
      const maxPixels = isFast
        ? (Utils.isMobile() ? 420 * 420 : 560 * 560)
        : (Utils.isMobile() ? 800 * 800 : 1200 * 1200);
      const maxSide = 4096;
      let sc = 1;
      if (w * h > maxPixels) sc = Math.min(sc, Math.sqrt(maxPixels / (w * h)));
      if (Math.max(w, h) * sc > maxSide) sc = Math.min(sc, maxSide / Math.max(w, h));
      if (sc < 1) {
        w = Math.max(1, Math.round(w * sc));
        h = Math.max(1, Math.round(h * sc));
      }
    }

    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });

    if (layer.compareOriginal) {
      ctx.drawImage(img, 0, 0, w, h);
      this.processedCache.set(key, c);
      return c;
    }

    // Stage 1: Fast GPU-accelerated CSS filters (Brightness, Exposure, Contrast, Saturation, Hue, Blur, Preset)
    const preset = FILTER_PRESETS[adj.filter || 'none'] || FILTER_PRESETS.none;
    const inten = (adj.filterIntensity ?? 100) / 100;
    const b = 100 + (adj.brightness || 0) + (adj.exposure || 0) * 0.7 + preset.b * inten;
    const con = 100 + (adj.contrast || 0) + preset.c * inten;
    const sat = Math.max(0, 100 + (adj.saturation || 0) + preset.s * inten);
    const hue = (adj.hue || 0) + preset.h * inten;
    const blur = Math.max(0, adj.blur || 0) * (w / Math.max(1, srcW));
    const sepia = Math.max(0, preset.sepia * inten);

    ctx.filter = `brightness(${Math.max(10, b)}%) contrast(${Math.max(10, con)}%) saturate(${sat}%) hue-rotate(${hue}deg) sepia(${sepia}%) blur(${blur}px)`;
    ctx.drawImage(img, 0, 0, w, h);
    ctx.filter = 'none';

    const tempVal = (adj.temperature || 0) + preset.temp * inten;
    const vigVal = Math.max(0, (adj.vignette || 0) + preset.vignette * inten);
    let adjAlphaMask = null;
    // Chỉ cần sao lưu kênh Alpha khi bộ lọc có vẽ đè lên vùng trong suốt (Temp, Vignette hoặc FX)
    if (layer.type === 'adjustment' && (Math.abs(tempVal) > 1 || vigVal > 1 || (adj.fxType && adj.fxType !== 'none'))) {
      const aData = ctx.getImageData(0, 0, w, h).data;
      adjAlphaMask = new Uint8ClampedArray(w * h);
      for (let i = 0, p = 0; i < aData.length; i += 4, p++) adjAlphaMask[p] = aData[i + 3];
    }

    // Stage 2: Temperature soft-light tint
    const temp = (adj.temperature || 0) + preset.temp * inten;
    if (Math.abs(temp) > 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = temp > 0 ? `rgba(255,160,40,${Math.min(0.6, temp / 120)})` : `rgba(40,140,255,${Math.min(0.6, -temp / 120)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Stage 3: Real Pixel Processing (Levels, Curves LUT, Highlights, Shadows, Tint, Vibrance, Grain, Sharpen)
    const hl = adj.highlights || 0;
    const sh = adj.shadows || 0;
    const tint = adj.tint || 0;
    const vib = adj.vibrance || 0;
    const grain = adj.grain || 0;
    const sharp = adj.sharpen || 0;
    const lv = adj.levels || { inBlack: 0, gamma: 1, inWhite: 255, outBlack: 0, outWhite: 255 };
    const cv = adj.curves || { rgb: [[0,0],[255,255]], r: [[0,0],[255,255]], g: [[0,0],[255,255]], b: [[0,0],[255,255]] };
    const isIdentityCurve = (pts) => !pts || (pts.length === 2 && pts[0][0] === 0 && pts[0][1] === 0 && pts[1][0] === 255 && pts[1][1] === 255);
    const hasLevels = lv.inBlack > 0 || lv.inWhite < 255 || Math.abs((lv.gamma ?? 1) - 1) > 0.005 || lv.outBlack > 0 || lv.outWhite < 255;
    const hasCurves = !isIdentityCurve(cv.rgb) || !isIdentityCurve(cv.r) || !isIdentityCurve(cv.g) || !isIdentityCurve(cv.b);
    const hasLUT = hasLevels || hasCurves;
    const ck = adj.chromaKey || { enabled: false };
    const hasChroma = !!(ck.enabled && layer.type === 'image');

    const needsPixelPass = hasLUT || hasChroma || hl !== 0 || sh !== 0 || tint !== 0 || vib !== 0 || grain > 0 || sharp > 0;
    if (needsPixelPass) {
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;

      let lutR = null, lutG = null, lutB = null;
      if (hasLUT) {
        const lvLut = hasLevels ? this.buildLevelsLUT(lv) : null;
        const cRgb = this.buildCurveLUT(cv.rgb);
        const cR = this.buildCurveLUT(cv.r), cG = this.buildCurveLUT(cv.g), cB = this.buildCurveLUT(cv.b);
        lutR = new Uint8Array(256); lutG = new Uint8Array(256); lutB = new Uint8Array(256);
        for (let v = 0; v < 256; v++) {
          const base = cRgb[lvLut ? lvLut[v] : v];
          lutR[v] = cR[base]; lutG[v] = cG[base]; lutB[v] = cB[base];
        }
      }

      // 3a. Per-pixel LUT, tone, color, and luminance grain
      if (hasLUT || hl !== 0 || sh !== 0 || tint !== 0 || vib !== 0 || grain > 0) {
        const hlFactor = hl * 1.15;
        const shFactor = sh * 1.15;
        const tintR = tint * 0.45, tintG = -tint * 0.55, tintB = tint * 0.45;
        const vibScale = (vib / 100) * 1.15;
        const grainAmp = grain * 1.1;

        for (let i = 0, px = 0; i < d.length; i += 4, px++) {
          if (d[i + 3] === 0) continue;
          let r = d[i], g = d[i + 1], bl = d[i + 2];

          // Levels + Curves LUT
          if (hasLUT) {
            r = lutR[r]; g = lutG[g]; bl = lutB[bl];
          }

          // Highlights & Shadows (smooth quadratic luminance masks)
          if (hl !== 0 || sh !== 0) {
            const lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
            let delta = 0;
            if (hl !== 0) delta += hlFactor * lum * lum;
            if (sh !== 0) {
              const inv = 1 - lum;
              delta += shFactor * inv * inv;
            }
            r += delta; g += delta; bl += delta;
          }

          // Tint (Green <-> Magenta)
          if (tint !== 0) {
            r += tintR; g += tintG; bl += tintB;
          }

          // Vibrance (boosts less-saturated pixels more than already vivid ones)
          if (vib !== 0) {
            const mx = r > g ? (r > bl ? r : bl) : (g > bl ? g : bl);
            const mn = r < g ? (r < bl ? r : bl) : (g < bl ? g : bl);
            const curSat = mx > 0 ? (mx - mn) / mx : 0;
            const amt = (1 - curSat) * vibScale;
            const avg = (r + g + bl) * 0.333333;
            r += (r - avg) * amt;
            g += (g - avg) * amt;
            bl += (bl - avg) * amt;
          }

          // Deterministic Monochrome Film Grain
          if (grain > 0) {
            const hash = (((px * 1664525 + 1013904223) ^ (px >>> 7)) & 0xffff) / 65535 - 0.5;
            const n = hash * grainAmp;
            r += n; g += n; bl += n;
          }

          d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
          d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
          d[i + 2] = bl < 0 ? 0 : bl > 255 ? 255 : bl;
        }
      }

      // 3a-bis. Chroma Key (Xóa nền đơn sắc + làm mềm biên + khử ám màu viền)
      if (hasChroma) {
        const keyRgb = Utils.hexToRgb(ck.color || '#00ff00');
        const tol = (ck.tolerance ?? 38) * 2.55;
        const sm = Math.max(1, (ck.smoothness ?? 16) * 2.55);
        const spillAmt = (ck.spill ?? 25) / 100;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const dr = d[i] - keyRgb.r, dg = d[i + 1] - keyRgb.g, db = d[i + 2] - keyRgb.b;
          const dist = Math.sqrt(dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11) * 1.732;
          if (dist < tol) {
            d[i + 3] = 0;
          } else if (dist < tol + sm) {
            const alphaFactor = (dist - tol) / sm;
            d[i + 3] = Math.round(d[i + 3] * alphaFactor);
            if (spillAmt > 0) {
              const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
              const desat = (1 - alphaFactor) * spillAmt;
              d[i] = d[i] + (gray - d[i]) * desat;
              d[i + 1] = d[i + 1] + (gray - d[i + 1]) * desat;
              d[i + 2] = d[i + 2] + (gray - d[i + 2]) * desat;
            }
          }
        }
      }

      // 3b. Sharpen (3x3 Unsharp Convolution Kernel)
      if (sharp > 0 && w > 2 && h > 2) {
        const src = new Uint8ClampedArray(d);
        const amt = (sharp / 100) * 1.35;
        const center = 1 + 4 * amt;
        const rowStride = w * 4;

        for (let y = 1; y < h - 1; y++) {
          let idx = (y * w + 1) * 4;
          for (let x = 1; x < w - 1; x++, idx += 4) {
            if (src[idx + 3] === 0) continue;
            const up = idx - rowStride, dn = idx + rowStride, lt = idx - 4, rt = idx + 4;
            for (let ch = 0; ch < 3; ch++) {
              const val = src[idx + ch] * center - (src[up + ch] + src[dn + ch] + src[lt + ch] + src[rt + ch]) * amt;
              d[idx + ch] = val < 0 ? 0 : val > 255 ? 255 : val;
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }

    // Stage 3c: Extended Special Filters (Motion Blur, Radial Blur, Pixelate, Posterize, Emboss, Halftone)
    if (adj.fxType && adj.fxType !== 'none' && (adj.fxAmount || 0) > 0) {
      this.applyExtendedFilter(ctx, c, adj.fxType, adj.fxAmount, adj.fxAngle || 0);
    }

    // Stage 4: Vignette
    const vig = Math.max(0, (adj.vignette || 0) + preset.vignette * inten);
    if (vig > 1) {
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.55);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, vig / 100)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    if (adjAlphaMask) {
      const finalData = ctx.getImageData(0, 0, w, h);
      const fd = finalData.data;
      for (let i = 0, p = 0; i < fd.length; i += 4, p++) fd[i + 3] = adjAlphaMask[p];
      ctx.putImageData(finalData, 0, 0);
    }

    this.processedCache.set(key, c);
    return c;
  }

  buildLevelsLUT(lv) {
    const lut = new Uint8Array(256);
    const inB = Utils.clamp(lv.inBlack ?? 0, 0, 250);
    const inW = Utils.clamp(lv.inWhite ?? 255, inB + 1, 255);
    const invGamma = 1 / Utils.clamp(lv.gamma ?? 1, 0.2, 3.0);
    const outB = Utils.clamp(lv.outBlack ?? 0, 0, 255);
    const outW = Utils.clamp(lv.outWhite ?? 255, 0, 255);
    const range = inW - inB;
    for (let i = 0; i < 256; i++) {
      let t = Utils.clamp((i - inB) / range, 0, 1);
      t = Math.pow(t, invGamma);
      lut[i] = Math.round(Utils.clamp(outB + t * (outW - outB), 0, 255));
    }
    return lut;
  }

  // Monotone Cubic Hermite Spline (không bị vọt lố biên)
  buildCurveLUT(points) {
    const lut = new Uint8Array(256);
    if (!points || points.length < 2) { for (let i = 0; i < 256; i++) lut[i] = i; return lut; }
    const pts = [...points].sort((a, b) => a[0] - b[0]);
    const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const dx = [], dy = [], m = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = Math.max(0.001, xs[i + 1] - xs[i]);
      dy[i] = ys[i + 1] - ys[i];
      m[i] = dy[i] / dx[i];
    }
    const c1 = [m[0]];
    for (let i = 1; i < n - 1; i++) {
      if (m[i - 1] * m[i] <= 0) c1[i] = 0;
      else c1[i] = (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
    }
    c1[n - 1] = m[n - 2];

    for (let x = 0; x < 256; x++) {
      if (x <= xs[0]) { lut[x] = Math.round(Utils.clamp(ys[0], 0, 255)); continue; }
      if (x >= xs[n - 1]) { lut[x] = Math.round(Utils.clamp(ys[n - 1], 0, 255)); continue; }
      let i = 0;
      while (i < n - 2 && x > xs[i + 1]) i++;
      const h = dx[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      const y = (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * c1[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * c1[i + 1];
      lut[x] = Math.round(Utils.clamp(y, 0, 255));
    }
    return lut;
  }

  computeHistogram(source) {
    const r = new Uint32Array(256), g = new Uint32Array(256), b = new Uint32Array(256), l = new Uint32Array(256);
    if (!source) return { r, g, b, l, max: 1 };
    let canvas = source;
    if (!(source instanceof HTMLCanvasElement)) {
      const sw = source.naturalWidth || source.width || 1, sh = source.naturalHeight || source.height || 1;
      const sc = Math.min(1, 256 / Math.max(sw, sh));
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(sw * sc));
      canvas.height = Math.max(1, Math.round(sh * sc));
      canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
    }
    const w = canvas.width, h = canvas.height;
    const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const step = Math.max(1, Math.floor((w * h) / 40000)) * 4;
    for (let i = 0; i < data.length; i += step) {
      if (data[i + 3] < 10) continue;
      const rv = data[i], gv = data[i + 1], bv = data[i + 2];
      r[rv]++; g[gv]++; b[bv]++;
      l[Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv)]++;
    }
    let max = 1;
    for (let i = 4; i < 252; i++) max = Math.max(max, r[i], g[i], b[i], l[i]);
    return { r, g, b, l, max };
  }

  applyExtendedFilter(ctx, canvas, type, amount, angleDeg) {
    const w = canvas.width, h = canvas.height;
    const t = Utils.clamp(amount / 100, 0.01, 1);

    if (type === 'motionBlur') {
      const snap = document.createElement('canvas'); snap.width = w; snap.height = h;
      snap.getContext('2d').drawImage(canvas, 0, 0);
      const rad = Utils.degToRad(angleDeg || 0);
      const dist = Math.max(2, t * Math.min(w, h) * 0.08);
      const steps = 11;
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1 / steps;
      for (let i = 0; i < steps; i++) {
        const f = (i / (steps - 1)) - 0.5;
        ctx.drawImage(snap, Math.cos(rad) * dist * f, Math.sin(rad) * dist * f);
      }
      ctx.restore();
      return;
    }

    if (type === 'radialBlur') {
      const snap = document.createElement('canvas'); snap.width = w; snap.height = h;
      snap.getContext('2d').drawImage(canvas, 0, 0);
      const steps = 10, maxScale = 1 + t * 0.16;
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1 / steps;
      for (let i = 0; i < steps; i++) {
        const s = 1 + (maxScale - 1) * (i / (steps - 1));
        const dw = w * s, dh = h * s;
        ctx.drawImage(snap, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
      ctx.restore();
      return;
    }

    if (type === 'pixelate') {
      const block = Math.max(2, Math.round(2 + t * Math.min(w, h) * 0.06));
      const sw = Math.max(1, Math.round(w / block)), sh = Math.max(1, Math.round(h / block));
      const small = document.createElement('canvas'); small.width = sw; small.height = sh;
      small.getContext('2d').drawImage(canvas, 0, 0, sw, sh);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, sw, sh, 0, 0, w, h);
      ctx.restore();
      return;
    }

    if (type === 'posterize') {
      const levels = Math.max(2, Math.round(14 - t * 12));
      const step = 255 / (levels - 1);
      const imgData = ctx.getImageData(0, 0, w, h), d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        d[i] = Math.round(d[i] / step) * step;
        d[i + 1] = Math.round(d[i + 1] / step) * step;
        d[i + 2] = Math.round(d[i + 2] / step) * step;
      }
      ctx.putImageData(imgData, 0, 0);
      return;
    }

    if (type === 'emboss' && w > 2 && h > 2) {
      const imgData = ctx.getImageData(0, 0, w, h), d = imgData.data;
      const src = new Uint8ClampedArray(d), row = w * 4;
      for (let y = 1; y < h - 1; y++) {
        let idx = (y * w + 1) * 4;
        for (let x = 1; x < w - 1; x++, idx += 4) {
          if (src[idx + 3] === 0) continue;
          const tl = idx - row - 4, tc = idx - row, ml = idx - 4, mr = idx + 4, bc = idx + row, br = idx + row + 4;
          for (let ch = 0; ch < 3; ch++) {
            const emb = Utils.clamp(128 + (-2 * src[tl + ch] - src[tc + ch] - src[ml + ch] + src[idx + ch] + src[mr + ch] + src[bc + ch] + 2 * src[br + ch]), 0, 255);
            d[idx + ch] = src[idx + ch] * (1 - t) + emb * t;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
      return;
    }

    if (type === 'halftone') {
      const cell = Math.max(4, Math.round(4 + t * 14));
      const imgData = ctx.getImageData(0, 0, w, h).data;
      ctx.save();
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const sx = Math.min(w - 1, x + (cell >> 1)), sy = Math.min(h - 1, y + (cell >> 1));
          const i = (sy * w + sx) * 4;
          if (imgData[i + 3] < 20) continue;
          const lum = (0.299 * imgData[i] + 0.587 * imgData[i + 1] + 0.114 * imgData[i + 2]) / 255;
          const r = (1 - lum) * (cell * 0.54);
          if (r > 0.4) {
            ctx.fillStyle = `rgb(${imgData[i]},${imgData[i + 1]},${imgData[i + 2]})`;
            ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.restore();
    }
  }

  clearProcessedCache() {
    for (const c of this.processedCache.values()) { c.width = 0; c.height = 0; }
    this.processedCache.clear();
  }
}