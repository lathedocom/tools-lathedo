'use strict';

/* ----------------------------------------------------------------------
   10. EFFECTS & SMART TOOLS MODAL (11 TABS: 8 DSP + 5-BAND EQ + SILENCE + DUCKING)
   ---------------------------------------------------------------------- */
let currentFx = 'reverb';
const fxState = {
  reverb: { preset: 'Phòng khách', ...REVERB_PRESETS['Phòng khách'] },
  distortion: { mode: 'Soft Overdrive', drive: 45, threshold: 50, tone: 75, makeup: 0 },
  compressor: { threshold: -18, ratio: 4, attack: 0.01, release: 0.2, makeup: 2 },
  tempo: { percent: 0 },
  pitch: { semitones: 0 },
  denoise: { reductionDb: 18, sensitivity: 1.5, smoothing: 2, humFreq: 0, deHiss: false, deHissFreq: 10000 },
  delay: { delayType: 'Regular', delayTime: 0.3, decay: 0.5, repeats: 4, pitchPerEcho: 0, extend: true },
  echo: { delayTime: 0.28, decay: 0.45 },
  eq5: { preset: 'Phẳng (Reset)', ...createDefaultEq() },
  silence: { thresholdDb: -38, minSilenceSec: 0.4, paddingSec: 0.08, keepGapSec: 0.05, fadeMs: 15 },
  ducking: { targetTrackId: null, ...createDefaultDucking() }
};

function getTrackTimeBounds(track) {
  if (!track || !track.clips.length) return { start: 0, end: 0 };
  const spd = track.speed || 1;
  let s = Infinity, e = 0;
  for (const c of track.clips) {
    const d = clipDur(c, spd);
    if (d <= 0.001) continue;
    if (c.offset < s) s = c.offset;
    if (c.offset + d > e) e = c.offset + d;
  }
  return s === Infinity ? { start: 0, end: 0 } : { start: s, end: e };
}

function getTargetAudioForFx() {
  const track = getActiveTrack();
  if (!track) return null;
  if (hasSelectionRange()) {
    return { mode: 'selection', track, start: selection.start, end: selection.end, buffer: extractRangeFromTrack(track, selection.start, selection.end) };
  }
  const clip = track.clips.find(c => c.id === activeClipId) || findClipAtTime(track, playhead);
  if (!clip) return null;
  return { mode: 'clip', track, clip, buffer: sliceBuffer(clip.sourceBuffer, clip.trimStart, clip.trimEnd) };
}

function syncFxStateFromActiveTrack() {
  const track = getActiveTrack();
  if (track && track.eq) {
    fxState.eq5 = { preset: fxState.eq5.preset || 'Phẳng (Reset)', ...track.eq };
  }
  const bgmTrack = tracks.find(t => t.isBgm) || track;
  if (bgmTrack) {
    if (!bgmTrack.ducking) bgmTrack.ducking = createDefaultDucking();
    fxState.ducking = { targetTrackId: bgmTrack.id, ...bgmTrack.ducking };
  }
}

function openFxModal(initialTab = null) {
  if (isPlaying) pausePlay();
  if (!tracks.length) { toast('Chưa có track âm thanh nào.', 'error'); return; }
  if (initialTab && fxState[initialTab]) {
    currentFx = initialTab;
    $('fxSidebar').querySelectorAll('.fx-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.fx === currentFx);
    });
  }
  syncFxStateFromActiveTrack();
  updateFxFooterForCurrentTab();
  renderFxPanel();
  $('fxModalOverlay').classList.add('show');
}

function closeFxModal() { stopFxPreview(); $('fxModalOverlay').classList.remove('show'); }

function stopFxPreview() {
  if (previewSource) {
    try { previewSource.stop(); } catch (_) {}
    try { previewSource.disconnect(); } catch (_) {}
    previewSource = null;
  }
  $('btnFxPreview').innerHTML = '<svg class="ic ic-sm"><use href="#ic-play"/></svg> Nghe thử';
}

function updateFxFooterForCurrentTab() {
  const target = getTargetAudioForFx();
  const track = getActiveTrack();
  const prevBtn = $('btnFxPreview');
  const applyBtn = $('btnFxApply');

  if (currentFx === 'silence') {
    const scope = hasSelectionRange()
      ? `Vùng chọn (${(selection.end - selection.start).toFixed(2)}s)`
      : `Toàn bộ track "${track ? track.name : ''}"`;
    $('fxTargetInfo').textContent = `Quét khoảng lặng trên: ${scope}`;
    prevBtn.style.display = 'inline-flex';
    applyBtn.innerHTML = '<svg class="ic ic-sm"><use href="#ic-cut"/></svg> Cắt khoảng lặng';
  } else if (currentFx === 'ducking') {
    const dt = tracks.find(t => t.id === fxState.ducking.targetTrackId) || track;
    $('fxTargetInfo').textContent = `Auto-Ducking không phá hủy cho: "${dt ? dt.name : ''}"`;
    prevBtn.style.display = 'none';
    applyBtn.innerHTML = '<svg class="ic ic-sm"><use href="#ic-check"/></svg> Lưu & Áp dụng';
  } else if (currentFx === 'eq5') {
    $('fxTargetInfo').textContent = fxState.eq5.enabled
      ? `EQ trực tiếp đang BẬT trên track "${track ? track.name : ''}" (hoặc bấm Áp dụng để ghi cứng vào clip)`
      : (target && target.mode === 'selection'
        ? `Áp dụng cho: Vùng chọn (${(target.end - target.start).toFixed(2)}s)`
        : `Áp dụng cho: Toàn bộ clip "${target && target.clip ? target.clip.name : ''}"`);
    prevBtn.style.display = 'inline-flex';
    applyBtn.innerHTML = '<svg class="ic ic-sm"><use href="#ic-check"/></svg> Ghi vào clip';
  } else {
    $('fxTargetInfo').textContent = target && target.mode === 'selection'
      ? `Áp dụng cho: Vùng chọn (${(target.end - target.start).toFixed(2)}s)`
      : `Áp dụng cho: Toàn bộ clip "${target && target.clip ? target.clip.name : ''}"`;
    prevBtn.style.display = 'inline-flex';
    applyBtn.innerHTML = '<svg class="ic ic-sm"><use href="#ic-check"/></svg> Áp dụng';
  }
}

