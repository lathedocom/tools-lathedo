// =========================================================================
// AUDIO.JS - TRẠNG THÁI ỨNG DỤNG, LƯU TRỮ TIẾN ĐỘ & BỘ MÁY PHÁT ÂM (TTS)
// =========================================================================

const STORAGE_KEY = 'pinyin_master_pro_v2';

const state = {
  initial: 'b',
  final: 'a',
  tone: 1,
  speechRate: 0.95,
  audioMode: 'auto',
  selectedVoiceURI: '',
  shadowing: false,
  zhVoices: [],
  zhVoice: null,
  isRecording: false,
  recognition: null,
  recTimeout: null,
  counts: {},
  totalCorrect: 0,
  compareFilter: 'all',
  activeTab: 'studio'
};

/**
 * Tải tiến độ luyện tập và cài đặt âm thanh từ localStorage
 */
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.counts = parsed.counts || {};
      state.totalCorrect = parsed.totalCorrect || 0;
      if (parsed.audioMode) state.audioMode = parsed.audioMode;
      if (parsed.selectedVoiceURI) state.selectedVoiceURI = parsed.selectedVoiceURI;
      if (typeof parsed.shadowing === 'boolean') state.shadowing = parsed.shadowing;
    }
  } catch (e) {}
  const globalEl = document.getElementById('global-correct-count');
  if (globalEl) globalEl.textContent = state.totalCorrect;
}

/**
 * Lưu tiến độ hiện tại vào localStorage
 */
function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      counts: state.counts,
      totalCorrect: state.totalCorrect,
      audioMode: state.audioMode,
      selectedVoiceURI: state.selectedVoiceURI,
      shadowing: state.shadowing
    }));
  } catch (e) {}
}

/**
 * Tăng bộ đếm số lần phát âm đúng cho một âm tiết / mẫu câu
 */
function incrementCorrectCount(key, label = '') {
  state.counts[key] = (state.counts[key] || 0) + 1;
  state.totalCorrect += 1;
  saveProgress();
  const globalEl = document.getElementById('global-correct-count');
  if (globalEl) globalEl.textContent = state.totalCorrect;
  if (navigator.vibrate) navigator.vibrate([35, 25, 50]);
  const c = state.counts[key];
  showToast(c === 5
    ? `🏆 Thành thạo "${label || key}" (đạt 5 lần chuẩn)!`
    : `✅ Chuẩn xác! "${label || key}" (+1 • Tổng: ${c} lần)`, 'jade');
}

/**
 * Hiển thị thông báo nổi (Toast)
 */
let toastTimer = null;
function showToast(msg, type = 'dark') {
  const banner = document.getElementById('toast-banner');
  const content = document.getElementById('toast-content');
  if (!banner || !content) return;
  content.textContent = msg;
  content.className = type === 'jade'
    ? 'bg-jade-800 text-white px-4 py-2.5 rounded-2xl shadow-lg text-xs sm:text-sm font-extrabold border border-jade-500 text-center'
    : type === 'coral'
      ? 'bg-coral-700 text-white px-4 py-2.5 rounded-2xl shadow-lg text-xs sm:text-sm font-extrabold text-center'
      : 'bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-lg text-xs sm:text-sm font-extrabold text-center';
  banner.classList.remove('opacity-0');
  banner.classList.add('opacity-100');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    banner.classList.remove('opacity-100');
    banner.classList.add('opacity-0');
  }, 2600);
}

// =========================================================================
// AUDIO ENGINE: WEB SPEECH TTS + GIỌNG CHUẨN ONLINE FALLBACK
// =========================================================================
window._activeUtterance = null;

