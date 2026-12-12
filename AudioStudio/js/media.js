'use strict';

/* ----------------------------------------------------------------------
   3. FILE IMPORT & SMART BGM FIT
   ---------------------------------------------------------------------- */
function buildBgmClipsForDuration(buf, bufferId, baseName, targetTimelineDur, spd = 1, baseTrimStart = 0) {
  const clips = [];
  const speed = spd || 1;
  const startOff = (buf.duration > 0.15) ? Math.max(0, Math.min(buf.duration - 0.1, Number(baseTrimStart) || 0)) : 0;
  const availDur = Math.max(0.05, buf.duration - startOff);
  const targetSrcDur = targetTimelineDur * speed;
  if (targetTimelineDur > 0.1) {
    if (availDur >= targetSrcDur) {
      clips.push({
        id: nextClipId++, bufferId, name: baseName, sourceBuffer: buf,
        trimStart: startOff, trimEnd: startOff + targetSrcDur, offset: 0, xfadeIn: 0, xfadeOut: 0
      });
    } else {
      // Keep 30ms crossfade in timeline seconds -> xfadeSrc in source seconds
      const xfadeSrc = Math.min(0.03 * speed, availDur * 0.25);
      const epsSrc = 0.005 * speed;
      let posSrc = 0, loopIdx = 1;
      while (posSrc < targetSrcDur - epsSrc) {
        let actualXf = loopIdx > 1 ? xfadeSrc : 0;
        let offsetSrc = loopIdx === 1 ? 0 : Math.max(0, posSrc - actualXf);
        let seg = Math.min(availDur, targetSrcDur - offsetSrc);

        // If the final tail is shorter than the planned crossfade, shrink both ramps equally
        if (loopIdx > 1 && seg < actualXf * 2) {
          actualXf = Math.max(0, Math.min(actualXf, (targetSrcDur - posSrc) * 0.5));
          offsetSrc = Math.max(0, posSrc - actualXf);
          seg = Math.min(availDur, targetSrcDur - offsetSrc);
          clips[clips.length - 1].xfadeOut = actualXf;
        }
        if (seg <= epsSrc) break;

        const endSrc = offsetSrc + seg;
        const hasNext = endSrc < targetSrcDur - epsSrc && seg > xfadeSrc + epsSrc;
        clips.push({
          id: nextClipId++, bufferId,
          name: loopIdx === 1 ? baseName : `${baseName} (Lặp ${loopIdx})`,
          sourceBuffer: buf, trimStart: startOff, trimEnd: startOff + seg,
          offset: offsetSrc / speed,
          xfadeIn: actualXf,
          xfadeOut: hasNext ? xfadeSrc : 0
        });
        if (endSrc <= posSrc + 0.0005) break;
        posSrc = endSrc;
        loopIdx++;
      }
    }
  } else {
    clips.push({
      id: nextClipId++, bufferId, name: baseName, sourceBuffer: buf,
      trimStart: startOff, trimEnd: buf.duration, offset: 0, xfadeIn: 0, xfadeOut: 0
    });
  }
  return clips;
}

async function syncBgmTrack(track) {
  if (busy) return;
  if (!track || !track.isBgm || !track.clips.length) {
    toast('Chỉ áp dụng cho track Nhạc nền (BGM).', 'warn');
    return;
  }
  const voiceDur = getTotalDuration(true);
  if (voiceDur <= 0.1) {
    toast('Chưa có track giọng nói nào để khớp độ dài.', 'warn');
    return;
  }
  const first = track.clips[0];
  const hasDiffBufs = track.clips.some(c => c.bufferId !== first.bufferId);
  const hasManualOffset = first.offset > 0.01;
  const hasManualSplits = track.clips.length > 1 && track.clips.some((c, i) =>
    (i > 0 && (Math.abs(c.trimStart - first.trimStart) > 0.01 || !(c.xfadeIn > 0)))
  );
  if (hasDiffBufs || hasManualOffset || hasManualSplits) {
    const ok = await showConfirmModal(
      'Khớp lại nhạc nền đã chỉnh sửa?',
      'Track nhạc nền này đã bị tách, dịch vị trí hoặc xử lý hiệu ứng trên một phần clip. Khớp lại sẽ dựng lại toàn bộ vòng lặp từ clip đầu tiên (giữ nguyên điểm cắt đầu nếu có). Bạn vẫn có thể Hoàn tác (Ctrl+Z).'
    );
    if (!ok || !tracks.includes(track) || !track.clips.length) return;
  }
  pushHistory();
  const curFirst = track.clips[0];
  const spd = track.speed || 1;
  const keptTrimStart = curFirst.trimStart || 0;
  track.clips = buildBgmClipsForDuration(curFirst.sourceBuffer, curFirst.bufferId, track.name, voiceDur, spd, keptTrimStart);
  activeClipId = track.clips[0].id;
  gcBufferAndPeakCache();
  renderAll();
  restartIfPlaying();
  toast(`Đã khớp lại nhạc nền theo độ dài giọng nói (${voiceDur.toFixed(2)}s @ ${spd.toFixed(2)}x)!`, 'success');
}

