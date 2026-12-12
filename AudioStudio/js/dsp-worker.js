'use strict';

/* ==========================================================================
   LATHEDO AUDIO STUDIO — DEDICATED DSP WEB WORKER
   Handles CPU-intensive FFT Denoise, WSOLA Tempo, and Pitch Shifting (Cubic)
   off the main thread so the UI remains smooth on 30-60 minute files.
   ========================================================================== */
const FFT_SIZE = 2048;
const HANN_WIN = new Float32Array(FFT_SIZE);
for (let i = 0; i < FFT_SIZE; i++) {
  HANN_WIN[i] = 0.5 * (1 - Math.cos(2 * Math.PI * (i + 0.5) / FFT_SIZE));
}

function fftRadix2(re, im, inverse) {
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
  if (inverse) {
    for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}

function runDenoiseWorker(channels, noiseProfile, params, postProg) {
  const numCh = channels.length;
  const hop = FFT_SIZE >> 1;
  const bins = (FFT_SIZE >> 1) + 1;
  const floorGain = Math.pow(10, -params.reductionDb / 20);
  const sens = params.sensitivity;
  const smooth = Math.round(params.smoothing);
  const outChannels = [];
  let lastPost = performance.now();

  for (let ch = 0; ch < numCh; ch++) {
    const src = channels[ch];
    const len = src.length;
    const dst = new Float32Array(len);
    const norm = new Float32Array(len);
    const re = new Float32Array(FFT_SIZE);
    const im = new Float32Array(FFT_SIZE);
    const gains = new Float32Array(bins);
    const prevGains = new Float32Array(bins);
    prevGains.fill(1);
    const sm = smooth > 0 ? new Float32Array(bins) : null;

    for (let pos = 0; pos < len; pos += hop) {
      for (let i = 0; i < FFT_SIZE; i++) {
        re[i] = (pos + i < len ? src[pos + i] : 0) * HANN_WIN[i];
        im[i] = 0;
      }
      fftRadix2(re, im, false);
      for (let k = 0; k < bins; k++) {
        const mag = Math.hypot(re[k], im[k]) + 1e-9;
        const rawG = Math.max(floorGain, Math.max(0, (mag - noiseProfile[k] * sens) / mag));
        if (pos === 0) {
          gains[k] = rawG;
        } else {
          const prev = prevGains[k];
          gains[k] = rawG > prev ? (0.2 * prev + 0.8 * rawG) : (0.8 * prev + 0.2 * rawG);
        }
        prevGains[k] = gains[k];
      }
      if (smooth > 0) {
        for (let k = 0; k < bins; k++) {
          let s = 0, c = 0;
          for (let d = -smooth; d <= smooth; d++) {
            if (k + d >= 0 && k + d < bins) { s += gains[k + d]; c++; }
          }
          sm[k] = s / c;
        }
        gains.set(sm);
      }
      for (let k = 0; k < bins; k++) {
        re[k] *= gains[k];
        im[k] *= gains[k];
        if (k > 0 && k < FFT_SIZE / 2) {
          re[FFT_SIZE - k] *= gains[k];
          im[FFT_SIZE - k] *= gains[k];
        }
      }
      fftRadix2(re, im, true);
      for (let i = 0; i < FFT_SIZE && pos + i < len; i++) {
        dst[pos + i] += re[i] * HANN_WIN[i];
        norm[pos + i] += HANN_WIN[i] * HANN_WIN[i];
      }
      const now = performance.now();
      if (now - lastPost > 50) {
        postProg(((ch + pos / Math.max(1, len)) / numCh) * 100);
        lastPost = now;
      }
    }
    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      out[i] = norm[i] > 1e-6 ? dst[i] / norm[i] : src[i];
    }
    outChannels.push(out);
  }
  return outChannels;
}

function runWsolaWorker(channels, sr, tempoFactor, postProg) {
  const numCh = channels.length;
  const srcLen = channels[0].length;
  const winSize = Math.round(sr * 0.04);
  const synHop = Math.round(winSize / 2);
  const anaHop = Math.max(1, Math.round(synHop * tempoFactor));
  const searchRange = Math.round(sr * 0.012);
  const outLen = Math.max(winSize, Math.round(srcLen / tempoFactor));
  const win = new Float32Array(winSize);
  for (let i = 0; i < winSize; i++) {
    win[i] = 0.5 * (1 - Math.cos(2 * Math.PI * i / (winSize - 1)));
  }

  const outChannels = [];
  let lastPost = performance.now();

  for (let ch = 0; ch < numCh; ch++) {
    const src = channels[ch];
    const out = new Float32Array(outLen);
    if (src.length <= winSize) {
      const copyLen = Math.min(outLen, src.length);
      for (let i = 0; i < copyLen; i++) out[i] = src[i];
      outChannels.push(out);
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
      const now = performance.now();
      if (now - lastPost > 50) {
        postProg(((ch + Math.min(1, synPos / outLen)) / numCh) * 100);
        lastPost = now;
      }
    }
    for (let i = 0; i < outLen; i++) {
      out[i] = norm[i] > 1e-5 ? tmpDst[i] / norm[i] : 0;
    }
    outChannels.push(out);
  }
  return outChannels;
}

// Catmull-Rom cubic interpolation for noticeably cleaner pitch shifting
function resampleCubicChannels(channels, targetLength) {
  const numCh = channels.length;
  const srcLen = channels[0].length;
  const ratio = (srcLen - 1) / Math.max(1, targetLength - 1);
  const outChannels = [];
  for (let ch = 0; ch < numCh; ch++) {
    const src = channels[ch];
    const dst = new Float32Array(targetLength);
    for (let i = 0; i < targetLength; i++) {
      const pos = i * ratio;
      const i1 = Math.floor(pos);
      const t = pos - i1;
      const i0 = Math.max(0, i1 - 1);
      const i2 = Math.min(srcLen - 1, i1 + 1);
      const i3 = Math.min(srcLen - 1, i1 + 2);
      const p0 = src[i0], p1 = src[i1], p2 = src[i2], p3 = src[i3];
      const t2 = t * t, t3 = t2 * t;
      dst[i] = 0.5 * (
        (2 * p1) +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3
      );
    }
    outChannels.push(dst);
  }
  return outChannels;
}

self.onmessage = function (e) {
  const msg = e.data;
  const id = msg.id;
  const postProg = (pct) => self.postMessage({ id, type: 'progress', pct });
  try {
    const channels = msg.channels.map(ab => new Float32Array(ab));
    let resultChannels;
    if (msg.task === 'denoise') {
      const prof = new Float32Array(msg.noiseProfile);
      resultChannels = runDenoiseWorker(channels, prof, msg.params, postProg);
    } else if (msg.task === 'wsola') {
      resultChannels = runWsolaWorker(channels, msg.sampleRate, msg.tempoFactor, postProg);
    } else if (msg.task === 'pitch') {
      const origLen = channels[0].length;
      const pitchRatio = Math.pow(2, msg.semitones / 12);
      const stretched = runWsolaWorker(channels, msg.sampleRate, 1 / pitchRatio, (p) => postProg(p * 0.88));
      resultChannels = resampleCubicChannels(stretched, origLen);
      postProg(100);
    } else {
      throw new Error('Unknown DSP worker task: ' + msg.task);
    }
    const transfers = resultChannels.map(ch => ch.buffer);
    self.postMessage({
      id,
      type: 'done',
      channels: transfers,
      length: resultChannels[0].length
    }, transfers);
  } catch (err) {
    self.postMessage({
      id,
      type: 'error',
      message: err && err.message ? err.message : String(err)
    });
  }
};
