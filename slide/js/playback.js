(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let playRaf = null;
  let playStartWall = 0;
  let playStartOffset = 0;
  let playRangeEnd = 0;
  let lastDomSyncTs = 0;

  L.syncTimelineUI = (force = false) => {
    const now = performance.now();
    if (!force && L.state.isPlaying && now - lastDomSyncTs < 95) return;
    lastDomSyncTs = now;

    const total = L.getTotalDuration();
    const scrubber = document.getElementById('timelineScrubber');
    if (scrubber) {
      scrubber.max = String(total);
      scrubber.value = String(L.clamp(L.state.currentTime, 0, total));
    }
    const lblNow = document.getElementById('lblTimeNow');
    const lblTot = document.getElementById('lblTimeTotal');
    if (lblNow) lblNow.textContent = L.state.currentTime.toFixed(1) + 's';
    if (lblTot) lblTot.textContent = total.toFixed(1) + 's';
    if (L.syncAudioPlayhead) L.syncAudioPlayhead();
    if (L.syncMiniTimelinePlayhead) L.syncMiniTimelinePlayhead();

    const btnPlay = document.getElementById('btnPlayPause');
    if (btnPlay) {
      const playKey = L.state.isPlaying ? '1' : '0';
      if (btnPlay.dataset.playing !== playKey) {
        btnPlay.dataset.playing = playKey;
        btnPlay.innerHTML = L.state.isPlaying
          ? `${L.ico('pause', 'ic-md filled')}<span class="hidden sm:inline">Dừng</span>`
          : `${L.ico('play_arrow', 'ic-md filled')}<span class="hidden sm:inline">Phát</span>`;
      }
    }

    const btnMode = document.getElementById('btnTogglePreviewMode');
    if (btnMode) {
      const scrubKey = L.state.scrubPreview ? '1' : '0';
      if (btnMode.dataset.scrub !== scrubKey) {
        btnMode.dataset.scrub = scrubKey;
        if (L.state.scrubPreview) {
          btnMode.innerHTML = `${L.ico('motion_photos_on', 'ic-sm')}<span class="hidden sm:inline">Xem hoạt ảnh</span>`;
          btnMode.classList.add('border-amber-500/60', 'text-amber-300');
        } else {
          btnMode.innerHTML = `${L.ico('visibility', 'ic-sm')}<span class="hidden sm:inline">Hiện tất cả</span>`;
          btnMode.classList.remove('border-amber-500/60', 'text-amber-300');
        }
      }
    }
  };

  L.stopPlayback = () => {
    L.state.isPlaying = false;
    L.state.playSingleScene = false;
    if (playRaf) cancelAnimationFrame(playRaf);
    playRaf = null;
    if (L.stopAudioPlayback) L.stopAudioPlayback();
    if (L.releaseTransitionCanvases) L.releaseTransitionCanvases();
    if (L.releaseEffectsCanvases) L.releaseEffectsCanvases();
    L.syncTimelineUI(true);
    L.requestRender();
  };

  L.startPlayback = (singleSceneIdx = null) => {
    L.stopPlayback();
    if (singleSceneIdx !== null) {
      L.state.activeSceneIdx = singleSceneIdx;
      L.state.currentTime = L.getSceneStartTime(singleSceneIdx);
      playRangeEnd = L.state.currentTime + (Number(L.state.scenes[singleSceneIdx].duration) || 5);
      L.state.playSingleScene = true;
      L.renderSceneList();
      L.renderElementList();
      if (L.renderMiniTimeline) L.renderMiniTimeline();
    } else {
      const total = L.getTotalDuration();
      if (L.state.currentTime >= total - 0.05) L.state.currentTime = 0;
      playRangeEnd = total;
      L.state.playSingleScene = false;
    }

    L.state.isPlaying = true;
    L.state.scrubPreview = true;
    playStartOffset = L.state.currentTime;
    playStartWall = performance.now();

    if (L.startAudioPlayback) L.startAudioPlayback(L.state.currentTime, playRangeEnd);
    L.syncTimelineUI(true);

    const step = (ts) => {
      if (!L.state.isPlaying) return;
      const elapsed = Math.max(0, (ts - playStartWall) / 1000);
      L.state.currentTime = playStartOffset + elapsed;

      if (L.state.currentTime >= playRangeEnd) {
        L.state.currentTime = playRangeEnd;
        L.renderFrame(1);
        L.stopPlayback();
        return;
      }

      const info = L.getSceneAtTime(L.state.currentTime);
      if (info.idx !== L.state.activeSceneIdx) {
        L.state.activeSceneIdx = info.idx;
        L.renderSceneList();
        if (L.renderMiniTimeline) L.renderMiniTimeline();
      }
      L.renderFrame(1);
      L.syncTimelineUI(false);
      playRaf = requestAnimationFrame(step);
    };
    playRaf = requestAnimationFrame(step);
  };
})();