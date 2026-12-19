// ==========================================
// 5. TRẠNG THÁI ỨNG DỤNG & THỐNG KÊ ĐÚNG/TỔNG
// ==========================================
let currentChapIdx = 0;
let currentSoundIdx = 0;
let currentSampleCatIdx = 0;
let currentDrillCat = 'all';
let selectedPracticeTarget = { text: '', ipa: '' };

let soundStats = JSON.parse(localStorage.getItem('ipa_sound_stats_v5') || '{}');
let globalStats = JSON.parse(localStorage.getItem('ipa_global_stats_v5') || '{"correct":0,"attempts":0}');

let micMode = localStorage.getItem('ipa_mic_mode_v14') || 'stt'; // 'stt' | 'pitch'
let lastUserAudioUrl = null;
let activePitchOnlyStopFn = null;
let activePitchOnlyCancelFn = null;

function updateMicModeUI() {
  document.querySelectorAll('[data-mic-mode]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.micMode === micMode);
  });
}

function setMicMode(mode, showNotice = true) {
  if (activeRecognition || activePitchOnlyCancelFn || pitchTracker.stream) {
    forceShutdownRecording();
  }
  micMode = (mode === 'pitch') ? 'pitch' : 'stt';
  localStorage.setItem('ipa_mic_mode_v14', micMode);
  updateMicModeUI();
  if (showNotice) {
    const banner = getOrCreateRecBanner();
    const isPitch = (micMode === 'pitch');
    banner.className = `rec-toast-banner visible ${isPitch ? 'state-proc' : 'state-speaking'}`;
    banner.innerHTML = `
      <div class="rec-toast-dot"></div>
      <div class="rec-toast-body">
        <div class="rec-toast-title"><span class="msr msr-sm">${isPitch ? 'equalizer' : 'mic'}</span> ${isPitch ? 'Chế độ: Đo cao độ & Nghe lại giọng' : 'Chế độ: Chấm từng từ (STT)'}</div>
        <div class="rec-toast-sub">${isPitch ? 'Hoạt động mượt trên điện thoại: vẽ đường Pitch F0, chấm trọng âm & nghe lại giọng' : 'Nhận diện từng từ bằng Google Speech-to-Text và chỉ lỗi phát âm'}</div>
      </div>
    `;
    setTimeout(() => {
      if (!activeRecognition && !activePitchOnlyCancelFn) hideRecStatus();
    }, 2600);
  }
}

function toggleMicMode() {
  setMicMode(micMode === 'pitch' ? 'stt' : 'pitch', true);
}

const SPEEDS = [0.95, 0.75, 0.6];
let speedIdx = 0;
let currentSpeed = SPEEDS[0];
let availableVoices = [];
let selectedVoice = null;

let currentQuiz = null;
let quizScore = 0;
let quizTotal = 0;
let quizAnswered = false;

// ==========================================
// 6. GIỌNG ĐỌC & TỐC ĐỘ
// ==========================================
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  const all = window.speechSynthesis.getVoices();
  const enVoices = all.filter(v => v.lang.toLowerCase().startsWith('en'));
  availableVoices = enVoices.length ? enVoices : all;

  if (!selectedVoice && availableVoices.length) {
    selectedVoice = availableVoices.find(v => v.lang === 'en-US' && (v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Aria') || v.name.includes('Natural')))
                 || availableVoices.find(v => v.lang === 'en-US')
                 || availableVoices[0];
  }

  const sel = document.getElementById('voiceSelect');
  if (sel) {
    sel.innerHTML = availableVoices.map((v, i) => `
      <option value="${i}" ${selectedVoice && v.name === selectedVoice.name ? 'selected' : ''}>
        ${v.name} (${v.lang})
      </option>
    `).join('');
  }
}

if ('speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function onVoiceChange() {
  const idx = parseInt(document.getElementById('voiceSelect').value, 10);
  if (availableVoices[idx]) selectedVoice = availableVoices[idx];
}

function cycleSpeed() {
  speedIdx = (speedIdx + 1) % SPEEDS.length;
  currentSpeed = SPEEDS[speedIdx];
  document.getElementById('speedLabel').textContent = currentSpeed.toFixed(2).replace(/0$/, '') + 'x';
}

let pairSpeakTimer = null;

function speakText(text, rate = currentSpeed) {
  if (!('speechSynthesis' in window)) {
    alert('Trình duyệt của bạn chưa hỗ trợ đọc giọng nói.');
    return;
  }
  if (pairSpeakTimer) { clearTimeout(pairSpeakTimer); pairSpeakTimer = null; }
  window.speechSynthesis.cancel();
  const cleanText = text.replace(/\/.*?\//g, '').replace(/[↗↘‿]/g, '').trim();
  const utter = new SpeechSynthesisUtterance(cleanText);
  utter.lang = 'en-US';
  if (selectedVoice) utter.voice = selectedVoice;
  utter.rate = rate;
  utter.pitch = 1.0;
  window.speechSynthesis.speak(utter);
}

function speakPair(w1, w2, rate = currentSpeed) {
  if (!('speechSynthesis' in window)) {
    alert('Trình duyệt của bạn chưa hỗ trợ đọc giọng nói.');
    return;
  }
  if (pairSpeakTimer) { clearTimeout(pairSpeakTimer); pairSpeakTimer = null; }
  window.speechSynthesis.cancel();

  const clean1 = w1.replace(/\/.*?\//g, '').replace(/[↗↘‿]/g, '').trim();
  const clean2 = w2.replace(/\/.*?\//g, '').replace(/[↗↘‿]/g, '').trim();

  const u1 = new SpeechSynthesisUtterance(clean1);
  u1.lang = 'en-US';
  if (selectedVoice) u1.voice = selectedVoice;
  u1.rate = rate;
  u1.pitch = 1.0;

  u1.onend = () => {
    pairSpeakTimer = setTimeout(() => {
      const u2 = new SpeechSynthesisUtterance(clean2);
      u2.lang = 'en-US';
      if (selectedVoice) u2.voice = selectedVoice;
      u2.rate = rate;
      u2.pitch = 1.0;
      window.speechSynthesis.speak(u2);
      pairSpeakTimer = null;
    }, 380);
  };

  window.speechSynthesis.speak(u1);
}

// ==========================================
// 7. GHI NHẬN TỶ LỆ ĐÚNG / TỔNG SỐ LẦN PHÁT ÂM
// ==========================================
function updateHeaderStats() {
  document.getElementById('totalRatioLabel').textContent = `${globalStats.correct}/${globalStats.attempts}`;
}

function recordPronunciationAttempt(soundSym, isCorrect) {
  globalStats.attempts += 1;
  if (isCorrect) globalStats.correct += 1;
  localStorage.setItem('ipa_global_stats_v5', JSON.stringify(globalStats));

  if (soundSym) {
    if (!soundStats[soundSym]) soundStats[soundSym] = { correct: 0, attempts: 0 };
    soundStats[soundSym].attempts += 1;
    if (isCorrect) soundStats[soundSym].correct += 1;
    localStorage.setItem('ipa_sound_stats_v5', JSON.stringify(soundStats));
  }
  updateHeaderStats();
}

// ==========================================
// 10. BỘ PHÂN TÍCH ÂM HỌC THỰC TẾ (PITCH F0, NGỮ ĐIỆU, TRỌNG ÂM)
// ==========================================
function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

let pitchTracker = {
  stream: null,
  audioCtx: null,
  analyser: null,
  timer: null,
  frames: [],
  energyFrames: [],
  micDeniedOrBlocked: false,
  sessionId: 0
};

function autoCorrelatePitch(buf, sampleRate) {
  const SIZE = buf.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.006) return { f0: -1, rms };

  let r1 = 0, r2 = SIZE - 1;
  const thres = 0.15;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < thres) { r1 = i; break; }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
  }

  const trimmed = buf.slice(r1, r2);
  const len = trimmed.length;
  if (len < 32) return { f0: -1, rms };

  const c = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    let sum = 0;
    for (let j = 0; j < len - i; j++) sum += trimmed[j] * trimmed[j + i];
    c[i] = sum;
  }

  let d = 0;
  while (d + 1 < len && c[d] > c[d + 1]) d++;
  let maxval = -1, maxpos = -1;
  for (let i = d; i < len; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  if (maxpos <= 0 || maxval < c[0] * 0.28) return { f0: -1, rms };

  const f0 = sampleRate / maxpos;
  if (f0 < 75 || f0 > 450) return { f0: -1, rms };
  return { f0, rms };
}

async function startPitchTracking(expectedRecSession, onSilenceAutoStop) {
  stopPitchTracking();
  const mySession = ++pitchTracker.sessionId;
  pitchTracker.frames = [];
  pitchTracker.energyFrames = [];
  pitchTracker.micDeniedOrBlocked = false;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    pitchTracker.micDeniedOrBlocked = true;
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true }
    });

    // CHỐNG RÒ RỈ MICRO: Nếu phiên ghi âm đã kết thúc trong lúc chờ getUserMedia -> tắt track ngay lập tức!
    if (mySession !== pitchTracker.sessionId || !activeRecognition || (expectedRecSession && expectedRecSession !== activeRecSession)) {
      stream.getTracks().forEach(tr => tr.stop());
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const src = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    src.connect(analyser);

    pitchTracker.stream = stream;
    pitchTracker.audioCtx = audioCtx;
    pitchTracker.analyser = analyser;

    const buf = new Float32Array(analyser.fftSize);
    const startTime = performance.now();
    recStartTimeMs = startTime;
    let voiceDetectedAt = 0;
    let lastVoiceAt = 0;
    let silenceTriggered = false;

    pitchTracker.timer = setInterval(() => {
      if (mySession !== pitchTracker.sessionId || !pitchTracker.analyser) {
        stopPitchTracking();
        return;
      }
      pitchTracker.analyser.getFloatTimeDomainData(buf);
      const { f0, rms } = autoCorrelatePitch(buf, audioCtx.sampleRate);
      const now = performance.now();
      const t = now - startTime;
      if (rms >= 0.006) {
        pitchTracker.energyFrames.push({ t, rms, f0 });
      }
      if (f0 > 0) {
        pitchTracker.frames.push({ t, f0, rms });
      }

      // Tự động phát hiện kết thúc câu khi người dùng đã đọc xong và im lặng >= 1.5s
      if (rms >= 0.018 && f0 > 0) {
        if (!voiceDetectedAt) voiceDetectedAt = now;
        lastVoiceAt = now;
      } else if (voiceDetectedAt && !silenceTriggered && (now - voiceDetectedAt) >= 400 && (now - lastVoiceAt) >= 1500) {
        silenceTriggered = true;
        if (typeof onSilenceAutoStop === 'function') {
          onSilenceAutoStop();
        }
      }
    }, 20);
  } catch (e) {
    pitchTracker.micDeniedOrBlocked = true;
  }
}

function stopPitchTracking() {
  pitchTracker.sessionId += 1;
  if (pitchTracker.timer) {
    clearInterval(pitchTracker.timer);
    pitchTracker.timer = null;
  }
  if (pitchTracker.stream) {
    pitchTracker.stream.getTracks().forEach(tr => tr.stop());
    pitchTracker.stream = null;
  }
  if (pitchTracker.audioCtx) {
    try { pitchTracker.audioCtx.close(); } catch (e) {}
    pitchTracker.audioCtx = null;
  }
  pitchTracker.analyser = null;
  return pitchTracker.frames.slice();
}

