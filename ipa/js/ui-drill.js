// ==========================================
// 11. LUYỆN TAI ĐA CHỦ ĐỀ
// ==========================================
function renderDrillCategoryNav() {
  document.getElementById('drillCategoryNav').innerHTML = DRILL_CATEGORIES.map((cat, idx) => `
    <button class="chap-pill ${cat.id === currentDrillCat ? 'active' : ''}" onclick="selectDrillCategory('${cat.id}')">
      <span class="msr msr-sm">${cat.icon}</span>
      <span>${cat.title}</span>
    </button>
  `).join('');
}

function selectDrillCategory(catId) {
  currentDrillCat = catId;
  renderDrillCategoryNav();
  nextQuizQuestion();
}

function nextQuizQuestion() {
  quizAnswered = false;
  document.getElementById('quizHint').textContent = '';

  const pool = currentDrillCat === 'all'
    ? DRILL_BANK
    : DRILL_BANK.filter(q => q.cat === currentDrillCat);

  let nextItem = pool[Math.floor(Math.random() * pool.length)];
  if (pool.length > 1 && currentQuiz && nextItem.audio === currentQuiz.audio) {
    nextItem = pool[(pool.indexOf(nextItem) + 1) % pool.length];
  }
  currentQuiz = nextItem;

  document.getElementById('quizCatBadge').innerHTML = `<span class="msr msr-xs">hearing</span> ${currentQuiz.label}`;
  document.getElementById('quizPrompt').textContent = currentQuiz.prompt;

  // Xáo trộn vị trí đáp án
  const shuffledOpts = [...currentQuiz.options].sort(() => Math.random() - 0.5);
  document.getElementById('quizOptions').innerHTML = shuffledOpts.map(opt => `
    <button class="quiz-opt ipa-font" data-val="${opt.replace(/"/g, '&quot;')}" onclick="checkQuizAnswer(this)">${opt}</button>
  `).join('');

  setTimeout(() => playQuizAudio(currentSpeed), 220);
}

function playQuizAudio(rate) {
  if (currentQuiz) speakText(currentQuiz.audio, rate);
}

function checkQuizAnswer(btn) {
  if (quizAnswered) return;
  quizAnswered = true;
  quizTotal++;

  const chosen = btn.dataset.val;
  const isRight = chosen === currentQuiz.answer;

  if (isRight) {
    quizScore++;
    btn.classList.add('correct');
    document.getElementById('quizHint').textContent = 'Chính xác! ' + currentQuiz.hint;
  } else {
    btn.classList.add('wrong');
    document.getElementById('quizHint').textContent = 'Chưa đúng. ' + currentQuiz.hint;
    document.querySelectorAll('.quiz-opt').forEach(b => {
      if (b.dataset.val === currentQuiz.answer) b.classList.add('correct');
    });
  }
  document.getElementById('quizScore').textContent = quizScore;
  document.getElementById('quizTotal').textContent = quizTotal;
}
