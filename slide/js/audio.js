(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const AUDIO_DB_NAME = 'LathedoAudioDB';
  const AUDIO_STORE = 'assets';

  const LANES = [
    { id: 'bgm', label: 'Nhạc nền', icon: 'music_note', colorCls: 'audio-clip-bgm', accent: 'text-emerald-400', badgeCls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
    { id: 'voice', label: 'Giọng đọc', icon: 'mic', colorCls: 'audio-clip-voice', accent: 'text-sky-400', badgeCls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
    { id: 'sfx', label: 'Hiệu ứng', icon: 'graphic_eq', colorCls: 'audio-clip-sfx', accent: 'text-amber-400', badgeCls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' }
  ];

  // Kho lưu tệp âm thanh tách biệt khỏi L.state để Undo/Redo luôn nhẹ & nhanh
  const audioBufferCache = new Map();    // assetId -> AudioBuffer
  const audioBlobCache = new Map();      // assetId -> Blob
  const waveformPeaksCache = new Map();  // assetId -> Float32Array (Trim modal)
  const dockWavePeaksCache = new Map();  // assetId -> Float32Array (Timeline clips)

  let audioCtx = null;
  let activeSources = [];
  let previewingClipId = null;
  let previewStopTimer = null;
  let pendingLaneForUpload = 'bgm';
  let clipDrag = null;
  let audioClipboard = null; // Lưu bản sao clip khi Sao chép
  let audioViewMode = 'timeline'; // 'timeline' | 'list'

  // Trạng thái thu âm giọng đọc trực tiếp (Voiceover Recorder)
  const recState = {
    active: false,
    recorder: null,
    stream: null,
    chunks: [],
    startSlideTime: 0,
    startPerf: 0,
    raf: null
  };

  L.stopVoiceRecording = () => {
    if (!recState.active) return;
    recState.active = false;
    if (recState.raf) {
      cancelAnimationFrame(recState.raf);
      recState.raf = null;
    }
    try {
      if (recState.recorder && recState.recorder.state !== 'inactive') {
        recState.recorder.stop();
      }
    } catch (_) {}
  };

  L.toggleVoiceRecording = async () => {
    if (recState.active) {
      L.stopVoiceRecording();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      L.showToast('Trình duyệt không hỗ trợ thu âm micro');
      return;
    }
    if (L.state.isPlaying && L.stopPlayback) L.stopPlayback();
    L.stopAudioPlayback();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      const mimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''];
      const mimeType = mimes.find((m) => !m || MediaRecorder.isTypeSupported(m)) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      recState.active = true;
      recState.stream = stream;
      recState.recorder = recorder;
      recState.chunks = [];
      recState.startSlideTime = +(L.state.currentTime || 0).toFixed(2);
      recState.startPerf = performance.now();

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recState.chunks.push(e.data);
      };

      recorder.onstop = async () => {
        if (recState.stream) {
          recState.stream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
          recState.stream = null;
        }
        recState.recorder = null;
        recState.active = false;

        const chunks = recState.chunks;
        recState.chunks = [];
        if (!chunks.length) {
          L.renderAudioDock();
          return;
        }

        try {
          const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
          const buf = await decodeBlobToBuffer(blob);
          const assetId = L.uid('aud');
          audioBlobCache.set(assetId, blob);
          audioBufferCache.set(assetId, buf);
          await saveAudioBlobToDB(assetId, blob);

          const voiceCount = (L.state.audioTracks || []).filter((t) => t.lane === 'voice').length + 1;
          const clip = {
            id: L.uid('clip'),
            assetId,
            lane: 'voice',
            name: `Thu âm #${voiceCount}`,
            startTime: recState.startSlideTime,
            trimStart: 0,
            duration: +Math.max(0.2, buf.duration).toFixed(2),
            sourceDuration: +buf.duration.toFixed(2),
            volume: 100,
            fadeIn: 0,
            fadeOut: 0,
            muted: false
          };
          L.state.audioTracks = L.state.audioTracks || [];
          L.state.audioTracks.push(clip);
          L.state.selectedAudioId = clip.id;
          L.state.audioDockOpen = true;

          // Tự bật Auto-Ducking nếu dự án đã có nhạc nền
          const hasBgm = L.state.audioTracks.some((t) => t.lane === 'bgm');
          if (hasBgm && !L.state.audioDucking) L.state.audioDucking = true;

          L.commitHistory();
          L.renderAudioDock();
          L.showToast(`Đã lưu ${clip.name} (${clip.duration.toFixed(1)}s) tại ${clip.startTime.toFixed(1)}s`);
        } catch (_) {
          L.renderAudioDock();
          L.showToast('Không thể giải mã bản thu âm vừa ghi');
        }
      };

      recorder.start(250);
      L.state.scrubPreview = true;
      L.renderAudioDock();
      L.showToast('Đang thu âm giọng đọc... Bấm nút Đỏ lần nữa để dừng');

      // Chạy hình slide im lặng theo thời gian thực để khớp lời bình
      const totalDur = Math.max(1, L.getTotalDuration());
      const tick = () => {
        if (!recState.active) return;
        const elapsed = (performance.now() - recState.startPerf) / 1000;
        const curT = recState.startSlideTime + elapsed;
        const timerEl = document.getElementById('lblRecTimer');
        if (timerEl) timerEl.textContent = `${elapsed.toFixed(1)}s`;

        if (curT <= totalDur) {
          L.state.currentTime = curT;
          if (L.syncTimelineUI) L.syncTimelineUI(true);
          if (L.requestRender) L.requestRender();
        }
        recState.raf = requestAnimationFrame(tick);
      };
      recState.raf = requestAnimationFrame(tick);
    } catch (_) {
      recState.active = false;
      L.showToast('Không thể truy cập Micro (hãy cấp quyền Micro cho trình duyệt)');
    }
  };

  // Trạng thái trình cắt đoạn âm thanh A-B
  const trimState = {
    clip: null,
    buf: null,
    a: 0,
    b: 0,
    playhead: 0,
    isPlaying: false,
    src: null,
    raf: null,
    playStartCtx: 0,
    playStartPos: 0,
    dragging: null // 'a' | 'b' | null
  };

  function getLaneMeta(laneId) {
    return LANES.find((l) => l.id === laneId) || LANES[0];
  }

  function getAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // =========================================================================
  // 1. TÍNH TOÁN & VẼ SÓNG ÂM TRÊN TỪNG CLIP CỦA TIMELINE DOCK
  // =========================================================================
  function getDockPeaksForBuffer(assetId, buf, buckets = 240) {
    if (!buf) return null;
    if (dockWavePeaksCache.has(assetId)) return dockWavePeaksCache.get(assetId);
    const ch = buf.getChannelData(0);
    const len = ch.length;
    const step = Math.max(1, Math.floor(len / buckets));
    const peaks = new Float32Array(buckets);
    let maxPeak = 0.001;
    for (let i = 0; i < buckets; i++) {
      const start = i * step;
      const end = Math.min(len, start + step);
      let p = 0;
      for (let j = start; j < end; j += Math.max(1, Math.floor(step / 32))) {
        const v = Math.abs(ch[j]);
        if (v > p) p = v;
      }
      peaks[i] = p;
      if (p > maxPeak) maxPeak = p;
    }
    for (let i = 0; i < buckets; i++) peaks[i] /= maxPeak;
    dockWavePeaksCache.set(assetId, peaks);
    return peaks;
  }

  function drawClipWaveforms(panel) {
    if (!panel) return;
    const canvases = panel.querySelectorAll('.audio-clip-wave[data-cid]');
    if (!canvases.length) return;
    const tracks = L.state.audioTracks || [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvases.forEach((cv) => {
      const clip = tracks.find((t) => t.id === cv.dataset.cid);
      if (!clip) return;
      const buf = audioBufferCache.get(clip.assetId);
      if (!buf || !buf.duration) return;

      const rect = cv.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return;
      cv.width = Math.round(rect.width * dpr);
      cv.height = Math.round(rect.height * dpr);

      const g = cv.getContext('2d');
      g.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      const midY = h / 2;

      const peaks = getDockPeaksForBuffer(clip.assetId, buf, 240);
      if (!peaks) return;

      const trimStart = Math.max(0, Number(clip.trimStart) || 0);
      const clipDur = Math.max(0.05, Number(clip.duration) || buf.duration);
      const r0 = L.clamp(trimStart / buf.duration, 0, 1);
      const r1 = L.clamp((trimStart + clipDur) / buf.duration, r0 + 0.005, 1);
      const i0 = Math.floor(r0 * peaks.length);
      const i1 = Math.max(i0 + 1, Math.ceil(r1 * peaks.length));
      const sliceLen = i1 - i0;

      const barW = 2;
      const gap = 1;
      const stepX = barW + gap;
      const count = Math.max(1, Math.floor(w / stepX));

      g.clearRect(0, 0, w, h);
      g.fillStyle = clip.muted ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.34)';

      for (let k = 0; k < count; k++) {
        const idx = i0 + Math.min(sliceLen - 1, Math.floor((k / count) * sliceLen));
        const amp = Math.max(0.08, peaks[idx]);
        const bh = Math.max(2, amp * (h - 4));
        g.fillRect(k * stepX, midY - bh / 2, barW, bh);
      }
    });
  }

  // =========================================================================
  // 2. LƯU TRỮ TỆP ÂM THANH RIÊNG TRÊN INDEXEDDB (KHÔNG LÀM NẶNG UNDO/REDO)
  // =========================================================================
  let audioDbPromise = null;
  function openAudioDB() {
    if (audioDbPromise) return audioDbPromise;
    audioDbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { audioDbPromise = null; return reject(new Error('No IDB')); }
      const req = indexedDB.open(AUDIO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(AUDIO_STORE)) db.createObjectStore(AUDIO_STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => { audioDbPromise = null; };
        resolve(db);
      };
      req.onerror = () => { audioDbPromise = null; reject(req.error); };
    });
    return audioDbPromise;
  }

  async function saveAudioBlobToDB(assetId, blob) {
    try {
      const db = await openAudioDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE, 'readwrite');
        tx.objectStore(AUDIO_STORE).put(blob, assetId);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function getAudioBlobFromDB(assetId) {
    try {
      const db = await openAudioDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).get(assetId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async function getAllAudioKeysFromDB() {
    try {
      const db = await openAudioDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).getAllKeys();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      });
    } catch (_) {
      return [];
    }
  }

  async function deleteAudioBlobFromDB(assetId) {
    try {
      const db = await openAudioDB();
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      tx.objectStore(AUDIO_STORE).delete(assetId);
    } catch (_) {}
  }

  function getDecodeContext() {
    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (OfflineAC) return new OfflineAC(1, 1, 44100);
    return getAudioContext();
  }

  async function decodeBlobToBuffer(blob) {
    const ctx = getDecodeContext();
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ Web Audio API');
    const ab = await blob.arrayBuffer();
    return await ctx.decodeAudioData(ab.slice(0));
  }

  L.getAudioAssetBlob = async (assetId) => {
    if (!assetId) return null;
    let blob = audioBlobCache.get(assetId);
    if (!blob) {
      blob = await getAudioBlobFromDB(assetId);
      if (blob) audioBlobCache.set(assetId, blob);
    }
    return blob || null;
  };

  L.storeAudioBlobAsAsset = async (blob, customId = null) => {
    if (!blob) return null;
    const assetId = customId || L.uid('aud');
    audioBlobCache.set(assetId, blob);
    await saveAudioBlobToDB(assetId, blob);
    try {
      const buf = await decodeBlobToBuffer(blob);
      audioBufferCache.set(assetId, buf);
    } catch (_) {}
    return assetId;
  };

  L.restoreAudioAssets = async () => {
    if (!L.state) return;
    const tracks = L.state.audioTracks || [];
    const assetIds = [...new Set(tracks.map((t) => t.assetId).filter(Boolean))]
      .filter((id) => !audioBufferCache.has(id));
    const BATCH = 4;
    for (let i = 0; i < assetIds.length; i += BATCH) {
      await Promise.all(assetIds.slice(i, i + BATCH).map(async (id) => {
        const blob = audioBlobCache.get(id) || (await getAudioBlobFromDB(id));
        if (!blob) return;
        audioBlobCache.set(id, blob);
        try {
          const buf = await decodeBlobToBuffer(blob);
          audioBufferCache.set(id, buf);
        } catch (_) {}
      }));
    }
  };

  // Dọn tài nguyên âm thanh không còn dùng ở cả cảnh hiện tại lẫn lịch sử Undo/Redo
  L.gcUnusedAudioAssets = async () => {
    if (!L.state) return;
    const usedIds = L.getHistoryProtectedAssetIds
      ? L.getHistoryProtectedAssetIds('aud_')
      : new Set();
    (L.state.audioTracks || []).forEach((t) => {
      if (t && t.assetId) usedIds.add(t.assetId);
    });
    for (const id of [...audioBufferCache.keys()]) {
      if (!usedIds.has(id)) {
        audioBufferCache.delete(id);
        audioBlobCache.delete(id);
        waveformPeaksCache.delete(id);
        dockWavePeaksCache.delete(id);
      }
    }
    const dbKeys = await getAllAudioKeysFromDB();
    for (const key of dbKeys) {
      if (!usedIds.has(key)) {
        deleteAudioBlobFromDB(key);
      }
    }
  };

  L.cleanupUnusedAudioAsset = (assetId) => {
    if (!assetId) return;
    const stillUsed = (L.state.audioTracks || []).some((t) => t.assetId === assetId);
    if (!stillUsed) {
      audioBufferCache.delete(assetId);
      audioBlobCache.delete(assetId);
      waveformPeaksCache.delete(assetId);
      dockWavePeaksCache.delete(assetId);
      deleteAudioBlobFromDB(assetId);
    }
  };

  L.addAudioFilesToLane = async (files, lane = 'bgm') => {
    const list = [...(files || [])];
    if (!list.length) return;
    const totalDur = Math.max(1, L.getTotalDuration());
    const startAt = lane === 'bgm' ? 0 : L.clamp(L.state.currentTime || 0, 0, Math.max(0, totalDur - 0.1));

    for (const file of list) {
      try {
        const buf = await decodeBlobToBuffer(file);
        const assetId = L.uid('aud');
        audioBlobCache.set(assetId, file);
        audioBufferCache.set(assetId, buf);
        saveAudioBlobToDB(assetId, file);

        const defaultDur = lane === 'bgm'
          ? Math.min(buf.duration, totalDur)
          : Math.min(buf.duration, Math.max(0.5, totalDur - startAt));

        const clip = {
          id: L.uid('clip'),
          assetId,
          lane,
          name: file.name.replace(/\.[^.]+$/, ''),
          startTime: +startAt.toFixed(2),
          trimStart: 0,
          duration: +Math.max(0.2, defaultDur).toFixed(2),
          sourceDuration: +buf.duration.toFixed(2),
          volume: lane === 'bgm' ? 30 : 100,
          fadeIn: lane === 'bgm' ? 0.5 : 0,
          fadeOut: lane === 'bgm' ? 1.0 : 0,
          muted: false
        };
        L.state.audioTracks = L.state.audioTracks || [];
        L.state.audioTracks.push(clip);
        L.state.selectedAudioId = clip.id;
        L.state.audioDockOpen = true;
        L.commitHistory();
        L.renderAudioDock();
        L.showToast(`Đã thêm âm thanh: ${clip.name}`);
      } catch (_) {
        L.showToast('Không thể giải mã tệp âm thanh: ' + file.name);
      }
    }
  };

  // =========================================================================
  // 3. THAO TÁC CHỈNH SỬA: CẮT ĐOẠN A-B, SAO CHÉP, DÁN
  // =========================================================================
  L.copyAudioClip = (clipId) => {
    const clip = (L.state.audioTracks || []).find((c) => c.id === clipId);
    if (!clip) return;
    audioClipboard = JSON.parse(JSON.stringify(clip));
    L.renderAudioDock();
    L.showToast(`Đã sao chép: ${clip.name}`);
  };

  L.pasteAudioClip = (targetLane = null) => {
    if (!audioClipboard) {
      L.showToast('Chưa có đoạn âm thanh nào trong bộ nhớ tạm');
      return;
    }
    const totalDur = Math.max(1, L.getTotalDuration());
    const pasteAt = +L.clamp(L.state.currentTime || 0, 0, Math.max(0, totalDur - 0.1)).toFixed(2);
    const pasted = JSON.parse(JSON.stringify(audioClipboard));
    pasted.id = L.uid('clip');
    pasted.startTime = pasteAt;
    if (targetLane) pasted.lane = targetLane;

    L.state.audioTracks = L.state.audioTracks || [];
    L.state.audioTracks.push(pasted);
    L.state.selectedAudioId = pasted.id;
    L.commitHistory();
    L.renderAudioDock();
    L.showToast(`Đã dán "${pasted.name}" tại ${pasteAt.toFixed(1)}s`);
  };

  function stopTrimPlayback() {
    trimState.isPlaying = false;
    if (trimState.raf) {
      cancelAnimationFrame(trimState.raf);
      trimState.raf = null;
    }
    if (trimState.src) {
      try { trimState.src.stop(); } catch (_) {}
      try { trimState.src.disconnect(); } catch (_) {}
      trimState.src = null;
    }
    const btn = document.getElementById('btnTrimPlay');
    if (btn) {
      btn.innerHTML = `${L.ico('play_arrow', 'ic-md filled')}<span>Nghe đoạn A→B</span>`;
    }
  }

  function updateTrimUI() {
    if (!trimState.buf) return;
    const dur = Math.max(0.1, trimState.buf.duration);
    const aPct = L.clamp((trimState.a / dur) * 100, 0, 100);
    const bPct = L.clamp((trimState.b / dur) * 100, 0, 100);
    const pPct = L.clamp((trimState.playhead / dur) * 100, 0, 100);

    const hA = document.getElementById('abHandleA');
    const hB = document.getElementById('abHandleB');
    const sel = document.getElementById('abSelection');
    const mL = document.getElementById('abMaskLeft');
    const mR = document.getElementById('abMaskRight');
    const ph = document.getElementById('abPlayhead');

    if (hA) hA.style.left = aPct + '%';
    if (hB) hB.style.left = bPct + '%';
    if (sel) { sel.style.left = aPct + '%'; sel.style.width = Math.max(0, bPct - aPct) + '%'; }
    if (mL) mL.style.width = aPct + '%';
    if (mR) mR.style.width = Math.max(0, 100 - bPct) + '%';
    if (ph) ph.style.left = pPct + '%';

    const lA = document.getElementById('lblTrimA');
    const lB = document.getElementById('lblTrimB');
    const lD = document.getElementById('lblTrimDur');
    if (lA) lA.textContent = trimState.a.toFixed(1) + 's';
    if (lB) lB.textContent = trimState.b.toFixed(1) + 's';
    if (lD) lD.textContent = Math.max(0.1, trimState.b - trimState.a).toFixed(1) + 's';
  }

  function getOrComputeWaveformPeaks(buf, assetId, bars = 240) {
    if (assetId && waveformPeaksCache.has(assetId)) {
      return waveformPeaksCache.get(assetId);
    }
    const ch = buf.getChannelData(0);
    const step = Math.max(1, Math.floor(ch.length / bars));
    const sampleStride = Math.max(1, Math.floor(step / 40));
    const peaks = new Float32Array(bars);
    for (let i = 0; i < bars; i++) {
      let maxAmp = 0;
      const start = i * step;
      for (let j = 0; j < step; j += sampleStride) {
        const v = Math.abs(ch[start + j] || 0);
        if (v > maxAmp) maxAmp = v;
      }
      peaks[i] = maxAmp;
    }
    if (assetId) waveformPeaksCache.set(assetId, peaks);
    return peaks;
  }

  function drawTrimWaveform(buf, assetId = null) {
    const canvas = document.getElementById('abWaveCanvas');
    if (!canvas || !buf) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || 580));
    const h = Math.max(80, Math.round(rect.height || 112));
    canvas.width = w;
    canvas.height = h;

    const g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);

    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();

    const peaks = getOrComputeWaveformPeaks(buf, assetId, 240);
    const bars = peaks.length;
    const barW = w / bars;

    g.fillStyle = '#38bdf8';
    for (let i = 0; i < bars; i++) {
      const bh = Math.max(3, peaks[i] * (h - 22));
      g.fillRect(i * barW, (h - bh) / 2, Math.max(1.2, barW - 1), bh);
    }
  }

  function startTrimPlayback(fromPos = null) {
    stopTrimPlayback();
    if (!trimState.buf) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    let startPos = fromPos !== null ? fromPos : trimState.playhead;
    if (startPos < trimState.a || startPos >= trimState.b - 0.05) {
      startPos = trimState.a;
    }
    const playDur = Math.max(0.05, trimState.b - startPos);

    const src = ctx.createBufferSource();
    src.buffer = trimState.buf;
    src.connect(ctx.destination);
    src.start(0, startPos, playDur);

    trimState.src = src;
    trimState.isPlaying = true;
    trimState.playStartCtx = ctx.currentTime;
    trimState.playStartPos = startPos;
    trimState.playhead = startPos;

    const btn = document.getElementById('btnTrimPlay');
    if (btn) {
      btn.innerHTML = `${L.ico('pause', 'ic-md filled')}<span>Tạm dừng</span>`;
    }

    const tick = () => {
      if (!trimState.isPlaying) return;
      const elapsed = ctx.currentTime - trimState.playStartCtx;
      const cur = trimState.playStartPos + elapsed;
      if (cur >= trimState.b) {
        trimState.playhead = trimState.b;
        updateTrimUI();
        stopTrimPlayback();
        return;
      }
      trimState.playhead = cur;
      updateTrimUI();
      trimState.raf = requestAnimationFrame(tick);
    };
    trimState.raf = requestAnimationFrame(tick);
  }

  L.openAudioTrimmer = (clipId) => {
    const clip = (L.state.audioTracks || []).find((c) => c.id === clipId);
    if (!clip) return;
    const buf = audioBufferCache.get(clip.assetId);
    if (!buf) {
      L.showToast('Chưa nạp được tệp âm thanh gốc để cắt');
      return;
    }
    if (L.state.isPlaying && L.stopPlayback) L.stopPlayback();
    L.stopAudioPlayback();
    stopTrimPlayback();

    const srcDur = buf.duration;
    trimState.clip = clip;
    trimState.buf = buf;
    trimState.a = L.clamp(Number(clip.trimStart) || 0, 0, Math.max(0, srcDur - 0.2));
    trimState.b = L.clamp(trimState.a + (Number(clip.duration) || srcDur), trimState.a + 0.15, srcDur);
    trimState.playhead = trimState.a;

    const titleEl = document.getElementById('lblTrimTitle');
    if (titleEl) titleEl.textContent = `Cắt đoạn A → B: ${clip.name}`;

    const modal = document.getElementById('audioTrimModal');
    if (modal) modal.classList.remove('hidden');

    requestAnimationFrame(() => {
      drawTrimWaveform(buf, clip.assetId);
      updateTrimUI();
    });
  };

  function closeAudioTrimmer() {
    stopTrimPlayback();
    trimState.dragging = null;
    const modal = document.getElementById('audioTrimModal');
    if (modal) modal.classList.add('hidden');
  }

  // =========================================================================
  // 4. AUTO-DUCKING, AUTO-SFX & BỘ PHÁT / TRỘN ÂM THANH
  // =========================================================================
  function getMergedVoiceIntervals(tracks, muteMap) {
    if (muteMap.voice) return [];
    const raw = [];
    for (const c of tracks) {
      if (c.lane !== 'voice' || c.muted) continue;
      const buf = audioBufferCache.get(c.assetId);
      if (!buf) continue;
      const s = Math.max(0, Number(c.startTime) || 0);
      const trimS = Math.max(0, Number(c.trimStart) || 0);
      const maxD = Math.max(0, buf.duration - trimS);
      const d = Math.min(Math.max(0.05, Number(c.duration) || buf.duration), maxD);
      if (d > 0.02) raw.push({ start: s, end: s + d });
    }
    if (!raw.length) return [];
    raw.sort((a, b) => a.start - b.start);

    const merged = [{ ...raw[0] }];
    for (let i = 1; i < raw.length; i++) {
      const prev = merged[merged.length - 1];
      if (raw[i].start <= prev.end + 0.6) {
        prev.end = Math.max(prev.end, raw[i].end);
      } else {
        merged.push({ ...raw[i] });
      }
    }
    return merged;
  }

  function scheduleDuckingGain(duckGain, voiceIntervals, fromTime, toTime, baseNow, duckRatio) {
    const attack = 0.22;
    const release = 0.35;
    const pts = [];

    for (const iv of voiceIntervals) {
      const t1 = Math.max(0, iv.start - attack);
      const t2 = iv.start;
      const t3 = iv.end;
      const t4 = iv.end + release;
      if (t2 > t1 + 0.005) pts.push({ t: t1, v: 1 });
      pts.push({ t: t2, v: duckRatio });
      pts.push({ t: t3, v: duckRatio });
      pts.push({ t: t4, v: 1 });
    }

    if (!pts.length) {
      duckGain.gain.setValueAtTime(1, baseNow);
      return;
    }

    let initVal = 1;
    if (fromTime <= pts[0].t) {
      initVal = pts[0].t === 0 ? pts[0].v : 1;
    } else if (fromTime >= pts[pts.length - 1].t) {
      initVal = pts[pts.length - 1].v;
    } else {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (fromTime >= a.t && fromTime <= b.t) {
          const span = Math.max(0.0001, b.t - a.t);
          const ratio = (fromTime - a.t) / span;
          initVal = a.v + (b.v - a.v) * ratio;
          break;
        }
      }
    }

    duckGain.gain.setValueAtTime(Math.max(0.0001, initVal), baseNow);
    for (const p of pts) {
      if (p.t > fromTime && p.t <= toTime + 0.05) {
        duckGain.gain.linearRampToValueAtTime(Math.max(0.0001, p.v), baseNow + (p.t - fromTime));
      }
    }
  }

  L.stopAudioPlayback = () => {
    if (previewStopTimer) {
      clearTimeout(previewStopTimer);
      previewStopTimer = null;
    }
    const wasPreviewing = previewingClipId !== null;
    previewingClipId = null;
    for (const item of activeSources) {
      try { item.src.stop(); } catch (_) {}
      try { item.src.disconnect(); } catch (_) {}
      try { if (item.gain) item.gain.disconnect(); } catch (_) {}
      if (item.duckGain) {
        try { item.duckGain.disconnect(); } catch (_) {}
      }
    }
    activeSources = [];
    if (wasPreviewing) L.renderAudioDock();
  };

  L.previewAudioClip = (clipId) => {
    if (previewingClipId === clipId) {
      L.stopAudioPlayback();
      return;
    }
    if (L.state.isPlaying && L.stopPlayback) L.stopPlayback();
    L.stopAudioPlayback();

    const clip = (L.state.audioTracks || []).find((c) => c.id === clipId);
    if (!clip) return;
    const buf = audioBufferCache.get(clip.assetId);
    if (!buf) {
      L.showToast('Chưa nạp được tệp âm thanh gốc của đoạn này');
      return;
    }

    const ctx = getAudioContext();
    if (!ctx) {
      L.showToast('Trình duyệt không hỗ trợ phát âm thanh');
      return;
    }

    const trimStart = Math.max(0, Number(clip.trimStart) || 0);
    const clipDur = Math.max(0.05, Number(clip.duration) || buf.duration);
    const playDur = Math.min(clipDur, Math.max(0, buf.duration - trimStart));
    if (playDur <= 0.02) {
      L.showToast('Đoạn cắt vượt quá thời lượng tệp gốc');
      return;
    }

    const when = ctx.currentTime + 0.02;
    const vol = L.clamp((Number(clip.volume) ?? 100) / 100, 0, 1.5);
    const fadeIn = Math.max(0, Math.min(Number(clip.fadeIn) || 0, playDur / 2));
    const fadeOut = Math.max(0, Math.min(Number(clip.fadeOut) || 0, playDur / 2));

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();

    if (fadeIn > 0) {
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, vol), when + fadeIn);
    } else {
      gain.gain.setValueAtTime(Math.max(0.0001, vol), when);
    }

    if (fadeOut > 0) {
      const foStart = when + Math.max(fadeIn, playDur - fadeOut);
      gain.gain.setValueAtTime(Math.max(0.0001, vol), foStart);
      gain.gain.linearRampToValueAtTime(0.0001, when + playDur);
    }

    src.connect(gain);
    gain.connect(ctx.destination);

    try {
      src.start(when, trimStart, playDur);
      activeSources.push({ src, gain });
      previewingClipId = clipId;
      previewStopTimer = setTimeout(() => {
        if (previewingClipId === clipId) L.stopAudioPlayback();
      }, Math.ceil((playDur + 0.08) * 1000));
      L.renderAudioDock();
    } catch (_) {
      L.showToast('Không thể phát đoạn âm thanh này');
    }
  };

  L.hasActiveAudio = () => {
    const muteMap = L.state.audioLaneMute || {};
    const hasManual = (L.state.audioTracks || []).some(
      (t) => !t.muted && !muteMap[t.lane] && audioBufferCache.has(t.assetId)
    );
    if (hasManual) return true;
    return !!(
      L.state.autoSfxEnabled &&
      !muteMap.sfx &&
      L.collectAutoSfxEvents &&
      L.collectAutoSfxEvents().length > 0
    );
  };

  L.prepareExportAudio = async () => {
    await L.restoreAudioAssets();
    if (!L.hasActiveAudio()) return null;
    const ctx = getAudioContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch (_) {}
    }
    const dest = ctx.createMediaStreamDestination();
    return { dest, stream: dest.stream };
  };

  // Phát đồng bộ các clip và Auto-SFX trong khoảng [fromTime, toTime]
  L.startAudioPlayback = (fromTime = 0, toTime = L.getTotalDuration(), destNode = null) => {
    L.stopAudioPlayback();
    const tracks = L.state.audioTracks || [];
    if (!tracks.length && !L.state.autoSfxEnabled) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    const muteMap = L.state.audioLaneMute || {};
    const targetDest = destNode || ctx.destination;
    const baseNow = ctx.currentTime + 0.025;

    const duckEnabled = !!L.state.audioDucking;
    const duckRatio = L.clamp((Number(L.state.audioDuckLevel) || 25) / 100, 0.05, 0.8);
    const voiceIntervals = duckEnabled ? getMergedVoiceIntervals(tracks, muteMap) : [];

    for (const clip of tracks) {
      if (clip.muted || muteMap[clip.lane]) continue;
      const buf = audioBufferCache.get(clip.assetId);
      if (!buf) continue;

      const clipStart = Math.max(0, Number(clip.startTime) || 0);
      const clipDur = Math.max(0.05, Number(clip.duration) || buf.duration);
      const clipEnd = clipStart + clipDur;

      const playStart = Math.max(fromTime, clipStart);
      const playEnd = Math.min(toTime, clipEnd);
      if (playEnd <= playStart + 0.01) continue;

      const trimStart = Math.max(0, Number(clip.trimStart) || 0);
      const offset = trimStart + (playStart - clipStart);
      if (offset >= buf.duration - 0.01) continue;

      const playDur = Math.min(playEnd - playStart, buf.duration - offset);
      if (playDur <= 0.01) continue;

      const when = baseNow + (playStart - fromTime);
      const vol = L.clamp((Number(clip.volume) ?? 100) / 100, 0, 1.5);
      const fadeIn = Math.max(0, Math.min(Number(clip.fadeIn) || 0, clipDur / 2));
      const fadeOut = Math.max(0, Math.min(Number(clip.fadeOut) || 0, clipDur / 2));

      const src = ctx.createBufferSource();
      src.buffer = buf;

      const gain = ctx.createGain();
      const relStart = playStart - clipStart;
      const relEnd = playStart + playDur - clipStart;

      let startGain = vol;
      if (fadeIn > 0 && relStart < fadeIn) {
        startGain = vol * (relStart / fadeIn);
      }
      if (fadeOut > 0 && relStart > clipDur - fadeOut) {
        startGain = Math.min(startGain, vol * Math.max(0, (clipDur - relStart) / fadeOut));
      }

      gain.gain.setValueAtTime(Math.max(0.0001, startGain), when);

      if (fadeIn > 0 && relStart < fadeIn) {
        const fadeInDone = when + Math.min(playDur, fadeIn - relStart);
        const targetVal = relEnd < fadeIn ? vol * (relEnd / fadeIn) : vol;
        gain.gain.linearRampToValueAtTime(Math.max(0.0001, targetVal), fadeInDone);
      }

      if (fadeOut > 0 && relEnd > clipDur - fadeOut) {
        const fadeOutStartRel = Math.max(relStart, clipDur - fadeOut);
        const fadeOutStartAt = when + (fadeOutStartRel - relStart);
        const fadeOutEndAt = when + playDur;
        const startFadeVal = fadeOutStartRel > clipDur - fadeOut
          ? vol * Math.max(0, (clipDur - fadeOutStartRel) / fadeOut)
          : vol;
        const endFadeVal = vol * Math.max(0, (clipDur - relEnd) / fadeOut);
        gain.gain.setValueAtTime(Math.max(0.0001, startFadeVal), fadeOutStartAt);
        gain.gain.linearRampToValueAtTime(Math.max(0.0001, endFadeVal), fadeOutEndAt);
      }

      let duckGain = null;
      if (clip.lane === 'bgm' && voiceIntervals.length > 0) {
        duckGain = ctx.createGain();
        scheduleDuckingGain(duckGain, voiceIntervals, fromTime, toTime, baseNow, duckRatio);
        src.connect(gain);
        gain.connect(duckGain);
        duckGain.connect(targetDest);
      } else {
        src.connect(gain);
        gain.connect(targetDest);
      }

      try {
        src.start(when, offset, playDur);
        activeSources.push({ src, gain, duckGain });
      } catch (_) {}
    }

    // Phát Auto-SFX theo hiệu ứng đồ hoạ / chuyển cảnh
    if (L.state.autoSfxEnabled && !muteMap.sfx && L.collectAutoSfxEvents && L.getBuiltinSfxAudioBuffer) {
      const sfxVol = L.clamp((Number(L.state.autoSfxVolume) || 65) / 100, 0.05, 1.5);
      const events = L.collectAutoSfxEvents();
      for (const ev of events) {
        if (ev.time < fromTime - 0.02 || ev.time >= toTime) continue;
        const sBuf = L.getBuiltinSfxAudioBuffer(ev.sfxId, ctx);
        if (!sBuf) continue;
        const src = ctx.createBufferSource();
        src.buffer = sBuf;
        const g = ctx.createGain();
        const delay = Math.max(0, ev.time - fromTime);
        const playAt = baseNow + delay;
        g.gain.setValueAtTime(L.clamp(ev.gain * sfxVol, 0.02, 1.2), playAt);
        src.connect(g);
        g.connect(targetDest);
        src.start(playAt);
        activeSources.push({ src, gain: g });
      }
    }
  };

  // Trộn toàn bộ 3 hàng âm thanh + Auto-Ducking + Auto-SFX cho WebCodecs / Mediabunny (hỗ trợ xuất lẻ từng cảnh từ fromTime)
  L.renderMixedAudioOffline = async (totalDur, sampleRate = 48000, fromTime = 0) => {
    await L.restoreAudioAssets();
    if (!L.hasActiveAudio()) return null;
    const tracks = L.state.audioTracks || [];
    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAC) return null;

    const toTime = fromTime + totalDur;
    const length = Math.max(1, Math.ceil(totalDur * sampleRate));
    const offCtx = new OfflineAC(2, length, sampleRate);
    const muteMap = L.state.audioLaneMute || {};
    const duckEnabled = !!L.state.audioDucking;
    const duckRatio = L.clamp((Number(L.state.audioDuckLevel) || 25) / 100, 0.05, 0.8);
    const voiceIntervals = duckEnabled ? getMergedVoiceIntervals(tracks, muteMap) : [];

    for (const clip of tracks) {
      if (clip.muted || muteMap[clip.lane]) continue;
      const buf = audioBufferCache.get(clip.assetId);
      if (!buf) continue;

      const clipStart = Math.max(0, Number(clip.startTime) || 0);
      const clipDur = Math.max(0.05, Number(clip.duration) || buf.duration);
      const clipEnd = clipStart + clipDur;

      const playStart = Math.max(fromTime, clipStart);
      const playEnd = Math.min(toTime, clipEnd);
      if (playEnd <= playStart + 0.01) continue;

      const trimStart = Math.max(0, Number(clip.trimStart) || 0);
      const offset = trimStart + (playStart - clipStart);
      if (offset >= buf.duration - 0.01) continue;

      const playDur = Math.min(playEnd - playStart, buf.duration - offset);
      if (playDur <= 0.01) continue;

      const when = Math.max(0, playStart - fromTime);
      const vol = L.clamp((Number(clip.volume) ?? 100) / 100, 0, 1.5);
      const fadeIn = Math.max(0, Math.min(Number(clip.fadeIn) || 0, clipDur / 2));
      const fadeOut = Math.max(0, Math.min(Number(clip.fadeOut) || 0, clipDur / 2));

      const src = offCtx.createBufferSource();
      src.buffer = buf;
      const gain = offCtx.createGain();
      const relStart = playStart - clipStart;
      const relEnd = playStart + playDur - clipStart;

      let startGain = vol;
      if (fadeIn > 0 && relStart < fadeIn) startGain = vol * (relStart / fadeIn);
      if (fadeOut > 0 && relStart > clipDur - fadeOut) {
        startGain = Math.min(startGain, vol * Math.max(0, (clipDur - relStart) / fadeOut));
      }
      gain.gain.setValueAtTime(Math.max(0.0001, startGain), when);

      if (fadeIn > 0 && relStart < fadeIn) {
        const fadeInDone = when + Math.min(playDur, fadeIn - relStart);
        const targetVal = relEnd < fadeIn ? vol * (relEnd / fadeIn) : vol;
        gain.gain.linearRampToValueAtTime(Math.max(0.0001, targetVal), fadeInDone);
      }

      if (fadeOut > 0 && relEnd > clipDur - fadeOut) {
        const fadeOutStartRel = Math.max(relStart, clipDur - fadeOut);
        const fadeOutStartAt = when + (fadeOutStartRel - relStart);
        const fadeOutEndAt = when + playDur;
        const startFadeVal = fadeOutStartRel > clipDur - fadeOut
          ? vol * Math.max(0, (clipDur - fadeOutStartRel) / fadeOut)
          : vol;
        const endFadeVal = vol * Math.max(0, (clipDur - relEnd) / fadeOut);
        gain.gain.setValueAtTime(Math.max(0.0001, startFadeVal), fadeOutStartAt);
        gain.gain.linearRampToValueAtTime(Math.max(0.0001, endFadeVal), fadeOutEndAt);
      }

      if (clip.lane === 'bgm' && voiceIntervals.length > 0) {
        const duckGain = offCtx.createGain();
        scheduleDuckingGain(duckGain, voiceIntervals, fromTime, toTime, 0, duckRatio);
        src.connect(gain);
        gain.connect(duckGain);
        duckGain.connect(offCtx.destination);
      } else {
        src.connect(gain);
        gain.connect(offCtx.destination);
      }

      src.start(when, offset, playDur);
    }

    // Trộn Auto-SFX vào luồng ngoại tuyến theo đoạn [fromTime, toTime]
    if (L.state.autoSfxEnabled && !muteMap.sfx && L.collectAutoSfxEvents && L.getBuiltinSfxAudioBuffer) {
      const sfxVol = L.clamp((Number(L.state.autoSfxVolume) || 65) / 100, 0.05, 1.5);
      const events = L.collectAutoSfxEvents();
      for (const ev of events) {
        if (ev.time < fromTime - 0.01 || ev.time >= toTime) continue;
        const sBuf = L.getBuiltinSfxAudioBuffer(ev.sfxId, offCtx);
        if (!sBuf) continue;
        const src = offCtx.createBufferSource();
        src.buffer = sBuf;
        const g = offCtx.createGain();
        const at = Math.max(0, ev.time - fromTime);
        g.gain.setValueAtTime(L.clamp(ev.gain * sfxVol, 0.02, 1.2), at);
        src.connect(g);
        g.connect(offCtx.destination);
        src.start(at);
      }
    }

    return await offCtx.startRendering();
  };

  // =========================================================================
  // 5. GIAO DIỆN BẢNG ÂM THANH 3 HÀNG + AUTO-DUCKING + DANH SÁCH BẢN NHẠC
  // =========================================================================
  L.syncAudioPlayhead = () => {
    const total = Math.max(0.1, L.getTotalDuration());
    const pct = L.clamp((L.state.currentTime / total) * 100, 0, 100);
    document.querySelectorAll('.audio-playhead').forEach((el) => {
      el.style.left = pct + '%';
    });
  };

  L.toggleAudioDock = (forceState = null) => {
    L.state.audioDockOpen = forceState !== null ? forceState : !L.state.audioDockOpen;
    L.renderAudioDock();
  };

  L.renderAudioDock = () => {
    const panel = document.getElementById('audioDockPanel');
    const toggleBtn = document.getElementById('btnToggleAudioDock');
    const countBadge = document.getElementById('audioCountBadge');
    const tracks = L.state.audioTracks || [];

    if (countBadge) {
      countBadge.textContent = String(tracks.length);
      countBadge.classList.toggle('hidden', tracks.length === 0);
    }
    if (toggleBtn) {
      toggleBtn.classList.toggle('border-amber-500/60', !!L.state.audioDockOpen);
      toggleBtn.classList.toggle('text-amber-300', !!L.state.audioDockOpen);
    }
    if (!panel) return;

    panel.classList.toggle('hidden', !L.state.audioDockOpen);
    if (!L.state.audioDockOpen) return;

    const total = Math.max(1, L.getTotalDuration());
    const muteMap = L.state.audioLaneMute || {};
    const selClip = tracks.find((c) => c.id === L.state.selectedAudioId) || null;
    const playPct = L.clamp((L.state.currentTime / total) * 100, 0, 100);
    const duckOn = !!L.state.audioDucking;
    const duckLvl = Number(L.state.audioDuckLevel) || 25;

    const autoSfxOn = !!L.state.autoSfxEnabled;
    const autoSfxVol = typeof L.state.autoSfxVolume === 'number' ? L.state.autoSfxVolume : 65;
    const autoSfxCtrlHtml = `
      <div class="inline-flex items-center gap-1">
        <button id="btnToggleAutoSfx" title="Tự động phát tiếng VOX khớp theo chuyển cảnh, con dấu, bút nhớ, số đếm"
          class="h-6 px-2 rounded-md border text-[10px] font-bold flex items-center gap-1 transition ${autoSfxOn ? 'bg-amber-500/25 border-amber-400/60 text-amber-200' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'}">
          ${L.ico('auto_awesome', 'ic-xs')}
          <span>Auto-SFX</span>
        </button>
        ${autoSfxOn ? `
          <input id="rngAutoSfxVol" type="range" min="10" max="120" step="5" value="${autoSfxVol}" title="Âm lượng Auto-SFX: ${autoSfxVol}%" class="w-14 accent-amber-400" />
          <span id="valAutoSfxVol" class="text-[9px] font-mono text-amber-300 w-7">${autoSfxVol}%</span>
        ` : ''}
      </div>
    `;

    const toolbarHtml = `
      <div class="audio-toolbar">
        <div class="seg-group">
          <button id="btnAudViewTl" class="seg-btn !h-6 !text-[10px] ${audioViewMode === 'timeline' ? 'active' : ''}">
            ${L.ico('view_timeline', 'ic-xs')} <span>3 Hàng</span>
          </button>
          <button id="btnAudViewList" class="seg-btn !h-6 !text-[10px] ${audioViewMode === 'list' ? 'active' : ''}">
            ${L.ico('queue_music', 'ic-xs')} <span>Danh sách (${tracks.length})</span>
          </button>
        </div>
        <div class="flex items-center gap-1.5 ml-auto flex-wrap">
          <button id="btnRecVoice" title="${recState.active ? 'Dừng ghi âm và chèn vào hàng Giọng đọc' : 'Thu âm giọng đọc trực tiếp từ vị trí kim phát hiện tại'}"
            class="h-6 px-2 rounded-md border text-[10px] font-extrabold flex items-center gap-1 transition ${recState.active ? 'bg-red-600 border-red-400 text-white animate-pulse' : 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-500/50 text-sky-200'}">
            ${L.ico(recState.active ? 'stop_circle' : 'mic', 'ic-xs')}
            <span>${recState.active ? 'Dừng' : 'Ghi âm'}</span>
            ${recState.active ? '<span id="lblRecTimer" class="font-mono">0.0s</span>' : ''}
          </button>
          ${autoSfxCtrlHtml}
          <button id="btnAudDuckToggle" title="Tự động hạ nhỏ Nhạc nền mỗi khi có Giọng đọc (Auto-Ducking)"
            class="px-2 h-6 rounded-md border text-[10px] font-bold flex items-center gap-1 transition ${duckOn ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'}">
            ${L.ico('volume_down', 'ic-xs')}
            <span>Ducking${duckOn ? ': Bật' : ''}</span>
          </button>
          ${duckOn ? `
            <select id="selAudDuckLvl" title="Mức âm lượng nhạc nền giữ lại khi có giọng đọc"
              class="h-6 px-1 rounded-md bg-zinc-900 border border-emerald-500/40 text-[10px] font-mono text-emerald-300">
              ${[15, 25, 35, 50].map((v) => `<option value="${v}" ${duckLvl === v ? 'selected' : ''}>${v}%</option>`).join('')}
            </select>
          ` : ''}
          ${audioClipboard && !selClip ? `
            <button id="btnAudPasteTop" title="Dán đoạn âm thanh tại kim phát (${(L.state.currentTime || 0).toFixed(1)}s)"
              class="px-2 h-6 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-extrabold flex items-center gap-0.5">
              ${L.ico('content_paste', 'ic-xs')} Dán
            </button>
          ` : ''}
        </div>
      </div>
    `;

    // Chế độ Timeline 3 hàng
    const lanesHtml = LANES.map((lane) => {
      const isMuted = !!muteMap[lane.id];
      const laneClips = tracks.filter((c) => c.lane === lane.id);

      const clipsHtml = laneClips.map((c) => {
        const leftPct = L.clamp((c.startTime / total) * 100, 0, 98);
        const widthPct = L.clamp((c.duration / total) * 100, 3, 100 - leftPct);
        const isSel = c.id === L.state.selectedAudioId;
        const missing = !audioBufferCache.has(c.assetId);
        return `
          <div data-clipid="${c.id}"
            title="${L.escapeHtml(c.name)} (${c.startTime.toFixed(1)}s → ${(c.startTime + c.duration).toFixed(1)}s)"
            class="audio-clip ${lane.colorCls} ${isSel ? 'selected' : ''} ${(c.muted || isMuted) ? 'opacity-45' : ''} ${missing ? 'border-dashed border-red-400' : ''}"
            style="left:${leftPct}%;width:${widthPct}%;">
            <canvas class="audio-clip-wave" data-cid="${c.id}"></canvas>
            <span class="audio-clip-label truncate pointer-events-none">${missing ? '⚠ ' : ''}${L.escapeHtml(c.name)}</span>
          </div>
        `;
      }).join('');

      return `
        <div class="audio-lane-row">
          <div class="audio-lane-head" title="${lane.label}">
            <button data-mute-lane="${lane.id}" title="${isMuted ? 'Bật tiếng ' + lane.label : 'Tắt tiếng ' + lane.label}"
              class="lane-mute-btn icon-btn-xs ${isMuted ? '!bg-red-500/25 !text-red-300' : ''}">
              ${L.ico(isMuted ? 'volume_off' : 'volume_up', 'ic-xs')}
            </button>
            <span title="${lane.label}" class="flex items-center justify-center">
              ${L.ico(lane.icon, 'ic-sm ' + lane.accent)}
            </span>
            <button data-add-lane="${lane.id}" title="Thêm tệp vào ${lane.label}"
              class="lane-add-btn icon-btn-xs !bg-amber-500/20 hover:!bg-amber-500/35 !text-amber-300">
              ${L.ico('add', 'ic-xs')}
            </button>
          </div>
          <div class="audio-lane-track" data-lane="${lane.id}" title="Bấm để đặt kim phát tại vị trí này">
            ${clipsHtml}
            <div class="audio-playhead" style="left:${playPct}%;"></div>
          </div>
        </div>
      `;
    }).join('');

    // Chế độ Danh sách bản nhạc
    const sortedTracks = [...tracks].sort((a, b) => (a.startTime - b.startTime));
    const listHtml = sortedTracks.length ? `
      <div class="audio-list-box">
        ${sortedTracks.map((c) => {
          const lane = getLaneMeta(c.lane);
          const isSel = c.id === L.state.selectedAudioId;
          const isPrev = previewingClipId === c.id;
          const endT = (Number(c.startTime) || 0) + (Number(c.duration) || 0);
          return `
            <div data-list-clip="${c.id}" class="audio-list-item ${isSel ? 'selected' : ''}">
              <button data-prev-clip="${c.id}" title="${isPrev ? 'Dừng nghe thử' : 'Nghe thử đoạn này'}"
                class="list-prev-btn icon-btn-xs ${isPrev ? '!bg-amber-500 !text-zinc-950' : '!bg-emerald-500/20 !text-emerald-300'}">
                ${L.ico(isPrev ? 'stop' : 'play_arrow', 'ic-xs filled')}
              </button>
              <span title="${lane.label}" class="px-1 py-0.5 rounded border shrink-0 flex items-center ${lane.badgeCls}">${L.ico(lane.icon, 'ic-xs')}</span>
              <span class="truncate text-[11px] font-semibold text-zinc-100 flex-1 min-w-0">${L.escapeHtml(c.name)}</span>
              <span class="text-[10px] font-mono text-zinc-400 shrink-0">${c.startTime.toFixed(1)}s→${endT.toFixed(1)}s</span>
              <span class="text-[10px] font-mono text-amber-300 shrink-0 hidden sm:inline">${c.volume ?? 100}%</span>
              <div class="flex items-center gap-0.5 shrink-0">
                <button data-trim-clip="${c.id}" title="Cắt đoạn A→B" class="list-trim-btn icon-btn-xs !bg-amber-500/20 !text-amber-200">${L.ico('content_cut', 'ic-xs')}</button>
                <button data-copy-clip="${c.id}" title="Sao chép đoạn này" class="list-copy-btn icon-btn-xs">${L.ico('content_copy', 'ic-xs')}</button>
                <button data-del-clip="${c.id}" title="Xóa đoạn này" class="list-del-btn icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-xs')}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="text-[10px] text-zinc-500 text-center py-3">
        Chưa có đoạn âm thanh nào. Chuyển sang <b>3 Hàng</b> và bấm nút <b>+</b> ở đầu từng hàng để thêm nhạc.
      </div>
    `;

    // Thanh chỉnh sửa clip đang chọn
    const isSelPreviewing = selClip && previewingClipId === selClip.id;
    const editorHtml = selClip ? `
      <div class="audio-clip-editor">
        <div class="audio-editor-top">
          <div class="audio-editor-info">
            <button id="btnClipPreview" title="${isSelPreviewing ? 'Dừng nghe thử' : 'Nghe thử đoạn này'}"
              class="h-7 px-2 rounded-md text-[10px] font-extrabold flex items-center gap-0.5 shrink-0 ${isSelPreviewing ? 'bg-amber-500 text-zinc-950' : 'bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300'}">
              ${L.ico(isSelPreviewing ? 'stop' : 'play_arrow', 'ic-xs filled')}
              <span>${isSelPreviewing ? 'Dừng' : 'Nghe thử'}</span>
            </button>
            <input id="inpAudName" type="text" value="${L.escapeHtml(selClip.name)}" title="Đổi tên đoạn âm thanh"
              class="min-w-0 flex-1 h-7 px-2 rounded bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-amber-200" />
            <select id="selAudLane" title="Chuyển sang hàng khác" class="shrink-0 h-7 px-1.5 rounded bg-zinc-900 border border-zinc-700 text-[10px] text-zinc-200">
              ${LANES.map((l) => `<option value="${l.id}" ${selClip.lane === l.id ? 'selected' : ''}>${l.label}</option>`).join('')}
            </select>
          </div>
          <div class="audio-editor-actions">
            <button id="btnClipTrimAB" title="Cắt đoạn âm thanh theo thanh A-B" class="px-2 h-7 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold flex items-center gap-1 shrink-0">
              ${L.ico('content_cut', 'ic-xs')} Cắt A-B
            </button>
            <button id="btnClipCopy" title="Sao chép đoạn âm thanh (Copy)" class="icon-btn-sm">${L.ico('content_copy', 'ic-xs')}</button>
            <button id="btnClipPaste" title="${audioClipboard ? 'Dán đoạn đã sao chép tại kim phát' : 'Hãy sao chép 1 đoạn trước'}" ${audioClipboard ? '' : 'disabled'}
              class="px-2 h-7 rounded-md text-[10px] font-bold flex items-center gap-0.5 shrink-0 ${audioClipboard ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950' : 'bg-zinc-800 text-zinc-500 opacity-45 cursor-not-allowed'}">
              ${L.ico('content_paste', 'ic-xs')} Dán
            </button>
            <button id="btnClipAtPlayhead" title="Đặt điểm bắt đầu về vị trí kim phát hiện tại" class="icon-btn-sm">${L.ico('first_page', 'ic-xs')}</button>
            <button id="btnClipDel" title="Xóa đoạn âm thanh" class="icon-btn-sm !bg-red-500/20 hover:!bg-red-500/35 !text-red-300">
              ${L.ico('delete', 'ic-xs')}
            </button>
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10px]">
          <div>
            <div class="flex justify-between text-zinc-400"><span>Bắt đầu</span><b id="valAudStart" class="text-amber-300">${selClip.startTime.toFixed(1)}s</b></div>
            <input id="rngAudStart" type="range" min="0" max="${Math.max(0.1, total - 0.1).toFixed(1)}" step="0.1" value="${selClip.startTime}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-zinc-400"><span>Cắt đầu</span><b id="valAudTrim" class="text-amber-300">${(selClip.trimStart || 0).toFixed(1)}s</b></div>
            <input id="rngAudTrim" type="range" min="0" max="${Math.max(0, (selClip.sourceDuration || selClip.duration) - 0.2).toFixed(1)}" step="0.1" value="${selClip.trimStart || 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-zinc-400"><span>Thời lượng</span><b id="valAudDur" class="text-amber-300">${selClip.duration.toFixed(1)}s</b></div>
            <input id="rngAudDur" type="range" min="0.2" max="${Math.max(0.2, (selClip.sourceDuration || selClip.duration) - (selClip.trimStart || 0)).toFixed(1)}" step="0.1" value="${selClip.duration}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-zinc-400"><span>Âm lượng</span><b id="valAudVol" class="text-amber-300">${selClip.volume ?? 100}%</b></div>
            <input id="rngAudVol" type="range" min="0" max="150" step="5" value="${selClip.volume ?? 100}" class="w-full" />
          </div>
          <div class="col-span-2 sm:col-span-1 grid grid-cols-2 gap-1.5">
            <div>
              <div class="flex justify-between text-zinc-400"><span>Mờ vào</span><b id="valAudFi">${(selClip.fadeIn || 0).toFixed(1)}s</b></div>
              <input id="rngAudFi" type="range" min="0" max="3" step="0.1" value="${selClip.fadeIn || 0}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-zinc-400"><span>Mờ ra</span><b id="valAudFo">${(selClip.fadeOut || 0).toFixed(1)}s</b></div>
              <input id="rngAudFo" type="range" min="0" max="3" step="0.1" value="${selClip.fadeOut || 0}" class="w-full" />
            </div>
          </div>
        </div>
      </div>
    ` : `
      <div class="text-[10px] text-zinc-500 pt-0.5">
        Chọn 1 đoạn nhạc trên thanh 3 hàng hoặc trong <b>Danh sách</b> để nghe thử, cắt A–B, sao chép/dán và chỉnh âm lượng.
      </div>
    `;

    const sfxBarHtml = (L.BUILTIN_SFX_LIST && L.BUILTIN_SFX_LIST.length) ? `
      <div class="flex items-center gap-1 overflow-x-auto pb-0.5">
        <span class="text-[9px] font-bold uppercase text-amber-400/90 shrink-0 mr-0.5">SFX sẵn:</span>
        ${L.BUILTIN_SFX_LIST.map((s) => `
          <div class="inline-flex items-center rounded-md bg-zinc-900 border border-zinc-800 shrink-0 overflow-hidden">
            <button data-sfx-prev="${s.id}" title="Nghe thử: ${s.label}" class="sfx-prev-btn px-1.5 h-6 hover:bg-zinc-800 text-zinc-300 text-[10px] flex items-center gap-1">
              ${L.ico(s.icon, 'ic-xs text-amber-400')}
              <span>${s.label}</span>
            </button>
            <button data-sfx-add="${s.id}" title="Chèn '${s.label}' vào hàng Hiệu ứng tại kim phát" class="sfx-add-btn w-5 h-6 bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 flex items-center justify-center border-l border-zinc-800">
              ${L.ico('add', 'ic-xs')}
            </button>
          </div>
        `).join('')}
      </div>
    ` : '';

    panel.innerHTML = `
      <div class="space-y-1.5">
        ${toolbarHtml}
        ${sfxBarHtml}
        ${audioViewMode === 'timeline' ? lanesHtml : listHtml}
        ${editorHtml}
      </div>
    `;

    // Gắn sự kiện chuyển chế độ xem Timeline / Danh sách
    const btnTl = document.getElementById('btnAudViewTl');
    const btnLs = document.getElementById('btnAudViewList');
    if (btnTl) btnTl.onclick = () => { audioViewMode = 'timeline'; L.renderAudioDock(); };
    if (btnLs) btnLs.onclick = () => { audioViewMode = 'list'; L.renderAudioDock(); };

    panel.querySelectorAll('.sfx-prev-btn').forEach((b) => {
      b.onclick = () => L.previewBuiltinSfx && L.previewBuiltinSfx(b.dataset.sfxPrev);
    });
    panel.querySelectorAll('.sfx-add-btn').forEach((b) => {
      b.onclick = () => L.addBuiltinSfxToTrack && L.addBuiltinSfxToTrack(b.dataset.sfxAdd);
    });

    // Sự kiện Thu âm giọng đọc trực tiếp
    const btnRecVoice = document.getElementById('btnRecVoice');
    if (btnRecVoice) btnRecVoice.onclick = L.toggleVoiceRecording;

    // Sự kiện Auto-SFX
    const btnAutoSfx = document.getElementById('btnToggleAutoSfx');
    if (btnAutoSfx) {
      btnAutoSfx.onclick = () => {
        L.state.autoSfxEnabled = !L.state.autoSfxEnabled;
        L.commitHistory();
        L.renderAudioDock();
        L.showToast(L.state.autoSfxEnabled ? 'Đã bật Auto-SFX theo hiệu ứng' : 'Đã tắt Auto-SFX');
      };
    }
    const rngAutoSfx = document.getElementById('rngAutoSfxVol');
    if (rngAutoSfx) {
      rngAutoSfx.oninput = (e) => {
        L.state.autoSfxVolume = parseInt(e.target.value, 10) || 65;
        const lbl = document.getElementById('valAutoSfxVol');
        if (lbl) lbl.textContent = L.state.autoSfxVolume + '%';
      };
      rngAutoSfx.onchange = () => L.commitHistory();
    }

    // Sự kiện Auto-Ducking
    const btnDuck = document.getElementById('btnAudDuckToggle');
    if (btnDuck) {
      btnDuck.onclick = () => {
        L.state.audioDucking = !L.state.audioDucking;
        if (typeof L.state.audioDuckLevel !== 'number') L.state.audioDuckLevel = 25;
        L.commitHistory();
        L.renderAudioDock();
        L.showToast(L.state.audioDucking
          ? `Đã bật Auto-Ducking (hạ nhạc nền còn ${L.state.audioDuckLevel}% khi có giọng đọc)`
          : 'Đã tắt Auto-Ducking');
      };
    }
    const selDuckLvl = document.getElementById('selAudDuckLvl');
    if (selDuckLvl) {
      selDuckLvl.onchange = (e) => {
        L.state.audioDuckLevel = parseInt(e.target.value, 10) || 25;
        L.commitHistory();
        L.showToast(`Mức nhạc nền khi có giọng đọc: ${L.state.audioDuckLevel}%`);
      };
    }

    const btnPasteTop = document.getElementById('btnAudPasteTop');
    if (btnPasteTop) btnPasteTop.onclick = () => L.pasteAudioClip();

    // Nút thêm tệp âm thanh từng hàng
    panel.querySelectorAll('.lane-add-btn').forEach((btn) => {
      btn.onclick = () => {
        pendingLaneForUpload = btn.dataset.addLane;
        const inp = document.getElementById('inpAudioFiles');
        if (inp) inp.click();
      };
    });

    // Mute từng hàng
    panel.querySelectorAll('.lane-mute-btn').forEach((btn) => {
      btn.onclick = () => {
        const lid = btn.dataset.muteLane;
        L.state.audioLaneMute = L.state.audioLaneMute || {};
        L.state.audioLaneMute[lid] = !L.state.audioLaneMute[lid];
        L.commitHistory();
        L.renderAudioDock();
      };
    });

    // Dời kim phát khi bấm vùng trống trên track
    panel.querySelectorAll('.audio-lane-track').forEach((trackEl) => {
      trackEl.onclick = (e) => {
        if (e.target.closest('.audio-clip')) return;
        const rect = trackEl.getBoundingClientRect();
        const ratio = L.clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
        if (L.state.isPlaying && L.stopPlayback) L.stopPlayback();
        L.state.currentTime = +(ratio * total).toFixed(2);
        L.state.scrubPreview = true;
        L.syncTimelineUI(true);
        L.requestRender();
      };
    });

    // Kéo clip trên Timeline 3 hàng
    panel.querySelectorAll('.audio-clip').forEach((el) => {
      el.onpointerdown = (e) => {
        e.stopPropagation();
        const cid = el.dataset.clipid;
        const clip = tracks.find((c) => c.id === cid);
        if (!clip) return;
        const trackEl = el.parentElement;
        const rect = trackEl.getBoundingClientRect();
        L.state.selectedAudioId = cid;
        el.setPointerCapture(e.pointerId);
        clipDrag = {
          clip,
          el,
          startX: e.clientX,
          origStart: clip.startTime,
          trackWidth: Math.max(1, rect.width),
          totalDur: total,
          moved: false
        };
      };
      el.onpointermove = (e) => {
        if (!clipDrag || clipDrag.el !== el) return;
        const dx = e.clientX - clipDrag.startX;
        if (Math.abs(dx) > 3) clipDrag.moved = true;
        if (!clipDrag.moved) return;
        const dt = (dx / clipDrag.trackWidth) * clipDrag.totalDur;
        const maxStart = Math.max(0, clipDrag.totalDur - 0.1);
        clipDrag.clip.startTime = +L.clamp(clipDrag.origStart + dt, 0, maxStart).toFixed(2);
        el.style.left = L.clamp((clipDrag.clip.startTime / clipDrag.totalDur) * 100, 0, 98) + '%';
        const lbl = document.getElementById('valAudStart');
        if (lbl) lbl.textContent = clipDrag.clip.startTime.toFixed(1) + 's';
      };
      const endDrag = () => {
        if (!clipDrag || clipDrag.el !== el) return;
        const moved = clipDrag.moved;
        clipDrag = null;
        if (moved) L.commitHistory();
        L.renderAudioDock();
      };
      el.onpointerup = endDrag;
      el.onpointercancel = endDrag;
    });

    // Danh sách bản nhạc
    panel.querySelectorAll('.audio-list-item').forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest('button')) return;
        L.state.selectedAudioId = row.dataset.listClip;
        L.renderAudioDock();
      };
    });
    panel.querySelectorAll('.list-prev-btn').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); L.previewAudioClip(b.dataset.prevClip); };
    });
    panel.querySelectorAll('.list-trim-btn').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); L.openAudioTrimmer(b.dataset.trimClip); };
    });
    panel.querySelectorAll('.list-copy-btn').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); L.copyAudioClip(b.dataset.copyClip); };
    });
    panel.querySelectorAll('.list-del-btn').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const cid = b.dataset.delClip;
        const target = tracks.find((c) => c.id === cid);
        if (!target) return;
        L.state.audioTracks = tracks.filter((c) => c.id !== cid);
        if (L.state.selectedAudioId === cid) L.state.selectedAudioId = null;
        if (previewingClipId === cid) L.stopAudioPlayback();
        L.commitHistory();
        L.renderAudioDock();
        L.showToast('Đã xóa đoạn âm thanh');
      };
    });

    // Sự kiện thanh chỉnh chi tiết clip đang chọn
    if (selClip) {
      document.getElementById('btnClipPreview').onclick = () => L.previewAudioClip(selClip.id);
      document.getElementById('inpAudName').oninput = (e) => { selClip.name = e.target.value; };
      document.getElementById('inpAudName').onchange = () => { L.commitHistory(); L.renderAudioDock(); };
      document.getElementById('selAudLane').onchange = (e) => {
        selClip.lane = e.target.value;
        L.commitHistory();
        L.renderAudioDock();
      };
      document.getElementById('btnClipTrimAB').onclick = () => L.openAudioTrimmer(selClip.id);
      document.getElementById('btnClipCopy').onclick = () => L.copyAudioClip(selClip.id);
      document.getElementById('btnClipPaste').onclick = () => L.pasteAudioClip(selClip.lane);
      document.getElementById('btnClipAtPlayhead').onclick = () => {
        selClip.startTime = +L.clamp(L.state.currentTime || 0, 0, Math.max(0, total - 0.1)).toFixed(2);
        L.commitHistory();
        L.renderAudioDock();
        L.showToast(`Đã đặt bắt đầu tại ${selClip.startTime.toFixed(1)}s`);
      };
      document.getElementById('btnClipDel').onclick = () => {
        L.state.audioTracks = L.state.audioTracks.filter((c) => c.id !== selClip.id);
        L.state.selectedAudioId = null;
        if (previewingClipId === selClip.id) L.stopAudioPlayback();
        L.commitHistory();
        L.renderAudioDock();
        L.showToast('Đã xóa đoạn âm thanh');
      };

      document.getElementById('rngAudStart').oninput = (e) => {
        selClip.startTime = parseFloat(e.target.value);
        document.getElementById('valAudStart').textContent = selClip.startTime.toFixed(1) + 's';
        const clipEl = panel.querySelector(`.audio-clip[data-clipid="${selClip.id}"]`);
        if (clipEl) clipEl.style.left = L.clamp((selClip.startTime / total) * 100, 0, 98) + '%';
      };
      document.getElementById('rngAudStart').onchange = () => { L.commitHistory(); L.renderAudioDock(); };

      document.getElementById('rngAudTrim').oninput = (e) => {
        selClip.trimStart = parseFloat(e.target.value);
        const maxRemain = Math.max(0.2, (selClip.sourceDuration || selClip.duration) - selClip.trimStart);
        if (selClip.duration > maxRemain) selClip.duration = +maxRemain.toFixed(2);
        document.getElementById('valAudTrim').textContent = selClip.trimStart.toFixed(1) + 's';
        document.getElementById('valAudDur').textContent = selClip.duration.toFixed(1) + 's';
      };
      document.getElementById('rngAudTrim').onchange = () => { L.commitHistory(); L.renderAudioDock(); };

      document.getElementById('rngAudDur').oninput = (e) => {
        selClip.duration = parseFloat(e.target.value);
        document.getElementById('valAudDur').textContent = selClip.duration.toFixed(1) + 's';
        const clipEl = panel.querySelector(`.audio-clip[data-clipid="${selClip.id}"]`);
        if (clipEl) {
          const leftPct = L.clamp((selClip.startTime / total) * 100, 0, 98);
          clipEl.style.width = L.clamp((selClip.duration / total) * 100, 3, 100 - leftPct) + '%';
        }
      };
      document.getElementById('rngAudDur').onchange = () => { L.commitHistory(); L.renderAudioDock(); };

      document.getElementById('rngAudVol').oninput = (e) => {
        selClip.volume = parseInt(e.target.value, 10);
        document.getElementById('valAudVol').textContent = selClip.volume + '%';
      };
      document.getElementById('rngAudVol').onchange = () => L.commitHistory();

      document.getElementById('rngAudFi').oninput = (e) => {
        selClip.fadeIn = parseFloat(e.target.value);
        document.getElementById('valAudFi').textContent = selClip.fadeIn.toFixed(1) + 's';
      };
      document.getElementById('rngAudFi').onchange = () => L.commitHistory();

      document.getElementById('rngAudFo').oninput = (e) => {
        selClip.fadeOut = parseFloat(e.target.value);
        document.getElementById('valAudFo').textContent = selClip.fadeOut.toFixed(1) + 's';
      };
      document.getElementById('rngAudFo').onchange = () => L.commitHistory();
    }

    // Vẽ sóng âm cho từng clip trên Timeline 3 hàng
    requestAnimationFrame(() => drawClipWaveforms(panel));
  };

  L.initAudio = () => {
    const toggleBtn = document.getElementById('btnToggleAudioDock');
    if (toggleBtn) toggleBtn.onclick = () => L.toggleAudioDock();

    const inp = document.getElementById('inpAudioFiles');
    if (inp) {
      inp.onchange = async (e) => {
        const files = e.target.files;
        if (files && files.length) {
          await L.addAudioFilesToLane(files, pendingLaneForUpload);
        }
        e.target.value = '';
      };
    }

    // Sự kiện Trình cắt âm thanh A-B
    const btnClose = document.getElementById('btnCloseAudioTrim');
    const btnCancel = document.getElementById('btnCancelAudioTrim');
    const btnPlay = document.getElementById('btnTrimPlay');
    const btnReset = document.getElementById('btnTrimReset');
    const btnApply = document.getElementById('btnTrimApply');
    const wrap = document.getElementById('abWaveWrap');
    const hA = document.getElementById('abHandleA');
    const hB = document.getElementById('abHandleB');

    if (btnClose) btnClose.onclick = closeAudioTrimmer;
    if (btnCancel) btnCancel.onclick = closeAudioTrimmer;
    if (btnPlay) {
      btnPlay.onclick = () => {
        if (trimState.isPlaying) stopTrimPlayback();
        else startTrimPlayback();
      };
    }
    if (btnReset) {
      btnReset.onclick = () => {
        if (!trimState.buf) return;
        stopTrimPlayback();
        trimState.a = 0;
        trimState.b = trimState.buf.duration;
        trimState.playhead = 0;
        updateTrimUI();
      };
    }
    if (btnApply) {
      btnApply.onclick = () => {
        if (!trimState.clip || !trimState.buf) return;
        stopTrimPlayback();
        trimState.clip.trimStart = +trimState.a.toFixed(2);
        trimState.clip.duration = +Math.max(0.15, trimState.b - trimState.a).toFixed(2);
        L.commitHistory();
        L.renderAudioDock();
        closeAudioTrimmer();
        L.showToast(`Đã cắt đoạn nhạc (${trimState.clip.duration.toFixed(1)}s)`);
      };
    }

    const clientXToTime = (clientX) => {
      if (!wrap || !trimState.buf) return 0;
      const rect = wrap.getBoundingClientRect();
      const ratio = L.clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      return ratio * trimState.buf.duration;
    };

    if (hA) {
      hA.onpointerdown = (e) => {
        e.stopPropagation();
        hA.setPointerCapture(e.pointerId);
        trimState.dragging = 'a';
        stopTrimPlayback();
      };
    }
    if (hB) {
      hB.onpointerdown = (e) => {
        e.stopPropagation();
        hB.setPointerCapture(e.pointerId);
        trimState.dragging = 'b';
        stopTrimPlayback();
      };
    }
    if (wrap) {
      wrap.onpointerdown = (e) => {
        if (e.target.closest('.ab-handle')) return;
        const t = clientXToTime(e.clientX);
        trimState.playhead = L.clamp(t, trimState.a, trimState.b);
        updateTrimUI();
        if (trimState.isPlaying) startTrimPlayback(trimState.playhead);
      };
      wrap.onpointermove = (e) => {
        if (!trimState.dragging || !trimState.buf) return;
        const t = clientXToTime(e.clientX);
        if (trimState.dragging === 'a') {
          trimState.a = L.clamp(t, 0, Math.max(0, trimState.b - 0.15));
          if (trimState.playhead < trimState.a) trimState.playhead = trimState.a;
        } else if (trimState.dragging === 'b') {
          trimState.b = L.clamp(t, Math.min(trimState.buf.duration, trimState.a + 0.15), trimState.buf.duration);
          if (trimState.playhead > trimState.b) trimState.playhead = trimState.b;
        }
        updateTrimUI();
      };
      const endTrimDrag = () => { trimState.dragging = null; };
      wrap.onpointerup = endTrimDrag;
      wrap.onpointercancel = endTrimDrag;
    }
  };
})();