function getExpectedIntonation(sentence) {
  const raw = sentence.trim();
  const words = raw.toLowerCase().replace(/[^a-z'\s]/g, '').split(/\s+/).filter(Boolean);
  const first = words[0] || '';
  const hasQ = raw.includes('?');
  const hasOrChoice = hasQ && words.includes('or');

  if (hasOrChoice) {
    return {
      dir: 'fall',
      arrow: '↗ / ↘',
      label: 'Lên trước "or" (↗), Hạ thấp cuối câu (↘)',
      actionIfWrong: 'Nâng cao giọng ở lựa chọn trước "or", sau đó <strong>HẠ THẤP giọng (↘)</strong> ở từ cuối.'
    };
  }
  if (hasQ && typeof YES_NO_STARTERS !== 'undefined' && YES_NO_STARTERS.has(first)) {
    return {
      dir: 'rise',
      arrow: '↗',
      label: 'Lên giọng cuối câu (↗)',
      actionIfWrong: 'Đây là câu hỏi Yes/No — bạn cần <strong>NÂNG CAO giọng (↗)</strong> ở từ cuối câu.'
    };
  }
  if (hasQ && typeof WH_STARTERS !== 'undefined' && WH_STARTERS.has(first)) {
    return {
      dir: 'fall',
      arrow: '↘',
      label: 'Hạ thấp giọng cuối câu (↘)',
      actionIfWrong: 'Câu hỏi WH- cần <strong>HẠ THẤP giọng (↘)</strong> tự nhiên ở từ cuối, tránh lên giọng.'
    };
  }
  if (hasQ) {
    return {
      dir: 'rise',
      arrow: '↗',
      label: 'Lên giọng xác nhận (↗)',
      actionIfWrong: 'Câu hỏi xác nhận này cần <strong>NÂNG CAO giọng (↗)</strong> ở cuối câu.'
    };
  }
  return {
    dir: 'fall',
    arrow: '↘',
    label: 'Hạ thấp giọng cuối câu (↘)',
    actionIfWrong: 'Câu trần thuật cần <strong>HẠ THẤP giọng (↘)</strong> ở từ mang nội dung cuối cùng.'
  };
}

// Cắt bỏ khoảng lặng / tiếng ồn nền đầu và cuối để giữ đúng đoạn phát âm thực tế
function trimActiveSpeechFrames(rawFrames) {
  if (!rawFrames || rawFrames.length < 5) return rawFrames || [];
  const rmsSorted = rawFrames.map(f => f.rms).sort((a, b) => a - b);
  const noiseFloor = rmsSorted[Math.floor(rmsSorted.length * 0.2)] || 0;
  const maxRms = rmsSorted[rmsSorted.length - 1] || 0;
  const thresh = Math.max(noiseFloor * 1.85, maxRms * 0.24, 0.011);

  let firstIdx = -1, lastIdx = -1;
  for (let i = 0; i < rawFrames.length; i++) {
    if (rawFrames[i].rms >= thresh) {
      if (firstIdx === -1) firstIdx = i;
      lastIdx = i;
    }
  }
  if (firstIdx === -1 || lastIdx - firstIdx < 2) return rawFrames;

  const padStart = Math.max(0, firstIdx - 1);
  const padEnd = Math.min(rawFrames.length - 1, lastIdx + 1);
  const trimmed = rawFrames.slice(padStart, padEnd + 1);
  return trimmed.length >= 4 ? trimmed : rawFrames;
}

function analyzeProsodyAndBuildChart(rawFrames, targetSentence, stressGuide) {
  const expected = getExpectedIntonation(targetSentence);
  const rawWords = targetSentence.trim().split(/\s+/).filter(Boolean);
  const contentWords = rawWords.filter(w => {
    const c = w.toLowerCase().replace(/[^a-z']/g, '');
    return c && (typeof FUNCTION_WORDS === 'undefined' || !FUNCTION_WORDS.has(c));
  });

  // Cắt bỏ khoảng lặng nền đầu/cuối trước khi làm mượt & vẽ biểu đồ
  const activeFrames = trimActiveSpeechFrames(rawFrames);

  // Làm mượt median 3 điểm để loại bỏ gai nhiễu F0
  const smoothed = [];
  for (let i = 0; i < activeFrames.length; i++) {
    const slice = [
      activeFrames[Math.max(0, i - 1)].f0,
      activeFrames[i].f0,
      activeFrames[Math.min(activeFrames.length - 1, i + 1)].f0
    ].sort((a, b) => a - b);
    smoothed.push({ t: activeFrames[i].t, f0: slice[1], rms: activeFrames[i].rms });
  }

  if (smoothed.length < 4) {
    return `
      <div class="prosody-panel">
        <div class="prosody-header">
          <span class="prosody-title"><span class="msr msr-sm" style="color:var(--blue);">equalizer</span> Phân tích Ngữ điệu & Trọng âm</span>
          <span class="p-badge info">Mục tiêu: ${expected.arrow} ${expected.label}</span>
        </div>
        <ul class="prosody-tips">
          <li>${isMobileDevice()
            ? 'Trên điện thoại, trình duyệt ưu tiên Micro cho nhận diện từ nên không đo đồng thời biểu đồ cao độ.<br><button class="mode-switch-inline-btn" onclick="setMicMode(\'pitch\')"><span class="msr msr-xs">equalizer</span> Chuyển sang chế độ Đo cao độ & Nghe lại giọng</button>'
            : 'Đoạn thu quá ngắn để vẽ đường cao độ. Hãy đọc to, rõ và giữ hơi tự nhiên hơn.'}</li>
          ${contentWords.length ? `<li><strong>Trọng âm cần nâng cao giọng:</strong> Nhấn cao và kéo dài ở các từ nội dung: <strong>${contentWords.join(', ')}</strong>.</li>` : ''}
        </ul>
      </div>
    `;
  }

  const f0Vals = smoothed.map(f => f.f0);
  const minF0 = Math.min(...f0Vals);
  const maxF0 = Math.max(...f0Vals);
  const semitoneRange = 12 * Math.log2(maxF0 / Math.max(1, minF0));

  // So sánh đoạn thân với 28% đoạn cuối của đoạn phát âm thực tế
  const n = smoothed.length;
  const tailCount = Math.max(2, Math.floor(n * 0.28));
  const bodySlice = smoothed.slice(0, n - tailCount);
  const tailSlice = smoothed.slice(n - tailCount);

  const avgBody = bodySlice.reduce((s, x) => s + x.f0, 0) / Math.max(1, bodySlice.length);
  const avgTail = tailSlice.reduce((s, x) => s + x.f0, 0) / Math.max(1, tailSlice.length);
  const tailChangePct = ((avgTail - avgBody) / avgBody) * 100;

  let actualDir = 'flat';
  let actualLabel = 'Ngang / Đều (→)';
  if (tailChangePct >= 6.5) {
    actualDir = 'rise';
    actualLabel = `Lên giọng ↗ (+${Math.round(tailChangePct)}%)`;
  } else if (tailChangePct <= -6.5) {
    actualDir = 'fall';
    actualLabel = `Xuống giọng ↘ (${Math.round(tailChangePct)}%)`;
  }

  const intonationMatch = (expected.dir === actualDir);
  const tips = [];

  if (stressGuide && stressGuide.summaryHtml) {
    tips.push({ cls: stressGuide.ok ? 'ok-tip' : 'warn-tip', html: stressGuide.summaryHtml });
  } else {
    if (intonationMatch) {
      tips.push({
        cls: 'ok-tip',
        html: `<strong>Ngữ điệu cuối câu chuẩn:</strong> Bạn đã ${actualDir === 'rise' ? 'nâng cao giọng (↗)' : 'hạ thấp giọng (↘)'} đúng hướng mục tiêu.`
      });
    } else {
      let detail = expected.actionIfWrong;
      if (actualDir === 'rise' && expected.dir === 'fall') {
        detail = `Bạn đang <strong>lên giọng (+${Math.round(tailChangePct)}%)</strong> ở cuối câu. ${expected.actionIfWrong}`;
      } else if (actualDir === 'fall' && expected.dir === 'rise') {
        detail = `Bạn đang <strong>hạ giọng (${Math.round(tailChangePct)}%)</strong> ở cuối câu. ${expected.actionIfWrong}`;
      } else if (actualDir === 'flat') {
        detail = `Cuối câu của bạn đang <strong>đi ngang (→)</strong>, chưa rõ hướng. ${expected.actionIfWrong}`;
      }
      tips.push({ cls: 'warn-tip', html: `<strong>Điều chỉnh ngữ điệu:</strong> ${detail}` });
    }

    if (rawWords.length >= 3) {
      if (semitoneRange < 2.6) {
        tips.push({
          cls: 'warn-tip',
          html: `<strong>Trọng âm còn hơi đều (${semitoneRange.toFixed(1)} bán cung):</strong> Hãy <strong>nâng cao giọng</strong> rõ hơn ở các từ nội dung (<strong>${contentWords.slice(0, 5).join(', ')}</strong>) và hạ thấp, lướt nhanh các từ nối.`
        });
      } else {
        tips.push({
          cls: 'ok-tip',
          html: `<strong>Nhịp điệu & Trọng âm tốt (${semitoneRange.toFixed(1)} bán cung):</strong> Giọng đọc có độ lên xuống rõ giữa từ nhấn và từ lướt.`
        });
      }
    } else if (contentWords.length) {
      tips.push({
        cls: '',
        html: `<strong>Trọng âm:</strong> Kéo dài và nâng cao giọng ở âm tiết mang dấu nhấn (ˈ) của <strong>${contentWords[0]}</strong>.`
      });
    }
  }

  // Vẽ SVG Đường cao độ (Pitch Contour) trên đoạn phát âm đã cắt gọn
  const W = 320, H = 78, padX = 12, padY = 13;
  const spanF0 = Math.max(25, maxF0 - minF0);
  const tStart = smoothed[0].t;
  const tSpan = Math.max(1, smoothed[n - 1].t - tStart);

  const pts = smoothed.map((pt, idx) => {
    const ratioX = (tSpan > 10) ? ((pt.t - tStart) / tSpan) : (idx / Math.max(1, n - 1));
    const x = padX + ratioX * (W - padX * 2);
    const y = H - padY - ((pt.f0 - minF0) / spanF0) * (H - padY * 2);
    return { x, y, f0: pt.f0, rms: pt.rms };
  });

  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const strokeColor = (stressGuide ? stressGuide.ok : intonationMatch) ? '#10b981' : '#e14949';

  let peakPt = pts[0];
  pts.forEach(p => { if (p.f0 > peakPt.f0) peakPt = p; });
  const endPt = pts[pts.length - 1];

  const splitX = padX + 0.44 * (W - padX * 2);
  const zoneOverlay = stressGuide ? `
    <line x1="${splitX.toFixed(1)}" y1="${padY}" x2="${splitX.toFixed(1)}" y2="${H - padY}" stroke="#94a3b8" stroke-dasharray="3 3" stroke-width="1"/>
    <text x="${(padX + splitX) / 2}" y="${H - 2}" text-anchor="middle" fill="#64748b" font-size="8.5" font-weight="700">Đầu từ (Âm 1)</text>
    <text x="${(splitX + (W - padX)) / 2}" y="${H - 2}" text-anchor="middle" fill="#64748b" font-size="8.5" font-weight="700">Giữa / Cuối (Âm sau)</text>
  ` : `
    <text x="${padX}" y="${H - 2}" fill="#64748b" font-size="9" font-weight="700">Thấp (${Math.round(minF0)}Hz)</text>
  `;

  return `
    <div class="prosody-panel">
      <div class="prosody-header">
        <span class="prosody-title"><span class="msr msr-sm" style="color:var(--blue);">equalizer</span> Đường cao độ & Trọng âm bạn vừa đọc</span>
        <div class="prosody-badges">
          ${stressGuide
            ? `<span class="p-badge info">Đỉnh nhấn: ${stressGuide.zoneLabel} (${stressGuide.centerPct}%)</span>`
            : `<span class="p-badge info">Mục tiêu: ${expected.arrow}</span>`}
          <span class="p-badge ${(stressGuide ? stressGuide.ok : intonationMatch) ? 'ok' : 'fix'}">${stressGuide ? `Biên độ: ${semitoneRange.toFixed(1)} bán cung` : `Bạn đọc: ${actualLabel}`}</span>
        </div>
      </div>
      <div class="pitch-chart-wrap">
        <svg class="pitch-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          <line x1="${padX}" y1="${H / 2}" x2="${W - padX}" y2="${H / 2}" stroke="#cbd5e1" stroke-dasharray="4 4" stroke-width="1"/>
          <path d="${pathD}" fill="none" stroke="${strokeColor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="${peakPt.x.toFixed(1)}" cy="${peakPt.y.toFixed(1)}" r="4.2" fill="#f59e0b"/>
          <circle cx="${endPt.x.toFixed(1)}" cy="${endPt.y.toFixed(1)}" r="4" fill="${strokeColor}"/>
          <text x="${padX}" y="10" fill="#64748b" font-size="9" font-weight="700">Cao (${Math.round(maxF0)}Hz)</text>
          ${zoneOverlay}
          <text x="${W - padX}" y="10" text-anchor="end" fill="#f59e0b" font-size="9" font-weight="700">● Đỉnh nhấn trọng âm</text>
        </svg>
      </div>
      <ul class="prosody-tips">
        ${tips.map(t => `<li class="${t.cls}">${t.html}</li>`).join('')}
      </ul>
    </div>
  `;
}

// ==========================================
// 10B. CĂN CHỈNH TỪ & CHẨN ĐOÁN LỖI PHÁT ÂM CỤ THỂ
// ==========================================
function strLevenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function alignWords(targetList, spokenList) {
  const m = targetList.length, n = spokenList.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const bt = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0)); // 1:diag, 2:up(del), 3:left(ins)

  for (let i = 1; i <= m; i++) { dp[i][0] = i * 1.2; bt[i][0] = 2; }
  for (let j = 1; j <= n; j++) { dp[0][j] = j * 1.2; bt[0][j] = 3; }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const tw = targetList[i - 1];
      const sw = spokenList[j - 1];
      let subCost = 0;
      if (tw !== sw) {
        const dist = strLevenshtein(tw, sw);
        const maxLen = Math.max(tw.length, sw.length, 1);
        subCost = 0.6 + (dist / maxLen); // Ưu tiên ghép từ gần giống thay vì xóa+chèn
      }
      const cDiag = dp[i - 1][j - 1] + subCost;
      const cUp = dp[i - 1][j] + 1.2;
      const cLeft = dp[i][j - 1] + 1.2;
      if (cDiag <= cUp && cDiag <= cLeft) {
        dp[i][j] = cDiag; bt[i][j] = 1;
      } else if (cUp <= cLeft) {
        dp[i][j] = cUp; bt[i][j] = 2;
      } else {
        dp[i][j] = cLeft; bt[i][j] = 3;
      }
    }
  }

  const aligned = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && bt[i][j] === 1) {
      aligned.push({ target: targetList[i - 1], spoken: spokenList[j - 1], status: targetList[i - 1] === spokenList[j - 1] ? 'ok' : 'sub' });
      i--; j--;
    } else if (i > 0 && (j === 0 || bt[i][j] === 2)) {
      aligned.push({ target: targetList[i - 1], spoken: '', status: 'miss' });
      i--;
    } else {
      j--; // Bỏ qua từ thừa người dùng chêm vào
    }
  }
  return aligned.reverse();
}

