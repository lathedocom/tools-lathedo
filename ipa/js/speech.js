// ==========================================
// 5. TRẠNG THÁI ỨNG DỤNG & THỐNG KÊ ĐÚNG/TỔNG
// ==========================================
let currentChapIdx = 0;
let currentSoundIdx = 0;
let currentSampleCatIdx = 0;
let currentDrillCat = 'all';
let selectedPracticeTarget = { text: '', ipa: '' };

// Lưu thống kê { correct: number, attempts: number } cho từng âm và tổng hệ thống
let soundStats = JSON.parse(localStorage.getItem('ipa_sound_stats_v5') || '{}');
let globalStats = JSON.parse(localStorage.getItem('ipa_global_stats_v5') || '{"correct":0,"attempts":0}');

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

function speakText(text, rate = currentSpeed) {
  if (!('speechSynthesis' in window)) {
    alert('Trình duyệt của bạn chưa hỗ trợ đọc giọng nói.');
    return;
  }
  window.speechSynthesis.cancel();
  const cleanText = text.replace(/\/.*?\//g, '').replace(/[↗↘‿]/g, '').trim();
  const utter = new SpeechSynthesisUtterance(cleanText);
  utter.lang = 'en-US';
  if (selectedVoice) utter.voice = selectedVoice;
  utter.rate = rate;
  utter.pitch = 1.0;
  window.speechSynthesis.speak(utter);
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
// 10. CHẤM ĐIỂM PHÁT ÂM QUA MICRO (CẬP NHẬT ĐÚNG / TỔNG LẦN)
// ==========================================
let activeRecognition = null;

function startSpeechCheck(targetSentence, btnId, feedbackId, soundSymForStats) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const feedbackEl = document.getElementById(feedbackId);
  const micBtn = document.getElementById(btnId);

  if (!SpeechRecognition) {
    feedbackEl.className = 'feedback-box err';
    feedbackEl.style.display = 'block';
    feedbackEl.innerHTML = 'Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói. Hãy mở bằng <strong>Google Chrome</strong> hoặc <strong>Microsoft Edge</strong>.';
    return;
  }

  if (activeRecognition) {
    try { activeRecognition.abort(); } catch (e) {}
  }

  const recognition = new SpeechRecognition();
  activeRecognition = recognition;
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  const originalHtml = micBtn.innerHTML;
  micBtn.classList.add('recording');
  micBtn.innerHTML = micBtn.classList.contains('mini-icon-btn')
    ? '<span class="msr msr-sm">graphic_eq</span>'
    : '<span class="msr">graphic_eq</span> Đang nghe...';
  feedbackEl.style.display = 'none';

  recognition.onresult = (event) => {
    const rawTargetWords = targetSentence.trim().split(/\s+/);
    const cleanTargetWords = rawTargetWords.map(w => w.toLowerCase().replace(/[^a-z']/g, '')).filter(Boolean);

    let bestSpoken = event.results[0][0].transcript;
    let bestScore = -1;
    let bestMatches = [];

    for (let a = 0; a < event.results[0].length; a++) {
      const altText = event.results[0][a].transcript;
      const altWords = altText.toLowerCase().replace(/[^a-z'\s]/g, '').split(/\s+/).filter(Boolean);
      let matched = 0;
      const flags = rawTargetWords.map(origWord => {
        const norm = origWord.toLowerCase().replace(/[^a-z']/g, '');
        const ok = !norm || altWords.includes(norm);
        if (norm && ok) matched++;
        return ok;
      });
      const sc = Math.round((matched / Math.max(1, cleanTargetWords.length)) * 100);
      if (sc > bestScore) {
        bestScore = sc;
        bestSpoken = altText;
        bestMatches = flags;
      }
    }

    const isPass = bestScore >= 80;
    recordPronunciationAttempt(soundSymForStats, isPass);

    const wordBadges = rawTargetWords.map((origWord, i) =>
      `<span class="eval-word ${bestMatches[i] ? 'ok' : 'miss'}">${origWord}</span>`
    ).join('');

    const stNow = soundSymForStats ? soundStats[soundSymForStats] : null;
    const ratioNote = stNow ? ` (Tỷ lệ âm này: <strong>${stNow.correct}/${stNow.attempts}</strong>)` : '';

    feedbackEl.style.display = 'block';
    if (isPass) {
      feedbackEl.className = 'feedback-box good';
      feedbackEl.innerHTML = `
        <div><strong>Chuẩn xác (${bestScore}%)!</strong> Máy nghe được: <em>"${bestSpoken}"</em>.${ratioNote}</div>
        <div class="word-eval-list">${wordBadges}</div>
      `;
    } else if (bestScore >= 50) {
      feedbackEl.className = 'feedback-box warn';
      feedbackEl.innerHTML = `
        <div><strong>Đạt ${bestScore}% — Gần đúng rồi!</strong> Máy nghe được: <em>"${bestSpoken}"</em>.${ratioNote} Luyện lại các từ gạch đỏ:</div>
        <div class="word-eval-list">${wordBadges}</div>
      `;
    } else {
      feedbackEl.className = 'feedback-box err';
      feedbackEl.innerHTML = `
        <div><strong>Đạt ${bestScore}% — Hãy nghe chậm lại rồi đọc lại nhé!</strong> Máy nghe được: <em>"${bestSpoken}"</em>.${ratioNote}</div>
        <div class="word-eval-list">${wordBadges}</div>
      `;
    }

    // Cập nhật ngay số lần đúng/tổng trên thẻ âm mà vẫn giữ khung phản hồi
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

  recognition.onerror = (e) => {
    feedbackEl.style.display = 'block';
    feedbackEl.className = 'feedback-box err';
    if (e.error === 'no-speech') {
      feedbackEl.textContent = 'Chưa nhận diện được giọng nói. Hãy đưa micro lại gần và đọc to rõ hơn.';
    } else if (e.error === 'not-allowed') {
      feedbackEl.textContent = 'Quyền sử dụng Micro đang bị chặn. Vui lòng cấp quyền Micro trong cài đặt trình duyệt.';
    } else {
      feedbackEl.textContent = `Không thể thu âm (${e.error}). Vui lòng thử lại.`;
    }
  };

  recognition.onend = () => {
    micBtn.classList.remove('recording');
    micBtn.innerHTML = originalHtml;
    activeRecognition = null;
  };

  recognition.start();
}
