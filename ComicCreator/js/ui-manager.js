/**
 * UIManager – Giao diện Dark Mode Icon-driven (Material Symbols Rounded), 100% Tiếng Việt,
 * hỗ trợ Thuộc tính nâng cao (Color Grading, Rãnh khung, Bong bóng đôi, Hút màu),
 * Quản lý Lớp (nút Lên/Xuống + Kéo-Thả chuyển lớp/khung), Bảng Kịch bản & rAF render throttle.
 */
class UIManager {
  constructor(app) {
    this.app = app;
    this.activeLeftTab = 'page-templates';
    this.activeRightTab = 'properties';
    this.searchQuery = '';
    this._sbThumbTimer = null;
    this._gutterSnapshot = null;
    this._usedScriptLines = new Set();
    this._renderRafId = null;
    this._dragLayerId = null;

    this.fontOptions = [
      { label: 'Be Vietnam Pro', value: '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif' },
      { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
      { label: 'Times New Roman', value: '"Times New Roman", Georgia, serif' },
      { label: 'Georgia', value: 'Georgia, serif' },
      { label: 'Courier New', value: '"Courier New", monospace' },
      { label: 'Impact', value: 'Impact, "Arial Black", sans-serif' },
      { label: 'Comic Sans', value: '"Comic Sans MS", "Segoe Print", cursive' }
    ];
    this.quickColors = ['#ffffff', '#f8fafc', '#fff8dc', '#f5c518', '#fde2e4', '#dbeafe', '#dcfce7', '#181b22'];
    this.recentSampledColors = [];
    this._bindTabs();
  }

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  _scheduleRender() {
    if (this._renderRafId) return;
    this._renderRafId = requestAnimationFrame(() => {
      this._renderRafId = null;
      this.app.renderEngine.render();
    });
  }

  addSampledColor(hex) {
    const clean = String(hex || '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(clean)) return;
    this.recentSampledColors = [clean, ...this.recentSampledColors.filter(c => c !== clean)].slice(0, 8);
  }

  _bindTabs() {
    document.getElementById('left-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.activeLeftTab = btn.dataset.tab;
      this.searchQuery = '';
      document.getElementById('left-search').value = '';
      this.renderLeftSidebar();
    });

    document.getElementById('left-search').addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim().toLowerCase();
      this.renderLeftSidebar();
    });

    document.querySelectorAll('.right-tab').forEach(btn => {
      btn.addEventListener('click', () => this.switchRightTab(btn.dataset.rightTab));
    });

    const activePanelSelect = document.getElementById('active-panel-select');
    if (activePanelSelect) {
      activePanelSelect.addEventListener('change', (e) => {
        const val = e.target.value || null;
        this.app.setActivePanel(val, true);
        if (val) {
          this.app.selectObjects([val]);
          if (this.app.panelFocusMode) {
            this.app.renderEngine.focusPanel(this.app.getActivePanel());
            this.app._syncPanelFocusUI();
          }
        } else {
          this.app.selectObjects([]);
        }
      });
    }

