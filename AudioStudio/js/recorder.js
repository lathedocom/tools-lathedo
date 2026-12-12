'use strict';

/* ----------------------------------------------------------------------
   VOICE RECORDER (MediaRecorder + Live Waveform + Countdown + Overdub)
   ---------------------------------------------------------------------- */
const recState = {
  stream: null,
  mediaRecorder: null,
  chunks: [],
  analyser: null,
  timeDomainBuf: null,
  waveGrad: null,
  sourceNode: null,
  waveHistory: [],
  rafId: null,
  status: 'idle', // 'idle' | 'countdown' | 'recording' | 'paused'
  startMs: 0,
  elapsedMs: 0,
  recordStartOffset: 0,
  countdownTimer: null,
  takeCount: 1,
  discardRequested: false
};

function pickBestRecMimeType() {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus'
  ];
  for (const m of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) {
      return m;
    }
  }
  return '';
}

async function refreshMicDevices() {
  const sel = $('recDeviceSel');
  if (!sel || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const mics = devices.filter(d => d.kind === 'audioinput');
    const prev = sel.value;
    sel.innerHTML = '';
    if (!mics.length) {
      sel.innerHTML = '<option value="">Micro mặc định</option>';
      return;
    }
    mics.forEach((d, idx) => {
      const opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || `Micro ${idx + 1}`;
      sel.appendChild(opt);
    });
    if (prev && mics.some(d => d.deviceId === prev)) sel.value = prev;
  } catch (_) {}
}

function playCountdownBeep(freq = 660, durSec = 0.09) {
  try {
    const ctx = ensureCtx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
  } catch (_) {}
}

function updateRecorderUI() {
  const st = recState.status;
  const badge = $('recStatusBadge');
  if (badge) {
    badge.className = `rec-badge ${st}`;
    badge.textContent = st === 'recording' ? '● Đang ghi âm'
      : st === 'paused' ? '❚❚ Tạm dừng'
      : st === 'countdown' ? 'Đếm ngược...'
      : 'Sẵn sàng';
  }
  $('recStartPosPill').textContent = `Vị trí chèn: ${fmtTime(recState.recordStartOffset)}`;
  $('btnRecStart').disabled = st === 'recording' || st === 'countdown';
  $('btnRecStartText').textContent = st === 'paused' ? 'Tiếp tục ghi' : 'Bắt đầu ghi';
  $('btnRecPause').disabled = st !== 'recording';
  $('btnRecStop').disabled = !(st === 'recording' || st === 'paused');
  $('btnRecDiscard').disabled = st === 'idle';
  $('recDeviceSel').disabled = st !== 'idle';
  $('recOverdub').disabled = st !== 'idle' || tracks.length === 0;
  $('recCountdown').disabled = st !== 'idle';
  $('recCleanMic').disabled = st !== 'idle';
}

function drawRecorderWaveform() {
  const cv = $('recWaveCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  ctx.fillStyle = '#0d0f14';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#242b3d';
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  let rms = 0;
  if (recState.analyser && recState.timeDomainBuf) {
    const arr = recState.timeDomainBuf;
    recState.analyser.getByteTimeDomainData(arr);
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = (arr[i] - 128) / 128;
      sum += v * v;
    }
    rms = Math.min(1, Math.sqrt(sum / arr.length) * 3.2);
  }

  if (recState.status === 'recording') {
    recState.waveHistory.push(rms);
    const maxBars = Math.floor(w / 4);
    if (recState.waveHistory.length > maxBars) recState.waveHistory.shift();
    const elapsedSec = (recState.elapsedMs + (performance.now() - recState.startMs)) / 1000;
    $('recTimer').textContent = fmtTime(elapsedSec);
  }

  // Draw scrolling recording bars
  const bars = recState.waveHistory;
  const barW = 3;
  const gap = 1;
  const step = barW + gap;
  if (!recState.waveGrad) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ff6b7a');
    grad.addColorStop(0.5, '#c9a6ff');
    grad.addColorStop(1, '#7fb2ff');
    recState.waveGrad = grad;
  }
  ctx.fillStyle = recState.waveGrad;
  const startX = Math.max(0, w - bars.length * step);
  for (let i = 0; i < bars.length; i++) {
    const bh = Math.max(3, bars[i] * (h - 14));
    ctx.fillRect(startX + i * step, (h - bh) / 2, barW, bh);
  }

  // Live input level bar at bottom
  ctx.fillStyle = rms > 0.85 ? '#ff6b7a' : '#4ade80';
  ctx.fillRect(0, h - 4, w * rms, 4);

  if (recState.stream) {
    recState.rafId = requestAnimationFrame(drawRecorderWaveform);
  }
}

