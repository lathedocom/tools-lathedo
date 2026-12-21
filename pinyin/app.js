// =========================================================================
// APP.JS - ĐIỀU KHIỂN GIAO DIỆN 5 TAB ICON-DRIVEN, LUYỆN TỰ DO & MOBILE
// =========================================================================

let studioLevel = 'basic';   // 'basic' | 'full'
let practiceSubtab = 'quiz'; // 'quiz' | 'tools'
let statsFilter = 'all';     // 'all' | 'mastered' | 'learning'
let dirtyCompare = true;
let freePracticeTokens = []; // Danh sách âm tiết đã phân tích ở Luyện Tự Do
let slowSeqCancel = false;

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
  const validTones = [1, 2, 3, 4, 0].filter(t => getHanziForSyllableTone(base, t).exists);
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
  if (state.activeTab === 'compare') renderCompareCards();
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
    const displayHz = hz && hz !== key ? hz : '';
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
  resetStudioSpeechPrompt();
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
}

function getVisibleValidFinals() {
  const validKeys = Object.keys(VALID_COMBINATIONS[state.initial]);
  if (studioLevel === 'basic') {
    const visibleBasic = validKeys.filter(k => finBtnMap.has(k));
    if (visibleBasic.length) return visibleBasic;
  }
  return validKeys;
}

function prevValidFinal() {
  const keys = getVisibleValidFinals();
  const idx = Math.max(0, keys.indexOf(state.final));
  state.final = keys[(idx - 1 + keys.length) % keys.length];
  updateSelectionStyles();
  updateStudioCard();
  resetStudioSpeechPrompt();
  playCurrentSyllable(false);
}

