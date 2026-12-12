/**
 * ComicCreatorApp – Bộ điều phối trung tâm (Dark Mode, 100% Tiếng Việt, định dạng .lcp - Lathedo Comic Project).
 * Tích hợp đầy đủ: Dao cắt khung (cả hình tròn/elip/oval), Rãnh khung đồng loạt, Bộ lọc màu ảnh,
 * Khóa nền & Hút màu, Bong bóng đôi & Đuôi Bézier 2 điểm, Screentone phân lớp dưới nhân vật,
 * Đổi vị trí lớp (nút lên/xuống + kéo-thả), Đọc thử Webtoon/Lật trang, Bảng Kịch bản & Dọn tài nguyên.
 */
class ComicCreatorApp {
  constructor() {
    this.storage = new StorageManager();
    this.history = new HistoryManager(60);
    this.templateManager = new TemplateManager(this.storage);
    this.bubbleManager = new BubbleManager();
    this.textEffectManager = new TextEffectManager();
    this.graphicEffectManager = new GraphicEffectManager();
    this.projectManager = new ProjectManager(this.templateManager);
    this.assetManager = new AssetManager(this.storage);
    this.renderEngine = new RenderEngine(this);
    this.exportManager = new ExportManager(this);
    this.uiManager = new UIManager(this);
    this.mobileUX = typeof MobileUXManager !== 'undefined' ? new MobileUXManager(this) : null;

    this.activePanelId = null;
    this.selectedIds = [];
    this.panelFocusMode = false;
    this.deferredInstallPrompt = null;
    this.bubbleColorScheme = 'light';
    this.spacePressed = false;
    this.hasUnsavedChanges = false;
    this.importCategory = 'characters';
    this.replaceTargetObjId = null;
    this.autosaveTimer = null;
    this._readerState = null;
    this._lastLcpUrl = null;
  }

