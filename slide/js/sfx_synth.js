(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const SAMPLE_RATE = 44100;
  const sampleCache = new Map();
  const wavBlobCache = new Map();
  const ctxBufferCache = new WeakMap();
  let previewAudio = null;

  L.BUILTIN_SFX_LIST = [
    { id: 'whoosh', label: 'Lướt Whoosh', icon: 'air', dur: 0.52 },
    { id: 'paper_rustle', label: 'Giấy sột soạt', icon: 'description', dur: 0.48 },
    { id: 'paper_tear', label: 'Xé giấy', icon: 'content_cut', dur: 0.46 },
    { id: 'stamp_thud', label: 'Đóng dấu', icon: 'approval', dur: 0.34 },
    { id: 'marker_swipe', label: 'Quét bút dạ', icon: 'ink_highlighter', dur: 0.42 },
    { id: 'typewriter', label: 'Máy chữ', icon: 'keyboard', dur: 0.54 },
    { id: 'pop_click', label: 'Bật nảy Pop', icon: 'bubble_chart', dur: 0.16 },
    { id: 'ding_chime', label: 'Nhấn số liệu', icon: 'notifications_active', dur: 0.78 }
  ];

  function makeSeededNoise(seedStart = 12345) {
    let s = seedStart >>> 0;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return (s / 0xffffffff) * 2 - 1;
    };
  }

  // Bộ sinh Pink Noise (nhiễu hồng ấm, giảm chói dải cao tự nhiên)
  function makePinkNoise(seedStart = 12345) {
    const white = makeSeededNoise(seedStart);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    return () => {
      const w = white();
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      const out = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
      return out;
    };
  }

  // Bộ lọc Biquad 2 cực (lowpass / bandpass) cho âm thanh mượt, không rít
  function makeBiquad() {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;

    return {
      set(type, freq, Q = 0.707) {
        const f = L.clamp(freq, 40, SAMPLE_RATE * 0.42);
        const w0 = (2 * Math.PI * f) / SAMPLE_RATE;
        const cosW = Math.cos(w0);
        const alpha = Math.sin(w0) / (2 * Math.max(0.2, Q));
        let nb0, nb1, nb2, na0, na1, na2;

        if (type === 'bandpass') {
          nb0 = alpha;
          nb1 = 0;
          nb2 = -alpha;
          na0 = 1 + alpha;
          na1 = -2 * cosW;
          na2 = 1 - alpha;
        } else {
          // lowpass
          nb0 = (1 - cosW) / 2;
          nb1 = 1 - cosW;
          nb2 = (1 - cosW) / 2;
          na0 = 1 + alpha;
          na1 = -2 * cosW;
          na2 = 1 - alpha;
        }
        b0 = nb0 / na0;
        b1 = nb1 / na0;
        b2 = nb2 / na0;
        a1 = na1 / na0;
        a2 = na2 / na0;
      },
      process(x) {
        const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x;
        y2 = y1; y1 = y;
        return y;
      }
    };
  }

  function synthSamples(id) {
    if (sampleCache.has(id)) return sampleCache.get(id);
    const meta = L.BUILTIN_SFX_LIST.find((x) => x.id === id) || L.BUILTIN_SFX_LIST[0];
    const len = Math.floor(SAMPLE_RATE * meta.dur);
    const out = new Float32Array(len);
    const seed = id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17);
    const pink = makePinkNoise(seed);
    const bp = makeBiquad();
    const lp = makeBiquad();

    if (id === 'whoosh') {
      // Gió lướt trầm ấm, quét dải trung thấp 160Hz -> 920Hz -> 200Hz
      lp.set('lowpass', 1800, 0.7);
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const p = i / len;
        const curve = Math.sin(Math.PI * Math.pow(p, 0.85));
        if (i % 16 === 0) bp.set('bandpass', 170 + 780 * (curve * curve), 1.35);
        const air = lp.process(bp.process(pink()));
        const sub = Math.sin(2 * Math.PI * (68 + 62 * curve) * t) * 0.14;
        out[i] = Math.tanh((air * 2.4 + sub) * (curve ** 1.4)) * 0.72;
      }
    } else if (id === 'paper_rustle') {
      // Tiếng lật trang giấy dày: 2 nhịp sột soạt dịu, cắt cao dưới 2.6kHz
      bp.set('bandpass', 1050, 1.0);
      lp.set('lowpass', 2600, 0.7);
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const env =
          Math.exp(-Math.pow((p - 0.24) / 0.14, 2)) * 0.75 +
          Math.exp(-Math.pow((p - 0.62) / 0.18, 2)) * 1.0;
        const texture = 0.72 + 0.28 * Math.sin(p * 74 + Math.sin(p * 19) * 1.5);
        const s = lp.process(bp.process(pink()));
        out[i] = Math.tanh(s * env * texture * 2.6) * 0.68;
      }
    } else if (id === 'paper_tear') {
      // Tiếng xé sợi giấy tự nhiên (dải trung 900–2400Hz, có nhịp sợi đứt)
      lp.set('lowpass', 2900, 0.7);
      for (let i = 0; i < len; i++) {
        const p = i / len;
        if (i % 24 === 0) bp.set('bandpass', 950 + 1150 * Math.sin(Math.PI * p), 1.5);
        const env = Math.sin(Math.PI * Math.pow(p, 0.7)) * (1 - p * 0.2);
        const fiber = 0.5 + 0.5 * Math.sin(p * 95 + Math.sin(p * 27) * 2.5);
        const s = lp.process(bp.process(pink()));
        out[i] = Math.tanh(s * env * (0.45 + 0.55 * fiber) * 3.0) * 0.72;
      }
    } else if (id === 'stamp_thud') {
      // Tiếng đóng dấu mộc gỗ/cao su trầm chắc, không bị chát
      let phase = 0;
      bp.set('bandpass', 420, 1.2);
      lp.set('lowpass', 950, 0.7);
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const freq = 46 + 98 * Math.exp(-t * 28);
        phase += (2 * Math.PI * freq) / SAMPLE_RATE;
        const body = Math.sin(phase) * Math.exp(-t * 13);
        const tap = lp.process(bp.process(pink())) * Math.exp(-t * 58) * 2.2;
        out[i] = Math.tanh((body * 0.92 + tap) * 1.25) * 0.8;
      }
    } else if (id === 'marker_swipe') {
      // Tiếng bút dạ đầu nỉ quét trên giấy (bỏ hẳn tiếng rít sin cao)
      lp.set('lowpass', 2200, 0.7);
      for (let i = 0; i < len; i++) {
        const p = i / len;
        if (i % 24 === 0) bp.set('bandpass', 680 + 520 * p, 2.0);
        const env = Math.min(1, p * 9) * Math.min(1, (1 - p) * 6);
        const s = lp.process(bp.process(pink()));
        out[i] = Math.tanh(s * env * 3.1) * 0.62;
      }
    } else if (id === 'typewriter') {
      // Tiếng gõ phím cơ/máy chữ trầm ấm, bỏ hẳn âm ping chói 2.4kHz
      const hits = [0.02, 0.145, 0.265, 0.405];
      bp.set('bandpass', 1150, 1.8);
      lp.set('lowpass', 2500, 0.7);
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        let v = 0;
        for (let h = 0; h < hits.length; h++) {
          const dt = t - hits[h];
          if (dt < 0 || dt > 0.065) continue;
          const keyClick = lp.process(bp.process(pink())) * Math.exp(-dt * 145) * 3.4;
          const woodBody = Math.sin(2 * Math.PI * (210 + h * 18) * dt) * Math.exp(-dt * 95) * 0.36;
          v += keyClick + woodBody;
        }
        out[i] = Math.tanh(v) * 0.75;
      }
    } else if (id === 'pop_click') {
      // Tiếng bật nảy mềm kiểu giọt nước / gỗ nhẹ
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const freq = 175 + 260 * Math.min(1, t / 0.036);
        phase += (2 * Math.PI * freq) / SAMPLE_RATE;
        const atk = Math.min(1, t / 0.006);
        const dec = Math.exp(-t * 32);
        out[i] = Math.sin(phase) * atk * dec * 0.72;
      }
    } else if (id === 'ding_chime') {
      // Tiếng chuông nỉ / phím đàn ấm (C5 + G5), dịu tai hơn hẳn dải cao cũ
      for (let i = 0; i < len; i++) {
        const t = i / SAMPLE_RATE;
        const atk = Math.min(1, t / 0.014);
        const f1 = Math.sin(2 * Math.PI * 523.25 * t) * Math.exp(-t * 4.2) * 0.58;
        const f2 = Math.sin(2 * Math.PI * 783.99 * t) * Math.exp(-t * 5.8) * 0.24;
        const f3 = Math.sin(2 * Math.PI * 1046.5 * t) * Math.exp(-t * 9.5) * 0.1;
        out[i] = (f1 + f2 + f3) * atk * 0.72;
      }
    }

    // Fade-out cực ngắn 4ms ở cuối để chống tiếng "tách" khi ngắt buffer
    const fadeLen = Math.min(180, len);
    for (let i = 0; i < fadeLen; i++) {
      out[len - 1 - i] *= i / fadeLen;
    }

    sampleCache.set(id, out);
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
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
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

  L.getBuiltinSfxAudioBuffer = (id, ctx) => {
    if (!ctx) return null;
    let map = ctxBufferCache.get(ctx);
    if (!map) {
      map = new Map();
      ctxBufferCache.set(ctx, map);
    }
    if (map.has(id)) return map.get(id);

    const samples = synthSamples(id);
    const buf = ctx.createBuffer(1, samples.length, SAMPLE_RATE);
    buf.getChannelData(0).set(samples);
    map.set(id, buf);
    return buf;
  };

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

  L.collectAutoSfxEvents = () => {
    const scenes = (L.state && L.state.scenes) || [];
    const raw = [];
    let scStart = 0;

    const pushEv = (time, sfxId, gain = 0.72) => {
      if (!sfxId || sfxId === 'none' || time < 0) return;
      raw.push({ time: +time.toFixed(3), sfxId, gain });
    };

    for (let idx = 0; idx < scenes.length; idx++) {
      const sc = scenes[idx];
      const dur = Math.max(1, Number(sc.duration) || 6);

      if (idx > 0 && sc.transition && sc.transition !== 'none') {
        if (sc.transition === 'paper_wipe') pushEv(scStart, 'paper_tear', 0.8);
        else if (sc.transition === 'whip_left' || sc.transition === 'whip_right' || sc.transition === 'zoom_through') {
          pushEv(scStart, 'whoosh', 0.78);
        }
      }

      const hl = sc.headline;
      if (hl && hl.text && hl.text.trim() && !hl.hidden && hl.sfx !== 'none') {
        const t = scStart + (hl.startTime ?? 0);
        if (hl.anim === 'typewriter') pushEv(t, 'typewriter', 0.62);
        else if (hl.anim === 'pop') pushEv(t, 'pop_click', 0.5);
      }

      for (const im of (sc.images || [])) {
        if (im.hidden || im.sfx === 'none') continue;
        const t = scStart + (im.startTime ?? 0);
        const a = im.anim || 'pop';
        if (a === 'stamp') pushEv(t, 'stamp_thud', 0.85);
        else if (a === 'unroll' || a === 'smooth_wipe' || a === 'flip_in') pushEv(t, 'paper_rustle', 0.72);
        else if (a === 'slide' || a === 'slide_down' || a === 'slide_left' || a === 'slide_right') pushEv(t, 'whoosh', 0.52);
        else if (a === 'pop' || a === 'spin_in' || a === 'drop_bounce') pushEv(t, 'pop_click', 0.6);

        if (im.midEffect === 'dead_x') {
          pushEv(scStart + (im.midTime ?? dur * 0.5), 'stamp_thud', 0.82);
        }
      }

      for (const st of (sc.stickers || [])) {
        if (st.hidden || st.sfx === 'none') continue;
        const t = scStart + (st.startTime ?? 0);
        if (st.kind === 'stamp' || st.anim === 'stamp') pushEv(t, 'stamp_thud', 0.88);
        else pushEv(t, 'pop_click', 0.6);
      }

      for (const q of (sc.quotes || [])) {
        if (q.hidden || q.sfx === 'none') continue;
        const t = scStart + (q.startTime ?? 0);
        pushEv(t, 'paper_rustle', 0.68);
        if ((q.markAnim || 'wipe') === 'wipe' && /==[\s\S]+?==/.test(q.body || '')) {
          pushEv(t + 0.25, 'marker_swipe', 0.72);
        }
      }
      for (const s of (sc.socialCards || [])) {
        if (s.hidden || s.sfx === 'none') continue;
        const t = scStart + (s.startTime ?? 0);
        if (s.variant === 'sms' || s.variant === 'telegram') {
          const lines = String(s.body || '').split('\n').filter((l) => l.trim().length > 0);
          const step = Math.max(0.15, Number(s.msgInterval) || 0.75);
          lines.forEach((_, idx) => pushEv(t + idx * step, 'pop_click', 0.58));
        } else {
          pushEv(t, 'pop_click', 0.62);
          if ((s.markAnim || 'wipe') === 'wipe' && /==[\s\S]+?==/.test(s.body || '')) {
            pushEv(t + 0.3, 'marker_swipe', 0.68);
          }
        }
      }

      for (const h of (sc.highlighters || [])) {
        if (h.hidden || h.sfx === 'none') continue;
        pushEv(scStart + (h.startTime ?? 0), 'marker_swipe', 0.72);
      }

      for (const cnt of (sc.counters || [])) {
        if (cnt.hidden || cnt.sfx === 'none') continue;
        pushEv(scStart + (cnt.startTime ?? 0), 'ding_chime', 0.68);
      }
      for (const ch of (sc.charts || [])) {
        if (ch.hidden || ch.sfx === 'none') continue;
        pushEv(scStart + (ch.startTime ?? 0), 'pop_click', 0.55);
      }
      for (const c of (sc.circles || [])) {
        if (c.hidden || c.sfx === 'none') continue;
        pushEv(scStart + (c.startTime ?? 0), 'marker_swipe', 0.52);
      }
      for (const cal of (sc.callouts || [])) {
        if (cal.hidden || cal.sfx === 'none') continue;
        pushEv(scStart + (cal.startTime ?? 0), 'whoosh', 0.45);
      }

      scStart += dur;
    }

    raw.sort((a, b) => a.time - b.time);
    const filtered = [];
    const lastTimeById = new Map();
    for (const ev of raw) {
      const prev = lastTimeById.get(ev.sfxId);
      if (prev !== undefined && ev.time - prev < 0.12) continue;
      lastTimeById.set(ev.sfxId, ev.time);
      filtered.push(ev);
    }
    return filtered;
  };
})();