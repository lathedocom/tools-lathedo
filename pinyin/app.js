// =========================================================================
// APP.JS - ĐIỀU KHIỂN GIAO DIỆN 5 TAB ICON-DRIVEN, THỐNG KÊ & TỐI ƯU MOBILE
// =========================================================================

let studioLevel = 'basic';   // 'basic' | 'full'
let practiceSubtab = 'quiz'; // 'quiz' | 'tools'
let statsFilter = 'all';     // 'all' | 'mastered' | 'learning'
let dirtyCompare = true;
let dirtyPhrases = true;

// Bộ nhớ đệm nút bấm Thanh mẫu / Vận mẫu (O(1) khi đổi chọn, không quét lại DOM)
const initBtnMap = new Map();
const finBtnMap = new Map();
let lastActiveInit = null;
let lastActiveFin = null;
let customAnalyzeTimer = null;

// Bộ nhớ đệm DOM cho các phần tử cập nhật thường xuyên
const DOM = {};
function cacheStudioDOM() {
  DOM.displayPinyin = document.getElementById('display-pinyin');
  DOM.displayHanzi = document.getElementById('display-hanzi-hint');
  DOM.chipInit = document.getElementById('chip-init');
  DOM.chipFin = document.getElementById('chip-fin');
  DOM.chipTone = document.getElementById('chip-tone');
  DOM.physicalBadges = document.getElementById('studio-physical-badges');
  DOM.sylCount = document.getElementById('current-syl-count');
  DOM.sylBar = document.getElementById('current-syl-bar');
  DOM.sylStars = document.getElementById('current-syl-stars');
  DOM.sylBadge = document.getElementById('current-syl-badge');
  DOM.miniPinyin = document.getElementById('mini-bar-pinyin');
  DOM.miniHanzi = document.getElementById('mini-bar-hanzi');
  DOM.miniCount = document.getElementById('mini-bar-count');
  DOM.rulePill = document.getElementById('rule-pill');
  DOM.quickTip = document.getElementById('quick-tip-preview');
}

// =========================================================================
// 1. HÀM HỖ TRỢ STUDIO, HƯỚNG DẪN & BẢNG THỐNG KÊ BỘ ĐẾM
// =========================================================================
function openGuideSheet() {
  const sheet = document.getElementById('guide-sheet');
  if (!sheet) return;
  sheet.classList.remove('sheet-hidden', 'pointer-events-none');
  sheet.classList.add('sheet-open');
}

function closeGuideSheet() {
  const sheet = document.getElementById('guide-sheet');
  if (!sheet) return;
  sheet.classList.remove('sheet-open');
  sheet.classList.add('sheet-hidden', 'pointer-events-none');
}

function manualIncrementCurrent() {
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const marked = applyTone(base, state.tone);
  incrementCorrectCount(marked, marked);
  refreshAllDynamicViews();
}

function playCurrentSyllable(slow = false, btnEl = null) {
  const base = VALID_COMBINATIONS[state.initial][state.final];
  speakMandarin(applyTone(base, state.tone), slow, btnEl);
}

function playFourTonesChain() {
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const validTones = [1, 2, 3, 4].filter(t => getHanziForSyllableTone(base, t).exists);
  if (!validTones.length) return;
  const seq = validTones.map(t => applyTone(base, t));
  showToast(`Đọc các thanh có nghĩa: ${seq.join(' → ')}`, 'dark');
  AudioEngine.speakSequence(seq, false);
}

/**
 * Bật/tắt chế độ Luyện nhại theo (Shadowing: Nghe mẫu -> tự bật Micro)
 */
function toggleShadowingMode() {
  state.shadowing = !state.shadowing;
  saveProgress();
  updateShadowingUI();
  showToast(state.shadowing
    ? 'Đã bật Nhại theo: Bấm "Phát âm" sẽ nghe mẫu rồi tự bật Micro ngay!'
    : 'Đã tắt chế độ Nhại theo.', state.shadowing ? 'jade' : 'dark');
}

function updateShadowingUI() {
  const btn = document.getElementById('btn-shadowing-toggle');
  if (!btn) return;
  btn.className = `col-span-4 min-h-[46px] px-2 rounded-2xl border-2 text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer ${
    state.shadowing
      ? 'bg-coral-50 border-coral-500 text-coral-700'
      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
  }`;
}

function triggerStudioSpeech() {
  if (state.isRecording) {
    stopActiveSpeechRec();
    return;
  }
  if (state.shadowing) {
    const base = VALID_COMBINATIONS[state.initial][state.final];
    const marked = applyTone(base, state.tone);
    const statusEl = document.getElementById('studio-speech-status');
    if (statusEl) {
      statusEl.innerHTML = `<span class="material-symbols-rounded text-[18px] text-jade-600 shrink-0">volume_up</span> <span>Đang phát giọng mẫu <strong>${marked}</strong>... Chuẩn bị phát âm theo!</span>`;
    }
    AudioEngine.speak(marked, {
      slow: false,
      btnEl: document.getElementById('btn-studio-play'),
      onEnd: () => setTimeout(() => startSpeechCheck('studio'), 260)
    });
  } else {
    startSpeechCheck('studio');
  }
}

function scrollToStudioCard() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetStudioSpeechPrompt() {
  const el = document.getElementById('studio-speech-status');
  if (!el) return;
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const marked = applyTone(base, state.tone);
  el.innerHTML = `
    <span class="material-symbols-rounded text-[18px] text-coral-600 shrink-0 mt-0.5">graphic_eq</span>
    <span>Bấm "Phát âm" để chấm điểm 3 trục cho <strong id="prompt-target-syl" class="text-slate-900">${marked}</strong> hoặc ghi âm so sánh.</span>
  `;
}

function refreshAllDynamicViews() {
  updateStudioCard();
  dirtyCompare = true;
  dirtyPhrases = true;
  if (state.activeTab === 'compare') renderCompareCards();
  if (state.activeTab === 'practice' && practiceSubtab === 'tools') renderPracticePhrases();
  const statsSheet = document.getElementById('stats-sheet');
  if (statsSheet && !statsSheet.classList.contains('sheet-hidden')) {
    renderStatsSheet();
  }
}

let resetConfirmArmed = false;
let resetConfirmTimer = null;

function openStatsSheet() {
  renderStatsSheet();
  const sheet = document.getElementById('stats-sheet');
  sheet.classList.remove('sheet-hidden', 'pointer-events-none');
  sheet.classList.add('sheet-open');
}

function closeStatsSheet() {
  const sheet = document.getElementById('stats-sheet');
  sheet.classList.remove('sheet-open');
  sheet.classList.add('sheet-hidden', 'pointer-events-none');
  resetConfirmArmed = false;
  const lbl = document.getElementById('reset-stats-label');
  if (lbl) lbl.textContent = 'Đặt lại';
}

function setStatsFilter(filter) {
  statsFilter = filter;
  renderStatsSheet();
}

