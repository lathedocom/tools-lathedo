'use strict';

/* ----------------------------------------------------------------------
   5. PLAYBACK ENGINE (LIVE 5-BAND EQ, AUTO-DUCKING, PER-CLIP FADES, SEEK)
   ---------------------------------------------------------------------- */
function isTrackAudible(track) {
  const anySolo = tracks.some(t => t.solo);
  return anySolo ? (track.solo && !track.muted) : !track.muted;
}

// Cached Full-Track Voice Envelope Curve for Auto-Ducking (prevents self-ducking,
// preserves exact envelope state when seeking mid-speech, and eliminates per-frame recomputation)
const duckingCurveCache = new Map();
const DUCK_SAMPLE_HZ = 40;

function invalidateDuckingCache() {
  duckingCurveCache.clear();
}

function getVoiceDuckingCacheKey(targetTrackId, endTl, cfg) {
  let sig = `${targetTrackId}|${Math.ceil(endTl * 10)}|${cfg.amountDb}|${cfg.thresholdDb}|${cfg.attack}|${cfg.release}|${cfg.hold}`;
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    if (t.id === targetTrackId || t.isBgm || !isTrackAudible(t) || !t.clips.length) continue;
    sig += `|v${t.id}:${t.volume.toFixed(2)}:${t.speed}:${t.clips.length}`;
    for (let j = 0; j < t.clips.length; j++) {
      const c = t.clips[j];
      sig += `,${c.bufferId}@${c.offset.toFixed(2)}:${c.trimStart.toFixed(2)}-${c.trimEnd.toFixed(2)}`;
    }
  }
  return sig;
}

function getFullVoiceDuckingCurve(targetTrackId, endTl, cfg) {
  if (endTl <= 0.02) return null;
  const voiceTracks = tracks.filter(t => t.id !== targetTrackId && !t.isBgm && isTrackAudible(t) && t.clips.length > 0);
  if (!voiceTracks.length) return null;

  const key = getVoiceDuckingCacheKey(targetTrackId, endTl, cfg);
  const cached = duckingCurveCache.get(targetTrackId);
  if (cached && cached.key === key) return cached;

  const dt = 1 / DUCK_SAMPLE_HZ;
  const numPts = Math.max(2, Math.min(180000, Math.ceil(endTl * DUCK_SAMPLE_HZ) + 1));
  const actualDt = endTl / (numPts - 1);
  const curve = new Float32Array(numPts);

  const threshLin = Math.pow(10, (Number(cfg.thresholdDb) || -34) / 20);
  const duckLin = Math.max(0.02, Math.min(1, Math.pow(10, (Number(cfg.amountDb) || -10) / 20)));
  const attSec = Math.max(0.005, Number(cfg.attack) || 0.08);
  const relSec = Math.max(0.01, Number(cfg.release) || 0.35);
  const holdFrames = Math.max(0, Math.round((Number(cfg.hold) || 0.15) / actualDt));
  const attCoeff = 1 - Math.exp(-actualDt / attSec);
  const relCoeff = 1 - Math.exp(-actualDt / relSec);

  let g = 1.0;
  let holdLeft = 0;

  for (let i = 0; i < numPts; i++) {
    const t0 = i * actualDt;
    const t1 = t0 + actualDt;
    let voicePeak = 0;
    for (let vi = 0; vi < voiceTracks.length; vi++) {
      const vt = voiceTracks[vi];
      const pk = getTrackPeakAtRange(vt, t0, t1) * (vt.volume || 1);
      if (pk > voicePeak) voicePeak = pk;
    }

    let target = 1.0;
    if (voicePeak >= threshLin) {
      target = duckLin;
      holdLeft = holdFrames;
    } else if (holdLeft > 0) {
      target = duckLin;
      holdLeft--;
    }

    const coeff = target < g ? attCoeff : relCoeff;
    g += coeff * (target - g);
    curve[i] = Math.max(0.01, Math.min(1, g));
  }
  const entry = { key, curve, dt: actualDt, endTl };
  duckingCurveCache.set(targetTrackId, entry);
  return entry;
}

function getDuckingSlice(targetTrackId, startTl, endTl, cfg) {
  const full = getFullVoiceDuckingCurve(targetTrackId, endTl, cfg);
  if (!full || !full.curve) return null;
  const i0 = Math.max(0, Math.min(full.curve.length - 2, Math.floor(startTl / full.dt)));
  const i1 = Math.max(i0 + 2, Math.min(full.curve.length, Math.ceil(endTl / full.dt) + 1));
  return full.curve.subarray(i0, i1);
}

