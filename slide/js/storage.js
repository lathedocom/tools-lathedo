(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const historyStack = [];
  let historyIdx = -1;
  const MAX_HISTORY = 30;

  const IDB_NAME = 'LathedoSlideDB';
  const IDB_VERSION = 2;
  const IDB_STORE_DRAFTS = 'drafts';
  const IDB_STORE_IMAGES = 'images';
  let saveTimer = null;

  // Bộ đệm ảnh nhị phân & ObjectURL trên RAM (assetId -> Blob / ObjectURL)
  L.imageAssetBlobs = new Map();
  L.imageAssetUrls = new Map();

  // =========================================================================
  // 1. QUẢN LÝ INDEXEDDB CHO DỰ ÁN & TÀI NGUYÊN ẢNH
  // =========================================================================
  let projectDbPromise = null;
  function openProjectDB() {
    if (projectDbPromise) return projectDbPromise;
    projectDbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { projectDbPromise = null; return reject(new Error('No IDB')); }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE_DRAFTS)) {
          db.createObjectStore(IDB_STORE_DRAFTS);
        }
        if (!db.objectStoreNames.contains(IDB_STORE_IMAGES)) {
          db.createObjectStore(IDB_STORE_IMAGES);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => { projectDbPromise = null; };
        resolve(db);
      };
      req.onerror = () => { projectDbPromise = null; reject(req.error); };
    });
    return projectDbPromise;
  }

  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const m = parts[0] && parts[0].match(/:(.*?);/);
    const mime = (m && m[1]) || 'image/png';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function saveImageBlobToDB(assetId, blob) {
    try {
      const db = await openProjectDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_IMAGES, 'readwrite');
        tx.objectStore(IDB_STORE_IMAGES).put(blob, assetId);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function getImageBlobFromDB(assetId) {
    try {
      const db = await openProjectDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE_IMAGES, 'readonly');
        const req = tx.objectStore(IDB_STORE_IMAGES).get(assetId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async function deleteImageBlobFromDB(assetId) {
    try {
      const db = await openProjectDB();
      const tx = db.transaction(IDB_STORE_IMAGES, 'readwrite');
      tx.objectStore(IDB_STORE_IMAGES).delete(assetId);
    } catch (_) {}
  }

  async function getAllImageKeysFromDB() {
    try {
      const db = await openProjectDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE_IMAGES, 'readonly');
        const req = tx.objectStore(IDB_STORE_IMAGES).getAllKeys();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      });
    } catch (_) {
      return [];
    }
  }

  // Chuyển chuỗi DataURL thành Asset và trả về assetId nhẹ nhàng
  L.storeImageDataUrlAsAsset = async (dataUrl) => {
    if (!dataUrl || !dataUrl.startsWith('data:')) return null;
    try {
      const blob = dataUrlToBlob(dataUrl);
      const assetId = L.uid('ast');
      L.imageAssetBlobs.set(assetId, blob);
      const objUrl = URL.createObjectURL(blob);
      L.imageAssetUrls.set(assetId, objUrl);
      await saveImageBlobToDB(assetId, blob);
      return assetId;
    } catch (_) {
      return null;
    }
  };

  // Lưu Blob trực tiếp thành Asset
  L.storeImageBlobAsAsset = async (blob, customId = null) => {
    if (!blob) return null;
    const assetId = customId || L.uid('ast');
    L.imageAssetBlobs.set(assetId, blob);
    const objUrl = URL.createObjectURL(blob);
    L.imageAssetUrls.set(assetId, objUrl);
    await saveImageBlobToDB(assetId, blob);
    return assetId;
  };

  // Đọc DataURL từ assetId để xuất ra file bên ngoài
  L.resolveImageAssetToDataUrl = async (assetId) => {
    if (!assetId) return null;
    let blob = L.imageAssetBlobs.get(assetId);
    if (!blob) {
      blob = await getImageBlobFromDB(assetId);
      if (blob) L.imageAssetBlobs.set(assetId, blob);
    }
    if (!blob) return null;
    return await blobToDataUrl(blob);
  };

  // Nạp lại ObjectURL cho tất cả ảnh đang được dùng khi mở trang
  L.restoreImageAssets = async () => {
    if (!L.state || !Array.isArray(L.state.scenes)) return;
    const neededIds = new Set();
    L.state.scenes.forEach((sc) => {
      if (!sc) return;
      if (sc.bgAssetId) neededIds.add(sc.bgAssetId);
      (sc.images || []).forEach((im) => {
        if (im && im.assetId) neededIds.add(im.assetId);
      });
      (sc.comparisons || []).forEach((c) => {
        if (c && c.assetA) neededIds.add(c.assetA);
        if (c && c.assetB) neededIds.add(c.assetB);
      });
    });

    for (const id of neededIds) {
      if (L.imageAssetUrls.has(id)) continue;
      let blob = L.imageAssetBlobs.get(id) || (await getImageBlobFromDB(id));
      if (!blob) continue;
      L.imageAssetBlobs.set(id, blob);
      L.imageAssetUrls.set(id, URL.createObjectURL(blob));
    }
  };

  // Dọn các ảnh mồ côi không còn nằm trong cảnh nào
  L.gcUnusedImageAssets = async () => {
    if (!L.state || !Array.isArray(L.state.scenes)) return;
    const usedIds = new Set();
    L.state.scenes.forEach((sc) => {
      if (!sc) return;
      if (sc.bgAssetId) usedIds.add(sc.bgAssetId);
      (sc.images || []).forEach((im) => {
        if (im && im.assetId) usedIds.add(im.assetId);
      });
      (sc.comparisons || []).forEach((c) => {
        if (c && c.assetA) usedIds.add(c.assetA);
        if (c && c.assetB) usedIds.add(c.assetB);
      });
    });

    for (const [id, url] of [...L.imageAssetUrls.entries()]) {
      if (!usedIds.has(id)) {
        try { URL.revokeObjectURL(url); } catch (_) {}
        L.imageAssetUrls.delete(id);
        L.imageAssetBlobs.delete(id);
      }
    }

    const dbKeys = await getAllImageKeysFromDB();
    for (const key of dbKeys) {
      if (!usedIds.has(key)) {
        deleteImageBlobFromDB(key);
      }
    }
  };

  // =========================================================================
  // 2. SNAPSHOT NỘI BỘ SIÊU NHẸ (DÙNG CHO UNDO / REDO & AUTOSAVE)
  // =========================================================================
  L.exportProjectSnapshot = () => JSON.stringify({
    width: L.state.width,
    height: L.state.height,
    exportRes: L.state.exportRes,
    exportFormat: L.state.exportFormat,
    exportFilename: L.state.exportFilename,
    scenes: L.state.scenes,
    audioTracks: L.state.audioTracks || [],
    audioLaneMute: L.state.audioLaneMute || { bgm: false, voice: false, sfx: false },
    audioDucking: !!L.state.audioDucking,
    audioDuckLevel: typeof L.state.audioDuckLevel === 'number' ? L.state.audioDuckLevel : 25,
    autoSfxEnabled: !!L.state.autoSfxEnabled,
    autoSfxVolume: typeof L.state.autoSfxVolume === 'number' ? L.state.autoSfxVolume : 65,
    grainStyle: L.state.grainStyle || 'none',
    grainOpacity: typeof L.state.grainOpacity === 'number' ? L.state.grainOpacity : 10,
    chapterBar: L.state.chapterBar ? { ...L.state.chapterBar } : null
  });

  // Tải file .json độc lập đầy đủ Base64 (mang sang máy khác không mất tài nguyên)
  L.exportPortableProjectSnapshot = async () => {
    const scenesCopy = JSON.parse(JSON.stringify(L.state.scenes));
    for (const sc of scenesCopy) {
      if (sc.bgAssetId) {
        const bgData = await L.resolveImageAssetToDataUrl(sc.bgAssetId);
        if (bgData) {
          sc.bgImage = bgData;
          delete sc.bgAssetId;
        }
      }
      for (const im of (sc.images || [])) {
        if (im.assetId) {
          const imData = await L.resolveImageAssetToDataUrl(im.assetId);
          if (imData) {
            im.src = imData;
            delete im.assetId;
          }
        }
      }
    }

    return JSON.stringify({
      width: L.state.width,
      height: L.state.height,
      exportRes: L.state.exportRes,
      exportFormat: L.state.exportFormat,
      exportFilename: L.state.exportFilename,
      scenes: scenesCopy,
      audioTracks: L.state.audioTracks || [],
      audioLaneMute: L.state.audioLaneMute || { bgm: false, voice: false, sfx: false },
      audioDucking: !!L.state.audioDucking,
      audioDuckLevel: typeof L.state.audioDuckLevel === 'number' ? L.state.audioDuckLevel : 25,
     autoSfxEnabled: !!L.state.autoSfxEnabled,
      autoSfxVolume: typeof L.state.autoSfxVolume === 'number' ? L.state.autoSfxVolume : 65,
      grainStyle: L.state.grainStyle || 'none',
      grainOpacity: typeof L.state.grainOpacity === 'number' ? L.state.grainOpacity : 10,
      chapterBar: L.state.chapterBar ? { ...L.state.chapterBar } : null
    }, null, 2);
  };

  // Nạp snapshot (tự động chuyển Base64 cũ thành Asset IDB nhẹ)
  L.applyProjectSnapshot = async (jsonStr, preserveIdx = true) => {
    const data = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    if (!Array.isArray(data.scenes) || data.scenes.length === 0) return;

    L.state.width = data.width || 1280;
    L.state.height = data.height || 720;
    L.state.exportRes = data.exportRes || 1080;
    if (data.exportFormat) L.state.exportFormat = data.exportFormat;
    L.state.exportFilename = data.exportFilename || 'lathedo_slide';

    const normalizedScenes = [];
    for (const rawSc of data.scenes) {
      const sc = L.normalizeScene(rawSc);
      if (sc.bgImage && sc.bgImage.startsWith('data:') && !sc.bgAssetId) {
        const aid = await L.storeImageDataUrlAsAsset(sc.bgImage);
        if (aid) {
          sc.bgAssetId = aid;
          sc.bgImage = null;
        }
      }
      for (const im of (sc.images || [])) {
        if (im.src && im.src.startsWith('data:') && !im.assetId) {
          const aid = await L.storeImageDataUrlAsAsset(im.src);
          if (aid) {
            im.assetId = aid;
            im.src = null;
          }
        }
      }
      normalizedScenes.push(sc);
    }

    L.state.scenes = normalizedScenes;
    L.state.audioTracks = Array.isArray(data.audioTracks) ? data.audioTracks : [];
    L.state.audioLaneMute = (data.audioLaneMute && typeof data.audioLaneMute === 'object')
      ? { bgm: !!data.audioLaneMute.bgm, voice: !!data.audioLaneMute.voice, sfx: !!data.audioLaneMute.sfx }
      : { bgm: false, voice: false, sfx: false };
    L.state.audioDucking = !!data.audioDucking;
    L.state.audioDuckLevel = typeof data.audioDuckLevel === 'number' ? data.audioDuckLevel : 25;
    L.state.autoSfxEnabled = !!data.autoSfxEnabled;
    L.state.autoSfxVolume = typeof data.autoSfxVolume === 'number' ? data.autoSfxVolume : 65;
    L.state.grainStyle = data.grainStyle || 'none';
    L.state.grainOpacity = typeof data.grainOpacity === 'number' ? data.grainOpacity : 10;
    L.state.chapterBar = data.chapterBar && typeof data.chapterBar === 'object' ? { ...data.chapterBar } : null;

    if (!preserveIdx) L.state.activeSceneIdx = 0;
    L.state.activeSceneIdx = L.clamp(L.state.activeSceneIdx, 0, L.state.scenes.length - 1);

    if (L.clearAllProcessedImgCache) L.clearAllProcessedImgCache();
    else L.processedImgCache.clear();

    await L.restoreImageAssets();

    if (L.syncRatioButtonsUI) L.syncRatioButtonsUI();
    if (L.syncExportUI) L.syncExportUI();
    if (L.renderAllUI) L.renderAllUI();
    if (L.renderAudioDock) L.renderAudioDock();
    if (L.renderMiniTimeline) L.renderMiniTimeline();
    if (L.requestRender) L.requestRender();
  };

 function scheduleAutoSave(snapStr) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const db = await openProjectDB();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE_DRAFTS, 'readwrite');
          tx.objectStore(IDB_STORE_DRAFTS).put(snapStr, 'latest');
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error || new Error('Aborted'));
        });
        const badge = document.getElementById('draftBadge');
        if (badge) {
          badge.classList.remove('hidden');
          setTimeout(() => badge.classList.add('hidden'), 1800);
        }
      } catch (err) {
        if (err && err.name === 'QuotaExceededError' && !L._quotaWarned) {
          L._quotaWarned = true;
          if (L.showToast) {
            L.showToast('Bộ nhớ trình duyệt gần đầy, hãy bấm Lưu .ZIP để sao lưu dự án!');
          }
        }
      }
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

  L.undo = async () => {
    if (historyIdx <= 0) return;
    historyIdx--;
    await L.applyProjectSnapshot(historyStack[historyIdx], true);
    L.syncHistoryButtons();
    L.showToast('Đã hoàn tác');
  };

  L.redo = async () => {
    if (historyIdx >= historyStack.length - 1) return;
    historyIdx++;
    await L.applyProjectSnapshot(historyStack[historyIdx], true);
    L.syncHistoryButtons();
    L.showToast('Đã làm lại');
  };

  L.loadAutoSavedDraft = async () => {
    try {
      const db = await openProjectDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE_DRAFTS, 'readonly');
        const req = tx.objectStore(IDB_STORE_DRAFTS).get('latest');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  };
})();