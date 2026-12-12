'use strict';

/* ----------------------------------------------------------------------
   11. AUDIO EXPORT MODAL (MP3 / WAV / M4A / OGG via Mediabunny) & .LAP (v3)
   ---------------------------------------------------------------------- */
const MEDIABUNNY_CLASSIC_SOURCES = [
  'js/mediabunny.min.cjs',
  'js/mediabunny.min.js',
  'https://cdn.jsdelivr.net/npm/mediabunny/dist/bundles/mediabunny.min.cjs'
];
const MEDIABUNNY_ESM_SOURCES = [
  './js/mediabunny.min.mjs',
  'https://cdn.jsdelivr.net/npm/mediabunny/dist/bundles/mediabunny.min.mjs'
];
const MEDIABUNNY_MP3_CLASSIC_SOURCES = [
  'js/mediabunny-mp3-encoder.min.cjs',
  'js/mediabunny-mp3-encoder.min.js',
  'https://cdn.jsdelivr.net/npm/@mediabunny/mp3-encoder/dist/bundles/mediabunny-mp3-encoder.min.cjs',
  'https://cdn.jsdelivr.net/npm/@mediabunny/mp3-encoder/dist/bundles/mediabunny-mp3-encoder.min.js'
];
const MEDIABUNNY_MP3_ESM_SOURCES = [
  './js/mediabunny-mp3-encoder.min.mjs',
  'https://cdn.jsdelivr.net/npm/@mediabunny/mp3-encoder/dist/bundles/mediabunny-mp3-encoder.min.mjs'
];

let mediabunnyCorePromise = null;
let mediabunnyMp3Promise = null;
let mp3EncoderRegistered = false;

const exportModalState = {
  mode: 'mix', // 'mix' | 'clip'
  format: 'mp3', // 'mp3' | 'wav' | 'm4a' | 'ogg'
  kbps: 192, // 128 | 192 | 320
  targetDur: 0,
  targetSr: 44100,
  targetLabel: 'Toàn bộ bản phối',
  clipRef: null,
  trackRef: null
};

function parseExportSelectValue(val) {
  if (!val || val === 'wav') return { format: 'wav', kbps: 0 };
  const parts = String(val).split('-');
  const format = ['mp3', 'm4a', 'ogg'].includes(parts[0]) ? parts[0] : 'mp3';
  const kbps = [128, 192, 320].includes(Number(parts[1])) ? Number(parts[1]) : 192;
  return { format, kbps };
}

function getExportFormatConfig(overrideFormat = null, overrideKbps = null) {
  const fromSel = parseExportSelectValue(($('exportFormat') && $('exportFormat').value) || 'mp3-192');
  const format = overrideFormat || fromSel.format;
  const kbps = format === 'wav' ? 0 : (overrideKbps || fromSel.kbps || 192);
  if (format === 'wav') {
    return { format: 'wav', kbps: 0, ext: 'wav', mime: 'audio/wav', btnText: 'Xuất WAV', clipText: 'Xuất riêng clip (.WAV)', desc: 'WAV 16-bit PCM', engine: 'Nội bộ (PCM)' };
  }
  if (format === 'm4a') {
    return { format: 'm4a', kbps, ext: 'm4a', mime: 'audio/mp4', btnText: 'Xuất M4A', clipText: 'Xuất riêng clip (.M4A)', desc: `M4A / AAC ${kbps} kbps`, engine: 'Mediabunny + WebCodecs' };
  }
  if (format === 'ogg') {
    return { format: 'ogg', kbps, ext: 'ogg', mime: 'audio/ogg', btnText: 'Xuất OGG', clipText: 'Xuất riêng clip (.OGG)', desc: `OGG / Opus ${kbps} kbps`, engine: 'Mediabunny + WebCodecs' };
  }
  return { format: 'mp3', kbps, ext: 'mp3', mime: 'audio/mpeg', btnText: 'Xuất MP3', clipText: 'Xuất riêng clip (.MP3)', desc: `MP3 ${kbps} kbps`, engine: 'Mediabunny + LAME WASM' };
}

function getAudibleDuration() {
  let max = 0;
  for (const t of tracks) {
    if (!isTrackAudible(t)) continue;
    for (const c of t.clips) {
      const end = c.offset + clipDur(c, t.speed);
      if (end > max) max = end;
    }
  }
  return max;
}

function getExportSampleRate(rawSr, format) {
  const sr = Number(rawSr) || 44100;
  if (format === 'wav') return sr;
  if (format === 'ogg') return 48000; // Opus native rate
  // MP3 / AAC standard max 48 kHz
  return sr > 48000 ? 48000 : sr;
}