function renderStatsSheet() {
  const allEntries = Object.entries(state.counts).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);
  const masteredList = allEntries.filter(([, c]) => c >= 5);

  document.getElementById('stats-total-hits').textContent = state.totalCorrect;
  document.getElementById('stats-mastered-count').textContent = masteredList.length;
  document.getElementById('stats-practiced-count').textContent = allEntries.length;

  // Cập nhật trạng thái bộ lọc
  document.querySelectorAll('.stats-filter-btn').forEach(btn => {
    const active = btn.dataset.sfilter === statsFilter;
    btn.className = `stats-filter-btn min-h-[40px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer ${
      active ? 'bg-white text-coral-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;
  });

  const filtered = statsFilter === 'mastered'
    ? masteredList
    : statsFilter === 'learning'
      ? allEntries.filter(([, c]) => c < 5)
      : allEntries;

  const listEl = document.getElementById('stats-items-list');
  if (!filtered.length) {
    const emptyMsg = statsFilter === 'mastered'
      ? 'Chưa có âm nào đạt mốc thành thạo (≥5 lần). Hãy tiếp tục luyện tập!'
      : statsFilter === 'learning'
        ? 'Tuyệt vời! Không còn âm nào đang dang dở.'
        : 'Chưa có lượt phát âm đúng nào. Hãy bấm "Phát âm" hoặc "+1" để bắt đầu đếm!';
    listEl.innerHTML = `<div class="text-center py-6 px-4 text-xs font-bold text-slate-400 bg-slate-50 rounded-2xl border border-slate-200/80">${emptyMsg}</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(([key, count]) => {
    const isMastered = count >= 5;
    const pct = Math.min(100, Math.round((count / 5) * 100));
    const hz = AudioEngine.resolveHanzi(key);
    const displayHz = hz !== key ? hz : '';
    return `
      <div class="rounded-2xl p-3 border flex items-center justify-between gap-2.5 ${isMastered ? 'bg-jade-50/80 border-jade-300' : 'bg-slate-50 border-slate-200'}">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="material-symbols-rounded text-[19px] ${isMastered ? 'text-jade-600' : 'text-amberTone-600'}">${isMastered ? 'workspace_premium' : 'stars'}</span>
            <span class="text-base font-black text-slate-900 truncate">${key}</span>
            ${displayHz ? `<span class="text-sm font-bold text-slate-500 font-chinese">${displayHz}</span>` : ''}
            <span class="ml-auto text-xs font-black px-2 py-0.5 rounded-full shrink-0 ${isMastered ? 'bg-jade-600 text-white' : 'bg-amberTone-100 text-amber-950'}">
              ${count} lần
            </span>
          </div>
          <div class="w-full h-1.5 bg-white rounded-full overflow-hidden mt-2 border border-slate-200/60">
            <div class="h-full rounded-full ${isMastered ? 'bg-jade-500' : 'bg-amberTone-500'}" style="width: ${pct}%"></div>
          </div>
        </div>
        <button onclick="speakMandarin('${key.replace(/'/g, '')}', false, this)" class="w-10 h-10 rounded-xl bg-white hover:bg-jade-600 hover:text-white text-jade-700 border border-slate-200 flex items-center justify-center shrink-0 transition cursor-pointer" title="Nghe lại ${key}">
          <span class="material-symbols-rounded text-[20px]">volume_up</span>
        </button>
      </div>
    `;
  }).join('');
}

function handleResetStatsClick() {
  const btn = document.getElementById('btn-reset-stats');
  const lbl = document.getElementById('reset-stats-label');
  if (!resetConfirmArmed) {
    resetConfirmArmed = true;
    lbl.textContent = 'Bấm lại để xóa';
    btn.className = 'min-h-[40px] px-3.5 rounded-xl bg-coral-600 text-white text-xs font-extrabold flex items-center gap-1 transition cursor-pointer';
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = setTimeout(() => {
      resetConfirmArmed = false;
      lbl.textContent = 'Đặt lại';
      btn.className = 'min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-coral-50 text-slate-600 hover:text-coral-700 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer';
    }, 3500);
    return;
  }
  resetConfirmArmed = false;
  clearTimeout(resetConfirmTimer);
  state.counts = {};
  state.totalCorrect = 0;
  saveProgress();
  document.getElementById('global-correct-count').textContent = '0';
  lbl.textContent = 'Đặt lại';
  btn.className = 'min-h-[40px] px-3.5 rounded-xl bg-slate-100 hover:bg-coral-50 text-slate-600 hover:text-coral-700 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer';
  refreshAllDynamicViews();
  showToast('Đã đặt lại toàn bộ bộ đếm phát âm.', 'dark');
}

// =========================================================================
// 2. RENDER TAB 1: LỘ TRÌNH NGƯỜI MỚI BẮT ĐẦU (4 BƯỚC)
// =========================================================================
let startTabRendered = false;
function renderStartTab() {
  if (startTabRendered) return;
  startTabRendered = true;

  const tonesGrid = document.getElementById('start-tones-grid');
  if (tonesGrid) {
    tonesGrid.innerHTML = TONES.map(t => `
      <button onclick="speakMandarin('${t.demoHz}', false, this)" class="rounded-2xl bg-slate-50 hover:bg-amberTone-50 border border-slate-200 hover:border-amberTone-400 p-3.5 text-left flex flex-col justify-between gap-2 transition active:scale-[0.98] cursor-pointer">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-sm font-black text-slate-900">${t.label}</div>
            <div class="text-[11px] font-extrabold text-coral-700">${t.pitch}</div>
          </div>
          <svg viewBox="0 0 100 60" class="w-12 h-7 shrink-0 overflow-visible">
            <path d="${t.path}" fill="none" stroke="#e03131" stroke-width="7" stroke-linecap="round" />
          </svg>
        </div>
        <p class="text-[11px] font-semibold text-slate-600 leading-snug">${t.desc}</p>
        <div class="pt-2 border-t border-slate-200/80 flex items-center justify-between">
          <span class="text-sm font-black text-slate-900">${t.demoPy} <span class="font-chinese text-jade-700">${t.demoHz}</span> <span class="text-[11px] font-bold text-slate-500">(${t.demoMean})</span></span>
          <span class="material-symbols-rounded text-[20px] text-jade-600">volume_up</span>
        </div>
      </button>
    `).join('');
  }

  const vowelsGrid = document.getElementById('start-vowels-grid');
  if (vowelsGrid) {
    vowelsGrid.innerHTML = BEGINNER_SIMPLE_FINALS.map(v => `
      <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col justify-between gap-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-baseline gap-2">
            <span class="text-3xl font-black text-slate-900">${v.fin}</span>
            <span class="text-xs font-extrabold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">${v.ipa}</span>
          </div>
          <button onclick="speakMandarin('${v.hz}', false, this)" class="min-h-[44px] px-3.5 rounded-xl bg-jade-600 hover:bg-jade-700 active:scale-95 text-white text-xs font-black flex items-center gap-1 transition cursor-pointer">
            <span class="material-symbols-rounded text-[19px]">volume_up</span>
            Nghe ${v.py}
          </button>
        </div>
        <div class="space-y-1 text-xs text-slate-700 leading-relaxed">
          <div><strong class="text-slate-900">Môi:</strong> ${v.lips}</div>
          <div><strong class="text-slate-900">Lưỡi:</strong> ${v.tongue}</div>
        </div>
        <div class="rounded-xl bg-blue-50/70 border border-blue-200/70 px-3 py-2 text-[11px] font-bold text-blue-950 flex items-start gap-1.5">
          <span class="material-symbols-rounded text-[16px] text-blue-600 shrink-0 mt-0.5">tips_and_updates</span>
          <span>${v.tip}</span>
        </div>
      </div>
    `).join('');
  }

  const roadmapGrid = document.getElementById('start-roadmap-grid');
  if (roadmapGrid) {
    roadmapGrid.innerHTML = BEGINNER_INITIAL_ROADMAP.map(g => `
      <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-coral-100 text-coral-800">${g.step}</span>
            <span class="text-[11px] font-extrabold text-slate-500">${g.level}</span>
          </div>
          <h4 class="text-sm font-black text-slate-900">${g.title}</h4>
          <div class="flex flex-wrap gap-1.5 my-2">
            ${g.items.map(it => `<span class="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-sm font-black text-slate-800">${it}</span>`).join('')}
          </div>
          <p class="text-xs font-semibold text-slate-600 leading-relaxed">${g.cue}</p>
        </div>
        <div class="flex items-center gap-2 pt-1">
          <button onclick="speakMandarin('${g.demoHz}', false, this)" class="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-jade-50 border border-slate-200 hover:border-jade-400 text-jade-800 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer">
            <span class="material-symbols-rounded text-[19px]">volume_up</span> Nghe mẫu
          </button>
          <button onclick="jumpToPractice('${g.startInit}', '${g.startFin}')" class="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-900 active:scale-95 text-white text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer">
            <span>Luyện nhóm này</span>
            <span class="material-symbols-rounded text-[17px]">arrow_forward</span>
          </button>
        </div>
      </div>
    `).join('');
  }
}

function jumpToPractice(init, fin) {
  const isBasicInit = INITIAL_GROUPS.some(g => g.basic && g.items.includes(init));
  const isBasicFin = FINAL_GROUPS.some(g => g.basic && g.items.includes(fin));
  studioLevel = (isBasicInit && isBasicFin) ? 'basic' : 'full';
  state.initial = init;
  state.final = fin;
  state.tone = 1;
  buildInitialsDOM();
  buildFinalsDOM();
  updateLevelToggleUI();
  updateSelectionStyles();
  updateStudioCard();
  switchTab('studio');
  playCurrentSyllable(false);
}

// =========================================================================
// 3. RENDER TAB 2: BẢNG GHÉP ÂM CHUẨN (CHẾ ĐỘ CƠ BẢN / ĐẦY ĐỦ)
// =========================================================================
function setStudioLevel(level) {
  studioLevel = level;
  if (level === 'basic') {
    const basicInits = INITIAL_GROUPS.filter(g => g.basic).flatMap(g => g.items);
    const basicFins = FINAL_GROUPS.filter(g => g.basic).flatMap(g => g.items);
    if (!basicInits.includes(state.initial)) state.initial = 'b';
    if (!basicFins.includes(state.final)) state.final = 'a';
  }
  ensureValidFinal();
  buildInitialsDOM();
  buildFinalsDOM();
  updateLevelToggleUI();
  updateSelectionStyles();
  updateStudioCard();
}

function updateLevelToggleUI() {
  const btnBasic = document.getElementById('btn-level-basic');
  const btnFull = document.getElementById('btn-level-full');
  if (!btnBasic || !btnFull) return;
  btnBasic.className = `min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1 transition cursor-pointer ${
    studioLevel === 'basic' ? 'bg-white text-jade-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`;
  btnFull.className = `min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1 transition cursor-pointer ${
    studioLevel === 'full' ? 'bg-white text-coral-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`;
}

function ensureValidFinal() {
  const validMap = VALID_COMBINATIONS[state.initial];
  if (!validMap[state.final]) {
    state.final = Object.keys(validMap)[0];
  }
}

function ensureValidTone() {
  const base = VALID_COMBINATIONS[state.initial][state.final];
  if (!getHanziForSyllableTone(base, state.tone).exists) {
    const avail = getAvailableTonesForBase(base);
    if (avail.length) state.tone = avail[0];
  }
}

function renderToneSelector() {
  const grid = document.getElementById('tone-selector-grid');
  const base = VALID_COMBINATIONS[state.initial][state.final];
  grid.innerHTML = TONES.map(t => {
    const exists = getHanziForSyllableTone(base, t.id).exists;
    const active = t.id === state.tone && exists;
    if (!exists) {
      return `
        <button data-tone="${t.id}" disabled class="tone-btn min-h-[72px] p-1.5 rounded-2xl border border-slate-100 bg-slate-50/70 text-slate-300 opacity-50 flex flex-col items-center justify-center cursor-not-allowed" title="Âm ${base} không có ${t.label.toLowerCase()} trong tiếng phổ thông">
          <svg viewBox="0 0 100 60" class="w-11 h-7 overflow-visible opacity-40">
            <path d="${t.path}" fill="none" stroke="#94a3b8" stroke-width="7" stroke-linecap="round" />
          </svg>
          <span class="text-[11px] font-bold leading-none mt-1">Không có</span>
        </button>
      `;
    }
    return `
      <button data-tone="${t.id}" class="tone-btn min-h-[72px] p-1.5 rounded-2xl border-2 flex flex-col items-center justify-center transition active:scale-95 cursor-pointer ${
        active ? 'bg-amberTone-50 border-amberTone-500 text-amber-950' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-amberTone-400'
      }">
        <svg viewBox="0 0 100 60" class="w-11 h-7 overflow-visible">
          <path d="${t.path}" fill="none" stroke="${active ? '#e03131' : '#64748b'}" stroke-width="7" stroke-linecap="round" />
        </svg>
        <span class="text-xs font-black leading-none mt-1">${t.id === 0 ? 'Nhẹ' : `Thanh ${t.id}`}</span>
      </button>
    `;
  }).join('');
}

function buildInitialsDOM() {
  const container = document.getElementById('initials-container');
  const groups = studioLevel === 'basic' ? INITIAL_GROUPS.filter(g => g.basic) : INITIAL_GROUPS;
  const frag = document.createDocumentFragment();
  initBtnMap.clear();
  lastActiveInit = null;

  groups.forEach(g => {
    const row = document.createElement('div');
    row.className = 'flex flex-wrap items-center gap-2';
    row.innerHTML = `
      <div class="w-full sm:w-44 shrink-0 flex items-center gap-1.5 text-xs font-extrabold text-slate-500">
        <span class="material-symbols-rounded text-[17px] text-coral-500">${g.icon}</span>
        <span>${g.name}</span>
      </div>
      <div class="flex flex-wrap gap-2">
        ${g.items.map(init => `
          <button data-init="${init}" class="init-btn min-w-[52px] min-h-[50px] px-3.5 rounded-2xl text-base font-extrabold border-2 flex items-center justify-center gap-0.5 transition active:scale-95 cursor-pointer">
            <span>${init}</span>
            ${ASPIRATED_SET.has(init) ? `<span class="material-symbols-rounded text-[15px] asp-icon">air</span>` : ''}
          </button>
        `).join('')}
      </div>
    `;
    row.querySelectorAll('.init-btn').forEach(btn => initBtnMap.set(btn.dataset.init, btn));
    frag.appendChild(row);
  });
  container.innerHTML = '';
  container.appendChild(frag);
}

function buildFinalsDOM() {
  const container = document.getElementById('finals-container');
  const groups = studioLevel === 'basic' ? FINAL_GROUPS.filter(g => g.basic) : FINAL_GROUPS;
  const frag = document.createDocumentFragment();
  finBtnMap.clear();
  lastActiveFin = null;

  groups.forEach(g => {
    const row = document.createElement('div');
    row.className = 'flex flex-wrap items-center gap-2';
    row.innerHTML = `
      <span class="w-full sm:w-44 shrink-0 text-xs font-extrabold text-slate-500">${g.name}</span>
      <div class="flex flex-wrap gap-2">
        ${g.items.map(fin => `
          <button data-fin="${fin}" class="fin-btn min-w-[52px] min-h-[48px] px-3 rounded-2xl text-sm font-extrabold border-2 transition active:scale-95 cursor-pointer">
            ${FINAL_DISPLAY_LABEL[fin] || fin}
          </button>
        `).join('')}
      </div>
    `;
    row.querySelectorAll('.fin-btn').forEach(btn => finBtnMap.set(btn.dataset.fin, btn));
    frag.appendChild(row);
  });
  container.innerHTML = '';
  container.appendChild(frag);
}

function styleInitBtn(btn, active) {
  if (!btn) return;
  const asp = ASPIRATED_SET.has(btn.dataset.init);
  btn.className = `init-btn min-w-[52px] min-h-[50px] px-3.5 rounded-2xl text-base font-extrabold border-2 flex items-center justify-center gap-0.5 transition active:scale-95 cursor-pointer ${
    active ? 'bg-coral-600 text-white border-coral-600 shadow-xs'
    : asp ? 'bg-amberTone-50 text-slate-800 border-amberTone-400/50 hover:border-coral-400'
    : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-coral-400'
  }`;
  const icon = btn.querySelector('.asp-icon');
  if (icon) icon.className = `material-symbols-rounded text-[15px] asp-icon ${active ? 'text-white' : 'text-coral-600'}`;
}

function updateSelectionStyles() {
  const validMap = VALID_COMBINATIONS[state.initial];

  if (lastActiveInit === null) {
    initBtnMap.forEach((btn, init) => styleInitBtn(btn, init === state.initial));
  } else if (lastActiveInit !== state.initial) {
    styleInitBtn(initBtnMap.get(lastActiveInit), false);
    styleInitBtn(initBtnMap.get(state.initial), true);
  }
  lastActiveInit = state.initial;

  finBtnMap.forEach((btn, fin) => {
    const isValid = Boolean(validMap[fin]);
    const active = fin === state.final;
    const prevState = btn.dataset.vstate;
    const nextState = !isValid ? 'd' : active ? 'a' : 'n';
    if (prevState === nextState) return;
    btn.dataset.vstate = nextState;
    btn.disabled = !isValid;
    if (!isValid) {
      btn.className = 'fin-btn min-w-[52px] min-h-[48px] px-3 rounded-2xl text-sm font-bold border border-slate-100 bg-slate-50 text-slate-300 opacity-50 cursor-not-allowed';
    } else if (active) {
      btn.className = 'fin-btn min-w-[52px] min-h-[48px] px-3 rounded-2xl text-sm font-extrabold border-2 bg-jade-600 text-white border-jade-600 shadow-xs transition active:scale-95 cursor-pointer';
    } else {
      btn.className = 'fin-btn min-w-[52px] min-h-[48px] px-3 rounded-2xl text-sm font-extrabold border-2 bg-slate-50 text-slate-700 border-slate-200 hover:border-jade-500 transition active:scale-95 cursor-pointer';
    }
  });
  lastActiveFin = state.final;
}

function updateStudioCard() {
  ensureValidFinal();
  ensureValidTone();
  renderToneSelector();
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const marked = applyTone(base, state.tone);
  const toneRes = getHanziForSyllableTone(base, state.tone);
  const hanzi = toneRes.hanzi;

  DOM.displayPinyin.textContent = marked;
  DOM.displayHanzi.textContent = hanzi ? `${hanzi} (${marked})` : `Âm tiết: ${marked}`;
  const promptEl = document.getElementById('prompt-target-syl');
  if (promptEl) promptEl.textContent = marked;

  DOM.chipInit.textContent = state.initial;
  DOM.chipFin.textContent = state.final;
  DOM.chipTone.textContent = state.tone === 0 ? 'nhẹ' : state.tone;

  // Hiển thị 3 thẻ khẩu hình vật lý ngay trên thẻ âm tiết (Icon-Driven)
  const art = INITIAL_ARTICULATION[state.initial];
  if (art && DOM.physicalBadges) {
    DOM.physicalBadges.innerHTML = `
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-700">
        <span class="material-symbols-rounded text-[14px] text-blue-600">record_voice_over</span>
        <strong>${art.ipa}</strong>
      </span>
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-slate-700">
        <span class="material-symbols-rounded text-[14px] text-jade-600">face</span>
        ${art.place}
      </span>
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border ${ASPIRATED_SET.has(state.initial) ? 'text-coral-700 border-coral-200 bg-coral-50/70' : 'bg-white border-slate-200 text-slate-700'}">
        <span class="material-symbols-rounded text-[14px] ${ASPIRATED_SET.has(state.initial) ? 'text-coral-600' : 'text-slate-500'}">air</span>
        ${art.air}
      </span>
    `;
  }

  // Cập nhật bộ đếm to rõ, 5 ngôi sao & thanh tiến độ 0/5
  const count = state.counts[marked] || 0;
  DOM.sylCount.textContent = count;
  if (DOM.sylStars) {
    const filled = Math.min(5, count);
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      starsHtml += `<span class="material-symbols-rounded text-[19px] ${i <= filled ? (count >= 5 ? 'text-jade-600' : 'text-amberTone-500') : 'text-slate-300'}">${i <= filled ? 'star' : 'star_outline'}</span>`;
    }
    DOM.sylStars.innerHTML = starsHtml;
  }
  if (DOM.sylBadge) {
    DOM.sylBadge.textContent = count >= 5 ? 'Thành thạo ✓' : count > 0 ? `Còn ${5 - count} lần` : 'Chưa luyện';
    DOM.sylBadge.className = `text-[10px] font-extrabold ${count >= 5 ? 'text-jade-700' : 'text-slate-500'}`;
  }
  if (DOM.sylBar) {
    const pct = Math.min(100, Math.round((count / 5) * 100));
    DOM.sylBar.style.width = `${pct}%`;
    DOM.sylBar.className = `h-full rounded-full transition-all duration-300 ${count >= 5 ? 'bg-jade-500' : 'bg-amberTone-500'}`;
  }

  // Đồng bộ thanh điều khiển nổi mini trên Mobile
  if (DOM.miniPinyin) DOM.miniPinyin.textContent = marked;
  if (DOM.miniHanzi) DOM.miniHanzi.textContent = hanzi || '';
  if (DOM.miniCount) DOM.miniCount.textContent = count;

  let ruleText = 'Tổ hợp chuẩn phổ thông';
  if (['j', 'q', 'x', 'y'].includes(state.initial) && state.final.includes('ü')) {
    ruleText = 'Quy tắc: j/q/x/y + ü bỏ 2 chấm';
  } else if (['b', 'p', 'm', 'f'].includes(state.initial) && state.final === 'o') {
    ruleText = 'Lưu ý: Có âm lướt tròn môi [u] nhẹ';
  } else if (['iu', 'ui', 'un'].includes(state.final)) {
    ruleText = `Viết tắt của ${FINAL_DISPLAY_LABEL[state.final]}`;
  } else if (ASPIRATED_SET.has(state.initial)) {
    ruleText = `Âm bật hơi mạnh (${state.initial})`;
  }
  DOM.rulePill.innerHTML = `<span class="material-symbols-rounded text-[16px]">check_circle</span> ${ruleText}`;

  DOM.quickTip.textContent = art
    ? `Khẩu hình "${state.initial}" ${art.ipa}: ${art.guide}`
    : 'Xem chi tiết khẩu hình môi, lưỡi & mẹo kiểm tra...';

  // Cập nhật lại đường mẫu thanh điệu trên canvas nếu biểu đồ đang mở
  if (typeof PitchAnalyzer !== 'undefined') {
    PitchAnalyzer.targetTone = state.tone;
    PitchAnalyzer.points = [];
    PitchAnalyzer.drawFrame();
  }
}

