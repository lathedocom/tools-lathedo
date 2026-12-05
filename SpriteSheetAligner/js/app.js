/**
 * app.js — Điểm khởi chạy chính: Theme, Modals, Mobile Tabs, Pointer Events, Phím tắt & Animation Loop
 */
(function (global) {
  const App = (global.SpriteApp = global.SpriteApp || {});
  const $ = App.$;
  const dom = App.dom;
  const st = App.state;

  // 1. Theme (tự lưu vào localStorage)
  const savedTheme = localStorage.getItem('spriteAlignerTheme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
  $('btnThemeToggle').addEventListener('click', () => {
    const root = document.documentElement;
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem('spriteAlignerTheme', next);
  });

  // 2. Modals
  $('btnOpenGuide').addEventListener('click', () => App.openModal('modalGuide'));
  $('btnOpenResize').addEventListener('click', () => {
    if (!st.matrix.length) return App.showToast('Hãy mở và tách lưới ảnh trước');
    App.sheetIO.updateSheetDimUI();
    App.openModal('modalResize');
  });
  $('btnOpenExport').addEventListener('click', () => {
    if (!st.matrix.length) return App.showToast('Hãy mở và tách lưới ảnh trước');
    App.openModal('modalExport');
  });
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => App.closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.remove('open');
    });
  });

  // 3. Undo / Redo
  dom.btnUndo.addEventListener('click', () => {
    App.restoreHistory(st.historyIndex - 1);
    App.showToast('Đã hoàn tác');
  });
  dom.btnRedo.addEventListener('click', () => {
    App.restoreHistory(st.historyIndex + 1);
    App.showToast('Đã làm lại');
  });

  // 4. Mobile Tabs
  document.querySelectorAll('.mob-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.mob-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      document.body.setAttribute('data-mob-tab', tab.dataset.tab);
      if (st.matrix.length) {
        App.canvas.updateCanvasSizes();
        App.canvas.renderAlignView();
        App.canvas.drawAnimFrame();
      }
    });
  });

  // 5. Stage Toggle Buttons
  dom.btnTogCross.addEventListener('click', () => {
    st.showCrosshair = !st.showCrosshair;
    dom.btnTogCross.classList.toggle('active', st.showCrosshair);
    App.canvas.renderAlignView();
  });
  dom.btnTogGround.addEventListener('click', () => {
    st.showGround = !st.showGround;
    dom.btnTogGround.classList.toggle('active', st.showGround);
    App.canvas.renderAlignView();
  });
  dom.btnTogBBox.addEventListener('click', () => {
    st.showBBox = !st.showBBox;
    dom.btnTogBBox.classList.toggle('active', st.showBBox);
    App.canvas.renderAlignView();
  });
  dom.btnTogOnion.addEventListener('click', () => {
    st.showOnion = !st.showOnion;
    dom.btnTogOnion.classList.toggle('active', st.showOnion);
    App.canvas.renderAlignView();
  });

  // 6. Touch D-Pad & Navigation
  $('btnNudgeStep').addEventListener('click', () => {
    st.nudgeStep = st.nudgeStep === 1 ? 5 : 1;
    $('btnNudgeStep').textContent = `${st.nudgeStep}px`;
  });
  $('btnNudgeL').addEventListener('click', () => App.alignTools.nudgeCurrent(-st.nudgeStep, 0));
  $('btnNudgeR').addEventListener('click', () => App.alignTools.nudgeCurrent(st.nudgeStep, 0));
  $('btnNudgeU').addEventListener('click', () => App.alignTools.nudgeCurrent(0, -st.nudgeStep));
  $('btnNudgeD').addEventListener('click', () => App.alignTools.nudgeCurrent(0, st.nudgeStep));

  $('btnPrevFrame').addEventListener('click', () => {
    if (!st.matrix.length) return;
    st.selectedCol = (st.selectedCol - 1 + st.cols) % st.cols;
    App.canvas.updateRowUI();
  });
  $('btnNextFrame').addEventListener('click', () => {
    if (!st.matrix.length) return;
    st.selectedCol = (st.selectedCol + 1) % st.cols;
    App.canvas.updateRowUI();
  });

  dom.rowSelect.addEventListener('change', (e) => {
    st.selectedRow = parseInt(e.target.value);
    st.selectedCol = 0;
    App.canvas.updateRowUI();
  });
  dom.btnPrevRow.addEventListener('click', () => {
    if (!st.rows) return;
    st.selectedRow = (st.selectedRow - 1 + st.rows) % st.rows;
    st.selectedCol = 0;
    App.canvas.updateRowUI();
  });
  dom.btnNextRow.addEventListener('click', () => {
    if (!st.rows) return;
    st.selectedRow = (st.selectedRow + 1) % st.rows;
    st.selectedCol = 0;
    App.canvas.updateRowUI();
  });

  dom.canvasZoom.addEventListener('change', () => {
    App.canvas.updateCanvasSizes();
    App.canvas.renderAlignView();
  });
  dom.previewZoom.addEventListener('change', () => {
    App.canvas.updateCanvasSizes();
    App.canvas.drawAnimFrame();
  });
  dom.chkPreviewCrosshair.addEventListener('change', () => App.canvas.drawAnimFrame());

  // 7. Pointer Events (Mouse + Mobile Touch Drag)
  dom.alignCanvas.addEventListener('pointerdown', (e) => {
    if (!st.matrix.length) return;
    dom.alignCanvas.setPointerCapture(e.pointerId);
    st.isDraggingCanvas = true;
    st.dragMoved = false;
    st.dragStartX = e.clientX;
    st.dragStartY = e.clientY;
    st.initOx = st.matrix[st.selectedRow][st.selectedCol].offsetX;
    st.initOy = st.matrix[st.selectedRow][st.selectedCol].offsetY;
  });

  dom.alignCanvas.addEventListener('pointermove', (e) => {
    if (!st.isDraggingCanvas) return;
    const zoom = App.canvas.getAlignScale();
    const dx = Math.round((e.clientX - st.dragStartX) / zoom);
    const dy = Math.round((e.clientY - st.dragStartY) / zoom);
    if (dx !== 0 || dy !== 0) st.dragMoved = true;
    st.matrix[st.selectedRow][st.selectedCol].offsetX = st.initOx + dx;
    st.matrix[st.selectedRow][st.selectedCol].offsetY = st.initOy + dy;
    App.canvas.renderAlignView();
  });

  const endDrag = () => {
    if (!st.isDraggingCanvas) return;
    st.isDraggingCanvas = false;
    if (st.dragMoved) {
      App.pushHistory();
      App.canvas.updateSingleThumb(st.selectedRow, st.selectedCol);
      App.canvas.drawAnimFrame();
    }
  };
  dom.alignCanvas.addEventListener('pointerup', endDrag);
  dom.alignCanvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', () => {
    if (st.matrix.length) {
      App.canvas.updateCanvasSizes();
      App.canvas.renderAlignView();
      App.canvas.drawAnimFrame();
    }
  });

  // 8. Animation Loop
  function togglePlay() {
    st.isPlaying = !st.isPlaying;
    dom.playLbl.textContent = st.isPlaying ? 'Tạm dừng' : 'Phát';
    dom.playIco.innerHTML = st.isPlaying
      ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
      : '<polygon points="5 3 19 12 5 21 5 3"/>';
  }
  dom.btnPlayAnim.addEventListener('click', togglePlay);
  dom.fpsRange.addEventListener('input', (e) => {
    dom.fpsVal.textContent = e.target.value;
  });

  function animLoop(ts) {
    if (st.matrix.length > 0 && st.isPlaying) {
      const interval = 1000 / (parseInt(dom.fpsRange.value) || 8);
      if (ts - st.lastAnimTime >= interval) {
        st.animCol = (st.animCol + 1) % st.cols;
        App.canvas.drawAnimFrame();
        st.lastAnimTime = ts;
      }
    }
    requestAnimationFrame(animLoop);
  }

  // 9. Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
      return;
    }
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || !st.matrix.length) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      App.restoreHistory(e.shiftKey ? st.historyIndex + 1 : st.historyIndex - 1);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      App.restoreHistory(st.historyIndex + 1);
      return;
    }

    const step = e.shiftKey ? 5 : 1;
    let nudged = false, nav = false;

    if (e.key === 'ArrowLeft') { App.alignTools.nudgeCurrent(-step, 0, false); nudged = true; }
    else if (e.key === 'ArrowRight') { App.alignTools.nudgeCurrent(step, 0, false); nudged = true; }
    else if (e.key === 'ArrowUp') { App.alignTools.nudgeCurrent(0, -step, false); nudged = true; }
    else if (e.key === 'ArrowDown') { App.alignTools.nudgeCurrent(0, step, false); nudged = true; }
    else if (e.key === '[' || e.key === 'PageUp') { st.selectedCol = (st.selectedCol - 1 + st.cols) % st.cols; nav = true; }
    else if (e.key === ']' || e.key === 'PageDown') { st.selectedCol = (st.selectedCol + 1) % st.cols; nav = true; }
    else if (e.key === ' ') { e.preventDefault(); togglePlay(); return; }
    else if (e.key.toLowerCase() === 'o') { dom.btnTogOnion.click(); return; }

    if (nudged) e.preventDefault();
    else if (nav) { e.preventDefault(); App.canvas.updateRowUI(); }
  });

  window.addEventListener('keyup', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && st.matrix.length) {
      App.pushHistory();
    }
  });

  // 10. Khởi tạo các module chức năng
  App.alignTools.initEvents();
  App.frameTools.initEvents();
  App.sheetIO.initEvents();
  requestAnimationFrame(animLoop);
})(window);