function syncFooterSelectFromModal() {
  const sel = $('exportFormat');
  if (!sel) return;
  const key = exportModalState.format === 'wav' ? 'wav' : `${exportModalState.format}-${exportModalState.kbps}`;
  let opt = Array.from(sel.options).find(o => o.value === key);
  if (!opt && exportModalState.format !== 'wav') {
    const labelMap = { mp3: 'MP3', m4a: 'M4A / AAC', ogg: 'OGG / Opus' };
    opt = document.createElement('option');
    opt.value = key;
    opt.textContent = `${labelMap[exportModalState.format] || exportModalState.format.toUpperCase()} ${exportModalState.kbps} kbps`;
    sel.appendChild(opt);
  }
  if (opt) sel.value = key;
}

function updateExportFormatUI() {
  const cfg = getExportFormatConfig();
  const lbl = $('exportMixLabel');
  if (lbl) lbl.textContent = cfg.btnText;
  const btn = $('btnExportMix');
  if (btn) btn.title = `Mở bảng xuất âm thanh (${cfg.desc})`;
  const ctxLbl = $('ctxExportClipLabel');
  if (ctxLbl) ctxLbl.textContent = cfg.clipText;
}

function fmtFileSize(bytes) {
  if (!isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function estimateExportBytes(durSec, sr, format, kbps) {
  if (!isFinite(durSec) || durSec <= 0) return 0;
  if (format === 'wav') return Math.round(durSec * (sr || 44100) * 2 * 2) + 44;
  return Math.round(durSec * ((kbps || 192) * 1000 / 8));
}

function updateExportModalUI() {
  const cfg = getExportFormatConfig(exportModalState.format, exportModalState.kbps);
  const isWav = cfg.format === 'wav';

  $('expFileExt').textContent = `.${cfg.ext}`;
  $('btnConfirmExportText').textContent = `Xuất .${cfg.ext.toUpperCase()}`;
  $('expInfoTarget').textContent = exportModalState.targetLabel;
  $('expInfoDur').textContent = fmtTime(exportModalState.targetDur);
  $('expInfoEngine').textContent = cfg.engine;

  const estBytes = estimateExportBytes(exportModalState.targetDur, exportModalState.targetSr, cfg.format, cfg.kbps);
  $('expInfoSize').textContent = `~${fmtFileSize(estBytes)}`;

  document.querySelectorAll('#expFmtGrid .exp-fmt-card').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.expFmt === cfg.format);
  });
  document.querySelectorAll('#expQualRow .exp-qual-btn').forEach(btn => {
    btn.disabled = isWav;
    btn.classList.toggle('active', !isWav && Number(btn.dataset.expKbps) === cfg.kbps);
  });
  $('expQualRow').style.display = isWav ? 'none' : 'grid';
  $('expWavNote').style.display = isWav ? 'block' : 'none';
  $('expQualLabel').textContent = isWav ? 'Chất lượng đầu ra' : `Chất lượng nén ${cfg.ext.toUpperCase()} (Bitrate)`;
}

function openExportModal(mode = 'mix') {
  if (mode === 'mix') {
    const audible = tracks.filter(isTrackAudible);
    if (!audible.length) { toast('Không có track nào đang bật.', 'error'); return; }
    const dur = getAudibleDuration();
    if (dur <= 0.005) { toast('Chưa có nội dung âm thanh ở các track đang bật.', 'warn'); return; }
    exportModalState.mode = 'mix';
    exportModalState.targetDur = dur;
    exportModalState.targetSr = audioCtx ? audioCtx.sampleRate : 44100;
    exportModalState.targetLabel = `Bản phối (${audible.length} track)`;
    exportModalState.trackRef = null;
    exportModalState.clipRef = null;
    $('exportModalTitle').textContent = 'Xuất bản phối âm thanh';
    $('expFileName').value = 'lathedo-audio-studio-mix';
  } else {
    const track = getActiveTrack();
    if (!track) { toast('Không tìm thấy track.', 'error'); return; }
    const clip = track.clips.find(c => c.id === activeClipId) || findClipAtTime(track, playhead);
    if (!clip) { toast('Hãy chọn trực tiếp một clip trên track này trước khi xuất.', 'warn'); return; }
    exportModalState.mode = 'clip';
    exportModalState.targetDur = clipDur(clip, track.speed);
    exportModalState.targetSr = clip.sourceBuffer.sampleRate;
    exportModalState.targetLabel = `Clip: ${clip.name.length > 22 ? clip.name.slice(0, 20) + '…' : clip.name}`;
    exportModalState.trackRef = track;
    exportModalState.clipRef = clip;
    $('exportModalTitle').textContent = 'Xuất riêng clip âm thanh';
    const safeBase = clip.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}\-_ ]+/gu, '_').trim() || 'clip';
    $('expFileName').value = `${safeBase}-clip`;
  }

  const parsed = parseExportSelectValue(($('exportFormat') && $('exportFormat').value) || 'mp3-192');
  exportModalState.format = parsed.format;
  if (parsed.kbps) exportModalState.kbps = parsed.kbps;
  if ($('expChkNormalize') && $('chkNormalize')) {
    $('expChkNormalize').checked = $('chkNormalize').checked;
  }

  updateExportModalUI();
  $('exportModalOverlay').classList.add('show');
}

