'use strict';

/* ----------------------------------------------------------------------
   9. DSP ALGORITHMS (WEB WORKER OFFLOADING + 5-BAND EQ + 8 CORE EFFECTS)
   ---------------------------------------------------------------------- */
let dspWorkerInstance = null;
let dspWorkerJobId = 1;
const dspWorkerPending = new Map();
let dspWorkerDisabled = false;

function getDspWorker() {
  if (dspWorkerDisabled || typeof Worker === 'undefined' || location.protocol === 'file:') return null;
  if (dspWorkerInstance) return dspWorkerInstance;
  try {
    const w = new Worker('js/dsp-worker.js');
    w.onmessage = (e) => {
      const d = e.data;
      const entry = dspWorkerPending.get(d.id);
      if (!entry) return;
      if (d.type === 'progress') {
        if (entry.onProgress) entry.onProgress(d.pct);
      } else if (d.type === 'done') {
        dspWorkerPending.delete(d.id);
        entry.resolve(d);
      } else if (d.type === 'error') {
        dspWorkerPending.delete(d.id);
        entry.reject(new Error(d.message || 'DSP Worker error'));
      }
    };
    w.onerror = () => {
      dspWorkerDisabled = true;
      for (const entry of dspWorkerPending.values()) entry.reject(new Error('DSP Worker failed'));
      dspWorkerPending.clear();
      try { w.terminate(); } catch (_) {}
      dspWorkerInstance = null;
    };
    dspWorkerInstance = w;
    return w;
  } catch (_) {
    dspWorkerDisabled = true;
    return null;
  }
}

