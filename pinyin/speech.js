// =========================================================================
// BỘ PHÂN TÍCH ÂM HỌC DSP 100% OFFLINE (YIN + DTW + VOT + SPECTRAL CENTROID)
// =========================================================================
const ASPIRATION_ALL_SET = new Set(['b', 'p', 'd', 't', 'g', 'k', 'j', 'q', 'z', 'c', 'zh', 'ch']);
const TONGUE_CENTROID_SET = new Set(['zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'j', 'q', 'x']);

// Đường mẫu chuẩn 20 điểm (thang chuẩn hóa 0..1) cho thuật toán DTW so khớp thanh điệu
const TONE_TEMPLATES_20 = {
  1: Array.from({ length: 20 }, () => 0.85),
  2: Array.from({ length: 20 }, (_, i) => 0.30 + (i / 19) * 0.65),
  3: Array.from({ length: 20 }, (_, i) => {
    const t = i / 19;
    return t < 0.55 ? 0.45 - (t / 0.55) * 0.40 : 0.05 + ((t - 0.55) / 0.45) * 0.48;
  }),
  // Biến thể Nửa Thanh 3 (Half 3rd tone: 21) rất phổ biến trong thực tế
  '3_half': Array.from({ length: 20 }, (_, i) => 0.45 - (i / 19) * 0.40),
  4: Array.from({ length: 20 }, (_, i) => 0.95 - (i / 19) * 0.88)
};

/**
 * Thuật toán Dynamic Time Warping (DTW) siêu nhẹ đo khoảng cách hình dạng giữa 2 chuỗi cao độ
 */
function computeDTW(seqA, seqB) {
  const n = seqA.length;
  const m = seqB.length;
  if (!n || !m) return 999;
  const dp = Array.from({ length: n + 1 }, () => new Float32Array(m + 1).fill(Infinity));
  dp[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = Math.abs(seqA[i - 1] - seqB[j - 1]);
      dp[i][j] = cost + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[n][m] / (n + m);
}

/**
 * Nội suy tuyến tính một mảng số về đúng len điểm (phục vụ DTW)
 */
function resampleArray(arr, len = 20) {
  if (!arr.length) return [];
  if (arr.length === 1) return Array(len).fill(arr[0]);
  const out = new Array(len);
  for (let i = 0; i < len; i++) {
    const pos = (i / (len - 1)) * (arr.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(arr.length - 1, lo + 1);
    const frac = pos - lo;
    out[i] = arr[lo] * (1 - frac) + arr[hi] * frac;
  }
  return out;
}

const PitchAnalyzer = {
  ctx: null,
  analyser: null,
  source: null,
  stream: null,
  ownStream: false,
  buf: null,
  freqBuf: null,
  rafId: null,
  running: false,
  liveMode: false,
  targetTone: 1,
  targetInitial: 'b',
  showStudioCanvas: true,
  points: [],      // Chuỗi tần số F0 (Hz) từ YIN
  timeline: [],    // Chuỗi { t, hz, rms } để tách âm tiết cho câu nhiều chữ
  // Dữ liệu đo VOT (bật hơi), Spectral Centroid (uốn/thẳng lưỡi) & VAD tự tắt
  burstStartTime: 0,
  voicingStarted: false,
  votMs: 0,
  maxBurstEnergy: 0,
  centroidSamples: [],
  lastCentroidHz: 0,
  onAutoStop: null,
  liveStartTime: 0,
  hasSpokenInLive: false,
  lastSoundTime: 0,

  resetMetrics() {
    this.points = [];
    this.timeline = [];
    this.burstStartTime = 0;
    this.voicingStarted = false;
    this.votMs = 0;
    this.maxBurstEnergy = 0;
    this.centroidSamples = [];
    this.lastCentroidHz = 0;
    this.hasSpokenInLive = false;
    this.lastSoundTime = 0;
  },

  async start(toneNum = 1, externalStream = null, { showStudioCanvas = true, targetInitial = null, liveMode = false, onAutoStop = null } = {}) {
    this.stop();
    this.targetTone = toneNum;
    this.targetInitial = targetInitial || (typeof state !== 'undefined' ? state.initial : 'b');
    this.showStudioCanvas = showStudioCanvas;
    this.liveMode = liveMode;
    this.onAutoStop = onAutoStop;
    this.liveStartTime = performance.now();
    this.resetMetrics();

    if (showStudioCanvas) {
      this.showVisualizer(true);
      this.updateSensorTargetsUI();
      this.resetLiveBarsUI();
      this.drawFrame();
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (externalStream) {
        this.stream = externalStream;
        this.ownStream = false;
      } else if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true }
        });
        this.ownStream = true;
      } else {
        return false;
      }

      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.2;
      this.buf = new Float32Array(this.analyser.fftSize);
      this.freqBuf = new Uint8Array(this.analyser.frequencyBinCount);
      this.source = this.ctx.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);
      this.running = true;
      this.loop();
      return true;
    } catch (e) {
      return false;
    }
  },

  stop() {
    this.running = false;
    this.liveMode = false;
    this.onAutoStop = null;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    try { if (this.source) this.source.disconnect(); } catch (e) {}
    this.source = null;
    if (this.ownStream && this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
    }
    this.stream = null;
    this.ownStream = false;
    const volBar = document.getElementById('pitch-vol-bar');
    if (volBar) volBar.style.width = '0%';
    const freeVolBar = document.getElementById('free-pitch-vol');
    if (freeVolBar) freeVolBar.style.width = '0%';
    const liveBtn = document.getElementById('btn-dsp-live');
    const liveLbl = document.getElementById('dsp-live-label');
    if (liveBtn) liveBtn.classList.remove('mic-recording');
    if (liveLbl) liveLbl.textContent = 'Cảm biến phát âm trực tiếp';
  },

  showVisualizer(visible) {
    const wrap = document.getElementById('pitch-visualizer-wrap');
    if (wrap) wrap.classList.toggle('hidden', !visible);
  },

  resetLiveBarsUI() {
    const votBar = document.getElementById('dsp-vot-bar');
    const votVal = document.getElementById('dsp-vot-val');
    const cDot = document.getElementById('dsp-centroid-dot');
    const cVal = document.getElementById('dsp-centroid-val');
    const sumEl = document.getElementById('dsp-live-summary');
    if (votBar) votBar.style.width = '0%';
    if (votVal) votVal.textContent = '0 ms';
    if (cDot) cDot.style.left = '50%';
    if (cVal) cVal.textContent = '— kHz';
    if (sumEl) sumEl.classList.add('hidden');
  },

  updateSensorTargetsUI() {
    const init = this.targetInitial || (typeof state !== 'undefined' ? state.initial : 'b');
    const votPanel = document.getElementById('dsp-vot-panel');
    const votTarget = document.getElementById('dsp-vot-target');
    const cPanel = document.getElementById('dsp-centroid-panel');
    const cTarget = document.getElementById('dsp-centroid-target');

    if (votPanel) {
      const showVot = ASPIRATION_ALL_SET.has(init);
      votPanel.classList.toggle('hidden', !showVot);
      if (showVot && votTarget) {
        const isAsp = ASPIRATED_SET.has(init);
        votTarget.textContent = isAsp ? `Mục tiêu "${init}": Bật hơi mạnh (>38ms)` : `Mục tiêu "${init}": Không bật hơi (<32ms)`;
        votTarget.className = `text-[10px] font-black px-2 py-0.5 rounded-full ${isAsp ? 'bg-coral-100 text-coral-800' : 'bg-jade-100 text-jade-800'}`;
      }
    }

    if (cPanel) {
      const showCentroid = TONGUE_CENTROID_SET.has(init);
      cPanel.classList.toggle('hidden', !showCentroid);
      if (showCentroid && cTarget) {
        const isRetro = ['zh', 'ch', 'sh', 'r'].includes(init);
        const isFlat = ['z', 'c', 's'].includes(init);
        cTarget.textContent = isRetro
          ? `Mục tiêu "${init}": Uốn lưỡi (2.5–4.5 kHz)`
          : isFlat
            ? `Mục tiêu "${init}": Thẳng lưỡi (5.8–8.5 kHz)`
            : `Mục tiêu "${init}": Mặt lưỡi (4.2–6.0 kHz)`;
        cTarget.className = `text-[10px] font-black px-2 py-0.5 rounded-full ${isRetro ? 'bg-amberTone-100 text-amber-950' : isFlat ? 'bg-jade-100 text-jade-900' : 'bg-blue-100 text-blue-900'}`;
      }
    }
  },

  /**
   * Mũi nhọn 1: Thuật toán YIN phát hiện tần số cơ bản F0 chính xác cao (75Hz - 480Hz)
   */
  detectPitchYIN(buf, sampleRate) {
    const size = buf.length;
    let rms = 0;
    for (let i = 0; i < size; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / size);
    if (rms < 0.014) return { hz: -1, rms };

    const halfSize = Math.floor(size / 2);
    const minTau = Math.max(2, Math.floor(sampleRate / 480));
    const maxTau = Math.min(halfSize - 2, Math.floor(sampleRate / 75));
    if (maxTau <= minTau) return { hz: -1, rms };

    const diff = new Float32Array(maxTau + 1);
    for (let tau = minTau; tau <= maxTau; tau++) {
      let sum = 0;
      for (let i = 0; i < halfSize; i += 2) {
        const delta = buf[i] - buf[i + tau];
        sum += delta * delta;
      }
      diff[tau] = sum;
    }

    // Cumulative Mean Normalized Difference Function (CMNDF)
    const cmndf = new Float32Array(maxTau + 1);
    cmndf[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= maxTau; tau++) {
      runningSum += diff[tau];
      cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
    }

    const threshold = 0.16;
    let tauEstimate = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmndf[tau] < threshold) {
        while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) tau++;
        tauEstimate = tau;
        break;
      }
    }

    // Nếu không vượt ngưỡng cứng, lấy cực tiểu tốt nhất nếu đủ tin cậy (< 0.26)
    if (tauEstimate === -1) {
      let minVal = 0.26;
      for (let tau = minTau; tau <= maxTau; tau++) {
        if (cmndf[tau] < minVal) {
          minVal = cmndf[tau];
          tauEstimate = tau;
        }
      }
    }

    if (tauEstimate <= minTau || tauEstimate >= maxTau) {
      return { hz: -1, rms };
    }

    // Nội suy Parabol giúp tăng độ chính xác tần số mượt mà
    const s0 = cmndf[tauEstimate - 1];
    const s1 = cmndf[tauEstimate];
    const s2 = cmndf[tauEstimate + 1];
    const denom = 2 * s1 - s2 - s0;
    const betterTau = Math.abs(denom) > 1e-6
      ? tauEstimate + (s2 - s0) / (2 * denom)
      : tauEstimate;

    const hz = sampleRate / betterTau;
    return (hz >= 75 && hz <= 480) ? { hz, rms } : { hz: -1, rms };
  },

  /**
   * Mũi nhọn 2 & 3: Đo lực bật hơi (VOT) & Trọng tâm phổ (Spectral Centroid) thời gian thực
   */
  analyzeSpectralAndVOT(rms, hz) {
    if (!this.analyser || !this.freqBuf || !this.ctx) return;
    this.analyser.getByteFrequencyData(this.freqBuf);
    const binHz = this.ctx.sampleRate / this.analyser.fftSize;
    const now = performance.now();

    // Tính năng lượng dải cao (2.5–7.5 kHz) và trọng tâm phổ (1.0–9.5 kHz)
    const startHigh = Math.floor(2500 / binHz);
    const endHigh = Math.min(this.freqBuf.length - 1, Math.floor(7500 / binHz));
    let highSum = 0;
    for (let i = startHigh; i <= endHigh; i++) highSum += this.freqBuf[i];
    const highAvg = highSum / Math.max(1, endHigh - startHigh + 1);

    // 1. Theo dõi VOT (Voice Onset Time): thời gian tiếng gió vô thanh trước khi dây thanh rung
    if (rms < 0.01) {
      // Khoảng lặng: sẵn sàng bắt âm tiết mới khi đang ở chế độ cảm biến trực tiếp
      if (this.liveMode && this.voicingStarted) {
        this.burstStartTime = 0;
        this.voicingStarted = false;
      }
    } else if (hz === -1 && highAvg > 16) {
      // Đang có luồng gió vô thanh (bật hơi hoặc âm xát)
      if (!this.burstStartTime && !this.voicingStarted) {
        this.burstStartTime = now;
      }
      if (highAvg > this.maxBurstEnergy) this.maxBurstEnergy = highAvg;
      if (this.burstStartTime && !this.voicingStarted) {
        const liveVot = Math.min(140, Math.round(now - this.burstStartTime));
        if (liveVot > this.votMs) this.votMs = liveVot;
      }
    } else if (hz > 0) {
      if (this.burstStartTime && !this.voicingStarted) {
        const measured = Math.min(140, Math.round(now - this.burstStartTime));
        this.votMs = Math.max(this.votMs, measured);
      }
      this.voicingStarted = true;
    }

    // 2. Tính Trọng tâm phổ (Spectral Centroid) khi có tiếng xì/xát (1.0–9.5 kHz)
    if (rms > 0.012 && highAvg > 12) {
      const cStart = Math.floor(1000 / binHz);
      const cEnd = Math.min(this.freqBuf.length - 1, Math.floor(9500 / binHz));
      let num = 0;
      let den = 0;
      for (let i = cStart; i <= cEnd; i++) {
        const mag = this.freqBuf[i];
        num += mag * (i * binHz);
        den += mag;
      }
      if (den > 80) {
        const cHz = num / den;
        if (cHz >= 1800 && cHz <= 9200) {
          this.lastCentroidHz = this.lastCentroidHz ? (this.lastCentroidHz * 0.65 + cHz * 0.35) : cHz;
          this.centroidSamples.push(cHz);
          if (this.centroidSamples.length > 60) this.centroidSamples.shift();
        }
      }
    }

    // Cập nhật giao diện thước đo VOT & thanh cảm biến Uốn lưỡi
    if (this.showStudioCanvas) {
      const votBar = document.getElementById('dsp-vot-bar');
      const votVal = document.getElementById('dsp-vot-val');
      if (votBar && votVal) {
        const pct = Math.min(100, Math.round((this.votMs / 100) * 100));
        votBar.style.width = `${pct}%`;
        const isAspTarget = ASPIRATED_SET.has(this.targetInitial);
        const goodVot = isAspTarget ? this.votMs >= 38 : this.votMs < 35;
        votBar.className = `h-full rounded-full transition-[width] duration-100 ${this.votMs === 0 ? 'bg-slate-300' : goodVot ? 'bg-jade-500' : 'bg-coral-500'}`;
        votVal.textContent = `${this.votMs} ms`;
      }

      const cDot = document.getElementById('dsp-centroid-dot');
      const cVal = document.getElementById('dsp-centroid-val');
      if (cDot && cVal && this.lastCentroidHz > 0) {
        const norm = Math.max(0, Math.min(1, (this.lastCentroidHz - 2200) / (8200 - 2200)));
        cDot.style.left = `${Math.round(norm * 100)}%`;
        cVal.textContent = `${(this.lastCentroidHz / 1000).toFixed(1)} kHz`;
      }
    }
  },

  loop() {
    if (!this.running || !this.analyser) return;
    this.analyser.getFloatTimeDomainData(this.buf);
    const { hz, rms } = this.detectPitchYIN(this.buf, this.ctx.sampleRate);

    if (hz > 75 && hz < 480) {
      const prev = this.points[this.points.length - 1];
      if (!prev || Math.abs(hz - prev) / prev < 0.35) {
        this.points.push(hz);
        if (this.points.length > 180) this.points.shift();
        this.timeline.push({ t: performance.now(), hz, rms });
        if (this.timeline.length > 360) this.timeline.shift();
      }
    }

    this.analyzeSpectralAndVOT(rms, hz);

    const volPct = Math.min(100, Math.round(rms * 420));
    if (this.showStudioCanvas) {
      const volBar = document.getElementById('pitch-vol-bar');
      if (volBar) volBar.style.width = `${volPct}%`;
      this.drawFrame();
    } else {
      const freeVolBar = document.getElementById('free-pitch-vol');
      if (freeVolBar) freeVolBar.style.width = `${volPct}%`;
    }

    // VAD tự động tắt cảm biến trực tiếp: ngắt sau 0.95s im lặng kể từ lúc nói, hoặc tối đa 6.5s
    if (this.liveMode) {
      const now = performance.now();
      if (rms > 0.018) {
        this.hasSpokenInLive = true;
        this.lastSoundTime = now;
      }
      const silenceDone = this.hasSpokenInLive && (now - this.lastSoundTime > 950);
      const maxTimeReached = (now - this.liveStartTime > 6500);
      if (silenceDone || maxTimeReached) {
        const cb = this.onAutoStop;
        this.onAutoStop = null;
        if (typeof cb === 'function') {
          cb();
          return;
        }
      }
    }

    this.rafId = requestAnimationFrame(() => this.loop());
  },

  drawFrame() {
    const canvas = document.getElementById('pitch-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Vẽ 5 đường lưới cao độ (bậc 1 -> 5)
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const y = Math.round((h / 5) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(w - 8, y);
      ctx.stroke();
    }

    // 2. Vẽ đường mẫu thanh điệu mục tiêu (nét đứt màu xanh ngọc)
    ctx.save();
    ctx.strokeStyle = '#12b886';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const padX = 24;
    const usableW = w - padX * 2;
    if (this.targetTone === 1) {
      ctx.moveTo(padX, h * 0.2);
      ctx.lineTo(padX + usableW, h * 0.2);
    } else if (this.targetTone === 2) {
      ctx.moveTo(padX, h * 0.62);
      ctx.lineTo(padX + usableW, h * 0.2);
    } else if (this.targetTone === 3) {
      ctx.moveTo(padX, h * 0.6);
      ctx.quadraticCurveTo(padX + usableW * 0.45, h * 0.92, padX + usableW, h * 0.38);
    } else if (this.targetTone === 4) {
      ctx.moveTo(padX, h * 0.2);
      ctx.lineTo(padX + usableW, h * 0.84);
    } else {
      ctx.arc(w / 2, h * 0.5, 5, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Vẽ đường cao độ thực tế YIN của người dùng (màu đỏ san hô)
    if (this.points.length >= 2) {
      const minHz = Math.min(...this.points);
      const maxHz = Math.max(...this.points);
      const span = Math.max(45, maxHz - minHz);
      const mid = (minHz + maxHz) / 2;
      const lowBound = mid - span * 0.65;
      const highBound = mid + span * 0.65;

      ctx.save();
      ctx.strokeStyle = '#fa5252';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      this.points.forEach((hz, idx) => {
        const x = padX + (idx / Math.max(1, this.points.length - 1)) * usableW;
        const norm = (hz - lowBound) / (highBound - lowBound);
        const y = h * 0.88 - Math.max(0, Math.min(1, norm)) * (h * 0.72);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }
  },

  /**
   * Đánh giá tổng hợp các chỉ số DSP Offline (VOT bật hơi + Spectral Centroid uốn lưỡi)
   */
  evaluateAcousticFeatures() {
    const init = this.targetInitial;
    const notes = [];

    if (ASPIRATION_ALL_SET.has(init) && this.votMs > 0) {
      const isAsp = ASPIRATED_SET.has(init);
      if (isAsp) {
        notes.push(this.votMs >= 38
          ? `💨 <strong>Bật hơi tốt (${this.votMs}ms):</strong> Luồng gió rõ rệt cho âm "${init}".`
          : `💨 <strong>Thiếu hơi (${this.votMs}ms):</strong> Âm "${init}" cần bật luồng gió mạnh hơn (>38ms).`);
      } else {
        notes.push(this.votMs < 35
          ? `✅ <strong>Kiểm soát hơi tốt (${this.votMs}ms):</strong> Giữ đúng âm không bật hơi "${init}".`
          : `⚠️ <strong>Hơi quá mạnh (${this.votMs}ms):</strong> Âm "${init}" không bật hơi, hãy thả nhẹ hơn (<32ms).`);
      }
    }

    if (TONGUE_CENTROID_SET.has(init) && this.centroidSamples.length >= 3) {
      const avgC = this.centroidSamples.reduce((a, b) => a + b, 0) / this.centroidSamples.length;
      const kHz = (avgC / 1000).toFixed(1);
      if (['zh', 'ch', 'sh', 'r'].includes(init)) {
        notes.push(avgC <= 4700
          ? `✅ <strong>Uốn lưỡi tốt (${kHz} kHz):</strong> Phổ âm trầm dày đúng nhóm đầu lưỡi sau "${init}".`
          : `⚠️ <strong>Lưỡi hơi thẳng (${kHz} kHz):</strong> Phổ âm hơi sắc — hãy cuộn đầu lưỡi sâu lên ngạc cứng cho "${init}".`);
      } else if (['z', 'c', 's'].includes(init)) {
        notes.push(avgC >= 5400
          ? `✅ <strong>Thẳng lưỡi sắc nét (${kHz} kHz):</strong> Phổ âm cao rõ đúng nhóm "${init}".`
          : `⚠️ <strong>Lưỡi hơi cong (${kHz} kHz):</strong> Phổ âm hơi trầm — hãy duỗi thẳng đầu lưỡi áp sát sau răng trên cho "${init}".`);
      }
    }

    return notes;
  },

  /**
   * Mũi nhọn 1: Chấm điểm đường cao độ thanh điệu (0-100) bằng YIN + DTW
   */
  evaluateContour() {
    const pts = this.points;
    if (pts.length < 5) return null;

    const n = pts.length;
    const third = Math.max(1, Math.floor(n / 3));
    const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    const semitones = (a, b) => 12 * Math.log2(Math.max(1, b) / Math.max(1, a));

    const startHz = avg(pts.slice(0, third));
    const midHz = avg(pts.slice(third, Math.max(third + 1, n - third)));
    const endHz = avg(pts.slice(n - third));
    const minHz = Math.min(...pts);
    const maxHz = Math.max(...pts);

    const totalDelta = semitones(startHz, endHz);
    const dipMid = semitones(startHz, midHz);
    const rangeSt = semitones(minHz, maxHz);

    // Quy đổi đường F0 sang bán âm tương đối rồi chuẩn hóa về 0..1 để so khớp DTW
    const stSeq = pts.map(hz => semitones(minHz, hz));
    const maxSt = Math.max(3.5, rangeSt);
    const normSeq = resampleArray(stSeq.map(v => Math.min(1, v / maxSt)), 20);

    if (this.targetTone === 1) {
      if (rangeSt <= 2.3 && Math.abs(totalDelta) <= 1.3) {
        return { score: 96, note: 'YIN+DTW: Cao độ giữ rất phẳng và ổn định (55).' };
      }
      if (rangeSt <= 3.8) {
        return { score: 80, note: 'YIN+DTW: Khá đều, hãy giữ đường giọng phẳng hơn nữa.' };
      }
      return { score: 50, note: 'YIN+DTW: Giọng bị lên/xuống — Thanh 1 cần giữ cao và thẳng đều (55).' };
    }

    if (this.targetTone === 2) {
      const dist = computeDTW(normSeq, TONE_TEMPLATES_20[2]);
      const dtwScore = Math.max(35, Math.min(98, Math.round((1 - dist * 1.4) * 100)));
      if (totalDelta >= 1.8 && dtwScore >= 72) {
        return { score: Math.max(90, dtwScore), note: 'YIN+DTW: Đường giọng đi lên rõ nét chuẩn Thanh 2 (35).' };
      }
      if (totalDelta >= 0.7) {
        return { score: 76, note: 'YIN+DTW: Có đi lên nhưng hơi nhẹ, hãy nâng đuôi cao dứt khoát hơn.' };
      }
      return { score: 46, note: 'YIN+DTW: Giọng chưa đi lên — Thanh 2 cần kéo từ trung bình lên cao (35).' };
    }

    if (this.targetTone === 3) {
      const distFull = computeDTW(normSeq, TONE_TEMPLATES_20[3]);
      const distHalf = computeDTW(normSeq, TONE_TEMPLATES_20['3_half']);
      const bestDist = Math.min(distFull, distHalf);
      const dtwScore = Math.max(35, Math.min(98, Math.round((1 - bestDist * 1.35) * 100)));
      if ((dipMid <= -1.1 || totalDelta <= -1.4) && dtwScore >= 68) {
        return { score: Math.max(90, dtwScore), note: 'YIN+DTW: Hạ trầm xuống đáy giọng chuẩn Thanh 3 (214).' };
      }
      if (dipMid <= -0.4 || totalDelta <= -0.6) {
        return { score: 76, note: 'YIN+DTW: Đã hạ giọng, hãy thả trầm sâu hơn một chút.' };
      }
      return { score: 48, note: 'YIN+DTW: Giọng còn cao/phẳng — Thanh 3 cần hạ trầm sâu xuống đáy (214).' };
    }

    if (this.targetTone === 4) {
      const dist = computeDTW(normSeq, TONE_TEMPLATES_20[4]);
      const dtwScore = Math.max(35, Math.min(98, Math.round((1 - dist * 1.4) * 100)));
      if (totalDelta <= -2.0 && dtwScore >= 72) {
        return { score: Math.max(90, dtwScore), note: 'YIN+DTW: Rơi cao độ mạnh và dứt khoát chuẩn Thanh 4 (51).' };
      }
      if (totalDelta <= -0.8) {
        return { score: 76, note: 'YIN+DTW: Có rơi giọng, hãy bắt đầu cao hơn và rơi nhanh hơn.' };
      }
      return { score: 46, note: 'YIN+DTW: Giọng chưa rơi rõ — Thanh 4 cần rơi dứt khoát từ đỉnh xuống đáy (51).' };
    }

    return { score: n <= 24 ? 92 : 74, note: n <= 24 ? 'Ngắn gọn, thả lỏng nhẹ nhàng.' : 'Hơi dài — Thanh nhẹ nên đọc thật ngắn và lướt.' };
  },

  /**
   * Phân tích đường cao độ F0 cho câu nhiều âm tiết (phát hiện lỗi đọc phẳng ni1 hao1 -> 你好)
   */
  evaluateSentenceTones(expectedTones) {
    if (!Array.isArray(expectedTones) || !expectedTones.length) return null;
    const frames = this.timeline;
    const count = expectedTones.length;
    if (frames.length < Math.max(6, count * 3)) return null;

    const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
    const semitones = (a, b) => 12 * Math.log2(Math.max(1, b) / Math.max(1, a));

    const allHz = frames.map(f => f.hz);
    const globalMean = avg(allHz);
    const globalRangeSt = semitones(Math.min(...allHz), Math.max(...allHz));

    // Thử tách theo khoảng lặng tự nhiên (>110ms) giữa các âm tiết
    const naturalGroups = [];
    let curGroup = [frames[0].hz];
    for (let i = 1; i < frames.length; i++) {
      if (frames[i].t - frames[i - 1].t > 110) {
        if (curGroup.length >= 2) naturalGroups.push(curGroup);
        curGroup = [frames[i].hz];
      } else {
        curGroup.push(frames[i].hz);
      }
    }
    if (curGroup.length >= 2) naturalGroups.push(curGroup);

    // Nếu số cụm tự nhiên khớp số âm tiết thì dùng luôn, không thì chia đều theo thứ tự thời gian
    let segments = [];
    if (naturalGroups.length === count) {
      segments = naturalGroups;
    } else {
      for (let i = 0; i < count; i++) {
        const startIdx = Math.floor((i * allHz.length) / count);
        const endIdx = Math.max(startIdx + 2, Math.floor(((i + 1) * allHz.length) / count));
        let slice = allHz.slice(startIdx, endIdx);
        // Cắt nhẹ 10% viền nối để tránh nhiễu chuyển tiếp giữa 2 âm tiết
        if (slice.length >= 6) {
          const trim = Math.floor(slice.length * 0.1);
          slice = slice.slice(trim, slice.length - trim);
        }
        segments.push(slice);
      }
    }

    const hasVariedExpected = expectedTones.some(t => t === 2 || t === 3 || t === 4);

    return expectedTones.map((tone, idx) => {
      const pts = segments[idx] || [];
      if (pts.length < 3) return { ok: true, tone, reason: '' };

      const n = pts.length;
      const third = Math.max(1, Math.floor(n / 3));
      const startHz = avg(pts.slice(0, third));
      const midHz = avg(pts.slice(third, Math.max(third + 1, n - third)));
      const endHz = avg(pts.slice(n - third));
      const meanHz = avg(pts);
      const minHz = Math.min(...pts);
      const maxHz = Math.max(...pts);

      const totalDelta = semitones(startHz, endHz);
      const dipMid = semitones(startHz, midHz);
      const rangeSt = semitones(minHz, maxHz);
      const relMinToSpeaker = semitones(globalMean, minHz);
      const relMeanToSpeaker = semitones(globalMean, meanHz);
      const isFlat = rangeSt <= 2.3 && Math.abs(totalDelta) <= 1.2;

      if (tone === 0) return { ok: true, tone, reason: '' };

      if (tone === 1) {
        const ok = rangeSt <= 3.6 && Math.abs(totalDelta) <= 2.0;
        return {
          ok, tone,
          reason: ok ? '' : 'Cần Thanh 1 cao và phẳng (5→5), nhưng giọng đang bị lên/xuống.'
        };
      }

      if (tone === 2) {
        const ok = totalDelta >= 1.1 && !(hasVariedExpected && globalRangeSt < 2.2);
        return {
          ok, tone,
          reason: ok ? '' : (isFlat
            ? 'Nghe phẳng như Thanh 1 — cần kéo giọng đi lên rõ nét (Thanh 2: 3→5).'
            : 'Chưa kéo cao độ đi lên đủ rõ (Thanh 2: 3→5).')
        };
      }

      if (tone === 3) {
        const droppedLow = dipMid <= -0.9 || totalDelta <= -1.2 || relMinToSpeaker <= -2.0 || relMeanToSpeaker <= -1.4;
        const ok = droppedLow && !(hasVariedExpected && globalRangeSt < 2.2);
        return {
          ok, tone,
          reason: ok ? '' : (isFlat
            ? 'Nghe cao/phẳng như Thanh 1 — cần hạ giọng trầm thấp xuống đáy (Thanh 3: 2→1→4).'
            : 'Giọng chưa hạ đủ thấp cho Thanh 3 (cần thả trầm xuống cổ).')
        };
      }

      if (tone === 4) {
        const ok = totalDelta <= -1.4 && !(hasVariedExpected && globalRangeSt < 2.2);
        return {
          ok, tone,
          reason: ok ? '' : (isFlat
            ? 'Nghe phẳng như Thanh 1 — cần rơi cao độ mạnh và dứt khoát (Thanh 4: 5→1).'
            : 'Chưa rơi giọng đủ mạnh cho Thanh 4 (5→1).')
        };
      }

      return { ok: true, tone, reason: '' };
    });
  }
};

// =========================================================================
// HÀM CHUẨN HÓA KẾT QUẢ STT (CHỮ SỐ -> CHỮ HÁN & TRA NGƯỢC PINYIN)
// =========================================================================
const CHINESE_DIGIT_MAP = {
  '0': '零', '1': '一', '2': '二', '3': '三', '4': '四',
  '5': '五', '6': '六', '7': '七', '8': '八', '9': '九', '10': '十'
};

function normalizeChineseDigits(str) {
  return String(str || '')
    .replace(/\b10\b/g, '十')
    .replace(/[0-9]/g, d => CHINESE_DIGIT_MAP[d] || d);
}

function hanziStringToPinyinOptions(str) {
  if (typeof ensureReverseHanziMap === 'function') ensureReverseHanziMap();
  const clean = normalizeChineseDigits(str).replace(/[^\u4e00-\u9fa5]/g, '');
  const chars = Array.from(clean);
  let proArr = null;
  if (clean && window.pinyinPro && typeof window.pinyinPro.pinyin === 'function') {
    try {
      proArr = window.pinyinPro.pinyin(clean, { type: 'array', toneType: 'none', v: true });
    } catch (e) { proArr = null; }
  }
  return chars.map((ch, idx) => {
    const pys = [...(HANZI_TO_PINYIN[ch] || [])];
    if (proArr && proArr[idx]) {
      const p = stripToneMarks(proArr[idx]);
      if (p && !pys.includes(p)) pys.unshift(p);
    }
    return { ch, pys };
  });
}

function getMarkedPinyinForHanzi(ch, fallbackBase = '') {
  if (window.pinyinPro && typeof window.pinyinPro.pinyin === 'function' && /[\u4e00-\u9fa5]/.test(ch)) {
    try {
      const py = window.pinyinPro.pinyin(ch);
      if (py && py !== ch) return py;
    } catch (e) {}
  }
  if (typeof COMMON_HANZI_PINYIN !== 'undefined' && COMMON_HANZI_PINYIN[ch]) {
    return COMMON_HANZI_PINYIN[ch];
  }
  if (typeof lookupHanziPinyin === 'function') {
    const found = lookupHanziPinyin(ch);
    if (found && found !== ch) return found;
  }
  return fallbackBase || ch;
}

// =========================================================================
// PHÂN TÍCH TÁCH THANH MẪU - VẬN MẪU & CHẨN ĐOÁN LỖI KHẨU HÌNH
// =========================================================================
const CONFUSABLE_INIT_GROUPS = [
  ['b', 'p'], ['d', 't'], ['g', 'k', 'h'], ['j', 'q', 'x'],
  ['z', 'c', 's', 'zh', 'ch', 'sh', 'r'], ['n', 'l']
];
const CONFUSABLE_FIN_GROUPS = [
  ['an', 'ang'], ['en', 'eng'], ['in', 'ing'], ['ian', 'iang', 'an'],
  ['uan', 'uang', 'üan'], ['u', 'ü'], ['uo', 'o'], ['e', 'o', 'ie']
];
const ASPIRATION_PAIRS = [['b', 'p'], ['d', 't'], ['g', 'k'], ['j', 'q'], ['z', 'c'], ['zh', 'ch']];
const RETROFLEX_PAIRS = [['z', 'zh'], ['c', 'ch'], ['s', 'sh']];

function inSameGroup(a, b, groups) {
  return groups.some(g => g.includes(a) && g.includes(b));
}

function splitPinyinParts(syl) {
  const s = stripToneMarks(syl);
  if (!s) return { init: 'Ø', fin: '' };
  let init = 'Ø';
  let fin = s;
  const twoChar = s.slice(0, 2);
  if (['zh', 'ch', 'sh'].includes(twoChar)) {
    init = twoChar;
    fin = s.slice(2);
  } else if (/^[bpmfdtnlgkhjqxrzcsyw]/.test(s)) {
    init = s[0];
    fin = s.slice(1);
  }

  // Chuẩn hóa v -> ü và khôi phục ü sau j/q/x/y để tra bảng khẩu hình chính xác
  fin = fin.replace(/v/g, 'ü');
  if (['j', 'q', 'x', 'y'].includes(init) && fin.startsWith('u')) {
    fin = 'ü' + fin.slice(1);
  }
  return { init, fin };
}

/**
 * Tính điểm chi tiết 3 trục (Thanh mẫu, Vận mẫu, Thanh điệu) khi chưa khớp hoàn toàn
 */
function scorePhoneticMismatch(targetBase, heardBase) {
  if (!heardBase) return { initScore: 25, finScore: 25, total: 25 };
  const t = splitPinyinParts(targetBase);
  const h = splitPinyinParts(heardBase);

  let initScore = 25;
  if (t.init === h.init) initScore = 100;
  else if (inSameGroup(t.init, h.init, CONFUSABLE_INIT_GROUPS)) initScore = 58;

  let finScore = 25;
  if (t.fin === h.fin) finScore = 100;
  else if (inSameGroup(t.fin, h.fin, CONFUSABLE_FIN_GROUPS)) finScore = 60;
  else if (t.fin && h.fin && (t.fin.includes(h.fin) || h.fin.includes(t.fin))) finScore = 45;

  const total = Math.min(78, Math.max(25, Math.round(initScore * 0.45 + finScore * 0.45)));
  return { initScore, finScore, total };
}

/**
 * Đánh giá kết quả phát âm đơn âm tiết (chấm điểm 3 trục + gợi ý từ gần giống + hướng dẫn sửa)
 */
function evaluateSingleSyllable(alts, targetPinyin, targetHanzi, toneNum = null, pitchEval = null) {
  const targetBase = stripToneMarks(targetPinyin).replace(/^lve$/, 'lue').replace(/^nve$/, 'nue');
  const cleanTargetHz = (targetHanzi || '').replace(/[^\u4e00-\u9fa5]/g, '');
  const detectedTone = toneNum !== null ? toneNum : detectToneNumber(targetPinyin);
  const normalizedAlts = alts.map(a => normalizeChineseDigits(a)).filter(Boolean);

  // Cấp 1: Khớp chính xác chữ Hán mục tiêu
  for (const alt of normalizedAlts) {
    const cleanAlt = alt.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
    if (cleanTargetHz && cleanAlt.includes(cleanTargetHz)) {
      if (pitchEval && pitchEval.score < 60) {
        return {
          level: 3, score: Math.round(52 + pitchEval.score * 0.35),
          initScore: 100, finScore: 100, toneScore: pitchEval.score,
          toneNote: pitchEval.note,
          heard: alt, heardPy: targetBase.replace(/v/g, 'ü'),
          tips: [`<strong>Sai thanh điệu:</strong> ${pitchEval.note}`]
        };
      }
      const toneScore = pitchEval ? Math.max(85, pitchEval.score) : 100;
      const total = Math.round(100 * 0.7 + toneScore * 0.3);
      return {
        level: 1, score: total, initScore: 100, finScore: 100, toneScore,
        toneNote: pitchEval ? pitchEval.note : 'Chuẩn cả âm tiết và thanh điệu.',
        heard: alt, heardPy: targetBase.replace(/v/g, 'ü'), tips: []
      };
    }
  }

  // Cấp 2: Khớp âm tiết đồng âm (đúng cả thanh mẫu & vận mẫu)
  for (const alt of normalizedAlts) {
    const mapped = hanziStringToPinyinOptions(alt);
    for (const item of mapped) {
      if (item.pys.includes(targetBase)) {
        if (pitchEval && pitchEval.score < 60) {
          return {
            level: 3, score: Math.round(50 + pitchEval.score * 0.35),
            initScore: 100, finScore: 100, toneScore: pitchEval.score,
            toneNote: pitchEval.note,
            heard: alt, heardPy: targetBase.replace(/v/g, 'ü'),
            tips: [`<strong>Sai thanh điệu:</strong> ${pitchEval.note}`]
          };
        }
        const toneScore = pitchEval ? pitchEval.score : 85;
        const total = Math.round(100 * 0.65 + toneScore * 0.35);
        return {
          level: 2, score: total, initScore: 100, finScore: 100, toneScore,
          toneNote: pitchEval ? pitchEval.note : 'Đúng thanh mẫu & vận mẫu, chú ý giữ chuẩn cao độ thanh điệu.',
          heard: alt, heardPy: targetBase.replace(/v/g, 'ü'), tips: []
        };
      }
    }
    const strippedAlt = stripToneMarks(alt).replace(/^lve$/, 'lue').replace(/^nve$/, 'nue');
    if (strippedAlt === targetBase) {
      if (pitchEval && pitchEval.score < 60) {
        return {
          level: 3, score: Math.round(50 + pitchEval.score * 0.35),
          initScore: 100, finScore: 100, toneScore: pitchEval.score,
          toneNote: pitchEval.note,
          heard: alt, heardPy: targetBase.replace(/v/g, 'ü'),
          tips: [`<strong>Sai thanh điệu:</strong> ${pitchEval.note}`]
        };
      }
      const toneScore = pitchEval ? pitchEval.score : 85;
      const total = Math.round(100 * 0.65 + toneScore * 0.35);
      return {
        level: 2, score: total, initScore: 100, finScore: 100, toneScore,
        toneNote: pitchEval ? pitchEval.note : 'Đúng âm tiết, giữ ổn định cao độ thanh điệu.',
        heard: alt, heardPy: targetBase.replace(/v/g, 'ü'), tips: []
      };
    }
  }

  // Cấp 3: Chưa chuẩn -> chọn ứng viên gần nhất để chấm 3 trục & chẩn đoán
  let best = { score: 25, initScore: 25, finScore: 25, heard: normalizedAlts[0] || '', heardBase: '', heardDisplay: normalizedAlts[0] || '' };
  for (const alt of normalizedAlts) {
    const mapped = hanziStringToPinyinOptions(alt);
    if (mapped.length) {
      for (const item of mapped) {
        const candidates = item.pys.length ? item.pys : [''];
        for (const py of candidates) {
          const sc = scorePhoneticMismatch(targetBase, py);
          if (sc.total >= best.score) {
            best = {
              score: sc.total,
              initScore: sc.initScore,
              finScore: sc.finScore,
              heard: item.ch,
              heardBase: py,
              heardDisplay: getMarkedPinyinForHanzi(item.ch, py)
            };
          }
        }
      }
    } else {
      const py = stripToneMarks(alt);
      const sc = scorePhoneticMismatch(targetBase, py);
      if (sc.total >= best.score) {
        best = { score: sc.total, initScore: sc.initScore, finScore: sc.finScore, heard: alt, heardBase: py, heardDisplay: py || alt };
      }
    }
  }

  const toneScore = pitchEval ? pitchEval.score : 50;
  const weightedTotal = Math.min(78, Math.max(25, Math.round(best.initScore * 0.38 + best.finScore * 0.38 + toneScore * 0.24)));
  const tips = buildCorrectionTips(targetBase, best.heardBase, detectedTone);
  if (pitchEval && pitchEval.score < 70) {
    tips.push(`<strong>Thanh điệu:</strong> ${pitchEval.note}`);
  }
  return {
    level: 3,
    score: weightedTotal,
    initScore: best.initScore,
    finScore: best.finScore,
    toneScore,
    toneNote: pitchEval ? pitchEval.note : '',
    heard: best.heard,
    heardPy: best.heardDisplay.replace(/v/g, 'ü'),
    tips: tips.slice(0, 3)
  };
}

/**
 * Tạo thanh hiển thị 3 chỉ số chuyên sâu (Thanh mẫu • Vận mẫu • Thanh điệu)
 */
function renderThreeAxisBars(evalRes) {
  const bar = (label, val) => {
    const color = val >= 85 ? 'bg-jade-500 text-jade-800' : val >= 55 ? 'bg-amberTone-500 text-amber-900' : 'bg-coral-500 text-coral-800';
    const textCol = val >= 85 ? 'text-jade-700' : val >= 55 ? 'text-amber-800' : 'text-coral-700';
    return `
      <div class="rounded-xl bg-white border border-slate-200/80 px-2 py-1.5">
        <div class="flex items-center justify-between text-[10px] font-extrabold">
          <span class="text-slate-500">${label}</span>
          <span class="${textCol}">${val}%</span>
        </div>
        <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
          <div class="h-full rounded-full ${color.split(' ')[0]}" style="width:${val}%"></div>
        </div>
      </div>`;
  };
  return `<div class="grid grid-cols-3 gap-1.5">${bar('Thanh mẫu', evalRes.initScore)}${bar('Vận mẫu', evalRes.finScore)}${bar('Thanh điệu', evalRes.toneScore)}</div>`;
}

/**
 * Tạo gợi ý sửa lỗi khẩu hình cụ thể dựa trên sự khác biệt giữa âm mục tiêu và âm người dùng đọc
 */
function buildCorrectionTips(targetBase, heardBase, toneNum) {
  const t = splitPinyinParts(targetBase);
  const h = splitPinyinParts(heardBase);
  const tips = [];

  // 1. Chẩn đoán lỗi Thanh mẫu
  if (t.init !== h.init) {
    const isAspPair = ASPIRATION_PAIRS.some(p => p.includes(t.init) && p.includes(h.init));
    const isRetroPair = RETROFLEX_PAIRS.some(p => p.includes(t.init) && p.includes(h.init));

    if (isAspPair) {
      if (ASPIRATED_SET.has(t.init)) {
        tips.push(`<strong>Tăng luồng hơi (${t.init}):</strong> Bạn đang đọc nhẹ giống <strong>${h.init}</strong>. Hãy nén khí rồi bật gió thật mạnh (tờ giấy trước miệng phải bay rõ).`);
      } else {
        tips.push(`<strong>Giảm luồng hơi (${t.init}):</strong> Bạn đang bật gió mạnh giống <strong>${h.init}</strong>. Hãy mở khẩu hình nhẹ nhàng, không đẩy gió mạnh và không rung cổ họng.`);
      }
    } else if (isRetroPair) {
      if (['zh', 'ch', 'sh'].includes(t.init)) {
        tips.push(`<strong>Uốn cong đầu lưỡi (${t.init}):</strong> Bạn đang để lưỡi thẳng giống <strong>${h.init}</strong>. Hãy cuộn đầu lưỡi lên hướng về ngạc cứng.`);
      } else {
        tips.push(`<strong>Duỗi thẳng đầu lưỡi (${t.init}):</strong> Bạn đang uốn lưỡi giống <strong>${h.init}</strong>. Hãy đặt đầu lưỡi phẳng ngay sau răng cửa trên.`);
      }
    } else if (t.init === 'k' && h.init === 'h') {
      tips.push(`<strong>Chặn kín rồi bật (k):</strong> Bạn đang đẩy hơi xát giống <strong>h</strong>. Hãy nâng gốc lưỡi chạm kín ngạc mềm rồi bật gió dứt khoát.`);
    } else if (t.init === 'h' && h.init === 'k') {
      tips.push(`<strong>Đẩy hơi xát (h):</strong> Bạn đang bật nổ giống <strong>k</strong>. Hãy nâng gốc lưỡi gần ngạc mềm (chừa khe hẹp) rồi đẩy hơi ma sát đều.`);
    } else if ((t.init === 'n' && h.init === 'l') || (t.init === 'l' && h.init === 'n')) {
      tips.push(t.init === 'n'
        ? `<strong>Đẩy hơi qua mũi (n):</strong> Bạn đang thả hơi hai bên lưỡi giống <strong>l</strong>. Hãy giữ đầu lưỡi áp kín lợi trên để hơi rung qua khoang mũi.`
        : `<strong>Thoát hơi hai bên lưỡi (l):</strong> Bạn đang đẩy hơi lên mũi giống <strong>n</strong>. Hãy thả lỏng hai rìa lưỡi cho hơi thoát hai bên má.`);
    } else if ((t.init === 'b' || t.init === 'p') && h.init === 'm') {
      tips.push(`<strong>Chặn hơi miệng, không đẩy lên mũi (${t.init} ≠ m):</strong> Bạn đang phát âm giống âm mũi <strong>m</strong>. Hãy khép chặt hai môi, không rung mũi, sau đó ${t.init === 'p' ? 'bật luồng gió mạnh' : 'mở môi bật nhẹ không rung cổ họng'}.`);
    } else if (t.init === 'm' && (h.init === 'b' || h.init === 'p')) {
      tips.push(`<strong>Đẩy hơi rung qua mũi (m ≠ ${h.init}):</strong> Hãy khép nhẹ hai môi và để luồng hơi rung đều qua khoang mũi trước khi mở môi vào nguyên âm.`);
    } else if (['j', 'q', 'x'].includes(t.init) && ['z', 'c', 's', 'zh', 'ch', 'sh'].includes(h.init)) {
      tips.push(`<strong>Dùng mặt lưỡi (${t.init}):</strong> Hạ đầu lưỡi tì sau răng dưới, nâng mặt lưỡi ép ngạc cứng và kéo nhẹ hai khóe môi sang ngang.`);
    } else if (INITIAL_ARTICULATION[t.init]) {
      const prefix = h.init && h.init !== 'Ø' ? `Bạn đang đọc phụ âm đầu giống <strong>${h.init}</strong> thay vì <strong>${t.init}</strong>. ` : '';
      tips.push(`<strong>Khẩu hình "${t.init}" ${INITIAL_ARTICULATION[t.init].ipa}:</strong> ${prefix}${INITIAL_ARTICULATION[t.init].guide}`);
    }
  }

  // 2. Chẩn đoán lỗi Vận mẫu
  if (t.fin !== h.fin) {
    if (h.fin && t.fin + 'g' === h.fin) {
      tips.push(`<strong>Khép mũi trước (-n):</strong> Bạn đang mở vang sang <strong>-ng</strong>. Hãy kết thúc bằng cách nâng đầu lưỡi chạm lợi trên.`);
    } else if (t.fin && h.fin + 'g' === t.fin) {
      tips.push(`<strong>Mở mũi sau (-ng):</strong> Bạn đang khép đầu lưỡi giống <strong>-n</strong>. Hãy hạ đầu lưỡi, nâng gốc lưỡi chạm ngạc mềm để âm vang sâu.`);
    } else if (t.fin.includes('ü') && h.fin.includes('u')) {
      tips.push(`<strong>Chu tròn môi với lưỡi trước (ü):</strong> Đặt lưỡi cao phía trước như <strong>i</strong>, giữ yên lưỡi rồi chu tròn hai môi nhỏ lại.`);
    } else if (t.fin === 'u' && h.fin === 'ü') {
      tips.push(`<strong>Rút lưỡi lùi sau (u):</strong> Kéo gốc lưỡi lùi sâu về phía sau và chu tròn môi nhỏ.`);
    } else if (['ian', 'üan'].includes(t.fin) && h.fin.endsWith('an')) {
      tips.push(`<strong>Thu hẹp độ mở hàm (${t.fin}):</strong> Dùng nguyên âm mở nửa trước <strong>[ɛ]</strong>, không hạ hàm mở rộng sang [a].`);
    } else if (FINAL_ARTICULATION[t.fin]) {
      tips.push(`<strong>Vận mẫu "${t.fin}" ${FINAL_ARTICULATION[t.fin].ipa}:</strong> ${FINAL_ARTICULATION[t.fin].guide}`);
    }
  }

  // 3. Nếu chưa có mẹo nào, lấy trực tiếp hướng dẫn khẩu hình chuẩn + nhắc thanh điệu
  if (!tips.length) {
    if (INITIAL_ARTICULATION[t.init]) {
      tips.push(`<strong>Khẩu hình "${t.init}":</strong> ${INITIAL_ARTICULATION[t.init].guide}`);
    }
    if (FINAL_ARTICULATION[t.fin]) {
      tips.push(`<strong>Vận mẫu "${t.fin}":</strong> ${FINAL_ARTICULATION[t.fin].guide}`);
    }
  }

  const toneObj = TONES.find(x => x.id === toneNum);
  if (toneObj && tips.length < 2) {
    tips.push(`<strong>${toneObj.label} (${toneObj.pitch}):</strong> ${toneObj.desc}`);
  }

  return tips.slice(0, 2);
}

/**
 * Thông báo lỗi Micro thân thiện bằng tiếng Việt
 */
function getMicErrorMessage(errCode) {
  const isFileProto = typeof location !== 'undefined' && location.protocol === 'file:';
  switch (errCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return isFileProto
        ? 'Trình duyệt chặn Micro khi mở trực tiếp từ file trên máy (file://). Hãy mở qua HTTPS (GitHub Pages / localhost) hoặc dùng nút "Ghi âm (5s)".'
        : 'Bạn chưa cấp quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép Micro, hoặc dùng nút "Ghi âm (5s)".';
    case 'no-speech':
      return 'Không nghe thấy giọng nói nào. Hãy đưa miệng lại gần Micro, phát âm to rõ và kéo dài khoảng 0.5–1 giây.';
    case 'network':
      return 'Lỗi kết nối mạng tới dịch vụ nhận diện giọng nói. Hãy kiểm tra Internet hoặc dùng nút "Ghi âm (5s)".';
    case 'audio-capture':
      return 'Không tìm thấy Micro trên thiết bị của bạn. Hãy kiểm tra tai nghe/Micro đã cắm đúng chưa.';
    case 'aborted':
      return 'Phiên nghe đã bị ngắt trước khi hoàn tất. Hãy bấm "Phát âm" để thử lại.';
    default:
      return `Chưa nhận diện được giọng nói (${errCode || 'không rõ lỗi'}). Hãy thử lại hoặc dùng nút "+1".`;
  }
}

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '')
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function stopActiveSpeechRec() {
  clearTimeout(state.recTimeout);
  PitchAnalyzer.stop();
  if (state.recognition) {
    try { state.recognition.stop(); } catch (e) {}
  }
  state.isRecording = false;
}

/**
 * Bắt đầu phiên nhận diện giọng nói zh-CN cho Studio, So Sánh hoặc Mẫu câu
 */
function startSpeechCheck(context, custom = null) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let targetPinyin = '', targetHanzi = '', storageKey = '', micBtn = null, statusEl = null, toneNum = null;

  if (context === 'studio') {
    const base = VALID_COMBINATIONS[state.initial][state.final];
    targetPinyin = applyTone(base, state.tone);
    toneNum = state.tone;
    const toneRes = typeof getHanziForSyllableTone === 'function'
      ? getHanziForSyllableTone(base, state.tone)
      : { hanzi: '' };
    targetHanzi = toneRes.hanzi || PINYIN_HANZI_DICT[targetPinyin.toLowerCase()] || '';
    storageKey = targetPinyin;
    micBtn = document.getElementById('btn-studio-mic');
    statusEl = document.getElementById('studio-speech-status');
  } else if (context === 'compare' && custom) {
    targetPinyin = custom.syl;
    targetHanzi = custom.hz;
    storageKey = custom.syl;
    micBtn = document.getElementById(custom.btnId);
    statusEl = custom.fbId ? document.getElementById(custom.fbId) : null;
  } else if (context === 'phrase' && custom) {
    targetPinyin = custom.py;
    targetHanzi = custom.hz;
    storageKey = custom.id;
    micBtn = document.getElementById(custom.btnId);
    statusEl = custom.fbId ? document.getElementById(custom.fbId) : null;
  }

  if (!SpeechRec) {
    showToast('Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Hãy dùng nút "Ghi âm (5s)" hoặc mở bằng Chrome/Edge!', 'coral');
    if (statusEl) {
      statusEl.classList.remove('hidden');
      statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-amberTone-600 shrink-0">info</span> <span>Trình duyệt chưa hỗ trợ chấm điểm tự động. Hãy mở trên <strong>Chrome / Edge</strong> hoặc dùng nút <strong>Ghi âm (5s)</strong> để tự đối chiếu với giọng mẫu!</span>`;
    }
    return;
  }

  if (state.isRecording) {
    stopActiveSpeechRec();
    return;
  }

  AudioEngine.stopAll();
  const rec = new SpeechRec();
  state.recognition = rec;
  rec.lang = 'zh-CN';
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = false;

  let gotFinal = false;
  let hadError = false;
  let heardSound = false;
  let started = false;
  let lastInterimAlts = [];
  let startWatchdog = null;

  // Hiển thị trạng thái ngay khi bấm nút để người dùng biết Micro đang được kích hoạt
  if (statusEl) {
    statusEl.classList.remove('hidden');
    statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 animate-spin shrink-0">sync</span> <span>Đang mở Micro để nghe âm <strong>${targetPinyin}</strong>...</span>`;
  }

  function getFreshStatusEl() {
    if (context === 'studio') return document.getElementById('studio-speech-status');
    if ((context === 'compare' || context === 'phrase') && custom && custom.fbId) {
      return document.getElementById(custom.fbId);
    }
    return statusEl;
  }

  function showNoRecognitionFeedback() {
    const el = getFreshStatusEl();
    const msg = heardSound
      ? `Có nghe thấy âm thanh nhưng hệ thống chưa nhận diện được âm tiếng Trung nào khớp với <strong>${targetPinyin}</strong>. Hãy đọc to, rõ khẩu hình và giữ âm dài khoảng 0.5–1 giây.`
      : `Không nghe thấy giọng nói nào từ Micro cho âm <strong>${targetPinyin}</strong>. Hãy kiểm tra Micro, đưa miệng lại gần hơn và bấm "Phát âm" để thử lại.`;
    showToast(heardSound
      ? `Chưa nhận diện được từ nào cho "${targetPinyin}". Hãy đọc to và rõ hơn!`
      : `Không nghe thấy âm thanh từ Micro. Hãy thử nói to hơn!`, 'coral');
    if (el) {
      el.classList.remove('hidden');
      el.innerHTML = `
        <div class="w-full space-y-1.5">
          <div class="flex items-center gap-1.5 font-black text-amber-900">
            <span class="material-symbols-rounded text-[18px] text-amberTone-600 shrink-0">hearing_disabled</span>
            <span>${heardSound ? 'Chưa nhận diện được từ nào' : 'Không thu được giọng nói'}</span>
          </div>
          <div class="text-slate-700 leading-relaxed">${msg}</div>
        </div>`;
    }
  }

  function processFinalAlternatives(alts) {
    if (!alts || !alts.length) return;
    gotFinal = true;
    clearTimeout(state.recTimeout);
    clearTimeout(startWatchdog);

    if (context === 'phrase') {
      const targetChars = targetHanzi.replace(/[^\u4e00-\u9fa5]/g, '');
      const heardNorm = normalizeChineseDigits(alts[0] || '');
      const heardChars = heardNorm.replace(/[^\u4e00-\u9fa5]/g, '');
      let matchCount = 0;
      for (const ch of targetChars) {
        if (heardChars.includes(ch)) matchCount++;
      }
      const ratio = targetChars.length ? matchCount / targetChars.length : 0;
      const pct = Math.round(ratio * 100);
      if (ratio >= 0.75) {
        incrementCorrectCount(storageKey, `${targetHanzi} • ${pct}đ`);
        refreshAllDynamicViews();
      } else {
        if (navigator.vibrate) navigator.vibrate([70, 40, 70]);
        showToast(`${pct}/100đ • Ghi nhận "${heardNorm}" — Hãy nghe mẫu và phát âm lại "${targetHanzi}"!`, 'coral');
      }
      const el = getFreshStatusEl();
      if (el) {
        el.classList.remove('hidden');
        el.innerHTML = ratio >= 0.75
          ? `<div class="text-jade-800 font-bold">✅ <strong>Chuẩn xác (${pct}/100đ)!</strong> Ghi nhận: <strong class="font-chinese">"${heardNorm}"</strong></div>`
          : `<div class="text-coral-800 font-bold">❌ <strong>Chưa khớp (${pct}/100đ):</strong> Mục tiêu <strong class="font-chinese">${targetHanzi}</strong> • Ghi nhận gần giống: <strong class="font-chinese">"${heardNorm}"</strong>. Hãy bấm loa nghe lại rồi thử lại nhé!</div>`;
      }
      return;
    }

    const pitchEval = context === 'studio' ? PitchAnalyzer.evaluateContour() : null;
    const acousticNotes = context === 'studio' ? PitchAnalyzer.evaluateAcousticFeatures() : [];
    const acousticHtml = acousticNotes.length
      ? `<div class="rounded-xl bg-jade-50/80 border border-jade-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-800 space-y-0.5">${acousticNotes.map(n => `<div>${n}</div>`).join('')}</div>`
      : '';
    PitchAnalyzer.stop();
    const evalRes = evaluateSingleSyllable(alts, targetPinyin, targetHanzi, toneNum, pitchEval);
    if (evalRes.level === 1 || evalRes.level === 2) {
      incrementCorrectCount(storageKey, `${targetPinyin} • ${evalRes.score}đ`);
      refreshAllDynamicViews();
    }

    const el = getFreshStatusEl();

    if (evalRes.level === 1) {
      if (el) {
        el.classList.remove('hidden');
        el.innerHTML = `
          <div class="w-full space-y-2">
            <div class="flex items-center justify-between gap-1.5 text-jade-800">
              <span class="inline-flex items-center gap-1">
                <span class="material-symbols-rounded text-[19px] text-jade-600 shrink-0">verified</span>
                <strong>Xuất sắc! (+1)</strong>
              </span>
              <span class="px-2.5 py-0.5 rounded-full bg-jade-600 text-white text-[11px] font-black">${evalRes.score}/100</span>
            </div>
            ${renderThreeAxisBars(evalRes)}
            ${acousticHtml}
            <div class="text-slate-600">Mục tiêu: <strong class="text-jade-800">${targetPinyin}</strong> • Ghi nhận chuẩn: <strong class="font-chinese text-slate-900">${evalRes.heardPy} (${evalRes.heard})</strong></div>
          </div>`;
      }
    } else if (evalRes.level === 2) {
      if (el) {
        el.classList.remove('hidden');
        el.innerHTML = `
          <div class="w-full space-y-2">
            <div class="flex items-center justify-between gap-1.5 text-jade-800">
              <span class="inline-flex items-center gap-1">
                <span class="material-symbols-rounded text-[19px] text-jade-600 shrink-0">check_circle</span>
                <strong>Chuẩn âm tiết! (+1)</strong>
              </span>
              <span class="px-2.5 py-0.5 rounded-full bg-jade-100 text-jade-900 text-[11px] font-black">${evalRes.score}/100</span>
            </div>
            ${renderThreeAxisBars(evalRes)}
            ${acousticHtml}
            <div class="text-slate-600">Ghi nhận đồng âm: <strong class="font-chinese text-slate-900">"${evalRes.heard}"</strong> • ${evalRes.toneNote}</div>
          </div>`;
      }
    } else {
      if (navigator.vibrate) navigator.vibrate([70, 40, 70]);
      const scoreColor = evalRes.score >= 55 ? 'bg-amberTone-100 text-amber-950' : 'bg-coral-100 text-coral-800';
      const isToneOnlyError = evalRes.initScore === 100 && evalRes.finScore === 100;
      showToast(isToneOnlyError
        ? `${evalRes.score}/100đ • Đúng âm tiết nhưng sai thanh điệu "${targetPinyin}"!`
        : `${evalRes.score}/100đ • Ghi nhận "${evalRes.heardPy}" (${evalRes.heard}) thay vì "${targetPinyin}"`, 'coral');
      if (el) {
        el.classList.remove('hidden');
        const tipsHtml = evalRes.tips.map(t => `<li class="leading-relaxed">${t}</li>`).join('');
        el.innerHTML = `
          <div class="w-full space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <span class="inline-flex items-center gap-1 font-black text-coral-700">
                <span class="material-symbols-rounded text-[18px]">error</span>
                ${isToneOnlyError ? 'Đúng âm tiết, sai thanh điệu' : 'Chưa chuẩn'}
              </span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black ${scoreColor}">Điểm: ${evalRes.score}/100</span>
            </div>
            ${renderThreeAxisBars(evalRes)}
            <div class="rounded-xl bg-white border border-coral-200/80 px-2.5 py-2 text-slate-700 leading-relaxed">
              Mục tiêu: <strong class="text-jade-800">${targetPinyin}</strong> ${targetHanzi ? `<span class="font-chinese text-slate-500">(${targetHanzi})</span>` : ''} → ${isToneOnlyError ? `Âm tiết khớp nhưng đường cao độ chưa đúng thanh điệu.` : `Ghi nhận gần giống: <strong class="text-coral-700">${evalRes.heardPy}</strong> <span class="font-chinese font-black text-slate-900">(${evalRes.heard})</span>`}
            </div>
            <div class="rounded-xl bg-blue-50/80 border border-blue-200/70 px-2.5 py-2 text-blue-950 space-y-1">
              <div class="font-black text-[11px] uppercase flex items-center gap-1 text-blue-800">
                <span class="material-symbols-rounded text-[15px]">tips_and_updates</span>
                Hướng dẫn sửa cho đúng:
              </div>
              <ul class="list-disc pl-4 space-y-1 text-[11px] font-semibold">${tipsHtml}</ul>
            </div>
            ${context === 'studio' ? `
              <div class="flex items-center gap-1.5 pt-0.5">
                <button onclick="playCurrentSyllable(true, this)" class="min-h-[34px] px-2.5 rounded-xl bg-jade-600 hover:bg-jade-700 text-white text-[11px] font-extrabold flex items-center gap-1 cursor-pointer">
                  <span class="material-symbols-rounded text-[15px]">slow_motion_video</span> Nghe chậm 0.7x
                </button>
                <button onclick="openArticulationSheet()" class="min-h-[34px] px-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer">
                  <span class="material-symbols-rounded text-[15px]">face</span> Xem khẩu hình
                </button>
              </div>
            ` : ''}
          </div>`;
      }
    }
  }

 rec.onstart = () => {
    started = true;
    clearTimeout(startWatchdog);
    state.isRecording = true;
    if (micBtn) micBtn.classList.add('mic-recording');
    if (context === 'studio') {
      document.getElementById('btn-studio-mic-label').textContent = 'Dừng';
      // Trên Mobile chỉ có 1 luồng Micro: tránh mở song song getUserMedia làm ngắt STT
      if (!isMobileDevice()) {
        PitchAnalyzer.start(toneNum, null, { showStudioCanvas: true, targetInitial: state.initial }).catch(() => {});
      }
    }
    const el = getFreshStatusEl();
    if (el) {
      el.classList.remove('hidden');
      el.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 animate-spin shrink-0">sync</span> <span>Đang nghe bạn phát âm <strong>${targetPinyin}</strong>... Hãy nói ngay bây giờ!</span>`;
    }
    clearTimeout(state.recTimeout);
    state.recTimeout = setTimeout(() => {
      if (state.isRecording) stopActiveSpeechRec();
    }, 6000);
  };

  rec.onsoundstart = () => { heardSound = true; };
  rec.onspeechstart = () => { heardSound = true; };

  rec.onnomatch = () => {
    if (!gotFinal && !hadError) {
      hadError = true;
      showNoRecognitionFeedback();
    }
  };

  rec.onresult = (ev) => {
    heardSound = true;
    const res = ev.results[ev.results.length - 1];
    const alts = Array.from(res).map(r => r.transcript.trim()).filter(Boolean);
    if (!alts.length) return;
    if (!res.isFinal) {
      lastInterimAlts = alts;
      const el = getFreshStatusEl();
      if (el) {
        el.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0">graphic_eq</span> <span>Đang nhận diện: <strong class="font-chinese">"${normalizeChineseDigits(alts[0])}"</strong>...</span>`;
      }
      return;
    }
    processFinalAlternatives(alts);
  };

  rec.onerror = (ev) => {
    hadError = true;
    clearTimeout(state.recTimeout);
    clearTimeout(startWatchdog);
    PitchAnalyzer.stop();
    const msg = getMicErrorMessage(ev.error);
    showToast(msg, 'coral');
    const el = getFreshStatusEl();
    if (el) {
      el.classList.remove('hidden');
      el.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0">mic_off</span> <span class="text-coral-800">${msg}</span>`;
    }
  };

  rec.onend = () => {
    clearTimeout(state.recTimeout);
    clearTimeout(startWatchdog);
    PitchAnalyzer.stop();
    state.isRecording = false;
    if (micBtn) micBtn.classList.remove('mic-recording');
    if (context === 'studio') document.getElementById('btn-studio-mic-label').textContent = 'Phát âm';
    if (!gotFinal && lastInterimAlts.length) {
      processFinalAlternatives(lastInterimAlts);
    } else if (!gotFinal && !hadError) {
      showNoRecognitionFeedback();
    }
  };

  // Watchdog 4s đề phòng trình duyệt treo không kích hoạt onstart
  startWatchdog = setTimeout(() => {
    if (!started && !hadError && !gotFinal) {
      hadError = true;
      stopActiveSpeechRec();
      const msg = 'Không thể khởi động Micro. Hãy kiểm tra quyền Micro trên trình duyệt hoặc dùng nút "Ghi âm (5s)".';
      showToast(msg, 'coral');
      const el = getFreshStatusEl();
      if (el) {
        el.classList.remove('hidden');
        el.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0">mic_off</span> <span class="text-coral-800">${msg}</span>`;
      }
    }
  }, 4000);

  try {
    rec.start();
  } catch (e) {
    clearTimeout(startWatchdog);
    hadError = true;
    stopActiveSpeechRec();
    const msg = 'Không thể bật Micro lúc này. Hãy thử bấm "Phát âm" lại sau 1 giây.';
    showToast(msg, 'coral');
    const el = getFreshStatusEl();
    if (el) {
      el.classList.remove('hidden');
      el.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0">mic_off</span> <span class="text-coral-800">${msg}</span>`;
    }
  }
}

// =========================================================================
// GHI ÂM, VẼ ĐƯỜNG CAO ĐỘ & SO SÁNH A↔B (MẪU ↔ GIỌNG BẠN)
// =========================================================================
const VoiceRecorder = {
  mediaRecorder: null,
  chunks: [],
  audioUrl: null,
  audioEl: new Audio(),
  timer: null,
  isRec: false
};

async function toggleVoiceRecorder() {
  const btn = document.getElementById('btn-rec-toggle');
  const label = document.getElementById('rec-label');
  const playBtn = document.getElementById('btn-rec-play');
  const cmpBtn = document.getElementById('btn-rec-compare');

  if (VoiceRecorder.isRec) {
    clearTimeout(VoiceRecorder.timer);
    if (VoiceRecorder.mediaRecorder && VoiceRecorder.mediaRecorder.state !== 'inactive') {
      VoiceRecorder.mediaRecorder.stop();
    }
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
    showToast('Trình duyệt không hỗ trợ ghi âm MediaRecorder.', 'coral');
    return;
  }

  AudioEngine.stopAll();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    PitchAnalyzer.start(state.tone, stream);

    VoiceRecorder.chunks = [];
    const mr = new MediaRecorder(stream);
    VoiceRecorder.mediaRecorder = mr;

    mr.ondataavailable = e => { if (e.data.size > 0) VoiceRecorder.chunks.push(e.data); };
    mr.onstop = () => {
      const pitchEval = PitchAnalyzer.evaluateContour();
      PitchAnalyzer.stop();
      stream.getTracks().forEach(t => t.stop());
      VoiceRecorder.isRec = false;
      btn.classList.remove('mic-recording');
      label.textContent = 'Ghi âm (5s)';
      if (VoiceRecorder.audioUrl) URL.revokeObjectURL(VoiceRecorder.audioUrl);
      const blob = new Blob(VoiceRecorder.chunks, { type: mr.mimeType || 'audio/webm' });
      VoiceRecorder.audioUrl = URL.createObjectURL(blob);
      VoiceRecorder.audioEl.src = VoiceRecorder.audioUrl;
      playBtn.disabled = false;
      if (cmpBtn) cmpBtn.disabled = false;
      if (pitchEval) {
        showToast(`Độ khớp đường cao độ: ${pitchEval.score}/100 • ${pitchEval.note}`, pitchEval.score >= 75 ? 'jade' : 'dark');
      } else {
        showToast('Đã ghi âm xong! Bấm "Mẫu ↔ Bạn" để so sánh trực tiếp.', 'jade');
      }
    };

    mr.start();
    VoiceRecorder.isRec = true;
    btn.classList.add('mic-recording');
    label.textContent = 'Dừng ghi...';
    VoiceRecorder.timer = setTimeout(() => {
      if (VoiceRecorder.isRec && mr.state !== 'inactive') mr.stop();
    }, 5000);
  } catch (e) {
    showToast('Không thể truy cập Micro để ghi âm. Hãy kiểm tra quyền Micro.', 'coral');
  }
}

function playRecordedVoice() {
  if (!VoiceRecorder.audioUrl) return;
  AudioEngine.stopAll();
  VoiceRecorder.audioEl.currentTime = 0;
  VoiceRecorder.audioEl.play().catch(() => {});
}

function compareRecordedWithNative(btnEl = null) {
  if (!VoiceRecorder.audioUrl) return;
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const marked = applyTone(base, state.tone);
  AudioEngine.speak(marked, {
    slow: false,
    btnEl,
    onEnd: () => {
      setTimeout(() => {
        VoiceRecorder.audioEl.currentTime = 0;
        VoiceRecorder.audioEl.play().catch(() => {});
      }, 280);
    }
  });
}

/**
 * Bật/tắt Cảm biến DSP trực tiếp (100% Offline: YIN+DTW + VOT + Spectral Centroid)
 */
function finishDspLiveSensor(autoStopped = false) {
  const btn = document.getElementById('btn-dsp-live');
  const label = document.getElementById('dsp-live-label');
  const sumEl = document.getElementById('dsp-live-summary');

  const contour = PitchAnalyzer.evaluateContour();
  const feats = PitchAnalyzer.evaluateAcousticFeatures();
  PitchAnalyzer.stop();

  if (btn) btn.classList.remove('mic-recording');
  if (label) label.textContent = 'Cảm biến phát âm trực tiếp';

  if (sumEl) {
    const lines = [];
    if (contour) lines.push(`🎯 <strong>Thanh điệu (${contour.score}/100):</strong> ${contour.note}`);
    lines.push(...feats);
    sumEl.classList.remove('hidden');
    if (lines.length) {
      sumEl.className = 'rounded-xl bg-jade-50 border border-jade-200 px-2.5 py-2 text-[11px] font-bold text-slate-800 leading-relaxed space-y-0.5';
      sumEl.innerHTML = lines.map(l => `<div>${l}</div>`).join('');
      if (autoStopped && contour) {
        showToast(`Cảm biến tự dừng • Thanh điệu: ${contour.score}/100`, contour.score >= 75 ? 'jade' : 'dark');
      }
    } else {
      sumEl.className = 'rounded-xl bg-amberTone-50 border border-amberTone-400/70 px-2.5 py-2 text-[11px] font-bold text-amber-950 leading-relaxed';
      sumEl.innerHTML = 'Không thu đủ tín hiệu giọng nói. Hãy đưa miệng lại gần Micro và đọc kéo dài hơn một chút.';
      if (autoStopped) showToast('Cảm biến tự tắt do không nghe thấy giọng nói.', 'dark');
    }
  }
}

/**
 * Bật/tắt Cảm biến DSP trực tiếp (100% Offline: tự động tắt sau khi nói xong 0.95s hoặc tối đa 6.5s)
 */
async function toggleDspLiveSensor() {
  const btn = document.getElementById('btn-dsp-live');
  const label = document.getElementById('dsp-live-label');

  if (PitchAnalyzer.running && PitchAnalyzer.liveMode) {
    finishDspLiveSensor(false);
    return;
  }

  if (state.isRecording) stopActiveSpeechRec();
  AudioEngine.stopAll();
  const ok = await PitchAnalyzer.start(state.tone, null, {
    showStudioCanvas: true,
    targetInitial: state.initial,
    liveMode: true,
    onAutoStop: () => finishDspLiveSensor(true)
  });
  if (!ok) {
    showToast('Không thể mở Micro cho cảm biến DSP. Hãy kiểm tra quyền Micro!', 'coral');
    return;
  }
  if (btn) btn.classList.add('mic-recording');
  if (label) label.textContent = 'Đang đo... (Tự dừng khi bạn nói xong)';
  showToast('Hãy phát âm ngay — cảm biến sẽ tự động dừng và chấm điểm!', 'jade');
}