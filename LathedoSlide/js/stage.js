(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let dragState = null;

  function getStagePoint(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * L.state.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * L.state.height
    };
  }

  function handlePointerDown(canvas, clientX, clientY) {
    if (L.state.isPlaying || L.state.isExporting) return;
    if (L.state.scrubPreview) {
      L.state.scrubPreview = false;
      L.syncTimelineUI(true);
      L.requestRender();
    }
    const pt = getStagePoint(canvas, clientX, clientY);
    const sc = L.getActiveScene();

    // 1. Điểm ghim
    for (let i = (sc.nodes || []).length - 1; i >= 0; i--) {
      const n = sc.nodes[i];
      if (Math.hypot(pt.x - n.x, pt.y - n.y) <= 22) {
        L.selectElement('node', n.id, 'red');
        dragState = { type: 'node', obj: n, ox: pt.x - n.x, oy: pt.y - n.y, moved: false };
        return;
      }
    }
    // 2. Khoanh tròn
    for (let i = (sc.circles || []).length - 1; i >= 0; i--) {
      const c = sc.circles[i];
      const dist = Math.hypot(pt.x - c.x, pt.y - c.y);
      if (Math.abs(dist - (c.r || 90)) <= 20 || dist <= 24) {
        L.selectElement('circle', c.id, 'red');
        dragState = { type: 'circle', obj: c, ox: pt.x - c.x, oy: pt.y - c.y, moved: false };
        return;
      }
    }
    // 3. Phụ đề
    for (let i = (sc.subtitles || []).length - 1; i >= 0; i--) {
      const s = sc.subtitles[i];
      const bnd = L.subBoundsMap.get(s) || { w: s.boxWidth || 360, h: Math.max(s.minHeight || 0, 72) };
      if (Math.abs(pt.x - s.x) <= bnd.w / 2 + 8 && Math.abs(pt.y - s.y) <= bnd.h / 2 + 8) {
        L.selectElement('subtitle', s.id, 'text');
        dragState = { type: 'subtitle', obj: s, ox: pt.x - s.x, oy: pt.y - s.y, moved: false };
        return;
      }
    }
    // 3.5. Sticker & Con dấu (ưu tiên kéo dễ hơn ảnh bên dưới)
    for (let i = (sc.stickers || []).length - 1; i >= 0; i--) {
      const st = sc.stickers[i];
      const bnd = L.subBoundsMap.get(st) || { w: 120 * (st.scale || 1), h: 76 * (st.scale || 1) };
      const dx = pt.x - st.x;
      const dy = pt.y - st.y;
      const rad = -(((st.rot ?? 0) * Math.PI) / 180);
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= bnd.w / 2 + 12 && Math.abs(ly) <= bnd.h / 2 + 12) {
        L.selectElement('sticker', st.id, 'image');
        dragState = { type: 'sticker', obj: st, ox: pt.x - st.x, oy: pt.y - st.y, moved: false };
        return;
      }
    }
    // 4. Ảnh (có tính góc xoay & kích thước logic siêu nét)
    for (let i = (sc.images || []).length - 1; i >= 0; i--) {
      const im = sc.images[i];
      const off = L.getProcessedImageCache(im);
      const w = off ? ((off._logicalW || off.width) - 84) * (im.scale || 1) : 240;
      const h = off ? ((off._logicalH || off.height) - 84) * (im.scale || 1) : 180;
      const dx = pt.x - im.x;
      const dy = pt.y - im.y;
      const rad = -((im.rot || 0) * Math.PI / 180);
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= w / 2 + 10 && Math.abs(ly) <= h / 2 + 10) {
        L.selectElement('image', im.id, 'image');
        dragState = { type: 'image', obj: im, ox: pt.x - im.x, oy: pt.y - im.y, moved: false };
        return;
      }
    }
    L.selectElement('scene', null, 'scene');
  }

  function handlePointerMove(canvas, clientX, clientY) {
    if (!dragState) return;
    const pt = getStagePoint(canvas, clientX, clientY);
    dragState.obj.x = Math.round(pt.x - dragState.ox);
    dragState.obj.y = Math.round(pt.y - dragState.oy);
    dragState.moved = true;
    L.requestRender();
  }

  function handlePointerUp() {
    if (dragState && dragState.moved) L.commitHistory();
    dragState = null;
  }

  L.initStage = () => {
    const canvas = document.getElementById('stageCanvas');
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      handlePointerDown(canvas, e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', (e) => handlePointerMove(canvas, e.clientX, e.clientY));
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
  };
})();