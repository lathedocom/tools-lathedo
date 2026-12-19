// ==========================================
// 12. ĐIỀU HƯỚNG & MODAL
// ==========================================
function switchView(view) {
  ['roadmap', 'practice', 'drill'].forEach(v => {
    document.getElementById('view-' + v).style.display = (v === view) ? 'block' : 'none';
    const dBtn = document.getElementById('dtab-' + v);
    const mBtn = document.getElementById('mtab-' + v);
    if (dBtn) dBtn.classList.toggle('active', v === view);
    if (mBtn) mBtn.classList.toggle('active', v === view);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (view === 'drill' && !currentQuiz) nextQuizQuestion();
}

function openGuide() { loadVoices(); document.getElementById('guideModal').style.display = 'flex'; }
function closeGuide() { document.getElementById('guideModal').style.display = 'none'; }

// Khởi chạy ứng dụng
updateHeaderStats();
updateMicModeUI();
renderChapterNav();
renderChapterBody();
renderSampleCategoryNav();
renderSampleSentences();
renderDrillCategoryNav();
initFreeExamples();
analyzeFreeText();
