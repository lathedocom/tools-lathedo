/**
 * js/app.js
 * Khởi tạo ứng dụng Pocket Codex Studio:
 * - Ánh xạ DOM
 * - Quản lý Project Explorer, Multi-Tab, Modal, Nhập/Xuất/Sao lưu tệp
 * - Gắn toàn bộ sự kiện bàn phím, thanh công cụ, cử chỉ vuốt Mobile & D-Pad
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  /* -------------------------------------------------------
     1. Bind DOM Element References
     ------------------------------------------------------- */
  Object.assign(PCS.el, {
    charMeasure: document.getElementById('char-measure'),
    drawer: document.getElementById('project-drawer'),
    backdrop: document.getElementById('drawer-backdrop'),
    fileList: document.getElementById('file-list'),
    tabBar: document.getElementById('tab-bar'),
    breadcrumb: document.getElementById('breadcrumb-file'),
    editorPane: document.getElementById('editor-pane'),
    gutter: document.getElementById('editor-gutter'),
    activeLineBar: document.getElementById('active-line-bar'),
    indentGuidesInner: document.getElementById('indent-guides-inner'),
    searchLayer: document.getElementById('search-layer'),
    syntaxLayer: document.getElementById('syntax-layer'),
    codeInput: document.getElementById('code-input'),
    findBar: document.getElementById('find-bar'),
    findInput: document.getElementById('find-input'),
    replaceInput: document.getElementById('replace-input'),
    findCount: document.getElementById('find-count'),
    btnMatchCase: document.getElementById('btn-match-case'),
    btnToggleGuides: document.getElementById('btn-toggle-guides'),
    previewPane: document.getElementById('preview-pane'),
    previewTitle: document.getElementById('preview-title'),
    previewIframe: document.getElementById('preview-iframe'),
    logcatPanel: document.getElementById('logcat-panel'),
    logcatOutput: document.getElementById('logcat-output'),
    tabBtnLogcat: document.getElementById('tab-btn-logcat'),
    tabBtnProblems: document.getElementById('tab-btn-problems'),
    problemsBadgeErr: document.getElementById('problems-badge-err'),
    problemsBadgeWarn: document.getElementById('problems-badge-warn'),
    logcatControls: document.getElementById('logcat-controls'),
    problemsControls: document.getElementById('problems-controls'),
    problemsOutput: document.getElementById('problems-output'),
    btnProbScopeFile: document.getElementById('btn-prob-scope-file'),
    btnProbScopeProject: document.getElementById('btn-prob-scope-project'),
    btnClearLogcat: document.getElementById('btn-clear-logcat'),
    statusProblems: document.getElementById('status-problems'),
    statusCursor: document.getElementById('status-cursor'),
    statusSaved: document.getElementById('status-saved'),
    langSelector: document.getElementById('lang-selector'),
    fontSizeLabelM: document.getElementById('font-size-label-m'),
    fileImportInput: document.getElementById('file-import-input'),
    folderImportInput: document.getElementById('folder-import-input'),
    projectRootName: document.getElementById('project-root-name'),
    btnSaveDisk: document.getElementById('btn-save-disk'),
    diskSyncBadge: document.getElementById('disk-sync-badge'),
    workspaceModeLabel: document.getElementById('workspace-mode-label'),
    mobileAccBar: document.getElementById('mobile-accessory-bar'),
    accToggleMode: document.getElementById('acc-toggle-mode'),
    accModeSymbols: document.getElementById('acc-mode-symbols'),
    accModeNav: document.getElementById('acc-mode-nav'),
    modal: document.getElementById('ide-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalDesc: document.getElementById('modal-desc'),
    modalInput: document.getElementById('modal-input'),
    modalConfirm: document.getElementById('modal-confirm'),
    modalCancel: document.getElementById('modal-cancel'),
    modalClose: document.getElementById('modal-close'),
    btnHelp: document.getElementById('btn-help'),
    helpModal: document.getElementById('help-modal'),
    helpClose: document.getElementById('help-close'),
    helpOk: document.getElementById('help-ok'),
    toast: document.getElementById('toast'),
    toastMsg: document.getElementById('toast-msg'),
    stripProject: document.getElementById('strip-project'),
    stripSearch: document.getElementById('strip-search'),
    stripPreview: document.getElementById('strip-preview'),
    stripLogcat: document.getElementById('strip-logcat')
  });

  const { state, el } = PCS;
  const missingEls = Object.entries(el).filter(([, node]) => !node).map(([k]) => k);
  if (missingEls.length) {
    console.warn('[PocketCodex] Thiếu phần tử HTML (null):', missingEls);
  }


  /* -------------------------------------------------------
     2. UI Controllers (Explorer, Tabs, Modal, Drawer, Backup)
     ------------------------------------------------------- */
  let modalCallback = null;

  function populateLangSelector() {
    el.langSelector.innerHTML = Object.entries(PCS.LANGUAGES)
      .map(([id, cfg]) => `<option value="${id}" class="bg-[#1C1E22] text-[#E2E8F0]">${cfg.name}</option>`)
      .join('');
  }

    function updateDiskSyncUI() {
    const linked = Boolean(state.dirHandle);
    if (el.btnSaveDisk) el.btnSaveDisk.classList.toggle('hidden', !linked);
    if (el.diskSyncBadge) el.diskSyncBadge.classList.toggle('hidden', !linked);
    if (el.workspaceModeLabel) el.workspaceModeLabel.classList.toggle('hidden', linked);
  }

  function renderFileList() {
    if (el.projectRootName) el.projectRootName.textContent = state.projectName || 'PocketCodex';
    updateDiskSyncUI();

    const root = { dirs: {}, files: [] };
    Object.keys(state.files).sort().forEach(fullPath => {
      const parts = fullPath.split('/');
      let cur = root;
      for (let i = 0; i < parts.length - 1; i++) {
        const seg = parts[i];
        if (!cur.dirs[seg]) cur.dirs[seg] = { dirs: {}, files: [] };
        cur = cur.dirs[seg];
      }
      cur.files.push({ name: parts[parts.length - 1], fullPath });
    });

    function renderNode(node, prefix, depth) {
      let html = '';
      const pad = 8 + depth * 14;

      Object.keys(node.dirs).sort().forEach(dirName => {
        const dirPath = prefix ? `${prefix}/${dirName}` : dirName;
        const collapsed = state.collapsedDirs.has(dirPath);
        html += `
          <div data-dir="${PCS.utils.escapeAttr(dirPath)}" style="padding-left:${pad}px"
               class="dir-row flex items-center gap-1.5 pr-2 py-1.5 rounded-lg cursor-pointer hover:bg-[#25282E] text-[#CBD5E1] select-none">
            <span class="material-symbols-rounded text-[16px] text-[#64748B]">${collapsed ? 'chevron_right' : 'expand_more'}</span>
            <span class="material-symbols-rounded text-[17px] text-[#94A3B8] icon-filled">${collapsed ? 'folder' : 'folder_open'}</span>
            <span class="text-xs font-medium truncate">${PCS.utils.escapeHtml(dirName)}</span>
          </div>
        `;
        if (!collapsed) {
          html += renderNode(node.dirs[dirName], dirPath, depth + 1);
        }
      });

      node.files.forEach(({ name, fullPath }) => {
        const active = fullPath === state.activeFile;
        const ic = PCS.utils.getFileIcon(fullPath);
        html += `
          <div data-file="${PCS.utils.escapeAttr(fullPath)}" style="padding-left:${pad + 14}px"
               class="file-row group flex items-center justify-between pr-2 py-2 md:py-1.5 rounded-lg cursor-pointer transition ${active ? 'bg-[#2E323A] text-white ring-1 ring-[#CBD5E1]/25' : 'hover:bg-[#25282E] text-[#CBD5E1]'}">
            <div class="flex items-center gap-2 min-w-0">
              <span class="material-symbols-rounded text-[18px] ${ic.color} shrink-0">${ic.icon}</span>
              <span class="text-xs font-medium truncate" title="${PCS.utils.escapeAttr(fullPath)}">${PCS.utils.escapeHtml(name)}</span>
            </div>
            <div class="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition">
              <button data-rename="${PCS.utils.escapeAttr(fullPath)}" class="p-1 rounded hover:bg-black/30 text-[#94A3B8] hover:text-white" title="Đổi tên">
                <span class="material-symbols-rounded text-[15px]">edit</span>
              </button>
              <button data-delete="${PCS.utils.escapeAttr(fullPath)}" class="p-1 rounded hover:bg-black/30 text-[#94A3B8] hover:text-[#F87171]" title="Xóa">
                <span class="material-symbols-rounded text-[15px]">delete</span>
              </button>
            </div>
          </div>
        `;
      });

      return html;
    }

    el.fileList.innerHTML = renderNode(root, '', 0);
  }

  function renderTabs() {
    el.tabBar.innerHTML = state.openTabs.map(name => {
      const active = name === state.activeFile;
      const dirty = state.dirtyFiles.has(name);
      const ic = PCS.utils.getFileIcon(name);
      const shortName = name.split('/').pop();
      return `
        <div data-tab="${PCS.utils.escapeAttr(name)}" title="${PCS.utils.escapeAttr(name)}" class="tab-item h-full px-3 flex items-center gap-2 border-r border-[#2B2F36] cursor-pointer shrink-0 transition relative ${active ? 'bg-[#141518] text-[#F8FAFC]' : 'bg-[#1C1E22] text-[#64748B] hover:bg-[#25282E] hover:text-[#CBD5E1]'}">
          ${active ? '<div class="absolute bottom-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#94A3B8] via-[#F8FAFC] to-[#94A3B8]"></div>' : ''}
          <span class="material-symbols-rounded text-[16px] ${ic.color}">${ic.icon}</span>
          <span class="text-xs font-medium">${PCS.utils.escapeHtml(shortName)}</span>
          ${dirty ? '<span class="w-1.5 h-1.5 rounded-full bg-[#CBD5E1]" title="Chưa lưu"></span>' : ''}
          <button data-close-tab="${PCS.utils.escapeAttr(name)}" class="ml-1 p-0.5 rounded hover:bg-[#3F4550] text-[#64748B] hover:text-white" title="Đóng tab">
            <span class="material-symbols-rounded text-[14px]">close</span>
          </button>
        </div>
      `;
    }).join('');
  }


  function toggleDrawer() {
    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      const isOpen = !el.drawer.classList.contains('-translate-x-full');
      el.drawer.classList.toggle('-translate-x-full', isOpen);
      el.backdrop.classList.toggle('hidden', isOpen);
    } else {
      state.drawerOpenDesktop = !state.drawerOpenDesktop;
      el.drawer.classList.toggle('md:hidden', !state.drawerOpenDesktop);
      el.stripProject.classList.toggle('active', state.drawerOpenDesktop);
    }
  }

  function closeMobileDrawer() {
    if (window.innerWidth < 768) {
      el.drawer.classList.add('-translate-x-full');
      el.backdrop.classList.add('hidden');
    }
  }

  function openFile(filename) {
    if (!(filename in state.files)) return;
    if (!state.openTabs.includes(filename)) {
      state.openTabs.push(filename);
    }
    state.activeFile = filename;
    el.codeInput.value = String(state.files[filename] || '').replace(/\r\n?/g, '\n');
    el.codeInput.selectionStart = 0;
    el.codeInput.selectionEnd = 0;
    el.codeInput.scrollTop = 0;
    el.codeInput.scrollLeft = 0;
    el.breadcrumb.textContent = filename;
    el.langSelector.value = PCS.utils.getLangId(filename);

    if (!state.undoStack[filename]) state.undoStack[filename] = [el.codeInput.value];
    if (!state.redoStack[filename]) state.redoStack[filename] = [];

    renderFileList();
    renderTabs();
    PCS.editor.renderAllEditorLayers();
    el.editorPane.scrollTop = 0;
    el.editorPane.scrollLeft = 0;
    PCS.storage.saveWorkspace();
    closeMobileDrawer();
  }

  function closeTab(filename, e) {
    if (e) e.stopPropagation();
    const idx = state.openTabs.indexOf(filename);
    if (idx === -1) return;
    state.openTabs.splice(idx, 1);

    if (state.activeFile === filename) {
      if (state.openTabs.length > 0) {
        openFile(state.openTabs[Math.max(0, idx - 1)]);
      } else {
        const all = Object.keys(state.files);
        if (all.length > 0) {
          openFile(all[0]);
        } else {
          state.activeFile = '';
          el.codeInput.value = '';
          el.breadcrumb.textContent = 'Trống';
          renderTabs();
          PCS.editor.renderAllEditorLayers();
        }
      }
    } else {
      renderTabs();
      PCS.storage.saveWorkspace();
    }
  }

  function openModal({ title, desc = '', placeholder = '', value = '', showInput = true, confirmText = 'Xác nhận', onConfirm }) {
    el.modalTitle.textContent = title;
    el.modalDesc.textContent = desc;
    el.modalDesc.classList.toggle('hidden', !desc);
    el.modalInput.classList.toggle('hidden', !showInput);
    el.modalInput.placeholder = placeholder;
    el.modalInput.value = value;
    el.modalConfirm.textContent = confirmText;
    modalCallback = onConfirm;
    el.modal.classList.remove('hidden');
    if (showInput) {
      setTimeout(() => {
        el.modalInput.focus();
        el.modalInput.select();
      }, 30);
    }
  }

  function closeModal() {
    el.modal.classList.add('hidden');
    modalCallback = null;
  }

  function backupWorkspaceJson() {
    const blob = new Blob([JSON.stringify(state.files, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pocket-codex-workspace.json';
    a.click();
    URL.revokeObjectURL(url);
    PCS.utils.showToast('Đã xuất bản sao lưu Workspace');
  }

    const IGNORED_DIRS = new Set(['.git', 'node_modules', '.vscode', '.idea', 'dist', 'build', '__pycache__']);
  const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'avif']);
  const MAX_TEXT_BYTES = 1.5 * 1024 * 1024;
  const MAX_ASSET_BYTES = 2 * 1024 * 1024;

  function canUseDiskPicker() {
    return typeof window.showDirectoryPicker === 'function' && window.isSecureContext;
  }

  async function ensureDiskWritePermission(dirHandle) {
    if (!dirHandle) return false;
    const opts = { mode: 'readwrite' };
    if (await dirHandle.queryPermission(opts) === 'granted') return true;
    return (await dirHandle.requestPermission(opts)) === 'granted';
  }

  async function writeFileToDisk(relPath, content) {
    if (!state.dirHandle) return false;
    const ok = await ensureDiskWritePermission(state.dirHandle);
    if (!ok) throw new Error('Chưa được cấp quyền ghi vào thư mục.');

    const parts = relPath.split('/').filter(Boolean);
    const fileName = parts.pop();
    let dir = state.dirHandle;
    for (const seg of parts) {
      dir = await dir.getDirectoryHandle(seg, { create: true });
    }
    const fh = await dir.getFileHandle(fileName, { create: true });
    const writable = await fh.createWritable();
    await writable.write(String(content ?? ''));
    await writable.close();
    state.fileHandles[relPath] = fh;
    return true;
  }

  async function deleteFileFromDisk(relPath) {
    if (!state.dirHandle) return false;
    const ok = await ensureDiskWritePermission(state.dirHandle);
    if (!ok) return false;

    const parts = relPath.split('/').filter(Boolean);
    const fileName = parts.pop();
    let dir = state.dirHandle;
    for (const seg of parts) {
      dir = await dir.getDirectoryHandle(seg);
    }
    await dir.removeEntry(fileName);
    delete state.fileHandles[relPath];
    return true;
  }

  async function saveDirtyFilesToDisk() {
    if (!state.dirHandle) {
      PCS.storage.saveWorkspace();
      PCS.utils.showToast('Đã lưu Workspace');
      return;
    }

    const targets = state.dirtyFiles.size > 0
      ? Array.from(state.dirtyFiles)
      : (state.activeFile ? [state.activeFile] : []);

    if (targets.length === 0) return;

    try {
      let savedCount = 0;
      for (const path of targets) {
        if (!(path in state.files)) continue;
        await writeFileToDisk(path, state.files[path]);
        state.dirtyFiles.delete(path);
        savedCount++;
      }
      renderTabs();
      if (el.statusSaved) el.statusSaved.textContent = 'Đã đồng bộ ổ cứng';
      PCS.storage.saveWorkspace();
      PCS.utils.showToast(`Đã lưu ${savedCount} tệp xuống ổ cứng`);
      PCS.logcat.addLog('I', 'DiskSync', `Đã ghi ${savedCount} tệp vào "${state.projectName}".`);
    } catch (err) {
      PCS.utils.showToast('Lỗi ghi ổ cứng: ' + err.message);
      PCS.logcat.addLog('E', 'DiskSync', err.message);
    }
  }

  function applyLoadedProject({ rootName, nextFiles, nextAssets, dirHandle = null, fileHandles = {}, skipped = 0 }) {
    const keys = Object.keys(nextFiles).sort();
    if (keys.length === 0) {
      PCS.utils.showToast('Không tìm thấy tệp mã nguồn hợp lệ trong thư mục');
      return;
    }

    state.projectName = rootName;
    state.files = nextFiles;
    state.assets = nextAssets;
    state.dirHandle = dirHandle;
    state.fileHandles = fileHandles;
    state.langOverrides = {};
    state.undoStack = {};
    state.redoStack = {};
    state.dirtyFiles.clear();
    state.collapsedDirs.clear();

    const entry = nextFiles['index.html'] !== undefined
      ? 'index.html'
      : (keys.find(k => /\.html?$/i.test(k)) || keys[0]);

    const initialTabs = [entry];
    if ('style.css' in nextFiles && !initialTabs.includes('style.css')) initialTabs.push('style.css');
    const firstJs = keys.find(k => /\.js$/i.test(k));
    if (firstJs && !initialTabs.includes(firstJs)) initialTabs.push(firstJs);

    state.openTabs = initialTabs;
    openFile(entry);
    if (PCS.problems) PCS.problems.analyzeAll();

    const modeTag = dirHandle ? ' [Đồng bộ ổ cứng]' : ' [Chỉ đọc trình duyệt]';
    const msg = `Đã mở "${rootName}" (${keys.length} tệp${skipped ? `, bỏ qua ${skipped}` : ''})${modeTag}`;
    PCS.utils.showToast(msg);
    PCS.logcat.addLog('I', 'Project', msg);

    if (/\.html?$/i.test(entry)) {
      PCS.preview.runProject();
    }
  }

  async function openFolderWithDiskPicker() {
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
      const nextFiles = {};
      const nextAssets = {};
      const fileHandles = {};
      let skipped = 0;

      async function walk(handle, prefix) {
        for await (const [name, entry] of handle.entries()) {
          if (entry.kind === 'directory') {
            if (IGNORED_DIRS.has(name) || name.startsWith('.')) continue;
            await walk(entry, prefix ? `${prefix}/${name}` : name);
          } else if (entry.kind === 'file') {
            if (name === '.DS_Store') continue;
            const relPath = prefix ? `${prefix}/${name}` : name;
            const file = await entry.getFile();
            const ext = PCS.utils.getExtension(relPath);

            if (IMAGE_EXTS.has(ext)) {
              if (file.size > MAX_ASSET_BYTES) { skipped++; continue; }
              nextAssets[relPath] = await new Promise((resolve) => {
                const r = new FileReader();
                r.onload = () => resolve(String(r.result || ''));
                r.onerror = () => resolve('');
                r.readAsDataURL(file);
              });
              continue;
            }

            if (file.size > MAX_TEXT_BYTES) { skipped++; continue; }
            try {
              const text = await file.text();
              if (text.includes('\u0000')) { skipped++; continue; }
              nextFiles[relPath] = text.replace(/\r\n?/g, '\n');
              fileHandles[relPath] = entry;
            } catch {
              skipped++;
            }
          }
        }
      }

      await walk(dirHandle, '');
      applyLoadedProject({
        rootName: dirHandle.name || 'Project',
        nextFiles,
        nextAssets,
        dirHandle,
        fileHandles,
        skipped
      });
    } catch (err) {
      if (err && err.name === 'AbortError') return; // Người dùng bấm Hủy
      PCS.logcat.addLog('W', 'DiskSync', 'Không thể dùng showDirectoryPicker, chuyển sang chế độ chọn thư mục thường.');
      if (el.folderImportInput) el.folderImportInput.click();
    }
  }

  async function importFolderFallback(fileList) {
    const filesArr = Array.from(fileList || []);
    if (filesArr.length === 0) return;

    const firstRel = filesArr[0].webkitRelativePath || '';
    const rootName = firstRel.includes('/') ? firstRel.split('/')[0] : 'Project';
    const nextFiles = {};
    const nextAssets = {};
    let skipped = 0;

    for (const file of filesArr) {
      const rawRel = file.webkitRelativePath || file.name;
      const parts = rawRel.split('/');
      const relPath = parts.length > 1 ? parts.slice(1).join('/') : rawRel;
      if (!relPath) continue;
      if (parts.some(p => IGNORED_DIRS.has(p)) || file.name === '.DS_Store') continue;

      const ext = PCS.utils.getExtension(relPath);
      if (IMAGE_EXTS.has(ext)) {
        if (file.size > MAX_ASSET_BYTES) { skipped++; continue; }
        nextAssets[relPath] = await new Promise((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => resolve('');
          r.readAsDataURL(file);
        });
        continue;
      }

      if (file.size > MAX_TEXT_BYTES) { skipped++; continue; }
      try {
        const text = await file.text();
        if (text.includes('\u0000')) { skipped++; continue; }
        nextFiles[relPath] = text.replace(/\r\n?/g, '\n');
      } catch {
        skipped++;
      }
    }

    applyLoadedProject({ rootName, nextFiles, nextAssets, dirHandle: null, skipped });
  }

  PCS.ui = {
    populateLangSelector,
    renderFileList,
    renderTabs,
    toggleDrawer,
    closeMobileDrawer,
    openFile,
    closeTab,
    openModal,
    closeModal,
    backupWorkspaceJson
  };

  /* -------------------------------------------------------
     3. Event Listeners
     ------------------------------------------------------- */
  // Modal Events
  el.modalConfirm.addEventListener('click', () => {
    if (modalCallback) modalCallback(el.modalInput.value.trim());
    closeModal();
  });
  el.modalCancel.addEventListener('click', closeModal);
  el.modalClose.addEventListener('click', closeModal);
  el.modalInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') el.modalConfirm.click();
    if (e.key === 'Escape') closeModal();
  });

  // Help Modal Events
  function toggleHelpModal(forceOpen) {
    if (!el.helpModal) return;
    const show = typeof forceOpen === 'boolean' ? forceOpen : el.helpModal.classList.contains('hidden');
    el.helpModal.classList.toggle('hidden', !show);
    if (el.btnHelp) el.btnHelp.classList.toggle('active', show);
  }

  if (el.btnHelp) el.btnHelp.addEventListener('click', () => toggleHelpModal());
  if (el.helpClose) el.helpClose.addEventListener('click', () => toggleHelpModal(false));
  if (el.helpOk) el.helpOk.addEventListener('click', () => toggleHelpModal(false));
  if (el.helpModal) {
    el.helpModal.addEventListener('click', (e) => {
      if (e.target === el.helpModal) toggleHelpModal(false);
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F1') {
      e.preventDefault();
      toggleHelpModal();
    } else if (e.key === 'Escape' && el.helpModal && !el.helpModal.classList.contains('hidden')) {
      toggleHelpModal(false);
    }
  });

  // Editor Core Input, Scroll Lock & Selection Events
  el.codeInput.addEventListener('compositionstart', () => { state.isComposing = true; });
  el.codeInput.addEventListener('compositionend', () => {
    state.isComposing = false;
    PCS.editor.onEditorInput(true);
  });
  el.codeInput.addEventListener('input', () => PCS.editor.onEditorInput(!state.isComposing));
  el.codeInput.addEventListener('scroll', () => {
    if (el.codeInput.scrollTop !== 0) el.codeInput.scrollTop = 0;
    if (el.codeInput.scrollLeft !== 0) el.codeInput.scrollLeft = 0;
  });
  el.codeInput.addEventListener('click', () => PCS.editor.updateGutterAndCursor(false));
  el.codeInput.addEventListener('keyup', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
      PCS.editor.updateGutterAndCursor(false);
    }
  });
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === el.codeInput) {
      PCS.editor.updateGutterAndCursor(false);
    }
  });

  // Resize & Font Load Metrics Sync
  window.addEventListener('resize', () => {
    PCS.editor.measureCharWidth();
    PCS.editor.renderIndentGuides(el.codeInput.value, state.lastActiveLine);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      PCS.editor.measureCharWidth();
      PCS.editor.renderIndentGuides(el.codeInput.value, state.lastActiveLine);
    });
  }

  // Keyboard Shortcuts, Auto-Indent & Smart Auto-Closing Pairs
  const PAIRS = { '{': '}', '(': ')', '[': ']', '"': '"', "'": "'" };
  const CLOSERS = new Set(['}', ')', ']', '"', "'"]);

  el.codeInput.addEventListener('keydown', (e) => {
    if (state.isComposing || e.isComposing) return;
    const ta = el.codeInput;
    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) PCS.editor.redo();
      else PCS.editor.undo();
      return;
    }
    if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      PCS.editor.redo();
      return;
    }
    if (mod && e.key === '/') {
      e.preventDefault();
      PCS.editor.performLineAction('comment');
      return;
    }
    if (mod && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveDirtyFilesToDisk();
      return;
    }
    if (mod && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      PCS.search.toggleFindBar(true);
      return;
    }
    if (mod && e.key === 'Enter') {
      e.preventDefault();
      PCS.preview.runProject();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) PCS.editor.performLineAction('outdent');
      else PCS.editor.insertAtCursor('  ');
      return;
    }

    // Auto-Indent khi nhấn Enter (tự tách khối {|} thành 3 dòng)
    if (e.key === 'Enter' && !mod) {
      e.preventDefault();
      const pos = ta.selectionStart;
      const end = ta.selectionEnd;
      const val = ta.value;
      const lineStart = val.lastIndexOf('\n', pos - 1) + 1;
      const curLine = val.slice(lineStart, pos);
      const baseIndent = curLine.match(/^\s*/)[0];
      const prevChar = val[pos - 1];
      const nextChar = val[end];

      if (pos === end && PAIRS[prevChar] && PAIRS[prevChar] === nextChar && prevChar !== '"' && prevChar !== "'") {
        PCS.editor.insertAtCursor('\n' + baseIndent + '  ', '\n' + baseIndent);
      } else {
        const extra = /[{\[(]$/.test(curLine.trim()) ? '  ' : '';
        PCS.editor.insertAtCursor('\n' + baseIndent + extra);
      }
      return;
    }

    // Xóa cả cặp ngoặc rỗng khi nhấn Backspace giữa {|}
    if (e.key === 'Backspace' && !mod && ta.selectionStart === ta.selectionEnd) {
      const pos = ta.selectionStart;
      const prev = ta.value[pos - 1];
      const next = ta.value[pos];
      if (prev && PAIRS[prev] && PAIRS[prev] === next) {
        e.preventDefault();
        PCS.editor.pushUndoSnapshot();
        ta.value = ta.value.slice(0, pos - 1) + ta.value.slice(pos + 1);
        ta.selectionStart = ta.selectionEnd = pos - 1;
        PCS.editor.onEditorInput(false);
        return;
      }
    }

    // Nhảy qua ký tự đóng nếu đã tồn tại ngay trước con trỏ
    if (!mod && CLOSERS.has(e.key) && ta.selectionStart === ta.selectionEnd && ta.value[ta.selectionStart] === e.key) {
      e.preventDefault();
      ta.selectionStart = ta.selectionEnd = ta.selectionStart + 1;
      PCS.editor.updateGutterAndCursor(false);
      return;
    }

    if (PAIRS[e.key] && !mod) {
      e.preventDefault();
      PCS.editor.insertAtCursor(e.key, PAIRS[e.key]);
    }
  });

  // Mobile Left-Edge Swipe Gesture for Project Explorer
  let touchStartX = 0;
  let touchStartY = 0;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (window.innerWidth >= 768 || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
    if (dy > 60) return;
    if (touchStartX < 28 && dx > 60) {
      el.drawer.classList.remove('-translate-x-full');
      el.backdrop.classList.remove('hidden');
    } else if (dx < -70 && !el.drawer.classList.contains('-translate-x-full')) {
      closeMobileDrawer();
    }
  }, { passive: true });

  // Mobile VisualViewport Adjustment (Dock Accessory Bar above Virtual Keyboard)
  if (window.visualViewport) {
    const adjustViewport = () => {
      if (window.innerWidth >= 768) {
        document.body.style.height = '100dvh';
        return;
      }
      document.body.style.height = `${window.visualViewport.height}px`;
    };
    window.visualViewport.addEventListener('resize', adjustViewport);
  }

  // Toolbar & Strip Actions
  document.getElementById('btn-toggle-drawer').addEventListener('click', toggleDrawer);
  document.getElementById('btn-close-drawer-mobile').addEventListener('click', closeMobileDrawer);
  el.backdrop.addEventListener('click', closeMobileDrawer);
  el.stripProject.addEventListener('click', toggleDrawer);
  el.stripSearch.addEventListener('click', () => PCS.search.toggleFindBar());
  el.stripPreview.addEventListener('click', () => {
    const hidden = el.previewPane.classList.toggle('hidden');
    el.stripPreview.classList.toggle('active', !hidden);
    if (!hidden) PCS.preview.runProject();
  });
  el.stripLogcat.addEventListener('click', () => {
    const hidden = el.logcatPanel.classList.toggle('hidden');
    el.stripLogcat.classList.toggle('active', !hidden);
  });
  document.getElementById('strip-backup').addEventListener('click', backupWorkspaceJson);
  document.getElementById('btn-backup-m').addEventListener('click', backupWorkspaceJson);

  document.getElementById('btn-run').addEventListener('click', PCS.preview.runProject);
  document.getElementById('btn-format').addEventListener('click', PCS.editor.formatCurrentCode);
  el.btnToggleGuides.addEventListener('click', () => {
    state.showIndentGuides = !state.showIndentGuides;
    el.btnToggleGuides.classList.toggle('active', state.showIndentGuides);
    PCS.editor.renderIndentGuides(el.codeInput.value, state.lastActiveLine);
    PCS.storage.saveWorkspace();
    PCS.utils.showToast(state.showIndentGuides ? 'Đã bật đường căn lề hàm' : 'Đã tắt đường căn lề hàm');
  });

  // Find & Replace Controls
  document.getElementById('btn-find').addEventListener('click', () => PCS.search.toggleFindBar());
  document.getElementById('btn-close-find').addEventListener('click', () => PCS.search.toggleFindBar(false));
  document.getElementById('btn-find-prev').addEventListener('click', () => PCS.search.jumpMatch(-1));
  document.getElementById('btn-find-next').addEventListener('click', () => PCS.search.jumpMatch(1));
  document.getElementById('btn-replace-one').addEventListener('click', PCS.search.replaceActiveMatch);
  document.getElementById('btn-replace-all').addEventListener('click', PCS.search.replaceAllMatches);

  el.btnMatchCase.addEventListener('click', () => {
    state.search.matchCase = !state.search.matchCase;
    el.btnMatchCase.classList.toggle('bg-[#CBD5E1]', state.search.matchCase);
    el.btnMatchCase.classList.toggle('text-[#0F172A]', state.search.matchCase);
    PCS.search.computeMatches(el.codeInput.selectionStart);
  });

  el.findInput.addEventListener('input', () => {
    PCS.search.computeMatches(el.codeInput.selectionStart);
    if (state.search.activeIndex >= 0 && state.search.matches[state.search.activeIndex]) {
      PCS.search.scrollToMatch(state.search.matches[state.search.activeIndex]);
    }
  });
  el.findInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      PCS.search.jumpMatch(e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape') {
      PCS.search.toggleFindBar(false);
    }
  });

  // Font Size Controls
  document.getElementById('btn-font-dec').addEventListener('click', () => PCS.editor.applyFontSize(state.fontSize - 1));
  document.getElementById('btn-font-inc').addEventListener('click', () => PCS.editor.applyFontSize(state.fontSize + 1));
  document.getElementById('btn-font-dec-m').addEventListener('click', () => PCS.editor.applyFontSize(state.fontSize - 1));
  document.getElementById('btn-font-inc-m').addEventListener('click', () => PCS.editor.applyFontSize(state.fontSize + 1));

  // Logcat & Preview Panel Controls
  document.getElementById('btn-mobile-logcat').addEventListener('click', () => {
    el.logcatPanel.classList.toggle('hidden');
  });
  document.getElementById('btn-close-logcat').addEventListener('click', () => {
    el.logcatPanel.classList.add('hidden');
    el.stripLogcat.classList.remove('active');
  });
  document.getElementById('btn-clear-logcat').addEventListener('click', PCS.logcat.clearLogs);
  document.getElementById('btn-refresh-preview').addEventListener('click', PCS.preview.runProject);
  document.getElementById('btn-close-preview').addEventListener('click', () => {
    el.previewPane.classList.add('hidden');
    el.stripPreview.classList.remove('active');
  });

  // Logcat Filter Chips
  document.querySelectorAll('.log-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.logFilter = btn.dataset.logFilter;
      document.querySelectorAll('.log-filter-btn').forEach(b => {
        b.classList.toggle('bg-[#CBD5E1]', b === btn);
        b.classList.toggle('text-[#0F172A]', b === btn);
        b.classList.toggle('bg-[#25282E]', b !== btn);
      });
      PCS.logcat.renderLogs();
    });
  });

  // Bottom Panel Tab Switcher (Logcat vs Problems)
  function switchBottomTab(tab) {
    const isProb = tab === 'problems';
    el.tabBtnLogcat.classList.toggle('active', !isProb);
    el.tabBtnProblems.classList.toggle('active', isProb);
    el.logcatOutput.classList.toggle('hidden', isProb);
    el.problemsOutput.classList.toggle('hidden', !isProb);
    el.logcatControls.classList.toggle('hidden', isProb);
    el.problemsControls.classList.toggle('hidden', !isProb);
    el.btnClearLogcat.classList.toggle('hidden', isProb);
    if (isProb && PCS.problems) PCS.problems.renderProblems();
  }

  el.tabBtnLogcat.addEventListener('click', () => switchBottomTab('logcat'));
  el.tabBtnProblems.addEventListener('click', () => switchBottomTab('problems'));

  el.statusProblems.addEventListener('click', () => {
    el.logcatPanel.classList.remove('hidden');
    if (el.stripLogcat) el.stripLogcat.classList.add('active');
    switchBottomTab('problems');
  });

  el.btnProbScopeFile.addEventListener('click', () => {
    el.btnProbScopeFile.classList.add('bg-[#CBD5E1]', 'text-[#0F172A]');
    el.btnProbScopeFile.classList.remove('bg-[#25282E]', 'text-[#94A3B8]');
    el.btnProbScopeProject.classList.remove('bg-[#CBD5E1]', 'text-[#0F172A]');
    el.btnProbScopeProject.classList.add('bg-[#25282E]', 'text-[#94A3B8]');
    PCS.problems.setScope('file');
  });

  el.btnProbScopeProject.addEventListener('click', () => {
    el.btnProbScopeProject.classList.add('bg-[#CBD5E1]', 'text-[#0F172A]');
    el.btnProbScopeProject.classList.remove('bg-[#25282E]', 'text-[#94A3B8]');
    el.btnProbScopeFile.classList.remove('bg-[#CBD5E1]', 'text-[#0F172A]');
    el.btnProbScopeFile.classList.add('bg-[#25282E]', 'text-[#94A3B8]');
    PCS.problems.setScope('project');
  });

  document.querySelectorAll('.prob-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.prob-filter-btn').forEach(b => {
        b.classList.toggle('bg-[#CBD5E1]', b === btn);
        b.classList.toggle('text-[#0F172A]', b === btn);
        b.classList.toggle('bg-[#25282E]', b !== btn);
      });
      PCS.problems.setFilter(btn.dataset.probFilter);
    });
  });

  el.problemsOutput.addEventListener('click', (e) => {
    const row = e.target.closest('.prob-row');
    if (!row) return;
    PCS.problems.jumpToProblem(
      row.dataset.probFile,
      parseInt(row.dataset.probLine, 10),
      parseInt(row.dataset.probCol, 10)
    );
  });

  // Language Override Selector
  el.langSelector.addEventListener('change', () => {
    if (!state.activeFile) return;
    state.langOverrides[state.activeFile] = el.langSelector.value;
    PCS.editor.renderAllEditorLayers();
    renderFileList();
    renderTabs();
    PCS.storage.saveWorkspace();
  });

  // File Explorer Delegation (Open, Rename, Delete)
  el.fileList.addEventListener('click', (e) => {
    const renameBtn = e.target.closest('[data-rename]');
    const deleteBtn = e.target.closest('[data-delete]');
    const row = e.target.closest('.file-row');

    if (renameBtn) {
      e.stopPropagation();
      const oldName = renameBtn.dataset.rename;
      openModal({
        title: 'Đổi tên tệp',
        value: oldName,
        confirmText: 'Đổi tên',
        onConfirm: (newName) => {
          if (!newName || newName === oldName || newName in state.files) return;
          state.files[newName] = state.files[oldName];
          delete state.files[oldName];
                    if (state.dirHandle) {
            writeFileToDisk(newName, state.files[newName])
              .then(() => deleteFileFromDisk(oldName))
              .catch(err => PCS.logcat.addLog('E', 'DiskSync', 'Lỗi đổi tên trên đĩa: ' + err.message));
          }

          if (oldName in state.langOverrides) {
            state.langOverrides[newName] = state.langOverrides[oldName];
            delete state.langOverrides[oldName];
          }
          if (oldName in state.undoStack) {
            state.undoStack[newName] = state.undoStack[oldName];
            delete state.undoStack[oldName];
          }
          if (oldName in state.redoStack) {
            state.redoStack[newName] = state.redoStack[oldName];
            delete state.redoStack[oldName];
          }
          if (state.dirtyFiles.has(oldName)) {
            state.dirtyFiles.delete(oldName);
            state.dirtyFiles.add(newName);
          }
          const idx = state.openTabs.indexOf(oldName);
          if (idx !== -1) state.openTabs[idx] = newName;

          if (state.activeFile === oldName) {
            state.activeFile = newName;
            openFile(newName);
          } else {
            renderFileList();
            renderTabs();
            PCS.storage.saveWorkspace();
          }
          if (PCS.problems) PCS.problems.analyzeAll();
          PCS.utils.showToast(`Đã đổi tên thành ${newName}`);
        }
      });
      return;
    }

    if (deleteBtn) {
      e.stopPropagation();
      const target = deleteBtn.dataset.delete;
      openModal({
        title: 'Xóa tệp',
        desc: `Bạn có chắc muốn xóa "${target}" không?`,
        showInput: false,
        confirmText: 'Xóa',
        onConfirm: () => {
          delete state.files[target];
                    if (state.dirHandle) {
            deleteFileFromDisk(target).catch(err =>
              PCS.logcat.addLog('E', 'DiskSync', 'Lỗi xóa tệp trên đĩa: ' + err.message)
            );
          }

          delete state.langOverrides[target];
          delete state.undoStack[target];
          delete state.redoStack[target];
          state.dirtyFiles.delete(target);
          closeTab(target);
          renderFileList();
          PCS.storage.saveWorkspace();
          if (PCS.problems) PCS.problems.analyzeAll();
          PCS.utils.showToast(`Đã xóa ${target}`);
        }
      });
      return;
    }
    const dirRow = e.target.closest('.dir-row');
    if (dirRow) {
      const dirPath = dirRow.dataset.dir;
      if (state.collapsedDirs.has(dirPath)) state.collapsedDirs.delete(dirPath);
      else state.collapsedDirs.add(dirPath);
      renderFileList();
      return;
    }

    if (row) openFile(row.dataset.file);
  });

  // New File
  document.getElementById('btn-new-file').addEventListener('click', () => {
    openModal({
      title: 'Tạo tệp mới',
      placeholder: 'Ví dụ: App.tsx, main.go, layout.xml',
      confirmText: 'Tạo tệp',
      onConfirm: (name) => {
        if (!name) return;
        if (name in state.files) {
          PCS.utils.showToast('Tệp đã tồn tại');
          return;
        }
        state.files[name] = '';
                if (state.dirHandle) {
          writeFileToDisk(name, '').catch(err =>
            PCS.logcat.addLog('E', 'DiskSync', 'Lỗi tạo tệp trên đĩa: ' + err.message)
          );
        }

        openFile(name);
        PCS.utils.showToast(`Đã tạo ${name}`);
      }
    });
  });

  // Tab Bar Delegation
  el.tabBar.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-tab]');
    if (closeBtn) { closeTab(closeBtn.dataset.closeTab, e); return; }
    const tab = e.target.closest('[data-tab]');
    if (tab) openFile(tab.dataset.tab);
  });

    // Import & Export
  document.getElementById('btn-import')?.addEventListener('click', () => el.fileImportInput?.click());
  el.fileImportInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.files[file.name] = String(reader.result || '').replace(/\r\n?/g, '\n');
      openFile(file.name);
      PCS.utils.showToast(`Đã nhập ${file.name}`);
    };
    reader.onerror = () => {
      PCS.utils.showToast(`Không thể đọc tệp ${file.name}`);
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Open Folder (Ưu tiên File System Access API trên localhost/HTTPS) & Save to Disk
  function triggerOpenFolder() {
    if (canUseDiskPicker()) openFolderWithDiskPicker();
    else if (el.folderImportInput) el.folderImportInput.click();
  }

  document.getElementById('btn-open-folder')?.addEventListener('click', triggerOpenFolder);
  document.getElementById('btn-open-folder-drawer')?.addEventListener('click', triggerOpenFolder);
  el.btnSaveDisk?.addEventListener('click', saveDirtyFilesToDisk);

  el.folderImportInput?.addEventListener('change', (e) => {
    importFolderFallback(e.target.files);
    e.target.value = '';
  });

  document.getElementById('btn-export')?.addEventListener('click', () => {
    if (!state.activeFile) return;
    const blob = new Blob([state.files[state.activeFile] || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = state.activeFile;
    a.click();
    URL.revokeObjectURL(url);
    PCS.utils.showToast(`Đã tải xuống ${state.activeFile}`);
  });

  // Mobile Accessory Bar: Mode Toggle + Press-and-Hold D-Pad + Symbols
  el.accToggleMode?.addEventListener('click', () => {
    state.accNavMode = !state.accNavMode;
    el.accToggleMode.classList.toggle('acc-mode-active', state.accNavMode);
    el.accModeSymbols?.classList.toggle('hidden', state.accNavMode);
    el.accModeNav?.classList.toggle('hidden', !state.accNavMode);
  });

  let holdTimer = null;
  let holdInterval = null;
  function stopHold() {
    clearTimeout(holdTimer);
    clearInterval(holdInterval);
  }

  el.mobileAccBar?.addEventListener('pointerdown', (e) => {
    const moveBtn = e.target.closest('[data-move]');
    if (!moveBtn) return;
    e.preventDefault();
    const dir = moveBtn.dataset.move;
    PCS.editor.moveCursor(dir);
    stopHold();
    holdTimer = setTimeout(() => {
      holdInterval = setInterval(() => PCS.editor.moveCursor(dir), 65);
    }, 280);
  });
  window.addEventListener('pointerup', stopHold);
  window.addEventListener('pointercancel', stopHold);

  el.mobileAccBar?.addEventListener('click', (e) => {
    const key = e.target.closest('.acc-key');
    if (!key || key.id === 'acc-toggle-mode' || key.dataset.move) return;

    if (key.dataset.action) {
      PCS.editor.performLineAction(key.dataset.action);
      return;
    }
    if (key.id === 'acc-undo') {
      PCS.editor.undo();
      return;
    }
    if (key.id === 'acc-redo') {
      PCS.editor.redo();
      return;
    }
    if (key.dataset.pair) {
      PCS.editor.insertAtCursor(key.dataset.pair[0], key.dataset.pair[1]);
    } else if (key.dataset.insert !== undefined) {
      PCS.editor.insertAtCursor(key.dataset.insert);
    }
  });


  /* -------------------------------------------------------
     4. Bootstrap Application
     ------------------------------------------------------- */
  PCS.logcat.initMessageBridge();
  populateLangSelector();
  PCS.storage.loadWorkspace();
  el.btnToggleGuides.classList.toggle('active', state.showIndentGuides);
  PCS.editor.applyFontSize(state.fontSize);
  openFile(state.activeFile);
  if (PCS.problems) PCS.problems.analyzeAll();
  PCS.logcat.addLog('I', 'PocketCodex', 'Pocket Codex Studio đã sẵn sàng.');
})();