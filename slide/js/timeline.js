(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let mtlDrag = null;

  function collectSceneTimelineItems(sc) {
  const dur = Math.max(1, Number(sc.duration) || 6);
  const items = [];

  if (sc.headline && sc.headline.text && sc.headline.text.trim()) {
    items.push({
      type: 'headline', id: 'headline', tab: 'text',
      icon: 'title', colorCls: 'mtl-bar-txt',
      name: sc.headline.text, obj: sc.headline, dur
    });
  }
  (sc.images || []).forEach((im) => {
    items.push({
      type: 'image', id: im.id, tab: 'image',
      icon: 'image', colorCls: 'mtl-bar-img',
      name: im.name || 'Ảnh', obj: im, dur, hasMid: true
    });
  });
  (sc.highlighters || []).forEach((h, i) => {
    items.push({
      type: 'highlighter', id: h.id, tab: 'red',
      icon: 'ink_highlighter', colorCls: 'mtl-bar-vox',
      name: `Bút nhớ #${i + 1}`, obj: h, dur
    });
  });
  (sc.counters || []).forEach((c, i) => {
    items.push({
      type: 'counter', id: c.id, tab: 'red',
      icon: 'pin', colorCls: 'mtl-bar-vox',
      name: c.label || `Số đếm #${i + 1}`, obj: c, dur
    });
  });
  (sc.charts || []).forEach((c, i) => {
    items.push({
      type: 'chart', id: c.id, tab: 'red',
      icon: 'bar_chart', colorCls: 'mtl-bar-vox',
      name: c.title || `Biểu đồ #${i + 1}`, obj: c, dur
    });
  });
  (sc.lineCharts || []).forEach((lc, i) => {
    items.push({
      type: 'linechart', id: lc.id, tab: 'red',
      icon: 'show_chart', colorCls: 'mtl-bar-red',
      name: lc.title || lc.label || `Biểu đồ đường #${i + 1}`, obj: lc, dur
    });
  });
  (sc.callouts || []).forEach((cl, i) => {
    items.push({
      type: 'callout', id: cl.id, tab: 'red',
      icon: 'redo', colorCls: 'mtl-bar-red',
      name: cl.text || cl.label || `Chú thích #${i + 1}`, obj: cl, dur
    });
  });
  (sc.routes || []).forEach((rt, i) => {
    items.push({
      type: 'route', id: rt.id, tab: 'red',
      icon: 'alt_route', colorCls: 'mtl-bar-red',
      name: rt.label || rt.name || `Lộ trình #${i + 1}`, obj: rt, dur
    });
  });
  (sc.stickers || []).forEach((st) => {
    items.push({
      type: 'sticker', id: st.id, tab: 'image',
      icon: st.kind === 'stamp' ? 'approval' : 'mood', colorCls: 'mtl-bar-img',
      name: st.kind === 'stamp' ? `[${st.text}]` : st.text, obj: st, dur
    });
  });
  (sc.nodes || []).forEach((n) => {
    items.push({
      type: 'node', id: n.id, tab: 'red',
      icon: 'push_pin', colorCls: 'mtl-bar-red',
      name: n.label || 'Điểm ghim', obj: n, dur
    });
  });
  (sc.connections || []).forEach((c, i) => {
    items.push({
      type: 'connection', id: c.id, tab: 'red',
      icon: 'timeline', colorCls: 'mtl-bar-red',
      name: `Đường nối #${i + 1}`, obj: c, dur
    });
  });
  (sc.circles || []).forEach((c, i) => {
    items.push({
      type: 'circle', id: c.id, tab: 'red',
      icon: 'radio_button_unchecked', colorCls: 'mtl-bar-red',
      name: `Khoanh đỏ #${i + 1}`, obj: c, dur
    });
  });
  (sc.spotlights || []).forEach((sp, i) => {
    items.push({
      type: 'spotlight', id: sp.id, tab: 'red',
      icon: 'flare', colorCls: 'mtl-bar-red',
      name: sp.label || sp.name || `Tiêu điểm #${i + 1}`, obj: sp, dur
    });
  });
  (sc.timelines || []).forEach((tl, i) => {
    items.push({
      type: 'timeline', id: tl.id, tab: 'red',
      icon: 'linear_scale', colorCls: 'mtl-bar-red',
      name: tl.title || tl.label || `Dòng thời gian #${i + 1}`, obj: tl, dur
    });
  });
  (sc.pieCharts || []).forEach((p, idx) => {
    items.push({
      type: 'piechart', id: p.id, tab: 'red',
      icon: 'pie_chart', colorCls: 'mtl-bar-red',
      name: p.title || `Biểu đồ tròn #${idx + 1}`, obj: p, dur
    });
  });
  (sc.motionFx || []).forEach((m, idx) => {
    items.push({
      type: 'motionfx', id: m.id, tab: 'red',
      icon: m.kind === 'face_detect' ? 'face_retouching_natural' : 'radar', colorCls: 'mtl-bar-red',
      name: m.label || (m.kind === 'face_detect' ? `Face Detect #${idx + 1}` : `Ripple #${idx + 1}`), obj: m, dur
    });
  });
  (sc.socialCards || []).forEach((s, idx) => {
    items.push({
      type: 'social', id: s.id, tab: 'text',
      icon: 'forum', colorCls: 'mtl-bar-txt',
      name: s.author || s.subreddit || `Bài đăng #${idx + 1}`, obj: s, dur
    });
  });
  (sc.censors || []).forEach((c, i) => {
    items.push({ type: 'censor', id: c.id, tab: 'red', icon: 'blur_on', colorCls: 'mtl-bar-red', name: `Che mờ #${i + 1}`, obj: c, dur });
  });
  (sc.comparisons || []).forEach((c, i) => {
    items.push({ type: 'comparison', id: c.id, tab: 'red', icon: 'compare', colorCls: 'mtl-bar-img', name: `So sánh #${i + 1}`, obj: c, dur });
  });
  (sc.lowerThirds || []).forEach((l, i) => {
    items.push({ type: 'lowerthird', id: l.id, tab: 'text', icon: 'badge', colorCls: 'mtl-bar-vox', name: l.title || `Lower Third #${i + 1}`, obj: l, dur });
  });
  (sc.vectorMaps || []).forEach((m, i) => {
    items.push({ type: 'vectormap', id: m.id, tab: 'red', icon: 'public', colorCls: 'mtl-bar-vox', name: m.title || `Bản đồ #${i + 1}`, obj: m, dur });
  });
  (sc.subtitles || []).forEach((s, i) => {
    items.push({
      type: 'subtitle', id: s.id, tab: 'text',
      icon: 'subtitles', colorCls: 'mtl-bar-txt',
      name: s.text || `Phụ đề #${i + 1}`, obj: s, dur
    });
  });

  return items;
}

  L.syncMiniTimelinePlayhead = () => {
    if (!L.state || !L.state.miniTimelineOpen) return;
    const sc = L.getActiveScene();
    if (!sc) return;
    const dur = Math.max(0.1, Number(sc.duration) || 6);
    const scStart = L.getSceneStartTime(L.state.activeSceneIdx);
    const localT = L.clamp((L.state.currentTime || 0) - scStart, 0, dur);
    const pct = (localT / dur) * 100;
    document.querySelectorAll('.mtl-playhead').forEach((el) => {
      el.style.left = pct + '%';
    });
  };

  L.toggleMiniTimeline = (forceState = null) => {
    L.state.miniTimelineOpen = forceState !== null ? forceState : !L.state.miniTimelineOpen;
    L.renderMiniTimeline();
  };

  L.renderMiniTimeline = () => {
    const panel = document.getElementById('miniTimelinePanel');
    const toggleBtn = document.getElementById('btnToggleMiniTl');

    if (toggleBtn) {
      toggleBtn.classList.toggle('border-amber-500/60', !!L.state.miniTimelineOpen);
      toggleBtn.classList.toggle('text-amber-300', !!L.state.miniTimelineOpen);
    }
    if (!panel) return;

    panel.classList.toggle('hidden', !L.state.miniTimelineOpen);
    if (!L.state.miniTimelineOpen) return;

    const sc = L.getActiveScene();
    if (!sc) return;
    const dur = Math.max(1, Number(sc.duration) || 6);
    const scStart = L.getSceneStartTime(L.state.activeSceneIdx);
    const localT = L.clamp((L.state.currentTime || 0) - scStart, 0, dur);
    const playPct = (localT / dur) * 100;
    const items = collectSceneTimelineItems(sc);

    const headerHtml = `
      <div class="mtl-header">
        <div class="flex items-center gap-1.5 text-[10px] font-bold text-amber-300">
          ${L.ico('view_timeline', 'ic-xs')}
          <span>Nhịp Cảnh #${L.state.activeSceneIdx + 1}</span>
          <span class="font-mono text-zinc-400 font-normal">(0.0s → ${dur.toFixed(1)}s)</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="btnMtlImportSrt" title="Nhập file phụ đề .srt để tự tạo khung phụ đề đúng mốc thời gian"
            class="px-2 h-6 rounded-md bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-[10px] font-bold flex items-center gap-1">
            ${L.ico('subtitles', 'ic-xs')} Nhập .SRT
          </button>
          <button id="btnMtlStagger" title="Xếp lần lượt tự động các phần tử trong cảnh"
            class="px-2 h-6 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold flex items-center gap-0.5">
            ${L.ico('bolt', 'ic-xs')} Xếp đều
          </button>
        </div>
      </div>
    `;

    const rowsHtml = items.length ? `
      <div class="mtl-rows">
        ${items.map((it, idx) => {
          const obj = it.obj;
          const st = L.clamp(Number(obj.startTime) || 0, 0, dur);
          const hasExit = (obj.exitEffect || 'none') !== 'none';
          const ex = L.clamp(typeof obj.exitTime === 'number' ? obj.exitTime : dur, st + 0.15, dur);
          const endT = hasExit ? ex : dur;
          const leftPct = (st / dur) * 100;
          const widthPct = Math.max(3, ((endT - st) / dur) * 100);
          const isSel = L.state.selectedType === it.type && (it.type === 'headline' || L.state.selectedId === it.id);
          const showMid = it.hasMid && obj.midEffect && obj.midEffect !== 'none';
          const midPct = showMid ? L.clamp(((Number(obj.midTime) || dur * 0.5) / dur) * 100, 0, 100) : 0;

          return `
            <div class="mtl-row ${obj.hidden ? 'opacity-40' : ''}">
              <div data-idx="${idx}" title="${L.escapeHtml(it.name)}" class="mtl-head ${isSel ? 'selected' : ''}">
                ${L.ico(it.icon, 'ic-xs shrink-0')}
                <span class="truncate">${L.escapeHtml(it.name)}</span>
              </div>
              <div class="mtl-track" title="Bấm vùng trống để dời kim phát; kéo thanh hoặc 2 mép để chỉnh thời điểm">
                <div data-idx="${idx}"
                  title="${L.escapeHtml(it.name)} (${st.toFixed(1)}s → ${endT.toFixed(1)}s)"
                  class="mtl-bar ${it.colorCls} ${isSel ? 'selected' : ''}"
                  style="left:${leftPct}%;width:${widthPct}%;">
                  <div data-idx="${idx}" data-edge="left" class="mtl-handle mtl-handle-l" title="Kéo điểm bắt đầu"></div>
                  <span class="truncate pointer-events-none">${st.toFixed(1)}s–${endT.toFixed(1)}s</span>
                  <div data-idx="${idx}" data-edge="right" class="mtl-handle mtl-handle-r" title="Kéo điểm kết thúc"></div>
                </div>
                ${showMid ? `<div class="mtl-mid-dot" style="left:${midPct}%;" title="Biến đổi giữa cảnh (${(Number(obj.midTime) || 0).toFixed(1)}s)"></div>` : ''}
                <div class="mtl-playhead" style="left:${playPct}%;"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="text-[10px] text-zinc-500 text-center py-2">Cảnh này chưa có phần tử nào để căn nhịp.</div>
    `;

    panel.innerHTML = `${headerHtml}${rowsHtml}`;

    const btnSrt = document.getElementById('btnMtlImportSrt');
    if (btnSrt) btnSrt.onclick = () => document.getElementById('inpSrtFile')?.click();

    const btnStag = document.getElementById('btnMtlStagger');
    if (btnStag) {
      btnStag.onclick = () => {
        L.autoStaggerScene(sc);
        L.renderMiniTimeline();
      };
    }

    // Chọn phần tử khi bấm tên bên trái
    panel.querySelectorAll('.mtl-head').forEach((hd) => {
      hd.onclick = () => {
        const it = items[parseInt(hd.dataset.idx, 10)];
        if (!it) return;
        if (it.type === 'connection') {
          L.state.activeTab = 'red';
          L.renderTabsUI();
          L.renderInspector();
        } else {
          L.selectElement(it.type, it.id, it.tab);
        }
        L.renderMiniTimeline();
      };
    });

    // Bấm vùng trống trên track để dời kim phát đến đúng giây đó trong cảnh
    panel.querySelectorAll('.mtl-track').forEach((trackEl) => {
      trackEl.onclick = (e) => {
        if (e.target.closest('.mtl-bar')) return;
        const rect = trackEl.getBoundingClientRect();
        const ratio = L.clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
        if (L.state.isPlaying && L.stopPlayback) L.stopPlayback();
        L.state.currentTime = +(scStart + ratio * dur).toFixed(2);
        L.state.scrubPreview = true;
        L.syncTimelineUI(true);
        L.requestRender();
      };
    });

    // Kéo dịch thân thanh hoặc 2 mép trái/phải
    panel.querySelectorAll('.mtl-bar').forEach((barEl) => {
      barEl.onpointerdown = (e) => {
        e.stopPropagation();
        const idx = parseInt(barEl.dataset.idx, 10);
        const it = items[idx];
        if (!it) return;
        const handle = e.target.closest('.mtl-handle');
        const mode = handle ? handle.dataset.edge : 'move';
        const trackRect = barEl.parentElement.getBoundingClientRect();
        const obj = it.obj;
        const origStart = L.clamp(Number(obj.startTime) || 0, 0, dur);
        const origExit = L.clamp(typeof obj.exitTime === 'number' ? obj.exitTime : dur, origStart + 0.15, dur);
        const origHasExit = (obj.exitEffect || 'none') !== 'none';

        barEl.setPointerCapture(e.pointerId);
        mtlDrag = {
          it, obj, barEl, mode,
          startX: e.clientX,
          trackW: Math.max(1, trackRect.width),
          dur,
          origStart,
          origExit: origHasExit ? origExit : dur,
          origMid: typeof obj.midTime === 'number' ? obj.midTime : null,
          moved: false
        };
      };

      barEl.onpointermove = (e) => {
        if (!mtlDrag || mtlDrag.barEl !== barEl) return;
        const dx = e.clientX - mtlDrag.startX;
        if (Math.abs(dx) > 3) mtlDrag.moved = true;
        if (!mtlDrag.moved) return;

        const dt = (dx / mtlDrag.trackW) * mtlDrag.dur;
        const { obj, mode, origStart, origExit, origMid, dur: d } = mtlDrag;

        if (mode === 'left') {
          const maxStart = Math.max(0, origExit - 0.2);
          obj.startTime = +L.clamp(origStart + dt, 0, maxStart).toFixed(1);
        } else if (mode === 'right') {
          const minExit = Math.min(d, origStart + 0.2);
          const nextExit = +L.clamp(origExit + dt, minExit, d).toFixed(1);
          obj.exitTime = nextExit;
          if (nextExit < d - 0.05 && (!obj.exitEffect || obj.exitEffect === 'none')) {
            obj.exitEffect = 'fade';
          }
        } else {
          const span = Math.max(0.2, origExit - origStart);
          const nextStart = +L.clamp(origStart + dt, 0, Math.max(0, d - span)).toFixed(1);
          const shift = nextStart - origStart;
          obj.startTime = nextStart;
          if ((obj.exitEffect || 'none') !== 'none') {
            obj.exitTime = +L.clamp(origExit + shift, nextStart + 0.2, d).toFixed(1);
          }
          if (origMid !== null) {
            obj.midTime = +L.clamp(origMid + shift, nextStart, d).toFixed(1);
          }
        }

        const curStart = L.clamp(Number(obj.startTime) || 0, 0, d);
        const curEnd = (obj.exitEffect || 'none') !== 'none'
          ? L.clamp(Number(obj.exitTime) || d, curStart + 0.15, d)
          : d;
        barEl.style.left = (curStart / d) * 100 + '%';
        barEl.style.width = Math.max(3, ((curEnd - curStart) / d) * 100) + '%';
        const spanEl = barEl.querySelector('span');
        if (spanEl) spanEl.textContent = `${curStart.toFixed(1)}s–${curEnd.toFixed(1)}s`;
        L.requestRender();
      };

      const endMtlDrag = () => {
        if (!mtlDrag || mtlDrag.barEl !== barEl) return;
        const { it, moved } = mtlDrag;
        mtlDrag = null;
        if (moved) {
          L.commitHistory();
          L.renderInspector();
          L.renderMiniTimeline();
          L.requestRender();
        } else {
          if (it.type !== 'connection') {
            L.selectElement(it.type, it.id, it.tab);
          }
          L.renderMiniTimeline();
        }
      };

      barEl.onpointerup = endMtlDrag;
      barEl.onpointercancel = endMtlDrag;
    });
  };

  // =========================================================================
  // BỘ ĐỌC & NHẬP PHỤ ĐỀ .SRT (TỰ SINH KHỐI PHỤ ĐỀ ĐÚNG MỐC THỜI GIAN)
  // =========================================================================
  function parseSrtTimestamp(ts) {
    const m = String(ts || '').trim().match(/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const sec = parseInt(m[3], 10);
    const ms = parseInt(m[4].padEnd(3, '0'), 10);
    return h * 3600 + min * 60 + sec + ms / 1000;
  }

  function parseSrtContent(rawText) {
    const clean = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const blocks = clean.split(/\n{2,}/);
    const cues = [];

    for (const block of blocks) {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) continue;

      let timeLineIdx = lines.findIndex((l) => l.includes('-->'));
      if (timeLineIdx < 0) continue;

      const parts = lines[timeLineIdx].split('-->');
      if (parts.length < 2) continue;
      const start = parseSrtTimestamp(parts[0]);
      const end = parseSrtTimestamp(parts[1]);
      if (start === null || end === null || end <= start) continue;

      const text = lines
        .slice(timeLineIdx + 1)
        .join('\n')
        .replace(/<[^>]+>/g, '')
        .trim();
      if (!text) continue;

      cues.push({ start, end, text });
    }
    return cues;
  }

  L.importSrtFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const cues = parseSrtContent(reader.result);
        if (!cues.length) {
          L.showToast('Không tìm thấy dòng phụ đề hợp lệ trong tệp .srt');
          return;
        }

        // Nếu tổng thời lượng phụ đề dài hơn dự án hiện tại, tự mở rộng cảnh cuối để không bị mất câu cuối
        const maxEnd = Math.max(...cues.map((c) => c.end));
        let totalDur = L.getTotalDuration();
        if (maxEnd > totalDur && L.state.scenes.length > 0) {
          const lastSc = L.state.scenes[L.state.scenes.length - 1];
          const extra = Math.ceil(maxEnd - totalDur + 0.5);
          lastSc.duration = Math.min(120, (Number(lastSc.duration) || 6) + extra);
          totalDur = L.getTotalDuration();
        }

        // Xóa phụ đề mẫu mặc định trước khi chèn phụ đề mới
        L.state.scenes.forEach((sc) => {
          sc.subtitles = (sc.subtitles || []).filter(
            (s) => !String(s.text || '').startsWith('Kéo thả trực tiếp các điểm ghim')
          );
        });

        let addedCount = 0;
        const W = L.state.width || 1280;
        const H = L.state.height || 720;

        for (const cue of cues) {
          let acc = 0;
          for (let i = 0; i < L.state.scenes.length; i++) {
            const sc = L.state.scenes[i];
            const scDur = Number(sc.duration) || 6;
            const scStart = acc;
            const scEnd = acc + scDur;
            acc = scEnd;

            // Tính phần giao giữa câu phụ đề và cảnh hiện tại
            const segStart = Math.max(cue.start, scStart);
            const segEnd = Math.min(cue.end, scEnd);
            if (segEnd - segStart < 0.15) continue;

            const localStart = +L.clamp(segStart - scStart, 0, Math.max(0, scDur - 0.15)).toFixed(2);
            const localExit = +L.clamp(segEnd - scStart, localStart + 0.15, scDur).toFixed(2);

            sc.subtitles = sc.subtitles || [];
            sc.subtitles.push({
              id: L.uid('sub'),
              text: cue.text,
              x: Math.round(W / 2),
              y: Math.round(H - 80),
              boxWidth: Math.min(720, W - 80),
              minHeight: 0,
              align: 'center',
              vAlign: 'middle',
              fontSize: W >= 1000 ? 24 : 20,
              font: 'auto',
              anim: 'fade',
              bgStyle: 'dark',
              bgColor: '#09090b',
              textColor: '#fafafa',
              bgOpacity: 84,
              startTime: localStart,
              exitEffect: 'fade',
              exitTime: localExit,
              locked: false,
              hidden: false
            });
            addedCount++;
          }
        }

        L.state.miniTimelineOpen = true;
        L.commitHistory();
        L.renderAllUI();
        L.renderMiniTimeline();
        L.requestRender();
        L.showToast(`Đã nhập ${addedCount} dòng phụ đề từ ${file.name}`);
      } catch (_) {
        L.showToast('Không thể đọc tệp phụ đề .srt');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  L.initMiniTimeline = () => {
    const btn = document.getElementById('btnToggleMiniTl');
    if (btn) btn.onclick = () => L.toggleMiniTimeline();

    const inpSrt = document.getElementById('inpSrtFile');
    if (inpSrt) {
      inpSrt.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) L.importSrtFile(file);
        e.target.value = '';
      };
    }
  };
})();