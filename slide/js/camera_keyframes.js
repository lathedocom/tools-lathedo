(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  L.ensureCameraKeyframes = (sc) => {
    if (!sc) return [];
    const W = (L.state && L.state.width) || 1280;
    const H = (L.state && L.state.height) || 720;
    const dur = Math.max(1, Number(sc.duration) || 6);
    if (!Array.isArray(sc.cameraKeyframes) || sc.cameraKeyframes.length < 2) {
      const fx = typeof sc.focusX === 'number' ? sc.focusX : Math.round(W / 2);
      const fy = typeof sc.focusY === 'number' ? sc.focusY : Math.round(H / 2);
      const fz = typeof sc.focusZoom === 'number' ? sc.focusZoom : 1.5;
      sc.cameraKeyframes = [
        { id: L.uid('ckf'), time: 0, focusX: Math.round(W / 2), focusY: Math.round(H / 2), zoom: 1.0, easing: 'easeInOut' },
        { id: L.uid('ckf'), time: +dur.toFixed(1), focusX: fx, focusY: fy, zoom: L.clamp(fz, 1.0, 3.0), easing: 'easeInOut' }
      ];
    }
    return sc.cameraKeyframes;
  };

  // Nội suy tọa độ (focusX, focusY) và mức Zoom tại thời điểm localT
  L.evaluateCameraKeyframes = (sc, localT, W, H) => {
    const raw = Array.isArray(sc && sc.cameraKeyframes) ? sc.cameraKeyframes : [];
    if (!raw.length) return { camScale: 1, camX: 0, camY: 0 };

    const sorted = [...raw].sort((a, b) => (Number(a.time) || 0) - (Number(b.time) || 0));
    let fx = W / 2, fy = H / 2, zoom = 1;

    if (sorted.length === 1 || localT <= (Number(sorted[0].time) || 0)) {
      fx = Number(sorted[0].focusX) ?? W / 2;
      fy = Number(sorted[0].focusY) ?? H / 2;
      zoom = Number(sorted[0].zoom) || 1;
    } else if (localT >= (Number(sorted[sorted.length - 1].time) || 0)) {
      const last = sorted[sorted.length - 1];
      fx = Number(last.focusX) ?? W / 2;
      fy = Number(last.focusY) ?? H / 2;
      zoom = Number(last.zoom) || 1;
    } else {
      let a = sorted[0];
      let b = sorted[1];
      for (let i = 0; i < sorted.length - 1; i++) {
        const ta = Number(sorted[i].time) || 0;
        const tb = Number(sorted[i + 1].time) || 0;
        if (localT >= ta && localT <= tb) {
          a = sorted[i];
          b = sorted[i + 1];
          break;
        }
      }
      const ta = Number(a.time) || 0;
      const tb = Number(b.time) || 0;
      const span = tb - ta;
      const rawP = span > 0.0001 ? L.clamp((localT - ta) / span, 0, 1) : 1;

      let p = rawP;
      if (a.easing === 'hold') p = 0;
      else if (a.easing !== 'linear') p = easeInOutCubic(rawP);

      const ax = Number(a.focusX) ?? W / 2;
      const ay = Number(a.focusY) ?? H / 2;
      const az = Number(a.zoom) || 1;
      const bx = Number(b.focusX) ?? W / 2;
      const by = Number(b.focusY) ?? H / 2;
      const bz = Number(b.zoom) || 1;

      fx = ax + (bx - ax) * p;
      fy = ay + (by - ay) * p;
      zoom = az + (bz - az) * p;
    }

    const camScale = L.clamp(zoom, 1.0, 3.0);
    const maxX = (W * (camScale - 1)) / 2;
    const maxY = (H * (camScale - 1)) / 2;
    const camX = L.clamp((W / 2 - fx) * camScale, -maxX, maxX);
    const camY = L.clamp((H / 2 - fy) * camScale, -maxY, maxY);
    return { camScale, camX, camY };
  };

  // Vẽ quỹ đạo lia máy 1 -> 2 -> 3 trên Canvas khi đang chỉnh sửa
  L.drawCameraKeyframePath = (g, sc, W, H) => {
    if (!sc || sc.camera !== 'keyframes') return;
    const list = Array.isArray(sc.cameraKeyframes) ? sc.cameraKeyframes : [];
    if (!list.length) return;

    const sorted = [...list].sort((a, b) => (Number(a.time) || 0) - (Number(b.time) || 0));
    g.save();

    if (sorted.length >= 2) {
      g.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      g.lineWidth = 2.5;
      g.setLineDash([7, 5]);
      g.beginPath();
      sorted.forEach((kf, i) => {
        const x = Number(kf.focusX) ?? W / 2;
        const y = Number(kf.focusY) ?? H / 2;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.stroke();
      g.setLineDash([]);
    }

    sorted.forEach((kf, idx) => {
      const x = Number(kf.focusX) ?? W / 2;
      const y = Number(kf.focusY) ?? H / 2;
      const isPicking = L.state.pickingKeyframeId === kf.id;

      g.fillStyle = isPicking ? '#f59e0b' : '#06b6d4';
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(x, y, isPicking ? 13 : 10, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.font = '800 11px "Be Vietnam Pro", sans-serif';
      g.fillStyle = '#09090b';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(idx + 1), x, y + 0.5);

      const tag = `${(Number(kf.time) || 0).toFixed(1)}s • ${Math.round((Number(kf.zoom) || 1) * 100)}%`;
      g.font = '700 10px "Be Vietnam Pro", monospace';
      const tw = g.measureText(tag).width + 10;
      g.fillStyle = 'rgba(9, 9, 11, 0.86)';
      L.drawRoundRectPath(g, x - tw / 2, y + 14, tw, 18, 4);
      g.fill();
      g.fillStyle = isPicking ? '#fcd34d' : '#67e8f9';
      g.fillText(tag, x, y + 23);
    });

    g.restore();
  };

  // Bảng chỉnh mốc Camera trong Tab 1 (Cảnh)
  L.renderCameraKeyframesPanel = (sc, dur) => {
    const list = L.ensureCameraKeyframes(sc);
    const sorted = [...list].sort((a, b) => (Number(a.time) || 0) - (Number(b.time) || 0));

    return `
      <div class="p-2 rounded-lg bg-zinc-900/90 border border-cyan-500/40 space-y-2">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10px] font-bold text-cyan-300 flex items-center gap-1">
            ${L.ico('route', 'ic-xs')} Mốc Camera (${sorted.length})
          </span>
          <button id="btnAddCamKf" class="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-500/40 text-cyan-200 text-[10px] font-bold">
            + Thêm mốc
          </button>
        </div>

        <div class="space-y-1.5 max-h-60 overflow-y-auto">
          ${sorted.map((kf, idx) => {
            const isPicking = L.state.pickingKeyframeId === kf.id;
            const zPct = Math.round((Number(kf.zoom) || 1) * 100);
            return `
              <div class="p-1.5 rounded-lg bg-zinc-950/90 border ${isPicking ? 'border-amber-400' : 'border-zinc-800'} space-y-1.5 text-[10px]">
                <div class="flex items-center justify-between gap-1">
                  <span class="font-bold text-cyan-300">Mốc #${idx + 1} <span class="font-mono text-zinc-400">(${Math.round(kf.focusX)}, ${Math.round(kf.focusY)})</span></span>
                  <div class="flex items-center gap-1">
                    <button data-kfid="${kf.id}" title="Đặt về toàn cảnh 100% ở giữa" class="ckf-reset px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[9px] text-zinc-200">100%</button>
                    <button data-kfid="${kf.id}" title="Chấm tâm Zoom trên Canvas" class="ckf-pick px-1.5 py-0.5 rounded font-bold text-[9px] ${isPicking ? 'bg-amber-500 text-zinc-950' : 'bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/35'}">
                      ${isPicking ? 'Bấm Canvas...' : 'Chấm tâm'}
                    </button>
                    <button data-kfid="${kf.id}" title="Xóa mốc" class="ckf-del icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-1.5 items-center">
                  <div>
                    <div class="flex justify-between text-[9px] text-zinc-400"><span>Thời điểm</span><b id="vckft_${kf.id}" class="text-amber-300">${(Number(kf.time) || 0).toFixed(1)}s</b></div>
                    <input data-kfid="${kf.id}" data-prop="time" type="range" min="0" max="${dur}" step="0.1" value="${Number(kf.time) || 0}" class="ckf-rng w-full" />
                  </div>
                  <div>
                    <div class="flex justify-between text-[9px] text-zinc-400"><span>Phóng</span><b id="vckfz_${kf.id}" class="text-cyan-300">${zPct}%</b></div>
                    <input data-kfid="${kf.id}" data-prop="zoom" type="range" min="1.0" max="3.0" step="0.05" value="${Number(kf.zoom) || 1}" class="ckf-rng w-full" />
                  </div>
                </div>

                <select data-kfid="${kf.id}" class="ckf-ease w-full px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[10px]">
                  <option value="easeInOut" ${(kf.easing || 'easeInOut') === 'easeInOut' ? 'selected' : ''}>Chuyển tới mốc sau: Mượt (Ease In-Out)</option>
                  <option value="linear" ${kf.easing === 'linear' ? 'selected' : ''}>Chuyển tới mốc sau: Tốc độ đều (Linear)</option>
                  <option value="hold" ${kf.easing === 'hold' ? 'selected' : ''}>Giữ yên tại mốc này đến mốc sau (Hold)</option>
                </select>
              </div>
            `;
          }).join('')}
        </div>
        <div class="text-[9px] text-zinc-500">Mẹo: Muốn dừng lại cho người xem đọc, đặt 2 mốc liên tiếp cùng tọa độ hoặc chọn chế độ Hold.</div>
      </div>
    `;
  };

  let canvasPickBound = false;
  let camDragState = null;

  function getLogicalPoint(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * L.state.width,
      y: ((e.clientY - rect.top) / rect.height) * L.state.height
    };
  }

  function ensureCanvasKeyframePicker() {
    if (canvasPickBound) return;
    const canvas = document.getElementById('stageCanvas');
    if (!canvas) return;
    canvasPickBound = true;

    canvas.addEventListener('pointerdown', (e) => {
      if (!L.state) return;
      const sc = L.getActiveScene && L.getActiveScene();
      if (!sc) return;
      const pt = getLogicalPoint(canvas, e);
      if (!pt) return;

      // 1. Chế độ bấm 1 điểm để đặt tâm mốc Keyframe
      if (L.state.pickingKeyframeId) {
        const kf = sc.camera === 'keyframes'
          ? (sc.cameraKeyframes || []).find((k) => k.id === L.state.pickingKeyframeId)
          : null;
        L.state.pickingKeyframeId = null;
        canvas.style.cursor = '';
        if (!kf) return;

        e.preventDefault();
        e.stopImmediatePropagation();
        kf.focusX = L.clamp(Math.round(pt.x), 0, L.state.width);
        kf.focusY = L.clamp(Math.round(pt.y), 0, L.state.height);
        if (L.commitHistory) L.commitHistory();
        if (L.renderInspector) L.renderInspector();
        if (L.requestRender) L.requestRender();
        if (L.showToast) L.showToast(`Đã đặt tâm mốc Camera (${kf.focusX}, ${kf.focusY})`);
        return;
      }

      // 2. Kéo trực tiếp tâm Zoom trên Canvas (chỉ chạy ở chế độ chỉnh sửa)
      if (L.state.isPlaying || L.state.isExporting || L.state.scrubPreview || L.state.pickingFocus) return;

      if (sc.camera === 'keyframes' && Array.isArray(sc.cameraKeyframes)) {
        const list = sc.cameraKeyframes;
        for (let i = list.length - 1; i >= 0; i--) {
          const kf = list[i];
          const kx = typeof kf.focusX === 'number' ? kf.focusX : L.state.width / 2;
          const ky = typeof kf.focusY === 'number' ? kf.focusY : L.state.height / 2;
          const hitR = L.getTouchHitRadius ? L.getTouchHitRadius(18, e) : 18;
          if (Math.hypot(pt.x - kx, pt.y - ky) <= hitR) {
            e.preventDefault();
            e.stopImmediatePropagation();
            camDragState = { mode: 'kf', kf, sc, moved: false };
            document.body.style.cursor = 'grabbing';
            return;
          }
        }
      } else if (sc.camera && sc.camera !== 'none') {
        const fx = typeof sc.focusX === 'number' ? sc.focusX : Math.round(L.state.width / 2);
        const fy = typeof sc.focusY === 'number' ? sc.focusY : Math.round(L.state.height / 2);
        const hitSingle = L.getTouchHitRadius ? L.getTouchHitRadius(20, e) : 20;
        if (Math.hypot(pt.x - fx, pt.y - fy) <= hitSingle) {
          e.preventDefault();
          e.stopImmediatePropagation();
          camDragState = { mode: 'single', sc, moved: false };
          document.body.style.cursor = 'grabbing';
          return;
        }
      }
    }, true);

    window.addEventListener('pointermove', (e) => {
      if (!camDragState) return;
      const pt = getLogicalPoint(canvas, e);
      if (!pt) return;
      const nx = L.clamp(Math.round(pt.x), 0, L.state.width);
      const ny = L.clamp(Math.round(pt.y), 0, L.state.height);
      camDragState.moved = true;

      if (camDragState.mode === 'kf') {
        camDragState.kf.focusX = nx;
        camDragState.kf.focusY = ny;
      } else {
        camDragState.sc.focusX = nx;
        camDragState.sc.focusY = ny;
      }
      if (L.requestRender) L.requestRender();
    });

    window.addEventListener('pointerup', () => {
      if (!camDragState) return;
      const moved = camDragState.moved;
      camDragState = null;
      document.body.style.cursor = '';
      if (moved) {
        if (L.commitHistory) L.commitHistory();
        if (L.renderInspector) L.renderInspector();
        if (L.requestRender) L.requestRender();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureCanvasKeyframePicker);
  } else {
    ensureCanvasKeyframePicker();
  }

  L.bindCameraKeyframesEvents = (sc, body) => {
    if (!sc || sc.camera !== 'keyframes') return;
    ensureCanvasKeyframePicker();
    const dur = Math.max(1, Number(sc.duration) || 6);
    const btnAdd = document.getElementById('btnAddCamKf');
    if (btnAdd) {
      btnAdd.onclick = () => {
        const list = L.ensureCameraKeyframes(sc);
        const scStart = L.getSceneStartTime ? L.getSceneStartTime(L.state.activeSceneIdx) : 0;
        let localT = L.clamp((L.state.currentTime || 0) - scStart, 0, dur);
        if (localT <= 0.05 || localT >= dur - 0.05) {
          localT = +(dur * 0.5).toFixed(1);
        }
        const W = L.state.width || 1280;
        const H = L.state.height || 720;
        list.push({
          id: L.uid('ckf'),
          time: +localT.toFixed(1),
          focusX: Math.round(W / 2),
          focusY: Math.round(H / 2),
          zoom: 1.6,
          easing: 'easeInOut'
        });
        L.commitHistory();
        L.renderInspector();
        L.requestRender();
        L.showToast(`Đã thêm mốc Camera tại ${localT.toFixed(1)}s`);
      };
    }

    body.querySelectorAll('.ckf-pick').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.kfid;
        L.state.pickingFocus = false;
        L.state.scrubPreview = false;
        L.state.pickingKeyframeId = L.state.pickingKeyframeId === id ? null : id;
        const canvas = document.getElementById('stageCanvas');
        if (canvas) canvas.style.cursor = L.state.pickingKeyframeId ? 'crosshair' : '';
        L.renderInspector();
        L.requestRender();
      };
    });

    body.querySelectorAll('.ckf-reset').forEach((b) => {
      b.onclick = () => {
        const kf = (sc.cameraKeyframes || []).find((k) => k.id === b.dataset.kfid);
        if (!kf) return;
        kf.focusX = Math.round((L.state.width || 1280) / 2);
        kf.focusY = Math.round((L.state.height || 720) / 2);
        kf.zoom = 1.0;
        L.commitHistory();
        L.renderInspector();
        L.requestRender();
      };
    });

    body.querySelectorAll('.ckf-del').forEach((b) => {
      b.onclick = () => {
        if ((sc.cameraKeyframes || []).length <= 2) {
          L.showToast('Chế độ Keyframes cần ít nhất 2 mốc');
          return;
        }
        sc.cameraKeyframes = sc.cameraKeyframes.filter((k) => k.id !== b.dataset.kfid);
        if (L.state.pickingKeyframeId === b.dataset.kfid) L.state.pickingKeyframeId = null;
        L.commitHistory();
        L.renderInspector();
        L.requestRender();
      };
    });

    body.querySelectorAll('.ckf-rng').forEach((rng) => {
      rng.oninput = (e) => {
        const kf = (sc.cameraKeyframes || []).find((k) => k.id === rng.dataset.kfid);
        if (!kf) return;
        const val = parseFloat(e.target.value);
        kf[rng.dataset.prop] = val;
        if (rng.dataset.prop === 'time') {
          const el = document.getElementById('vckft_' + kf.id);
          if (el) el.textContent = val.toFixed(1) + 's';
        } else {
          const el = document.getElementById('vckfz_' + kf.id);
          if (el) el.textContent = Math.round(val * 100) + '%';
        }
        L.requestRender();
      };
      rng.onchange = () => {
        L.commitHistory();
        if (rng.dataset.prop === 'time') L.renderInspector();
      };
    });

    body.querySelectorAll('.ckf-ease').forEach((sel) => {
      sel.onchange = (e) => {
        const kf = (sc.cameraKeyframes || []).find((k) => k.id === sel.dataset.kfid);
        if (!kf) return;
        kf.easing = e.target.value;
        L.commitHistory();
        L.requestRender();
      };
    });
  };
})();