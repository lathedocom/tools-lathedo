(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  // Bảng tra CRC-32 chuẩn cho định dạng ZIP
  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function mimeToExt(mime, fallback = 'bin') {
    const m = String(mime || '').toLowerCase();
    if (m.includes('png')) return 'png';
    if (m.includes('jpeg') || m.includes('jpg')) return 'jpg';
    if (m.includes('webp')) return 'webp';
    if (m.includes('gif')) return 'gif';
    if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
    if (m.includes('wav')) return 'wav';
    if (m.includes('ogg')) return 'ogg';
    if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return 'm4a';
    if (m.includes('webm')) return 'webm';
    return fallback;
  }

  function extToMime(name, fallback = 'application/octet-stream') {
    const ext = String(name || '').split('.').pop().toLowerCase();
    const map = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      webp: 'image/webp',
      gif: 'image/gif',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
      m4a: 'audio/mp4',
      aac: 'audio/aac',
      webm: 'audio/webm',
      json: 'application/json'
    };
    return map[ext] || fallback;
  }

  // Tạo gói ZIP (Store mode, hỗ trợ tên file UTF-8)
  L.createZipBlob = (entries) => {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = enc.encode(entry.name);
      const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
      const crc = crc32(data);
      const size = data.length;

      // Local File Header (30 bytes + filename)
      const lh = new ArrayBuffer(30 + nameBytes.length);
      const lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8
      lv.setUint16(8, 0, true);      // Store
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      new Uint8Array(lh, 30).set(nameBytes);

      localParts.push(new Uint8Array(lh), data);

      // Central Directory Header (46 bytes + filename)
      const ch = new ArrayBuffer(46 + nameBytes.length);
      const cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); // UTF-8
      cv.setUint16(10, 0, true);     // Store
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      new Uint8Array(ch, 46).set(nameBytes);

      centralParts.push(new Uint8Array(ch));
      offset += 30 + nameBytes.length + size;
    }

    const cdOffset = offset;
    let cdSize = 0;
    for (const part of centralParts) cdSize += part.length;

    // End of Central Directory (22 bytes)
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, cdOffset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
      type: 'application/zip'
    });
  };

  // Giải nén gói ZIP (hỗ trợ cả Store và Deflate)
  L.parseZipBuffer = async (arrayBuffer) => {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    const dec = new TextDecoder('utf-8');

    // Tìm chữ ký EOCD (0x06054b50) từ cuối tệp trở lên
    const minPos = Math.max(0, bytes.length - 65557);
    let eocdPos = -1;
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos < 0) throw new Error('Tệp ZIP không hợp lệ');

    const totalEntries = view.getUint16(eocdPos + 10, true);
    const cdOffset = view.getUint32(eocdPos + 16, true);
    const files = new Map();

    let pos = cdOffset;
    for (let i = 0; i < totalEntries; i++) {
      if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOffset = view.getUint32(pos + 42, true);

      const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;

      if (name.endsWith('/')) continue;
      if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) continue;

      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const rawData = bytes.subarray(dataStart, dataStart + compSize);

      if (method === 0) {
        files.set(name, rawData);
      } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const decompressed = await new Response(new Blob([rawData]).stream().pipeThrough(ds)).arrayBuffer();
        files.set(name, new Uint8Array(decompressed));
      } else {
        throw new Error(`Không hỗ trợ phương thức nén ZIP (${method})`);
      }
    }
    return files;
  };

  function dataUrlToUint8(dataUrl) {
    const parts = dataUrl.split(',');
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
    const bstr = atob(parts[1]);
    const u8 = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
    return { u8, mime };
  }

  // Đóng gói toàn bộ dự án thành tệp .zip (project.json + images/ + audio/)
  L.saveProjectZipFile = async () => {
    try {
      L.showToast('Đang đóng gói dự án (.zip)...');
      if (L.restoreImageAssets) await L.restoreImageAssets();
      if (L.restoreAudioAssets) await L.restoreAudioAssets();

      const snap = JSON.parse(L.exportProjectSnapshot());
      const entries = [];
      const mediaManifest = { images: {}, audio: {} };
      const addedImgIds = new Set();
      const addedAudIds = new Set();

      // 1. Gom toàn bộ ảnh nền và ảnh lớp vào thư mục images/
      for (const sc of (snap.scenes || [])) {
        if (sc.bgAssetId && !addedImgIds.has(sc.bgAssetId)) {
          const blob = L.imageAssetBlobs && L.imageAssetBlobs.get(sc.bgAssetId);
          if (blob) {
            const ext = mimeToExt(blob.type, 'png');
            const path = `images/${sc.bgAssetId}.${ext}`;
            entries.push({ name: path, data: new Uint8Array(await blob.arrayBuffer()) });
            mediaManifest.images[sc.bgAssetId] = { path, mime: blob.type || extToMime(path) };
            addedImgIds.add(sc.bgAssetId);
          }
        } else if (sc.bgImage && sc.bgImage.startsWith('data:')) {
          const aid = L.uid('ast');
          const { u8, mime } = dataUrlToUint8(sc.bgImage);
          const path = `images/${aid}.${mimeToExt(mime, 'png')}`;
          entries.push({ name: path, data: u8 });
          mediaManifest.images[aid] = { path, mime };
          sc.bgAssetId = aid;
          sc.bgImage = null;
        }

        for (const im of (sc.images || [])) {
          if (im.assetId && !addedImgIds.has(im.assetId)) {
            const blob = L.imageAssetBlobs && L.imageAssetBlobs.get(im.assetId);
            if (blob) {
              const ext = mimeToExt(blob.type, 'png');
              const path = `images/${im.assetId}.${ext}`;
              entries.push({ name: path, data: new Uint8Array(await blob.arrayBuffer()) });
              mediaManifest.images[im.assetId] = { path, mime: blob.type || extToMime(path) };
              addedImgIds.add(im.assetId);
            }
          } else if (im.src && im.src.startsWith('data:')) {
            const aid = L.uid('ast');
            const { u8, mime } = dataUrlToUint8(im.src);
            const path = `images/${aid}.${mimeToExt(mime, 'png')}`;
            entries.push({ name: path, data: u8 });
            mediaManifest.images[aid] = { path, mime };
            im.assetId = aid;
            im.src = null;
          }
        }

        for (const c of (sc.comparisons || [])) {
          for (const key of ['assetA', 'assetB']) {
            const aid = c && c[key];
            if (aid && !addedImgIds.has(aid)) {
              const blob = L.imageAssetBlobs && L.imageAssetBlobs.get(aid);
              if (blob) {
                const ext = mimeToExt(blob.type, 'png');
                const path = `images/${aid}.${ext}`;
                entries.push({ name: path, data: new Uint8Array(await blob.arrayBuffer()) });
                mediaManifest.images[aid] = { path, mime: blob.type || extToMime(path) };
                addedImgIds.add(aid);
              }
            }
          }
        }
      }

      // 2. Gom toàn bộ tệp âm thanh 3 hàng vào thư mục audio/
      for (const tr of (snap.audioTracks || [])) {
        if (!tr.assetId || addedAudIds.has(tr.assetId)) continue;
        const blob = L.getAudioAssetBlob ? await L.getAudioAssetBlob(tr.assetId) : null;
        if (blob) {
          const ext = mimeToExt(blob.type, 'mp3');
          const path = `audio/${tr.assetId}.${ext}`;
          entries.push({ name: path, data: new Uint8Array(await blob.arrayBuffer()) });
          mediaManifest.audio[tr.assetId] = { path, mime: blob.type || extToMime(path) };
          addedAudIds.add(tr.assetId);
        }
      }

      // 3. Đóng gói Brand Kit (nếu có)
      if (L.exportBrandKitForZip) {
        const bk = await L.exportBrandKitForZip();
        snap.brandKit = bk.meta;
        if (bk.logoBytes && bk.logoBytes.length > 0) {
          entries.push({ name: 'brand/logo.png', data: bk.logoBytes });
        }
      }

      // 4. Ghi project.json ở gốc gói ZIP
      snap.packageVersion = 1;
      snap.mediaManifest = mediaManifest;
      const jsonBytes = new TextEncoder().encode(JSON.stringify(snap, null, 2));
      entries.unshift({ name: 'project.json', data: jsonBytes });

      const zipBlob = L.createZipBlob(entries);
      const baseName = (L.state.exportFilename || 'lathedo_slide').replace(/[^\w\-À-ỹ ]+/g, '_').trim() || 'lathedo_slide';
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${baseName}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);

      L.showToast(`Đã xuất gói dự án ${baseName}.zip (${addedImgIds.size} ảnh, ${addedAudIds.size} âm thanh)`);
    } catch (err) {
      console.error(err);
      L.showToast('Lỗi khi đóng gói dự án .zip');
    }
  };

  // Mở gói dự án .zip và khôi phục trọn vẹn ảnh + nhạc sang IndexedDB
  L.openProjectZipFile = async (file) => {
    try {
      L.showToast('Đang giải nén dự án .zip...');
      const ab = await file.arrayBuffer();
      const files = await L.parseZipBuffer(ab);

      const projBytes = files.get('project.json');
      if (!projBytes) {
        L.showToast('Tệp .zip không chứa project.json của Lathedo Slide');
        return;
      }

      const data = JSON.parse(new TextDecoder('utf-8').decode(projBytes));
      const manifest = data.mediaManifest || { images: {}, audio: {} };
      // Dọn cache ảnh cũ để tránh giữ lại ảnh trùng assetId của phiên trước
      if (L.rawImageCache) {
        for (const img of L.rawImageCache.values()) {
          if (img) img.src = '';
        }
        L.rawImageCache.clear();
      }
      if (L.clearAllProcessedImgCache) L.clearAllProcessedImgCache();
      if (L.imageAssetUrls) {
        for (const url of L.imageAssetUrls.values()) {
          try { URL.revokeObjectURL(url); } catch (_) {}
        }
        L.imageAssetUrls.clear();
      }
      if (L.imageAssetBlobs) L.imageAssetBlobs.clear();

      // Khôi phục ảnh từ images/
      let imgCount = 0;
      for (const [assetId, info] of Object.entries(manifest.images || {})) {
        const u8 = files.get(info.path);
        if (!u8 || !L.storeImageBlobAsAsset) continue;
        const blob = new Blob([u8], { type: info.mime || extToMime(info.path, 'image/png') });
        await L.storeImageBlobAsAsset(blob, assetId);
        imgCount++;
      }

      // Khôi phục âm thanh từ audio/
      let audCount = 0;
      for (const [assetId, info] of Object.entries(manifest.audio || {})) {
        const u8 = files.get(info.path);
        if (!u8 || !L.storeAudioBlobAsAsset) continue;
        const blob = new Blob([u8], { type: info.mime || extToMime(info.path, 'audio/mpeg') });
        await L.storeAudioBlobAsAsset(blob, assetId);
        audCount++;
      }

      delete data.mediaManifest;
      await L.applyProjectSnapshot(data, false);
      if (data.brandKit && L.importBrandKitFromZip) {
        const logoBytes = files.get('brand/logo.png') || null;
        L.importBrandKitFromZip(data.brandKit, logoBytes);
      }
      if (L.restoreAudioAssets) await L.restoreAudioAssets();
      L.commitHistory();
      if (L.renderAudioDock) L.renderAudioDock();
      if (L.renderMiniTimeline) L.renderMiniTimeline();
      L.requestRender();
      L.showToast(`Đã mở gói dự án (${imgCount} ảnh, ${audCount} âm thanh)`);
    } catch (err) {
      console.error(err);
      L.showToast('Không thể đọc tệp dự án .zip');
    }
  };

  // Nối gói ZIP vào nút Lưu / Mở hiện tại (vẫn mở được .json cũ)
  L.initZipPackaging = () => {
    const legacySave = L.saveProjectFile;
    const legacyOpen = L.openProjectFile;

    L.saveProjectJsonFile = legacySave;
    L.saveProjectFile = L.saveProjectZipFile;

    L.openProjectFile = async (file) => {
      if (!file) return;
      const isZipName = /\.zip$/i.test(file.name);
      let isZipHeader = false;
      try {
        const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
        isZipHeader = head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
      } catch (_) {}

      if (isZipName || isZipHeader) {
        await L.openProjectZipFile(file);
      } else if (typeof legacyOpen === 'function') {
        legacyOpen(file);
      }
    };

    // Gắn lại nút Xuất Dự án trong Export Modal sang định dạng .zip
    const btnExpProj = document.getElementById('btnDoExportJson');
    if (btnExpProj) btnExpProj.onclick = L.saveProjectZipFile;
  };
})();