function diagnosePronunciationError(targetWord, spokenWord) {
  const tIpa = typeof fallbackWordToIPA === 'function' ? fallbackWordToIPA(targetWord) : targetWord;
  const sIpa = spokenWord && typeof fallbackWordToIPA === 'function' ? fallbackWordToIPA(spokenWord) : '';

  if (!spokenWord) {
    return {
      tIpa, sIpa: '—',
      tip: 'Bạn đã bỏ sót từ này hoặc đọc quá nhỏ/nhanh khiến Micro không thu được.'
    };
  }

  // 1. Lỗi đuôi -s / -es
  if ((targetWord === spokenWord + 's' || targetWord === spokenWord + 'es') || (/[sz]$/.test(tIpa) && !/[sz]$/.test(sIpa))) {
    return { tIpa, sIpa, tip: 'Bạn bị <strong>nuốt âm đuôi -s / -es</strong> ở cuối từ. Hãy bật rõ âm gió /s/, /z/ hoặc /ɪz/.' };
  }
  // 2. Lỗi đuôi -ed
  if ((targetWord === spokenWord + 'ed' || targetWord === spokenWord + 'd') || (/[td]$/.test(tIpa) && !/[td]$/.test(sIpa))) {
    return { tIpa, sIpa, tip: 'Bạn chưa bật rõ <strong>âm đuôi -ed</strong> (/t/, /d/ hoặc /ɪd/) ở cuối từ.' };
  }
  // 3. Nhầm /iː/ vs /ɪ/
  if ((tIpa.includes('iː') && sIpa.includes('ɪ')) || (tIpa.includes('ɪ') && sIpa.includes('iː'))) {
    return { tIpa, sIpa, tip: 'Nhầm cặp nguyên âm căng <strong>/iː/</strong> và chùng <strong>/ɪ/</strong>. Kiểm tra lại độ kéo căng khóe miệng.' };
  }
  // 4. Nhầm /æ/ vs /ɛ/
  if ((tIpa.includes('æ') && sIpa.includes('ɛ')) || (tIpa.includes('ɛ') && sIpa.includes('æ'))) {
    return { tIpa, sIpa, tip: 'Nhầm cặp <strong>/æ/</strong> và <strong>/ɛ/</strong>. Âm /æ/ cần hạ thấp hàm dưới sâu hơn rõ rệt.' };
  }
  // 5. Nhầm /uː/ vs /ʊ/
  if ((tIpa.includes('uː') && sIpa.includes('ʊ')) || (tIpa.includes('ʊ') && sIpa.includes('uː'))) {
    return { tIpa, sIpa, tip: 'Nhầm <strong>/uː/</strong> (chu môi tròn căng) và <strong>/ʊ/</strong> (thả lỏng môi).' };
  }
  // 6. Nhầm /ɑː/ vs /ʌ/ hoặc /ɔː/
  if ((/[ɑɔ]ː/.test(tIpa) && sIpa.includes('ʌ')) || (tIpa.includes('ʌ') && /[ɑɔ]ː/.test(sIpa))) {
    return { tIpa, sIpa, tip: 'Nhầm độ mở hàm giữa <strong>/ɑː, ɔː/</strong> và âm ngắn trung tâm <strong>/ʌ/</strong>.' };
  }
  // 7. Nhầm âm TH (/θ, ð/)
  if ((/[θð]/.test(tIpa) && !/[θð]/.test(sIpa))) {
    return { tIpa, sIpa, tip: 'Chưa phát âm chuẩn <strong>TH (/θ, ð/)</strong> — hãy đưa nhẹ đầu lưỡi ra giữa hai hàm răng.' };
  }
  // 8. Nhầm /ʃ, tʃ, dʒ/ vs /s, z/
  if ((/[ʃʒ]/.test(tIpa) && !/[ʃʒ]/.test(sIpa))) {
    return { tIpa, sIpa, tip: 'Chưa chu tròn môi đủ cho âm gió nặng <strong>/ʃ, tʃ, dʒ/</strong> nên máy nghe nhầm sang âm khác.' };
  }
  // 9. Nhầm /ɹ/ vs /l/
  if ((tIpa.includes('ɹ') && sIpa.includes('l') && !tIpa.includes('l')) || (tIpa.includes('l') && sIpa.includes('ɹ') && !tIpa.includes('ɹ'))) {
    return { tIpa, sIpa, tip: 'Nhầm giữa <strong>American R (/ɹ/ cuộn lưỡi không chạm)</strong> và <strong>/l/ (đầu lưỡi chạm lợi trên)</strong>.' };
  }
  // 10. Nhầm /v/ vs /w/ hoặc /b/
  if ((tIpa.includes('v') && /[wb]/.test(sIpa)) || (tIpa.includes('w') && sIpa.includes('v'))) {
    return { tIpa, sIpa, tip: 'Nhầm cặp <strong>/v/</strong> (răng trên chạm môi dưới) và <strong>/w, b/</strong> (môi tròn/mím 2 môi).' };
  }
  // 11. Nhầm phụ âm cuối hữu thanh / vô thanh (độ dài nguyên âm)
  if (tIpa.slice(0, -1) === sIpa.slice(0, -1) && tIpa.length > 1) {
    return { tIpa, sIpa, tip: `Sai phụ âm cuối <strong>/${tIpa.slice(-1)}/</strong> (nghe thành <strong>/${sIpa.slice(-1)}/</strong>). Chú ý độ dài nguyên âm và cách bật âm cuối.` };
  }

  return {
    tIpa, sIpa,
    tip: `Âm đọc lệch sang <strong>"${spokenWord}"</strong> (/${sIpa}/). Hãy bấm nút loa nghe chậm từ <strong>"${targetWord}"</strong> (/${tIpa}/) để chỉnh lại khẩu hình.`
  };
}

// ==========================================
// 10C. KHỞI CHẠY KIỂM TRA PHÁT ÂM QUA MICRO
// ==========================================


// ==========================================
// 10C-0. THÔNG BÁO TRẠNG THÁI GHI ÂM & QUẢN LÝ TẮT MICRO AN TOÀN (TOÀN TRANG WEB)
// ==========================================
let recCueAudioCtx = null;
let activeRecognition = null;
let activeRecSession = 0;
let activeMicBtnId = null;
let activeMicOriginalHtml = '';
let activeRecMaxTimer = null;
let activeRecForceAbortTimer = null;

function clearRecTimers() {
  if (activeRecMaxTimer) { clearTimeout(activeRecMaxTimer); activeRecMaxTimer = null; }
  if (activeRecForceAbortTimer) { clearTimeout(activeRecForceAbortTimer); activeRecForceAbortTimer = null; }
}

function resetActiveMicButton() {
  if (activeMicBtnId) {
    const prevBtn = document.getElementById(activeMicBtnId);
    if (prevBtn) {
      prevBtn.classList.remove('recording');
      if (activeMicOriginalHtml) prevBtn.innerHTML = activeMicOriginalHtml;
    }
  }
  activeMicBtnId = null;
  activeMicOriginalHtml = '';
}

function playRecCueTone(type = 'start') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!recCueAudioCtx || recCueAudioCtx.state === 'closed') {
      recCueAudioCtx = new AudioCtx();
    }
    if (recCueAudioCtx.state === 'suspended') {
      recCueAudioCtx.resume();
    }
    const now = recCueAudioCtx.currentTime;
    const osc = recCueAudioCtx.createOscillator();
    const gain = recCueAudioCtx.createGain();
    osc.type = 'sine';
    if (type === 'start') {
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.065);
    } else {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.065);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.065, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(recCueAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  } catch (e) {}
}

function getOrCreateRecBanner() {
  let banner = document.getElementById('globalRecBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'globalRecBanner';
    banner.className = 'rec-toast-banner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'assertive');
    document.body.appendChild(banner);
  }
  return banner;
}

function hideRecStatus() {
  const banner = document.getElementById('globalRecBanner');
  if (banner) {
    banner.classList.remove('visible', 'state-prep', 'state-ready', 'state-speaking', 'state-proc');
  }
}

function forceShutdownRecording() {
  activeRecSession += 1;
  clearRecTimers();
  if (activePitchOnlyCancelFn) {
    const fn = activePitchOnlyCancelFn;
    activePitchOnlyCancelFn = null;
    activePitchOnlyStopFn = null;
    try { fn(); } catch (e) {}
  }
  stopPitchTracking();
  if (activeRecognition) {
    const rec = activeRecognition;
    activeRecognition = null;
    try { rec.abort(); } catch (e) {}
  }
  resetActiveMicButton();
  hideRecStatus();
}

function stopActiveRecording() {
  if (activePitchOnlyStopFn) {
    const fn = activePitchOnlyStopFn;
    activePitchOnlyStopFn = null;
    activePitchOnlyCancelFn = null;
    try { fn(); } catch (e) {}
    return;
  }
  clearRecTimers();
  stopPitchTracking();
  if (activeRecognition) {
    const rec = activeRecognition;
    try { rec.stop(); } catch (e) {
      try { rec.abort(); } catch (e2) {}
    }
    activeRecForceAbortTimer = setTimeout(() => {
      if (activeRecognition === rec) {
        forceShutdownRecording();
      }
    }, 1200);
  } else {
    hideRecStatus();
    resetActiveMicButton();
  }
}

function getMaxRecordingDurationMs(text) {
  const wc = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  if (wc <= 2) return 6000;
  if (wc <= 5) return 8500;
  if (wc <= 10) return 11000;
  return 14000;
}