function runDspWorkerTask(task, buf, extraPayload = {}, onProgress = null) {
  const worker = getDspWorker();
  if (!worker) return Promise.reject(new Error('Worker unavailable'));
  return new Promise((resolve, reject) => {
    const id = dspWorkerJobId++;
    const numCh = buf.numberOfChannels;
    const chCopies = [];
    const transfers = [];
    for (let c = 0; c < numCh; c++) {
      const copy = new Float32Array(buf.getChannelData(c));
      chCopies.push(copy.buffer);
      transfers.push(copy.buffer);
    }
    const msg = { id, task, sampleRate: buf.sampleRate, channels: chCopies, ...extraPayload };
    if (extraPayload.noiseProfile instanceof Float32Array) {
      const npCopy = new Float32Array(extraPayload.noiseProfile);
      msg.noiseProfile = npCopy.buffer;
      transfers.push(npCopy.buffer);
    }
    dspWorkerPending.set(id, {
      onProgress,
      resolve: (res) => {
        ensureCtx();
        const out = audioCtx.createBuffer(res.channels.length, res.length, buf.sampleRate);
        for (let c = 0; c < res.channels.length; c++) {
          out.getChannelData(c).set(new Float32Array(res.channels[c]));
        }
        resolve(out);
      },
      reject
    });
    try {
      worker.postMessage(msg, transfers);
    } catch (err) {
      dspWorkerPending.delete(id);
      reject(err);
    }
  });
}

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fftRadix2(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (2 * Math.PI / len) * (inverse ? 1 : -1);
    const wlenRe = Math.cos(ang), wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1, wIm = 0;
      for (let j = 0; j < len / 2; j++) {
        const uRe = re[i + j], uIm = im[i + j];
        const vRe = re[i + j + len / 2] * wRe - im[i + j + len / 2] * wIm;
        const vIm = re[i + j + len / 2] * wIm + im[i + j + len / 2] * wRe;
        re[i + j] = uRe + vRe; im[i + j] = uIm + vIm;
        re[i + j + len / 2] = uRe - vRe; im[i + j + len / 2] = uIm - vIm;
        const nxtRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nxtRe;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

const FFT_SIZE = 2048;
const HANN_WIN = new Float32Array(FFT_SIZE);
for (let i = 0; i < FFT_SIZE; i++) HANN_WIN[i] = 0.5 * (1 - Math.cos(2 * Math.PI * (i + 0.5) / FFT_SIZE));

function captureNoiseProfile(buf) {
  const data = buf.getChannelData(0);
  if (data.length < FFT_SIZE) return null;
  const hop = FFT_SIZE >> 1, bins = (FFT_SIZE >> 1) + 1;
  const avg = new Float32Array(bins);
  let frames = 0;
  const re = new Float32Array(FFT_SIZE), im = new Float32Array(FFT_SIZE);
  for (let pos = 0; pos + FFT_SIZE <= data.length; pos += hop) {
    for (let i = 0; i < FFT_SIZE; i++) { re[i] = data[pos + i] * HANN_WIN[i]; im[i] = 0; }
    fftRadix2(re, im, false);
    for (let k = 0; k < bins; k++) avg[k] += Math.hypot(re[k], im[k]);
    frames++;
  }
  if (!frames) return null;
  for (let k = 0; k < bins; k++) avg[k] /= frames;
  return avg;
}

async function applyNoiseReductionMainThread(buf, p) {
  const out = cloneBuffer(buf);
  const hop = FFT_SIZE >> 1, bins = (FFT_SIZE >> 1) + 1;
  const floorGain = Math.pow(10, -p.reductionDb / 20);
  const sens = p.sensitivity, smooth = Math.round(p.smoothing);
  let lastYield = performance.now();

  for (let ch = 0; ch < out.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch);
    const dst = new Float32Array(src.length), norm = new Float32Array(src.length);
    const re = new Float32Array(FFT_SIZE), im = new Float32Array(FFT_SIZE);
    const gains = new Float32Array(bins), prevGains = new Float32Array(bins).fill(1);

    for (let pos = 0; pos < src.length; pos += hop) {
      for (let i = 0; i < FFT_SIZE; i++) { re[i] = (pos + i < src.length ? src[pos + i] : 0) * HANN_WIN[i]; im[i] = 0; }
      fftRadix2(re, im, false);
      for (let k = 0; k < bins; k++) {
        const mag = Math.hypot(re[k], im[k]) + 1e-9;
        const rawG = Math.max(floorGain, Math.max(0, (mag - noiseProfile[k] * sens) / mag));
        if (pos === 0) gains[k] = rawG;
        else {
          const prev = prevGains[k];
          gains[k] = rawG > prev ? (0.2 * prev + 0.8 * rawG) : (0.8 * prev + 0.2 * rawG);
        }
        prevGains[k] = gains[k];
      }
      if (smooth > 0) {
        const sm = new Float32Array(bins);
        for (let k = 0; k < bins; k++) {
          let s = 0, c = 0;
          for (let d = -smooth; d <= smooth; d++) if (k + d >= 0 && k + d < bins) { s += gains[k + d]; c++; }
          sm[k] = s / c;
        }
        gains.set(sm);
      }
      for (let k = 0; k < bins; k++) {
        re[k] *= gains[k]; im[k] *= gains[k];
        if (k > 0 && k < FFT_SIZE / 2) { re[FFT_SIZE - k] *= gains[k]; im[FFT_SIZE - k] *= gains[k]; }
      }
      fftRadix2(re, im, true);
      for (let i = 0; i < FFT_SIZE && pos + i < src.length; i++) {
        dst[pos + i] += re[i] * HANN_WIN[i];
        norm[pos + i] += HANN_WIN[i] * HANN_WIN[i];
      }
      if (performance.now() - lastYield > 40) {
        setProgress(((ch + pos / src.length) / out.numberOfChannels) * 90);
        await yieldUI();
        lastYield = performance.now();
      }
    }
    const outCh = out.getChannelData(ch);
    for (let i = 0; i < src.length; i++) outCh[i] = norm[i] > 1e-6 ? dst[i] / norm[i] : src[i];
  }
  return out;
}

async function applyNoiseReductionDSP(buf, p) {
  const sr = buf.sampleRate;
  let out = null;
  if (noiseProfile && p.reductionDb > 0) {
    try {
      out = await runDspWorkerTask(
        'denoise',
        buf,
        { noiseProfile, params: { reductionDb: p.reductionDb, sensitivity: p.sensitivity, smoothing: p.smoothing } },
        (pct) => setProgress(pct * 0.9)
      );
    } catch (_) {
      out = await applyNoiseReductionMainThread(buf, p);
    }
  } else {
    out = cloneBuffer(buf);
  }

  if (p.humFreq > 0 || p.deHiss) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const octx = new OAC(out.numberOfChannels, out.length, sr);
    const src = octx.createBufferSource(); src.buffer = out;
    let node = src;
    if (p.humFreq > 0) {
      for (const m of [1, 2, 3]) {
        const notch = octx.createBiquadFilter();
        notch.type = 'notch'; notch.frequency.value = p.humFreq * m; notch.Q.value = 18;
        node.connect(notch); node = notch;
      }
    }
    if (p.deHiss) {
      const lp = octx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = Math.max(6000, Math.min(16000, Number(p.deHissFreq) || 10000));
      lp.Q.value = 0.7;
      node.connect(lp); node = lp;
    }
    node.connect(octx.destination); src.start(0);
    return await octx.startRendering();
  }
  return out;
}