    document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') this.closeModal();
    });

    document.getElementById('btn-toggle-left').addEventListener('click', () => this.toggleDrawer('left'));
    document.getElementById('btn-toggle-right').addEventListener('click', () => this.toggleDrawer('right'));
    document.getElementById('drawer-backdrop').addEventListener('click', () => this.closeAllDrawers());

    const mobNav = document.getElementById('mobile-bottom-nav');
    if (mobNav) {
      mobNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.mob-nav-btn');
        if (!btn) return;
        const mode = btn.dataset.mob;
        if (mode === 'library') {
          this.toggleDrawer('left');
        } else if (mode === 'properties') {
          this.switchRightTab('properties');
          this.toggleDrawer('right', true);
        } else if (mode === 'layers') {
          this.switchRightTab('layers');
          this.toggleDrawer('right', true);
        } else if (mode === 'script') {
          this.switchRightTab('script');
          this.toggleDrawer('right', true);
        } else if (mode === 'pages') {
          this.toggleDrawer('storyboard');
        }
      });
    }
  }

  switchRightTab(tabName) {
    this.activeRightTab = tabName;
    document.querySelectorAll('.right-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.rightTab === tabName);
    });
    document.getElementById('properties-panel').classList.toggle('hidden', tabName !== 'properties');
    document.getElementById('layers-panel').classList.toggle('hidden', tabName !== 'layers');
    document.getElementById('script-panel').classList.toggle('hidden', tabName !== 'script');
    this.renderRightSidebar();
  }

  toggleDrawer(which, forceOpen = false) {
    const left = document.getElementById('left-sidebar');
    const right = document.getElementById('right-sidebar');
    const sb = document.getElementById('storyboard-bar');
    const backdrop = document.getElementById('drawer-backdrop');

    const target = which === 'left' ? left : (which === 'right' ? right : sb);
    const shouldOpen = forceOpen ? true : !target.classList.contains('open');

    left.classList.remove('open');
    right.classList.remove('open');
    sb.classList.remove('open');

    if (shouldOpen) {
      target.classList.add('open');
      backdrop.classList.remove('hidden');
      if (which === 'storyboard' && this._storyboardDirty) {
        this._storyboardDirty = false;
        this.renderStoryboard();
      }
    } else {
      backdrop.classList.add('hidden');
    }
    this._syncMobileNavActive();
    if (this.app.mobileUX) this.app.mobileUX.onDrawerStateChange(shouldOpen ? which : null);
  }

  closeAllDrawers() {
    document.getElementById('left-sidebar').classList.remove('open');
    document.getElementById('right-sidebar').classList.remove('open');
    document.getElementById('storyboard-bar').classList.remove('open');
    document.getElementById('drawer-backdrop').classList.add('hidden');
    this._syncMobileNavActive();
    if (this.app.mobileUX) this.app.mobileUX.onDrawerStateChange(null);
  }

  _syncMobileNavActive() {
    const leftOpen = document.getElementById('left-sidebar').classList.contains('open');
    const rightOpen = document.getElementById('right-sidebar').classList.contains('open');
    const sbOpen = document.getElementById('storyboard-bar').classList.contains('open');

    document.querySelectorAll('.mob-nav-btn').forEach(b => {
      const m = b.dataset.mob;
      const active = (m === 'library' && leftOpen) ||
        (m === 'properties' && rightOpen && this.activeRightTab === 'properties') ||
        (m === 'layers' && rightOpen && this.activeRightTab === 'layers') ||
        (m === 'script' && rightOpen && this.activeRightTab === 'script') ||
        (m === 'pages' && sbOpen);
      b.classList.toggle('active', active);
    });

    const panBtn = document.getElementById('btn-pan-mode');
    if (panBtn) panBtn.classList.toggle('active', this.app.renderEngine.panMode);

    const knifeBtn = document.getElementById('btn-knife-mode');
    if (knifeBtn) knifeBtn.classList.toggle('active', this.app.renderEngine.knifeMode);

    const eyeBtn = document.getElementById('btn-eyedropper');
    if (eyeBtn) eyeBtn.classList.toggle('active', this.app.renderEngine.eyedropperMode);

    const lockBgBtn = document.getElementById('btn-lock-bg');
    if (lockBgBtn) {
      const bgLocked = this.app.projectManager.areBackgroundsLocked(this.app.activePanelId);
      lockBgBtn.classList.toggle('active', bgLocked);
      const ic = lockBgBtn.querySelector('.ms');
      if (ic) ic.textContent = bgLocked ? 'lock' : 'wallpaper';
    }
  }

  toast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  openModal(title, bodyHtml, footerButtons = [], wide = false) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    const footer = document.getElementById('modal-footer');
    footer.innerHTML = '';
    footerButtons.forEach(btn => {
      const b = document.createElement('button');
      b.className = `pill-btn ${btn.primary ? 'primary' : ''} ${btn.danger ? 'danger' : ''}`;
      b.textContent = btn.label;
      b.onclick = () => btn.onClick && btn.onClick();
      footer.appendChild(b);
    });
    document.getElementById('modal-box').classList.toggle('wide', wide);
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
  }

  syncHistoryButtons() {
    const undoBtn = document.getElementById('btn-undo');
    const redoBtn = document.getElementById('btn-redo');
    if (undoBtn) undoBtn.disabled = !this.app.history.canUndo();
    if (redoBtn) redoBtn.disabled = !this.app.history.canRedo();
  }

  renderWorkspaceUI(opts = {}) {
    this.renderHeaderState();
    this.renderRightSidebar();
    this.syncHistoryButtons();
    this._syncMobileNavActive();
    if (opts.refreshLibrary) this.renderLeftSidebar();
    if (opts.fullStoryboard) {
      this.renderStoryboard();
    } else {
      this.updateCurrentPageThumbDebounced();
    }
  }

  updateCurrentPageThumbDebounced() {
    const sb = document.getElementById('storyboard-bar');
    if (window.innerWidth <= 768 && sb && !sb.classList.contains('open')) {
      this._storyboardDirty = true;
      return;
    }
    clearTimeout(this._sbThumbTimer);
    this._sbThumbTimer = setTimeout(() => {
      const idx = this.app.projectManager.currentPageIndex;
      const page = this.app.projectManager.getCurrentPage();
      const strip = document.getElementById('storyboard-strip');
      if (!page || !strip) return;
      const card = strip.children[idx];
      if (!card) {
        this.renderStoryboard();
        return;
      }
      const preview = card.querySelector('.page-thumb-preview');
      const label = card.querySelector('.page-thumb-label');
      if (preview) {
        preview.innerHTML = this.app.renderEngine.buildPageSvgString(page, {
          showSelection: false,
          transparentBg: false,
          quality: 'thumb',
          idPrefix: `sb_${idx}_`
        });
      }
      if (label) label.textContent = `${idx + 1}. ${page.name}`;
    }, 240);
  }

  renderAll() {
    this.renderHeaderState();
    this.renderLeftSidebar();
    this.renderRightSidebar();
    this.renderStoryboard();
    this.syncHistoryButtons();
    this._syncMobileNavActive();
  }

  renderHeaderState() {
    const proj = this.app.projectManager.project;
    const page = this.app.projectManager.getCurrentPage();
    if (!proj || !page) return;
    document.getElementById('page-size-badge').textContent = `${proj.pagePreset} • ${page.width} × ${page.height}`;

    const sel = document.getElementById('active-panel-select');
    if (sel) {
      const panels = this.app.projectManager.getPanels(page);
      sel.innerHTML = panels.map(p =>
        `<option value="${p.id}" ${this.app.activePanelId === p.id ? 'selected' : ''}>${this.esc(p.name)}</option>`
      ).join('') + `<option value="" ${!this.app.activePanelId ? 'selected' : ''}>Ngoài khung</option>`;
    }

    const selCount = this.app.selectedIds.length;
    document.getElementById('selection-badge').textContent = selCount
      ? `Đang chọn ${selCount} đối tượng`
      : 'Chưa chọn đối tượng';
    this._syncMobileNavActive();
  }

  renderLeftSidebar() {
    const titleEl = document.getElementById('left-panel-title');
    const actEl = document.getElementById('left-panel-actions');
    const content = document.getElementById('left-content');
    actEl.innerHTML = '';
    content.innerHTML = '';
    const q = this.searchQuery;

    if (this.activeLeftTab === 'page-templates') {
      const allTpls = this.app.templateManager.pageTemplates;
      titleEl.textContent = `Mẫu Bố Cục Trang (${allTpls.length})`;
      const groups = [...new Set(allTpls.map(t => t.group))];
      groups.forEach(g => {
        const items = allTpls.filter(
          t => t.group === g && (!q || t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || g.toLowerCase().includes(q))
        );
        if (!items.length) return;
        content.insertAdjacentHTML('beforeend', `<div class="group-title">${this.esc(g)}</div><div class="card-grid" data-g="${this.esc(g)}"></div>`);
        const grid = content.querySelector(`[data-g="${CSS.escape(g)}"]`);
        items.forEach(tpl => {
          const card = document.createElement('div');
          card.className = 'lib-card';
          card.title = tpl.desc;
          card.innerHTML = `<div class="lib-thumb">${this.app.templateManager.renderTemplateThumbSvg(tpl)}</div><div class="lib-card-title">${this.esc(tpl.name)}</div>`;
          card.onclick = () => {
            this.app.promptApplyPageTemplate(tpl);
            if (window.innerWidth <= 768) this.closeAllDrawers();
          };
          grid.appendChild(card);
        });
      });
    }

    else if (this.activeLeftTab === 'panel-templates') {
      const shapes = this.app.templateManager.panelShapes;
      titleEl.textContent = `Hình Dạng Khung (${shapes.length})`;
      const grid = document.createElement('div');
      grid.className = 'card-grid';
      shapes
        .filter(s => !q || s.name.toLowerCase().includes(q))
        .forEach(shape => {
          const card = document.createElement('div');
          card.className = 'lib-card';
          card.draggable = true;
          card.innerHTML = `<div class="lib-thumb">${this.app.templateManager.renderPanelShapeThumbSvg(shape)}</div><div class="lib-card-title">${this.esc(shape.name)}</div>`;
          card.ondragstart = (e) => e.dataTransfer.setData('application/comic-item', JSON.stringify({ kind: 'panel', shapeId: shape.id }));
          card.onclick = () => {
            this.app.addPanelShape(shape.id);
            if (window.innerWidth <= 768) this.closeAllDrawers();
          };
          grid.appendChild(card);
        });
      content.appendChild(grid);
    }

    else if (['characters', 'backgrounds', 'objects'].includes(this.activeLeftTab)) {
      const labels = { characters: 'Nhân Vật', backgrounds: 'Ảnh Nền', objects: 'Đạo Cụ & Vật Thể' };
      titleEl.textContent = labels[this.activeLeftTab];

      const cleanBtn = document.createElement('button');
      cleanBtn.className = 'icon-btn sm';
      cleanBtn.title = 'Xóa các ảnh không dùng trong dự án để giảm dung lượng .lcp';
      cleanBtn.innerHTML = '<span class="ms">cleaning_services</span>';
      cleanBtn.onclick = () => this.app.promptCleanUnusedAssets();
      actEl.appendChild(cleanBtn);

      const pasteBtn = document.createElement('button');
      pasteBtn.className = 'icon-btn sm';
      pasteBtn.title = 'Dán ảnh từ bộ nhớ tạm (Clipboard / Ctrl+V)';
      pasteBtn.innerHTML = '<span class="ms">content_paste</span>';
      pasteBtn.onclick = () => this.app.pasteImageFromClipboard(this.activeLeftTab, true);
      actEl.appendChild(pasteBtn);

      const importBtn = document.createElement('button');
      importBtn.className = 'mini-btn primary';
      importBtn.innerHTML = '<span class="ms">add_photo_alternate</span><span>Nhập ảnh</span>';
      importBtn.onclick = () => {
        this.app.importCategory = this.activeLeftTab;
        document.getElementById('file-asset-input').click();
      };
      actEl.appendChild(importBtn);

      const bar = document.createElement('div');
      bar.className = 'lib-toolbar-bar';
      bar.innerHTML = `
        <label class="lib-check-label" title="Tự động chuyển ảnh PNG dung lượng > 2MB sang WebP sắc nét khi nhập">
          <input type="checkbox" id="chk-auto-compress" ${this.app.assetManager.autoCompressLargePng ? 'checked' : ''}/>
          <span>Tự nén PNG &gt; 2MB (WebP)</span>
        </label>`;
      bar.querySelector('#chk-auto-compress').onchange = (e) => {
        this.app.assetManager.autoCompressLargePng = e.target.checked;
      };
      content.appendChild(bar);

      const assets = this.app.assetManager.getByCategory(this.activeLeftTab)
        .filter(a => !q || a.name.toLowerCase().includes(q));
      if (!assets.length) {
        content.insertAdjacentHTML('beforeend', `<p style="color:var(--text-2);font-size:12px;margin-top:14px;line-height:1.6;">Chưa có ảnh. Nhấn <b>Nhập ảnh</b> để thêm vào thư viện.</p>`);
        return;
      }
      const grid = document.createElement('div');
      grid.className = 'card-grid';
      assets.forEach(asset => {
        const card = document.createElement('div');
        card.className = 'lib-card';
        card.draggable = true;
        const kb = asset.size ? `${Math.round(asset.size / 1024)} KB` : '';
        const isCharTab = this.activeLeftTab === 'characters';
        const grpBadge = asset.characterGroup
          ? `<span class="card-group-badge" title="Bộ: ${this.esc(asset.characterGroup)}">${this.esc(asset.characterGroup)}</span>`
          : '';
        const titleLabel = asset.characterGroup && asset.expressionLabel
          ? asset.expressionLabel
          : asset.name;

        card.innerHTML = `
          ${grpBadge}
          <div class="card-hover-actions">
            ${isCharTab ? `<button class="card-mini-act" data-act="group" title="Gán vào Bộ nhân vật đa biểu cảm"><span class="ms">mood</span></button>` : ''}
            <button class="card-mini-act" data-act="rename" title="Đổi tên"><span class="ms">edit</span></button>
            <button class="card-mini-act" data-act="dup" title="Nhân bản"><span class="ms">content_copy</span></button>
            <button class="card-mini-act" data-act="del" title="Xóa"><span class="ms">close</span></button>
          </div>
          <div class="lib-thumb"><img src="${this.app.assetManager.getDisplayUrl(asset, 'thumb')}" alt="${this.esc(asset.name)}" loading="lazy"/></div>
          <div class="lib-card-title">${this.esc(titleLabel)}</div>
          <div class="lib-card-meta">${asset.width}×${asset.height}${kb ? ' • ' + kb : ''}</div>`;
        card.ondragstart = (e) => e.dataTransfer.setData('application/comic-item', JSON.stringify({ kind: 'asset', assetId: asset.id }));
        card.onclick = (e) => {
          const btnAct = e.target.closest('[data-act]');
          if (btnAct) {
            const act = btnAct.dataset.act;
            if (act === 'group') {
              this.openExpressionGroupModal(asset);
            } else if (act === 'rename') {
              const nn = prompt('Đổi tên tài nguyên:', asset.name);
              if (nn) this.app.assetManager.renameAsset(asset.id, nn).then(() => this.renderLeftSidebar());
            } else if (act === 'dup') {
              this.app.assetManager.duplicateAsset(asset.id).then(() => this.renderLeftSidebar());
            } else if (act === 'del') {
              if (confirm(`Xóa tài nguyên "${asset.name}"?`)) {
                this.app.assetManager.deleteAsset(asset.id).then(() => { this.renderLeftSidebar(); this.app.renderEngine.render(); });
              }
            }
            return;
          }
          this.app.addAssetToCanvas(asset.id);
          if (window.innerWidth <= 768) this.closeAllDrawers();
        };
        grid.appendChild(card);
      });
      content.appendChild(grid);
    }

    else if (this.activeLeftTab === 'bubbles') {
      titleEl.textContent = 'Bong Bóng Hội Thoại';
      const scheme = this.app.bubbleColorScheme || 'light';

      const schemeWrap = document.createElement('div');
      schemeWrap.className = 'scheme-toggle-group';
      schemeWrap.innerHTML = `
        <button type="button" class="mini-btn ${scheme === 'light' ? 'primary' : ''}" data-scheme="light" title="Bong bóng nền trắng, chữ đen">
          <span class="scheme-dot light"></span><span>Trắng</span>
        </button>
        <button type="button" class="mini-btn ${scheme === 'dark' ? 'primary' : ''}" data-scheme="dark" title="Bong bóng nền đen, chữ trắng (tuyến đối lập)">
          <span class="scheme-dot dark"></span><span>Đen</span>
        </button>`;
      schemeWrap.querySelectorAll('[data-scheme]').forEach(btn => {
        btn.onclick = () => {
          this.app.bubbleColorScheme = btn.dataset.scheme;
          this.renderLeftSidebar();
        };
      });
      actEl.appendChild(schemeWrap);

      const list = this.app.bubbleManager.styles.filter(s =>
        s.category === 'bubble' &&
        (!q || s.name.toLowerCase().includes(q) || s.group.toLowerCase().includes(q))
      );
      const groups = [...new Set(list.map(s => s.group))];
      groups.forEach(g => {
        content.insertAdjacentHTML('beforeend', `<div class="group-title">${this.esc(g)}</div><div class="card-grid" data-bg="${this.esc(g)}"></div>`);
        const grid = content.querySelector(`[data-bg="${CSS.escape(g)}"]`);
        list.filter(s => s.group === g).forEach(st => {
          const card = document.createElement('div');
          card.className = 'lib-card';
          card.draggable = true;
          card.innerHTML = `<div class="lib-thumb">${this.app.bubbleManager.renderThumbSvg(st, scheme)}</div><div class="lib-card-title">${this.esc(st.name)}</div>`;
          card.ondragstart = (e) => e.dataTransfer.setData('application/comic-item', JSON.stringify({ kind: 'bubble', styleId: st.id }));
          card.onclick = () => {
            this.app.addBubble(st.id);
            if (window.innerWidth <= 768) this.closeAllDrawers();
          };
          grid.appendChild(card);
        });
      });
    }

    else if (this.activeLeftTab === 'text') {
      titleEl.textContent = 'Thêm Văn Bản & Khung Chữ';
      const addQuickBtn = document.createElement('button');
      addQuickBtn.className = 'mini-btn primary';
      addQuickBtn.innerHTML = '<span class="ms">add</span><span>Thêm chữ</span>';
      addQuickBtn.onclick = () => {
        this.app.addText('plain');
        if (window.innerWidth <= 768) this.closeAllDrawers();
      };
      actEl.appendChild(addQuickBtn);

      const grid = document.createElement('div');
      grid.className = 'card-grid single-col';
      ProjectManager.TEXT_PRESETS
        .filter(p => !q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q))
        .forEach(p => {
          const card = document.createElement('div');
          card.className = 'lib-card';
          card.draggable = true;
          const previewStyle = p.hasBg
            ? `background:${p.bgColor};color:${p.textColor};border:${p.borderWidth}px solid ${p.borderColor};border-radius:${p.cornerRadius}px;padding:6px 10px;`
            : `color:#f3f6fc;`;
          card.innerHTML = `
            <div class="lib-thumb tall-auto">
              <span style="font-weight:${p.fontWeight};font-size:13px;${previewStyle}">${this.esc(p.text)}</span>
            </div>
            <div class="lib-card-title">${this.esc(p.name)}</div>
            <div class="lib-card-meta">${this.esc(p.desc)}</div>`;
          card.ondragstart = (e) => e.dataTransfer.setData('application/comic-item', JSON.stringify({ kind: 'text', presetId: p.id }));
          card.onclick = () => {
            this.app.addText(p.id);
            if (window.innerWidth <= 768) this.closeAllDrawers();
          };
          grid.appendChild(card);
        });
      content.appendChild(grid);
    }

    else if (this.activeLeftTab === 'sfx') {
      const presets = this.app.textEffectManager.presets;
      titleEl.textContent = `Chữ Tượng Thanh (${presets.length})`;
      const grid = document.createElement('div');
      grid.className = 'card-grid';
      presets
        .filter(p => !q || p.text.toLowerCase().includes(q) || p.style.toLowerCase().includes(q))
        .forEach(p => {
          const card = document.createElement('div');
          card.className = 'lib-card';
          card.draggable = true;
          const previewSize = p.text.length > 8 ? 14 : (p.text.length > 5 ? 16 : 19);
          card.innerHTML = `<div class="lib-thumb"><span style="font-family:Impact,'Arial Black',sans-serif;font-size:${previewSize}px;color:${p.color};-webkit-text-stroke:1px ${p.outline};transform:skewX(${p.skew}deg);text-align:center;line-height:1.1;">${this.esc(p.text)}</span></div><div class="lib-card-title">${this.esc(p.text)} (${this.esc(p.style)})</div>`;
          card.ondragstart = (e) => e.dataTransfer.setData('application/comic-item', JSON.stringify({ kind: 'sfx', presetId: p.id }));
          card.onclick = () => {
            this.app.addSfx(p.id);
            if (window.innerWidth <= 768) this.closeAllDrawers();
          };
          grid.appendChild(card);
        });
      content.appendChild(grid);
    }

    else if (this.activeLeftTab === 'gfx') {
      const allEffects = this.app.graphicEffectManager.effects;
      titleEl.textContent = `Hiệu Ứng & Screentone (${allEffects.length})`;
      const list = allEffects.filter(
        ef => !q || ef.name.toLowerCase().includes(q) || (ef.group && ef.group.toLowerCase().includes(q))
      );
      const groups = [...new Set(list.map(ef => ef.group || 'HIỆU ỨNG'))];
      groups.forEach(g => {
        content.insertAdjacentHTML('beforeend', `<div class="group-title">${this.esc(g)}</div><div class="card-grid" data-gfxg="${this.esc(g)}"></div>`);
        const grid = content.querySelector(`[data-gfxg="${CSS.escape(g)}"]`);
        list.filter(ef => (ef.group || 'HIỆU ỨNG') === g).forEach(ef => {
          const card = document.createElement('div');
          card.className = 'lib-card';
          card.draggable = true;
          card.innerHTML = `<div class="lib-thumb">${this.app.graphicEffectManager.renderThumbSvg(ef)}</div><div class="lib-card-title">${this.esc(ef.name)}</div>`;
          card.ondragstart = (e) => e.dataTransfer.setData('application/comic-item', JSON.stringify({ kind: 'gfx', effectId: ef.id }));
          card.onclick = () => {
            this.app.addGfx(ef.id);
            if (window.innerWidth <= 768) this.closeAllDrawers();
          };
          grid.appendChild(card);
        });
      });
    }

    else if (this.activeLeftTab === 'my-templates') {
      titleEl.textContent = 'Mẫu Của Tôi';
      const savePageBtn = document.createElement('button');
      savePageBtn.className = 'mini-btn primary';
      savePageBtn.innerHTML = '<span class="ms">bookmark_add</span><span>Lưu trang</span>';
      savePageBtn.onclick = () => this.app.saveCurrentPageAsTemplate();
      actEl.appendChild(savePageBtn);

      const ioBtn = document.createElement('button');
      ioBtn.className = 'icon-btn sm';
      ioBtn.title = 'Xuất tệp mẫu JSON';
      ioBtn.innerHTML = '<span class="ms">upload</span>';
      ioBtn.onclick = () => this.app.exportCustomTemplatesJson();
      actEl.appendChild(ioBtn);

      const impBtn = document.createElement('button');
      impBtn.className = 'icon-btn sm';
      impBtn.title = 'Nhập tệp mẫu JSON';
      impBtn.innerHTML = '<span class="ms">download</span>';
      impBtn.onclick = () => document.getElementById('file-import-templates').click();
      actEl.appendChild(impBtn);

      const list = (this.app.templateManager.customTemplates || []).filter(t => !q || t.name.toLowerCase().includes(q));
      if (!list.length) {
        content.innerHTML = `<p style="color:var(--text-2);font-size:12px;margin-top:14px;line-height:1.6;">Chưa có mẫu cá nhân. Nhấn <b>Lưu trang</b> hoặc <b>Lưu mẫu</b> ở bảng Thuộc tính.</p>`;
        return;
      }
      const grid = document.createElement('div');
      grid.className = 'card-grid';
      const kindMap = { page: 'TRANG', panel: 'KHUNG', bubble: 'THOẠI', text: 'VĂN BẢN', sfx: 'ÂM THANH', gfx: 'HIỆU ỨNG', image: 'ẢNH' };
      list.forEach(tpl => {
        const card = document.createElement('div');
        card.className = 'lib-card';
        card.innerHTML = `
          <div class="card-hover-actions"><button class="card-mini-act" data-del="1" title="Xóa mẫu"><span class="ms">close</span></button></div>
          <div class="lib-thumb">${tpl.kind === 'page' ? this.app.templateManager.renderTemplateThumbSvg(tpl) : `<span style="font-size:11px;font-weight:700;color:var(--accent)">${kindMap[tpl.kind] || tpl.kind}</span>`}</div>
          <div class="lib-card-title">${this.esc(tpl.name)}</div>`;
        card.onclick = (e) => {
          if (e.target.closest('[data-del]')) {
            this.app.templateManager.deleteCustomTemplate(tpl.id).then(() => this.renderLeftSidebar());
            return;
          }
          if (tpl.kind === 'page') this.app.promptApplyPageTemplate(tpl);
          else this.app.instantiateCustomObjectTemplate(tpl);
          if (window.innerWidth <= 768) this.closeAllDrawers();
        };
        grid.appendChild(card);
      });
      content.appendChild(grid);
    }
  }

  renderRightSidebar() {
    if (this.activeRightTab === 'layers') {
      this.renderLayersPanel();
    } else if (this.activeRightTab === 'script') {
      this.renderScriptPanel();
    } else {
      this.renderPropertiesPanel();
    }
  }

  _buildSwatchesHtml(targetProp) {
    const colors = [...new Set([...this.recentSampledColors, ...this.quickColors])];
    return `<div class="color-swatches">${colors.map(c =>
      `<button type="button" class="swatch-btn" data-swatch-prop="${targetProp}" data-color="${c}" style="background:${c}" title="${c}"></button>`
    ).join('')}</div>`;
  }

  _buildColorPicker(prop, value, label) {
    return (
      `<div class="field"><label>${label}</label>` +
      `<div class="color-input-row">` +
      `<input data-prop="${prop}" type="color" value="${value}"/>` +
      `<button type="button" class="icon-btn sm" data-pick-prop="${prop}" title="Hút màu từ trang vẽ"><span class="ms">colorize</span></button>` +
      `</div></div>`
    );
  }

  openExpressionGroupModal(asset) {
    if (!asset) return;
    const existingGroups = this.app.assetManager.getCharacterGroups();
    const suggested = this.app.assetManager.suggestGroupFromName(asset.name);
    const curGroup = asset.characterGroup || suggested.group;
    const curLabel = asset.expressionLabel || suggested.label;

    const chipsHtml = existingGroups.length
      ? `<div class="field" style="margin-bottom:8px;">
           <label>Chọn nhanh bộ nhân vật đã có</label>
           <div class="preset-chips">
             ${existingGroups.map(g => `<button type="button" class="preset-chip ${g === asset.characterGroup ? 'active' : ''}" data-pick-grp="${this.esc(g)}">${this.esc(g)}</button>`).join('')}
           </div>
         </div>`
      : '';

    const bodyHtml = `
      ${chipsHtml}
      <div class="prop-row single">
        <div class="field">
          <label>Tên bộ nhân vật (các ảnh cùng tên bộ sẽ đổi nhanh cho nhau)</label>
          <input id="expr-grp-name" type="text" value="${this.esc(curGroup)}" placeholder="VD: Nam, Linh, Nhân vật chính..." />
        </div>
      </div>
      <div class="prop-row single">
        <div class="field">
          <label>Tên biểu cảm / Dáng đứng</label>
          <input id="expr-lbl-name" type="text" value="${this.esc(curLabel)}" placeholder="VD: Bình thường, Vui, Giận, Hoảng hốt..." />
        </div>
      </div>
      <p style="font-size:11.5px;color:var(--text-2);line-height:1.5;">
        Để trống ô <b>Tên bộ nhân vật</b> nếu muốn gỡ ảnh này khỏi bộ.
      </p>`;

    this.openModal(
      'Bộ nhân vật đa biểu cảm',
      bodyHtml,
      [
        { label: 'Hủy', onClick: () => this.closeModal() },
        {
          label: 'Lưu thiết lập',
          primary: true,
          onClick: async () => {
            const gVal = (document.getElementById('expr-grp-name')?.value || '').trim();
            const lVal = (document.getElementById('expr-lbl-name')?.value || '').trim();
            await this.app.assetManager.setAssetExpressionGroup(asset.id, gVal, lVal);
            this.closeModal();
            this.renderLeftSidebar();
            this.renderRightSidebar();
            if (this.app.mobileUX) this.app.mobileUX.onSelectionChange();
            this.toast(gVal ? `Đã gán "${lVal || asset.name}" vào bộ "${gVal}"` : 'Đã gỡ khỏi bộ nhân vật.');
          }
        }
      ]
    );

    const body = document.getElementById('modal-body');
    body.querySelectorAll('[data-pick-grp]').forEach(btn => {
      btn.onclick = () => {
        const inp = document.getElementById('expr-grp-name');
        if (inp) inp.value = btn.dataset.pickGrp;
      };
    });
  }

  renderPropertiesPanel() {
    const panel = document.getElementById('properties-panel');
    const page = this.app.projectManager.getCurrentPage();
    if (!page) return;

    if (this.app.selectedIds.length > 1) {
      const selObjs = this.app.selectedIds.map(id => this.app.projectManager.getObjectById(id)).filter(Boolean);
      const selBubbles = selObjs.filter(o => o.type === 'bubble');
      panel.innerHTML = `
        <div class="prop-section">
          <div class="prop-title">Đang chọn ${selObjs.length} đối tượng</div>
          <div class="btn-row">
            <button class="mini-btn" id="btn-multi-group"><span class="ms">workspaces</span><span>Nhóm lại</span></button>
            <button class="mini-btn" id="btn-multi-ungroup"><span class="ms">link_off</span><span>Hủy nhóm</span></button>
            ${selBubbles.length >= 2 ? `<button class="mini-btn primary" id="btn-multi-connect-bubbles"><span class="ms">join_full</span><span>Nối bong bóng đôi</span></button>` : ''}
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title">Căn lề (Align)</div>
          <div class="align-grid">
            <button class="icon-btn sm" data-align="left" title="Căn trái"><span class="ms">align_horizontal_left</span></button>
            <button class="icon-btn sm" data-align="center-x" title="Căn giữa ngang"><span class="ms">align_horizontal_center</span></button>
            <button class="icon-btn sm" data-align="right" title="Căn phải"><span class="ms">align_horizontal_right</span></button>
            <button class="icon-btn sm" data-align="top" title="Căn trên"><span class="ms">align_vertical_top</span></button>
            <button class="icon-btn sm" data-align="center-y" title="Căn giữa dọc"><span class="ms">align_vertical_center</span></button>
            <button class="icon-btn sm" data-align="bottom" title="Căn dưới"><span class="ms">align_vertical_bottom</span></button>
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title">Phân bố khoảng cách đều (Distribute)</div>
          <div class="btn-row">
            <button class="mini-btn" data-dist="h" ${selObjs.length < 3 ? 'disabled title="Cần chọn ít nhất 3 đối tượng"' : ''}>
              <span class="ms">horizontal_distribute</span><span>Đều theo chiều ngang</span>
            </button>
            <button class="mini-btn" data-dist="v" ${selObjs.length < 3 ? 'disabled title="Cần chọn ít nhất 3 đối tượng"' : ''}>
              <span class="ms">vertical_distribute</span><span>Đều theo chiều dọc</span>
            </button>
          </div>
        </div>`;
      const bg = panel.querySelector('#btn-multi-group');
      if (bg) bg.onclick = () => document.getElementById('btn-group').click();
      const bu = panel.querySelector('#btn-multi-ungroup');
      if (bu) bu.onclick = () => document.getElementById('btn-ungroup').click();
      const bc = panel.querySelector('#btn-multi-connect-bubbles');
      if (bc) bc.onclick = () => {
        if (this.app.projectManager.connectBubbles(this.app.selectedIds)) {
          this.app.commitChange('Nối bong bóng đôi');
          this.toast('Đã nối thành bong bóng đôi không đường cắt giữa!');
        }
      };
      panel.querySelectorAll('[data-align]').forEach(btn => {
        btn.onclick = () => {
          if (this.app.projectManager.alignObjects(this.app.selectedIds, btn.dataset.align)) {
            this.app.commitChange('Căn lề đối tượng');
          }
        };
      });
      panel.querySelectorAll('[data-dist]').forEach(btn => {
        btn.onclick = () => {
          if (this.app.projectManager.distributeObjects(this.app.selectedIds, btn.dataset.dist)) {
            this.app.commitChange('Phân bố đều đối tượng');
          }
        };
      });
      return;
    }

    if (this.app.selectedIds.length !== 1) {
      const curGutter = page.gutterSize ?? 12;
      panel.innerHTML = `
        <div class="prop-section">
          <div class="prop-title">Thiết lập trang hiện tại</div>
          <div class="prop-row single">
            <div class="field"><label>Tên trang</label><input id="p-page-name" type="text" value="${this.esc(page.name)}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Chiều rộng (px)</label><input id="p-page-w" type="number" value="${page.width}"/></div>
            <div class="field"><label>Chiều cao (px)</label><input id="p-page-h" type="number" value="${page.height}"/></div>
          </div>
          <div class="prop-row single">
            <div class="field"><label>Màu nền trang</label><input id="p-page-bg" type="color" value="${page.background || '#ffffff'}"/></div>
          </div>
          <div class="prop-row single">
            <div class="field"><label>Khổ trang chuẩn</label>
              <select id="p-page-preset">
                ${Object.entries(this.app.templateManager.pagePresets).map(([k, v]) =>
                  `<option value="${k}" ${this.app.projectManager.project.pagePreset === k ? 'selected' : ''}>${v.label}</option>`
                ).join('')}
              </select>
            </div>
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title">Rãnh khung &amp; Công cụ trang</div>
          <div class="prop-row single">
            <div class="field">
              <div class="range-header"><span>Độ rộng rãnh khung (Gutter)</span><span class="range-val" id="p-gutter-val">${curGutter} px</span></div>
              <input id="p-gutter-range" type="range" min="0" max="32" step="1" value="${curGutter}"/>
            </div>
          </div>
          <div class="btn-row">
            <button class="mini-btn" id="p-btn-knife"><span class="ms">content_cut</span><span>Dao cắt khung (K)</span></button>
            <button class="mini-btn" id="p-btn-lockbg"><span class="ms">wallpaper</span><span>Khóa/Mở ảnh nền</span></button>
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title">Đánh số trang</div>
          <div class="prop-row">
            <div class="field"><label>Số trang</label>
              <select id="p-num-show">
                <option value="true" ${this.app.projectManager.project.showPageNumber !== false ? 'selected' : ''}>Hiển thị</option>
                <option value="false" ${this.app.projectManager.project.showPageNumber === false ? 'selected' : ''}>Ẩn</option>
              </select>
            </div>
            <div class="field"><label>Số bắt đầu</label>
              <input id="p-num-start" type="number" min="1" value="${this.app.projectManager.project.pageNumberStart ?? 1}"/>
            </div>
          </div>
          <div class="prop-row single">
            <div class="field"><label>Vị trí số trang</label>
              <select id="p-num-pos">
                <option value="bottom-center" ${(this.app.projectManager.project.pageNumberPos || 'bottom-center') === 'bottom-center' ? 'selected' : ''}>Giữa dưới</option>
                <option value="bottom-right" ${this.app.projectManager.project.pageNumberPos === 'bottom-right' ? 'selected' : ''}>Phải dưới</option>
                <option value="bottom-left" ${this.app.projectManager.project.pageNumberPos === 'bottom-left' ? 'selected' : ''}>Trái dưới</option>
                <option value="top-right" ${this.app.projectManager.project.pageNumberPos === 'top-right' ? 'selected' : ''}>Phải trên</option>
              </select>
            </div>
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title">Trợ giúp</div>
          <p style="font-size:11.5px;color:var(--text-2);line-height:1.55;">
            Xem chi tiết Dao cắt khung, Bộ lọc màu ảnh, Bong bóng đôi, Đổi vị trí lớp và phím tắt tại nút <b>Hướng dẫn</b> (phím <b>F1</b>).
          </p>
        </div>`;

      panel.querySelector('#p-page-name').onchange = (e) => { page.name = e.target.value; this.app.commitChange('Đổi tên trang'); };
      panel.querySelector('#p-page-w').onchange = (e) => { page.width = Math.max(200, +e.target.value); this.app.commitChange('Đổi kích cỡ trang'); };
      panel.querySelector('#p-page-h').onchange = (e) => { page.height = Math.max(200, +e.target.value); this.app.commitChange('Đổi kích cỡ trang'); };
      panel.querySelector('#p-page-bg').oninput = (e) => { page.background = e.target.value; this._scheduleRender(); };
      panel.querySelector('#p-page-bg').onchange = () => this.app.commitChange('Đổi màu nền trang');
      panel.querySelector('#p-page-preset').onchange = (e) => {
        const pr = this.app.templateManager.pagePresets[e.target.value];
        if (pr) {
          this.app.projectManager.project.pagePreset = e.target.value;
          page.width = pr.width; page.height = pr.height;
          this.app.commitChange('Đổi khổ trang');
          this.app.renderEngine.fitCanvas();
        }
      };

      const gutterSlider = panel.querySelector('#p-gutter-range');
      const gutterLabel = panel.querySelector('#p-gutter-val');
      const startGutterSnap = () => {
        if (!this._gutterSnapshot) {
          this._gutterSnapshot = this.app.projectManager.captureGutterSnapshot(page);
        }
      };
      gutterSlider.onmousedown = startGutterSnap;
      gutterSlider.ontouchstart = startGutterSnap;
      gutterSlider.onfocus = startGutterSnap;
      gutterSlider.oninput = (e) => {
        startGutterSnap();
        const val = parseInt(e.target.value, 10) || 0;
        gutterLabel.textContent = `${val} px`;
        this.app.projectManager.applyGutterFromSnapshot(this._gutterSnapshot, val, page);
        this._scheduleRender();
      };
      gutterSlider.onchange = () => {
        this._gutterSnapshot = null;
        this.app.commitChange('Chỉnh độ rộng rãnh khung');
      };

      panel.querySelector('#p-btn-knife').onclick = () => this.app.toggleKnifeMode();
      panel.querySelector('#p-btn-lockbg').onclick = () => this.app.toggleLockBackgrounds();

      panel.querySelector('#p-num-show').onchange = (e) => {
        this.app.projectManager.project.showPageNumber = e.target.value === 'true';
        this.app.commitChange('Đánh số trang');
      };
      panel.querySelector('#p-num-start').onchange = (e) => {
        this.app.projectManager.project.pageNumberStart = Math.max(1, parseInt(e.target.value, 10) || 1);
        this.app.commitChange('Số trang bắt đầu');
      };
      panel.querySelector('#p-num-pos').onchange = (e) => {
        this.app.projectManager.project.pageNumberPos = e.target.value;
        this.app.commitChange('Vị trí số trang');
      };
      return;
    }

    const obj = this.app.projectManager.getObjectById(this.app.selectedIds[0]);
    if (!obj) return;

    const panels = this.app.projectManager.getPanels(page);
    const typeNames = { panel: 'KHUNG TRUYỆN', image: 'HÌNH ẢNH', bubble: 'BONG BÓNG', text: 'VĂN BẢN', sfx: 'CHỮ TƯỢNG THANH', gfx: 'HIỆU ỨNG' };

    let html = `
      <div class="prop-section">
        <div class="prop-title">Vị trí &amp; Kích thước (${typeNames[obj.type] || obj.type})</div>
        <div class="prop-row single">
          <div class="field"><label>Tên đối tượng</label><input data-prop="name" type="text" value="${this.esc(obj.name || '')}"/></div>
        </div>
        <div class="prop-row">
          <div class="field"><label>Tọa độ X</label><input data-prop="x" type="number" value="${obj.x}"/></div>
          <div class="field"><label>Tọa độ Y</label><input data-prop="y" type="number" value="${obj.y}"/></div>
        </div>
        <div class="prop-row">
          <div class="field"><label>Chiều rộng</label><input data-prop="w" type="number" value="${obj.w}"/></div>
          <div class="field"><label>Chiều cao</label><input data-prop="h" type="number" value="${obj.h}"/></div>
        </div>
        <div class="prop-row">
          <div class="field"><label>Góc xoay (°)</label><input data-prop="rotation" type="number" value="${obj.rotation || 0}"/></div>
          <div class="field"><label>Độ mờ</label><input data-prop="opacity" type="range" min="0.05" max="1" step="0.05" value="${obj.opacity ?? 1}"/></div>
        </div>
        <div class="btn-row">
          <button class="icon-btn sm" data-order="front" title="Đưa lên trên cùng (Ctrl+])"><span class="ms">flip_to_front</span></button>
          <button class="icon-btn sm" data-order="forward" title="Lên 1 lớp (])"><span class="ms">arrow_upward</span></button>
          <button class="icon-btn sm" data-order="backward" title="Xuống 1 lớp ([)"><span class="ms">arrow_downward</span></button>
          <button class="icon-btn sm" data-order="back" title="Đưa xuống dưới cùng (Ctrl+[)"><span class="ms">flip_to_back</span></button>
          <button class="mini-btn" id="btn-save-my-obj" title="Lưu vào Mẫu của tôi"><span class="ms">star</span><span>Lưu mẫu</span></button>
        </div>
      </div>`;

    if (obj.type !== 'panel') {
      html += `
        <div class="prop-section">
          <div class="prop-title">Khung Truyện &amp; Tràn Viền</div>
          <div class="prop-row">
            <div class="field"><label>Thuộc khung</label>
              <select data-prop="panelId">
                <option value="">Ngoài khung</option>
                ${panels.map(p => `<option value="${p.id}" ${obj.panelId === p.id ? 'selected' : ''}>${this.esc(p.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>Lớp nội dung</label>
              <select data-prop="layerRole">
                <option value="background" ${obj.layerRole === 'background' ? 'selected' : ''}>1. Ảnh nền</option>
                <option value="bg-effect" ${obj.layerRole === 'bg-effect' ? 'selected' : ''}>1.5. Hiệu ứng nền (Tone)</option>
                <option value="character" ${obj.layerRole === 'character' ? 'selected' : ''}>2. Nhân vật</option>
                <option value="object" ${obj.layerRole === 'object' ? 'selected' : ''}>3. Đạo cụ</option>
                <option value="bubble" ${obj.layerRole === 'bubble' ? 'selected' : ''}>4. Hội thoại</option>
                <option value="text" ${obj.layerRole === 'text' ? 'selected' : ''}>5. Văn bản</option>
                <option value="effect" ${obj.layerRole === 'effect' ? 'selected' : ''}>6. Hiệu ứng trên nhân vật</option>
              </select>
            </div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Hiển thị khung</label>
              <select data-prop="overflowMode">
                <option value="clipped" ${(!obj.overflowMode || obj.overflowMode === 'clipped') ? 'selected' : ''}>Trong khung</option>
                <option value="pop-top" ${obj.overflowMode === 'pop-top' ? 'selected' : ''}>Tràn cạnh trên</option>
                <option value="pop-bottom" ${obj.overflowMode === 'pop-bottom' ? 'selected' : ''}>Tràn cạnh dưới</option>
                <option value="pop-left" ${obj.overflowMode === 'pop-left' ? 'selected' : ''}>Tràn cạnh trái</option>
                <option value="pop-right" ${obj.overflowMode === 'pop-right' ? 'selected' : ''}>Tràn cạnh phải</option>
                <option value="pop-top-left" ${obj.overflowMode === 'pop-top-left' ? 'selected' : ''}>Tràn trên &amp; trái</option>
                <option value="pop-top-right" ${obj.overflowMode === 'pop-top-right' ? 'selected' : ''}>Tràn trên &amp; phải</option>
                <option value="pop-bottom-left" ${obj.overflowMode === 'pop-bottom-left' ? 'selected' : ''}>Tràn dưới &amp; trái</option>
                <option value="pop-bottom-right" ${obj.overflowMode === 'pop-bottom-right' ? 'selected' : ''}>Tràn dưới &amp; phải</option>
                <option value="break-all" ${obj.overflowMode === 'break-all' ? 'selected' : ''}>Tràn toàn bộ</option>
              </select>
            </div>
            <div class="field"><label>Đè khung khác</label>
              <select data-prop="overlayOtherPanels">
                <option value="false" ${!obj.overlayOtherPanels ? 'selected' : ''}>Tắt</option>
                <option value="true" ${obj.overlayOtherPanels ? 'selected' : ''}>Bật</option>
              </select>
            </div>
          </div>
        </div>`;
    }

    if (obj.type === 'panel') {
      html += `
        <div class="prop-section">
          <div class="prop-title">Màu nền &amp; Viền Khung</div>
          <div class="prop-row">
            ${this._buildColorPicker('fill', obj.fill || '#f8fafc', 'Màu nền khung')}
            ${this._buildColorPicker('borderColor', obj.borderColor || '#111111', 'Màu viền')}
          </div>
          <div class="field"><label>Màu nền nhanh</label>${this._buildSwatchesHtml('fill')}</div>
          <div class="prop-row">
            <div class="field"><label>Độ dày viền</label><input data-prop="borderWidth" type="number" min="0" max="20" value="${obj.borderWidth ?? 3}"/></div>
            <div class="field"><label>Bo góc</label><input data-prop="cornerRadius" type="number" min="0" max="120" value="${obj.cornerRadius || 0}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Kiểu viền</label>
              <select data-prop="borderStyle">
                <option value="solid" ${obj.borderStyle === 'solid' ? 'selected' : ''}>Nét liền</option>
                <option value="dashed" ${obj.borderStyle === 'dashed' ? 'selected' : ''}>Nét đứt</option>
                <option value="dotted" ${obj.borderStyle === 'dotted' ? 'selected' : ''}>Nét chấm</option>
              </select>
            </div>
            <div class="field"><label>Cắt theo khung</label>
              <select data-prop="clipping">
                <option value="true" ${obj.clipping !== false ? 'selected' : ''}>Bật</option>
                <option value="false" ${obj.clipping === false ? 'selected' : ''}>Tắt</option>
              </select>
            </div>
          </div>
          <div class="btn-row">
            <button class="mini-btn primary" id="btn-edit-poly">
              <span class="ms">polyline</span>
              <span>${this.app.renderEngine.editingPolygonId === obj.id ? 'Xong sửa đỉnh' : 'Chỉnh đỉnh đa giác'}</span>
            </button>
            <button class="mini-btn" id="btn-panel-lockbg"><span class="ms">wallpaper</span><span>Khóa nền khung</span></button>
          </div>
        </div>`;
    }

    else if (obj.type === 'text') {
      html += `
        <div class="prop-section">
          <div class="prop-title">Nội dung &amp; Kiểu chữ</div>
          <div class="prop-row single">
            <div class="field">
              <div class="rt-label-row">
                <label>Nội dung văn bản</label>
                <div class="rt-toolbar">
                  <button type="button" class="rt-btn" data-rt="bold" title="Bôi đậm vùng chọn (**chữ**)"><b>B</b></button>
                  <button type="button" class="rt-btn" data-rt="italic" title="In nghiêng vùng chọn (*chữ*)"><i>I</i></button>
                  <button type="button" class="rt-btn" data-rt="color" title="Tô màu nhấn ([#ef4444:chữ])"><span class="ms">format_color_text</span></button>
                </div>
              </div>
              <textarea data-prop="text" rows="3">${this.esc(obj.text || '')}</textarea>
            </div>
          </div>
          <div class="prop-row single">
            <div class="field"><label>Phông chữ</label>
              <select data-prop="fontFamily">
                ${this.fontOptions.map(f => `<option value='${f.value}' ${obj.fontFamily === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Cỡ chữ</label><input data-prop="fontSize" type="number" min="10" max="120" value="${obj.fontSize || 18}"/></div>
            ${this._buildColorPicker('textColor', obj.textColor || '#111111', 'Màu chữ')}
          </div>
          <div class="prop-row">
            <div class="field"><label>Độ đậm</label>
              <select data-prop="fontWeight">
                <option value="400" ${obj.fontWeight === '400' ? 'selected' : ''}>Thường</option>
                <option value="600" ${obj.fontWeight === '600' ? 'selected' : ''}>Đậm vừa</option>
                <option value="700" ${obj.fontWeight === '700' ? 'selected' : ''}>Đậm</option>
                <option value="800" ${obj.fontWeight === '800' ? 'selected' : ''}>Siêu đậm</option>
              </select>
            </div>
            <div class="field"><label>Kiểu chữ</label>
              <select data-prop="fontStyle">
                <option value="normal" ${obj.fontStyle !== 'italic' ? 'selected' : ''}>Đứng</option>
                <option value="italic" ${obj.fontStyle === 'italic' ? 'selected' : ''}>In nghiêng</option>
              </select>
            </div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Căn lề</label>
              <select data-prop="textAlign">
                <option value="left" ${obj.textAlign === 'left' ? 'selected' : ''}>Căn trái</option>
                <option value="center" ${obj.textAlign === 'center' ? 'selected' : ''}>Căn giữa</option>
                <option value="right" ${obj.textAlign === 'right' ? 'selected' : ''}>Căn phải</option>
              </select>
            </div>
            <div class="field"><label>Giãn dòng</label><input data-prop="lineHeight" type="number" min="0.9" max="2.5" step="0.05" value="${obj.lineHeight || 1.35}"/></div>
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title">Khung chữ &amp; Màu nền</div>
          <div class="prop-row single">
            <div class="field"><label>Khung nền</label>
              <select data-prop="hasBg">
                <option value="true" ${obj.hasBg ? 'selected' : ''}>Có nền</option>
                <option value="false" ${!obj.hasBg ? 'selected' : ''}>Không nền</option>
              </select>
            </div>
          </div>
          <div class="prop-row">
            ${this._buildColorPicker('bgColor', obj.bgColor || '#fff8dc', 'Màu nền khung')}
            ${this._buildColorPicker('borderColor', obj.borderColor || '#111111', 'Màu viền khung')}
          </div>
          <div class="field"><label>Màu nền nhanh / Màu vừa hút</label>${this._buildSwatchesHtml('bgColor')}</div>
          <div class="prop-row">
            <div class="field"><label>Độ dày viền</label><input data-prop="borderWidth" type="number" min="0" max="12" step="0.5" value="${obj.borderWidth || 0}"/></div>
            <div class="field"><label>Bo góc</label><input data-prop="cornerRadius" type="number" min="0" max="60" value="${obj.cornerRadius || 0}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Độ mờ nền</label><input data-prop="bgOpacity" type="range" min="0.1" max="1" step="0.05" value="${obj.bgOpacity ?? 1}"/></div>
            <div class="field"><label>Lề trong</label><input data-prop="padding" type="number" min="0" max="40" value="${obj.padding ?? 10}"/></div>
          </div>
        </div>`;
    }

    else if (obj.type === 'image') {
      const presets = [
        ['none', 'Gốc'],
        ['manga-bw', 'Manga Đen Trắng'],
        ['sepia', 'Hồi ức Sepia'],
        ['high-contrast', 'Tăng tương phản'],
        ['warm-sunset', 'Hoàng hôn ấm'],
        ['cool-night', 'Đêm lạnh'],
        ['dreamy', 'Mơ màng']
      ];
      const curPreset = obj.filterPreset || 'none';
      const br = obj.brightness ?? 100;
      const ct = obj.contrast ?? 100;
      const sa = obj.saturate ?? 100;

      const curAsset = this.app.assetManager.getById(obj.assetId);
      const siblings = curAsset ? this.app.assetManager.getExpressionSiblings(curAsset.id) : [];

      if (curAsset) {
        const exprGridHtml = siblings.length >= 2
          ? `<div class="expr-grid">
               ${siblings.map(s => `
                 <button type="button" class="expr-chip ${s.id === curAsset.id ? 'active' : ''}" data-switch-expr="${s.id}" title="${this.esc(s.expressionLabel || s.name)}">
                   <img src="${this.app.assetManager.getDisplayUrl(s, 'thumb')}" alt="${this.esc(s.expressionLabel || s.name)}"/>
                   <span>${this.esc(s.expressionLabel || s.name)}</span>
                 </button>
               `).join('')}
             </div>`
          : `<p style="font-size:11.5px;color:var(--text-2);line-height:1.5;margin-bottom:6px;">
               ${curAsset.characterGroup
                 ? `Bộ <b>${this.esc(curAsset.characterGroup)}</b> mới có 1 ảnh. Gán thêm ảnh khác vào cùng tên bộ trong thư viện Nhân vật để đổi biểu cảm 1 chạm.`
                 : 'Gom nhiều ảnh của cùng nhân vật vào 1 bộ để đổi biểu cảm nhanh mà giữ nguyên vị trí.'}
             </p>`;

        html += `
          <div class="prop-section">
            <div class="rt-label-row" style="margin-bottom:8px;">
              <div class="prop-title" style="margin:0;">Biểu cảm${curAsset.characterGroup ? ': ' + this.esc(curAsset.characterGroup) : ''}</div>
              <button type="button" class="rt-btn" id="btn-edit-expr-group" title="Gán hoặc sửa bộ nhân vật">
                <span>${curAsset.characterGroup ? 'Sửa bộ' : '+ Gán bộ'}</span>
              </button>
            </div>
            ${exprGridHtml}
          </div>`;
      }

      html += `
        <div class="prop-section">
          <div class="prop-title">Bộ lọc màu nhanh (Color Grading)</div>
          <div class="preset-chips">
            ${presets.map(([pid, plabel]) =>
              `<button type="button" class="preset-chip ${curPreset === pid ? 'active' : ''}" data-img-preset="${pid}">${plabel}</button>`
            ).join('')}
          </div>
          <div class="prop-row single">
            <div class="field">
              <div class="range-header"><span>Độ sáng</span><span class="range-val" data-rval="brightness">${br}%</span></div>
              <input data-prop="brightness" type="range" min="40" max="180" step="2" value="${br}"/>
            </div>
          </div>
          <div class="prop-row single">
            <div class="field">
              <div class="range-header"><span>Tương phản</span><span class="range-val" data-rval="contrast">${ct}%</span></div>
              <input data-prop="contrast" type="range" min="40" max="200" step="2" value="${ct}"/>
            </div>
          </div>
          <div class="prop-row single">
            <div class="field">
              <div class="range-header"><span>Độ bão hòa màu</span><span class="range-val" data-rval="saturate">${sa}%</span></div>
              <input data-prop="saturate" type="range" min="0" max="200" step="2" value="${sa}"/>
            </div>
          </div>
          <div class="btn-row">
            <button class="mini-btn" id="btn-reset-tone"><span class="ms">restart_alt</span><span>Đặt lại màu gốc</span></button>
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title">Viền nhân vật &amp; Cắt cúp</div>
          <div class="prop-row">
            <div class="field"><label>Viền ảnh (px)</label><input data-prop="outlineWidth" type="number" min="0" max="20" step="0.5" value="${obj.outlineWidth || 0}"/></div>
            ${this._buildColorPicker('outlineColor', obj.outlineColor || '#ffffff', 'Màu viền ảnh')}
          </div>
          <div class="prop-row">
            <div class="field"><label>Cắt trên (%)</label><input data-prop="cropTop" type="number" min="0" max="45" value="${obj.cropTop || 0}"/></div>
            <div class="field"><label>Cắt dưới (%)</label><input data-prop="cropBottom" type="number" min="0" max="45" value="${obj.cropBottom || 0}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Cắt trái (%)</label><input data-prop="cropLeft" type="number" min="0" max="45" value="${obj.cropLeft || 0}"/></div>
            <div class="field"><label>Cắt phải (%)</label><input data-prop="cropRight" type="number" min="0" max="45" value="${obj.cropRight || 0}"/></div>
          </div>
          <div class="btn-row">
            <button class="mini-btn" id="btn-fit-cover" title="Phủ kín toàn bộ khung"><span class="ms">crop_free</span><span>Phủ kín</span></button>
            <button class="mini-btn" id="btn-fit-contain" title="Thu gọn vừa trong khung"><span class="ms">fit_screen</span><span>Vừa khung</span></button>
            <button class="icon-btn sm" id="btn-flip-h" title="Lật ngang"><span class="ms">flip</span></button>
            <button class="icon-btn sm" id="btn-flip-v" title="Lật dọc"><span class="ms" style="transform:rotate(90deg)">flip</span></button>
            <button class="mini-btn primary" id="btn-replace-img"><span class="ms">swap_horiz</span><span>Thay ảnh</span></button>
          </div>
        </div>`;
    }

    else if (obj.type === 'bubble') {
      html += `
        <div class="prop-section">
          <div class="prop-title">Hội thoại, Bong bóng đôi &amp; Đuôi Bézier</div>
          <div class="prop-row single">
            <div class="field">
              <div class="rt-label-row">
                <label>Nội dung lời thoại</label>
                <div class="rt-toolbar">
                  <button type="button" class="rt-btn" data-rt="bold" title="Bôi đậm vùng chọn (**chữ**)"><b>B</b></button>
                  <button type="button" class="rt-btn" data-rt="italic" title="In nghiêng vùng chọn (*chữ*)"><i>I</i></button>
                  <button type="button" class="rt-btn" data-rt="color" title="Tô màu nhấn ([#ef4444:chữ])"><span class="ms">format_color_text</span></button>
                </div>
              </div>
              <textarea data-prop="text" rows="3">${this.esc(obj.text || '')}</textarea>
            </div>
          </div>
          <div class="btn-row" style="margin-bottom:8px;">
            <button class="mini-btn" id="btn-autofit-bubble" title="Tự động co giãn kích thước bong bóng vừa khít nội dung chữ">
              <span class="ms">fit_screen</span><span>Vừa khít chữ</span>
            </button>
            <label class="lib-check-label" style="margin-left:4px;" title="Tự điều chỉnh kích thước bong bóng mỗi khi sửa thoại">
              <input type="checkbox" id="chk-autofit-bubble" ${obj.autoFit ? 'checked' : ''}/>
              <span>Tự co giãn</span>
            </label>
          </div>
          <div class="btn-row" style="margin-bottom:10px;">
            <button class="mini-btn primary" id="btn-spawn-connected" title="Tạo thêm 1 bong bóng liền mạch không có đường cắt giữa">
              <span class="ms">join_full</span><span>+ Nối bong bóng đôi</span>
            </button>
            ${obj.bubbleChainId ? `<button class="mini-btn danger" id="btn-disconnect-bubble"><span class="ms">link_off</span><span>Tách chuỗi</span></button>` : ''}
            <button class="mini-btn" id="btn-point-tail" title="Chạm vào miệng nhân vật trên trang để tự hướng đuôi tới đó"><span class="ms">near_me</span><span>Chỉ đuôi</span></button>
            ${obj.hasTail ? `<button class="mini-btn" id="btn-reset-tail-curve" title="Đặt lại điểm uốn cong đuôi Bézier"><span class="ms">gesture</span><span>Đặt lại đuôi</span></button>` : ''}
          </div>
          <div class="prop-row single">
            <div class="field"><label>Phông chữ</label>
              <select data-prop="fontFamily">
                ${this.fontOptions.map(f => `<option value='${f.value}' ${obj.fontFamily === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field" style="margin-bottom:8px;">
            <div class="rt-label-row">
              <label>Phối màu tuyến nhân vật</label>
              <button type="button" class="rt-btn" id="btn-invert-bubble-bw" title="Đảo nhanh giữa nền Trắng / chữ Đen và nền Đen / chữ Trắng">
                <span>Đảo Đen ⇄ Trắng</span>
              </button>
            </div>
            <div class="bubble-theme-grid">
              ${BubbleManager.COLOR_THEMES.map(t => {
                const isActive = (obj.fill || '').toLowerCase() === t.fill && (obj.textColor || '').toLowerCase() === t.textColor;
                return `<button type="button" class="bubble-theme-chip ${isActive ? 'active' : ''}" data-btheme="${t.id}" title="${this.esc(t.name)}" style="background:${t.fill};color:${t.textColor};border-color:${t.borderColor};">Aa</button>`;
              }).join('')}
            </div>
          </div>
          <div class="prop-row">
            ${this._buildColorPicker('fill', obj.fill || '#ffffff', 'Màu nền')}
            ${this._buildColorPicker('borderColor', obj.borderColor || '#111111', 'Màu viền')}
          </div>
          ${this.recentSampledColors.length ? `<div class="field"><label>Màu vừa hút</label>${this._buildSwatchesHtml('fill')}</div>` : ''}
          <div class="prop-row">
            ${this._buildColorPicker('textColor', obj.textColor || '#111111', 'Màu chữ')}
            <div class="field"><label>Cỡ chữ</label><input data-prop="fontSize" type="number" min="8" max="72" value="${obj.fontSize || 15}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Độ dày viền</label><input data-prop="borderWidth" type="number" min="0" max="12" step="0.5" value="${obj.borderWidth ?? 2.5}"/></div>
            <div class="field"><label>Lề trong</label><input data-prop="padding" type="number" min="4" max="48" value="${obj.padding || 14}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Căn lề chữ</label>
              <select data-prop="textAlign">
                <option value="center" ${obj.textAlign === 'center' ? 'selected' : ''}>Căn giữa</option>
                <option value="left" ${obj.textAlign === 'left' ? 'selected' : ''}>Căn trái</option>
                <option value="right" ${obj.textAlign === 'right' ? 'selected' : ''}>Căn phải</option>
              </select>
            </div>
            <div class="field"><label>Đuôi bong bóng</label>
              <select data-prop="hasTail">
                <option value="true" ${obj.hasTail ? 'selected' : ''}>Có đuôi</option>
                <option value="false" ${!obj.hasTail ? 'selected' : ''}>Không đuôi</option>
              </select>
            </div>
          </div>
        </div>`;
    }

    else if (obj.type === 'sfx') {
      html += `
        <div class="prop-section">
          <div class="prop-title">Chữ tượng thanh</div>
          <div class="prop-row single">
            <div class="field"><label>Nội dung chữ</label><input data-prop="text" type="text" value="${this.esc(obj.text || '')}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Cỡ chữ</label><input data-prop="fontSize" type="number" min="16" max="140" value="${obj.fontSize || 48}"/></div>
            <div class="field"><label>Độ nghiêng</label><input data-prop="skew" type="number" min="-45" max="45" value="${obj.skew || 0}"/></div>
          </div>
          <div class="prop-row">
            ${this._buildColorPicker('color', obj.color || '#ff3b30', 'Màu chữ')}
            ${this._buildColorPicker('outlineColor', obj.outlineColor || '#111111', 'Viền trong')}
          </div>
          <div class="prop-row">
            ${this._buildColorPicker('doubleOutlineColor', obj.doubleOutlineColor || '#ffd60a', 'Viền ngoài')}
            <div class="field"><label>Giãn chữ</label><input data-prop="letterSpacing" type="number" min="-4" max="30" value="${obj.letterSpacing || 0}"/></div>
          </div>
          <div class="prop-row">
            <div class="field"><label>Màu chuyển sắc</label>
              <select data-prop="useGradient">
                <option value="false" ${!obj.useGradient ? 'selected' : ''}>Tắt</option>
                <option value="true" ${obj.useGradient ? 'selected' : ''}>Bật</option>
              </select>
            </div>
            ${this._buildColorPicker('gradientEnd', obj.gradientEnd || '#ffffff', 'Màu chuyển cuối')}
          </div>
        </div>`;
    }

    else if (obj.type === 'gfx') {
      const isTone = obj.effectId && (obj.effectId.startsWith('tone-') || obj.effectId === 'mood-gloom');
      html += `
        <div class="prop-section">
          <div class="prop-title">Hiệu ứng đồ họa &amp; Screentone</div>
          <div class="prop-row">
            ${this._buildColorPicker('color', obj.color || '#f5c518', 'Màu chính')}
            ${this._buildColorPicker('strokeColor', obj.strokeColor || '#111111', 'Màu viền')}
          </div>
          <div class="prop-row">
            <div class="field"><label>Độ dày nét</label><input data-prop="strokeWidth" type="number" min="0" max="14" step="0.5" value="${obj.strokeWidth ?? 2}"/></div>
            ${isTone ? `<div class="field"><label>Mật độ hạt/sọc</label><input data-prop="density" type="range" min="5" max="24" step="1" value="${obj.density || 10}"/></div>` : ''}
          </div>
        </div>`;
    }

    panel.innerHTML = html;

    // Bind standard property controls with rAF throttling for smooth sliders
    panel.querySelectorAll('[data-prop]').forEach(el => {
      const prop = el.dataset.prop;
      const updateVal = (commit) => {
        let val = el.value;
        if (el.type === 'number' || el.type === 'range') val = parseFloat(val) || 0;
        if (['clipping', 'hasBg', 'overlayOtherPanels', 'hasTail', 'useGradient'].includes(prop)) val = val === 'true';
        if (prop === 'panelId') val = val || null;
        obj[prop] = val;

        const rvalEl = panel.querySelector(`[data-rval="${prop}"]`);
        if (rvalEl) rvalEl.textContent = `${Math.round(val)}%`;

        if (prop === 'layerRole' && obj.panelId) {
          this.app.projectManager.sortPanelChildrenByRole(obj.panelId);
        }
        if (prop === 'panelId' && val) {
          this.app.setActivePanel(val, false);
          this.app.projectManager.sortPanelChildrenByRole(val);
        }
        if (obj.type === 'bubble' && obj.autoFit && ['text', 'fontSize', 'padding', 'lineHeight', 'fontFamily', 'fontWeight'].includes(prop)) {
          this.app.renderEngine.autoFitBubble(obj);
        }
        if (commit) {
          this.app.commitChange('Cập nhật thuộc tính');
        } else if (
          ['opacity', 'brightness', 'contrast', 'saturate'].includes(prop) &&
          this.app.renderEngine.updateObjectVisualInPlace(obj, prop)
        ) {
          // Đã cập nhật trực tiếp trên DOM SVG
        } else {
          this._scheduleRender();
        }
      };
      el.oninput = () => updateVal(false);
      el.onchange = () => updateVal(true);
    });

    // Nút chèn nhanh cú pháp Inline Rich Text vào vùng đang bôi đen trong textarea
    panel.querySelectorAll('[data-rt]').forEach(btn => {
      btn.onclick = () => {
        const ta = panel.querySelector('textarea[data-prop="text"]');
        if (!ta) return;
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? ta.value.length;
        const selected = ta.value.slice(start, end) || 'chữ nhấn';
        const mode = btn.dataset.rt;
        const wrapped = mode === 'bold'
          ? `**${selected}**`
          : mode === 'italic'
            ? `*${selected}*`
            : `[#ef4444:${selected}]`;

        ta.value = ta.value.slice(0, start) + wrapped + ta.value.slice(end);
        obj.text = ta.value;
        if (obj.type === 'bubble' && obj.autoFit) {
          this.app.renderEngine.autoFitBubble(obj);
        }
        this.app.commitChange('Định dạng chữ nội tuyến');
      };
    });

    const autoFitBtn = panel.querySelector('#btn-autofit-bubble');
    if (autoFitBtn) {
      autoFitBtn.onclick = () => {
        if (this.app.renderEngine.autoFitBubble(obj)) {
          this.app.commitChange('Tự co giãn bong bóng');
          this.toast('Đã căn kích thước bong bóng vừa khít chữ!');
        }
      };
    }

    const autoFitChk = panel.querySelector('#chk-autofit-bubble');
    if (autoFitChk) {
      autoFitChk.onchange = (e) => {
        obj.autoFit = e.target.checked;
        if (obj.autoFit) this.app.renderEngine.autoFitBubble(obj);
        this.app.commitChange(obj.autoFit ? 'Bật tự co giãn bong bóng' : 'Tắt tự co giãn bong bóng');
      };
    }

    panel.querySelectorAll('[data-pick-prop]').forEach(btn => {
      btn.onclick = () => {
        const targetProp = btn.dataset.pickProp;
        if (window.innerWidth <= 1100) this.closeAllDrawers();
        this.app.startEyedropperForProperty(obj, targetProp);
      };
    });

    panel.querySelectorAll('[data-img-preset]').forEach(btn => {
      btn.onclick = () => {
        obj.filterPreset = btn.dataset.imgPreset;
        this.app.commitChange('Bộ lọc màu ảnh');
      };
    });

    const resetTone = panel.querySelector('#btn-reset-tone');
    if (resetTone) {
      resetTone.onclick = () => {
        obj.filterPreset = 'none';
        obj.brightness = 100;
        obj.contrast = 100;
        obj.saturate = 100;
        this.app.commitChange('Đặt lại màu ảnh');
      };
    }

    const spawnConn = panel.querySelector('#btn-spawn-connected');
    if (spawnConn) {
      spawnConn.onclick = () => {
        const paired = this.app.projectManager.spawnConnectedBubble(obj);
        if (paired) {
          this.app.selectObjects([paired.id]);
          this.app.commitChange('Nối bong bóng đôi');
          this.toast('Đã tạo bong bóng đôi liền mạch! Kéo tự do để xếp vị trí.');
        }
      };
    }
    const disConn = panel.querySelector('#btn-disconnect-bubble');
    if (disConn) {
      disConn.onclick = () => {
        if (this.app.projectManager.disconnectBubble(obj.id)) {
          this.app.commitChange('Tách bong bóng đôi');
          this.toast('Đã tách khỏi chuỗi bong bóng đôi.');
        }
      };
    }
    const pointTail = panel.querySelector('#btn-point-tail');
    if (pointTail) {
      pointTail.onclick = () => this.app.startTailPointForBubble(obj);
    }

    const resetTail = panel.querySelector('#btn-reset-tail-curve');
    if (resetTail) {
      resetTail.onclick = () => {
        obj.tailCtrlX = null;
        obj.tailCtrlY = null;
        obj.tailCurve = 18;
        this.app.commitChange('Đặt lại đuôi cong');
      };
    }

   panel.querySelectorAll('[data-btheme]').forEach(btn => {
      btn.onclick = () => {
        const themeId = btn.dataset.btheme;
        if (this.app.bubbleManager.applyColorTheme(obj, themeId)) {
          if (obj.bubbleChainId) {
            const page = this.app.projectManager.getCurrentPage();
            (page ? page.objects : []).forEach(m => {
              if (m.type === 'bubble' && m.bubbleChainId === obj.bubbleChainId) {
                this.app.bubbleManager.applyColorTheme(m, themeId);
              }
            });
          }
          this.app.commitChange('Đổi phối màu bong bóng');
        }
      };
    });

    const invertBwBtn = panel.querySelector('#btn-invert-bubble-bw');
    if (invertBwBtn) {
      invertBwBtn.onclick = () => {
        const curFill = (obj.fill || '#ffffff').toLowerCase();
        const isCurrentlyDark = ['#14161c', '#111111', '#181b22', '#000000', '#1f1f24'].includes(curFill);
        const nextTheme = isCurrentlyDark ? 'light' : 'dark';
        this.app.bubbleManager.applyColorTheme(obj, nextTheme);
        if (obj.bubbleChainId) {
          const page = this.app.projectManager.getCurrentPage();
          (page ? page.objects : []).forEach(m => {
            if (m.type === 'bubble' && m.bubbleChainId === obj.bubbleChainId) {
              this.app.bubbleManager.applyColorTheme(m, nextTheme);
            }
          });
        }
        this.app.commitChange(isCurrentlyDark ? 'Chuyển sang tuyến Trắng' : 'Chuyển sang tuyến Đen');
      };
    }

    panel.querySelectorAll('[data-swatch-prop]').forEach(btn => {
      btn.onclick = () => {
        const prop = btn.dataset.swatchProp;
        obj[prop] = btn.dataset.color;
        if (prop === 'bgColor') obj.hasBg = true;
        this.app.commitChange('Đổi màu nền');
      };
    });

    panel.querySelectorAll('[data-order]').forEach(btn => {
      btn.onclick = () => {
        if (this.app.projectManager.reorderLayer(obj.id, btn.dataset.order)) {
          this.app.commitChange('Sắp xếp lớp');
        }
      };
    });

    const saveTplBtn = panel.querySelector('#btn-save-my-obj');
    if (saveTplBtn) saveTplBtn.onclick = () => this.app.saveObjectAsTemplate(obj);

    const editPolyBtn = panel.querySelector('#btn-edit-poly');
    if (editPolyBtn) {
      editPolyBtn.onclick = () => {
        if (!obj.points) {
          if (this.app.projectManager.isEllipsePanel(obj)) {
            const pts = [];
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * Math.PI * 2;
              pts.push([
                Number((0.5 + Math.cos(a) * 0.5).toFixed(3)),
                Number((0.5 + Math.sin(a) * 0.5).toFixed(3))
              ]);
            }
            obj.points = pts;
          } else {
            obj.points = [[0, 0], [1, 0], [1, 1], [0, 1]];
          }
        }
        this.app.renderEngine.editingPolygonId = this.app.renderEngine.editingPolygonId === obj.id ? null : obj.id;
        this.app.renderEngine.render();
        this.renderPropertiesPanel();
      };
    }

    const panelLockBg = panel.querySelector('#btn-panel-lockbg');
    if (panelLockBg) panelLockBg.onclick = () => this.app.toggleLockBackgrounds(obj.id);

    const fitCover = panel.querySelector('#btn-fit-cover');
    if (fitCover) fitCover.onclick = () => this.app.fitImageToPanel(obj, 'cover');
    const fitContain = panel.querySelector('#btn-fit-contain');
    if (fitContain) fitContain.onclick = () => this.app.fitImageToPanel(obj, 'contain');

    const flipH = panel.querySelector('#btn-flip-h');
    if (flipH) flipH.onclick = () => { obj.flipH = !obj.flipH; this.app.commitChange('Lật ngang'); };
    const flipV = panel.querySelector('#btn-flip-v');
    if (flipV) flipV.onclick = () => { obj.flipV = !obj.flipV; this.app.commitChange('Lật dọc'); };
    panel.querySelectorAll('[data-switch-expr]').forEach(btn => {
      btn.onclick = () => this.app.switchCharacterExpression(obj, btn.dataset.switchExpr);
    });

    const editExprGrp = panel.querySelector('#btn-edit-expr-group');
    if (editExprGrp) {
      editExprGrp.onclick = () => {
        const curAsset = this.app.assetManager.getById(obj.assetId);
        if (curAsset) this.openExpressionGroupModal(curAsset);
      };
    }

    const repImg = panel.querySelector('#btn-replace-img');
    if (repImg) repImg.onclick = () => {
      this.app.replaceTargetObjId = obj.id;
      document.getElementById('file-replace-image').click();
    };
  }

  /**
   * Kéo-thả sắp xếp lớp bằng cảm ứng (Pointer/Touch) qua tay cầm .layer-drag-handle.
   * Hỗ trợ đổi vị trí trong khung, chuyển sang khung khác và tự cuộn khi kéo sát mép.
   */
  _bindTouchLayerDrag(row, obj, container, clearDropIndicators) {
    const handle = row.querySelector('.layer-drag-handle');
    if (!handle) return;

    let ghost = null;
    let dropTarget = null; // { type: 'layer', id, isTopHalf } | { type: 'panel', panelId }
    let scrollRaf = null;
    let lastClientY = 0;

    const stopAutoScroll = () => {
      if (scrollRaf) {
        cancelAnimationFrame(scrollRaf);
        scrollRaf = null;
      }
    };

    const tickAutoScroll = () => {
      if (!ghost) {
        stopAutoScroll();
        return;
      }
      const rect = container.getBoundingClientRect();
      const edge = 46;
      if (lastClientY < rect.top + edge) {
        container.scrollTop -= 7;
      } else if (lastClientY > rect.bottom - edge) {
        container.scrollTop += 7;
      }
      scrollRaf = requestAnimationFrame(tickAutoScroll);
    };

    const cleanup = () => {
      stopAutoScroll();
      row.classList.remove('dragging');
      clearDropIndicators();
      if (ghost) {
        ghost.remove();
        ghost = null;
      }
      dropTarget = null;
      this._dragLayerId = null;
    };

    handle.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      e.stopPropagation();

      const t = e.touches[0];
      lastClientY = t.clientY;
      this._dragLayerId = obj.id;
      row.classList.add('dragging');

      if (navigator.vibrate) {
        try { navigator.vibrate(12); } catch (_) {}
      }

      const rect = row.getBoundingClientRect();
      ghost = row.cloneNode(true);
      ghost.classList.remove('dragging');
      ghost.classList.add('layer-touch-ghost');
      ghost.style.width = rect.width + 'px';
      ghost.style.left = rect.left + 'px';
      ghost.style.top = (t.clientY - rect.height / 2) + 'px';
      document.body.appendChild(ghost);

      stopAutoScroll();
      scrollRaf = requestAnimationFrame(tickAutoScroll);
    }, { passive: false });

    handle.addEventListener('touchmove', (e) => {
      if (!ghost || !e.touches.length) return;
      e.preventDefault();
      e.stopPropagation();

      const t = e.touches[0];
      lastClientY = t.clientY;
      ghost.style.top = (t.clientY - ghost.offsetHeight / 2) + 'px';

      clearDropIndicators();
      dropTarget = null;

      const elUnder = document.elementFromPoint(t.clientX, t.clientY);
      if (!elUnder) return;

      const targetRow = elUnder.closest('.layer-item[data-layer-id]');
      if (targetRow && targetRow.dataset.layerId !== obj.id) {
        const trRect = targetRow.getBoundingClientRect();
        const isTopHalf = (t.clientY - trRect.top) < trRect.height / 2;
        targetRow.classList.add(isTopHalf ? 'drag-over-top' : 'drag-over-bottom');
        dropTarget = { type: 'layer', id: targetRow.dataset.layerId, isTopHalf };
        return;
      }

      const targetPanelGroup = elUnder.closest('.layer-panel-group[data-panel-id]');
      if (targetPanelGroup) {
        targetPanelGroup.classList.add('drag-over-panel');
        dropTarget = { type: 'panel', panelId: targetPanelGroup.dataset.panelId };
      }
    }, { passive: false });

    const finishDrag = (e) => {
      if (!ghost) return;
      e.preventDefault();
      e.stopPropagation();

      const target = dropTarget;
      cleanup();

      if (!target) return;

      if (target.type === 'layer') {
        if (this.app.projectManager.moveLayerRelative(obj.id, target.id, target.isTopHalf)) {
          const moved = this.app.projectManager.getObjectById(obj.id);
          if (moved && moved.panelId) this.app.setActivePanel(moved.panelId, false);
          this.app.commitChange('Đổi vị trí lớp');
        }
      } else if (target.type === 'panel') {
        if (this.app.projectManager.moveLayerToPanel(obj.id, target.panelId)) {
          this.app.setActivePanel(target.panelId, false);
          this.app.commitChange('Chuyển lớp sang khung khác');
        }
      }
    };

    handle.addEventListener('touchend', finishDrag, { passive: false });
    handle.addEventListener('touchcancel', () => cleanup());
  }

  // ============================================================================
  // QUẢN LÝ LỚP: NÚT LÊN/XUỐNG & KÉO-THẢ SẮP XẾP LỚP / CHUYỂN KHUNG
  // ============================================================================
  renderLayersPanel() {
    const container = document.getElementById('layers-panel');
    const page = this.app.projectManager.getCurrentPage();
    if (!page) return;
    container.innerHTML = '';

    const bgLocked = this.app.projectManager.areBackgroundsLocked(this.app.activePanelId);
    const topAct = document.createElement('div');
    topAct.className = 'btn-row';
    topAct.style.marginBottom = '10px';
    topAct.innerHTML = `<button class="mini-btn ${bgLocked ? 'active' : ''}" id="layers-lock-bg"><span class="ms">${bgLocked ? 'lock' : 'wallpaper'}</span><span>${bgLocked ? 'Mở khóa Ảnh nền' : 'Khóa nhanh Ảnh nền'}</span></button>`;
    topAct.querySelector('#layers-lock-bg').onclick = () => this.app.toggleLockBackgrounds();
    container.appendChild(topAct);

    const icons = { panel: 'crop_square', image: 'image', bubble: 'chat_bubble', text: 'title', sfx: 'campaign', gfx: 'auto_awesome' };
    const roleLabels = {
      background: 'Nền',
      'bg-effect': 'Tone nền',
      character: 'Nhân vật',
      object: 'Đạo cụ',
      bubble: 'Thoại',
      text: 'Văn bản',
      effect: 'Hiệu ứng'
    };

    const clearDropIndicators = () => {
      container.querySelectorAll('.drag-over-top, .drag-over-bottom, .drag-over-panel').forEach(el => {
        el.classList.remove('drag-over-top', 'drag-over-bottom', 'drag-over-panel');
      });
    };

    const makeChildRow = (obj, visIdx, totalCount) => {
      const row = document.createElement('div');
      row.className = `layer-item ${this.app.selectedIds.includes(obj.id) ? 'selected' : ''}`;
      row.draggable = true;
      row.dataset.layerId = obj.id;

      const isPop = obj.overflowMode && obj.overflowMode !== 'clipped';
      const roleClass = obj.layerRole === 'bg-effect' ? 'tone' : '';

      row.innerHTML = `
        <span class="layer-drag-handle" title="Kéo để đổi vị trí lớp hoặc chuyển khung"><span class="ms">drag_indicator</span></span>
        <span class="layer-icon"><span class="ms">${icons[obj.type] || 'shapes'}</span></span>
        <span class="layer-name" title="${this.esc(obj.name)}">${obj.bubbleChainId ? '[Đôi] ' : (obj.groupId ? '[Nhóm] ' : '')}${this.esc(obj.name || obj.type)}</span>
        ${isPop ? `<span class="layer-role-tag pop" title="Tràn viền khung">Tràn</span>` : ''}
        <span class="layer-role-tag ${roleClass}">${roleLabels[obj.layerRole] || obj.type}</span>
        <span class="layer-actions-group">
          <button class="layer-act" data-act="up" ${visIdx === 0 ? 'disabled' : ''} title="Đưa lớp lên trên">
            <span class="ms">arrow_upward</span>
          </button>
          <button class="layer-act" data-act="down" ${visIdx === totalCount - 1 ? 'disabled' : ''} title="Đưa lớp xuống dưới">
            <span class="ms">arrow_downward</span>
          </button>
          <button class="layer-act ${obj.visible === false ? 'active' : ''}" data-act="vis" title="Ẩn/Hiện (H)">
            <span class="ms">${obj.visible === false ? 'visibility_off' : 'visibility'}</span>
          </button>
          <button class="layer-act ${obj.locked ? 'active' : ''}" data-act="lock" title="Khóa/Mở (L)">
            <span class="ms">${obj.locked ? 'lock' : 'lock_open'}</span>
          </button>
          <button class="layer-act" data-act="del" title="Xóa">
            <span class="ms">delete</span>
          </button>
        </span>`;

      row.ondragstart = (e) => {
        this._dragLayerId = obj.id;
        row.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/comic-layer-id', obj.id);
      };
      row.ondragend = () => {
        this._dragLayerId = null;
        row.classList.remove('dragging');
        clearDropIndicators();
      };
      row.ondragover = (e) => {
        if (!this._dragLayerId || this._dragLayerId === obj.id) return;
        e.preventDefault();
        e.stopPropagation();
        clearDropIndicators();
        const rect = row.getBoundingClientRect();
        const isTopHalf = (e.clientY - rect.top) < rect.height / 2;
        row.classList.add(isTopHalf ? 'drag-over-top' : 'drag-over-bottom');
      };
      row.ondrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const dragId = this._dragLayerId || e.dataTransfer.getData('text/comic-layer-id');
        clearDropIndicators();
        if (!dragId || dragId === obj.id) return;
        const rect = row.getBoundingClientRect();
        const isTopHalf = (e.clientY - rect.top) < rect.height / 2;
        // Trong UI, phía trên = z-index cao hơn (insertAfter = true)
        if (this.app.projectManager.moveLayerRelative(dragId, obj.id, isTopHalf)) {
          const moved = this.app.projectManager.getObjectById(dragId);
          if (moved && moved.panelId) this.app.setActivePanel(moved.panelId, false);
          this.app.commitChange('Đổi vị trí lớp');
        }
      };

      row.onclick = (e) => {
        const actBtn = e.target.closest('[data-act]');
        if (actBtn) {
          const act = actBtn.dataset.act;
          if (act === 'up') {
            if (this.app.projectManager.reorderLayer(obj.id, 'forward')) {
              this.app.commitChange('Đưa lớp lên trên');
            }
          } else if (act === 'down') {
            if (this.app.projectManager.reorderLayer(obj.id, 'backward')) {
              this.app.commitChange('Đưa lớp xuống dưới');
            }
          } else if (act === 'vis') {
            obj.visible = obj.visible === false;
            this.app.commitChange('Ẩn/Hiện lớp');
          } else if (act === 'lock') {
            obj.locked = !obj.locked;
            this.app.commitChange('Khóa/Mở lớp');
          } else if (act === 'del') {
            this.app.projectManager.deleteObjects([obj.id]);
            this.app.selectObjects([]);
            this.app.commitChange('Xóa lớp');
          }
          return;
        }
        if (obj.panelId) this.app.setActivePanel(obj.panelId, false);
        this.app.selectObjects([obj.id]);
      };

      this._bindTouchLayerDrag(row, obj, container, clearDropIndicators);
      return row;
    };

    const panels = this.app.projectManager.getPanels(page);
    panels.forEach((panel, pIdx) => {
      const group = document.createElement('div');
      group.className = `layer-panel-group ${this.app.activePanelId === panel.id ? 'active-panel' : ''}`;
      group.dataset.panelId = panel.id;

      const shapeIcon = this.app.projectManager.isEllipsePanel(panel) ? 'circle' : 'crop_square';
      const header = document.createElement('div');
      header.className = `layer-panel-header ${this.app.selectedIds.includes(panel.id) ? 'selected' : ''}`;
      header.innerHTML = `
        <span class="ms" style="font-size:16px">${shapeIcon}</span>
        <span class="layer-name">${this.esc(panel.name)}</span>
        ${this.app.activePanelId === panel.id ? '<span class="layer-role-tag pop">Đang chọn</span>' : ''}
        <span class="layer-actions-group">
          <button class="layer-act" data-act="front" ${pIdx === panels.length - 1 ? 'disabled' : ''} title="Đưa khung nổi lên trên khung khác">
            <span class="ms">flip_to_front</span>
          </button>
          <button class="layer-act" data-act="back" ${pIdx === 0 ? 'disabled' : ''} title="Đưa khung chìm xuống dưới khung khác">
            <span class="ms">flip_to_back</span>
          </button>
          <button class="layer-act ${panel.visible === false ? 'active' : ''}" data-act="vis" title="Ẩn/Hiện khung">
            <span class="ms">${panel.visible === false ? 'visibility_off' : 'visibility'}</span>
          </button>
          <button class="layer-act ${panel.locked ? 'active' : ''}" data-act="lock" title="Khóa khung">
            <span class="ms">${panel.locked ? 'lock' : 'lock_open'}</span>
          </button>
          <button class="layer-act" data-act="del" title="Xóa khung">
            <span class="ms">delete</span>
          </button>
        </span>`;

      header.onclick = (e) => {
        const actBtn = e.target.closest('[data-act]');
        if (actBtn) {
          const act = actBtn.dataset.act;
          if (act === 'front') {
            if (this.app.projectManager.reorderLayer(panel.id, 'forward')) {
              this.app.commitChange('Đưa khung lên lớp trên');
            }
          } else if (act === 'back') {
            if (this.app.projectManager.reorderLayer(panel.id, 'backward')) {
              this.app.commitChange('Đưa khung xuống lớp dưới');
            }
          } else if (act === 'vis') {
            panel.visible = panel.visible === false;
            this.app.commitChange('Ẩn/Hiện khung');
          } else if (act === 'lock') {
            panel.locked = !panel.locked;
            this.app.commitChange('Khóa/Mở khung');
          } else if (act === 'del') {
            this.app.projectManager.deleteObjects([panel.id]);
            this.app.selectObjects([]);
            this.app.commitChange('Xóa khung');
          }
          return;
        }
        this.app.setActivePanel(panel.id, false);
        this.app.selectObjects([panel.id]);
      };

      // Cho phép kéo lớp con từ khung khác thả trực tiếp vào khung này
      group.ondragover = (e) => {
        if (!this._dragLayerId) return;
        e.preventDefault();
        clearDropIndicators();
        group.classList.add('drag-over-panel');
      };
      group.ondrop = (e) => {
        e.preventDefault();
        const dragId = this._dragLayerId || e.dataTransfer.getData('text/comic-layer-id');
        clearDropIndicators();
        if (!dragId) return;
        if (this.app.projectManager.moveLayerToPanel(dragId, panel.id)) {
          this.app.setActivePanel(panel.id, false);
          this.app.commitChange(`Chuyển lớp vào ${panel.name}`);
        }
      };

      group.appendChild(header);

      const childrenWrap = document.createElement('div');
      childrenWrap.className = 'layer-panel-children';
      const children = this.app.projectManager.getPanelChildren(panel.id, page);
      if (!children.length) {
        childrenWrap.innerHTML = `<div style="font-size:11px;color:var(--text-2);padding:4px 4px 6px;">(Khung trống — kéo lớp vào đây)</div>`;
      } else {
        const reversed = [...children].reverse();
        reversed.forEach((c, idx) => childrenWrap.appendChild(makeChildRow(c, idx, reversed.length)));
      }
      group.appendChild(childrenWrap);
      container.appendChild(group);
    });

    const freeObjs = this.app.projectManager.getFreeObjects(page);
    const freeWrap = document.createElement('div');
    freeWrap.className = 'layer-panel-group';
    freeWrap.innerHTML = `<div class="layer-panel-header" style="cursor:default;"><span class="ms" style="font-size:16px">layers</span><span class="layer-name">Ngoài khung (${freeObjs.length})</span></div>`;
    const freeBody = document.createElement('div');
    freeBody.className = 'layer-panel-children';
    if (!freeObjs.length) {
      freeBody.innerHTML = `<div style="font-size:11px;color:var(--text-2);padding:4px 4px 6px;">(Kéo lớp vào đây để tách khỏi khung)</div>`;
    } else {
      const reversedFree = [...freeObjs].reverse();
      reversedFree.forEach((o, idx) => freeBody.appendChild(makeChildRow(o, idx, reversedFree.length)));
    }
    freeWrap.ondragover = (e) => {
      if (!this._dragLayerId) return;
      e.preventDefault();
      clearDropIndicators();
      freeWrap.classList.add('drag-over-panel');
    };
    freeWrap.ondrop = (e) => {
      e.preventDefault();
      const dragId = this._dragLayerId || e.dataTransfer.getData('text/comic-layer-id');
      clearDropIndicators();
      if (!dragId) return;
      if (this.app.projectManager.moveLayerToPanel(dragId, null)) {
        this.app.commitChange('Tách lớp ra ngoài khung');
      }
    };
    freeWrap.appendChild(freeBody);
    container.appendChild(freeWrap);
  }

  // ============================================================================
  // BẢNG KỊCH BẢN (SCRIPT DOCK)
  // ============================================================================
  _parseScriptLines(rawText) {
    return String(rawText || '')
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean)
      .map((line, idx) => {
        let speaker = '';
        let text = line;
        let suggestedStyle = 'oval';
        let isNarration = false;

        if (/^\[(.+?)\]\s*(.*)$/.test(line)) {
          const m = line.match(/^\[(.+?)\]\s*(.*)$/);
          speaker = m[1].trim();
          text = m[2].trim() || m[1].trim();
          isNarration = true;
        } else if (/^([^:]{1,28}):\s*(.+)$/.test(line)) {
          const m = line.match(/^([^:]{1,28}):\s*(.+)$/);
          speaker = m[1].trim();
          text = m[2].trim();
          if (/dẫn chuyện|narrator|chú thích|cảnh/i.test(speaker)) isNarration = true;
        }

        if (/^\(.*\)$/.test(text) || /suy nghĩ/i.test(speaker)) {
          suggestedStyle = 'thought-cloud';
          text = text.replace(/^\(|\)$/g, '').trim();
        } else if (/!{2,}/.test(text) || (text.length > 3 && text === text.toUpperCase() && /[A-ZÀ-Ỹ]/.test(text))) {
          suggestedStyle = 'shout';
        } else if (/\.\.\./.test(text) && /thì thầm|suỵt/i.test(line)) {
          suggestedStyle = 'whisper';
        }

        return { idx, raw: line, speaker, text, suggestedStyle, isNarration };
      });
  }

  renderScriptPanel() {
    const container = document.getElementById('script-panel');
    const proj = this.app.projectManager.project;
    if (!container || !proj) return;

    const currentVal = proj.scriptText || '';
    const existingTa = container.querySelector('#script-textarea');

    if (!existingTa) {
      container.innerHTML = `
        <div class="prop-section">
          <div class="prop-title">Bảng Kịch Bản (Script Dock)</div>
          <p style="font-size:11px;color:var(--text-2);margin-bottom:8px;line-height:1.45;">
            Dán kịch bản thoại (mỗi dòng 1 câu, dạng <code>Nhân vật: Lời thoại</code> hoặc <code>[Dẫn chuyện] ...</code>), sau đó bấm <b>+ Bong bóng</b> để chèn nhanh vào khung đang chọn.
          </p>
          <textarea id="script-textarea" class="script-editor-area" placeholder="Ví dụ:&#10;[Dẫn chuyện] Sáng sớm tại phố cổ...&#10;Minh: Cậu đã sẵn sàng chưa?!&#10;Lan (suy nghĩ): Mình hơi lo một chút...">${this.esc(currentVal)}</textarea>
          <div class="btn-row">
            <button class="mini-btn" id="btn-script-sample"><span class="ms">auto_fix_high</span><span>Kịch bản mẫu</span></button>
            <button class="mini-btn danger" id="btn-script-clear"><span class="ms">delete_sweep</span><span>Xóa hết</span></button>
          </div>
        </div>
        <div class="prop-section">
          <div class="prop-title" id="script-lines-count">Các câu thoại</div>
          <div id="script-lines-list" class="script-lines-list"></div>
        </div>`;

      const ta = container.querySelector('#script-textarea');
      ta.oninput = (e) => {
        proj.scriptText = e.target.value;
        this._renderScriptLineCards(container, proj.scriptText);
        this.app._scheduleAutosave();
      };
      container.querySelector('#btn-script-sample').onclick = () => {
        proj.scriptText =
          '[Dẫn chuyện] Ba năm sau ngày định mệnh đó...\n' +
          'Nam: DỪNG LẠI NGAY!! Đừng đi một mình!\n' +
          'Linh (suy nghĩ): Mình không thể kéo cậu ấy vào rắc rối này.\n' +
          'Linh: Xin lỗi... đây là chuyện riêng của tôi.';
        ta.value = proj.scriptText;
        this._usedScriptLines.clear();
        this._renderScriptLineCards(container, proj.scriptText);
        this.app._scheduleAutosave();
      };
      container.querySelector('#btn-script-clear').onclick = () => {
        proj.scriptText = '';
        ta.value = '';
        this._usedScriptLines.clear();
        this._renderScriptLineCards(container, '');
        this.app._scheduleAutosave();
      };
    } else if (document.activeElement !== existingTa && existingTa.value !== currentVal) {
      existingTa.value = currentVal;
    }

    this._renderScriptLineCards(container, currentVal);
  }

  _renderScriptLineCards(container, rawText) {
    const listEl = container.querySelector('#script-lines-list');
    const countEl = container.querySelector('#script-lines-count');
    if (!listEl) return;

    const lines = this._parseScriptLines(rawText);
    if (countEl) countEl.textContent = `Danh sách câu thoại (${lines.length})`;
    listEl.innerHTML = '';

    if (!lines.length) {
      listEl.innerHTML = `<p style="font-size:11.5px;color:var(--text-2);line-height:1.5;">Chưa có dòng thoại nào. Hãy dán kịch bản vào ô phía trên.</p>`;
      return;
    }

    lines.forEach(item => {
      const used = this._usedScriptLines.has(item.raw);
      const card = document.createElement('div');
      card.className = `script-line-card ${used ? 'used' : ''}`;
      card.innerHTML = `
        <div class="script-line-head">
          <span class="script-speaker">${this.esc(item.speaker || (item.isNarration ? 'Dẫn chuyện' : `Câu #${item.idx + 1}`))}</span>
          ${used ? '<span class="layer-role-tag pop">Đã chèn ✓</span>' : ''}
        </div>
        <div class="script-line-text">${this.esc(item.text)}</div>
        <div class="script-line-actions">
          <button class="mini-btn primary" data-act="bubble"><span class="ms">chat_bubble</span><span>+ Bong bóng</span></button>
          <button class="mini-btn" data-act="text"><span class="ms">title</span><span>+ Khung chữ</span></button>
        </div>`;

      card.querySelector('[data-act="bubble"]').onclick = () => {
        this._usedScriptLines.add(item.raw);
        this.app.addBubbleWithText(item.text, item.suggestedStyle);
        if (window.innerWidth <= 768) this.closeAllDrawers();
        this._renderScriptLineCards(container, rawText);
      };
      card.querySelector('[data-act="text"]').onclick = () => {
        this._usedScriptLines.add(item.raw);
        this.app.addTextWithContent(item.text, item.isNarration ? 'box-light' : 'plain');
        if (window.innerWidth <= 768) this.closeAllDrawers();
        this._renderScriptLineCards(container, rawText);
      };
      listEl.appendChild(card);
    });
  }

  renderStoryboard() {
    const strip = document.getElementById('storyboard-strip');
    const pages = this.app.projectManager.project.pages;
    strip.innerHTML = '';

    pages.forEach((p, idx) => {
      const card = document.createElement('div');
      card.className = `page-thumb-card ${idx === this.app.projectManager.currentPageIndex ? 'active' : ''}`;
      card.draggable = true;
      const thumbSvg = this.app.renderEngine.buildPageSvgString(p, { showSelection: false, transparentBg: false, quality: 'thumb', idPrefix: `sb_${idx}_` });
      card.innerHTML = `<div class="page-thumb-preview">${thumbSvg}</div><div class="page-thumb-label">${idx + 1}. ${this.esc(p.name)}</div>`;

      card.onclick = () => {
        if (this.app.projectManager.currentPageIndex === idx) return;
        this.app.projectManager.currentPageIndex = idx;
        this.app.syncActivePanelForCurrentPage();
        this.app.selectedIds = [];
        this.app.renderEngine.render();
        Array.from(strip.children).forEach((el, i) => el.classList.toggle('active', i === idx));
        this.renderHeaderState();
        this.renderRightSidebar();
      };
      card.ondblclick = () => {
        const nn = prompt('Đổi tên trang:', p.name);
        if (nn) { p.name = nn; this.app.commitChange('Đổi tên trang'); }
      };
      card.ondragstart = (e) => e.dataTransfer.setData('text/plain', String(idx));
      card.ondragover = (e) => { e.preventDefault(); card.classList.add('drag-over'); };
      card.ondragleave = () => card.classList.remove('drag-over');
      card.ondrop = (e) => {
        e.preventDefault();
        card.classList.remove('drag-over');
        const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (!Number.isNaN(from) && from !== idx) {
          this.app.projectManager.reorderPage(from, idx);
          this.app.syncActivePanelForCurrentPage();
          this.app.commitChange('Sắp xếp trang', { fullStoryboard: true });
        }
      };
      strip.appendChild(card);
    });
  }
}