// Track Bus: input(bass) -> [optional 5-Band EQ] -> [optional voiceClarity] -> trackFade -> duckGain -> vol -> dest
function buildTrackBus(ctx, track, dest) {
  const bass = ctx.createBiquadFilter();
  bass.type = 'lowshelf'; bass.frequency.value = 180; bass.gain.value = track.bass;

  let cur = bass;
  let eqNodes = null;
  if (track.eq && track.eq.enabled && typeof buildEqFilterChain === 'function') {
    const eqChain = buildEqFilterChain(ctx, track.eq);
    cur.connect(eqChain.input);
    cur = eqChain.output;
    eqNodes = eqChain.list;
  }

  let hp = null, peak = null, comp = null;
  if (track.voiceClarity) {
    hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 85;
    peak = ctx.createBiquadFilter();
    peak.type = 'peaking'; peak.frequency.value = 2800; peak.Q.value = 1.2; peak.gain.value = 5.5;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.ratio.value = 4;
    cur.connect(hp); hp.connect(peak); peak.connect(comp);
    cur = comp;
  }

  const trackFade = ctx.createGain();
  const duckGain = ctx.createGain();
  const vol = ctx.createGain();
  vol.gain.value = track.volume;

  cur.connect(trackFade);
  trackFade.connect(duckGain);
  duckGain.connect(vol);
  vol.connect(dest);

  return { input: bass, bass, eqNodes, hp, peak, comp, trackFade, duckGain, vol };
}

function scheduleTrackOnCtx(ctx, track, dest, baseCtxTime, startTimeline) {
  const bus = buildTrackBus(ctx, track, dest);
  const sources = [];
  const extraNodes = [];
  const spd = track.speed || 1;
  if (!track.clips.length) return { trackId: track.id, bus, sources, extraNodes };

  let trackStart = Infinity, trackEnd = 0;
  for (const clip of track.clips) {
    const d = clipDur(clip, spd);
    if (d <= 0.001) continue;
    if (clip.offset < trackStart) trackStart = clip.offset;
    if (clip.offset + d > trackEnd) trackEnd = clip.offset + d;
  }
  const trackDur = Math.max(0, trackEnd - trackStart);
  const nowCtx = Math.max(0, baseCtxTime);

  // Track-level Fade In / Fade Out
  if (trackDur > 0.01 && (track.fadeIn > 0 || track.fadeOut > 0)) {
    const fi = Math.min(track.fadeIn, trackDur / 2);
    const fo = Math.min(track.fadeOut, trackDur / 2);
    const tStartCtx = baseCtxTime + (trackStart - startTimeline);
    const tEndCtx = baseCtxTime + (trackEnd - startTimeline);

    if (startTimeline < trackEnd) {
      let initGain = 1;
      if (fi > 0 && startTimeline < trackStart + fi) {
        initGain = startTimeline <= trackStart ? 0.0001 : Math.max(0.0001, (startTimeline - trackStart) / fi);
      }
      if (fo > 0 && startTimeline > trackEnd - fo) {
        initGain = Math.min(initGain, Math.max(0.0001, (trackEnd - startTimeline) / fo));
      }

      if (startTimeline <= trackStart) {
        if (fi > 0) {
          bus.trackFade.gain.setValueAtTime(0.0001, Math.max(nowCtx, tStartCtx));
          bus.trackFade.gain.linearRampToValueAtTime(1, Math.max(nowCtx, tStartCtx) + fi);
        } else {
          bus.trackFade.gain.setValueAtTime(1, nowCtx);
        }
      } else {
        bus.trackFade.gain.setValueAtTime(initGain, nowCtx);
        if (fi > 0 && startTimeline < trackStart + fi) {
          bus.trackFade.gain.linearRampToValueAtTime(1, tStartCtx + fi);
        }
      }

      if (fo > 0) {
        const foStartTimeline = trackEnd - fo;
        const foStartCtx = baseCtxTime + (foStartTimeline - startTimeline);
        if (startTimeline < foStartTimeline) {
          bus.trackFade.gain.setValueAtTime(1, foStartCtx);
          bus.trackFade.gain.linearRampToValueAtTime(0.0001, tEndCtx);
        } else {
          bus.trackFade.gain.linearRampToValueAtTime(0.0001, tEndCtx);
        }
      }
    }
  }

  // Non-destructive Auto-Ducking Gain Automation (works identically in live playback & WAV/MP3 export)
  if (track.ducking && track.ducking.enabled && startTimeline < trackEnd - 0.02) {
    const duckStartTl = Math.max(startTimeline, trackStart);
    const duckDur = trackEnd - duckStartTl;
    const curve = getDuckingSlice(track.id, duckStartTl, trackEnd, track.ducking);
    if (curve && curve.length >= 2 && duckDur > 0.02) {
      const duckStartCtx = Math.max(nowCtx, baseCtxTime + (duckStartTl - startTimeline));
      try {
        bus.duckGain.gain.setValueCurveAtTime(curve, duckStartCtx, duckDur);
      } catch (e) {
        console.warn('Auto-ducking curve fallback:', e);
      }
    }
  }

  // Schedule each clip with per-clip Fade In/Out & BGM Overlap Crossfade
  for (let ci = 0; ci < track.clips.length; ci++) {
    const clip = track.clips[ci];
    const dur = clipDur(clip, spd);
    if (dur <= 0.001) continue;
    const cStart = clip.offset, cEnd = cStart + dur;
    if (startTimeline >= cEnd) continue;

    const src = ctx.createBufferSource();
    src.buffer = clip.sourceBuffer;
    src.playbackRate.value = spd;

    let when = baseCtxTime, bufOff = clip.trimStart, playBufDur = clip.trimEnd - clip.trimStart;
    if (startTimeline < cStart) {
      when = baseCtxTime + (cStart - startTimeline);
    } else {
      const localStart = startTimeline - cStart;
      bufOff = clip.trimStart + localStart * spd;
      playBufDur = Math.max(0.001, (clip.trimEnd - clip.trimStart) - localStart * spd);
    }

    let effIn = Math.max(clip.fadeIn || 0, clip.xfadeIn || 0) / spd;
    let effOut = Math.max(clip.fadeOut || 0, clip.xfadeOut || 0) / spd;
    if (effIn + effOut > dur) {
      const s = dur / (effIn + effOut);
      effIn *= s;
      effOut *= s;
    }

    if (effIn > 0.0005 || effOut > 0.0005) {
      const clipGain = ctx.createGain();
      const segStartCtx = baseCtxTime + (cStart - startTimeline);
      const segEndCtx = baseCtxTime + (cEnd - startTimeline);

      let initG = 1;
      if (effIn > 0 && startTimeline < cStart + effIn) {
        initG = startTimeline <= cStart ? 0.0001 : Math.max(0.0001, (startTimeline - cStart) / effIn);
      }
      if (effOut > 0 && startTimeline > cEnd - effOut) {
        initG = Math.min(initG, Math.max(0.0001, (cEnd - startTimeline) / effOut));
      }

      if (startTimeline <= cStart) {
        if (effIn > 0) {
          clipGain.gain.setValueAtTime(0.0001, Math.max(nowCtx, segStartCtx));
          clipGain.gain.linearRampToValueAtTime(1, Math.max(nowCtx, segStartCtx) + effIn);
        } else {
          clipGain.gain.setValueAtTime(1, nowCtx);
        }
      } else {
        clipGain.gain.setValueAtTime(initG, nowCtx);
        if (effIn > 0 && startTimeline < cStart + effIn) {
          clipGain.gain.linearRampToValueAtTime(1, segStartCtx + effIn);
        }
      }

      if (effOut > 0) {
        const foStartTl = cEnd - effOut;
        const foStartCtx = baseCtxTime + (foStartTl - startTimeline);
        if (startTimeline < foStartTl) {
          clipGain.gain.setValueAtTime(1, foStartCtx);
          clipGain.gain.linearRampToValueAtTime(0.0001, segEndCtx);
        } else {
          clipGain.gain.linearRampToValueAtTime(0.0001, segEndCtx);
        }
      }
      src.connect(clipGain);
      clipGain.connect(bus.input);
      extraNodes.push(clipGain);
    } else {
      src.connect(bus.input);
    }

    src.start(when, bufOff, playBufDur);
    sources.push(src);
  }
  return { trackId: track.id, bus, sources, extraNodes };
}

