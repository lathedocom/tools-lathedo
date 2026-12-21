(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  L.DEFAULT_CHAPTER_BAR = {
    enabled: false,
    position: 'bottom', // 'top' | 'bottom'
    style: 'vox',       // 'vox' | 'minimal' | 'pill'
    height: 30,
    accentColor: '#f59e0b',
    bgOpacity: 84,
    showNumbers: true,
    fontSize: 13
  };

  L.getChapterBarConfig = () => {
    const d = L.DEFAULT_CHAPTER_BAR;
    if (!L.state.chapterBar || typeof L.state.chapterBar !== 'object') {
      L.state.chapterBar = { ...d };
    }
    const c = L.state.chapterBar;
    c.enabled = !!c.enabled;
    c.position = c.position === 'top' ? 'top' : 'bottom';
    c.style = ['vox', 'minimal', 'pill'].includes(c.style) ? c.style : 'vox';
    c.height = L.clamp(Number(c.height) || d.height, 20, 52);
    c.accentColor = c.accentColor || d.accentColor;
    c.bgOpacity = L.clamp(typeof c.bgOpacity === 'number' ? c.bgOpacity : d.bgOpacity, 20, 100);
    c.showNumbers = c.showNumbers !== false;
    c.fontSize = L.clamp(Number(c.fontSize) || d.fontSize, 10, 22);
    return c;
  };

  let chapterCacheSig = '';
  let chapterCacheVal = null;

  // Gom các cảnh thành danh sách chương nối tiếp nhau (có cache theo chữ ký cảnh)
  L.computeChapters = () => {
    const scenes = (L.state && L.state.scenes) || [];
    if (!scenes.length) return { chapters: [], totalDur: 0 };

    let sig = '';
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      sig += `${sc.id}|${sc.duration}|${sc.chapterTitle || ''}|${(sc.headline && sc.headline.text) || ''};`;
    }
    if (sig === chapterCacheSig && chapterCacheVal) return chapterCacheVal;

    const hasExplicit = scenes.some((sc) => sc && typeof sc.chapterTitle === 'string' && sc.chapterTitle.trim().length > 0);
    const chapters = [];
    let t = 0;

    if (hasExplicit) {
      scenes.forEach((sc, idx) => {
        const dur = Math.max(0.5, Number(sc.duration) || 6);
        const title = (sc.chapterTitle || '').trim();
        if (title) {
          chapters.push({ index: chapters.length + 1, title, startT: t, endT: t + dur, sceneIndices: [idx] });
        } else if (chapters.length > 0) {
          const prev = chapters[chapters.length - 1];
          prev.endT = t + dur;
          prev.sceneIndices.push(idx);
        } else {
          const fallback = (sc.headline && sc.headline.text && sc.headline.text.trim())
            ? sc.headline.text.trim().slice(0, 28)
            : 'Mở đầu';
          chapters.push({ index: 1, title: fallback, startT: t, endT: t + dur, sceneIndices: [idx] });
        }
        t += dur;
      });
    } else {
      scenes.forEach((sc, idx) => {
        const dur = Math.max(0.5, Number(sc.duration) || 6);
        const fallback = (sc.headline && sc.headline.text && sc.headline.text.trim())
          ? sc.headline.text.trim().slice(0, 28)
          : `Phần ${idx + 1}`;
        chapters.push({ index: idx + 1, title: fallback, startT: t, endT: t + dur, sceneIndices: [idx] });
        t += dur;
      });
    }

    chapterCacheSig = sig;
    chapterCacheVal = { chapters, totalDur: t };
    return chapterCacheVal;
  };

  function formatYtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
  }

  L.copyYouTubeChapters = () => {
    const { chapters } = L.computeChapters();
    const cfg = L.getChapterBarConfig();
    if (!chapters.length) {
      L.showToast('Chưa có cảnh nào để tạo mốc chương');
      return;
    }
    const lines = chapters.map((ch) => {
      const num = cfg.showNumbers ? `${String(ch.index).padStart(2, '0')}. ` : '';
      return `${formatYtTime(ch.startT)} ${num}${ch.title}`;
    }).join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines)
        .then(() => L.showToast(`Đã sao chép ${chapters.length} mốc chương YouTube`))
        .catch(() => L.showToast('Không thể truy cập Clipboard trình duyệt'));
    } else {
      window.prompt('Sao chép mốc chương YouTube:', lines);
    }
  };

  function fitTextWithEllipsis(g, text, maxW) {
    if (maxW <= 12) return '';
    if (g.measureText(text).width <= maxW) return text;
    let lo = 0, hi = text.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (g.measureText(text.slice(0, mid) + '…').width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return lo > 0 ? text.slice(0, lo) + '…' : '';
  }

  // Vẽ Thanh tiến trình chia chương (nằm ngoài lớp chuyển cảnh nên đứng yên ổn định)
  L.drawChapterProgressBar = (g, W, H, globalT) => {
    const cfg = L.getChapterBarConfig();
    if (!cfg.enabled) return;

    const { chapters, totalDur } = L.computeChapters();
    if (!chapters.length || totalDur <= 0) return;

    const curT = L.clamp(Number(globalT) || 0, 0, totalDur);
    const barH = cfg.height;
    const isTop = cfg.position === 'top';
    const accent = cfg.accentColor || '#f59e0b';
    const bgAlpha = L.clamp(cfg.bgOpacity / 100, 0.2, 1);
    const gap = 3;

    const isPill = cfg.style === 'pill';
    const isMinimal = cfg.style === 'minimal';
    const padX = isPill ? Math.round(Math.min(28, W * 0.03)) : 0;
    const padY = isPill ? 12 : 0;
    const totalW = W - padX * 2;
    const barY = isTop ? padY : (H - barH - padY);

    let activeCh = chapters[0];
    for (const ch of chapters) {
      if (curT >= ch.startT) activeCh = ch;
    }

    // Xác định có cần rút gọn nhãn (khung dọc 9:16 hoặc quá nhiều chương)
    const minSegW = Math.min(...chapters.map((ch) => ((ch.endT - ch.startT) / totalDur) * totalW));
    const compactMode = minSegW < 88;

    g.save();

    if (isMinimal) {
      // Kiểu Tối giản: thanh mảnh 6px sát mép + thẻ tên chương hiện tại ngay cạnh
      const trackH = 6;
      const trackY = isTop ? 0 : H - trackH;

      g.fillStyle = `rgba(9, 9, 11, ${(bgAlpha * 0.72).toFixed(3)})`;
      g.fillRect(0, trackY, W, trackH);

      chapters.forEach((ch) => {
        const sx = (ch.startT / totalDur) * W;
        const sw = Math.max(2, ((ch.endT - ch.startT) / totalDur) * W - gap);
        const segDur = Math.max(0.01, ch.endT - ch.startT);
        const fillP = curT >= ch.endT ? 1 : (curT <= ch.startT ? 0 : L.clamp((curT - ch.startT) / segDur, 0, 1));

        g.fillStyle = 'rgba(255, 255, 255, 0.16)';
        g.fillRect(sx, trackY, sw, trackH);

        if (fillP > 0) {
          g.fillStyle = accent;
          g.fillRect(sx, trackY, sw * fillP, trackH);
        }
      });

      // Nhãn chương đang phát
      const numStr = cfg.showNumbers ? `${String(activeCh.index).padStart(2, '0')}. ` : '';
      const lbl = `${numStr}${activeCh.title}`;
      g.font = `700 ${cfg.fontSize}px "Be Vietnam Pro", sans-serif`;
      const tw = g.measureText(lbl).width + 20;
      const pillH = cfg.fontSize + 12;
      const pillY = isTop ? (trackH + 8) : (trackY - pillH - 8);
      const pillX = 16;

      g.fillStyle = `rgba(9, 9, 11, ${bgAlpha.toFixed(3)})`;
      L.drawRoundRectPath(g, pillX, pillY, Math.min(W - 32, tw), pillH, 6);
      g.fill();
      g.fillStyle = accent;
      g.fillRect(pillX, pillY + 4, 3.5, pillH - 8);

      g.fillStyle = '#fafafa';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(fitTextWithEllipsis(g, lbl, W - 56), pillX + 12, pillY + pillH / 2 + 0.5);

      g.restore();
      return;
    }

    // Kiểu VOX Báo chí & Bo tròn nổi (Pill)
    if (isPill) {
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.4)';
      g.shadowBlur = 12;
      g.shadowOffsetY = 3;
      g.fillStyle = `rgba(9, 9, 11, ${bgAlpha.toFixed(3)})`;
      L.drawRoundRectPath(g, padX, barY, totalW, barH, 8);
      g.fill();
      g.restore();
      g.beginPath();
      L.drawRoundRectPath(g, padX, barY, totalW, barH, 8);
      g.clip();
    } else {
      g.fillStyle = `rgba(9, 9, 11, ${bgAlpha.toFixed(3)})`;
      g.fillRect(0, barY, W, barH);
    }

    chapters.forEach((ch, idx) => {
      const segX = padX + (ch.startT / totalDur) * totalW;
      const rawW = ((ch.endT - ch.startT) / totalDur) * totalW;
      const segW = Math.max(2, idx < chapters.length - 1 ? rawW - gap : rawW);
      const segDur = Math.max(0.01, ch.endT - ch.startT);
      const fillP = curT >= ch.endT ? 1 : (curT <= ch.startT ? 0 : L.clamp((curT - ch.startT) / segDur, 0, 1));
      const isActive = ch === activeCh;
      const isDone = curT >= ch.endT;

      // Nền từng khúc chương
      g.fillStyle = isActive ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.05)';
      g.fillRect(segX, barY, segW, barH);

      // Vệt tiến trình chạy màu nhấn
      if (fillP > 0) {
        g.save();
        g.fillStyle = accent;
        g.globalAlpha = isDone ? 0.38 : 0.28;
        g.fillRect(segX, barY, segW * fillP, barH);
        g.globalAlpha = 1;
        const lineH = 3.5;
        const lineY = isTop ? (barY + barH - lineH) : barY;
        g.fillRect(segX, lineY, segW * fillP, lineH);
        g.restore();
      }

      // Chữ bên trong từng khúc
      g.font = `${isActive ? '800' : '600'} ${cfg.fontSize}px "Be Vietnam Pro", sans-serif`;
      g.fillStyle = isActive ? '#ffffff' : (isDone ? '#d4d4d8' : '#a1a1aa');
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      let disp = '';
      if (compactMode) {
        disp = segW >= 24 ? String(ch.index).padStart(2, '0') : '';
      } else {
        const num = cfg.showNumbers ? `${String(ch.index).padStart(2, '0')}. ` : '';
        disp = fitTextWithEllipsis(g, `${num}${ch.title}`, segW - 14);
      }

      if (disp) {
        g.fillText(disp, segX + segW / 2, barY + barH / 2 + 0.5);
      }
    });

    g.restore();

    // Nếu ở chế độ rút gọn (9:16 nhiều chương), hiện thêm tên chương đang phát ngay sát thanh
    if (compactMode) {
      const numStr = cfg.showNumbers ? `${String(activeCh.index).padStart(2, '0')}. ` : '';
      const lbl = `${numStr}${activeCh.title}`;
      g.save();
      g.font = `700 ${cfg.fontSize}px "Be Vietnam Pro", sans-serif`;
      const tw = Math.min(W - 32, g.measureText(lbl).width + 20);
      const pillH = cfg.fontSize + 10;
      const pillY = isTop ? (barY + barH + 6) : (barY - pillH - 6);
      const pillX = (W - tw) / 2;

      g.fillStyle = `rgba(9, 9, 11, ${bgAlpha.toFixed(3)})`;
      L.drawRoundRectPath(g, pillX, pillY, tw, pillH, 6);
      g.fill();
      g.strokeStyle = accent;
      g.lineWidth = 1.2;
      L.drawRoundRectPath(g, pillX, pillY, tw, pillH, 6);
      g.stroke();

      g.fillStyle = '#fafafa';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(fitTextWithEllipsis(g, lbl, tw - 14), W / 2, pillY + pillH / 2 + 0.5);
      g.restore();
    }
  };

  // Bảng cài đặt Thanh chia chương trong Tab 1 (Cảnh)
  L.renderChapterBarInspectorPanel = (sc) => {
    const cfg = L.getChapterBarConfig();
    const { chapters } = L.computeChapters();

    return `
      <div class="pt-2 border-t border-zinc-800/80 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label class="text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5">
            ${L.ico('view_week', 'ic-xs')} Chia Chương (Chapter Bar)
          </label>
          <label class="flex items-center gap-1 text-[10px] text-zinc-200 cursor-pointer">
            <input id="chkChBarEnabled" type="checkbox" ${cfg.enabled ? 'checked' : ''} /> Bật thanh
          </label>
        </div>

        <div>
          <input id="inpScChapterTitle" type="text" value="${L.escapeHtml(sc.chapterTitle || '')}"
            placeholder="Tên chương bắt đầu từ cảnh này (để trống = nối chương trước)..."
            class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white" />
        </div>

        ${cfg.enabled ? `
          <div class="p-2 rounded-lg bg-zinc-900/90 border border-emerald-500/30 space-y-2 text-[10px]">
            <div class="grid grid-cols-3 gap-1.5 items-center">
              <select id="selChBarPos" class="px-1.5 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px]">
                <option value="bottom" ${cfg.position === 'bottom' ? 'selected' : ''}>Mép dưới</option>
                <option value="top" ${cfg.position === 'top' ? 'selected' : ''}>Mép trên</option>
              </select>
              <select id="selChBarStyle" class="px-1.5 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px]">
                <option value="vox" ${cfg.style === 'vox' ? 'selected' : ''}>VOX Báo chí</option>
                <option value="pill" ${cfg.style === 'pill' ? 'selected' : ''}>Bo tròn nổi</option>
                <option value="minimal" ${cfg.style === 'minimal' ? 'selected' : ''}>Tối giản</option>
              </select>
              <input id="inpChBarCol" type="color" value="${cfg.accentColor}" title="Màu thanh tiến trình" class="w-full h-7 rounded bg-transparent cursor-pointer" />
            </div>

            <div class="grid grid-cols-3 gap-1.5">
              <div>
                <div class="flex justify-between text-[9px] text-zinc-400"><span>Cao</span><b id="valChBarH" class="text-emerald-300">${cfg.height}px</b></div>
                <input id="rngChBarH" type="range" min="20" max="48" step="2" value="${cfg.height}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[9px] text-zinc-400"><span>Cỡ chữ</span><b id="valChBarFont">${cfg.fontSize}px</b></div>
                <input id="rngChBarFont" type="range" min="10" max="20" step="1" value="${cfg.fontSize}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[9px] text-zinc-400"><span>Mờ nền</span><b id="valChBarOpa">${cfg.bgOpacity}%</b></div>
                <input id="rngChBarOpa" type="range" min="25" max="100" step="5" value="${cfg.bgOpacity}" class="w-full" />
              </div>
            </div>

            <div class="flex items-center justify-between gap-2 pt-0.5">
              <label class="flex items-center gap-1 text-zinc-300 cursor-pointer">
                <input id="chkChBarNum" type="checkbox" ${cfg.showNumbers ? 'checked' : ''} /> Đánh số (01, 02...)
              </label>
              <button id="btnCopyYtChapters" title="Sao chép danh sách mốc thời gian dán vào mô tả YouTube"
                class="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-200 font-bold flex items-center gap-1">
                ${L.ico('content_copy', 'ic-xs')} Chép mốc YT (${chapters.length})
              </button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  };

  L.bindChapterBarInspectorEvents = (sc) => {
    const cfg = L.getChapterBarConfig();

    const inpTitle = document.getElementById('inpScChapterTitle');
    if (inpTitle) {
      inpTitle.oninput = (e) => {
        sc.chapterTitle = e.target.value;
        L.requestRender();
      };
      inpTitle.onchange = () => {
        L.commitHistory();
        const btn = document.getElementById('btnCopyYtChapters');
        if (btn) {
          const { chapters } = L.computeChapters();
          btn.innerHTML = `${L.ico('content_copy', 'ic-xs')} Chép mốc YT (${chapters.length})`;
        }
      };
    }

    const chkEn = document.getElementById('chkChBarEnabled');
    if (chkEn) {
      chkEn.onchange = (e) => {
        cfg.enabled = e.target.checked;
        L.commitHistory();
        L.renderInspector();
        L.requestRender();
      };
    }

    if (!cfg.enabled) return;

    const selPos = document.getElementById('selChBarPos');
    if (selPos) selPos.onchange = (e) => { cfg.position = e.target.value; L.commitHistory(); L.requestRender(); };

    const selStyle = document.getElementById('selChBarStyle');
    if (selStyle) selStyle.onchange = (e) => { cfg.style = e.target.value; L.commitHistory(); L.requestRender(); };

    const inpCol = document.getElementById('inpChBarCol');
    if (inpCol) {
      inpCol.oninput = (e) => { cfg.accentColor = e.target.value; L.requestRender(); };
      inpCol.onchange = () => L.commitHistory();
    }

    const rngH = document.getElementById('rngChBarH');
    if (rngH) {
      rngH.oninput = (e) => { cfg.height = parseInt(e.target.value, 10); document.getElementById('valChBarH').textContent = cfg.height + 'px'; L.requestRender(); };
      rngH.onchange = () => L.commitHistory();
    }

    const rngF = document.getElementById('rngChBarFont');
    if (rngF) {
      rngF.oninput = (e) => { cfg.fontSize = parseInt(e.target.value, 10); document.getElementById('valChBarFont').textContent = cfg.fontSize + 'px'; L.requestRender(); };
      rngF.onchange = () => L.commitHistory();
    }

    const rngO = document.getElementById('rngChBarOpa');
    if (rngO) {
      rngO.oninput = (e) => { cfg.bgOpacity = parseInt(e.target.value, 10); document.getElementById('valChBarOpa').textContent = cfg.bgOpacity + '%'; L.requestRender(); };
      rngO.onchange = () => L.commitHistory();
    }

    const chkNum = document.getElementById('chkChBarNum');
    if (chkNum) chkNum.onchange = (e) => { cfg.showNumbers = e.target.checked; L.commitHistory(); L.requestRender(); };

    const btnCopy = document.getElementById('btnCopyYtChapters');
    if (btnCopy) btnCopy.onclick = L.copyYouTubeChapters;
  };
})();