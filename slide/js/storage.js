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
  L.missingAssetIds = new Set();

  // Tự nén ảnh (giới hạn 1920px & chuyển WebP giữ nguyên nền trong suốt) để nhẹ IndexedDB
  async function optimizeImageBlob(blob, maxDim = 1920, quality = 0.86) {
    if (!blob || !blob.type || !blob.type.startsWith('image/')) return blob;
    if (blob.type === 'image/gif' || blob.type === 'image/svg+xml') return blob;
    try {
      const url = URL.createObjectURL(blob);
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = url;
      });
      URL.revokeObjectURL(url);
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) return blob;
      if (w <= maxDim && h <= maxDim && blob.size <= 320 * 1024 && blob.type === 'image/webp') return blob;

      const scale = Math.min(1, maxDim / Math.max(w, h));
      const tw = Math.max(1, Math.round(w * scale));
      const th = Math.max(1, Math.round(h * scale));
      const c = document.createElement('canvas');
      c.width = tw; c.height = th;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, tw, th);

      const out = await new Promise((res) => c.toBlob((b) => res(b), 'image/webp', quality));
      c.width = 0; c.height = 0;
      return (out && out.size > 0 && out.size < blob.size) ? out : blob;
    } catch (_) {
      return blob;
    }
  }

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

  // Chuyển chuỗi DataURL thành Asset (tự nén WebP/1920px)
  L.storeImageDataUrlAsAsset = async (dataUrl) => {
    if (!dataUrl || !dataUrl.startsWith('data:')) return null;
    try {
      const rawBlob = dataUrlToBlob(dataUrl);
      return await L.storeImageBlobAsAsset(rawBlob);
    } catch (_) {
      return null;
    }
  };

  // Lưu Blob trực tiếp thành Asset (hỗ trợ ghi đè đúng customId khi phục hồi ảnh thiếu)
  L.storeImageBlobAsAsset = async (blob, customId = null) => {
    if (!blob) return null;
    const optBlob = await optimizeImageBlob(blob);
    const assetId = customId || L.uid('ast');
    const oldUrl = L.imageAssetUrls.get(assetId);
    if (oldUrl) { try { URL.revokeObjectURL(oldUrl); } catch (_) {} }
    L.imageAssetBlobs.set(assetId, optBlob);
    const objUrl = URL.createObjectURL(optBlob);
    L.imageAssetUrls.set(assetId, objUrl);
    L.missingAssetIds.delete(assetId);
    await saveImageBlobToDB(assetId, optBlob);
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

  // Quét các mã tài nguyên (ast_ / aud_) còn nằm trong lịch sử Undo/Redo để không dọn nhầm
  L.getHistoryProtectedAssetIds = (prefix = 'ast_') => {
    const kept = new Set();
    const re = new RegExp(`\\b${prefix}[a-z0-9_]+`, 'gi');
    for (const snap of historyStack) {
      if (typeof snap !== 'string') continue;
      const matches = snap.match(re);
      if (matches) for (const m of matches) kept.add(m);
    }
    return kept;
  };

  // Nạp lại ObjectURL song song theo lô (nhanh gấp 3-5 lần khi mở dự án nhiều ảnh)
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

    const toLoad = [...neededIds].filter((id) => !L.imageAssetUrls.has(id));
    const BATCH = 6;
    for (let i = 0; i < toLoad.length; i += BATCH) {
      await Promise.all(toLoad.slice(i, i + BATCH).map(async (id) => {
        const blob = L.imageAssetBlobs.get(id) || (await getImageBlobFromDB(id));
        if (!blob) return;
        L.imageAssetBlobs.set(id, blob);
        L.imageAssetUrls.set(id, URL.createObjectURL(blob));
        if (L.missingAssetIds) L.missingAssetIds.delete(id);
      }));
    }
  };

  // Dọn các ảnh mồ côi không còn dùng ở cả cảnh hiện tại lẫn lịch sử Undo/Redo
  L.gcUnusedImageAssets = async () => {
    if (!L.state || !Array.isArray(L.state.scenes)) return;
    const usedIds = L.getHistoryProtectedAssetIds('ast_');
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
      for (const c of (sc.comparisons || [])) {
        if (c.assetA) {
          const dA = await L.resolveImageAssetToDataUrl(c.assetA);
          if (dA) { c.srcA = dA; delete c.assetA; }
        }
        if (c.assetB) {
          const dB = await L.resolveImageAssetToDataUrl(c.assetB);
          if (dB) { c.srcB = dB; delete c.assetB; }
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
        // Dọn rác định kỳ tối đa 1 lần mỗi 30 giây khi máy rảnh
        const nowTs = Date.now();
        if (!L._lastAssetGcTs || nowTs - L._lastAssetGcTs > 30000) {
          L._lastAssetGcTs = nowTs;
          const runGc = () => {
            if (L.state && L.state.isExporting) return;
            if (L.gcUnusedImageAssets) L.gcUnusedImageAssets();
            if (L.gcUnusedAudioAssets) L.gcUnusedAudioAssets();
          };
          if (typeof requestIdleCallback === 'function') requestIdleCallback(runGc, { timeout: 2500 });
          else setTimeout(runGc, 1200);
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

  // Chặn tuyệt đối lỗi GET file:///.../ast_... khi thiếu ảnh trong IndexedDB
  function installSafeRawImageGuard() {
    if (typeof L.loadRawImage !== 'function' || L.loadRawImage._safeAstWrapped) return;
    const origLoad = L.loadRawImage;
    const pendingFetch = new Set();
    L.loadRawImage = function (ref, onLoad) {
      if (!ref || typeof ref !== 'string') return null;
      const trimmed = ref.trim();
      if (/^ast_/i.test(trimmed)) {
        const objUrl = L.imageAssetUrls.get(trimmed);
        if (objUrl) {
          L.missingAssetIds.delete(trimmed);
          return origLoad.call(this, objUrl, onLoad);
        }
        if (!L.missingAssetIds.has(trimmed) && !pendingFetch.has(trimmed)) {
          pendingFetch.add(trimmed);
          getImageBlobFromDB(trimmed).then((blob) => {
            pendingFetch.delete(trimmed);
            if (blob) {
              L.imageAssetBlobs.set(trimmed, blob);
              L.imageAssetUrls.set(trimmed, URL.createObjectURL(blob));
              L.missingAssetIds.delete(trimmed);
            } else {
              L.missingAssetIds.add(trimmed);
            }
            if (typeof onLoad === 'function') onLoad();
            if (typeof L.requestRender === 'function') L.requestRender();
            if (typeof L.refreshMissingAssetUI === 'function') L.refreshMissingAssetUI();
          });
        }
        return null;
      }
      if (!/^(data:image\/|blob:|https?:\/\/|\.\/|\.\.\/|\/)/i.test(trimmed)) return null;
      return origLoad.call(this, trimmed, onLoad);
    };
    L.loadRawImage._safeAstWrapped = true;
  }

  installSafeRawImageGuard();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installSafeRawImageGuard);
  } else {
    setTimeout(installSafeRawImageGuard, 20);
  }
})();
