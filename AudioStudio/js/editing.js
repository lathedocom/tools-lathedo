'use strict';

/* ----------------------------------------------------------------------
   4. BUFFER HELPERS & 6 EDIT COMMANDS (WITH BUSY LOCK)
   ---------------------------------------------------------------------- */
function cloneBuffer(buf) {
  ensureCtx();
  const out = audioCtx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) out.getChannelData(ch).set(buf.getChannelData(ch));
  return out;
}

function sliceBuffer(buf, startSec, endSec) {
  ensureCtx();
  const sr = buf.sampleRate;
  const s0 = Math.max(0, Math.floor(startSec * sr));
  const s1 = Math.min(buf.length, Math.ceil(endSec * sr));
  const len = Math.max(1, s1 - s0);
  const out = audioCtx.createBuffer(buf.numberOfChannels, len, sr);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    out.getChannelData(ch).set(buf.getChannelData(ch).subarray(s0, Math.min(buf.length, s0 + len)));
  }
  return out;
}

// Extract in source time domain WITHOUT baking track.speed, preserving mono if all sources are mono
function extractRangeFromTrack(track, startT, endT) {
  ensureCtx();
  const dur = endT - startT;
  if (dur <= 0.002) return null;
  const spd = track.speed || 1;
  const sr = audioCtx.sampleRate;
  const len = Math.max(1, Math.round(dur * spd * sr));

  let numCh = 1;
  for (const clip of track.clips) {
    const cStart = clip.offset, cEnd = cStart + clipDur(clip, spd);
    if (Math.min(endT, cEnd) > Math.max(startT, cStart) && clip.sourceBuffer.numberOfChannels > 1) {
      numCh = 2;
      break;
    }
  }

  const out = audioCtx.createBuffer(numCh, len, sr);
  const outL = out.getChannelData(0);
  const outR = numCh > 1 ? out.getChannelData(1) : null;

  for (const clip of track.clips) {
    const cStart = clip.offset;
    const cEnd = clip.offset + clipDur(clip, spd);
    const ovStart = Math.max(startT, cStart);
    const ovEnd = Math.min(endT, cEnd);
    if (ovEnd <= ovStart) continue;

    const srcBuf = clip.sourceBuffer;
    const srcL = srcBuf.getChannelData(0);
    const srcR = srcBuf.numberOfChannels > 1 ? srcBuf.getChannelData(1) : srcL;
    const ratio = srcBuf.sampleRate / sr;

    const dstOffset = Math.floor((ovStart - startT) * spd * sr);
    const count = Math.floor((ovEnd - ovStart) * spd * sr);
    const srcTimeStart = clip.trimStart + (ovStart - cStart) * spd;

    for (let i = 0; i < count; i++) {
      const dstIdx = dstOffset + i;
      if (dstIdx >= len) break;
      const idx0 = Math.floor((srcTimeStart * srcBuf.sampleRate) + i * ratio);
      if (idx0 >= 0 && idx0 < srcBuf.length) {
        outL[dstIdx] += srcL[idx0];
        if (outR) outR[dstIdx] += srcR[idx0];
      }
    }
  }
  return out;
}

function getActiveTrack() {
  return tracks.find(t => t.id === (selection.trackId || activeTrackId)) || tracks[0] || null;
}

function hasSelectionRange() {
  return selection.trackId !== null && (selection.end - selection.start) > 0.005;
}

function findClipAtTime(track, t) {
  if (!track || !track.clips.length) return null;
  const spd = track.speed || 1;
  return track.clips.find(c => t >= c.offset && t <= c.offset + clipDur(c, spd)) || track.clips[0];
}

