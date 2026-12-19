// ==========================================
// 9. TAB LUYỆN PHÁT ÂM (CÂU MẪU & TỰ DO)
// ==========================================
function switchPracticeSubtab(sub) {
  document.getElementById('practice-samples-view').style.display = (sub === 'samples') ? 'block' : 'none';
  document.getElementById('practice-free-view').style.display = (sub === 'free') ? 'block' : 'none';
  document.getElementById('subtab-samples').classList.toggle('active', sub === 'samples');
  document.getElementById('subtab-free').classList.toggle('active', sub === 'free');
  if (sub === 'free') analyzeFreeText();
}

function renderSampleCategoryNav() {
  document.getElementById('sampleCategoryNav').innerHTML = SAMPLE_CATEGORIES.map((cat, idx) => `
    <button class="chap-pill ${idx === currentSampleCatIdx ? 'active' : ''}" onclick="selectSampleCategory(${idx})">
      <span class="chap-num">${idx + 1}</span>
      <span class="msr msr-sm">${cat.icon}</span>
      <span>${cat.title}</span>
    </button>
  `).join('');
}

function selectSampleCategory(idx) {
  currentSampleCatIdx = idx;
  renderSampleCategoryNav();
  renderSampleSentences();
}

function renderSampleSentences() {
  const cat = SAMPLE_CATEGORIES[currentSampleCatIdx];
  document.getElementById('sampleSentencesList').innerHTML = cat.items.map((item, idx) => {
    const btnId = `smp-btn-${idx}`;
    const fbId = `smp-fb-${idx}`;
    return `
      <div class="sample-card">
        <div class="sample-top">
          <div style="flex:1; min-width:220px;">
            <div class="sample-sentence">${item.text}</div>
            <div class="sample-ipa ipa-font">${item.ipa}</div>
            <div class="sample-guide">
              <span class="guide-tag tone"><span class="msr msr-xs">equalizer</span> ${item.tone}</span>
              <span class="guide-tag link"><span class="msr msr-xs">link</span> ${item.link}</span>
              <span class="guide-tag focus"><span class="msr msr-xs">star</span> ${item.focus}</span>
            </div>
          </div>
          <div class="mini-btn-group">
            <button class="mini-icon-btn" title="Nghe chuẩn" onclick="speakText('${item.text.replace(/'/g, "\\'")}', currentSpeed)">
              <span class="msr msr-sm">volume_up</span>
            </button>
            <button class="mini-icon-btn" title="Nghe chậm" style="color:var(--text-sub);" onclick="speakText('${item.text.replace(/'/g, "\\'")}', 0.65)">
              <span class="msr msr-sm">slow_motion_video</span>
            </button>
            <button class="mini-icon-btn mic" id="${btnId}" title="Đọc kiểm tra" onclick="startSpeechCheck('${item.text.replace(/'/g, "\\'")}', '${btnId}', '${fbId}', null)">
              <span class="msr msr-sm">mic</span>
            </button>
          </div>
        </div>
        <div class="feedback-box" id="${fbId}" style="margin-top:10px;"></div>
      </div>
    `;
  }).join('');
}

function initFreeExamples() {
  document.getElementById('freeQuickExamples').innerHTML = FREE_QUICK_EXAMPLES.map((ex, i) => `
    <button class="word-chip" onclick="useFreeExample(${i})">
      <span class="msr msr-sm" style="color:var(--teal);">auto_awesome</span> Ví dụ ${i + 1}
    </button>
  `).join('');
}

function useFreeExample(idx) {
  const inp = document.getElementById('customPhraseInput');
  inp.value = FREE_QUICK_EXAMPLES[idx];
  analyzeFreeText();
  speakText(inp.value, currentSpeed);
}

function speakCustom(rate) {
  const text = document.getElementById('customPhraseInput').value.trim();
  if (text) speakText(text, rate);
}

function checkCustomPronunciation() {
  const text = document.getElementById('customPhraseInput').value.trim();
  if (!text) return;
  startSpeechCheck(text, 'customMicBtn', 'customFeedback', null);
}
