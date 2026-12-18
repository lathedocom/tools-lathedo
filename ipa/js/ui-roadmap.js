// ==========================================
// 8. RENDER LỘ TRÌNH 7 CHƯƠNG
// ==========================================
function renderChapterNav() {
  document.getElementById('chapterNav').innerHTML = CHAPTERS.map((ch, idx) => `
    <button class="chap-pill ${idx === currentChapIdx ? 'active' : ''}" onclick="selectChapter(${idx})">
      <span class="chap-num">${ch.num}</span>
      <span class="msr msr-sm">${ch.icon}</span>
      <span>${ch.title}</span>
    </button>
  `).join('');
}

function selectChapter(idx) {
  currentChapIdx = idx;
  currentSoundIdx = 0;
  selectedPracticeTarget = { text: '', ipa: '' };
  renderChapterNav();
  renderChapterBody();
}

function selectSound(idx) {
  currentSoundIdx = idx;
  const item = CHAPTERS[currentChapIdx].items[idx];
  selectedPracticeTarget = { text: item.words[0].w, ipa: item.words[0].p };
  renderChapterBody();
  speakText(item.word, currentSpeed);
}

function setPracticeTarget(text, ipa, autoSpeak = true) {
  selectedPracticeTarget = { text, ipa };
  const tEl = document.getElementById('activeTargetText');
  const iEl = document.getElementById('activeTargetIpa');
  const fb = document.getElementById('speechFeedback');
  if (tEl) tEl.textContent = text;
  if (iEl) iEl.textContent = ipa || '';
  if (fb) fb.style.display = 'none';

  document.querySelectorAll('.word-chip').forEach(c => {
    c.classList.toggle('active', c.dataset.text === text);
  });
  if (autoSpeak) speakText(text, currentSpeed);
}