function removeRangeAndShiftLeft(track, startT, endT) {
  const cutLen = endT - startT;
  const spd = track.speed || 1;
  const newClips = [];
  for (const clip of track.clips) {
    const cStart = clip.offset;
    const cEnd = clip.offset + clipDur(clip, spd);
    if (cEnd <= startT) {
      newClips.push(clip);
    } else if (cStart >= endT) {
      newClips.push({ ...clip, offset: Math.max(0, clip.offset - cutLen) });
    } else {
      if (cStart < startT) {
        const newEnd = clip.trimStart + (startT - cStart) * spd;
        const newSrcDur = Math.max(0, newEnd - clip.trimStart);
        newClips.push({ ...clip, trimEnd: newEnd, xfadeOut: 0, fadeIn: Math.min(clip.fadeIn || 0, newSrcDur), fadeOut: 0 });
      }
      if (cEnd > endT) {
        const newStart = clip.trimStart + (endT - cStart) * spd;
        const newSrcDur = Math.max(0, clip.trimEnd - newStart);
        newClips.push({ ...clip, id: nextClipId++, trimStart: newStart, offset: startT, xfadeIn: 0, fadeIn: 0, fadeOut: Math.min(clip.fadeOut || 0, newSrcDur) });
      }
    }
  }
  track.clips = newClips;
}

async function cmdCut() {
  if (busy) return;
  const track = getActiveTrack();
  if (!track || !hasSelectionRange()) { toast('Hãy chọn vùng âm thanh cần Cắt.', 'error'); return; }
  busy = true;
  try {
    const buf = extractRangeFromTrack(track, selection.start, selection.end);
    if (!buf) return;
    const bufId = await registerBufferAsync(buf);
    pushHistory();
    clipboard = { buffer: buf, bufferId: bufId, name: `${track.name} (Cut)` };
    removeRangeAndShiftLeft(track, selection.start, selection.end);
    playhead = selection.start;
    playStartPos = playhead;
    if (audioCtx) playStartCtx = audioCtx.currentTime;
    selection = { trackId: track.id, start: selection.start, end: selection.start };
    gcBufferAndPeakCache();
    restartIfPlaying(true);
    renderAll();
    toast('Đã Cắt (Cut) vào Clipboard & dịch trái.', 'success');
  } finally {
    busy = false;
  }
}

function cmdDelete() {
  if (busy) return;
  const track = getActiveTrack();
  if (!track || !hasSelectionRange()) { toast('Hãy chọn vùng âm thanh cần Xóa.', 'error'); return; }
  pushHistory();
  removeRangeAndShiftLeft(track, selection.start, selection.end);
  playhead = selection.start;
  playStartPos = playhead;
  if (audioCtx) playStartCtx = audioCtx.currentTime;
  selection = { trackId: track.id, start: selection.start, end: selection.start };
  gcBufferAndPeakCache();
  restartIfPlaying(true);
  renderAll();
  toast('Đã Xóa vùng chọn (giữ nguyên Clipboard).', 'success');
}

async function cmdCopy() {
  if (busy) return;
  const track = getActiveTrack();
  if (!track || !hasSelectionRange()) { toast('Hãy chọn vùng cần Sao chép.', 'error'); return; }
  busy = true;
  try {
    const buf = extractRangeFromTrack(track, selection.start, selection.end);
    if (!buf) return;
    const bufId = await registerBufferAsync(buf);
    clipboard = { buffer: buf, bufferId: bufId, name: `${track.name} (Copy)` };
    gcBufferAndPeakCache();
    updateToolbarState();
    toast(`Đã Sao chép (${(buf.duration / (track.speed || 1)).toFixed(2)}s) vào Clipboard.`, 'success');
  } finally {
    busy = false;
  }
}

