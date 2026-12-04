(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const historyStack = [];
  let historyIdx = -1;
  const MAX_HISTORY = 30;

  const IDB_NAME = 'LathedoSlideDB';
  const IDB_STORE = 'drafts';
  let saveTimer = null;

  L.exportProjectSnapshot = () => JSON.stringify({
    width: L.state.width,
    height: L.state.height,
    exportRes: L.state.exportRes,
    exportFilename: L.state.exportFilename,
    scenes: L.state.scenes,
    audioTracks: L.state.audioTracks || [],
    audioLaneMute: L.state.audioLaneMute || { bgm: false, voice: false, sfx: false }
  });

  L.applyProjectSnapshot = (jsonStr, preserveIdx = true) => {
    const data = JSON.parse(jsonStr);
    if (!Array.isArray(data.scenes) || data.scenes.length === 0) return;
    L.state.width = data.width || 1280;
    L.state.height = data.height || 720;
    L.state.exportRes = data.exportRes || 1080;
    L.state.exportFilename = data.exportFilename || 'lathedo_slide';
    L.state.scenes = data.scenes.map((sc) => L.normalizeScene(sc));
    L.state.audioTracks = Array.isArray(data.audioTracks) ? data.audioTracks : [];
    L.state.audioLaneMute = (data.audioLaneMute && typeof data.audioLaneMute === 'object')
      ? { bgm: !!data.audioLaneMute.bgm, voice: !!data.audioLaneMute.voice, sfx: !!data.audioLaneMute.sfx }
      : { bgm: false, voice: false, sfx: false };
    if (!preserveIdx) L.state.activeSceneIdx = 0;
    L.state.activeSceneIdx = L.clamp(L.state.activeSceneIdx, 0, L.state.scenes.length - 1);
    L.processedImgCache.clear();
    if (L.syncRatioButtonsUI) L.syncRatioButtonsUI();
    if (L.syncExportUI) L.syncExportUI();
    if (L.renderAllUI) L.renderAllUI();
    if (L.renderAudioDock) L.renderAudioDock();
    if (L.requestRender) L.requestRender();
  };

  function openDraftDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('No IDB'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function scheduleAutoSave(snapStr) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const db = await openDraftDB();
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(snapStr, 'latest');
        const badge = document.getElementById('draftBadge');
        if (badge) {
          badge.classList.remove('hidden');
          setTimeout(() => badge.classList.add('hidden'), 1800);
        }
      } catch (_) {}
    }, 900);
  }

  L.syncHistoryButtons = () => {
    const u = document.getElementById('btnUndo');
    const r = document.getElementById('btnRedo');
    if (u) u.disabled = historyIdx <= 0;
    if (r) r.disabled = historyIdx >= historyStack.length - 1;
  };

  L.commitHistory = () => {
    const snap = L.exportProjectSnapshot();
    if (historyIdx >= 0 && historyStack[historyIdx] === snap) return;
    historyStack.splice(historyIdx + 1);
    historyStack.push(snap);
    if (historyStack.length > MAX_HISTORY) historyStack.shift();
    historyIdx = historyStack.length - 1;
    L.syncHistoryButtons();
    scheduleAutoSave(snap);
  };

  L.undo = () => {
    if (historyIdx <= 0) return;
    historyIdx--;
    L.applyProjectSnapshot(historyStack[historyIdx], true);
    L.syncHistoryButtons();
    L.showToast('Đã hoàn tác');
  };

  L.redo = () => {
    if (historyIdx >= historyStack.length - 1) return;
    historyIdx++;
    L.applyProjectSnapshot(historyStack[historyIdx], true);
    L.syncHistoryButtons();
    L.showToast('Đã làm lại');
  };

  L.loadAutoSavedDraft = async () => {
    try {
      const db = await openDraftDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get('latest');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  };
})();