function showRecStatus(stage, targetLabel, feedbackEl) {
  const banner = getOrCreateRecBanner();
  const safeTarget = String(targetLabel || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const shortTarget = safeTarget.length > 52 ? safeTarget.slice(0, 50) + '…' : safeTarget;

  let stateCls = 'state-prep';
  let iconName = 'hourglass_top';
  let titleText = 'Đang mở Micro...';
  let subText = 'Chờ tín hiệu sẵn sàng rồi hãy đọc';

  if (stage === 'ready') {
    stateCls = 'state-ready';
    iconName = 'mic';
    titleText = 'BẮT ĐẦU GHI ÂM — Hãy đọc ngay!';
    subText = shortTarget ? `Đang nghe: "${shortTarget}"` : 'Micro đã sẵn sàng, hãy đọc to và rõ';
  } else if (stage === 'speaking') {
    stateCls = 'state-speaking';
    iconName = 'graphic_eq';
    titleText = 'Đang thu giọng nói của bạn...';
    subText = shortTarget ? `Mục tiêu: "${shortTarget}"` : 'Tiếp tục đọc tự nhiên đến hết câu';
  } else if (stage === 'processing') {
    stateCls = 'state-proc';
    iconName = 'analytics';
    titleText = 'Đã thu xong — Đang phân tích...';
    subText = 'Đang chấm phát âm, ngữ điệu và trọng âm';
  }

  banner.className = `rec-toast-banner visible ${stateCls}`;
  banner.innerHTML = `
    <div class="rec-toast-dot"></div>
    <div class="rec-toast-body">
      <div class="rec-toast-title"><span class="msr msr-sm">${iconName}</span> ${titleText}</div>
      <div class="rec-toast-sub">${subText}</div>
    </div>
    ${stage !== 'processing' ? `<button class="rec-toast-stop" onclick="stopActiveRecording()" title="Dừng ghi âm"><span class="msr msr-xs">stop</span> Dừng</button>` : ''}
  `;

  if (feedbackEl) {
    feedbackEl.className = `feedback-box rec-live ${stateCls}`;
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.innerHTML = `
      <div class="rec-inline-row">
        <span class="rec-inline-dot"></span>
        <div>
          <div class="rec-inline-title">${titleText}</div>
          <div class="rec-inline-sub">${subText}</div>
        </div>
      </div>
    `;
  }
}

// Tự động ngắt micro nếu người dùng chuyển tab hoặc đóng trang
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (activeRecognition || activePitchOnlyCancelFn || pitchTracker.stream)) {
    forceShutdownRecording();
  }
});
window.addEventListener('beforeunload', () => {
  if (activeRecognition || activePitchOnlyCancelFn || pitchTracker.stream) {
    forceShutdownRecording();
  }
});

function setUnitCardExpanded(feedbackEl, expanded) {
  const card = feedbackEl ? feedbackEl.closest('.ex-unit-card') : null;
  if (!card) return;
  const grid = card.parentElement;
  if (grid && expanded) {
    grid.querySelectorAll('.ex-unit-card.has-feedback').forEach(c => {
      if (c !== card) {
        c.classList.remove('has-feedback');
        const oldFb = c.querySelector('.feedback-box');
        if (oldFb) oldFb.style.display = 'none';
      }
    });
  }
  card.classList.toggle('has-feedback', expanded);
}

function collectAllTranscripts(event) {
  const alts = [];
  if (!event || !event.results) return alts;
  // Ghép các kết quả liên tiếp (phòng trường hợp Chrome Android tách thành nhiều result)
  const combinedParts = [];
  for (let i = 0; i < event.results.length; i++) {
    const res = event.results[i];
    if (res && res[0] && res[0].transcript) {
      combinedParts.push(res[0].transcript.trim());
    }
  }
  const fullCombined = combinedParts.join(' ').trim();
  if (fullCombined) alts.push(fullCombined);

  const lastRes = event.results[event.results.length - 1];
  if (lastRes) {
    for (let a = 0; a < lastRes.length; a++) {
      const txt = (lastRes[a].transcript || '').trim();
      if (txt && !alts.includes(txt)) alts.push(txt);
    }
  }
  return alts;
}

