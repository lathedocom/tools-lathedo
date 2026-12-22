(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let cutoutModal, cutoutCanvas, cctx;
  let workCanvas = null;
  let workCtx = null;
  let previewRaf = null;

  const cutState = {
    img: null,
    replaceImgId: null,
    name: 'Nhân vật cắt xé',
    mode: 'lasso', // 'lasso' | 'wand'
    tolerance: 36,
    points: [],
    drawing: false,
    wandHistory: [], // Lưu tối đa 8 bước alpha để Hoàn tác nhanh
    wandUsed: false,
    border: 14,
    jag: 6,
    color: '#f7f4ec'
  };

  function syncCutModeUI() {
    const btnLasso = document.getElementById('btnCutModeLasso');
    const btnWand = document.getElementById('btnCutModeWand');
    const tolBox = document.getElementById('boxCutWandTol');
    const hint = document.getElementById('lblCutHint');
    const btnUndo = document.getElementById('btnCutUndo');
    const isWand = cutState.mode === 'wand';

    if (btnLasso) btnLasso.classList.toggle('active', !isWand);
    if (btnWand) btnWand.classList.toggle('active', isWand);
    if (tolBox) tolBox.classList.toggle('hidden', !isWand);
    if (hint) {
      hint.textContent = isWand
        ? 'Chạm vào vùng nền đồng màu để tẩy trong suốt 1 chạm (chỉnh Độ nhạy màu nếu cần)'
        : 'Khoanh 1 vòng kín quanh đối tượng muốn giữ lại (có thể kết hợp thêm Đũa thần)';
    }
    if (cutoutCanvas) cutoutCanvas.style.cursor = isWand ? 'pointer' : 'crosshair';
    if (btnUndo) btnUndo.disabled = cutState.wandHistory.length === 0;
  }

  function resetWorkCanvas() {
    if (!cutState.img) return;
    const maxWork = 1024;
    const r = Math.min(maxWork / cutState.img.naturalWidth, maxWork / cutState.img.naturalHeight, 1);
    const w = Math.max(1, Math.round(cutState.img.naturalWidth * r));
    const h = Math.max(1, Math.round(cutState.img.naturalHeight * r));
    if (!workCanvas) workCanvas = document.createElement('canvas');
    workCanvas.width = w;
    workCanvas.height = h;
    workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    workCtx.imageSmoothingEnabled = true;
    workCtx.imageSmoothingQuality = 'high';
    workCtx.clearRect(0, 0, w, h);
    workCtx.drawImage(cutState.img, 0, 0, w, h);
    cutState.wandHistory = [];
    cutState.wandUsed = false;
  }

  function drawCutoutPreview() {
    if (!cutState.img || !cctx) return;
    cctx.clearRect(0, 0, cutoutCanvas.width, cutoutCanvas.height);
    if (workCanvas) {
      cctx.drawImage(workCanvas, 0, 0, cutoutCanvas.width, cutoutCanvas.height);
    } else {
      cctx.drawImage(cutState.img, 0, 0, cutoutCanvas.width, cutoutCanvas.height);
    }
    if (cutState.points.length > 1) {
      cctx.save();
      cctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
      cctx.strokeStyle = '#f59e0b';
      cctx.lineWidth = 3;
      cctx.setLineDash([6, 4]);
      cctx.beginPath();
      cutState.points.forEach((p, i) => (i === 0 ? cctx.moveTo(p.x, p.y) : cctx.lineTo(p.x, p.y)));
      if (!cutState.drawing) cctx.closePath();
      cctx.fill();
      cctx.stroke();
      cctx.restore();
    }
  }

  function scheduleCutoutPreview() {
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(() => {
      previewRaf = null;
      drawCutoutPreview();
    });
  }

  function getCutPt(e) {
    const rect = cutoutCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * cutoutCanvas.width,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * cutoutCanvas.height
    };
  }

  // Thuật toán BFS Flood-Fill xóa nền đồng màu trên TypedArray (tốc độ cao, không tràn stack)
  function applyMagicWandAt(previewX, previewY) {
    if (!workCanvas || !workCtx) return;
    const w = workCanvas.width;
    const h = workCanvas.height;
    const sx = L.clamp(Math.floor((previewX / Math.max(1, cutoutCanvas.width)) * w), 0, w - 1);
    const sy = L.clamp(Math.floor((previewY / Math.max(1, cutoutCanvas.height)) * h), 0, h - 1);

    const imgData = workCtx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const startIdx = (sy * w + sx) * 4;
    if (d[startIdx + 3] < 10) return; // Đã trong suốt sẵn

    // Lưu lịch sử kênh Alpha để Hoàn tác
    const prevAlpha = new Uint8Array(w * h);
    for (let i = 0, p = 3; i < prevAlpha.length; i++, p += 4) prevAlpha[i] = d[p];
    cutState.wandHistory.push(prevAlpha);
    if (cutState.wandHistory.length > 8) cutState.wandHistory.shift();

    const tr = d[startIdx];
    const tg = d[startIdx + 1];
    const tb = d[startIdx + 2];
    const tolSq = cutState.tolerance * cutState.tolerance * 3;
    const softTolSq = (cutState.tolerance + 14) * (cutState.tolerance + 14) * 3;

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;
    const startPos = sy * w + sx;
    queue[tail++] = startPos;
    visited[startPos] = 1;

    while (head < tail) {
      const pos = queue[head++];
      const pi = pos * 4;
      const dr = d[pi] - tr;
      const dg = d[pi + 1] - tg;
      const db = d[pi + 2] - tb;
      const distSq = dr * dr + dg * dg + db * db;

      if (distSq <= tolSq) {
        d[pi + 3] = 0;
        const x = pos % w;
        const y = (pos - x) / w;
        if (x > 0 && !visited[pos - 1]) { visited[pos - 1] = 1; queue[tail++] = pos - 1; }
        if (x < w - 1 && !visited[pos + 1]) { visited[pos + 1] = 1; queue[tail++] = pos + 1; }
        if (y > 0 && !visited[pos - w]) { visited[pos - w] = 1; queue[tail++] = pos - w; }
        if (y < h - 1 && !visited[pos + w]) { visited[pos + w] = 1; queue[tail++] = pos + w; }
      } else if (distSq < softTolSq) {
        // Làm mượt nhẹ viền chuyển tiếp chống răng cưa
        const ratio = (distSq - tolSq) / Math.max(1, softTolSq - tolSq);
        d[pi + 3] = Math.round(d[pi + 3] * ratio);
      }
    }

    workCtx.putImageData(imgData, 0, 0);
    cutState.wandUsed = true;
    syncCutModeUI();
    drawCutoutPreview();
  }

  function undoMagicWand() {
    if (!workCanvas || !workCtx || !cutState.wandHistory.length) return;
    const prevAlpha = cutState.wandHistory.pop();
    const imgData = workCtx.getImageData(0, 0, workCanvas.width, workCanvas.height);
    const d = imgData.data;
    for (let i = 0, p = 3; i < prevAlpha.length; i++, p += 4) d[p] = prevAlpha[i];
    workCtx.putImageData(imgData, 0, 0);
    if (!cutState.wandHistory.length) cutState.wandUsed = false;
    syncCutModeUI();
    drawCutoutPreview();
  }

  L.openCutoutStudio = (src, replaceImgId = null, name = 'Nhân vật cắt xé') => {
    const img = new Image();
    img.onload = () => {
      cutState.img = img;
      cutState.replaceImgId = replaceImgId;
      cutState.name = name;
      cutState.points = [];
      const maxW = 760, maxH = 440;
      const r = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
      cutoutCanvas.width = Math.max(1, Math.round(img.naturalWidth * r));
      cutoutCanvas.height = Math.max(1, Math.round(img.naturalHeight * r));

      resetWorkCanvas();
      syncCutModeUI();
      cutoutModal.classList.remove('hidden');
      drawCutoutPreview();
    };
    img.src = src;
  };

  L.initCutout = () => {
    cutoutModal = document.getElementById('cutoutModal');
    cutoutCanvas = document.getElementById('cutoutCanvas');
    if (!cutoutCanvas) return;
    cctx = cutoutCanvas.getContext('2d');

    const btnLasso = document.getElementById('btnCutModeLasso');
    const btnWand = document.getElementById('btnCutModeWand');
    const rngTol = document.getElementById('rngCutTol');
    const btnUndo = document.getElementById('btnCutUndo');

    if (btnLasso) btnLasso.onclick = () => { cutState.mode = 'lasso'; syncCutModeUI(); };
    if (btnWand) btnWand.onclick = () => { cutState.mode = 'wand'; syncCutModeUI(); };
    if (rngTol) {
      rngTol.oninput = (e) => {
        cutState.tolerance = parseInt(e.target.value, 10) || 36;
        const lbl = document.getElementById('valCutTol');
        if (lbl) lbl.textContent = String(cutState.tolerance);
      };
    }
    if (btnUndo) btnUndo.onclick = undoMagicWand;

    cutoutCanvas.addEventListener('pointerdown', (e) => {
      const p = getCutPt(e);
      if (cutState.mode === 'wand') {
        applyMagicWandAt(p.x, p.y);
        return;
      }
      cutoutCanvas.setPointerCapture(e.pointerId);
      cutState.drawing = true;
      cutState.points = [p];
      scheduleCutoutPreview();
    });
    cutoutCanvas.addEventListener('pointermove', (e) => {
      if (cutState.mode !== 'lasso' || !cutState.drawing) return;
      const p = getCutPt(e);
      const last = cutState.points[cutState.points.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 6) {
        cutState.points.push(p);
        scheduleCutoutPreview();
      }
    });
    const endCutDraw = () => {
      if (!cutState.drawing) return;
      cutState.drawing = false;
      scheduleCutoutPreview();
    };
    cutoutCanvas.addEventListener('pointerup', endCutDraw);
    cutoutCanvas.addEventListener('pointercancel', endCutDraw);

    document.getElementById('rngCutBorder').oninput = (e) => {
      cutState.border = parseInt(e.target.value, 10);
      document.getElementById('valCutBorder').textContent = cutState.border + 'px';
    };
    document.getElementById('rngCutJag').oninput = (e) => {
      cutState.jag = parseInt(e.target.value, 10);
      document.getElementById('valCutJag').textContent = cutState.jag;
    };
    document.querySelectorAll('.cut-color').forEach((b) => {
      b.onclick = () => {
        cutState.color = b.dataset.cc;
        document.querySelectorAll('.cut-color').forEach((x) => x.classList.remove('border-2', 'border-amber-400'));
        b.classList.add('border-2', 'border-amber-400');
      };
    });
    document.getElementById('btnCutClear').onclick = () => {
      cutState.points = [];
      resetWorkCanvas();
      syncCutModeUI();
      drawCutoutPreview();
    };
    document.getElementById('btnCloseCutout').onclick = () => cutoutModal.classList.add('hidden');

    document.getElementById('btnCutApply').onclick = async () => {
      const hasLasso = cutState.points.length >= 6;
      if (!cutState.img || (!hasLasso && !cutState.wandUsed)) {
        L.showToast('Hãy khoanh 1 vòng kín hoặc dùng Đũa thần chạm xóa nền trước');
        return;
      }

      let pngUrl = null;

      if (cutState.wandUsed && workCanvas && workCtx) {
        // Kết hợp kết quả Đũa thần (và cắt thêm theo vòng Lasso nếu có)
        const w = workCanvas.width;
        const h = workCanvas.height;
        const stage = document.createElement('canvas');
        stage.width = w; stage.height = h;
        const sg = stage.getContext('2d', { willReadFrequently: true });

        if (hasLasso) {
          const sx = w / cutoutCanvas.width;
          const sy = h / cutoutCanvas.height;
          sg.beginPath();
          cutState.points.forEach((p, i) => (i === 0 ? sg.moveTo(p.x * sx, p.y * sy) : sg.lineTo(p.x * sx, p.y * sy)));
          sg.closePath();
          sg.clip();
        }
        sg.drawImage(workCanvas, 0, 0);

        // Tự động tìm khung bao vùng pixel còn lại
        const px = sg.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (px[(y * w + x) * 4 + 3] > 16) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < minX || maxY < minY) {
          stage.width = 0; stage.height = 0;
          L.showToast('Toàn bộ ảnh đã bị xóa trắng, hãy bấm Hoàn tác');
          return;
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;
        const borderPx = Math.round(cutState.border * (w / Math.max(1, cutoutCanvas.width)));
        const jagPx = Math.round(cutState.jag * (w / Math.max(1, cutoutCanvas.width)));
        const pad = Math.ceil(borderPx + jagPx + 10);

        const out = document.createElement('canvas');
        out.width = cropW + pad * 2;
        out.height = cropH + pad * 2;
        const og = out.getContext('2d');

        // Tạo viền xé giấy ôm theo dáng đối tượng nếu viền > 0
        if (borderPx > 0) {
          const sil = document.createElement('canvas');
          sil.width = cropW; sil.height = cropH;
          const silG = sil.getContext('2d');
          silG.drawImage(stage, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
          silG.globalCompositeOperation = 'source-in';
          silG.fillStyle = cutState.color;
          silG.fillRect(0, 0, cropW, cropH);

          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            og.drawImage(sil, pad + Math.cos(ang) * borderPx * 0.5, pad + Math.sin(ang) * borderPx * 0.5);
          }
          for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * Math.PI * 2;
            const r = borderPx + (L.seededRand(i * 23 + 7) - 0.5) * jagPx * 1.4;
            og.drawImage(sil, pad + Math.cos(ang) * r, pad + Math.sin(ang) * r);
          }
          sil.width = 0; sil.height = 0;
        }

        og.drawImage(stage, minX, minY, cropW, cropH, pad, pad, cropW, cropH);
        pngUrl = out.toDataURL('image/png');
        out.width = 0; out.height = 0;
        stage.width = 0; stage.height = 0;
      } else {
        // Cắt bằng vòng Lasso thuần trên ảnh gốc độ phân giải cao
        const sx = cutState.img.naturalWidth / cutoutCanvas.width;
        const sy = cutState.img.naturalHeight / cutoutCanvas.height;
        const fullPts = cutState.points.map((p) => ({ x: p.x * sx, y: p.y * sy }));

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        fullPts.forEach((p) => {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        });

        const borderFull = cutState.border * Math.max(sx, sy);
        const jagFull = cutState.jag * Math.max(sx, sy);
        const pad = Math.ceil(borderFull + jagFull + 12);
        const rawOutW = Math.max(32, Math.round(maxX - minX + pad * 2));
        const rawOutH = Math.max(32, Math.round(maxY - minY + pad * 2));

        const maxOutDim = 1280;
        const outScale = Math.max(rawOutW, rawOutH) > maxOutDim ? (maxOutDim / Math.max(rawOutW, rawOutH)) : 1;
        const outW = Math.max(32, Math.round(rawOutW * outScale));
        const outH = Math.max(32, Math.round(rawOutH * outScale));

        const out = document.createElement('canvas');
        out.width = outW;
        out.height = outH;
        const g = out.getContext('2d');
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        if (outScale !== 1) g.scale(outScale, outScale);

        const shifted = fullPts.map((p) => ({ x: p.x - minX + pad, y: p.y - minY + pad }));
        const jagged = shifted.map((p, idx) => ({
          x: p.x + (L.seededRand(idx * 17 + 3) - 0.5) * jagFull * 2,
          y: p.y + (L.seededRand(idx * 31 + 7) - 0.5) * jagFull * 2
        }));

        if (borderFull > 0) {
          g.save();
          g.strokeStyle = cutState.color;
          g.fillStyle = cutState.color;
          g.lineWidth = borderFull * 2;
          g.lineJoin = 'round';
          g.lineCap = 'round';
          g.beginPath();
          jagged.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
          g.closePath();
          g.stroke();
          g.fill();
          g.restore();
        }

        g.save();
        g.beginPath();
        shifted.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
        g.closePath();
        g.clip();
        g.drawImage(cutState.img, pad - minX, pad - minY);
        g.restore();

        pngUrl = out.toDataURL('image/png');
        out.width = 0; out.height = 0;
      }

      if (cutState.replaceImgId) {
        const sc = L.getActiveScene();
        const target = sc.images.find((i) => i.id === cutState.replaceImgId);
        if (target) {
          const oldRef = target.assetId || target.src;
          const newAid = L.storeImageDataUrlAsAsset ? await L.storeImageDataUrlAsAsset(pngUrl) : null;
          target.assetId = newAid || null;
          target.src = newAid ? null : pngUrl;
          target.frame = 'none';
          L.clearImageCacheForId(target.id);
          L.releaseRawIfUnused(oldRef);
          L.commitHistory();
          L.renderInspector();
          L.requestRender();
          L.showToast('Đã cập nhật ảnh cắt xé nền trong suốt');
        }
      } else {
        L.addImageObjectToScene(pngUrl, cutState.name, 'none');
      }
      cutoutModal.classList.add('hidden');
    };
  };
})();
