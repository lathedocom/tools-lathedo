(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let cutoutModal, cutoutCanvas, cctx;
  let previewBgCanvas = null; // Bộ đệm nền đã thu nhỏ đúng kích thước khung vẽ để chống lag
  let previewRaf = null;
  const cutState = {
    img: null,
    replaceImgId: null,
    name: 'Nhân vật cắt xé',
    points: [],
    drawing: false,
    border: 14,
    jag: 6,
    color: '#f7f4ec'
  };

  function drawCutoutPreview() {
    if (!cutState.img || !cctx) return;
    cctx.clearRect(0, 0, cutoutCanvas.width, cutoutCanvas.height);
    if (previewBgCanvas) {
      cctx.drawImage(previewBgCanvas, 0, 0);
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

  // Giới hạn vẽ tối đa 1 lần mỗi khung hình (60 FPS) khi di chuột/chạm tay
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

  L.openCutoutStudio = (src, replaceImgId = null, name = 'Nhân vật cắt xé') => {
    const img = new Image();
    img.onload = () => {
      cutState.img = img;
      cutState.replaceImgId = replaceImgId;
      cutState.name = name;
      cutState.points = [];
      const maxW = 760, maxH = 480;
      const r = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
      cutoutCanvas.width = Math.max(1, Math.round(img.naturalWidth * r));
      cutoutCanvas.height = Math.max(1, Math.round(img.naturalHeight * r));

      // Vẽ sẵn ảnh nền đúng kích thước preview 1 lần duy nhất để kéo khoanh siêu mượt
      previewBgCanvas = document.createElement('canvas');
      previewBgCanvas.width = cutoutCanvas.width;
      previewBgCanvas.height = cutoutCanvas.height;
      const bgCtx = previewBgCanvas.getContext('2d');
      bgCtx.imageSmoothingEnabled = true;
      bgCtx.imageSmoothingQuality = 'high';
      bgCtx.drawImage(img, 0, 0, cutoutCanvas.width, cutoutCanvas.height);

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

    cutoutCanvas.addEventListener('pointerdown', (e) => {
      cutoutCanvas.setPointerCapture(e.pointerId);
      cutState.drawing = true;
      cutState.points = [getCutPt(e)];
      scheduleCutoutPreview();
    });
    cutoutCanvas.addEventListener('pointermove', (e) => {
      if (!cutState.drawing) return;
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
    document.getElementById('btnCutClear').onclick = () => { cutState.points = []; drawCutoutPreview(); };
    document.getElementById('btnCloseCutout').onclick = () => cutoutModal.classList.add('hidden');

    document.getElementById('btnCutApply').onclick = () => {
      if (!cutState.img || cutState.points.length < 6) {
        L.showToast('Hãy khoanh 1 vòng kín quanh đối tượng trước');
        return;
      }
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

      // Giới hạn kích thước ảnh cắt tối đa 1280px để vừa sắc nét 1080p vừa xuất nhanh, không nặng RAM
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

      const pngUrl = out.toDataURL('image/png');
      out.width = 0; out.height = 0;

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