function cmdPaste() {
  if (busy) return;
  const track = getActiveTrack();
  if (!track || !clipboard) { toast('Clipboard đang trống.', 'error'); return; }
  busy = true;
  try {
    pushHistory();
    const spd = track.speed || 1;
    const pastePos = hasSelectionRange() ? selection.start : playhead;
    const pasteDur = clipboard.buffer.duration / spd;

    if (hasSelectionRange()) removeRangeAndShiftLeft(track, selection.start, selection.end);

    const newClips = [];
    for (const clip of track.clips) {
      const cStart = clip.offset;
      const cEnd = clip.offset + clipDur(clip, spd);
      if (cEnd <= pastePos + 0.0001) {
        newClips.push(clip);
      } else if (cStart >= pastePos - 0.0001) {
        newClips.push({ ...clip, offset: clip.offset + pasteDur });
      } else {
        const splitLocal = (pastePos - cStart) * spd;
        newClips.push({ ...clip, trimEnd: clip.trimStart + splitLocal, xfadeOut: 0, fadeOut: 0, fadeIn: Math.min(clip.fadeIn || 0, splitLocal) });
        const rightDur = Math.max(0, (clip.trimEnd - clip.trimStart) - splitLocal);
        newClips.push({ ...clip, id: nextClipId++, trimStart: clip.trimStart + splitLocal, offset: pastePos + pasteDur, xfadeIn: 0, fadeIn: 0, fadeOut: Math.min(clip.fadeOut || 0, rightDur) });
      }
    }
    const pasted = {
      id: nextClipId++,
      bufferId: clipboard.bufferId,
      name: clipboard.name,
      sourceBuffer: clipboard.buffer,
      trimStart: 0,
      trimEnd: clipboard.buffer.duration,
      offset: pastePos,
      xfadeIn: 0,
      xfadeOut: 0,
      fadeIn: 0,
      fadeOut: 0
    };
    newClips.push(pasted);
    newClips.sort((a, b) => a.offset - b.offset);
    track.clips = newClips;
    activeClipId = pasted.id;
    selection = { trackId: track.id, start: pastePos, end: pastePos + pasteDur };
    playhead = pastePos;
    playStartPos = playhead;
    if (audioCtx) playStartCtx = audioCtx.currentTime;
    gcBufferAndPeakCache();
    restartIfPlaying(true);
    renderAll();
    toast('Đã Dán (Paste) từ Clipboard.', 'success');
  } finally {
    busy = false;
  }
}

function cmdTrim() {
  if (busy) return;
  const track = getActiveTrack();
  if (!track || !hasSelectionRange()) { toast('Hãy chọn vùng cần giữ lại để Trim.', 'error'); return; }
  const spd = track.speed || 1;
  const cropped = [];
  for (const clip of track.clips) {
    const cStart = clip.offset;
    const cEnd = clip.offset + clipDur(clip, spd);
    const ovStart = Math.max(selection.start, cStart);
    const ovEnd = Math.min(selection.end, cEnd);
    if (ovEnd > ovStart + 0.002) {
      const dL = (ovStart - cStart) * spd;
      const nDur = (ovEnd - ovStart) * spd;
      const cutLeft = ovStart > cStart + 0.001;
      const cutRight = ovEnd < cEnd - 0.001;
      cropped.push({
        ...clip,
        trimStart: clip.trimStart + dL,
        trimEnd: clip.trimStart + dL + nDur,
        offset: ovStart,
        xfadeIn: cutLeft ? 0 : (clip.xfadeIn || 0),
        xfadeOut: cutRight ? 0 : (clip.xfadeOut || 0),
        fadeIn: cutLeft ? 0 : Math.min(clip.fadeIn || 0, nDur),
        fadeOut: cutRight ? 0 : Math.min(clip.fadeOut || 0, nDur)
      });
    }
  }
  if (!cropped.length) { toast('Không có clip nào nằm trong vùng chọn.', 'error'); return; }
  pushHistory();
  const shift = Math.min(...cropped.map(c => c.offset)) - selection.start;
  track.clips = cropped.map(c => ({ ...c, offset: Math.max(0, c.offset - shift) }));
  track.clips.sort((a, b) => a.offset - b.offset);
  if (track.clips.length) {
    track.clips[0].xfadeIn = 0;
    track.clips[track.clips.length - 1].xfadeOut = 0;
  }
  activeClipId = track.clips[0].id;
  gcBufferAndPeakCache();
  restartIfPlaying();
  renderAll();
  toast('Đã Trim chỉ giữ vùng chọn!', 'success');
}

