(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let exportModal = null;

  L.syncExportUI = () => {
    const inp = document.getElementById('inpExportName');
    if (inp && document.activeElement !== inp) inp.value = L.state.exportFilename || 'lathedo_slide';
    const b720 = document.getElementById('btnRes720');
    const b1080 = document.getElementById('btnRes1080');
    if (!b720 || !b1080) return;
    const is1080 = L.state.exportRes === 1080;
    b720.className = !is1080
      ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
      : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
    b1080.className = is1080
      ? 'py-2 rounded-lg border border-amber-400 bg-amber-500/20 text-amber-300 text-xs font-bold'
      : 'py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300 text-xs font-bold';
  };

  L.openExportModal = () => {
    L.stopPlayback();
    L.syncExportUI();
    document.getElementById('exportActionsBox').classList.remove('hidden');
    document.getElementById('exportProgressBox').classList.add('hidden');
    exportModal.classList.remove('hidden');
  };

  L.saveProjectFile = () => {
    const base = L.sanitizeFilename(document.getElementById('inpExportName')?.value || L.state.exportFilename);
    L.state.exportFilename = base;
    const blob = new Blob([L.exportProjectSnapshot()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    L.triggerDownload(url, `${base}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    L.showToast(`Đã lưu tệp ${base}.json`);
  };

  L.openProjectFile = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        L.rawImageCache.clear();
        L.processedImgCache.clear();
        L.bgCacheMap.clear();
        L.applyProjectSnapshot(reader.result, false);
        L.commitHistory();
        L.showToast('Đã mở dự án thành công');
      } catch (_) {
        L.showToast('Tệp dự án không hợp lệ');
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
    L.renderFrame(rScale);
    const url = L.stageCanvas.toDataURL('image/png');
    L.state.isExporting = false;
    L.processedImgCache.clear();
    L.renderFrame(1);
    L.triggerDownload(url, `${base}_slide${L.state.activeSceneIdx + 1}.png`);
    exportModal.classList.add('hidden');
    L.showToast(`Đã xuất ảnh PNG (${L.state.exportRes}p)`);
  };

  L.exportVideoFile = async () => {
    if (typeof MediaRecorder === 'undefined') {
      L.showToast('Trình duyệt không hỗ trợ xuất video MediaRecorder');
      return;
    }
    const base = L.sanitizeFilename(document.getElementById('inpExportName').value || L.state.exportFilename);
    L.state.exportFilename = base;
    const rScale = L.state.exportRes === 1080 ? 1.5 : 1;
    const totalDur = L.getTotalDuration();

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
    let exportStream = null;

    try {
      await L.preloadFonts();
      await L.preloadAllImages();

      const audioExport = L.prepareExportAudio ? await L.prepareExportAudio() : null;
      const hasAudio = !!(audioExport && audioExport.stream && audioExport.stream.getAudioTracks().length > 0);

      // Ưu tiên H.264 High/Main Profile Level 4.0 (chuẩn 1080p) hoặc VP9 sắc nét; tránh Baseline 3.0 gây vỡ hạt
      const candidates = hasAudio
        ? [
            'video/mp4;codecs=avc1.640028,mp4a.40.2',
            'video/mp4;codecs=avc1.4D4028,mp4a.40.2',
            'video/webm;codecs=vp9,opus',
            'video/mp4;codecs=avc1,mp4a.40.2',
            'video/mp4',
            'video/webm;codecs=vp8,opus',
            'video/webm'
          ]
        : [
            'video/mp4;codecs=avc1.640028',
            'video/mp4;codecs=avc1.4D4028',
            'video/webm;codecs=vp9',
            'video/mp4;codecs=avc1',
            'video/mp4',
            'video/webm;codecs=vp8',
            'video/webm'
          ];
      const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

      // Khóa sẵn kích thước Canvas 1080p/720p & vẽ khung đầu trước khi mở luồng ghi
      L.state.currentTime = 0;
      L.renderFrame(rScale);
      await new Promise((r) => requestAnimationFrame(r));
      await new Promise((r) => requestAnimationFrame(r));

      const videoStream = L.stageCanvas.captureStream(30);
      exportStream = hasAudio
        ? new MediaStream([...videoStream.getVideoTracks(), ...audioExport.stream.getAudioTracks()])
        : videoStream;

      // Tăng Bitrate đủ cao (16 Mbps cho 1080p, 9 Mbps cho 720p) để không bị nhòe/vỡ hạt khi Ken Burns
      const recOpts = {
        videoBitsPerSecond: L.state.exportRes === 1080 ? 16000000 : 9000000,
        ...(hasAudio ? { audioBitsPerSecond: 192000 } : {}),
        ...(mimeType ? { mimeType } : {})
      };
      const recorder = new MediaRecorder(exportStream, recOpts);
      const chunks = [];
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

      const stopPromise = new Promise((resolve) => { recorder.onstop = resolve; });
      recorder.start(1000);
      if (hasAudio && L.startAudioPlayback) {
        L.startAudioPlayback(0, totalDur, audioExport.dest);
      }
      statusEl.textContent = `Đang ghi video ${L.state.exportRes}p${hasAudio ? ' (có âm thanh)' : ''} (${ext.toUpperCase()})... Giữ tab mở!`;

      const t0 = performance.now();
      while (!L.state.cancelExportFlag) {
        const elapsed = (performance.now() - t0) / 1000;
        if (elapsed >= totalDur) break;
        L.state.currentTime = elapsed;
        L.renderFrame(rScale);
        const pct = Math.min(99, Math.round((elapsed / totalDur) * 100));
        pctEl.textContent = pct + '%';
        barEl.style.width = pct + '%';
        await new Promise((r) => requestAnimationFrame(r));
      }

      if (!L.state.cancelExportFlag) {
        L.state.currentTime = Math.max(0, totalDur - 0.001);
        L.renderFrame(rScale);
        pctEl.textContent = '100%';
        barEl.style.width = '100%';
      }

      if (L.stopAudioPlayback) L.stopAudioPlayback();
      recorder.stop();
      await stopPromise;

      if (!L.state.cancelExportFlag && chunks.length > 0) {
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        L.triggerDownload(url, `${base}_${L.state.exportRes}p.${ext}`);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        L.showToast(`Xuất xong ${base}_${L.state.exportRes}p.${ext}`);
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
      L.state.isExporting = false;
      L.state.cancelExportFlag = false;
      L.state.currentTime = savedTime;
      L.state.scrubPreview = savedScrub;
      L.processedImgCache.clear();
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
    document.getElementById('btnDoExportVideo').onclick = L.exportVideoFile;
    document.getElementById('btnDoExportPng').onclick = L.exportCurrentPng;
    document.getElementById('btnDoExportJson').onclick = () => { L.saveProjectFile(); exportModal.classList.add('hidden'); };
    document.getElementById('btnCancelExport').onclick = () => { L.state.cancelExportFlag = true; };
  };
})();