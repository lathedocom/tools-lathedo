// ==========================================
// 8. RENDER LỘ TRÌNH 8 CHƯƠNG (HỖ TRỢ IPA, HYBRID & RULES)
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
    c.classList.toggle('active', (c.dataset.text || '').toLowerCase() === text.toLowerCase());
  });
  if (autoSpeak) speakText(text, currentSpeed);
}

function escJsStr(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function buildRulesHtml(rules) {
  return rules.map((rule, rIdx) => {
    if (rule.groups && rule.groups.length) {
      const groupsHtml = rule.groups.map((grp, gIdx) => {
        const kind = grp.kind || 'single';
        const gridCls = kind === 'pair' ? 'ex-grid-pair' : (kind === 'sentence' ? 'ex-grid-sentence' : 'ex-grid-single');

        const cardsHtml = grp.items.map((it, iIdx) => {
          const uid = `rule-${rIdx}-g-${gIdx}-i-${iIdx}`;

          if (kind === 'pair') {
            const s1 = it.speak1 || it.w1;
            const s2 = it.speak2 || it.w2;
            const sep = it.sep || 'vs.';
            return `
              <div class="ex-unit-card pair-card">
                <div class="ex-unit-top">
                  <div class="pair-display">
                    <div class="pair-side">
                      <span class="pair-word"><span class="pair-num-badge">1</span> ${it.w1}</span>
                      <span class="pair-ipa ipa-font">${it.ipa1}</span>
                    </div>
                    <span class="pair-sep">${sep}</span>
                    <div class="pair-side">
                      <span class="pair-word"><span class="pair-num-badge">2</span> ${it.w2}</span>
                      <span class="pair-ipa ipa-font">${it.ipa2}</span>
                    </div>
                  </div>
                  <div class="mini-btn-group">
                    <button class="mini-icon-btn" title="Nghe lần lượt: (1) ${escJsStr(s1)} → (2) ${escJsStr(s2)}"
                            onclick="speakPair('${escJsStr(s1)}', '${escJsStr(s2)}')">
                      <span class="msr msr-sm">volume_up</span>
                    </button>
                    <button class="mini-icon-btn mic" id="mic-${uid}" title="Ghi âm kiểm tra xem giống từ 1 hay từ 2"
                            onclick="startPairSpeechCheck('${escJsStr(it.w1)}', '${escJsStr(s1)}', '${escJsStr(it.ipa1)}', '${escJsStr(it.w2)}', '${escJsStr(s2)}', '${escJsStr(it.ipa2)}', 'mic-${uid}', 'fb-${uid}')">
                      <span class="msr msr-sm">mic</span>
                    </button>
                  </div>
                </div>
                ${it.note ? `<div class="ex-unit-note">${it.note}</div>` : ''}
                <div id="fb-${uid}" class="feedback-box"></div>
              </div>
            `;
          }

          if (kind === 'sentence') {
            const cleanSpeak = it.text.replace(/\(.*?\)/g, '').trim();
            return `
              <div class="ex-unit-card sentence-card">
                <div class="ex-unit-top">
                  <div style="flex:1; min-width:0;">
                    <div class="rule-ex-word">${it.text}</div>
                    <div class="rule-ex-ipa ipa-font">${it.ipa}</div>
                    ${it.note ? `<div class="rule-ex-note">${it.note}</div>` : ''}
                  </div>
                  <div class="mini-btn-group">
                    <button class="mini-icon-btn" title="Nghe chuẩn" onclick="speakText('${escJsStr(cleanSpeak)}', currentSpeed)">
                      <span class="msr msr-sm">volume_up</span>
                    </button>
                    <button class="mini-icon-btn" title="Nghe chậm" onclick="speakText('${escJsStr(cleanSpeak)}', 0.65)">
                      <span class="msr msr-sm">slow_motion_video</span>
                    </button>
                    <button class="mini-icon-btn mic" id="mic-${uid}" title="Ghi âm & Phân tích ngữ điệu"
                            onclick="startSpeechCheck('${escJsStr(cleanSpeak)}', 'mic-${uid}', 'fb-${uid}', null)">
                      <span class="msr msr-sm">mic</span>
                    </button>
                  </div>
                </div>
                <div id="fb-${uid}" class="feedback-box"></div>
              </div>
            `;
          }

          // Default: single word / phrase card
          const speakVal = it.speak || it.w;
          return `
            <div class="ex-unit-card single-card">
              <div class="ex-unit-top">
                <div class="single-info">
                  <div class="single-word">${it.w}</div>
                  <div class="single-ipa ipa-font">${it.ipa}</div>
                  ${it.note ? `<div class="ex-unit-note">${it.note}</div>` : ''}
                </div>
                <div class="mini-btn-group">
                  <button class="mini-icon-btn" title="Nghe từ ${escJsStr(speakVal)}"
                          onclick="speakText('${escJsStr(speakVal)}', currentSpeed)">
                    <span class="msr msr-sm">volume_up</span>
                  </button>
                  <button class="mini-icon-btn mic" id="mic-${uid}" title="Ghi âm kiểm tra từ ${escJsStr(speakVal)}"
                          onclick="startSpeechCheck('${escJsStr(speakVal)}', 'mic-${uid}', 'fb-${uid}', null)">
                    <span class="msr msr-sm">mic</span>
                  </button>
                </div>
              </div>
              <div id="fb-${uid}" class="feedback-box"></div>
            </div>
          `;
        }).join('');

        return `
          <div class="rule-group-block">
            ${grp.subTitle ? `<div class="rule-group-title">${grp.subTitle}</div>` : ''}
            <div class="${gridCls}">${cardsHtml}</div>
          </div>
        `;
      }).join('');

      return `
        <div class="rule-card">
          <div class="rule-badge-title">
            <span class="rule-tag-pill">${rule.tag}</span>
            <h3>${rule.title}</h3>
          </div>
          <p class="rule-desc">${rule.desc}</p>
          ${groupsHtml}
        </div>
      `;
    }

    // Fallback cho dữ liệu dạng examples cũ (nếu có)
    return `
      <div class="rule-card">
        <div class="rule-badge-title">
          <span class="rule-tag-pill">${rule.tag}</span>
          <h3>${rule.title}</h3>
        </div>
        <p class="rule-desc">${rule.desc}</p>
        <div class="rule-ex-grid">
          ${(rule.examples || []).map((ex, eIdx) => {
            const cleanSpeak = ex.text.replace(/\(.*?\)/g, '').replace(/→/g, ',').replace(/\//g, ',').replace(/•/g, ',').replace(/vs\./g, ',').replace(/'/g, "\\'");
            const uid = `rule-${rIdx}-ex-${eIdx}`;
            return `
              <div class="rule-ex-item">
                <div class="rule-ex-top">
                  <div>
                    <div class="rule-ex-word">${ex.text}</div>
                    <div class="rule-ex-ipa ipa-font">${ex.ipa}</div>
                    <div class="rule-ex-note">${ex.note}</div>
                  </div>
                  <div class="mini-btn-group">
                    <button class="mini-icon-btn" title="Nghe mẫu" onclick="speakText('${cleanSpeak}')">
                      <span class="msr msr-sm">volume_up</span>
                    </button>
                    <button class="mini-icon-btn mic" id="mic-${uid}" title="Đọc kiểm tra"
                            onclick="startSpeechCheck('${cleanSpeak}', 'mic-${uid}', 'fb-${uid}', null)">
                      <span class="msr msr-sm">mic</span>
                    </button>
                  </div>
                </div>
                <div id="fb-${uid}" class="feedback-box"></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

function getWordIpaForSound(word, itemWords) {
  const clean = word.toLowerCase().trim();
  const found = (itemWords || []).find(x => x.w.toLowerCase() === clean);
  if (found && found.p) return found.p;
  if (typeof IPA_DICT !== 'undefined' && IPA_DICT[clean]) return '/' + IPA_DICT[clean] + '/';
  if (typeof fallbackWordToIPA === 'function') return '/' + fallbackWordToIPA(clean) + '/';
  return '';
}

function selectSpellingWord(word) {
  const ch = CHAPTERS[currentChapIdx];
  const item = ch && ch.items ? ch.items[currentSoundIdx] : null;
  const ipa = getWordIpaForSound(word, item ? item.words : []);
  setPracticeTarget(word, ipa, true);
  const panel = document.querySelector('.practice-panel');
  if (panel && window.innerWidth < 860) {
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function buildIpaSectionHtml(items) {
  const item = items[currentSoundIdx];
  const st = soundStats[item.sym] || { correct: 0, attempts: 0 };
  const accPct = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) : 0;

  if (!selectedPracticeTarget.text) {
    selectedPracticeTarget = { text: item.words[0].w, ipa: item.words[0].p };
  }

  const hasGroups = items.some(it => it.group);
  let gridHtml = '';

  const renderCard = (it, i) => {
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
  };

  if (hasGroups) {
    const groupOrder = [];
    items.forEach((it, idx) => {
      const gName = it.group || 'Âm IPA';
      let gObj = groupOrder.find(g => g.name === gName);
      if (!gObj) {
        gObj = { name: gName, list: [] };
        groupOrder.push(gObj);
      }
      gObj.list.push({ it, idx });
    });
    gridHtml = groupOrder.map(g => `
      <div class="ipa-group-heading">
        <span class="msr msr-sm" style="color:var(--brand);">label</span> ${g.name}
      </div>
      <div class="ipa-grid">
        ${g.list.map(x => renderCard(x.it, x.idx)).join('')}
      </div>
    `).join('');
  } else {
    gridHtml = `
      <div class="ipa-grid">
        ${items.map((it, i) => renderCard(it, i)).join('')}
      </div>
    `;
  }

  const spList = SPELLING_PATTERNS[item.sym] || [];
  const mergedWords = [];
  const seenWords = new Set();

  // 1) Đưa các từ mẫu gốc vào trước
  item.words.forEach(w => {
    const key = w.w.toLowerCase();
    if (!seenWords.has(key)) {
      seenWords.add(key);
      mergedWords.push({ text: w.w, ipa: w.p, label: w.w });
    }
  });
  // 2) Bổ sung đầy đủ mọi từ từ Mặt chữ thường gặp (Spelling Patterns)
  spList.forEach(sp => {
    (sp.ex || []).forEach(exW => {
      const key = exW.toLowerCase();
      if (!seenWords.has(key)) {
        seenWords.add(key);
        mergedWords.push({ text: exW, ipa: getWordIpaForSound(exW, item.words), label: exW });
      }
    });
  });

  const extraPack = (typeof SOUND_EXTRA_PRACTICE !== 'undefined' && SOUND_EXTRA_PRACTICE[item.sym]) || { phrases: [], sentences: [] };
  const practicePhrases = (extraPack.phrases || []).map(ph => ({ text: ph.t, ipa: ph.p, label: ph.t }));
  const practiceSentences = [
    ...item.sentences.map(s => ({ text: s.t, ipa: s.p })),
    ...(extraPack.sentences || []).map(s => ({ text: s.t, ipa: s.p }))
  ].map((s, idx) => ({ ...s, label: `Câu ${idx + 1}` }));

  const spellingHtml = spList.length ? `
    <div class="spelling-box">
      <div class="section-title" style="margin-bottom:2px; color:var(--purple);">
        <span class="msr msr-sm">spellcheck</span> Mặt chữ thường gặp (chạm từ để nghe & chọn luyện Micro)
      </div>
      <div class="spelling-list">
        ${spList.map(sp => `
          <div class="spelling-item">
            <span class="sp-pattern">${sp.pat}</span>
            ${sp.ex.map((exW, exIdx) => `
              <button class="sp-ex-btn" onclick="selectSpellingWord('${escJsStr(exW)}')">${exW}</button>${exIdx < sp.ex.length - 1 ? '<span class="sp-sep">•</span>' : ''}
            `).join('')}
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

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

          ${spellingHtml}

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
            <div class="section-title"><span class="msr msr-sm">mic</span> Chọn từ, cụm từ hoặc câu để phát âm</div>

            <div class="practice-sublabel">
              <span>Từ đơn đầy đủ theo Mặt chữ thường gặp</span>
              <span class="practice-count-pill">${mergedWords.length} từ</span>
            </div>
            <div class="word-chips practice-chips-scroll">
              ${mergedWords.map(pi => `
                <button class="word-chip ${selectedPracticeTarget.text.toLowerCase() === pi.text.toLowerCase() ? 'active' : ''}"
                        data-text="${pi.text.replace(/"/g, '&quot;')}"
                        onclick="setPracticeTarget('${escJsStr(pi.text)}', '${escJsStr(pi.ipa)}')">
                  <strong>${pi.label}</strong>
                  <span class="ipa-mini ipa-font">${pi.ipa}</span>
                </button>
              `).join('')}
            </div>

            ${practicePhrases.length ? `
              <div class="practice-sublabel" style="margin-top:11px;">
                <span>Cụm từ mẫu chứa âm ${item.sym}</span>
                <span class="practice-count-pill phrase">${practicePhrases.length} cụm</span>
              </div>
              <div class="word-chips">
                ${practicePhrases.map(pi => `
                  <button class="word-chip phrase-chip ${selectedPracticeTarget.text === pi.text ? 'active' : ''}"
                          data-text="${pi.text.replace(/"/g, '&quot;')}"
                          onclick="setPracticeTarget('${escJsStr(pi.text)}', '${escJsStr(pi.ipa)}')">
                    <strong>${pi.label}</strong>
                  </button>
                `).join('')}
              </div>
            ` : ''}

            <div class="practice-sublabel" style="margin-top:11px;">
              <span>Câu mẫu luyện ngữ điệu & nối âm</span>
              <span class="practice-count-pill sent">${practiceSentences.length} câu</span>
            </div>
            <div class="word-chips">
              ${practiceSentences.map(pi => `
                <button class="word-chip sent-chip ${selectedPracticeTarget.text === pi.text ? 'active' : ''}"
                        data-text="${pi.text.replace(/"/g, '&quot;')}"
                        onclick="setPracticeTarget('${escJsStr(pi.text)}', '${escJsStr(pi.ipa)}')">
                  <span class="msr msr-xs">chat</span>
                  <strong>${pi.label}</strong>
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

  return gridHtml + detailHtml;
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
    container.innerHTML = buildIpaSectionHtml(ch.items);
  } else if (ch.type === 'hybrid') {
    container.innerHTML = buildRulesHtml(ch.rules) + `
      <div class="hybrid-divider">
        <div class="ipa-group-heading">
          <span class="msr msr-sm" style="color:var(--brand);">record_voice_over</span> 16 Phụ âm cốt lõi (Chạm từng âm để xem khẩu hình & luyện Micro)
        </div>
        ${buildIpaSectionHtml(ch.items)}
      </div>
    `;
  } else {
    container.innerHTML = buildRulesHtml(ch.rules);
  }
}