async function wsolaTimeStretchMainThread(buf, tempoFactor) {
  ensureCtx();
  const sr = buf.sampleRate, numCh = buf.numberOfChannels;
  const winSize = Math.round(sr * 0.04), synHop = Math.round(winSize / 2);
  const anaHop = Math.max(1, Math.round(synHop * tempoFactor));
  const searchRange = Math.round(sr * 0.012);
  const outLen = Math.max(winSize, Math.round(buf.length / tempoFactor));
  const out = audioCtx.createBuffer(numCh, outLen, sr);
  const win = new Float32Array(winSize);
  for (let i = 0; i < winSize; i++) win[i] = 0.5 * (1 - Math.cos(2 * Math.PI * i / (winSize - 1)));
  let lastYield = performance.now();

  for (let ch = 0; ch < numCh; ch++) {
    const src = buf.getChannelData(ch);
    const dst = out.getChannelData(ch);
    if (src.length <= winSize) {
      const copyLen = Math.min(outLen, src.length);
      for (let i = 0; i < copyLen; i++) dst[i] = src[i];
      continue;
    }
    const tmpDst = new Float32Array(outLen + winSize);
    const norm = new Float32Array(outLen + winSize);
    const maxReadPos = src.length - winSize;
    let anaPos = 0, synPos = 0;
    while (synPos < outLen) {
      const clampedAna = Math.min(maxReadPos, anaPos);
      let bestOff = 0;
      if (synPos > 0) {
        let bestCorr = -Infinity;
        const startD = Math.max(-searchRange, -clampedAna);
        const endD = Math.min(searchRange, maxReadPos - clampedAna);
        for (let d = startD; d <= endD; d += 4) {
          let corr = 0;
          for (let i = 0; i < synHop; i += 4) corr += tmpDst[synPos + i] * src[clampedAna + d + i];
          if (corr > bestCorr) { bestCorr = corr; bestOff = d; }
        }
      }
      const readPos = Math.max(0, Math.min(maxReadPos, clampedAna + bestOff));
      for (let i = 0; i < winSize; i++) {
        tmpDst[synPos + i] += src[readPos + i] * win[i];
        norm[synPos + i] += win[i];
      }
      synPos += synHop;
      anaPos += anaHop;
      if (performance.now() - lastYield > 40) {
        setProgress(((ch + Math.min(1, synPos / outLen)) / numCh) * 100);
        await yieldUI();
        lastYield = performance.now();
      }
    }
    for (let i = 0; i < outLen; i++) dst[i] = norm[i] > 1e-5 ? tmpDst[i] / norm[i] : 0;
  }
  return out;
}

async function wsolaTimeStretchAsync(buf, tempoFactor) {
  try {
    return await runDspWorkerTask('wsola', buf, { tempoFactor }, (pct) => setProgress(pct));
  } catch (_) {
    return await wsolaTimeStretchMainThread(buf, tempoFactor);
  }
}

function resampleBuffer(buf, targetLength) {
  ensureCtx();
  const out = audioCtx.createBuffer(buf.numberOfChannels, targetLength, buf.sampleRate);
  const srcLen = buf.length;
  const ratio = (srcLen - 1) / Math.max(1, targetLength - 1);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch), dst = out.getChannelData(ch);
    for (let i = 0; i < targetLength; i++) {
      const pos = i * ratio;
      const i1 = Math.floor(pos), t = pos - i1;
      const i0 = Math.max(0, i1 - 1);
      const i2 = Math.min(srcLen - 1, i1 + 1);
      const i3 = Math.min(srcLen - 1, i1 + 2);
      const p0 = src[i0], p1 = src[i1], p2 = src[i2], p3 = src[i3];
      const t2 = t * t, t3 = t2 * t;
      dst[i] = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
    }
  }
  return out;
}

async function pitchShiftDSPAsync(buf, semitones) {
  if (Math.abs(semitones) < 0.01) return cloneBuffer(buf);
  try {
    return await runDspWorkerTask('pitch', buf, { semitones }, (pct) => setProgress(pct));
  } catch (_) {
    const pitchRatio = Math.pow(2, semitones / 12);
    const stretched = await wsolaTimeStretchMainThread(buf, 1 / pitchRatio);
    return resampleBuffer(stretched, buf.length);
  }
}