function closeExportModal() {
  $('exportModalOverlay').classList.remove('show');
}

function loadExternalScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => { s.remove(); reject(new Error(`Không tải được ${src}`)); };
    document.head.appendChild(s);
  });
}

async function loadFirstAvailableScript(candidates, checkGlobal) {
  if (checkGlobal()) return true;
  for (const url of candidates) {
    const isRemote = /^https?:\/\//i.test(url);
    if (isRemote && !navigator.onLine) continue;
    try {
      await loadExternalScript(url);
      if (checkGlobal()) return true;
    } catch (_) {}
  }
  return false;
}

async function loadFirstAvailableEsm(candidates, assignGlobal, checkGlobal) {
  if (checkGlobal()) return true;
  if (location.protocol === 'file:') return false; // dynamic import of local/remote ESM blocked on file://
  for (const url of candidates) {
    const isRemote = /^https?:\/\//i.test(url);
    if (isRemote && !navigator.onLine) continue;
    try {
      const mod = await import(url);
      if (mod) {
        assignGlobal(mod);
        if (checkGlobal()) return true;
      }
    } catch (_) {}
  }
  return false;
}

async function ensureMediabunnyCore() {
  const isReady = () => !!(window.Mediabunny && window.Mediabunny.Output && window.Mediabunny.AudioBufferSource);
  if (isReady()) return true;
  if (mediabunnyCorePromise) return await mediabunnyCorePromise;

  mediabunnyCorePromise = (async () => {
    const okClassic = await loadFirstAvailableScript(MEDIABUNNY_CLASSIC_SOURCES, isReady);
    if (okClassic) return true;
    return await loadFirstAvailableEsm(
      MEDIABUNNY_ESM_SOURCES,
      (mod) => { window.Mediabunny = mod.default && mod.default.Output ? mod.default : mod; },
      isReady
    );
  })();

  const ok = await mediabunnyCorePromise;
  if (!ok) mediabunnyCorePromise = null;
  return ok;
}

async function ensureMediabunnyMp3() {
  if (window.Mediabunny && mp3EncoderRegistered) return { ok: true };
  if (mediabunnyMp3Promise) return await mediabunnyMp3Promise;

  mediabunnyMp3Promise = (async () => {
    const hasCore = await ensureMediabunnyCore();
    if (!hasCore) return { ok: false, reason: 'missing-core' };

    const mb = window.Mediabunny;
    let nativeSupported = false;
    try {
      if (typeof mb.canEncodeAudio === 'function') {
        nativeSupported = await mb.canEncodeAudio('mp3');
      }
    } catch (_) {}

    if (!nativeSupported && !mp3EncoderRegistered) {
      const isExtReady = () => !!(window.MediabunnyMp3Encoder && typeof window.MediabunnyMp3Encoder.registerMp3Encoder === 'function');
      let hasExt = await loadFirstAvailableScript(MEDIABUNNY_MP3_CLASSIC_SOURCES, isExtReady);
      if (!hasExt) {
        hasExt = await loadFirstAvailableEsm(
          MEDIABUNNY_MP3_ESM_SOURCES,
          (mod) => { window.MediabunnyMp3Encoder = mod.default && mod.default.registerMp3Encoder ? mod.default : mod; },
          isExtReady
        );
      }
      if (!hasExt) return { ok: false, reason: 'missing-mp3-ext' };
      window.MediabunnyMp3Encoder.registerMp3Encoder();
    }

    mp3EncoderRegistered = true;
    return { ok: true };
  })();

  const res = await mediabunnyMp3Promise;
  if (!res.ok) mediabunnyMp3Promise = null;
  return res;
}