function sliderHtml(key, label, min, max, step, val, unit = '', disabled = false) {
  return `<div class="fx-param" style="${disabled ? 'opacity:0.42;' : ''}"><div class="fx-param-head"><span>${label}</span><span class="fx-param-val" id="fxv-${key}">${val}${unit}</span></div><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-fxk="${key}" data-unit="${unit}" ${disabled ? 'disabled' : ''} /></div>`;
}

let eqPreviewRig = null;
function getEqPreviewRig() {
  const ac = ensureCtx();
  if (eqPreviewRig && eqPreviewRig.ctx === ac) return eqPreviewRig;
  const nPts = 140;
  const logMin = Math.log10(30), logMax = Math.log10(16000);
  const freqs = new Float32Array(nPts);
  for (let i = 0; i < nPts; i++) {
    freqs[i] = Math.pow(10, logMin + (i / (nPts - 1)) * (logMax - logMin));
  }
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.Q.value = 0.707;
  const low = ac.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 80;
  const lowMid = ac.createBiquadFilter(); lowMid.type = 'peaking'; lowMid.frequency.value = 220; lowMid.Q.value = 1.1;
  const mid = ac.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 500; mid.Q.value = 1.4;
  const presence = ac.createBiquadFilter(); presence.type = 'peaking'; presence.frequency.value = 2500; presence.Q.value = 1.1;
  const high = ac.createBiquadFilter(); high.type = 'highshelf'; high.frequency.value = 6000;
  eqPreviewRig = {
    ctx: ac, nPts, logMin, logMax, freqs,
    totalMag: new Float32Array(nPts),
    mag: new Float32Array(nPts),
    phase: new Float32Array(nPts),
    hp, low, lowMid, mid, presence, high
  };
  return eqPreviewRig;
}

function drawEqCurveCanvas(eq) {
  const cv = $('eqCurveCanvas');
  if (!cv) return;
  const ctx2d = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  ctx2d.fillStyle = '#0d0f14';
  ctx2d.fillRect(0, 0, w, h);

  ctx2d.lineWidth = 1;
  for (const db of [-12, -6, 0, 6, 12]) {
    const y = h / 2 - (db / 16) * (h / 2 - 8);
    ctx2d.beginPath();
    ctx2d.moveTo(0, y); ctx2d.lineTo(w, y);
    ctx2d.strokeStyle = db === 0 ? '#384158' : '#1c2233';
    ctx2d.stroke();
  }

  try {
    const rig = getEqPreviewRig();
    const { nPts, logMin, logMax, freqs, totalMag, mag, phase } = rig;
    const labelFreqs = [60, 120, 250, 500, 1000, 2500, 6000, 12000];
    ctx2d.fillStyle = '#64748b';
    ctx2d.font = '10px ui-monospace, monospace';
    for (const f of labelFreqs) {
      const x = ((Math.log10(f) - logMin) / (logMax - logMin)) * w;
      ctx2d.beginPath(); ctx2d.moveTo(x, 0); ctx2d.lineTo(x, h);
      ctx2d.strokeStyle = '#1a2030'; ctx2d.stroke();
      ctx2d.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, Math.min(w - 22, x + 2), h - 4);
    }

    totalMag.fill(1);
    const lowCut = Number(eq.lowCut) || 0;
    const activeNodes = [rig.low, rig.lowMid, rig.mid, rig.presence, rig.high];
    rig.low.gain.value = Number(eq.low) || 0;
    rig.lowMid.gain.value = Number(eq.lowMid) || 0;
    rig.mid.gain.value = Number(eq.mid) || 0;
    rig.presence.gain.value = Number(eq.presence) || 0;
    rig.high.gain.value = Number(eq.high) || 0;
    if (lowCut > 0) {
      rig.hp.frequency.value = lowCut;
      activeNodes.unshift(rig.hp);
    }

    for (let n = 0; n < activeNodes.length; n++) {
      activeNodes[n].getFrequencyResponse(freqs, mag, phase);
      for (let i = 0; i < nPts; i++) totalMag[i] *= mag[i];
    }

    const grad = ctx2d.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#7fb2ff');
    grad.addColorStop(1, '#c9a6ff');

    ctx2d.beginPath();
    for (let i = 0; i < nPts; i++) {
      const db = Math.max(-16, Math.min(16, 20 * Math.log10(Math.max(1e-5, totalMag[i]))));
      const x = (i / (nPts - 1)) * w;
      const y = h / 2 - (db / 16) * (h / 2 - 8);
      if (i === 0) ctx2d.moveTo(x, y);
      else ctx2d.lineTo(x, y);
    }
    ctx2d.strokeStyle = grad;
    ctx2d.lineWidth = 2.4;
    ctx2d.stroke();
  } catch (_) {}
}

