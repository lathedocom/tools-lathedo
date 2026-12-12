'use strict';

/* ----------------------------------------------------------------------
   1. CORE STATE, HELPERS & MULTI-CHANNEL MIPMAP PEAK CACHE
   ---------------------------------------------------------------------- */
let audioCtx = null;
let masterGain = null;
let masterLimiter = null;
let masterCeiling = null;
let masterAnalyser = null;
let vuDataArray = null;

let tracks = [];
let nextTrackId = 1;
let nextClipId = 1;
let nextBufId = 1;

const peakCache = new Map();
const MIP_LEVELS = [64, 512, 4096];

let activeTrackId = null;
let activeClipId = null;
let selection = { trackId: null, start: 0, end: 0 };
let clipboard = null;
let noiseProfile = null;

let undoStack = [];
let redoStack = [];
let hasUnsavedChanges = false;
let busy = false;

let pxPerSec = 60;
let touchMode = 'select'; // 'select' | 'pan'
let snapEnabled = true;
let activeSnapSec = null;
let isPlaying = false;
let isLooping = false;
let playhead = 0;
let playStartCtx = 0;
let playStartPos = 0;
let wasInView = true;
let activeLiveNodes = [];
let rafId = null;
let previewSource = null;

let drawScheduled = false;
let currentScrollLeft = 0;
let cachedPlayheads = [];
let cachedLanes = [];
let cachedSpacers = [];
let cachedCanvases = [];
let cachedCanvasCtxs = [];
let cachedHandles = [];
let lastTimelineW = -1;
let cachedTotalW = 0;
let lastCachedPxPerSec = -1;
let lastTimeStr = '';
let lastSbw = -1;
let lastCursorUiUpdate = 0;
let restartDebounceTimer = null;
let confirmResolver = null;

const $ = (id) => document.getElementById(id);
const emptyDropzone = $('emptyDropzone');
const timelineShell = $('timelineShell');
const rulerCanvas = $('rulerCanvas');
const rulerCtx = rulerCanvas.getContext('2d');
const rulerScroll = $('rulerScroll');
const rulerSpacer = $('rulerSpacer');
const rulerPlayhead = $('rulerPlayhead');
const tracksContainer = $('tracksContainer');
const vuCanvas = $('vuCanvas');
const vuCtx = vuCanvas.getContext('2d');
const vuGrad = vuCtx.createLinearGradient(0, 0, vuCanvas.width, 0);
vuGrad.addColorStop(0, '#7fb2ff');
vuGrad.addColorStop(0.7, '#c9a6ff');
vuGrad.addColorStop(1, '#ff6b7a');
const timeDisplay = $('timeDisplay');
const zoomLabel = $('zoomLabel');
const clipStatus = $('clipStatus');
const noiseStatus = $('noiseStatus');
const contextMenu = $('contextMenu');


function createDefaultEq() {
  return {
    enabled: false,
    lowCut: 0,
    low: 0,
    lowMid: 0,
    mid: 0,
    presence: 0,
    high: 0
  };
}

function createDefaultDucking() {
  return {
    enabled: false,
    amountDb: -10,
    thresholdDb: -34,
    attack: 0.08,
    release: 0.35,
    hold: 0.15
  };
}

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// MessageChannel yieldUI (not throttled in background tabs)
const yieldUI = () => new Promise(r => {
  const ch = new MessageChannel();
  ch.port1.onmessage = () => { ch.port1.close(); r(); };
  ch.port2.postMessage(0);
});

function showConfirmModal(title, message) {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    $('confirmTitle').textContent = title;
    $('confirmMessage').textContent = message;
    $('confirmModalOverlay').classList.add('show');
  });
}

function closeConfirmModal(result = false) {
  $('confirmModalOverlay').classList.remove('show');
  if (confirmResolver) {
    const fn = confirmResolver;
    confirmResolver = null;
    fn(result);
  }
}

$('btnCloseConfirm').onclick = () => closeConfirmModal(false);
$('btnConfirmCancel').onclick = () => closeConfirmModal(false);
$('btnConfirmOk').onclick = () => closeConfirmModal(true);

let safetyCeilingCurve = null;
function getSafetyCeilingCurve() {
  if (safetyCeilingCurve) return safetyCeilingCurve;
  const n = 4096;
  const curve = new Float32Array(n);
  const knee = 0.95, head = 0.045;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    const ax = Math.abs(x);
    if (ax <= knee) curve[i] = x;
    else curve[i] = Math.sign(x) * (knee + head * Math.tanh((ax - knee) / head));
  }
  safetyCeilingCurve = curve;
  return curve;
}

function createSafetyCeiling(ctx) {
  const ws = ctx.createWaveShaper();
  ws.curve = getSafetyCeilingCurve();
  ws.oversample = '2x';
  return ws;
}

function ensureCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = Number($('masterVol').value) / 100;

    masterLimiter = audioCtx.createDynamicsCompressor();
    masterLimiter.threshold.value = -1;
    masterLimiter.knee.value = 0;
    masterLimiter.ratio.value = 20;
    masterLimiter.attack.value = 0.003;
    masterLimiter.release.value = 0.1;

    masterCeiling = createSafetyCeiling(audioCtx);

    masterAnalyser = audioCtx.createAnalyser();
    masterAnalyser.fftSize = 256;
    vuDataArray = new Uint8Array(masterAnalyser.frequencyBinCount);

    masterGain.connect(masterLimiter);
    masterLimiter.connect(masterCeiling);
    masterCeiling.connect(masterAnalyser);
    masterAnalyser.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function setLoading(show, title = 'Đang xử lý...', desc = 'Vui lòng chờ...', pct = 0) {
  $('loadingTitle').textContent = title;
  $('loadingDesc').textContent = desc;
  $('progressFill').style.width = `${Math.max(0, Math.min(100, pct))}%`;
  $('loadingOverlay').classList.toggle('show', show);
}

