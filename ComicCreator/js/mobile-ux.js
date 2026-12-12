/**
 * MobileUXManager – Nâng cấp toàn diện trải nghiệm chỉnh sửa trên thiết bị di động:
 *   - Bottom Sheet kéo-thả (Peek 52% để thấy canvas live / Expand 84% / Vuốt xuống đóng)
 *   - Thanh thao tác ngữ cảnh (Contextual Selection Bar) nổi phía trên bottom-nav
 *   - Bàn phím dịch chuyển tinh (Fine Nudge D-Pad 1px / 5px) tránh ngón tay che đối tượng
 *   - Menu Dự án gọn gàng giải phóng Topbar cho Undo/Redo
 *   - Hộp thoại sửa chữ thân thiện bàn phím ảo (thay thế inline contenteditable trên mobile)
 */
class MobileUXManager {
  constructor(app) {
    this.app = app;
    this.nudgeOpen = false;
    this.exprOpen = false;
    this.nudgeStep = 2;
    this.selBarEl = null;
    this.nudgeEl = null;
    this.exprBarEl = null;
    this._activeDrawer = null;
  }

  isMobile() {
    return window.innerWidth <= 768;
  }

  init() {
    this._setupBottomSheetHandles();
    this._createContextualUI();
    this._bindMobileMenu();
    this.onSelectionChange();

    window.addEventListener('resize', () => {
      if (!this.isMobile()) {
        this._resetSheetExpanded();
        this.nudgeOpen = false;
      }
      this.onSelectionChange();
    });
  }