async function importFiles(fileList, isBgm = false) {
  if (busy) return;
  const files = Array.from(fileList || []);
  if (!files.length) return;

  // Allow selecting/dropping .lap project files via Audio/Video or Drop
  const projFile = files.find(f => /\.lap$/i.test(f.name));
  if (projFile) {
    if (files.length > 1) {
      toast(`Đang mở tệp dự án "${projFile.name}" (bỏ qua ${files.length - 1} tệp khác trong cùng lô).`, 'info');
    }
    await loadProject(projFile);
    return;
  }

  busy = true;
  ensureCtx();
  setLoading(true, 'Đang giải mã âm thanh...', 'Hỗ trợ Audio và tự động tách tiếng từ Video...', 10);
  await yieldUI();
  const wasEmpty = tracks.length === 0;
  let ok = 0;
  const failedNames = [];

  try {
    for (const f of files) {
    if (f.size > 250 * 1024 * 1024) {
      toast(`Cảnh báo: "${f.name}" lớn hơn 250MB, có thể tốn nhiều RAM trình duyệt.`, 'warn');
    }
    try {
      setProgress(20, `Đang đọc ${f.name}...`);
      const arr = await f.arrayBuffer();
      setProgress(45, `Đang giải mã ${f.name}...`);
      const buf = await audioCtx.decodeAudioData(arr);
      setProgress(65, `Đang tạo Peak Cache cho ${f.name}...`);
      const bufferId = await registerBufferAsync(buf, (p) => setProgress(65 + p * 0.35));

      const trackId = nextTrackId++;
      const voiceDur = isBgm ? getTotalDuration(true) : 0;
      const clips = isBgm
        ? buildBgmClipsForDuration(buf, bufferId, f.name, voiceDur, 1.0)
        : [{ id: nextClipId++, bufferId, name: f.name, sourceBuffer: buf, trimStart: 0, trimEnd: buf.duration, offset: 0, xfadeIn: 0, xfadeOut: 0, fadeIn: 0, fadeOut: 0 }];

      pushHistory();
      tracks.push({
        id: trackId,
        name: f.name,
        isBgm,
        volume: isBgm ? 0.35 : 1.0,
        bass: 0,
        speed: 1.0,
        voiceClarity: false,
        fadeIn: isBgm ? 1.5 : 0,
        fadeOut: isBgm ? 1.5 : 0,
        muted: false,
        solo: false,
        eq: createDefaultEq(),
        ducking: createDefaultDucking(),
        paramsCollapsed: window.innerWidth <= 820,
        clips
      });
      activeTrackId = trackId;
      activeClipId = clips[0].id;
      selection = { trackId, start: 0, end: 0 };
      ok++;
    } catch (err) {
      console.error(err);
      failedNames.push(f.name);
    }
  }
  } finally {
    busy = false;
    gcBufferAndPeakCache();
    setLoading(false);
  }
  if (failedNames.length > 0) {
    const listStr = failedNames.length <= 3
      ? failedNames.map(n => `"${n}"`).join(', ')
      : `${failedNames.slice(0, 3).map(n => `"${n}"`).join(', ')} và ${failedNames.length - 3} tệp khác`;
    toast(`Không thể giải mã ${failedNames.length} tệp (${listStr}). Lưu ý: Safari có thể không hỗ trợ .webm hoặc một số codec .mov.`, 'error');
  }
  if (ok > 0) {
    renderAll();
    if (wasEmpty) $('btnZoomFit').click();
    toast(isBgm ? 'Đã thêm nhạc nền tự khớp độ dài!' : `Đã thêm ${ok} track thành công!`, 'success');
  }
}