function cmdSplit() {
  if (busy) return;
  const track = getActiveTrack();
  if (!track) return;
  const spd = track.speed || 1;
  const pts = hasSelectionRange() ? [selection.start, selection.end] : [playhead];
  let canSplit = false;
  for (const pt of pts) {
    for (const clip of track.clips) {
      const cStart = clip.offset, cEnd = cStart + clipDur(clip, spd);
      if (pt > cStart + 0.02 && pt < cEnd - 0.02) { canSplit = true; break; }
    }
    if (canSplit) break;
  }
  if (!canSplit) { toast('Đặt Playhead hoặc vùng chọn bên trong clip để Tách.', 'error'); return; }

  pushHistory();
  let count = 0;
  for (const pt of pts) {
    const next = [];
    for (const clip of track.clips) {
      const cStart = clip.offset, cEnd = cStart + clipDur(clip, spd);
      if (pt > cStart + 0.02 && pt < cEnd - 0.02) {
        const local = (pt - cStart) * spd;
        const rightDur = Math.max(0, (clip.trimEnd - clip.trimStart) - local);
        next.push({ ...clip, trimEnd: clip.trimStart + local, xfadeOut: 0, fadeOut: 0, fadeIn: Math.min(clip.fadeIn || 0, local) });
        next.push({ ...clip, id: nextClipId++, name: `${clip.name} (Tách)`, trimStart: clip.trimStart + local, offset: pt, xfadeIn: 0, fadeIn: 0, fadeOut: Math.min(clip.fadeOut || 0, rightDur) });
        count++;
      } else {
        next.push(clip);
      }
    }
    track.clips = next;
  }
  restartIfPlaying();
  renderAll();
  toast(`Đã tách clip (${count} điểm tách).`, 'success');
}

/* ----------------------------------------------------------------------
   REMOVE SILENCE / JUMP CUT (PEAK-CACHE FAST ANALYZER + NON-DESTRUCTIVE CUT)
   ---------------------------------------------------------------------- */
function getTrackPeakAtRange(track, t0, t1) {
  const spd = track.speed || 1;
  let peak = 0;
  for (const clip of track.clips) {
    const dur = clipDur(clip, spd);
    if (dur <= 0.001) continue;
    const cStart = clip.offset;
    const cEnd = cStart + dur;
    const ovStart = Math.max(t0, cStart);
    const ovEnd = Math.min(t1, cEnd);
    if (ovEnd <= ovStart) continue;

    const sr = clip.sourceBuffer.sampleRate;
    const srcStart = clip.trimStart + (ovStart - cStart) * spd;
    const srcEnd = clip.trimStart + (ovEnd - cStart) * spd;
    const cache = peakCache.get(clip.bufferId);
    if (cache) {
      const spanSamples = (srcEnd - srcStart) * sr;
      const step = (spanSamples >= 8192 && cache[4096]) ? 4096
        : (spanSamples >= 1024 && cache[512]) ? 512
        : 64;
      const lvl = cache[step];
      if (lvl) {
        const { mins, maxs, count } = lvl;
        const i0 = Math.max(0, Math.floor((srcStart * sr) / step));
        const i1 = Math.min(count - 1, Math.ceil((srcEnd * sr) / step));
        for (let i = i0; i <= i1; i++) {
          const a = Math.max(Math.abs(mins[i]), Math.abs(maxs[i]));
          if (a > peak) peak = a;
        }
      }
    } else {
      const data = clip.sourceBuffer.getChannelData(0);
      const s0 = Math.max(0, Math.floor(srcStart * sr));
      const s1 = Math.min(data.length - 1, Math.ceil(srcEnd * sr));
      const step = Math.max(1, Math.floor((s1 - s0) / 32));
      for (let i = s0; i <= s1; i += step) {
        const a = Math.abs(data[i]);
        if (a > peak) peak = a;
      }
    }
  }
  return peak;
}