function nextValidFinal() {
  const keys = getVisibleValidFinals();
  const idx = Math.max(0, keys.indexOf(state.final));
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
// 6. TAB 5B: LUYỆN TỰ DO (PHÂN TÍCH THẺ CHỮ HÁN / PINYIN, BIẾN ĐIỆU & THU ÂM)
// =========================================================================
function debouncedAnalyzeCustomPinyin() {
  clearTimeout(customAnalyzeTimer);
  customAnalyzeTimer = setTimeout(analyzeCustomPinyin, 120);
}

function clearFreePracticeInput() {
  slowSeqCancel = true;
  AudioEngine.stopAll();
  const ta = document.getElementById('custom-pinyin-input');
  if (ta) {
    ta.value = '';
    ta.focus();
  }
  const fb = document.getElementById('custom-sentence-feedback');
  if (fb) fb.classList.add('hidden');
  analyzeCustomPinyin();
}

function setFreePracticeSample(text) {
  slowSeqCancel = true;
  AudioEngine.stopAll();
  const ta = document.getElementById('custom-pinyin-input');
  if (ta) ta.value = text;
  const fb = document.getElementById('custom-sentence-feedback');
  if (fb) fb.classList.add('hidden');
  analyzeCustomPinyin();
}

/**
 * Phân tích chuỗi đầu vào (hỗ trợ cả Chữ Hán lẫn Pinyin) thành danh sách token
 * gồm: âm tiết thực tế, âm tiết gốc, biến điệu, chữ Hán đại diện và dấu câu
 */
function parseFreePracticeInput(rawInput) {
  const text = String(rawInput || '').trim();
  if (!text) return [];

  const tokens = [];
  // Tách chuỗi theo cụm chữ Hán (để phân biệt từ đa âm theo ngữ cảnh), từ Pinyin và dấu câu
  const regex = /([\u4e00-\u9fa5]+)|([a-zA-ZüÜāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ1-5]+)|([,!.?;:，。！？；：、…]+)/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match[1]) {
      const chunk = match[1];
      const chars = Array.from(chunk);
      let pyArr = null;
      if (window.pinyinPro && typeof window.pinyinPro.pinyin === 'function') {
        try {
          pyArr = window.pinyinPro.pinyin(chunk, { type: 'array' });
        } catch (e) { pyArr = null; }
      }
      chars.forEach((hz, idx) => {
        let py = (pyArr && pyArr[idx]) ? pyArr[idx] : (lookupHanziPinyin(hz) || hz);
        // Giữ nguyên thanh gốc cho 不 (bù) và 一 (yī) để bộ quy tắc biến điệu hiển thị rõ gốc -> đọc thực tế
        if (hz === '不' && stripToneMarks(py) === 'bu') py = 'bù';
        if (hz === '一' && stripToneMarks(py) === 'yi') py = 'yī';
        const base = stripToneMarks(py);
        const tone = detectToneNumber(py);
        tokens.push({
          type: 'syllable',
          hanzi: hz,
          origPy: py,
          spokenPy: py,
          base,
          origTone: tone,
          spokenTone: tone,
          sandhiNote: ''
        });
      });
    } else if (match[2]) {
      const converted = convertNumberedPinyin(match[2]);
      const base = stripToneMarks(converted);
      const tone = detectToneNumber(converted);
      const hz = AudioEngine.resolveHanzi(converted, true) || '';
      tokens.push({
        type: 'syllable',
        hanzi: hz && hz !== converted ? hz : '',
        origPy: converted,
        spokenPy: converted,
        base,
        origTone: tone,
        spokenTone: tone,
        sandhiNote: ''
      });
    } else if (match[3]) {
      tokens.push({ type: 'punct', char: match[3] });
    }
  }

 // Áp dụng quy tắc Biến Điệu liên âm tiết (chỉ xét các âm tiết trong cùng vế câu)
  const ERHUA_NON_STEM = new Set(['女', '男', '婴', '幼', '少', '孤', '胎', '小', '健', '宠']);
  const sylIndices = tokens
    .map((tk, idx) => (tk.type === 'syllable' ? idx : -1))
    .filter(idx => idx >= 0);

  for (let i = 0; i < sylIndices.length; i++) {
    const curIdx = sylIndices[i];
    const cur = tokens[curIdx];

    // Kiểm tra có dấu câu ngắt vế ở giữa không
    let nextIdx = -1;
    if (i + 1 < sylIndices.length) {
      const candidateIdx = sylIndices[i + 1];
      const hasPunctBetween = tokens.slice(curIdx + 1, candidateIdx).some(x => x.type === 'punct');
      if (!hasPunctBetween) nextIdx = candidateIdx;
    }

    // Xử lý Nhi hóa (儿): chỉ chuyển thành 'r' khi làm hậu tố uốn lưỡi (tránh nhầm 儿子, 女儿)
    if (cur.hanzi === '儿' && i > 0) {
      const prev = tokens[sylIndices[i - 1]];
      const nxtChar = nextIdx !== -1 ? tokens[nextIdx].hanzi : '';
      const hasPunctBefore = tokens.slice(sylIndices[i - 1] + 1, curIdx).some(x => x.type === 'punct');
      if (!hasPunctBefore && !ERHUA_NON_STEM.has(prev.hanzi) && nxtChar !== '子' && nxtChar !== '童') {
        cur.spokenTone = 0;
        cur.origTone = 0;
        cur.origPy = 'r';
        cur.spokenPy = 'r';
        continue;
      }
    }

    if (nextIdx === -1) continue;
    const nxt = tokens[nextIdx];

    // Quy tắc 1: Biến điệu Thanh 3 + Thanh 3 -> Thanh 2 + Thanh 3
    if (cur.origTone === 3 && nxt.origTone === 3) {
      cur.spokenTone = 2;
      cur.spokenPy = applyTone(cur.base, 2);
      cur.sandhiNote = 'Biến điệu 3+3 → 2+3';
    }
    // Quy tắc 1b: Nửa Thanh 3 (trước thanh 1, 2, 4 hoặc thanh nhẹ chỉ hạ trầm 2→1)
    else if (cur.origTone === 3 && [1, 2, 4, 0].includes(nxt.origTone)) {
      cur.halfThirdNote = 'Nửa thanh 3 (chỉ hạ trầm 2→1)';
    }
    // Quy tắc 2: Biến điệu 不 (bù) trước Thanh 4 -> bú (Thanh 2)
    else if ((cur.hanzi === '不' || (cur.base === 'bu' && cur.origTone === 4)) && nxt.origTone === 4) {
      cur.spokenTone = 2;
      cur.spokenPy = applyTone('bu', 2);
      cur.sandhiNote = 'Biến điệu 不 trước thanh 4 → bú';
    }
    // Quy tắc 3: Biến điệu 一 (yī) trước Thanh 4 -> yí (Thanh 2)
    else if ((cur.hanzi === '一' || (cur.base === 'yi' && cur.origTone === 1)) && nxt.origTone === 4) {
      cur.spokenTone = 2;
      cur.spokenPy = applyTone('yi', 2);
      cur.sandhiNote = 'Biến điệu 一 trước thanh 4 → yí';
    }
    // Quy tắc 4: Biến điệu 一 (yī) trước Thanh 1, 2, 3 -> yì (Thanh 4)
    else if ((cur.hanzi === '一' || (cur.base === 'yi' && cur.origTone === 1)) && [1, 2, 3].includes(nxt.origTone)) {
      cur.spokenTone = 4;
      cur.spokenPy = applyTone('yi', 4);
      cur.sandhiNote = `Biến điệu 一 trước thanh ${nxt.origTone} → yì`;
    }
  }

  return tokens;
}

/**
 * Tạo hướng dẫn ngữ điệu toàn câu theo dấu câu & từ khóa cảm thán/nghi vấn
 */
