/**
 * canvas-engine.js — Xử lý Canvas, BBox, vẽ Frame, Onion Skin, Guides & Thumbnail Strip
 */
(function (global) {
  const App = (global.SpriteApp = global.SpriteApp || {});
  const tintCanvas = document.createElement('canvas');
  const tintCtx = tintCanvas.getContext('2d');

  function cloneCanvas(src) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  function resizeCanvas(src, newW, newH, smooth) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(newW));
    c.height = Math.max(1, Math.round(newH));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = smooth;
    if (smooth) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  function getContentBBox(rawCanvas) {
    const w = rawCanvas.width;
    const h = rawCanvas.height;
    const data = rawCanvas
      .getContext('2d', { willReadFrequently: true })
      .getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      const rowOff = y * w * 4;
      for (let x = 0; x < w; x++) {
        if (data[rowOff + x * 4 + 3] > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) return { empty: true };
    return {
      empty: false,
      minX, minY, maxX, maxY,
      width: maxX - minX + 1,
      height: maxY - minY + 1,
    };
  }

  function getTransformedBBox(f) {
    const st = App.state;
    const b = getContentBBox(f.rawCanvas);
    if (b.empty) return { empty: true };
    const rawW = f.rawCanvas.width;
    const rawH = f.rawCanvas.height;
    const baseX = (st.frameWidth - rawW * f.scale) / 2;
    const baseY = (st.frameHeight - rawH * f.scale) / 2;
    const minXEff = f.flipH ? rawW - 1 - b.maxX : b.minX;
    const maxXEff = f.flipH ? rawW - 1 - b.minX : b.maxX;
    const left = baseX + minXEff * f.scale + f.offsetX;
    const right = baseX + (maxXEff + 1) * f.scale + f.offsetX;
    const top = baseY + b.minY * f.scale + f.offsetY;
    const bottom = baseY + (b.maxY + 1) * f.scale + f.offsetY;
    return {
      empty: false,
      left, right, top, bottom,
      width: right - left,
      height: bottom - top,
      centerX: (left + right) / 2,
      centerY: (top + bottom) / 2,
      rawBBox: b,
    };
  }

  function drawFrameToCtx(ctx, frameObj, destX, destY, zoomScale, tintColor = null) {
    const st = App.state;
    const drawW = frameObj.rawCanvas.width * frameObj.scale * zoomScale;
    const drawH = frameObj.rawCanvas.height * frameObj.scale * zoomScale;
    const x = destX + (st.frameWidth * zoomScale - drawW) / 2 + frameObj.offsetX * zoomScale;
    const y = destY + (st.frameHeight * zoomScale - drawH) / 2 + frameObj.offsetY * zoomScale;

    let src = frameObj.rawCanvas;
    if (tintColor) {
      tintCanvas.width = src.width;
      tintCanvas.height = src.height;
      tintCtx.clearRect(0, 0, src.width, src.height);
      tintCtx.globalCompositeOperation = 'source-over';
      tintCtx.drawImage(src, 0, 0);
      tintCtx.globalCompositeOperation = 'source-atop';
      tintCtx.fillStyle = tintColor;
      tintCtx.fillRect(0, 0, src.width, src.height);
      tintCtx.globalCompositeOperation = 'source-over';
      src = tintCanvas;
    }

    ctx.save();
    if (frameObj.flipH) {
      ctx.translate(x + drawW, y);
      ctx.scale(-1, 1);
      ctx.drawImage(src, 0, 0, drawW, drawH);
    } else {
      ctx.drawImage(src, x, y, drawW, drawH);
    }
    ctx.restore();
  }

  function drawGuides(ctx, w, h, zoom, cross, ground, bbox, frameObj) {
    const st = App.state;
    ctx.save();
    if (cross) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.stroke();
    }
    if (ground) {
      const gy = (st.frameHeight - st.groundMargin) * zoom;
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(0, gy); ctx.lineTo(w, gy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (bbox && frameObj) {
      const tb = getTransformedBBox(frameObj);
      if (!tb.empty) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tb.left * zoom, tb.top * zoom, tb.width * zoom, tb.height * zoom);
      }
    }
    ctx.restore();
  }

  function getAlignScale() {
    const st = App.state;
    const dom = App.dom;
    if (!st.frameWidth || !st.frameHeight) return 1;
    if (dom.canvasZoom.value === 'auto') {
      const maxW = Math.max(80, dom.alignBox.clientWidth - 20);
      const maxH = Math.max(80, dom.alignBox.clientHeight - 20);
      return Math.min(maxW / st.frameWidth, maxH / st.frameHeight);
    }
    return parseFloat(dom.canvasZoom.value) || 1;
  }

  function getPreviewScale() {
    const st = App.state;
    const dom = App.dom;
    if (!st.frameWidth || !st.frameHeight) return 1;
    if (dom.previewZoom.value === 'auto') {
      const box = dom.animCanvas.parentElement;
      const size = Math.max(80, Math.min(box.clientWidth, box.clientHeight) - 16);
      return Math.min(size / st.frameWidth, size / st.frameHeight);
    }
    return parseFloat(dom.previewZoom.value) || 1;
  }

  function updateCanvasSizes() {
    const st = App.state;
    const dom = App.dom;
    if (!st.frameWidth || !st.frameHeight) return;
    const aScale = getAlignScale();
    dom.alignCanvas.width = Math.max(1, Math.round(st.frameWidth * aScale));
    dom.alignCanvas.height = Math.max(1, Math.round(st.frameHeight * aScale));
    const pScale = getPreviewScale();
    dom.animCanvas.width = Math.max(1, Math.round(st.frameWidth * pScale));
    dom.animCanvas.height = Math.max(1, Math.round(st.frameHeight * pScale));
  }

  function renderAlignView() {
    const st = App.state;
    const dom = App.dom;
    if (!st.matrix.length) return;
    const zoom = getAlignScale();
    const ctx = dom.alignCtx;
    ctx.clearRect(0, 0, dom.alignCanvas.width, dom.alignCanvas.height);
    ctx.imageSmoothingEnabled = zoom < 1;

    const cur = st.matrix[st.selectedRow][st.selectedCol];
    dom.curFrameLabel.textContent = `H${st.selectedRow + 1} · F${st.selectedCol + 1}${cur.flipH ? ' ⇄' : ''}`;
    if (document.activeElement !== dom.offsetXInput) dom.offsetXInput.value = cur.offsetX;
    if (document.activeElement !== dom.offsetYInput) dom.offsetYInput.value = cur.offsetY;
    const scalePct = Math.round(cur.scale * 100);
    dom.scaleRange.value = Math.min(250, Math.max(10, scalePct));
    if (document.activeElement !== dom.scaleInput) dom.scaleInput.value = scalePct;
    dom.btnRestoreRaw.disabled = !cur.backupCanvas;

    const useTint = dom.chkOnionTint.checked;
    const mode = dom.onionMode.value;
    const curAlpha = parseFloat(dom.onionAlpha.value);

    if (st.showOnion) {
      let drawnRef = false;
      if (mode === 'prev' && st.selectedCol > 0) {
        ctx.save(); ctx.globalAlpha = 0.9;
        drawFrameToCtx(ctx, st.matrix[st.selectedRow][st.selectedCol - 1], 0, 0, zoom, useTint ? 'rgba(56, 189, 248, 0.55)' : null);
        ctx.restore();
        dom.onionInfo.textContent = `So khớp F${st.selectedCol + 1} lên F${st.selectedCol} (F-1)`;
        drawnRef = true;
      } else if (mode === 'first' && st.selectedCol > 0) {
        ctx.save(); ctx.globalAlpha = 0.9;
        drawFrameToCtx(ctx, st.matrix[st.selectedRow][0], 0, 0, zoom, useTint ? 'rgba(56, 189, 248, 0.55)' : null);
        ctx.restore();
        dom.onionInfo.textContent = `So khớp F${st.selectedCol + 1} lên F1 (Gốc)`;
        drawnRef = true;
      } else if (mode === 'both') {
        if (st.selectedCol > 0) {
          ctx.save(); ctx.globalAlpha = 0.65;
          drawFrameToCtx(ctx, st.matrix[st.selectedRow][st.selectedCol - 1], 0, 0, zoom, useTint ? 'rgba(239, 68, 68, 0.55)' : null);
          ctx.restore();
          drawnRef = true;
        }
        if (st.selectedCol < st.cols - 1) {
          ctx.save(); ctx.globalAlpha = 0.55;
          drawFrameToCtx(ctx, st.matrix[st.selectedRow][st.selectedCol + 1], 0, 0, zoom, useTint ? 'rgba(34, 197, 94, 0.55)' : null);
          ctx.restore();
          drawnRef = true;
        }
        dom.onionInfo.textContent = drawnRef ? 'Hiện F-1 (Đỏ) & F+1 (Xanh)' : 'Chỉ có 1 khung';
      } else {
        dom.onionInfo.textContent = 'Khung 1 là khung gốc';
      }
      ctx.save(); ctx.globalAlpha = drawnRef ? curAlpha : 1.0;
      drawFrameToCtx(ctx, cur, 0, 0, zoom);
      ctx.restore();
    } else {
      dom.onionInfo.textContent = 'Đang tắt Onion Skin';
      ctx.save(); ctx.globalAlpha = 1.0;
      drawFrameToCtx(ctx, cur, 0, 0, zoom);
      ctx.restore();
    }

    drawGuides(ctx, dom.alignCanvas.width, dom.alignCanvas.height, zoom, st.showCrosshair, st.showGround, st.showBBox, cur);
  }

  function updateSingleThumb(rIdx, cIdx) {
    const st = App.state;
    const item = App.dom.stripContainer.querySelector(`.frame-item[data-r="${rIdx}"][data-c="${cIdx}"]`);
    if (!item) return;
    const f = st.matrix[rIdx][cIdx];
    const pCvs = item.querySelector('canvas');
    const thumbScale = Math.min(1, 64 / Math.max(st.frameWidth, st.frameHeight));
    const pCtx = pCvs.getContext('2d');
    pCtx.clearRect(0, 0, pCvs.width, pCvs.height);
    pCtx.imageSmoothingEnabled = thumbScale < 1;
    drawFrameToCtx(pCtx, f, 0, 0, thumbScale);

    const off = item.querySelector('.offset-txt');
    const sc = Math.round(f.scale * 100);
    off.textContent = (sc === 100 ? `${f.offsetX},${f.offsetY}` : `${f.offsetX},${f.offsetY} (${sc}%)`) + (f.flipH ? ' ⇄' : '');
  }

  function renderAllStrips() {
    const st = App.state;
    const dom = App.dom;
    dom.stripContainer.innerHTML = '';

    st.matrix.forEach((rowFrames, rIdx) => {
      const card = document.createElement('div');
      card.className = `row-strip-card ${rIdx === st.selectedRow ? 'active-row' : ''}`;

      const head = document.createElement('div');
      head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';
      const title = document.createElement('span');
      title.style.cssText = `font-size:12px;font-weight:700;color:${rIdx === st.selectedRow ? 'var(--accent)' : 'var(--text-muted)'};`;
      title.textContent = `Hàng ${rIdx + 1}`;
      const pickBtn = document.createElement('button');
      pickBtn.className = 'btn btn-tonal btn-sm';
      pickBtn.textContent = rIdx === st.selectedRow ? 'Đang chọn' : 'Chọn hàng';
      pickBtn.onclick = () => {
        st.selectedRow = rIdx;
        st.selectedCol = 0;
        updateRowUI();
      };
      head.append(title, pickBtn);
      card.appendChild(head);

      const list = document.createElement('div');
      list.className = 'row-frames-list';

      rowFrames.forEach((f, cIdx) => {
        const item = document.createElement('div');
        const isCur = rIdx === st.selectedRow && cIdx === st.selectedCol;
        const isSwap = st.swapMarked && st.swapMarked.r === rIdx && st.swapMarked.c === cIdx;
        item.className = `frame-item ${isCur ? 'active-frame' : ''} ${isSwap ? 'swap-source' : ''}`;
        item.dataset.r = rIdx;
        item.dataset.c = cIdx;
        item.draggable = true;

        item.onclick = () => {
          if (st.swapMarked && !(st.swapMarked.r === rIdx && st.swapMarked.c === cIdx)) {
            App.frameTools.swapTwoFrames(st.swapMarked.r, st.swapMarked.c, rIdx, cIdx);
            st.swapMarked = null;
            App.frameTools.updateSwapUI();
            st.selectedRow = rIdx;
            st.selectedCol = cIdx;
            App.pushHistory();
            updateRowUI();
            return;
          }
          st.selectedRow = rIdx;
          st.selectedCol = cIdx;
          updateRowUI();
        };

        item.addEventListener('dragstart', (e) => {
          st.dragSource = { r: rIdx, c: cIdx };
          e.dataTransfer.effectAllowed = 'move';
        });
        item.addEventListener('dragover', (e) => {
          e.preventDefault();
          item.classList.add('drag-over');
        });
        item.addEventListener('dragleave', () => item.classList.remove('drag-over'));
        item.addEventListener('drop', (e) => {
          e.preventDefault();
          item.classList.remove('drag-over');
          if (st.dragSource && !(st.dragSource.r === rIdx && st.dragSource.c === cIdx)) {
            App.frameTools.swapTwoFrames(st.dragSource.r, st.dragSource.c, rIdx, cIdx);
            st.selectedRow = rIdx;
            st.selectedCol = cIdx;
            st.dragSource = null;
            App.pushHistory();
            updateRowUI();
          }
        });

        const thumbScale = Math.min(1, 64 / Math.max(st.frameWidth, st.frameHeight));
        const pCvs = document.createElement('canvas');
        pCvs.width = Math.max(1, Math.round(st.frameWidth * thumbScale));
        pCvs.height = Math.max(1, Math.round(st.frameHeight * thumbScale));
        const pCtx = pCvs.getContext('2d');
        pCtx.imageSmoothingEnabled = thumbScale < 1;
        drawFrameToCtx(pCtx, f, 0, 0, thumbScale);

        const lbl = document.createElement('span');
        lbl.textContent = `F${cIdx + 1}`;
        const off = document.createElement('span');
        off.className = 'offset-txt';
        const sc = Math.round(f.scale * 100);
        off.textContent = (sc === 100 ? `${f.offsetX},${f.offsetY}` : `${f.offsetX},${f.offsetY} (${sc}%)`) + (f.flipH ? ' ⇄' : '');

        item.append(lbl, pCvs, off);
        list.appendChild(item);
      });

      card.appendChild(list);
      dom.stripContainer.appendChild(card);
    });
  }

  function drawAnimFrame() {
    const st = App.state;
    const dom = App.dom;
    if (!st.matrix.length) return;
    const f = st.matrix[st.selectedRow][st.animCol % st.cols];
    const pScale = getPreviewScale();
    dom.animCtx.clearRect(0, 0, dom.animCanvas.width, dom.animCanvas.height);
    dom.animCtx.imageSmoothingEnabled = pScale < 1;
    drawFrameToCtx(dom.animCtx, f, 0, 0, pScale);
    if (dom.chkPreviewCrosshair.checked) {
      drawGuides(dom.animCtx, dom.animCanvas.width, dom.animCanvas.height, pScale, true, true, false, null);
    }
    dom.animFrameIdx.textContent = (st.animCol % st.cols) + 1;
  }

  function updateRowUI() {
    const st = App.state;
    App.dom.rowSelect.value = st.selectedRow;
    App.dom.animRowName.textContent = `Hàng ${st.selectedRow + 1}`;
    renderAlignView();
    renderAllStrips();
    drawAnimFrame();
  }

  App.canvas = {
    cloneCanvas,
    resizeCanvas,
    getContentBBox,
    getTransformedBBox,
    drawFrameToCtx,
    drawGuides,
    getAlignScale,
    getPreviewScale,
    updateCanvasSizes,
    renderAlignView,
    updateSingleThumb,
    renderAllStrips,
    drawAnimFrame,
    updateRowUI,
  };
})(window);
