'use strict';

/* ----------------------------------------------------------------------
   12. EVENT BINDINGS, GLOBAL DRAG & DROP, KEYBOARD SHORTCUTS
   ---------------------------------------------------------------------- */
$('btnAddMedia').onclick = () => $('fileInputMedia').click();
$('btnAddBgm').onclick = () => $('fileInputBgm').click();
$('dropBtnMedia').onclick = (e) => { e.stopPropagation(); $('fileInputMedia').click(); };
$('dropBtnBgm').onclick = (e) => { e.stopPropagation(); $('fileInputBgm').click(); };
$('dropBtnLoad').onclick = (e) => { e.stopPropagation(); $('fileInputProj').click(); };

$('btnSaveProj').onclick = saveProject;
$('btnSaveProjMob').onclick = saveProject;
$('btnLoadProj').onclick = () => $('fileInputProj').click();
$('btnLoadProjMob').onclick = () => $('fileInputProj').click();

$('fileInputMedia').onchange = (e) => { importFiles(e.target.files, false); e.target.value = ''; };
$('fileInputBgm').onchange = (e) => { importFiles(e.target.files, true); e.target.value = ''; };
$('fileInputProj').onchange = (e) => { if (e.target.files && e.target.files[0]) loadProject(e.target.files[0]); e.target.value = ''; };

let dragDepth = 0;
const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
window.addEventListener('dragenter', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth++;
  $('globalDropOverlay').classList.add('show');
});
window.addEventListener('dragleave', (e) => {
  if (e.relatedTarget === null) {
    dragDepth = 0;
    $('globalDropOverlay').classList.remove('show');
    return;
  }
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) $('globalDropOverlay').classList.remove('show');
});
window.addEventListener('dragend', () => {
  dragDepth = 0;
  $('globalDropOverlay').classList.remove('show');
});
window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
window.addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth = 0;
  $('globalDropOverlay').classList.remove('show');
  if (e.dataTransfer && e.dataTransfer.files.length) {
    importFiles(e.dataTransfer.files, false);
  }
});

emptyDropzone.onclick = () => $('fileInputMedia').click();

function setTouchMode(m) {
  touchMode = m;
  $('btnModeSelect').classList.toggle('active', m === 'select');
  $('btnModePan').classList.toggle('active', m === 'pan');
}
$('btnModeSelect').onclick = () => setTouchMode('select');
$('btnModePan').onclick = () => setTouchMode('pan');

$('btnPlay').onclick = () => (isPlaying ? pausePlay() : startPlay());
$('btnStop').onclick = stopPlay;
$('btnLoop').onclick = () => { isLooping = !isLooping; updateToolbarState(); };
$('masterVol').oninput = (e) => {
  hasUnsavedChanges = true;
  if (masterGain) masterGain.gain.setTargetAtTime(Number(e.target.value) / 100, audioCtx.currentTime, 0.015);
};
$('masterVol').addEventListener('pointerup', () => $('masterVol').blur());

$('btnCut').onclick = cmdCut;
$('btnCopy').onclick = cmdCopy;
$('btnPaste').onclick = cmdPaste;
$('btnDelete').onclick = cmdDelete;
$('btnTrim').onclick = cmdTrim;
$('btnSplit').onclick = cmdSplit;
$('btnUndo').onclick = undo;
$('btnRedo').onclick = redo;

$('btnZoomIn').onclick = () => { pxPerSec = Math.min(400, pxPerSec * 1.4); updateToolbarState(); requestDrawTimeline(); };
$('btnZoomOut').onclick = () => { pxPerSec = Math.max(2, pxPerSec / 1.4); updateToolbarState(); requestDrawTimeline(); };
$('btnZoomFit').onclick = () => {
  const dur = getTotalDuration();
  if (dur > 0) {
    const firstLane = cachedLanes[0] || document.querySelector('.track-lane');
    const avail = Math.max(260, (firstLane && firstLane.clientWidth) || rulerScroll.clientWidth || 300);
    pxPerSec = Math.max(2, Math.min(400, avail / dur));
    setAllScrollLeft(0);
    updateToolbarState();
  }
};