  async init() {
    await this.storage.init();
    await this.assetManager.loadAll();
    await this.templateManager.loadCustomTemplates();

    const saved = await this.storage.loadActiveProject();
    if (saved && saved.pages && saved.pages.length) {
      this.projectManager.project = saved;
      this.projectManager.currentPageIndex = 0;
    } else {
      this.projectManager.createNewProject('TruyenTranh', 'A4');
    }

    this.syncActivePanelForCurrentPage();
    this.history.clear();
    this.history.push(this.projectManager.project, 'Khởi tạo');

    this._bindToolbar();
    this._bindShortcuts();
    this._initPwa();
    this._syncFaviconFromBrandLogo();
    this.renderEngine.render();
    this.renderEngine.fitCanvas();
    this.uiManager.renderAll();
    if (this.mobileUX) this.mobileUX.init();

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1100) this.uiManager.closeAllDrawers();
    });

    window.addEventListener('beforeunload', (e) => {
      if (this.hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  _syncFaviconFromBrandLogo() {
    const badge = document.querySelector('.brand-badge');
    const iconEl = badge ? badge.querySelector('.ms') : null;
    if (!badge || !iconEl) return;

    const renderFavicon = () => {
      const badgeStyle = getComputedStyle(badge);
      const iconStyle = getComputedStyle(iconEl);
      const glyph = (iconEl.textContent || 'auto_stories').trim();

      const size = 64;
      const radius = 20;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Vẽ nền bo góc đúng theo .brand-badge
      ctx.fillStyle = badgeStyle.backgroundColor || '#f5c518';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(0, 0, size, size, radius);
      } else {
        ctx.moveTo(radius, 0);
        ctx.arcTo(size, 0, size, size, radius);
        ctx.arcTo(size, size, 0, size, radius);
        ctx.arcTo(0, size, 0, 0, radius);
        ctx.arcTo(0, 0, size, 0, radius);
      }
      ctx.closePath();
      ctx.fill();

      // Vẽ biểu tượng Material Symbols lấy từ thanh tiêu đề
      ctx.fillStyle = iconStyle.color || '#12141a';
      ctx.font = `500 38px ${iconStyle.fontFamily || '"Material Symbols Rounded"'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, size / 2, size / 2 + 1);

      let link = document.querySelector('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/png';
        document.head.appendChild(link);
      }
      link.href = canvas.toDataURL('image/png');

      canvas.width = 0;
      canvas.height = 0;
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(renderFavicon).catch(renderFavicon);
    } else {
      renderFavicon();
    }
  }

  // ============================================================================
  // PWA: SERVICE WORKER, CÀI ĐẶT APP & MỞ TRỰC TIẾP TỆP .LCP
  // ============================================================================
  _initPwa() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
    });

    if ('launchQueue' in window && typeof window.launchQueue.setConsumer === 'function') {
      window.launchQueue.setConsumer(async (launchParams) => {
        if (!launchParams.files || !launchParams.files.length) return;
        try {
          const handle = launchParams.files[0];
          const file = await handle.getFile();
          const proj = await this.exportManager.importLcp(file);
          this.projectManager.project = proj;
          this.projectManager.currentPageIndex = 0;
          this.syncActivePanelForCurrentPage();
          this.selectObjects([]);
          this.history.clear();
          this.commitChange('Mở tệp .lcp', { fullStoryboard: true, refreshLibrary: true });
          this.renderEngine.fitCanvas();
          this.uiManager.toast(`Đã mở dự án "${proj.name}" (.lcp)`);
        } catch (err) {
          this.uiManager.toast('Không thể mở tệp .lcp: ' + (err.message || err));
        }
      });
    }
  }

  async installPwa() {
    if (!this.deferredInstallPrompt) {
      this.uiManager.toast('Mở menu trình duyệt và chọn "Thêm vào màn hình chính" để cài app.');
      return;
    }
    this.deferredInstallPrompt.prompt();
    const res = await this.deferredInstallPrompt.userChoice;
    this.deferredInstallPrompt = null;
    if (res && res.outcome === 'accepted') {
      this.uiManager.toast('Đang cài đặt Lathedo Comic Creator ra màn hình chính...');
    }
  }

  // ============================================================================
  // CHẾ ĐỘ TẬP TRUNG TỪNG KHUNG (1-PANEL FOCUS MODE) & CHẠM CHỈ ĐUÔI BONG BÓNG
  // ============================================================================
  togglePanelFocusMode(forceVal = null) {
    const panels = this.projectManager.getPanels();
    const next = forceVal !== null ? forceVal : !this.panelFocusMode;

    if (next && !panels.length) {
      this.uiManager.toast('Trang hiện tại chưa có khung nào để phóng to.');
      return;
    }

    this.panelFocusMode = next;
    if (this.panelFocusMode) {
      if (!this.activePanelId || !panels.some((p) => p.id === this.activePanelId)) {
        this.activePanelId = panels[0].id;
      }
      const ap = this.getActivePanel();
      if (ap) this.renderEngine.focusPanel(ap);
      this.uiManager.toast(`Tập trung vào ${ap ? ap.name : 'khung'}`);
    } else {
      this.renderEngine.fitCanvas();
    }
    this._syncPanelFocusUI();
  }

  stepPanelFocus(delta) {
    const panels = this.projectManager.getPanels();
    if (!panels.length) return;
    const idx = panels.findIndex((p) => p.id === this.activePanelId);
    const nextIdx = idx === -1 ? 0 : (idx + delta + panels.length) % panels.length;
    const nextPanel = panels[nextIdx];
    this.setActivePanel(nextPanel.id, true);
    this.selectObjects([]);
    this.renderEngine.focusPanel(nextPanel);
    this._syncPanelFocusUI();
  }

  _syncPanelFocusUI() {
    const bar = document.getElementById('panel-focus-bar');
    const lbl = document.getElementById('focus-panel-label');
    const btn = document.getElementById('btn-panel-focus');
    const panels = this.projectManager.getPanels();

    if (btn) btn.classList.toggle('active', this.panelFocusMode);
    if (!bar) return;

    if (!this.panelFocusMode || !panels.length) {
      bar.classList.add('hidden');
      return;
    }
    const idx = Math.max(0, panels.findIndex((p) => p.id === this.activePanelId));
    const cur = panels[idx] || panels[0];
    if (lbl) lbl.textContent = `${cur.name} (${idx + 1}/${panels.length})`;
    bar.classList.remove('hidden');
  }

  startTailPointForBubble(obj) {
    if (!obj || obj.type !== 'bubble' || obj.locked) return;
    if (window.innerWidth <= 1100) this.uiManager.closeAllDrawers();
    this.renderEngine.startTailPointMode(obj);
    this.uiManager.toast('Chạm vào miệng nhân vật để hướng đuôi bong bóng tới đó');
  }

  // ============================================================================
  // INTERACTION MODES: PAN, KNIFE, LOCK BACKGROUNDS, EYEDROPPER
  // ============================================================================
  togglePanMode(forceVal = null) {
    const next = forceVal !== null ? forceVal : !this.renderEngine.panMode;
    this.renderEngine.setPanMode(next);
    this.uiManager._syncMobileNavActive();
    this.uiManager.toast(next ? 'Đã bật chế độ Kéo trang' : 'Đã tắt chế độ Kéo trang');
  }

  toggleKnifeMode(forceVal = null) {
    const next = forceVal !== null ? forceVal : !this.renderEngine.knifeMode;
    this.renderEngine.setKnifeMode(next);
    this.uiManager._syncMobileNavActive();
    this.uiManager.toast(next ? 'Đã bật Dao cắt khung: kéo 1 đường qua khung để chia đôi' : 'Đã tắt Dao cắt khung');
  }

  toggleLockBackgrounds(panelId = undefined) {
    const targetPanelId = panelId !== undefined ? panelId : this.activePanelId;
    const res = this.projectManager.toggleLockBackgrounds(targetPanelId);
    if (!res.count) {
      this.uiManager.toast('Chưa có lớp Ảnh nền nào trong khung để khóa.');
      return;
    }
    this.commitChange(res.locked ? 'Khóa ảnh nền' : 'Mở khóa ảnh nền');
    this.uiManager.toast(res.locked ? `Đã khóa ${res.count} lớp ảnh nền.` : `Đã mở khóa ${res.count} lớp ảnh nền.`);
  }

  toggleEyedropper() {
    if (this.renderEngine.eyedropperMode) {
      this.renderEngine.stopEyedropper();
      this.uiManager._syncMobileNavActive();
      this.uiManager.toast('Đã tắt Bút hút màu');
    } else {
      this.renderEngine.startEyedropper(null);
      this.uiManager._syncMobileNavActive();
      this.uiManager.toast('Chạm vào bất kỳ vị trí nào trên trang để hút màu');
    }
  }

  startEyedropperForProperty(obj, prop) {
    this.renderEngine.startEyedropper((hex) => {
      obj[prop] = hex;
      if (prop === 'bgColor') obj.hasBg = true;
      this.commitChange('Hút màu cho đối tượng');
    });
    this.uiManager._syncMobileNavActive();
    this.uiManager.toast('Chạm vào ảnh/trang để lấy màu áp dụng trực tiếp');
  }

  handleSampledColor(hex, customCallback = null) {
    this.uiManager.addSampledColor(hex);
    this.uiManager._syncMobileNavActive();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(hex).catch(() => {});
    }
    if (typeof customCallback === 'function') {
      customCallback(hex);
      this.uiManager.toast(`Đã áp dụng màu ${hex.toUpperCase()}`);
      return;
    }
    if (this.selectedIds.length === 1) {
      const obj = this.projectManager.getObjectById(this.selectedIds[0]);
      if (obj && !obj.locked) {
        if (obj.type === 'bubble' || obj.type === 'panel') obj.fill = hex;
        else if (obj.type === 'text') obj.textColor = hex;
        else if (obj.type === 'sfx' || obj.type === 'gfx') obj.color = hex;
        else if (obj.type === 'image') {
          obj.outlineColor = hex;
          if (!obj.outlineWidth) obj.outlineWidth = 2;
        }
        this.commitChange('Tô màu từ Bút hút màu');
        this.uiManager.toast(`Đã hút & tô màu ${hex.toUpperCase()}`);
        return;
      }
    }
    this.uiManager.renderRightSidebar();
    this.uiManager.toast(`Đã lưu màu ${hex.toUpperCase()} vào bảng màu nhanh!`);
  }

  syncActivePanelForCurrentPage() {
    const panels = this.projectManager.getPanels();
    if (!panels.length) {
      this.activePanelId = null;
    } else if (!panels.some(p => p.id === this.activePanelId)) {
      this.activePanelId = panels[0].id;
    }
  }

  setActivePanel(panelId, rerender = true) {
    this.activePanelId = panelId || null;
    if (rerender) {
      this.renderEngine.renderOverlayOnly();
      this.uiManager.renderHeaderState();
      this.uiManager.renderRightSidebar();
    }
  }

  cycleActivePanel() {
    const panels = this.projectManager.getPanels();
    if (!panels.length) return;
    const idx = panels.findIndex(p => p.id === this.activePanelId);
    const next = panels[(idx + 1) % panels.length];
    this.setActivePanel(next.id, false);
    this.selectObjects([next.id]);
    this.uiManager.toast(`Đang thiết kế: ${next.name}`);
  }

  getActivePanel() {
    if (!this.activePanelId) return null;
    const obj = this.projectManager.getObjectById(this.activePanelId);
    return obj && obj.type === 'panel' ? obj : null;
  }

  _scheduleAutosave() {
    this.hasUnsavedChanges = true;
    const status = document.getElementById('save-status');
    if (status) {
      status.textContent = 'Đang lưu...';
      status.classList.add('unsaved');
    }
    clearTimeout(this.autosaveTimer);
    this.autosaveTimer = setTimeout(async () => {
      try {
        await this.storage.saveActiveProject(this.projectManager.project);
        this.hasUnsavedChanges = false;
        if (status) {
          status.textContent = 'Đã lưu';
          status.classList.remove('unsaved');
        }
      } catch (err) {
        if (status) status.textContent = 'Lỗi lưu';
        this.uiManager.toast('Không thể tự động lưu (bộ nhớ trình duyệt đầy). Hãy bấm Đóng gói .lcp.');
      }
    }, 600);
  }

  commitChange(label = 'Thay đổi', opts = {}) {
    this.syncActivePanelForCurrentPage();
    this.projectManager.project.updatedAt = Date.now();
    this.history.push(this.projectManager.project, label);

    this.renderEngine.render();
    this.uiManager.renderWorkspaceUI(opts);
    if (this.mobileUX) this.mobileUX.onSelectionChange();
    this._scheduleAutosave();
  }

  selectObjects(ids) {
    this.selectedIds = ids;
    this.renderEngine.renderOverlayOnly();
    this.uiManager.renderHeaderState();
    this.uiManager.renderRightSidebar();
    if (this.mobileUX) this.mobileUX.onSelectionChange();
  }

  handleCanvasDrop(item, x, y) {
    if (item.kind === 'panel') {
      this.addPanelShape(item.shapeId, Math.round(x - 120), Math.round(y - 90));
      return;
    }
    const droppedPanel = this.projectManager.findPanelAtPoint(x, y);
    if (droppedPanel) this.setActivePanel(droppedPanel.id, false);

    if (item.kind === 'asset') {
      this.addAssetToCanvas(item.assetId, x, y, droppedPanel);
    } else if (item.kind === 'bubble') {
      this.addBubble(item.styleId, Math.round(x - 100), Math.round(y - 50), droppedPanel);
    } else if (item.kind === 'text') {
      this.addText(item.presetId, Math.round(x - 110), Math.round(y - 32), droppedPanel);
    } else if (item.kind === 'sfx') {
      this.addSfx(item.presetId, Math.round(x - 100), Math.round(y - 40), droppedPanel);
    } else if (item.kind === 'gfx') {
      this.addGfx(item.effectId, Math.round(x - 100), Math.round(y - 70), droppedPanel);
    }
  }

  promptApplyPageTemplate(tpl) {
    const page = this.projectManager.getCurrentPage();
    if (!page.objects.length) {
      this.projectManager.applyPageTemplate(tpl, { replace: true });
      this.syncActivePanelForCurrentPage();
      this.commitChange(`Áp dụng ${tpl.name}`);
      return;
    }
    this.uiManager.openModal(
      `Áp dụng mẫu trang: ${tpl.name}`,
      `<p style="color:var(--text-1);line-height:1.6;">Trang hiện tại đang có nội dung. Bạn muốn áp dụng bố cục này như thế nào để không mất dữ liệu?</p>`,
      [
        {
          label: 'Thay thế khung hiện tại',
          onClick: () => {
            this.projectManager.applyPageTemplate(tpl, { replace: true });
            this.syncActivePanelForCurrentPage();
            this.uiManager.closeModal();
            this.commitChange(`Áp dụng ${tpl.name}`);
          }
        },
        {
          label: 'Tạo trang mới với mẫu này',
          primary: true,
          onClick: () => {
            this.projectManager.applyPageTemplate(tpl, { newPage: true, replace: true });
            this.syncActivePanelForCurrentPage();
            this.uiManager.closeModal();
            this.commitChange(`Trang mới: ${tpl.name}`, { fullStoryboard: true });
          }
        }
      ]
    );
  }

  promptCleanUnusedAssets() {
    const unused = this.assetManager.findUnusedAssets(
      this.projectManager.project,
      this.templateManager.customTemplates
    );
    if (!unused.length) {
      this.uiManager.toast('Tất cả hình ảnh trong thư viện đều đang được sử dụng.');
      return;
    }
    const totalBytes = unused.reduce((s, a) => s + (a.size || Math.round((a.dataUrl || '').length * 0.75)), 0);
    const mb = (totalBytes / (1024 * 1024)).toFixed(2);
    this.uiManager.openModal(
      'Dọn dẹp tài nguyên không dùng',
      `<p style="color:var(--text-1);line-height:1.6;">Tìm thấy <b>${unused.length} hình ảnh</b> không xuất hiện trên bất kỳ trang nào của dự án hiện tại (giải phóng khoảng <b>${mb} MB</b> để tệp <code>.lcp</code> gọn nhẹ hơn).</p>`,
      [
        { label: 'Hủy', onClick: () => this.uiManager.closeModal() },
        {
          label: `Xóa ${unused.length} ảnh thừa`,
          danger: true,
          onClick: async () => {
            const res = await this.assetManager.cleanUnusedAssets(
              this.projectManager.project,
              this.templateManager.customTemplates
            );
            this.uiManager.closeModal();
            this.uiManager.renderLeftSidebar();
            this.uiManager.toast(`Đã xóa ${res.removedCount} ảnh không dùng (${(res.savedBytes / (1024 * 1024)).toFixed(2)} MB).`);
          }
        }
      ]
    );
  }

  addPanelShape(shapeId, x = 90, y = 90) {
    const shapeDef = this.templateManager.panelShapes.find(s => s.id === shapeId) || this.templateManager.panelShapes[0];
    const obj = this.projectManager.createPanelFromShape(shapeDef, x, y);
    this.projectManager.addObject(obj);
    this.setActivePanel(obj.id, false);
    this.selectObjects([obj.id]);
    this.commitChange(`Thêm ${shapeDef.name}`);
  }

  /**
   * Đổi sang biểu cảm khác trong cùng bộ nhân vật:
   * Giữ nguyên chiều cao, tâm ngang và vị trí đáy (chân nhân vật) để tránh bị kéo méo hoặc xê dịch khung hình.
   */
  switchCharacterExpression(obj, nextAssetId) {
    if (!obj || obj.type !== 'image' || obj.locked) return false;
    const nextAsset = this.assetManager.getById(nextAssetId);
    if (!nextAsset || obj.assetId === nextAsset.id) return false;

    const oldBottom = obj.y + obj.h;
    const oldCenterX = obj.x + obj.w / 2;
    const oldCenterY = obj.y + obj.h / 2;
    const ratio = (nextAsset.width || 1) / Math.max(1, nextAsset.height || 1);

    const newH = obj.h;
    const newW = Math.max(24, Math.round(newH * ratio));
    obj.assetId = nextAsset.id;
    obj.name = nextAsset.name;
    obj.w = newW;
    obj.x = Math.round(oldCenterX - newW / 2);

    const panel = obj.panelId ? this.projectManager.getObjectById(obj.panelId) : null;
    if (panel && this.projectManager.isEllipsePanel(panel)) {
      obj.y = Math.round(oldCenterY - newH / 2);
    } else {
      obj.y = Math.round(oldBottom - newH);
    }

    this.commitChange(`Đổi biểu cảm: ${nextAsset.expressionLabel || nextAsset.name}`);
    this.uiManager.toast(`Đã đổi sang "${nextAsset.expressionLabel || nextAsset.name}"`);
    return true;
  }

  /**
   * Đọc ảnh từ bộ nhớ tạm (Clipboard API) trên cả Desktop & Mobile.
   */
  async pasteImageFromClipboard(category = null, addToCanvas = true) {
    const targetCat = category || (
      ['characters', 'backgrounds', 'objects'].includes(this.uiManager.activeLeftTab)
        ? this.uiManager.activeLeftTab
        : 'characters'
    );

    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      this.uiManager.toast('Trình duyệt không hỗ trợ nút Dán ảnh. Hãy nhấn Ctrl+V hoặc dùng Nhập ảnh.');
      return;
    }

    try {
      const items = await navigator.clipboard.read();
      const imageFiles = [];
      let idx = 1;
      for (const item of items) {
        const imgType = item.types.find(t => t.startsWith('image/'));
        if (!imgType) continue;
        const blob = await item.getType(imgType);
        const ext = (imgType.split('/')[1] || 'png').replace('svg+xml', 'svg');
        const fname = `dan_anh_${Date.now().toString(36)}_${idx++}.${ext}`;
        imageFiles.push(new File([blob], fname, { type: imgType }));
      }

      if (!imageFiles.length) {
        this.uiManager.toast('Bộ nhớ tạm không có hình ảnh nào.');
        return;
      }

      const imported = await this.assetManager.importFiles(imageFiles, targetCat);
      this.uiManager.renderLeftSidebar();
      if (addToCanvas && imported[0]) {
        this.addAssetToCanvas(imported[0].id);
      }
      this.uiManager.toast(`Đã dán ${imported.length} hình ảnh từ bộ nhớ tạm!`);
    } catch (err) {
      if (err && err.name === 'NotAllowedError') {
        this.uiManager.toast('Chưa được cấp quyền đọc Clipboard. Hãy cho phép hoặc nhấn Ctrl+V.');
      } else {
        this.uiManager.toast('Không thể dán ảnh từ Clipboard.');
      }
    }
  }

  fitImageToPanel(obj, mode = 'cover') {
    const panel = obj.panelId ? this.projectManager.getObjectById(obj.panelId) : this.getActivePanel();
    const asset = this.assetManager.getById(obj.assetId);
    if (!panel || !asset) return;
    const imgRatio = asset.width / Math.max(1, asset.height);
    const panelRatio = panel.w / Math.max(1, panel.h);
    let w, h;
    if (mode === 'cover') {
      if (imgRatio > panelRatio) { h = panel.h; w = Math.round(h * imgRatio); }
      else { w = panel.w; h = Math.round(w / imgRatio); }
    } else {
      if (imgRatio > panelRatio) { w = panel.w; h = Math.round(w / imgRatio); }
      else { h = panel.h; w = Math.round(h * imgRatio); }
    }
    obj.w = w;
    obj.h = h;
    obj.x = Math.round(panel.x + (panel.w - w) / 2);
    obj.y = Math.round(panel.y + (panel.h - h) / 2);
    this.commitChange('Căn ảnh theo khung');
  }

  addAssetToCanvas(assetId, x = null, y = null, explicitPanel = null) {
    const asset = this.assetManager.getById(assetId);
    if (!asset) return;
    const page = this.projectManager.getCurrentPage();
    const targetPanel = explicitPanel || (x !== null ? this.projectManager.findPanelAtPoint(x, y) : this.getActivePanel());

    const role = asset.category === 'backgrounds' ? 'background'
      : asset.category === 'objects' ? 'object'
      : 'character';

    const obj = this.assetManager.createImageObject(
      asset,
      targetPanel ? targetPanel.x : (x !== null ? x - 120 : page.width / 2 - 120),
      targetPanel ? targetPanel.y : (y !== null ? y - 120 : page.height / 2 - 120),
      targetPanel ? targetPanel.id : null
    );
    obj.layerRole = role;
    obj.overflowMode = 'clipped';

    if (targetPanel) {
      const imgRatio = asset.width / Math.max(1, asset.height);
      const panelRatio = targetPanel.w / Math.max(1, targetPanel.h);
      if (role === 'background') {
        if (imgRatio > panelRatio) { obj.h = targetPanel.h; obj.w = Math.round(obj.h * imgRatio); }
        else { obj.w = targetPanel.w; obj.h = Math.round(obj.w / imgRatio); }
        obj.x = Math.round(targetPanel.x + (targetPanel.w - obj.w) / 2);
        obj.y = Math.round(targetPanel.y + (targetPanel.h - obj.h) / 2);
      } else {
        const scale = Math.min((targetPanel.w * 0.84) / obj.w, (targetPanel.h * 0.86) / obj.h, 1.4);
        obj.w = Math.round(obj.w * scale);
        obj.h = Math.round(obj.h * scale);
        obj.x = Math.round(targetPanel.x + (targetPanel.w - obj.w) / 2);
        if (this.projectManager.isEllipsePanel(targetPanel)) {
          obj.y = Math.round(targetPanel.y + (targetPanel.h - obj.h) / 2);
        } else {
          obj.y = Math.round(targetPanel.y + targetPanel.h - obj.h);
        }
      }
    }

    this.projectManager.addObject(obj);
    this.selectObjects([obj.id]);
    this.commitChange(`Thêm ảnh ${asset.name}`);
  }

 addBubble(styleId, x = null, y = null, explicitPanel = null) {
    const targetPanel = explicitPanel || (x !== null ? this.projectManager.findPanelAtPoint(x, y) : this.getActivePanel());
    const px = x !== null ? x : (targetPanel ? targetPanel.x + 16 : 140);
    const py = y !== null ? y : (targetPanel ? targetPanel.y + 14 : 140);
    const obj = this.bubbleManager.createBubbleObject(styleId, px, py);
    if (this.bubbleColorScheme === 'dark') {
      this.bubbleManager.applyColorTheme(obj, 'dark');
    }
    obj.panelId = targetPanel ? targetPanel.id : null;
    obj.layerRole = 'bubble';
    obj.overflowMode = 'clipped';
    if (targetPanel && obj.w > targetPanel.w - 20) {
      obj.w = Math.max(120, targetPanel.w - 24);
    }
    this.projectManager.addObject(obj);
    this.selectObjects([obj.id]);
    this.commitChange(`Thêm ${obj.name}`);
    return obj;
  }

  addBubbleWithText(text, styleId = 'oval') {
    const targetPanel = this.getActivePanel();
    const px = targetPanel ? targetPanel.x + 18 : 140;
    const py = targetPanel ? targetPanel.y + 18 : 140;
    const obj = this.bubbleManager.createBubbleObject(styleId, px, py);
    if (this.bubbleColorScheme === 'dark') {
      this.bubbleManager.applyColorTheme(obj, 'dark');
    }
    obj.text = text;
    obj.panelId = targetPanel ? targetPanel.id : null;
    obj.layerRole = 'bubble';
    obj.overflowMode = 'clipped';
    if (targetPanel && obj.w > targetPanel.w - 20) {
      obj.w = Math.max(120, targetPanel.w - 24);
    }
    this.projectManager.addObject(obj);
    this.selectObjects([obj.id]);
    this.commitChange('Chèn thoại từ kịch bản');
    this.uiManager.toast('Đã chèn bong bóng thoại vào khung!');
  }

  addText(presetId = 'plain', x = null, y = null, explicitPanel = null) {
    const targetPanel = explicitPanel || (x !== null ? this.projectManager.findPanelAtPoint(x, y) : this.getActivePanel());
    const px = x !== null ? x : (targetPanel ? targetPanel.x + 16 : 140);
    const py = y !== null ? y : (targetPanel ? targetPanel.y + 16 : 140);
    const obj = this.projectManager.createTextObject(presetId, px, py, targetPanel ? targetPanel.id : null);
    if (targetPanel && obj.w > targetPanel.w - 20) {
      obj.w = Math.max(120, targetPanel.w - 24);
    }
    this.projectManager.addObject(obj);
    this.selectObjects([obj.id]);
    this.commitChange(`Thêm ${obj.name}`);
    return obj;
  }

  addTextWithContent(text, presetId = 'box-light') {
    const targetPanel = this.getActivePanel();
    const px = targetPanel ? targetPanel.x + 14 : 140;
    const py = targetPanel ? targetPanel.y + 14 : 140;
    const obj = this.projectManager.createTextObject(presetId, px, py, targetPanel ? targetPanel.id : null);
    obj.text = text;
    if (targetPanel && obj.w > targetPanel.w - 20) {
      obj.w = Math.max(120, targetPanel.w - 24);
    }
    this.projectManager.addObject(obj);
    this.selectObjects([obj.id]);
    this.commitChange('Chèn khung chữ từ kịch bản');
    this.uiManager.toast('Đã chèn khung chữ vào khung!');
  }

  addSfx(presetId, x = null, y = null, explicitPanel = null) {
    const targetPanel = explicitPanel || (x !== null ? this.projectManager.findPanelAtPoint(x, y) : this.getActivePanel());
    const obj = this.textEffectManager.createSfxObject(presetId, 0, 0);
    const px = x !== null ? x : (targetPanel ? targetPanel.x + Math.max(8, (targetPanel.w - obj.w) / 2) : 160);
    const py = y !== null ? y : (targetPanel ? targetPanel.y + Math.max(8, (targetPanel.h - obj.h) / 2) : 160);
    obj.x = Math.round(px);
    obj.y = Math.round(py);
    obj.panelId = targetPanel ? targetPanel.id : null;
    obj.layerRole = 'effect';
    obj.overflowMode = 'clipped';
    this.projectManager.addObject(obj);
    this.selectObjects([obj.id]);
    this.commitChange(`Thêm chữ ${obj.text}`);
  }

  addGfx(effectId, x = null, y = null, explicitPanel = null) {
    const ef = this.graphicEffectManager.effects.find(e => e.id === effectId);
    const targetPanel = explicitPanel || (x !== null ? this.projectManager.findPanelAtPoint(x, y) : this.getActivePanel());
    const obj = this.graphicEffectManager.createGfxObject(effectId, 0, 0);

    // Screentone, Khung cảm xúc & Tia tập trung tự phủ vừa khung đang chọn
    if (ef && ef.fitPanel && targetPanel) {
      obj.x = targetPanel.x;
      obj.y = targetPanel.y;
      obj.w = targetPanel.w;
      obj.h = targetPanel.h;
    } else {
      const px = x !== null ? x : (targetPanel ? targetPanel.x + Math.max(8, (targetPanel.w - obj.w) / 2) : 150);
      const py = y !== null ? y : (targetPanel ? targetPanel.y + Math.max(8, (targetPanel.h - obj.h) / 2) : 150);
      obj.x = Math.round(px);
      obj.y = Math.round(py);
    }

    obj.panelId = targetPanel ? targetPanel.id : null;
    // Screentone & Cảm xúc mặc định nằm dưới nhân vật (bg-effect); hiệu ứng khác nằm trên nhân vật (effect)
    obj.layerRole = (ef && ef.defaultRole) ? ef.defaultRole : 'effect';
    obj.overflowMode = 'clipped';
    this.projectManager.addObject(obj);
    this.selectObjects([obj.id]);
    this.commitChange(`Thêm ${obj.name}`);
  }

  async saveCurrentPageAsTemplate() {
    const page = this.projectManager.getCurrentPage();
    const panels = page.objects.filter(o => o.type === 'panel');
    if (!panels.length) {
      this.uiManager.toast('Cần ít nhất 1 khung trên trang để lưu làm mẫu.');
      return;
    }
    const name = prompt('Đặt tên cho mẫu bố cục trang:', page.name + ' (Mẫu)');
    if (!name) return;
    const tpl = {
      id: 'ctpl_' + Date.now().toString(36),
      kind: 'page',
      group: 'MẪU CỦA TÔI',
      name,
      desc: 'Mẫu trang tự tạo',
      panels: panels.map(p => ({
        x: p.x / page.width, y: p.y / page.height,
        w: p.w / page.width, h: p.h / page.height,
        shape: p.shape, fill: p.fill, borderWidth: p.borderWidth,
        borderStyle: p.borderStyle, radius: p.cornerRadius, points: p.points || null
      }))
    };
    await this.templateManager.saveCustomTemplate(tpl);
    this.uiManager.toast(`Đã lưu "${name}" vào Mẫu của tôi.`);
    this.uiManager.renderLeftSidebar();
  }

  async saveObjectAsTemplate(obj) {
    const name = prompt('Đặt tên cho mẫu đối tượng:', obj.name || 'Mẫu mới');
    if (!name) return;
    const tpl = {
      id: 'ctpl_' + Date.now().toString(36),
      kind: obj.type,
      name,
      data: JSON.parse(JSON.stringify(obj))
    };
    await this.templateManager.saveCustomTemplate(tpl);
    this.uiManager.toast(`Đã lưu "${name}" vào Mẫu của tôi.`);
    this.uiManager.renderLeftSidebar();
  }

  instantiateCustomObjectTemplate(tpl) {
    const copy = JSON.parse(JSON.stringify(tpl.data));
    copy.id = this.projectManager.uid(copy.type);
    const activePanel = this.getActivePanel();
    if (copy.type !== 'panel' && activePanel) {
      copy.panelId = activePanel.id;
      copy.x = activePanel.x + 20;
      copy.y = activePanel.y + 20;
    } else {
      copy.x = 120;
      copy.y = 120;
    }
    this.projectManager.addObject(copy);
    this.selectObjects([copy.id]);
    this.commitChange(`Thêm ${tpl.name}`);
  }

  exportCustomTemplatesJson() {
    const blob = new Blob([JSON.stringify(this.templateManager.customTemplates, null, 2)], { type: 'application/json' });
    this.exportManager.downloadBlob(blob, 'mau_truyen_tranh.json');
  }

  // ============================================================================
  // HỘP THOẠI ĐÓNG GÓI TỆP DỰ ÁN .LCP (ỔN ĐỊNH TRÊN CẢ WEB & MOBILE)
  // ============================================================================
  _scheduleRevokeLcpUrl(url) {
    if (!url) return;
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 60000);
  }

  openExportLcpModal() {
    const proj = this.projectManager.project;
    const pageCount = (proj.pages || []).length;
    const assetCount = this.assetManager.assets.length;

    const bodyHtml = `
      <div class="prop-row single">
        <div class="field">
          <label>Tên tệp dự án (.lcp – Lathedo Comic Project)</label>
          <input id="lcp-filename" type="text" value="${this.uiManager.esc(proj.name || 'TruyenTranh')}" placeholder="Nhập tên dự án..." />
        </div>
      </div>
      <p style="font-size:12px;color:var(--text-2);line-height:1.55;">
        Bao gồm <b>${pageCount} trang</b>, <b>${assetCount} hình ảnh</b>, kịch bản và các mẫu cá nhân. Định dạng chuẩn duy nhất <code>.lcp</code>.
      </p>
      <div id="lcp-download-slot"></div>`;

    this.uiManager.openModal(
      'Đóng gói tệp dự án .lcp',
      bodyHtml,
      [
        {
          label: 'Đóng',
          onClick: () => {
            this._scheduleRevokeLcpUrl(this._lastLcpUrl);
            this._lastLcpUrl = null;
            this.uiManager.closeModal();
          }
        },
        {
          label: 'Đóng gói & Tải .lcp',
          primary: true,
          onClick: () => {
            const inputEl = document.getElementById('lcp-filename');
            const fname = (inputEl ? inputEl.value.trim() : '') || proj.name || 'TruyenTranh';
            proj.name = fname;
            try {
              if (this._lastLcpUrl) this._scheduleRevokeLcpUrl(this._lastLcpUrl);
              // Đóng gói & kích hoạt tải đồng bộ trong thao tác bấm để trình duyệt mobile không chặn
              const pkg = this.exportManager.exportLcp(fname, { keepUrl: true });
              this._lastLcpUrl = pkg.url;

              const sizeLabel = pkg.size >= 1024 * 1024
                ? `${(pkg.size / (1024 * 1024)).toFixed(2)} MB`
                : `${Math.max(1, Math.round(pkg.size / 1024))} KB`;
              const canShare = this.exportManager.canShareFile(pkg.blob, pkg.filename);

              const slot = document.getElementById('lcp-download-slot');
              if (slot) {
                slot.innerHTML = `
                  <div class="lcp-download-ready">
                    <p>Đã tạo tệp <b>${this.uiManager.esc(pkg.filename)}</b> (${sizeLabel}). Nếu điện thoại không tự lưu về máy, chạm nút bên dưới:</p>
                    <div class="btn-row" style="margin-top:2px;">
                      <a class="pill-btn primary" href="${pkg.url}" download="${this.uiManager.esc(pkg.filename)}">
                        <span class="ms">download</span><span>Tải ${this.uiManager.esc(pkg.filename)}</span>
                      </a>
                      ${canShare ? `<button type="button" class="pill-btn" id="btn-share-lcp"><span class="ms">ios_share</span><span>Chia sẻ / Lưu vào Tệp</span></button>` : ''}
                    </div>
                  </div>`;

                const shareBtn = slot.querySelector('#btn-share-lcp');
                if (shareBtn) {
                  shareBtn.onclick = async () => {
                    try {
                      await this.exportManager.shareBlobFile(pkg.blob, pkg.filename);
                    } catch (err) {
                      if (err && err.name !== 'AbortError') {
                        this.uiManager.toast('Không thể mở hộp thoại chia sẻ, hãy bấm nút Tải trực tiếp.');
                      }
                    }
                  };
                }
              }
              this.uiManager.toast(`Đã đóng gói ${pkg.filename} (${sizeLabel})!`);
            } catch (err) {
              alert('Lỗi khi đóng gói tệp .lcp: ' + (err && err.message ? err.message : err));
            }
          }
        }
      ]
    );
  }

  // ============================================================================
  // HƯỚNG DẪN SỬ DỤNG ĐẦY ĐỦ (ĐÃ CẬP NHẬT MOBILE, PWA & TÍNH NĂNG MỚI)
  // ============================================================================
  openGuideModal() {
    const tplCount = this.templateManager.pageTemplates.length;
    const shapeCount = this.templateManager.panelShapes.length;
    const sfxCount = this.textEffectManager.presets.length;

    const html = `
      <div class="guide-grid">
        <div class="guide-card">
          <h4><span class="ms">auto_stories</span> Quy trình thiết kế &amp; Hội thoại thông minh</h4>
          <ol>
            <li><b>Bố cục, Dao cắt &amp; Tập trung khung:</b> Chọn 1 trong <b>${tplCount} mẫu trang</b> hoặc <b>${shapeCount} hình dạng khung</b> (Tròn, Elip, Oval, Cắt chéo...). Bật <b>Cắt khung (<kbd>K</kbd>)</b> để chia đôi khung kèm rãnh trắng; bật <b>Tập trung (<kbd>F</kbd>)</b> để phóng to chỉnh sửa từng khung và chuyển nhanh bằng nút <b>‹ / ›</b>.</li>
            <li><b>Bộ nhân vật đa biểu cảm:</b> Trong tab <b>Nhân vật</b>, bấm biểu tượng <b>khuôn mặt (mood)</b> trên ảnh để gom các dáng/cảm xúc vào cùng tên bộ. Khi chọn nhân vật trên trang, đổi biểu cảm 1 chạm mà vẫn giữ nguyên vị trí chân đế, tỷ lệ và bộ lọc màu.</li>
            <li><b>Bong bóng Tuyến Trắng/Đen &amp; Tự co giãn:</b> Chọn nhanh tuyến màu <b>Trắng / Đen</b> ở đầu tab <b>Hội thoại</b> hoặc chọn 8 phối màu tuyến nhân vật &amp; nút <b>Đảo Đen ⇄ Trắng</b> trong Thuộc tính. Bấm <b>Vừa khít chữ</b> (hoặc bật <b>Tự co giãn</b>) để bong bóng tự khớp theo lời thoại.</li>
            <li><b>Định dạng chữ nội tuyến &amp; Chỉ đuôi 1 chạm:</b> Gõ <code>**đậm**</code>, <code>*nghiêng*</code>, <code>***đậm nghiêng***</code> hoặc <code>[#ef4444:chữ màu]</code> (hoặc bấm thanh <b>B / I / Màu</b>). Bấm <b>Chỉ đuôi</b> rồi chạm thẳng vào miệng nhân vật để tự xoay đuôi Bézier; bấm <b>+ Nối bong bóng đôi</b> để ghép liền mạch.</li>
            <li><b>Kịch bản, Đọc thử &amp; Lưu .lcp:</b> Dán kịch bản vào tab <b>Kịch bản</b> để chèn thoại nhanh; bấm <b>Đọc thử (<kbd>P</kbd>)</b> xem Lật trang / Webtoon cuộn dọc; bấm <b>Đóng gói .lcp</b> để lưu toàn bộ dự án (gồm ảnh, bộ biểu cảm và mẫu cá nhân).</li>
          </ol>
        </div>

        <div class="guide-card">
          <h4><span class="ms">layers</span> Công cụ nâng cao &amp; Quản lý Tài nguyên</h4>
          <ul>
            <li><b>Căn lề &amp; Phân bố đều:</b> Giữ <kbd>Shift</kbd> chọn từ 2 đối tượng trở lên để dùng bộ <b>6 nút Căn lề (Align)</b> và <b>Phân bố đều ngang/dọc (Distribute)</b> khi chọn từ 3 đối tượng.</li>
            <li><b>Phân lớp tự động &amp; Đổi thứ tự:</b> <b>Screentone &amp; Cảm xúc</b> tự nằm dưới Nhân vật; <b>Hiệu ứng hành động</b> &amp; <b>${sfxCount} Chữ tượng thanh</b> nằm trên Nhân vật. Vào tab <b>Lớp</b> bấm <b>▲ / ▼</b> hoặc kéo tay cầm <b>⋮⋮</b> để đổi vị trí lớp hay chuyển khung.</li>
            <li><b>Tràn viền khung &amp; Lọc màu ảnh:</b> Chọn <i>Trong khung</i>, <i>Tràn 1–2 cạnh</i> hoặc <i>Tràn toàn bộ</i> (hỗ trợ cả khung Tròn/Elip/Oval) và bật/tắt <b>Đè khung khác</b>. Chỉnh ảnh nhanh bằng <b>Bộ lọc màu</b> (Manga Đen Trắng, Sepia, Đêm lạnh...) và <b>Viền ảnh (px)</b>.</li>
            <li><b>Dán ảnh Clipboard &amp; Tối ưu .lcp:</b> Nhấn <kbd>Ctrl</kbd>+<kbd>V</kbd> (hoặc nút <b>Dán</b> ở thư viện) để đưa ảnh từ bộ nhớ tạm thẳng vào khung. Ảnh PNG &gt; <b>2MB</b> tự nén sang WebP giữ trong suốt; bấm biểu tượng <b>chổi quét</b> để dọn ảnh không dùng.</li>
            <li><b>Khóa nền (<kbd>B</kbd>), Hút màu (<kbd>I</kbd>) &amp; Co giãn:</b> Khóa nhanh ảnh nền để không kéo nhầm; kéo <b>4 góc viền vàng</b> giữ tỷ lệ gốc, kéo <b>4 cạnh viền xanh</b> giãn độc lập rộng/cao.</li>
          </ul>
        </div>
      </div>

      <div class="guide-card" style="margin-top:14px;">
        <h4><span class="ms">smartphone</span> Chế độ Comic Bỏ túi trên Mobile &amp; Cài App Offline (PWA)</h4>
        <div class="guide-grid">
          <ul>
            <li><b>Cài đặt như App gốc:</b> Mở <b>Menu (☰) → Cài App (Offline)</b> để đưa ra màn hình chính, chạy toàn màn hình và hoạt động ngay cả khi mất mạng.</li>
            <li><b>Bottom Sheet xem trực tiếp:</b> Kéo thanh nắm trên bảng Thư viện / Thuộc tính để thu gọn 50% (vừa kéo thanh trượt vừa thấy trang truyện đổi trực tiếp) hoặc mở rộng toàn màn hình.</li>
            <li><b>Thanh thao tác ngữ cảnh &amp; D-Pad:</b> Chạm đối tượng để hiện thanh sửa nhanh (<i>Sửa chữ, Biểu cảm, Chỉ đuôi, Nhân bản, Đổi lớp</i>). Bật nút <b>Dịch</b> để mở bàn phím mũi tên tinh chỉnh từng <b>1px / 5px / 10px</b> không bị ngón tay che khuất.</li>
          </ul>
          <ul>
            <li><b>Cử chỉ cảm ứng nhanh:</b> Chạm <b>2 ngón</b> để <b>Hoàn tác (Undo)</b>; chạm <b>3 ngón</b> để <b>Làm lại (Redo)</b>; chụm 2 ngón để thu phóng; chạm vào số <b>% Zoom</b> hoặc nút <b>Căn vừa</b> để đặt lại trang vào giữa màn hình.</li>
            <li><b>Kéo-thả Lớp bằng cảm ứng:</b> Trong tab <b>Lớp</b>, chạm giữ vào biểu tượng 6 chấm <b>⋮⋮</b> rồi kéo lên/xuống để đổi thứ tự lớp hoặc thả vào khung khác.</li>
            <li><b>Bút hút màu cảm ứng:</b> Khi bật <b>Hút màu</b>, chạm giữ và rê ngón tay để soi mã màu qua kính lúp nổi phía trên, thả tay để áp dụng.</li>
          </ul>
        </div>
      </div>

      <div class="guide-card" style="margin-top:14px;">
        <h4><span class="ms">keyboard</span> Danh sách Phím tắt cho bản Web</h4>
        <div class="guide-grid">
          <table class="shortcut-table">
            <tr><td><kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Y</kbd></td><td>Hoàn tác / Làm lại</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>S</kbd></td><td>Lưu cục bộ (Offline)</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>S</kbd></td><td>Đóng gói tệp dự án .lcp</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>O</kbd></td><td>Mở tệp dự án .lcp</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>V</kbd></td><td>Dán ảnh trực tiếp từ Clipboard vào khung</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>N</kbd></td><td>Tạo dự án mới</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>E</kbd></td><td>Mở hộp thoại Xuất bản</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>D</kbd></td><td>Nhân bản đối tượng</td></tr>
            <tr><td><kbd>Ctrl</kbd> + <kbd>G</kbd> / <kbd>Shift+G</kbd></td><td>Nhóm / Hủy nhóm</td></tr>
            <tr><td><kbd>Delete</kbd> / <kbd>Backspace</kbd></td><td>Xóa đối tượng đang chọn</td></tr>
          </table>
          <table class="shortcut-table">
            <tr><td><kbd>F</kbd></td><td>Bật/tắt chế độ Tập trung từng khung</td></tr>
            <tr><td><kbd>K</kbd> (+ <kbd>Shift</kbd> khi kéo)</td><td>Bật/tắt Dao cắt khung (cắt thẳng 0°/45°/90°)</td></tr>
            <tr><td><kbd>B</kbd> / <kbd>I</kbd></td><td>Khóa nhanh Ảnh nền / Bật Bút hút màu</td></tr>
            <tr><td><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd></td><td>Dịch chuyển 1px (<kbd>Shift</kbd>: 10px)</td></tr>
            <tr><td><kbd>]</kbd> / <kbd>[</kbd></td><td>Đưa lên / xuống 1 lớp (<kbd>Ctrl</kbd>: trên/dưới cùng)</td></tr>
            <tr><td><kbd>L</kbd> / <kbd>H</kbd></td><td>Khóa / Ẩn đối tượng đang chọn</td></tr>
            <tr><td><kbd>Tab</kbd></td><td>Chuyển nhanh sang Khung kế tiếp</td></tr>
            <tr><td><kbd>M</kbd> hoặc giữ <kbd>Space</kbd></td><td>Bật/tắt chế độ Kéo trang</td></tr>
            <tr><td><kbd>+</kbd> / <kbd>-</kbd></td><td>Phóng to / Thu nhỏ trang</td></tr>
            <tr><td><kbd>P</kbd> / <kbd>F1</kbd> hoặc <kbd>?</kbd></td><td>Đọc thử Webtoon &amp; Lật trang / Hướng dẫn</td></tr>
          </table>
        </div>
      </div>`;

    this.uiManager.openModal(
      'Hướng dẫn sử dụng – Lathedo Comic Creator',
      html,
      [{ label: 'Đã hiểu', primary: true, onClick: () => this.uiManager.closeModal() }],
      true
    );
  }

  openExportModal() {
    const curName = this.projectManager.project.name || 'TruyenTranh';
    this.uiManager.openModal(
      'Xuất bản truyện tranh',
      `
      <div class="prop-row single">
        <div class="field"><label>Tên tệp xuất</label>
          <input id="exp-filename" type="text" value="${this.uiManager.esc(curName)}" placeholder="Nhập tên tệp..." />
        </div>
      </div>
      <div class="prop-row">
        <div class="field"><label>Định dạng</label>
          <select id="exp-format">
            <option value="png">PNG – Trang hiện tại</option>
            <option value="jpeg">JPEG – Trang hiện tại</option>
            <option value="pdf-current">PDF – 1 trang</option>
            <option value="pdf-all" selected>PDF – Toàn bộ truyện</option>
            <option value="zip-pages">ZIP – Tất cả trang</option>
            <option value="zip-panels">ZIP – Từng khung</option>
          </select>
        </div>
        <div class="field"><label>Độ phân giải</label>
          <select id="exp-scale">
            <option value="1">1x</option>
            <option value="2" selected>2x (HD)</option>
            <option value="3">3x</option>
            <option value="4">4x</option>
          </select>
        </div>
      </div>
      <label class="toggle-chip" style="margin-top:8px;">
        <input type="checkbox" id="exp-transparent"/> <span>Nền trong suốt (PNG)</span>
      </label>`,
      [
        { label: 'Đóng', onClick: () => this.uiManager.closeModal() },
        {
          label: 'Xuất tệp ngay',
          primary: true,
          onClick: async () => {
            const fname = document.getElementById('exp-filename').value.trim() || 'TruyenTranh';
            this.projectManager.project.name = fname;
            const fmt = document.getElementById('exp-format').value;
            const scale = parseInt(document.getElementById('exp-scale').value, 10) || 2;
            const transparent = document.getElementById('exp-transparent').checked;
            const page = this.projectManager.getCurrentPage();
            this.uiManager.toast('Đang kết xuất bản in...');
            try {
              if (fmt === 'png' || fmt === 'jpeg') await this.exportManager.exportSinglePageImage({ ...page, name: fname }, fmt, scale, transparent);
              else if (fmt === 'pdf-current') await this.exportManager.exportPdf([page], scale);
              else if (fmt === 'pdf-all') await this.exportManager.exportPdf(this.projectManager.project.pages, scale);
              else if (fmt === 'zip-pages') await this.exportManager.exportAllPagesZip('png', scale);
              else if (fmt === 'zip-panels') await this.exportManager.exportPanelsZip({ ...page, name: fname }, scale);
              this.uiManager.closeModal();
              this.uiManager.toast('Xuất tệp thành công!');
            } catch (err) {
              alert('Lỗi khi xuất tệp: ' + err.message);
            }
          }
        }
      ]
    );
  }

  // ============================================================================
  // CHẾ ĐỘ ĐỌC THỬ: LẬT TRANG & WEBTOON CUỘN DỌC LIÊN TỤC
  // ============================================================================
  openPreviewModal(initialMode = 'flip') {
    const pages = this.projectManager.project.pages || [];
    if (!pages.length) return;
    this._readerState = {
      mode: initialMode,
      pageIndex: this.projectManager.currentPageIndex || 0,
      widthMode: 'desktop',
      seamless: true
    };
    this._renderReaderModal();
  }

  _renderReaderModal() {
    const pages = this.projectManager.project.pages || [];
    const st = this._readerState;
    if (!st || !pages.length) return;
    st.pageIndex = Math.max(0, Math.min(pages.length - 1, st.pageIndex));

    const maxW = st.widthMode === 'mobile' ? '420px' : '740px';
    let stageContent = '';

    if (st.mode === 'webtoon') {
      stageContent = pages.map((p, idx) => {
        const svg = this.renderEngine.buildPageSvgString(p, {
          showSelection: false,
          transparentBg: false,
          quality: 'preview',
          idPrefix: `wt_${idx}_`
        });
        return `<div class="reader-page-wrap" style="max-width:${maxW}">${svg}</div>`;
      }).join('');
    } else {
      const p = pages[st.pageIndex];
      const svg = this.renderEngine.buildPageSvgString(p, {
        showSelection: false,
        transparentBg: false,
        quality: 'preview',
        idPrefix: `pv_${st.pageIndex}_`
      });
      stageContent = `<div class="reader-page-wrap" style="max-width:${maxW}">${svg}</div>`;
    }

    const html = `
      <div class="reader-toolbar">
        <div class="btn-row" style="margin:0;">
          <button class="mini-btn ${st.mode === 'flip' ? 'primary' : ''}" id="rd-mode-flip"><span class="ms">menu_book</span><span>Lật trang</span></button>
          <button class="mini-btn ${st.mode === 'webtoon' ? 'primary' : ''}" id="rd-mode-webtoon"><span class="ms">view_day</span><span>Webtoon cuộn dọc</span></button>
        </div>
        <div class="btn-row" style="margin:0;">
          ${st.mode === 'flip' ? `
            <button class="icon-btn sm" id="rd-prev" ${st.pageIndex <= 0 ? 'disabled' : ''} title="Trang trước (←)"><span class="ms">chevron_left</span></button>
            <span class="badge">${st.pageIndex + 1} / ${pages.length}</span>
            <button class="icon-btn sm" id="rd-next" ${st.pageIndex >= pages.length - 1 ? 'disabled' : ''} title="Trang sau (→)"><span class="ms">chevron_right</span></button>
          ` : `
            <button class="mini-btn ${st.seamless ? 'primary' : ''}" id="rd-toggle-gap">${st.seamless ? 'Liền mạch' : 'Có khoảng cách'}</button>
          `}
          <button class="mini-btn" id="rd-toggle-width" title="Đổi khổ màn hình đọc thử">
            <span class="ms">${st.widthMode === 'mobile' ? 'smartphone' : 'desktop_windows'}</span>
            <span>${st.widthMode === 'mobile' ? '420px' : '740px'}</span>
          </button>
        </div>
      </div>
      <div class="reader-stage ${st.mode === 'webtoon' ? (st.seamless ? 'webtoon-seamless' : 'webtoon-spaced') : ''}">
        ${stageContent}
      </div>`;

    this.uiManager.openModal(
      st.mode === 'webtoon'
        ? `Đọc thử Webtoon (${pages.length} trang)`
        : `Đọc thử Lật trang – ${pages[st.pageIndex].name}`,
      html,
      [{ label: 'Đóng', primary: true, onClick: () => { this._readerState = null; this.uiManager.closeModal(); } }],
      true
    );

    const body = document.getElementById('modal-body');
    body.querySelector('#rd-mode-flip').onclick = () => { st.mode = 'flip'; this._renderReaderModal(); };
    body.querySelector('#rd-mode-webtoon').onclick = () => { st.mode = 'webtoon'; this._renderReaderModal(); };
    body.querySelector('#rd-toggle-width').onclick = () => { st.widthMode = st.widthMode === 'mobile' ? 'desktop' : 'mobile'; this._renderReaderModal(); };

    const prevBtn = body.querySelector('#rd-prev');
    if (prevBtn) prevBtn.onclick = () => { if (st.pageIndex > 0) { st.pageIndex--; this._renderReaderModal(); } };
    const nextBtn = body.querySelector('#rd-next');
    if (nextBtn) nextBtn.onclick = () => { if (st.pageIndex < pages.length - 1) { st.pageIndex++; this._renderReaderModal(); } };
    const gapBtn = body.querySelector('#rd-toggle-gap');
    if (gapBtn) gapBtn.onclick = () => { st.seamless = !st.seamless; this._renderReaderModal(); };
  }

  _bindToolbar() {
    document.getElementById('btn-guide').onclick = () => this.openGuideModal();

    document.getElementById('btn-new').onclick = () => {
      this.uiManager.openModal(
        'Tạo dự án truyện mới',
        `<div class="prop-row single">
           <div class="field"><label>Tên dự án</label><input id="new-proj-name" type="text" value="TruyenMoi"/></div>
         </div>
         <div class="prop-row single">
           <div class="field"><label>Khổ trang</label>
             <select id="new-proj-preset">
               ${Object.entries(this.templateManager.pagePresets).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}
             </select>
           </div>
         </div>`,
        [
          { label: 'Hủy', onClick: () => this.uiManager.closeModal() },
          {
            label: 'Tạo dự án',
            primary: true,
            onClick: () => {
              const name = document.getElementById('new-proj-name').value.trim() || 'TruyenMoi';
              const preset = document.getElementById('new-proj-preset').value;
              this.projectManager.createNewProject(name, preset);
              this.syncActivePanelForCurrentPage();
              this.selectObjects([]);
              this.history.clear();
              this.commitChange('Dự án mới', { fullStoryboard: true });
              this.renderEngine.fitCanvas();
              this.uiManager.closeModal();
            }
          }
        ]
      );
    };

    document.getElementById('btn-open').onclick = () => document.getElementById('file-project-input').click();
    document.getElementById('file-project-input').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (/\.comicproj$/i.test(file.name)) {
        this.uiManager.toast('Định dạng .comicproj đã ngừng hỗ trợ. Vui lòng sử dụng tệp .lcp.');
        e.target.value = '';
        return;
      }
      try {
        const proj = await this.exportManager.importLcp(file);
        this.projectManager.project = proj;
        this.projectManager.currentPageIndex = 0;
        this.syncActivePanelForCurrentPage();
        this.selectObjects([]);
        this.history.clear();
        this.commitChange('Mở dự án', { fullStoryboard: true, refreshLibrary: true });
        this.renderEngine.fitCanvas();
        this.uiManager.toast(`Đã mở dự án "${proj.name}" (.lcp)`);
      } catch (err) {
        alert('Không thể mở tệp dự án .lcp: ' + err.message);
      }
      e.target.value = '';
    };

    document.getElementById('btn-save').onclick = async () => {
      await this.storage.saveActiveProject(this.projectManager.project);
      this.hasUnsavedChanges = false;
      document.getElementById('save-status').textContent = 'Đã lưu';
      document.getElementById('save-status').classList.remove('unsaved');
      this.uiManager.toast('Đã lưu dự án vào bộ nhớ ngoại tuyến.');
    };

    document.getElementById('btn-save-as').onclick = () => this.openExportLcpModal();

    document.getElementById('btn-undo').onclick = () => this.undo();
    document.getElementById('btn-redo').onclick = () => this.redo();

    document.getElementById('btn-knife-mode').onclick = () => this.toggleKnifeMode();
    document.getElementById('btn-lock-bg').onclick = () => this.toggleLockBackgrounds();
    document.getElementById('btn-eyedropper').onclick = () => this.toggleEyedropper();
    const btnFocus = document.getElementById('btn-panel-focus');
    if (btnFocus) btnFocus.onclick = () => this.togglePanelFocusMode();
    const btnFocusPrev = document.getElementById('btn-focus-prev');
    if (btnFocusPrev) btnFocusPrev.onclick = () => this.stepPanelFocus(-1);
    const btnFocusNext = document.getElementById('btn-focus-next');
    if (btnFocusNext) btnFocusNext.onclick = () => this.stepPanelFocus(1);
    const btnFocusExit = document.getElementById('btn-focus-exit');
    if (btnFocusExit) btnFocusExit.onclick = () => this.togglePanelFocusMode(false);

    document.getElementById('btn-pan-mode').onclick = () => this.togglePanMode();
    document.getElementById('btn-zoom-in').onclick = () => {
      this.renderEngine.zoom = Math.min(4, this.renderEngine.zoom * 1.15);
      this.renderEngine.applyViewportTransform();
    };
   document.getElementById('btn-zoom-out').onclick = () => {
      this.renderEngine.zoom = Math.max(0.15, this.renderEngine.zoom / 1.15);
      this.renderEngine.applyViewportTransform();
    };
    const fitBtn = document.getElementById('btn-fit-canvas');
    if (fitBtn) fitBtn.onclick = () => this.renderEngine.fitCanvas();
    const zoomLbl = document.getElementById('zoom-label');
    if (zoomLbl) zoomLbl.onclick = () => this.renderEngine.fitCanvas();

    document.getElementById('btn-preview').onclick = () => this.openPreviewModal('flip');
    document.getElementById('btn-export').onclick = () => this.openExportModal();

    document.getElementById('btn-group').onclick = () => {
      if (this.selectedIds.length < 2) return this.uiManager.toast('Giữ Shift và chọn ít nhất 2 đối tượng để nhóm.');
      this.projectManager.groupObjects(this.selectedIds);
      this.commitChange('Nhóm đối tượng');
    };
    document.getElementById('btn-ungroup').onclick = () => {
      this.projectManager.ungroupObjects(this.selectedIds);
      this.commitChange('Hủy nhóm');
    };
    document.getElementById('btn-duplicate').onclick = () => {
      const created = this.projectManager.duplicateObjects(this.selectedIds);
      if (created.length) { this.selectObjects(created); this.commitChange('Nhân bản'); }
    };
    document.getElementById('btn-delete').onclick = () => {
      if (!this.selectedIds.length) return;
      this.projectManager.deleteObjects(this.selectedIds);
      this.selectObjects([]);
      this.commitChange('Xóa đối tượng');
    };

    document.getElementById('btn-add-page').onclick = () => {
      this.projectManager.addPage();
      this.syncActivePanelForCurrentPage();
      this.selectObjects([]);
      this.commitChange('Thêm trang', { fullStoryboard: true });
    };
    document.getElementById('btn-dup-page').onclick = () => {
      this.projectManager.duplicateCurrentPage();
      this.syncActivePanelForCurrentPage();
      this.selectObjects([]);
      this.commitChange('Nhân bản trang', { fullStoryboard: true });
    };
    document.getElementById('btn-copy-page').onclick = () => {
      this.projectManager.copyCurrentPage();
      this.uiManager.toast('Đã sao chép trang hiện tại.');
    };
    document.getElementById('btn-paste-page').onclick = () => {
      if (this.projectManager.pastePage()) {
        this.syncActivePanelForCurrentPage();
        this.selectObjects([]);
        this.commitChange('Dán trang', { fullStoryboard: true });
      } else {
        this.uiManager.toast('Chưa có trang nào được sao chép.');
      }
    };
    document.getElementById('btn-del-page').onclick = () => {
      if (this.projectManager.deletePage(this.projectManager.currentPageIndex)) {
        this.syncActivePanelForCurrentPage();
        this.selectObjects([]);
        this.commitChange('Xóa trang', { fullStoryboard: true });
      } else {
        this.uiManager.toast('Dự án cần giữ lại ít nhất 1 trang.');
      }
    };

    document.getElementById('file-asset-input').onchange = async (e) => {
      if (!e.target.files.length) return;
      const imported = await this.assetManager.importFiles(e.target.files, this.importCategory);
      if (imported.compressedCount > 0) {
        const savedMb = (imported.savedBytes / (1024 * 1024)).toFixed(2);
        this.uiManager.toast(`Đã nhập ${imported.length} ảnh (tự nén ${imported.compressedCount} ảnh PNG sang WebP, tiết kiệm ${savedMb} MB).`);
      } else {
        this.uiManager.toast(`Đã nhập ${imported.length} hình ảnh.`);
      }
      this.uiManager.renderLeftSidebar();
      e.target.value = '';
    };

    document.getElementById('file-replace-image').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file || !this.replaceTargetObjId) return;
      const imported = await this.assetManager.importFiles([file], 'characters');
      const obj = this.projectManager.getObjectById(this.replaceTargetObjId);
      if (obj && imported[0]) {
        obj.assetId = imported[0].id;
        obj.name = imported[0].name;
        this.commitChange('Thay ảnh');
      }
      e.target.value = '';
    };

    document.getElementById('file-import-templates').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const list = JSON.parse(await file.text());
        for (const t of list) await this.templateManager.saveCustomTemplate(t);
        this.uiManager.toast(`Đã nhập ${list.length} mẫu.`);
        this.uiManager.renderLeftSidebar();
      } catch (err) {
        alert('Tệp JSON mẫu không hợp lệ.');
      }
      e.target.value = '';
    };
  }

  undo() {
    const prev = this.history.undo();
    if (!prev) return;
    this.projectManager.project = prev;
    this.syncActivePanelForCurrentPage();
    this.selectedIds = [];
    this.renderEngine.render();
    this.uiManager.renderWorkspaceUI({ fullStoryboard: true });
    this._scheduleAutosave();
  }

  redo() {
    const next = this.history.redo();
    if (!next) return;
    this.projectManager.project = next;
    this.syncActivePanelForCurrentPage();
    this.selectedIds = [];
    this.renderEngine.render();
    this.uiManager.renderWorkspaceUI({ fullStoryboard: true });
    this._scheduleAutosave();
  }

  _nudgeSelected(dx, dy) {
    if (!this.selectedIds.length) return;
    let moved = false;
    this.selectedIds.forEach(id => {
      const o = this.projectManager.getObjectById(id);
      if (o && !o.locked) {
        o.x += dx;
        o.y += dy;
        moved = true;
      }
    });
    if (moved) this.commitChange('Dịch chuyển');
  }

  _bindShortcuts() {
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement.tagName;
      const editing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement.isContentEditable;
      const modalOpen = !document.getElementById('modal-overlay').classList.contains('hidden');

      if (e.key === 'F1') {
        e.preventDefault();
        this.openGuideModal();
        return;
      }

      if (modalOpen && this._readerState && this._readerState.mode === 'flip') {
        if (e.key === 'ArrowLeft' && this._readerState.pageIndex > 0) {
          e.preventDefault();
          this._readerState.pageIndex--;
          this._renderReaderModal();
          return;
        }
        if (e.key === 'ArrowRight' && this._readerState.pageIndex < this.projectManager.project.pages.length - 1) {
          e.preventDefault();
          this._readerState.pageIndex++;
          this._renderReaderModal();
          return;
        }
      }

      if (e.key === 'Escape') {
        if (modalOpen) {
          this._readerState = null;
          this._scheduleRevokeLcpUrl(this._lastLcpUrl);
          this._lastLcpUrl = null;
          this.uiManager.closeModal();
        } else if (this.renderEngine.editingTextObj) {
          this.renderEngine.closeInlineEditor();
        } else if (this.renderEngine.knifeMode) {
          this.toggleKnifeMode(false);
        } else if (this.renderEngine.tailPointTargetId) {
          this.renderEngine.stopTailPointMode();
        } else if (this.renderEngine.eyedropperMode) {
          this.renderEngine.stopEyedropper();
          this.uiManager._syncMobileNavActive();
        } else if (this.renderEngine.panMode) {
          this.togglePanMode(false);
        } else if (this.panelFocusMode) {
          this.togglePanelFocusMode(false);
        } else {
          this.renderEngine.editingPolygonId = null;
          this.selectObjects([]);
        }
        return;
      }

      if (e.code === 'Space' && !editing) { this.spacePressed = true; return; }
      if (editing || modalOpen) return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        e.shiftKey ? this.redo() : this.undo();
      } else if (mod && key === 'y') {
        e.preventDefault();
        this.redo();
      } else if (mod && e.shiftKey && key === 's') {
        e.preventDefault();
        this.openExportLcpModal();
      } else if (mod && key === 's') {
        e.preventDefault();
        document.getElementById('btn-save').click();
      } else if (mod && key === 'o') {
        e.preventDefault();
        document.getElementById('btn-open').click();
      } else if (mod && e.altKey && key === 'n') {
        e.preventDefault();
        document.getElementById('btn-new').click();
      } else if (mod && key === 'e') {
        e.preventDefault();
        this.openExportModal();
      } else if (mod && key === 'd') {
        e.preventDefault();
        document.getElementById('btn-duplicate').click();
      } else if (mod && key === 'g') {
        e.preventDefault();
        e.shiftKey ? document.getElementById('btn-ungroup').click() : document.getElementById('btn-group').click();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        document.getElementById('btn-delete').click();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this._nudgeSelected(0, e.shiftKey ? -10 : -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this._nudgeSelected(0, e.shiftKey ? 10 : 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this._nudgeSelected(e.shiftKey ? -10 : -1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this._nudgeSelected(e.shiftKey ? 10 : 1, 0);
      } else if (e.key === ']') {
        if (this.selectedIds.length === 1) {
          e.preventDefault();
          if (this.projectManager.reorderLayer(this.selectedIds[0], mod ? 'front' : 'forward')) {
            this.commitChange('Đưa lớp lên');
          }
        }
      } else if (e.key === '[') {
        if (this.selectedIds.length === 1) {
          e.preventDefault();
          if (this.projectManager.reorderLayer(this.selectedIds[0], mod ? 'back' : 'backward')) {
            this.commitChange('Đưa lớp xuống');
          }
        }
      } else if (!mod && key === 'l') {
        if (this.selectedIds.length) {
          this.selectedIds.forEach(id => {
            const o = this.projectManager.getObjectById(id);
            if (o) o.locked = !o.locked;
          });
          this.commitChange('Khóa/Mở khóa');
        }
      } else if (!mod && key === 'h') {
        if (this.selectedIds.length) {
          this.selectedIds.forEach(id => {
            const o = this.projectManager.getObjectById(id);
            if (o) o.visible = o.visible === false;
          });
          this.commitChange('Ẩn/Hiện đối tượng');
        }
      } else if (!mod && key === 'm') {
        this.togglePanMode();
      } else if (!mod && key === 'k') {
        this.toggleKnifeMode();
      } else if (!mod && key === 'b') {
        this.toggleLockBackgrounds();
      } else if (!mod && key === 'i') {
        this.toggleEyedropper();
      } else if (!mod && key === 'f') {
        this.togglePanelFocusMode();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.cycleActivePanel();
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        document.getElementById('btn-zoom-in').click();
      } else if (e.key === '-') {
        e.preventDefault();
        document.getElementById('btn-zoom-out').click();
      } else if (!mod && key === 'p') {
        this.openPreviewModal('flip');
      } else if (e.key === '?') {
        this.openGuideModal();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.spacePressed = false;
    });

    window.addEventListener('paste', async (e) => {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      const editing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable);
      if (editing) return;

      const dtItems = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const files = dtItems
        .filter(it => it.type && it.type.startsWith('image/'))
        .map(it => it.getAsFile())
        .filter(Boolean);

      if (!files.length) return;
      e.preventDefault();

      const targetCat = ['characters', 'backgrounds', 'objects'].includes(this.uiManager.activeLeftTab)
        ? this.uiManager.activeLeftTab
        : 'characters';
      const imported = await this.assetManager.importFiles(files, targetCat);
      this.uiManager.renderLeftSidebar();
      if (imported[0]) {
        this.addAssetToCanvas(imported[0].id);
      }
      this.uiManager.toast(`Đã dán ${imported.length} ảnh vào khung hiện tại!`);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.comicApp = new ComicCreatorApp();
  window.comicApp.init();
});