function analyzeSilenceSegments(track, rangeStart, rangeEnd, opts) {
  const empty = { cuts: [], count: 0, totalSaved: 0, origDur: Math.max(0, rangeEnd - rangeStart) };
  if (!track || !track.clips.length || rangeEnd <= rangeStart + 0.05) return empty;

  const thresholdLin = Math.pow(10, (Number(opts.thresholdDb) || -38) / 20);
  const minSilence = Math.max(0.1, Number(opts.minSilenceSec) || 0.4);
  const padding = Math.max(0, Number(opts.paddingSec) || 0.08);
  const keepGap = Math.max(0, Number(opts.keepGapSec) || 0.05);
  const frameSec = 0.015;
  const totalFrames = Math.ceil((rangeEnd - rangeStart) / frameSec);

  const rawSilent = [];
  let inSil = false;
  let silStart = rangeStart;

  for (let i = 0; i < totalFrames; i++) {
    const t0 = rangeStart + i * frameSec;
    const t1 = Math.min(rangeEnd, t0 + frameSec);
    const pk = getTrackPeakAtRange(track, t0, t1);
    const isSil = pk < thresholdLin;
    if (isSil && !inSil) {
      inSil = true;
      silStart = t0;
    } else if (!isSil && inSil) {
      inSil = false;
      if (t0 - silStart >= minSilence) rawSilent.push({ start: silStart, end: t0 });
    }
  }
  if (inSil && (rangeEnd - silStart) >= minSilence) {
    rawSilent.push({ start: silStart, end: rangeEnd });
  }

  const cuts = [];
  let totalSaved = 0;
  for (const seg of rawSilent) {
    const isLeading = seg.start <= rangeStart + 0.02;
    const isTrailing = seg.end >= rangeEnd - 0.02;
    const cutStart = isLeading ? seg.start : (seg.start + padding);
    const cutEnd = isTrailing ? seg.end : (seg.end - padding - keepGap);
    if (cutEnd - cutStart > 0.03) {
      cuts.push({ start: cutStart, end: cutEnd });
      totalSaved += (cutEnd - cutStart);
    }
  }
  return { cuts, count: cuts.length, totalSaved, origDur: rangeEnd - rangeStart };
}

function applyRemoveSilence(track, cuts, fadeMs = 15) {
  if (!track || !cuts || !cuts.length) return 0;
  pushHistory();
  const spd = track.speed || 1;
  const fadeSrc = Math.max(0, (Number(fadeMs) || 0) / 1000) * spd;

  // Apply from right to left so earlier timestamps remain valid
  const sorted = cuts.slice().sort((a, b) => b.start - a.start);
  for (const cut of sorted) {
    removeRangeAndShiftLeft(track, cut.start, cut.end);
    if (fadeSrc > 0.001) {
      for (const c of track.clips) {
        const cDur = clipDur(c, spd);
        const cSrcDur = c.trimEnd - c.trimStart;
        const maxF = Math.min(fadeSrc, cSrcDur * 0.35);
        if (Math.abs((c.offset + cDur) - cut.start) < 0.015) {
          c.fadeOut = Math.max(c.fadeOut || 0, maxF);
        }
        if (Math.abs(c.offset - cut.start) < 0.015) {
          c.fadeIn = Math.max(c.fadeIn || 0, maxF);
        }
      }
    }
  }
  track.clips.sort((a, b) => a.offset - b.offset);
  const totalSaved = sorted.reduce((acc, c) => acc + (c.end - c.start), 0);
  if (hasSelectionRange() && selection.trackId === track.id) {
    selection.end = Math.max(selection.start, selection.end - totalSaved);
  }
  const newTot = getTotalDuration();
  if (playhead > newTot) playhead = Math.max(0, newTot);
  gcBufferAndPeakCache();
  renderAll();
  restartIfPlaying(true);
  return sorted.length;
}