function setProgress(pct, desc) {
  $('progressFill').style.width = `${Math.max(0, Math.min(100, pct))}%`;
  if (desc) $('loadingDesc').textContent = desc;
}

function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icoId = type === 'success' ? '#ic-check' : type === 'error' || type === 'warn' ? '#ic-warn' : '#ic-logo';
  const col = type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : type === 'warn' ? 'var(--warn)' : 'var(--accent-blue)';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'ic ic-sm');
  svg.style.color = col;
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', icoId);
  svg.appendChild(use);
  const span = document.createElement('span');
  span.textContent = String(msg);
  el.appendChild(svg);
  el.appendChild(span);
  $('toastWrap').appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 3100);
}

// Multi-Resolution Peak Cache: scan raw samples once at base mip (64), derive coarser mips hierarchically (~3x faster)
async function registerBufferAsync(buf, onProgress = null) {
  const id = nextBufId++;
  const numCh = buf.numberOfChannels;
  const channels = Array.from({ length: numCh }, (_, c) => buf.getChannelData(c));
  const len = buf.length;
  const levels = {};
  let lastYield = performance.now();

  const baseStep = MIP_LEVELS[0];
  const baseCount = Math.ceil(len / baseStep);
  const baseMins = new Float32Array(baseCount);
  const baseMaxs = new Float32Array(baseCount);
  for (let i = 0; i < baseCount; i++) {
    const start = i * baseStep;
    const end = Math.min(len, start + baseStep);
    let mn = 1, mx = -1;
    for (let c = 0; c < numCh; c++) {
      const data = channels[c];
      for (let j = start; j < end; j++) {
        const v = data[j];
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
    }
    baseMins[i] = mn;
    baseMaxs[i] = mx;
    if ((i & 2047) === 0 && performance.now() - lastYield > 40) {
      if (onProgress) onProgress((i / Math.max(1, baseCount)) * 95);
      await yieldUI();
      lastYield = performance.now();
    }
  }
  levels[baseStep] = { mins: baseMins, maxs: baseMaxs, count: baseCount };

  let prevStep = baseStep;
  let prevLevel = levels[baseStep];
  for (let lIdx = 1; lIdx < MIP_LEVELS.length; lIdx++) {
    const step = MIP_LEVELS[lIdx];
    const ratio = Math.max(1, Math.round(step / prevStep));
    const count = Math.ceil(prevLevel.count / ratio);
    const mins = new Float32Array(count);
    const maxs = new Float32Array(count);
    const pMins = prevLevel.mins;
    const pMaxs = prevLevel.maxs;
    const pCount = prevLevel.count;
    for (let i = 0; i < count; i++) {
      const start = i * ratio;
      const end = Math.min(pCount, start + ratio);
      let mn = 1, mx = -1;
      for (let j = start; j < end; j++) {
        if (pMins[j] < mn) mn = pMins[j];
        if (pMaxs[j] > mx) mx = pMaxs[j];
      }
      mins[i] = mn;
      maxs[i] = mx;
      if ((i & 4095) === 0 && performance.now() - lastYield > 40) {
        await yieldUI();
        lastYield = performance.now();
      }
    }
    levels[step] = { mins, maxs, count };
    prevStep = step;
    prevLevel = levels[step];
    if (onProgress) onProgress(95 + (lIdx / Math.max(1, MIP_LEVELS.length - 1)) * 5);
  }

  peakCache.set(id, levels);
  return id;
}

function gcBufferAndPeakCache() {
  const liveIds = new Set();
  const collectTracks = (arr) => {
    for (const t of arr) {
      for (const c of t.clips) liveIds.add(c.bufferId);
    }
  };
  collectTracks(tracks);
  if (clipboard && clipboard.bufferId) liveIds.add(clipboard.bufferId);
  for (const s of undoStack) collectTracks(s.tracks);
  for (const s of redoStack) collectTracks(s.tracks);

  for (const id of peakCache.keys()) {
    if (!liveIds.has(id)) peakCache.delete(id);
  }
}

function estimateUndoMemoryBytes() {
  const seen = new Set();
  let samples = 0;
  const scan = (arr) => {
    for (const t of arr) {
      for (const c of t.clips) {
        if (!seen.has(c.bufferId) && c.sourceBuffer) {
          seen.add(c.bufferId);
          samples += c.sourceBuffer.length * c.sourceBuffer.numberOfChannels;
        }
      }
    }
  };
  scan(tracks);
  for (const s of undoStack) scan(s.tracks);
  for (const s of redoStack) scan(s.tracks);
  return samples * 4;
}

function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function clipDur(clip, speed = 1) {
  return Math.max(0, (clip.trimEnd - clip.trimStart) / (speed || 1));
}

function getTotalDuration(excludeBgm = false) {
  let max = 0;
  for (const t of tracks) {
    if (excludeBgm && t.isBgm) continue;
    for (const c of t.clips) {
      const end = c.offset + clipDur(c, t.speed);
      if (end > max) max = end;
    }
  }
  return max;
}

function getTimelineWidth() {
  const firstLane = cachedLanes[0] || document.querySelector('.track-lane');
  const avail = Math.max(260, (firstLane && firstLane.clientWidth) || rulerScroll.clientWidth || (window.innerWidth - 30));
  const durW = Math.ceil((getTotalDuration() + 6) * pxPerSec);
  return Math.max(avail, durW);
}