$('btnOpenFx').onclick = () => openFxModal();
$('btnCloseFx').onclick = closeFxModal;
$('btnExportMix').onclick = exportFullMix;

const openGuide = () => $('guideModalOverlay').classList.add('show');
const closeGuide = () => $('guideModalOverlay').classList.remove('show');
$('btnGuideDesktop').onclick = openGuide;
$('btnGuideMobile').onclick = openGuide;
$('btnCloseGuide').onclick = closeGuide;
$('btnOkGuide').onclick = closeGuide;

const applySelInputs = (e) => {
  if (e && e.target) e.target.blur();
  if (!tracks.length) return;
  const s = Math.max(0, Number($('inSelStart').value) || 0);
  const eVal = Math.max(s, Number($('inSelEnd').value) || 0);
  selection = { trackId: selection.trackId || activeTrackId || tracks[0].id, start: s, end: eVal };
  $('inSelLen').value = (eVal - s).toFixed(2);
  updateToolbarState();
  requestDrawTimeline();
};
$('inSelStart').onchange = applySelInputs;
$('inSelEnd').onchange = applySelInputs;
$('inSelLen').onchange = (e) => {
  const s = Math.max(0, Number($('inSelStart').value) || 0);
  const l = Math.max(0, Number($('inSelLen').value) || 0);
  $('inSelEnd').value = (s + l).toFixed(2);
  applySelInputs(e);
};
$('inCursor').onchange = (e) => {
  if (e && e.target) e.target.blur();
  playhead = Math.max(0, Number($('inCursor').value) || 0);
  if (isPlaying) startPlay(); else updatePlayheadDOM();
};
['inSelStart', 'inSelEnd', 'inSelLen', 'inCursor'].forEach(id => {
  $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
});

// Keyboard shortcuts: Esc closes modals, blocked when modal open, ignores e.repeat, blurs BUTTON
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeFxModal();
    closeExportModal();
    closeRecorderModal();
    closeGuide();
    closeConfirmModal(false);
    hideContextMenu();
    return;
  }
  if (document.querySelector('.modal-overlay.show')) return;
  if (e.repeat) return;

  const ae = document.activeElement;
  if (ae && ae.tagName === 'BUTTON') ae.blur();
  if (ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' ||
    (ae.tagName === 'INPUT' && ['text', 'number', 'search', 'email', 'password'].includes(ae.type)))) {
    return;
  }

  const ctrl = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); if (tracks.length) isPlaying ? pausePlay() : startPlay(); }
  else if (!ctrl && e.key === 'ArrowLeft') { e.preventDefault(); seekByDelta(e.shiftKey ? -5 : -1); }
  else if (!ctrl && e.key === 'ArrowRight') { e.preventDefault(); seekByDelta(e.shiftKey ? 5 : 1); }
  else if (!ctrl && k === 'j') { e.preventDefault(); seekByDelta(-5); }
  else if (!ctrl && k === 'k') { e.preventDefault(); if (tracks.length) isPlaying ? pausePlay() : startPlay(); }
  else if (!ctrl && k === 'l') { e.preventDefault(); seekByDelta(5); }
  else if (!ctrl && e.key === 'Home') { e.preventDefault(); seekToTime(0); }
  else if (!ctrl && e.key === 'End') { e.preventDefault(); seekToTime(getTotalDuration()); }
  else if (!ctrl && k === 'g') { e.preventDefault(); $('btnSnap').click(); }
  else if (!ctrl && k === 'r') { e.preventDefault(); openRecorderModal(); }
  else if (ctrl && k === 'x') { e.preventDefault(); cmdCut(); }
  else if (ctrl && k === 'c') { e.preventDefault(); cmdCopy(); }
  else if (ctrl && k === 'v') { e.preventDefault(); cmdPaste(); }
  else if (ctrl && k === 'z') { e.preventDefault(); undo(); }
  else if (ctrl && k === 'y') { e.preventDefault(); redo(); }
  else if (!ctrl && k === 't') { e.preventDefault(); cmdTrim(); }
  else if (!ctrl && k === 's') { e.preventDefault(); cmdSplit(); }
  else if (!ctrl && (e.key === '+' || e.key === '=')) { e.preventDefault(); $('btnZoomIn').click(); }
  else if (!ctrl && e.key === '-') { e.preventDefault(); $('btnZoomOut').click(); }
  else if (!ctrl && e.key === '0') { e.preventDefault(); $('btnZoomFit').click(); }
  else if (e.key === 'Delete' || e.key === 'Backspace') { if (hasSelectionRange()) { e.preventDefault(); cmdDelete(); } }
});

