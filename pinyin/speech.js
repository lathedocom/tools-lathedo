// =========================================================================
// SPEECH.JS - NHẬN DIỆN GIỌNG NÓI, PHÂN TÍCH CAO ĐỘ F0 & CHẤM ĐIỂM 3 TRỤC
// =========================================================================

/**
 * Chuẩn hóa chữ số Ả Rập (0-10) do STT zh-CN trả về sang chữ Hán (vd: "8" -> "八")
 */
function normalizeChineseDigits(str) {
  const digitMap = {
    '0': '零', '1': '一', '2': '二', '3': '三', '4': '四',
    '5': '五', '6': '六', '7': '七', '8': '八', '9': '九'
  };
  return String(str || '')
    .replace(/10/g, '十')
    .replace(/[0-9]/g, d => digitMap[d] || d);
}

/**
 * Chuyển chuỗi chữ Hán nhận diện được sang danh sách các Pinyin có thể khớp
 */
function hanziStringToPinyinOptions(str) {
  if (typeof ensureReverseHanziMap === 'function') ensureReverseHanziMap();
  const normalized = normalizeChineseDigits(str);
  const clean = normalized.replace(/[^\u4e00-\u9fa5]/g, '');
  return Array.from(clean).map(ch => ({
    ch,
    pys: HANZI_TO_PINYIN[ch] || []
  }));
}

// Bảng tra cứu ngược Chữ Hán -> Pinyin có dấu thanh (vd: "妈" -> "mā") để hiển thị rõ từ ghi nhận được
let hanziToMarkedMap = null;
function getMarkedPinyinForHanzi(ch, fallbackPy = '') {
  if (!hanziToMarkedMap) {
    hanziToMarkedMap = {};
    if (typeof PINYIN_HANZI_DICT !== 'undefined') {
      for (const [py, hz] of Object.entries(PINYIN_HANZI_DICT)) {
        if (hz && !hanziToMarkedMap[hz] && py.length > 1) {
          hanziToMarkedMap[hz] = py;
        }
      }
    }
  }
  return hanziToMarkedMap[ch] || (fallbackPy ? fallbackPy.replace(/v/g, 'ü') : ch);
}