function updateLiveTrackEq(track) {
  if (!track) return;
  track.eq = {
    enabled: !!fxState.eq5.enabled,
    lowCut: Number(fxState.eq5.lowCut) || 0,
    low: Number(fxState.eq5.low) || 0,
    lowMid: Number(fxState.eq5.lowMid) || 0,
    mid: Number(fxState.eq5.mid) || 0,
    presence: Number(fxState.eq5.presence) || 0,
    high: Number(fxState.eq5.high) || 0
  };
  hasUnsavedChanges = true;
  const live = activeLiveNodes.find(n => n.trackId === track.id);
  if (live && live.bus && live.bus.eqNodes && track.eq.enabled) {
    const map = { low: track.eq.low, lowMid: track.eq.lowMid, mid: track.eq.mid, presence: track.eq.presence, high: track.eq.high };
    for (const item of live.bus.eqNodes) {
      if (item.key in map) {
        item.node.gain.setTargetAtTime(map[item.key], audioCtx.currentTime, 0.015);
      }
    }
  }
}

function getSilenceRangeForActiveTrack() {
  const track = getActiveTrack();
  if (!track) return { track: null, start: 0, end: 0 };
  if (hasSelectionRange() && selection.trackId === track.id) {
    return { track, start: selection.start, end: selection.end };
  }
  const b = getTrackTimeBounds(track);
  return { track, start: b.start, end: b.end };
}

function refreshSilenceStatsBox() {
  const box = $('silenceStatsBox');
  if (!box) return;
  const { track, start, end } = getSilenceRangeForActiveTrack();
  if (!track || end <= start + 0.05) {
    box.textContent = 'Không tìm thấy nội dung âm thanh trên track hiện tại.';
    return;
  }
  const res = analyzeSilenceSegments(track, start, end, fxState.silence);
  if (res.count === 0) {
    box.innerHTML = 'Không phát hiện khoảng lặng nào phù hợp ngưỡng hiện tại. Hãy tăng ngưỡng (dB) hoặc giảm độ dài tối thiểu.';
  } else {
    const pct = res.origDur > 0 ? Math.round((res.totalSaved / res.origDur) * 100) : 0;
    box.innerHTML = `Tìm thấy <strong style="color:var(--accent-blue);">${res.count} khoảng lặng</strong> • Cắt gọn <strong style="color:var(--success);">${res.totalSaved.toFixed(2)}s</strong> (~${pct}% thời lượng).`;
  }
}

