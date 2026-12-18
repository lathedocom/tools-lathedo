// =========================================================================
// SPEECH.JS - NHẬN DIỆN GIỌNG NÓI CHẤM ĐIỂM 3 CẤP ĐỘ & GHI ÂM MEDIARECORDER
// =========================================================================

/**
 * Chuyển chuỗi chữ Hán nhận diện được sang danh sách các Pinyin có thể khớp
 */
function hanziStringToPinyinOptions(str) {
  const clean = str.replace(/[^\u4e00-\u9fa5]/g, '');
  return Array.from(clean).map(ch => ({
    ch,
    pys: HANZI_TO_PINYIN[ch] || []
  }));
}

/**
 * Đánh giá kết quả đọc đơn âm tiết theo 3 cấp độ:
 * Level 1: Khớp chính xác chữ Hán mục tiêu
 * Level 2: Khớp âm tiết đồng âm (đọc đúng âm nhưng máy ra chữ đồng âm)
 * Level 3: Chưa khớp, chỉ rõ người dùng đang đọc giống âm nào
 */
function evaluateSingleSyllable(alts, targetPinyin, targetHanzi) {
  const targetBase = stripToneMarks(targetPinyin);
  const cleanTargetHz = (targetHanzi || '').replace(/[^\u4e00-\u9fa5]/g, '');

  for (const alt of alts) {
    const cleanAlt = alt.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
    if (cleanTargetHz && cleanAlt.includes(cleanTargetHz)) {
      return { level: 1, heard: alt, heardPy: targetBase };
    }
  }
  for (const alt of alts) {
    const mapped = hanziStringToPinyinOptions(alt);
    for (const item of mapped) {
      if (item.pys.includes(targetBase)) {
        return { level: 2, heard: alt, heardPy: targetBase };
      }
    }
    if (stripToneMarks(alt) === targetBase) {
      return { level: 2, heard: alt, heardPy: targetBase };
    }
  }
  const firstAlt = alts[0] || '';
  const mappedFirst = hanziStringToPinyinOptions(firstAlt);
  const heardPyStr = mappedFirst.map(m => m.pys[0] || m.ch).join(' ') || firstAlt;
  return { level: 3, heard: firstAlt, heardPy: heardPyStr };
}

/**
 * Thông báo lỗi Micro thân thiện bằng tiếng Việt
 */
function getMicErrorMessage(errCode) {
  switch (errCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Bạn chưa cấp quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ để cho phép Micro, hoặc dùng nút Ghi âm tự nghe lại.';
    case 'no-speech':
      return 'Không nghe thấy giọng nói. Hãy đưa miệng lại gần Micro và đọc rõ ràng hơn.';
    case 'network':
      return 'Lỗi mạng khi nhận diện giọng nói. Hãy kiểm tra Internet hoặc dùng nút Ghi âm tự nghe lại.';
    case 'audio-capture':
      return 'Không tìm thấy Micro trên thiết bị của bạn.';
    default:
      return 'Chưa nhận diện được giọng nói. Hãy thử lại hoặc dùng nút "+1 Chuẩn".';
  }
}

