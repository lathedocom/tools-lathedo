// =========================================================================
// APP.JS - RENDER GIAO DIỆN 5 TAB, BOTTOM SHEETS, QUIZ & SỰ KIỆN MOBILE
// =========================================================================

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
  AudioEngine.speakSequence([1, 2, 3, 4].map(t => applyTone(base, t)), false);
}

function refreshAllDynamicViews() {
  updateStudioCard();
  renderCompareCards();
  renderPracticePhrases();
  const statsSheet = document.getElementById('stats-sheet');
  if (statsSheet && !statsSheet.classList.contains('sheet-hidden')) {
    renderStatsSheet();
  }
}

// =========================================================================
// 1. BẢNG THỐNG KÊ SỐ LẦN PHÁT ÂM ĐÚNG (BOTTOM SHEET)
// =========================================================================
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

function renderStatsSheet() {
  const entries = Object.entries(state.counts).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);
  const mastered = entries.filter(([, c]) => c >= 5).length;

  document.getElementById('stats-total-hits').textContent = state.totalCorrect;
  document.getElementById('stats-mastered-count').textContent = mastered;
  document.getElementById('stats-practiced-count').textContent = entries.length;

  const listEl = document.getElementById('stats-items-list');
  if (!entries.length) {
    listEl.innerHTML = `<div class="col-span-full text-center py-6 text-xs font-bold text-slate-400 bg-slate-50 rounded-2xl border border-slate-200/80">Chưa có lượt phát âm đúng nào. Hãy bấm "Đọc thử" hoặc "+1 Chuẩn" để bắt đầu đếm!</div>`;
    return;
  }

  listEl.innerHTML = entries.map(([key, count]) => {
    const isMastered = count >= 5;
    return `
      <div class="rounded-2xl p-2.5 border flex items-center justify-between gap-2 ${isMastered ? 'bg-jade-50 border-jade-300' : 'bg-slate-50 border-slate-200'}">
        <span class="text-sm font-black text-slate-800 truncate">${key}</span>
        <span class="text-xs font-black px-2 py-0.5 rounded-full shrink-0 ${isMastered ? 'bg-jade-600 text-white' : 'bg-amberTone-100 text-amber-900'}">
          ${isMastered ? '🏆 ' : ''}${count} lần
        </span>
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
// 2. TAB 1: BẢNG GHÉP ÂM & KHẨU HÌNH
// =========================================================================
function ensureValidFinal() {
  const validMap = VALID_COMBINATIONS[state.initial];
  if (!validMap[state.final]) {
    state.final = Object.keys(validMap)[0];
  }
}

function renderToneSelector() {
  const grid = document.getElementById('tone-selector-grid');
  grid.innerHTML = TONES.map(t => {
    const active = t.id === state.tone;
    return `
      <button data-tone="${t.id}" class="tone-btn min-h-[68px] p-1.5 rounded-2xl border-2 flex flex-col items-center justify-center transition active:scale-95 cursor-pointer ${
        active ? 'bg-amberTone-50 border-amberTone-500 text-amber-950' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-amberTone-400'
      }">
        <svg viewBox="0 0 100 60" class="w-10 h-6 overflow-visible">
          <path d="${t.path}" fill="none" stroke="${active ? '#e03131' : '#64748b'}" stroke-width="7" stroke-linecap="round" />
        </svg>
        <span class="text-[11px] font-black leading-none mt-1">${t.label}</span>
      </button>
    `;
  }).join('');
}

function buildInitialsDOM() {
  const container = document.getElementById('initials-container');
  const frag = document.createDocumentFragment();
  INITIAL_GROUPS.forEach(g => {
    const row = document.createElement('div');
    row.className = 'flex flex-wrap items-center gap-1.5';
    row.innerHTML = `
      <div class="w-full sm:w-40 shrink-0 flex items-center gap-1 text-[11px] font-extrabold text-slate-500">
        <span class="material-symbols-rounded text-[15px] text-coral-500">${g.icon}</span>
        <span>${g.name}</span>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${g.items.map(init => `
          <button data-init="${init}" class="init-btn min-w-[44px] min-h-[44px] px-3 rounded-2xl text-sm font-extrabold border-2 flex items-center justify-center gap-0.5 transition active:scale-95 cursor-pointer">
            <span>${init}</span>
            ${ASPIRATED_SET.has(init) ? `<span class="material-symbols-rounded text-[14px] asp-icon">air</span>` : ''}
          </button>
        `).join('')}
      </div>
    `;
    frag.appendChild(row);
  });
  container.innerHTML = '';
  container.appendChild(frag);
}

function buildFinalsDOM() {
  const container = document.getElementById('finals-container');
  const frag = document.createDocumentFragment();
  FINAL_GROUPS.forEach(g => {
    const row = document.createElement('div');
    row.className = 'flex flex-wrap items-center gap-1.5';
    row.innerHTML = `
      <span class="w-full sm:w-40 shrink-0 text-[11px] font-extrabold text-slate-500">${g.name}</span>
      <div class="flex flex-wrap gap-1.5">
        ${g.items.map(fin => `
          <button data-fin="${fin}" class="fin-btn min-w-[44px] min-h-[44px] px-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border-2 transition active:scale-95 cursor-pointer">
            ${FINAL_DISPLAY_LABEL[fin] || fin}
          </button>
        `).join('')}
      </div>
    `;
    frag.appendChild(row);
  });
  container.innerHTML = '';
  container.appendChild(frag);
}

function updateSelectionStyles() {
  const validMap = VALID_COMBINATIONS[state.initial];

  document.querySelectorAll('.init-btn').forEach(btn => {
    const init = btn.dataset.init;
    const active = init === state.initial;
    const asp = ASPIRATED_SET.has(init);
    btn.className = `init-btn min-w-[44px] min-h-[44px] px-3 rounded-2xl text-sm font-extrabold border-2 flex items-center justify-center gap-0.5 transition active:scale-95 cursor-pointer ${
      active ? 'bg-coral-600 text-white border-coral-600'
      : asp ? 'bg-amberTone-50 text-slate-800 border-amberTone-400/50 hover:border-coral-400'
      : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-coral-400'
    }`;
    const icon = btn.querySelector('.asp-icon');
    if (icon) icon.className = `material-symbols-rounded text-[14px] asp-icon ${active ? 'text-white' : 'text-coral-600'}`;
  });

  document.querySelectorAll('.fin-btn').forEach(btn => {
    const fin = btn.dataset.fin;
    const isValid = Boolean(validMap[fin]);
    const active = fin === state.final;
    btn.disabled = !isValid;
    if (!isValid) {
      btn.className = 'fin-btn min-w-[44px] min-h-[44px] px-2.5 rounded-2xl text-xs sm:text-sm font-bold border border-slate-100 bg-slate-50 text-slate-300 opacity-50 cursor-not-allowed';
    } else if (active) {
      btn.className = 'fin-btn min-w-[44px] min-h-[44px] px-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border-2 bg-jade-600 text-white border-jade-600 transition active:scale-95 cursor-pointer';
    } else {
      btn.className = 'fin-btn min-w-[44px] min-h-[44px] px-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border-2 bg-slate-50 text-slate-700 border-slate-200 hover:border-jade-500 transition active:scale-95 cursor-pointer';
    }
  });
}

function updateStudioCard() {
  ensureValidFinal();
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const marked = applyTone(base, state.tone);
  const fallbackHz = SYLLABLE_HOMOPHONES[stripToneMarks(base)] ? SYLLABLE_HOMOPHONES[stripToneMarks(base)][0] : '';
  const hanzi = PINYIN_HANZI_DICT[marked.toLowerCase()] || fallbackHz;

  document.getElementById('display-pinyin').textContent = marked;
  document.getElementById('display-hanzi-hint').textContent = hanzi ? `${hanzi} (${marked})` : `Âm tiết: ${marked}`;
  const promptEl = document.getElementById('prompt-target-syl');
  if (promptEl) promptEl.textContent = marked;

  document.getElementById('chip-init').textContent = state.initial;
  document.getElementById('chip-fin').textContent = state.final;
  document.getElementById('chip-tone').textContent = state.tone === 0 ? 'nhẹ' : state.tone;

  // Cập nhật bộ đếm & thanh tiến độ 0/5
  const count = state.counts[marked] || 0;
  document.getElementById('current-syl-count').textContent = count;
  const bar = document.getElementById('current-syl-bar');
  if (bar) {
    const pct = Math.min(100, Math.round((count / 5) * 100));
    bar.style.width = `${pct}%`;
    bar.className = `h-full rounded-full transition-all duration-300 ${count >= 5 ? 'bg-jade-500' : 'bg-amberTone-500'}`;
  }

  // Cập nhật pill quy tắc đặc biệt
  const rulePill = document.getElementById('rule-pill');
  let ruleText = 'Tổ hợp chuẩn phổ thông';
  if (['j', 'q', 'x', 'y'].includes(state.initial) && state.final.includes('ü')) {
    ruleText = 'Quy tắc: j/q/x/y + ü bỏ 2 chấm';
  } else if (['b', 'p', 'm', 'f'].includes(state.initial) && state.final === 'o') {
    ruleText = 'Lưu ý: Đọc có âm đệm "uo"';
  } else if (['iu', 'ui', 'un'].includes(state.final)) {
    ruleText = `Viết tắt của ${FINAL_DISPLAY_LABEL[state.final]}`;
  } else if (ASPIRATED_SET.has(state.initial)) {
    ruleText = `Âm bật hơi mạnh (${state.initial})`;
  }
  rulePill.innerHTML = `<span class="material-symbols-rounded text-[15px]">check_circle</span> ${ruleText}`;

  const initDesc = INITIAL_DETAILS[state.initial] || '';
  document.getElementById('quick-tip-preview').textContent = `Khẩu hình "${state.initial}": ${initDesc}`;
}

function prevValidFinal() {
  const keys = Object.keys(VALID_COMBINATIONS[state.initial]);
  const idx = keys.indexOf(state.final);
  state.final = keys[(idx - 1 + keys.length) % keys.length];
  updateSelectionStyles();
  updateStudioCard();
  playCurrentSyllable(false);
}

function nextValidFinal() {
  const keys = Object.keys(VALID_COMBINATIONS[state.initial]);
  const idx = keys.indexOf(state.final);
  state.final = keys[(idx + 1) % keys.length];
  updateSelectionStyles();
  updateStudioCard();
  playCurrentSyllable(false);
}

function openArticulationSheet() {
  const base = VALID_COMBINATIONS[state.initial][state.final];
  const marked = applyTone(base, state.tone);
  const initDesc = INITIAL_DETAILS[state.initial] || '';
  const finNote = FINAL_NOTES[state.final] || 'Phát âm rõ tròn các nguyên âm liên tiếp, không ngắt quãng giữa chừng.';
  const toneObj = TONES.find(t => t.id === state.tone) || TONES[0];

  document.getElementById('sheet-title').innerHTML = `
    <span class="material-symbols-rounded text-coral-600">tips_and_updates</span>
    Khẩu hình chuẩn: <span class="text-coral-700">${marked}</span>
  `;
  document.getElementById('sheet-body').innerHTML = `
    <div class="p-3.5 rounded-2xl bg-coral-50/70 border border-coral-200/80">
      <div class="text-xs font-black text-coral-800 uppercase mb-1">1. Thanh mẫu "${state.initial}"</div>
      <p class="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">${initDesc}</p>
    </div>
    <div class="p-3.5 rounded-2xl bg-jade-50/70 border border-jade-200/80">
      <div class="text-xs font-black text-jade-800 uppercase mb-1">2. Vận mẫu "${state.final}"</div>
      <p class="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">${finNote}</p>
    </div>
    <div class="p-3.5 rounded-2xl bg-amberTone-50/80 border border-amberTone-400/50">
      <div class="text-xs font-black text-amber-900 uppercase mb-1">3. ${toneObj.label} (${toneObj.pitch})</div>
      <p class="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">
        ${state.tone === 1 ? 'Giữ cao độ ổn định ở mức cao nhất (55), không lên không xuống.'
        : state.tone === 2 ? 'Đi lên dứt khoát từ trung bình lên cao (35), gần giống dấu sắc tiếng Việt.'
        : state.tone === 3 ? 'Hạ thấp xuống đáy giọng (214). Trong câu nói thực tế trước thanh 1/2/4 chỉ đọc nửa trầm (21).'
        : state.tone === 4 ? 'Rơi mạnh và dứt khoát từ cao xuống thấp (51), rõ lực.'
        : 'Đọc thật ngắn, nhẹ và lướt nhanh.'}
      </p>
    </div>
    <button onclick="playCurrentSyllable(true, this)" class="w-full min-h-[46px] rounded-2xl bg-jade-600 hover:bg-jade-700 text-white font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer">
      <span class="material-symbols-rounded text-[20px]">slow_motion_video</span>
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
// 3. TAB 2 (QUY TẮC) & TAB 3 (SO SÁNH)
// =========================================================================
let rulesRendered = false;
function renderRulesTab() {
  if (rulesRendered) return;
  rulesRendered = true;

  document.getElementById('whole-syllables-grid').innerHTML = WHOLE_SYLLABLES.map(item => `
    <button onclick="speakMandarin('${item.hz}', false, this)" class="min-h-[74px] p-2.5 rounded-2xl bg-slate-50 hover:bg-coral-50 border border-slate-200 hover:border-coral-300 text-center flex flex-col items-center justify-center transition active:scale-95 cursor-pointer">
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
          <button onclick="speakMandarin('${ex.hz}', false, this)" class="w-full min-h-[46px] px-3 py-2 rounded-xl bg-white hover:bg-jade-50 border border-slate-200 hover:border-jade-400 flex items-center justify-between gap-2 text-left transition cursor-pointer">
            <div>
              <span class="text-sm font-black text-slate-900 font-chinese">${ex.hz}</span>
              <span class="text-xs font-bold text-slate-400 ml-1.5 line-through">${ex.write}</span>
              <span class="text-xs font-black text-jade-700 ml-1">→ ${ex.read}</span>
              <div class="text-[11px] font-bold text-slate-500">${ex.mean}</div>
            </div>
            <span class="material-symbols-rounded text-jade-600 text-[20px] shrink-0">volume_up</span>
          </button>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function renderCompareCards() {
  const grid = document.getElementById('compare-cards-grid');
  if (!grid) return;
  const filtered = state.compareFilter === 'all'
    ? COMPARE_CARDS
    : COMPARE_CARDS.filter(c => c.category === state.compareFilter);

  grid.innerHTML = filtered.map(card => `
    <div class="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <span class="text-[10px] font-black uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-coral-50 text-coral-700 border border-coral-200">${card.badge}</span>
          <h3 class="text-base font-black text-slate-900 mt-1">${card.title}</h3>
        </div>
        <button onclick="speakAlternatingPair('${card.pair[0].hz}', '${card.pair[1].hz}')" class="min-h-[44px] px-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold flex items-center gap-1 transition cursor-pointer shrink-0">
          <span class="material-symbols-rounded text-[18px] text-jade-700">compare_arrows</span>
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
                  <span class="text-xl font-black text-slate-900">${p.syl}</span>
                  <span class="text-[11px] font-black px-2 py-0.5 rounded-full ${cnt >= 5 ? 'bg-jade-600 text-white' : 'bg-amberTone-100 text-amber-900'}">${cnt}/5</span>
                </div>
                <div class="text-xs font-extrabold text-slate-700 mt-0.5"><span class="font-chinese">${p.hz}</span> • ${p.mean}</div>
                <div class="text-[10px] font-black text-coral-700 mt-1">${p.tag}</div>
                <p class="text-[11px] font-semibold text-slate-600 mt-1 leading-snug">${p.note}</p>
              </div>
              <div class="flex items-center gap-1.5 pt-1">
                <button onclick="speakMandarin('${p.hz}', false, this)" class="flex-1 min-h-[40px] rounded-xl bg-jade-600 hover:bg-jade-700 text-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer">
                  <span class="material-symbols-rounded text-[17px]">volume_up</span> Nghe
                </button>
                <button id="${btnId}" onclick="startSpeechCheck('compare', { syl: '${p.syl}', hz: '${p.hz}', btnId: '${btnId}' })" class="min-h-[40px] px-2.5 rounded-xl bg-coral-600 hover:bg-coral-700 text-white flex items-center justify-center cursor-pointer" title="Đọc thử ${p.syl}">
                  <span class="material-symbols-rounded text-[18px]">mic</span>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="rounded-2xl bg-blue-50/70 border border-blue-200/70 px-3 py-2 text-xs font-bold text-blue-950">
        💡 ${card.tip}
      </div>
    </div>
  `).join('');
}

// =========================================================================
// 4. TAB 4: LUYỆN NGHE PHẢN XẠ (QUIZ)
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
    <button onclick="answerQuiz(${idx})" id="quiz-opt-${idx}" class="min-h-[72px] p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border-2 border-slate-200 flex flex-col items-center justify-center transition active:scale-95 cursor-pointer">
      <span class="text-xl sm:text-2xl font-black text-slate-900">${opt.py}</span>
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
      btn.className = 'min-h-[72px] p-3 rounded-2xl bg-jade-50 border-2 border-jade-600 flex flex-col items-center justify-center';
    } else if (i === idx) {
      btn.className = 'min-h-[72px] p-3 rounded-2xl bg-coral-50 border-2 border-coral-600 flex flex-col items-center justify-center';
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
// 5. TAB 5: CHUYỂN ĐỔI PINYIN, CẢNH BÁO BIẾN ĐIỆU & ĐỌC THỬ CÂU
// =========================================================================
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
    <button onclick="speakMandarin('${s.replace(/'/g, '')}', false, this)" class="min-h-[40px] px-3 rounded-xl bg-white hover:bg-jade-50 border border-slate-200 hover:border-jade-400 text-sm font-black text-slate-800 flex items-center gap-1 transition cursor-pointer">
      <span class="material-symbols-rounded text-[16px] text-jade-600">volume_up</span>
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
  const hanziPhrase = syllables.map(s => AudioEngine.resolveHanzi(s)).join('');
  AudioEngine.speak(hanziPhrase, { btnEl });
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
    fb.innerHTML = `<div class="font-bold text-coral-700 flex items-center gap-1.5"><span class="material-symbols-rounded text-[18px] animate-spin">sync</span> Đang nghe bạn đọc cả câu...</div>`;
  };

  rec.onresult = (ev) => {
    const heardText = ev.results[0][0].transcript || '';
    const heardItems = hanziStringToPinyinOptions(heardText);
    const heardPool = heardItems.flatMap(h => h.pys);

    let hits = 0;
    const chipsHtml = targetSyls.map(t => {
      const ok = heardPool.includes(t.base);
      if (ok) hits++;
      return `<span class="px-2 py-0.5 rounded-lg font-black ${ok ? 'bg-jade-100 text-jade-800' : 'bg-coral-100 text-coral-800'}">${t.raw}</span>`;
    }).join(' ');

    const pct = Math.round((hits / targetSyls.length) * 100);
    if (pct >= 75) {
      incrementCorrectCount('Câu tùy chỉnh', `${pct}%`);
      refreshAllDynamicViews();
    }
    fb.innerHTML = `
      <div class="flex items-center justify-between font-black">
        <span>Kết quả: <strong class="${pct >= 75 ? 'text-jade-700' : 'text-coral-700'}">${hits}/${targetSyls.length} âm tiết (${pct}%)</strong></span>
        <span class="text-slate-500 font-chinese">Nghe: "${heardText}"</span>
      </div>
      <div class="flex flex-wrap gap-1.5">${chipsHtml}</div>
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
  list.innerHTML = PRACTICE_PHRASES.map(p => {
    const cnt = state.counts[p.id] || 0;
    const btnId = `phr-mic-${p.id}`;
    return `
      <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-lg font-black text-slate-900 font-chinese">${p.hz}</span>
            <span class="text-[11px] font-black px-2 py-0.5 rounded-full ${cnt >= 5 ? 'bg-jade-600 text-white' : 'bg-amberTone-100 text-amber-900'}">Đúng: ${cnt}</span>
          </div>
          <div class="text-xs font-extrabold text-coral-700 mt-0.5">${p.py}</div>
          <div class="text-xs font-bold text-slate-500">${p.mean}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button onclick="speakMandarin('${p.hz}', false, this)" class="w-11 h-11 rounded-xl bg-jade-600 hover:bg-jade-700 text-white flex items-center justify-center transition cursor-pointer" title="Nghe mẫu">
            <span class="material-symbols-rounded text-[20px]">volume_up</span>
          </button>
          <button id="${btnId}" onclick="startSpeechCheck('phrase', { id: '${p.id}', hz: '${p.hz}', py: '${p.py}', btnId: '${btnId}' })" class="w-11 h-11 rounded-xl bg-coral-600 hover:bg-coral-700 text-white flex items-center justify-center transition cursor-pointer" title="Đọc thử">
            <span class="material-symbols-rounded text-[20px]">mic</span>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// 6. ĐIỀU HƯỚNG 5 TABS, CỬ CHỈ VUỐT NGANG MOBILE & KHỞI TẠO
// =========================================================================
function switchTab(tabName) {
  state.activeTab = tabName;
  ['studio', 'rules', 'compare', 'quiz', 'tools'].forEach(t => {
    const el = document.getElementById(`view-${t}`);
    if (el) el.classList.toggle('hidden', t !== tabName);
  });

  document.querySelectorAll('#desktop-nav .nav-item').forEach(btn => {
    const active = btn.dataset.nav === tabName;
    btn.className = `nav-item min-h-[40px] flex items-center gap-1.5 px-3.5 rounded-xl text-xs lg:text-sm font-extrabold transition cursor-pointer ${
      active ? 'bg-white text-coral-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;
  });

  document.querySelectorAll('#mobile-nav .mobile-nav-item').forEach(btn => {
    const active = btn.dataset.nav === tabName;
    btn.className = `mobile-nav-item min-h-[50px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition ${
      active ? 'text-coral-600 bg-coral-50' : 'text-slate-500'
    }`;
  });

  if (tabName === 'rules') renderRulesTab();
  if (tabName === 'compare') renderCompareCards();
  if (tabName === 'quiz' && !quizState.answer) nextQuizQuestion();
  if (tabName === 'tools') { analyzeCustomPinyin(); renderPracticePhrases(); }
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
    if (!btn) return;
    state.tone = parseInt(btn.dataset.tone, 10);
    renderToneSelector();
    updateStudioCard();
    playCurrentSyllable(false);
  });

  document.getElementById('initials-container').addEventListener('click', e => {
    const btn = e.target.closest('.init-btn');
    if (!btn) return;
    state.initial = btn.dataset.init;
    ensureValidFinal();
    updateSelectionStyles();
    updateStudioCard();
    playCurrentSyllable(false);
  });

  document.getElementById('finals-container').addEventListener('click', e => {
    const btn = e.target.closest('.fin-btn');
    if (!btn || btn.disabled) return;
    state.final = btn.dataset.fin;
    updateSelectionStyles();
    updateStudioCard();
    playCurrentSyllable(false);
  });

  document.getElementById('compare-filter-bar').addEventListener('click', e => {
    const btn = e.target.closest('.cmp-filter-btn');
    if (!btn) return;
    state.compareFilter = btn.dataset.filter;
    document.querySelectorAll('.cmp-filter-btn').forEach(b => {
      const active = b.dataset.filter === state.compareFilter;
      b.className = `cmp-filter-btn min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer ${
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
      b.className = `q-topic-btn min-h-[44px] px-3.5 rounded-2xl border-2 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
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
}

// Khởi chạy ứng dụng khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', () => {
  loadProgress();
  AudioEngine.init();
  renderToneSelector();
  buildInitialsDOM();
  buildFinalsDOM();
  updateSelectionStyles();
  updateStudioCard();
  bindEvents();
  switchTab('studio');
});