function prevValidFinal() {
  const keys = Object.keys(VALID_COMBINATIONS[state.initial]);
  const idx = keys.indexOf(state.final);
  state.final = keys[(idx - 1 + keys.length) % keys.length];
  updateSelectionStyles();
  updateStudioCard();
  resetStudioSpeechPrompt();
  playCurrentSyllable(false);
}

function nextValidFinal() {
  const keys = Object.keys(VALID_COMBINATIONS[state.initial]);
  const idx = keys.indexOf(state.final);
  state.final = keys[(idx + 1) % keys.length];
  updateSelectionStyles();
  updateStudioCard();
  resetStudioSpeechPrompt();
  playCurrentSyllable(false);
}

function openArticulationSheet() {
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const marked = applyTone(base, state.tone);
  const initArt = INITIAL_ARTICULATION[state.initial];
  const finArt = FINAL_ARTICULATION[state.final];
  const toneObj = TONES.find(t => t.id === state.tone) || TONES[0];

  document.getElementById('sheet-title').innerHTML = `
    <span class="material-symbols-rounded text-coral-600">tips_and_updates</span>
    Khẩu hình chuẩn: <span class="text-coral-700">${marked}</span>
  `;
  document.getElementById('sheet-body').innerHTML = `
    <div class="p-3.5 rounded-2xl bg-coral-50/70 border border-coral-200/80 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-black text-coral-800 uppercase">1. Thanh mẫu "${state.initial}"</span>
        ${initArt ? `<span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-coral-700 border border-coral-200">${initArt.ipa} • ${initArt.voice}</span>` : ''}
      </div>
      ${initArt ? `
        <div class="text-xs font-bold text-slate-700"><strong>Vị trí:</strong> ${initArt.place} • <strong>Luồng hơi:</strong> ${initArt.air}</div>
        <p class="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">${initArt.guide}</p>
        <div class="text-xs font-extrabold text-blue-900 bg-white/80 rounded-xl p-2 border border-coral-200/60">✅ Tự kiểm tra: ${initArt.check}</div>
      ` : ''}
    </div>
    <div class="p-3.5 rounded-2xl bg-jade-50/70 border border-jade-200/80 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-black text-jade-800 uppercase">2. Vận mẫu "${state.final}"</span>
        ${finArt ? `<span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-jade-800 border border-jade-200">${finArt.ipa}</span>` : ''}
      </div>
      <p class="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">${finArt ? finArt.guide : 'Lướt mượt liên tiếp qua từng nguyên âm trong vần, giữ khẩu hình rõ ràng đến cuối âm tiết.'}</p>
    </div>
    <div class="p-3.5 rounded-2xl bg-amberTone-50/80 border border-amberTone-400/50 space-y-1">
      <div class="text-xs font-black text-amber-900 uppercase">3. ${toneObj.label} (${toneObj.pitch})</div>
      <p class="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">${toneObj.desc}</p>
    </div>
    <button onclick="playCurrentSyllable(true, this)" class="w-full min-h-[50px] rounded-2xl bg-jade-600 hover:bg-jade-700 active:scale-95 text-white font-extrabold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer">
      <span class="material-symbols-rounded text-[21px]">slow_motion_video</span>
      Nghe chậm (0.7x) âm "${marked}"
    </button>
  `;
  const sheet = document.getElementById('articulation-sheet');
  sheet.classList.remove('sheet-hidden', 'pointer-events-none');
  sheet.classList.add('sheet-open');
}

function closeArticulationSheet() {
  const sheet = document.getElementById('articulation-sheet');
  sheet.classList.remove('sheet-open');
  sheet.classList.add('sheet-hidden', 'pointer-events-none');
}

// =========================================================================
// 4. RENDER TAB 3 (QUY TẮC) & TAB 4 (SO SÁNH)
// =========================================================================
let rulesRendered = false;
function renderRulesTab() {
  if (rulesRendered) return;
  rulesRendered = true;

  document.getElementById('whole-syllables-grid').innerHTML = WHOLE_SYLLABLES.map(item => `
    <button onclick="speakMandarin('${item.hz}', false, this)" class="min-h-[78px] p-2.5 rounded-2xl bg-slate-50 hover:bg-coral-50 border border-slate-200 hover:border-coral-300 text-center flex flex-col items-center justify-center transition active:scale-95 cursor-pointer">
      <span class="text-base font-black text-slate-900 leading-none">${item.py}</span>
      <span class="text-xs font-bold text-coral-700 font-chinese mt-1">${item.hz}</span>
      <span class="text-[10px] font-bold text-slate-500 mt-0.5 leading-tight">${item.note}</span>
    </button>
  `).join('');

  document.getElementById('tone-sandhi-grid').innerHTML = TONE_SANDHI_CARDS.map(card => `
    <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
      <h3 class="text-sm font-black text-slate-900">${card.title}</h3>
      <p class="text-xs font-semibold text-slate-600 leading-relaxed">${card.desc}</p>
      <div class="space-y-2">
        ${card.examples.map(ex => `
          <button onclick="speakMandarin('${ex.hz}', false, this)" class="w-full min-h-[48px] px-3 py-2 rounded-xl bg-white hover:bg-jade-50 border border-slate-200 hover:border-jade-400 flex items-center justify-between gap-2 text-left transition cursor-pointer">
            <div>
              <span class="text-sm font-black text-slate-900 font-chinese">${ex.hz}</span>
              <span class="text-xs font-bold text-slate-400 ml-1.5 line-through">${ex.write}</span>
              <span class="text-xs font-black text-jade-700 ml-1">→ ${ex.read}</span>
              <div class="text-[11px] font-bold text-slate-500">${ex.mean}</div>
            </div>
            <span class="material-symbols-rounded text-jade-600 text-[22px] shrink-0">volume_up</span>
          </button>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function renderCompareCards() {
  const grid = document.getElementById('compare-cards-grid');
  if (!grid) return;
  dirtyCompare = false;
  const filtered = state.compareFilter === 'all'
    ? COMPARE_CARDS
    : COMPARE_CARDS.filter(c => c.category === state.compareFilter);

  grid.innerHTML = filtered.map(card => {
    const fbId = `cmp-fb-${card.id}`;
    return `
      <div class="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-3 cv-auto">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="text-[10px] font-black uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-coral-50 text-coral-700 border border-coral-200">${card.badge}</span>
            <h3 class="text-base font-black text-slate-900 mt-1">${card.title}</h3>
          </div>
          <button onclick="speakAlternatingPair('${card.pair[0].hz}', '${card.pair[1].hz}')" class="min-h-[46px] px-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer shrink-0">
            <span class="material-symbols-rounded text-[19px] text-jade-700">compare_arrows</span>
            Nghe A↔B
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          ${card.pair.map((p, i) => {
            const cnt = state.counts[p.syl] || 0;
            const btnId = `cmp-mic-${card.id}-${i}`;
            return `
              <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 flex flex-col justify-between gap-2">
                <div>
                  <div class="flex items-center justify-between gap-1">
                    <span class="text-2xl font-black text-slate-900">${p.syl}</span>
                    <span class="text-xs font-black px-2 py-0.5 rounded-full ${cnt >= 5 ? 'bg-jade-600 text-white' : 'bg-amberTone-100 text-amber-950'}">${cnt} lần</span>
                  </div>
                  <div class="text-xs font-extrabold text-slate-700 mt-0.5"><span class="font-chinese">${p.hz}</span> • ${p.mean}</div>
                  <div class="text-[11px] font-black text-coral-700 mt-1">${p.tag}</div>
                  <p class="text-[11px] font-semibold text-slate-600 mt-1 leading-snug">${p.note}</p>
                </div>
                <div class="flex items-center gap-1.5 pt-1">
                  <button onclick="speakMandarin('${p.hz}', false, this)" class="flex-1 min-h-[44px] rounded-xl bg-jade-600 hover:bg-jade-700 active:scale-95 text-white text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer">
                    <span class="material-symbols-rounded text-[19px]">volume_up</span> Nghe
                  </button>
                  <button id="${btnId}" onclick="startSpeechCheck('compare', { syl: '${p.syl}', hz: '${p.hz}', btnId: '${btnId}', fbId: '${fbId}' })" class="min-h-[44px] px-3 rounded-xl bg-coral-600 hover:bg-coral-700 active:scale-95 text-white flex items-center justify-center transition cursor-pointer" title="Phát âm ${p.syl}">
                    <span class="material-symbols-rounded text-[20px]">mic</span>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div id="${fbId}" class="hidden rounded-2xl bg-slate-50 border border-slate-200 p-3 text-xs"></div>

        <div class="rounded-2xl bg-blue-50/70 border border-blue-200/70 px-3.5 py-2.5 text-xs font-bold text-blue-950">
          💡 ${card.tip}
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// 5. TAB 5A: LUYỆN NGHE PHẢN XẠ (QUIZ)
// =========================================================================
const quizState = {
  topic: 'tones',
  currentOptions: [],
  answer: null,
  answered: false,
  streak: 0,
  correct: 0,
  total: 0
};

function nextQuizQuestion() {
  const pools = quizState.topic === 'mixed'
    ? [...QUIZ_BANK.tones, ...QUIZ_BANK.aspirated, ...QUIZ_BANK.confused, ...QUIZ_BANK.nasals]
    : QUIZ_BANK[quizState.topic];

  const group = pools[Math.floor(Math.random() * pools.length)];
  quizState.currentOptions = [...group].sort(() => Math.random() - 0.5);
  quizState.answer = quizState.currentOptions[Math.floor(Math.random() * quizState.currentOptions.length)];
  quizState.answered = false;

  const banner = document.getElementById('quiz-result-banner');
  banner.classList.add('hidden');

  document.getElementById('quiz-choices-grid').innerHTML = quizState.currentOptions.map((opt, idx) => `
    <button onclick="answerQuiz(${idx})" id="quiz-opt-${idx}" class="min-h-[84px] p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border-2 border-slate-200 flex flex-col items-center justify-center transition active:scale-95 cursor-pointer">
      <span class="text-2xl sm:text-3xl font-black text-slate-900">${opt.py}</span>
      <span class="text-xs font-bold text-slate-400 font-chinese mt-0.5">${opt.hz}</span>
    </button>
  `).join('');

  playQuizQuestion(false);
}

function playQuizQuestion(slow = false, btnEl = null) {
  if (quizState.answer) {
    speakMandarin(quizState.answer.hz, slow, btnEl);
  }
}

function answerQuiz(idx) {
  if (quizState.answered) return;
  quizState.answered = true;
  quizState.total += 1;

  const chosen = quizState.currentOptions[idx];
  const isRight = chosen.py === quizState.answer.py;
  const banner = document.getElementById('quiz-result-banner');
  banner.classList.remove('hidden');

  quizState.currentOptions.forEach((opt, i) => {
    const btn = document.getElementById(`quiz-opt-${i}`);
    if (opt.py === quizState.answer.py) {
      btn.className = 'min-h-[84px] p-3.5 rounded-2xl bg-jade-50 border-2 border-jade-600 flex flex-col items-center justify-center';
    } else if (i === idx) {
      btn.className = 'min-h-[84px] p-3.5 rounded-2xl bg-coral-50 border-2 border-coral-600 flex flex-col items-center justify-center';
    }
  });

  if (isRight) {
    quizState.correct += 1;
    quizState.streak += 1;
    banner.className = 'rounded-2xl p-3.5 border mb-4 text-xs sm:text-sm font-bold bg-jade-50 border-jade-300 text-jade-900';
    banner.innerHTML = `✅ Chính xác! Đáp án là <strong>${quizState.answer.py}</strong> (${quizState.answer.hz}).`;
  } else {
    quizState.streak = 0;
    banner.className = 'rounded-2xl p-3.5 border mb-4 text-xs sm:text-sm font-bold bg-coral-50 border-coral-300 text-coral-900';
    banner.innerHTML = `❌ Chưa đúng! Bạn chọn <strong>${chosen.py}</strong> — Đáp án đúng là <strong>${quizState.answer.py}</strong> (${quizState.answer.hz}).`;
  }

  document.getElementById('quiz-streak-val').textContent = quizState.streak;
  document.getElementById('quiz-accuracy-val').textContent = `${quizState.correct}/${quizState.total}`;
}

// =========================================================================
// 6. TAB 5B: CHUYỂN ĐỔI PINYIN, PHÂN TÍCH BIẾN ĐIỆU & ĐỌC CÂU
// =========================================================================
function debouncedAnalyzeCustomPinyin() {
  clearTimeout(customAnalyzeTimer);
  customAnalyzeTimer = setTimeout(analyzeCustomPinyin, 120);
}

function analyzeCustomPinyin() {
  const input = document.getElementById('custom-pinyin-input').value;
  const converted = convertNumberedPinyin(input);
  const rawTokens = converted.split(/[\s,!.?;:，。！？；：]+/).filter(Boolean);

  const syllables = [];
  rawTokens.forEach(tk => {
    tk.split("'").filter(Boolean).forEach(sub => syllables.push(sub));
  });

  const warnings = [];
  for (let i = 0; i < syllables.length - 1; i++) {
    const cur = syllables[i];
    const nxt = syllables[i + 1];
    const curBase = stripToneMarks(cur);
    const curTone = detectToneNumber(cur);
    const nxtTone = detectToneNumber(nxt);

    if (curTone === 3 && nxtTone === 3) {
      warnings.push(`• <strong>${cur} + ${nxt}</strong> (3+3): Đổi âm đầu thành thanh 2 → <strong>${applyTone(curBase, 2)} ${nxt}</strong>.`);
    } else if (curBase === 'bu' && curTone === 4 && nxtTone === 4) {
      warnings.push(`• <strong>${cur} + ${nxt}</strong> (bù + thanh 4): Đổi thành thanh 2 → <strong>bú ${nxt}</strong>.`);
    } else if (curBase === 'yi' && curTone === 1 && nxtTone === 4) {
      warnings.push(`• <strong>${cur} + ${nxt}</strong> (yī + thanh 4): Đổi thành thanh 2 → <strong>yí ${nxt}</strong>.`);
    } else if (curBase === 'yi' && curTone === 1 && [1, 2, 3].includes(nxtTone)) {
      warnings.push(`• <strong>${cur} + ${nxt}</strong> (yī + thanh ${nxtTone}): Đổi thành thanh 4 → <strong>yì ${nxt}</strong>.`);
    }
  }

  const warnBox = document.getElementById('sandhi-warnings-box');
  if (warnings.length) {
    warnBox.classList.remove('hidden');
    warnBox.innerHTML = `<div class="font-black text-amber-950 flex items-center gap-1"><span class="material-symbols-rounded text-[17px]">warning</span> Phát hiện quy tắc Biến Điệu trong câu:</div>` + warnings.map(w => `<div>${w}</div>`).join('');
  } else {
    warnBox.classList.add('hidden');
  }

  const tokensBox = document.getElementById('custom-pinyin-tokens');
  tokensBox.innerHTML = syllables.map(s => `
    <button onclick="speakMandarin('${s.replace(/'/g, '')}', false, this)" class="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-jade-50 border border-slate-200 hover:border-jade-400 text-sm font-black text-slate-800 flex items-center gap-1 transition cursor-pointer">
      <span class="material-symbols-rounded text-[18px] text-jade-600">volume_up</span>
      ${s}
    </button>
  `).join('');
}

function applyConvertedToTextarea() {
  const ta = document.getElementById('custom-pinyin-input');
  ta.value = convertNumberedPinyin(ta.value);
  analyzeCustomPinyin();
  showToast('Đã chuyển sang Pinyin có dấu thanh chuẩn!', 'jade');
}

function speakCustomPhrase(btnEl = null) {
  const converted = convertNumberedPinyin(document.getElementById('custom-pinyin-input').value);
  const syllables = [];
  converted.split(/[\s,!.?;:，。！？；：]+/).filter(Boolean).forEach(tk => {
    tk.split("'").filter(Boolean).forEach(sub => syllables.push(sub));
  });
  if (!syllables.length) return;
  const hanziPhrase = syllables.map(s => AudioEngine.resolveHanzi(s, true) || s).join('');
  AudioEngine.speak(hanziPhrase, { btnEl, allowFallback: true });
}

function startCustomSentenceCheck() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const fb = document.getElementById('custom-sentence-feedback');
  const btn = document.getElementById('btn-custom-sentence-mic');

  if (!SpeechRec) {
    showToast('Trình duyệt không hỗ trợ nhận diện giọng nói Web Speech.', 'coral');
    return;
  }
  if (state.isRecording) {
    stopActiveSpeechRec();
    return;
  }

  const converted = convertNumberedPinyin(document.getElementById('custom-pinyin-input').value);
  const targetSyls = [];
  converted.split(/[\s,!.?;:，。！？；：]+/).filter(Boolean).forEach(tk => {
    tk.split("'").filter(Boolean).forEach(sub => {
      const base = stripToneMarks(sub);
      if (base) targetSyls.push({ raw: sub, base });
    });
  });
  if (!targetSyls.length) return;

  AudioEngine.stopAll();
  const rec = new SpeechRec();
  state.recognition = rec;
  rec.lang = 'zh-CN';
  rec.interimResults = false;
  rec.maxAlternatives = 3;

  rec.onstart = () => {
    state.isRecording = true;
    btn.classList.add('mic-recording');
    fb.classList.remove('hidden');
    fb.innerHTML = `<div class="font-bold text-coral-700 flex items-center gap-1.5"><span class="material-symbols-rounded text-[18px] animate-spin">sync</span> Đang nghe bạn phát âm cả câu...</div>`;
  };

  rec.onresult = (ev) => {
    const heardText = ev.results[0][0].transcript || '';
    const heardItems = hanziStringToPinyinOptions(heardText);
    const heardPool = heardItems.flatMap(h => h.pys);

    let hits = 0;
    const missed = [];
    const chipsHtml = targetSyls.map(t => {
      const ok = heardPool.includes(t.base);
      if (ok) hits++;
      else missed.push(t.raw);
      return `<button onclick="speakMandarin('${t.raw.replace(/'/g, '')}', true, this)" class="px-2.5 py-1 rounded-xl font-black inline-flex items-center gap-1 cursor-pointer ${ok ? 'bg-jade-100 text-jade-800' : 'bg-coral-100 text-coral-800 border border-coral-300'}" title="Bấm để nghe chậm âm ${t.raw}">${t.raw}${ok ? '' : ' 🔊'}</button>`;
    }).join(' ');

    const pct = Math.round((hits / targetSyls.length) * 100);
    if (pct >= 75) {
      incrementCorrectCount('Câu tùy chỉnh', `${pct}đ`);
      refreshAllDynamicViews();
    }
    fb.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 font-black">
        <span>Điểm phát âm: <strong class="${pct >= 75 ? 'text-jade-700' : 'text-coral-700'}">${pct}/100 (${hits}/${targetSyls.length} âm tiết)</strong></span>
        <span class="text-slate-500 font-chinese">Nghe gần giống: "${heardText}"</span>
      </div>
      <div class="flex flex-wrap gap-1.5">${chipsHtml}</div>
      ${missed.length ? `<div class="text-[11px] font-bold text-blue-900 bg-blue-50 border border-blue-200/70 rounded-xl px-2.5 py-1.5">💡 Chạm trực tiếp vào các âm màu đỏ (<strong>${missed.join(', ')}</strong>) để nghe chậm 0.7x và luyện lại.</div>` : ''}
    `;
  };

  rec.onerror = (ev) => {
    fb.innerHTML = `<div class="font-bold text-coral-700">${getMicErrorMessage(ev.error)}</div>`;
  };

  rec.onend = () => {
    state.isRecording = false;
    btn.classList.remove('mic-recording');
  };

  try { rec.start(); } catch (e) { stopActiveSpeechRec(); }
}

function renderPracticePhrases() {
  const list = document.getElementById('practice-phrases-list');
  if (!list) return;
  dirtyPhrases = false;
  list.innerHTML = PRACTICE_PHRASES.map(p => {
    const cnt = state.counts[p.id] || 0;
    const btnId = `phr-mic-${p.id}`;
    const fbId = `phr-fb-${p.id}`;
    return `
      <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-lg font-black text-slate-900 font-chinese">${p.hz}</span>
              <span class="text-[11px] font-black px-2 py-0.5 rounded-full ${cnt >= 5 ? 'bg-jade-600 text-white' : 'bg-amberTone-100 text-amber-900'}">Đúng: ${cnt}</span>
            </div>
            <div class="text-xs font-extrabold text-coral-700 mt-0.5">${p.py}</div>
            <div class="text-xs font-bold text-slate-500">${p.mean}</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button onclick="speakMandarin('${p.hz}', false, this)" class="w-12 h-12 rounded-xl bg-jade-600 hover:bg-jade-700 active:scale-95 text-white flex items-center justify-center transition cursor-pointer" title="Nghe mẫu">
              <span class="material-symbols-rounded text-[22px]">volume_up</span>
            </button>
            <button id="${btnId}" onclick="startSpeechCheck('phrase', { id: '${p.id}', hz: '${p.hz}', py: '${p.py}', btnId: '${btnId}', fbId: '${fbId}' })" class="w-12 h-12 rounded-xl bg-coral-600 hover:bg-coral-700 active:scale-95 text-white flex items-center justify-center transition cursor-pointer" title="Phát âm">
              <span class="material-symbols-rounded text-[22px]">mic</span>
            </button>
          </div>
        </div>
        <div id="${fbId}" class="hidden rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs"></div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// 7. ĐIỀU HƯỚNG 5 TABS, SUB-TAB LUYỆN TẬP, VUỐT MOBILE & KHỞI TẠO
// =========================================================================
function switchPracticeSubtab(sub) {
  practiceSubtab = sub;
  document.getElementById('subview-quiz').classList.toggle('hidden', sub !== 'quiz');
  document.getElementById('subview-tools').classList.toggle('hidden', sub !== 'tools');

  const btnQuiz = document.getElementById('btn-sub-quiz');
  const btnTools = document.getElementById('btn-sub-tools');
  btnQuiz.className = `min-h-[48px] rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
    sub === 'quiz' ? 'bg-coral-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`;
  btnTools.className = `min-h-[48px] rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
    sub === 'tools' ? 'bg-jade-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`;

  if (sub === 'quiz' && !quizState.answer) nextQuizQuestion();
  if (sub === 'tools') {
    analyzeCustomPinyin();
    if (dirtyPhrases) renderPracticePhrases();
  }
}

function switchTab(tabName) {
  state.activeTab = tabName;
  ['start', 'studio', 'rules', 'compare', 'practice'].forEach(t => {
    const el = document.getElementById(`view-${t}`);
    if (el) el.classList.toggle('hidden', t !== tabName);
  });

  document.querySelectorAll('#desktop-nav .nav-item').forEach(btn => {
    const active = btn.dataset.nav === tabName;
    btn.className = `nav-item min-h-[44px] flex items-center gap-1.5 px-4 rounded-xl text-sm font-extrabold transition cursor-pointer ${
      active ? 'bg-white text-coral-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;
  });

  document.querySelectorAll('#mobile-nav .mobile-nav-item').forEach(btn => {
    const active = btn.dataset.nav === tabName;
    btn.className = `mobile-nav-item min-h-[56px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition ${
      active ? 'text-coral-600 bg-coral-50' : 'text-slate-500'
    }`;
  });

  if (tabName === 'start') renderStartTab();
  if (tabName === 'rules') renderRulesTab();
  if (tabName === 'compare' && dirtyCompare) renderCompareCards();
  if (tabName === 'practice') switchPracticeSubtab(practiceSubtab);

  const minibar = document.getElementById('mobile-studio-minibar');
  if (minibar && tabName !== 'studio') {
    minibar.classList.remove('minibar-visible');
    minibar.classList.add('minibar-hidden');
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function bindEvents() {
  document.getElementById('desktop-nav').addEventListener('click', e => {
    const btn = e.target.closest('[data-nav]');
    if (btn) switchTab(btn.dataset.nav);
  });

  document.getElementById('mobile-nav').addEventListener('click', e => {
    const btn = e.target.closest('[data-nav]');
    if (btn) switchTab(btn.dataset.nav);
  });

  document.getElementById('tone-selector-grid').addEventListener('click', e => {
    const btn = e.target.closest('.tone-btn');
    if (!btn || btn.disabled) return;
    state.tone = parseInt(btn.dataset.tone, 10);
    renderToneSelector();
    updateStudioCard();
    resetStudioSpeechPrompt();
    playCurrentSyllable(false);
  });

  document.getElementById('initials-container').addEventListener('click', e => {
    const btn = e.target.closest('.init-btn');
    if (!btn) return;
    state.initial = btn.dataset.init;
    ensureValidFinal();
    updateSelectionStyles();
    updateStudioCard();
    resetStudioSpeechPrompt();
    playCurrentSyllable(false);
  });

  document.getElementById('finals-container').addEventListener('click', e => {
    const btn = e.target.closest('.fin-btn');
    if (!btn || btn.disabled) return;
    state.final = btn.dataset.fin;
    updateSelectionStyles();
    updateStudioCard();
    resetStudioSpeechPrompt();
    playCurrentSyllable(false);
  });

  document.getElementById('compare-filter-bar').addEventListener('click', e => {
    const btn = e.target.closest('.cmp-filter-btn');
    if (!btn) return;
    state.compareFilter = btn.dataset.filter;
    document.querySelectorAll('.cmp-filter-btn').forEach(b => {
      const active = b.dataset.filter === state.compareFilter;
      b.className = `cmp-filter-btn snap-start min-h-[48px] px-4 rounded-2xl text-xs sm:text-sm font-extrabold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
        active ? 'bg-slate-800 text-white' : 'bg-white text-slate-700 border border-slate-200'
      }`;
    });
    renderCompareCards();
  });

  document.getElementById('quiz-topic-bar').addEventListener('click', e => {
    const btn = e.target.closest('.q-topic-btn');
    if (!btn) return;
    quizState.topic = btn.dataset.topic;
    document.querySelectorAll('.q-topic-btn').forEach(b => {
      const active = b.dataset.topic === quizState.topic;
      b.className = `q-topic-btn snap-start min-h-[48px] px-4 rounded-2xl border-2 text-xs sm:text-sm font-extrabold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
        active ? 'border-coral-600 bg-coral-50 text-coral-900' : 'border-slate-200 bg-white text-slate-700'
      }`;
    });
    nextQuizQuestion();
  });

  // Cử chỉ vuốt ngang trên thẻ âm tiết
  const card = document.getElementById('swipe-syllable-card');
  let touchStartX = 0, touchStartY = 0;
  card.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
  }, { passive: true });

  card.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) nextValidFinal();
      else prevValidFinal();
    }
  }, { passive: true });

  // Tự hiện thanh điều khiển nổi mini trên Mobile khi cuộn qua khỏi thẻ âm tiết ở tab Ghép Âm
  const minibar = document.getElementById('mobile-studio-minibar');
  if (minibar && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      const isVisible = entries[0].isIntersecting;
      if (state.activeTab === 'studio' && !isVisible) {
        minibar.classList.remove('minibar-hidden');
        minibar.classList.add('minibar-visible');
      } else {
        minibar.classList.remove('minibar-visible');
        minibar.classList.add('minibar-hidden');
      }
    }, { threshold: 0.15 });
    io.observe(card);
  }

  // Hỗ trợ vuốt xuống để đóng nhanh các Bottom Sheet trên Mobile
  [
    { panelId: 'guide-sheet-panel', closeFn: closeGuideSheet },
    { panelId: 'bottom-sheet-panel', closeFn: closeArticulationSheet },
    { panelId: 'audio-sheet-panel', closeFn: closeAudioSettingsSheet },
    { panelId: 'stats-sheet-panel', closeFn: closeStatsSheet }
  ].forEach(({ panelId, closeFn }) => {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    let startY = 0;
    panel.addEventListener('touchstart', e => {
      if (panel.scrollTop <= 2) startY = e.changedTouches[0].clientY;
      else startY = 0;
    }, { passive: true });
    panel.addEventListener('touchend', e => {
      if (startY && e.changedTouches[0].clientY - startY > 85) closeFn();
      startY = 0;
    }, { passive: true });
  });
}

// Khởi chạy ứng dụng: mở mặc định Tab "Bắt Đầu" cho người mới
document.addEventListener('DOMContentLoaded', () => {
  cacheStudioDOM();
  loadProgress();
  updateShadowingUI();
  AudioEngine.init();
  renderToneSelector();
  buildInitialsDOM();
  buildFinalsDOM();
  updateLevelToggleUI();
  updateSelectionStyles();
  updateStudioCard();
  bindEvents();
  switchTab('start');
});