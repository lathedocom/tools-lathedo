'use strict';

/* ----------------------------------------------------------------------
   6. VIRTUALIZED STICKY CANVAS, RULER, SNAP ENGINE & SCROLL SYNC
   ---------------------------------------------------------------------- */
let activeFadeDragInfo = null; // { trackId, clipId, side, sec }

function getRulerGridStep() {
  return pxPerSec >= 130 ? 0.5 : pxPerSec >= 55 ? 1 : pxPerSec >= 24 ? 5 : pxPerSec >= 12 ? 10 : pxPerSec >= 6 ? 30 : pxPerSec >= 3 ? 60 : 300;
}

function snapTimeValue(rawSec, excludeClipId = null, bypass = false) {
  if (!snapEnabled || bypass) {
    activeSnapSec = null;
    return Math.max(0, rawSec);
  }
  const tol = 10 / Math.max(2, pxPerSec);
  let best = rawSec;
  let bestDist = tol + 1e-9;
  let snapped = false;

  const tryCand = (c) => {
    if (!isFinite(c) || c < 0) return;
    const d = Math.abs(rawSec - c);
    if (d < bestDist) {
      bestDist = d;
      best = c;
      snapped = true;
    }
  };

  tryCand(0);
  tryCand(playhead);

  const step = getRulerGridStep();
  tryCand(Math.round(rawSec / step) * step);

  for (let ti = 0; ti < tracks.length; ti++) {
    const t = tracks[ti];
    const spd = t.speed || 1;
    for (let ci = 0; ci < t.clips.length; ci++) {
      const c = t.clips[ci];
      if (c.id === excludeClipId) continue;
      const cStart = c.offset;
      const cEnd = cStart + clipDur(c, spd);
      tryCand(cStart);
      tryCand(cEnd);
    }
  }

  activeSnapSec = snapped ? best : null;
  return Math.max(0, best);
}

function snapClipMoveOffset(rawOffset, durSec, excludeClipId, bypass = false) {
  if (!snapEnabled || bypass) {
    activeSnapSec = null;
    return Math.max(0, rawOffset);
  }
  const tol = 10 / Math.max(2, pxPerSec);
  let bestOffset = rawOffset;
  let bestSnapLine = null;
  let bestDist = tol + 1e-9;

  const candidates = [0, playhead];
  const step = getRulerGridStep();
  candidates.push(Math.round(rawOffset / step) * step);
  candidates.push(Math.round((rawOffset + durSec) / step) * step);

  for (let ti = 0; ti < tracks.length; ti++) {
    const t = tracks[ti];
    const spd = t.speed || 1;
    for (let ci = 0; ci < t.clips.length; ci++) {
      const c = t.clips[ci];
      if (c.id === excludeClipId) continue;
      candidates.push(c.offset, c.offset + clipDur(c, spd));
    }
  }

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    if (!isFinite(cand) || cand < 0) continue;
    // Left edge snap
    const dL = Math.abs(rawOffset - cand);
    if (dL < bestDist) {
      bestDist = dL;
      bestOffset = cand;
      bestSnapLine = cand;
    }
    // Right edge snap
    const dR = Math.abs((rawOffset + durSec) - cand);
    if (dR < bestDist && cand - durSec >= 0) {
      bestDist = dR;
      bestOffset = cand - durSec;
      bestSnapLine = cand;
    }
  }

  activeSnapSec = bestSnapLine;
  return Math.max(0, bestOffset);
}

function requestDrawTimeline() {
  if (drawScheduled) return;
  drawScheduled = true;
  requestAnimationFrame(() => {
    drawScheduled = false;
    drawTimelineImmediate();
  });
}

function syncAllSpacers(force = false) {
  const totalW = getTimelineWidth();
  cachedTotalW = totalW;
  lastCachedPxPerSec = pxPerSec;
  if (force || totalW !== lastTimelineW) {
    lastTimelineW = totalW;
    const wStr = totalW + 'px';
    rulerSpacer.style.width = wStr;
    for (let i = 0; i < cachedSpacers.length; i++) cachedSpacers[i].style.width = wStr;
  }
  return totalW;
}

function drawRuler(scrollLeft, viewW) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(100, Math.ceil(viewW));
  if (rulerCanvas.width !== Math.floor(w * dpr) || rulerCanvas.height !== Math.floor(32 * dpr)) {
    rulerCanvas.style.width = w + 'px';
    rulerCanvas.width = Math.floor(w * dpr);
    rulerCanvas.height = Math.floor(32 * dpr);
  }

  const ctx = rulerCtx;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#151821';
  ctx.fillRect(0, 0, w, 32);

  const step = getRulerGridStep();
  const startSec = Math.floor((scrollLeft / pxPerSec) / step) * step;
  const endSec = (scrollLeft + w) / pxPerSec + step;

  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#384158';
  ctx.font = '10px ui-monospace, monospace';

  for (let s = Math.max(0, startSec); s <= endSec; s += step) {
    const x = Math.round(s * pxPerSec - scrollLeft) + 0.5;
    if (x < -50 || x > w + 50) continue;
    ctx.beginPath();
    ctx.moveTo(x, 19);
    ctx.lineTo(x, 32);
    ctx.stroke();
    const m = Math.floor(s / 60);
    const rem = s % 60;
    const lbl = step < 1
      ? `${String(m).padStart(2, '0')}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`
      : `${String(m).padStart(2, '0')}:${String(Math.floor(rem)).padStart(2, '0')}`;
    ctx.fillText(lbl, x + 4, 14);
  }
  ctx.restore();
}