// 5-Band Parametric/Graphic EQ Presets & Offline Renderer
const EQ_PRESETS = {
  'Phẳng (Reset)':        { lowCut: 0,   low: 0,  lowMid: 0,  mid: 0,  presence: 0, high: 0 },
  'Podcast ấm & rõ':      { lowCut: 80,  low: 2,  lowMid: 1,  mid: -3, presence: 3, high: 2.5 },
  'Giọng đọc thuyết minh':{ lowCut: 80,  low: 0,  lowMid: -1, mid: -2.5, presence: 4, high: 3.5 },
  'Giảm giọng mũi':       { lowCut: 80,  low: 1,  lowMid: -2, mid: -5, presence: 2.5, high: 2 },
  'Lọc ù & tăng độ trong':{ lowCut: 100, low: -2, lowMid: -1, mid: -1.5, presence: 2, high: 5 },
  'Nhạc nền nhường lời':  { lowCut: 60,  low: 1,  lowMid: -1, mid: -3.5, presence: -4, high: -1 },
  'Radio cổ điển':        { lowCut: 120, low: -6, lowMid: 2,  mid: 5,  presence: 3, high: -8 }
};

function buildEqFilterChain(ctx, eq) {
  const nodes = [];
  const lowCut = Number(eq.lowCut) || 0;
  if (lowCut > 0) {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = lowCut; hp.Q.value = 0.707;
    nodes.push({ key: 'lowCut', node: hp });
  }
  const low = ctx.createBiquadFilter();
  low.type = 'lowshelf'; low.frequency.value = 80; low.gain.value = Number(eq.low) || 0;
  nodes.push({ key: 'low', node: low });

  const lowMid = ctx.createBiquadFilter();
  lowMid.type = 'peaking'; lowMid.frequency.value = 220; lowMid.Q.value = 1.1; lowMid.gain.value = Number(eq.lowMid) || 0;
  nodes.push({ key: 'lowMid', node: lowMid });

  const mid = ctx.createBiquadFilter();
  mid.type = 'peaking'; mid.frequency.value = 500; mid.Q.value = 1.4; mid.gain.value = Number(eq.mid) || 0;
  nodes.push({ key: 'mid', node: mid });

  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking'; presence.frequency.value = 2500; presence.Q.value = 1.1; presence.gain.value = Number(eq.presence) || 0;
  nodes.push({ key: 'presence', node: presence });

  const high = ctx.createBiquadFilter();
  high.type = 'highshelf'; high.frequency.value = 6000; high.gain.value = Number(eq.high) || 0;
  nodes.push({ key: 'high', node: high });

  for (let i = 0; i < nodes.length - 1; i++) {
    nodes[i].node.connect(nodes[i + 1].node);
  }
  return {
    input: nodes[0].node,
    output: nodes[nodes.length - 1].node,
    list: nodes
  };
}

async function applyEq5BandDSP(buf, eq) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const octx = new OAC(buf.numberOfChannels, buf.length, buf.sampleRate);
  const src = octx.createBufferSource(); src.buffer = buf;
  const chain = buildEqFilterChain(octx, eq);
  src.connect(chain.input);
  chain.output.connect(octx.destination);
  src.start(0);
  return await octx.startRendering();
}

const REVERB_PRESETS = {
  'Studio nhỏ': { roomSize: 22, preDelay: 5, reverb: 28, damping: 65, toneLow: 80, toneHigh: 75, wetGain: -6, dryGain: 0, width: 60, wetOnly: false },
  'Phòng tắm': { roomSize: 30, preDelay: 4, reverb: 62, damping: 18, toneLow: 70, toneHigh: 95, wetGain: -2, dryGain: -1, width: 70, wetOnly: false },
  'Phòng khách': { roomSize: 45, preDelay: 15, reverb: 46, damping: 55, toneLow: 85, toneHigh: 80, wetGain: -4, dryGain: 0, width: 80, wetOnly: false },
  'Hội trường': { roomSize: 78, preDelay: 32, reverb: 70, damping: 42, toneLow: 92, toneHigh: 72, wetGain: -2, dryGain: -1, width: 95, wetOnly: false },
  'Nhà thờ lớn': { roomSize: 96, preDelay: 55, reverb: 88, damping: 32, toneLow: 100, toneHigh: 65, wetGain: 0, dryGain: -2, width: 100, wetOnly: false },
  'Hang động': { roomSize: 90, preDelay: 45, reverb: 84, damping: 80, toneLow: 100, toneHigh: 35, wetGain: 0, dryGain: -2, width: 100, wetOnly: false },
  'Sân khấu': { roomSize: 64, preDelay: 20, reverb: 58, damping: 45, toneLow: 88, toneHigh: 82, wetGain: -3, dryGain: 0, width: 90, wetOnly: false },
  'Vocal Plate': { roomSize: 70, preDelay: 8, reverb: 68, damping: 25, toneLow: 60, toneHigh: 92, wetGain: -3, dryGain: 0, width: 95, wetOnly: false },
  'Ambient': { roomSize: 88, preDelay: 40, reverb: 82, damping: 48, toneLow: 85, toneHigh: 88, wetGain: -1, dryGain: -2, width: 100, wetOnly: false },
  'Giọng nói rõ': { roomSize: 18, preDelay: 8, reverb: 22, damping: 72, toneLow: 75, toneHigh: 85, wetGain: -9, dryGain: 0, width: 55, wetOnly: false }
};