function buildSentenceIntonationHtml(rawText) {
  const hasExclaim = rawText.includes('！') || rawText.includes('!') || /[太真挺超好]/.test(rawText);
  const hasQuestion = rawText.includes('？') || rawText.includes('?') || /[吗呢啥哪谁几多少怎]/.test(rawText);

  const tips = [];
  if (hasExclaim) {
    tips.push('• <strong>Ngữ điệu cảm thán:</strong> Kéo dài nhẹ và nhấn mạnh vào từ chỉ mức độ (<em>太, 真, 挺, 超...</em>), các trợ từ cuối câu (<em>了, 啊, 吧</em>) đọc lướt nhẹ.');
  }
  if (hasQuestion) {
    tips.push('• <strong>Ngữ điệu nghi vấn:</strong> Nâng nhẹ cao độ ở cuối câu hoặc nhấn vào từ để hỏi (<em>哪儿, 啥, 什么, 吗</em>) để tạo sắc thái hỏi tự nhiên.');
  }
  if (!tips.length) {
    tips.push('• <strong>Ngữ điệu trần thuật:</strong> Ngắt nghỉ tự nhiên theo từng cụm nghĩa (2–3 chữ), giữ cao độ ổn định và hạ nhẹ lực hơi ở chữ cuối câu.');
  }

  return `
    <div class="font-black text-slate-800 uppercase flex items-center gap-1.5">
      <span class="material-symbols-rounded text-[18px] text-purple-600">music_note</span>
      HƯỚNG DẪN NGỮ ĐIỆU CẢ CÂU
    </div>
    ${tips.map(t => `<div class="leading-relaxed">${t}</div>`).join('')}
  `;
}

function analyzeCustomPinyin() {
  const inputEl = document.getElementById('custom-pinyin-input');
  if (!inputEl) return;
  const rawInput = inputEl.value;
  freePracticeTokens = parseFreePracticeInput(rawInput);

  const cardsGrid = document.getElementById('free-practice-cards-grid');
  const warnBox = document.getElementById('sandhi-warnings-box');
  const intoBox = document.getElementById('sentence-intonation-box');

  if (!freePracticeTokens.length) {
    if (cardsGrid) {
      cardsGrid.innerHTML = `<div class="col-span-full text-center py-6 px-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-400">Hãy nhập từ, cụm từ hoặc câu tiếng Trung ở bước 1 để xem thẻ phiên âm và đường nét thanh điệu.</div>`;
    }
    if (warnBox) warnBox.classList.add('hidden');
    if (intoBox) intoBox.classList.add('hidden');
    return;
  }

  const sandhiList = [];
  let sylCounter = 0;

  if (cardsGrid) {
    cardsGrid.innerHTML = freePracticeTokens.map((tk) => {
      if (tk.type === 'punct') {
        return `
          <div class="flex items-center justify-center py-2 text-2xl font-black text-slate-400 select-none">
            ${tk.char}
          </div>
        `;
      }

      const cardIdx = sylCounter++;
      const hasSandhi = Boolean(tk.sandhiNote);
      const toneLabel = tk.spokenTone === 0 ? 'Thanh nhẹ' : `Thanh ${tk.spokenTone}`;
      const svgCfg = getToneSvgConfig(tk.spokenTone);
      const microCue = hasSandhi ? tk.sandhiNote : (tk.halfThirdNote || getSyllableMicroCue(tk.spokenPy, tk.spokenTone));
      const speakTarget = tk.spokenPy;

      if (hasSandhi) {
        sandhiList.push(`• Chữ <strong>${tk.hanzi || tk.origPy}</strong>: gốc là <em>${tk.origPy}</em> → khi đọc nối câu đổi thành <strong>${tk.spokenPy}</strong> (${tk.sandhiNote}).`);
      }

      return `
        <button type="button" id="fp-card-${cardIdx}" onclick="playFreeSyllableCard(${cardIdx}, '${speakTarget.replace(/'/g, '')}', this)"
          class="rounded-2xl p-3.5 text-center flex flex-col items-center justify-between gap-1.5 transition active:scale-95 cursor-pointer ${
            hasSandhi
              ? 'bg-amberTone-50/45 border-2 border-amberTone-500 shadow-2xs'
              : 'bg-white hover:bg-slate-50 border border-slate-200'
          }">
          <!-- Nhãn thanh điệu -->
          <span class="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] font-black ${
            hasSandhi
              ? 'bg-amber-700 text-white'
              : 'bg-slate-100 text-slate-700'
          }">
            ${hasSandhi ? '<span class="material-symbols-rounded text-[13px]">bolt</span>' : ''}
            ${toneLabel}
          </span>

          <!-- Pinyin đọc thực tế & Pinyin gốc gạch ngang (nếu biến điệu) -->
          <div class="leading-tight mt-0.5">
            <div class="text-base sm:text-lg font-black text-coral-600">${tk.spokenPy}</div>
            ${hasSandhi ? `<div class="text-xs font-bold text-slate-400 line-through">${tk.origPy}</div>` : ''}
          </div>

          <!-- Chữ Hán lớn -->
          <div class="text-3xl sm:text-4xl font-bold text-slate-900 font-chinese my-0.5 leading-none">
            ${tk.hanzi || tk.spokenPy}
          </div>

          <!-- Đường nét thanh điệu SVG -->
          <svg viewBox="0 0 100 36" class="w-16 h-6 overflow-visible">
            <path d="${svgCfg.path}" fill="none" stroke="${svgCfg.color}" stroke-width="6" stroke-linecap="round" />
          </svg>

          <!-- Ghi chú khẩu hình / quy tắc biến điệu -->
          <div class="text-[11px] font-bold leading-snug ${hasSandhi ? 'text-amber-900' : 'text-slate-500'}">
            ${microCue}
          </div>
        </button>
      `;
    }).join('');
  }

  // Cập nhật khung Lưu ý biến điệu
  if (warnBox) {
    warnBox.classList.remove('hidden');
    if (sandhiList.length) {
      warnBox.innerHTML = `
        <div class="font-black text-slate-800 uppercase flex items-center gap-1.5">
          <span class="material-symbols-rounded text-[18px] text-amberTone-600">bolt</span>
          LƯU Ý BIẾN ĐIỆU (ĐỌC NỐI ÂM TỰ NHIÊN)
        </div>
        ${sandhiList.map(line => `<div class="leading-relaxed">${line}</div>`).join('')}
      `;
    } else {
      warnBox.innerHTML = `
        <div class="font-black text-slate-800 uppercase flex items-center gap-1.5">
          <span class="material-symbols-rounded text-[18px] text-jade-600">check_circle</span>
          LƯU Ý BIẾN ĐIỆU (ĐỌC NỐI ÂM TỰ NHIÊN)
        </div>
        <div class="leading-relaxed">• Câu này không có âm tiết biến điệu đặc biệt; giữ nguyên cao độ gốc của từng chữ.</div>
      `;
    }
  }

  // Cập nhật khung Hướng dẫn ngữ điệu cả câu
  if (intoBox) {
    intoBox.classList.remove('hidden');
    intoBox.innerHTML = buildSentenceIntonationHtml(rawInput);
  }
}