function sliceAudioBufferBySamples(buf, s0, s1) {
  ensureCtx();
  const len = Math.max(1, s1 - s0);
  const out = audioCtx.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    out.getChannelData(ch).set(buf.getChannelData(ch).subarray(s0, s0 + len));
  }
  return out;
}

async function encodeWithMediabunny(buf, format = 'mp3', kbps = 192, onProgress = null) {
  const mb = window.Mediabunny;
  const { Output, BufferTarget, AudioBufferSource } = mb;

  let outputFormat;
  let codec;
  let mime;
  if (format === 'mp3') {
    outputFormat = new mb.Mp3OutputFormat();
    codec = 'mp3';
    mime = 'audio/mpeg';
  } else if (format === 'm4a') {
    outputFormat = new mb.Mp4OutputFormat({ fastStart: 'in-memory' });
    codec = 'aac';
    mime = 'audio/mp4';
  } else if (format === 'ogg') {
    outputFormat = new mb.OggOutputFormat();
    codec = 'opus';
    mime = 'audio/ogg';
  } else {
    throw new Error(`Định dạng không hỗ trợ: ${format}`);
  }

  if (format !== 'mp3' && typeof mb.canEncodeAudio === 'function') {
    const supported = await mb.canEncodeAudio(codec);
    if (!supported) {
      throw new Error(`Trình duyệt hiện tại không hỗ trợ mã hóa ${codec.toUpperCase()} qua WebCodecs.`);
    }
  }

  const target = new BufferTarget();
  const output = new Output({ format: outputFormat, target });

  const bitrateBps = kbps * 1000;
  const audioSource = new AudioBufferSource({ codec, bitrate: bitrateBps });
  output.addAudioTrack(audioSource);
  await output.start();

  // Feed in 5-second sample-exact chunks so the progress bar updates smoothly on long audio
  const chunkSamples = Math.max(buf.sampleRate * 5, 44100);
  if (buf.length <= chunkSamples) {
    await audioSource.add(buf);
    if (onProgress) onProgress(90);
  } else {
    for (let pos = 0; pos < buf.length; pos += chunkSamples) {
      const end = Math.min(buf.length, pos + chunkSamples);
      const part = sliceAudioBufferBySamples(buf, pos, end);
      await audioSource.add(part);
      if (onProgress) onProgress((end / buf.length) * 95);
    }
  }

  if (typeof audioSource.close === 'function') audioSource.close();
  await output.finalize();
  if (onProgress) onProgress(100);

  if (!target.buffer) throw new Error(`Mediabunny không trả về dữ liệu ${format.toUpperCase()}.`);
  return new Blob([target.buffer], { type: mime });
}

async function encodeRenderedBuffer(rendered, baseName, format, kbps) {
  const cfg = getExportFormatConfig(format, kbps);
  if (cfg.format !== 'wav') {
    let ready = false;
    if (cfg.format === 'mp3') {
      setProgress(65, 'Đang nạp Mediabunny + MP3 Encoder (WASM)...');
      const loader = await ensureMediabunnyMp3();
      ready = loader.ok;
    } else {
      setProgress(65, `Đang nạp Mediabunny (${cfg.desc})...`);
      ready = await ensureMediabunnyCore();
    }

    if (ready) {
      try {
        setProgress(70, `Đang mã hóa ${cfg.desc}...`);
        const blob = await encodeWithMediabunny(rendered, cfg.format, cfg.kbps, (p) => setProgress(70 + p * 0.29));
        const filename = `${baseName}.${cfg.ext}`;
        downloadBlob(blob, filename);
        return { filename, sizeText: fmtFileSize(blob.size), formatLabel: `${cfg.desc} • Mediabunny` };
      } catch (encErr) {
        console.error(`Mediabunny ${cfg.format} encode error:`, encErr);
        setLoading(false);
        const isFileProto = location.protocol === 'file:';
        const hint = isFileProto
          ? 'Trình duyệt có thể đang chặn Web Worker / WASM khi mở trực tiếp qua file://. Hãy chạy qua máy chủ cục bộ (localhost) hoặc GitHub Pages (https://).'
          : `Chi tiết: ${encErr && encErr.message ? encErr.message : 'Lỗi mã hóa âm thanh'}.`;
        const fallbackWav = await showConfirmModal(
          `Không thể mã hóa ${cfg.ext.toUpperCase()} bằng Mediabunny`,
          `${hint} Bạn có muốn xuất sang định dạng .WAV 16-bit ngay bây giờ không?`
        );
        if (!fallbackWav) return null;
        setLoading(true, 'Đang mã hóa WAV 16-bit...', 'Đang chuyển sang xuất .WAV...', 88);
        await yieldUI();
      }
    } else {
      setLoading(false);
      const needed = cfg.format === 'mp3'
        ? 'js/mediabunny.min.cjs và js/mediabunny-mp3-encoder.min.cjs'
        : 'js/mediabunny.min.cjs';
      const fallbackWav = await showConfirmModal(
        `Chưa có gói Mediabunny (${cfg.ext.toUpperCase()})`,
        `Chưa tìm thấy tệp cục bộ ${needed} (và đang mất mạng để tải CDN). Hãy đặt tệp vào thư mục js/ để xuất ${cfg.ext.toUpperCase()} 100% offline. Bạn có muốn xuất sang .WAV 16-bit ngay bây giờ không?`
      );
      if (!fallbackWav) return null;
      setLoading(true, 'Đang mã hóa WAV 16-bit...', 'Đang chuyển sang xuất .WAV...', 88);
      await yieldUI();
    }
  } else {
    setProgress(88, 'Đang mã hóa WAV 16-bit...');
    await yieldUI();
  }
  const wavBlob = encodeWav16(rendered);
  const filename = `${baseName}.wav`;
  downloadBlob(wavBlob, filename);
  return { filename, sizeText: fmtFileSize(wavBlob.size), formatLabel: 'WAV 16-bit PCM' };
}

