'use strict';

/* ----------------------------------------------------------------------
   2. UNDO / REDO (NO GC IN pushHistory, OFFSET RESCALE BY SPEED)
   ---------------------------------------------------------------------- */
function cloneTracksStructure() {
  return tracks.map(t => ({
    ...t,
    eq: t.eq ? { ...t.eq } : createDefaultEq(),
    ducking: t.ducking ? { ...t.ducking } : createDefaultDucking(),
    clips: t.clips.map(c => ({ ...c }))
  }));
}

function pushHistory() {
  hasUnsavedChanges = true;
  undoStack.push({
    tracks: cloneTracksStructure(),
    activeTrackId,
    activeClipId,
    selection: { ...selection }
  });
  const maxSteps = estimateUndoMemoryBytes() > 240 * 1024 * 1024 ? 10 : 35;
  while (undoStack.length > maxSteps) undoStack.shift();
  redoStack = [];
  updateToolbarState();
}

function restoreSnapshotPreservingMixer(snap) {
  const currentMixer = new Map();
  for (const t of tracks) {
    currentMixer.set(t.id, {
      volume: t.volume, bass: t.bass, speed: t.speed,
      fadeIn: t.fadeIn, fadeOut: t.fadeOut,
      voiceClarity: t.voiceClarity, muted: t.muted, solo: t.solo,
      eq: t.eq ? { ...t.eq } : createDefaultEq(),
      ducking: t.ducking ? { ...t.ducking } : createDefaultDucking(),
      paramsCollapsed: t.paramsCollapsed
    });
  }
  tracks = snap.tracks.map(t => {
    const mx = currentMixer.get(t.id);
    if (mx) {
      const ratio = (t.speed || 1) / (mx.speed || 1);
      return {
        ...t, ...mx,
        clips: t.clips.map(c => ({ ...c, offset: c.offset * ratio }))
      };
    }
    return { ...t, clips: t.clips.map(c => ({ ...c })) };
  });
  activeTrackId = snap.activeTrackId;
  activeClipId = snap.activeClipId;
  selection = { ...snap.selection };
  const selTrack = tracks.find(t => t.id === selection.trackId);
  const snapSelTrack = snap.tracks.find(t => t.id === selection.trackId);
  if (selTrack && snapSelTrack) {
    const r = (snapSelTrack.speed || 1) / (selTrack.speed || 1);
    selection.start *= r;
    selection.end *= r;
  }
  let playheadChanged = false;
  if (tracks.length === 1 && snap.tracks.length === 1 && tracks[0].id === snap.tracks[0].id) {
    const r = (snap.tracks[0].speed || 1) / (tracks[0].speed || 1);
    if (Math.abs(r - 1) > 1e-6) {
      playhead *= r;
      playheadChanged = true;
    }
  }
  gcBufferAndPeakCache();
  renderAll();
  if (!tracks.length && isPlaying) stopPlay();
  else restartIfPlaying(playheadChanged);
}

function undo() {
  if (!undoStack.length) return;
  redoStack.push({ tracks: cloneTracksStructure(), activeTrackId, activeClipId, selection: { ...selection } });
  restoreSnapshotPreservingMixer(undoStack.pop());
  toast('Đã hoàn tác (Undo)');
}

function redo() {
  if (!redoStack.length) return;
  undoStack.push({ tracks: cloneTracksStructure(), activeTrackId, activeClipId, selection: { ...selection } });
  restoreSnapshotPreservingMixer(redoStack.pop());
  toast('Đã làm lại (Redo)');
}
