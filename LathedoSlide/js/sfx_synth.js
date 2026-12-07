(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const SAMPLE_RATE = 44100;
  const wavBlobCache = new Map();
  let previewAudio = null;

  L.BUILTIN_SFX_LIST = [
    { id: 'whoosh', label: 'Lướt Whoosh', icon: 'air', dur: 0.55 },
    { id: 'paper_rustle', label: 'Giấy sột soạt', icon: 'description', dur: 0.5 },
    { id: 'paper_tear', label: 'Xé giấy', icon: 'content_cut', dur: 0.48 },
    { id: 'stamp_thud', label: 'Đóng dấu', icon: 'approval', dur: 0.36 },
    { id: 'marker_swipe', label: 'Quét bút dạ', icon: 'ink_highlighter', dur: 0.45 },
    { id: 'typewriter', label: 'Máy chữ', icon: 'keyboard', dur: 0.56 },
    { id: 'pop_click', label: 'Bật nảy Pop', icon: 'bubble_chart', dur: 0.18 },
    { id: 'ding_chime', label: 'Nhấn số liệu', icon: 'notifications_active', dur: 0.72 }
  ];

  // Bộ lọc thông dải / thông thấp 1 cực gọn nhẹ cho tổng hợp âm thanh
  function makeSeededNoise(seedStart = 12345) {
    let s = seedStart >>> 0;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return (s / 0xffffffff) * 2 - 1;
    };
  }

  function synthSamples(id) {
    const meta = L.BUILTIN_SFX_LIST.find((x) => x.id === id) || L.BUILTIN_SFX_LIST[0];
    const len = Math.floor(SAMPLE_RATE * meta.dur);
    const out = new Float32Array(len);
    const rand = makeSeededNoise(id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));

    if (id === 'whoosh') {
      let lp = 0, hp = 0, prevIn = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const p = i / len;
        const env = Math.sin(Math.PI * p) ** 1.6;
        const n = rand();
        // Quét tần số từ trầm lên trung rồi hạ xuống
        const cutoff = 0.04 + 0.28 * Math.sin(Math.PI * p);
        lp += cutoff * (n - lp);
        hp = 0.92 * (hp + lp - prevIn);
        prevIn = lp;
        const body = Math.sin(2 * Math.PI * (95 + 140 * Math.sin(Math.PI * p)) * t) * 0.16;
        out[i] = (hp * 1.45 + body) * env * 0.85;
      }
    } else if (id === 'paper_rustle') {
      let hp = 0, prev = 0, lp = 0;
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const n = rand();
        // Tạo 3 nhịp sột soạt nối tiếp nhau
        const burst =
          Math.exp(-Math.pow((p - 0.18) / 0.12, 2)) * 0.9 +
          Math.exp(-Math.pow((p - 0.5) / 0.16, 2)) * 1.0 +
          Math.exp(-Math.pow((p - 0.78) / 0.11, 2)) * 0.65;
        const crinkle = 0.6 + 0.4 * Math.sin(p * 110);
        hp = 0.86 * (hp + n - prev);
        prev = n;
        lp += 0.35 * (hp - lp);
        out[i] = lp * burst * crinkle * 0.75;
      }
    } else if (id === 'paper_tear') {
      let hp = 0, prev = 0;
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const env = Math.sin(Math.PI * Math.pow(p, 0.75)) * (1 - p * 0.25);
        const ripGate = Math.abs(Math.sin(p * 62 + Math.sin(p * 19) * 2)) > 0.22 ? 1 : 0.25;
        const n = rand();
        hp = 0.82 * (hp + n - prev);
        prev = n;
        out[i] = hp * env * ripGate * 0.85;
      }
    } else if (id === 'stamp_thud') {
      let phase = 0;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const freq = 42 + 125 * Math.exp(-t * 26);
        phase += (2 * Math.PI * freq) / SAMPLE_RATE;
        const thump = Math.sin(phase) * Math.exp(-t * 11.5);
        const slap = rand() * Math.exp(-t * 65);
        lp += 0.22 * (slap - lp);
        out[i] = Math.tanh((thump * 0.95 + lp * 1.3) * 1.4) * 0.9;
      }
    } else if (id === 'marker_swipe') {
      let bp = 0, prev = 0, lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const p = i / len;
        const env = Math.min(1, p * 8) * Math.min(1, (1 - p) * 6);
        const n = rand();
        bp = 0.78 * (bp + n - prev);
        prev = n;
        lp += (0.18 + 0.12 * p) * (bp - lp);
        const squeak = Math.sin(2 * Math.PI * (1450 + 380 * p) * t) * 0.06 * Math.sin(Math.PI * p);
        out[i] = (lp * 1.2 + squeak) * env * 0.72;
      }
    } else if (id === 'typewriter') {
      const hits = [0.02, 0.14, 0.25, 0.39];
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        let v = 0;
        for (let h = 0; h < hits.length; h++) {
          const dt = t - hits[h];
          if (dt < 0 || dt > 0.08) continue;
          const click = rand() * Math.exp(-dt * 180) * 0.85;
          const ping = Math.sin(2 * Math.PI * (2400 + h * 180) * dt) * Math.exp(-dt * 85) * 0.35;
          const thud = Math.sin(2 * Math.PI * 190 * dt) * Math.exp(-dt * 90) * 0.4;
          v += click + ping + thud;
        }
        out[i] = Math.tanh(v) * 0.85;
      }
    } else if (id === 'pop_click') {
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const freq = 240 + 520 * Math.min(1, t / 0.045);
        phase += (2 * Math.PI * freq) / SAMPLE_RATE;
        const env = Math.min(1, t / 0.004) * Math.exp(-t * 28);
        out[i] = Math.sin(phase) * env * 0.9;
      }
    } else if (id === 'ding_chime') {
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const atk = Math.min(1, t / 0.006);
        const s1 = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 4.5) * 0.55;
        const s2 = Math.sin(2 * Math.PI * 1318.5 * t) * Math.exp(-t * 6.2) * 0.32;
        const s3 = Math.sin(2 * Math.PI * 1760 * t) * Math.exp(-t * 9.0) * 0.16;
        out[i] = (s1 + s2 + s3) * atk * 0.88;
      }
    }

    return out;
  }

  function encodeFloatToWavBlob(samples) {
    const numBytes = samples.length * 2;
    const buf = new ArrayBuffer(44 + numBytes);
    const v = new DataView(buf);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) v.setUint8(off + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    v.setUint32(4, 36 + numBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); // PCM
    v.setUint16(22, 1, true); // Mono
    v.setUint32(24, SAMPLE_RATE, true);
    v.setUint32(28, SAMPLE_RATE * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    writeStr(36, 'data');
    v.setUint32(40, numBytes, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += 2) {
      const s = L.clamp(samples[i], -1, 1);
      v.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  L.getBuiltinSfxWavBlob = (id) => {
    if (wavBlobCache.has(id)) return wavBlobCache.get(id);
    const blob = encodeFloatToWavBlob(synthSamples(id));
    wavBlobCache.set(id, blob);
    return blob;
  };

  L.previewBuiltinSfx = (id) => {
    try {
      if (previewAudio) {
        previewAudio.pause();
        previewAudio = null;
      }
      const blob = L.getBuiltinSfxWavBlob(id);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      previewAudio = audio;
      audio.onended = () => URL.revokeObjectURL(url);
      audio.play().catch(() => URL.revokeObjectURL(url));
    } catch (_) {}
  };

  L.addBuiltinSfxToTrack = async (id) => {
    const meta = L.BUILTIN_SFX_LIST.find((x) => x.id === id);
    if (!meta || !L.addAudioFilesToLane) return;
    const blob = L.getBuiltinSfxWavBlob(id);
    const file = new File([blob], `${meta.label}.wav`, { type: 'audio/wav' });
    await L.addAudioFilesToLane([file], 'sfx');
  };
})();