async function applyReverbDSP(buf, p) {
  const sr = buf.sampleRate;
  const decaySec = 0.25 + (p.roomSize / 100) * 2.8 + (p.reverb / 100) * 1.8;
  const preSamples = Math.floor((p.preDelay / 1000) * sr);
  const irLen = Math.max(128, Math.floor(decaySec * sr) + preSamples);
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const octx = new OAC(2, buf.length + irLen, sr);

  const rnd = mulberry32(12345);
  const ir = octx.createBuffer(2, irLen, sr);
  const dampCoeff = 0.1 + (p.damping / 100) * 0.85, width = p.width / 100;
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    for (let i = preSamples; i < irLen; i++) {
      const t = (i - preSamples) / (irLen - preSamples);
      lp = lp * dampCoeff + (rnd() * 2 - 1) * (1 - dampCoeff);
      d[i] = lp * Math.pow(1 - t, 2.2);
    }
  }
  const irL = ir.getChannelData(0), irR = ir.getChannelData(1);
  for (let i = 0; i < irLen; i++) {
    const mid = (irL[i] + irR[i]) * 0.5;
    irL[i] = mid * (1 - width) + irL[i] * width;
    irR[i] = mid * (1 - width) + irR[i] * width;
  }

  const src = octx.createBufferSource(); src.buffer = buf;
  const conv = octx.createConvolver(); conv.buffer = ir;
  const tLow = octx.createBiquadFilter(); tLow.type = 'lowshelf'; tLow.frequency.value = 250; tLow.gain.value = (p.toneLow - 50) * 0.24;
  const tHigh = octx.createBiquadFilter(); tHigh.type = 'highshelf'; tHigh.frequency.value = 4000; tHigh.gain.value = (p.toneHigh - 50) * 0.24;
  const wetG = octx.createGain(); wetG.gain.value = Math.pow(10, p.wetGain / 20);
  const dryG = octx.createGain(); dryG.gain.value = p.wetOnly ? 0 : Math.pow(10, p.dryGain / 20);

  src.connect(dryG); dryG.connect(octx.destination);
  src.connect(conv); conv.connect(tLow); tLow.connect(tHigh); tHigh.connect(wetG); wetG.connect(octx.destination);
  src.start(0);
  return await octx.startRendering();
}

const DIST_MODES = [
  'Hard Clipping', 'Soft Clipping', 'Soft Overdrive', 'Medium Overdrive',
  'Hard Overdrive', 'Cubic Curve', 'Even Harmonics', 'Expand & Compress',
  'Leveller', 'Rectifier', 'Hard Limiter'
];
const DIST_THRESHOLD_MODES = new Set([
  'Hard Clipping', 'Soft Clipping', 'Expand & Compress', 'Leveller', 'Hard Limiter'
]);