function normalizeBuffer(buf, targetPeak = 0.944) {
  let maxAbs = 0;
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > maxAbs) maxAbs = a; }
  }
  if (maxAbs > 1e-5) {
    const gain = targetPeak / maxAbs;
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] *= gain;
    }
  }
  return buf;
}

function encodeWav16(buf) {
  const numCh = buf.numberOfChannels, sr = buf.sampleRate, len = buf.length;
  const blockAlign = numCh * 2, dataSize = len * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize), v = new DataView(ab);
  const ws = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + dataSize, true); ws(8, 'WAVE');
  ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, numCh, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * blockAlign, true); v.setUint16(32, blockAlign, true);
  v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, dataSize, true);
  const chs = Array.from({ length: numCh }, (_, c) => buf.getChannelData(c));
  let off = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, chs[c][i]));
      v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function executeFullMixExport(baseName, format, kbps, shouldNormalize) {
  if (busy) return;
  const audible = tracks.filter(isTrackAudible);
  if (!audible.length) { toast('Không có track nào đang bật.', 'error'); return; }
  const total = getAudibleDuration();
  if (total <= 0.005) { toast('Chưa có nội dung âm thanh ở các track đang bật.', 'warn'); return; }
  if (isPlaying) pausePlay();
  busy = true;
  const cfg = getExportFormatConfig(format, kbps);
  setLoading(true, `Đang hòa âm & xuất ${cfg.ext.toUpperCase()}...`, `Đang kết xuất bản phối (${cfg.desc})...`, 20);
  await yieldUI();
  try {
    const rawSr = audioCtx ? audioCtx.sampleRate : 44100;
    const sr = getExportSampleRate(rawSr, cfg.format);
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const octx = new OAC(2, Math.max(1, Math.ceil(total * sr)), sr);
    const offMaster = octx.createGain();
    offMaster.gain.value = Number($('masterVol').value) / 100;
    const offLim = octx.createDynamicsCompressor();
    offLim.threshold.value = -1; offLim.knee.value = 0; offLim.ratio.value = 20; offLim.attack.value = 0.003; offLim.release.value = 0.1;
    const offCeiling = createSafetyCeiling(octx);
    offMaster.connect(offLim); offLim.connect(offCeiling); offCeiling.connect(octx.destination);

    for (const t of audible) scheduleTrackOnCtx(octx, t, offMaster, 0, 0);
    setProgress(55, 'Đang render âm thanh...');
    const rendered = await octx.startRendering();
    if (shouldNormalize) normalizeBuffer(rendered);
    const res = await encodeRenderedBuffer(rendered, baseName, cfg.format, cfg.kbps);
    setLoading(false);
    if (res) {
      toast(`Đã xuất ${res.filename} (${res.formatLabel} • ${res.sizeText})!`, 'success');
    }
  } catch (err) {
    console.error(err); setLoading(false); toast('Lỗi khi xuất tệp âm thanh.', 'error');
  } finally {
    busy = false;
  }
}

