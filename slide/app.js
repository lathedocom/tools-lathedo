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

    // Bảng Hướng dẫn & Phím tắt
    const helpModal = document.getElementById('helpModal');
    const openHelp = () => helpModal && helpModal.classList.remove('hidden');
    const closeHelp = () => helpModal && helpModal.classList.add('hidden');
    const btnOpenHelp = document.getElementById('btnOpenHelp');
    const btnCloseHelp = document.getElementById('btnCloseHelp');
    const btnOkHelp = document.getElementById('btnOkHelp');
    if (btnOpenHelp) btnOpenHelp.onclick = openHelp;
    if (btnCloseHelp) btnCloseHelp.onclick = closeHelp;
    if (btnOkHelp) btnOkHelp.onclick = closeHelp;
   if (helpModal) {
      helpModal.onclick = (e) => {
        if (e.target === helpModal) closeHelp();
      };
    }

    // Thanh bên trái
    document.getElementById('btnAddScene').onclick = () => {
      const sc = L.createDefaultScene(L.state.scenes.length + 1);
      if (L.applyBrandDefaultsToNewScene) L.applyBrandDefaultsToNewScene(sc);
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
        if (L.renderMiniTimeline) L.renderMiniTimeline();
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
      if (e.key === 'Escape') {
        const tplModal = document.getElementById('templatesModal');
        if (tplModal && !tplModal.classList.contains('hidden')) {
          if (L.closeTemplatesModal) L.closeTemplatesModal();
          return;
        }
        const bkModal = document.getElementById('brandKitModal');
        if (bkModal && !bkModal.classList.contains('hidden')) {
          if (L.closeBrandKitModal) L.closeBrandKitModal();
          return;
        }
        if (helpModal && !helpModal.classList.contains('hidden')) {
          closeHelp();
          return;
        }
        if (L.state.pickingFocus) {
          L.state.pickingFocus = false;
          L.renderInspector();
          L.requestRender();
          return;
        }
        if (L.state.pickingKeyframeId) {
          L.state.pickingKeyframeId = null;
          L.renderInspector();
          L.requestRender();
          return;
        }
      }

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
        const selObj = L.getSelectedObject ? L.getSelectedObject() : null;
        if (selObj && selObj.locked) {
          L.showToast('Lớp đang bị khóa, hãy mở khóa trước khi xóa');
          return;
        }
        if (L.state.selectedType === 'image') {
          const im = (sc.images || []).find((i) => i.id === L.state.selectedId);
          if (im) {
            sc.images = sc.images.filter((i) => i.id !== im.id);
            L.clearImageCacheForId(im.id);
            L.releaseRawIfUnused(im.assetId || im.src);
          }
        } else if (L.state.selectedType === 'sticker') {
          sc.stickers = (sc.stickers || []).filter((st) => st.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'quote') {
          sc.quotes = (sc.quotes || []).filter((q) => q.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'highlighter') {
          sc.highlighters = (sc.highlighters || []).filter((h) => h.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'counter') {
          sc.counters = (sc.counters || []).filter((c) => c.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'chart') {
          sc.charts = (sc.charts || []).filter((c) => c.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'node') {
          sc.nodes = (sc.nodes || []).filter((n) => n.id !== L.state.selectedId);
          sc.connections = (sc.connections || []).filter((c) => c.from !== L.state.selectedId && c.to !== L.state.selectedId);
        } else if (L.state.selectedType === 'circle') {
          sc.circles = (sc.circles || []).filter((c) => c.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'subtitle') {
          sc.subtitles = (sc.subtitles || []).filter((s) => s.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'callout') {
          sc.callouts = (sc.callouts || []).filter((c) => c.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'route') {
          sc.routes = (sc.routes || []).filter((r) => r.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'spotlight') {
          sc.spotlights = (sc.spotlights || []).filter((s) => s.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'linechart') {
          sc.lineCharts = (sc.lineCharts || []).filter((lc) => lc.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'timeline') {
          sc.timelines = (sc.timelines || []).filter((t) => t.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'piechart') {
          sc.pieCharts = (sc.pieCharts || []).filter((p) => p.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'motionfx') {
          sc.motionFx = (sc.motionFx || []).filter((m) => m.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'social') {
          sc.socialCards = (sc.socialCards || []).filter((s) => s.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'censor') {
          sc.censors = (sc.censors || []).filter((c) => c.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'comparison') {
          sc.comparisons = (sc.comparisons || []).filter((c) => c.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'lowerthird') {
          sc.lowerThirds = (sc.lowerThirds || []).filter((l) => l.id !== L.state.selectedId);
        } else if (L.state.selectedType === 'vectormap') {
          sc.vectorMaps = (sc.vectorMaps || []).filter((m) => m.id !== L.state.selectedId);
        } else return;
        L.state.selectedType = 'scene';
        L.state.selectedId = null;
        L.commitHistory();
        L.renderElementList();
        L.renderInspector();
        if (L.renderMiniTimeline) L.renderMiniTimeline();
        L.requestRender();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        const sc = L.getActiveScene();
        const type = L.state.selectedType;
        const dupMap = {
          image: { arrKey: 'images', prefix: 'img', tab: 'image', dx: 28, dy: 28, msg: 'Đã nhân bản ảnh' },
          sticker: { arrKey: 'stickers', prefix: 'stk', tab: 'image', dx: 26, dy: 26, msg: 'Đã nhân bản sticker' },
          quote: { arrKey: 'quotes', prefix: 'qt', tab: 'text', dx: 24, dy: 28, msg: 'Đã nhân bản trích dẫn' },
          highlighter: { arrKey: 'highlighters', prefix: 'hl', tab: 'red', dx: 0, dy: 32, msg: 'Đã nhân bản bút nhớ' },
          counter: { arrKey: 'counters', prefix: 'cnt', tab: 'red', dx: 28, dy: 28, msg: 'Đã nhân bản số đếm' },
          chart: { arrKey: 'charts', prefix: 'cht', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản biểu đồ' },
          spotlight: { arrKey: 'spotlights', prefix: 'spt', tab: 'red', dx: 28, dy: 28, msg: 'Đã nhân bản đèn rọi' },
          linechart: { arrKey: 'lineCharts', prefix: 'lch', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản biểu đồ đường' },
          timeline: { arrKey: 'timelines', prefix: 'tml', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản dòng thời gian' },
          piechart: { arrKey: 'pieCharts', prefix: 'pie', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản biểu đồ tròn' },
          motionfx: { arrKey: 'motionFx', prefix: 'mfx', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản hiệu ứng động' },
          social: { arrKey: 'socialCards', prefix: 'soc', tab: 'text', dx: 24, dy: 24, msg: 'Đã nhân bản thẻ bài đăng' },
          censor: { arrKey: 'censors', prefix: 'cen', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản khung che mờ' },
          comparison: { arrKey: 'comparisons', prefix: 'cmp', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản khung so sánh' },
          lowerthird: { arrKey: 'lowerThirds', prefix: 'lth', tab: 'text', dx: 0, dy: -84, msg: 'Đã nhân bản Lower Third' },
          vectormap: { arrKey: 'vectorMaps', prefix: 'vmp', tab: 'red', dx: 24, dy: 24, msg: 'Đã nhân bản bản đồ' }
        };
        const cfg = dupMap[type];
        if (!cfg) return;
        const list = sc[cfg.arrKey] || [];
        const srcObj = list.find((x) => x.id === L.state.selectedId);
        if (!srcObj) return;
        e.preventDefault();
        const copy = JSON.parse(JSON.stringify(srcObj));
        copy.id = L.uid(cfg.prefix);
        copy.locked = false;
        copy.x = Math.round((copy.x || 0) + cfg.dx);
        copy.y = Math.round((copy.y || 0) + cfg.dy);
        sc[cfg.arrKey] = list;
        sc[cfg.arrKey].push(copy);
        L.commitHistory();
        L.selectElement(type, copy.id, cfg.tab);
        L.showToast(cfg.msg);
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const target = L.getSelectedObject ? L.getSelectedObject() : null;
        if (!target || target.locked || target.hidden) return;
        if (L.state.selectedType === 'headline') {
          if (typeof target.x !== 'number') target.x = Math.round(L.state.width / 2);
          if (typeof target.y !== 'number') target.y = 62;
        }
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

    // Chỉ đổi bố cục khi chuyển giữa chế độ Máy tính <-> Điện thoại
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
    if (L.initZipPackaging) L.initZipPackaging();
    if (L.initAudio) L.initAudio();
    if (L.initMiniTimeline) L.initMiniTimeline();
    if (L.initTemplates) L.initTemplates();
    if (L.initWebCodecsExport) L.initWebCodecsExport();
    if (L.initBrandKit) L.initBrandKit();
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
    if (L.renderMiniTimeline) L.renderMiniTimeline();
    L.requestRender();
    L.preloadFonts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();