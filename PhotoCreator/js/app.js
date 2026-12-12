// js/app.js
'use strict';

/* ============================================================================
8. APP CONTROLLER
   ============================================================================ */
class AppController {
  constructor() {
    this.storage = new StorageManager();
    this.history = new HistoryManager(40);
    this.imgProc = new ImageProcessor();
    this.doc = null; this.selectedLayerId = null; this.activeTool = 'select'; this.activeTab = 'props';
    this.photoSubTab = 'light'; // 'light' | 'color' | 'tone' | 'detail' | 'filter' | 'style'
    this.curveChannel = 'rgb';
    this.brush = { mode: 'brush', color: '#45D968', size: 16, opacity: 1, softness: 0 };
    this.maskBrush = { mode: 'hide', size: 48, opacity: 1, softness: 12 };
    this.selConfig = { mode: 'rect', tolerance: 32, feather: 4 };
    this.selection = null;
    this.antsOffset = 0;
    this._antsTimer = null;
    this.retouch = { mode: 'clone', size: 44, strength: 65, softness: 50, pickingSource: false, sourceImgPt: null, sourceDocPt: null };
    this.fillCfg = { mode: 'bucket', color1: '#45D968', color2: '#1e3a8a', gradType: 'linear', tolerance: 36, opacity: 1 };
    this.gradDrag = null;
    this.penPath = { points: [], closed: false, fill: '#45D968', stroke: '#ffffff', strokeWidth: 4 };
    this.showGuides = true;
    this.guidesLocked = false;
    this.customFonts = []; this.autoSaveTimer = null; this._editingTextLayer = null;

    this.engine = new CanvasEngine(document.getElementById('main-canvas'), this);
    this.interaction = new InteractionManager(this);
    this.initUI();
    this.renderHome();
  }

