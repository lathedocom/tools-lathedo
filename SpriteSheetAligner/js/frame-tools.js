/**
 * frame-tools.js — Copy/Paste, Đổi vị trí Frame, Thay ảnh lẻ & Tách nền (Flood Fill 4 góc)
 */
(function (global) {
  const App = (global.SpriteApp = global.SpriteApp || {});

  function swapTwoFrames(r1, c1, r2, c2) {
    const m = App.state.matrix;
    const t = m[r1][c1];
    m[r1][c1] = m[r2][c2];
    m[r2][c2] = t;
  }

  function updateSwapUI() {
    const st = App.state;
    const dom = App.dom;
    if (st.swapMarked) {
      dom.btnCancelSwap.style.display = 'inline-flex';
      dom.swapStatus.textContent = `Đang đánh dấu H${st.swapMarked.r + 1}-F${st.swapMarked.c + 1} → Chạm 1 khung khác ở tab Preview & Frames để đổi`;
      dom.swapStatus.style.color = 'var(--warning)';
    } else {
      dom.btnCancelSwap.style.display = 'none';
      dom.swapStatus.textContent = '';
    }
  }

  function removeBackgroundOnFrame(frameObj, tolerance, useFloodFill) {
    const src = frameObj.backupCanvas ? frameObj.backupCanvas : frameObj.rawCanvas;
    if (!frameObj.backupCanvas) frameObj.backupCanvas = App.canvas.cloneCanvas(src);
    const cvs = App.canvas.cloneCanvas(src);
    const ctx = cvs.getContext('2d');
    const w = cvs.width;
    const h = cvs.height;
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Dò màu nền từ 4 góc (ưu tiên góc đầu tiên không trong suốt)
    const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
    let sampleIdx = -1;
    for (const idx of corners) {
      if (data[idx + 3] > 0) {
        sampleIdx = idx;
        break;
      }
    }
    if (sampleIdx === -1) return;

    const bgR = data[sampleIdx], bgG = data[sampleIdx + 1], bgB = data[sampleIdx + 2];
    const tolSq = tolerance * tolerance * 3;
    const isMatch = (i) => {
      if (data[i + 3] === 0) return true;
      const dr = data[i] - bgR;
      const dg = data[i + 1] - bgG;
      const db = data[i + 2] - bgB;
      return dr * dr + dg * dg + db * db <= tolSq;
    };

    if (useFloodFill) {
      const visited = new Uint8Array(w * h);
      const stack = [];
      const push = (x, y) => {
        const p = y * w + x;
        if (!visited[p] && isMatch(p * 4)) {
          visited[p] = 1;
          stack.push(x, y);
        }
      };
      for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
      for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
      while (stack.length > 0) {
        const y = stack.pop();
        const x = stack.pop();
        data[(y * w + x) * 4 + 3] = 0;
        if (x > 0) push(x - 1, y);
        if (x < w - 1) push(x + 1, y);
        if (y > 0) push(x, y - 1);
        if (y < h - 1) push(x, y + 1);
      }
    } else {
      for (let i = 0; i < data.length; i += 4) {
        if (isMatch(i)) data[i + 3] = 0;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    frameObj.rawCanvas = cvs;
  }

  function initEvents() {
    const dom = App.dom;
    const st = App.state;

    dom.btnCopyFrame.addEventListener('click', () => {
      if (!st.matrix.length) return;
      const cur = st.matrix[st.selectedRow][st.selectedCol];
      st.clipboardFrame = {
        ...cur,
        rawCanvas: App.canvas.cloneCanvas(cur.rawCanvas),
        backupCanvas: cur.backupCanvas ? App.canvas.cloneCanvas(cur.backupCanvas) : null,
      };
      dom.btnPasteFrame.disabled = false;
      dom.clipboardStatus.textContent = `Đã copy H${st.selectedRow + 1}-F${st.selectedCol + 1}`;
      dom.clipboardStatus.style.color = 'var(--success)';
      App.showToast('Đã copy khung hiện tại');
    });

    dom.btnPasteFrame.addEventListener('click', () => {
      if (!st.matrix.length || !st.clipboardFrame) return;
      st.matrix[st.selectedRow][st.selectedCol] = {
        ...st.clipboardFrame,
        rawCanvas: App.canvas.cloneCanvas(st.clipboardFrame.rawCanvas),
        backupCanvas: st.clipboardFrame.backupCanvas ? App.canvas.cloneCanvas(st.clipboardFrame.backupCanvas) : null,
      };
      App.pushHistory();
      App.canvas.updateRowUI();
      App.showToast('Đã dán khung');
    });

    dom.btnSwapLeft.addEventListener('click', () => {
      if (!st.matrix.length || st.selectedCol <= 0) return;
      swapTwoFrames(st.selectedRow, st.selectedCol, st.selectedRow, st.selectedCol - 1);
      st.selectedCol--;
      App.pushHistory();
      App.canvas.updateRowUI();
    });

    dom.btnSwapRight.addEventListener('click', () => {
      if (!st.matrix.length || st.selectedCol >= st.cols - 1) return;
      swapTwoFrames(st.selectedRow, st.selectedCol, st.selectedRow, st.selectedCol + 1);
      st.selectedCol++;
      App.pushHistory();
      App.canvas.updateRowUI();
    });

    dom.btnMarkSwap.addEventListener('click', () => {
      if (!st.matrix.length) return;
      st.swapMarked = { r: st.selectedRow, c: st.selectedCol };
      updateSwapUI();
      App.canvas.renderAllStrips();
    });

    dom.btnCancelSwap.addEventListener('click', () => {
      st.swapMarked = null;
      updateSwapUI();
      App.canvas.renderAllStrips();
    });

    dom.btnReplaceImg.addEventListener('click', () => dom.replaceFileInput.click());

    dom.replaceFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!st.matrix.length) {
        dom.replaceFileInput.value = '';
        return App.showToast('Hãy tách lưới Sheet trước');
      }
      const reader = new FileReader();
      reader.onload = (evt) => {
        const img = new Image();
        img.onload = () => {
          const cvs = document.createElement('canvas');
          cvs.width = img.naturalWidth;
          cvs.height = img.naturalHeight;
          cvs.getContext('2d').drawImage(img, 0, 0);
          const fit = Math.min(st.frameWidth / img.naturalWidth, st.frameHeight / img.naturalHeight);
          st.matrix[st.selectedRow][st.selectedCol] = {
            rawCanvas: cvs,
            backupCanvas: null,
            offsetX: 0,
            offsetY: 0,
            scale: fit,
            defaultScale: fit,
            flipH: false,
          };
          dom.replaceFileInput.value = '';
          App.pushHistory();
          App.canvas.updateRowUI();
          App.showToast('Đã thay ảnh khung');
        };
        img.src = evt.target.result;
      };
      reader.readAsDataURL(file);
    });

    dom.bgTolerance.addEventListener('input', (e) => {
      dom.bgToleranceVal.textContent = e.target.value;
    });

    dom.btnRemoveBgFrame.addEventListener('click', () => {
      if (!st.matrix.length) return;
      removeBackgroundOnFrame(
        st.matrix[st.selectedRow][st.selectedCol],
        parseInt(dom.bgTolerance.value) || 30,
        dom.chkFloodFill.checked
      );
      App.pushHistory();
      App.canvas.updateRowUI();
      App.showToast('Đã tách nền khung');
    });

    dom.btnRemoveBgAll.addEventListener('click', () => {
      if (!st.matrix.length) return;
      const tol = parseInt(dom.bgTolerance.value) || 30;
      for (let r = 0; r < st.rows; r++) {
        for (let c = 0; c < st.cols; c++) {
          removeBackgroundOnFrame(st.matrix[r][c], tol, dom.chkFloodFill.checked);
        }
      }
      App.pushHistory();
      App.canvas.updateRowUI();
      App.showToast('Đã tách nền toàn bộ Sheet');
    });

    dom.btnRestoreRaw.addEventListener('click', () => {
      if (!st.matrix.length) return;
      const cur = st.matrix[st.selectedRow][st.selectedCol];
      if (cur.backupCanvas) {
        cur.rawCanvas = App.canvas.cloneCanvas(cur.backupCanvas);
        cur.backupCanvas = null;
        App.pushHistory();
        App.canvas.updateRowUI();
      }
    });
  }

  App.frameTools = {
    swapTwoFrames,
    updateSwapUI,
    initEvents,
  };
})(window);