// =========================================================================
// BỘ PHÂN TÍCH CAO ĐỘ THANH ĐIỆU THỜI GIAN THỰC (WEB AUDIO API - F0)
// =========================================================================
const PitchAnalyzer = {
  ctx: null,
  analyser: null,
  source: null,
  stream: null,
  ownStream: false,
  buf: null,
  rafId: null,
  running: false,
  targetTone: 1,
  points: [], // Lưu chuỗi tần số F0 (Hz) hợp lệ trong phiên nói

  async start(toneNum = 1, externalStream = null) {
    this.stop();
    this.targetTone = toneNum;
    this.points = [];
    this.showVisualizer(true);
    this.drawFrame(0);

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (externalStream) {
        this.stream = externalStream;
        this.ownStream = false;
      } else if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true }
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
      this.buf = new Float32Array(this.analyser.fftSize);
      this.source = this.ctx.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);
      this.running = true;
      this.loop();
      return true;
    } catch (e) {
      // Trên một số trình duyệt di động, mic có thể bị khóa độc quyền bởi STT -> bỏ qua an toàn
      return false;
    }
  },

  stop() {
    this.running = false;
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
  },

  showVisualizer(visible) {
    const wrap = document.getElementById('pitch-visualizer-wrap');
    if (wrap) wrap.classList.toggle('hidden', !visible);
  },

  // Thuật toán Autocorrelation siêu nhẹ phát hiện tần số cơ bản F0 giọng nói (75Hz - 460Hz)
  detectPitch(buf, sampleRate) {
    const size = buf.length;
    let rms = 0;
    for (let i = 0; i < size; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / size);
    if (rms < 0.015) return { hz: -1, rms };

    const minLag = Math.floor(sampleRate / 460);
    const maxLag = Math.min(Math.floor(sampleRate / 75), Math.floor(size / 2));
    let bestLag = -1;
    let bestCorr = 0;

    for (let lag = minLag; lag <= maxLag; lag++) {
      let corr = 0;
      let normA = 0;
      let normB = 0;
      for (let i = 0; i < size - lag; i += 2) {
        const a = buf[i];
        const b = buf[i + lag];
        corr += a * b;
        normA += a * a;
        normB += b * b;
      }
      const denom = Math.sqrt(normA * normB);
      const val = denom > 0 ? corr / denom : 0;
      if (val > bestCorr) {
        bestCorr = val;
        bestLag = lag;
      }
    }

    if (bestCorr > 0.72 && bestLag > 0) {
      return { hz: sampleRate / bestLag, rms };
    }
    return { hz: -1, rms };
  },

  loop() {
    if (!this.running || !this.analyser) return;
    this.analyser.getFloatTimeDomainData(this.buf);
    const { hz, rms } = this.detectPitch(this.buf, this.ctx.sampleRate);

    if (hz > 75 && hz < 460) {
      // Lọc nhiễu đột biến so với điểm liền trước
      const prev = this.points[this.points.length - 1];
      if (!prev || Math.abs(hz - prev) / prev < 0.35) {
        this.points.push(hz);
        if (this.points.length > 90) this.points.shift();
      }
    }

    const volPct = Math.min(100, Math.round(rms * 420));
    const volBar = document.getElementById('pitch-vol-bar');
    if (volBar) volBar.style.width = `${volPct}%`;

    this.drawFrame(volPct);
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

    // 3. Vẽ đường cao độ thực tế của người dùng (màu đỏ san hô)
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
   * Chấm điểm đường cao độ thanh điệu (0-100) dựa trên hình dạng đường F0 thực tế
   */
  evaluateContour() {
    const pts = this.points;
    if (pts.length < 5) return null; // Chưa đủ dữ liệu F0

    const n = pts.length;
    const third = Math.max(1, Math.floor(n / 3));
    const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;

    const startHz = avg(pts.slice(0, third));
    const midHz = avg(pts.slice(third, n - third));
    const endHz = avg(pts.slice(n - third));
    const minHz = Math.min(...pts);
    const maxHz = Math.max(...pts);
    const semitones = (a, b) => 12 * Math.log2(Math.max(1, b) / Math.max(1, a));

    const totalDelta = semitones(startHz, endHz);
    const dipMid = semitones(startHz, midHz);
    const rangeSt = semitones(minHz, maxHz);

    if (this.targetTone === 1) {
      // Thanh 1 (55): Cao đều, ít dao động
      if (rangeSt <= 2.2) return { score: 96, note: 'Cao độ giữ rất phẳng và ổn định (55).' };
      if (rangeSt <= 3.8) return { score: 80, note: 'Khá đều, cố giữ cao độ phẳng hơn một chút.' };
      return { score: 52, note: 'Giọng bị dao động lên/xuống — Thanh 1 cần giữ cao và thẳng đều (55).' };
    }
    if (this.targetTone === 2) {
      // Thanh 2 (35): Đi lên rõ
      if (totalDelta >= 2.0) return { score: 96, note: 'Đường giọng đi lên rõ nét (35).' };
      if (totalDelta >= 0.7) return { score: 78, note: 'Có đi lên nhưng hơi nhẹ, hãy nâng đuôi cao dứt khoát hơn.' };
      return { score: 48, note: 'Giọng chưa đi lên — Thanh 2 cần kéo từ mức trung bình lên cao (35).' };
    }
    if (this.targetTone === 3) {
      // Thanh 3 (214): Hạ xuống thấp ở giữa hoặc thấp đều (nửa thanh 3)
      if (dipMid <= -1.2 || totalDelta <= -1.5) return { score: 95, note: 'Hạ trầm xuống đáy giọng tốt (214).' };
      if (dipMid <= -0.4) return { score: 78, note: 'Đã hạ giọng, hãy thả trầm sâu hơn một chút.' };
      return { score: 50, note: 'Giọng còn cao — Thanh 3 cần hạ trầm xuống đáy giọng (214).' };
    }
    if (this.targetTone === 4) {
      // Thanh 4 (51): Rơi mạnh từ cao xuống thấp
      if (totalDelta <= -2.2) return { score: 96, note: 'Rơi cao độ dứt khoát và rõ lực (51).' };
      if (totalDelta <= -0.8) return { score: 78, note: 'Có rơi giọng, hãy bắt đầu cao hơn và rơi nhanh hơn.' };
      return { score: 48, note: 'Giọng chưa rơi rõ — Thanh 4 cần bắt đầu ở đỉnh cao rồi rơi mạnh (51).' };
    }
    // Thanh nhẹ
    return { score: n <= 22 ? 92 : 74, note: n <= 22 ? 'Ngắn gọn, nhẹ nhàng.' : 'Hơi dài — Thanh nhẹ nên đọc thật ngắn và lướt.' };
  }
};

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

    const evalRes = evaluateSingleSyllable(alts, targetPinyin, targetHanzi, toneNum, null);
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
            <div class="text-slate-600">Ghi nhận đồng âm: <strong class="font-chinese text-slate-900">"${evalRes.heard}"</strong> • ${evalRes.toneNote}</div>
          </div>`;
      }
    } else {
      if (navigator.vibrate) navigator.vibrate([70, 40, 70]);
      const scoreColor = evalRes.score >= 55 ? 'bg-amberTone-100 text-amber-950' : 'bg-coral-100 text-coral-800';
      showToast(`${evalRes.score}/100đ • Ghi nhận "${evalRes.heardPy}" (${evalRes.heard}) thay vì "${targetPinyin}"`, 'coral');
      if (el) {
        el.classList.remove('hidden');
        const tipsHtml = evalRes.tips.map(t => `<li class="leading-relaxed">${t}</li>`).join('');
        el.innerHTML = `
          <div class="w-full space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <span class="inline-flex items-center gap-1 font-black text-coral-700">
                <span class="material-symbols-rounded text-[18px]">error</span>
                Chưa chuẩn
              </span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black ${scoreColor}">Điểm: ${evalRes.score}/100</span>
            </div>
            ${renderThreeAxisBars(evalRes)}
            <div class="rounded-xl bg-white border border-coral-200/80 px-2.5 py-2 text-slate-700 leading-relaxed">
              Mục tiêu: <strong class="text-jade-800">${targetPinyin}</strong> ${targetHanzi ? `<span class="font-chinese text-slate-500">(${targetHanzi})</span>` : ''} → Ghi nhận gần giống: <strong class="text-coral-700">${evalRes.heardPy}</strong> <span class="font-chinese font-black text-slate-900">(${evalRes.heard})</span>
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