async function executeActiveClipExport(track, clip, baseName, format, kbps, shouldNormalize) {
  if (busy) return;
  if (!track || !clip) { toast('Không tìm thấy clip để xuất.', 'warn'); return; }
  if (isPlaying) pausePlay();
  busy = true;
  const cfg = getExportFormatConfig(format, kbps);
  setLoading(true, `Đang xuất riêng clip (${cfg.ext.toUpperCase()})...`, `Áp dụng mixer cho "${clip.name}"...`, 25);
  await yieldUI();
  try {
    const sr = getExportSampleRate(clip.sourceBuffer.sampleRate, cfg.format);
    const dur = clipDur(clip, track.speed);
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const octx = new OAC(2, Math.max(1, Math.ceil(dur * sr)), sr);
    const lim = octx.createDynamicsCompressor();
    lim.threshold.value = -1; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.1;
    const ceiling = createSafetyCeiling(octx);
    lim.connect(ceiling); ceiling.connect(octx.destination);
    const tempTrack = { ...track, fadeIn: 0, fadeOut: 0, ducking: createDefaultDucking(), clips: [{ ...clip, offset: 0, xfadeIn: 0, xfadeOut: 0 }] };
    scheduleTrackOnCtx(octx, tempTrack, lim, 0, 0);
    setProgress(55, 'Đang render clip...');
    const rendered = await octx.startRendering();
    if (shouldNormalize) normalizeBuffer(rendered);
    const res = await encodeRenderedBuffer(rendered, baseName, cfg.format, cfg.kbps);
    setLoading(false);
    if (res) {
      toast(`Đã xuất riêng ${res.filename} (${res.formatLabel} • ${res.sizeText})!`, 'success');
    }
  } catch (err) {
    console.error(err); setLoading(false); toast('Lỗi khi xuất riêng clip.', 'error');
  } finally {
    busy = false;
  }
}

function exportFullMix() {
  openExportModal('mix');
}

function exportActiveClip() {
  openExportModal('clip');
}

async function runExportFromModal() {
  const rawName = ($('expFileName') && $('expFileName').value) || '';
  const safeBase = rawName.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}\-_ ]+/gu, '_').trim() || 'lathedo-audio';
  const format = exportModalState.format;
  const kbps = exportModalState.kbps;
  const shouldNorm = !!($('expChkNormalize') && $('expChkNormalize').checked);
  if ($('chkNormalize')) $('chkNormalize').checked = shouldNorm;
  syncFooterSelectFromModal();
  updateExportFormatUI();
  closeExportModal();

  if (exportModalState.mode === 'clip') {
    await executeActiveClipExport(exportModalState.trackRef, exportModalState.clipRef, safeBase, format, kbps, shouldNorm);
  } else {
    await executeFullMixExport(safeBase, format, kbps, shouldNorm);
  }
}

// Binary .lap v3 format: [4B Magic "LAPF"][Uint32 version=3][Uint32 headerLen][UTF-8 JSON][0..3B zero pad to 4B align][Raw Float32Array channels]
const LAP_MAGIC = [0x4C, 0x41, 0x50, 0x46]; // "LAPF"
const LAP_VERSION = 3;

