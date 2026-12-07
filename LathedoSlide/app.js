(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let arrowMoved = false;
  let arrowCommitTimer = null;

  function flushArrowHistory() {
    if (!arrowMoved) return;
    arrowMoved = false;
    clearTimeout(arrowCommitTimer);
    arrowCommitTimer = null;
    L.commitHistory();
  }

  function bindGlobalEvents() {
    // Chuyển tab Inspector & Thanh điều hướng di động
    document.querySelectorAll('.insp-tab').forEach((b) => {
      b.onclick = () => {
        L.state.activeTab = b.dataset.tab;
        L.renderTabsUI();
        L.renderInspector();
      };
    });
    document.querySelectorAll('.mob-tab').forEach((b) => {
      b.onclick = () => L.setMobileTab(b.dataset.mtab);
    });

    // Nút đóng & mở rộng chiều cao Bottom Sheet trên di động
    const btnCloseL = document.getElementById('btnCloseLeftSheet');
    const btnCloseR = document.getElementById('btnCloseRightSheet');
    const btnSizeL = document.getElementById('btnLeftSheetSize');
    const btnSizeR = document.getElementById('btnRightSheetSize');
    if (btnCloseL) btnCloseL.onclick = L.closeMobileSheet;
    if (btnCloseR) btnCloseR.onclick = L.closeMobileSheet;
    if (btnSizeL) btnSizeL.onclick = L.toggleMobileSheetHeight;
    if (btnSizeR) btnSizeR.onclick = L.toggleMobileSheetHeight;

    // Thanh công cụ trên cùng & Menu di động
    document.getElementById('btnRatio169').onclick = () => L.setAspect(1280, 720);
    document.getElementById('btnRatio916').onclick = () => L.setAspect(720, 1280);
    document.getElementById('mobRatio169').onclick = () => { L.setAspect(1280, 720); document.getElementById('mobileMenuModal').classList.add('hidden'); };
    document.getElementById('mobRatio916').onclick = () => { L.setAspect(720, 1280); document.getElementById('mobileMenuModal').classList.add('hidden'); };

    document.getElementById('btnUndo').onclick = L.undo;
    document.getElementById('btnRedo').onclick = L.redo;
    document.getElementById('mobUndo').onclick = () => { L.undo(); document.getElementById('mobileMenuModal').classList.add('hidden'); };
    document.getElementById('mobRedo').onclick = () => { L.redo(); document.getElementById('mobileMenuModal').classList.add('hidden'); };

    document.getElementById('btnSaveJson').onclick = L.saveProjectFile;
    document.getElementById('btnOpenJson').onclick = () => document.getElementById('inpOpenJson').click();
    document.getElementById('mobSave').onclick = () => { L.saveProjectFile(); document.getElementById('mobileMenuModal').classList.add('hidden'); };
    document.getElementById('mobOpen').onclick = () => { document.getElementById('mobileMenuModal').classList.add('hidden'); document.getElementById('inpOpenJson').click(); };

    document.getElementById('btnMobileMenu').onclick = () => document.getElementById('mobileMenuModal').classList.remove('hidden');
    document.getElementById('btnCloseMobMenu').onclick = () => document.getElementById('mobileMenuModal').classList.add('hidden');

    // Thanh bên trái
    document.getElementById('btnAddScene').onclick = () => {
      const sc = L.createDefaultScene(L.state.scenes.length + 1);
      L.state.scenes.push(sc);
      L.state.activeSceneIdx = L.state.scenes.length - 1;
      L.state.selectedType = 'scene';
      L.state.selectedId = null;
      L.commitHistory();
      L.renderAllUI();
      L.requestRender();
      L.showToast(`Đã thêm Cảnh ${L.state.scenes.length}`);
    };
    document.getElementById('btnSelectScene').onclick = () => L.selectElement('scene', null, 'scene');

    // Phát & Seekbar
    document.getElementById('btnPlayPause').onclick = () => {
      if (L.state.isPlaying) L.stopPlayback();
      else L.startPlayback(null);
    };
    document.getElementById('btnPlayScene').onclick = () => L.startPlayback(L.state.activeSceneIdx);
    document.getElementById('btnTogglePreviewMode').onclick = () => {
      L.stopPlayback();
      L.state.scrubPreview = !L.state.scrubPreview;
      L.syncTimelineUI(true);
      L.requestRender();
    };
    document.getElementById('timelineScrubber').oninput = (e) => {
      if (L.state.isPlaying) L.stopPlayback();
      L.state.currentTime = parseFloat(e.target.value);
      L.state.scrubPreview = true;
      const info = L.getSceneAtTime(L.state.currentTime);
      if (info.idx !== L.state.activeSceneIdx) {
        L.state.activeSceneIdx = info.idx;
        L.renderSceneList();
        L.renderElementList();
        L.renderInspector();
      }
      L.syncTimelineUI(true);
      L.requestRender();
    };

    // Nạp tệp ảnh / cắt xé / dự án
    document.getElementById('inpImgFiles').onchange = async (e) => {
      const files = [...(e.target.files || [])];
      for (const file of files) {
        try {
          const { assetId, src, name, hasTransparency } = await L.compressUploadedImage(file);
          L.addImageObjectToScene({ assetId, src }, name, hasTransparency ? 'none' : 'torn');
        } catch (_) {
          L.showToast('Không thể đọc ảnh: ' + file.name);
        }
      }
      e.target.value = '';
    };

    if (document.getElementById('inpImportImgPack')) {
      document.getElementById('inpImportImgPack').onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file && L.importImagePack) L.importImagePack(file);
        e.target.value = '';
      };
    }

    document.getElementById('inpCutoutFile').onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        try {
          const { src, name } = await L.compressUploadedImage(file);
          L.openCutoutStudio(src, null, name + ' (Cắt xé)');
        } catch (_) {
          L.showToast('Không thể mở ảnh cắt xé');
        }
      }
      e.target.value = '';
    };

    document.getElementById('inpBgFile').onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        try {
          const { assetId, src } = await L.compressUploadedImage(file, 1920);
          const sc = L.getActiveScene();
          const oldBg = sc.bgAssetId || sc.bgImage;
          sc.bgAssetId = assetId || null;
          sc.bgImage = assetId ? null : src;
          sc.atmosphere = 'custom_image';
          L.releaseRawIfUnused(oldBg);
          L.commitHistory();
          L.renderInspector();
          L.requestRender();
          L.showToast('Đã đặt ảnh nền từ bộ nhớ');
        } catch (_) {
          L.showToast('Không thể đọc ảnh nền');
        }
      }
      e.target.value = '';
    };

    document.getElementById('inpOpenJson').onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) L.openProjectFile(file);
      e.target.value = '';
    };

    // Phím tắt toàn cục
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isInput) return;
        e.preventDefault();
        if (e.shiftKey) L.redo(); else L.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isInput) return;
        e.preventDefault();
        L.redo();
        return;
      }
      if (isInput || L.state.isExporting) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (L.state.isPlaying) L.stopPlayback(); else L.startPlayback(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const sc = L.getActiveScene();
        if (L.state.selectedType === 'image') {
          const im = sc.images.find((i) => i.id === L.state.selectedId);
          if (im) {
            sc.images = sc.images.filter((i) => i.id !== im.id);
            L.clearImageCacheForId(im.id);
            L.releaseRawIfUnused(im.assetId || im.src);
          }
        } else if (L.state.selectedType === 'sticker') {
          sc.stickers = (sc.stickers || []).filter((st) => st.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'node') {
          sc.nodes = sc.nodes.filter((n) => n.id !== L.state.selectedId);
          sc.connections = sc.connections.filter((c) => c.from !== L.state.selectedId && c.to !== L.state.selectedId);
        } else if (L.state.selectedType === 'circle') {
          sc.circles = sc.circles.filter((c) => c.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'subtitle') {
          sc.subtitles = sc.subtitles.filter((s) => s.id !== L.state.selectedId);
        } else return;
        L.state.selectedType = 'scene';
        L.state.selectedId = null;
        L.commitHistory();
        L.renderElementList();
        L.renderInspector();
        L.requestRender();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && L.state.selectedType === 'image') {
        e.preventDefault();
        const sc = L.getActiveScene();
        const im = sc.images.find((i) => i.id === L.state.selectedId);
        if (im) {
          const copy = JSON.parse(JSON.stringify(im));
          copy.id = L.uid('img');
          copy.x += 28;
          copy.y += 28;
          sc.images.push(copy);
          L.commitHistory();
          L.selectElement('image', copy.id, 'image');
          L.showToast('Đã nhân bản ảnh');
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && L.state.selectedType === 'sticker') {
        e.preventDefault();
        const sc = L.getActiveScene();
        const st = (sc.stickers || []).find((x) => x.id === L.state.selectedId);
        if (st) {
          const copy = JSON.parse(JSON.stringify(st));
          copy.id = L.uid('stk');
          copy.x += 26;
          copy.y += 26;
          sc.stickers.push(copy);
          L.commitHistory();
          L.selectElement('sticker', copy.id, 'image');
          L.showToast('Đã nhân bản sticker');
        }
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const sc = L.getActiveScene();
        let target = null;
        if (L.state.selectedType === 'image') target = sc.images.find((i) => i.id === L.state.selectedId);
        else if (L.state.selectedType === 'sticker') target = (sc.stickers || []).find((x) => x.id === L.state.selectedId);
        else if (L.state.selectedType === 'node') target = sc.nodes.find((n) => n.id === L.state.selectedId);
        else if (L.state.selectedType === 'circle') target = sc.circles.find((c) => c.id === L.state.selectedId);
        else if (L.state.selectedType === 'subtitle') target = sc.subtitles.find((s) => s.id === L.state.selectedId);
        if (!target) return;
        e.preventDefault();
        const step = e.shiftKey ? 15 : 4;
        if (e.key === 'ArrowUp') target.y -= step;
        if (e.key === 'ArrowDown') target.y += step;
        if (e.key === 'ArrowLeft') target.x -= step;
        if (e.key === 'ArrowRight') target.x += step;
        arrowMoved = true;
        clearTimeout(arrowCommitTimer);
        arrowCommitTimer = setTimeout(flushArrowHistory, 350);
        L.requestRender();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        flushArrowHistory();
      }
    });

    // Chỉ đổi bố cục khi chuyển giữa chế độ Máy tính <-> Điện thoại (tránh vẽ lại DOM làm tụt bàn phím ảo)
    let lastIsDesktop = window.innerWidth >= 1024;
    window.addEventListener('resize', () => {
      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop !== lastIsDesktop) {
        lastIsDesktop = isDesktop;
        if (isDesktop) {
          document.getElementById('leftSidebar').classList.remove('mobile-hidden');
          document.getElementById('rightInspector').classList.remove('mobile-hidden');
        } else if (L.state.mobileDrawerOpen) {
          L.setMobileTab(L.state.mobileTab, true);
        } else {
          L.closeMobileSheet();
        }
      }
      L.requestRender();
    });
  }

  async function bootstrap() {
    L.initRenderer();
    L.initStage();
    L.initCutout();
    L.initExporter();
    if (L.initAudio) L.initAudio();
    bindGlobalEvents();

    const saved = await L.loadAutoSavedDraft();
    if (saved) {
      try { await L.applyProjectSnapshot(saved, false); } catch (_) {}
    }
    if (L.restoreImageAssets) await L.restoreImageAssets();
    if (L.restoreAudioAssets) await L.restoreAudioAssets();
    if (L.gcUnusedImageAssets) L.gcUnusedImageAssets();
    if (L.gcUnusedAudioAssets) L.gcUnusedAudioAssets();

    L.commitHistory();
    L.syncRatioButtonsUI();
    L.syncExportUI();
    if (window.innerWidth < 1024) {
      L.closeMobileSheet();
    } else {
      L.setMobileTab(L.state.mobileTab, false);
    }
    L.renderAllUI();
    if (L.renderAudioDock) L.renderAudioDock();
    L.requestRender();
    L.preloadFonts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