function drawTrackCanvas(track, canvas, ctx, scrollLeft, viewW) {
  if (!canvas || !ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(100, Math.ceil(viewW));
  const h = window.innerWidth <= 820 ? 148 : 176;

  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.style.width = w + 'px';
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#10131c';
  ctx.fillRect(0, 0, w, h);

  const isMobile = window.innerWidth <= 820;
  const viewStartSec = scrollLeft / pxPerSec;
  const viewEndSec = (scrollLeft + w) / pxPerSec;
  const padY = 8, clipH = h - padY * 2, headerH = isMobile ? 28 : 22, waveTop = padY + headerH, waveH = clipH - headerH, midY = waveTop + waveH / 2;

  const clipBg = track.isBgm ? 'rgba(201,166,255,0.11)' : 'rgba(127,178,255,0.11)';
  const clipHdr = track.isBgm ? 'rgba(201,166,255,0.22)' : 'rgba(127,178,255,0.22)';
  const clipBdr = track.isBgm ? '#c9a6ff' : '#7fb2ff';
  const waveCol = track.isBgm ? '#c9a6ff' : '#7fb2ff';

  for (const clip of track.clips) {
    const dur = clipDur(clip, track.speed);
    if (dur <= 0) continue;
    const cStart = clip.offset, cEnd = cStart + dur;
    if (cEnd < viewStartSec || cStart > viewEndSec) continue;

    const x = cStart * pxPerSec - scrollLeft;
    const cw = Math.max(6, dur * pxPerSec);
    const drawX0 = Math.max(0, Math.floor(x));
    const drawX1 = Math.min(w, Math.ceil(x + cw));
    const drawW = drawX1 - drawX0;
    if (drawW <= 0) continue;

    ctx.fillStyle = clipBg;
    ctx.fillRect(drawX0, padY, drawW, clipH);
    ctx.fillStyle = clipHdr;
    ctx.fillRect(drawX0, padY, drawW, headerH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.max(0, x + 6), padY, Math.max(0, cw - 12), headerH);
    ctx.clip();
    ctx.fillStyle = '#f1f5f9';
    ctx.font = isMobile ? '600 12px system-ui, sans-serif' : '600 11px system-ui, sans-serif';
    ctx.fillText(clip.name, Math.max(6, x + 7), padY + Math.round(headerH * 0.68));
    ctx.restore();

    const buf = clip.sourceBuffer, sr = buf.sampleRate, spd = track.speed || 1;
    const samplesPerPx = (sr * spd) / pxPerSec;
    const cache = peakCache.get(clip.bufferId);
    let mipStep = 0;
    if (cache) {
      if (samplesPerPx >= 4096) mipStep = 4096;
      else if (samplesPerPx >= 512) mipStep = 512;
      else if (samplesPerPx >= 64) mipStep = 64;
    }

    ctx.fillStyle = waveCol;
    if (mipStep > 0) {
      const { mins, maxs, count } = cache[mipStep];
      for (let px = drawX0; px < drawX1; px++) {
        const tInClip = ((px + scrollLeft) / pxPerSec - cStart) * spd;
        const s0 = Math.floor((clip.trimStart + tInClip) * sr / mipStep);
        const s1 = Math.min(count - 1, Math.max(s0 + 1, Math.ceil(s0 + samplesPerPx / mipStep)));
        let mn = 1, mx = -1;
        for (let k = Math.max(0, s0); k <= s1; k++) {
          if (mins[k] < mn) mn = mins[k];
          if (maxs[k] > mx) mx = maxs[k];
        }
        const y1 = midY - Math.max(0, mx) * (waveH * 0.44);
        const y2 = midY - Math.min(0, mn) * (waveH * 0.44);
        ctx.fillRect(px, y1, 1, Math.max(1.2, y2 - y1));
      }
    } else {
      const numCh = buf.numberOfChannels;
      const chData = Array.from({ length: numCh }, (_, c) => buf.getChannelData(c));
      const len = buf.length;
      for (let px = drawX0; px < drawX1; px++) {
        const tInClip = ((px + scrollLeft) / pxPerSec - cStart) * spd;
        const s0 = Math.max(0, Math.floor((clip.trimStart + tInClip) * sr));
        const s1 = Math.min(len, Math.max(s0 + 1, Math.ceil(s0 + samplesPerPx)));
        let mn = 1, mx = -1;
        for (let c = 0; c < numCh; c++) {
          const data = chData[c];
          for (let i = s0; i < s1; i++) { const v = data[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
        }
        const y1 = midY - Math.max(0, mx) * (waveH * 0.44);
        const y2 = midY - Math.min(0, mn) * (waveH * 0.44);
        ctx.fillRect(px, y1, 1, Math.max(1.2, y2 - y1));
      }
    }

    // Per-Clip Fade In / Fade Out visual wedges & draggable corner handles
    const fiSec = (clip.fadeIn || 0) / spd;
    const foSec = (clip.fadeOut || 0) / spd;
    const fiPx = Math.min(cw * 0.9, Math.max(0, fiSec * pxPerSec));
    const foPx = Math.min(cw * 0.9, Math.max(0, foSec * pxPerSec));

    if (fiPx > 1.5) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, waveTop);
      ctx.lineTo(x + fiPx, waveTop);
      ctx.lineTo(x, waveTop + waveH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(13, 15, 20, 0.56)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, waveTop + waveH);
      ctx.lineTo(x + fiPx, waveTop);
      ctx.strokeStyle = '#7fb2ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    if (foPx > 1.5) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + cw - foPx, waveTop);
      ctx.lineTo(x + cw, waveTop);
      ctx.lineTo(x + cw, waveTop + waveH);
      ctx.closePath();
      ctx.fillStyle = 'rgba(13, 15, 20, 0.56)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + cw - foPx, waveTop);
      ctx.lineTo(x + cw, waveTop + waveH);
      ctx.strokeStyle = '#c9a6ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Clip border & trim bars
    if (clip.id === activeClipId) {
      const grad = ctx.createLinearGradient(drawX0, padY, drawX1, padY + clipH);
      grad.addColorStop(0, '#7fb2ff');
      grad.addColorStop(1, '#c9a6ff');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
    } else {
      ctx.strokeStyle = clipBdr;
      ctx.lineWidth = 1;
    }
    ctx.strokeRect(x + 0.5, padY + 0.5, cw - 1, clipH - 1);

    ctx.fillStyle = clipBdr;
    if (x >= -4 && x <= w + 4) ctx.fillRect(x, waveTop, 3.5, waveH);
    if (x + cw >= -4 && x + cw <= w + 4) ctx.fillRect(x + cw - 3.5, waveTop, 3.5, waveH);

    // Draw top-left & top-right per-clip fade handles (when clip wide enough)
    if (cw >= 32) {
      const fadeR = isMobile ? 7 : 4.5;
      const hLx = x + fiPx + (isMobile ? 8 : 6);
      const hRx = x + cw - foPx - (isMobile ? 8 : 6);
      const hY = waveTop + (isMobile ? 9 : 6);
      if (hLx >= -10 && hLx <= w + 10) {
        ctx.beginPath();
        ctx.arc(hLx, hY, fadeR, 0, Math.PI * 2);
        ctx.fillStyle = fiPx > 1 ? '#7fb2ff' : 'rgba(127, 178, 255, 0.75)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#0d0f14';
        ctx.stroke();
      }
      if (hRx >= -10 && hRx <= w + 10 && hRx > hLx + (fadeR * 2)) {
        ctx.beginPath();
        ctx.arc(hRx, hY, fadeR, 0, Math.PI * 2);
        ctx.fillStyle = foPx > 1 ? '#c9a6ff' : 'rgba(201, 166, 255, 0.75)';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#0d0f14';
        ctx.stroke();
      }
    }

    // Active fade tooltip pill while dragging
    if (activeFadeDragInfo && activeFadeDragInfo.clipId === clip.id) {
      const lbl = activeFadeDragInfo.side === 'fadeIn'
        ? `Fade In: ${activeFadeDragInfo.sec.toFixed(2)}s`
        : `Fade Out: ${activeFadeDragInfo.sec.toFixed(2)}s`;
      const tx = activeFadeDragInfo.side === 'fadeIn'
        ? Math.max(6, Math.min(w - 110, x + fiPx + 12))
        : Math.max(6, Math.min(w - 116, x + cw - foPx - 108));
      ctx.fillStyle = 'rgba(13, 15, 20, 0.88)';
      ctx.fillRect(tx, waveTop + 14, 104, 20);
      ctx.strokeStyle = '#7fb2ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx, waveTop + 14, 104, 20);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillText(lbl, tx + 6, waveTop + 28);
    }
  }

  // Visual Auto-Ducking Gain Envelope Overlay (sampled from full cached curve — zero scroll drift & fast)
  if (track.ducking && track.ducking.enabled && track.clips.length && typeof getFullVoiceDuckingCurve === 'function') {
    const tEnd = getTotalDuration();
    const full = getFullVoiceDuckingCurve(track.id, Math.max(tEnd, viewEndSec), track.ducking);
    if (full && full.curve && full.curve.length >= 2) {
      const curve = full.curve;
      const dt = full.dt;
      const drawSteps = Math.min(240, Math.max(40, Math.floor(w / 4)));
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= drawSteps; i++) {
        const frac = i / drawSteps;
        const sec = viewStartSec + frac * (viewEndSec - viewStartSec);
        const idx = Math.max(0, Math.min(curve.length - 1, Math.round(sec / dt)));
        const px = frac * w;
        const py = waveTop + 6 + (1 - curve[idx]) * (waveH - 12);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = '#f5b942';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Selection overlay
  if (selection.trackId === track.id && selection.end > selection.start) {
    const sx = selection.start * pxPerSec - scrollLeft;
    const sw = (selection.end - selection.start) * pxPerSec;
    const vx0 = Math.max(0, sx), vx1 = Math.min(w, sx + sw);
    if (vx1 > vx0) {
      ctx.fillStyle = 'rgba(127, 178, 255, 0.24)';
      ctx.fillRect(vx0, 0, vx1 - vx0, h);
    }
  }

  // Magnetic Snap vertical guide line
  if (activeSnapSec !== null) {
    const snapX = Math.round(activeSnapSec * pxPerSec - scrollLeft) + 0.5;
    if (snapX >= 0 && snapX <= w) {
      ctx.save();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(snapX, 0);
      ctx.lineTo(snapX, h);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function updateSelectionHandlesDOM() {
  if (cachedHandles.length !== tracks.length) return;
  for (let i = 0; i < cachedHandles.length; i++) {
    const h = cachedHandles[i];
    if (!h.l || !h.r) continue;
    const show = selection.trackId === h.id && (selection.end - selection.start) > 0.005;
    h.l.classList.toggle('show', show);
    h.r.classList.toggle('show', show);
    if (show) {
      h.l.style.transform = `translate3d(${Math.round(selection.start * pxPerSec)}px, 0, 0)`;
      h.r.style.transform = `translate3d(${Math.round(selection.end * pxPerSec)}px, 0, 0)`;
    }
  }
}

function drawTimelineImmediate() {
  if (!tracks.length) return;
  if (cachedCanvases.length !== tracks.length || cachedLanes.length !== tracks.length) return;
  const sbw = Math.max(0, tracksContainer.offsetWidth - tracksContainer.clientWidth);
  if (sbw !== lastSbw) {
    lastSbw = sbw;
    document.documentElement.style.setProperty('--sbw', sbw + 'px');
  }

  const totalW = syncAllSpacers();
  const firstLane = cachedLanes[0];
  const viewW = (firstLane && firstLane.clientWidth) || rulerScroll.clientWidth || 300;
  const maxScroll = Math.max(0, totalW - viewW);
  currentScrollLeft = Math.max(0, Math.min(maxScroll, currentScrollLeft));

  for (let i = 0; i < cachedLanes.length; i++) {
    const l = cachedLanes[i];
    if (Math.abs(l.scrollLeft - currentScrollLeft) > 0.5) l.scrollLeft = currentScrollLeft;
  }
  if (Math.abs(rulerScroll.scrollLeft - currentScrollLeft) > 0.5) rulerScroll.scrollLeft = currentScrollLeft;

  drawRuler(currentScrollLeft, viewW);
  for (let i = 0; i < tracks.length; i++) {
    drawTrackCanvas(tracks[i], cachedCanvases[i], cachedCanvasCtxs[i], currentScrollLeft, viewW);
  }
  updatePlayheadDOM();
  updateSelectionHandlesDOM();
}

function setAllScrollLeft(sl, sourceEl = null) {
  const cacheValid = cachedLanes.length === tracks.length;
  const totalW = (cacheValid && cachedTotalW > 0 && lastCachedPxPerSec === pxPerSec) ? cachedTotalW : syncAllSpacers();
  const firstLane = cacheValid ? cachedLanes[0] : document.querySelector('.track-lane');
  const viewW = (firstLane && firstLane.clientWidth) || rulerScroll.clientWidth || 300;
  const maxScroll = Math.max(0, totalW - viewW);
  currentScrollLeft = Math.max(0, Math.min(maxScroll, sl));
  if (sourceEl !== rulerScroll) rulerScroll.scrollLeft = currentScrollLeft;
  if (cacheValid) {
    for (let i = 0; i < cachedLanes.length; i++) {
      const lane = cachedLanes[i];
      if (lane !== sourceEl) lane.scrollLeft = currentScrollLeft;
    }
  }
  requestDrawTimeline();
}

/* ----------------------------------------------------------------------
   7. TRACK DOM, INLINE RENAME & INTERACTIONS (FADE HANDLES, SNAP, PINCH)
   ---------------------------------------------------------------------- */
function startInlineTrackRename(track) {
  if (!track) return;
  const span = document.getElementById(`tname-${track.id}`);
  if (!span || span.dataset.editing === '1') return;
  span.dataset.editing = '1';

  const inp = document.createElement('input');
  inp.type = 'text';
  inp.className = 'track-name-input';
  inp.value = track.name;
  inp.maxLength = 80;

  let finished = false;
  const finish = (commit) => {
    if (finished) return;
    finished = true;
    const newName = inp.value.trim();
    if (commit && newName && newName !== track.name) {
      pushHistory();
      track.name = newName;
      hasUnsavedChanges = true;
      toast(`Đã đổi tên track thành "${newName}".`, 'success');
    }
    renderAll();
  };

  inp.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); finish(true); }
    else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
  });
  inp.addEventListener('blur', () => finish(true));

  span.replaceWith(inp);
  inp.focus();
  inp.select();
}

function renderTracksDOM() {
  tracksContainer.innerHTML = '';
  tracks.forEach((track, idx) => {
    if (!track.eq) track.eq = createDefaultEq();
    if (!track.ducking) track.ducking = createDefaultDucking();

    const row = document.createElement('div');
    row.className = `track-row ${track.id === activeTrackId ? 'active-track' : ''} ${track.muted ? 'muted' : ''}`;
    const safeName = esc(track.name);
    const eqActive = !!(track.eq && track.eq.enabled);
    const duckActive = !!(track.ducking && track.ducking.enabled);

    row.innerHTML = `
      <div class="track-ctrl">
        <div class="track-head">
          <span class="track-name" id="tname-${track.id}" title="${safeName} (Bấm đúp để đổi tên)">${safeName}</span>
          <span class="track-badge ${track.isBgm ? 'bgm' : ''}">${track.isBgm ? 'BGM' : 'T' + (idx + 1)}</span>
        </div>
        <div class="track-actions-bar">
          <button class="btn btn-icon-sm btn-toggle ${track.muted ? 'active-danger' : ''}" data-act="mute" title="Tắt tiếng (Mute)" aria-label="Tắt tiếng">
            <svg class="ic ic-sm"><use href="${track.muted ? '#ic-mute' : '#ic-volume'}"/></svg>
          </button>
          <button class="btn btn-icon-sm btn-toggle ${track.solo ? 'active-warn' : ''}" data-act="solo" title="Chỉ phát track này (Solo)" aria-label="Solo">
            <svg class="ic ic-sm"><use href="#ic-solo"/></svg>
          </button>
          <button class="btn btn-icon-sm btn-toggle ${track.voiceClarity ? 'active' : ''}" data-act="clarity" title="Làm rõ giọng nói nhanh" aria-label="Làm rõ giọng nói">
            <svg class="ic ic-sm"><use href="#ic-voice"/></svg>
          </button>
          <button class="btn btn-icon-sm btn-toggle ${eqActive ? 'active' : ''}" data-act="eq" title="EQ 5 Băng tần trực tiếp cho track" aria-label="EQ 5 băng tần">
            <svg class="ic ic-sm"><use href="#ic-eq"/></svg>
          </button>
          ${track.isBgm ? `<button class="btn btn-icon-sm btn-toggle ${duckActive ? 'active-warn' : ''}" data-act="duck" title="Auto-Ducking: Tự hạ nhạc nền khi có giọng nói" aria-label="Auto-Ducking"><svg class="ic ic-sm"><use href="#ic-duck"/></svg></button>` : ''}
          ${track.isBgm ? `<button class="btn btn-icon-sm btn-purple" data-act="syncBgm" title="Khớp lại nhạc nền theo độ dài giọng nói" aria-label="Khớp lại nhạc nền"><svg class="ic ic-sm"><use href="#ic-sync"/></svg></button>` : ''}
          <button class="btn btn-icon-sm" data-act="menu" title="Menu thao tác nhanh" aria-label="Menu track">
            <svg class="ic ic-sm"><use href="#ic-more"/></svg>
          </button>
          <div style="flex:1"></div>
          <button class="btn btn-icon-sm btn-expand-params" data-act="expand" title="Mở rộng / Thu gọn thông số" aria-label="Mở rộng thông số">
            <svg class="ic ic-sm"><use href="${track.paramsCollapsed ? '#ic-expand' : '#ic-collapse'}"/></svg>
          </button>
          <button class="btn btn-icon-sm btn-danger-soft" data-act="del" title="Xóa track" aria-label="Xóa track">
            <svg class="ic ic-sm"><use href="#ic-delete"/></svg>
          </button>
        </div>
        <div class="track-params-wrap ${track.paramsCollapsed ? 'collapsed' : ''}">
          <div class="param-row">
            <svg class="ic"><use href="#ic-volume"/></svg>
            <span>Vol</span>
            <input type="range" min="0" max="300" value="${Math.round(track.volume * 100)}" data-p="vol" aria-label="Âm lượng track" />
            <span class="pval" id="v-vol-${track.id}">${Math.round(track.volume * 100)}%</span>
          </div>
          <div class="param-row">
            <svg class="ic"><use href="#ic-eq"/></svg>
            <span>Bass</span>
            <input type="range" min="-12" max="18" value="${track.bass}" data-p="bass" aria-label="Tăng Bass" />
            <span class="pval" id="v-bass-${track.id}">${track.bass > 0 ? '+' : ''}${track.bass}dB</span>
          </div>
          <div class="param-row">
            <svg class="ic"><use href="#ic-speed"/></svg>
            <span>Tốc</span>
            <input type="range" min="0.5" max="2.0" step="0.05" value="${track.speed}" data-p="speed" aria-label="Tốc độ track" />
            <span class="pval" id="v-spd-${track.id}">${track.speed.toFixed(2)}x</span>
          </div>
          <div class="fade-grid">
            <div class="fade-cell">
              <div class="fade-cell-head"><span>Fade In</span><span id="v-fi-${track.id}">${track.fadeIn.toFixed(1)}s</span></div>
              <input type="range" min="0" max="10" step="0.1" value="${track.fadeIn}" data-p="fi" aria-label="Fade In" />
            </div>
            <div class="fade-cell">
              <div class="fade-cell-head"><span>Fade Out</span><span id="v-fo-${track.id}">${track.fadeOut.toFixed(1)}s</span></div>
              <input type="range" min="0" max="10" step="0.1" value="${track.fadeOut}" data-p="fo" aria-label="Fade Out" />
            </div>
          </div>
        </div>
      </div>
      <div class="track-lane" id="lane-${track.id}">
        <div class="lane-spacer">
          <canvas class="track-canvas" id="tcan-${track.id}"></canvas>
          <div class="playhead-line track-playhead"></div>
          <div class="sel-handle left" id="selL-${track.id}" title="Kéo biên trái vùng chọn"></div>
          <div class="sel-handle right" id="selR-${track.id}" title="Kéo biên phải vùng chọn"></div>
        </div>
      </div>
    `;
    tracksContainer.appendChild(row);

    const liveBus = () => activeLiveNodes.find(n => n.trackId === track.id)?.bus;

    row.querySelector(`#tname-${track.id}`).ondblclick = (e) => {
      e.stopPropagation();
      startInlineTrackRename(track);
    };

    row.querySelector('[data-act="mute"]').onclick = () => {
      track.muted = !track.muted; hasUnsavedChanges = true; renderAll(); restartIfPlaying();
    };
    row.querySelector('[data-act="solo"]').onclick = () => {
      track.solo = !track.solo; hasUnsavedChanges = true; renderAll(); restartIfPlaying();
    };
    row.querySelector('[data-act="clarity"]').onclick = () => {
      track.voiceClarity = !track.voiceClarity; hasUnsavedChanges = true; renderAll(); restartIfPlaying();
    };
    row.querySelector('[data-act="eq"]').onclick = () => {
      activeTrackId = track.id;
      if (selection.trackId !== track.id) selection = { trackId: track.id, start: playhead, end: playhead };
      openFxModal('eq5');
    };
    const duckBtn = row.querySelector('[data-act="duck"]');
    if (duckBtn) {
      duckBtn.onclick = () => {
        track.ducking.enabled = !track.ducking.enabled;
        hasUnsavedChanges = true;
        renderAll();
        restartIfPlaying();
        toast(track.ducking.enabled
          ? `Đã bật Auto-Ducking (${track.ducking.amountDb} dB khi có giọng nói). Mở Hiệu ứng DSP → Auto-Ducking để tinh chỉnh.`
          : 'Đã tắt Auto-Ducking cho nhạc nền.', track.ducking.enabled ? 'success' : 'info');
      };
    }
    const syncBtn = row.querySelector('[data-act="syncBgm"]');
    if (syncBtn) syncBtn.onclick = () => syncBgmTrack(track);

    // Track Menu ⋮ syncs selection.trackId and activeClipId under playhead
    row.querySelector('[data-act="menu"]').onclick = (e) => {
      e.stopPropagation();
      activeTrackId = track.id;
      const cAtPh = findClipAtTime(track, playhead);
      if (cAtPh) activeClipId = cAtPh.id;
      if (selection.trackId !== track.id) {
        selection = { trackId: track.id, start: playhead, end: playhead };
        updateSelectionInputs();
        requestDrawTimeline();
      }
      const rect = e.currentTarget.getBoundingClientRect();
      showContextMenu(rect.left, rect.bottom + 4);
    };

    row.querySelector('[data-act="expand"]').onclick = () => {
      track.paramsCollapsed = !track.paramsCollapsed;
      renderTracksDOM();
    };

    row.querySelector('[data-act="del"]').onclick = () => {
      clearTimeout(restartDebounceTimer);
      restartDebounceTimer = null;
      pushHistory();
      if (selection.trackId === track.id) selection = { trackId: null, start: 0, end: 0 };
      if (track.clips.some(c => c.id === activeClipId)) activeClipId = null;
      tracks = tracks.filter(t => t.id !== track.id);
      if (activeTrackId === track.id) activeTrackId = tracks[0] ? tracks[0].id : null;
      if (!tracks.length) stopPlay(); else restartIfPlaying();
      gcBufferAndPeakCache();
      renderAll();
    };

    row.querySelectorAll('input[type="range"]').forEach(r => {
      r.addEventListener('pointerup', () => r.blur());
      r.addEventListener('change', () => r.blur());
    });

    row.querySelector('[data-p="vol"]').oninput = (e) => {
      const pct = Number(e.target.value);
      track.volume = pct / 100;
      hasUnsavedChanges = true;
      $(`v-vol-${track.id}`).textContent = `${pct}%`;
      const b = liveBus();
      if (b) b.vol.gain.setTargetAtTime(track.volume, audioCtx.currentTime, 0.015);
      if (!track.isBgm && typeof invalidateDuckingCache === 'function') {
        invalidateDuckingCache();
        requestDrawTimeline();
      }
    };
    row.querySelector('[data-p="bass"]').oninput = (e) => {
      const db = Number(e.target.value);
      track.bass = db;
      hasUnsavedChanges = true;
      $(`v-bass-${track.id}`).textContent = `${db > 0 ? '+' : ''}${db}dB`;
      const b = liveBus();
      if (b) b.bass.gain.setTargetAtTime(db, audioCtx.currentTime, 0.015);
    };
    row.querySelector('[data-p="speed"]').oninput = (e) => {
      if (isPlaying) pausePlay();
      const oldSpd = track.speed || 1;
      const newSpd = Number(e.target.value);
      const scale = oldSpd / newSpd;
      track.speed = newSpd;
      hasUnsavedChanges = true;
      for (const c of track.clips) c.offset *= scale;
      if (selection.trackId === track.id) {
        selection.start *= scale;
        selection.end *= scale;
      }
      if (tracks.length === 1) playhead *= scale;
      if (typeof invalidateDuckingCache === 'function') invalidateDuckingCache();
      updateSelectionInputs();
      $(`v-spd-${track.id}`).textContent = `${newSpd.toFixed(2)}x`;
      requestDrawTimeline();
    };
    row.querySelector('[data-p="fi"]').oninput = (e) => {
      track.fadeIn = Number(e.target.value);
      hasUnsavedChanges = true;
      $(`v-fi-${track.id}`).textContent = `${track.fadeIn.toFixed(1)}s`;
      restartIfPlayingDebounced();
    };
    row.querySelector('[data-p="fo"]').oninput = (e) => {
      track.fadeOut = Number(e.target.value);
      hasUnsavedChanges = true;
      $(`v-fo-${track.id}`).textContent = `${track.fadeOut.toFixed(1)}s`;
      restartIfPlayingDebounced();
    };

    const lane = row.querySelector('.track-lane');
    lane.addEventListener('scroll', () => {
      if (Math.abs(lane.scrollLeft - currentScrollLeft) > 0.5) setAllScrollLeft(lane.scrollLeft, lane);
    }, { passive: true });

    bindTrackInteractions(track, lane, row.querySelector(`#tcan-${track.id}`), row.querySelector(`#selL-${track.id}`), row.querySelector(`#selR-${track.id}`));
  });

  cachedPlayheads = Array.from(document.querySelectorAll('.track-playhead'));
  cachedLanes = Array.from(document.querySelectorAll('.track-lane'));
  cachedSpacers = Array.from(document.querySelectorAll('.lane-spacer'));
  cachedCanvases = tracks.map(t => document.getElementById(`tcan-${t.id}`));
  cachedCanvasCtxs = cachedCanvases.map(c => (c ? c.getContext('2d') : null));
  cachedHandles = tracks.map(t => ({
    id: t.id,
    l: document.getElementById(`selL-${t.id}`),
    r: document.getElementById(`selR-${t.id}`)
  }));
  lastTimelineW = -1;
  cachedTotalW = 0;
  drawTimelineImmediate();
}

function bindTrackInteractions(track, lane, canvas, handleL, handleR) {
  let mode = null; // 'move' | 'trimL' | 'trimR' | 'fadeIn' | 'fadeOut' | 'pending-select' | 'select' | 'pan' | 'pinch'
  let targetClip = null;
  let startAbsX = 0, startClientX = 0, startScrollLeft = 0;
  let origOffset = 0, origTrimStart = 0, origTrimEnd = 0, selAnchor = 0;
  let didMutate = false;
  let lastTapTime = 0, lastTapX = 0, lastTapY = 0;
  let longPressTimer = null;
  let edgeScrollRaf = null;
  let inertiaRaf = null;
  let lastClientX = 0;
  let lastMoveTime = 0;
  let panVelocity = 0;

  const activePointers = new Map();
  let pinchInitDist = 0, pinchInitPx = pxPerSec, pinchAnchorSec = 0;

  function clearLongPress() {
    if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
  }

  function getPos(clientX, clientY) {
    const rect = lane.getBoundingClientRect();
    const localX = clientX - rect.left;
    const absX = localX + currentScrollLeft;
    const y = clientY - rect.top;
    return { localX, absX, y, t: Math.max(0, absX / pxPerSec), rect };
  }

  function hitTestClip(absX, y, isTouch = false) {
    const isMobile = window.innerWidth <= 820;
    const h = isMobile ? 148 : 176;
    const headerH = isMobile ? 28 : 22;
    const waveTop = 8 + headerH;
    if (y < 8 || y > h - 8) return null;
    const spd = track.speed || 1;
    const fadeHitR = isTouch ? 22 : 11;
    const edgeMargin = isTouch ? 16 : 8;
    const maxEdgeZone = isTouch ? 24 : 12;

    // 1. Check per-clip Fade In / Fade Out corner handles first
    for (let i = track.clips.length - 1; i >= 0; i--) {
      const c = track.clips[i];
      const cx = c.offset * pxPerSec;
      const cw = clipDur(c, spd) * pxPerSec;
      if (cw < 32) continue;
      const fiPx = Math.min(cw * 0.9, Math.max(0, ((c.fadeIn || 0) / spd) * pxPerSec));
      const foPx = Math.min(cw * 0.9, Math.max(0, ((c.fadeOut || 0) / spd) * pxPerSec));
      const hLx = cx + fiPx + (isMobile ? 8 : 6);
      const hRx = cx + cw - foPx - (isMobile ? 8 : 6);
      const hY = waveTop + (isMobile ? 9 : 6);
      if (Math.hypot(absX - hLx, y - hY) <= fadeHitR) return { clip: c, zone: 'fadeIn' };
      if (hRx > hLx + 6 && Math.hypot(absX - hRx, y - hY) <= fadeHitR) return { clip: c, zone: 'fadeOut' };
    }

    // 2. Check trim edges, header move bar, or waveform body
    let bestEdge = null, bestEdgeDist = Infinity;
    let bodyHit = null;

    for (let i = track.clips.length - 1; i >= 0; i--) {
      const c = track.clips[i];
      const cx = c.offset * pxPerSec;
      const cw = clipDur(c, spd) * pxPerSec;
      const zone = Math.min(maxEdgeZone, cw / 3);
      if (absX >= cx - edgeMargin && absX <= cx + cw + edgeMargin) {
        const dL = Math.abs(absX - cx);
        const dR = Math.abs(absX - (cx + cw));
        if (dL <= zone && dL < bestEdgeDist) { bestEdgeDist = dL; bestEdge = { clip: c, zone: 'trimL' }; }
        if (dR <= zone && dR < bestEdgeDist) { bestEdgeDist = dR; bestEdge = { clip: c, zone: 'trimR' }; }
        if (!bodyHit && absX >= cx && absX <= cx + cw) {
          bodyHit = { clip: c, zone: y <= waveTop + (isTouch ? 8 : 0) ? 'move' : 'body' };
        }
      }
    }
    return bestEdge || bodyHit;
  }

  function stopEdgeScroll() {
    if (edgeScrollRaf) { cancelAnimationFrame(edgeScrollRaf); edgeScrollRaf = null; }
  }
  function stopInertia() {
    if (inertiaRaf) { cancelAnimationFrame(inertiaRaf); inertiaRaf = null; }
  }

  function runEdgeScroll() {
    if (!canvas.isConnected) { stopEdgeScroll(); return; }
    const isSelect = mode === 'select';
    const isMove = mode === 'move' && didMutate && targetClip;
    if (!isSelect && !isMove) { stopEdgeScroll(); return; }
    const rect = lane.getBoundingClientRect();
    const edgeZone = 36;
    let delta = 0;
    if (lastClientX < rect.left + edgeZone) delta = -Math.max(4, (rect.left + edgeZone - lastClientX) * 0.45);
    else if (lastClientX > rect.right - edgeZone) delta = Math.max(4, (lastClientX - (rect.right - edgeZone)) * 0.45);

    if (delta !== 0) {
      setAllScrollLeft(currentScrollLeft + delta);
      const { absX, t } = getPos(lastClientX, rect.top + 40);
      if (isSelect) {
        selection = { trackId: track.id, start: Math.min(selAnchor, t), end: Math.max(selAnchor, t) };
        updateSelectionInputs();
      } else if (isMove) {
        const rawOff = Math.max(0, origOffset + (absX - startAbsX) / pxPerSec);
        targetClip.offset = snapClipMoveOffset(rawOff, clipDur(targetClip, track.speed), targetClip.id, false);
      }
      requestDrawTimeline();
      edgeScrollRaf = requestAnimationFrame(runEdgeScroll);
    } else {
      stopEdgeScroll();
    }
  }

  function bindHandle(el, side) {
    el.addEventListener('pointerdown', (e) => {
      if (busy) return;
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      const onMove = (ev) => {
        const { t } = getPos(ev.clientX, ev.clientY);
        const st = snapTimeValue(t, null, ev.altKey);
        if (side === 'left') selection.start = Math.min(selection.end - 0.01, st);
        else selection.end = Math.max(selection.start + 0.01, st);
        updateSelectionInputs();
        requestDrawTimeline();
      };
      const onUp = () => {
        activeSnapSec = null;
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', onUp);
        el.removeEventListener('pointercancel', onUp);
        updateToolbarState();
        requestDrawTimeline();
      };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', onUp);
    });
  }
  bindHandle(handleL, 'left');
  bindHandle(handleR, 'right');

  canvas.addEventListener('pointerdown', (e) => {
    if (busy || e.button === 2) return;
    hideContextMenu();
    stopInertia();
    clearLongPress();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2) {
      stopEdgeScroll();
      clearLongPress();
      mode = 'pinch';
      const pts = Array.from(activePointers.values());
      const rect = lane.getBoundingClientRect();
      pinchInitDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchInitPx = pxPerSec;
      const localMidX = ((pts[0].x + pts[1].x) / 2) - rect.left;
      pinchAnchorSec = (currentScrollLeft + localMidX) / pxPerSec;
      return;
    }

    const isTouch = e.pointerType === 'touch';
    const { absX, y, t } = getPos(e.clientX, e.clientY);
    lastClientX = e.clientX;
    startClientX = e.clientX;
    startScrollLeft = currentScrollLeft;
    lastMoveTime = performance.now();
    panVelocity = 0;
    activeTrackId = track.id;
    const hit = hitTestClip(absX, y, isTouch);
    if (hit) activeClipId = hit.clip.id;

    const now = Date.now();
    if (hit && hit.zone === 'body' && now - lastTapTime < 300 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 28) {
      lastTapTime = 0;
      const c = hit.clip;
      selection = { trackId: track.id, start: c.offset, end: c.offset + clipDur(c, track.speed) };
      updateToolbarState();
      updateSelectionInputs();
      requestDrawTimeline();
      toast('Đã chọn toàn bộ clip!');
      return;
    }
    lastTapTime = now;
    lastTapX = e.clientX;
    lastTapY = e.clientY;

    // Nhấn giữ 450ms trên màn hình cảm ứng để mở Menu thao tác (thay cho chuột phải)
    if (isTouch) {
      const lpX = e.clientX, lpY = e.clientY;
      longPressTimer = setTimeout(() => {
        longPressTimer = null;
        if (activePointers.size !== 1 || didMutate) return;
        mode = null;
        targetClip = null;
        stopEdgeScroll();
        if (navigator.vibrate) { try { navigator.vibrate(18); } catch (_) {} }
        if (hit) activeClipId = hit.clip.id;
        else {
          const cAt = findClipAtTime(track, t);
          if (cAt) activeClipId = cAt.id;
        }
        if (selection.trackId !== track.id || !hasSelectionRange()) {
          playhead = t;
          selection = { trackId: track.id, start: t, end: t };
          updateSelectionInputs();
          updatePlayheadDOM();
          requestDrawTimeline();
        }
        showContextMenu(lpX, lpY);
      }, 450);
    }

    if (hit && (hit.zone === 'move' || hit.zone === 'trimL' || hit.zone === 'trimR' || hit.zone === 'fadeIn' || hit.zone === 'fadeOut')) {
      mode = hit.zone;
      didMutate = false;
      targetClip = hit.clip;
      startAbsX = absX;
      origOffset = targetClip.offset;
      origTrimStart = targetClip.trimStart;
      origTrimEnd = targetClip.trimEnd;
    } else if (touchMode === 'pan') {
      mode = 'pan';
      didMutate = false;
    } else {
      mode = 'pending-select';
      selAnchor = t;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (mode === 'pinch' && activePointers.size === 2) {
      clearLongPress();
      const pts = Array.from(activePointers.values());
      const rect = lane.getBoundingClientRect();
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const localMidX = ((pts[0].x + pts[1].x) / 2) - rect.left;
      pxPerSec = Math.max(2, Math.min(400, pinchInitPx * (dist / pinchInitDist)));
      zoomLabel.textContent = `${Math.round(pxPerSec)} px/s`;
      setAllScrollLeft(pinchAnchorSec * pxPerSec - localMidX);
      return;
    }

    if (!mode) {
      const { absX, y } = getPos(e.clientX, e.clientY);
      const hit = hitTestClip(absX, y, false);
      if (!hit) canvas.style.cursor = touchMode === 'pan' ? 'grab' : 'text';
      else if (hit.zone === 'trimL' || hit.zone === 'trimR' || hit.zone === 'fadeIn' || hit.zone === 'fadeOut') canvas.style.cursor = 'ew-resize';
      else if (hit.zone === 'move') canvas.style.cursor = 'grab';
      else canvas.style.cursor = touchMode === 'pan' ? 'grab' : 'text';
      return;
    }

    const now = performance.now();
    const dtMs = Math.max(1, now - lastMoveTime);
    const stepDx = e.clientX - lastClientX;
    lastClientX = e.clientX;
    lastMoveTime = now;
    const dxPx = e.clientX - startClientX;
    if (Math.abs(dxPx) > 8) clearLongPress();

    if (mode === 'pan') {
      if (Math.abs(dxPx) > 4) didMutate = true;
      panVelocity = (-stepDx / dtMs) * 16;
      setAllScrollLeft(startScrollLeft - dxPx);
      return;
    }

    if (mode === 'pending-select') {
      if (Math.abs(dxPx) > 4) {
        mode = 'select';
        selection = { trackId: track.id, start: selAnchor, end: selAnchor };
      } else {
        return;
      }
    }

    const { absX, t, rect } = getPos(e.clientX, e.clientY);
    const dt = (absX - startAbsX) / pxPerSec;
    const spd = track.speed || 1;

    if ((mode === 'move' || mode === 'trimL' || mode === 'trimR' || mode === 'fadeIn' || mode === 'fadeOut') && targetClip) {
      if (!didMutate && Math.abs(dxPx) > 2) {
        pushHistory();
        didMutate = true;
      }
      if (!didMutate) return;

      if (mode === 'move') {
        const rawOff = Math.max(0, origOffset + dt);
        targetClip.offset = snapClipMoveOffset(rawOff, clipDur(targetClip, spd), targetClip.id, e.altKey);
        if (e.clientX < rect.left + 36 || e.clientX > rect.right - 36) {
          if (!edgeScrollRaf) edgeScrollRaf = requestAnimationFrame(runEdgeScroll);
        } else {
          stopEdgeScroll();
        }
      } else if (mode === 'trimL') {
        const rawNewOff = Math.max(0, origOffset + dt);
        const snappedOff = snapTimeValue(rawNewOff, targetClip.id, e.altKey);
        const dtBuf = (snappedOff - origOffset) * spd;
        const minDt = Math.max(-origTrimStart, -origOffset * spd);
        const maxDt = (origTrimEnd - origTrimStart) - 0.05;
        const clamped = Math.max(minDt, Math.min(maxDt, dtBuf));
        targetClip.offset = Math.max(0, origOffset + clamped / spd);
        targetClip.trimStart = Math.max(0, Math.min(origTrimEnd - 0.05, origTrimStart + clamped));
        targetClip.xfadeIn = 0;
        const curSrcDur = targetClip.trimEnd - targetClip.trimStart;
        if ((targetClip.fadeIn || 0) > curSrcDur) targetClip.fadeIn = curSrcDur;
      } else if (mode === 'trimR') {
        const origDur = (origTrimEnd - origTrimStart) / spd;
        const rawEndTl = origOffset + origDur + dt;
        const snappedEndTl = snapTimeValue(rawEndTl, targetClip.id, e.altKey);
        const newSrcDur = (snappedEndTl - targetClip.offset) * spd;
        targetClip.trimEnd = Math.max(origTrimStart + 0.05, Math.min(targetClip.sourceBuffer.duration, origTrimStart + newSrcDur));
        targetClip.xfadeOut = 0;
        const curSrcDur = targetClip.trimEnd - targetClip.trimStart;
        if ((targetClip.fadeOut || 0) > curSrcDur) targetClip.fadeOut = curSrcDur;
      } else if (mode === 'fadeIn') {
        const cStart = targetClip.offset;
        const srcDur = targetClip.trimEnd - targetClip.trimStart;
        const maxFi = Math.max(0, srcDur - (targetClip.fadeOut || 0));
        const newFi = Math.max(0, Math.min(maxFi, (t - cStart) * spd));
        targetClip.fadeIn = newFi;
        activeFadeDragInfo = { trackId: track.id, clipId: targetClip.id, side: 'fadeIn', sec: newFi / spd };
      } else if (mode === 'fadeOut') {
        const cEnd = targetClip.offset + clipDur(targetClip, spd);
        const srcDur = targetClip.trimEnd - targetClip.trimStart;
        const maxFo = Math.max(0, srcDur - (targetClip.fadeIn || 0));
        const newFo = Math.max(0, Math.min(maxFo, (cEnd - t) * spd));
        targetClip.fadeOut = newFo;
        activeFadeDragInfo = { trackId: track.id, clipId: targetClip.id, side: 'fadeOut', sec: newFo / spd };
      }
      requestDrawTimeline();
    } else if (mode === 'select') {
      selection = { trackId: track.id, start: Math.min(selAnchor, t), end: Math.max(selAnchor, t) };
      updateSelectionInputs();
      requestDrawTimeline();
      if (e.clientX < rect.left + 36 || e.clientX > rect.right - 36) {
        if (!edgeScrollRaf) edgeScrollRaf = requestAnimationFrame(runEdgeScroll);
      } else {
        stopEdgeScroll();
      }
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    activePointers.delete(e.pointerId);
    clearLongPress();
    stopEdgeScroll();
    activeSnapSec = null;
    activeFadeDragInfo = null;
    if (!mode) return;
    if (mode === 'pinch') {
      if (activePointers.size < 2) mode = null;
      return;
    }
    const prev = mode;
    mode = null;
    targetClip = null;

    if ((prev === 'move' || prev === 'trimL' || prev === 'trimR' || prev === 'fadeIn' || prev === 'fadeOut') && didMutate) {
      if (prev === 'move') track.clips.sort((a, b) => a.offset - b.offset);
      restartIfPlaying();
    } else if (prev === 'pan' && didMutate && Math.abs(panVelocity) > 0.8) {
      const glide = () => {
        if (!canvas.isConnected) { inertiaRaf = null; return; }
        panVelocity *= 0.92;
        if (Math.abs(panVelocity) < 0.3) { inertiaRaf = null; return; }
        setAllScrollLeft(currentScrollLeft + panVelocity);
        inertiaRaf = requestAnimationFrame(glide);
      };
      inertiaRaf = requestAnimationFrame(glide);
    } else if (prev === 'pending-select' || (prev === 'pan' && !didMutate)) {
      const { t } = getPos(e.clientX, e.clientY);
      playhead = snapTimeValue(t, null, e.altKey);
      activeSnapSec = null;
      if (prev === 'pending-select') selection = { trackId: track.id, start: playhead, end: playhead };
      if (isPlaying) startPlay();
    } else if (prev === 'select' && selection.end - selection.start < 0.01) {
      selection.end = selection.start;
      playhead = selection.start;
      if (isPlaying) startPlay();
    }
    updateToolbarState();
    updateSelectionInputs();
    requestDrawTimeline();
  });

  // Separate pointercancel handler with ZERO side effects on selection/playhead
  canvas.addEventListener('pointercancel', (e) => {
    activePointers.delete(e.pointerId);
    clearLongPress();
    stopEdgeScroll();
    stopInertia();
    activeSnapSec = null;
    activeFadeDragInfo = null;
    if (mode === 'pinch') {
      if (activePointers.size < 2) mode = null;
      return;
    }
    if (didMutate && (mode === 'move' || mode === 'trimL' || mode === 'trimR' || mode === 'fadeIn' || mode === 'fadeOut')) {
      if (mode === 'move') track.clips.sort((a, b) => a.offset - b.offset);
      restartIfPlaying();
    }
    mode = null;
    targetClip = null;
    requestDrawTimeline();
  });

  lane.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = lane.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const anchorSec = (currentScrollLeft + localX) / pxPerSec;
      const factor = e.deltaY < 0 ? 1.25 : 0.8;
      pxPerSec = Math.max(2, Math.min(400, pxPerSec * factor));
      zoomLabel.textContent = `${Math.round(pxPerSec)} px/s`;
      setAllScrollLeft(anchorSec * pxPerSec - localX);
    }
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const { absX, y, t } = getPos(e.clientX, e.clientY);
    activeTrackId = track.id;
    const hit = hitTestClip(absX, y);
    if (hit) activeClipId = hit.clip.id;
    else {
      const cAt = findClipAtTime(track, t);
      if (cAt) activeClipId = cAt.id;
    }
    if (selection.trackId !== track.id || !hasSelectionRange()) {
      playhead = t;
      selection = { trackId: track.id, start: t, end: t };
    }
    showContextMenu(e.clientX, e.clientY);
  });
}

// Ruler interaction with Snap on click & separate pointercancel
rulerScroll.addEventListener('scroll', () => {
  if (Math.abs(rulerScroll.scrollLeft - currentScrollLeft) > 0.5) setAllScrollLeft(rulerScroll.scrollLeft, rulerScroll);
}, { passive: true });

let rulerDownX = 0, rulerStartScroll = 0, rulerDragging = false, rulerTouchScrub = false;
function scrubPlayheadFromClientX(clientX, bypassSnap = false) {
  const rect = rulerScroll.getBoundingClientRect();
  const absX = (clientX - rect.left) + currentScrollLeft;
  playhead = snapTimeValue(Math.max(0, absX / pxPerSec), null, bypassSnap);
  $('inCursor').value = playhead.toFixed(2);
  const tStr = `${fmtTime(playhead)} / ${fmtTime(getTotalDuration())}`;
  timeDisplay.textContent = tStr;
  lastTimeStr = tStr;
  updatePlayheadDOM();
  requestDrawTimeline();
}
rulerCanvas.addEventListener('pointerdown', (e) => {
  try { rulerCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  rulerDownX = e.clientX;
  rulerStartScroll = currentScrollLeft;
  rulerDragging = true;
  rulerTouchScrub = e.pointerType === 'touch';
  if (rulerTouchScrub) scrubPlayheadFromClientX(e.clientX, e.altKey);
});
rulerCanvas.addEventListener('pointermove', (e) => {
  if (!rulerDragging) return;
  if (rulerTouchScrub) {
    scrubPlayheadFromClientX(e.clientX, e.altKey);
    return;
  }
  const dx = e.clientX - rulerDownX;
  if (Math.abs(dx) >= 5) setAllScrollLeft(rulerStartScroll - dx);
});
rulerCanvas.addEventListener('pointerup', (e) => {
  if (!rulerDragging) return;
  rulerDragging = false;
  activeSnapSec = null;
  if (rulerTouchScrub) {
    rulerTouchScrub = false;
    if (isPlaying) startPlay(); else requestDrawTimeline();
    return;
  }
  if (Math.abs(e.clientX - rulerDownX) < 5) {
    scrubPlayheadFromClientX(e.clientX, e.altKey);
    activeSnapSec = null;
    if (isPlaying) startPlay(); else requestDrawTimeline();
  }
});
rulerCanvas.addEventListener('pointercancel', () => {
  rulerDragging = false;
  rulerTouchScrub = false;
  activeSnapSec = null;
});

function updateSelectionInputs() {
  const selLen = Math.max(0, selection.end - selection.start);
  $('inSelStart').value = selection.start.toFixed(2);
  $('inSelEnd').value = selection.end.toFixed(2);
  $('inSelLen').value = selLen.toFixed(2);
  $('inCursor').value = playhead.toFixed(2);
  const mobDur = $('mobSelDur');
  if (mobDur) mobDur.textContent = `${selLen.toFixed(2)}s`;
}

function updateToolbarState() {
  const hasT = tracks.length > 0;
  const hasSel = hasSelectionRange();
  emptyDropzone.style.display = hasT ? 'none' : 'block';
  timelineShell.classList.toggle('has-tracks', hasT);
  const mobBar = $('mobileSelBar');
  if (mobBar) {
    mobBar.classList.toggle('show', hasT && hasSel);
    const mobDur = $('mobSelDur');
    if (mobDur && hasSel) mobDur.textContent = `${Math.max(0, selection.end - selection.start).toFixed(2)}s`;
  }

  $('btnPlay').disabled = !hasT;
  $('btnStop').disabled = !hasT;
  $('btnLoop').disabled = !hasT;
  $('btnOpenFx').disabled = !hasT;
  $('btnExportMix').disabled = !hasT;
  $('btnSaveProj').disabled = !hasT;
  $('btnSaveProjMob').disabled = !hasT;
  $('btnCut').disabled = !hasSel;
  $('btnCopy').disabled = !hasSel;
  $('btnDelete').disabled = !hasSel;
  $('btnTrim').disabled = !hasSel;
  $('btnPaste').disabled = !hasT || !clipboard;
  $('btnSplit').disabled = !hasT;
  $('btnUndo').disabled = undoStack.length === 0;
  $('btnRedo').disabled = redoStack.length === 0;
  $('btnZoomIn').disabled = !hasT;
  $('btnZoomOut').disabled = !hasT;
  $('btnZoomFit').disabled = !hasT;

  if ($('btnSnap')) $('btnSnap').classList.toggle('active', snapEnabled);
  $('playIconSvg').querySelector('use').setAttribute('href', isPlaying ? '#ic-pause' : '#ic-play');
  $('btnLoop').classList.toggle('active', isLooping);
  zoomLabel.textContent = `${Math.round(pxPerSec)} px/s`;
  const tStr = `${fmtTime(playhead)} / ${fmtTime(getTotalDuration())}`;
  timeDisplay.textContent = tStr;
  lastTimeStr = tStr;
  clipStatus.textContent = `Clipboard: ${clipboard ? clipboard.buffer.duration.toFixed(2) + 's' : 'Trống'}`;
  noiseStatus.textContent = `Mẫu tạp âm: ${noiseProfile ? 'Sẵn sàng ✓' : 'Chưa lấy'}`;
}

function renderAll() {
  if (typeof invalidateDuckingCache === 'function') invalidateDuckingCache();
  updateToolbarState();
  updateSelectionInputs();
  renderTracksDOM();
}

/* ----------------------------------------------------------------------
   8. CONTEXT MENU
   ---------------------------------------------------------------------- */
let contextMenuOpenedAt = 0;
function showContextMenu(x, y) {
  const hasSel = hasSelectionRange();
  const activeT = getActiveTrack();
  contextMenu.querySelector('[data-ctx="cut"]').disabled = !hasSel;
  contextMenu.querySelector('[data-ctx="copy"]').disabled = !hasSel;
  contextMenu.querySelector('[data-ctx="delete"]').disabled = !hasSel;
  contextMenu.querySelector('[data-ctx="trim"]').disabled = !hasSel;
  contextMenu.querySelector('[data-ctx="paste"]').disabled = !clipboard;
  contextMenu.querySelector('[data-ctx="syncBgm"]').disabled = !(activeT && activeT.isBgm);
  contextMenu.querySelector('[data-ctx="autoDuck"]').disabled = !activeT;
  if (window.innerWidth <= 820) {
    contextMenu.style.left = '';
    contextMenu.style.top = '';
  } else {
    contextMenu.style.left = Math.max(8, Math.min(x, window.innerWidth - 235)) + 'px';
    contextMenu.style.top = Math.max(8, Math.min(y, window.innerHeight - 430)) + 'px';
  }
  contextMenuOpenedAt = performance.now();
  contextMenu.classList.add('show');
}
function hideContextMenu() { contextMenu.classList.remove('show'); }
document.addEventListener('click', (e) => {
  if (performance.now() - contextMenuOpenedAt < 350) return;
  if (!contextMenu.contains(e.target)) hideContextMenu();
});
contextMenu.querySelectorAll('.ctx-item').forEach(btn => {
  btn.onclick = () => {
    const act = btn.dataset.ctx;
    hideContextMenu();
    if (act === 'cut') cmdCut();
    else if (act === 'copy') cmdCopy();
    else if (act === 'paste') cmdPaste();
    else if (act === 'delete') cmdDelete();
    else if (act === 'trim') cmdTrim();
    else if (act === 'split') cmdSplit();
    else if (act === 'fx') openFxModal();
    else if (act === 'removeSilence') openFxModal('silence');
    else if (act === 'autoDuck') openFxModal('ducking');
    else if (act === 'renameTrack') startInlineTrackRename(getActiveTrack());
    else if (act === 'syncBgm') syncBgmTrack(getActiveTrack());
    else if (act === 'exportClip') exportActiveClip();
  };
});
