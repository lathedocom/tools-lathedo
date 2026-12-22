(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let stageCanvas = null;
  let ctx = null;
  let renderScheduled = false;
  let supportsCtxFilter = null;

  // 2 Canvas đệm tái sử dụng cho chuyển cảnh giữa các Slide
  let transCanvasA = null;
  let transCanvasB = null;

  function checkCtxFilterSupport(g) {
    if (supportsCtxFilter === null) {
      supportsCtxFilter = typeof g.filter === 'string';
    }
    return supportsCtxFilter;
  }

  function evictOldestCanvas(map, maxSize) {
    while (map.size > maxSize) {
      const oldestKey = map.keys().next().value;
      const oldCanvas = map.get(oldestKey);
      if (oldCanvas && typeof oldCanvas.width === 'number') {
        oldCanvas.width = 0;
        oldCanvas.height = 0;
      }
      map.delete(oldestKey);
    }
  }

  function easeInOutCubic(t) {
    const x = L.clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function formatCounterNumber(val, decimals = 0) {
    const d = L.clamp(Math.round(Number(decimals) || 0), 0, 4);
    try {
      return new Intl.NumberFormat('vi-VN', {
        minimumFractionDigits: d,
        maximumFractionDigits: d
      }).format(val);
    } catch (_) {
      return Number(val).toFixed(d);
    }
  }

  function ensureTransitionCanvas(existing, targetW, targetH) {
    const c = existing || document.createElement('canvas');
    if (c.width !== targetW || c.height !== targetH) {
      c.width = targetW;
      c.height = targetH;
    }
    return c;
  }

  L.releaseTransitionCanvases = () => {
    if (transCanvasA) {
      transCanvasA.width = 0;
      transCanvasA.height = 0;
      transCanvasA = null;
    }
    if (transCanvasB) {
      transCanvasB.width = 0;
      transCanvasB.height = 0;
      transCanvasB = null;
    }
  };

  // Phân tách chuỗi có ==từ khóa== thành các đoạn { text, marked }
  function parseInlineMarks(rawText) {
    const str = String(rawText || '');
    const tokens = [];
    const regex = /==([\s\S]+?)==/g;
    let lastIdx = 0;
    let match;

    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIdx) {
        tokens.push({ text: str.slice(lastIdx, match.index), marked: false });
      }
      if (match[1].length > 0) {
        tokens.push({ text: match[1], marked: true });
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < str.length) {
      tokens.push({ text: str.slice(lastIdx), marked: false });
    }
    if (!tokens.length) {
      tokens.push({ text: str, marked: false });
    }
    return tokens;
  }

  const markedLayoutCache = new Map();

  // Bẻ dòng cho chuỗi có chứa ==từ khóa== giữ nguyên cờ marked từng ký tự/từ (có bộ nhớ đệm)
  function layoutMarkedParagraphs(g, rawText, maxWidth, fontSize) {
    const cacheKey = `${rawText}|${g.font}|${Math.round(maxWidth)}|${fontSize}`;
    if (markedLayoutCache.has(cacheKey)) return markedLayoutCache.get(cacheKey);
    const paras = String(rawText || '').split('\n');
    const lines = [];

    for (const para of paras) {
      const tokens = parseInlineMarks(para);
      const words = [];
      for (const tok of tokens) {
        const parts = tok.text.split(/(\s+)/);
        for (const p of parts) {
          if (!p) continue;
          if (/^\s+$/.test(p)) {
            if (words.length) words[words.length - 1].trailSpace += p;
          } else {
            words.push({ text: p, marked: tok.marked, trailSpace: '' });
          }
        }
      }

      if (!words.length) {
        lines.push({ runs: [], width: 0 });
        continue;
      }

      let curRuns = [];
      const flushLine = () => {
        // Gom các run liên tiếp cùng trạng thái marked
        const merged = [];
        for (const r of curRuns) {
          const prev = merged[merged.length - 1];
          if (prev && prev.marked === r.marked) {
            prev.text += r.text;
          } else {
            merged.push({ ...r });
          }
        }
        let w = 0;
        for (const r of merged) w += g.measureText(r.text).width;
        lines.push({ runs: merged, width: w });
        curRuns = [];
      };

      let curW = 0;
      const spaceW = g.measureText(' ').width;

      for (let i = 0; i < words.length; i++) {
        const wd = words[i];
        const wordW = g.measureText(wd.text).width;
        const addW = (curRuns.length > 0 ? spaceW : 0) + wordW;

        if (curRuns.length > 0 && curW + addW > maxWidth) {
          flushLine();
          curW = 0;
        }

        const prefix = curRuns.length > 0 ? ' ' : '';
        curRuns.push({ text: prefix + wd.text, marked: wd.marked });
        curW += g.measureText(prefix + wd.text).width;

        if (wd.trailSpace && curW + spaceW <= maxWidth) {
          curRuns.push({ text: wd.trailSpace, marked: wd.marked });
          curW += spaceW;
        }
      }
      flushLine();
    }

    const result = { lines, lineHeight: fontSize * 1.38 };
    if (markedLayoutCache.size > 120) markedLayoutCache.clear();
    markedLayoutCache.set(cacheKey, result);
    return result;
  }

  // Vẽ lớp phủ vùng an toàn 9:16 (TikTok / Shorts / Reels Safe Zone)
  function drawSafeZone916Overlay(g, W, H) {
    const state = L.state;
    if (!state.safeZone916 || state.isExporting) return;

    g.save();
    g.fillStyle = 'rgba(239, 68, 68, 0.14)';
    g.strokeStyle = 'rgba(248, 113, 113, 0.65)';
    g.lineWidth = 1.5;
    g.setLineDash([6, 4]);

    // Vùng nút tương tác bên phải (Like / Comment / Bookmark / Share)
    const rightW = Math.round(W * 0.17);
    const rightTop = Math.round(H * 0.34);
    const rightH = Math.round(H * 0.44);
    g.fillRect(W - rightW, rightTop, rightW, rightH);
    g.strokeRect(W - rightW, rightTop, rightW, rightH);

    // Vùng caption & nhạc chạy dưới cùng
    const botH = Math.round(H * 0.22);
    g.fillRect(0, H - botH, W, botH);
    g.beginPath();
    g.moveTo(0, H - botH);
    g.lineTo(W, H - botH);
    g.stroke();

    // Khung an toàn trung tâm
    g.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    g.strokeRect(24, 56, W - 48 - rightW * 0.5, H - 56 - botH - 16);

    g.setLineDash([]);
    g.font = '700 13px "Be Vietnam Pro", sans-serif';
    g.fillStyle = '#fca5a5';
    g.textAlign = 'right';
    g.textBaseline = 'bottom';
    g.fillText('Safe Zone 9:16 (Tránh vùng che nút)', W - 12, H - 8);
    g.restore();
  }

  // Vẽ đường gióng nam châm (Smart Guides), tâm Camera & Khung điều khiển (Transform Handles)
  function drawSelectionOverlay(g, W, H, scene, animating) {
    const state = L.state;
    if (state.isPlaying || state.isExporting || state.scrubPreview) return;

    // 0. Dấu ngắm tâm Camera (Focus Point) — luôn hiện khi bật Zoom/Pan để kéo trực tiếp
    if (!animating && scene && scene.camera && scene.camera !== 'none' && scene.camera !== 'keyframes') {
      const fx = typeof scene.focusX === 'number' ? scene.focusX : Math.round(W / 2);
      const fy = typeof scene.focusY === 'number' ? scene.focusY : Math.round(H / 2);
      g.save();
      g.strokeStyle = state.pickingFocus ? '#f59e0b' : '#22d3ee';
      g.lineWidth = state.pickingFocus ? 2.4 : 1.8;
      g.setLineDash([4, 3]);
      g.beginPath();
      g.arc(fx, fy, 15, 0, Math.PI * 2);
      g.moveTo(fx - 24, fy); g.lineTo(fx + 24, fy);
      g.moveTo(fx, fy - 24); g.lineTo(fx, fy + 24);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = state.pickingFocus ? '#f59e0b' : '#22d3ee';
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(fx, fy, 5.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.font = '700 10px "Be Vietnam Pro", sans-serif';
      const tag = 'Tâm Zoom';
      const tw = g.measureText(tag).width + 10;
      g.fillStyle = 'rgba(9, 9, 11, 0.82)';
      L.drawRoundRectPath(g, fx - tw / 2, fy + 18, tw, 17, 4);
      g.fill();
      g.fillStyle = '#67e8f9';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(tag, fx, fy + 26.5);
      g.restore();
    }

    // 1. Đường gióng nam châm khi đang kéo thả
    if (L.activeGuides && (L.activeGuides.x !== null || L.activeGuides.y !== null)) {
      g.save();
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 1.5;
      g.setLineDash([6, 4]);
      if (L.activeGuides.x !== null) {
        g.beginPath();
        g.moveTo(L.activeGuides.x, 0);
        g.lineTo(L.activeGuides.x, H);
        g.stroke();
      }
      if (L.activeGuides.y !== null) {
        g.beginPath();
        g.moveTo(0, L.activeGuides.y);
        g.lineTo(W, L.activeGuides.y);
        g.stroke();
      }
      g.restore();
    }

    // 2. Khung chọn & tay nắm cho đối tượng đang chọn
    const type = state.selectedType;
    if (!type || type === 'scene' || type === 'node') return;
    const obj = L.getSelectedObject ? L.getSelectedObject() : null;
    if (!obj || obj.hidden) return;
    if (type === 'headline' && (!obj.text || !obj.text.trim())) return;

    const box = L.getElementBox ? L.getElementBox(type, obj) : null;
    if (!box) return;

    g.save();
    g.translate(box.x, box.y);
    g.rotate(box.rot || 0);
    g.strokeStyle = obj.locked ? '#a1a1aa' : '#f59e0b';
    g.lineWidth = 2;
    g.setLineDash(obj.locked ? [4, 4] : [6, 4]);
    g.strokeRect(-box.w / 2, -box.h / 2, box.w, box.h);
    g.restore();

    if (obj.locked) return;

    const handles = L.getHandlePoints ? L.getHandlePoints(box) : null;
    if (!handles) return;

    g.save();
    if (handles.rotate) {
      const r = handles.rotate;
      g.strokeStyle = '#f59e0b';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(r.anchor.x, r.anchor.y);
      g.lineTo(r.x, r.y);
      g.stroke();

      g.fillStyle = '#ffffff';
      g.strokeStyle = '#f59e0b';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(r.x, r.y, 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#f59e0b';
      g.beginPath();
      g.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      g.fill();
    }

    for (const c of handles.corners) {
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#f59e0b';
      g.lineWidth = 2.5;
      g.beginPath();
      g.rect(c.x - 6, c.y - 6, 12, 12);
      g.fill();
      g.stroke();
    }
    g.restore();

    // 3. Khung viền xanh cho các đối tượng thuộc nhóm Multi-select
    if (Array.isArray(state.multiSelected) && state.multiSelected.length > 1 && L.getElementBox && L.getObjectByRef) {
      g.save();
      let gx1 = Infinity, gy1 = Infinity, gx2 = -Infinity, gy2 = -Infinity;
      for (const ref of state.multiSelected) {
        const mObj = L.getObjectByRef(scene, ref.type, ref.id);
        if (!mObj || mObj.hidden) continue;
        const mb = L.getElementBox(ref.type, mObj);
        if (!mb) continue;
        g.save();
        g.translate(mb.x, mb.y);
        g.rotate(mb.rot || 0);
        g.strokeStyle = '#38bdf8';
        g.lineWidth = 1.8;
        g.setLineDash([4, 3]);
        g.strokeRect(-mb.w / 2, -mb.h / 2, mb.w, mb.h);
        g.restore();
        gx1 = Math.min(gx1, mb.x - mb.w / 2);
        gy1 = Math.min(gy1, mb.y - mb.h / 2);
        gx2 = Math.max(gx2, mb.x + mb.w / 2);
        gy2 = Math.max(gy2, mb.y + mb.h / 2);
      }
      if (gx1 < gx2 && gy1 < gy2) {
        g.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        g.lineWidth = 1.5;
        g.setLineDash([8, 4]);
        g.strokeRect(gx1 - 6, gy1 - 6, (gx2 - gx1) + 12, (gy2 - gy1) + 12);
      }
      g.restore();
    }

    // 4. Khung kéo chọn Marquee (Shift + Kéo trên Canvas)
    if (L._marqueeBox) {
      const m = L._marqueeBox;
      const rx = Math.min(m.x1, m.x2), ry = Math.min(m.y1, m.y2);
      const rw = Math.abs(m.x2 - m.x1), rh = Math.abs(m.y2 - m.y1);
      g.save();
      g.fillStyle = 'rgba(56, 189, 248, 0.14)';
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 1.6;
      g.setLineDash([5, 3]);
      g.fillRect(rx, ry, rw, rh);
      g.strokeRect(rx, ry, rw, rh);
      g.restore();
    }
  }

  L.initRenderer = () => {
    stageCanvas = document.getElementById('stageCanvas');
    ctx = stageCanvas.getContext('2d');
    L.stageCanvas = stageCanvas;
  };

  // Xử lý bộ lọc & khung ảnh
  L.getProcessedImageCache = (im) => {
    const f = im.filters || {};
    const imgRef = im.assetId || im.src;
    const raw = L.loadRawImage(imgRef, () => L.requestRender());
    if (!raw) return null;

    const maxBase = 640;
    const ratio = raw.naturalWidth / Math.max(1, raw.naturalHeight);
    let imgW, imgH;
    if (ratio >= 1) {
      imgW = Math.min(maxBase, raw.naturalWidth);
      imgH = Math.round(imgW / ratio);
    } else {
      imgH = Math.min(maxBase, raw.naturalHeight);
      imgW = Math.round(imgH * ratio);
    }

    const isCompactDev = window.innerWidth < 1024 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    const desiredScale = L.state.isExporting
      ? (L.state.exportRes === 1080 ? 2.0 : 1.45)
      : (isCompactDev ? 1.0 : 1.15);
    const maxRawScale = Math.max(1, raw.naturalWidth / Math.max(1, imgW));
    const texScale = +L.clamp(Math.min(desiredScale, maxRawScale), 1, 2.5).toFixed(2);

    const cSize = L.clamp(Number(im.contourSize) || 14, 4, 28);
    const cColor = im.contourColor || '#f7f4ec';
    const key = `${im.id}|${im.frame || 'none'}|${f.bw ? 1 : 0}|${f.crumple ? 1 : 0}|${f.stained ? 1 : 0}|${f.newspaper ? 1 : 0}|${f.noir ? 1 : 0}|${im.brightness ?? 100}|${im.contrast ?? 100}|${im.flipX ? 1 : 0}|ts${texScale}|cs${im.frame === 'contour_torn' ? cSize + cColor : ''}`;
    if (L.processedImgCache.has(key)) return L.processedImgCache.get(key);

    const pad = 42;
    const polaroidExtra = im.frame === 'polaroid' ? 54 : 0;
    const cw = imgW + pad * 2;
    const ch = imgH + pad * 2 + polaroidExtra;

    const pixW = Math.round(imgW * texScale);
    const pixH = Math.round(imgH * texScale);

    const bright = (im.brightness ?? 100) / 100;
    const contr = (im.contrast ?? 100) / 100;
    const needBasicFilter = !!(f.bw || f.stained || bright !== 1 || contr !== 1);
    const needPixelFilter = !!(f.newspaper || f.noir);

    const imgCanvas = document.createElement('canvas');
    imgCanvas.width = pixW;
    imgCanvas.height = pixH;

    const probeGpu = supportsCtxFilter !== false && !needPixelFilter;
    const ig = imgCanvas.getContext('2d', probeGpu ? undefined : { willReadFrequently: true });
    ig.imageSmoothingEnabled = true;
    ig.imageSmoothingQuality = 'high';

    const useGpuFilter = needBasicFilter && !needPixelFilter && checkCtxFilterSupport(ig);

    ig.save();
    if (useGpuFilter) {
      const flt = [];
      if (contr !== 1) flt.push(`contrast(${contr})`);
      if (bright !== 1) flt.push(`brightness(${bright})`);
      if (f.bw) flt.push('grayscale(1)');
      if (f.stained) flt.push('sepia(0.65)');
      ig.filter = flt.join(' ');
    }
    if (im.flipX) {
      ig.translate(pixW, 0);
      ig.scale(-1, 1);
    }
    ig.drawImage(raw, 0, 0, pixW, pixH);
    ig.restore();

    const needCpuPixels = needPixelFilter || (needBasicFilter && !useGpuFilter);
    if (needCpuPixels) {
      const idata = ig.getImageData(0, 0, pixW, pixH);
      const d = idata.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        let r = d[i], g = d[i + 1], b = d[i + 2];

        r = ((r / 255 - 0.5) * contr + 0.5) * 255 * bright;
        g = ((g / 255 - 0.5) * contr + 0.5) * 255 * bright;
        b = ((b / 255 - 0.5) * contr + 0.5) * 255 * bright;

        if (f.bw || f.newspaper || f.noir) {
          let lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (f.noir) lum = ((lum / 255 - 0.5) * 1.45 + 0.45) * 255;
          if (f.newspaper) {
            const px = (i / 4) % pixW;
            const py = Math.floor((i / 4) / pixW);
            const dot = (px % 4 === 0 && py % 4 === 0) ? -22 : 10;
            lum = lum * 0.92 + dot;
            r = lum * 1.02; g = lum * 0.98; b = lum * 0.88;
          } else {
            r = g = b = lum;
          }
        }
        if (f.stained) {
          const tr = 0.393 * r + 0.769 * g + 0.189 * b;
          const tg = 0.349 * r + 0.686 * g + 0.168 * b;
          const tb = 0.272 * r + 0.534 * g + 0.131 * b;
          r = r * 0.35 + tr * 0.65;
          g = g * 0.35 + tg * 0.65;
          b = b * 0.35 + tb * 0.65;
        }

        d[i] = L.clamp(r, 0, 255);
        d[i + 1] = L.clamp(g, 0, 255);
        d[i + 2] = L.clamp(b, 0, 255);
      }
      ig.putImageData(idata, 0, 0);
    }

    if (f.crumple || f.stained || f.noir) {
      ig.save();
      ig.globalCompositeOperation = 'source-atop';
      ig.scale(texScale, texScale);
      if (f.crumple) {
        for (let k = 0; k < 10; k++) {
          const x1 = L.seededRand(k * 13 + 1) * imgW;
          const y1 = L.seededRand(k * 29 + 2) * imgH;
          const x2 = L.seededRand(k * 47 + 3) * imgW;
          const y2 = L.seededRand(k * 61 + 4) * imgH;
          ig.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
          ig.lineWidth = 1.5;
          ig.beginPath();
          ig.moveTo(x1, y1);
          ig.lineTo(x2, y2);
          ig.stroke();
        }
      }
      if (f.stained) {
        ig.strokeStyle = 'rgba(120, 72, 24, 0.26)';
        ig.lineWidth = 4;
        ig.beginPath();
        ig.arc(imgW * 0.75, imgH * 0.25, Math.min(imgW, imgH) * 0.18, 0, Math.PI * 2);
        ig.stroke();
      }
      if (f.noir) {
        ig.fillStyle = 'rgba(255,255,255,0.24)';
        for (let k = 0; k < 35; k++) {
          ig.fillRect(L.seededRand(k * 7 + 9) * imgW, L.seededRand(k * 19 + 3) * imgH, 1.5, 1.5);
        }
        ig.strokeStyle = 'rgba(255,255,255,0.16)';
        ig.lineWidth = 1;
        ig.beginPath();
        ig.moveTo(imgW * 0.22, 0);
        ig.lineTo(imgW * 0.24, imgH);
        ig.stroke();
      }
      ig.restore();
    }

    const out = document.createElement('canvas');
    out.width = Math.round(cw * texScale);
    out.height = Math.round(ch * texScale);
    out._logicalW = cw;
    out._logicalH = ch;
    const g = out.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.scale(texScale, texScale);

    const frame = im.frame || 'none';
    if (frame === 'none') {
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.45)';
      g.shadowBlur = 16;
      g.shadowOffsetX = 4;
      g.shadowOffsetY = 8;
      g.drawImage(imgCanvas, pad, pad, imgW, imgH);
      g.restore();
    } else if (frame === 'contour_torn') {
      const paperCol = f.stained && cColor === '#f7f4ec' ? '#efe3c8' : cColor;

      const silCanvas = document.createElement('canvas');
      silCanvas.width = imgW;
      silCanvas.height = imgH;
      const sg = silCanvas.getContext('2d');
      sg.drawImage(imgCanvas, 0, 0, imgW, imgH);
      sg.globalCompositeOperation = 'source-in';
      sg.fillStyle = paperCol;
      sg.fillRect(0, 0, imgW, imgH);

      const borderCanvas = document.createElement('canvas');
      borderCanvas.width = cw;
      borderCanvas.height = ch;
      const bg = borderCanvas.getContext('2d');

      const innerSteps = 6;
      const innerR = cSize * 0.5;
      for (let i = 0; i < innerSteps; i++) {
        const ang = (i / innerSteps) * Math.PI * 2;
        bg.drawImage(silCanvas, pad + Math.cos(ang) * innerR, pad + Math.sin(ang) * innerR, imgW, imgH);
      }
      const outerSteps = 16;
      for (let i = 0; i < outerSteps; i++) {
        const ang = (i / outerSteps) * Math.PI * 2;
        const jagR = cSize * (0.8 + L.seededRand(i * 23 + 7) * 0.38);
        bg.drawImage(silCanvas, pad + Math.cos(ang) * jagR, pad + Math.sin(ang) * jagR, imgW, imgH);
      }
      bg.drawImage(silCanvas, pad, pad, imgW, imgH);

      g.save();
      g.shadowColor = 'rgba(0,0,0,0.45)';
      g.shadowBlur = 14;
      g.shadowOffsetX = 3;
      g.shadowOffsetY = 7;
      g.drawImage(borderCanvas, 0, 0, cw, ch);
      g.restore();
      g.drawImage(imgCanvas, pad, pad, imgW, imgH);

      silCanvas.width = 0; silCanvas.height = 0;
      borderCanvas.width = 0; borderCanvas.height = 0;
    } else if (frame === 'torn') {
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.45)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 8;
      g.fillStyle = f.stained ? '#efe3c8' : '#f7f4ec';
      g.beginPath();
      const b = 12;
      const x0 = pad - b, y0 = pad - b, x1 = pad + imgW + b, y1 = pad + imgH + b;
      const step = 12;
      let seed = 7;
      g.moveTo(x0, y0);
      for (let x = x0; x <= x1; x += step) g.lineTo(x, y0 + (L.seededRand(++seed) - 0.5) * 9);
      for (let y = y0; y <= y1; y += step) g.lineTo(x1 + (L.seededRand(++seed) - 0.5) * 9, y);
      for (let x = x1; x >= x0; x -= step) g.lineTo(x, y1 + (L.seededRand(++seed) - 0.5) * 9);
      for (let y = y1; y >= y0; y -= step) g.lineTo(x0 + (L.seededRand(++seed) - 0.5) * 9, y);
      g.closePath();
      g.fill();
      g.restore();
      g.drawImage(imgCanvas, pad, pad, imgW, imgH);
    } else if (frame === 'polaroid') {
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.5)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 9;
      g.fillStyle = f.stained ? '#f0e4cc' : '#fafafa';
      g.fillRect(pad - 14, pad - 14, imgW + 28, imgH + 28 + polaroidExtra);
      g.restore();
      g.drawImage(imgCanvas, pad, pad, imgW, imgH);
    } else {
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.45)';
      g.shadowBlur = 15;
      g.shadowOffsetY = 7;
      g.fillStyle = f.stained ? '#efe3c8' : '#f4f4f5';
      g.fillRect(pad - 8, pad - 8, imgW + 16, imgH + 16);
      g.restore();
      g.drawImage(imgCanvas, pad, pad, imgW, imgH);

      if (frame === 'tape') {
        g.save();
        g.translate(cw / 2, pad - 6);
        g.rotate(-0.06);
        g.fillStyle = 'rgba(245, 224, 150, 0.72)';
        g.fillRect(-52, -13, 104, 26);
        g.restore();
      } else if (frame === 'staple') {
        g.save();
        g.strokeStyle = '#a1a1aa';
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(pad + 10, pad + 6); g.lineTo(pad + 34, pad - 6);
        g.moveTo(pad + imgW - 34, pad - 6); g.lineTo(pad + imgW - 10, pad + 6);
        g.stroke();
        g.restore();
      } else if (frame === 'pin') {
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.5)';
        g.shadowBlur = 6;
        g.shadowOffsetY = 3;
        g.fillStyle = '#dc2626';
        g.beginPath();
        g.arc(cw / 2, pad - 2, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fca5a5';
        g.beginPath();
        g.arc(cw / 2 - 3, pad - 5, 3.5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }

    imgCanvas.width = 0; imgCanvas.height = 0;

    L.processedImgCache.set(key, out);
    evictOldestCanvas(L.processedImgCache, isCompactDev ? 16 : 24);
    return out;
  };

  // Sinh nền không khí đa ô nhớ đệm
  L.getBackgroundCanvas = (atmosphere, W, H, s = 1) => {
    const key = `${atmosphere}|${W}|${H}|${s}`;
    if (L.bgCacheMap.has(key)) return L.bgCacheMap.get(key);

    const c = document.createElement('canvas');
    c.width = Math.round(W * s);
    c.height = Math.round(H * s);
    const g = c.getContext('2d');
    g.scale(s, s);

    if (atmosphere === 'corkboard') {
      const grad = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, Math.max(W, H) * 0.75);
      grad.addColorStop(0, '#3a2b20');
      grad.addColorStop(1, '#1a120d');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,220,170,0.06)';
      for (let i = 0; i < 650; i++) {
        g.fillRect(L.seededRand(i * 11) * W, L.seededRand(i * 23) * H, 2, 2);
      }
    } else if (atmosphere === 'topo') {
      g.fillStyle = '#0f171e';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      g.lineWidth = 1.2;
      for (let r = 60; r < Math.max(W, H); r += 52) {
        g.beginPath();
        g.ellipse(W * 0.35, H * 0.45, r * 1.2, r * 0.75, 0.25, 0, Math.PI * 2);
        g.stroke();
      }
      g.strokeStyle = 'rgba(255,255,255,0.05)';
      for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H; y += 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    } else if (atmosphere === 'blueprint') {
      g.fillStyle = '#0c274d';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(147, 197, 253, 0.16)';
      g.lineWidth = 1;
      for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.strokeStyle = 'rgba(191, 219, 254, 0.28)';
      for (let x = 0; x < W; x += 160) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H; y += 160) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    } else if (atmosphere === 'minimal') {
      g.fillStyle = '#111114';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.055)';
      g.lineWidth = 1;
      for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    } else if (atmosphere === 'archive') {
      const grad = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * 0.8);
      grad.addColorStop(0, '#f3ebd8');
      grad.addColorStop(1, '#dfd1b4');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(120, 88, 45, 0.07)';
      for (let i = 0; i < 600; i++) {
        g.fillRect(L.seededRand(i * 17) * W, L.seededRand(i * 31) * H, 2, 2);
      }
    } else if (atmosphere === 'voxgrid') {
      g.fillStyle = '#f8f7f3';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(24, 24, 27, 0.08)';
      g.lineWidth = 1;
      for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = '#f59e0b';
      g.fillRect(0, 0, W, 6);
    } else if (atmosphere === 'editorial') {
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#fafaf9');
      grad.addColorStop(1, '#eceae4');
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(0,0,0,0.08)';
      g.lineWidth = 2;
      g.strokeRect(24, 24, W - 48, H - 48);
    } else if (atmosphere === 'dayatlas') {
      g.fillStyle = '#eef3f0';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(30, 64, 55, 0.14)';
      g.lineWidth = 1.2;
      for (let r = 50; r < Math.max(W, H); r += 55) {
        g.beginPath();
        g.ellipse(W * 0.62, H * 0.52, r * 1.15, r * 0.72, -0.2, 0, Math.PI * 2);
        g.stroke();
      }
      g.strokeStyle = 'rgba(15, 23, 42, 0.06)';
      for (let x = 0; x < W; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y < H; y += 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    } else {
      g.fillStyle = '#f7f2e7';
      g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(120, 113, 108, 0.25)';
      for (let x = 24; x < W; x += 28) {
        for (let y = 24; y < H; y += 28) {
          g.beginPath();
          g.arc(x, y, 1.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    L.bgCacheMap.set(key, c);
    evictOldestCanvas(L.bgCacheMap, 4);
    return c;
  };

  // Ngắt dòng chữ có bộ nhớ đệm
  L.getWrappedLines = (cCtx, text, maxWidth) => {
    const key = `${text}|${cCtx.font}|${Math.round(maxWidth)}`;
    if (L.wrapCache.has(key)) return L.wrapCache.get(key);

    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { lines.push(''); continue; }
      let line = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = line + ' ' + words[i];
        if (cCtx.measureText(test).width <= maxWidth) {
          line = test;
        } else {
          lines.push(line);
          line = words[i];
        }
      }
      lines.push(line);
    }
    const res = lines.length ? lines : [''];
    if (L.wrapCache.size > 200) L.wrapCache.clear();
    L.wrapCache.set(key, res);
    return res;
  };

  // Tính toán hiệu ứng biến mất (Exit lifecycle)
  L.computeExitTransform = (item, localT, sceneDur, W, H) => {
    const eff = item.exitEffect || 'none';
    const exitT = typeof item.exitTime === 'number' ? item.exitTime : sceneDur;
    if (eff === 'none' || localT < exitT) {
      return { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1, dRot: 0 };
    }
    const dur = 0.55;
    const p = L.clamp((localT - exitT) / dur, 0, 1);
    if (p >= 1) return { visible: false, alpha: 0, dx: 0, dy: 0, dScale: 1, dRot: 0 };
    const e = p * p;
    if (eff === 'fade') return { visible: true, alpha: 1 - p, dx: 0, dy: 0, dScale: 1, dRot: 0 };
    if (eff === 'shrink') return { visible: true, alpha: 1 - p, dx: 0, dy: 0, dScale: Math.max(0.05, 1 - e), dRot: 0 };
    if (eff === 'kick_right') return { visible: true, alpha: 1 - p * 0.6, dx: e * (W * 0.9), dy: -Math.sin(p * Math.PI) * 120, dScale: 1, dRot: e * 4.5 };
    if (eff === 'kick_left') return { visible: true, alpha: 1 - p * 0.6, dx: -e * (W * 0.9), dy: -Math.sin(p * Math.PI) * 120, dScale: 1, dRot: -e * 4.5 };
    if (eff === 'drop') return { visible: true, alpha: 1 - p * 0.7, dx: 0, dy: e * (H * 0.85), dScale: 1, dRot: e * 0.7 };
    if (eff === 'fly_up') return { visible: true, alpha: 1 - p, dx: 0, dy: -e * (H * 0.7), dScale: 1, dRot: 0 };
    if (eff === 'glitch') {
      const jitterX = (Math.sin(p * 80) * 18) * (1 - p);
      return { visible: true, alpha: 1 - p, dx: jitterX, dy: 0, dScale: 1 + p * 0.12, dRot: 0 };
    }
    return { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1, dRot: 0 };
  };

  // =========================================================================
  // VẼ NỘI DUNG 1 CẢNH LÊN CONTEXT BẤT KỲ (DÙNG CHUNG CHO RENDER & CHUYỂN CẢNH)
  // =========================================================================
  function drawSceneContent(g, scene, localT, animating, renderScale, showEditHelpers) {
    const state = L.state;
    const W = state.width;
    const H = state.height;
    const dur = Math.max(1, Number(scene.duration) || 5);
    const prog = L.clamp(localT / dur, 0, 1);

    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.scale(renderScale, renderScale);
    g.clearRect(0, 0, W, H);

    // Chuyển động Camera Ken Burns có hỗ trợ tâm Focus Point (focusX, focusY)
    g.save();
    const fx = typeof scene.focusX === 'number' ? scene.focusX : W / 2;
    const fy = typeof scene.focusY === 'number' ? scene.focusY : H / 2;
    const zoomMax = L.clamp(Number(scene.focusZoom) || 1.45, 1.05, 3.0);
    let camScale = 1, camX = 0, camY = 0;
    if (animating) {
      if (scene.camera === 'keyframes' && L.evaluateCameraKeyframes) {
        const res = L.evaluateCameraKeyframes(scene, localT, W, H);
        camScale = res.camScale;
        camX = res.camX;
        camY = res.camY;
      } else if (scene.camera === 'zoom-in') {
        camScale = 1 + prog * (zoomMax - 1);
        const maxX = (W * (camScale - 1)) / 2;
        const maxY = (H * (camScale - 1)) / 2;
        camX = L.clamp((W / 2 - fx) * camScale, -maxX, maxX);
        camY = L.clamp((H / 2 - fy) * camScale, -maxY, maxY);
      } else if (scene.camera === 'zoom-out') {
        camScale = zoomMax - prog * (zoomMax - 1);
        const maxX = (W * (camScale - 1)) / 2;
        const maxY = (H * (camScale - 1)) / 2;
        camX = L.clamp((W / 2 - fx) * camScale, -maxX, maxX);
        camY = L.clamp((H / 2 - fy) * camScale, -maxY, maxY);
      } else if (scene.camera === 'pan-left') {
        camScale = Math.max(1.12, Math.min(zoomMax, 1.6));
        const maxX = (W * (camScale - 1)) / 2;
        const maxY = (H * (camScale - 1)) / 2;
        camX = L.clamp((W / 2 - fx) * (camScale - 1) + (0.5 - prog) * (maxX * 1.4), -maxX, maxX);
        camY = L.clamp((H / 2 - fy) * (camScale - 1), -maxY, maxY);
      } else if (scene.camera === 'pan-right') {
        camScale = Math.max(1.12, Math.min(zoomMax, 1.6));
        const maxX = (W * (camScale - 1)) / 2;
        const maxY = (H * (camScale - 1)) / 2;
        camX = L.clamp((W / 2 - fx) * (camScale - 1) + (prog - 0.5) * (maxX * 1.4), -maxX, maxX);
        camY = L.clamp((H / 2 - fy) * (camScale - 1), -maxY, maxY);
      }
    }
    g.translate(W / 2 + camX, H / 2 + camY);
    g.scale(camScale, camScale);
    g.translate(-W / 2, -H / 2);

    // 1. Ảnh nền
    const bgRef = scene.bgAssetId || scene.bgImage;
    if (scene.atmosphere === 'custom_image' && bgRef) {
      const rawBg = L.loadRawImage(bgRef, () => L.requestRender());
      if (rawBg) {
        const iw = rawBg.naturalWidth || W;
        const ih = rawBg.naturalHeight || H;
        const scCover = Math.max(W / iw, H / ih);
        const dw = iw * scCover;
        const dh = ih * scCover;
        g.drawImage(rawBg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {
        g.fillStyle = '#111114';
        g.fillRect(0, 0, W, H);
      }
    } else {
      const bg = L.getBackgroundCanvas(scene.atmosphere === 'custom_image' ? 'minimal' : (scene.atmosphere || 'voxgrid'), W, H, renderScale);
      g.drawImage(bg, 0, 0, W, H);
    }

    // 2. Lớp Ảnh & Nhân vật cắt xé
    for (const im of (scene.images || [])) {
      if (im.hidden) continue;
      const startT = im.startTime ?? 0;
      if (animating && localT < startT) continue;

      const exitTf = animating ? L.computeExitTransform(im, localT, dur, W, H) : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1, dRot: 0 };
      if (!exitTf.visible) continue;

      const off = L.getProcessedImageCache(im);
      if (!off) {
        if (showEditHelpers && im.assetId && L.missingAssetIds && L.missingAssetIds.has(im.assetId)) {
          g.save();
          g.translate(im.x, im.y);
          const pw = Math.round(230 * (im.scale || 1));
          const ph = Math.round(126 * (im.scale || 1));
          g.fillStyle = 'rgba(239, 68, 68, 0.14)';
          g.strokeStyle = '#ef4444';
          g.lineWidth = 2;
          g.setLineDash([6, 4]);
          L.drawRoundRectPath(g, -pw / 2, -ph / 2, pw, ph, 10);
          g.fill();
          g.stroke();
          g.setLineDash([]);
          g.font = '700 13px "Be Vietnam Pro", sans-serif';
          g.fillStyle = '#fca5a5';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('Thiếu ảnh — Bấm Chọn lại ảnh', 0, 0);
          g.restore();
        }
        continue;
      }
      const lw = off._logicalW || off.width;
      const lh = off._logicalH || off.height;

      const enterP = animating ? L.clamp((localT - startT) / 0.55, 0, 1) : 1;
      const animType = im.anim || 'pop';
      let enterScaleX = 1, enterScaleY = 1, enterAlpha = 1;
      let enterX = 0, enterY = 0, enterRot = 0, enterSkewX = 0;
      let clipProgress = 1;

      if (animating && enterP < 1) {
        const eCubic = L.easeOutCubic(enterP);
        if (animType === 'pop') {
          const s = L.easeOutBack(enterP);
          enterScaleX = s; enterScaleY = s;
        } else if (animType === 'fade') {
          enterAlpha = enterP;
        } else if (animType === 'slide') {
          enterY = (1 - eCubic) * 80;
          enterAlpha = Math.min(1, enterP * 2);
        } else if (animType === 'slide_down') {
          enterY = -(1 - eCubic) * 80;
          enterAlpha = Math.min(1, enterP * 2);
        } else if (animType === 'slide_left') {
          enterX = (1 - eCubic) * 140;
          enterAlpha = Math.min(1, enterP * 2);
        } else if (animType === 'slide_right') {
          enterX = -(1 - eCubic) * 140;
          enterAlpha = Math.min(1, enterP * 2);
        } else if (animType === 'stamp') {
          const sp = L.easeOutCubic(Math.min(1, enterP * 1.45));
          const s = 2.15 - 1.15 * sp;
          const shake = enterP > 0.65 ? Math.sin((enterP - 0.65) * 45) * (1 - enterP) * 10 : 0;
          enterScaleX = s; enterScaleY = s;
          enterAlpha = Math.min(1, enterP * 3);
          enterX = shake;
        } else if (animType === 'spin_in') {
          const s = 0.1 + 0.9 * L.easeOutBack(enterP);
          enterScaleX = s; enterScaleY = s;
          enterRot = -(1 - eCubic) * Math.PI * 1.5;
          enterAlpha = Math.min(1, enterP * 2.2);
        } else if (animType === 'unroll') {
          clipProgress = eCubic;
          enterY = -(1 - eCubic) * 24;
        } else if (animType === 'smooth_wipe') {
          clipProgress = eCubic;
          enterSkewX = (1 - eCubic) * 0.28;
          enterScaleX = 0.92 + 0.08 * eCubic;
        } else if (animType === 'flip_in') {
          enterScaleX = Math.max(0.03, eCubic);
          enterSkewX = (1 - eCubic) * -0.18;
          enterAlpha = Math.min(1, enterP * 2.5);
        } else if (animType === 'drop_bounce') {
          let b;
          const t = enterP;
          if (t < 1 / 2.75) b = 7.5625 * t * t;
          else if (t < 2 / 2.75) { const t2 = t - 1.5 / 2.75; b = 7.5625 * t2 * t2 + 0.75; }
          else if (t < 2.5 / 2.75) { const t2 = t - 2.25 / 2.75; b = 7.5625 * t2 * t2 + 0.9375; }
          else { const t2 = t - 2.625 / 2.75; b = 7.5625 * t2 * t2 + 0.984375; }
          enterY = -(1 - b) * 180;
          enterAlpha = Math.min(1, enterP * 3);
        }
      }

      let motX = 0, motY = 0, motRot = 0;
      const mot = im.motion || { type: 'none', dx: 120, dy: 0 };
      if (animating && mot.type && mot.type !== 'none') {
        const mt = Math.max(0, localT - startT);
        const mProg = L.clamp(mt / Math.max(0.5, dur - startT), 0, 1);
        if (mot.type === 'stopmotion' || mot.type === 'move_stopmotion') {
          const step = Math.floor(mt * 5);
          motRot += (step % 2 === 0 ? 0.045 : -0.045);
          motY += (step % 2 === 0 ? -3 : 3);
        }
        if (mot.type === 'float') {
          motY += Math.sin(mt * 2.4) * 10;
          motRot += Math.sin(mt * 1.6) * 0.03;
        }
        if (mot.type === 'move' || mot.type === 'move_stopmotion') {
          const e = L.easeOutCubic(mProg);
          motX += (mot.dx || 0) * e;
          motY += (mot.dy || 0) * e;
        }
      }

      let bwBlend = 0, dimBlend = 0, showRedX = 0, midPop = 1;
      const midEff = im.midEffect || 'none';
      const midT = im.midTime ?? (dur * 0.5);
      if (animating && midEff !== 'none' && localT >= midT) {
        const mp = L.clamp((localT - midT) / 0.45, 0, 1);
        if (midEff === 'to_bw') bwBlend = mp;
        else if (midEff === 'dead_x') { bwBlend = mp; showRedX = mp; }
        else if (midEff === 'dim') dimBlend = mp * 0.55;
        else if (midEff === 'pop') midPop = 1 + Math.sin(mp * Math.PI) * 0.14;
      }

      const baseAlpha = ((im.opacity ?? 100) / 100) * enterAlpha * exitTf.alpha * (1 - dimBlend);
      const baseScale = (im.scale || 1) * exitTf.dScale * midPop;
      const totalScaleX = baseScale * enterScaleX;
      const totalScaleY = baseScale * enterScaleY;
      const totalRot = ((im.rot || 0) * Math.PI / 180) + enterRot + motRot + exitTf.dRot;

      g.save();
      g.translate(im.x + enterX + motX + exitTf.dx, im.y + enterY + motY + exitTf.dy);
      g.rotate(totalRot);
      if (enterSkewX !== 0) g.transform(1, 0, enterSkewX, 1, 0, 0);
      g.scale(totalScaleX, totalScaleY);
      g.globalAlpha = L.clamp(baseAlpha, 0, 1);

      if (clipProgress < 0.999) {
        g.beginPath();
        if (animType === 'unroll') {
          g.rect(-lw / 2, -lh / 2, lw, lh * clipProgress);
        } else {
          g.rect(-lw / 2, -lh / 2, lw * clipProgress, lh);
        }
        g.clip();
      }

      if (im.docScroll && im.docScroll.enabled) {
        const ds = im.docScroll;
        const innerW = Math.max(60, lw - 84);
        const innerH = Math.max(60, lh - 84);
        const viewH = L.clamp(Number(ds.viewH) || 340, 90, Math.max(90, innerH));
        const maxTravel = Math.max(0, innerH - viewH);
        const startPct = L.clamp(Number(ds.startY ?? 0), 0, 100) / 100;
        const endPct = L.clamp(Number(ds.endY ?? 100), 0, 100) / 100;
        const delay = Math.max(0, Number(ds.delay ?? 0.4));
        const endRef = (im.exitEffect && im.exitEffect !== 'none' && typeof im.exitTime === 'number') ? im.exitTime : dur;
        const scrollSpan = Math.max(0.4, endRef - startT - delay - 0.25);

        let curPct = L.clamp(Number(ds.previewPos ?? ds.startY ?? 0), 0, 100) / 100;
        if (animating) {
          const rawP = L.clamp((localT - startT - delay) / scrollSpan, 0, 1);
          const easeP = rawP < 0.5 ? 2 * rawP * rawP : 1 - Math.pow(-2 * rawP + 2, 2) / 2;
          curPct = startPct + (endPct - startPct) * easeP;
        }
        const scrollOffsetY = maxTravel * curPct;

        // Đổ bóng & khung cửa sổ tài liệu báo chí
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.48)';
        g.shadowBlur = 18;
        g.shadowOffsetY = 8;
        g.fillStyle = '#f8f5ec';
        L.drawRoundRectPath(g, -innerW / 2 - 6, -viewH / 2 - 6, innerW + 12, viewH + 12, 8);
        g.fill();
        g.restore();

        // Cắt cửa sổ & cuộn ảnh tài liệu theo trục Y
        g.save();
        L.drawRoundRectPath(g, -innerW / 2, -viewH / 2, innerW, viewH, 5);
        g.clip();
        g.drawImage(off, -lw / 2, -viewH / 2 - 42 - scrollOffsetY, lw, lh);

        // Vệt bút nhớ tự quét qua dòng quan trọng trên tài liệu
        if (ds.hlEnabled) {
          const hlAt = L.clamp(Number(ds.hlAt ?? 0.5), 0, 0.95);
          const hlDur = Math.max(0.2, Number(ds.hlDur ?? 0.7));
          const hlStartT = startT + delay + scrollSpan * hlAt;
          const hlP = animating ? L.easeOutCubic(L.clamp((localT - hlStartT) / hlDur, 0, 1)) : 1;
          if (hlP > 0.01) {
            const hlY = -viewH / 2 + (innerH * L.clamp(Number(ds.hlPos ?? 50), 2, 98) / 100) - scrollOffsetY;
            const hlH = L.clamp(Number(ds.hlHeight ?? 32), 10, 120);
            const padSide = innerW * 0.05;
            const hlW = (innerW - padSide * 2) * hlP;
            g.save();
            g.globalAlpha = L.clamp(baseAlpha * 0.46, 0, 1);
            g.fillStyle = ds.hlColor || '#facc15';
            g.fillRect(-innerW / 2 + padSide, hlY - hlH / 2, hlW, hlH);
            g.restore();
          }
        }

        // Đổ bóng mờ nhẹ ở mép trên & dưới tạo cảm giác trang giấy đang cuộn
        const fadeH = Math.min(26, viewH * 0.14);
        const topGrad = g.createLinearGradient(0, -viewH / 2, 0, -viewH / 2 + fadeH);
        topGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
        topGrad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = topGrad;
        g.fillRect(-innerW / 2, -viewH / 2, innerW, fadeH);
        const botGrad = g.createLinearGradient(0, viewH / 2 - fadeH, 0, viewH / 2);
        botGrad.addColorStop(0, 'rgba(0,0,0,0)');
        botGrad.addColorStop(1, 'rgba(0,0,0,0.24)');
        g.fillStyle = botGrad;
        g.fillRect(-innerW / 2, viewH / 2 - fadeH, innerW, fadeH);
        g.restore();

        // Viền mảnh sắc nét quanh khung cuộn
        g.strokeStyle = 'rgba(24, 24, 27, 0.28)';
        g.lineWidth = 1.5;
        L.drawRoundRectPath(g, -innerW / 2 - 6, -viewH / 2 - 6, innerW + 12, viewH + 12, 8);
        g.stroke();
      } else {
        g.drawImage(off, -lw / 2, -lh / 2, lw, lh);
      }

      if (bwBlend > 0.01 && !(im.filters && im.filters.bw)) {
        const bwOff = L.getProcessedImageCache({
          ...im,
          id: im.id + '~bw',
          filters: { ...(im.filters || {}), bw: true }
        });
        if (bwOff) {
          const prevA = g.globalAlpha;
          g.globalAlpha = prevA * bwBlend;
          g.drawImage(bwOff, -lw / 2, -lh / 2, lw, lh);
          g.globalAlpha = prevA;
        }
      }

      if (showRedX > 0.01) {
        const rx = (lw - 84) * 0.34;
        const ry = (lh - 84) * 0.34;
        g.save();
        g.strokeStyle = '#ef4444';
        g.lineWidth = 14;
        g.lineCap = 'round';
        g.globalAlpha = L.clamp(showRedX, 0, 1);
        g.beginPath();
        g.moveTo(-rx, -ry); g.lineTo(rx, ry);
        g.moveTo(rx, -ry); g.lineTo(-rx, ry);
        g.stroke();
        g.restore();
      }
      g.restore();

      if (showEditHelpers && state.selectedType === 'image' && state.selectedId === im.id && (mot.type === 'move' || mot.type === 'move_stopmotion')) {
        g.save();
        g.strokeStyle = 'rgba(245, 158, 11, 0.8)';
        g.lineWidth = 2;
        g.setLineDash([6, 4]);
        g.beginPath();
        g.moveTo(im.x, im.y);
        g.lineTo(im.x + (mot.dx || 0), im.y + (mot.dy || 0));
        g.stroke();
        g.fillStyle = '#f59e0b';
        g.beginPath();
        g.arc(im.x + (mot.dx || 0), im.y + (mot.dy || 0), 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }

    // 2.5. Bút nhớ dòng VOX (Highlighter Marker)
    for (const h of (scene.highlighters || [])) {
      if (h.hidden) continue;
      const startT = h.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(h, localT, dur, W, H) : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1, dRot: 0 };
      if (!exitTf.visible) continue;

      const drawDur = Math.max(0.1, Number(h.drawDuration) || 0.55);
      const drawP = animating ? L.easeOutCubic(L.clamp((localT - startT) / drawDur, 0, 1)) : 1;
      const hw = Math.max(40, h.w || 280);
      const hh = Math.max(16, h.h || 40);
      const curW = Math.max(2, hw * drawP);
      const opa = ((h.opacity ?? 62) / 100) * exitTf.alpha;

      g.save();
      g.translate(h.x + (exitTf.dx || 0), h.y + (exitTf.dy || 0));
      g.rotate(((h.rot || 0) * Math.PI) / 180 + (exitTf.dRot || 0));
      g.scale(exitTf.dScale || 1, exitTf.dScale || 1);
      g.globalAlpha = L.clamp(opa, 0, 1);

      const skew = Math.min(10, hh * 0.22);
      const x0 = -hw / 2;
      const x1 = x0 + curW;
      const y0 = -hh / 2;
      const y1 = hh / 2;

      g.fillStyle = h.color || '#facc15';
      g.beginPath();
      g.moveTo(x0 + skew, y0);
      g.lineTo(x1 + skew * 0.4, y0);
      g.lineTo(x1 - skew * 0.4, y1);
      g.lineTo(x0 - skew * 0.2, y1);
      g.closePath();
      g.fill();
      g.restore();
    }

    // 2.8. Bản đồ Vector Offline (nằm dưới Ghim, Lộ trình & Ripple để dễ đánh dấu địa điểm)
    if (L.drawVectorMaps) L.drawVectorMaps(g, scene, localT, animating, dur, W, H);

    // 3. Đường Chỉ Đỏ nối điểm (dùng cắt Bézier bậc 2 trực tiếp - siêu mượt, không tạo mảng điểm)
    const conns = scene.connections || [];
    if (conns.length) {
      const nodeMap = new Map((scene.nodes || []).map((n) => [n.id, n]));
      for (const conn of conns) {
        const nA = nodeMap.get(conn.from);
        const nB = nodeMap.get(conn.to);
        if (!nA || !nB || nA.hidden || nB.hidden) continue;

        const startT = conn.startTime ?? 0;
        if (animating && localT < startT) continue;
        const exitTf = animating ? L.computeExitTransform(conn, localT, dur, W, H) : { visible: true, alpha: 1 };
        if (!exitTf.visible) continue;

        const drawDur = Math.max(0.1, Number(conn.drawDuration) || 0.65);
        const drawP = animating ? L.easeOutCubic(L.clamp((localT - startT) / drawDur, 0, 1)) : 1;
        if (drawP <= 0.005) continue;

        const mx = (nA.x + nB.x) * 0.5;
        const my = (nA.y + nB.y) * 0.5 + (conn.sag ?? 28);

        // Cắt chính xác đường cong Bézier tại tỷ lệ drawP (de Casteljau)
        const q0x = nA.x + (mx - nA.x) * drawP;
        const q0y = nA.y + (my - nA.y) * drawP;
        const q1x = mx + (nB.x - mx) * drawP;
        const q1y = my + (nB.y - my) * drawP;
        const endX = q0x + (q1x - q0x) * drawP;
        const endY = q0y + (q1y - q0y) * drawP;

        g.save();
        g.globalAlpha = exitTf.alpha;
        g.lineCap = 'round';
        g.lineJoin = 'round';

        if (conn.style === 'dashed') g.setLineDash([14, 10]);
        else if (conn.style === 'dotted') g.setLineDash([4, 9]);
        else g.setLineDash([]);

        // Bóng đổ nhẹ 1 lượt
        g.strokeStyle = 'rgba(0,0,0,0.32)';
        g.lineWidth = (conn.width || 4) + 2;
        g.beginPath();
        g.moveTo(nA.x + 2, nA.y + 4);
        g.quadraticCurveTo(q0x + 2, q0y + 4, endX + 2, endY + 4);
        g.stroke();

        // Dây chỉ chính
        g.strokeStyle = conn.color || '#ef4444';
        g.lineWidth = conn.width || 4;
        g.beginPath();
        g.moveTo(nA.x, nA.y);
        g.quadraticCurveTo(q0x, q0y, endX, endY);
        g.stroke();

        if (conn.arrow) {
          const dx = endX - q0x;
          const dy = endY - q0y;
          const ang = (Math.abs(dx) + Math.abs(dy) > 0.01) ? Math.atan2(dy, dx) : Math.atan2(nB.y - nA.y, nB.x - nA.x);
          const aLen = 14 + (conn.width || 4);
          g.setLineDash([]);
          g.fillStyle = conn.color || '#ef4444';
          g.beginPath();
          g.moveTo(endX, endY);
          g.lineTo(endX - aLen * Math.cos(ang - 0.45), endY - aLen * Math.sin(ang - 0.45));
          g.lineTo(endX - aLen * Math.cos(ang + 0.45), endY - aLen * Math.sin(ang + 0.45));
          g.closePath();
          g.fill();
        }

        // Nhãn chữ ngắn nằm giữa dây chỉ đỏ (không dùng shadowBlur để giữ 60 FPS)
        if (conn.label && String(conn.label).trim() && drawP >= 0.42) {
          const lblP = animating ? L.easeOutCubic(L.clamp((drawP - 0.42) / 0.38, 0, 1)) : 1;
          const midX = 0.25 * nA.x + 0.5 * mx + 0.25 * nB.x;
          const midY = 0.25 * nA.y + 0.5 * my + 0.25 * nB.y;
          const txt = String(conn.label).trim();
          const fSize = L.clamp(Number(conn.labelSize) || 13, 10, 26);

          g.save();
          g.globalAlpha = L.clamp(exitTf.alpha * lblP, 0, 1);
          g.translate(midX, midY);
          const popS = animating ? (0.82 + 0.18 * lblP) : 1;
          g.scale(popS, popS);
          g.setLineDash([]);
          g.font = `800 ${fSize}px "Be Vietnam Pro", sans-serif`;
          const tw = g.measureText(txt).width;
          const bw = tw + 18;
          const bh = fSize + 12;

          g.fillStyle = 'rgba(0,0,0,0.35)';
          L.drawRoundRectPath(g, -bw / 2, -bh / 2 + 2.5, bw, bh, 999);
          g.fill();

          g.fillStyle = conn.labelBg === 'light' ? '#f8f5ec' : 'rgba(9, 9, 11, 0.92)';
          L.drawRoundRectPath(g, -bw / 2, -bh / 2, bw, bh, 999);
          g.fill();

          g.strokeStyle = conn.color || '#ef4444';
          g.lineWidth = 1.6;
          g.stroke();

          g.fillStyle = conn.labelBg === 'light' ? '#18181b' : '#ffffff';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(txt, 0, 0.5);
          g.restore();
        }
        g.restore();
      }
    }

    // 4. Điểm ghim
    for (const n of (scene.nodes || [])) {
      if (n.hidden) continue;
      const startT = n.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(n, localT, dur, W, H) : { visible: true, alpha: 1, dScale: 1 };
      if (!exitTf.visible) continue;

      const popS = animating ? L.easeOutBack(L.clamp((localT - startT) / 0.35, 0, 1)) : 1;
      g.save();
      g.translate(n.x, n.y);
      g.scale(popS * (exitTf.dScale || 1), popS * (exitTf.dScale || 1));
      g.globalAlpha = exitTf.alpha;

      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath();
      g.arc(2, 4, 11, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#dc2626';
      g.beginPath();
      g.arc(0, 0, 10, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.5;
      g.stroke();

      if (n.label) {
        g.font = '700 15px "Be Vietnam Pro", sans-serif';
        const tw = g.measureText(n.label).width;
        g.fillStyle = 'rgba(9,9,11,0.86)';
        L.drawRoundRectPath(g, -tw / 2 - 10, 16, tw + 20, 26, 6);
        g.fill();
        g.fillStyle = '#fafafa';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(n.label, 0, 29);
      }

      if (showEditHelpers && state.selectedType === 'node' && state.selectedId === n.id) {
        g.strokeStyle = n.locked ? '#a1a1aa' : '#f59e0b';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(0, 0, 16, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }

    // 5. Khoanh tròn bút dạ đỏ
    for (const c of (scene.circles || [])) {
      if (c.hidden) continue;
      const startT = c.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(c, localT, dur, W, H) : { visible: true, alpha: 1 };
      if (!exitTf.visible) continue;

      const drawDur = Math.max(0.1, Number(c.drawDuration) || 0.55);
      const drawP = animating ? L.easeOutCubic(L.clamp((localT - startT) / drawDur, 0, 1)) : 1;
      const style = c.style || 'hand';
      g.save();
      g.translate(c.x, c.y);
      g.globalAlpha = exitTf.alpha;
      g.strokeStyle = c.color || '#ef4444';
      g.lineWidth = c.width || 5;
      g.lineCap = 'round';
      if (style === 'dashed') g.setLineDash([14, 10]);
      else if (style === 'dotted') g.setLineDash([4, 9]);

      g.beginPath();
      const totalAngle = (style === 'hand' ? Math.PI * 2.18 : Math.PI * 2) * drawP;
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const a = -Math.PI / 2 + (totalAngle * i) / steps;
        const wobble = style === 'hand' ? Math.sin(a * 3) * 3.5 + Math.cos(a * 2) * 2.5 : 0;
        const rr = (c.r || 90) + wobble;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr * (style === 'hand' ? 0.92 : 1);
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
      g.restore();
    }
// 5.2. Lộ trình bản đồ & Mũi tên cong chú thích
    if (L.drawRoutes) L.drawRoutes(g, scene, localT, animating, dur, W, H, showEditHelpers);
    if (L.drawCallouts) L.drawCallouts(g, scene, localT, animating, dur, W, H, showEditHelpers);
    // 5.5. Sticker Con dấu (Stamp) & Cảm xúc (Emotion)
    for (const st of (scene.stickers || [])) {
      if (st.hidden) continue;
      const startT = st.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(st, localT, dur, W, H) : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1, dRot: 0 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.42, 0, 1) : 1;
      const animType = st.anim || 'stamp';
      let eScale = 1, eAlpha = 1, eX = 0, eY = 0;

      if (animating && enterP < 1) {
        if (animType === 'stamp') {
          const sp = L.easeOutCubic(Math.min(1, enterP * 1.55));
          eScale = 2.4 - 1.4 * sp;
          eAlpha = Math.min(1, enterP * 3.5);
          eX = enterP > 0.6 ? Math.sin((enterP - 0.6) * 55) * (1 - enterP) * 9 : 0;
        } else if (animType === 'pop') {
          eScale = L.easeOutBack(enterP);
        } else if (animType === 'fade') {
          eAlpha = enterP;
        } else if (animType === 'drop_bounce') {
          let b;
          const t = enterP;
          if (t < 1 / 2.75) b = 7.5625 * t * t;
          else if (t < 2 / 2.75) { const t2 = t - 1.5 / 2.75; b = 7.5625 * t2 * t2 + 0.75; }
          else if (t < 2.5 / 2.75) { const t2 = t - 2.25 / 2.75; b = 7.5625 * t2 * t2 + 0.9375; }
          else { const t2 = t - 2.625 / 2.75; b = 7.5625 * t2 * t2 + 0.984375; }
          eY = -(1 - b) * 140;
          eAlpha = Math.min(1, enterP * 3);
        }
      }

      const scale = (st.scale || 1) * eScale * (exitTf.dScale || 1);
      const rot = ((st.rot ?? (st.kind === 'stamp' ? -12 : 0)) * Math.PI / 180) + (exitTf.dRot || 0);
      const alpha = ((st.opacity ?? 100) / 100) * eAlpha * exitTf.alpha;

      g.save();
      g.translate(st.x + eX + (exitTf.dx || 0), st.y + eY + (exitTf.dy || 0));
      g.rotate(rot);
      g.scale(scale, scale);
      g.globalAlpha = L.clamp(alpha, 0, 1);

      let boxW = 120, boxH = 72;
      if (st.kind === 'stamp') {
        const label = String(st.text || 'FAIL').toUpperCase();
        const col = st.color || '#ef4444';
        g.font = '800 40px "Oswald", "Be Vietnam Pro", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const tw = Math.max(70, g.measureText(label).width);
        boxW = tw + 44;
        boxH = 66;

        g.fillStyle = 'rgba(9, 9, 11, 0.22)';
        L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 8);
        g.fill();

        g.strokeStyle = col;
        g.lineWidth = 6;
        L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 8);
        g.stroke();

        g.lineWidth = 2;
        L.drawRoundRectPath(g, -boxW / 2 + 6, -boxH / 2 + 6, boxW - 12, boxH - 12, 4);
        g.stroke();

        g.fillStyle = col;
        g.fillText(label, 0, 2);
      } else {
        const emoji = st.text || '🔥';
        const sz = 78;
        boxW = sz + 16;
        boxH = sz + 16;
        g.shadowColor = 'rgba(0,0,0,0.45)';
        g.shadowBlur = 10;
        g.shadowOffsetY = 4;
        g.font = `${sz}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(emoji, 0, 4);
        g.shadowColor = 'transparent';
        g.shadowBlur = 0;
        g.shadowOffsetY = 0;
      }

      L.subBoundsMap.set(st, { w: boxW * (st.scale || 1), h: boxH * (st.scale || 1) });
      g.restore();
    }

    // 5.55. Trích dẫn báo chí + Tô sáng nội tuyến ==từ khóa== (VOX Quotes)
    for (const q of (scene.quotes || [])) {
      if (q.hidden) continue;
      const startT = q.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(q, localT, dur, W, H) : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.4, 0, 1) : 1;
      const markP = (q.markAnim || 'wipe') === 'wipe'
        ? (animating ? L.easeOutCubic(L.clamp((localT - startT - 0.25) / 0.65, 0, 1)) : 1)
        : 1;

      const boxW = Math.max(220, Math.min(W - 40, q.boxWidth || 620));
      const fSize = Math.max(15, Number(q.fontSize) || 21);
      const fFam = (q.font && q.font !== 'auto') ? q.font : '"Playfair Display", "Be Vietnam Pro", serif';
      const padX = 24;
      const padY = 20;
      const innerW = boxW - padX * 2;
      const isDarkCard = q.style === 'dark';

      g.save();
      g.translate(q.x + (exitTf.dx || 0), q.y + (exitTf.dy || 0));
      const popS = animating ? (0.94 + 0.06 * L.easeOutCubic(enterP)) * (exitTf.dScale || 1) : (exitTf.dScale || 1);
      g.scale(popS, popS);
      g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);

      const hasTitle = !!(q.title && q.title.trim());
      const hasSource = !!(q.source && q.source.trim());
      const titleH = hasTitle ? 26 : 0;
      const sourceH = hasSource ? 24 : 0;

      g.font = `600 ${fSize}px ${fFam}`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      const layout = layoutMarkedParagraphs(g, q.body || '', innerW, fSize);
      const bodyH = Math.max(layout.lineHeight, layout.lines.length * layout.lineHeight);
      const boxH = padY * 2 + titleH + bodyH + sourceH;
      L.subBoundsMap.set(q, { w: boxW, h: boxH });

      // Nền thẻ trích dẫn
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.38)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 7;
      g.fillStyle = isDarkCard ? 'rgba(15, 15, 18, 0.94)' : '#f8f5ec';
      L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 10);
      g.fill();
      g.restore();

      // Thanh nhấn dọc bên trái kiểu VOX
      g.fillStyle = q.highlightColor || '#f59e0b';
      g.fillRect(-boxW / 2, -boxH / 2 + 10, 6, boxH - 20);

      let curY = -boxH / 2 + padY;
      const leftX = -boxW / 2 + padX;

      if (hasTitle) {
        g.font = '800 13px "Oswald", "Be Vietnam Pro", sans-serif';
        g.fillStyle = q.highlightColor || '#d97706';
        g.fillText(String(q.title).toUpperCase(), leftX, curY + 10);
        curY += titleH;
      }

      // Vẽ từng dòng chữ + vệt bút nhớ quét ngang cho phần ==từ khóa==
      for (const ln of layout.lines) {
        const lineMidY = curY + layout.lineHeight / 2;
        let runX = leftX;

        g.font = `600 ${fSize}px ${fFam}`;
        for (const r of ln.runs) {
          const rw = g.measureText(r.text).width;
          if (r.marked && markP > 0) {
            const hlW = Math.max(2, rw * markP);
            const hlH = fSize * 1.06;
            g.save();
            g.globalAlpha = L.clamp(enterP * exitTf.alpha * 0.52, 0, 1);
            g.fillStyle = q.highlightColor || '#facc15';
            g.fillRect(runX - 2, lineMidY - hlH / 2 + 1, hlW + 4, hlH);
            g.restore();
          }
          g.fillStyle = isDarkCard ? '#f4f4f5' : '#18181b';
          g.fillText(r.text, runX, lineMidY);
          runX += rw;
        }
        curY += layout.lineHeight;
      }

      if (hasSource) {
        g.font = '600 13px "Be Vietnam Pro", sans-serif';
        g.fillStyle = isDarkCard ? '#a1a1aa' : '#52525b';
        g.fillText(q.source, leftX, boxH / 2 - padY - 8);
      }

      g.restore();
    }

    // 5.58. Thẻ Bài đăng X/Twitter, Reddit & Hội thoại SMS (Social & Chat Cards)
    if (L.drawSocialCards) L.drawSocialCards(g, scene, localT, animating, dur, W, H);

    // 5.6. Biểu đồ cột tăng dần (Bar Charts)
    for (const ch of (scene.charts || [])) {
      if (ch.hidden) continue;
      const startT = ch.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(ch, localT, dur, W, H) : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1, dRot: 0 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.35, 0, 1) : 1;
      const cw = Math.max(180, ch.w || 480);
      const chH = Math.max(140, ch.h || 290);
      const items = Array.isArray(ch.items) && ch.items.length ? ch.items : [];
      const maxVal = Math.max(1, ...items.map((it) => Math.abs(Number(it.value) || 0)));
      const growDur = Math.max(0.2, Number(ch.growDuration) || 1.2);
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

      const padX = 28;
      const topPad = ch.title ? 46 : 26;
      const botPad = 42;
      const plotW = Math.max(60, cw - padX * 2);
      const plotH = Math.max(40, chH - topPad - botPad);
      const baseY = chH / 2 - botPad;

      if (ch.title) {
        g.font = '800 18px "Oswald", "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtCol;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(ch.title, -cw / 2 + padX, -chH / 2 + 24);
      }

      g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.12)' : 'rgba(255, 255, 255, 0.14)';
      g.lineWidth = 1;
      for (let k = 1; k <= 3; k++) {
        const gy = baseY - (plotH * k) / 3;
        g.beginPath();
        g.moveTo(-cw / 2 + padX, gy);
        g.lineTo(cw / 2 - padX, gy);
        g.stroke();
      }
      g.strokeStyle = isLight ? 'rgba(24, 24, 27, 0.4)' : 'rgba(255, 255, 255, 0.35)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-cw / 2 + padX, baseY);
      g.lineTo(cw / 2 - padX, baseY);
      g.stroke();

      const n = items.length;
      if (n > 0) {
        const slotW = plotW / n;
        const barW = Math.max(16, Math.min(72, slotW * 0.58));
        items.forEach((it, idx) => {
          const val = Math.max(0, Number(it.value) || 0);
          const barDelay = idx * 0.09;
          const barP = animating
            ? L.easeOutCubic(L.clamp((localT - startT - barDelay) / growDur, 0, 1))
            : 1;
          const bh = Math.max(2, (val / maxVal) * (plotH - 22) * barP);
          const bx = -cw / 2 + padX + slotW * idx + (slotW - barW) / 2;
          const by = baseY - bh;

          g.fillStyle = it.color || '#f59e0b';
          L.drawRoundRectPath(g, bx, by, barW, bh, 5);
          g.fill();

          if (ch.showValues !== false) {
            const dispVal = formatCounterNumber(val * barP, Number.isInteger(val) ? 0 : 1) + (ch.unit || '');
            g.font = '700 13px "Be Vietnam Pro", sans-serif';
            g.fillStyle = txtCol;
            g.textAlign = 'center';
            g.textBaseline = 'bottom';
            g.fillText(dispVal, bx + barW / 2, by - 5);
          }

          g.font = '700 13px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtCol;
          g.textAlign = 'center';
          g.textBaseline = 'top';
          g.fillText(String(it.label || ''), bx + barW / 2, baseY + 10);
        });
      }
      g.restore();
    }
// 5.65. Biểu đồ đường, Thanh Dòng thời gian & Biểu đồ tròn
    if (L.drawLineCharts) L.drawLineCharts(g, scene, localT, animating, dur, W, H);
    if (L.drawTimelineBars) L.drawTimelineBars(g, scene, localT, animating, dur, W, H);
    if (L.drawPieCharts) L.drawPieCharts(g, scene, localT, animating, dur, W, H);
    // 5.7. Số đếm tăng dần (Animated Counters)
    for (const cnt of (scene.counters || [])) {
      if (cnt.hidden) continue;
      const startT = cnt.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(cnt, localT, dur, W, H) : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1, dRot: 0 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.35, 0, 1) : 1;
      const cDur = Math.max(0.15, Number(cnt.countDuration) || 1.8);
      const countP = animating ? L.easeOutCubic(L.clamp((localT - startT) / cDur, 0, 1)) : 1;
      const sVal = Number(cnt.startVal) || 0;
      const eVal = Number(cnt.endVal) ?? 1000;
      const curVal = sVal + (eVal - sVal) * countP;
      const numStr = `${cnt.prefix || ''}${formatCounterNumber(curVal, cnt.decimals || 0)}${cnt.suffix || ''}`;
      const fSize = Math.max(22, Number(cnt.fontSize) || 64);
      const fFam = (cnt.font && cnt.font !== 'auto') ? cnt.font : '"Oswald", sans-serif';

      g.save();
      g.translate(cnt.x + (exitTf.dx || 0), cnt.y + (exitTf.dy || 0));
      const popS = animating ? L.easeOutBack(enterP) : 1;
      g.scale(popS * (exitTf.dScale || 1), popS * (exitTf.dScale || 1));
      g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);

      g.font = `800 ${fSize}px ${fFam}`;
      const numW = g.measureText(numStr).width;
      const hasLabel = !!(cnt.label && cnt.label.trim());
      let lblW = 0;
      if (hasLabel) {
        g.font = `700 ${Math.max(13, Math.round(fSize * 0.28))}px "Be Vietnam Pro", sans-serif`;
        lblW = g.measureText(cnt.label).width;
      }

      const padX = 26;
      const padY = 16;
      const lblH = hasLabel ? Math.max(20, Math.round(fSize * 0.36)) : 0;
      const boxW = Math.max(120, Math.max(numW, lblW) + padX * 2);
      const boxH = fSize * 1.12 + lblH + padY * 2;
      L.subBoundsMap.set(cnt, { w: boxW, h: boxH });

      const bgStyle = cnt.bgStyle || 'dark';
      if (bgStyle !== 'none') {
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.4)';
        g.shadowBlur = 14;
        g.shadowOffsetY = 6;
        if (bgStyle === 'light') g.fillStyle = 'rgba(248, 247, 243, 0.95)';
        else if (bgStyle === 'vox') g.fillStyle = '#f59e0b';
        else g.fillStyle = cnt.bgColor || 'rgba(9, 9, 11, 0.88)';
        L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 12);
        g.fill();
        g.restore();
      }

      const numY = hasLabel ? -lblH / 2 : 0;
      g.font = `800 ${fSize}px ${fFam}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = bgStyle === 'vox' ? '#09090b' : (cnt.color || '#f59e0b');
      if (bgStyle === 'none') {
        g.shadowColor = 'rgba(0,0,0,0.65)';
        g.shadowBlur = 8;
        g.shadowOffsetY = 3;
      }
      g.fillText(numStr, 0, numY);
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;

      if (hasLabel) {
        const lblSize = Math.max(13, Math.round(fSize * 0.28));
        g.font = `700 ${lblSize}px "Be Vietnam Pro", sans-serif`;
        g.fillStyle = bgStyle === 'vox' ? '#18181b' : (bgStyle === 'light' ? '#3f3f46' : '#e4e4e7');
        g.fillText(cnt.label, 0, boxH / 2 - padY - lblH * 0.35);
      }
      g.restore();
    }
    // 5.72. So sánh Trước / Sau (Before-After Wipe)
    if (L.drawComparisons) L.drawComparisons(g, scene, localT, animating, dur, W, H);
    // 5.75. Hiệu ứng động Face Detection & Sóng lan tỏa (Ripple)
    if (L.drawMotionFx) L.drawMotionFx(g, scene, localT, animating, dur, W, H);
    // 5.78. Khung che mờ / Kiểm duyệt (Blur & Pixelate)
    if (L.drawCensors) L.drawCensors(g, scene, localT, animating, dur, W, H);

    // 5.8. Đèn rọi tập trung (Spotlight Mask) — đi theo Camera Ken Burns
    if (L.drawSpotlights) L.drawSpotlights(g, scene, localT, animating, dur, W, H, showEditHelpers);
    g.restore(); // Kết thúc Camera Ken Burns

    // 6. Tiêu đề chính (Headline)
    const hl = scene.headline;
    if (hl && hl.text && hl.text.trim() && !hl.hidden) {
      const startT = hl.startTime ?? 0;
      const exitTf = animating ? L.computeExitTransform(hl, localT, dur, W, H) : { visible: true, alpha: 1, dy: 0, dScale: 1 };
      if ((!animating || localT >= startT) && exitTf.visible) {
        const p = animating ? L.clamp((localT - startT) / 0.45, 0, 1) : 1;
        let disp = hl.text;
        let hAlpha = exitTf.alpha;
        let hScale = exitTf.dScale || 1;
        let hY = exitTf.dy || 0;

        if (animating) {
          if (hl.anim === 'typewriter') {
            const count = Math.max(1, Math.floor(disp.length * L.clamp((localT - startT) / 0.9, 0, 1)));
            disp = disp.slice(0, count);
          } else if (hl.anim === 'fade') {
            hAlpha *= p;
          } else if (hl.anim === 'slide') {
            hY += (1 - L.easeOutCubic(p)) * -35;
            hAlpha *= p;
          } else if (hl.anim === 'pop') {
            hScale *= L.easeOutBack(p);
          }
        }

        const isLightBg = ['archive', 'voxgrid', 'editorial', 'dayatlas', 'dotcream'].includes(scene.atmosphere);
        const fFam = (hl.font && hl.font !== 'auto') ? hl.font : '"Oswald", sans-serif';
        const fSize = W >= 1000 ? 44 : 34;
        const hx = typeof hl.x === 'number' ? hl.x : Math.round(W / 2);
        const hy = typeof hl.y === 'number' ? hl.y : 62;

        g.save();
        g.globalAlpha = L.clamp(hAlpha, 0, 1);
        g.translate(hx, hy + hY);
        g.scale(hScale, hScale);
        g.font = `800 ${fSize}px ${fFam}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';

        const lines = L.getWrappedLines(g, disp, W - 90);
        const lh = fSize * 1.18;
        const maxLineW = Math.max(...lines.map((l) => g.measureText(l).width), 80);
        const boxW = Math.min(W - 48, maxLineW + 40);
        const boxH = lines.length * lh + 22;
        L.subBoundsMap.set(hl, { w: boxW, h: boxH });

        if (hl.style === 'vox-bar') {
          g.fillStyle = hl.highlightColor || '#f59e0b';
          g.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
          g.fillStyle = '#09090b';
        } else if (hl.style === 'dark-box') {
          g.fillStyle = 'rgba(9,9,11,0.88)';
          L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 8);
          g.fill();
          g.fillStyle = '#fafafa';
        } else {
          g.fillStyle = isLightBg ? '#18181b' : '#fafafa';
        }

        lines.forEach((ln, i) => {
          const ly = -((lines.length - 1) * lh) / 2 + i * lh;
          g.fillText(ln, 0, ly);
        });
        g.restore();
      }
    }

    // 7. Phụ đề (Subtitles)
    for (const s of (scene.subtitles || [])) {
      if (!s.text || !s.text.trim() || s.hidden) continue;
      const startT = s.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating ? L.computeExitTransform(s, localT, dur, W, H) : { visible: true, alpha: 1, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const p = animating ? L.clamp((localT - startT) / 0.4, 0, 1) : 1;
      let disp = s.text;
      let sAlpha = exitTf.alpha;
      let sScale = exitTf.dScale || 1;
      let syOff = exitTf.dy || 0;

      if (animating) {
        if (s.anim === 'typewriter') {
          const count = Math.max(1, Math.floor(disp.length * L.clamp((localT - startT) / 1.1, 0, 1)));
          disp = disp.slice(0, count);
        } else if (s.anim === 'fade') {
          sAlpha *= p;
        } else if (s.anim === 'slide') {
          syOff += (1 - L.easeOutCubic(p)) * 28;
          sAlpha *= p;
        } else if (s.anim === 'pop') {
          sScale *= L.easeOutBack(p);
        }
      }

      const fSize = s.fontSize || 22;
      const fFam = (s.font && s.font !== 'auto') ? s.font : '"Be Vietnam Pro", sans-serif';
      const align = s.align || 'center';
      const vAlign = s.vAlign || 'middle';
      const padX = 18;
      const padY = 14;

      g.save();
      g.globalAlpha = L.clamp(sAlpha, 0, 1);
      g.translate(s.x, s.y + syOff);
      g.scale(sScale, sScale);
      g.font = `600 ${fSize}px ${fFam}`;
      g.textAlign = align;
      g.textBaseline = 'middle';

      const maxAllowedW = W - 40;
      const hasFixedW = typeof s.boxWidth === 'number' && s.boxWidth > 0;
      const wrapLimit = hasFixedW
        ? Math.max(60, Math.min(maxAllowedW, s.boxWidth) - padX * 2)
        : Math.min(W - 80, 760) - padX * 2;
      const lines = L.getWrappedLines(g, disp, wrapLimit);
      const lh = fSize * 1.32;
      const measuredW = Math.max(...lines.map((l) => g.measureText(l).width), 40);
      const boxW = hasFixedW
        ? Math.min(maxAllowedW, s.boxWidth)
        : Math.min(maxAllowedW, measuredW + padX * 2);
      const textBlockH = lines.length * lh;
      const boxH = Math.max(s.minHeight || 0, textBlockH + padY * 2);
      L.subBoundsMap.set(s, { w: boxW, h: boxH });

      const bgStyle = s.bgStyle || 'dark';
      const bgColor = s.bgColor || '#09090b';
      const textColor = s.textColor || '#fafafa';
      const bgOpacity = bgStyle === 'none' ? 0 : (typeof s.bgOpacity === 'number' ? s.bgOpacity : 84);

      if (bgOpacity > 0) {
        g.save();
        g.globalAlpha = L.clamp(sAlpha * (bgOpacity / 100), 0, 1);
        g.fillStyle = bgColor;
        L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 10);
        g.fill();
        g.restore();
      }
      if (bgStyle === 'outline' || bgStyle === 'light') {
        g.save();
        g.globalAlpha = L.clamp(sAlpha, 0, 1);
        g.strokeStyle = bgStyle === 'outline' ? textColor : 'rgba(24, 24, 27, 0.22)';
        g.lineWidth = bgStyle === 'outline' ? 2.5 : 1.5;
        L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 10);
        g.stroke();
        g.restore();
      }

      const textX = align === 'left' ? (-boxW / 2 + padX) : align === 'right' ? (boxW / 2 - padX) : 0;
      let startY = -textBlockH / 2;
      if (vAlign === 'top') startY = -boxH / 2 + padY;
      else if (vAlign === 'bottom') startY = boxH / 2 - padY - textBlockH;

      if (s.anim === 'karaoke') {
        const lineWords = lines.map((ln) => ln.split(/\s+/).filter(Boolean));
        const allWords = lineWords.flat();
        const totalWords = allWords.length;
        const endT = (s.exitEffect && s.exitEffect !== 'none' && typeof s.exitTime === 'number') ? s.exitTime : dur;
        const span = Math.max(0.35, endT - startT);
        const kStyle = s.karaokeStyle || 'pill';
        const kSpeed = L.clamp(Number(s.karaokeSpeed) || 1.0, 0.4, 2.5);
        const kScale = L.clamp((Number(s.karaokeScale) || 112) / 100, 1.0, 1.5);
        const kProg = animating ? L.clamp(((localT - startT) / span) * kSpeed, 0, 0.9999) : 0.45;
        const activeIdx = totalWords > 0 ? Math.min(totalWords - 1, Math.floor(kProg * totalWords)) : -1;
        const wordFrac = totalWords > 0 ? Math.max(0, kProg * totalWords - activeIdx) : 1;
        const karCol = s.karaokeColor || '#f59e0b';

        // Tự chọn chữ đen/trắng tương phản với màu nhấn Karaoke
        const hex = karCol.replace('#', '');
        const kr = parseInt(hex.slice(0, 2), 16);
        const kg = parseInt(hex.slice(2, 4), 16);
        const kb = parseInt(hex.slice(4, 6), 16);
        const lum = ((Number.isNaN(kr) ? 245 : kr) * 0.299) + ((Number.isNaN(kg) ? 158 : kg) * 0.587) + ((Number.isNaN(kb) ? 11 : kb) * 0.114);
        const activeTxtCol = lum > 145 ? '#09090b' : '#ffffff';

        if (kStyle === 'word_by_word') {
          // Kiểu chạy từng từ 1: chỉ hiện duy nhất từ đang đọc, bật nảy ở giữa khung
          const word = allWords[activeIdx] || '';
          if (word) {
            const pop = animating ? L.easeOutBack(L.clamp(wordFrac / 0.28, 0, 1)) : 1;
            const scWord = kScale * (0.86 + 0.14 * pop);
            g.save();
            g.translate(0, 0);
            g.scale(scWord, scWord);
            g.font = `800 ${Math.round(fSize * 1.18)}px ${fFam}`;
            const ww = g.measureText(word).width;
            const pillW = ww + 24;
            const pillH = fSize * 1.48;
            g.fillStyle = karCol;
            L.drawRoundRectPath(g, -pillW / 2, -pillH / 2, pillW, pillH, 10);
            g.fill();
            g.fillStyle = activeTxtCol;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(word, 0, 1);
            g.restore();
          }
        } else {
          const spaceW = g.measureText(' ').width;
          let wordCursor = 0;

          lineWords.forEach((words, i) => {
            const ly = startY + lh * (i + 0.5);
            if (!words.length) return;
            const widths = words.map((w) => g.measureText(w).width);
            const lineW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, words.length - 1);
            let wx = align === 'left'
              ? (-boxW / 2 + padX)
              : align === 'right'
                ? (boxW / 2 - padX - lineW)
                : (-lineW / 2);

            words.forEach((word, wi) => {
              const ww = widths[wi];
              const isActive = wordCursor === activeIdx;
              const isUpcoming = wordCursor > activeIdx;

              // Kiểu hiện dồn từng từ: ẩn các từ chưa đọc tới
              if (kStyle === 'cumulative' && animating && isUpcoming) {
                wx += ww + spaceW;
                wordCursor++;
                return;
              }

              g.save();
              if (isActive) {
                const cx = wx + ww / 2;
                const pop = animating ? L.easeOutBack(L.clamp(wordFrac / 0.3, 0, 1)) : 1;
                const scWord = 1 + (kScale - 1) * pop;
                g.translate(cx, ly - (kStyle === 'color_wave' ? 2 : 0));
                g.scale(scWord, scWord);

                if (kStyle === 'pill') {
                  const pillW = ww + 12;
                  const pillH = fSize * 1.18;
                  g.fillStyle = karCol;
                  L.drawRoundRectPath(g, -pillW / 2, -pillH / 2, pillW, pillH, 6);
                  g.fill();
                  g.fillStyle = activeTxtCol;
                } else {
                  g.fillStyle = karCol;
                  if (bgOpacity < 25) {
                    g.shadowColor = 'rgba(0, 0, 0, 0.8)';
                    g.shadowBlur = 7;
                    g.shadowOffsetY = 2;
                  }
                }
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText(word, 0, 0.5);
              } else {
                let wordAlpha = sAlpha;
                if (kStyle === 'reveal') {
                  wordAlpha = isUpcoming ? sAlpha * 0.28 : sAlpha;
                } else if (kStyle === 'pill') {
                  wordAlpha = (animating && isUpcoming) ? sAlpha * 0.55 : sAlpha;
                }
                g.globalAlpha = L.clamp(wordAlpha, 0, 1);
                g.fillStyle = textColor;
                if (bgOpacity < 25) {
                  g.shadowColor = 'rgba(0, 0, 0, 0.78)';
                  g.shadowBlur = 6;
                  g.shadowOffsetX = 1;
                  g.shadowOffsetY = 2;
                }
                g.textAlign = 'left';
                g.textBaseline = 'middle';
                g.fillText(word, wx, ly);
              }
              g.restore();

              wx += ww + spaceW;
              wordCursor++;
            });
          });
        }
      } else {
        g.fillStyle = textColor;
        if (bgOpacity < 25) {
          g.shadowColor = 'rgba(0, 0, 0, 0.78)';
          g.shadowBlur = 6;
          g.shadowOffsetX = 1;
          g.shadowOffsetY = 2;
        }
        lines.forEach((ln, i) => {
          const ly = startY + lh * (i + 0.5);
          g.fillText(ln, textX, ly);
        });
      }
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;
      g.shadowOffsetX = 0;
      g.shadowOffsetY = 0;
      g.restore();
    }
    // 7.5. Thẻ giới thiệu nhân vật (Lower Third)
    if (L.drawLowerThirds) L.drawLowerThirds(g, scene, localT, animating, dur, W, H);
    // 8. Lớp vân giấy / hạt phim toàn khung (6 FPS)
    if (L.drawGlobalGrain) L.drawGlobalGrain(g, W, H, localT, animating);
// 9. Logo / Watermark nhận diện kênh (Brand Kit)
    if (L.drawBrandWatermark) L.drawBrandWatermark(g, W, H);
    if ((showEditHelpers || state.pickingKeyframeId) && scene.camera === 'keyframes' && L.drawCameraKeyframePath) {
    L.drawCameraKeyframePath(g, scene, W, H);
  }
  if (showEditHelpers) {
    drawSelectionOverlay(g, W, H, scene, animating);
    drawSafeZone916Overlay(g, W, H);
  }

    g.restore();
  }

  // Ghép 2 khung cảnh theo hiệu ứng chuyển cảnh VOX
  function compositeTransition(g, type, p, cA, cB, W, H) {
    const e = easeInOutCubic(p);
    g.clearRect(0, 0, W, H);

    if (type === 'crossfade') {
      g.drawImage(cA, 0, 0, W, H);
      g.save();
      g.globalAlpha = e;
      g.drawImage(cB, 0, 0, W, H);
      g.restore();
    } else if (type === 'whip_left') {
      const dx = -W * e;
      g.drawImage(cA, dx, 0, W, H);
      g.drawImage(cB, dx + W, 0, W, H);
    } else if (type === 'whip_right') {
      const dx = W * e;
      g.drawImage(cA, dx, 0, W, H);
      g.drawImage(cB, dx - W, 0, W, H);
    } else if (type === 'paper_wipe') {
      g.drawImage(cA, 0, 0, W, H);
      const edgeX = (W + 30) - (W + 60) * e;
      const step = 28;
      g.save();
      g.beginPath();
      g.moveTo(W + 30, -20);
      g.lineTo(W + 30, H + 20);
      for (let y = H + 20; y >= -20; y -= step) {
        const jag = (L.seededRand(y * 0.37 + 11) - 0.5) * 26;
        g.lineTo(edgeX + jag, y);
      }
      g.closePath();
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.45)';
      g.shadowBlur = 18;
      g.shadowOffsetX = -6;
      g.strokeStyle = '#f7f4ec';
      g.lineWidth = 14;
      g.stroke();
      g.restore();
      g.clip();
      g.drawImage(cB, 0, 0, W, H);
      g.restore();
    } else if (type === 'zoom_through') {
      g.save();
      const sA = 1 + e * 0.28;
      g.globalAlpha = 1 - e;
      g.translate(W / 2, H / 2);
      g.scale(sA, sA);
      g.drawImage(cA, -W / 2, -H / 2, W, H);
      g.restore();

      g.save();
      const sB = 0.82 + e * 0.18;
      g.globalAlpha = e;
      g.translate(W / 2, H / 2);
      g.scale(sB, sB);
      g.drawImage(cB, -W / 2, -H / 2, W, H);
      g.restore();
    } else {
      g.drawImage(cB, 0, 0, W, H);
    }
  }

  L.requestRender = () => {
    if (renderScheduled || L.state.isExporting) return;
    renderScheduled = true;
    requestAnimationFrame(() => {
      renderScheduled = false;
      L.renderFrame(1);
    });
  };

  L.renderFrame = (renderScale = 1, opts = {}) => {
    if (!stageCanvas || !ctx) return;
    const state = L.state;
    const W = state.width;
    const H = state.height;
    const targetW = Math.round(W * renderScale);
    const targetH = Math.round(H * renderScale);
    if (stageCanvas.width !== targetW || stageCanvas.height !== targetH) {
      stageCanvas.width = targetW;
      stageCanvas.height = targetH;
    }

    const animating = opts.staticPng
      ? state.scrubPreview
      : (state.isPlaying || state.isExporting || state.scrubPreview);

    let scene, sceneIdx, localT;
    if (animating) {
      const info = L.getSceneAtTime(state.currentTime);
      scene = info.scene;
      sceneIdx = info.idx;
      localT = info.localT;
    } else {
      scene = L.getActiveScene();
      sceneIdx = state.activeSceneIdx;
      localT = Math.min(scene.duration * 0.85, Math.max(0, scene.duration - 0.1));
    }

    const transType = scene.transition || 'none';
    const transDur = L.clamp(Number(scene.transitionDur) || 0.55, 0.2, Math.min(1.5, (Number(scene.duration) || 5) * 0.45));
    const inTransition = animating && !state.playSingleScene && sceneIdx > 0 && transType !== 'none' && localT < transDur;

    if (inTransition) {
      const prevScene = state.scenes[sceneIdx - 1];
      transCanvasA = ensureTransitionCanvas(transCanvasA, targetW, targetH);
      transCanvasB = ensureTransitionCanvas(transCanvasB, targetW, targetH);

      const gA = transCanvasA.getContext('2d');
      const gB = transCanvasB.getContext('2d');
      drawSceneContent(gA, prevScene, Number(prevScene.duration) || 5, true, renderScale, false);
      drawSceneContent(gB, scene, localT, true, renderScale, false);

      ctx.save();
      ctx.scale(renderScale, renderScale);
      compositeTransition(ctx, transType, L.clamp(localT / transDur, 0, 1), transCanvasA, transCanvasB, W, H);
      if (L.drawChapterProgressBar) {
        L.drawChapterProgressBar(ctx, W, H, state.currentTime);
      }
      ctx.restore();
      return;
    }

    const showEditHelpers = !animating && !state.isExporting;
    drawSceneContent(ctx, scene, localT, animating, renderScale, showEditHelpers);
    if (L.drawChapterProgressBar) {
      const globalT = animating
        ? state.currentTime
        : (L.getSceneStartTime ? L.getSceneStartTime(sceneIdx) : 0) + localT;
      ctx.save();
      ctx.scale(renderScale, renderScale);
      L.drawChapterProgressBar(ctx, W, H, globalT);
      ctx.restore();
    }
  };
})();