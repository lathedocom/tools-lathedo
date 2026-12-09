(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const STORAGE_KEY = 'lathedo_slide_brandkit_v1';

  L.DEFAULT_BRAND_KIT = {
    primary: '#f59e0b',
    accent: '#ef4444',
    light: '#fafafa',
    dark: '#09090b',
    headlineFont: '"Oswald", sans-serif',
    quoteFont: '"Playfair Display", "Be Vietnam Pro", serif',
    subtitleFont: 'auto',
    showWatermark: false,
    logoDataUrl: null,
    wmCorner: 'tr', // 'tl' | 'tr' | 'bl' | 'br'
    wmSize: 9,      // % chiều rộng khung hình
    wmMargin: 24,   // px
    wmOpacity: 78   // %
  };

  let wmImg = null;
  let wmImgSrc = null;

  function normalizeBrandKit(raw) {
    const d = L.DEFAULT_BRAND_KIT;
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      primary: src.primary || d.primary,
      accent: src.accent || d.accent,
      light: src.light || d.light,
      dark: src.dark || d.dark,
      headlineFont: src.headlineFont || d.headlineFont,
      quoteFont: src.quoteFont || d.quoteFont,
      subtitleFont: src.subtitleFont || d.subtitleFont,
      showWatermark: !!src.showWatermark,
      logoDataUrl: typeof src.logoDataUrl === 'string' && src.logoDataUrl.startsWith('data:') ? src.logoDataUrl : null,
      wmCorner: ['tl', 'tr', 'bl', 'br'].includes(src.wmCorner) ? src.wmCorner : d.wmCorner,
      wmSize: L.clamp(Number(src.wmSize) || d.wmSize, 4, 22),
      wmMargin: L.clamp(Number(src.wmMargin) ?? d.wmMargin, 8, 80),
      wmOpacity: L.clamp(Number(src.wmOpacity) ?? d.wmOpacity, 15, 100)
    };
  }

  L.loadBrandKitFromLocal = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeBrandKit(JSON.parse(raw));
    } catch (_) {}
    return normalizeBrandKit(null);
  };

  L.saveBrandKitToLocal = (kit) => {
    const clean = normalizeBrandKit(kit);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return true;
    } catch (_) {
      L.showToast('Không đủ bộ nhớ trình duyệt để lưu logo Brand Kit — hãy dùng ảnh nhẹ hơn');
      return false;
    }
  };

  L.getBrandKit = () => {
    if (!L.state.brandKit) {
      L.state.brandKit = L.loadBrandKitFromLocal();
    }
    return L.state.brandKit;
  };

  L.setProjectBrandKit = (rawKit) => {
    L.state.brandKit = normalizeBrandKit(rawKit);
    syncWatermarkImage();
    if (L.requestRender) L.requestRender();
  };

  // =========================================================================
  // 1. NẠP & VẼ LOGO WATERMARK TRÊN CANVAS
  // =========================================================================
  function syncWatermarkImage() {
    const kit = L.getBrandKit();
    if (!kit.logoDataUrl) {
      wmImg = null;
      wmImgSrc = null;
      return null;
    }
    if (wmImg && wmImgSrc === kit.logoDataUrl) {
      return wmImg.complete && wmImg.naturalWidth > 0 ? wmImg : null;
    }
    wmImgSrc = kit.logoDataUrl;
    const img = new Image();
    img.onload = () => {
      if (L.requestRender) L.requestRender();
    };
    img.src = kit.logoDataUrl;
    wmImg = img;
    return img.complete && img.naturalWidth > 0 ? img : null;
  }

  L.preloadBrandWatermark = async () => {
    const kit = L.getBrandKit();
    if (!kit.showWatermark || !kit.logoDataUrl) return;
    syncWatermarkImage();
    if (wmImg) {
      try { await wmImg.decode(); } catch (_) {}
    }
  };

  L.drawBrandWatermark = (g, W, H) => {
    const kit = L.getBrandKit();
    if (!kit.showWatermark || !kit.logoDataUrl) return;
    const img = syncWatermarkImage();
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const targetW = Math.max(28, Math.round((W * (kit.wmSize || 9)) / 100));
    const ratio = img.naturalHeight / img.naturalWidth;
    const targetH = Math.max(16, Math.round(targetW * ratio));
    const margin = Number(kit.wmMargin) ?? 24;

    let x = margin;
    let y = margin;
    if (kit.wmCorner === 'tr' || kit.wmCorner === 'br') x = W - margin - targetW;
    if (kit.wmCorner === 'bl' || kit.wmCorner === 'br') y = H - margin - targetH;

    g.save();
    g.globalAlpha = L.clamp((kit.wmOpacity ?? 78) / 100, 0.1, 1);
    g.drawImage(img, x, y, targetW, targetH);
    g.restore();
  };

  function compressLogoFile(file, maxDim = 400) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.naturalWidth;
          let h = img.naturalHeight;
          if (Math.max(w, h) > maxDim) {
            const r = maxDim / Math.max(w, h);
            w = Math.max(1, Math.round(w * r));
            h = Math.max(1, Math.round(h * r));
          }
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const g = c.getContext('2d');
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          g.drawImage(img, 0, 0, w, h);
          const dataUrl = c.toDataURL('image/png');
          c.width = 0;
          c.height = 0;
          resolve(dataUrl);
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // 2. ÁP DỤNG NHẬN DIỆN KÊNH CHO CẢNH MỚI & TOÀN BỘ DỰ ÁN
  // =========================================================================
  L.applyBrandDefaultsToNewScene = (sc) => {
    if (!sc) return sc;
    const kit = L.getBrandKit();
    if (sc.headline && typeof sc.headline === 'object') {
      sc.headline.font = kit.headlineFont;
      sc.headline.highlightColor = kit.primary;
    }
    (sc.quotes || []).forEach((q) => {
      q.font = kit.quoteFont;
      q.highlightColor = kit.primary;
    });
    (sc.subtitles || []).forEach((s) => {
      s.font = kit.subtitleFont;
    });
    return sc;
  };

 L.applyBrandKitToProject = () => {
    const kit = L.getBrandKit();
    const palette = [kit.primary, kit.accent, '#38bdf8', '#10b981'];
    (L.state.scenes || []).forEach((sc) => {
      if (sc.headline && typeof sc.headline === 'object') {
        sc.headline.font = kit.headlineFont;
        sc.headline.highlightColor = kit.primary;
      }
      (sc.quotes || []).forEach((q) => {
        q.font = kit.quoteFont;
        q.highlightColor = kit.primary;
      });
      (sc.subtitles || []).forEach((s) => {
        s.font = kit.subtitleFont;
        if (s.bgStyle === 'vox') {
          s.bgColor = kit.primary;
          s.textColor = kit.dark;
        } else if (s.bgStyle === 'dark') {
          s.bgColor = kit.dark;
          s.textColor = kit.light;
        }
      });
      (sc.counters || []).forEach((c) => {
        c.color = kit.primary;
      });
      (sc.socialCards || []).forEach((s) => {
        s.highlightColor = kit.primary;
      });
      (sc.pieCharts || []).forEach((p) => {
        (p.items || []).forEach((it, idx) => {
          it.color = palette[idx % palette.length];
        });
      });
      (sc.lineCharts || []).forEach((lc) => {
        lc.color = kit.primary;
      });
      (sc.timelines || []).forEach((tl) => {
        tl.accentColor = kit.primary;
      });
    });
    if (L.state.chapterBar && typeof L.state.chapterBar === 'object') {
      L.state.chapterBar.accentColor = kit.primary;
    }
    L.commitHistory();
    if (L.renderAllUI) L.renderAllUI();
    L.requestRender();
    L.showToast('Đã đồng bộ màu & font Brand Kit cho toàn bộ cảnh');
  };

  // =========================================================================
  // 3. TỰ ĐỘNG GẮN 4 CHẤM MÀU BRAND KIT VÀO INSPECTOR
  // =========================================================================
  L.injectBrandSwatches = (rootEl) => {
    if (!rootEl) return;
    const kit = L.getBrandKit();
    const swatches = [
      { col: kit.primary, title: 'Màu chủ đạo kênh' },
      { col: kit.accent, title: 'Màu nhấn kênh' },
      { col: kit.light, title: 'Màu chữ sáng kênh' },
      { col: kit.dark, title: 'Màu nền tối kênh' }
    ];

    rootEl.querySelectorAll('input[type="color"]').forEach((inp) => {
      if (inp.dataset.bkBound) return;
      // Bỏ qua các ô màu thu nhỏ nằm trong danh sách cột/mốc dày đặc
      if (inp.classList.contains('w-6') || inp.classList.contains('cht-bar-inp') || inp.classList.contains('tml-ev-inp')) {
        return;
      }
      inp.dataset.bkBound = '1';

      const wrap = document.createElement('div');
      wrap.className = 'flex flex-col gap-1 min-w-0';
      if (inp.parentNode) {
        inp.parentNode.insertBefore(wrap, inp);
        wrap.appendChild(inp);
      }

      const bar = document.createElement('div');
      bar.className = 'flex items-center justify-between gap-0.5';
      swatches.forEach((sw) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.title = `${sw.title} (${sw.col})`;
        b.className = 'w-3.5 h-3.5 rounded-full border border-zinc-600 hover:scale-110 transition shrink-0';
        b.style.background = sw.col;
        b.onclick = () => {
          inp.value = sw.col;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        };
        bar.appendChild(b);
      });
      wrap.appendChild(bar);
    });
  };

  // =========================================================================
  // 4. HỖ TRỢ ĐÓNG GÓI & KHÔI PHỤC BRAND KIT TRONG .ZIP
  // =========================================================================
  L.exportBrandKitForZip = () => {
    const kit = L.getBrandKit();
    const meta = { ...kit, logoDataUrl: null, hasLogoFile: !!kit.logoDataUrl };
    let logoBytes = null;
    if (kit.logoDataUrl) {
      try {
        const b64 = kit.logoDataUrl.split(',')[1] || '';
        const bin = atob(b64);
        logoBytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) logoBytes[i] = bin.charCodeAt(i);
      } catch (_) {
        meta.hasLogoFile = false;
      }
    }
    return { meta, logoBytes };
  };

  L.importBrandKitFromZip = (meta, logoBytes) => {
    if (!meta || typeof meta !== 'object') return;
    let logoDataUrl = null;
    if (logoBytes && logoBytes.length > 0) {
      try {
        let bin = '';
        for (let i = 0; i < logoBytes.length; i++) bin += String.fromCharCode(logoBytes[i]);
        logoDataUrl = 'data:image/png;base64,' + btoa(bin);
      } catch (_) {}
    }
    L.setProjectBrandKit({ ...meta, logoDataUrl });
  };

  // =========================================================================
  // 5. GIAO DIỆN MODAL CÀI ĐẶT BRAND KIT
  // =========================================================================
  function fontOptsHtml(val) {
    return (L.FONTS || []).map((f) => `<option value='${L.escapeHtml(f.id)}' ${val === f.id ? 'selected' : ''}>${L.escapeHtml(f.label)}</option>`).join('');
  }

  L.openBrandKitModal = () => {
    const modal = document.getElementById('brandKitModal');
    const content = document.getElementById('brandKitBody');
    if (!modal || !content) return;

    const renderModalBody = () => {
      const kit = L.getBrandKit();
      const corners = [
        ['tl', 'Trên trái'],
        ['tr', 'Trên phải'],
        ['bl', 'Dưới trái'],
        ['br', 'Dưới phải']
      ];

      content.innerHTML = `
        <div class="space-y-4 text-xs">
          <div class="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-2.5">
            <div class="font-bold text-amber-300 flex items-center gap-1.5">${L.ico('palette', 'ic-sm')} Bảng 4 Màu Nhận Diện Kênh</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label class="p-2 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1 cursor-pointer">
                <span class="block text-[10px] text-zinc-400">Chủ đạo (Primary)</span>
                <div class="flex items-center gap-1.5">
                  <input id="bkPrimary" type="color" value="${kit.primary}" class="w-8 h-7 rounded bg-transparent cursor-pointer" />
                  <span class="font-mono text-[10px] text-zinc-300">${kit.primary}</span>
                </div>
              </label>
              <label class="p-2 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1 cursor-pointer">
                <span class="block text-[10px] text-zinc-400">Nhấn mạnh (Accent)</span>
                <div class="flex items-center gap-1.5">
                  <input id="bkAccent" type="color" value="${kit.accent}" class="w-8 h-7 rounded bg-transparent cursor-pointer" />
                  <span class="font-mono text-[10px] text-zinc-300">${kit.accent}</span>
                </div>
              </label>
              <label class="p-2 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1 cursor-pointer">
                <span class="block text-[10px] text-zinc-400">Chữ sáng (Light)</span>
                <div class="flex items-center gap-1.5">
                  <input id="bkLight" type="color" value="${kit.light}" class="w-8 h-7 rounded bg-transparent cursor-pointer" />
                  <span class="font-mono text-[10px] text-zinc-300">${kit.light}</span>
                </div>
              </label>
              <label class="p-2 rounded-lg bg-zinc-900 border border-zinc-800 space-y-1 cursor-pointer">
                <span class="block text-[10px] text-zinc-400">Nền tối (Dark)</span>
                <div class="flex items-center gap-1.5">
                  <input id="bkDark" type="color" value="${kit.dark}" class="w-8 h-7 rounded bg-transparent cursor-pointer" />
                  <span class="font-mono text-[10px] text-zinc-300">${kit.dark}</span>
                </div>
              </label>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-2.5">
            <div class="font-bold text-sky-300 flex items-center gap-1.5">${L.ico('text_fields', 'ic-sm')} Font Mặc Định Theo Kênh</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label class="block text-[10px] text-zinc-400 mb-1">Tiêu đề chính</label>
                <select id="bkHlFont" class="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px]">${fontOptsHtml(kit.headlineFont)}</select>
              </div>
              <div>
                <label class="block text-[10px] text-zinc-400 mb-1">Trích dẫn báo chí</label>
                <select id="bkQtFont" class="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px]">${fontOptsHtml(kit.quoteFont)}</select>
              </div>
              <div>
                <label class="block text-[10px] text-zinc-400 mb-1">Phụ đề</label>
                <select id="bkSubFont" class="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px]">${fontOptsHtml(kit.subtitleFont)}</select>
              </div>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-emerald-300 flex items-center gap-1.5">${L.ico('branding_watermark', 'ic-sm')} Logo / Watermark Góc Màn Hình</span>
              <label class="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-200 cursor-pointer">
                <input id="bkShowWm" type="checkbox" ${kit.showWatermark ? 'checked' : ''} /> Hiển thị trên video
              </label>
            </div>

            <div class="flex items-center gap-3">
              <div class="w-16 h-16 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center overflow-hidden shrink-0">
                ${kit.logoDataUrl
                  ? `<img src="${kit.logoDataUrl}" alt="Logo" class="max-w-full max-h-full object-contain p-1" />`
                  : `<span class="text-[10px] text-zinc-500 text-center px-1">Chưa có logo</span>`}
              </div>
              <div class="flex-1 space-y-1.5">
                <div class="flex items-center gap-1.5">
                  <button id="btnBkPickLogo" class="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 font-bold text-[11px] flex items-center gap-1">
                    ${L.ico('upload', 'ic-xs')} Chọn ảnh PNG/WebP
                  </button>
                  ${kit.logoDataUrl ? `<button id="btnBkClearLogo" class="px-2 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 text-[11px] font-semibold">Xóa logo</button>` : ''}
                </div>
                <input id="inpBkLogoFile" type="file" accept="image/png,image/webp,image/jpeg,image/svg+xml" class="hidden" />
                <p class="text-[10px] text-zinc-500">Nên dùng ảnh logo nền trong suốt (PNG/WebP). Hệ thống tự lưu kèm vào gói dự án .zip.</p>
              </div>
            </div>

            <div class="grid grid-cols-4 gap-1.5">
              ${corners.map(([cId, cLbl]) => `
                <button data-bkcorner="${cId}" class="bk-corner-btn py-1.5 rounded-lg border text-[10px] font-bold transition ${kit.wmCorner === cId ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'}">${cLbl}</button>
              `).join('')}
            </div>

            <div class="grid grid-cols-3 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ logo</span><b id="valBkWmSize" class="text-amber-300">${kit.wmSize}%</b></div>
                <input id="rngBkWmSize" type="range" min="4" max="20" step="1" value="${kit.wmSize}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Cách lề</span><b id="valBkWmMar">${kit.wmMargin}px</b></div>
                <input id="rngBkWmMar" type="range" min="8" max="72" step="2" value="${kit.wmMargin}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Độ rõ</span><b id="valBkWmOpa">${kit.wmOpacity}%</b></div>
                <input id="rngBkWmOpa" type="range" min="15" max="100" step="5" value="${kit.wmOpacity}" class="w-full" />
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button id="btnBkApplyProject" class="px-3 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/50 text-sky-200 font-bold text-xs flex items-center gap-1.5">
              ${L.ico('auto_fix_high', 'ic-sm')} Áp dụng màu &amp; font cho toàn bộ dự án
            </button>
            <button id="btnBkSaveDefault" class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs flex items-center gap-1.5">
              ${L.ico('save', 'ic-sm')} Lưu làm mặc định kênh
            </button>
          </div>
        </div>
      `;

      const bindCol = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.oninput = (e) => {
          kit[key] = e.target.value;
          const lbl = el.nextElementSibling;
          if (lbl) lbl.textContent = kit[key];
        };
        el.onchange = () => {
          if (L.renderInspector) L.renderInspector();
        };
      };
      bindCol('bkPrimary', 'primary');
      bindCol('bkAccent', 'accent');
      bindCol('bkLight', 'light');
      bindCol('bkDark', 'dark');

      document.getElementById('bkHlFont').onchange = (e) => { kit.headlineFont = e.target.value; };
      document.getElementById('bkQtFont').onchange = (e) => { kit.quoteFont = e.target.value; };
      document.getElementById('bkSubFont').onchange = (e) => { kit.subtitleFont = e.target.value; };

      document.getElementById('bkShowWm').onchange = (e) => {
        kit.showWatermark = e.target.checked;
        L.requestRender();
      };
      document.getElementById('btnBkPickLogo').onclick = () => document.getElementById('inpBkLogoFile').click();
      document.getElementById('inpBkLogoFile').onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          kit.logoDataUrl = await compressLogoFile(f, 400);
          kit.showWatermark = true;
          syncWatermarkImage();
          renderModalBody();
          L.requestRender();
          L.showToast('Đã nạp logo Brand Kit');
        } catch (_) {
          L.showToast('Không thể đọc tệp ảnh logo');
        }
      };
      const btnClear = document.getElementById('btnBkClearLogo');
      if (btnClear) {
        btnClear.onclick = () => {
          kit.logoDataUrl = null;
          kit.showWatermark = false;
          syncWatermarkImage();
          renderModalBody();
          L.requestRender();
        };
      }
      content.querySelectorAll('.bk-corner-btn').forEach((b) => {
        b.onclick = () => {
          kit.wmCorner = b.dataset.bkcorner;
          renderModalBody();
          L.requestRender();
        };
      });
      document.getElementById('rngBkWmSize').oninput = (e) => {
        kit.wmSize = parseInt(e.target.value, 10);
        document.getElementById('valBkWmSize').textContent = kit.wmSize + '%';
        L.requestRender();
      };
      document.getElementById('rngBkWmMar').oninput = (e) => {
        kit.wmMargin = parseInt(e.target.value, 10);
        document.getElementById('valBkWmMar').textContent = kit.wmMargin + 'px';
        L.requestRender();
      };
      document.getElementById('rngBkWmOpa').oninput = (e) => {
        kit.wmOpacity = parseInt(e.target.value, 10);
        document.getElementById('valBkWmOpa').textContent = kit.wmOpacity + '%';
        L.requestRender();
      };

      document.getElementById('btnBkApplyProject').onclick = () => {
        L.applyBrandKitToProject();
      };
      document.getElementById('btnBkSaveDefault').onclick = () => {
        if (L.saveBrandKitToLocal(kit)) {
          if (L.renderInspector) L.renderInspector();
          L.requestRender();
          L.showToast('Đã lưu Bộ nhận diện kênh mặc định');
        }
      };
    };

    renderModalBody();
    modal.classList.remove('hidden');
  };

  L.closeBrandKitModal = () => {
    const modal = document.getElementById('brandKitModal');
    if (modal) modal.classList.add('hidden');
  };

  L.initBrandKit = () => {
    L.getBrandKit();
    syncWatermarkImage();

    const btnOpen = document.getElementById('btnOpenBrandKit');
    const btnClose = document.getElementById('btnCloseBrandKit');
    const modal = document.getElementById('brandKitModal');
    if (btnOpen) btnOpen.onclick = L.openBrandKitModal;
    if (btnClose) btnClose.onclick = L.closeBrandKitModal;
    if (modal) {
      modal.onclick = (e) => {
        if (e.target === modal) L.closeBrandKitModal();
      };
    }

    // Tự động gắn 4 chấm màu Brand Kit mỗi khi Inspector vẽ lại
    if (typeof L.renderInspector === 'function' && !L.renderInspector._bkWrapped) {
      const origRenderInsp = L.renderInspector;
      L.renderInspector = (...args) => {
        const res = origRenderInsp(...args);
        const body = document.getElementById('inspectorBody');
        if (body) L.injectBrandSwatches(body);
        return res;
      };
      L.renderInspector._bkWrapped = true;
    }

    // Đảm bảo ảnh logo đã giải mã xong trước khi xuất video
    if (typeof L.preloadAllImages === 'function' && !L.preloadAllImages._bkWrapped) {
      const origPreload = L.preloadAllImages;
      L.preloadAllImages = async (...args) => {
        await origPreload(...args);
        await L.preloadBrandWatermark();
      };
      L.preloadAllImages._bkWrapped = true;
    }
  };
})();