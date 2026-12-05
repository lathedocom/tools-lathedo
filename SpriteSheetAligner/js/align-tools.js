/**
 * align-tools.js — Tính năng Auto-Align theo BBox, Ground Line, Nudge, Scale & Flip
 */
(function (global) {
  const App = (global.SpriteApp = global.SpriteApp || {});

  function getTargetCoords() {
    const st = App.state;
    const scope = App.dom.autoAlignScope.value;
    const coords = [];
    if (scope === 'frame') {
      coords.push([st.selectedRow, st.selectedCol]);
    } else if (scope === 'row') {
      for (let c = 0; c < st.cols; c++) coords.push([st.selectedRow, c]);
    } else {
      for (let r = 0; r < st.rows; r++) {
        for (let c = 0; c < st.cols; c++) coords.push([r, c]);
      }
    }
    return coords;
  }

  function alignFrameToTarget(f, targetCenterX, targetY, mode) {
    const tb = App.canvas.getTransformedBBox(f);
    if (tb.empty) return;
    f.offsetX = Math.round(f.offsetX + (targetCenterX - tb.centerX));
    f.offsetY = Math.round(
      f.offsetY + (mode === 'bottom' ? targetY - tb.bottom : targetY - tb.centerY)
    );
  }

  function autoBottomCenter() {
    const st = App.state;
    if (!st.matrix.length) return;
    for (const [r, c] of getTargetCoords()) {
      alignFrameToTarget(st.matrix[r][c], st.frameWidth / 2, st.frameHeight - st.groundMargin, 'bottom');
    }
    App.pushHistory();
    App.canvas.updateRowUI();
    App.showToast('Đã căn chân chạm đường mặt đất');
  }

  function autoCenter() {
    const st = App.state;
    if (!st.matrix.length) return;
    for (const [r, c] of getTargetCoords()) {
      alignFrameToTarget(st.matrix[r][c], st.frameWidth / 2, st.frameHeight / 2, 'center');
    }
    App.pushHistory();
    App.canvas.updateRowUI();
    App.showToast('Đã căn giữa tâm');
  }

  function matchF1Position() {
    const st = App.state;
    if (!st.matrix.length) return;
    const scope = App.dom.autoAlignScope.value;
    const targetRows = scope === 'all' ? [...Array(st.rows).keys()] : [st.selectedRow];
    for (const r of targetRows) {
      const refB = App.canvas.getTransformedBBox(st.matrix[r][0]);
      if (refB.empty) continue;
      const targetCols = scope === 'frame' ? [st.selectedCol] : [...Array(st.cols).keys()].slice(1);
      for (const c of targetCols) {
        if (c > 0) alignFrameToTarget(st.matrix[r][c], refB.centerX, refB.bottom, 'bottom');
      }
    }
    App.pushHistory();
    App.canvas.updateRowUI();
    App.showToast('Đã khớp vị trí theo F1');
  }

  function matchF1Height() {
    const st = App.state;
    if (!st.matrix.length) return;
    const scope = App.dom.autoAlignScope.value;
    const targetRows = scope === 'all' ? [...Array(st.rows).keys()] : [st.selectedRow];
    for (const r of targetRows) {
      const refB = App.canvas.getTransformedBBox(st.matrix[r][0]);
      if (refB.empty || refB.height <= 0) continue;
      const targetCols = scope === 'frame' ? [st.selectedCol] : [...Array(st.cols).keys()].slice(1);
      for (const c of targetCols) {
        if (c === 0) continue;
        const f = st.matrix[r][c];
        const rawB = App.canvas.getContentBBox(f.rawCanvas);
        if (rawB.empty || rawB.height <= 0) continue;
        f.scale = Math.max(0.05, Math.min(5, refB.height / rawB.height));
        alignFrameToTarget(f, refB.centerX, refB.bottom, 'bottom');
      }
    }
    App.pushHistory();
    App.canvas.updateRowUI();
    App.showToast('Đã đồng bộ chiều cao theo F1');
  }

  function updateGroundMargin(val) {
    const st = App.state;
    const dom = App.dom;
    st.groundMargin = Math.max(0, Math.min(st.frameHeight || 1000, parseInt(val) || 0));
    dom.groundMarginRange.value = Math.min(dom.groundMarginRange.max, st.groundMargin);
    dom.groundMarginInput.value = st.groundMargin;
    App.canvas.renderAlignView();
    App.canvas.drawAnimFrame();
  }

  function nudgeCurrent(dx, dy, recordHistory = true) {
    const st = App.state;
    if (!st.matrix.length) return;
    const cur = st.matrix[st.selectedRow][st.selectedCol];
    cur.offsetX += dx;
    cur.offsetY += dy;
    if (recordHistory) App.pushHistory();
    App.canvas.renderAlignView();
    App.canvas.updateSingleThumb(st.selectedRow, st.selectedCol);
    App.canvas.drawAnimFrame();
  }

  function applyScalePct(pct, syncInput = false) {
    const st = App.state;
    const dom = App.dom;
    if (!st.matrix.length) return;
    const n = parseFloat(pct);
    if (isNaN(n)) return;
    const clamped = Math.max(5, Math.min(500, n));
    st.matrix[st.selectedRow][st.selectedCol].scale = clamped / 100;
    dom.scaleRange.value = Math.min(250, Math.max(10, clamped));
    if (syncInput) dom.scaleInput.value = Math.round(clamped);
    App.canvas.renderAlignView();
    App.canvas.updateSingleThumb(st.selectedRow, st.selectedCol);
    App.canvas.drawAnimFrame();
  }

  function flipCurrentFrame() {
    const st = App.state;
    if (!st.matrix.length) return;
    st.matrix[st.selectedRow][st.selectedCol].flipH = !st.matrix[st.selectedRow][st.selectedCol].flipH;
    App.pushHistory();
    App.canvas.renderAlignView();
    App.canvas.updateSingleThumb(st.selectedRow, st.selectedCol);
    App.canvas.drawAnimFrame();
  }

  function flipCurrentRow() {
    const st = App.state;
    if (!st.matrix.length) return;
    for (let c = 0; c < st.cols; c++) {
      st.matrix[st.selectedRow][c].flipH = !st.matrix[st.selectedRow][c].flipH;
    }
    App.pushHistory();
    App.canvas.updateRowUI();
    App.showToast(`Đã lật ngang Hàng ${st.selectedRow + 1}`);
  }

  function applyOffsetToRow() {
    const st = App.state;
    if (!st.matrix.length) return;
    const cur = st.matrix[st.selectedRow][st.selectedCol];
    for (let c = 0; c < st.cols; c++) {
      st.matrix[st.selectedRow][c].offsetX = cur.offsetX;
      st.matrix[st.selectedRow][c].offsetY = cur.offsetY;
    }
    App.pushHistory();
    App.canvas.updateRowUI();
    App.showToast(`Đã gán ΔX=${cur.offsetX}, ΔY=${cur.offsetY} cho cả hàng`);
  }

  function resetCurrentTransform() {
    const st = App.state;
    if (!st.matrix.length) return;
    const cur = st.matrix[st.selectedRow][st.selectedCol];
    cur.offsetX = 0;
    cur.offsetY = 0;
    cur.scale = cur.defaultScale || 1;
    cur.flipH = false;
    App.pushHistory();
    App.canvas.renderAlignView();
    App.canvas.updateSingleThumb(st.selectedRow, st.selectedCol);
    App.canvas.drawAnimFrame();
  }

  function initEvents() {
    const dom = App.dom;
    dom.btnAutoBottomCenter.addEventListener('click', autoBottomCenter);
    dom.btnAutoCenter.addEventListener('click', autoCenter);
    dom.btnMatchF1Pos.addEventListener('click', matchF1Position);
    dom.btnMatchF1Height.addEventListener('click', matchF1Height);

    dom.groundMarginRange.addEventListener('input', (e) => updateGroundMargin(e.target.value));
    dom.groundMarginInput.addEventListener('input', (e) => updateGroundMargin(e.target.value));

    dom.btnFlipFrame.addEventListener('click', flipCurrentFrame);
    dom.btnFlipRow.addEventListener('click', flipCurrentRow);
    dom.btnApplyOffsetRow.addEventListener('click', applyOffsetToRow);
    dom.btnResetTransform.addEventListener('click', resetCurrentTransform);

    dom.offsetXInput.addEventListener('input', () => {
      const st = App.state;
      if (!st.matrix.length) return;
      const v = parseInt(dom.offsetXInput.value);
      if (isNaN(v)) return;
      st.matrix[st.selectedRow][st.selectedCol].offsetX = v;
      App.canvas.renderAlignView();
      App.canvas.updateSingleThumb(st.selectedRow, st.selectedCol);
      App.canvas.drawAnimFrame();
    });
    dom.offsetXInput.addEventListener('change', () => App.pushHistory());

    dom.offsetYInput.addEventListener('input', () => {
      const st = App.state;
      if (!st.matrix.length) return;
      const v = parseInt(dom.offsetYInput.value);
      if (isNaN(v)) return;
      st.matrix[st.selectedRow][st.selectedCol].offsetY = v;
      App.canvas.renderAlignView();
      App.canvas.updateSingleThumb(st.selectedRow, st.selectedCol);
      App.canvas.drawAnimFrame();
    });
    dom.offsetYInput.addEventListener('change', () => App.pushHistory());

    dom.scaleRange.addEventListener('input', (e) => applyScalePct(e.target.value, true));
    dom.scaleRange.addEventListener('change', () => App.pushHistory());
    dom.scaleInput.addEventListener('input', (e) => applyScalePct(e.target.value, false));
    dom.scaleInput.addEventListener('change', (e) => {
      applyScalePct(e.target.value, true);
      App.pushHistory();
    });

    dom.onionMode.addEventListener('change', () => App.canvas.renderAlignView());
    dom.chkOnionTint.addEventListener('change', () => App.canvas.renderAlignView());
    dom.onionAlpha.addEventListener('input', (e) => {
      dom.onionAlphaVal.textContent = `${Math.round(parseFloat(e.target.value) * 100)}%`;
      App.canvas.renderAlignView();
    });
  }

  App.alignTools = {
    nudgeCurrent,
    updateGroundMargin,
    initEvents,
  };
})(window);