async function saveProject() {
  if (busy || !tracks.length) return;
  busy = true;
  setLoading(true, 'Đang lưu dự án nhị phân (.lap)...', 'Đang đóng gói Float32 không suy hao...', 25);
  await yieldUI();
  try {
    const bufMap = new Map();
    for (const t of tracks) {
      for (const c of t.clips) {
        if (!bufMap.has(c.bufferId)) bufMap.set(c.bufferId, c.sourceBuffer);
      }
    }
    const buffersMeta = [];
    const rawParts = [];
    for (const [id, buf] of bufMap.entries()) {
      buffersMeta.push({ id, channels: buf.numberOfChannels, length: buf.length, sampleRate: buf.sampleRate });
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        rawParts.push(buf.getChannelData(ch));
      }
    }
    const meta = {
      version: LAP_VERSION,
      masterVol: Number($('masterVol').value),
      tracks: tracks.map(t => ({
        id: t.id, name: t.name, isBgm: !!t.isBgm, volume: t.volume, bass: t.bass,
        speed: t.speed, voiceClarity: !!t.voiceClarity, fadeIn: t.fadeIn, fadeOut: t.fadeOut,
        muted: !!t.muted, solo: !!t.solo,
        eq: t.eq ? { ...t.eq } : createDefaultEq(),
        ducking: t.ducking ? { ...t.ducking } : createDefaultDucking(),
        clips: t.clips.map(c => ({
          id: c.id, bufferId: c.bufferId, name: c.name,
          trimStart: c.trimStart, trimEnd: c.trimEnd, offset: c.offset,
          xfadeIn: Number(c.xfadeIn) || 0, xfadeOut: Number(c.xfadeOut) || 0,
          fadeIn: Number(c.fadeIn) || 0, fadeOut: Number(c.fadeOut) || 0
        }))
      })),
      buffers: buffersMeta
    };
    const headBytes = new TextEncoder().encode(JSON.stringify(meta));
    const padLen = (4 - (headBytes.byteLength % 4)) % 4;
    const prefix = new ArrayBuffer(12);
    const pv = new DataView(prefix);
    for (let i = 0; i < 4; i++) pv.setUint8(i, LAP_MAGIC[i]);
    pv.setUint32(4, LAP_VERSION, true);
    pv.setUint32(8, headBytes.byteLength, true);

    const blobParts = [prefix, headBytes];
    if (padLen > 0) blobParts.push(new Uint8Array(padLen));
    for (let i = 0; i < rawParts.length; i++) blobParts.push(rawParts[i]);
    const blob = new Blob(blobParts, { type: 'application/octet-stream' });

    setProgress(90, 'Đang tải xuống...');
    await yieldUI();
    downloadBlob(blob, 'lathedo-project.lap');
    hasUnsavedChanges = false;
    setLoading(false);
    toast('Đã lưu dự án lathedo-project.lap (32-bit float v3)!', 'success');
  } catch (err) {
    console.error(err); setLoading(false); toast('Lỗi khi lưu dự án.', 'error');
  } finally {
    busy = false;
  }
}