function playFreeSyllableCard(cardIdx, spokenPy, btnEl = null) {
  slowSeqCancel = true;
  AudioEngine.speak(spokenPy, { btnEl, allowFallback: true });
}

function speakCustomPhrase(btnEl = null) {
  slowSeqCancel = true;
  const rawInput = document.getElementById('custom-pinyin-input').value.trim();
  if (!rawInput) return;

  // Nếu có chữ Hán thì đọc nguyên câu chữ Hán để TTS tự ngắt nhịp và biến điệu tự nhiên nhất
  if (/[\u4e00-\u9fa5]/.test(rawInput)) {
    AudioEngine.speak(rawInput, { btnEl });
    return;
  }

  const syllables = freePracticeTokens.filter(t => t.type === 'syllable').map(t => t.spokenPy);
  if (!syllables.length) return;
  const hanziPhrase = syllables.map(s => AudioEngine.resolveHanzi(s, true) || s).join('');
  AudioEngine.speak(hanziPhrase, { btnEl, allowFallback: true });
}

/**
 * Nghe chậm tách từng âm tiết (0.55x) và làm nổi bật từng thẻ khi đang đọc
 */
function speakSlowSyllableBySyllable(btnEl = null) {
  const sylTokens = freePracticeTokens.filter(t => t.type === 'syllable');
  if (!sylTokens.length) return;

  AudioEngine.stopAll();
  slowSeqCancel = false;
  if (btnEl) btnEl.classList.add('tts-speaking');

  let idx = 0;
  const clearCardHighlights = () => {
    document.querySelectorAll('[id^="fp-card-"]').forEach(el => {
      el.classList.remove('ring-2', 'ring-coral-500', 'scale-[1.03]');
    });
  };

  const playNext = () => {
    clearCardHighlights();
    if (slowSeqCancel || idx >= sylTokens.length) {
      if (btnEl) btnEl.classList.remove('tts-speaking');
      return;
    }
    const curIdx = idx;
    const tk = sylTokens[idx++];
    const cardEl = document.getElementById(`fp-card-${curIdx}`);
    if (cardEl) {
      cardEl.classList.add('ring-2', 'ring-coral-500', 'scale-[1.03]');
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    AudioEngine.speak(tk.spokenPy, {
      slow: true,
      rate: 0.55,
      allowFallback: true,
      onEnd: () => {
        if (!slowSeqCancel) setTimeout(playNext, 340);
      }
    });
  };

  playNext();
}

function startCustomSentenceCheck() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const fb = document.getElementById('custom-sentence-feedback');
  const statusLbl = document.getElementById('free-mic-status');
  const btn = document.getElementById('btn-custom-sentence-mic');

  if (!SpeechRec) {
    showToast('Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Hãy mở bằng Chrome (Android) hoặc Safari (iOS)!', 'coral');
    if (statusLbl) {
      statusLbl.textContent = 'Trình duyệt chưa hỗ trợ nhận diện giọng nói (hãy mở bằng Chrome / Safari)';
      statusLbl.className = 'text-xs font-extrabold text-coral-700 pl-8';
    }
    return;
  }
  if (state.isRecording) {
    stopActiveSpeechRec();
    if (btn) btn.classList.remove('mic-recording');
    return;
  }

  const targetSyls = freePracticeTokens
    .filter(t => t.type === 'syllable' && t.base)
    .map(t => ({
      raw: t.hanzi ? `${t.hanzi} (${t.spokenPy})` : t.spokenPy,
      hanzi: t.hanzi || t.spokenPy,
      spokenPy: t.spokenPy,
      spokenTone: t.spokenTone,
      base: t.base
    }));

  if (!targetSyls.length) {
    showToast('Hãy nhập nội dung tiếng Trung ở bước 1 trước khi thu âm!', 'dark');
    return;
  }

  slowSeqCancel = true;
  AudioEngine.stopAll();
  if (typeof PitchAnalyzer !== 'undefined' && PitchAnalyzer.running) {
    PitchAnalyzer.stop();
  }

  const isMobile = typeof isMobileDevice === 'function' && isMobileDevice();
  const rec = new SpeechRec();
  state.recognition = rec;
  rec.lang = 'zh-CN';
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  rec.continuous = false;

  let started = false;
  let gotFinal = false;
  let hadError = false;
  let lastInterimText = '';
  let startWatchdog = null;
  const freePitchWrap = document.getElementById('free-pitch-bar-wrap');

  // Phản hồi ngay lập tức khi người dùng chạm nút Micro
  if (statusLbl) {
    statusLbl.textContent = 'Đang mở Micro... Hãy chờ 1 giây rồi đọc to câu ở trên';
    statusLbl.className = 'text-xs font-extrabold text-coral-700 pl-8';
  }
  fb.classList.remove('hidden');
  fb.innerHTML = `<div class="font-bold text-coral-700 flex items-center gap-1.5"><span class="material-symbols-rounded text-[18px] animate-spin">sync</span> Đang kích hoạt Micro...</div>`;

  rec.onstart = () => {
    started = true;
    clearTimeout(startWatchdog);
    state.isRecording = true;
    btn.classList.add('mic-recording');
    // Chỉ chạy đo cao độ F0 song song trên máy tính; Mobile dùng 1 luồng Micro duy nhất cho STT để không bị ngắt
    if (!isMobile) {
      if (freePitchWrap) freePitchWrap.classList.remove('hidden');
      PitchAnalyzer.start(0, null, { showStudioCanvas: false }).catch(() => {});
    }
    if (statusLbl) {
      statusLbl.textContent = isMobile
        ? 'Đang nghe... Hãy đọc to, rõ câu tiếng Trung ở trên'
        : 'Đang nghe & đo cao độ thanh điệu (F0)... Hãy đọc to câu ở trên';
      statusLbl.className = 'text-xs font-extrabold text-coral-700 pl-8';
    }
    fb.classList.remove('hidden');
    fb.innerHTML = `<div class="font-bold text-coral-700 flex items-center gap-1.5"><span class="material-symbols-rounded text-[18px] animate-spin">sync</span> Đang thu âm giọng nói của bạn...</div>`;
    clearTimeout(state.recTimeout);
    state.recTimeout = setTimeout(() => {
      if (state.isRecording) stopActiveSpeechRec();
    }, 10000);
  };

  function finalizeSentenceResult(transcript) {
    gotFinal = true;
    clearTimeout(state.recTimeout);
    clearTimeout(startWatchdog);
    const toneAnalysis = !isMobile
      ? PitchAnalyzer.evaluateSentenceTones(targetSyls.map(t => t.spokenTone))
      : null;
    PitchAnalyzer.stop();
    if (freePitchWrap) freePitchWrap.classList.add('hidden');

    const heardItems = hanziStringToPinyinOptions(transcript);
    const heardPool = heardItems.flatMap(h => h.pys);

    let hits = 0;
    const missedBase = [];
    const toneErrors = [];

    const chipsHtml = targetSyls.map((t, idx) => {
      const baseOk = heardPool.includes(t.base);
      const toneCheck = toneAnalysis ? toneAnalysis[idx] : null;
      const toneOk = toneCheck ? toneCheck.ok : true;

      if (baseOk && toneOk) {
        hits += 1;
        return `<button type="button" onclick="AudioEngine.speak('${t.spokenPy.replace(/'/g, '')}', { slow: true, rate: 0.55, btnEl: this, allowFallback: true })" class="px-2.5 py-1 rounded-xl font-black inline-flex items-center gap-1 cursor-pointer bg-jade-100 text-jade-800" title="Chuẩn! Bấm để nghe lại">${t.raw} ✓</button>`;
      }
      if (baseOk && !toneOk) {
        hits += 0.4;
        toneErrors.push(`• <strong>${t.raw}</strong>: ${toneCheck.reason}`);
        return `<button type="button" onclick="AudioEngine.speak('${t.spokenPy.replace(/'/g, '')}', { slow: true, rate: 0.55, btnEl: this, allowFallback: true })" class="px-2.5 py-1 rounded-xl font-black inline-flex items-center gap-1 cursor-pointer bg-amberTone-100 text-amber-950 border border-amberTone-500" title="Sai thanh điệu — bấm để nghe mẫu">${t.raw} ⚠ Sai thanh</button>`;
      }
      missedBase.push(t.raw);
      return `<button type="button" onclick="AudioEngine.speak('${t.spokenPy.replace(/'/g, '')}', { slow: true, rate: 0.55, btnEl: this, allowFallback: true })" class="px-2.5 py-1 rounded-xl font-black inline-flex items-center gap-1 cursor-pointer bg-coral-100 text-coral-800 border border-coral-300" title="Bấm để nghe chậm âm ${t.spokenPy}">${t.raw} 🔊</button>`;
    }).join(' ');

    const pct = Math.round((hits / targetSyls.length) * 100);
    const passed = pct >= 75 && toneErrors.length === 0;
    if (passed) {
      incrementCorrectCount('Luyện tự do', `${pct}đ`);
      refreshAllDynamicViews();
    }
    if (statusLbl) {
      statusLbl.textContent = passed
        ? `Đạt chuẩn ${pct}/100 điểm!`
        : toneErrors.length
          ? `Phát hiện ${toneErrors.length} lỗi thanh điệu (${pct}/100đ) — Bấm micro thử lại`
          : `Đạt ${pct}/100 điểm — Bấm micro để thử lại`;
      statusLbl.className = `text-xs font-extrabold pl-8 ${passed ? 'text-jade-700' : 'text-coral-700'}`;
    }

    fb.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 font-black">
        <span>Kết quả chấm điểm: <strong class="${passed ? 'text-jade-700' : 'text-coral-700'}">${pct}/100 điểm</strong></span>
        <span class="text-slate-600 font-chinese">STT ghi nhận: "${transcript}"</span>
      </div>
      <div class="flex flex-wrap gap-1.5">${chipsHtml}</div>
      ${toneErrors.length ? `
        <div class="rounded-xl bg-amberTone-50 border border-amberTone-400/70 p-2.5 text-[11px] font-bold text-amber-950 space-y-1">
          <div class="font-black flex items-center gap-1">
            <span class="material-symbols-rounded text-[16px] text-amberTone-600">graphic_eq</span>
            Phân tích cao độ (F0) phát hiện sai thanh điệu (STT tự sửa theo ngữ cảnh):
          </div>
          ${toneErrors.map(e => `<div class="leading-relaxed">${e}</div>`).join('')}
        </div>
      ` : ''}
      ${missedBase.length ? `<div class="text-[11px] font-bold text-blue-900 bg-blue-50 border border-blue-200/70 rounded-xl px-2.5 py-1.5">💡 Chạm trực tiếp vào các âm màu đỏ (<strong>${missedBase.join(', ')}</strong>) để nghe chậm 0.55x và luyện lại.</div>` : ''}
      ${!toneAnalysis ? `<div class="text-[11px] font-semibold text-slate-500">ℹ️ Trên điện thoại, hệ thống ưu tiên ổn định nhận diện giọng nói (STT). Để đo trực tiếp đường cao độ thanh điệu F0 trên điện thoại, hãy dùng nút <strong>Cảm biến phát âm trực tiếp</strong> ở tab Ghép Âm.</div>` : ''}
    `;
  }

  rec.onresult = (ev) => {
    // Ghép toàn bộ các vế đã nhận diện (tránh mất vế đầu trên Chrome Android)
    let fullTranscript = '';
    for (let i = 0; i < ev.results.length; i++) {
      if (ev.results[i][0] && ev.results[i][0].transcript) {
        fullTranscript += ev.results[i][0].transcript;
      }
    }
    const transcript = normalizeChineseDigits(fullTranscript.trim());
    const lastRes = ev.results[ev.results.length - 1];
    if (!lastRes || !lastRes.isFinal) {
      if (transcript) {
        lastInterimText = transcript;
        if (statusLbl) statusLbl.textContent = `Đang nghe: "${transcript}"...`;
      }
      return;
    }
    if (transcript) finalizeSentenceResult(transcript);
  };

  rec.onerror = (ev) => {
    hadError = true;
    clearTimeout(state.recTimeout);
    clearTimeout(startWatchdog);
    PitchAnalyzer.stop();
    if (freePitchWrap) freePitchWrap.classList.add('hidden');
    const msg = getMicErrorMessage(ev.error);
    if (statusLbl) {
      statusLbl.textContent = 'Chưa nhận diện được giọng nói';
      statusLbl.className = 'text-xs font-extrabold text-coral-700 pl-8';
    }
    fb.classList.remove('hidden');
    fb.innerHTML = `<div class="font-bold text-coral-700">${msg}</div>`;
  };

  rec.onend = () => {
    clearTimeout(state.recTimeout);
    clearTimeout(startWatchdog);
    PitchAnalyzer.stop();
    if (freePitchWrap) freePitchWrap.classList.add('hidden');
    state.isRecording = false;
    btn.classList.remove('mic-recording');
    if (!gotFinal && lastInterimText) {
      finalizeSentenceResult(lastInterimText);
    } else if (!gotFinal && !hadError) {
      if (statusLbl) {
        statusLbl.textContent = 'Không thu được giọng nói — Bấm micro thử lại';
        statusLbl.className = 'text-xs font-extrabold text-amber-800 pl-8';
      }
      fb.classList.remove('hidden');
      fb.innerHTML = `<div class="font-bold text-amber-900">Không nghe thấy giọng nói nào từ Micro. Hãy đưa miệng lại gần hơn và đọc to rõ câu ở trên.</div>`;
    }
  };

  // Watchdog 4.5s đề phòng Mobile treo không gọi onstart
  startWatchdog = setTimeout(() => {
    if (!started && !hadError && !gotFinal) {
      hadError = true;
      stopActiveSpeechRec();
      btn.classList.remove('mic-recording');
      const msg = 'Không thể khởi động Micro trên trình duyệt này. Hãy kiểm tra quyền Micro hoặc mở trang bằng Chrome (Android) / Safari (iOS) qua HTTPS.';
      if (statusLbl) {
        statusLbl.textContent = 'Không khởi động được Micro';
        statusLbl.className = 'text-xs font-extrabold text-coral-700 pl-8';
      }
      fb.classList.remove('hidden');
      fb.innerHTML = `<div class="font-bold text-coral-700">${msg}</div>`;
      showToast(msg, 'coral');
    }
  }, 4500);

  try {
    rec.start();
  } catch (e) {
    clearTimeout(startWatchdog);
    hadError = true;
    stopActiveSpeechRec();
    btn.classList.remove('mic-recording');
    const msg = 'Không thể bật Micro lúc này. Hãy kiểm tra quyền Micro hoặc mở bằng trình duyệt Chrome / Safari.';
    if (statusLbl) {
      statusLbl.textContent = 'Không thể bật Micro';
      statusLbl.className = 'text-xs font-extrabold text-coral-700 pl-8';
    }
    fb.classList.remove('hidden');
    fb.innerHTML = `<div class="font-bold text-coral-700">${msg}</div>`;
    showToast(msg, 'coral');
  }
}

// =========================================================================
// 7. ĐIỀU HƯỚNG 5 TABS, SUB-TAB LUYỆN TẬP, VUỐT MOBILE & KHỞI TẠO
// =========================================================================
function switchPracticeSubtab(sub) {
  practiceSubtab = sub;
  const quizView = document.getElementById('subview-quiz');
  const toolsView = document.getElementById('subview-tools');
  const btnQuiz = document.getElementById('btn-sub-quiz');
  const btnTools = document.getElementById('btn-sub-tools');

  if (quizView) quizView.classList.toggle('hidden', sub !== 'quiz');
  if (toolsView) toolsView.classList.toggle('hidden', sub !== 'tools');

  if (btnQuiz && btnTools) {
    btnQuiz.className = `min-h-[48px] rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
      sub === 'quiz' ? 'bg-coral-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;
    btnTools.className = `min-h-[48px] rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
      sub === 'tools' ? 'bg-coral-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;
  }

  if (sub === 'quiz' && !quizState.answer) nextQuizQuestion();
  if (sub === 'tools') analyzeCustomPinyin();
}

function switchTab(tabName) {
  slowSeqCancel = true;
  AudioEngine.stopAll();
  if (state.isRecording) stopActiveSpeechRec();
  if (typeof PitchAnalyzer !== 'undefined' && PitchAnalyzer.running) PitchAnalyzer.stop();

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

  const minibar = document.getElementById('mobile-studio-minibar');
  if (minibar && tabName !== 'studio') {
    minibar.classList.remove('minibar-visible');
    minibar.classList.add('minibar-hidden');
  }

  if (tabName === 'start') renderStartTab();
  if (tabName === 'rules') renderRulesTab();
  if (tabName === 'compare' && dirtyCompare) renderCompareCards();
  if (tabName === 'practice') switchPracticeSubtab(practiceSubtab);

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function setupMobileStudioMinibar() {
  const card = document.getElementById('swipe-syllable-card');
  const minibar = document.getElementById('mobile-studio-minibar');
  if (!card || !minibar || typeof IntersectionObserver === 'undefined') return;

  const observer = new IntersectionObserver((entries) => {
    const entry = entries[0];
    const shouldShow = state.activeTab === 'studio' && !entry.isIntersecting;
    minibar.classList.toggle('minibar-visible', shouldShow);
    minibar.classList.toggle('minibar-hidden', !shouldShow);
  }, { threshold: 0.15 });

  observer.observe(card);
}

function enableSheetSwipeClose(panelId, closeFn) {
  const panel = document.getElementById(panelId);
  if (!panel) return;
  let startY = 0;
  panel.addEventListener('touchstart', (e) => {
    if (panel.scrollTop <= 0) startY = e.changedTouches[0].clientY;
    else startY = 0;
  }, { passive: true });
  panel.addEventListener('touchend', (e) => {
    if (!startY) return;
    const dy = e.changedTouches[0].clientY - startY;
    if (dy > 85) closeFn();
    startY = 0;
  }, { passive: true });
}

function bindEvents() {
  // Điều hướng Desktop & Mobile
  document.getElementById('desktop-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav]');
    if (btn) switchTab(btn.dataset.nav);
  });
  document.getElementById('mobile-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav]');
    if (btn) switchTab(btn.dataset.nav);
  });

  // Chọn Thanh Điệu
  document.getElementById('tone-selector-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('.tone-btn');
    if (!btn || btn.disabled) return;
    state.tone = parseInt(btn.dataset.tone, 10);
    updateStudioCard();
    resetStudioSpeechPrompt();
    playCurrentSyllable(false);
  });

  // Chọn Thanh Mẫu
  document.getElementById('initials-container').addEventListener('click', (e) => {
    const btn = e.target.closest('.init-btn');
    if (!btn) return;
    state.initial = btn.dataset.init;
    ensureValidFinal();
    updateSelectionStyles();
    updateStudioCard();
    resetStudioSpeechPrompt();
    playCurrentSyllable(false);
  });

  // Chọn Vận Mẫu
  document.getElementById('finals-container').addEventListener('click', (e) => {
    const btn = e.target.closest('.fin-btn');
    if (!btn || btn.disabled) return;
    state.final = btn.dataset.fin;
    updateSelectionStyles();
    updateStudioCard();
    resetStudioSpeechPrompt();
    playCurrentSyllable(false);
  });

  // Bộ lọc Tab So Sánh
  document.getElementById('compare-filter-bar').addEventListener('click', (e) => {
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

  // Bộ lọc Chủ đề Luyện Nghe
  document.getElementById('quiz-topic-bar').addEventListener('click', (e) => {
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

  // Cử chỉ vuốt ngang trên thẻ âm tiết để đổi nhanh vận mẫu
  const card = document.getElementById('swipe-syllable-card');
  if (card) {
    let touchStartX = 0, touchStartY = 0;
    card.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });
    card.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) nextValidFinal();
        else prevValidFinal();
      }
    }, { passive: true });
  }

  // Thanh mini nổi trên Mobile & vuốt xuống để đóng Bottom Sheet
  setupMobileStudioMinibar();
  enableSheetSwipeClose('guide-sheet-panel', closeGuideSheet);
  enableSheetSwipeClose('bottom-sheet-panel', closeArticulationSheet);
  enableSheetSwipeClose('audio-sheet-panel', closeAudioSettingsSheet);
  enableSheetSwipeClose('stats-sheet-panel', closeStatsSheet);

  // Phím tắt cho máy tính (Escape đóng bảng; Space/Mũi tên/Số 0-4 trong tab Ghép Âm)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeGuideSheet();
      closeArticulationSheet();
      closeAudioSettingsSheet();
      closeStatsSheet();
      return;
    }
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
    if (state.activeTab !== 'studio') return;

    if (e.code === 'Space') {
      e.preventDefault();
      playCurrentSyllable(false, document.getElementById('btn-studio-play'));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevValidFinal();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextValidFinal();
    } else if (['0', '1', '2', '3', '4'].includes(e.key)) {
      const t = parseInt(e.key, 10);
      const base = VALID_COMBINATIONS[state.initial][state.final];
      if (getHanziForSyllableTone(base, t).exists) {
        state.tone = t;
        updateStudioCard();
        resetStudioSpeechPrompt();
        playCurrentSyllable(false);
      }
    }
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