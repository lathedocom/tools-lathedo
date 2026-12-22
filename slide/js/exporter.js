(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let exportModal = null;

  function clearProcessedCacheSafe() {
    if (L.clearAllProcessedImgCache) L.clearAllProcessedImgCache();
    else L.processedImgCache.clear();
  }

  function clearBgCacheSafe() {
    if (L.clearAllBgCache) L.clearAllBgCache();
    else L.bgCacheMap.clear();
  }

  // =========================================================================
  // 1. BỘ VÁ CHỈ MỤC TUA & THỜI LƯỢNG WEBM THUẦN JS (SEEKHEAD + DURATION + CUES)
  // Giúp video WebM từ MediaRecorder tua mượt tức thì, không nhòe/vỡ trên VLC & WMP
  // =========================================================================
  function readVintId(buf, pos) {
    if (pos >= buf.length) return null;
    const first = buf[pos];
    if (first === 0) return null;
    let mask = 0x80, len = 1;
    while (len <= 4 && !(first & mask)) {
      mask >>= 1;
      len++;
    }
    if (len > 4 || pos + len > buf.length) return null;
    let id = 0;
    for (let i = 0; i < len; i++) id = id * 256 + buf[pos + i];
    return { id, len };
  }

  function readVintSize(buf, pos) {
    if (pos >= buf.length) return null;
    const first = buf[pos];
    if (first === 0) return null;
    let mask = 0x80, len = 1;
    while (len <= 8 && !(first & mask)) {
      mask >>= 1;
      len++;
    }
    if (len > 8 || pos + len > buf.length) return null;
    let val = first & (mask - 1);
    let allOnes = val === (mask - 1);
    for (let i = 1; i < len; i++) {
      const b = buf[pos + i];
      if (b !== 0xff) allOnes = false;
      val = val * 256 + b;
    }
    return { size: val, len, unknown: allOnes };
  }

  function encodeVintSize(val) {
    if (val <= 0x7e) return new Uint8Array([0x80 | val]);
    if (val <= 0x3ffe) return new Uint8Array([0x40 | (val >> 8), val & 0xff]);
    if (val <= 0x1ffffe) return new Uint8Array([0x20 | (val >> 16), (val >> 8) & 0xff, val & 0xff]);
    if (val <= 0x0ffffffe) {
      return new Uint8Array([0x10 | (val >>> 24), (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff]);
    }
    const hi = Math.floor(val / 0x100000000);
    const lo = val >>> 0;
    return new Uint8Array([
      0x01,
      (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff,
      (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff
    ]);
  }

  function encodeUint(val) {
    if (val === 0) return new Uint8Array([0]);
    const out = [];
    let v = Math.floor(val);
    while (v > 0) {
      out.unshift(v & 0xff);
      v = Math.floor(v / 256);
    }
    return new Uint8Array(out);
  }

  function encodeElement(idBytes, payload) {
    const sz = encodeVintSize(payload.length);
    const res = new Uint8Array(idBytes.length + sz.length + payload.length);
    res.set(idBytes, 0);
    res.set(sz, idBytes.length);
    res.set(payload, idBytes.length + sz.length);
    return res;
  }

  function concatUint8(arrays) {
    let total = 0;
    for (const a of arrays) total += a.length;
    const res = new Uint8Array(total);
    let off = 0;
    for (const a of arrays) {
      res.set(a, off);
      off += a.length;
    }
    return res;
  }

  function readUintBE(buf, pos, len) {
    let val = 0;
    for (let i = 0; i < len; i++) val = val * 256 + buf[pos + i];
    return val;
  }

  function findNextTopLevel(buf, fromPos) {
    for (let i = fromPos; i < buf.length - 3; i++) {
      const b0 = buf[i], b1 = buf[i + 1], b2 = buf[i + 2], b3 = buf[i + 3];
      // Cluster (1F43B675) hoặc Cues (1C53BB6B) hoặc Tags (1254C367)
      if (
        (b0 === 0x1f && b1 === 0x43 && b2 === 0xb6 && b3 === 0x75) ||
        (b0 === 0x1c && b1 === 0x53 && b2 === 0xbb && b3 === 0x6b) ||
        (b0 === 0x12 && b1 === 0x54 && b2 === 0xc3 && b3 === 0x67)
      ) {
        return i;
      }
    }
    return buf.length;
  }

  function extractClusterTimecode(clusterBytes) {
    const idInfo = readVintId(clusterBytes, 0);
    if (!idInfo) return 0;
    const szInfo = readVintSize(clusterBytes, idInfo.len);
    if (!szInfo) return 0;
    let pos = idInfo.len + szInfo.len;
    const limit = Math.min(clusterBytes.length, pos + 64);
    while (pos < limit) {
      const cid = readVintId(clusterBytes, pos);
      if (!cid) break;
      const csz = readVintSize(clusterBytes, pos + cid.len);
      if (!csz) break;
      const dataPos = pos + cid.len + csz.len;
      if (cid.id === 0xe7 && csz.size <= 8 && dataPos + csz.size <= clusterBytes.length) {
        return readUintBE(clusterBytes, dataPos, csz.size);
      }
      if (csz.unknown) break;
      pos = dataPos + csz.size;
    }
    return 0;
  }

  // Đọc đúng TrackNumber của Video Track (TrackType === 1) từ Tracks Element
  function extractVideoTrackNumber(tracksElem) {
    try {
      const idInfo = readVintId(tracksElem, 0);
      if (!idInfo) return 1;
      const szInfo = readVintSize(tracksElem, idInfo.len);
      if (!szInfo) return 1;
      let pos = idInfo.len + szInfo.len;
      const end = szInfo.unknown ? tracksElem.length : Math.min(tracksElem.length, pos + szInfo.size);

      while (pos < end) {
        const eid = readVintId(tracksElem, pos);
        if (!eid) break;
        const esz = readVintSize(tracksElem, pos + eid.len);
        if (!esz || esz.unknown) break;
        const eData = pos + eid.len + esz.len;
        const eEnd = Math.min(end, eData + esz.size);

        if (eid.id === 0xae) {
          let tNum = null;
          let tType = null;
          let tp = eData;
          while (tp < eEnd) {
            const fid = readVintId(tracksElem, tp);
            if (!fid) break;
            const fsz = readVintSize(tracksElem, tp + fid.len);
            if (!fsz || fsz.unknown) break;
            const fData = tp + fid.len + fsz.len;
            const fEnd = Math.min(eEnd, fData + fsz.size);
            if (fid.id === 0xd7 && fsz.size <= 8) tNum = readUintBE(tracksElem, fData, fsz.size);
            else if (fid.id === 0x83 && fsz.size <= 8) tType = readUintBE(tracksElem, fData, fsz.size);
            tp = fEnd;
          }
          if (tType === 1 && tNum) return tNum;
        }
        pos = eEnd;
      }
    } catch (_) {}
    return 1;
  }

  async function makeWebmSeekable(blob, durationMs) {
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      // 1. Đọc EBML Header (0x1A45DFA3)
      const ebmlId = readVintId(buf, 0);
      if (!ebmlId || ebmlId.id !== 0x1a45dfa3) return blob;
      const ebmlSz = readVintSize(buf, ebmlId.len);
      if (!ebmlSz || ebmlSz.unknown) return blob;
      const ebmlEnd = ebmlId.len + ebmlSz.len + ebmlSz.size;
      const ebmlHeader = buf.subarray(0, ebmlEnd);

      // 2. Đọc Segment (0x18538067)
      const segId = readVintId(buf, ebmlEnd);
      if (!segId || segId.id !== 0x18538067) return blob;
      const segSz = readVintSize(buf, ebmlEnd + segId.len);
      if (!segSz) return blob;
      const segDataStart = ebmlEnd + segId.len + segSz.len;
      const segEnd = segSz.unknown ? buf.length : Math.min(buf.length, segDataStart + segSz.size);

      // 3. Quét các thành phần cấp 1 bên trong Segment
      let infoPayload = null;
      let tracksElem = null;
      const otherMeta = [];
      const clusters = [];
      let pos = segDataStart;

      while (pos < segEnd) {
        const cid = readVintId(buf, pos);
        if (!cid) break;
        const csz = readVintSize(buf, pos + cid.len);
        if (!csz) break;
        const dataPos = pos + cid.len + csz.len;
        let nextPos = csz.unknown ? findNextTopLevel(buf, dataPos) : Math.min(segEnd, dataPos + csz.size);
        if (nextPos <= pos) break;

        if (cid.id === 0x1549a966) {
          infoPayload = buf.subarray(dataPos, nextPos);
        } else if (cid.id === 0x1654ae6b) {
          tracksElem = buf.subarray(pos, nextPos);
        } else if (cid.id === 0x1f43b675) {
          const rawCluster = buf.subarray(pos, nextPos);
          const tc = extractClusterTimecode(rawCluster);
          clusters.push({ bytes: rawCluster, timecode: tc });
        } else if (cid.id !== 0x114d9b74 && cid.id !== 0x1c53bb6b && cid.id !== 0xec) {
          otherMeta.push(buf.subarray(pos, nextPos));
        }
        pos = nextPos;
      }

      if (!infoPayload || !tracksElem || !clusters.length) return blob;

      // 4. Tạo Info mới có Duration chính xác (float64)
      let timecodeScale = 1000000;
      const keptInfoParts = [];
      let ip = 0;
      while (ip < infoPayload.length) {
        const iid = readVintId(infoPayload, ip);
        if (!iid) break;
        const isz = readVintSize(infoPayload, ip + iid.len);
        if (!isz || isz.unknown) break;
        const iData = ip + iid.len + isz.len;
        const iEnd = Math.min(infoPayload.length, iData + isz.size);
        if (iid.id === 0x2ad7b1 && isz.size <= 8) {
          timecodeScale = readUintBE(infoPayload, iData, isz.size) || 1000000;
        }
        if (iid.id !== 0x4489) {
          keptInfoParts.push(infoPayload.subarray(ip, iEnd));
        }
        ip = iEnd;
      }
      const durVal = (Math.max(100, durationMs) * 1e6) / timecodeScale;
      const durBytes = new Uint8Array(8);
      new DataView(durBytes.buffer).setFloat64(0, durVal, false);
      keptInfoParts.push(encodeElement([0x44, 0x89], durBytes));
      const newInfoElem = encodeElement([0x15, 0x49, 0xa9, 0x66], concatUint8(keptInfoParts));

      // 5. Tính toán vị trí chính xác (SeekHead 3 mục cố định 56 byte)
      const seekHeadTotalLen = 56;
      const infoOffset = seekHeadTotalLen;
      const tracksOffset = infoOffset + newInfoElem.length;
      let cursor = tracksOffset + tracksElem.length;
      for (const m of otherMeta) cursor += m.length;

      // 6. Tạo bảng Cues trỏ tới từng Cluster theo đúng Video TrackNumber
      const videoTrackNum = extractVideoTrackNumber(tracksElem);
      const cueTrackBytes = encodeUint(videoTrackNum);
      const cuePoints = [];
      for (const cl of clusters) {
        const cueTime = encodeElement([0xb3], encodeUint(cl.timecode));
        const cueTrack = encodeElement([0xf7], cueTrackBytes);
        const cueClusterPos = encodeElement([0xf1], encodeUint(cursor));
        const cueTrackPos = encodeElement([0xb7], concatUint8([cueTrack, cueClusterPos]));
        cuePoints.push(encodeElement([0xbb], concatUint8([cueTime, cueTrackPos])));
        cursor += cl.bytes.length;
      }
      const cuesOffset = cursor;
      const cuesElem = encodeElement([0x1c, 0x53, 0xbb, 0x6b], concatUint8(cuePoints));
      const segPayloadSize = cuesOffset + cuesElem.length;

      // 7. Tạo SeekHead trỏ tới Info, Tracks và Cues (mỗi mục cố định 17 byte)
      const buildSeekEntry = (targetId4, offset) => {
        const pos4 = new Uint8Array(4);
        new DataView(pos4.buffer).setUint32(0, offset, false);
        const sId = encodeElement([0x53, 0xab], new Uint8Array(targetId4));
        const sPos = encodeElement([0x53, 0xac], pos4);
        return encodeElement([0x4d, 0xbb], concatUint8([sId, sPos]));
      };
      const seekHeadElem = encodeElement([0x11, 0x4d, 0x9b, 0x74], concatUint8([
        buildSeekEntry([0x15, 0x49, 0xa9, 0x66], infoOffset),
        buildSeekEntry([0x16, 0x54, 0xae, 0x6b], tracksOffset),
        buildSeekEntry([0x1c, 0x53, 0xbb, 0x6b], cuesOffset)
      ]));

      // 8. Ghép toàn bộ thành tệp WebM hoàn chỉnh với kích thước Segment 8-byte chính xác
      const hi = Math.floor(segPayloadSize / 0x100000000);
      const lo = segPayloadSize >>> 0;
      const segHeader = new Uint8Array([
        0x18, 0x53, 0x80, 0x67,
        0x01,
        (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff,
        (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff
      ]);

      const parts = [ebmlHeader, segHeader, seekHeadElem, newInfoElem, tracksElem, ...otherMeta];
      for (const cl of clusters) parts.push(cl.bytes);
      parts.push(cuesElem);

      return new Blob(parts, { type: blob.type || 'video/webm' });
    } catch (err) {
      console.warn('WebM seek patch fallback:', err);
      return blob;
    }
  }

  // =========================================================================
  // 2. ĐỒNG BỘ GIAO DIỆN XUẤT & TÁI SỬ DỤNG ẢNH (PNG / GÓI THƯ VIỆN ẢNH)
  // =========================================================================
  L.syncExportUI = () => {
    const inp = document.getElementById('inpExportName');
    if (inp && document.activeElement !== inp) inp.value = L.state.exportFilename || 'lathedo_slide';
    const b720 = document.getElementById('btnRes720');
    const b1080 = document.getElementById('btnRes1080');
    if (b720 && b1080) {
      const is1080 = L.state.exportRes === 1080;
      b720.className = !is1080
        ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
        : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
      b1080.className = is1080
        ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
        : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
    }
    const bWebm = document.getElementById('btnFmtWebm');
    const bMp4 = document.getElementById('btnFmtMp4');
    if (bWebm && bMp4) {
      const isWebm = (L.state.exportFormat || 'webm') === 'webm';
      bWebm.className = isWebm
        ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
        : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
      bMp4.className = !isWebm
        ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
        : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
    }
  };

  function ensureExportScopeUI() {
    const actionsBox = document.getElementById('exportActionsBox');
    if (!actionsBox) return;
    let wrap = document.getElementById('exportScopeBox');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'exportScopeBox';
      wrap.className = 'space-y-1.5 mb-2';
      wrap.innerHTML = `
        <div class="text-[11px] font-semibold text-zinc-400">Phạm vi xuất Video</div>
        <div class="grid grid-cols-2 gap-2">
          <button id="btnScopeAll" type="button" class="py-2 rounded-lg border text-xs font-bold"></button>
          <button id="btnScopeScene" type="button" class="py-2 rounded-lg border text-xs font-bold"></button>
        </div>
      `;
      const btnVid = document.getElementById('btnDoExportVideo');
      if (btnVid && btnVid.parentElement) btnVid.parentElement.insertBefore(wrap, btnVid);
      else actionsBox.insertBefore(wrap, actionsBox.firstChild);

      document.getElementById('btnScopeAll').onclick = () => { L.state.exportScope = 'all'; ensureExportScopeUI(); };
      document.getElementById('btnScopeScene').onclick = () => { L.state.exportScope = 'current'; ensureExportScopeUI(); };
    }
    const isSingle = L.state.exportScope === 'current';
    const bAll = document.getElementById('btnScopeAll');
    const bSc = document.getElementById('btnScopeScene');
    const totalSc = (L.state.scenes || []).length;
    const curIdx = (L.state.activeSceneIdx || 0) + 1;
    const curDur = Number(L.getActiveScene && L.getActiveScene()?.duration) || 5;
    if (bAll) {
      bAll.textContent = `Toàn bộ (${totalSc} cảnh)`;
      bAll.className = !isSingle
        ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
        : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
    }
    if (bSc) {
      bSc.textContent = `Chỉ Cảnh #${curIdx} (${curDur.toFixed(1)}s)`;
      bSc.className = isSingle
        ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
        : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
    }
  }

  L.openExportModal = () => {
    L.stopPlayback();
    L.syncExportUI();
    ensureExportScopeUI();
    document.getElementById('exportActionsBox').classList.remove('hidden');
    document.getElementById('exportProgressBox').classList.add('hidden');
    exportModal.classList.remove('hidden');
  };

  L.saveProjectFile = async () => {
    const base = L.sanitizeFilename(document.getElementById('inpExportName')?.value || L.state.exportFilename);
    L.state.exportFilename = base;
    const jsonStr = L.exportPortableProjectSnapshot
      ? await L.exportPortableProjectSnapshot()
      : L.exportProjectSnapshot();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    L.triggerDownload(url, `${base}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    L.showToast(`Đã lưu tệp ${base}.json`);
  };

  L.openProjectFile = (file) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        L.rawImageCache.clear();
        clearProcessedCacheSafe();
        clearBgCacheSafe();
        await L.applyProjectSnapshot(reader.result, false);
        if (L.restoreAudioAssets) await L.restoreAudioAssets();
        L.commitHistory();
        if (L.gcUnusedImageAssets) L.gcUnusedImageAssets();
        if (L.gcUnusedAudioAssets) L.gcUnusedAudioAssets();
        if (L.renderAudioDock) L.renderAudioDock();
        L.requestRender();
        L.showToast('Đã mở dự án thành công');
      } catch (_) {
        L.showToast('Tệp dự án không hợp lệ');
      }
    };
    reader.readAsText(file);
  };

  // Xuất riêng 1 ảnh đã cắt xé / chỉnh bộ lọc ra tệp PNG nền trong suốt để tái sử dụng
  L.exportSingleImagePng = async (im) => {
    if (!im || !(im.assetId || im.src)) return;
    await L.preloadAllImages();
    const prevExp = L.state.isExporting;
    L.state.isExporting = true;
    const off = L.getProcessedImageCache(im);
    L.state.isExporting = prevExp;
    if (!off) {
      L.showToast('Không thể xuất ảnh này');
      return;
    }
    const safeName = L.sanitizeFilename(im.name || 'anh_cat_xe', 'anh_cat_xe');
    const url = off.toDataURL('image/png');
    L.triggerDownload(url, `${safeName}.png`);
    clearProcessedCacheSafe();
    L.showToast(`Đã tải ảnh trong suốt: ${safeName}.png`);
  };

  // Xuất gói toàn bộ ảnh (đã cắt xé, khung, bộ lọc, vòng đời) thành 1 tệp JSON để nhập lại ở slide khác
  L.exportImagePack = async (onlyActiveScene = false) => {
    const targetScenes = onlyActiveScene ? [L.getActiveScene()] : L.state.scenes;
    const list = [];
    const seenKeys = new Set();

    for (const sc of targetScenes) {
      for (const im of (sc.images || [])) {
        const ref = im.assetId || im.src || '';
        const sig = `${im.name}|${im.frame}|${ref.slice(0, 64)}|${ref.length}`;
        if (seenKeys.has(sig)) continue;
        seenKeys.add(sig);
        const copy = JSON.parse(JSON.stringify(im));
        if (copy.assetId && L.resolveImageAssetToDataUrl) {
          const dataUrl = await L.resolveImageAssetToDataUrl(copy.assetId);
          if (dataUrl) {
            copy.src = dataUrl;
            delete copy.assetId;
          }
        }
        if (copy.src) list.push(copy);
      }
    }

    if (!list.length) {
      L.showToast('Chưa có ảnh nào để xuất gói thư viện');
      return;
    }
    const base = L.sanitizeFilename(document.getElementById('inpExportName')?.value || L.state.exportFilename);
    const payload = JSON.stringify({
      type: 'lathedo-image-pack',
      version: 1,
      exportedAt: new Date().toISOString(),
      images: list
    });
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    L.triggerDownload(url, `${base}_goi_anh.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    L.showToast(`Đã xuất ${list.length} ảnh vào ${base}_goi_anh.json`);
  };

  // Nhập gói ảnh đã xuất trước đó vào cảnh hiện tại
  L.importImagePack = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        let imgs = [];
        if (data && data.type === 'lathedo-image-pack' && Array.isArray(data.images)) {
          imgs = data.images;
        } else if (data && Array.isArray(data.scenes)) {
          const seen = new Set();
          data.scenes.forEach((s) => {
            (s.images || []).forEach((im) => {
              const ref = im.assetId || im.src || '';
              const sig = `${im.name}|${ref.length}|${ref.slice(0, 48)}`;
              if (!seen.has(sig)) { seen.add(sig); imgs.push(im); }
            });
          });
        }

        if (!imgs.length) {
          L.showToast('Tệp không chứa ảnh nào để nhập');
          return;
        }

        const sc = L.getActiveScene();
        const dur = Number(sc.duration) || 6;
        let lastId = null;
        for (let idx = 0; idx < imgs.length; idx++) {
          const rawIm = imgs[idx];
          if (!rawIm || !(rawIm.assetId || rawIm.src)) continue;
          const copy = JSON.parse(JSON.stringify(rawIm));
          copy.id = L.uid('img');
          if (copy.src && copy.src.startsWith('data:') && L.storeImageDataUrlAsAsset) {
            const aid = await L.storeImageDataUrlAsAsset(copy.src);
            if (aid) {
              copy.assetId = aid;
              delete copy.src;
            }
          }
          copy.x = L.clamp(Math.round(copy.x ?? (L.state.width / 2 + (idx % 5) * 24)), 40, L.state.width - 40);
          copy.y = L.clamp(Math.round(copy.y ?? (L.state.height / 2 + (idx % 4) * 20)), 40, L.state.height - 40);
          if (typeof copy.startTime === 'number') copy.startTime = Math.min(copy.startTime, dur);
          if (typeof copy.midTime === 'number') copy.midTime = Math.min(copy.midTime, dur);
          if (typeof copy.exitTime === 'number') copy.exitTime = Math.min(copy.exitTime, dur);
          sc.images.push(copy);
          lastId = copy.id;
        }

        L.commitHistory();
        if (lastId) L.selectElement('image', lastId, 'image');
        else L.renderAllUI();
        L.requestRender();
        L.showToast(`Đã nhập ${imgs.length} ảnh vào cảnh hiện tại`);
      } catch (_) {
        L.showToast('Tệp gói ảnh không hợp lệ');
      }
    };
    reader.readAsText(file);
  };

  L.exportCurrentPng = async () => {
    const base = L.sanitizeFilename(document.getElementById('inpExportName').value || L.state.exportFilename);
    L.state.exportFilename = base;
    const rScale = L.state.exportRes === 1080 ? 1.5 : 1;
    L.state.isExporting = true;
    await L.preloadAllImages();
    L.renderFrame(rScale, { staticPng: true });
    const url = L.stageCanvas.toDataURL('image/png');
    L.state.isExporting = false;
    clearProcessedCacheSafe();
    L.renderFrame(1);
    L.triggerDownload(url, `${base}_slide${L.state.activeSceneIdx + 1}.png`);
    exportModal.classList.add('hidden');
    L.showToast(`Đã xuất ảnh PNG (${L.state.exportRes}p)`);
  };

  // Xuất MP4 chuẩn ngoại tuyến bằng Mediabunny (H.264 + AAC + fastStart, hỗ trợ xuất lẻ từng cảnh)
  async function exportMp4WithMediabunny(base, rScale, startOffset, totalDur, fileSuffix, statusEl, pctEl, barEl) {
    const MB = window.Mediabunny;
    const fps = 30;
    const frameDur = 1 / fps;
    const totalFrames = Math.max(1, Math.ceil(totalDur * fps));

    statusEl.textContent = 'Đang trộn âm thanh 3 làn & nạp tài nguyên...';
    let mixedAudio = null;
    if (L.renderMixedAudioOffline) {
      try {
        mixedAudio = await L.renderMixedAudioOffline(totalDur, 48000, startOffset);
      } catch (e) {
        console.warn('Trộn âm thanh offline thất bại:', e);
      }
    }

    // Vẽ khung đầu để khóa kích thước Canvas (H.264 bắt buộc rộng & cao là số chẵn)
    L.state.currentTime = startOffset;
    L.renderFrame(rScale);
    let encCanvas = L.stageCanvas;
    let evenCanvas = null;
    if (L.stageCanvas.width % 2 !== 0 || L.stageCanvas.height % 2 !== 0) {
      evenCanvas = document.createElement('canvas');
      evenCanvas.width = Math.floor(L.stageCanvas.width / 2) * 2;
      evenCanvas.height = Math.floor(L.stageCanvas.height / 2) * 2;
      encCanvas = evenCanvas;
    }

    const output = new MB.Output({
      format: new MB.Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: new MB.BufferTarget()
    });

    const isLowRamDev = window.innerWidth < 1024 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    const targetBitrate = L.state.exportRes === 1080
      ? (isLowRamDev ? 6_500_000 : 10_000_000)
      : (isLowRamDev ? 4_000_000 : 6_000_000);
    const videoSource = new MB.CanvasSource(encCanvas, {
      codec: 'avc',
      bitrate: targetBitrate
    });
    output.addVideoTrack(videoSource, { frameRate: fps });

    let audioSource = null;
    if (mixedAudio) {
      let audioCodec = 'aac';
      if (typeof MB.canEncodeAudio === 'function') {
        const okAac = await MB.canEncodeAudio('aac', {
          numberOfChannels: mixedAudio.numberOfChannels,
          sampleRate: mixedAudio.sampleRate,
          bitrate: 128000
        }).catch(() => false);
        if (!okAac) {
          const okOpus = await MB.canEncodeAudio('opus', {
            numberOfChannels: mixedAudio.numberOfChannels,
            sampleRate: mixedAudio.sampleRate,
            bitrate: 128000
          }).catch(() => false);
          audioCodec = okOpus ? 'opus' : null;
        }
      }
      if (audioCodec) {
        audioSource = new MB.AudioBufferSource({ codec: audioCodec, bitrate: 128000 });
        output.addAudioTrack(audioSource);
      }
    }

    await output.start();
    statusEl.textContent = `Đang xuất MP4 ${L.state.exportRes}p (Mediabunny Offline${audioSource ? ' + âm thanh' : ''})...`;

    for (let f = 0; f < totalFrames; f++) {
      if (L.state.cancelExportFlag) break;
      const t = startOffset + Math.min(Math.max(0, totalDur - 0.001), f * frameDur);
      L.state.currentTime = t;
      L.renderFrame(rScale);

      if (evenCanvas) {
        const eg = evenCanvas.getContext('2d');
        eg.clearRect(0, 0, evenCanvas.width, evenCanvas.height);
        eg.drawImage(L.stageCanvas, 0, 0, evenCanvas.width, evenCanvas.height);
      }

      await videoSource.add(f * frameDur, frameDur);

      if (f % 4 === 0 || f === totalFrames - 1) {
        const pct = Math.min(94, Math.round(((f + 1) / totalFrames) * 94));
        pctEl.textContent = pct + '%';
        barEl.style.width = pct + '%';
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    if (evenCanvas) {
      evenCanvas.width = 0;
      evenCanvas.height = 0;
    }

    // Xả toàn bộ Canvas đệm trước khi nén âm thanh & đóng gói moov để tránh đỉnh RAM
    clearProcessedCacheSafe();
    clearBgCacheSafe();
    if (L.releaseTransitionCanvases) L.releaseTransitionCanvases();

    if (L.state.cancelExportFlag) {
      if (typeof output.cancel === 'function') {
        try { await output.cancel(); } catch (_) {}
      }
      L.showToast('Đã hủy xuất video');
      return;
    }

    if (audioSource && mixedAudio) {
      statusEl.textContent = 'Đang nén và ghép âm thanh vào MP4...';
      pctEl.textContent = '96%';
      barEl.style.width = '96%';
      await audioSource.add(mixedAudio);
    }

    statusEl.textContent = 'Đang đóng gói hộp moov (fastStart)...';
    pctEl.textContent = '99%';
    barEl.style.width = '99%';
    await output.finalize();

    pctEl.textContent = '100%';
    barEl.style.width = '100%';

    const mp4Blob = new Blob([output.target.buffer], { type: 'video/mp4' });
    const url = URL.createObjectURL(mp4Blob);
    const outName = `${base}${fileSuffix}_${L.state.exportRes}p.mp4`;
    L.triggerDownload(url, outName);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    L.showToast(`Xuất xong ${outName}`);
  }

  L.exportVideoFile = async () => {
    const base = L.sanitizeFilename(document.getElementById('inpExportName').value || L.state.exportFilename);
    L.state.exportFilename = base;
    const rScale = L.state.exportRes === 1080 ? 1.5 : 1;
    const isSingle = L.state.exportScope === 'current';
    const curIdx = L.state.activeSceneIdx || 0;
    let startOffset = 0;
    let totalDur = L.getTotalDuration();
    let fileSuffix = '';
    if (isSingle) {
      if (L.getSceneStartTime) {
        startOffset = L.getSceneStartTime(curIdx);
      } else {
        for (let i = 0; i < curIdx; i++) startOffset += Math.max(1, Number(L.state.scenes[i]?.duration) || 5);
      }
      const curSc = L.getActiveScene();
      totalDur = Math.max(0.5, Number(curSc?.duration) || 5);
      fileSuffix = `_canh${curIdx + 1}`;
    }
    const preferFmt = L.state.exportFormat || 'webm';
    const canUseMediabunny = !!(
      preferFmt === 'mp4' &&
      window.Mediabunny &&
      typeof window.VideoEncoder !== 'undefined' &&
      window.isSecureContext
    );

    if (!canUseMediabunny && typeof MediaRecorder === 'undefined') {
      L.showToast('Trình duyệt không hỗ trợ xuất video');
      return;
    }

    document.getElementById('exportActionsBox').classList.add('hidden');
    document.getElementById('exportProgressBox').classList.remove('hidden');
    const statusEl = document.getElementById('exportStatusText');
    const pctEl = document.getElementById('exportPctText');
    const barEl = document.getElementById('exportProgressBar');
    statusEl.textContent = 'Đang nạp ảnh & font chữ...';
    pctEl.textContent = '0%';
    barEl.style.width = '0%';

    L.stopPlayback();
    L.state.isExporting = true;
    L.state.cancelExportFlag = false;
    const savedTime = L.state.currentTime;
    const savedScrub = L.state.scrubPreview;
    const savedSingle = L.state.playSingleScene;
    L.state.playSingleScene = isSingle;
    let exportStream = null;
    let videoStream = null;

    try {
      await L.preloadFonts();
      await L.preloadAllImages();

      if (canUseMediabunny) {
        await exportMp4WithMediabunny(base, rScale, startOffset, totalDur, fileSuffix, statusEl, pctEl, barEl);
        return;
      }

      const audioExport = L.prepareExportAudio ? await L.prepareExportAudio() : null;
      const hasAudio = !!(audioExport && audioExport.stream && audioExport.stream.getAudioTracks().length > 0);

      const webmList = hasAudio
        ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
        : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
      // Chỉ chấp nhận MP4 chuẩn H.264 + AAC (tránh fallback 'video/mp4' trần bị nhét Opus gây lỗi)
      const mp4List = hasAudio
        ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.4D4028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2']
        : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1.4D4028', 'video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1'];

      const candidates = preferFmt === 'mp4' ? [...mp4List, ...webmList] : [...webmList, ...mp4List];
      const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      if (preferFmt === 'mp4' && ext !== 'mp4') {
        L.showToast('Trình duyệt không hỗ trợ ghi MP4 H.264+AAC trực tiếp, tự chuyển sang WebM chuẩn.');
      }

      // Khóa sẵn kích thước Canvas chẵn (chia hết cho 2) & vẽ khung đầu trước khi mở luồng ghi
      L.state.currentTime = startOffset;
      L.renderFrame(rScale);
      if (L.stageCanvas.width % 2 !== 0) L.stageCanvas.width -= 1;
      if (L.stageCanvas.height % 2 !== 0) L.stageCanvas.height -= 1;
      await new Promise((r) => requestAnimationFrame(r));
      await new Promise((r) => requestAnimationFrame(r));

      // MP4 dùng captureStream(30) để timestamp chuẩn; WebM giữ captureStream(0) + requestFrame()
      let useManualFrame = false;
      let vTrack = null;
      if (ext === 'webm') {
        videoStream = L.stageCanvas.captureStream(0);
        vTrack = videoStream.getVideoTracks()[0];
        useManualFrame = !!(vTrack && typeof vTrack.requestFrame === 'function');
        if (!useManualFrame) {
          videoStream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
          videoStream = L.stageCanvas.captureStream(30);
          vTrack = videoStream.getVideoTracks()[0];
        }
      } else {
        videoStream = L.stageCanvas.captureStream(30);
        vTrack = videoStream.getVideoTracks()[0];
      }

      exportStream = hasAudio
        ? new MediaStream([...videoStream.getVideoTracks(), ...audioExport.stream.getAudioTracks()])
        : videoStream;

      const recOpts = {
        videoBitsPerSecond: L.state.exportRes === 1080 ? 10000000 : 6000000,
        ...(hasAudio ? { audioBitsPerSecond: 128000 } : {}),
        ...(mimeType ? { mimeType } : {})
      };
      const recorder = new MediaRecorder(exportStream, recOpts);
      const chunks = [];
      let recErr = null;
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
      recorder.onerror = (e) => { recErr = e.error || new Error('MediaRecorder error'); };

      const stopPromise = new Promise((resolve) => { recorder.onstop = resolve; });
      // MP4 không truyền timeslice để đóng gói 1 hộp moov chuẩn duy nhất
      if (ext === 'mp4') recorder.start();
      else recorder.start(500);
      if (hasAudio && L.startAudioPlayback) {
        L.startAudioPlayback(startOffset, startOffset + totalDur, audioExport.dest);
      }
      statusEl.textContent = `Đang ghi ${isSingle ? `Cảnh #${curIdx + 1} ` : ''}${L.state.exportRes}p${hasAudio ? ' (có âm thanh)' : ''} (${ext.toUpperCase()})... Giữ tab mở!`;

      // Vòng lặp giữ nhịp chuẩn 30 FPS theo đồng hồ thực
      const t0 = performance.now();
      let lastFrameTs = -100;
      const frameInterval = 1000 / 30;
      while (!L.state.cancelExportFlag) {
        const now = performance.now();
        const elapsed = (now - t0) / 1000;
        if (elapsed >= totalDur) break;

        if (now - lastFrameTs >= frameInterval - 2) {
          lastFrameTs = now;
          L.state.currentTime = startOffset + elapsed;
          L.renderFrame(rScale);
          if (useManualFrame && vTrack) {
            try { vTrack.requestFrame(); } catch (_) {}
          }
          const pct = Math.min(99, Math.round((elapsed / totalDur) * 100));
          pctEl.textContent = pct + '%';
          barEl.style.width = pct + '%';
        }
        await new Promise((r) => requestAnimationFrame(r));
      }

      if (!L.state.cancelExportFlag) {
        L.state.currentTime = startOffset + Math.max(0, totalDur - 0.001);
        L.renderFrame(rScale);
        if (useManualFrame && vTrack) {
          try { vTrack.requestFrame(); } catch (_) {}
        }
        pctEl.textContent = '100%';
        barEl.style.width = '100%';
      }

      // Chờ 1 nhịp khung hình để gói video cuối kịp vào bộ đệm trước khi dừng
      await new Promise((r) => setTimeout(r, 80));
      if (L.stopAudioPlayback) L.stopAudioPlayback();
      if (recorder.state !== 'inactive') recorder.stop();
      await stopPromise;
      if (recErr) throw recErr;

      if (!L.state.cancelExportFlag && chunks.length > 0) {
        let finalBlob = new Blob(chunks, { type: mimeType || 'video/webm' });
        if (ext === 'webm') {
          statusEl.textContent = 'Đang tối ưu chỉ mục tua (SeekHead & Cues) cho VLC...';
          finalBlob = await makeWebmSeekable(finalBlob, Math.round(totalDur * 1000));
        }
        const url = URL.createObjectURL(finalBlob);
        const outName = `${base}${fileSuffix}_${L.state.exportRes}p.${ext}`;
        L.triggerDownload(url, outName);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        L.showToast(`Xuất xong ${outName}`);
      } else if (L.state.cancelExportFlag) {
        L.showToast('Đã hủy xuất video');
      }
    } catch (err) {
      console.error(err);
      L.showToast('Lỗi khi xuất video: ' + (err.message || 'Không xác định'));
    } finally {
      if (L.stopAudioPlayback) L.stopAudioPlayback();
      if (exportStream) {
        exportStream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
      }
      if (videoStream && videoStream !== exportStream) {
        videoStream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} });
      }
      L.state.isExporting = false;
      L.state.cancelExportFlag = false;
      L.state.playSingleScene = savedSingle;
      L.state.currentTime = savedTime;
      L.state.scrubPreview = savedScrub;
      clearProcessedCacheSafe();
      L.renderFrame(1);
      L.syncTimelineUI(true);
      exportModal.classList.add('hidden');
    }
  };

  L.initExporter = () => {
    exportModal = document.getElementById('exportModal');
    if (!exportModal) return;
    document.getElementById('btnOpenExport').onclick = L.openExportModal;
    document.getElementById('btnCloseExport').onclick = () => { if (!L.state.isExporting) exportModal.classList.add('hidden'); };
    document.getElementById('btnRes720').onclick = () => { L.state.exportRes = 720; L.syncExportUI(); };
    document.getElementById('btnRes1080').onclick = () => { L.state.exportRes = 1080; L.syncExportUI(); };
    if (document.getElementById('btnFmtWebm')) {
      document.getElementById('btnFmtWebm').onclick = () => { L.state.exportFormat = 'webm'; L.syncExportUI(); };
    }
    if (document.getElementById('btnFmtMp4')) {
      document.getElementById('btnFmtMp4').onclick = () => { L.state.exportFormat = 'mp4'; L.syncExportUI(); };
    }
    document.getElementById('btnDoExportVideo').onclick = L.exportVideoFile;
    document.getElementById('btnDoExportPng').onclick = L.exportCurrentPng;
    if (document.getElementById('btnDoExportImgPack')) {
      document.getElementById('btnDoExportImgPack').onclick = () => { L.exportImagePack(false); exportModal.classList.add('hidden'); };
    }
    document.getElementById('btnDoExportJson').onclick = () => { L.saveProjectFile(); exportModal.classList.add('hidden'); };
    document.getElementById('btnCancelExport').onclick = () => { L.state.cancelExportFlag = true; };
  };
})();