window.addEventListener('beforeunload', (e) => {
  if (hasUnsavedChanges && tracks.length > 0) {
    e.preventDefault();
    e.returnValue = '';
  }
});

if ($('exportFormat')) {
  $('exportFormat').onchange = (e) => {
    const parsed = parseExportSelectValue(e.target.value);
    exportModalState.format = parsed.format;
    if (parsed.kbps) exportModalState.kbps = parsed.kbps;
    updateExportFormatUI();
    e.target.blur();
  };
}

$('btnCloseExport').onclick = closeExportModal;
$('btnCancelExport').onclick = closeExportModal;
$('btnConfirmExport').onclick = runExportFromModal;
document.querySelectorAll('#expFmtGrid .exp-fmt-card').forEach(btn => {
  btn.onclick = () => {
    exportModalState.format = btn.dataset.expFmt;
    updateExportModalUI();
  };
});
document.querySelectorAll('#expQualRow .exp-qual-btn').forEach(btn => {
  btn.onclick = () => {
    exportModalState.kbps = Number(btn.dataset.expKbps) || 192;
    updateExportModalUI();
  };
});
$('expChkNormalize').onchange = (e) => {
  if ($('chkNormalize')) $('chkNormalize').checked = e.target.checked;
};
$('expFileName').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    runExportFromModal();
  }
});

$('fxModalOverlay').addEventListener('click', (e) => { if (e.target === $('fxModalOverlay')) closeFxModal(); });
$('exportModalOverlay').addEventListener('click', (e) => { if (e.target === $('exportModalOverlay')) closeExportModal(); });
$('guideModalOverlay').addEventListener('click', (e) => { if (e.target === $('guideModalOverlay')) closeGuide(); });
$('confirmModalOverlay').addEventListener('click', (e) => { if (e.target === $('confirmModalOverlay')) closeConfirmModal(false); });
$('recordModalOverlay').addEventListener('click', (e) => { if (e.target === $('recordModalOverlay') && recState.status === 'idle') closeRecorderModal(); });

$('btnSnap').onclick = () => {
  snapEnabled = !snapEnabled;
  activeSnapSec = null;
  updateToolbarState();
  requestDrawTimeline();
  toast(snapEnabled ? 'Đã BẬT hít nam châm (Snap to Grid & mép clip).' : 'Đã TẮT hít nam châm.', 'info');
};

$('btnOpenRecord').onclick = openRecorderModal;
$('dropBtnRecord').onclick = (e) => { e.stopPropagation(); openRecorderModal(); };
$('btnCloseRecord').onclick = closeRecorderModal;
$('btnRecStart').onclick = startOrResumeRecording;
$('btnRecPause').onclick = pauseRecording;
$('btnRecStop').onclick = stopAndSaveRecording;
$('btnRecDiscard').onclick = discardRecording;

document.querySelectorAll('#mobileSelBar [data-msel]').forEach(btn => {
  btn.onclick = () => {
    const act = btn.dataset.msel;
    if (act === 'cut') cmdCut();
    else if (act === 'copy') cmdCopy();
    else if (act === 'trim') cmdTrim();
    else if (act === 'split') cmdSplit();
    else if (act === 'fx') openFxModal();
    else if (act === 'delete') cmdDelete();
    else if (act === 'clear') {
      selection = { trackId: selection.trackId, start: selection.start, end: selection.start };
      updateToolbarState();
      updateSelectionInputs();
      requestDrawTimeline();
    }
  };
});

if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
  setTouchMode('pan');
}
window.addEventListener('resize', requestDrawTimeline);
updateExportFormatUI();
updateToolbarState();