const AudioEngine = {
  onlineAudio: new Audio(),
  activeBtn: null,
  seqToken: 0,

  init() {
    this.loadVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
      setTimeout(() => this.loadVoices(), 400);
      setTimeout(() => this.loadVoices(), 1400);
    }
    this.onlineAudio.onended = () => this.clearBtnEffect();
    this.onlineAudio.onerror = () => {
      this.clearBtnEffect();
      showToast('Không thể tải giọng Online. Hãy kiểm tra mạng hoặc chuyển sang giọng Hệ thống.', 'coral');
    };
  },

  loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const all = window.speechSynthesis.getVoices() || [];
    const zhList = all.filter(v => /zh|cmn|chinese/i.test(v.lang) || /普通话|中文|Tingting|Xiaoxiao|Yunxi|Huihui/i.test(v.name));
    const priority = /Google 普通话|Tingting|Xiaoxiao|Yunxi|Huihui|Kangkang|Yaoyao|Microsoft.*Chinese/i;
    zhList.sort((a, b) => {
      const aCN = a.lang.toLowerCase().includes('cn') ? 2 : 0;
      const bCN = b.lang.toLowerCase().includes('cn') ? 2 : 0;
      const aP = priority.test(a.name) ? 3 : 0;
      const bP = priority.test(b.name) ? 3 : 0;
      return (bCN + bP) - (aCN + aP);
    });
    state.zhVoices = zhList;
    state.zhVoice = state.selectedVoiceURI
      ? (zhList.find(v => v.voiceURI === state.selectedVoiceURI) || zhList[0] || null)
      : (zhList[0] || null);
    this.renderVoiceSettingsUI();
  },

  renderVoiceSettingsUI() {
    const select = document.getElementById('voice-select-dropdown');
    const badge = document.getElementById('voice-count-badge');
    if (!select) return;
    if (!state.zhVoices.length) {
      badge.textContent = '0 giọng máy (Tự dùng Online)';
      select.innerHTML = `<option value="">Thiết bị chưa cài giọng zh-CN (Tự động dùng Online)</option>`;
    } else {
      badge.textContent = `${state.zhVoices.length} giọng zh-CN`;
      select.innerHTML = state.zhVoices.map(v =>
        `<option value="${v.voiceURI}" ${state.zhVoice && v.voiceURI === state.zhVoice.voiceURI ? 'selected' : ''}>${v.name} (${v.lang})</option>`
      ).join('');
    }
    document.querySelectorAll('.audio-mode-btn').forEach(btn => {
      const active = btn.dataset.mode === state.audioMode;
      btn.className = `audio-mode-btn min-h-[46px] px-3.5 rounded-2xl border-2 text-left flex items-center justify-between transition cursor-pointer ${
        active ? 'border-coral-600 bg-coral-50 text-coral-900' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
      }`;
    });
  },

  setBtnEffect(btnEl) {
    this.clearBtnEffect();
    if (btnEl && btnEl.classList) {
      this.activeBtn = btnEl;
      btnEl.classList.add('tts-speaking');
    }
  },

  clearBtnEffect() {
    if (this.activeBtn) {
      this.activeBtn.classList.remove('tts-speaking');
      this.activeBtn = null;
    }
  },

  stopAll() {
    this.seqToken += 1;
    this.clearBtnEffect();
    try { this.onlineAudio.pause(); this.onlineAudio.currentTime = 0; } catch (e) {}
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  },

  resolveHanzi(textOrPinyin, allowFallback = false) {
    const key = String(textOrPinyin || '').trim().toLowerCase();
    if (!key) return '';

    // Nếu là 1 âm tiết Pinyin (có hoặc không có dấu thanh): tra đúng chữ Hán theo từng thanh điệu
    if (/^[a-zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜü]+$/i.test(key)) {
      const tone = detectToneNumber(key);
      const base = stripToneMarks(key);
      if (typeof getHanziForSyllableTone === 'function') {
        const res = getHanziForSyllableTone(base, tone);
        if (res.exists) return res.hanzi;
        if (!allowFallback) return null;
        const avail = getAvailableTonesForBase(base);
        if (avail.length) return getHanziForSyllableTone(base, avail[0]).hanzi;
      }
      if (PINYIN_HANZI_DICT[key]) return PINYIN_HANZI_DICT[key];
      const normKey = base.replace(/^lve$/, 'lue').replace(/^nve$/, 'nue');
      if (allowFallback && SYLLABLE_HOMOPHONES[normKey]) return SYLLABLE_HOMOPHONES[normKey][0];
      return null;
    }

    if (PINYIN_HANZI_DICT[key]) return PINYIN_HANZI_DICT[key];
    return textOrPinyin;
  },

   playOnline(hanzi, slow = false, btnEl = null, onEnd = null, customRate = null) {
    this.setBtnEffect(btnEl);
    const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(hanzi)}&le=zh`;
    this.onlineAudio.onended = () => {
      this.clearBtnEffect();
      if (typeof onEnd === 'function') onEnd();
    };
    this.onlineAudio.src = url;
    this.onlineAudio.playbackRate = customRate || (slow ? 0.72 : (state.speechRate < 0.8 ? 0.75 : 1.0));
    const p = this.onlineAudio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.clearBtnEffect();
        showToast('Trình duyệt chặn phát Online hoặc mất mạng.', 'coral');
      });
    }
  },

  speak(textOrPinyin, { slow = false, btnEl = null, onEnd = null, allowFallback = false, rate = null } = {}) {
    const hanzi = this.resolveHanzi(textOrPinyin, allowFallback);
    if (!hanzi) {
      if (hanzi === null) {
        showToast(`Âm "${textOrPinyin}" không tồn tại trong tiếng phổ thông. Hãy chọn thanh điệu đang sáng!`, 'dark');
      }
      return;
    }
    try { this.onlineAudio.pause(); } catch (e) {}

    const useOnline = state.audioMode === 'online' ||
      (state.audioMode === 'auto' && (!('speechSynthesis' in window) || !state.zhVoices.length));

    if (useOnline || !('speechSynthesis' in window)) {
      this.playOnline(hanzi, slow, btnEl, onEnd, rate);
      return;
    }

    const doSpeak = () => {
      const utt = new SpeechSynthesisUtterance(hanzi);
      window._activeUtterance = utt;
      utt.lang = 'zh-CN';
      if (state.zhVoice) utt.voice = state.zhVoice;
      utt.rate = rate || (slow ? 0.7 : state.speechRate);
      utt.onstart = () => this.setBtnEffect(btnEl);
      utt.onend = () => {
        this.clearBtnEffect();
        window._activeUtterance = null;
        if (typeof onEnd === 'function') onEnd();
      };
      utt.onerror = () => {
        this.clearBtnEffect();
        window._activeUtterance = null;
        if (state.audioMode === 'auto') this.playOnline(hanzi, slow, btnEl, onEnd, rate);
      };
      window.speechSynthesis.speak(utt);
    };

    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
      setTimeout(doSpeak, 40);
    } else {
      doSpeak();
    }
  },

  speakSequence(items, slow = false) {
    this.stopAll();
    const myToken = this.seqToken;
    const resolved = items.map(it => this.resolveHanzi(it, false)).filter(Boolean);
    if (!resolved.length) return;
    let idx = 0;
    const next = () => {
      if (myToken !== this.seqToken) return;
      if (idx >= resolved.length) {
        this.onlineAudio.onended = () => this.clearBtnEffect();
        return;
      }
      const hanzi = resolved[idx++];
      const useOnline = state.audioMode === 'online' ||
        (state.audioMode === 'auto' && (!('speechSynthesis' in window) || !state.zhVoices.length));
      if (useOnline) {
        this.playOnline(hanzi, slow, null, () => {
          if (myToken === this.seqToken) setTimeout(next, 260);
        });
      } else {
        const utt = new SpeechSynthesisUtterance(hanzi);
        window._activeUtterance = utt;
        utt.lang = 'zh-CN';
        if (state.zhVoice) utt.voice = state.zhVoice;
        utt.rate = slow ? 0.7 : 0.88;
        utt.onend = () => {
          if (myToken === this.seqToken) setTimeout(next, 240);
        };
        window.speechSynthesis.speak(utt);
      }
    };
    next();
  }
};

function speakMandarin(textOrPinyin, slow = false, btnEl = null) {
  AudioEngine.speak(textOrPinyin, { slow, btnEl });
}

function speakAlternatingPair(a, b) {
  AudioEngine.speakSequence([a, b], false);
}

function toggleSpeechRate() {
  state.speechRate = state.speechRate >= 0.9 ? 0.7 : 0.95;
  document.getElementById('speed-label').textContent = state.speechRate === 0.95 ? '0.95x' : '0.7x';
  showToast(`Tốc độ đọc mẫu: ${state.speechRate === 0.95 ? '0.95x (Chuẩn)' : '0.7x (Chậm rõ)'}`);
}

function openAudioSettingsSheet() {
  AudioEngine.renderVoiceSettingsUI();
  const sheet = document.getElementById('audio-settings-sheet');
  sheet.classList.remove('sheet-hidden', 'pointer-events-none');
  sheet.classList.add('sheet-open');
}

function closeAudioSettingsSheet() {
  const sheet = document.getElementById('audio-settings-sheet');
  sheet.classList.remove('sheet-open');
  sheet.classList.add('sheet-hidden', 'pointer-events-none');
}

function setAudioMode(mode) {
  state.audioMode = mode;
  saveProgress();
  AudioEngine.renderVoiceSettingsUI();
  showToast(mode === 'online'
    ? 'Đã chọn: Giọng chuẩn Online'
    : mode === 'system'
      ? 'Đã chọn: Giọng hệ thống'
      : 'Đã chọn: Tự động (Hệ thống → Online)');
}

function onSelectVoice(uri) {
  state.selectedVoiceURI = uri;
  state.zhVoice = state.zhVoices.find(v => v.voiceURI === uri) || null;
  saveProgress();
}