function stopActiveSpeechRec() {
  clearTimeout(state.recTimeout);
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
  let targetPinyin = '', targetHanzi = '', storageKey = '', micBtn = null, statusEl = null;

  if (context === 'studio') {
    const base = VALID_COMBINATIONS[state.initial][state.final];
    targetPinyin = applyTone(base, state.tone);
    targetHanzi = PINYIN_HANZI_DICT[targetPinyin.toLowerCase()] || (SYLLABLE_HOMOPHONES[stripToneMarks(base)] ? SYLLABLE_HOMOPHONES[stripToneMarks(base)][0] : '');
    storageKey = targetPinyin;
    micBtn = document.getElementById('btn-studio-mic');
    statusEl = document.getElementById('studio-speech-status');
  } else if (context === 'compare' && custom) {
    targetPinyin = custom.syl;
    targetHanzi = custom.hz;
    storageKey = custom.syl;
    micBtn = document.getElementById(custom.btnId);
  } else if (context === 'phrase' && custom) {
    targetPinyin = custom.py;
    targetHanzi = custom.hz;
    storageKey = custom.id;
    micBtn = document.getElementById(custom.btnId);
  }

  if (!SpeechRec) {
    showToast('Trình duyệt không hỗ trợ nhận diện AI. Hãy dùng nút "Ghi âm tự nghe lại" ở ngay dưới!', 'dark');
    if (statusEl) {
      statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-amberTone-600 shrink-0">info</span> <span>Trình duyệt chưa hỗ trợ AI chấm điểm. Hãy bấm <strong>Ghi âm tự nghe lại</strong> để so sánh với giọng mẫu!</span>`;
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

  rec.onstart = () => {
    state.isRecording = true;
    if (micBtn) micBtn.classList.add('mic-recording');
    if (context === 'studio') document.getElementById('btn-studio-mic-label').textContent = 'Dừng';
    if (statusEl) {
      statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 animate-spin shrink-0">sync</span> <span>Đang nghe bạn đọc <strong>${targetPinyin}</strong>... (Tự dừng sau 6s)</span>`;
    }
    clearTimeout(state.recTimeout);
    state.recTimeout = setTimeout(() => {
      if (state.isRecording) stopActiveSpeechRec();
    }, 6000);
  };

  rec.onresult = (ev) => {
    const res = ev.results[ev.results.length - 1];
    const alts = Array.from(res).map(r => r.transcript.trim()).filter(Boolean);
    if (!res.isFinal) {
      if (statusEl && alts[0]) {
        statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0">graphic_eq</span> <span>Đang nghe: <strong>"${alts[0]}"</strong>...</span>`;
      }
      return;
    }
    gotFinal = true;
    clearTimeout(state.recTimeout);

    if (context === 'phrase') {
      const targetChars = targetHanzi.replace(/[^\u4e00-\u9fa5]/g, '');
      const heardChars = (alts[0] || '').replace(/[^\u4e00-\u9fa5]/g, '');
      let matchCount = 0;
      for (const ch of targetChars) {
        if (heardChars.includes(ch)) matchCount++;
      }
      const ratio = targetChars.length ? matchCount / targetChars.length : 0;
      if (ratio >= 0.75) {
        incrementCorrectCount(storageKey, targetHanzi);
        refreshAllDynamicViews();
      } else {
        if (navigator.vibrate) navigator.vibrate([70, 40, 70]);
        showToast(`Nghe được "${alts[0]}" (${Math.round(ratio * 100)}%) — Thử đọc lại "${targetHanzi}"!`, 'coral');
      }
      return;
    }

    const evalRes = evaluateSingleSyllable(alts, targetPinyin, targetHanzi);
    if (evalRes.level === 1) {
      incrementCorrectCount(storageKey, targetPinyin);
      refreshAllDynamicViews();
      if (statusEl) {
        statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-jade-600 shrink-0">verified</span> <span class="text-jade-800"><strong>Chính xác tuyệt đối! (+1)</strong> Nhận diện: "${evalRes.heard}"</span>`;
      }
    } else if (evalRes.level === 2) {
      incrementCorrectCount(storageKey, targetPinyin);
      refreshAllDynamicViews();
      if (statusEl) {
        statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-jade-600 shrink-0">check_circle</span> <span class="text-jade-800"><strong>Chuẩn âm tiết! (+1)</strong> Máy nghe đồng âm "${evalRes.heard}" — giữ đúng thanh điệu <strong>${targetPinyin}</strong> nhé!</span>`;
      }
    } else {
      if (navigator.vibrate) navigator.vibrate([70, 40, 70]);
      showToast(`Bạn đọc giống "${evalRes.heardPy}" (${evalRes.heard}) — Mục tiêu: ${targetPinyin}`, 'coral');
      if (statusEl) {
        statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0">error</span> <span class="text-coral-800">Bạn đọc giống: <strong>${evalRes.heardPy}</strong> ("${evalRes.heard}") • Mục tiêu: <strong>${targetPinyin}</strong></span>`;
      }
    }
  };

  rec.onerror = (ev) => {
    clearTimeout(state.recTimeout);
    const msg = getMicErrorMessage(ev.error);
    showToast(msg, 'coral');
    if (statusEl) {
      statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0">mic_off</span> <span>${msg}</span>`;
    }
  };

  rec.onend = () => {
    clearTimeout(state.recTimeout);
    state.isRecording = false;
    if (micBtn) micBtn.classList.remove('mic-recording');
    if (context === 'studio') document.getElementById('btn-studio-mic-label').textContent = 'Đọc thử';
    if (!gotFinal && statusEl && statusEl.textContent.includes('Đang nghe')) {
      statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-slate-500 shrink-0">graphic_eq</span> <span>Đã dừng nghe. Bấm "Đọc thử" để thử lại.</span>`;
    }
  };

  try { rec.start(); } catch (e) { stopActiveSpeechRec(); }
}

// =========================================================================
// GHI ÂM & NGHE LẠI (MEDIARECORDER)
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
    VoiceRecorder.chunks = [];
    const mr = new MediaRecorder(stream);
    VoiceRecorder.mediaRecorder = mr;

    mr.ondataavailable = e => { if (e.data.size > 0) VoiceRecorder.chunks.push(e.data); };
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      VoiceRecorder.isRec = false;
      btn.classList.remove('mic-recording');
      label.textContent = 'Ghi âm tự nghe lại (5s)';
      if (VoiceRecorder.audioUrl) URL.revokeObjectURL(VoiceRecorder.audioUrl);
      const blob = new Blob(VoiceRecorder.chunks, { type: mr.mimeType || 'audio/webm' });
      VoiceRecorder.audioUrl = URL.createObjectURL(blob);
      VoiceRecorder.audioEl.src = VoiceRecorder.audioUrl;
      playBtn.disabled = false;
      showToast('Đã ghi âm xong! Bấm "Nghe lại" để so sánh với giọng mẫu.', 'jade');
    };

    mr.start();
    VoiceRecorder.isRec = true;
    btn.classList.add('mic-recording');
    label.textContent = 'Đang ghi... (Bấm dừng)';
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