function renderChapterBody() {
  const ch = CHAPTERS[currentChapIdx];
  document.getElementById('chapterBanner').innerHTML = `
    <div class="banner-header">
      <div class="step-badge">${ch.num}</div>
      <div>
        <h2>${ch.fullTitle}</h2>
        <p>${ch.desc}</p>
      </div>
    </div>
  `;

  const container = document.getElementById('chapterContent');

  if (ch.type === 'ipa') {
    const item = ch.items[currentSoundIdx];
    const st = soundStats[item.sym] || { correct: 0, attempts: 0 };
    const accPct = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) : 0;

    if (!selectedPracticeTarget.text) {
      selectedPracticeTarget = { text: item.words[0].w, ipa: item.words[0].p };
    }

    const gridHtml = `
      <div class="ipa-grid">
        ${ch.items.map((it, i) => {
          const s = soundStats[it.sym] || { correct: 0, attempts: 0 };
          let badgeCls = '';
          if (s.attempts > 0) {
            const p = s.correct / s.attempts;
            badgeCls = p >= 0.8 ? 'high' : (p >= 0.5 ? 'mid' : 'low');
          }
          return `
            <div class="ipa-card ${i === currentSoundIdx ? 'selected' : ''}" onclick="selectSound(${i})">
              <div class="ipa-symbol ipa-font">${it.sym}</div>
              <div class="ipa-word">${it.word}</div>
              <div class="ratio-badge ${badgeCls}" title="Số lần phát âm đúng / Tổng số lần phát âm">
                ${s.correct}/${s.attempts}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const practiceItems = [
      ...item.words.map(w => ({ text: w.w, ipa: w.p, label: w.w, isSentence: false })),
      ...item.sentences.map((s, idx) => ({ text: s.t, ipa: s.p, label: `Câu mẫu ${idx + 1}`, isSentence: true }))
    ];

    const detailHtml = `
      <div class="card">
        <div class="sound-hero">
          <div class="sound-hero-left">
            <div class="big-symbol-box ipa-font">${item.sym}</div>
            <div>
              <div class="hero-word">${item.word}</div>
              <div class="hero-ipa ipa-font">${item.ipaWord}</div>
              <span class="hero-tag">${item.tag}</span>
            </div>
          </div>

          <div class="stats-status-box">
            <div class="stats-row">
              <span style="display:inline-flex; align-items:center; gap:5px; color:var(--text-main);">
                <span class="msr msr-sm" style="color:var(--teal);">mic</span>
                Phát âm đúng / Tổng lần
              </span>
              <span style="color:var(--teal-text); font-size:14px;">${st.correct}/${st.attempts}${st.attempts > 0 ? ` (${accPct}%)` : ''}</span>
            </div>
            <div class="progress-bar-bg">
              <div class="progress-bar-fill" style="width:${accPct}%;"></div>
            </div>
            <div style="font-size:11.5px; color:var(--text-muted); margin-top:5px;">
              ${st.attempts === 0 ? 'Chưa có lượt đọc nào. Hãy chọn từ hoặc câu bên dưới để luyện.' : `Tỷ lệ chính xác hiện tại của âm ${item.sym} là ${accPct}%.`}
            </div>
          </div>
        </div>

        <div class="detail-layout">
          <div>
            <div class="section-title"><span class="msr msr-sm">psychology</span> Mô tả chi tiết vị trí cấu âm</div>
            <div class="anatomy-grid">
              <div class="anatomy-box lips">
                <div class="anatomy-head"><span class="msr msr-sm" style="color:#e11d48;">mood</span> 1. Môi (Lips)</div>
                <div class="anatomy-body">${item.anatomy.lips}</div>
              </div>
              <div class="anatomy-box tongue">
                <div class="anatomy-head"><span class="msr msr-sm" style="color:#059669;">waves</span> 2. Lưỡi (Tongue)</div>
                <div class="anatomy-body">${item.anatomy.tongue}</div>
              </div>
              <div class="anatomy-box jaw">
                <div class="anatomy-head"><span class="msr msr-sm" style="color:#d97706;">height</span> 3. Độ mở hàm (Jaw)</div>
                <div class="anatomy-body">${item.anatomy.jaw}</div>
              </div>
              <div class="anatomy-box air">
                <div class="anatomy-head"><span class="msr msr-sm" style="color:#2563eb;">air</span> 4. Luồng hơi & Rung cổ</div>
                <div class="anatomy-body">${item.anatomy.air}</div>
              </div>
            </div>

            ${(() => {
              const spList = SPELLING_PATTERNS[item.sym] || [];
              if (!spList.length) return '';
              return `
                <div class="spelling-box">
                  <div class="section-title" style="margin-bottom:2px; color:var(--purple);">
                    <span class="msr msr-sm">spellcheck</span> Mặt chữ thường gặp (Spelling Patterns — chạm từ để nghe)
                  </div>
                  <div class="spelling-list">
                    ${spList.map(sp => `
                      <div class="spelling-item">
                        <span class="sp-pattern">${sp.pat}</span>
                        ${sp.ex.map((exW, exIdx) => `
                          <button class="sp-ex-btn" onclick="speakText('${exW.replace(/'/g, "\\'")}', currentSpeed)">${exW}</button>${exIdx < sp.ex.length - 1 ? '<span class="sp-sep">•</span>' : ''}
                        `).join('')}
                      </div>
                    `).join('')}
                  </div>
                </div>
              `;
            })()}

            <div class="vn-tip">
              <span class="msr">lightbulb</span>
              <div><strong>Lưu ý sửa lỗi cho người Việt:</strong> ${item.vnTip}</div>
            </div>

            <div class="contrast-box">
              <div class="section-title" style="margin-bottom:4px;"><span class="msr msr-sm">compare_arrows</span> ${item.pairTitle}</div>
              <div class="pair-grid">
                ${item.pairs.map(p => `
                  <button class="pair-btn" onclick="speakText('${p.w1.split(' ')[0]} ... ${p.w2.split(' ')[0]}', Math.min(0.85, currentSpeed))">
                    <span><strong class="ipa-font">${p.w1}</strong> <span style="color:var(--text-muted)">vs</span> <strong class="ipa-font">${p.w2}</strong></span>
                    <span class="msr">volume_up</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="practice-panel">
            <div>
              <div class="section-title"><span class="msr msr-sm">mic</span> Chọn từ hoặc câu để phát âm</div>
              <div class="word-chips">
                ${practiceItems.map(pi => `
                  <button class="word-chip ${selectedPracticeTarget.text === pi.text ? 'active' : ''}"
                          data-text="${pi.text.replace(/"/g, '&quot;')}"
                          onclick="setPracticeTarget('${pi.text.replace(/'/g, "\\'")}', '${pi.ipa.replace(/'/g, "\\'")}')">
                    <strong>${pi.label}</strong>
                    ${!pi.isSentence ? `<span class="ipa-mini ipa-font">${pi.ipa}</span>` : ''}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="active-target-card">
              <div class="target-label">Mục tiêu phát âm hiện tại:</div>
              <div class="target-phrase" id="activeTargetText">${selectedPracticeTarget.text}</div>
              <div class="target-ipa ipa-font" id="activeTargetIpa">${selectedPracticeTarget.ipa}</div>

              <div class="btn-row">
                <button class="btn btn-teal" onclick="speakText(selectedPracticeTarget.text, currentSpeed)">
                  <span class="msr">volume_up</span> Nghe mẫu
                </button>
                <button class="btn btn-light" onclick="speakText(selectedPracticeTarget.text, 0.6)">
                  <span class="msr">slow_motion_video</span> Nghe chậm
                </button>
                <button class="btn btn-mic" id="micBtn" onclick="startSpeechCheck(selectedPracticeTarget.text, 'micBtn', 'speechFeedback', '${item.sym}')">
                  <span class="msr">mic</span> Đọc kiểm tra
                </button>
              </div>
            </div>

            <div class="feedback-box" id="speechFeedback"></div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = gridHtml + detailHtml;
  } else {
    container.innerHTML = ch.rules.map((r, rIdx) => `
      <div class="rule-card">
        <div class="rule-badge-title">
          <span class="rule-tag-pill">${r.tag}</span>
          <h3>${r.title}</h3>
        </div>
        <p class="rule-desc">${r.desc}</p>
        <div class="rule-ex-grid">
          ${r.examples.map((ex, eIdx) => {
            const cleanSpeak = ex.text.replace(/\s*\/\s*/g, ', ').trim();
            const fbId = `rule-fb-${rIdx}-${eIdx}`;
            const btnId = `rule-btn-${rIdx}-${eIdx}`;
            return `
              <div class="rule-ex-item">
                <div class="rule-ex-top">
                  <div>
                    <div class="rule-ex-word">${ex.text}</div>
                    <div class="rule-ex-ipa ipa-font">${ex.ipa}</div>
                    <div class="rule-ex-note">${ex.note}</div>
                  </div>
                  <div class="mini-btn-group">
                    <button class="mini-icon-btn" title="Nghe chuẩn" onclick="speakText('${cleanSpeak.replace(/'/g, "\\'")}', currentSpeed)">
                      <span class="msr msr-sm">volume_up</span>
                    </button>
                    <button class="mini-icon-btn mic" id="${btnId}" title="Đọc kiểm tra" onclick="startSpeechCheck('${cleanSpeak.replace(/'/g, "\\'")}', '${btnId}', '${fbId}', null)">
                      <span class="msr msr-sm">mic</span>
                    </button>
                  </div>
                </div>
                <div class="feedback-box" id="${fbId}"></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `).join('');
  }
}