function cleanupRecorderStream() {
  if (recState.countdownTimer) {
    clearTimeout(recState.countdownTimer);
    recState.countdownTimer = null;
  }
  if (recState.rafId) {
    cancelAnimationFrame(recState.rafId);
    recState.rafId = null;
  }
  if (recState.sourceNode) {
    try { recState.sourceNode.disconnect(); } catch (_) {}
    recState.sourceNode = null;
  }
  recState.analyser = null;
  recState.timeDomainBuf = null;
  if (recState.stream) {
    recState.stream.getTracks().forEach(t => { try { t.stop(); } catch (_) {} });
    recState.stream = null;
  }
  recState.mediaRecorder = null;
  recState.chunks = [];
  recState.status = 'idle';
  recState.elapsedMs = 0;
  recState.waveHistory = [];
}

async function openRecorderModal() {
  if (busy) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('Trình duyệt không hỗ trợ ghi âm Micro (cần HTTPS hoặc localhost).', 'error');
    return;
  }
  if (isPlaying) pausePlay();
  cleanupRecorderStream();
  recState.recordStartOffset = playhead;
  $('recTimer').textContent = '00:00.00';
  $('recOverdub').checked = tracks.length > 0;
  updateRecorderUI();
  drawRecorderWaveform();
  $('recordModalOverlay').classList.add('show');
  await refreshMicDevices();
}

function closeRecorderModal() {
  if (recState.status === 'recording' || recState.status === 'paused' || recState.status === 'countdown') {
    discardRecording();
  } else {
    cleanupRecorderStream();
  }
  $('recordModalOverlay').classList.remove('show');
}

async function beginActualRecording() {
  if (!recState.stream) return;
  const mime = pickBestRecMimeType();
  const mr = mime ? new MediaRecorder(recState.stream, { mimeType: mime }) : new MediaRecorder(recState.stream);
  recState.mediaRecorder = mr;
  recState.chunks = [];
  recState.discardRequested = false;

  mr.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) recState.chunks.push(e.data);
  };

  mr.onstop = async () => {
    if (isPlaying) pausePlay();
    const shouldDiscard = recState.discardRequested;
    const chunks = recState.chunks.slice();
    const mimeUsed = mr.mimeType || 'audio/webm';
    const insertOffset = recState.recordStartOffset;
    cleanupRecorderStream();
    updateRecorderUI();

    if (shouldDiscard || !chunks.length) {
      $('recTimer').textContent = '00:00.00';
      drawRecorderWaveform();
      return;
    }

    busy = true;
    setLoading(true, 'Đang xử lý bản ghi âm...', 'Đang giải mã & tạo Peak Cache...', 25);
    await yieldUI();
    try {
      ensureCtx();
      const blob = new Blob(chunks, { type: mimeUsed });
      const arr = await blob.arrayBuffer();
      const buf = await audioCtx.decodeAudioData(arr);
      setProgress(65, 'Đang tạo Peak Cache...');
      const bufferId = await registerBufferAsync(buf, (p) => setProgress(65 + p * 0.35));

      const wasEmpty = tracks.length === 0;
      const trackId = nextTrackId++;
      const recName = `Ghi âm #${recState.takeCount++}`;
      const clip = {
        id: nextClipId++,
        bufferId,
        name: recName,
        sourceBuffer: buf,
        trimStart: 0,
        trimEnd: buf.duration,
        offset: Math.max(0, insertOffset),
        xfadeIn: 0,
        xfadeOut: 0,
        fadeIn: 0,
        fadeOut: 0
      };

      pushHistory();
      tracks.push({
        id: trackId,
        name: recName,
        isBgm: false,
        volume: 1.0,
        bass: 0,
        speed: 1.0,
        voiceClarity: false,
        fadeIn: 0,
        fadeOut: 0,
        muted: false,
        solo: false,
        eq: createDefaultEq(),
        ducking: createDefaultDucking(),
        paramsCollapsed: window.innerWidth <= 820,
        clips: [clip]
      });
      activeTrackId = trackId;
      activeClipId = clip.id;
      selection = { trackId, start: clip.offset, end: clip.offset + buf.duration };
      playhead = clip.offset;
      gcBufferAndPeakCache();
      setLoading(false);
      $('recordModalOverlay').classList.remove('show');
      renderAll();
      if (wasEmpty) $('btnZoomFit').click();
      toast(`Đã thêm "${recName}" (${buf.duration.toFixed(2)}s) vào Timeline!`, 'success');
    } catch (err) {
      console.error('Recorder decode error:', err);
      setLoading(false);
      toast('Không thể giải mã bản ghi âm từ Micro.', 'error');
    } finally {
      busy = false;
    }
  };

  recState.status = 'recording';
  recState.elapsedMs = 0;
  recState.startMs = performance.now();
  recState.waveHistory = [];
  updateRecorderUI();

  if ($('recOverdub').checked && tracks.length > 0) {
    playhead = recState.recordStartOffset;
    startPlay();
  }
  mr.start(250);
}