function renderFxPanel() {
  const box = $('fxContent'), st = fxState[currentFx];
  updateFxFooterForCurrentTab();
  let html = '';

  if (currentFx === 'reverb') {
    const opts = Object.keys(REVERB_PRESETS).map(k => `<option value="${k}" ${st.preset === k ? 'selected' : ''}>${k}</option>`).join('');
    html = `
      <div class="fx-desc">Mô phỏng không gian thực (Freeverb) với 10 preset phòng mẫu, PRNG cố định (Preview khớp Apply) và xuất đủ toàn bộ đuôi vang.</div>
      <div class="fx-param"><div class="fx-param-head"><span>Preset không gian mẫu</span></div><select class="fx-select" id="reverbPresetSel">${opts}</select></div>
      <div class="fx-grid">
        ${sliderHtml('roomSize', 'Room Size', 0, 100, 1, st.roomSize, '%')}
        ${sliderHtml('preDelay', 'Pre-delay', 0, 150, 1, st.preDelay, 'ms')}
        ${sliderHtml('reverb', 'Reverberance', 0, 100, 1, st.reverb, '%')}
        ${sliderHtml('damping', 'Damping', 0, 100, 1, st.damping, '%')}
        ${sliderHtml('toneLow', 'Tone Low', 0, 100, 1, st.toneLow, '%')}
        ${sliderHtml('toneHigh', 'Tone High', 0, 100, 1, st.toneHigh, '%')}
        ${sliderHtml('wetGain', 'Wet Gain', -24, 12, 1, st.wetGain, 'dB')}
        ${sliderHtml('dryGain', 'Dry Gain', -24, 12, 1, st.dryGain, 'dB')}
        ${sliderHtml('width', 'Stereo Width', 0, 100, 1, st.width, '%')}
        <div class="fx-param" style="justify-content:center;"><label class="fx-check-row"><input type="checkbox" id="fxWetOnly" ${st.wetOnly ? 'checked' : ''} /> Wet Only (Chỉ tiếng vang)</label></div>
      </div>`;
  } else if (currentFx === 'distortion') {
    const opts = DIST_MODES.map(m => `<option value="${m}" ${st.mode === m ? 'selected' : ''}>${m}</option>`).join('');
    const usesTh = DIST_THRESHOLD_MODES.has(st.mode);
    html = `
      <div class="fx-desc">Bộ biến dạng sóng âm 11-trong-1 tách riêng <strong>Threshold</strong> (áp dụng cho Hard/Soft Clipping, Expand &amp; Compress, Leveller, Hard Limiter) &amp; <strong>Tone</strong>, tích hợp lọc High-pass 20Hz khử DC offset.</div>
      <div class="fx-param"><div class="fx-param-head"><span>Chế độ Distortion (11 loại)</span></div><select class="fx-select" id="distModeSel">${opts}</select></div>
      <div class="fx-grid">
        ${sliderHtml('drive', 'Drive', 0, 100, 1, st.drive, '%')}
        ${sliderHtml('threshold', usesTh ? 'Threshold (Ngưỡng cắt)' : 'Threshold (Không dùng)', 5, 100, 1, st.threshold, '%', !usesTh)}
        ${sliderHtml('tone', 'Tone (Lowpass)', 5, 100, 1, st.tone, '%')}
        ${sliderHtml('makeup', 'Makeup Gain', -18, 18, 1, st.makeup, 'dB')}
      </div>`;
  } else if (currentFx === 'compressor') {
    html = `
      <div class="fx-desc">Nén động (Audio Compression) giảm đỉnh quá lớn và làm đều giọng nói.</div>
      <div class="fx-grid">
        ${sliderHtml('threshold', 'Threshold', -50, 0, 1, st.threshold, 'dB')}
        ${sliderHtml('ratio', 'Ratio', 1, 20, 0.5, st.ratio, ':1')}
        ${sliderHtml('attack', 'Attack', 0.001, 0.2, 0.002, st.attack, 's')}
        ${sliderHtml('release', 'Release', 0.05, 1.0, 0.02, st.release, 's')}
        ${sliderHtml('makeup', 'Makeup Gain', -6, 18, 0.5, st.makeup, 'dB')}
      </div>`;
  } else if (currentFx === 'tempo') {
    html = `
      <div class="fx-desc">Đổi tốc độ (-50% đến +100%) bằng thuật toán <strong>WSOLA chạy trên Web Worker</strong> (không đơ UI với file dài), giữ nguyên cao độ giọng nói & nhạc cụ.</div>
      <div class="fx-grid">${sliderHtml('percent', 'Thay đổi tốc độ', -50, 100, 5, st.percent, '%')}</div>`;
  } else if (currentFx === 'pitch') {
    html = `
      <div class="fx-desc">Dịch cao độ (-12 đến +12 bán cung) chạy trên <strong>Web Worker</strong> với nội suy bậc ba <strong>Catmull-Rom Cubic</strong> cho âm thanh sạch hơn và giữ nguyên độ dài gốc.</div>
      <div class="fx-grid">${sliderHtml('semitones', 'Bán cung (Semitones)', -12, 12, 1, st.semitones, ' st')}</div>`;
  } else if (currentFx === 'denoise') {
    html = `
      <div class="fx-desc">Chạy <strong>FFT Spectral Subtraction trên Web Worker</strong> mượt mà với file dài. Bước 1: Chọn đoạn tạp âm (≥ 50ms) → bấm <strong>Lấy mẫu tạp âm</strong>. Bước 2: Chọn vùng cần lọc → bấm <strong>Áp dụng</strong>.</div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
        <button id="btnGetNoise" class="btn btn-soft">Lấy mẫu tạp âm (FFT)</button>
        <span style="font-size:0.78rem;color:var(--text-sub);">${noiseProfile ? 'Đã sẵn sàng mẫu tạp âm ✓' : 'Chưa lấy mẫu tạp âm'}</span>
      </div>
      <div class="fx-grid">
        ${sliderHtml('reductionDb', 'Mức giảm tạp âm', 0, 40, 1, st.reductionDb, 'dB')}
        ${sliderHtml('sensitivity', 'Độ nhạy (Sensitivity)', 0.5, 4.0, 0.1, st.sensitivity, '')}
        ${sliderHtml('smoothing', 'Làm mượt tần số', 0, 6, 1, st.smoothing, ' bins')}
        <div class="fx-param"><div class="fx-param-head"><span>Khử ù điện lưới (Notch)</span></div>
          <select class="fx-select" id="humFreqSel">
            <option value="0" ${st.humFreq === 0 ? 'selected' : ''}>Tắt</option>
            <option value="50" ${st.humFreq === 50 ? 'selected' : ''}>50 Hz (Việt Nam / Châu Âu)</option>
            <option value="60" ${st.humFreq === 60 ? 'selected' : ''}>60 Hz (Mỹ / Nhật)</option>
          </select>
        </div>
        <div class="fx-param" style="justify-content:center;"><label class="fx-check-row"><input type="checkbox" id="fxDeHiss" ${st.deHiss ? 'checked' : ''} /> Khử tiếng xì (De-hiss)</label></div>
        ${sliderHtml('deHissFreq', st.deHiss ? 'Tần số cắt De-hiss' : 'Tần số cắt De-hiss (Tắt)', 6000, 16000, 200, st.deHissFreq, ' Hz', !st.deHiss)}
      </div>`;
  } else if (currentFx === 'delay') {
    const types = ['Regular', 'Bouncing Ball', 'Reverse Bouncing Ball'];
    const opts = types.map(t => `<option value="${t}" ${st.delayType === t ? 'selected' : ''}>${t}</option>`).join('');
    html = `
      <div class="fx-desc">Đa hồi âm (Delay) hỗ trợ Regular, Bouncing Ball, Reverse Bouncing Ball, đổi cao độ mỗi lần lặp & tính đủ độ dài đuôi vang.</div>
      <div class="fx-param"><div class="fx-param-head"><span>Kiểu hồi âm (Delay Type)</span></div><select class="fx-select" id="delayTypeSel">${opts}</select></div>
      <div class="fx-grid">
        ${sliderHtml('delayTime', 'Delay Time', 0.05, 1.5, 0.01, st.delayTime, 's')}
        ${sliderHtml('decay', 'Decay (Suy hao)', 0.1, 0.9, 0.05, st.decay, '')}
        ${sliderHtml('repeats', 'Số lần lặp', 1, 15, 1, st.repeats, '')}
        ${sliderHtml('pitchPerEcho', 'Đổi cao độ mỗi lần lặp', -6, 6, 1, st.pitchPerEcho, ' st')}
        <div class="fx-param" style="justify-content:center;"><label class="fx-check-row"><input type="checkbox" id="fxDelayExtend" ${st.extend ? 'checked' : ''} /> Mở rộng độ dài chứa trọn đuôi vang</label></div>
      </div>`;
  } else if (currentFx === 'echo') {
    html = `
      <div class="fx-desc">Echo cổ điển với 2 tham số đơn giản: Delay Time và Decay Factor.</div>
      <div class="fx-grid">
        ${sliderHtml('delayTime', 'Delay Time', 0.05, 1.5, 0.01, st.delayTime, 's')}
        ${sliderHtml('decay', 'Decay Factor', 0.1, 0.9, 0.05, st.decay, '')}
      </div>`;
  } else if (currentFx === 'eq5') {
    const track = getActiveTrack();
    const pOpts = Object.keys(EQ_PRESETS).map(k => `<option value="${k}" ${st.preset === k ? 'selected' : ''}>${k}</option>`).join('');
    html = `
      <div class="fx-desc">Cân bằng 5 băng tần + lọc cắt âm ù Low-Cut (&lt; 80–120 Hz), giảm giọng mũi (500 Hz) và tăng độ trong (2.5–6 kHz). Bật <strong>EQ trực tiếp</strong> để áp dụng không phá hủy lên cả track, hoặc bấm <strong>Ghi vào clip</strong>.</div>
      <canvas id="eqCurveCanvas" class="eq-curve-canvas" width="540" height="112"></canvas>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
        <label class="fx-check-row" style="background:var(--bg-card);border:1px solid var(--border);padding:8px 12px;border-radius:10px;">
          <input type="checkbox" id="fxEqTrackLive" ${st.enabled ? 'checked' : ''} />
          <span>Bật EQ trực tiếp cho track "${esc(track ? track.name : '')}"</span>
        </label>
        <div style="display:flex;gap:8px;align-items:center;">
          <select class="fx-select" id="eqPresetSel" style="width:auto;min-width:190px;">${pOpts}</select>
          <button type="button" id="btnEqReset" class="btn">Phẳng</button>
        </div>
      </div>
      <div class="fx-grid">
        <div class="fx-param"><div class="fx-param-head"><span>Cắt âm ù (Low-Cut HPF)</span><span class="fx-param-val">${st.lowCut > 0 ? st.lowCut + ' Hz' : 'Tắt'}</span></div>
          <select class="fx-select" id="eqLowCutSel">
            <option value="0" ${st.lowCut === 0 ? 'selected' : ''}>Tắt</option>
            <option value="60" ${st.lowCut === 60 ? 'selected' : ''}>60 Hz (Nhẹ)</option>
            <option value="80" ${st.lowCut === 80 ? 'selected' : ''}>80 Hz (Chuẩn giọng nói)</option>
            <option value="100" ${st.lowCut === 100 ? 'selected' : ''}>100 Hz (Lọc gió / ù mạnh)</option>
            <option value="120" ${st.lowCut === 120 ? 'selected' : ''}>120 Hz (Radio / chống nổ)</option>
          </select>
        </div>
        ${sliderHtml('low', 'Trầm / Low (80 Hz)', -12, 12, 0.5, st.low, ' dB')}
        ${sliderHtml('lowMid', 'Độ ấm / Low-Mid (220 Hz)', -12, 12, 0.5, st.lowMid, ' dB')}
        ${sliderHtml('mid', 'Giọng mũi / Mid (500 Hz)', -12, 12, 0.5, st.mid, ' dB')}
        ${sliderHtml('presence', 'Rõ chữ / Presence (2.5 kHz)', -12, 12, 0.5, st.presence, ' dB')}
        ${sliderHtml('high', 'Độ trong / Air (6 kHz)', -12, 12, 0.5, st.high, ' dB')}
      </div>`;
  } else if (currentFx === 'silence') {
    html = `
      <div class="fx-desc"><strong>Xóa khoảng lặng tự động (Jump Cut):</strong> Quét nhanh bằng Peak Cache các đoạn có âm lượng thấp hơn ngưỡng, tự cắt gọn không phá hủy &amp; dồn trái kèm làm mượt đầu/cuối điểm cắt chống tiếng "tách".</div>
      <div id="silenceStatsBox" class="fx-desc" style="border-color:rgba(127,178,255,0.35);color:var(--text-main);">Đang phân tích...</div>
      <div class="fx-grid">
        ${sliderHtml('thresholdDb', 'Ngưỡng im lặng', -60, -15, 1, st.thresholdDb, ' dB')}
        ${sliderHtml('minSilenceSec', 'Khoảng lặng tối thiểu', 0.15, 2.0, 0.05, st.minSilenceSec, ' s')}
        ${sliderHtml('paddingSec', 'Chừa đệm lời nói', 0.02, 0.30, 0.01, st.paddingSec, ' s')}
        ${sliderHtml('keepGapSec', 'Khoảng thở giữ lại', 0.00, 0.30, 0.01, st.keepGapSec, ' s')}
        ${sliderHtml('fadeMs', 'Làm mượt điểm cắt', 0, 50, 5, st.fadeMs, ' ms')}
      </div>`;
  } else if (currentFx === 'ducking') {
    if (!tracks.some(t => t.id === st.targetTrackId)) {
      const fb = tracks.find(t => t.isBgm) || getActiveTrack();
      if (fb) {
        if (!fb.ducking) fb.ducking = createDefaultDucking();
        Object.assign(st, { targetTrackId: fb.id, ...fb.ducking });
      }
    }
    const tOpts = tracks.map(t => `<option value="${t.id}" ${st.targetTrackId === t.id ? 'selected' : ''}>${esc(t.name)} ${t.isBgm ? '(BGM)' : ''}</option>`).join('');
    const voiceCount = tracks.filter(t => t.id !== st.targetTrackId && !t.isBgm && isTrackAudible(t) && t.clips.length > 0).length;
    html = `
      <div class="fx-desc"><strong>Auto-Ducking (Tự động hạ nhạc nền):</strong> Phân tích phong bì biên độ của <strong>${voiceCount} track giọng nói</strong> đang bật để tự động giảm âm lượng nhạc nền đúng đoạn có lời và nâng mượt trở lại khi nghỉ (áp dụng cả khi phát và xuất MP3/WAV).</div>
      <div class="fx-grid" style="grid-template-columns:1fr 1fr;">
        <div class="fx-param"><div class="fx-param-head"><span>Track nhạc nền cần hạ âm</span></div><select class="fx-select" id="duckTrackSel">${tOpts}</select></div>
        <div class="fx-param" style="justify-content:center;"><label class="fx-check-row"><input type="checkbox" id="fxDuckEnable" ${st.enabled ? 'checked' : ''} /> Bật Auto-Ducking cho track này</label></div>
      </div>
      <div class="fx-grid">
        ${sliderHtml('amountDb', 'Mức giảm âm lượng', -24, -2, 1, st.amountDb, ' dB')}
        ${sliderHtml('thresholdDb', 'Ngưỡng phát hiện giọng', -55, -12, 1, st.thresholdDb, ' dB')}
        ${sliderHtml('attack', 'Attack (Hạ xuống)', 0.02, 0.50, 0.01, st.attack, ' s')}
        ${sliderHtml('release', 'Release (Nâng lại)', 0.10, 1.50, 0.05, st.release, ' s')}
        ${sliderHtml('hold', 'Hold (Giữ mức thấp)', 0.00, 0.80, 0.05, st.hold, ' s')}
      </div>`;
  }
  box.innerHTML = html;

  box.querySelectorAll('input[data-fxk]').forEach(inp => {
    inp.oninput = () => {
      const k = inp.dataset.fxk, v = Number(inp.value);
      st[k] = v;
      $(`fxv-${k}`).textContent = v + (inp.dataset.unit || '');
      if (currentFx === 'eq5') {
        drawEqCurveCanvas(st);
        const tr = getActiveTrack();
        if (tr && st.enabled) updateLiveTrackEq(tr);
      } else if (currentFx === 'silence') {
        refreshSilenceStatsBox();
      }
    };
  });

  if (currentFx === 'reverb') {
    $('reverbPresetSel').onchange = (e) => { Object.assign(st, { preset: e.target.value, ...REVERB_PRESETS[e.target.value] }); renderFxPanel(); };
    $('fxWetOnly').onchange = (e) => { st.wetOnly = e.target.checked; };
  } else if (currentFx === 'distortion') {
    $('distModeSel').onchange = (e) => { st.mode = e.target.value; renderFxPanel(); };
  } else if (currentFx === 'denoise') {
    $('btnGetNoise').onclick = () => {
      const target = getTargetAudioForFx();
      if (!target || !target.buffer) return;
      const prof = captureNoiseProfile(target.buffer);
      if (!prof) {
        toast('Đoạn mẫu quá ngắn (< 50ms / 2048 mẫu). Hãy chọn đoạn tạp âm dài hơn!', 'warn');
        return;
      }
      noiseProfile = prof;
      updateToolbarState(); renderFxPanel();
      toast('Đã lấy mẫu tạp âm thành công!', 'success');
    };
    $('humFreqSel').onchange = (e) => { st.humFreq = Number(e.target.value); };
    $('fxDeHiss').onchange = (e) => { st.deHiss = e.target.checked; renderFxPanel(); };
  } else if (currentFx === 'delay') {
    $('delayTypeSel').onchange = (e) => { st.delayType = e.target.value; };
    $('fxDelayExtend').onchange = (e) => { st.extend = e.target.checked; };
  } else if (currentFx === 'eq5') {
    drawEqCurveCanvas(st);
    $('fxEqTrackLive').onchange = (e) => {
      st.enabled = e.target.checked;
      const tr = getActiveTrack();
      if (tr) {
        updateLiveTrackEq(tr);
        renderAll();
        restartIfPlaying();
      }
      updateFxFooterForCurrentTab();
    };
    $('eqPresetSel').onchange = (e) => {
      const pName = e.target.value;
      Object.assign(st, { preset: pName, ...EQ_PRESETS[pName] });
      const tr = getActiveTrack();
      if (tr && st.enabled) { updateLiveTrackEq(tr); restartIfPlaying(); }
      renderFxPanel();
    };
    $('btnEqReset').onclick = () => {
      Object.assign(st, { preset: 'Phẳng (Reset)', ...EQ_PRESETS['Phẳng (Reset)'] });
      const tr = getActiveTrack();
      if (tr && st.enabled) { updateLiveTrackEq(tr); restartIfPlaying(); }
      renderFxPanel();
    };
    $('eqLowCutSel').onchange = (e) => {
      st.lowCut = Number(e.target.value);
      const tr = getActiveTrack();
      if (tr && st.enabled) { updateLiveTrackEq(tr); restartIfPlaying(); }
      renderFxPanel();
    };
  } else if (currentFx === 'silence') {
    refreshSilenceStatsBox();
  } else if (currentFx === 'ducking') {
    $('duckTrackSel').onchange = (e) => {
      const tid = Number(e.target.value);
      const tr = tracks.find(t => t.id === tid);
      if (tr) {
        if (!tr.ducking) tr.ducking = createDefaultDucking();
        fxState.ducking = { targetTrackId: tr.id, ...tr.ducking };
        renderFxPanel();
      }
    };
    $('fxDuckEnable').onchange = (e) => { st.enabled = e.target.checked; };
  }
}