function startSpeechCheck(targetSentence, btnId, feedbackId, soundSymForStats) {
  if (micMode === 'pitch') {
    startPitchOnlyCheck(targetSentence, btnId, feedbackId, null);
    return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const feedbackEl = document.getElementById(feedbackId);
  const micBtn = document.getElementById(btnId);

  if (!SpeechRecognition) {
    feedbackEl.className = 'feedback-box err';
    feedbackEl.style.display = 'block';
    feedbackEl.innerHTML = 'Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói. Hãy mở bằng <strong>Google Chrome</strong> hoặc <strong>Microsoft Edge</strong>.';
    return;
  }

  // Nếu bấm lại chính nút Micro đang ghi âm -> dừng ghi âm ngay
  if (activeRecognition && activeMicBtnId === btnId) {
    stopActiveRecording();
    return;
  }
  if (activeRecognition || activePitchOnlyCancelFn || pitchTracker.stream) {
    forceShutdownRecording();
  }

  const myRecSession = ++activeRecSession;
  const isMobile = isMobileDevice();
  const recognition = new SpeechRecognition();
  activeRecognition = recognition;
  recognition.lang = 'en-US';
  recognition.continuous = false;
  // Trên Android/iOS: interimResults=false & maxAlternatives=1 là cấu hình ổn định nhất của Android SpeechRecognizer
  recognition.interimResults = !isMobile;
  recognition.maxAlternatives = isMobile ? 1 : 3;

  if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    window.speechSynthesis.cancel();
  }
  if (pairSpeakTimer) { clearTimeout(pairSpeakTimer); pairSpeakTimer = null; }

  const originalHtml = micBtn.innerHTML;
  activeMicBtnId = btnId;
  activeMicOriginalHtml = originalHtml;

  let audioStarted = false;
  let speechDetected = false;
  let gotNoMatch = false;
  let hasResultOrError = false;
  let lastInterimAlts = null;

  micBtn.classList.add('recording');
  micBtn.innerHTML = micBtn.classList.contains('mini-icon-btn')
    ? '<span class="msr msr-sm">hourglass_top</span>'
    : '<span class="msr">hourglass_top</span> Đang mở Mic...';
  showRecStatus('prep', targetSentence, feedbackEl);

  const evaluateTranscripts = (altTranscripts) => {
    hasResultOrError = true;
    clearRecTimers();
    hideRecStatus();
    const capturedFrames = stopPitchTracking();
    const rawTargetWords = targetSentence.trim().split(/\s+/).filter(Boolean);
    const cleanTargetWords = rawTargetWords.map(w => w.toLowerCase().replace(/[^a-z']/g, '')).filter(Boolean);

    let bestSpoken = altTranscripts[0] || '';
    let bestScore = -1;
    let bestAligned = [];

    for (let a = 0; a < altTranscripts.length; a++) {
      const altText = altTranscripts[a];
      const altWords = altText.toLowerCase().replace(/[^a-z'\s]/g, '').split(/\s+/).filter(Boolean);
      const aligned = alignWords(cleanTargetWords, altWords);
      const okCount = aligned.filter(x => x.status === 'ok').length;
      const sc = Math.round((okCount / Math.max(1, cleanTargetWords.length)) * 100);
      if (sc > bestScore) {
        bestScore = sc;
        bestSpoken = altText;
        bestAligned = aligned;
      }
    }

    const isPass = bestScore >= 80;
    recordPronunciationAttempt(soundSymForStats, isPass);

    let alignIdx = 0;
    const wordBadges = rawTargetWords.map(origWord => {
      const norm = origWord.toLowerCase().replace(/[^a-z']/g, '');
      if (!norm) return `<span class="eval-word ok">${origWord}</span>`;
      const item = bestAligned[alignIdx++] || { status: 'miss' };
      const cls = item.status === 'ok' ? 'ok' : (item.status === 'sub' ? 'sub' : 'miss');
      return `<span class="eval-word ${cls}">${origWord}</span>`;
    }).join('');

    const errorItems = bestAligned.filter(x => x.status !== 'ok');
    let diagHtml = '';
    if (errorItems.length > 0) {
      diagHtml = `
        <div class="diag-panel">
          <div class="prosody-title" style="color:var(--brand);">
            <span class="msr msr-sm">error</span> Chi tiết lỗi phát âm cần chỉnh sửa (${errorItems.length} từ)
          </div>
          <div class="diag-list">
            ${errorItems.map(err => {
              const d = diagnosePronunciationError(err.target, err.spoken);
              return `
                <div class="diag-item">
                  <div>
                    <div class="diag-words">
                      Cần đọc: <span class="right-target">${err.target}</span> <span class="ipa-font" style="font-size:12.5px; color:var(--teal-text);">/${d.tIpa}/</span>
                      ${err.spoken ? ` → Nghe thành: <span class="wrong-heard">${err.spoken}</span> <span class="ipa-font" style="font-size:12px; color:var(--brand);">/${d.sIpa}/</span>` : ' → <span class="wrong-heard">(Bỏ sót)</span>'}
                    </div>
                    <div class="diag-reason">${d.tip}</div>
                  </div>
                  <button class="diag-play-btn" title="Nghe chậm từ ${err.target}" onclick="speakText('${err.target.replace(/'/g, "\\'")}', 0.65)">
                    <span class="msr msr-sm">volume_up</span>
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    const prosodyHtml = analyzeProsodyAndBuildChart(capturedFrames, targetSentence);
    const stNow = soundSymForStats ? soundStats[soundSymForStats] : null;
    const ratioNote = stNow ? ` (Tỷ lệ âm này: <strong>${stNow.correct}/${stNow.attempts}</strong>)` : '';

    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    if (isPass) {
      feedbackEl.className = 'feedback-box good';
      feedbackEl.innerHTML = `
        <div><strong>Chuẩn xác (${bestScore}%)!</strong> Máy nghe được: <em>"${bestSpoken}"</em>.${ratioNote}</div>
        <div class="word-eval-list">${wordBadges}</div>
        <div class="acoustic-report">${prosodyHtml}${diagHtml}</div>
      `;
    } else if (bestScore >= 50) {
      feedbackEl.className = 'feedback-box warn';
      feedbackEl.innerHTML = `
        <div><strong>Đạt ${bestScore}% — Cần chỉnh một vài âm!</strong> Máy nghe được: <em>"${bestSpoken}"</em>.${ratioNote}</div>
        <div class="word-eval-list">${wordBadges}</div>
        <div class="acoustic-report">${diagHtml}${prosodyHtml}</div>
      `;
    } else {
      feedbackEl.className = 'feedback-box err';
      feedbackEl.innerHTML = `
        <div><strong>Đạt ${bestScore}% — Phát âm còn lệch khá nhiều!</strong> Máy nghe được: <em>"${bestSpoken}"</em>.${ratioNote}</div>
        <div class="word-eval-list">${wordBadges}</div>
        <div class="acoustic-report">${diagHtml}${prosodyHtml}</div>
      `;
    }

    if (soundSymForStats) {
      const prevHtml = feedbackEl.innerHTML;
      const prevClass = feedbackEl.className;
      setTimeout(() => {
        renderChapterBody();
        const newFb = document.getElementById(feedbackId);
        if (newFb) {
          newFb.className = prevClass;
          newFb.innerHTML = prevHtml;
          newFb.style.display = 'block';
        }
      }, 250);
    }
  };

  const triggerSafeStop = () => {
    if (myRecSession !== activeRecSession || hasResultOrError) return;
    stopPitchTracking();
    showRecStatus('processing', targetSentence, feedbackEl);
    try { recognition.stop(); } catch (e) {}
    activeRecForceAbortTimer = setTimeout(() => {
      if (myRecSession === activeRecSession && !hasResultOrError) {
        if (lastInterimAlts && lastInterimAlts.length) {
          evaluateTranscripts(lastInterimAlts);
          forceShutdownRecording();
          return;
        }
        forceShutdownRecording();
        feedbackEl.className = 'feedback-box warn';
        feedbackEl.style.display = 'block';
        setUnitCardExpanded(feedbackEl, true);
        feedbackEl.textContent = 'Hết thời gian thu âm. Hãy bấm Micro và đọc to, rõ hơn ngay sau khi hiện thông báo màu đỏ.';
      }
    }, 2500);
  };

  const onMicReady = () => {
    if (audioStarted || myRecSession !== activeRecSession) return;
    audioStarted = true;
    // Trên điện thoại KHÔNG phát âm AudioContext vì sẽ giành AudioFocus với Android SpeechRecognizer; dùng rung nhẹ thay thế
    if (isMobile) {
      if (navigator.vibrate) { try { navigator.vibrate(35); } catch (e) {} }
    } else {
      playRecCueTone('start');
    }
    micBtn.innerHTML = micBtn.classList.contains('mini-icon-btn')
      ? '<span class="msr msr-sm">graphic_eq</span>'
      : '<span class="msr">graphic_eq</span> Đang ghi âm...';
    showRecStatus('ready', targetSentence, feedbackEl);

    const maxMs = getMaxRecordingDurationMs(targetSentence);
    activeRecMaxTimer = setTimeout(triggerSafeStop, maxMs);

    if (!isMobile) {
      setTimeout(() => {
        if (myRecSession === activeRecSession && activeRecognition === recognition) {
          startPitchTracking(myRecSession, triggerSafeStop);
        }
      }, 95);
    }
  };

  recognition.onaudiostart = onMicReady;
  recognition.onstart = () => {
    setTimeout(() => {
      if (myRecSession === activeRecSession && activeRecognition === recognition && !audioStarted) onMicReady();
    }, 180);
  };
  recognition.onspeechstart = () => {
    if (myRecSession === activeRecSession) {
      speechDetected = true;
      showRecStatus('speaking', targetSentence, feedbackEl);
    }
  };
  recognition.onspeechend = () => {
    if (myRecSession === activeRecSession && !hasResultOrError) {
      stopPitchTracking();
      showRecStatus('processing', targetSentence, feedbackEl);
      if (!activeRecForceAbortTimer) {
        activeRecForceAbortTimer = setTimeout(() => {
          if (myRecSession === activeRecSession && !hasResultOrError) {
            try { recognition.stop(); } catch (e) {}
          }
        }, 3500);
      }
    }
  };

  recognition.onnomatch = () => {
    if (myRecSession !== activeRecSession) return;
    gotNoMatch = true;
  };

  recognition.onresult = (event) => {
    if (myRecSession !== activeRecSession || hasResultOrError) return;
    const alts = collectAllTranscripts(event);
    const lastRes = event.results[event.results.length - 1];
    if (alts.length) {
      lastInterimAlts = alts;
    }
    if (!lastRes || lastRes.isFinal || isMobile) {
      if (alts.length) {
        evaluateTranscripts(alts);
      }
    } else if (alts.length) {
      showRecStatus('speaking', `Đang nghe: "${alts[0]}"`, feedbackEl);
    }
  };

  recognition.onerror = (e) => {
    if (myRecSession !== activeRecSession) return;
    if (e.error === 'aborted' && lastInterimAlts && lastInterimAlts.length && !hasResultOrError) {
      evaluateTranscripts(lastInterimAlts);
      return;
    }
    hasResultOrError = true;
    clearRecTimers();
    hideRecStatus();
    stopPitchTracking();
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.className = 'feedback-box err';
    if (e.error === 'no-speech') {
      feedbackEl.textContent = 'Chưa nhận diện được giọng nói. Hãy đưa micro lại gần và đọc to rõ hơn.';
    } else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      feedbackEl.textContent = 'Quyền Micro hoặc dịch vụ nhận diện giọng nói Google đang bị chặn. Hãy kiểm tra Cài đặt ứng dụng → Chrome → Quyền Micro và bật ứng dụng Google.';
    } else if (e.error === 'network') {
      feedbackEl.textContent = 'Lỗi kết nối mạng tới máy chủ nhận diện giọng nói. Hãy kiểm tra Wi-Fi/4G rồi thử lại.';
    } else {
      feedbackEl.textContent = `Không thể thu âm (${e.error}). Vui lòng thử lại.`;
    }
  };

  recognition.onend = () => {
    if (myRecSession !== activeRecSession) return;
    clearRecTimers();
    stopPitchTracking();
    hideRecStatus();
    resetActiveMicButton();
    activeRecognition = null;

    if (!hasResultOrError) {
      if (lastInterimAlts && lastInterimAlts.length) {
        evaluateTranscripts(lastInterimAlts);
      } else if (feedbackEl && feedbackEl.classList.contains('rec-live')) {
        feedbackEl.className = 'feedback-box warn';
        feedbackEl.style.display = 'block';
        setUnitCardExpanded(feedbackEl, true);
        if (gotNoMatch || speechDetected) {
          feedbackEl.innerHTML = '<strong>Micro đã nghe thấy tiếng nhưng chưa khớp từ tiếng Anh!</strong> Hãy giảm tiếng ồn nền, đưa điện thoại gần miệng hơn hoặc đọc rõ âm tiết (nếu dùng Android, đảm bảo đã cài gói giọng nói <em>English (US)</em> trong ứng dụng Google).';
        } else {
          feedbackEl.textContent = 'Chưa nhận được kết quả từ Micro. Hãy đọc to, rõ ngay sau khi hiện thông báo màu đỏ.';
        }
      }
    }
  };

  try {
    recognition.start();
  } catch (err) {
    forceShutdownRecording();
    feedbackEl.className = 'feedback-box err';
    feedbackEl.style.display = 'block';
    feedbackEl.textContent = 'Không thể khởi động Micro. Vui lòng thử bấm lại sau 1 giây.';
  }
}

// ==========================================
// 10D. KIỂM TRA PHÁT ÂM CẶP TỪ SO SÁNH (KẾT HỢP ĐƯỜNG CAO ĐỘ TRỌNG ÂM + STT)
// ==========================================
function calcPhraseSimilarity(targetStr, spokenStr) {
  const t = targetStr.toLowerCase().replace(/[^a-z'\s]/g, '').trim();
  const s = spokenStr.toLowerCase().replace(/[^a-z'\s]/g, '').trim();
  if (!t || !s) return 0;
  if (t === s) return 100;
  const dist = strLevenshtein(t, s);
  const maxLen = Math.max(t.length, s.length, 1);
  return Math.max(0, Math.round((1 - dist / maxLen) * 100));
}

function getCoreWordNormalized(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z'\s]/g, ' ')
    .replace(/^\s*(a|an|to)\s+/, '')
    .replace(/\s+/g, '')
    .trim();
}

function detectExpectedStressHalf(ipaStr, labelStr) {
  const cleanIpa = (ipaStr || '').replace(/\(.*?\)/g, '').replace(/\//g, '').trim();
  const stressIdx = cleanIpa.indexOf('ˈ');
  if (stressIdx >= 0 && cleanIpa.length > 0) {
    return (stressIdx / cleanIpa.length) <= 0.22 ? 1 : 2;
  }
  const cleanLbl = (labelStr || '').replace(/\(.*?\)/g, '').trim();
  const upperMatch = cleanLbl.match(/[A-Z]{2,}/);
  if (upperMatch) {
    const pos = cleanLbl.indexOf(upperMatch[0]);
    return (pos / Math.max(1, cleanLbl.length)) < 0.35 ? 1 : 2;
  }
  return 1;
}

function detectAcousticStressRegion(rawPitchFrames, rawEnergyFrames) {
  const baseSrc = (rawPitchFrames && rawPitchFrames.length >= 4) ? rawPitchFrames : (rawEnergyFrames || []);
  const trimmed = trimActiveSpeechFrames(baseSrc);
  if (trimmed.length < 4) return null;

  const smoothed = trimmed.map((fr, i) => {
    const fSlice = [
      trimmed[Math.max(0, i - 1)].f0,
      fr.f0,
      trimmed[Math.min(trimmed.length - 1, i + 1)].f0
    ].filter(v => v > 0).sort((a, b) => a - b);
    const f0 = fSlice.length ? fSlice[Math.floor(fSlice.length / 2)] : fr.f0;
    return { t: fr.t, f0, rms: fr.rms };
  });

  const tStart = smoothed[0].t;
  const tEnd = smoothed[smoothed.length - 1].t;
  const duration = tEnd - tStart;
  if (duration < 90) return null;

  const validF0 = smoothed.filter(x => x.f0 > 0).map(x => x.f0);
  const minF0 = validF0.length ? Math.min(...validF0) : 100;
  const maxF0 = validF0.length ? Math.max(...validF0) : 100;
  const semitoneRange = validF0.length >= 2 ? (12 * Math.log2(maxF0 / Math.max(1, minF0))) : 0;

  const rmsList = smoothed.map(x => x.rms);
  const minRms = Math.min(...rmsList);
  const maxRms = Math.max(...rmsList);

  let bestProm = -1;
  let peakPos = 0.5;
  let wPosSum = 0;
  let wSum = 0;

  smoothed.forEach((fr, idx) => {
    const pos = duration > 0 ? ((fr.t - tStart) / duration) : (idx / Math.max(1, smoothed.length - 1));
    const normPitch = (fr.f0 > 0 && maxF0 > minF0) ? ((fr.f0 - minF0) / Math.max(15, maxF0 - minF0)) : 0;
    const normRms = (maxRms > minRms) ? ((fr.rms - minRms) / Math.max(0.004, maxRms - minRms)) : 0;
    const prom = (validF0.length >= 3) ? (normPitch * 0.72 + normRms * 0.28) : normRms;

    if (prom > bestProm) {
      bestProm = prom;
      peakPos = pos;
    }
    if (prom >= 0.62) {
      const weight = prom * prom;
      wPosSum += pos * weight;
      wSum += weight;
    }
  });

  const stressCenter = wSum > 0 ? (wPosSum / wSum) : peakPos;
  const region = (stressCenter <= 0.43) ? 1 : 2;
  const strong = (semitoneRange >= 2.0) && (Math.abs(stressCenter - 0.43) >= 0.05);

  return {
    region,
    peakPos,
    stressCenter,
    peakPosPct: Math.round(peakPos * 100),
    centerPct: Math.round(stressCenter * 100),
    semitoneRange,
    strong,
    zoneLabel: region === 1 ? 'Đầu từ (Âm 1)' : 'Giữa / Cuối từ (Âm sau)'
  };
}

function startPairSpeechCheck(w1Label, speak1, ipa1, w2Label, speak2, ipa2, btnId, feedbackId) {
  if (micMode === 'pitch') {
    startPitchOnlyCheck(speak1, btnId, feedbackId, { w1Label, speak1, ipa1, w2Label, speak2, ipa2 });
    return;
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const feedbackEl = document.getElementById(feedbackId);
  const micBtn = document.getElementById(btnId);

  if (!SpeechRecognition) {
    feedbackEl.className = 'feedback-box err';
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.innerHTML = 'Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói. Hãy mở bằng <strong>Google Chrome</strong> hoặc <strong>Microsoft Edge</strong>.';
    return;
  }

  if (activeRecognition && activeMicBtnId === btnId) {
    stopActiveRecording();
    return;
  }
  if (activeRecognition || activePitchOnlyCancelFn || pitchTracker.stream) {
    forceShutdownRecording();
  }

  const myRecSession = ++activeRecSession;
  const isMobile = isMobileDevice();
  const recognition = new SpeechRecognition();
  activeRecognition = recognition;
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = !isMobile;
  recognition.maxAlternatives = isMobile ? 1 : 4;

  if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    window.speechSynthesis.cancel();
  }
  if (pairSpeakTimer) { clearTimeout(pairSpeakTimer); pairSpeakTimer = null; }

  const originalHtml = micBtn.innerHTML;
  activeMicBtnId = btnId;
  activeMicOriginalHtml = originalHtml;

  const pairLabel = `${w1Label} vs. ${w2Label}`;
  let audioStarted = false;
  let speechDetected = false;
  let gotNoMatch = false;
  let hasResultOrError = false;
  let lastInterimAlts = null;

  micBtn.classList.add('recording');
  micBtn.innerHTML = '<span class="msr msr-sm">hourglass_top</span>';
  showRecStatus('prep', pairLabel, feedbackEl);

  const evaluatePairTranscripts = (altTranscripts) => {
    hasResultOrError = true;
    clearRecTimers();
    hideRecStatus();
    const capturedFrames = stopPitchTracking();
    const capturedEnergy = pitchTracker.energyFrames.slice();
    const micBlocked = pitchTracker.micDeniedOrBlocked || isMobile;

    const s1Clean = speak1.toLowerCase().replace(/[^a-z'\s]/g, '').trim();
    const s2Clean = speak2.toLowerCase().replace(/[^a-z'\s]/g, '').trim();
    const core1 = getCoreWordNormalized(s1Clean);
    const core2 = getCoreWordNormalized(s2Clean);
    const isSameCore = (core1 && core1 === core2);

    const expHalf1 = detectExpectedStressHalf(ipa1, w1Label);
    const expHalf2 = detectExpectedStressHalf(ipa2, w2Label);
    const isStressPair = (expHalf1 !== expHalf2);
    const stressInfo = isStressPair ? detectAcousticStressRegion(capturedFrames, capturedEnergy) : null;
    const acousticMatchedNum = (isStressPair && stressInfo) ? ((stressInfo.region === expHalf1) ? 1 : 2) : 0;

    const s1Words = s1Clean.split(/\s+/).filter(Boolean);
    const s2Words = s2Clean.split(/\s+/).filter(Boolean);

    let bestAlt = altTranscripts[0] || '';
    let bestAltClean = bestAlt.toLowerCase().replace(/[^a-z'\s]/g, '').trim();
    let bestScore1 = -1;
    let bestScore2 = -1;
    let bestBothScore = -1;
    let bestSpokenWordCount = 0;

    for (let a = 0; a < altTranscripts.length; a++) {
      const alt = altTranscripts[a];
      const altClean = alt.toLowerCase().replace(/[^a-z'\s]/g, '').trim();
      const altWords = altClean.split(/\s+/).filter(Boolean);

      const sc1 = calcPhraseSimilarity(s1Clean, altClean);
      const sc2 = calcPhraseSimilarity(s2Clean, altClean);
      const alignedBoth = alignWords([...s1Words, ...s2Words], altWords);
      const okBoth = alignedBoth.filter(x => x.status === 'ok').length;
      const scBoth = Math.round((okBoth / Math.max(1, s1Words.length + s2Words.length)) * 100);

      if (Math.max(sc1, sc2, scBoth) > Math.max(bestScore1, bestScore2, bestBothScore)) {
        bestAlt = alt;
        bestAltClean = altClean;
        bestScore1 = sc1;
        bestScore2 = sc2;
        bestBothScore = scBoth;
        bestSpokenWordCount = altWords.length;
      }
    }

    const esc1 = speak1.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const esc2 = speak2.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const quickBtnsHtml = `
      <div class="pair-verdict-actions">
        <button class="pair-mini-play" onclick="speakText('${esc1}', 0.7)">
          <span class="msr msr-xs">volume_up</span> Nghe từ 1 (${w1Label})
        </button>
        <button class="pair-mini-play" onclick="speakText('${esc2}', 0.7)">
          <span class="msr msr-xs">volume_up</span> Nghe từ 2 (${w2Label})
        </button>
      </div>
    `;

    let boxClass = 'feedback-box good';
    let headlineHtml = '';
    let subNoteHtml = '';
    let prosodyTarget = speak1;
    let stressGuide = null;
    let isPass = false;

    const readBoth = (bestSpokenWordCount >= s1Words.length + s2Words.length) && (bestBothScore >= 80);

    if (readBoth) {
      isPass = true;
      prosodyTarget = `${speak1} ${speak2}`;
      headlineHtml = `<strong>Chuẩn xác cả 2 từ trong cặp!</strong> Máy nghe được: <em>"${bestAlt}"</em>.`;
      subNoteHtml = `
        <div class="word-eval-list">
          <span class="eval-word ok">1. ${w1Label}</span>
          <span class="eval-word ok">2. ${w2Label}</span>
        </div>
      `;
    } else if (isSameCore) {
      const spokenCore = getCoreWordNormalized(bestAltClean);
      const coreMatch = calcPhraseSimilarity(core1, spokenCore);

      if (bestAltClean === s1Clean && s1Clean !== s2Clean) {
        isPass = true;
        prosodyTarget = speak1;
        headlineHtml = `<strong>Bạn phát âm giống từ số 1: <span style="color:var(--teal-text);">${w1Label}</span></strong> <span class="ipa-font">${ipa1}</span>`;
        subNoteHtml = `<div style="margin-top:4px; font-size:13px;">Máy nghe rõ cụm từ số 1: <em>"${bestAlt}"</em>.</div>`;
      } else if (bestAltClean === s2Clean && s1Clean !== s2Clean) {
        isPass = true;
        prosodyTarget = speak2;
        headlineHtml = `<strong>Bạn phát âm giống từ số 2: <span style="color:var(--teal-text);">${w2Label}</span></strong> <span class="ipa-font">${ipa2}</span>`;
        subNoteHtml = `<div style="margin-top:4px; font-size:13px;">Máy nghe rõ cụm từ số 2: <em>"${bestAlt}"</em>.</div>`;
      } else if (coreMatch >= 70 && acousticMatchedNum !== 0) {
        isPass = true;
        const mNum = acousticMatchedNum;
        const mLabel = mNum === 1 ? w1Label : w2Label;
        const mIpa = mNum === 1 ? ipa1 : ipa2;
        const oNum = mNum === 1 ? 2 : 1;
        const oLabel = mNum === 1 ? w2Label : w1Label;
        prosodyTarget = mNum === 1 ? speak1 : speak2;

        headlineHtml = `<strong>Bạn phát âm giống từ số ${mNum}: <span style="color:var(--teal-text);">${mLabel}</span></strong> <span class="ipa-font">${mIpa}</span>`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            Máy nghe được từ <em>"${bestAlt}"</em>. Đường cao độ cho thấy đỉnh nhấn rơi vào <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> — khớp vị trí trọng âm của <strong>từ số ${mNum}</strong>.
            Nếu bạn định đọc từ số ${oNum} (<strong>${oLabel}</strong>), hãy dời đỉnh lên giọng sang ${stressInfo.region === 1 ? 'giữa/cuối từ' : 'đầu từ'}.
          </div>
        `;
        stressGuide = {
          ok: true,
          zoneLabel: stressInfo.zoneLabel,
          centerPct: stressInfo.centerPct,
          summaryHtml: `<strong>Phân tích đường cao độ trọng âm:</strong> Đỉnh nhấn nằm ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> với biên độ ${stressInfo.semitoneRange.toFixed(1)} bán cung → khớp <strong>từ số ${mNum} (${mLabel})</strong>.`
        };
      } else if (coreMatch >= 70) {
        isPass = true;
        boxClass = 'feedback-box warn';
        headlineHtml = `<strong>Máy nhận đúng từ <em>"${bestAlt}"</em>!</strong>`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            ${isMobile
              ? 'Trên điện thoại, cặp từ cùng mặt chữ cần đọc kèm cụm phân biệt <strong>"' + speak1 + '"</strong> hoặc <strong>"' + speak2 + '"</strong> để máy phân biệt từ số 1 và từ số 2.'
              : (micBlocked
                ? 'Trình duyệt đang chặn đo cao độ trực tiếp. Hãy chạy qua <strong>GitHub Pages (https://)</strong> hoặc đọc kèm từ phân biệt: <strong>"' + speak1 + '"</strong> / <strong>"' + speak2 + '"</strong>.'
                : 'Đoạn thu quá ngắn hoặc 2 âm tiết ngang nhau. Hãy lên giọng rõ hơn ở âm tiết nhấn.')}
          </div>
        `;
      } else {
        isPass = false;
        boxClass = 'feedback-box warn';
        headlineHtml = `<strong>Chưa khớp cặp từ!</strong> Máy nghe được: <em>"${bestAlt}"</em>.`;
        subNoteHtml = `<div style="margin-top:4px; font-size:13px;">Hãy nghe lại chậm từng từ bên dưới rồi đọc to, rõ hơn.</div>`;
      }
    } else {
      const textMatchedNum = (bestScore1 >= 65 && bestScore1 > bestScore2) ? 1 : ((bestScore2 >= 65 && bestScore2 > bestScore1) ? 2 : 0);

      if (isStressPair && acousticMatchedNum !== 0 && textMatchedNum !== 0 && acousticMatchedNum !== textMatchedNum && stressInfo.strong) {
        isPass = false;
        boxClass = 'feedback-box warn';
        const aLabel = acousticMatchedNum === 1 ? w1Label : w2Label;
        const aIpa = acousticMatchedNum === 1 ? ipa1 : ipa2;
        const tLabel = textMatchedNum === 1 ? w1Label : w2Label;
        prosodyTarget = acousticMatchedNum === 1 ? speak1 : speak2;

        headlineHtml = `<strong>Trọng âm giống từ số ${acousticMatchedNum} (<span style="color:var(--teal-text);">${aLabel}</span>), nhưng âm tiết khiến máy nghe thành từ số ${textMatchedNum} (${tLabel})!</strong>`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            • <strong>Đường cao độ trọng âm:</strong> Đỉnh lên giọng nằm ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> → đúng nhịp nhấn của <strong>từ số ${acousticMatchedNum} (${aLabel} <span class="ipa-font">${aIpa}</span>)</strong>.<br>
            • <strong>Nhận diện âm tiết (STT):</strong> Máy nghe được <em>"${bestAlt}"</em> (khớp từ ${textMatchedNum}). Để máy nhận chuẩn hoàn toàn <strong>${aLabel}</strong>, hãy giữ đúng đỉnh nhấn này nhưng chỉnh lại nguyên âm/phụ âm theo mẫu nghe chậm bên dưới.
          </div>
        `;
        stressGuide = {
          ok: true,
          zoneLabel: stressInfo.zoneLabel,
          centerPct: stressInfo.centerPct,
          summaryHtml: `<strong>Đỉnh nhấn trọng âm chuẩn cho từ số ${acousticMatchedNum} (${aLabel}):</strong> Bạn đã nâng cao giọng ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong>.`
        };
      } else if (textMatchedNum === 1) {
        isPass = true;
        prosodyTarget = speak1;
        headlineHtml = `<strong>Bạn phát âm giống từ số 1: <span style="color:var(--teal-text);">${w1Label}</span></strong> <span class="ipa-font">${ipa1}</span>`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            Máy nghe được: <em>"${bestAlt}"</em> (khớp từ số 1: <strong>${bestScore1}%</strong> vs. từ số 2: ${bestScore2}%)${isStressPair && acousticMatchedNum === 1 ? ` — <strong>đường cao độ trọng âm (${stressInfo.zoneLabel}) cũng khớp từ số 1</strong>.` : '.'}
          </div>
        `;
        if (isStressPair && stressInfo) {
          stressGuide = {
            ok: acousticMatchedNum === 1,
            zoneLabel: stressInfo.zoneLabel,
            centerPct: stressInfo.centerPct,
            summaryHtml: `<strong>Đường cao độ trọng âm:</strong> Đỉnh nhấn ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> — ${acousticMatchedNum === 1 ? 'khớp chuẩn từ số 1' : 'hơi lệch về phía sau'}.`
          };
        }
      } else if (textMatchedNum === 2) {
        isPass = true;
        prosodyTarget = speak2;
        headlineHtml = `<strong>Bạn phát âm giống từ số 2: <span style="color:var(--teal-text);">${w2Label}</span></strong> <span class="ipa-font">${ipa2}</span>`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            Máy nghe được: <em>"${bestAlt}"</em> (khớp từ số 2: <strong>${bestScore2}%</strong> vs. từ số 1: ${bestScore1}%)${isStressPair && acousticMatchedNum === 2 ? ` — <strong>đường cao độ trọng âm (${stressInfo.zoneLabel}) cũng khớp từ số 2</strong>.` : '.'}
          </div>
        `;
        if (isStressPair && stressInfo) {
          stressGuide = {
            ok: acousticMatchedNum === 2,
            zoneLabel: stressInfo.zoneLabel,
            centerPct: stressInfo.centerPct,
            summaryHtml: `<strong>Đường cao độ trọng âm:</strong> Đỉnh nhấn ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> — ${acousticMatchedNum === 2 ? 'khớp chuẩn từ số 2' : 'hơi lệch về đầu từ'}.`
          };
        }
      } else if (isStressPair && acousticMatchedNum !== 0 && stressInfo.strong) {
        isPass = false;
        boxClass = 'feedback-box warn';
        const aLabel = acousticMatchedNum === 1 ? w1Label : w2Label;
        prosodyTarget = acousticMatchedNum === 1 ? speak1 : speak2;
        headlineHtml = `<strong>Đường cao độ giống từ số ${acousticMatchedNum} (${aLabel}), nhưng máy chưa nhận rõ mặt chữ!</strong>`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            Máy nghe được: <em>"${bestAlt}"</em>. Đỉnh nhấn trọng âm ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> khớp nhịp của <strong>từ số ${acousticMatchedNum}</strong>; hãy nghe chậm lại để đọc rõ phụ âm và nguyên âm hơn.
          </div>
        `;
        stressGuide = {
          ok: true,
          zoneLabel: stressInfo.zoneLabel,
          centerPct: stressInfo.centerPct,
          summaryHtml: `<strong>Đường cao độ trọng âm:</strong> Đỉnh nhấn nằm ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong>.`
        };
      } else {
        isPass = false;
        boxClass = 'feedback-box warn';
        headlineHtml = `<strong>Chưa rõ từ số 1 hay từ số 2!</strong> Máy nghe được: <em>"${bestAlt}"</em>.`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            Độ khớp với từ số 1 (<strong>${w1Label}</strong>): ${bestScore1}% • với từ số 2 (<strong>${w2Label}</strong>): ${bestScore2}%.
            Hãy nghe lại chậm từng từ bên dưới rồi đọc to, rõ hơn.
          </div>
        `;
      }
    }

    recordPronunciationAttempt(null, isPass);
    const prosodyHtml = analyzeProsodyAndBuildChart(capturedFrames, prosodyTarget, stressGuide);

    feedbackEl.className = boxClass;
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.innerHTML = `
      <div>${headlineHtml}</div>
      ${subNoteHtml}
      ${quickBtnsHtml}
      <div class="acoustic-report">${prosodyHtml}</div>
    `;
  };

  const triggerSafeStop = () => {
    if (myRecSession !== activeRecSession || hasResultOrError) return;
    stopPitchTracking();
    showRecStatus('processing', pairLabel, feedbackEl);
    try { recognition.stop(); } catch (e) {}
    activeRecForceAbortTimer = setTimeout(() => {
      if (myRecSession === activeRecSession && !hasResultOrError) {
        if (lastInterimAlts && lastInterimAlts.length) {
          evaluatePairTranscripts(lastInterimAlts);
          forceShutdownRecording();
          return;
        }
        forceShutdownRecording();
        feedbackEl.className = 'feedback-box warn';
        feedbackEl.style.display = 'block';
        setUnitCardExpanded(feedbackEl, true);
        feedbackEl.textContent = 'Hết thời gian thu âm. Hãy bấm Micro và đọc to, rõ hơn ngay sau khi hiện thông báo màu đỏ.';
      }
    }, 2500);
  };

  const onMicReady = () => {
    if (audioStarted || myRecSession !== activeRecSession) return;
    audioStarted = true;
    if (isMobile) {
      if (navigator.vibrate) { try { navigator.vibrate(35); } catch (e) {} }
    } else {
      playRecCueTone('start');
    }
    micBtn.innerHTML = '<span class="msr msr-sm">graphic_eq</span>';
    showRecStatus('ready', pairLabel, feedbackEl);

    activeRecMaxTimer = setTimeout(triggerSafeStop, 6500);

    if (!isMobile) {
      setTimeout(() => {
        if (myRecSession === activeRecSession && activeRecognition === recognition) {
          startPitchTracking(myRecSession, triggerSafeStop);
        }
      }, 95);
    }
  };

  recognition.onaudiostart = onMicReady;
  recognition.onstart = () => {
    setTimeout(() => {
      if (myRecSession === activeRecSession && activeRecognition === recognition && !audioStarted) onMicReady();
    }, 180);
  };
  recognition.onspeechstart = () => {
    if (myRecSession === activeRecSession) {
      speechDetected = true;
      showRecStatus('speaking', pairLabel, feedbackEl);
    }
  };
  recognition.onspeechend = () => {
    if (myRecSession === activeRecSession && !hasResultOrError) {
      stopPitchTracking();
      showRecStatus('processing', pairLabel, feedbackEl);
      if (!activeRecForceAbortTimer) {
        activeRecForceAbortTimer = setTimeout(() => {
          if (myRecSession === activeRecSession && !hasResultOrError) {
            try { recognition.stop(); } catch (e) {}
          }
        }, 3500);
      }
    }
  };

  recognition.onnomatch = () => {
    if (myRecSession !== activeRecSession) return;
    gotNoMatch = true;
  };

  recognition.onresult = (event) => {
    if (myRecSession !== activeRecSession || hasResultOrError) return;
    const alts = collectAllTranscripts(event);
    const lastRes = event.results[event.results.length - 1];
    if (alts.length) {
      lastInterimAlts = alts;
    }
    if (!lastRes || lastRes.isFinal || isMobile) {
      if (alts.length) {
        evaluatePairTranscripts(alts);
      }
    } else if (alts.length) {
      showRecStatus('speaking', `Đang nghe: "${alts[0]}"`, feedbackEl);
    }
  };

  recognition.onerror = (e) => {
    if (myRecSession !== activeRecSession) return;
    if (e.error === 'aborted' && lastInterimAlts && lastInterimAlts.length && !hasResultOrError) {
      evaluatePairTranscripts(lastInterimAlts);
      return;
    }
    hasResultOrError = true;
    clearRecTimers();
    hideRecStatus();
    stopPitchTracking();
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.className = 'feedback-box err';
    if (e.error === 'no-speech') {
      feedbackEl.textContent = 'Chưa nhận diện được giọng nói. Hãy đưa micro lại gần và đọc to rõ hơn.';
    } else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      feedbackEl.textContent = 'Quyền Micro hoặc dịch vụ nhận diện giọng nói Google đang bị chặn. Hãy kiểm tra Cài đặt ứng dụng → Chrome → Quyền Micro và bật ứng dụng Google.';
    } else if (e.error === 'network') {
      feedbackEl.textContent = 'Lỗi kết nối mạng tới máy chủ nhận diện giọng nói. Hãy kiểm tra Wi-Fi/4G rồi thử lại.';
    } else {
      feedbackEl.textContent = `Không thể thu âm (${e.error}). Vui lòng thử lại.`;
    }
  };

  recognition.onend = () => {
    if (myRecSession !== activeRecSession) return;
    clearRecTimers();
    stopPitchTracking();
    hideRecStatus();
    resetActiveMicButton();
    activeRecognition = null;

    if (!hasResultOrError) {
      if (lastInterimAlts && lastInterimAlts.length) {
        evaluatePairTranscripts(lastInterimAlts);
      } else if (feedbackEl && feedbackEl.classList.contains('rec-live')) {
        feedbackEl.className = 'feedback-box warn';
        feedbackEl.style.display = 'block';
        setUnitCardExpanded(feedbackEl, true);
        if (gotNoMatch || speechDetected) {
          feedbackEl.innerHTML = '<strong>Micro đã nghe thấy tiếng nhưng chưa khớp từ tiếng Anh!</strong> Hãy giảm tiếng ồn nền, đưa điện thoại gần miệng hơn hoặc đọc rõ âm tiết (nếu dùng Android, đảm bảo đã cài gói giọng nói <em>English (US)</em> trong ứng dụng Google).';
        } else {
          feedbackEl.textContent = 'Chưa nhận được kết quả từ Micro. Hãy đọc to, rõ ngay sau khi hiện thông báo màu đỏ.';
        }
      }
    }
  };

  try {
    recognition.start();
  } catch (err) {
    forceShutdownRecording();
    feedbackEl.className = 'feedback-box err';
    feedbackEl.style.display = 'block';
    feedbackEl.textContent = 'Không thể khởi động Micro. Vui lòng thử bấm lại sau 1 giây.';
  }
}

// ==========================================
// 10E-0. TRÌNH PHÁT LẠI GIỌNG ĐỌC CUSTOM ĐỒNG BỘ GIAO DIỆN
// ==========================================
let activeCustomAudioEl = null;

function formatRecTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const s = Math.round(sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function getEffectiveAudioDuration(audioEl) {
  const fallback = parseFloat(audioEl.dataset.fallbackDur || '0');
  if (isFinite(audioEl.duration) && audioEl.duration > 0.05) {
    return audioEl.duration;
  }
  return fallback > 0.05 ? fallback : 0;
}

function buildCustomPlaybackHtml(audioUrl, fallbackDurationSec) {
  if (!audioUrl) return '';
  const pid = 'cap-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  const durSec = Math.max(0.2, Number(fallbackDurationSec) || 0);
  const durLabel = formatRecTime(durSec);
  return `
    <div class="user-playback-card">
      <div class="user-playback-top">
        <span class="prosody-title" style="color:var(--purple);"><span class="msr msr-sm">headphones</span> Nghe lại giọng bạn vừa đọc</span>
        <button class="mode-switch-inline-btn" style="margin-top:0; padding:4px 10px; font-size:11.5px;" onclick="setMicMode('stt')">
          <span class="msr msr-xs">mic</span> Về Chấm từ
        </button>
      </div>
      <div class="custom-audio-player" id="${pid}">
        <button class="cap-play-btn" id="${pid}-btn" onclick="toggleCustomAudio('${pid}')" aria-label="Phát hoặc tạm dừng">
          <span class="msr">play_arrow</span>
        </button>
        <div class="cap-track-wrap">
          <div class="cap-bar-bg" id="${pid}-bar" onclick="seekCustomAudio(event, '${pid}')">
            <div class="cap-bar-fill" id="${pid}-fill"></div>
          </div>
          <div class="cap-meta-row">
            <span id="${pid}-cur">0:00</span>
            <span id="${pid}-dur">${durLabel}</span>
          </div>
        </div>
        <button class="cap-speed-btn" id="${pid}-spd" onclick="cycleCustomAudioSpeed('${pid}')" title="Đổi tốc độ nghe lại">1x</button>
        <audio id="${pid}-audio" preload="auto" src="${audioUrl}" data-fallback-dur="${durSec.toFixed(2)}"
               onloadedmetadata="syncCustomAudioUI('${pid}')"
               ontimeupdate="syncCustomAudioUI('${pid}')"
               onended="onCustomAudioEnded('${pid}')"></audio>
      </div>
    </div>
  `;
}

function syncCustomAudioUI(pid) {
  const audio = document.getElementById(pid + '-audio');
  const fill = document.getElementById(pid + '-fill');
  const curEl = document.getElementById(pid + '-cur');
  const durEl = document.getElementById(pid + '-dur');
  if (!audio || !fill || !curEl || !durEl) return;
  const dur = getEffectiveAudioDuration(audio);
  const cur = audio.currentTime || 0;
  const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
  fill.style.width = pct.toFixed(1) + '%';
  curEl.textContent = formatRecTime(cur);
  if (dur > 0) durEl.textContent = formatRecTime(dur);
}

function onCustomAudioEnded(pid) {
  const wrap = document.getElementById(pid);
  const btn = document.getElementById(pid + '-btn');
  const fill = document.getElementById(pid + '-fill');
  const curEl = document.getElementById(pid + '-cur');
  const audio = document.getElementById(pid + '-audio');
  if (wrap) wrap.classList.remove('is-playing');
  if (btn) {
    btn.classList.remove('playing');
    btn.innerHTML = '<span class="msr">play_arrow</span>';
  }
  if (fill) fill.style.width = '0%';
  if (curEl) curEl.textContent = '0:00';
  if (audio) audio.currentTime = 0;
  if (activeCustomAudioEl === audio) activeCustomAudioEl = null;
}

function toggleCustomAudio(pid) {
  const audio = document.getElementById(pid + '-audio');
  const wrap = document.getElementById(pid);
  const btn = document.getElementById(pid + '-btn');
  if (!audio || !btn) return;

  if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
  }
  if (activeCustomAudioEl && activeCustomAudioEl !== audio) {
    try {
      activeCustomAudioEl.pause();
      const oldPid = activeCustomAudioEl.id.replace(/-audio$/, '');
      onCustomAudioEnded(oldPid);
    } catch (e) {}
  }

  if (audio.paused) {
    audio.play().then(() => {
      activeCustomAudioEl = audio;
      if (wrap) wrap.classList.add('is-playing');
      btn.classList.add('playing');
      btn.innerHTML = '<span class="msr">pause</span>';
    }).catch(() => {});
  } else {
    audio.pause();
    if (wrap) wrap.classList.remove('is-playing');
    btn.classList.remove('playing');
    btn.innerHTML = '<span class="msr">play_arrow</span>';
  }
}

function seekCustomAudio(event, pid) {
  const audio = document.getElementById(pid + '-audio');
  const bar = document.getElementById(pid + '-bar');
  if (!audio || !bar) return;
  const dur = getEffectiveAudioDuration(audio);
  if (dur <= 0) return;
  const rect = bar.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
  try {
    audio.currentTime = ratio * dur;
    syncCustomAudioUI(pid);
  } catch (e) {}
}

function cycleCustomAudioSpeed(pid) {
  const audio = document.getElementById(pid + '-audio');
  const btn = document.getElementById(pid + '-spd');
  if (!audio || !btn) return;
  const speeds = [1.0, 0.75, 0.6];
  const curRate = audio.playbackRate || 1.0;
  const idx = speeds.findIndex(s => Math.abs(s - curRate) < 0.05);
  const nextRate = speeds[(idx + 1) % speeds.length];
  audio.playbackRate = nextRate;
  btn.textContent = (nextRate === 1 ? '1x' : nextRate + 'x');
}

// ==========================================
// 10E. CHẾ ĐỘ ĐO CAO ĐỘ & NGHE LẠI GIỌNG (CHỈ DÙNG 1 LUỒNG getUserMedia — HOẠT ĐỘNG MƯỢT TRÊN ĐIỆN THOẠI)
// ==========================================
async function startPitchOnlyCheck(targetSentence, btnId, feedbackId, pairInfo) {
  const feedbackEl = document.getElementById(feedbackId);
  const micBtn = document.getElementById(btnId);

  // Bấm lại chính nút đang ghi -> dừng và phân tích ngay
  if (activePitchOnlyStopFn && activeMicBtnId === btnId) {
    stopActiveRecording();
    return;
  }
  if (activeRecognition || activePitchOnlyCancelFn || pitchTracker.stream) {
    forceShutdownRecording();
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    feedbackEl.className = 'feedback-box err';
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.innerHTML = 'Trình duyệt không hỗ trợ truy cập Micro (<code>getUserMedia</code>). Hãy mở trang qua <strong>https://</strong> trên Chrome hoặc Safari.';
    return;
  }

  if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    window.speechSynthesis.cancel();
  }
  if (pairSpeakTimer) { clearTimeout(pairSpeakTimer); pairSpeakTimer = null; }

  const myRecSession = ++activeRecSession;
  const displayTarget = pairInfo ? `${pairInfo.w1Label} vs. ${pairInfo.w2Label}` : targetSentence;
  const originalHtml = micBtn.innerHTML;
  activeMicBtnId = btnId;
  activeMicOriginalHtml = originalHtml;

  micBtn.classList.add('recording');
  micBtn.innerHTML = micBtn.classList.contains('mini-icon-btn')
    ? '<span class="msr msr-sm">hourglass_top</span>'
    : '<span class="msr">hourglass_top</span> Đang mở Mic...';
  showRecStatus('prep', displayTarget, feedbackEl);

  let stream = null;
  let audioCtx = null;
  let pollTimer = null;
  let mediaRecorder = null;
  let audioChunks = [];
  let frames = [];
  let energyFrames = [];
  let finished = false;
  let recStartTimeMs = 0;
  let recEndTimeMs = 0;

  const cleanupHardware = () => {
    clearRecTimers();
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (stream) {
      stream.getTracks().forEach(tr => tr.stop());
      stream = null;
    }
    if (audioCtx) {
      try { audioCtx.close(); } catch (e) {}
      audioCtx = null;
    }
  };

  const renderPitchOnlyResult = (audioUrl) => {
    hideRecStatus();
    resetActiveMicButton();

    let boxClass = 'feedback-box good';
    let headlineHtml = '';
    let subNoteHtml = '';
    let prosodyTarget = targetSentence;
    let stressGuide = null;
    let quickBtnsHtml = '';

    if (pairInfo) {
      const { w1Label, speak1, ipa1, w2Label, speak2, ipa2 } = pairInfo;
      const expHalf1 = detectExpectedStressHalf(ipa1, w1Label);
      const expHalf2 = detectExpectedStressHalf(ipa2, w2Label);
      const isStressPair = (expHalf1 !== expHalf2);
      const stressInfo = detectAcousticStressRegion(frames, energyFrames);

      const esc1 = speak1.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const esc2 = speak2.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      quickBtnsHtml = `
        <div class="pair-verdict-actions">
          <button class="pair-mini-play" onclick="speakText('${esc1}', 0.7)">
            <span class="msr msr-xs">volume_up</span> Nghe mẫu 1 (${w1Label})
          </button>
          <button class="pair-mini-play" onclick="speakText('${esc2}', 0.7)">
            <span class="msr msr-xs">volume_up</span> Nghe mẫu 2 (${w2Label})
          </button>
        </div>
      `;

      if (stressInfo && isStressPair) {
        const mNum = (stressInfo.region === expHalf1) ? 1 : 2;
        const mLabel = mNum === 1 ? w1Label : w2Label;
        const mIpa = mNum === 1 ? ipa1 : ipa2;
        const oNum = mNum === 1 ? 2 : 1;
        const oLabel = mNum === 1 ? w2Label : w1Label;
        prosodyTarget = mNum === 1 ? speak1 : speak2;

        headlineHtml = `<strong>Đường cao độ giống từ số ${mNum}: <span style="color:var(--teal-text);">${mLabel}</span></strong> <span class="ipa-font">${mIpa}</span>`;
        subNoteHtml = `
          <div style="margin-top:4px; font-size:13px;">
            Đỉnh nhấn trọng âm của bạn rơi vào <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> (biên độ ${stressInfo.semitoneRange.toFixed(1)} bán cung).
            Nếu bạn muốn đọc từ số ${oNum} (<strong>${oLabel}</strong>), hãy dời đỉnh lên giọng sang ${stressInfo.region === 1 ? 'giữa/cuối từ' : 'đầu từ'}.
          </div>
        `;
        stressGuide = {
          ok: true,
          zoneLabel: stressInfo.zoneLabel,
          centerPct: stressInfo.centerPct,
          summaryHtml: `<strong>Phân tích đường cao độ trọng âm:</strong> Đỉnh nhấn ở <strong>${stressInfo.zoneLabel} (${stressInfo.centerPct}%)</strong> → khớp nhịp trọng âm của <strong>từ số ${mNum} (${mLabel})</strong>.`
        };
      } else if (stressInfo) {
        headlineHtml = `<strong>Đã đo xong cao độ & ghi âm cặp từ!</strong>`;
        subNoteHtml = `<div style="margin-top:4px; font-size:13px;">Cặp này khác nhau chủ yếu ở âm vị (nguyên âm/phụ âm). Hãy nghe lại giọng bạn bên dưới để so sánh trực tiếp với mẫu 1 và mẫu 2.</div>`;
      } else {
        boxClass = 'feedback-box warn';
        headlineHtml = `<strong>Đoạn thu quá ngắn hoặc quá nhỏ!</strong>`;
        subNoteHtml = `<div style="margin-top:4px; font-size:13px;">Hãy đưa điện thoại gần miệng hơn và đọc to, kéo dài âm tiết nhấn để hệ thống vẽ rõ đường cao độ.</div>`;
      }
    } else {
      const escT = targetSentence.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      quickBtnsHtml = `
        <div class="pair-verdict-actions">
          <button class="pair-mini-play" onclick="speakText('${escT}', currentSpeed)">
            <span class="msr msr-xs">volume_up</span> Nghe giọng mẫu
          </button>
          <button class="pair-mini-play" onclick="speakText('${escT}', 0.65)">
            <span class="msr msr-xs">slow_motion_video</span> Nghe mẫu chậm
          </button>
        </div>
      `;
      if (frames.length >= 4) {
        headlineHtml = `<strong>Đã phân tích xong đường cao độ & ngữ điệu!</strong>`;
        subNoteHtml = `<div style="margin-top:3px; font-size:13px;">Xem biểu đồ lên/xuống giọng bên dưới và bấm nghe lại giọng bạn để so sánh trực tiếp với giọng mẫu Mỹ.</div>`;
      } else {
        boxClass = 'feedback-box warn';
        headlineHtml = `<strong>Chưa thu đủ giọng nói để vẽ đường cao độ!</strong>`;
        subNoteHtml = `<div style="margin-top:3px; font-size:13px;">Hãy đọc to, rõ và giữ hơi tự nhiên ngay sau khi hiện thông báo màu đỏ.</div>`;
      }
    }

    const fallbackDurSec = recStartTimeMs ? Math.max(0.3, (recEndTimeMs - recStartTimeMs) / 1000) : 0;
    const playbackHtml = buildCustomPlaybackHtml(audioUrl, fallbackDurSec);

    const prosodyHtml = analyzeProsodyAndBuildChart(frames, prosodyTarget, stressGuide);

    feedbackEl.className = boxClass;
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.innerHTML = `
      <div>${headlineHtml}</div>
      ${subNoteHtml}
      ${quickBtnsHtml}
      <div class="acoustic-report">
        ${playbackHtml}
        ${prosodyHtml}
      </div>
    `;
  };

  const finalizeAndAnalyze = () => {
    if (finished || myRecSession !== activeRecSession) return;
    finished = true;
    recEndTimeMs = performance.now();
    activePitchOnlyStopFn = null;
    activePitchOnlyCancelFn = null;
    showRecStatus('processing', displayTarget, feedbackEl);

    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.onstop = () => {
        cleanupHardware();
        if (myRecSession !== activeRecSession) return;
        let url = null;
        if (audioChunks.length) {
          try {
            if (lastUserAudioUrl) { URL.revokeObjectURL(lastUserAudioUrl); lastUserAudioUrl = null; }
            const mime = mediaRecorder.mimeType || 'audio/webm';
            const blob = new Blob(audioChunks, { type: mime });
            url = URL.createObjectURL(blob);
            lastUserAudioUrl = url;
          } catch (e) {}
        }
        renderPitchOnlyResult(url);
      };
      try {
        mediaRecorder.stop();
      } catch (e) {
        cleanupHardware();
        renderPitchOnlyResult(null);
      }
    } else {
      cleanupHardware();
      renderPitchOnlyResult(null);
    }
  };

  activePitchOnlyCancelFn = () => {
    finished = true;
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.onstop = null;
      try { mediaRecorder.stop(); } catch (e) {}
    }
    cleanupHardware();
  };

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true }
    });

    if (finished || myRecSession !== activeRecSession) {
      cleanupHardware();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    const src = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    src.connect(analyser);

    // Ghi âm song song trên CÙNG 1 luồng MediaStream (không xung đột trên Android/iOS)
    if (typeof MediaRecorder !== 'undefined') {
      try {
        const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
        const supported = preferredTypes.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
        mediaRecorder = supported ? new MediaRecorder(stream, { mimeType: supported }) : new MediaRecorder(stream);
        mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) audioChunks.push(ev.data);
        };
        mediaRecorder.start();
      } catch (e) {
        mediaRecorder = null;
      }
    }

    if (isMobileDevice()) {
      if (navigator.vibrate) { try { navigator.vibrate(35); } catch (e) {} }
    } else {
      playRecCueTone('start');
    }

    activePitchOnlyStopFn = finalizeAndAnalyze;
    micBtn.innerHTML = micBtn.classList.contains('mini-icon-btn')
      ? '<span class="msr msr-sm">graphic_eq</span>'
      : '<span class="msr">graphic_eq</span> Đang đo cao độ...';
    showRecStatus('ready', displayTarget, feedbackEl);

    const maxMs = pairInfo ? 6500 : getMaxRecordingDurationMs(targetSentence);
    activeRecMaxTimer = setTimeout(finalizeAndAnalyze, maxMs);

    const buf = new Float32Array(analyser.fftSize);
    const startTime = performance.now();
    let voiceDetectedAt = 0;
    let lastVoiceAt = 0;

    pollTimer = setInterval(() => {
      if (finished || myRecSession !== activeRecSession) {
        cleanupHardware();
        return;
      }
      analyser.getFloatTimeDomainData(buf);
      const { f0, rms } = autoCorrelatePitch(buf, audioCtx.sampleRate);
      const now = performance.now();
      const t = now - startTime;

      if (rms >= 0.006) energyFrames.push({ t, rms, f0 });
      if (f0 > 0) frames.push({ t, f0, rms });

      if (rms >= 0.015 && f0 > 0) {
        if (!voiceDetectedAt) {
          voiceDetectedAt = now;
          showRecStatus('speaking', displayTarget, feedbackEl);
        }
        lastVoiceAt = now;
      } else if (voiceDetectedAt && (now - voiceDetectedAt) >= 350 && (now - lastVoiceAt) >= 1350) {
        finalizeAndAnalyze();
      }
    }, 20);
  } catch (err) {
    cleanupHardware();
    activePitchOnlyStopFn = null;
    activePitchOnlyCancelFn = null;
    hideRecStatus();
    resetActiveMicButton();
    feedbackEl.className = 'feedback-box err';
    feedbackEl.style.display = 'block';
    setUnitCardExpanded(feedbackEl, true);
    feedbackEl.textContent = 'Không thể truy cập Micro để đo cao độ. Vui lòng cấp quyền Micro cho trình duyệt và thử lại.';
  }
}