async function startOrResumeRecording() {
  if (recState.status === 'paused' && recState.mediaRecorder) {
    try {
      recState.mediaRecorder.resume();
      recState.status = 'recording';
      recState.startMs = performance.now();
      if ($('recOverdub').checked && tracks.length > 0 && !isPlaying) startPlay();
      updateRecorderUI();
    } catch (_) {}
    return;
  }

  if (recState.status !== 'idle') return;
  try {
    ensureCtx();
    const devId = $('recDeviceSel').value;
    const clean = $('recCleanMic').checked;
    const audioConstraints = {
      echoCancellation: clean,
      noiseSuppression: clean,
      autoGainControl: clean
    };
    if (devId) audioConstraints.deviceId = { exact: devId };

    recState.stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
    await refreshMicDevices();

    recState.sourceNode = audioCtx.createMediaStreamSource(recState.stream);
    recState.analyser = audioCtx.createAnalyser();
    recState.analyser.fftSize = 256;
    recState.timeDomainBuf = new Uint8Array(recState.analyser.fftSize);
    recState.sourceNode.connect(recState.analyser);
    drawRecorderWaveform();

    if ($('recCountdown').checked) {
      recState.status = 'countdown';
      updateRecorderUI();
      let count = 3;
      const step = () => {
        if (recState.status !== 'countdown') return;
        if (count > 0) {
          $('recStatusBadge').textContent = `Đếm ngược ${count}...`;
          playCountdownBeep(count === 1 ? 880 : 620, 0.09);
          count--;
          recState.countdownTimer = setTimeout(step, 800);
        } else {
          recState.countdownTimer = null;
          beginActualRecording();
        }
      };
      step();
    } else {
      beginActualRecording();
    }
  } catch (err) {
    console.error('getUserMedia error:', err);
    cleanupRecorderStream();
    updateRecorderUI();
    toast('Không truy cập được Micro. Hãy cấp quyền Micro trong trình duyệt (cần HTTPS / localhost).', 'error');
  }
}

function pauseRecording() {
  if (recState.status !== 'recording' || !recState.mediaRecorder) return;
  try {
    recState.mediaRecorder.pause();
    recState.elapsedMs += performance.now() - recState.startMs;
    recState.status = 'paused';
    if (isPlaying) pausePlay();
    updateRecorderUI();
  } catch (_) {}
}

function stopAndSaveRecording() {
  if (recState.status === 'countdown') {
    discardRecording();
    return;
  }
  if (!recState.mediaRecorder || recState.mediaRecorder.state === 'inactive') return;
  recState.discardRequested = false;
  if (isPlaying) pausePlay();
  try { recState.mediaRecorder.stop(); } catch (_) {}
}

function discardRecording() {
  if (recState.status === 'countdown') {
    cleanupRecorderStream();
    updateRecorderUI();
    $('recTimer').textContent = '00:00.00';
    drawRecorderWaveform();
    toast('Đã hủy đếm ngược ghi âm.');
    return;
  }
  if (recState.mediaRecorder && recState.mediaRecorder.state !== 'inactive') {
    recState.discardRequested = true;
    if (isPlaying) pausePlay();
    try { recState.mediaRecorder.stop(); } catch (_) {}
    toast('Đã hủy bản thu hiện tại.');
  } else {
    cleanupRecorderStream();
    updateRecorderUI();
  }
}