async function runCurrentFxOnBuffer(buf) {
  const st = fxState[currentFx];
  if (currentFx === 'reverb') return await applyReverbDSP(buf, st);
  if (currentFx === 'distortion') return await applyDistortionDSP(buf, st);
  if (currentFx === 'compressor') return await applyCompressorDSP(buf, st);
  if (currentFx === 'tempo') return await wsolaTimeStretchAsync(buf, Math.max(0.5, 1 + st.percent / 100));
  if (currentFx === 'pitch') return await pitchShiftDSPAsync(buf, st.semitones);
  if (currentFx === 'denoise') return await applyNoiseReductionDSP(buf, st);
  if (currentFx === 'delay') return await applyDelayDSP(buf, st);
  if (currentFx === 'echo') return await applyEchoDSP(buf, st);
  if (currentFx === 'eq5') return await applyEq5BandDSP(buf, st);
  return cloneBuffer(buf);
}

$('fxSidebar').querySelectorAll('.fx-tab').forEach(btn => {
  btn.onclick = () => {
    stopFxPreview();
    $('fxSidebar').querySelectorAll('.fx-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFx = btn.dataset.fx;
    renderFxPanel();
  };
});

$('btnFxPreview').onclick = async () => {
  if (previewSource) { stopFxPreview(); return; }
  if (busy || currentFx === 'ducking') return;

  if (currentFx === 'silence') {
    const { track, start, end } = getSilenceRangeForActiveTrack();
    if (!track || end <= start + 0.05) return;
    const res = analyzeSilenceSegments(track, start, end, fxState.silence);
    if (!res.count) { toast('Không có khoảng lặng nào để nghe thử.', 'warn'); return; }
    ensureCtx();
    setLoading(true, 'Đang tạo bản nghe thử Jump Cut...', 'Đang ghép tối đa 6 giây đầu sau khi cắt lặng...', 30);
    await yieldUI();
    try {
      // Build kept segments up to 6s preview
      const kept = [];
      let cur = start;
      for (const c of res.cuts) {
        if (c.start > cur + 0.01) kept.push({ s: cur, e: c.start });
        cur = c.end;
      }
      if (end > cur + 0.01) kept.push({ s: cur, e: end });
      const pieces = [];
      let totalDur = 0;
      for (const seg of kept) {
        if (totalDur >= 6) break;
        const segEnd = Math.min(seg.e, seg.s + (6 - totalDur));
        const b = extractRangeFromTrack(track, seg.s, segEnd);
        if (b) { pieces.push(b); totalDur += segEnd - seg.s; }
      }
      if (!pieces.length) { setLoading(false); return; }
      const sr = pieces[0].sampleRate;
      const numCh = Math.max(...pieces.map(b => b.numberOfChannels));
      const totalLen = pieces.reduce((acc, b) => acc + b.length, 0);
      const out = audioCtx.createBuffer(numCh, Math.max(1, totalLen), sr);
      let off = 0;
      for (const p of pieces) {
        for (let ch = 0; ch < numCh; ch++) {
          const srcData = p.getChannelData(Math.min(ch, p.numberOfChannels - 1));
          out.getChannelData(ch).set(srcData, off);
        }
        off += p.length;
      }
      setLoading(false);
      previewSource = audioCtx.createBufferSource();
      previewSource.buffer = out;
      previewSource.playbackRate.value = track.speed || 1;
      previewSource.connect(masterGain || audioCtx.destination);
      previewSource.onended = stopFxPreview;
      previewSource.start(0);
      $('btnFxPreview').innerHTML = '<svg class="ic ic-sm"><use href="#ic-stop"/></svg> Dừng nghe thử';
    } catch (err) {
      console.error(err); setLoading(false); toast('Lỗi khi tạo nghe thử.', 'error');
    }
    return;
  }

  const target = getTargetAudioForFx();
  if (!target || !target.buffer) return;
  if (currentFx === 'denoise' && !noiseProfile) {
    if (fxState.denoise.humFreq === 0 && !fxState.denoise.deHiss) {
      toast('Chưa có mẫu tạp âm! Hãy chọn đoạn tạp âm và bấm "Lấy mẫu tạp âm" trước.', 'warn');
      return;
    }
    toast('Chưa có mẫu tạp âm — chỉ áp dụng lọc Khử ù (Notch) / De-hiss.', 'info');
  }
  ensureCtx();
  const prevBuf = target.buffer.duration > 6 ? sliceBuffer(target.buffer, 0, 6) : target.buffer;
  setLoading(true, 'Đang tạo bản nghe thử...', 'Đang chạy thuật toán DSP...', 10);
  await yieldUI();
  try {
    const processed = await runCurrentFxOnBuffer(prevBuf);
    setLoading(false);
    previewSource = audioCtx.createBufferSource();
    previewSource.buffer = processed;
    previewSource.playbackRate.value = (target.track && target.track.speed) || 1;
    previewSource.connect(masterGain || audioCtx.destination);
    previewSource.onended = stopFxPreview;
    previewSource.start(0);
    $('btnFxPreview').innerHTML = '<svg class="ic ic-sm"><use href="#ic-stop"/></svg> Dừng nghe thử';
  } catch (err) {
    console.error(err); setLoading(false); toast('Lỗi khi tạo nghe thử.', 'error');
  }
};

$('btnFxApply').onclick = async () => {
  if (busy) return;
  stopFxPreview();

  if (currentFx === 'ducking') {
    const dt = tracks.find(t => t.id === fxState.ducking.targetTrackId) || getActiveTrack();
    if (!dt) return;
    dt.ducking = {
      enabled: !!fxState.ducking.enabled,
      amountDb: Number(fxState.ducking.amountDb) || -10,
      thresholdDb: Number(fxState.ducking.thresholdDb) || -34,
      attack: Number(fxState.ducking.attack) || 0.08,
      release: Number(fxState.ducking.release) || 0.35,
      hold: Number(fxState.ducking.hold) || 0.15
    };
    hasUnsavedChanges = true;
    closeFxModal();
    renderAll();
    restartIfPlaying();
    toast(dt.ducking.enabled
      ? `Đã bật Auto-Ducking (${dt.ducking.amountDb} dB) cho "${dt.name}"!`
      : `Đã tắt Auto-Ducking cho "${dt.name}".`, 'success');
    return;
  }

  if (currentFx === 'silence') {
    const { track, start, end } = getSilenceRangeForActiveTrack();
    if (!track || end <= start + 0.05) { toast('Không có nội dung để quét khoảng lặng.', 'warn'); return; }
    const res = analyzeSilenceSegments(track, start, end, fxState.silence);
    if (!res.count) { toast('Không tìm thấy khoảng lặng nào phù hợp ngưỡng hiện tại.', 'warn'); return; }
    applyRemoveSilence(track, res.cuts, fxState.silence.fadeMs);
    closeFxModal();
    toast(`Đã cắt gọn ${res.count} khoảng lặng (tiết kiệm ${res.totalSaved.toFixed(2)}s)!`, 'success');
    return;
  }

  const target = getTargetAudioForFx();
  if (!target || !target.buffer) return;
  if (currentFx === 'denoise' && !noiseProfile) {
    if (fxState.denoise.humFreq === 0 && !fxState.denoise.deHiss) {
      toast('Chưa có mẫu tạp âm! Hãy lấy mẫu tạp âm hoặc bật Khử ù / De-hiss.', 'warn');
      return;
    }
    toast('Chưa có mẫu tạp âm — chỉ áp dụng lọc Khử ù (Notch) / De-hiss.', 'info');
  }
  busy = true;
  setLoading(true, 'Đang áp dụng hiệu ứng DSP...', 'Đang xử lý & cập nhật Peak Cache...', 10);
  await yieldUI();
  try {
    const processed = await runCurrentFxOnBuffer(target.buffer);
    const newBufId = await registerBufferAsync(processed);
    pushHistory();
    const track = target.track, spd = track.speed || 1;
    if (target.mode === 'selection') {
      const newDur = processed.duration / spd;
      removeRangeAndShiftLeft(track, target.start, target.end);
      const newClips = track.clips.map(c => c.offset >= target.start - 0.001 ? { ...c, offset: c.offset + newDur } : c);
      const fxClip = {
        id: nextClipId++, bufferId: newBufId, name: `${track.name} (${currentFx})`,
        sourceBuffer: processed, trimStart: 0, trimEnd: processed.duration, offset: target.start,
        xfadeIn: 0, xfadeOut: 0, fadeIn: 0, fadeOut: 0
      };
      newClips.push(fxClip);
      newClips.sort((a, b) => a.offset - b.offset);
      track.clips = newClips;
      activeClipId = fxClip.id;
      selection = { trackId: track.id, start: target.start, end: target.start + newDur };
    } else {
      const oldDur = clipDur(target.clip, spd);
      const oldEnd = target.clip.offset + oldDur;
      const newDur = processed.duration / spd;
      const delta = newDur - oldDur;

      target.clip.sourceBuffer = processed;
      target.clip.bufferId = newBufId;
      target.clip.trimStart = 0;
      target.clip.trimEnd = processed.duration;
      if ((target.clip.fadeIn || 0) > processed.duration) target.clip.fadeIn = 0;
      if ((target.clip.fadeOut || 0) > processed.duration) target.clip.fadeOut = 0;

      if (Math.abs(delta) > 0.001) {
        for (const c of track.clips) {
          if (c.id !== target.clip.id && c.offset >= oldEnd - 0.001) {
            c.offset = Math.max(0, c.offset + delta);
          }
        }
      }
    }
    let eqDisabledNotice = false;
    if (currentFx === 'eq5' && track.eq && track.eq.enabled) {
      track.eq.enabled = false;
      fxState.eq5.enabled = false;
      eqDisabledNotice = true;
    }
    gcBufferAndPeakCache();
    setLoading(false); closeFxModal(); renderAll(); restartIfPlaying();
    toast(eqDisabledNotice
      ? 'Đã ghi EQ 5 băng tần vào clip và tắt EQ trực tiếp để tránh cộng dồn 2 lần!'
      : 'Đã áp dụng hiệu ứng DSP thành công!', 'success');
  } catch (err) {
    console.error(err); setLoading(false); toast('Lỗi khi áp dụng hiệu ứng.', 'error');
  } finally {
    busy = false;
  }
};