async function loadProject(file) {
  if (busy || !file) return;
  if (hasUnsavedChanges && tracks.length > 0) {
    const ok = await showConfirmModal(
      'Mở dự án mới?',
      'Dự án hiện tại có thay đổi chưa lưu. Bạn có chắc chắn muốn mở tệp dự án mới và thay thế không?'
    );
    if (!ok) return;
  }
  busy = true;
  stopPlay();
  ensureCtx();
  setLoading(true, 'Đang mở dự án .lap...', 'Đang kiểm tra mã nhận dạng & đọc Float32...', 15);
  await yieldUI();
  try {
    if (file.size < 12) throw new Error('Tệp dự án .lap quá nhỏ hoặc bị hỏng.');
    const prefixAb = await file.slice(0, 12).arrayBuffer();
    const pv = new DataView(prefixAb);
    const hasMagic = LAP_MAGIC.every((b, i) => pv.getUint8(i) === b);
    if (!hasMagic) {
      throw new Error('Tệp không phải định dạng dự án .lap v3 hợp lệ (sai mã nhận dạng LAPF).');
    }

    const binVer = pv.getUint32(4, true);
    if (binVer !== LAP_VERSION) {
      throw new Error(`Phiên bản dự án .lap (v${binVer}) không được hỗ trợ.`);
    }
    const headerLen = pv.getUint32(8, true);
    const padLen = (4 - (headerLen % 4)) % 4;
    if (headerLen <= 0 || headerLen > 50 * 1024 * 1024 || 12 + headerLen + padLen > file.size) {
      throw new Error('Header tệp dự án .lap không hợp lệ.');
    }
    const headText = new TextDecoder().decode(await file.slice(12, 12 + headerLen).arrayBuffer());
    const meta = JSON.parse(headText);
    if (meta.version !== LAP_VERSION || !Array.isArray(meta.tracks) || !Array.isArray(meta.buffers)) {
      throw new Error('Cấu trúc dữ liệu dự án .lap không hợp lệ.');
    }
    let bytePos = 12 + headerLen + padLen;

    const decodedMap = new Map();
    const idMap = new Map();
    const totalBufs = Math.max(1, meta.buffers.length);

    for (let i = 0; i < meta.buffers.length; i++) {
      const bm = meta.buffers[i];
      if (!Number.isInteger(bm.channels) || bm.channels < 1 || bm.channels > 8 ||
          !Number.isInteger(bm.length) || bm.length < 1 || !Number.isFinite(bm.sampleRate) || bm.sampleRate < 8000) {
        throw new Error('Thông số buffer âm thanh không hợp lệ.');
      }
      const chBytes = bm.length * 4;
      if (bytePos + chBytes * bm.channels > file.size) throw new Error('Dữ liệu âm thanh trong dự án bị thiếu.');
      const buf = audioCtx.createBuffer(bm.channels, bm.length, bm.sampleRate);
      for (let ch = 0; ch < bm.channels; ch++) {
        const ab = await file.slice(bytePos, bytePos + chBytes).arrayBuffer();
        buf.copyToChannel(new Float32Array(ab), ch);
        bytePos += chBytes;
      }
      const basePct = 20 + (i / totalBufs) * 75;
      const spanPct = 75 / totalBufs;
      const newId = await registerBufferAsync(buf, (p) => setProgress(basePct + (p / 100) * spanPct));
      decodedMap.set(bm.id, buf);
      idMap.set(bm.id, newId);
      setProgress(20 + ((i + 1) / totalBufs) * 75);
    }

    const validatedTracks = [];
    for (const t of meta.tracks) {
      if (!t || !Array.isArray(t.clips)) continue;
      const validClips = [];
      for (const c of t.clips) {
        if (!idMap.has(c.bufferId)) continue;
        const buf = decodedMap.get(c.bufferId);
        const trimStart = Number.isFinite(c.trimStart) ? Math.max(0, Math.min(buf.duration, c.trimStart)) : 0;
        const trimEnd = Number.isFinite(c.trimEnd) ? Math.max(trimStart, Math.min(buf.duration, c.trimEnd)) : buf.duration;
        const offset = Number.isFinite(c.offset) ? Math.max(0, c.offset) : 0;
        validClips.push({
          id: nextClipId++,
          bufferId: idMap.get(c.bufferId),
          name: String(c.name || 'Clip'),
          sourceBuffer: buf,
          trimStart,
          trimEnd,
          offset,
          xfadeIn: Number.isFinite(c.xfadeIn) ? Math.max(0, c.xfadeIn) : 0,
          xfadeOut: Number.isFinite(c.xfadeOut) ? Math.max(0, c.xfadeOut) : 0,
          fadeIn: Number.isFinite(c.fadeIn) ? Math.max(0, Math.min(trimEnd - trimStart, c.fadeIn)) : 0,
          fadeOut: Number.isFinite(c.fadeOut) ? Math.max(0, Math.min(trimEnd - trimStart, c.fadeOut)) : 0
        });
      }
      validatedTracks.push({
        id: nextTrackId++,
        name: String(t.name || 'Track'),
        isBgm: !!t.isBgm,
        volume: Number.isFinite(t.volume) ? Math.max(0, Math.min(3, t.volume)) : 1,
        bass: Number.isFinite(t.bass) ? Math.max(-12, Math.min(18, t.bass)) : 0,
        speed: Number.isFinite(t.speed) ? Math.max(0.5, Math.min(2, t.speed)) : 1,
        voiceClarity: !!t.voiceClarity,
        fadeIn: Number.isFinite(t.fadeIn) ? Math.max(0, Math.min(10, t.fadeIn)) : 0,
        fadeOut: Number.isFinite(t.fadeOut) ? Math.max(0, Math.min(10, t.fadeOut)) : 0,
        muted: !!t.muted,
        solo: !!t.solo,
        eq: t.eq && typeof t.eq === 'object' ? { ...createDefaultEq(), ...t.eq, enabled: !!t.eq.enabled } : createDefaultEq(),
        ducking: t.ducking && typeof t.ducking === 'object' ? { ...createDefaultDucking(), ...t.ducking, enabled: !!t.ducking.enabled } : createDefaultDucking(),
        paramsCollapsed: window.innerWidth <= 820,
        clips: validClips
      });
    }

    tracks = validatedTracks;
    if (Number.isFinite(meta.masterVol)) {
      $('masterVol').value = Math.max(0, Math.min(200, meta.masterVol));
      if (masterGain) masterGain.gain.value = Number($('masterVol').value) / 100;
    }
    undoStack = []; redoStack = [];
    activeTrackId = tracks[0] ? tracks[0].id : null;
    activeClipId = tracks[0]?.clips[0] ? tracks[0].clips[0].id : null;
    selection = { trackId: activeTrackId, start: 0, end: 0 };
    hasUnsavedChanges = false;
    gcBufferAndPeakCache();
    setLoading(false);
    renderAll();
    toast(`Đã mở dự án "${file.name}" thành công!`, 'success');
  } catch (err) {
    console.error(err);
    setLoading(false);
    toast(err && err.message ? err.message : 'Tệp dự án .lap không hợp lệ hoặc bị hỏng.', 'error');
  } finally {
    busy = false;
  }
}