function stopLiveNodes() {
  for (const item of activeLiveNodes) {
    for (const s of item.sources) { try { s.stop(); } catch (_) {} try { s.disconnect(); } catch (_) {} }
    if (item.extraNodes) {
      for (const n of item.extraNodes) { try { n.disconnect(); } catch (_) {} }
    }
    if (item.bus) {
      if (item.bus.eqNodes) {
        for (const en of item.bus.eqNodes) { try { en.node.disconnect(); } catch (_) {} }
      }
      for (const k of ['bass', 'hp', 'peak', 'comp', 'trackFade', 'duckGain', 'vol']) {
        if (item.bus[k]) { try { item.bus[k].disconnect(); } catch (_) {} }
      }
    }
  }
  activeLiveNodes = [];
}

function updatePlayheadDOM() {
  const x = Math.round(playhead * pxPerSec);
  const tf = `translate3d(${x}px, 0, 0)`;
  rulerPlayhead.style.transform = tf;
  for (let i = 0; i < cachedPlayheads.length; i++) cachedPlayheads[i].style.transform = tf;
}

function seekToTime(sec) {
  if (!tracks.length) return;
  const total = getTotalDuration();
  playhead = Math.max(0, Math.min(total, sec));
  if (isPlaying) {
    startPlay();
  } else {
    updatePlayheadDOM();
    updateSelectionInputs();
    const tStr = `${fmtTime(playhead)} / ${fmtTime(total)}`;
    timeDisplay.textContent = tStr;
    lastTimeStr = tStr;
  }
  const viewW = cachedLanes[0]?.clientWidth || rulerScroll.clientWidth || 300;
  const phX = playhead * pxPerSec;
  if (phX < currentScrollLeft || phX > currentScrollLeft + viewW - 20) {
    setAllScrollLeft(Math.max(0, phX - viewW * 0.3));
  }
}

