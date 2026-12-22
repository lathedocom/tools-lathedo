(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  // =========================================================================
  // 1. BỘ ĐÓNG GÓI WEBM EBML THUẦN JS (HỖ TRỢ VP8 VIDEO + OPUS AUDIO + CUES)
  // =========================================================================
  function concatU8(arrays) {
    let total = 0;
    for (const a of arrays) total += a.length;
    const out = new Uint8Array(total);
    let off = 0;
    for (const a of arrays) {
      out.set(a, off);
      off += a.length;
    }
    return out;
  }

  function encodeId(id) {
    const bytes = [];
    let v = id;
    while (v > 0) {
      bytes.unshift(v & 0xff);
      v = Math.floor(v / 256);
    }
    return new Uint8Array(bytes);
  }

  function encodeVint(size) {
    if (size < 0x7f) return new Uint8Array([0x80 | size]);
    if (size < 0x3fff) return new Uint8Array([0x40 | (size >> 8), size & 0xff]);
    if (size < 0x1fffff) return new Uint8Array([0x20 | (size >> 16), (size >> 8) & 0xff, size & 0xff]);
    if (size < 0x0fffffff) {
      return new Uint8Array([0x10 | (size >>> 24), (size >>> 16) & 0xff, (size >>> 8) & 0xff, size & 0xff]);
    }
    const hi = Math.floor(size / 0x100000000);
    const lo = size >>> 0;
    return new Uint8Array([
      0x08 | (hi & 0x07),
      (lo >>> 24) & 0xff,
      (lo >>> 16) & 0xff,
      (lo >>> 8) & 0xff,
      lo & 0xff
    ]);
  }

  function ebmlEl(id, data) {
    const payload = data instanceof Uint8Array ? data : concatU8(data);
    return concatU8([encodeId(id), encodeVint(payload.length), payload]);
  }

  function ebmlUint(id, val) {
    if (val === 0) return ebmlEl(id, new Uint8Array([0]));
    const bytes = [];
    let v = Math.floor(val);
    while (v > 0) {
      bytes.unshift(v & 0xff);
      v = Math.floor(v / 256);
    }
    return ebmlEl(id, new Uint8Array(bytes));
  }

  function ebmlFloat64(id, val) {
    const buf = new ArrayBuffer(8);
    new DataView(buf).setFloat64(0, val, false);
    return ebmlEl(id, new Uint8Array(buf));
  }

  function ebmlStr(id, str) {
    return ebmlEl(id, new TextEncoder().encode(str));
  }

  function makeOpusHead(channels = 2, sampleRate = 48000) {
    const buf = new ArrayBuffer(19);
    const u8 = new Uint8Array(buf);
    const dv = new DataView(buf);
    u8.set(new TextEncoder().encode('OpusHead'), 0);
    dv.setUint8(8, 1);            // Version
    dv.setUint8(9, channels);     // Channels
    dv.setUint16(10, 312, true);  // Pre-skip
    dv.setUint32(12, sampleRate, true);
    dv.setInt16(16, 0, true);     // Gain
    dv.setUint8(18, 0);           // Channel mapping
    return u8;
  }

  function makeSimpleBlock(trackNum, relTimeMs, isKey, payload) {
    const header = new Uint8Array(4);
    header[0] = 0x80 | trackNum;
    const t = L.clamp(Math.round(relTimeMs), -32768, 32767);
    header[1] = (t >> 8) & 0xff;
    header[2] = t & 0xff;
    header[3] = isKey ? 0x80 : 0x00;
    return ebmlEl(0xa3, [header, payload]);
  }

  function muxWebM({ width, height, durationMs, hasAudio, videoChunks, audioChunks }) {
    const ebmlHeader = ebmlEl(0x1a45dfa3, [
      ebmlUint(0x4286, 1),
      ebmlUint(0x42f7, 1),
      ebmlUint(0x42f2, 4),
      ebmlUint(0x42f3, 8),
      ebmlStr(0x4282, 'webm'),
      ebmlUint(0x4287, 4),
      ebmlUint(0x4285, 2)
    ]);

    const infoEl = ebmlEl(0x1549a966, [
      ebmlUint(0x2ad7b1, 1000000), // 1ms per tick
      ebmlFloat64(0x4489, Math.max(1, durationMs)),
      ebmlStr(0x4d80, 'LathedoSlide'),
      ebmlStr(0x5741, 'LathedoSlide WebCodecs')
    ]);

    const videoTrack = ebmlEl(0xae, [
      ebmlUint(0xd7, 1),
      ebmlUint(0x73c5, 1),
      ebmlUint(0x83, 1),
      ebmlStr(0x86, 'V_VP8'),
      ebmlEl(0xe0, [
        ebmlUint(0xb0, width),
        ebmlUint(0xba, height)
      ])
    ]);

    const trackEntries = [videoTrack];
    if (hasAudio && audioChunks.length > 0) {
      const audioTrack = ebmlEl(0xae, [
        ebmlUint(0xd7, 2),
        ebmlUint(0x73c5, 2),
        ebmlUint(0x83, 2),
        ebmlStr(0x86, 'A_OPUS'),
        ebmlEl(0x63a2, makeOpusHead(2, 48000)),
        ebmlEl(0xe1, [
          ebmlFloat64(0xb5, 48000),
          ebmlUint(0x9f, 2)
        ])
      ]);
      trackEntries.push(audioTrack);
    }
    const tracksEl = ebmlEl(0x1654ae6b, trackEntries);

    // Gộp & sắp xếp toàn bộ gói video + audio theo thời gian tăng dần
    const allBlocks = [];
    for (const v of videoChunks) {
      allBlocks.push({ track: 1, timeMs: Math.round(v.timestamp / 1000), key: v.type === 'key', data: v.data });
    }
    if (hasAudio) {
      for (const a of audioChunks) {
        allBlocks.push({ track: 2, timeMs: Math.round(a.timestamp / 1000), key: true, data: a.data });
      }
    }
    allBlocks.sort((a, b) => (a.timeMs - b.timeMs) || (a.track - b.track));

    // Chia thành các Cluster theo mỗi khung Keyframe video (hoặc mỗi 2 giây)
    const clusters = [];
    let curClusterTime = 0;
    let curBlocks = [];

    const flushCluster = () => {
      if (!curBlocks.length) return;
      const body = [ebmlUint(0xe7, curClusterTime), ...curBlocks];
      clusters.push({ timeMs: curClusterTime, el: ebmlEl(0x1f43b675, body) });
      curBlocks = [];
    };

    for (const blk of allBlocks) {
      const startNew =
        curBlocks.length > 0 &&
        ((blk.track === 1 && blk.key && blk.timeMs > curClusterTime) ||
          blk.timeMs - curClusterTime >= 2000);
      if (startNew) {
        flushCluster();
        curClusterTime = blk.timeMs;
      } else if (curBlocks.length === 0) {
        curClusterTime = blk.timeMs;
      }
      curBlocks.push(makeSimpleBlock(blk.track, blk.timeMs - curClusterTime, blk.key, blk.data));
    }
    flushCluster();

    // Tính vị trí byte từng Cluster trong Segment để ghi bảng chỉ mục tua Cues
    let segBodyOffset = infoEl.length + tracksEl.length;
    const cuePoints = [];
    for (const cl of clusters) {
      cuePoints.push(
        ebmlEl(0xbb, [
          ebmlUint(0xb3, cl.timeMs),
          ebmlEl(0xb7, [
            ebmlUint(0xf7, 1),
            ebmlUint(0xf1, segBodyOffset)
          ])
        ])
      );
      segBodyOffset += cl.el.length;
    }
    const cuesEl = ebmlEl(0x1c53bb6b, cuePoints);

    const segmentEl = ebmlEl(0x18538067, [
      infoEl,
      tracksEl,
      ...clusters.map((c) => c.el),
      cuesEl
    ]);

    return new Blob([ebmlHeader, segmentEl], { type: 'video/webm' });
  }

  // =========================================================================
  // 2. BỘ XUẤT VIDEO OFFLINE THEO KHUNG HÌNH (WEBCODECS)
  // =========================================================================
  L.isWebCodecsSupported = () =>
    typeof window.VideoEncoder === 'function' && typeof window.VideoFrame === 'function';

  L.exportVideoOfflineWebCodecs = async () => {
    if (!L.isWebCodecsSupported()) {
      L.showToast('WebCodecs chỉ chạy trên Chrome/Edge qua HTTPS hoặc localhost (không chạy qua file:///). Hãy dùng nút Xuất Video tiêu chuẩn.');
      return;
    }
    if (L.state.isExporting) return;

    if (L.stopPlayback) L.stopPlayback();
    L.state.isExporting = true;
    L.state.cancelExportFlag = false;

    const actionsBox = document.getElementById('exportActionsBox');
    const progBox = document.getElementById('exportProgressBox');
    const progBar = document.getElementById('exportProgressBar');
    const pctTxt = document.getElementById('exportPctText');
    const statTxt = document.getElementById('exportStatusText');

    const setProgress = (pct, msg) => {
      const p = L.clamp(Math.round(pct), 0, 100);
      if (progBar) progBar.style.width = p + '%';
      if (pctTxt) pctTxt.textContent = p + '%';
      if (statTxt && msg) statTxt.textContent = msg;
    };

    if (actionsBox) actionsBox.classList.add('hidden');
    if (progBox) progBox.classList.remove('hidden');

    const prevTime = L.state.currentTime;
    const prevScrub = L.state.scrubPreview;
    const prevSceneIdx = L.state.activeSceneIdx;

    let videoEncoder = null;
    let audioEncoder = null;

    try {
      setProgress(2, 'Đang nạp ảnh & âm thanh...');
      if (L.restoreImageAssets) await L.restoreImageAssets();
      if (L.restoreAudioAssets) await L.restoreAudioAssets();
      if (L.preloadAllImages) await L.preloadAllImages();

      const fps = 30;
      const totalDur = Math.max(1, L.getTotalDuration());
      const totalFrames = Math.ceil(totalDur * fps);
      const is1080 = (L.state.exportRes || 1080) === 1080;
      const renderScale = is1080 ? 1.5 : 1;
      const outW = Math.round((L.state.width * renderScale) / 2) * 2;
      const outH = Math.round((L.state.height * renderScale) / 2) * 2;

      const videoChunks = [];
      const audioChunks = [];
      let encodeErr = null;

      videoEncoder = new VideoEncoder({
        output: (chunk) => {
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          videoChunks.push({ timestamp: chunk.timestamp, type: chunk.type, data });
        },
        error: (err) => { encodeErr = err; }
      });

      videoEncoder.configure({
        codec: 'vp8',
        width: outW,
        height: outH,
        bitrate: is1080 ? 8_000_000 : 4_500_000,
        framerate: fps
      });

      // Render từng khung hình chính xác (không phụ thuộc tốc độ thực tế hay tab nền)
      L.state.scrubPreview = true;
      for (let i = 0; i < totalFrames; i++) {
        if (L.state.cancelExportFlag) throw new Error('CANCELLED');
        if (encodeErr) throw encodeErr;

        L.state.currentTime = Math.min(totalDur, i / fps);
        L.renderFrame(renderScale);

        const tsUs = Math.round((i * 1_000_000) / fps);
        const durUs = Math.round(1_000_000 / fps);
        const vf = new VideoFrame(L.stageCanvas, { timestamp: tsUs, duration: durUs });
        videoEncoder.encode(vf, { keyFrame: i % (fps * 2) === 0 });
        vf.close();

        // Chống đầy hàng đợi RAM trên máy cấu hình thấp
        while (videoEncoder.encodeQueueSize > 8) {
          await new Promise((r) => setTimeout(r, 8));
        }

        if (i % 5 === 0 || i === totalFrames - 1) {
          const pct = 5 + (i / Math.max(1, totalFrames - 1)) * 75;
          setProgress(pct, `Đang render khung hình ${i + 1}/${totalFrames}...`);
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      setProgress(82, 'Đang hoàn tất mã hóa hình ảnh...');
      await videoEncoder.flush();
      videoEncoder.close();
      videoEncoder = null;

      // Trộn & mã hóa âm thanh Offline bằng OfflineAudioContext + Opus (nếu có)
      let hasAudio = false;
      if (L.hasActiveAudio && L.hasActiveAudio() && L.renderMixedAudioOffline && typeof window.AudioEncoder === 'function' && typeof window.AudioData === 'function') {
        try {
          setProgress(86, 'Đang trộn âm thanh & Auto-Ducking...');
          const audioBuf = await L.renderMixedAudioOffline(totalDur, 48000);
          if (audioBuf) {
            audioEncoder = new AudioEncoder({
              output: (chunk) => {
                const data = new Uint8Array(chunk.byteLength);
                chunk.copyTo(data);
                audioChunks.push({ timestamp: chunk.timestamp, data });
              },
              error: () => {}
            });
            audioEncoder.configure({
              codec: 'opus',
              sampleRate: 48000,
              numberOfChannels: 2,
              bitrate: 128_000
            });

            const ch0 = audioBuf.getChannelData(0);
            const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : ch0;
            const frameChunk = 960; // 20ms @ 48kHz
            const totalSamples = audioBuf.length;

            for (let off = 0; off < totalSamples; off += frameChunk) {
              if (L.state.cancelExportFlag) throw new Error('CANCELLED');
              const count = Math.min(frameChunk, totalSamples - off);
              const planar = new Float32Array(count * 2);
              planar.set(ch0.subarray(off, off + count), 0);
              planar.set(ch1.subarray(off, off + count), count);

              const ad = new AudioData({
                format: 'f32-planar',
                sampleRate: 48000,
                numberOfFrames: count,
                numberOfChannels: 2,
                timestamp: Math.round((off * 1_000_000) / 48000),
                data: planar
              });
              audioEncoder.encode(ad);
              ad.close();
            }
            await audioEncoder.flush();
            audioEncoder.close();
            audioEncoder = null;
            hasAudio = audioChunks.length > 0;
          }
        } catch (audErr) {
          console.warn('Offline audio encode skipped:', audErr);
        }
      }

      setProgress(95, 'Đang đóng gói tệp WebM chuẩn tua...');
      const blob = muxWebM({
        width: outW,
        height: outH,
        durationMs: totalDur * 1000,
        hasAudio,
        videoChunks,
        audioChunks
      });

      const baseName = (L.state.exportFilename || 'lathedo_slide').replace(/[^\w\-À-ỹ ]+/g, '_').trim() || 'lathedo_slide';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${baseName}_offline.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      setProgress(100, 'Hoàn tất!');
      L.showToast(`Đã xuất xong ${baseName}_offline.webm (${totalFrames} khung hình)`);
    } catch (err) {
      if (err && err.message === 'CANCELLED') {
        L.showToast('Đã hủy xuất video Offline');
      } else {
        console.error(err);
        L.showToast('Lỗi WebCodecs Offline Render — hãy thử lại hoặc dùng nút Xuất Video tiêu chuẩn');
      }
    } finally {
      if (videoEncoder) { try { videoEncoder.close(); } catch (_) {} }
      if (audioEncoder) { try { audioEncoder.close(); } catch (_) {} }
      L.state.isExporting = false;
      L.state.cancelExportFlag = false;
      L.state.currentTime = prevTime;
      L.state.scrubPreview = prevScrub;
      L.state.activeSceneIdx = prevSceneIdx;
      if (L.releaseTransitionCanvases) L.releaseTransitionCanvases();
      if (actionsBox) actionsBox.classList.remove('hidden');
      if (progBox) progBox.classList.add('hidden');
      L.requestRender();
    }
  };

  L.initWebCodecsExport = () => {
    const btn = document.getElementById('btnDoExportOffline');
    if (btn) btn.onclick = L.exportVideoOfflineWebCodecs;
  };
})();