function makeDistortionCurve(mode, drive, threshold) {
  const n = 4096, curve = new Float32Array(n);
  const k = 1 + (drive / 100) * 28, th = Math.max(0.08, 1 - threshold / 110);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1; let y = x;
    switch (mode) {
      case 'Hard Clipping': y = Math.max(-th, Math.min(th, x * k)) / th; break;
      case 'Soft Clipping': y = Math.tanh(x * k * (1 / th)); break;
      case 'Soft Overdrive': y = ((1 + k * 0.35) * x) / (1 + k * 0.35 * Math.abs(x)); break;
      case 'Medium Overdrive': y = (2 / Math.PI) * Math.atan(x * k * 0.9); break;
      case 'Hard Overdrive': y = Math.sign(x) * (1 - Math.exp(-Math.abs(x * k))); break;
      case 'Cubic Curve': { const xc = Math.max(-1, Math.min(1, x * (1 + k * 0.15))); y = 1.5 * xc - 0.5 * xc * xc * xc; break; }
      case 'Even Harmonics': y = Math.tanh(x * k * 0.5 + 0.35 * x * x * k * 0.3); break;
      case 'Expand & Compress': y = Math.sign(x) * Math.pow(Math.abs(x), 0.65 + (1 - th) * 0.6); break;
      case 'Leveller': y = Math.sign(x) * Math.pow(Math.abs(x), 0.35 + th * 0.5); break;
      case 'Rectifier': y = Math.abs(Math.tanh(x * k * 0.7)); break;
      case 'Hard Limiter': y = Math.max(-th, Math.min(th, x * (1 + k * 0.2))); break;
    }
    curve[i] = Math.max(-1, Math.min(1, y));
  }
  return curve;
}

async function applyDistortionDSP(buf, p) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const octx = new OAC(buf.numberOfChannels, buf.length, buf.sampleRate);
  const src = octx.createBufferSource(); src.buffer = buf;
  const shaper = octx.createWaveShaper();
  shaper.curve = makeDistortionCurve(p.mode, p.drive, p.threshold);
  shaper.oversample = '4x';
  const dcBlock = octx.createBiquadFilter();
  dcBlock.type = 'highpass'; dcBlock.frequency.value = 20;
  const toneF = octx.createBiquadFilter();
  toneF.type = 'lowpass'; toneF.frequency.value = 1200 + (p.tone / 100) * 14000;
  const makeup = octx.createGain(); makeup.gain.value = Math.pow(10, p.makeup / 20);
  src.connect(shaper); shaper.connect(dcBlock); dcBlock.connect(toneF); toneF.connect(makeup); makeup.connect(octx.destination);
  src.start(0);
  return await octx.startRendering();
}

async function applyCompressorDSP(buf, p) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const octx = new OAC(buf.numberOfChannels, buf.length, buf.sampleRate);
  const src = octx.createBufferSource(); src.buffer = buf;
  const comp = octx.createDynamicsCompressor();
  comp.threshold.value = p.threshold; comp.ratio.value = p.ratio;
  comp.attack.value = p.attack; comp.release.value = p.release;
  const makeup = octx.createGain(); makeup.gain.value = Math.pow(10, p.makeup / 20);
  src.connect(comp); comp.connect(makeup); makeup.connect(octx.destination);
  src.start(0);
  return await octx.startRendering();
}

async function applyDelayDSP(buf, p) {
  const sr = buf.sampleRate;
  const taps = [];
  let acc = 0, maxEndSamples = buf.length;
  for (let r = 1; r <= p.repeats; r++) {
    let dt = p.delayTime;
    if (p.delayType === 'Bouncing Ball') dt = p.delayTime * Math.max(0.12, 1 - (r - 1) / (p.repeats + 1));
    else if (p.delayType === 'Reverse Bouncing Ball') dt = p.delayTime * (0.25 + (r / p.repeats) * 1.1);
    acc += dt;
    const rate = p.pitchPerEcho !== 0 ? Math.pow(2, (p.pitchPerEcho * r) / 12) : 1;
    const endSample = Math.ceil(acc * sr + buf.length / rate);
    if (endSample > maxEndSamples) maxEndSamples = endSample;
    taps.push({ tSec: acc, rate, gain: Math.pow(p.decay, r) });
  }
  const outLen = p.extend ? maxEndSamples : buf.length;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const octx = new OAC(buf.numberOfChannels, outLen, sr);
  const dry = octx.createBufferSource(); dry.buffer = buf; dry.connect(octx.destination); dry.start(0);

  for (const tapInfo of taps) {
    const tap = octx.createBufferSource(); tap.buffer = buf;
    tap.playbackRate.value = tapInfo.rate;
    const g = octx.createGain(); g.gain.value = tapInfo.gain;
    tap.connect(g); g.connect(octx.destination); tap.start(tapInfo.tSec);
  }
  return await octx.startRendering();
}

async function applyEchoDSP(buf, p) {
  const repeats = Math.min(16, Math.max(1, Math.ceil(Math.log(0.01) / Math.log(Math.max(0.05, p.decay)))));
  return await applyDelayDSP(buf, { delayType: 'Regular', delayTime: p.delayTime, decay: p.decay, repeats, pitchPerEcho: 0, extend: true });
}