function seekByDelta(deltaSec) {
  if (!tracks.length) return;
  const cur = isPlaying ? (playStartPos + (audioCtx.currentTime - playStartCtx)) : playhead;
  seekToTime(cur + deltaSec);
}

function startPlay() {
  if (!tracks.length) return;
  ensureCtx();
  stopLiveNodes();
  const total = getTotalDuration();
  if (playhead >= total) playhead = 0;
  playStartCtx = audioCtx.currentTime;
  playStartPos = playhead;
  wasInView = true;

  for (const t of tracks) {
    if (isTrackAudible(t)) activeLiveNodes.push(scheduleTrackOnCtx(audioCtx, t, masterGain, playStartCtx, playhead));
  }
  isPlaying = true;
  updateToolbarState();
  startRaf();
}

function pausePlay() {
  if (!isPlaying) return;
  playhead = playStartPos + (audioCtx.currentTime - playStartCtx);
  stopLiveNodes();
  isPlaying = false;
  updateToolbarState();
  updateSelectionInputs();
  stopRaf();
  updatePlayheadDOM();
  vuCtx.clearRect(0, 0, vuCanvas.width, vuCanvas.height);
}

function stopPlay() {
  clearTimeout(restartDebounceTimer);
  restartDebounceTimer = null;
  stopLiveNodes();
  isPlaying = false;
  playhead = 0;
  if (tracks.length) setAllScrollLeft(0);
  updateToolbarState();
  updateSelectionInputs();
  stopRaf();
  updatePlayheadDOM();
  vuCtx.clearRect(0, 0, vuCanvas.width, vuCanvas.height);
}

function restartIfPlaying(useCurrentPlayhead = false) {
  if (isPlaying) {
    if (!useCurrentPlayhead) {
      playhead = playStartPos + (audioCtx.currentTime - playStartCtx);
    } else {
      playStartPos = playhead;
      if (audioCtx) playStartCtx = audioCtx.currentTime;
    }
    startPlay();
  }
}

function restartIfPlayingDebounced() {
  if (!isPlaying) return;
  clearTimeout(restartDebounceTimer);
  restartDebounceTimer = setTimeout(restartIfPlaying, 140);
}

function startRaf() {
  if (rafId) cancelAnimationFrame(rafId);
  const tick = () => {
    if (!isPlaying) return;
    playhead = playStartPos + (audioCtx.currentTime - playStartCtx);
    const total = getTotalDuration();
    if (playhead >= total) {
      if (typeof recState !== 'undefined' && recState.status === 'recording') {
        pausePlay();
        return;
      }
      if (isLooping && total > 0) { playhead = 0; setAllScrollLeft(0); startPlay(); return; }
      stopPlay();
      return;
    }
    const tStr = `${fmtTime(playhead)} / ${fmtTime(total)}`;
    if (tStr !== lastTimeStr) {
      timeDisplay.textContent = tStr;
      lastTimeStr = tStr;
    }
    const nowMs = performance.now();
    if (nowMs - lastCursorUiUpdate >= 100 && document.activeElement !== $('inCursor')) {
      $('inCursor').value = playhead.toFixed(2);
      lastCursorUiUpdate = nowMs;
    }
    updatePlayheadDOM();

    const viewW = cachedLanes[0]?.clientWidth || rulerScroll.clientWidth || 300;
    const phX = playhead * pxPerSec;
    if (wasInView && phX > currentScrollLeft + viewW - 24) {
      setAllScrollLeft(phX - viewW * 0.25);
    }
    wasInView = phX >= currentScrollLeft && phX <= currentScrollLeft + viewW;

    drawVu();
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

function stopRaf() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }

function drawVu() {
  if (!masterAnalyser || !vuDataArray) return;
  masterAnalyser.getByteTimeDomainData(vuDataArray);
  let sum = 0;
  for (let i = 0; i < vuDataArray.length; i++) { const v = (vuDataArray[i] - 128) / 128; sum += v * v; }
  const lvl = Math.min(1, Math.sqrt(sum / vuDataArray.length) * 2.6);
  const w = vuCanvas.width, h = vuCanvas.height;
  vuCtx.clearRect(0, 0, w, h);
  vuCtx.fillStyle = vuGrad;
  vuCtx.fillRect(0, 0, w * lvl, h);
}