  // ==========================================================================
  // 1. BOTTOM SHEET DRAG HANDLE (VUỐT MỞ RỘNG / THU GỌN / ĐÓNG)
  // ==========================================================================
  _setupBottomSheetHandles() {
    const sheets = [
      document.getElementById('left-sidebar'),
      document.getElementById('right-sidebar')
    ];

    sheets.forEach((sheet) => {
      if (!sheet || sheet.querySelector('.sheet-drag-handle')) return;
      const handle = document.createElement('div');
      handle.className = 'sheet-drag-handle';
      handle.innerHTML = `<button type="button" class="sheet-expand-btn" title="Mở rộng / Thu gọn"><span class="ms">expand_less</span></button>`;
      sheet.insertBefore(handle, sheet.firstChild);

      const expBtn = handle.querySelector('.sheet-expand-btn');
      const syncExpIcon = () => {
        const expanded = sheet.classList.contains('sheet-expanded');
        expBtn.querySelector('.ms').textContent = expanded ? 'expand_more' : 'expand_less';
      };

      expBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sheet.classList.toggle('sheet-expanded');
        syncExpIcon();
      });

      let startY = 0;
      let dragging = false;

      handle.addEventListener('touchstart', (e) => {
        if (e.target.closest('.sheet-expand-btn')) return;
        startY = e.touches[0].clientY;
        dragging = true;
      }, { passive: true });

      handle.addEventListener('touchend', (e) => {
        if (!dragging) return;
        dragging = false;
        const endY = e.changedTouches[0].clientY;
        const dy = endY - startY;
        if (dy < -42) {
          sheet.classList.add('sheet-expanded');
        } else if (dy > 42) {
          if (sheet.classList.contains('sheet-expanded')) {
            sheet.classList.remove('sheet-expanded');
          } else {
            this.app.uiManager.closeAllDrawers();
          }
        }
        syncExpIcon();
      }, { passive: true });
    });
  }

  _resetSheetExpanded() {
    ['left-sidebar', 'right-sidebar'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('sheet-expanded');
      const ic = el.querySelector('.sheet-expand-btn .ms');
      if (ic) ic.textContent = 'expand_less';
    });
  }

  onDrawerStateChange(drawerName) {
    this._activeDrawer = drawerName;
    if (!drawerName) {
      this._resetSheetExpanded();
    }
    this.onSelectionChange();
  }

  // ==========================================================================
  // 2. THANH THAO TÁC NGỮ CẢNH & BÀN PHÍM DỊCH CHUYỂN TINH (D-PAD)
  // ==========================================================================
  _createContextualUI() {
    const viewport = document.getElementById('canvas-viewport');
    if (!viewport) return;

    this.selBarEl = document.createElement('div');
    this.selBarEl.id = 'mobile-selection-bar';
    this.selBarEl.className = 'mob-selection-bar mob-float-ui hidden';
    viewport.appendChild(this.selBarEl);

    this.exprBarEl = document.createElement('div');
    this.exprBarEl.id = 'mobile-expr-bar';
    this.exprBarEl.className = 'mob-expr-bar mob-float-ui hidden';
    viewport.appendChild(this.exprBarEl);

    this.nudgeEl = document.createElement('div');
    this.nudgeEl.id = 'mobile-nudge-pad';
    this.nudgeEl.className = 'mob-nudge-pad mob-float-ui hidden';
    this.nudgeEl.innerHTML = `
      <div class="mob-nudge-row">
        <button type="button" class="mob-nudge-btn" data-nudge="0,-1"><span class="ms">keyboard_arrow_up</span></button>
      </div>
      <div class="mob-nudge-row">
        <button type="button" class="mob-nudge-btn" data-nudge="-1,0"><span class="ms">keyboard_arrow_left</span></button>
        <button type="button" class="mob-nudge-step" id="mob-nudge-step">${this.nudgeStep}px</button>
        <button type="button" class="mob-nudge-btn" data-nudge="1,0"><span class="ms">keyboard_arrow_right</span></button>
      </div>
      <div class="mob-nudge-row">
        <button type="button" class="mob-nudge-btn" data-nudge="0,1"><span class="ms">keyboard_arrow_down</span></button>
      </div>`;
    viewport.appendChild(this.nudgeEl);

    this.nudgeEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const stepBtn = e.target.closest('#mob-nudge-step');
      if (stepBtn) {
        this.nudgeStep = this.nudgeStep === 1 ? 5 : (this.nudgeStep === 5 ? 10 : 1);
        stepBtn.textContent = `${this.nudgeStep}px`;
        return;
      }
      const btn = e.target.closest('[data-nudge]');
      if (!btn) return;
      const [dx, dy] = btn.dataset.nudge.split(',').map(Number);
      this.app._nudgeSelected(dx * this.nudgeStep, dy * this.nudgeStep);
    });
  }

  onSelectionChange() {
    if (!this.selBarEl || !this.nudgeEl) return;
    const ids = this.app.selectedIds || [];
    const shouldShow = this.isMobile() && ids.length > 0 && !this._activeDrawer;

    document.body.classList.toggle('mob-has-selection', shouldShow);
    this.selBarEl.classList.toggle('hidden', !shouldShow);

    if (!shouldShow) {
      this.nudgeOpen = false;
      this.exprOpen = false;
      this.nudgeEl.classList.add('hidden');
      if (this.exprBarEl) this.exprBarEl.classList.add('hidden');
      return;
    }

    const firstObj = ids.length === 1 ? this.app.projectManager.getObjectById(ids[0]) : null;
    const isTextLike = firstObj && ['bubble', 'text', 'sfx'].includes(firstObj.type) && !firstObj.locked;
    const isLocked = firstObj ? !!firstObj.locked : false;
    const exprSiblings = (firstObj && firstObj.type === 'image' && !firstObj.locked)
      ? this.app.assetManager.getExpressionSiblings(firstObj.assetId)
      : [];
    const hasExpressions = exprSiblings.length >= 2;
    if (!hasExpressions) this.exprOpen = false;

    const isBubble = firstObj && firstObj.type === 'bubble' && !firstObj.locked;
    this.selBarEl.innerHTML = `
      ${isTextLike ? `<button type="button" class="mob-sel-btn primary" data-act="edit-text"><span class="ms">edit_note</span><span>Sửa chữ</span></button>` : ''}
      ${hasExpressions ? `<button type="button" class="mob-sel-btn ${this.exprOpen ? 'active' : 'primary'}" data-act="expr"><span class="ms">mood</span><span>Biểu cảm</span></button>` : ''}
      ${isBubble ? `<button type="button" class="mob-sel-btn" data-act="point-tail"><span class="ms">near_me</span><span>Chỉ đuôi</span></button>` : ''}
      <button type="button" class="mob-sel-btn" data-act="props"><span class="ms">tune</span><span>Chỉnh</span></button>
      <button type="button" class="mob-sel-btn ${this.nudgeOpen ? 'active' : ''}" data-act="nudge" title="Dịch chuyển tinh"><span class="ms">open_with</span><span>Dịch</span></button>
      <button type="button" class="mob-sel-btn" data-act="dup"><span class="ms">content_copy</span><span>Nhân bản</span></button>
      ${ids.length === 1 ? `
        <button type="button" class="mob-sel-btn" data-act="up" title="Lên 1 lớp"><span class="ms">arrow_upward</span></button>
        <button type="button" class="mob-sel-btn" data-act="down" title="Xuống 1 lớp"><span class="ms">arrow_downward</span></button>
      ` : ''}
      <button type="button" class="mob-sel-btn ${isLocked ? 'active' : ''}" data-act="lock"><span class="ms">${isLocked ? 'lock' : 'lock_open'}</span></button>
      <button type="button" class="mob-sel-btn danger" data-act="del"><span class="ms">delete</span></button>
    `;

    this.nudgeEl.classList.toggle('hidden', !this.nudgeOpen);
    if (this.exprBarEl) {
      this.exprBarEl.classList.toggle('hidden', !(hasExpressions && this.exprOpen));
      if (hasExpressions && this.exprOpen) {
        this.exprBarEl.innerHTML = exprSiblings.map(s => `
          <button type="button" class="mob-expr-chip ${s.id === firstObj.assetId ? 'active' : ''}" data-mexpr="${s.id}">
            <img src="${this.app.assetManager.getDisplayUrl(s, 'thumb')}" alt="${this.app.uiManager.esc(s.expressionLabel || s.name)}"/>
            <span>${this.app.uiManager.esc(s.expressionLabel || s.name)}</span>
          </button>
        `).join('');
        this.exprBarEl.onclick = (ev) => {
          ev.stopPropagation();
          const c = ev.target.closest('[data-mexpr]');
          if (c && firstObj) this.app.switchCharacterExpression(firstObj, c.dataset.mexpr);
        };
      }
    }

    this.selBarEl.onclick = (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'edit-text' && firstObj) {
        this.openMobileTextEditor(firstObj);
      } else if (act === 'expr') {
        this.exprOpen = !this.exprOpen;
        if (this.exprOpen) this.nudgeOpen = false;
        this.onSelectionChange();
      } else if (act === 'point-tail' && firstObj) {
        this.app.startTailPointForBubble(firstObj);
      } else if (act === 'props') {
        this.app.uiManager.switchRightTab('properties');
        this.app.uiManager.toggleDrawer('right', true);
      } else if (act === 'nudge') {
        this.nudgeOpen = !this.nudgeOpen;
        this.onSelectionChange();
      } else if (act === 'dup') {
        document.getElementById('btn-duplicate').click();
      } else if (act === 'up' && firstObj) {
        if (this.app.projectManager.reorderLayer(firstObj.id, 'forward')) {
          this.app.commitChange('Đưa lớp lên');
        }
      } else if (act === 'down' && firstObj) {
        if (this.app.projectManager.reorderLayer(firstObj.id, 'backward')) {
          this.app.commitChange('Đưa lớp xuống');
        }
      } else if (act === 'lock') {
        ids.forEach((id) => {
          const o = this.app.projectManager.getObjectById(id);
          if (o) o.locked = !o.locked;
        });
        this.app.commitChange('Khóa/Mở khóa');
      } else if (act === 'del') {
        document.getElementById('btn-delete').click();
      }
    };
  }

  // ==========================================================================
  // 3. TRÌNH SỬA VĂN BẢN THÂN THIỆN BÀN PHÍM ẢO MOBILE
  // ==========================================================================
  openMobileTextEditor(obj) {
    if (!obj || obj.locked) return;
    const esc = (s) => this.app.uiManager.esc(s);
    const bodyHtml = `
      <div class="prop-row single">
        <div class="field">
          <label>Nội dung (${esc(obj.name || obj.type)})</label>
          <textarea id="mob-text-input" rows="4" style="font-size:16px;line-height:1.45;">${esc(obj.text || '')}</textarea>
        </div>
      </div>
      <div class="prop-row">
        <div class="field">
          <label>Cỡ chữ</label>
          <input id="mob-text-size" type="number" min="10" max="140" value="${obj.fontSize || 16}" />
        </div>
        <div class="field">
          <label>Căn lề</label>
          <select id="mob-text-align" ${obj.type === 'sfx' ? 'disabled' : ''}>
            <option value="center" ${obj.textAlign === 'center' ? 'selected' : ''}>Căn giữa</option>
            <option value="left" ${obj.textAlign === 'left' ? 'selected' : ''}>Căn trái</option>
            <option value="right" ${obj.textAlign === 'right' ? 'selected' : ''}>Căn phải</option>
          </select>
        </div>
      </div>`;

    this.app.uiManager.openModal(
      'Chỉnh sửa nội dung',
      bodyHtml,
      [
        { label: 'Hủy', onClick: () => this.app.uiManager.closeModal() },
        {
          label: 'Xong',
          primary: true,
          onClick: () => {
            const txtEl = document.getElementById('mob-text-input');
            const sizeEl = document.getElementById('mob-text-size');
            const alignEl = document.getElementById('mob-text-align');
            if (txtEl) obj.text = txtEl.value.replace(/\r/g, '').trim();
            if (sizeEl) obj.fontSize = Math.max(10, parseInt(sizeEl.value, 10) || obj.fontSize || 16);
            if (alignEl && obj.type !== 'sfx') obj.textAlign = alignEl.value;
            this.app.uiManager.closeModal();
            if (obj.type === 'bubble' && obj.autoFit) this.app.renderEngine.autoFitBubble(obj);
            this.app.commitChange('Sửa văn bản');
          }
        }
      ]
    );

    setTimeout(() => {
      const ta = document.getElementById('mob-text-input');
      if (ta) {
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
      }
    }, 60);
  }

  // ==========================================================================
  // 4. MENU DỰ ÁN MOBILE (GOM CÁC NÚT ÍT DÙNG KHỎI TOPBAR)
  // ==========================================================================
  _bindMobileMenu() {
    const btn = document.getElementById('btn-mobile-menu');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const proj = this.app.projectManager.project || {};
      const statusText = this.app.hasUnsavedChanges ? 'Chưa lưu' : 'Đã lưu ngoại tuyến';
      const bodyHtml = `
        <p style="font-size:12px;color:var(--text-2);margin-bottom:12px;">
          Dự án: <b style="color:var(--text-0)">${this.app.uiManager.esc(proj.name || 'TruyenTranh')}</b> • ${statusText}
        </p>
        <div class="mob-menu-grid">
          <button type="button" class="mob-menu-card" data-mact="new"><span class="ms">note_add</span><span>Dự án mới</span></button>
          <button type="button" class="mob-menu-card" data-mact="open"><span class="ms">folder_open</span><span>Mở tệp .lcp</span></button>
          <button type="button" class="mob-menu-card" data-mact="save"><span class="ms">save</span><span>Lưu cục bộ</span></button>
          <button type="button" class="mob-menu-card" data-mact="lcp"><span class="ms">archive</span><span>Đóng gói .lcp</span></button>
          <button type="button" class="mob-menu-card" data-mact="focus"><span class="ms">center_focus_strong</span><span>Tập trung khung</span></button>
          <button type="button" class="mob-menu-card" data-mact="fit"><span class="ms">fit_screen</span><span>Căn vừa trang</span></button>
          <button type="button" class="mob-menu-card" data-mact="install"><span class="ms">install_mobile</span><span>Cài App (Offline)</span></button>
          <button type="button" class="mob-menu-card" data-mact="guide"><span class="ms">help</span><span>Hướng dẫn</span></button>
        </div>
        <p style="font-size:11.5px;color:var(--text-2);margin-top:12px;line-height:1.5;">
          Mẹo cảm ứng: Chạm <b>2 ngón</b> để Hoàn tác (Undo), chạm <b>3 ngón</b> để Làm lại (Redo), kéo thanh nắm trên bảng để thu gọn/mở rộng.
        </p>`;

      this.app.uiManager.openModal(
        'Menu dự án',
        bodyHtml,
        [{ label: 'Đóng', primary: true, onClick: () => this.app.uiManager.closeModal() }]
      );

      document.getElementById('modal-body').onclick = (e) => {
        const card = e.target.closest('[data-mact]');
        if (!card) return;
        const act = card.dataset.mact;
        this.app.uiManager.closeModal();
        if (act === 'new') document.getElementById('btn-new').click();
        else if (act === 'open') document.getElementById('btn-open').click();
        else if (act === 'save') document.getElementById('btn-save').click();
        else if (act === 'lcp') this.app.openExportLcpModal();
        else if (act === 'focus') this.app.togglePanelFocusMode();
        else if (act === 'fit') this.app.renderEngine.fitCanvas();
        else if (act === 'install') this.app.installPwa();
        else if (act === 'guide') this.app.openGuideModal();
      };
    });
  }
}