  initUI() {
    const helpModal = document.getElementById('help-modal');
    const openHelp = () => helpModal.classList.remove('hidden');
    const closeHelp = () => helpModal.classList.add('hidden');
    document.getElementById('btn-help-home').onclick = openHelp;
    document.getElementById('btn-help-studio').onclick = openHelp;
    document.getElementById('btn-close-help').onclick = closeHelp;
    document.getElementById('btn-close-help-2').onclick = closeHelp;
    helpModal.onclick = (e) => { if (e.target === helpModal) closeHelp(); };
    helpModal.querySelectorAll('.help-tab').forEach(tab => {
      tab.onclick = () => {
        const key = tab.dataset.hp;
        helpModal.querySelectorAll('.help-tab').forEach(t => t.classList.toggle('active', t.dataset.hp === key));
        helpModal.querySelectorAll('.help-pane').forEach(p => p.classList.toggle('hidden', p.dataset.hpPane !== key));
      };
    });

    document.getElementById('btn-create-custom').onclick = () => {
      const w = Utils.clamp(parseInt(document.getElementById('custom-w').value) || 1200, 64, 4096);
      const h = Utils.clamp(parseInt(document.getElementById('custom-h').value) || 800, 64, 4096);
      this.createNewDocument('Thiết kế mới', w, h);
    };
    document.getElementById('btn-home-open-json').onclick = () => document.getElementById('file-json-input').click();
    document.getElementById('btn-home-photo').onclick = () => { this._openPhotoDirectly = true; document.getElementById('file-img-input').click(); };

    document.getElementById('btn-go-home').onclick = () => this.showHome();
    document.getElementById('doc-title').onchange = (e) => { if (this.doc) { this.doc.name = e.target.value.trim() || 'Chưa đặt tên'; this.scheduleAutoSave(); } };
    document.getElementById('btn-undo').onclick = () => this.undo();
    document.getElementById('btn-redo').onclick = () => this.redo();
    const toggleGrid = () => { this.engine.showGrid = !this.engine.showGrid; document.getElementById('btn-grid-toggle').classList.toggle('active', this.engine.showGrid); this.engine.requestRender(); };
    const toggleSafe = () => { this.engine.showSafe = !this.engine.showSafe; document.getElementById('btn-safe-toggle').classList.toggle('active', this.engine.showSafe); this.engine.requestRender(); };
    document.getElementById('btn-grid-toggle').onclick = toggleGrid;
    document.getElementById('btn-ruler-toggle').onclick = () => this.toggleRulers();
    document.getElementById('btn-safe-toggle').onclick = toggleSafe;
    document.getElementById('btn-audit').onclick = () => this.runDesignAudit();
    document.getElementById('btn-save-project').onclick = () => this.saveToDB(true);
    document.getElementById('btn-export-json').onclick = () => this.exportProjectJSON();
    document.getElementById('btn-open-export').onclick = () => this.openExportModal();

    const moreMenu = document.getElementById('more-menu');
    document.getElementById('btn-more-mobile').onclick = (e) => { e.stopPropagation(); moreMenu.classList.toggle('hidden'); };
    document.getElementById('m-grid').onclick = () => { toggleGrid(); moreMenu.classList.add('hidden'); };
    document.getElementById('m-ruler').onclick = () => { this.toggleRulers(); moreMenu.classList.add('hidden'); };
    document.getElementById('m-safe').onclick = () => { toggleSafe(); moreMenu.classList.add('hidden'); };
    document.getElementById('m-audit').onclick = () => { this.runDesignAudit(); moreMenu.classList.add('hidden'); };
    document.getElementById('m-save').onclick = () => { this.saveToDB(true); moreMenu.classList.add('hidden'); };
    document.getElementById('m-json').onclick = () => { this.exportProjectJSON(); moreMenu.classList.add('hidden'); };

    document.getElementById('btn-close-sheet').onclick = () => document.getElementById('rightbar').classList.remove('open', 'expanded');
    document.getElementById('btn-zoom-in').onclick = () => this.engine.setZoom(this.engine.zoom * 1.2);
    document.getElementById('btn-zoom-out').onclick = () => this.engine.setZoom(this.engine.zoom * 0.82);
    document.getElementById('btn-zoom-fit').onclick = () => this.engine.fitToScreen();
    document.getElementById('btn-zoom-100').onclick = () => this.engine.setZoom(1);

    document.querySelectorAll('#leftbar .tool-btn').forEach(b => b.onclick = () => this.setTool(b.dataset.tool));
    document.querySelectorAll('.panel-tab').forEach(t => t.onclick = () => this.switchTab(t.dataset.tab));

    document.getElementById('btn-crop-apply').onclick = () => this.applyCrop();
    document.getElementById('btn-crop-cancel').onclick = () => this.setTool('select');

    const closeTM = () => { document.getElementById('text-modal').classList.add('hidden'); this._editingTextLayer = null; };
    document.getElementById('btn-close-text-modal').onclick = closeTM;
    document.getElementById('btn-cancel-text-modal').onclick = closeTM;
    document.getElementById('btn-apply-text-modal').onclick = () => {
      if (this._editingTextLayer) {
        this._editingTextLayer.text = document.getElementById('modal-text-input').value;
        this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
      }
      closeTM();
    };

    document.getElementById('file-img-input').onchange = (e) => this.handleImageUpload(e);
    document.getElementById('file-json-input').onchange = (e) => this.handleProjectImport(e);
    document.getElementById('file-font-input').onchange = (e) => this.handleFontUpload(e);

    document.getElementById('btn-close-export').onclick = () => document.getElementById('export-modal').classList.add('hidden');
    document.getElementById('exp-quality').oninput = (e) => document.getElementById('exp-q-val').textContent = e.target.value + '%';
    document.getElementById('exp-scale').onchange = () => this.updateExportInfo();
    document.getElementById('exp-scope').onchange = () => this.updateExportInfo();
    document.getElementById('btn-export-run').onclick = () => this.runExport(false);
    document.getElementById('btn-export-print').onclick = () => this.runExport(true);
    document.getElementById('btn-close-audit').onclick = () => document.getElementById('audit-modal').classList.add('hidden');
    document.getElementById('btn-close-audit-2').onclick = () => document.getElementById('audit-modal').classList.add('hidden');

    new ResizeObserver(() => this.engine.resizeViewport()).observe(document.getElementById('stage-wrap'));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.engine.resizeViewport());
  }

  openMobileSheet(tab = 'props') { this.switchTab(tab); if (Utils.isMobile()) document.getElementById('rightbar').classList.add('open'); }
  openTextModal(layer) {
    this._editingTextLayer = layer;
    const ta = document.getElementById('modal-text-input'); ta.value = layer.text || '';
    document.getElementById('text-modal').classList.remove('hidden');
    setTimeout(() => { ta.focus(); ta.select(); }, 50);
  }

  renderQuickActionBar() {
    const bar = document.getElementById('quick-action-bar'), sel = this.getSelectedLayer();
    if (!sel || this.activeTool !== 'select') { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    bar.innerHTML = `
      <button class="primary" id="qa-edit" title="Mở bảng chỉnh sửa"><span class="ms sm">tune</span><span>Chỉnh</span></button>
      ${sel.type === 'text' ? `<button id="qa-txt" title="Sửa nội dung chữ"><span class="ms sm">edit_note</span></button>` : ''}
      <button id="qa-dup" title="Nhân bản"><span class="ms sm">content_copy</span></button>
      <button id="qa-ctr" title="Căn giữa"><span class="ms sm">center_focus_strong</span></button>
      <button id="qa-up" title="Đưa lên trên"><span class="ms sm">arrow_upward</span></button>
      <button id="qa-dn" title="Đưa xuống dưới"><span class="ms sm">arrow_downward</span></button>
      <button id="qa-lk" title="${sel.locked ? 'Mở khóa' : 'Khóa'}"><span class="ms sm">${sel.locked ? 'lock' : 'lock_open'}</span></button>
      <button class="danger" id="qa-del" title="Xóa"><span class="ms sm">delete</span></button>`;
    bar.querySelector('#qa-edit').onclick = () => this.openMobileSheet('props');
    if (bar.querySelector('#qa-txt')) bar.querySelector('#qa-txt').onclick = () => this.openTextModal(sel);
    bar.querySelector('#qa-dup').onclick = () => this.duplicateSelected();
    bar.querySelector('#qa-ctr').onclick = () => { sel.x = Math.round(this.doc.width / 2); sel.y = Math.round(this.doc.height / 2); this.commitChange(); this.engine.requestRender(); Utils.toast('Đã căn giữa'); };
    bar.querySelector('#qa-up').onclick = () => this.reorderSelected(1);
    bar.querySelector('#qa-dn').onclick = () => this.reorderSelected(-1);
    bar.querySelector('#qa-lk').onclick = () => { sel.locked = !sel.locked; this.commitChange(); this.renderQuickActionBar(); this.engine.requestRender(); };
    bar.querySelector('#qa-del').onclick = () => this.deleteSelected();
  }

  renderMobileToolHud() {
    const hud = document.getElementById('mobile-tool-hud');
    if (!hud) return;
    const t = this.activeTool;
    if (!['brush', 'mask', 'retouch', 'selection', 'fill', 'pen', 'eyedropper'].includes(t)) {
      hud.classList.add('hidden'); hud.innerHTML = ''; return;
    }
    hud.classList.remove('hidden');

    if (t === 'eyedropper') {
      hud.innerHTML = `<span style="font-size:12px;font-weight:700;padding:0 6px;">Chạm vào màu nền trên ảnh</span>
        <button class="outline" id="mh-done"><span class="ms sm">close</span> Hủy</button>`;
      hud.querySelector('#mh-done').onclick = () => this.setTool('select');
      return;
    }

    if (t === 'brush') {
      hud.innerHTML = `
        <button class="${this.brush.mode === 'brush' ? 'active' : 'outline'}" id="mh-b1"><span class="ms sm">brush</span></button>
        <button class="${this.brush.mode === 'eraser' ? 'active' : 'outline'}" id="mh-b2"><span class="ms sm">ink_eraser</span></button>
        <input type="color" id="mh-col" value="${this.brush.color}" style="width:32px;height:32px;flex-shrink:0;">
        <input type="range" id="mh-sz" min="2" max="120" value="${this.brush.size}">
        <span class="hud-val" id="mh-sv">${this.brush.size}px</span>
        <span class="hud-sep"></span>
        <button class="outline" id="mh-opt"><span class="ms sm">tune</span></button>
        <button class="primary" id="mh-done"><span class="ms sm">check</span></button>`;
      hud.querySelector('#mh-b1').onclick = () => { this.brush.mode = 'brush'; this.renderMobileToolHud(); this.renderRightPanel(); };
      hud.querySelector('#mh-b2').onclick = () => { this.brush.mode = 'eraser'; this.renderMobileToolHud(); this.renderRightPanel(); };
      hud.querySelector('#mh-col').oninput = (e) => this.brush.color = e.target.value;
      hud.querySelector('#mh-sz').oninput = (e) => { this.brush.size = +e.target.value; hud.querySelector('#mh-sv').textContent = e.target.value + 'px'; };
    } else if (t === 'mask') {
      const mb = this.maskBrush;
      hud.innerHTML = `
        <button class="${mb.mode === 'hide' ? 'active' : 'outline'}" id="mh-m1">Ẩn (Đen)</button>
        <button class="${mb.mode === 'reveal' ? 'active' : 'outline'}" id="mh-m2">Hiện (Trắng)</button>
        <input type="range" id="mh-sz" min="4" max="240" value="${mb.size}">
        <span class="hud-val" id="mh-sv">${mb.size}px</span>
        <button class="outline" id="mh-opt"><span class="ms sm">tune</span></button>
        <button class="primary" id="mh-done"><span class="ms sm">check</span></button>`;
      hud.querySelector('#mh-m1').onclick = () => { mb.mode = 'hide'; this.renderMobileToolHud(); this.renderRightPanel(); };
      hud.querySelector('#mh-m2').onclick = () => { mb.mode = 'reveal'; this.renderMobileToolHud(); this.renderRightPanel(); };
      hud.querySelector('#mh-sz').oninput = (e) => { mb.size = +e.target.value; hud.querySelector('#mh-sv').textContent = e.target.value + 'px'; };
    } else if (t === 'retouch') {
      const rt = this.retouch;
      hud.innerHTML = `
        <select id="mh-rt" style="width:94px;height:36px;padding:0 6px;font-size:12.5px;flex-shrink:0;">
          <option value="clone" ${rt.mode === 'clone' ? 'selected' : ''}>Clone</option>
          <option value="dodge" ${rt.mode === 'dodge' ? 'selected' : ''}>Dodge</option>
          <option value="burn" ${rt.mode === 'burn' ? 'selected' : ''}>Burn</option>
          <option value="blur" ${rt.mode === 'blur' ? 'selected' : ''}>Blur</option>
          <option value="smudge" ${rt.mode === 'smudge' ? 'selected' : ''}>Smudge</option>
        </select>
        ${rt.mode === 'clone' ? `<button class="${rt.pickingSource ? 'primary' : 'outline'}" id="mh-pick"><span class="ms sm">my_location</span> Mẫu</button>` : ''}
        <input type="range" id="mh-sz" min="6" max="200" value="${rt.size}">
        <span class="hud-val" id="mh-sv">${rt.size}px</span>
        <button class="outline" id="mh-opt"><span class="ms sm">tune</span></button>
        <button class="primary" id="mh-done"><span class="ms sm">check</span></button>`;
      hud.querySelector('#mh-rt').onchange = (e) => { rt.mode = e.target.value; rt.pickingSource = false; this.renderMobileToolHud(); this.renderRightPanel(); this.engine.requestRender(); };
      if (hud.querySelector('#mh-pick')) hud.querySelector('#mh-pick').onclick = () => { rt.pickingSource = !rt.pickingSource; this.renderMobileToolHud(); Utils.toast('Chạm vào vùng muốn lấy mẫu trên ảnh'); };
      hud.querySelector('#mh-sz').oninput = (e) => { rt.size = +e.target.value; hud.querySelector('#mh-sv').textContent = e.target.value + 'px'; };
    } else if (t === 'selection') {
      const sc = this.selConfig, hasSel = !!this.selection;
      hud.innerHTML = `
        <select id="mh-sm" style="width:96px;height:36px;padding:0 6px;font-size:12.5px;flex-shrink:0;">
          <option value="rect" ${sc.mode === 'rect' ? 'selected' : ''}>Marquee</option>
          <option value="ellipse" ${sc.mode === 'ellipse' ? 'selected' : ''}>Elip</option>
          <option value="lasso" ${sc.mode === 'lasso' ? 'selected' : ''}>Lasso</option>
          <option value="wand" ${sc.mode === 'wand' ? 'selected' : ''}>Wand</option>
        </select>
        <button class="primary" id="mh-keep" ${hasSel ? '' : 'disabled'}>Giữ</button>
        <button class="outline" id="mh-hide" ${hasSel ? '' : 'disabled'}>Xóa</button>
        <button class="outline" id="mh-opt"><span class="ms sm">tune</span></button>
        <button class="outline" id="mh-done"><span class="ms sm">close</span></button>`;
      hud.querySelector('#mh-sm').onchange = (e) => { sc.mode = e.target.value; this.renderMobileToolHud(); this.renderRightPanel(); };
      hud.querySelector('#mh-keep').onclick = () => this.applySelectionToMask(true);
      hud.querySelector('#mh-hide').onclick = () => this.applySelectionToMask(false);
    } else if (t === 'fill') {
      const fc = this.fillCfg;
      hud.innerHTML = `
        <button class="${fc.mode === 'bucket' ? 'active' : 'outline'}" id="mh-f1">Bucket</button>
        <button class="${fc.mode === 'gradient' ? 'active' : 'outline'}" id="mh-f2">Gradient</button>
        <input type="color" id="mh-c1" value="${fc.color1}" style="width:32px;height:32px;flex-shrink:0;">
        ${fc.mode === 'gradient' ? `<input type="color" id="mh-c2" value="${fc.color2}" style="width:32px;height:32px;flex-shrink:0;">` : ''}
        <button class="outline" id="mh-opt"><span class="ms sm">tune</span></button>
        <button class="primary" id="mh-done"><span class="ms sm">check</span></button>`;
      hud.querySelector('#mh-f1').onclick = () => { fc.mode = 'bucket'; this.renderMobileToolHud(); this.renderRightPanel(); };
      hud.querySelector('#mh-f2').onclick = () => { fc.mode = 'gradient'; this.renderMobileToolHud(); this.renderRightPanel(); };
      hud.querySelector('#mh-c1').oninput = (e) => fc.color1 = e.target.value;
      if (hud.querySelector('#mh-c2')) hud.querySelector('#mh-c2').oninput = (e) => fc.color2 = e.target.value;
    } else if (t === 'pen') {
      const n = this.penPath.points.length;
      hud.innerHTML = `
        <span class="hud-val">${n} đ</span>
        <button class="primary" id="mh-ps" ${n >= 2 ? '' : 'disabled'}>Tạo Shape</button>
        <button class="outline" id="mh-pu" ${n > 0 ? '' : 'disabled'}><span class="ms sm">undo</span></button>
        <button class="outline" id="mh-opt"><span class="ms sm">tune</span></button>
        <button class="outline" id="mh-done"><span class="ms sm">close</span></button>`;
      hud.querySelector('#mh-ps').onclick = () => this.commitPenToShape();
      hud.querySelector('#mh-pu').onclick = () => { this.penPath.points.pop(); this.penPath.closed = false; this.renderMobileToolHud(); this.renderRightPanel(); this.engine.requestRender(); };
    }

    if (hud.querySelector('#mh-opt')) hud.querySelector('#mh-opt').onclick = () => this.openMobileSheet('props');
    if (hud.querySelector('#mh-done')) hud.querySelector('#mh-done').onclick = () => this.setTool('select');
  }

  reorderSelected(dir) {
    const idx = this.doc.layers.findIndex(l => l.id === this.selectedLayerId), t = idx + dir;
    if (idx === -1 || t < 0 || t >= this.doc.layers.length) return;
    [this.doc.layers[idx], this.doc.layers[t]] = [this.doc.layers[t], this.doc.layers[idx]];
    this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
  }

  async renderHome() {
    const presetEl = document.getElementById('home-presets'); presetEl.innerHTML = '';
    PRESET_SIZES.forEach(p => {
      const card = document.createElement('button'); card.className = 'preset-card';
      card.innerHTML = `<div class="preset-ico"><span class="ms">${p.ico}</span></div><div><strong>${p.name}</strong><span>${p.desc}</span></div>`;
      card.onclick = () => this.createNewDocument(p.name, p.w, p.h);
      presetEl.appendChild(card);
    });

    const tplCountEl = document.getElementById('template-count');
    if (tplCountEl) tplCountEl.textContent = TEMPLATES.length;
    const cats = ['Tất cả', ...new Set(TEMPLATES.map(t => t.category))];
    const catEl = document.getElementById('template-cats'); catEl.innerHTML = '';
    let activeCat = 'Tất cả';
    const renderTpls = () => {
      const grid = document.getElementById('home-templates'); grid.innerHTML = '';
      TEMPLATES.filter(t => activeCat === 'Tất cả' || t.category === activeCat).forEach(tpl => {
        const card = document.createElement('div'); card.className = 'tpl-card';
        card.innerHTML = `<div class="tpl-thumb"><img src="${this.renderMiniPreview(tpl)}" alt="${tpl.name}"><span class="tpl-badge">${tpl.category}</span></div>
          <div class="tpl-info"><strong>${tpl.name}</strong><span style="font-size:11px;color:var(--text-2);font-weight:700;">${tpl.width} × ${tpl.height} • ${tpl.layers.length} layers</span></div>`;
        card.style.cursor = 'pointer';
        card.onclick = () => this.openTemplate(tpl);
        grid.appendChild(card);
      });
    };
    cats.forEach(c => {
      const chip = document.createElement('button'); chip.className = 'chip' + (c === activeCat ? ' active' : ''); chip.textContent = c;
      chip.onclick = () => { activeCat = c; catEl.querySelectorAll('.chip').forEach(x => x.classList.toggle('active', x.textContent === c)); renderTpls(); };
      catEl.appendChild(chip);
    });
    renderTpls();

    const projEl = document.getElementById('home-projects'); projEl.innerHTML = '';
    try {
      const list = await this.storage.listProjects();
      document.getElementById('recent-count').textContent = `${list.length} dự án`;
      if (!list.length) { projEl.innerHTML = `<div style="color:var(--text-2);font-size:12.5px;">Chưa có dự án nào được lưu.</div>`; return; }
      list.forEach(p => {
        const card = document.createElement('div'); card.className = 'proj-card';
        card.innerHTML = `<div class="proj-thumb">${p.thumbnail ? `<img src="${p.thumbnail}" alt="">` : ''}</div>
          <div class="proj-info">
            <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.name}</strong>
            <span style="font-size:11px;color:var(--text-2)">${p.width}×${p.height}</span>
            <div class="proj-actions">
              <button class="primary" style="flex:1;padding:5px 8px;font-size:12px;"><span class="ms sm">open_in_new</span> Mở</button>
              <button class="outline icon-btn" style="width:32px;height:32px;" title="Nhân bản"><span class="ms sm">content_copy</span></button>
              <button class="danger icon-btn" style="width:32px;height:32px;" title="Xóa"><span class="ms sm">delete</span></button>
            </div>
          </div>`;
        const btns = card.querySelectorAll('button');
        btns[0].onclick = () => this.loadDocument(p);
        btns[1].onclick = async () => { const c = Utils.deepClone(p); c.id = Utils.uid(); c.name += ' (Copy)'; await this.storage.saveProject(c); this.renderHome(); };
        btns[2].onclick = async () => { if (confirm(`Xóa "${p.name}"?`)) { await this.storage.deleteProject(p.id); this.renderHome(); } };
        projEl.appendChild(card);
      });
    } catch { projEl.innerHTML = `<div style="color:var(--text-2);font-size:12px;">IndexedDB không khả dụng — dùng Lưu/Mở file .json.</div>`; }
  }

  renderMiniPreview(docLike) {
    const c = document.createElement('canvas'), s = Math.min(320 / docLike.width, 200 / docLike.height);
    c.width = Math.max(1, Math.round(docLike.width * s)); c.height = Math.max(1, Math.round(docLike.height * s));
    const ctx = c.getContext('2d'); ctx.scale(s, s);
    this.engine.renderDocumentToContext(ctx, docLike, { forExport: false });
    return c.toDataURL('image/jpeg', 0.78);
  }

  showHome() { if (this.doc) this.saveToDB(false); document.getElementById('studio-view').classList.add('hidden'); document.getElementById('home-view').classList.remove('hidden'); this.renderHome(); }
  showStudio() { document.getElementById('home-view').classList.add('hidden'); document.getElementById('studio-view').classList.remove('hidden'); this.engine.resizeViewport(); setTimeout(() => this.engine.fitToScreen(), 30); }

  toggleRulers() {
    this.engine.showRulers = !this.engine.showRulers;
    document.getElementById('btn-ruler-toggle')?.classList.toggle('active', this.engine.showRulers);
    this.renderRightPanel();
    this.engine.requestRender();
    Utils.toast(this.engine.showRulers ? 'Đã bật Thước đo — kéo từ thanh thước để tạo Đường gióng' : 'Đã tắt Thước đo');
  }

  createNewDocument(name, width, height) { this.loadDocument({ id: Utils.uid(), name: name || 'Thiết kế mới', width, height, bg: { type: 'solid', color: '#ffffff' }, layers: [], guides: [], updatedAt: Date.now() }); }
  openTemplate(tpl) { const d = Utils.deepClone(tpl); d.id = Utils.uid(); d.layers.forEach(l => l.id = Utils.uid()); d.guides = []; this.loadDocument(d); }
  loadDocument(doc) {
    this.imgProc.clearProcessedCache();
    this.engine.clearLayerCaches();
    this.clearSelection();
    this.doc = Utils.deepClone(doc);
    if (!Array.isArray(this.doc.guides)) this.doc.guides = [];
    this.selectedLayerId = null;
    document.getElementById('doc-title').value = this.doc.name;
    this.history.reset(this.doc); this.updateUndoRedoUI(); this.showStudio(); this.setTool('select');
    this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
  }
  commitChange() { if (!this.doc) return; this.history.push(this.doc); this.updateUndoRedoUI(); this.scheduleAutoSave(); }
  undo() { const p = this.history.undo(); if (!p) return; this.doc = p; if (!this.doc.layers.find(l => l.id === this.selectedLayerId)) this.selectedLayerId = null; this.updateUndoRedoUI(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender(); }
  redo() { const n = this.history.redo(); if (!n) return; this.doc = n; this.updateUndoRedoUI(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender(); }
  updateUndoRedoUI() { document.getElementById('btn-undo').disabled = !this.history.canUndo(); document.getElementById('btn-redo').disabled = !this.history.canRedo(); }

  scheduleAutoSave() {
    document.getElementById('save-dot')?.classList.add('saving');
    clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => this.saveToDB(false), 1200);
  }
  async saveToDB(notify = false) {
    if (!this.doc) return;
    try {
      const s = Utils.deepClone(this.doc); s.thumbnail = this.renderMiniPreview(this.doc);
      await this.storage.saveProject(s);
      document.getElementById('save-dot')?.classList.remove('saving');
      if (notify) Utils.toast('Đã lưu dự án');
    } catch { if (notify) Utils.toast('Lỗi lưu cục bộ — hãy xuất .json'); }
  }
  exportProjectJSON() {
    const blob = new Blob([JSON.stringify(this.doc, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${(this.doc.name || 'project').replace(/[^\w\-\u00C0-\u1EF9 ]+/g, '_')}.fcs.json`;
    a.click(); URL.revokeObjectURL(a.href); Utils.toast('Đã tải file dự án .fcs.json');
  }
  handleProjectImport(e) {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const p = JSON.parse(r.result); if (!p.width || !p.height || !Array.isArray(p.layers)) throw 0; p.id = p.id || Utils.uid(); this.loadDocument(p); Utils.toast('Đã mở dự án'); } catch { Utils.toast('File dự án không hợp lệ'); } };
    r.readAsText(f);
  }

  setTool(tool) {
    this.activeTool = tool;
    this.engine.cursor.visible = false;
    this.engine.canvas.style.cursor = 'default';
    document.querySelectorAll('#leftbar .tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === tool));
    document.getElementById('crop-bar').classList.toggle('hidden', tool !== 'crop');

    if (tool === 'image') { this._openPhotoDirectly = false; document.getElementById('file-img-input').click(); this.activeTool = 'select'; this.syncToolBtn(); return; }
    if (tool === 'text') { this.addTextLayer('rounded'); this.activeTool = 'select'; this.syncToolBtn(); return; }
    if (tool === 'shape') { this.openMobileSheet('elements'); this.activeTool = 'select'; this.syncToolBtn(); return; }
    if (tool === 'bg') { this.openMobileSheet('canvas'); this.activeTool = 'select'; this.syncToolBtn(); return; }
    if (tool === 'layers') { this.openMobileSheet('layers'); this.activeTool = 'select'; this.syncToolBtn(); return; }
    if (tool === 'mask') {
      const sel = this.getSelectedLayer();
      if (!sel || sel.type === 'drawing') {
        Utils.toast('Hãy chọn 1 Layer ảnh, chữ hoặc hình để tạo Mask');
        this.activeTool = 'select'; this.syncToolBtn(); this.renderMobileToolHud(); return;
      }
      if (!sel.mask) { sel.mask = { enabled: true, inverted: false, strokes: [] }; this.commitChange(); }
      else sel.mask.enabled = true;
    }
    // Trên mobile: ẩn bảng lớn khi dùng công cụ vẽ/chỉnh trực tiếp để giữ toàn màn hình Canvas, dùng thanh nổi phía trên
    if (['brush', 'selection', 'retouch', 'fill', 'pen', 'mask'].includes(tool)) {
      if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded');
      else this.switchTab('props');
    }
    if (tool === 'crop') {
      document.getElementById('rightbar').classList.remove('open', 'expanded');
      this.engine.cropRect = { x: Math.round(this.doc.width * 0.1), y: Math.round(this.doc.height * 0.1), w: Math.round(this.doc.width * 0.8), h: Math.round(this.doc.height * 0.8) };
    } else this.engine.cropRect = null;

    this.renderMobileToolHud(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
  }
  syncToolBtn() { document.querySelectorAll('#leftbar .tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === this.activeTool)); }
  switchTab(tab) { this.activeTab = tab; document.querySelectorAll('.panel-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab)); this.renderRightPanel(); }
  getSelectedLayer() { return this.doc && this.selectedLayerId ? this.doc.layers.find(l => l.id === this.selectedLayerId) || null : null; }
  selectLayer(id) { this.selectedLayerId = id; this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender(); }

  addTextLayer(presetKey = 'rounded') {
    const p = TEXT_PRESETS[presetKey] || TEXT_PRESETS.rounded;
    const layer = {
      id: Utils.uid(), type: 'text', name: 'Văn bản', text: 'Chạm đúp để sửa chữ',
      x: Math.round(this.doc.width / 2), y: Math.round(this.doc.height / 2),
      width: Math.round(Math.min(this.doc.width * 0.78, 620)), height: 110,
      rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, flipX: false, flipY: false,
      fontSize: Math.round(Math.max(36, Math.min(84, this.doc.width / 15))),
      fontFamily: p.fontFamily, fontWeight: p.fontWeight, fontStyle: 'normal', underline: false, align: 'center', lineHeight: 1.25,
      color: p.color === '#FFFFFF' && this.doc.bg?.color === '#ffffff' ? '#111827' : p.color,
      gradientEnd: p.gradientEnd || '', strokeColor: p.strokeColor || '#000000', strokeWidth: p.strokeWidth || 0,
      shadowColor: p.shadowColor || 'rgba(0,0,0,0.5)', shadowBlur: p.shadowBlur || 0, shadowX: p.shadowX || 0, shadowY: p.shadowY || 0, bgHighlight: p.bgHighlight || ''
    };
    this.doc.layers.push(layer); this.selectedLayerId = layer.id;
    this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
    if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded');
  }

  addShapeLayer(shapeType) {
    const sz = Math.round(Math.min(this.doc.width, this.doc.height) * 0.32);
    const layer = {
      id: Utils.uid(), type: 'shape', name: ShapeEngine.SHAPES.find(s => s.id === shapeType)?.label || 'Hình khối', shapeType,
      x: Math.round(this.doc.width / 2), y: Math.round(this.doc.height / 2),
      width: sz, height: shapeType === 'line' || shapeType === 'dashed' ? 24 : sz, radius: 24,
      rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, flipX: false, flipY: false,
      fill: '#4F9CF9', gradientEnd: '', stroke: '#ffffff', strokeWidth: shapeType === 'line' || shapeType === 'dashed' ? 6 : 0,
      shadowBlur: 0, shadowColor: 'rgba(0,0,0,0.4)', shadowY: 4
    };
    this.doc.layers.push(layer); this.selectedLayerId = layer.id;
    this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
    if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded');
  }

  ensureDrawingLayer() {
    const sel = this.getSelectedLayer();
    if (sel && sel.type === 'drawing' && !sel.locked) return sel;
    const ex = [...this.doc.layers].reverse().find(l => l.type === 'drawing' && !l.locked);
    if (ex) { this.selectedLayerId = ex.id; return ex; }
    const l = { id: Utils.uid(), type: 'drawing', name: 'Nét vẽ', x: this.doc.width / 2, y: this.doc.height / 2, width: this.doc.width, height: this.doc.height, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, strokes: [] };
    this.doc.layers.push(l); this.selectedLayerId = l.id; return l;
  }

  handleImageUpload(e) {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const proc = async (url, name) => {
      try {
        const img = await this.imgProc.loadImage(url);
        if (this._openPhotoDirectly || !this.doc) {
          const maxPixels = 2048 * 2048, maxSide = 8192;
          let w = img.naturalWidth, h = img.naturalHeight, s = 1;
          if (w * h > maxPixels) s = Math.min(s, Math.sqrt(maxPixels / (w * h)));
          if (Math.max(w, h) * s > maxSide) s = Math.min(s, maxSide / Math.max(w, h));
          w = Math.max(1, Math.round(w * s));
          h = Math.max(1, Math.round(h * s));
          this.createNewDocument(name.replace(/\.[^.]+$/, ''), w, h); this._openPhotoDirectly = false;
        }
        const sc = Math.min((this.doc.width * 0.85) / img.naturalWidth, (this.doc.height * 0.85) / img.naturalHeight, 1);
        const l = {
          id: Utils.uid(), type: 'image', name: name || 'Hình ảnh', src: url,
          x: Math.round(this.doc.width / 2), y: Math.round(this.doc.height / 2),
          width: Math.round(img.naturalWidth * sc), height: Math.round(img.naturalHeight * sc),
          rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, flipX: false, flipY: false, compareOriginal: false,
          adjustments: Utils.defaultAdjustments()
        };
        this.doc.layers.push(l); this.selectedLayerId = l.id;
        this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender(); Utils.toast('Đã thêm ảnh');
      } catch { Utils.toast('Không thể đọc file ảnh'); }
    };
    const r = new FileReader();
    if (f.type === 'image/svg+xml' || f.name.endsWith('.svg')) { r.onload = () => proc('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Utils.sanitizeSVG(r.result)), f.name); r.readAsText(f); }
    else { r.onload = () => proc(r.result, f.name); r.readAsDataURL(f); }
  }

  async handleFontUpload(e) {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const buf = await f.arrayBuffer(), name = f.name.replace(/\.[^.]+$/, '').replace(/[^\w\-\u00C0-\u1EF9 ]+/g, '');
      const ff = new FontFace(name, buf); await ff.load(); document.fonts.add(ff);
      if (!this.customFonts.includes(name)) this.customFonts.push(name);
      const sel = this.getSelectedLayer();
      if (sel && sel.type === 'text') { sel.fontFamily = `"${name}", sans-serif`; this.commitChange(); this.engine.requestRender(); }
      this.renderRightPanel(); Utils.toast(`Đã nhập font: ${name}`);
    } catch { Utils.toast('Lỗi nạp font'); }
  }

  applyCrop() {
    const cr = this.engine.cropRect; if (!cr) return;
    this.doc.width = Math.max(64, Math.round(cr.w)); this.doc.height = Math.max(64, Math.round(cr.h));
    this.doc.layers.forEach(l => { l.x -= cr.x; l.y -= cr.y; });
    this.commitChange(); this.setTool('select'); this.engine.fitToScreen(); Utils.toast(`Đã cắt: ${this.doc.width}×${this.doc.height}`);
  }

  resizeAndReflow(nw, nh) {
    const sx = nw / this.doc.width, sy = nh / this.doc.height, su = Math.min(sx, sy);
    this.doc.width = nw; this.doc.height = nh;
    this.doc.layers.forEach(l => {
      l.x = Math.round(l.x * sx); l.y = Math.round(l.y * sy);
      if (l.type !== 'drawing') {
        l.width = Math.max(20, Math.round(l.width * su)); l.height = Math.max(20, Math.round(l.height * su));
        if (l.type === 'text') l.fontSize = Math.max(12, Math.round((l.fontSize || 48) * su));
      }
    });
    this.commitChange(); this.engine.fitToScreen(); this.renderRightPanel(); Utils.toast(`Đã đổi cỡ: ${nw}×${nh}`);
  }

  duplicateSelected() {
    const sel = this.getSelectedLayer(); if (!sel) return;
    const c = Utils.deepClone(sel); c.id = Utils.uid(); c.name += ' (Copy)'; c.x += 24; c.y += 24;
    this.doc.layers.push(c); this.selectedLayerId = c.id;
    this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
  }
  deleteSelected() {
    const idx = this.doc.layers.findIndex(l => l.id === this.selectedLayerId); if (idx === -1) return;
    if (this.doc.layers[idx].locked) { Utils.toast('Layer đang bị khóa'); return; }
    this.doc.layers.splice(idx, 1); this.selectedLayerId = null;
    this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
  }

  runDesignAudit() {
    const out = document.getElementById('audit-results'); out.innerHTML = '';
    const issues = [], bgHex = this.doc.bg?.type === 'solid' ? this.doc.bg.color : (this.doc.bg?.color || '#ffffff');
    this.doc.layers.forEach(l => {
      if (!l.visible) return;
      if (l.type !== 'drawing' && (l.x - l.width / 2 < -20 || l.x + l.width / 2 > this.doc.width + 20 || l.y - l.height / 2 < -20 || l.y + l.height / 2 > this.doc.height + 20))
        issues.push(`Layer "${l.name}" đang vượt mép Canvas.`);
      if (l.type === 'text') {
        if ((l.fontSize || 0) < Math.max(14, this.doc.width * 0.015)) issues.push(`Chữ "${l.name}" (${l.fontSize}px) khá nhỏ.`);
        const ratio = Utils.contrastRatio(l.color || '#000', bgHex);
        if (ratio < 3.5 && !l.strokeWidth && !l.bgHighlight) issues.push(`Chữ "${l.name}" tương phản thấp với nền (${ratio.toFixed(1)}:1).`);
      }
    });
    out.innerHTML = issues.length ? issues.map(t => `<div class="audit-item warn">⚠ ${t}</div>`).join('') : `<div class="audit-item ok">✓ Bố cục, kích thước chữ và độ tương phản ổn định.</div>`;
    document.getElementById('audit-modal').classList.remove('hidden');
  }

  openExportModal() {
    const sel = this.getSelectedLayer();
    const canExportLayer = !!(sel && sel.type !== 'adjustment');
    const scEl = document.getElementById('exp-scope');
    scEl.querySelector('option[value="layer"]').disabled = !canExportLayer;
    if (!canExportLayer && scEl.value === 'layer') scEl.value = 'canvas';
    this.updateExportInfo();
    document.getElementById('export-modal').classList.remove('hidden');
  }

  getLayerExportBounds(layer) {
    const st = layer.style || {};
    const pad = Math.ceil(Math.max(st.glowBlur || 0, (st.shadowBlur || 0) + Math.max(Math.abs(st.shadowX || 0), Math.abs(st.shadowY || 0)), st.strokeWidth || 0));
    const hw = layer.width / 2 + pad, hh = layer.height / 2 + pad;
    const rad = Utils.degToRad(layer.rotation || 0);
    const cos = Math.abs(Math.cos(rad)), sin = Math.abs(Math.sin(rad));
    const sx = Math.abs(Math.tan(Utils.degToRad(layer.skewX || 0)));
    const sy = Math.abs(Math.tan(Utils.degToRad(layer.skewY || 0)));
    const effW = hw + hh * sx, effH = hh + hw * sy;
    return {
      width: Math.max(1, Math.ceil((effW * cos + effH * sin) * 2)),
      height: Math.max(1, Math.ceil((effW * sin + effH * cos) * 2))
    };
  }

  updateExportInfo() {
    const s = parseFloat(document.getElementById('exp-scale').value), sc = document.getElementById('exp-scope').value, sel = this.getSelectedLayer();
    const b = (sc === 'layer' && sel && sel.type !== 'adjustment') ? this.getLayerExportBounds(sel) : { width: this.doc.width, height: this.doc.height };
    const w = Math.round(b.width * s), h = Math.round(b.height * s);
    document.getElementById('exp-info').textContent = `Đầu ra: ${w} × ${h} px • Xử lý pixel độ phân giải gốc, không watermark.`;
  }

  async preloadDocumentAssets() {
    const tasks = [];
    for (const l of (this.doc?.layers || [])) {
      if (l.type === 'image' && l.src && !this.imgProc.imageCache.has(l.src)) {
        tasks.push(this.imgProc.loadImage(l.src).catch(() => {}));
      }
      if (l.mask?.baseDataUrl && !this.imgProc.imageCache.has(l.mask.baseDataUrl)) {
        tasks.push(this.imgProc.loadImage(l.mask.baseDataUrl).catch(() => {}));
      }
    }
    if (tasks.length) await Promise.all(tasks);
  }

  async runExport(printMode = false) {
    const fmt = document.getElementById('exp-format').value, sc = document.getElementById('exp-scope').value;
    const s = parseFloat(document.getElementById('exp-scale').value), q = parseInt(document.getElementById('exp-quality').value) / 100;
    const isJpeg = fmt === 'image/jpeg';
    const trans = !isJpeg && (document.getElementById('exp-transparent').checked || this.doc.bg?.type === 'transparent');

    await this.preloadDocumentAssets();

    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    if (sc === 'layer') {
      const sel = this.getSelectedLayer();
      if (!sel || sel.type === 'adjustment') { Utils.toast('Hãy chọn 1 Layer hình ảnh, chữ hoặc hình khối'); return; }
      const b = this.getLayerExportBounds(sel);
      c.width = Math.max(1, Math.round(b.width * s));
      c.height = Math.max(1, Math.round(b.height * s));
      if (isJpeg) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.scale(s, s);
      ctx.translate(b.width / 2 - sel.x, b.height / 2 - sel.y);
      const cloneDoc = { ...this.doc, layers: this.doc.layers.map(l => l.id === sel.id ? { ...l, visible: true } : l) };
      this.engine.renderDocumentToContext(ctx, cloneDoc, { transparentBg: true, onlyLayerId: sel.id, forExport: true, exportScale: s });
    } else {
      c.width = Math.max(1, Math.round(this.doc.width * s));
      c.height = Math.max(1, Math.round(this.doc.height * s));
      if (isJpeg) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.scale(s, s);
      this.engine.renderDocumentToContext(ctx, this.doc, { transparentBg: trans, forExport: true, exportScale: s });
    }

    const url = c.toDataURL(fmt, q);
    if (printMode) {
      const img = document.getElementById('print-img'); img.src = url;
      img.onload = () => window.print();
      document.getElementById('export-modal').classList.add('hidden');
      return;
    }
    const a = document.createElement('a'); a.href = url;
    a.download = `${(this.doc.name || 'design').replace(/[^\w\-\u00C0-\u1EF9 ]+/g, '_')}.${fmt.split('/')[1]}`;
    a.click();
    document.getElementById('export-modal').classList.add('hidden');
    Utils.toast(`Đã xuất ảnh (${c.width}×${c.height})`);
  }

  /* ---------- SELECTION, MAGIC WAND & CHROMA KEY ---------- */
  setSelection(sel) {
    this.selection = sel;
    clearInterval(this._antsTimer);
    if (sel) {
      this._antsTimer = setInterval(() => {
        if (document.hidden) return;
        this.antsOffset = (this.antsOffset + 2) % 24;
        this.engine.requestOverlayRender();
      }, Utils.isMobile() ? 200 : 120);
    }
    this.engine.requestRender();
  }

  clearSelection() {
    this.selection = null;
    clearInterval(this._antsTimer);
    this._antsTimer = null;
    this.renderRightPanel();
    this.engine.requestRender();
  }

  runMagicWand(docX, docY) {
    const doc = this.doc;
    if (docX < 0 || docY < 0 || docX >= doc.width || docY >= doc.height) return;
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(doc.width, doc.height));
    const sw = Math.max(1, Math.round(doc.width * scale)), sh = Math.max(1, Math.round(doc.height * scale));
    const sx = Utils.clamp(Math.floor(docX * scale), 0, sw - 1);
    const sy = Utils.clamp(Math.floor(docY * scale), 0, sh - 1);

    // Lấy mẫu từ layer đang chọn (nếu là ảnh) hoặc toàn bộ canvas
    const sel = this.getSelectedLayer();
    const samp = document.createElement('canvas'); samp.width = sw; samp.height = sh;
    const sCtx = samp.getContext('2d', { willReadFrequently: true });
    sCtx.scale(scale, scale);
    this.engine.renderDocumentToContext(sCtx, doc, {
      transparentBg: !!(sel && sel.type === 'image'),
      onlyLayerId: sel && sel.type === 'image' ? sel.id : null,
      forExport: false
    });

    const data = sCtx.getImageData(0, 0, sw, sh).data;
    const startIdx = (sy * sw + sx) * 4;
    const sr = data[startIdx], sg = data[startIdx + 1], sb = data[startIdx + 2], sa = data[startIdx + 3];
    const tol = this.selConfig.tolerance * 2.55;
    const tolSq = tol * tol * 3;

    const visited = new Uint8Array(sw * sh);
    const queue = new Int32Array(sw * sh);
    let head = 0, tail = 0;
    queue[tail++] = sy * sw + sx;
    visited[sy * sw + sx] = 1;

    // Tạo mask trắng (vùng chọn) & overlay xanh bán trong suốt
    const maskC = document.createElement('canvas'); maskC.width = sw; maskC.height = sh;
    const mCtx = maskC.getContext('2d'), mImg = mCtx.createImageData(sw, sh), md = mImg.data;
    const ovC = document.createElement('canvas'); ovC.width = sw; ovC.height = sh;
    const oCtx = ovC.getContext('2d'), oImg = oCtx.createImageData(sw, sh), od = oImg.data;

    let count = 0;
    while (head < tail) {
      const p = queue[head++];
      const x = p % sw, y = (p - x) / sw;
      const i = p * 4;
      md[i] = 255; md[i + 1] = 255; md[i + 2] = 255; md[i + 3] = 255;
      od[i] = 69; od[i + 1] = 217; od[i + 2] = 104; od[i + 3] = 95;
      count++;

      const neighbors = [];
      if (x > 0) neighbors.push(p - 1);
      if (x < sw - 1) neighbors.push(p + 1);
      if (y > 0) neighbors.push(p - sw);
      if (y < sh - 1) neighbors.push(p + sw);
      for (const np of neighbors) {
        if (visited[np]) continue;
        const ni = np * 4;
        const dr = data[ni] - sr, dg = data[ni + 1] - sg, db = data[ni + 2] - sb, da = data[ni + 3] - sa;
        if (dr * dr + dg * dg + db * db + da * da <= tolSq) {
          visited[np] = 1;
          queue[tail++] = np;
        }
      }
    }
    mCtx.putImageData(mImg, 0, 0);
    oCtx.putImageData(oImg, 0, 0);

    this.setSelection({ type: 'wand', maskCanvas: maskC, overlayCanvas: ovC, inverted: false });
    this.renderRightPanel();
    Utils.toast(`Magic Wand: đã chọn ${Math.round((count / (sw * sh)) * 100)}% diện tích`);
  }

  applySelectionToMask(keepInside = true) {
    const selLayer = this.getSelectedLayer();
    if (!selLayer || selLayer.type === 'drawing') { Utils.toast('Hãy chọn 1 Layer để áp dụng vùng chọn'); return; }
    if (!this.selection) { Utils.toast('Chưa có vùng chọn nào'); return; }

    // 1. Tạo mask vùng chọn trong tọa độ Document (kèm Feather)
    const maxDoc = 1024, dScale = Math.min(1, maxDoc / Math.max(this.doc.width, this.doc.height));
    const dw = Math.max(1, Math.round(this.doc.width * dScale)), dh = Math.max(1, Math.round(this.doc.height * dScale));
    const docMask = document.createElement('canvas'); docMask.width = dw; docMask.height = dh;
    const dCtx = docMask.getContext('2d');
    const feather = (this.selConfig.feather || 0) * dScale;
    if (feather > 0) dCtx.filter = `blur(${feather}px)`;

    const s = this.selection;
    dCtx.fillStyle = '#ffffff';
    if (s.type === 'wand' && s.maskCanvas) {
      dCtx.drawImage(s.maskCanvas, 0, 0, dw, dh);
    } else {
      dCtx.save(); dCtx.scale(dScale, dScale);
      dCtx.beginPath();
      if (s.type === 'rect' && s.rect) dCtx.rect(s.rect.x, s.rect.y, s.rect.w, s.rect.h);
      else if (s.type === 'ellipse' && s.rect) dCtx.ellipse(s.rect.x + s.rect.w / 2, s.rect.y + s.rect.h / 2, Math.abs(s.rect.w / 2), Math.abs(s.rect.h / 2), 0, 0, Math.PI * 2);
      else if (s.type === 'lasso' && s.points?.length > 2) {
        dCtx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i++) dCtx.lineTo(s.points[i].x, s.points[i].y);
        dCtx.closePath();
      }
      dCtx.fill(); dCtx.restore();
    }
    dCtx.filter = 'none';

    // 2. Chuyển sang tọa độ cục bộ của Layer đang chọn
    const maxL = 1024, lScale = Math.min(1, maxL / Math.max(1, selLayer.width, selLayer.height));
    const lw = Math.max(1, Math.round(selLayer.width * lScale)), lh = Math.max(1, Math.round(selLayer.height * lScale));
    const lMask = document.createElement('canvas'); lMask.width = lw; lMask.height = lh;
    const lCtx = lMask.getContext('2d');

    const drawTransformed = (ctx) => {
      ctx.save();
      ctx.translate(lw / 2, lh / 2);
      ctx.scale(lScale * (selLayer.flipX ? -1 : 1), lScale * (selLayer.flipY ? -1 : 1));
      ctx.rotate(-Utils.degToRad(selLayer.rotation || 0));
      ctx.translate(-selLayer.x, -selLayer.y);
      ctx.drawImage(docMask, 0, 0, this.doc.width, this.doc.height);
      ctx.restore();
    };

    const effectiveKeep = s.inverted ? !keepInside : keepInside;
    if (effectiveKeep) {
      drawTransformed(lCtx);
    } else {
      lCtx.fillStyle = '#ffffff'; lCtx.fillRect(0, 0, lw, lh);
      lCtx.globalCompositeOperation = 'destination-out';
      drawTransformed(lCtx);
    }

    const dataUrl = lMask.toDataURL('image/png');
    this.imgProc.loadImage(dataUrl).then(() => {
      selLayer.mask = { enabled: true, inverted: false, strokes: [], baseDataUrl: dataUrl };
      this.commitChange();
      this.clearSelection();
      this.setTool('select');
      Utils.toast(effectiveKeep ? 'Đã giữ lại vùng chọn bằng Layer Mask' : 'Đã ẩn vùng chọn bằng Layer Mask');
    });
  }

  pickChromaColorAt(docX, docY) {
    const sel = this.getSelectedLayer();
    if (!sel || sel.type !== 'image') { this.setTool('select'); return; }
    const c = document.createElement('canvas'); c.width = 1; c.height = 1;
    const ctx = c.getContext('2d');
    ctx.translate(-Math.floor(docX), -Math.floor(docY));
    // Lấy màu gốc chưa bật chromaKey
    const prev = sel.adjustments?.chromaKey?.enabled;
    if (sel.adjustments?.chromaKey) sel.adjustments.chromaKey.enabled = false;
    this.engine.renderDocumentToContext(ctx, this.doc, { transparentBg: true, onlyLayerId: sel.id, forExport: false });
    if (sel.adjustments?.chromaKey) sel.adjustments.chromaKey.enabled = prev;

    const px = ctx.getImageData(0, 0, 1, 1).data;
    const hex = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('');
    sel.adjustments.chromaKey.color = hex;
    sel.adjustments.chromaKey.enabled = true;
    this.commitChange();
    this.setTool('select');
    Utils.toast(`Đã chọn màu tách nền: ${hex}`);
  }

  /* ---------- PHASE 3: RETOUCH, BUCKET, GRADIENT, PEN ---------- */
  docToImagePx(layer, docX, docY) {
    const img = layer._liveCanvas || this.imgProc.imageCache.get(layer.src);
    if (!img) return null;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const dx = docX - layer.x, dy = docY - layer.y, rad = -Utils.degToRad(layer.rotation || 0);
    let lx = dx * Math.cos(rad) - dy * Math.sin(rad), ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    if (layer.flipX) lx = -lx; if (layer.flipY) ly = -ly;
    return { x: ((lx / layer.width) + 0.5) * iw, y: ((ly / layer.height) + 0.5) * ih };
  }

  beginImagePixelEdit(layer) {
    const img = this.imgProc.imageCache.get(layer.src);
    if (!img) return null;
    let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const maxD = Utils.isMobile() ? 1536 : 2048;
    if (w > maxD || h > maxD) { const sc = maxD / Math.max(w, h); w = Math.round(w * sc); h = Math.round(h * sc); }
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, w, h);
    layer._liveCanvas = c;
    return c;
  }

  finishImagePixelEdit(layer) {
    if (!layer || !layer._liveCanvas) return;
    const url = layer._liveCanvas.toDataURL('image/png');
    delete layer._liveCanvas;
    for (const k of this.imgProc.processedCache.keys()) {
      if (k.startsWith(layer.id + '|')) this.imgProc.processedCache.delete(k);
    }
    this.imgProc.loadImage(url).then(() => {
      layer.src = url;
      this.commitChange();
      this.engine.requestRender();
    });
  }

  applyRetouchDab(drag, pt) {
    const { layer, buf, snap, offset } = drag;
    const rt = this.retouch;
    const scale = buf.width / Math.max(1, layer.width);
    const radius = Math.max(2, (rt.size * scale) / 2);
    const ctx = buf.getContext('2d', { willReadFrequently: true });
    const strength = Utils.clamp(rt.strength / 100, 0.05, 1);

    if (rt.mode === 'clone' && offset) {
      const rInt = Math.ceil(radius), d = rInt * 2;
      const sx = pt.x + offset.dx, sy = pt.y + offset.dy;
      const stamp = document.createElement('canvas'); stamp.width = d; stamp.height = d;
      const sCtx = stamp.getContext('2d');
      sCtx.drawImage(snap, sx - rInt, sy - rInt, d, d, 0, 0, d, d);
      sCtx.globalCompositeOperation = 'destination-in';
      const inner = Math.max(0.05, 1 - rt.softness / 100);
      const grad = sCtx.createRadialGradient(rInt, rInt, rInt * inner * 0.8, rInt, rInt, rInt);
      grad.addColorStop(0, `rgba(0,0,0,${strength})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad; sCtx.fillRect(0, 0, d, d);
      ctx.drawImage(stamp, pt.x - rInt, pt.y - rInt);
      return;
    }

    // Blur Brush (Làm mờ cục bộ bằng cọ mềm)
    if (rt.mode === 'blur') {
      const rInt = Math.ceil(radius), d = rInt * 2;
      const blurPx = Math.max(1, (rt.strength / 100) * Math.min(18, radius * 0.45));
      const pad = Math.ceil(blurPx * 2);
      const tmp = document.createElement('canvas'); tmp.width = d + pad * 2; tmp.height = d + pad * 2;
      const tCtx = tmp.getContext('2d');
      tCtx.filter = `blur(${blurPx.toFixed(1)}px)`;
      tCtx.drawImage(buf, pt.x - rInt - pad, pt.y - rInt - pad, d + pad * 2, d + pad * 2, 0, 0, d + pad * 2, d + pad * 2);
      tCtx.filter = 'none';

      const stamp = document.createElement('canvas'); stamp.width = d; stamp.height = d;
      const sCtx = stamp.getContext('2d');
      sCtx.drawImage(tmp, pad, pad, d, d, 0, 0, d, d);
      sCtx.globalCompositeOperation = 'destination-in';
      const inner = Math.max(0.05, 1 - rt.softness / 100);
      const grad = sCtx.createRadialGradient(rInt, rInt, rInt * inner * 0.7, rInt, rInt, rInt);
      grad.addColorStop(0, `rgba(0,0,0,${Math.min(0.95, strength)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad; sCtx.fillRect(0, 0, d, d);
      ctx.drawImage(stamp, pt.x - rInt, pt.y - rInt);
      return;
    }

    // Smudge (Miết màu kéo theo nét cọ)
    if (rt.mode === 'smudge') {
      const rInt = Math.ceil(radius), d = rInt * 2;
      if (!drag.smudgeBuf) {
        drag.smudgeBuf = document.createElement('canvas');
        drag.smudgeBuf.width = d; drag.smudgeBuf.height = d;
        drag.smudgeBuf.getContext('2d').drawImage(buf, pt.x - rInt, pt.y - rInt, d, d, 0, 0, d, d);
        return;
      }
      const stamp = document.createElement('canvas'); stamp.width = d; stamp.height = d;
      const sCtx = stamp.getContext('2d');
      sCtx.drawImage(drag.smudgeBuf, 0, 0);
      sCtx.globalCompositeOperation = 'destination-in';
      const inner = Math.max(0.05, 1 - rt.softness / 100);
      const grad = sCtx.createRadialGradient(rInt, rInt, rInt * inner * 0.65, rInt, rInt, rInt);
      grad.addColorStop(0, `rgba(0,0,0,${Utils.clamp(strength * 0.85, 0.08, 0.92)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad; sCtx.fillRect(0, 0, d, d);
      ctx.drawImage(stamp, pt.x - rInt, pt.y - rInt);

      // Cập nhật đầu cọ Smudge sau khi hòa trộn với điểm mới
      const sbCtx = drag.smudgeBuf.getContext('2d');
      sbCtx.clearRect(0, 0, d, d);
      sbCtx.drawImage(buf, pt.x - rInt, pt.y - rInt, d, d, 0, 0, d, d);
      return;
    }

    // Dodge (Làm sáng) / Burn (Làm tối) cục bộ
    const x0 = Math.max(0, Math.floor(pt.x - radius)), y0 = Math.max(0, Math.floor(pt.y - radius));
    const x1 = Math.min(buf.width, Math.ceil(pt.x + radius)), y1 = Math.min(buf.height, Math.ceil(pt.y + radius));
    const rw = x1 - x0, rh = y1 - y0;
    if (rw <= 0 || rh <= 0) return;
    const imgData = ctx.getImageData(x0, y0, rw, rh), data = imgData.data;
    const isDodge = rt.mode === 'dodge';
    const power = strength * 0.14;

    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const dist = Math.hypot((x0 + x) - pt.x, (y0 + y) - pt.y);
        if (dist > radius) continue;
        const falloff = Math.pow(1 - dist / radius, 1.5) * power;
        const idx = (y * rw + x) * 4;
        if (data[idx + 3] === 0) continue;
        for (let c = 0; c < 3; c++) {
          const v = data[idx + c];
          const nv = isDodge ? v + (255 - v) * falloff * 1.4 : v * (1 - falloff * 1.3);
          data[idx + c] = nv < 0 ? 0 : nv > 255 ? 255 : nv;
        }
      }
    }
    ctx.putImageData(imgData, x0, y0);
  }

  runPaintBucket(docX, docY) {
    const sel = this.getSelectedLayer(), col = this.fillCfg.color1;
    if (sel && sel.type === 'shape' && !sel.locked) {
      sel.fill = col; sel.gradientEnd = '';
      this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
      Utils.toast('Đã đổ màu hình khối'); return;
    }
    if (!sel || sel.type !== 'image' || sel.locked) {
      this.doc.bg = { type: 'solid', color: col };
      this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
      Utils.toast('Đã đổ màu nền Canvas'); return;
    }

    const buf = this.beginImagePixelEdit(sel);
    const imgPt = this.docToImagePx(sel, docX, docY);
    if (!buf || !imgPt) return;
    const w = buf.width, h = buf.height;
    const sx = Math.floor(imgPt.x), sy = Math.floor(imgPt.y);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) { delete sel._liveCanvas; return; }

    const ctx = buf.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, w, h), d = imgData.data;
    const startIdx = (sy * w + sx) * 4;
    const sr = d[startIdx], sg = d[startIdx + 1], sb = d[startIdx + 2], sa = d[startIdx + 3];
    const fillRgb = Utils.hexToRgb(col), alpha = Math.round(Utils.clamp(this.fillCfg.opacity, 0.05, 1) * 255);
    const tol = this.fillCfg.tolerance * 2.55, tolSq = tol * tol * 3;

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;
    queue[tail++] = sy * w + sx; visited[sy * w + sx] = 1;

    while (head < tail) {
      const p = queue[head++], x = p % w, y = (p - x) / w, i = p * 4;
      d[i] = fillRgb.r; d[i + 1] = fillRgb.g; d[i + 2] = fillRgb.b; d[i + 3] = alpha;
      if (x > 0 && !visited[p - 1]) { const ni = (p - 1) * 4; if ((d[ni]-sr)**2 + (d[ni+1]-sg)**2 + (d[ni+2]-sb)**2 + (d[ni+3]-sa)**2 <= tolSq) { visited[p - 1] = 1; queue[tail++] = p - 1; } }
      if (x < w - 1 && !visited[p + 1]) { const ni = (p + 1) * 4; if ((d[ni]-sr)**2 + (d[ni+1]-sg)**2 + (d[ni+2]-sb)**2 + (d[ni+3]-sa)**2 <= tolSq) { visited[p + 1] = 1; queue[tail++] = p + 1; } }
      if (y > 0 && !visited[p - w]) { const ni = (p - w) * 4; if ((d[ni]-sr)**2 + (d[ni+1]-sg)**2 + (d[ni+2]-sb)**2 + (d[ni+3]-sa)**2 <= tolSq) { visited[p - w] = 1; queue[tail++] = p - w; } }
      if (y < h - 1 && !visited[p + w]) { const ni = (p + w) * 4; if ((d[ni]-sr)**2 + (d[ni+1]-sg)**2 + (d[ni+2]-sb)**2 + (d[ni+3]-sa)**2 <= tolSq) { visited[p + w] = 1; queue[tail++] = p + w; } }
    }
    ctx.putImageData(imgData, 0, 0);
    this.finishImagePixelEdit(sel);
    Utils.toast('Đã đổ màu vùng chọn (Paint Bucket)');
  }

  applyGradientFromDrag(g) {
    const doc = this.doc, cfg = this.fillCfg;
    const c = document.createElement('canvas'); c.width = doc.width; c.height = doc.height;
    const ctx = c.getContext('2d');

    // Nếu đang có vùng chọn, giới hạn Gradient trong vùng chọn đó
    if (this.selection) {
      const s = this.selection;
      ctx.beginPath();
      if (s.type === 'rect' && s.rect) ctx.rect(s.rect.x, s.rect.y, s.rect.w, s.rect.h);
      else if (s.type === 'ellipse' && s.rect) ctx.ellipse(s.rect.x + s.rect.w / 2, s.rect.y + s.rect.h / 2, Math.abs(s.rect.w / 2), Math.abs(s.rect.h / 2), 0, 0, Math.PI * 2);
      else if (s.type === 'lasso' && s.points?.length > 2) {
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i].x, s.points[i].y);
        ctx.closePath();
      }
      if (s.type !== 'wand') ctx.clip();
    }

    const grad = cfg.gradType === 'radial'
      ? ctx.createRadialGradient(g.x0, g.y0, 0, g.x0, g.y0, Math.max(10, Math.hypot(g.x1 - g.x0, g.y1 - g.y0)))
      : ctx.createLinearGradient(g.x0, g.y0, g.x1, g.y1);
    grad.addColorStop(0, cfg.color1); grad.addColorStop(1, cfg.color2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, doc.width, doc.height);

    if (this.selection && this.selection.type === 'wand' && this.selection.maskCanvas) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(this.selection.maskCanvas, 0, 0, doc.width, doc.height);
    }

    const url = c.toDataURL('image/png');
    this.imgProc.loadImage(url).then(() => {
      const l = {
        id: Utils.uid(), type: 'image', name: 'Gradient Layer', src: url,
        x: Math.round(doc.width / 2), y: Math.round(doc.height / 2),
        width: doc.width, height: doc.height, rotation: 0, opacity: cfg.opacity,
        blendMode: 'source-over', visible: true, locked: false, flipX: false, flipY: false,
        compareOriginal: false, adjustments: Utils.defaultAdjustments()
      };
      this.doc.layers.push(l); this.selectedLayerId = l.id;
      this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
      Utils.toast('Đã tạo lớp Gradient');
    });
  }

  clearPenPath() {
    this.penPath.points = []; this.penPath.closed = false;
    this.renderRightPanel(); this.engine.requestRender();
  }

  commitPenToShape() {
    const pts = this.penPath.points;
    if (pts.length < 2) { Utils.toast('Cần ít nhất 2 điểm neo'); return; }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(p => {
      [p.x, p.inX, p.outX].forEach(v => { if (v < minX) minX = v; if (v > maxX) maxX = v; });
      [p.y, p.inY, p.outY].forEach(v => { if (v < minY) minY = v; if (v > maxY) maxY = v; });
    });
    const w = Math.max(20, maxX - minX), h = Math.max(20, maxY - minY);
    const cx = minX + w / 2, cy = minY + h / 2;
    const normPts = pts.map(p => ({
      x: (p.x - cx) / w, y: (p.y - cy) / h,
      inX: (p.inX - cx) / w, inY: (p.inY - cy) / h,
      outX: (p.outX - cx) / w, outY: (p.outY - cy) / h
    }));
    const layer = {
      id: Utils.uid(), type: 'shape', name: 'Vector Path', shapeType: 'path',
      pathPoints: normPts, closedPath: this.penPath.closed,
      x: Math.round(cx), y: Math.round(cy), width: Math.round(w), height: Math.round(h),
      rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, flipX: false, flipY: false,
      fill: this.penPath.closed ? this.penPath.fill : 'transparent', gradientEnd: '',
      stroke: this.penPath.stroke, strokeWidth: this.penPath.strokeWidth,
      shadowBlur: 0, shadowColor: 'rgba(0,0,0,0.4)', shadowY: 4
    };
    this.doc.layers.push(layer); this.selectedLayerId = layer.id;
    this.clearPenPath();
    this.commitChange(); this.setTool('select');
    Utils.toast('Đã tạo Vector Shape từ Pen Tool');
  }

  convertPenToSelection() {
    const pts = this.penPath.points;
    if (pts.length < 3) { Utils.toast('Cần ít nhất 3 điểm để tạo vùng chọn'); return; }
    const sampled = [];
    const evalCubic = (p0, p1, steps = 16) => {
      for (let i = 0; i < steps; i++) {
        const t = i / steps, mt = 1 - t;
        const x = mt*mt*mt*p0.x + 3*mt*mt*t*p0.outX + 3*mt*t*t*p1.inX + t*t*t*p1.x;
        const y = mt*mt*mt*p0.y + 3*mt*mt*t*p0.outY + 3*mt*t*t*p1.inY + t*t*t*p1.y;
        sampled.push({ x, y });
      }
    };
    for (let i = 1; i < pts.length; i++) evalCubic(pts[i - 1], pts[i]);
    evalCubic(pts[pts.length - 1], pts[0]);
    this.clearPenPath();
    this.setSelection({ type: 'lasso', points: sampled, inverted: false });
    this.setTool('selection');
    Utils.toast('Đã chuyển đường Pen thành vùng chọn');
  }

  /* ---------- INSPECTOR PANELS ---------- */
  renderRightPanel() {
    this.renderMobileToolHud();
    const el = document.getElementById('panel-content'); if (!this.doc) return;
    el.innerHTML = '';
    if (this.activeTab === 'layers') return this.renderLayersPanel(el);
    if (this.activeTab === 'elements') return this.renderElementsPanel(el);
    if (this.activeTab === 'canvas') return this.renderCanvasPanel(el);
    return this.renderPropsPanel(el);
  }

  renderPropsPanel(el) {
    if (this.activeTool === 'brush') {
      el.innerHTML = `
        <div class="prop-group">
          <div class="prop-title">Cọ vẽ (Brush)</div>
          <div class="grid-2">
            <button class="${this.brush.mode === 'brush' ? 'active' : 'outline'}" id="b-m-b"><span class="ms sm">brush</span> Cọ vẽ</button>
            <button class="${this.brush.mode === 'eraser' ? 'active' : 'outline'}" id="b-m-e"><span class="ms sm">ink_eraser</span> Tẩy</button>
          </div>
          <div class="row-between"><span>Màu cọ</span><input type="color" id="b-col" value="${this.brush.color}"></div>
          <div class="slider-row"><label><span>Kích thước</span><span id="bv-sz">${this.brush.size}px</span></label><input type="range" id="b-sz" min="2" max="120" value="${this.brush.size}"></div>
          <div class="slider-row"><label><span>Độ mờ</span><span id="bv-op">${Math.round(this.brush.opacity * 100)}%</span></label><input type="range" id="b-op" min="5" max="100" value="${Math.round(this.brush.opacity * 100)}"></div>
          <div class="slider-row"><label><span>Độ mềm</span><span id="bv-sf">${this.brush.softness}px</span></label><input type="range" id="b-sf" min="0" max="40" value="${this.brush.softness}"></div>
          <button class="primary" id="b-done"><span class="ms sm">check</span> Xong</button>
        </div>`;
      el.querySelector('#b-m-b').onclick = () => { this.brush.mode = 'brush'; this.renderRightPanel(); };
      el.querySelector('#b-m-e').onclick = () => { this.brush.mode = 'eraser'; this.renderRightPanel(); };
      el.querySelector('#b-col').oninput = (e) => this.brush.color = e.target.value;
      el.querySelector('#b-sz').oninput = (e) => { this.brush.size = +e.target.value; el.querySelector('#bv-sz').textContent = e.target.value + 'px'; };
      el.querySelector('#b-op').oninput = (e) => { this.brush.opacity = +e.target.value / 100; el.querySelector('#bv-op').textContent = e.target.value + '%'; };
      el.querySelector('#b-sf').oninput = (e) => { this.brush.softness = +e.target.value; el.querySelector('#bv-sf').textContent = e.target.value + 'px'; };
      el.querySelector('#b-done').onclick = () => { this.setTool('select'); if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded'); };
      return;
    }

    if (this.activeTool === 'retouch') {
      const rt = this.retouch;
      el.innerHTML = `
        <div class="prop-group">
          <div class="prop-title">Retouch & Phục hồi</div>
          <div class="grid-3">
            <button class="${rt.mode === 'clone' ? 'active' : 'outline'}" data-rt="clone" title="Nhân bản chi tiết (S)">Clone</button>
            <button class="${rt.mode === 'dodge' ? 'active' : 'outline'}" data-rt="dodge" title="Làm sáng cục bộ (O)">Dodge</button>
            <button class="${rt.mode === 'burn' ? 'active' : 'outline'}" data-rt="burn" title="Làm tối cục bộ">Burn</button>
            <button class="${rt.mode === 'blur' ? 'active' : 'outline'}" data-rt="blur" title="Làm mờ cục bộ">Blur</button>
            <button class="${rt.mode === 'smudge' ? 'active' : 'outline'}" data-rt="smudge" title="Miết màu cục bộ">Smudge</button>
          </div>
          ${rt.mode === 'clone' ? `
            <button class="${rt.pickingSource ? 'primary' : 'outline'}" id="rt-pick">
              <span class="ms sm">my_location</span> ${rt.pickingSource ? 'Chạm vào ảnh để lấy mẫu...' : (rt.sourceImgPt ? 'Đổi điểm mẫu (Alt+Click)' : 'Chọn điểm mẫu (Alt+Click)')}
            </button>` : ''}
          <div class="slider-row"><label><span>Cỡ cọ</span><span id="rtv-sz">${rt.size}px</span></label><input type="range" id="rt-sz" min="6" max="200" value="${rt.size}"></div>
          <div class="slider-row"><label><span>Cường độ</span><span id="rtv-st">${rt.strength}%</span></label><input type="range" id="rt-st" min="5" max="100" value="${rt.strength}"></div>
          ${['clone', 'blur', 'smudge'].includes(rt.mode) ? `<div class="slider-row"><label><span>Độ mềm viền</span><span id="rtv-sf">${rt.softness}%</span></label><input type="range" id="rt-sf" min="0" max="100" value="${rt.softness}"></div>` : ''}
          <button class="primary" id="rt-done"><span class="ms sm">check</span> Xong</button>
        </div>`;
      el.querySelectorAll('button[data-rt]').forEach(b => b.onclick = () => { rt.mode = b.dataset.rt; rt.pickingSource = false; this.renderRightPanel(); this.engine.requestRender(); });
      if (el.querySelector('#rt-pick')) el.querySelector('#rt-pick').onclick = () => {
        rt.pickingSource = !rt.pickingSource; this.renderRightPanel();
        if (rt.pickingSource && Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded');
      };
      el.querySelector('#rt-sz').oninput = (e) => { rt.size = +e.target.value; el.querySelector('#rtv-sz').textContent = e.target.value + 'px'; };
      el.querySelector('#rt-st').oninput = (e) => { rt.strength = +e.target.value; el.querySelector('#rtv-st').textContent = e.target.value + '%'; };
      if (el.querySelector('#rt-sf')) el.querySelector('#rt-sf').oninput = (e) => { rt.softness = +e.target.value; el.querySelector('#rtv-sf').textContent = e.target.value + '%'; };
      el.querySelector('#rt-done').onclick = () => { this.setTool('select'); if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded'); };
      return;
    }

    if (this.activeTool === 'fill') {
      const fc = this.fillCfg;
      el.innerHTML = `
        <div class="prop-group">
          <div class="prop-title">Đổ màu & Chuyển sắc</div>
          <div class="grid-2">
            <button class="${fc.mode === 'bucket' ? 'active' : 'outline'}" data-fm="bucket"><span class="ms sm">format_color_fill</span> Paint Bucket</button>
            <button class="${fc.mode === 'gradient' ? 'active' : 'outline'}" data-fm="gradient"><span class="ms sm">gradient</span> Gradient</button>
          </div>
          <div class="row-between"><span>${fc.mode === 'bucket' ? 'Màu đổ' : 'Màu đầu — Màu cuối'}</span>
            <div class="row">
              <input type="color" id="fl-c1" value="${fc.color1}">
              ${fc.mode === 'gradient' ? `<input type="color" id="fl-c2" value="${fc.color2}">` : ''}
            </div>
          </div>
          ${fc.mode === 'gradient' ? `
            <div class="grid-2">
              <button class="${fc.gradType === 'linear' ? 'active' : 'outline'}" data-gt="linear">Tuyến tính</button>
              <button class="${fc.gradType === 'radial' ? 'active' : 'outline'}" data-gt="radial">Tỏa tròn</button>
            </div>
            <span style="font-size:11px;color:var(--text-2);">Kéo trực tiếp trên Canvas để vẽ dải màu (tự động giới hạn nếu đang có Vùng chọn).</span>` : `
            <div class="slider-row"><label><span>Dung sai (Tolerance)</span><span id="flv-tol">${fc.tolerance}</span></label><input type="range" id="fl-tol" min="1" max="120" value="${fc.tolerance}"></div>`}
          <div class="slider-row"><label><span>Độ mờ (Opacity)</span><span id="flv-op">${Math.round(fc.opacity * 100)}%</span></label><input type="range" id="fl-op" min="5" max="100" value="${Math.round(fc.opacity * 100)}"></div>
          <button class="primary" id="fl-done"><span class="ms sm">check</span> Xong</button>
        </div>`;
      el.querySelectorAll('button[data-fm]').forEach(b => b.onclick = () => { fc.mode = b.dataset.fm; this.renderRightPanel(); });
      el.querySelectorAll('button[data-gt]').forEach(b => b.onclick = () => { fc.gradType = b.dataset.gt; this.renderRightPanel(); });
      el.querySelector('#fl-c1').oninput = (e) => fc.color1 = e.target.value;
      if (el.querySelector('#fl-c2')) el.querySelector('#fl-c2').oninput = (e) => fc.color2 = e.target.value;
      if (el.querySelector('#fl-tol')) el.querySelector('#fl-tol').oninput = (e) => { fc.tolerance = +e.target.value; el.querySelector('#flv-tol').textContent = e.target.value; };
      el.querySelector('#fl-op').oninput = (e) => { fc.opacity = +e.target.value / 100; el.querySelector('#flv-op').textContent = e.target.value + '%'; };
      el.querySelector('#fl-done').onclick = () => { this.setTool('select'); if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded'); };
      return;
    }

    if (this.activeTool === 'pen') {
      const pen = this.penPath, n = pen.points.length;
      el.innerHTML = `
        <div class="prop-group">
          <div class="prop-title"><span>Pen Tool (Bézier)</span><span>${n} điểm</span></div>
          <span style="font-size:11.5px;color:var(--text-2);line-height:1.45;">Chạm để thêm điểm góc • Chạm và kéo để tạo đường cong Bézier • Chạm điểm đầu để khép kín.</span>
          <div class="row-between"><span>Màu nền / Viền</span><div class="row"><input type="color" id="pn-f" value="${pen.fill}"><input type="color" id="pn-s" value="${pen.stroke}"><input type="number" id="pn-sw" value="${pen.strokeWidth}" min="0" max="40" style="width:56px;"></div></div>
          <button class="primary" id="pn-shape" ${n >= 2 ? '' : 'disabled'}><span class="ms sm">polyline</span> Tạo Vector Shape (Enter)</button>
          <button class="outline" id="pn-sel" ${n >= 3 ? '' : 'disabled'}><span class="ms sm">select</span> Chuyển thành Vùng chọn</button>
          <div class="grid-2">
            <button class="outline" id="pn-undo" ${n > 0 ? '' : 'disabled'}><span class="ms sm">undo</span> Bỏ điểm cuối</button>
            <button class="danger outline" id="pn-clr" ${n > 0 ? '' : 'disabled'}><span class="ms sm">delete</span> Xóa nét</button>
          </div>
        </div>`;
      el.querySelector('#pn-f').oninput = (e) => pen.fill = e.target.value;
      el.querySelector('#pn-s').oninput = (e) => pen.stroke = e.target.value;
      el.querySelector('#pn-sw').oninput = (e) => pen.strokeWidth = Math.max(0, +e.target.value || 0);
      el.querySelector('#pn-shape').onclick = () => this.commitPenToShape();
      el.querySelector('#pn-sel').onclick = () => this.convertPenToSelection();
      el.querySelector('#pn-undo').onclick = () => { pen.points.pop(); pen.closed = false; this.renderRightPanel(); this.engine.requestRender(); };
      el.querySelector('#pn-clr').onclick = () => this.clearPenPath();
      return;
    }

    if (this.activeTool === 'selection') {
      const sc = this.selConfig, hasSel = !!this.selection;
      el.innerHTML = `
        <div class="prop-group">
          <div class="prop-title">Công cụ Vùng chọn</div>
          <div class="grid-2">
            <button class="${sc.mode === 'rect' ? 'active' : 'outline'}" data-sm="rect"><span class="ms sm">crop_square</span> Marquee</button>
            <button class="${sc.mode === 'ellipse' ? 'active' : 'outline'}" data-sm="ellipse"><span class="ms sm">radio_button_unchecked</span> Elip</button>
            <button class="${sc.mode === 'lasso' ? 'active' : 'outline'}" data-sm="lasso"><span class="ms sm">gesture</span> Lasso</button>
            <button class="${sc.mode === 'wand' ? 'active' : 'outline'}" data-sm="wand"><span class="ms sm">auto_fix_normal</span> Magic Wand</button>
          </div>
          ${sc.mode === 'wand' ? `<div class="slider-row"><label><span>Dung sai (Tolerance)</span><span id="sv-tol">${sc.tolerance}</span></label><input type="range" id="s-tol" min="1" max="120" value="${sc.tolerance}"></div>` : ''}
          <div class="slider-row"><label><span>Làm mượt biên (Feather)</span><span id="sv-fea">${sc.feather}px</span></label><input type="range" id="s-fea" min="0" max="50" value="${sc.feather}"></div>
          <div class="prop-title" style="margin-top:4px;">Thao tác với vùng chọn</div>
          <button class="primary" id="sel-keep" ${hasSel ? '' : 'disabled'}><span class="ms sm">filter_b_and_w</span> Giữ vùng chọn (Tạo Mask)</button>
          <button class="outline" id="sel-hide" ${hasSel ? '' : 'disabled'}><span class="ms sm">auto_fix_off</span> Xóa vùng chọn (Ẩn bằng Mask)</button>
          <div class="grid-2">
            <button class="outline" id="sel-inv" ${hasSel ? '' : 'disabled'}><span class="ms sm">invert_colors</span> Đảo vùng</button>
            <button class="danger outline" id="sel-clr" ${hasSel ? '' : 'disabled'}><span class="ms sm">deselect</span> Bỏ chọn</button>
          </div>
          <span style="font-size:11px;color:var(--text-2);line-height:1.4;">Mẹo: Sau khi tạo Mask, chuyển sang công cụ <b>Mask (K)</b> để tinh chỉnh viền bằng cọ mềm.</span>
        </div>`;
      el.querySelectorAll('button[data-sm]').forEach(b => b.onclick = () => { sc.mode = b.dataset.sm; this.renderRightPanel(); });
      if (el.querySelector('#s-tol')) el.querySelector('#s-tol').oninput = (e) => { sc.tolerance = +e.target.value; el.querySelector('#sv-tol').textContent = e.target.value; };
      el.querySelector('#s-fea').oninput = (e) => { sc.feather = +e.target.value; el.querySelector('#sv-fea').textContent = e.target.value + 'px'; };
      el.querySelector('#sel-keep').onclick = () => this.applySelectionToMask(true);
      el.querySelector('#sel-hide').onclick = () => this.applySelectionToMask(false);
      el.querySelector('#sel-inv').onclick = () => { if (this.selection) { this.selection.inverted = !this.selection.inverted; Utils.toast(this.selection.inverted ? 'Đã đảo vùng chọn' : 'Đã hoàn tác đảo vùng'); } };
      el.querySelector('#sel-clr').onclick = () => this.clearSelection();
      return;
    }

    if (this.activeTool === 'mask') {
      const sel = this.getSelectedLayer();
      if (!sel || sel.type === 'drawing') { this.setTool('select'); return; }
      if (!sel.mask) sel.mask = { enabled: true, inverted: false, strokes: [] };
      const mb = this.maskBrush;
      el.innerHTML = `
        <div class="prop-group">
          <div class="prop-title"><span>Cọ Layer Mask</span><span style="color:var(--accent)">${sel.name}</span></div>
          <div class="grid-2">
            <button class="${mb.mode === 'hide' ? 'active' : 'outline'}" id="mk-hide"><span class="ms sm">ink_eraser</span> Đen (Ẩn)</button>
            <button class="${mb.mode === 'reveal' ? 'active' : 'outline'}" id="mk-rev"><span class="ms sm">brush</span> Trắng (Hiện)</button>
          </div>
          <div class="slider-row"><label><span>Cỡ cọ</span><span id="mv-sz">${mb.size}px</span></label><input type="range" id="mk-sz" min="4" max="240" value="${mb.size}"></div>
          <div class="slider-row"><label><span>Độ mềm viền</span><span id="mv-sf">${mb.softness}px</span></label><input type="range" id="mk-sf" min="0" max="80" value="${mb.softness}"></div>
          <div class="slider-row"><label><span>Độ mạnh</span><span id="mv-op">${Math.round(mb.opacity * 100)}%</span></label><input type="range" id="mk-op" min="10" max="100" value="${Math.round(mb.opacity * 100)}"></div>
          <div class="grid-3">
            <button class="outline" id="mk-inv" title="Đảo vùng che"><span class="ms sm">invert_colors</span> Đảo</button>
            <button class="${sel.mask.enabled ? 'active' : 'outline'}" id="mk-tog" title="Bật/Tắt Mask"><span class="ms sm">${sel.mask.enabled ? 'visibility' : 'visibility_off'}</span></button>
            <button class="danger outline" id="mk-clr" title="Xóa Mask"><span class="ms sm">delete</span> Xóa</button>
          </div>
          <button class="primary" id="mk-done"><span class="ms sm">check</span> Xong</button>
        </div>`;
      el.querySelector('#mk-hide').onclick = () => { mb.mode = 'hide'; this.renderRightPanel(); };
      el.querySelector('#mk-rev').onclick = () => { mb.mode = 'reveal'; this.renderRightPanel(); };
      el.querySelector('#mk-sz').oninput = (e) => { mb.size = +e.target.value; el.querySelector('#mv-sz').textContent = e.target.value + 'px'; };
      el.querySelector('#mk-sf').oninput = (e) => { mb.softness = +e.target.value; el.querySelector('#mv-sf').textContent = e.target.value + 'px'; };
      el.querySelector('#mk-op').oninput = (e) => { mb.opacity = +e.target.value / 100; el.querySelector('#mv-op').textContent = e.target.value + '%'; };
      el.querySelector('#mk-inv').onclick = () => { sel.mask.inverted = !sel.mask.inverted; this.commitChange(); this.engine.requestRender(); Utils.toast('Đã đảo ngược Mask'); };
      el.querySelector('#mk-tog').onclick = () => { sel.mask.enabled = !sel.mask.enabled; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
      el.querySelector('#mk-clr').onclick = () => { delete sel.mask; this.commitChange(); this.setTool('select'); Utils.toast('Đã xóa Layer Mask'); };
      el.querySelector('#mk-done').onclick = () => { this.setTool('select'); if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded'); };
      return;
    }

    const sel = this.getSelectedLayer();
    if (!sel) {
      el.innerHTML = `<div style="color:var(--text-2);line-height:1.5;">Chạm chọn đối tượng trên Canvas để chỉnh sửa, hoặc thêm nhanh:</div>
        <div class="grid-2">
          <button class="outline" id="q-t"><span class="ms sm">title</span> Chữ</button>
          <button class="outline" id="q-i"><span class="ms sm">add_photo_alternate</span> Ảnh</button>
          <button class="outline" id="q-s"><span class="ms sm">category</span> Hình</button>
          <button class="outline" id="q-b"><span class="ms sm">brush</span> Vẽ</button>
        </div>`;
      el.querySelector('#q-t').onclick = () => this.addTextLayer('rounded');
      el.querySelector('#q-i').onclick = () => this.setTool('image');
      el.querySelector('#q-s').onclick = () => this.switchTab('elements');
      el.querySelector('#q-b').onclick = () => this.setTool('brush');
      return;
    }

    if (sel.type === 'text') this.renderTextProps(el, sel);
    if (sel.type === 'shape') this.renderShapeProps(el, sel);
    if (sel.type === 'image' || sel.type === 'adjustment') this.renderImageProps(el, sel);

    const gCommon = document.createElement('div');
    gCommon.className = 'prop-group';
    gCommon.innerHTML = `
      <div class="prop-title">Vị trí & Hòa trộn</div>
      <div class="slider-row"><label><span>Opacity</span><span id="pv-op">${Math.round((sel.opacity ?? 1) * 100)}%</span></label><input type="range" id="p-op" min="0" max="100" value="${Math.round((sel.opacity ?? 1) * 100)}"></div>
      <div class="grid-2">
        <div class="field"><label>Blend Mode</label><select id="p-blend">${BLEND_MODES.map(([v, n]) => `<option value="${v}" ${sel.blendMode === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="field"><label>Xoay (°)</label><input type="number" id="p-rot" value="${Math.round(sel.rotation || 0)}"></div>
      </div>
      <div class="grid-3">
        <button class="outline" id="p-fx" title="Lật ngang"><span class="ms sm">flip</span></button>
        <button class="outline" id="p-fy" title="Lật dọc"><span class="ms sm" style="transform:rotate(90deg)">flip</span></button>
        <button class="outline" id="p-ctr" title="Căn giữa"><span class="ms sm">center_focus_strong</span></button>
      </div>
      <div class="grid-2">
        <div class="field"><label>X</label><input type="number" id="p-x" value="${Math.round(sel.x)}"></div>
        <div class="field"><label>Y</label><input type="number" id="p-y" value="${Math.round(sel.y)}"></div>
        <div class="field"><label>Rộng</label><input type="number" id="p-w" value="${Math.round(sel.width)}"></div>
        <div class="field"><label>Cao</label><input type="number" id="p-h" value="${Math.round(sel.height)}"></div>
      </div>
      ${sel.type !== 'drawing' && sel.type !== 'adjustment' ? `
        <div class="prop-title" style="margin-top:4px;"><span>Biến đổi nâng cao (Skew / Perspective)</span><button class="outline" id="p-tr-rst" style="padding:2px 7px;font-size:10.5px;">Reset</button></div>
        <div class="slider-row"><label><span>Nghiêng ngang (Skew X)</span><span id="pv-skx">${sel.skewX || 0}°</span></label><input type="range" id="p-skx" min="-45" max="45" value="${sel.skewX || 0}"></div>
        <div class="slider-row"><label><span>Nghiêng dọc (Skew Y)</span><span id="pv-sky">${sel.skewY || 0}°</span></label><input type="range" id="p-sky" min="-45" max="45" value="${sel.skewY || 0}"></div>
        <div class="slider-row"><label><span>Phối cảnh dọc (Persp X)</span><span id="pv-psx">${sel.perspX || 0}%</span></label><input type="range" id="p-psx" min="-40" max="40" value="${sel.perspX || 0}"></div>
        <div class="slider-row"><label><span>Phối cảnh ngang (Persp Y)</span><span id="pv-psy">${sel.perspY || 0}%</span></label><input type="range" id="p-psy" min="-40" max="40" value="${sel.perspY || 0}"></div>
      ` : ''}`;
    el.appendChild(gCommon);

    const bn = (id, k) => { gCommon.querySelector(id).onchange = (e) => { sel[k] = parseFloat(e.target.value) || 0; this.commitChange(); this.engine.requestRender(); }; };
    bn('#p-x', 'x'); bn('#p-y', 'y'); bn('#p-w', 'width'); bn('#p-h', 'height'); bn('#p-rot', 'rotation');
    if (gCommon.querySelector('#p-skx')) {
      const bindTr = (id, lblId, k, unit) => {
        const inp = gCommon.querySelector(id);
        inp.oninput = () => { sel[k] = +inp.value; gCommon.querySelector(lblId).textContent = inp.value + unit; this.engine.requestRender(); };
        inp.onchange = () => this.commitChange();
      };
      bindTr('#p-skx', '#pv-skx', 'skewX', '°'); bindTr('#p-sky', '#pv-sky', 'skewY', '°');
      bindTr('#p-psx', '#pv-psx', 'perspX', '%'); bindTr('#p-psy', '#pv-psy', 'perspY', '%');
      gCommon.querySelector('#p-tr-rst').onclick = () => { sel.skewX = 0; sel.skewY = 0; sel.perspX = 0; sel.perspY = 0; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    }
    gCommon.querySelector('#p-blend').onchange = (e) => { sel.blendMode = e.target.value; this.commitChange(); this.engine.requestRender(); };
    gCommon.querySelector('#p-op').oninput = (e) => { sel.opacity = +e.target.value / 100; gCommon.querySelector('#pv-op').textContent = e.target.value + '%'; this.engine.requestRender(); };
    gCommon.querySelector('#p-op').onchange = () => this.commitChange();
    gCommon.querySelector('#p-fx').onclick = () => { sel.flipX = !sel.flipX; this.commitChange(); this.engine.requestRender(); };
    gCommon.querySelector('#p-fy').onclick = () => { sel.flipY = !sel.flipY; this.commitChange(); this.engine.requestRender(); };
    gCommon.querySelector('#p-ctr').onclick = () => { sel.x = Math.round(this.doc.width / 2); sel.y = Math.round(this.doc.height / 2); this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };

    if (sel.type !== 'drawing') {
      const gMask = document.createElement('div');
      gMask.className = 'prop-group';
      gMask.innerHTML = `
        <div class="prop-title"><span>Layer Mask (Không phá hủy)</span><span>${sel.mask ? (sel.mask.enabled ? 'Đang bật' : 'Đang tắt') : 'Chưa có'}</span></div>
        <div class="row">
          <button class="outline" id="p-mask-edit" style="flex:1;"><span class="ms sm">filter_b_and_w</span> ${sel.mask ? 'Vẽ Mask' : 'Thêm Mask'}</button>
          ${sel.mask ? `<button class="outline icon-btn" id="p-mask-inv" title="Đảo ngược Mask"><span class="ms sm">invert_colors</span></button>
          <button class="danger outline icon-btn" id="p-mask-del" title="Xóa Mask"><span class="ms sm">delete</span></button>` : ''}
        </div>`;
      el.appendChild(gMask);
      gMask.querySelector('#p-mask-edit').onclick = () => this.setTool('mask');
      if (gMask.querySelector('#p-mask-inv')) gMask.querySelector('#p-mask-inv').onclick = () => { sel.mask.inverted = !sel.mask.inverted; this.commitChange(); this.engine.requestRender(); };
      if (gMask.querySelector('#p-mask-del')) gMask.querySelector('#p-mask-del').onclick = () => { delete sel.mask; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    }
  }

  renderImageProps(el, sel) {
    sel.adjustments = Object.assign(Utils.defaultAdjustments(), sel.adjustments || {});
    sel.adjustments.levels = Object.assign(Utils.defaultAdjustments().levels, sel.adjustments.levels || {});
    sel.adjustments.curves = Object.assign(Utils.defaultAdjustments().curves, sel.adjustments.curves || {});
    sel.style = Object.assign(Utils.defaultLayerStyle(), sel.style || {});
    const a = sel.adjustments;

    const groups = {
      light: [
        ['brightness', 'Độ sáng (Brightness)', -80, 80],
        ['exposure', 'Phơi sáng (Exposure)', -80, 80],
        ['contrast', 'Tương phản (Contrast)', -80, 80],
        ['highlights', 'Vùng sáng (Highlights)', -100, 100],
        ['shadows', 'Vùng tối (Shadows)', -100, 100]
      ],
      color: [
        ['saturation', 'Bão hòa (Saturation)', -100, 100],
        ['vibrance', 'Độ rực màu (Vibrance)', -100, 100],
        ['temperature', 'Nhiệt độ màu (Temp)', -80, 80],
        ['tint', 'Sắc thái (Tint: Lục–Hồng)', -80, 80],
        ['hue', 'Tông màu (Hue)', -180, 180]
      ],
      detail: [
        ['sharpen', 'Làm nét (Sharpen)', 0, 100],
        ['blur', 'Làm mờ (Blur)', 0, 20],
        ['grain', 'Nhiễu hạt phim (Grain)', 0, 100],
        ['vignette', 'Tối góc (Vignette)', 0, 90]
      ]
    };

    const g = document.createElement('div');
    g.className = 'prop-group';
    g.innerHTML = `
      <div class="prop-title">
        <span>Chỉnh ảnh chuyên sâu</span>
        <div class="row">
          <button class="${sel.compareOriginal ? 'active' : 'outline'}" id="img-cmp" title="So sánh ảnh gốc" style="padding:3px 8px;font-size:11px;"><span class="ms sm">compare</span></button>
          <button class="outline" id="img-rst" title="Đặt lại tất cả" style="padding:3px 8px;font-size:11px;"><span class="ms sm">restart_alt</span></button>
        </div>
      </div>
      <div class="hist-wrap">
        <div class="row-between" style="font-size:10.5px;color:var(--text-2);font-weight:800;">
          <span>HISTOGRAM RGB</span><span>Tối — Giữa — Sáng</span>
        </div>
        <canvas class="hist-canvas" id="hist-canvas" width="256" height="76"></canvas>
      </div>
      <div class="sub-tabs grid-tabs" id="photo-subtabs">
        <button class="sub-tab ${this.photoSubTab === 'light' ? 'active' : ''}" data-sub="light">Sáng</button>
        <button class="sub-tab ${this.photoSubTab === 'color' ? 'active' : ''}" data-sub="color">Màu</button>
        <button class="sub-tab ${this.photoSubTab === 'tone' ? 'active' : ''}" data-sub="tone">Curves</button>
        <button class="sub-tab ${this.photoSubTab === 'detail' ? 'active' : ''}" data-sub="detail">Chi tiết</button>
        <button class="sub-tab ${this.photoSubTab === 'filter' ? 'active' : ''}" data-sub="filter">Filter</button>
        <button class="sub-tab ${this.photoSubTab === 'style' ? 'active' : ''}" data-sub="style">Style</button>
      </div>
      <div id="photo-subbody" style="display:flex;flex-direction:column;gap:8px;"></div>`;
    el.appendChild(g);

    let histTimer = null;
    const drawHist = () => {
      clearTimeout(histTimer);
      histTimer = setTimeout(() => {
        histTimer = null;
        this.drawHistogramToCanvas(g.querySelector('#hist-canvas'), sel);
      }, Utils.isMobile() ? 260 : 160);
    };
    requestAnimationFrame(() => this.drawHistogramToCanvas(g.querySelector('#hist-canvas'), sel));

    g.querySelector('#img-cmp').onclick = () => { sel.compareOriginal = !sel.compareOriginal; this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#img-rst').onclick = () => {
      sel.adjustments = Utils.defaultAdjustments(); sel.style = Utils.defaultLayerStyle(); sel.compareOriginal = false;
      this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
      Utils.toast('Đã đặt lại chỉnh sửa ảnh');
    };
    g.querySelectorAll('.sub-tab').forEach(btn => {
      btn.onclick = () => { this.photoSubTab = btn.dataset.sub; this.renderRightPanel(); };
    });

    const body = g.querySelector('#photo-subbody');
    if (this.photoSubTab === 'tone') {
      this.renderCurvesAndLevelsUI(body, sel, drawHist);
    } else if (this.photoSubTab === 'style') {
      const st = sel.style;
      body.innerHTML = `
        <div class="prop-title">Đổ bóng (Drop Shadow)</div>
        <div class="row-between"><span>Màu & Độ mờ</span><div class="row"><input type="color" id="st-shc" value="${st.shadowColor || '#000000'}"><input type="number" id="st-shb" value="${st.shadowBlur || 0}" min="0" max="80" style="width:62px;"></div></div>
        <div class="grid-2">
          <div class="field"><label>Lệch X</label><input type="number" id="st-shx" value="${st.shadowX || 0}" min="-100" max="100"></div>
          <div class="field"><label>Lệch Y</label><input type="number" id="st-shy" value="${st.shadowY || 0}" min="-100" max="100"></div>
        </div>
        <div class="prop-title" style="margin-top:4px;">Phát sáng ngoài (Outer Glow)</div>
        <div class="row-between"><span>Màu & Bán kính</span><div class="row"><input type="color" id="st-glc" value="${st.glowColor || '#45D968'}"><input type="number" id="st-glb" value="${st.glowBlur || 0}" min="0" max="80" style="width:62px;"></div></div>
        <div class="prop-title" style="margin-top:4px;">Viền ảnh (Stroke)</div>
        <div class="row-between"><span>Màu & Độ dày</span><div class="row"><input type="color" id="st-stc" value="${st.strokeColor || '#ffffff'}"><input type="number" id="st-stw" value="${st.strokeWidth || 0}" min="0" max="50" style="width:62px;"></div></div>`;
      const bindStyle = (id, key, isNum = true) => {
        const inp = body.querySelector(id);
        inp.oninput = () => { st[key] = isNum ? (+inp.value || 0) : inp.value; this.engine.requestRender(); };
        inp.onchange = () => this.commitChange();
      };
      bindStyle('#st-shc', 'shadowColor', false); bindStyle('#st-shb', 'shadowBlur');
      bindStyle('#st-shx', 'shadowX'); bindStyle('#st-shy', 'shadowY');
      bindStyle('#st-glc', 'glowColor', false); bindStyle('#st-glb', 'glowBlur');
      bindStyle('#st-stc', 'strokeColor', false); bindStyle('#st-stw', 'strokeWidth');
    } else if (this.photoSubTab === 'filter') {
      body.innerHTML = `
        <div class="mini-grid" id="img-f"></div>
        <div class="slider-row">
          <label><span>Cường độ Filter</span><span id="iv-fi">${a.filterIntensity ?? 100}%</span></label>
          <input type="range" id="img-fi" min="0" max="100" value="${a.filterIntensity ?? 100}">
        </div>`;
      body.querySelector('#img-fi').oninput = (e) => { this.imgProc.fastPreview = true; a.filterIntensity = +e.target.value; body.querySelector('#iv-fi').textContent = e.target.value + '%'; this.engine.requestRender(); drawHist(); };
      body.querySelector('#img-fi').onchange = () => { this.imgProc.fastPreview = false; this.engine.requestRender(); drawHist(); this.commitChange(); };
      Object.entries(FILTER_PRESETS).forEach(([k, f]) => {
        const b = document.createElement('button'); b.className = 'mini-tile' + (a.filter === k ? ' active' : ''); b.textContent = f.name;
        b.onclick = () => { a.filter = k; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
        body.querySelector('#img-f').appendChild(b);
      });
    } else {
      const list = groups[this.photoSubTab] || groups.light;
      body.innerHTML = list.map(([k, lb, mn, mx]) => `
        <div class="slider-row">
          <label><span>${lb}</span><span id="iv-${k}">${a[k] || 0}</span></label>
          <input type="range" data-adj="${k}" min="${mn}" max="${mx}" value="${a[k] || 0}">
        </div>`).join('');
      body.querySelectorAll('input[data-adj]').forEach(inp => {
        const k = inp.dataset.adj;
        inp.oninput = () => { this.imgProc.fastPreview = true; a[k] = +inp.value; body.querySelector('#iv-' + k).textContent = inp.value; this.engine.requestRender(); drawHist(); };
        inp.onchange = () => { this.imgProc.fastPreview = false; this.engine.requestRender(); drawHist(); this.commitChange(); };
      });
      if (this.photoSubTab === 'detail') {
        const fxBox = document.createElement('div');
        fxBox.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:6px;padding-top:8px;border-top:1px solid var(--border);';
        fxBox.innerHTML = `
          <div class="prop-title">Bộ lọc đặc biệt (FX)</div>
          <select id="fx-type">
            <option value="none" ${(a.fxType || 'none') === 'none' ? 'selected' : ''}>Không áp dụng</option>
            <option value="motionBlur" ${a.fxType === 'motionBlur' ? 'selected' : ''}>Motion Blur (Chuyển động)</option>
            <option value="radialBlur" ${a.fxType === 'radialBlur' ? 'selected' : ''}>Radial Zoom Blur</option>
            <option value="pixelate" ${a.fxType === 'pixelate' ? 'selected' : ''}>Pixelate (Điểm ảnh)</option>
            <option value="posterize" ${a.fxType === 'posterize' ? 'selected' : ''}>Posterize (Áp phích)</option>
            <option value="emboss" ${a.fxType === 'emboss' ? 'selected' : ''}>Emboss (Chạm nổi)</option>
            <option value="halftone" ${a.fxType === 'halftone' ? 'selected' : ''}>Halftone (Chấm bi báo in)</option>
          </select>
          ${(a.fxType && a.fxType !== 'none') ? `
            <div class="slider-row"><label><span>Mức độ FX</span><span id="fxv-amt">${a.fxAmount ?? 40}%</span></label><input type="range" id="fx-amt" min="0" max="100" value="${a.fxAmount ?? 40}"></div>
            ${a.fxType === 'motionBlur' ? `<div class="slider-row"><label><span>Góc chuyển động</span><span id="fxv-ang">${a.fxAngle || 0}°</span></label><input type="range" id="fx-ang" min="0" max="360" value="${a.fxAngle || 0}"></div>` : ''}
          ` : ''}`;
        body.appendChild(fxBox);
        fxBox.querySelector('#fx-type').onchange = (e) => { a.fxType = e.target.value; if (a.fxType !== 'none' && !a.fxAmount) a.fxAmount = 40; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
        if (fxBox.querySelector('#fx-amt')) {
          fxBox.querySelector('#fx-amt').oninput = (e) => { a.fxAmount = +e.target.value; fxBox.querySelector('#fxv-amt').textContent = e.target.value + '%'; this.engine.requestRender(); };
          fxBox.querySelector('#fx-amt').onchange = () => this.commitChange();
        }
        if (fxBox.querySelector('#fx-ang')) {
          fxBox.querySelector('#fx-ang').oninput = (e) => { a.fxAngle = +e.target.value; fxBox.querySelector('#fxv-ang').textContent = e.target.value + '°'; this.engine.requestRender(); };
          fxBox.querySelector('#fx-ang').onchange = () => this.commitChange();
        }
      }
    }

    // Tách nền bán tự động theo màu (Chroma Key) cho Layer Ảnh
    if (sel.type === 'image') {
      a.chromaKey = Object.assign({ enabled: false, color: '#00ff00', tolerance: 38, smoothness: 16, spill: 25 }, a.chromaKey || {});
      const ck = a.chromaKey;
      const gKey = document.createElement('div');
      gKey.className = 'prop-group';
      gKey.innerHTML = `
        <div class="prop-title">
          <span>Tách nền màu (Chroma Key)</span>
          <button class="${ck.enabled ? 'active' : 'outline'}" id="ck-tog" style="padding:3px 8px;font-size:11px;">${ck.enabled ? 'Đang bật' : 'Tắt'}</button>
        </div>
        <div class="row-between">
          <span>Màu cần xóa</span>
          <div class="row">
            <input type="color" id="ck-col" value="${ck.color}">
            <button class="outline" id="ck-pick" title="Chấm màu trực tiếp trên ảnh" style="padding:5px 8px;font-size:11.5px;"><span class="ms sm">colorize</span> Hút màu</button>
          </div>
        </div>
        <div class="slider-row"><label><span>Độ mở rộng (Tolerance)</span><span id="ckv-tol">${ck.tolerance}</span></label><input type="range" id="ck-tol" min="1" max="100" value="${ck.tolerance}"></div>
        <div class="slider-row"><label><span>Làm mềm viền</span><span id="ckv-sm">${ck.smoothness}</span></label><input type="range" id="ck-sm" min="0" max="60" value="${ck.smoothness}"></div>
        <div class="slider-row"><label><span>Khử ám màu viền</span><span id="ckv-sp">${ck.spill}%</span></label><input type="range" id="ck-sp" min="0" max="100" value="${ck.spill}"></div>`;
      el.appendChild(gKey);

      gKey.querySelector('#ck-tog').onclick = () => { ck.enabled = !ck.enabled; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
      gKey.querySelector('#ck-col').oninput = (e) => { ck.color = e.target.value; ck.enabled = true; this.engine.requestRender(); };
      gKey.querySelector('#ck-col').onchange = () => { this.commitChange(); this.renderRightPanel(); };
      gKey.querySelector('#ck-pick').onclick = () => {
        this.activeTool = 'eyedropper'; this.syncToolBtn();
        if (Utils.isMobile()) document.getElementById('rightbar').classList.remove('open', 'expanded');
        Utils.toast('Chạm vào màu nền trên ảnh để tách');
      };
      const bindCk = (id, lblId, key, suffix = '') => {
        const inp = gKey.querySelector(id);
        inp.oninput = () => { ck[key] = +inp.value; ck.enabled = true; gKey.querySelector(lblId).textContent = inp.value + suffix; this.engine.requestRender(); };
        inp.onchange = () => this.commitChange();
      };
      bindCk('#ck-tol', '#ckv-tol', 'tolerance');
      bindCk('#ck-sm', '#ckv-sm', 'smoothness');
      bindCk('#ck-sp', '#ckv-sp', 'spill', '%');
    }
  }

  drawHistogramToCanvas(canvas, sel) {
    if (!canvas || !sel) return;
    let proc = null;
    if (sel.type === 'adjustment') {
      const c = document.createElement('canvas'), s = Math.min(1, 360 / Math.max(1, this.doc.width, this.doc.height));
      c.width = Math.max(1, Math.round(this.doc.width * s)); c.height = Math.max(1, Math.round(this.doc.height * s));
      const cCtx = c.getContext('2d'); cCtx.scale(s, s);
      this.engine.renderDocumentToContext(cCtx, this.doc, { forExport: false });
      proc = c;
    } else {
      const img = this.imgProc.imageCache.get(sel.src);
      if (!img) return;
      proc = this.imgProc.getProcessedCanvas(sel, img, false);
    }
    const hist = this.imgProc.computeHistogram(proc);
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
    [64, 128, 192].forEach(x => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); });

    const drawCh = (arr, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let i = 0; i < 256; i++) {
        const v = Math.min(1, arr[i] / hist.max);
        ctx.lineTo(i, h - v * (h - 4));
      }
      ctx.lineTo(255, h); ctx.closePath(); ctx.fill();
    };
    ctx.globalCompositeOperation = 'screen';
    drawCh(hist.r, 'rgba(239,68,68,0.55)');
    drawCh(hist.g, 'rgba(69,217,104,0.55)');
    drawCh(hist.b, 'rgba(59,130,246,0.55)');
    ctx.globalCompositeOperation = 'source-over';
    drawCh(hist.l, 'rgba(255,255,255,0.18)');
  }

  renderCurvesAndLevelsUI(body, sel, drawHist) {
    const a = sel.adjustments, lv = a.levels, ch = this.curveChannel || 'rgb';
    const chColor = { rgb: '#F3F5F8', r: '#ef4444', g: '#45D968', b: '#3b82f6' }[ch];
    body.innerHTML = `
      <div class="curve-wrap">
        <div class="row-between">
          <div class="row" style="gap:4px;">
            <button class="${ch === 'rgb' ? 'active' : 'outline'}" data-ch="rgb" style="padding:4px 8px;font-size:11px;">RGB</button>
            <button class="${ch === 'r' ? 'active' : 'outline'}" data-ch="r" style="padding:4px 8px;font-size:11px;color:#ef4444;">R</button>
            <button class="${ch === 'g' ? 'active' : 'outline'}" data-ch="g" style="padding:4px 8px;font-size:11px;color:#45D968;">G</button>
            <button class="${ch === 'b' ? 'active' : 'outline'}" data-ch="b" style="padding:4px 8px;font-size:11px;color:#3b82f6;">B</button>
          </div>
          <button class="outline" id="cv-rst" style="padding:4px 8px;font-size:11px;">Reset</button>
        </div>
        <canvas class="curve-canvas" id="curve-canvas" width="256" height="256"></canvas>
        <span style="font-size:10.5px;color:var(--text-2);">Chạm thêm điểm • Kéo chỉnh sáng • Chạm đúp điểm để xóa</span>
      </div>
      <div class="prop-title" style="margin-top:4px;"><span>Levels</span><button class="outline" id="lv-rst" style="padding:2px 8px;font-size:10.5px;">Reset</button></div>
      <div class="slider-row"><label><span>Điểm đen (In Black)</span><span id="lv-ib">${lv.inBlack}</span></label><input type="range" id="r-ib" min="0" max="240" value="${lv.inBlack}"></div>
      <div class="slider-row"><label><span>Trung tính (Gamma)</span><span id="lv-gm">${lv.gamma.toFixed(2)}</span></label><input type="range" id="r-gm" min="20" max="300" value="${Math.round(lv.gamma * 100)}"></div>
      <div class="slider-row"><label><span>Điểm trắng (In White)</span><span id="lv-iw">${lv.inWhite}</span></label><input type="range" id="r-iw" min="15" max="255" value="${lv.inWhite}"></div>
      <div class="slider-row"><label><span>Đầu ra Đen (Out Black)</span><span id="lv-ob">${lv.outBlack}</span></label><input type="range" id="r-ob" min="0" max="255" value="${lv.outBlack}"></div>
      <div class="slider-row"><label><span>Đầu ra Trắng (Out White)</span><span id="lv-ow">${lv.outWhite}</span></label><input type="range" id="r-ow" min="0" max="255" value="${lv.outWhite}"></div>`;

    body.querySelectorAll('button[data-ch]').forEach(b => b.onclick = () => { this.curveChannel = b.dataset.ch; this.renderRightPanel(); });
    body.querySelector('#cv-rst').onclick = () => { a.curves[ch] = [[0, 0], [255, 255]]; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    body.querySelector('#lv-rst').onclick = () => { a.levels = Utils.defaultAdjustments().levels; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };

    const bindLv = (id, lblId, key, scale = 1) => {
      const inp = body.querySelector(id);
      inp.oninput = () => {
        this.imgProc.fastPreview = true;
        lv[key] = scale === 1 ? +inp.value : +inp.value / scale;
        if (lv.inBlack >= lv.inWhite) lv.inWhite = Math.min(255, lv.inBlack + 5);
        body.querySelector(lblId).textContent = scale === 1 ? lv[key] : lv[key].toFixed(2);
        this.engine.requestRender(); drawHist();
      };
      inp.onchange = () => { this.imgProc.fastPreview = false; this.engine.requestRender(); drawHist(); this.commitChange(); };
    };
    bindLv('#r-ib', '#lv-ib', 'inBlack'); bindLv('#r-gm', '#lv-gm', 'gamma', 100);
    bindLv('#r-iw', '#lv-iw', 'inWhite'); bindLv('#r-ob', '#lv-ob', 'outBlack'); bindLv('#r-ow', '#lv-ow', 'outWhite');

    // Interactive Curves Canvas
    const cvCanvas = body.querySelector('#curve-canvas'), ctx = cvCanvas.getContext('2d');
    let dragIdx = -1, lastClick = 0;
    const renderCurve = () => {
      const pts = a.curves[ch], lut = this.imgProc.buildCurveLUT(pts);
      ctx.clearRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
      [64, 128, 192].forEach(p => { ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke(); });
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(0, 255); ctx.lineTo(255, 0); ctx.stroke(); ctx.setLineDash([]);

      ctx.strokeStyle = chColor; ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 0; x < 256; x++) { const y = 255 - lut[x]; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();

      pts.forEach(([px, py], idx) => {
        ctx.fillStyle = idx === dragIdx ? '#45D968' : '#ffffff';
        ctx.strokeStyle = '#111318'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px, 255 - py, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    };
    renderCurve();

    const getPt = (e) => {
      const r = cvCanvas.getBoundingClientRect();
      return [Utils.clamp(Math.round(((e.clientX - r.left) / r.width) * 255), 0, 255), Utils.clamp(Math.round((1 - (e.clientY - r.top) / r.height) * 255), 0, 255)];
    };
    cvCanvas.onpointerdown = (e) => {
      cvCanvas.setPointerCapture(e.pointerId);
      const [px, py] = getPt(e), pts = a.curves[ch];
      let hit = pts.findIndex(([x, y]) => Math.hypot(x - px, y - py) <= 16);
      const now = Date.now();
      if (hit > 0 && hit < pts.length - 1 && now - lastClick < 320) {
        pts.splice(hit, 1); dragIdx = -1; renderCurve(); this.commitChange(); this.engine.requestRender(); drawHist(); return;
      }
      lastClick = now;
      if (hit === -1 && pts.length < 8) {
        pts.push([px, py]); pts.sort((p1, p2) => p1[0] - p2[0]);
        hit = pts.findIndex(([x, y]) => x === px && y === py);
      }
      dragIdx = hit; renderCurve();
    };
    cvCanvas.onpointermove = (e) => {
      if (dragIdx === -1) return;
      this.imgProc.fastPreview = true;
      const [px, py] = getPt(e), pts = a.curves[ch];
      const minX = dragIdx === 0 ? 0 : pts[dragIdx - 1][0] + 4;
      const maxX = dragIdx === pts.length - 1 ? 255 : pts[dragIdx + 1][0] - 4;
      pts[dragIdx] = [dragIdx === 0 || dragIdx === pts.length - 1 ? pts[dragIdx][0] : Utils.clamp(px, minX, maxX), py];
      renderCurve(); this.engine.requestRender(); drawHist();
    };
    cvCanvas.onpointerup = () => {
      if (dragIdx !== -1) {
        dragIdx = -1;
        this.imgProc.fastPreview = false;
        renderCurve(); this.engine.requestRender(); drawHist(); this.commitChange();
      }
    };
  }

  renderTextProps(el, sel) {
    const fonts = [
      '"Nunito", ui-rounded, sans-serif',
      '"Anton", Impact, sans-serif',
      '"Be Vietnam Pro", sans-serif',
      '"Lora", Georgia, serif',
      '"JetBrains Mono", "Courier New", monospace',
      'Tahoma, Verdana, sans-serif',
      ...this.customFonts.map(f => `"${f}", sans-serif`)
    ];
    if (sel.fontFamily && !fonts.includes(sel.fontFamily)) fonts.unshift(sel.fontFamily);
    const g = document.createElement('div');
    g.className = 'prop-group';
    g.innerHTML = `
      <div class="prop-title"><span>Typography</span><button class="outline" id="t-imp-font" style="padding:3px 8px;font-size:11px;"><span class="ms sm">font_download</span> Font</button></div>
      <button class="outline" id="t-open-modal" style="justify-content:flex-start;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
        <span class="ms sm" style="color:var(--accent)">edit_note</span><span style="overflow:hidden;text-overflow:ellipsis;">${sel.text || 'Sửa chữ...'}</span>
      </button>
      <div class="slider-row"><label><span>Cỡ chữ</span><span id="tv-sz">${sel.fontSize || 48}px</span></label><input type="range" id="t-size" min="12" max="220" value="${sel.fontSize || 48}"></div>
      <div class="grid-2">
        <div class="slider-row"><label><span>Giãn dòng</span><span id="tv-lh">${(sel.lineHeight || 1.25).toFixed(2)}</span></label><input type="range" id="t-lh" min="80" max="250" value="${Math.round((sel.lineHeight || 1.25) * 100)}"></div>
        <div class="slider-row"><label><span>Giãn chữ</span><span id="tv-ls">${sel.letterSpacing || 0}px</span></label><input type="range" id="t-ls" min="-5" max="30" value="${sel.letterSpacing || 0}"></div>
      </div>
      <div class="field"><label>Font chữ</label><select id="t-font">${fonts.map(f => `<option value='${f}' ${sel.fontFamily === f ? 'selected' : ''}>${f.split(',')[0].replace(/"/g, '')}</option>`).join('')}</select></div>
      <div class="grid-2">
        <button class="${sel.vertical ? 'active' : 'outline'}" id="t-vert" style="padding:6px 8px;font-size:11.5px;"><span class="ms sm">text_rotate_vertical</span> Chữ dọc</button>
        <select id="t-warp" style="padding:6px 8px;font-size:12px;">
          <option value="none" ${(sel.warpType || 'none') === 'none' ? 'selected' : ''}>Chữ thẳng</option>
          <option value="arc" ${sel.warpType === 'arc' ? 'selected' : ''}>Uốn vòng cung</option>
          <option value="wave" ${sel.warpType === 'wave' ? 'selected' : ''}>Uốn lượn sóng</option>
        </select>
      </div>
      ${(sel.warpType && sel.warpType !== 'none' && !sel.vertical) ? `<div class="slider-row"><label><span>Độ uốn cong</span><span id="tv-wa">${sel.warpAmount || 0}%</span></label><input type="range" id="t-wa" min="-100" max="100" value="${sel.warpAmount || 0}"></div>` : ''}
      <div class="row">
        <button class="${sel.fontWeight >= 700 ? 'active' : 'outline'}" id="t-b" style="flex:1;padding:6px 0;" title="In đậm"><span class="ms sm">format_bold</span></button>
        <button class="${sel.fontStyle === 'italic' ? 'active' : 'outline'}" id="t-i" style="flex:1;padding:6px 0;" title="In nghiêng"><span class="ms sm">format_italic</span></button>
        <button class="${sel.underline ? 'active' : 'outline'}" id="t-u" style="flex:1;padding:6px 0;" title="Gạch chân"><span class="ms sm">format_underlined</span></button>
        <button class="${sel.align === 'left' ? 'active' : 'outline'}" id="t-al" style="flex:1;padding:6px 0;" title="Căn trái"><span class="ms sm">format_align_left</span></button>
        <button class="${sel.align === 'center' ? 'active' : 'outline'}" id="t-ac" style="flex:1;padding:6px 0;" title="Căn giữa"><span class="ms sm">format_align_center</span></button>
        <button class="${sel.align === 'right' ? 'active' : 'outline'}" id="t-ar" style="flex:1;padding:6px 0;" title="Căn phải"><span class="ms sm">format_align_right</span></button>
      </div>
      <div class="row-between"><span>Màu / Gradient</span><div class="row"><input type="color" id="t-c" value="${sel.color || '#ffffff'}"><input type="color" id="t-g" value="${sel.gradientEnd || sel.color || '#ffffff'}"><button class="outline icon-btn" id="t-gc" style="width:32px;height:32px;" title="Tắt Gradient"><span class="ms sm">format_color_reset</span></button></div></div>
      <div class="row-between"><span>Viền (Stroke)</span><div class="row"><input type="color" id="t-sc" value="${sel.strokeColor || '#000000'}"><input type="number" id="t-sw" value="${sel.strokeWidth || 0}" min="0" max="30" style="width:62px;"></div></div>
      <div class="row-between"><span>Bóng / Glow</span><div class="row"><input type="color" id="t-shc" value="${sel.shadowColor?.startsWith('#') ? sel.shadowColor : '#000000'}"><input type="number" id="t-shb" value="${sel.shadowBlur || 0}" min="0" max="60" style="width:62px;"></div></div>
      <div class="prop-title">Kiểu chữ nhanh</div>
      <div class="mini-grid" id="t-pre"></div>`;
    el.appendChild(g);

    g.querySelector('#t-imp-font').onclick = () => document.getElementById('file-font-input').click();
    g.querySelector('#t-open-modal').onclick = () => this.openTextModal(sel);
    g.querySelector('#t-size').oninput = (e) => { sel.fontSize = +e.target.value; g.querySelector('#tv-sz').textContent = e.target.value + 'px'; this.engine.requestRender(); };
    g.querySelector('#t-size').onchange = () => this.commitChange();
    g.querySelector('#t-font').onchange = (e) => {
      sel.fontFamily = e.target.value;
      if (sel.fontFamily.includes('"Anton"')) sel.fontWeight = '400';
      this.commitChange();
      this.engine.requestRender();
      if (document.fonts?.load) document.fonts.load(TextEngine.getFontString(sel)).then(() => this.engine.requestRender());
    };
    g.querySelector('#t-lh').oninput = (e) => { sel.lineHeight = +e.target.value / 100; g.querySelector('#tv-lh').textContent = sel.lineHeight.toFixed(2); this.engine.requestRender(); };
    g.querySelector('#t-lh').onchange = () => this.commitChange();
    g.querySelector('#t-ls').oninput = (e) => { sel.letterSpacing = +e.target.value; g.querySelector('#tv-ls').textContent = e.target.value + 'px'; this.engine.requestRender(); };
    g.querySelector('#t-ls').onchange = () => this.commitChange();
    g.querySelector('#t-vert').onclick = () => { sel.vertical = !sel.vertical; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#t-warp').onchange = (e) => { sel.warpType = e.target.value; if (sel.warpType !== 'none' && !sel.warpAmount) sel.warpAmount = 45; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    if (g.querySelector('#t-wa')) {
      g.querySelector('#t-wa').oninput = (e) => { sel.warpAmount = +e.target.value; g.querySelector('#tv-wa').textContent = e.target.value + '%'; this.engine.requestRender(); };
      g.querySelector('#t-wa').onchange = () => this.commitChange();
    }
    g.querySelector('#t-b').onclick = () => { sel.fontWeight = sel.fontWeight >= 700 ? '400' : '800'; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#t-i').onclick = () => { sel.fontStyle = sel.fontStyle === 'italic' ? 'normal' : 'italic'; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#t-u').onclick = () => { sel.underline = !sel.underline; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#t-al').onclick = () => { sel.align = 'left'; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#t-ac').onclick = () => { sel.align = 'center'; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#t-ar').onclick = () => { sel.align = 'right'; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    g.querySelector('#t-c').oninput = (e) => { sel.color = e.target.value; this.engine.requestRender(); };
    g.querySelector('#t-c').onchange = () => this.commitChange();
    g.querySelector('#t-g').oninput = (e) => { sel.gradientEnd = e.target.value; this.engine.requestRender(); };
    g.querySelector('#t-g').onchange = () => this.commitChange();
    g.querySelector('#t-gc').onclick = () => { sel.gradientEnd = ''; this.commitChange(); this.engine.requestRender(); };
    g.querySelector('#t-sc').oninput = (e) => { sel.strokeColor = e.target.value; this.engine.requestRender(); };
    g.querySelector('#t-sw').oninput = (e) => { sel.strokeWidth = Math.max(0, +e.target.value || 0); this.engine.requestRender(); };
    g.querySelector('#t-sw').onchange = () => this.commitChange();
    g.querySelector('#t-shc').oninput = (e) => { sel.shadowColor = e.target.value; this.engine.requestRender(); };
    g.querySelector('#t-shb').oninput = (e) => { sel.shadowBlur = Math.max(0, +e.target.value || 0); this.engine.requestRender(); };
    g.querySelector('#t-shb').onchange = () => this.commitChange();

    Object.entries(TEXT_PRESETS).forEach(([k, p]) => {
      const b = document.createElement('button'); b.className = 'mini-tile'; b.textContent = p.name;
      b.onclick = () => {
        Object.assign(sel, { fontFamily: p.fontFamily, fontWeight: p.fontWeight, color: p.color, gradientEnd: p.gradientEnd || '', strokeColor: p.strokeColor || '#000', strokeWidth: p.strokeWidth || 0, shadowColor: p.shadowColor || 'transparent', shadowBlur: p.shadowBlur || 0, shadowX: p.shadowX || 0, shadowY: p.shadowY || 0, bgHighlight: p.bgHighlight || '' });
        this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
        if (document.fonts?.load) document.fonts.load(TextEngine.getFontString(sel)).then(() => this.engine.requestRender());
      };
      g.querySelector('#t-pre').appendChild(b);
    });
  }

  renderShapeProps(el, sel) {
    const g = document.createElement('div');
    g.className = 'prop-group';
    g.innerHTML = `
      <div class="prop-title">Kiểu hình khối</div>
      <div class="row-between"><span>Màu / Gradient</span><div class="row"><input type="color" id="s-f" value="${sel.fill && sel.fill !== 'transparent' ? sel.fill : '#4F9CF9'}"><input type="color" id="s-g" value="${sel.gradientEnd || '#8B5CF6'}"><button class="outline icon-btn" id="s-nf" style="width:32px;height:32px;" title="Nền rỗng"><span class="ms sm">format_color_reset</span></button></div></div>
      <div class="row-between"><span>Viền (Stroke)</span><div class="row"><input type="color" id="s-sc" value="${sel.stroke || '#ffffff'}"><input type="number" id="s-sw" value="${sel.strokeWidth || 0}" min="0" max="40" style="width:62px;"></div></div>
      ${sel.shapeType === 'roundRect' ? `<div class="slider-row"><label><span>Bo góc</span><span>${sel.radius ?? 24}px</span></label><input type="range" id="s-r" min="0" max="120" value="${sel.radius ?? 24}"></div>` : ''}
      <div class="slider-row"><label><span>Đổ bóng</span><span>${sel.shadowBlur || 0}px</span></label><input type="range" id="s-sh" min="0" max="50" value="${sel.shadowBlur || 0}"></div>`;
    el.appendChild(g);
    g.querySelector('#s-f').oninput = (e) => { sel.fill = e.target.value; sel.gradientEnd = ''; this.engine.requestRender(); };
    g.querySelector('#s-f').onchange = () => this.commitChange();
    g.querySelector('#s-g').oninput = (e) => { sel.gradientEnd = e.target.value; this.engine.requestRender(); };
    g.querySelector('#s-g').onchange = () => this.commitChange();
    g.querySelector('#s-nf').onclick = () => { sel.fill = 'transparent'; sel.gradientEnd = ''; this.commitChange(); this.engine.requestRender(); };
    g.querySelector('#s-sc').oninput = (e) => { sel.stroke = e.target.value; this.engine.requestRender(); };
    g.querySelector('#s-sw').oninput = (e) => { sel.strokeWidth = Math.max(0, +e.target.value || 0); this.engine.requestRender(); };
    g.querySelector('#s-sw').onchange = () => this.commitChange();
    if (g.querySelector('#s-r')) { g.querySelector('#s-r').oninput = (e) => { sel.radius = +e.target.value; this.engine.requestRender(); }; g.querySelector('#s-r').onchange = () => this.commitChange(); }
    g.querySelector('#s-sh').oninput = (e) => { sel.shadowBlur = +e.target.value; this.engine.requestRender(); };
    g.querySelector('#s-sh').onchange = () => this.commitChange();
  }

  addAdjustmentLayer() {
    const layer = {
      id: Utils.uid(), type: 'adjustment', name: 'Adjustment Layer',
      x: this.doc.width / 2, y: this.doc.height / 2,
      width: this.doc.width, height: this.doc.height,
      rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false,
      compareOriginal: false, adjustments: Utils.defaultAdjustments()
    };
    this.doc.layers.push(layer);
    this.selectedLayerId = layer.id;
    this.photoSubTab = 'light';
    this.commitChange(); this.switchTab('props'); this.renderQuickActionBar(); this.engine.requestRender();
    Utils.toast('Đã thêm Adjustment Layer');
  }

  trimCanvasToContent(srcCanvas) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const data = srcCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      let row = y * w * 4;
      for (let x = 0; x < w; x++, row += 4) {
        if (data[row + 3] > 2) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;
    const pad = 2;
    minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
    const tw = maxX - minX + 1, th = maxY - minY + 1;
    const out = document.createElement('canvas'); out.width = tw; out.height = th;
    out.getContext('2d').drawImage(srcCanvas, minX, minY, tw, th, 0, 0, tw, th);
    return { canvas: out, x: minX + tw / 2, y: minY + th / 2, width: tw, height: th };
  }

  async mergeDownSelected() {
    const idx = this.doc.layers.findIndex(l => l.id === this.selectedLayerId);
    if (idx <= 0) { Utils.toast('Không có Layer nào bên dưới để gộp'); return; }
    const top = this.doc.layers[idx], bot = this.doc.layers[idx - 1];
    if (top.locked || bot.locked) { Utils.toast('Hãy mở khóa cả 2 Layer trước khi gộp'); return; }

    await this.preloadDocumentAssets();

    const c = document.createElement('canvas');
    c.width = this.doc.width; c.height = this.doc.height;
    const ctx = c.getContext('2d');
    const tempDoc = {
      ...this.doc,
      layers: [{ ...bot, visible: true }, { ...top, visible: true }]
    };
    this.engine.renderDocumentToContext(ctx, tempDoc, { transparentBg: true, forExport: true, exportScale: 1 });

    const trimmed = this.trimCanvasToContent(c);
    if (!trimmed) { Utils.toast('Kết quả gộp đang trống'); return; }

    const url = trimmed.canvas.toDataURL('image/png');
    await this.imgProc.loadImage(url);
    const mergedLayer = {
      id: Utils.uid(), type: 'image', name: `${bot.name} (Merged)`, src: url,
      x: Math.round(trimmed.x), y: Math.round(trimmed.y),
      width: Math.round(trimmed.width), height: Math.round(trimmed.height),
      rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false,
      flipX: false, flipY: false, compareOriginal: false,
      adjustments: Utils.defaultAdjustments(), style: Utils.defaultLayerStyle()
    };

    this.doc.layers.splice(idx - 1, 2, mergedLayer);
    this.selectedLayerId = mergedLayer.id;
    this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
    Utils.toast('Đã gộp Layer xuống dưới');
  }

  async flattenImage() {
    if (!this.doc.layers.length) return;
    await this.preloadDocumentAssets();

    const isTrans = this.doc.bg?.type === 'transparent';
    const c = document.createElement('canvas');
    c.width = this.doc.width; c.height = this.doc.height;
    const ctx = c.getContext('2d');
    this.engine.renderDocumentToContext(ctx, this.doc, { transparentBg: isTrans, forExport: true, exportScale: 1 });

    const url = c.toDataURL('image/png');
    await this.imgProc.loadImage(url);
    const flatLayer = {
      id: Utils.uid(), type: 'image', name: 'Ảnh đã làm phẳng', src: url,
      x: Math.round(this.doc.width / 2), y: Math.round(this.doc.height / 2),
      width: this.doc.width, height: this.doc.height,
      rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false,
      flipX: false, flipY: false, compareOriginal: false,
      adjustments: Utils.defaultAdjustments(), style: Utils.defaultLayerStyle()
    };

    this.doc.layers = [flatLayer];
    if (!isTrans) this.doc.bg = { type: 'transparent' };
    this.selectedLayerId = flatLayer.id;
    this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
    Utils.toast('Đã làm phẳng toàn bộ Layer (Ctrl+Z để hoàn tác)');
  }

  renderLayersPanel(el) {
    const selIdx = this.doc.layers.findIndex(l => l.id === this.selectedLayerId);
    const canMergeDown = selIdx > 0;
    const canFlatten = this.doc.layers.length > 0;

    const head = document.createElement('div');
    head.className = 'prop-title';
    head.innerHTML = `<span>Layers (${this.doc.layers.length})</span>`;
    el.appendChild(head);

    const actions = document.createElement('div');
    actions.className = 'grid-3';
    actions.innerHTML = `
      <button class="outline" id="btn-add-adj" style="padding:6px 4px;font-size:11px;" title="Thêm Adjustment Layer">
        <span class="ms sm" style="font-size:16px;">tune</span> Adjust
      </button>
      <button class="outline" id="btn-merge-down" style="padding:6px 4px;font-size:11px;" ${canMergeDown ? '' : 'disabled'} title="Gộp Layer đang chọn xuống lớp dưới">
        <span class="ms sm" style="font-size:16px;">merge_type</span> Gộp xuống
      </button>
      <button class="outline" id="btn-flatten" style="padding:6px 4px;font-size:11px;" ${canFlatten ? '' : 'disabled'} title="Gộp toàn bộ thành 1 ảnh">
        <span class="ms sm" style="font-size:16px;">layers_clear</span> Làm phẳng
      </button>`;
    el.appendChild(actions);

    actions.querySelector('#btn-add-adj').onclick = () => this.addAdjustmentLayer();
    actions.querySelector('#btn-merge-down').onclick = () => this.mergeDownSelected();
    actions.querySelector('#btn-flatten').onclick = () => this.flattenImage();
    if (!this.doc.layers.length) { el.insertAdjacentHTML('beforeend', `<div style="color:var(--text-2);font-size:12px;">Chưa có Layer nào.</div>`); return; }

    const listWrap = document.createElement('div');
    listWrap.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
    el.appendChild(listWrap);

    const typeIco = { text: 'title', image: 'image', shape: 'category', drawing: 'brush', adjustment: 'tune' };
    const startRename = (layer, nameEl) => {
      if (nameEl.querySelector('input')) return;
      const inp = document.createElement('input');
      inp.type = 'text'; inp.className = 'layer-name-input'; inp.value = layer.name || '';
      nameEl.replaceWith(inp);
      inp.focus(); inp.select();
      let done = false;
      const finish = (save) => {
        if (done) return; done = true;
        const val = inp.value.trim();
        if (save && val && val !== layer.name) { layer.name = val; this.commitChange(); }
        this.renderRightPanel();
      };
      inp.onblur = () => finish(true);
      inp.onkeydown = (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
        else if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
      };
      inp.onclick = (ev) => ev.stopPropagation();
    };

    [...this.doc.layers].reverse().forEach((l, revIdx) => {
      const realIdx = this.doc.layers.length - 1 - revIdx;
      const item = document.createElement('div');
      item.className = 'layer-item' + (l.id === this.selectedLayerId ? ' active' : '');
      item.dataset.realIdx = realIdx;
      item.innerHTML = `<span class="ms sm layer-drag" title="Giữ và kéo để sắp xếp">drag_indicator</span>
        <span class="ms sm" style="color:var(--accent)">${typeIco[l.type] || 'layers'}</span>
        ${l.mask ? `<span class="layer-mask-badge" title="Có Layer Mask"><span class="ms" style="font-size:13px;">filter_b_and_w</span></span>` : ''}
        <span class="layer-name" title="Nhấp đúp để đổi tên">${l.name}</span>
        <button data-act="rename" title="Đổi tên"><span class="ms sm" data-act="rename">edit</span></button>
        <button data-act="lock" title="Khóa"><span class="ms sm" data-act="lock">${l.locked ? 'lock' : 'lock_open'}</span></button>
        <button data-act="vis" title="Ẩn/Hiện"><span class="ms sm" data-act="vis">${l.visible ? 'visibility' : 'visibility_off'}</span></button>`;

      const nameEl = item.querySelector('.layer-name');
      nameEl.ondblclick = (e) => { e.stopPropagation(); startRename(l, nameEl); };

      // Kéo-thả sắp xếp Layer (Pointer Events - hỗ trợ cả chuột & chạm mobile)
      const handle = item.querySelector('.layer-drag');
      handle.onpointerdown = (e) => {
        e.stopPropagation(); e.preventDefault();
        handle.setPointerCapture(e.pointerId);
        item.classList.add('dragging');
        let targetRealIdx = realIdx;

        const clearIndicators = () => listWrap.querySelectorAll('.layer-item').forEach(x => x.classList.remove('drag-over-top', 'drag-over-bottom'));
        const onMove = (ev) => {
          clearIndicators();
          const rows = [...listWrap.querySelectorAll('.layer-item')];
          for (const row of rows) {
            const r = row.getBoundingClientRect();
            if (ev.clientY >= r.top && ev.clientY <= r.bottom) {
              const rIdx = +row.dataset.realIdx;
              const isUpperHalf = ev.clientY < r.top + r.height / 2;
              row.classList.add(isUpperHalf ? 'drag-over-top' : 'drag-over-bottom');
              // Danh sách hiển thị đảo ngược: trên cùng = chỉ số mảng lớn nhất
              targetRealIdx = isUpperHalf ? rIdx : Math.max(0, rIdx - 1);
              if (rIdx > realIdx && !isUpperHalf) targetRealIdx = rIdx - 1;
              if (rIdx < realIdx && isUpperHalf) targetRealIdx = rIdx + 1;
              break;
            }
          }
        };
        const onEnd = () => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onEnd);
          handle.removeEventListener('pointercancel', onEnd);
          item.classList.remove('dragging');
          clearIndicators();
          targetRealIdx = Utils.clamp(targetRealIdx, 0, this.doc.layers.length - 1);
          if (targetRealIdx !== realIdx) {
            const [moved] = this.doc.layers.splice(realIdx, 1);
            this.doc.layers.splice(targetRealIdx, 0, moved);
            this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
          }
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onEnd);
        handle.addEventListener('pointercancel', onEnd);
      };

      item.onclick = (e) => {
        if (e.target.closest('.layer-drag') || e.target.matches('input')) return;
        const act = e.target.dataset.act;
        if (!act) { this.selectLayer(l.id); return; }
        e.stopPropagation();
        if (act === 'rename') { startRename(l, nameEl); return; }
        if (act === 'lock') l.locked = !l.locked;
        else if (act === 'vis') l.visible = !l.visible;
        this.commitChange(); this.renderQuickActionBar(); this.renderRightPanel(); this.engine.requestRender();
      };
      listWrap.appendChild(item);
    });
  }

  renderElementsPanel(el) {
    el.innerHTML = `
      <div class="prop-group"><div class="prop-title">Hình khối & Đường kẻ</div><div class="grid-4" id="el-s"></div></div>
      <div class="prop-group"><div class="prop-title">Kiểu chữ mẫu</div><div class="mini-grid" id="el-t"></div></div>
      <div class="prop-group"><button class="outline" id="el-up"><span class="ms sm">upload</span> Tải ảnh / SVG</button></div>`;
    ShapeEngine.SHAPES.forEach(s => {
      const b = document.createElement('button'); b.className = 'mini-tile'; b.title = s.label;
      b.innerHTML = `<span class="ms">${s.ico}</span><span>${s.label}</span>`;
      b.onclick = () => this.addShapeLayer(s.id);
      el.querySelector('#el-s').appendChild(b);
    });
    Object.entries(TEXT_PRESETS).forEach(([k, p]) => {
      const b = document.createElement('button'); b.className = 'mini-tile'; b.textContent = p.name;
      b.onclick = () => this.addTextLayer(k);
      el.querySelector('#el-t').appendChild(b);
    });
    el.querySelector('#el-up').onclick = () => this.setTool('image');
  }

  renderCanvasPanel(el) {
    const bg = this.doc.bg || { type: 'solid', color: '#ffffff', color2: '#1e3a8a', angle: 135 };
    el.innerHTML = `
      <div class="prop-group">
        <div class="prop-title">Nền Canvas</div>
        <div class="grid-3">
          <button class="${bg.type === 'solid' ? 'active' : 'outline'}" id="bg-s" title="Màu đơn"><span class="ms sm">format_color_fill</span></button>
          <button class="${bg.type === 'gradient' ? 'active' : 'outline'}" id="bg-g" title="Gradient"><span class="ms sm">gradient</span></button>
          <button class="${bg.type === 'transparent' ? 'active' : 'outline'}" id="bg-t" title="Trong suốt"><span class="ms sm">grid_4x4</span></button>
        </div>
        ${bg.type !== 'transparent' ? `<div class="row-between"><span>Màu 1</span><input type="color" id="bg-c1" value="${bg.color || '#ffffff'}"></div>` : ''}
        ${bg.type === 'gradient' ? `<div class="row-between"><span>Màu 2</span><input type="color" id="bg-c2" value="${bg.color2 || '#1e3a8a'}"></div><div class="slider-row"><label><span>Góc Gradient</span><span>${bg.angle ?? 135}°</span></label><input type="range" id="bg-ang" min="0" max="360" value="${bg.angle ?? 135}"></div>` : ''}
      </div>
      <div class="prop-group">
        <div class="prop-title">Đổi kích thước & Reflow</div>
        <div class="grid-2">
          <div class="field"><label>Rộng</label><input type="number" id="c-w" value="${this.doc.width}"></div>
          <div class="field"><label>Cao</label><input type="number" id="c-h" value="${this.doc.height}"></div>
        </div>
        <button class="primary" id="c-rz"><span class="ms sm">aspect_ratio</span> Áp dụng & Reflow</button>
        <div class="grid-2"><button class="outline" id="rf-169">16:9</button><button class="outline" id="rf-11">1:1</button><button class="outline" id="rf-916">9:16</button><button class="outline" id="rf-45">4:5</button></div>
      </div>`;
    el.querySelector('#bg-s').onclick = () => { this.doc.bg = { ...bg, type: 'solid' }; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    el.querySelector('#bg-g').onclick = () => { this.doc.bg = { ...bg, type: 'gradient', color2: bg.color2 || '#1e3a8a', angle: bg.angle ?? 135 }; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    el.querySelector('#bg-t').onclick = () => { this.doc.bg = { ...bg, type: 'transparent' }; this.commitChange(); this.renderRightPanel(); this.engine.requestRender(); };
    if (el.querySelector('#bg-c1')) { el.querySelector('#bg-c1').oninput = (e) => { this.doc.bg.color = e.target.value; this.engine.requestRender(); }; el.querySelector('#bg-c1').onchange = () => this.commitChange(); }
    if (el.querySelector('#bg-c2')) { el.querySelector('#bg-c2').oninput = (e) => { this.doc.bg.color2 = e.target.value; this.engine.requestRender(); }; el.querySelector('#bg-c2').onchange = () => this.commitChange(); el.querySelector('#bg-ang').oninput = (e) => { this.doc.bg.angle = +e.target.value; this.engine.requestRender(); }; el.querySelector('#bg-ang').onchange = () => this.commitChange(); }
    el.querySelector('#c-rz').onclick = () => this.resizeAndReflow(Utils.clamp(+el.querySelector('#c-w').value || 1080, 64, 4096), Utils.clamp(+el.querySelector('#c-h').value || 1080, 64, 4096));
    el.querySelector('#rf-169').onclick = () => this.resizeAndReflow(1280, 720);
    el.querySelector('#rf-11').onclick = () => this.resizeAndReflow(1080, 1080);
    el.querySelector('#rf-916').onclick = () => this.resizeAndReflow(1080, 1920);
    el.querySelector('#rf-45').onclick = () => this.resizeAndReflow(1080, 1350);

    const guides = this.doc.guides || (this.doc.guides = []);
    const gBox = document.createElement('div');
    gBox.className = 'prop-group';
    gBox.innerHTML = `
      <div class="prop-title"><span>Thước đo & Đường gióng (${guides.length})</span></div>
      <div class="grid-3">
        <button class="${this.engine.showRulers ? 'active' : 'outline'}" id="gd-ruler" style="padding:6px 4px;font-size:11px;"><span class="ms sm">straighten</span> Thước</button>
        <button class="${this.showGuides ? 'active' : 'outline'}" id="gd-vis" style="padding:6px 4px;font-size:11px;"><span class="ms sm">${this.showGuides ? 'visibility' : 'visibility_off'}</span> Hiện</button>
        <button class="${this.guidesLocked ? 'active' : 'outline'}" id="gd-lock" style="padding:6px 4px;font-size:11px;"><span class="ms sm">${this.guidesLocked ? 'lock' : 'lock_open'}</span> Khóa</button>
      </div>
      <div class="grid-2">
        <button class="outline" id="gd-mid-v" style="font-size:11.5px;">+ Giữa dọc (50%)</button>
        <button class="outline" id="gd-mid-h" style="font-size:11.5px;">+ Giữa ngang (50%)</button>
      </div>
      <div class="row">
        <select id="gd-axis" style="width:90px;"><option value="v">Dọc (X)</option><option value="h">Ngang (Y)</option></select>
        <input type="number" id="gd-pos" value="${Math.round(this.doc.width / 2)}" placeholder="px">
        <button class="primary" id="gd-add" style="padding:7px 10px;"><span class="ms sm">add</span></button>
      </div>
      ${guides.length ? `<div style="display:flex;flex-direction:column;gap:5px;max-height:130px;overflow-y:auto;">
        ${guides.map(g => `<div class="row-between" style="background:var(--bg-sec);border:1px solid var(--border);border-radius:8px;padding:4px 8px;font-size:12px;">
          <span>${g.axis === 'v' ? 'Dọc X' : 'Ngang Y'}: <b>${Math.round(g.pos)} px</b></span>
          <button class="danger icon-btn" data-del-gd="${g.id}" style="width:26px;height:26px;"><span class="ms sm" data-del-gd="${g.id}">close</span></button>
        </div>`).join('')}
      </div>
      <button class="danger outline" id="gd-clr" style="font-size:11.5px;"><span class="ms sm">delete_sweep</span> Xóa tất cả đường gióng</button>` : ''}`;
    el.appendChild(gBox);

    gBox.querySelector('#gd-ruler').onclick = () => this.toggleRulers();
    gBox.querySelector('#gd-vis').onclick = () => { this.showGuides = !this.showGuides; this.renderRightPanel(); this.engine.requestRender(); };
    gBox.querySelector('#gd-lock').onclick = () => { this.guidesLocked = !this.guidesLocked; this.renderRightPanel(); this.engine.requestRender(); };
    const addG = (axis, pos) => {
      this.showGuides = true;
      guides.push({ id: Utils.uid(), axis, pos: Math.round(pos) });
      this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
    };
    gBox.querySelector('#gd-mid-v').onclick = () => addG('v', this.doc.width / 2);
    gBox.querySelector('#gd-mid-h').onclick = () => addG('h', this.doc.height / 2);
    gBox.querySelector('#gd-add').onclick = () => addG(gBox.querySelector('#gd-axis').value, parseFloat(gBox.querySelector('#gd-pos').value) || 0);
    gBox.querySelectorAll('[data-del-gd]').forEach(btn => btn.onclick = (e) => {
      const id = e.target.dataset.delGd;
      this.doc.guides = guides.filter(x => x.id !== id);
      this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
    });
    if (gBox.querySelector('#gd-clr')) gBox.querySelector('#gd-clr').onclick = () => {
      this.doc.guides = []; this.commitChange(); this.renderRightPanel(); this.engine.requestRender();
      Utils.toast('Đã xóa toàn bộ đường gióng');
    };
  }
}