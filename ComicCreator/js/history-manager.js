/**
 * HistoryManager – Undo/Redo stack with coalesced action commits.
 */
class HistoryManager {
  constructor(maxEntries = 60) {
    this.maxEntries = maxEntries;
    this.undoStack = [];
    this.redoStack = [];
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
  }

  push(snapshot, label = 'Action') {
    const serialized = JSON.stringify(snapshot);
    if (this.undoStack.length && this.undoStack[this.undoStack.length - 1].data === serialized) {
      return;
    }
    this.undoStack.push({ label, data: serialized });
    if (this.undoStack.length > this.maxEntries) {
      this.undoStack.shift();
    }
    this.redoStack = [];
  }

  canUndo() { return this.undoStack.length > 1; }
  canRedo() { return this.redoStack.length > 0; }

  undo() {
    if (!this.canUndo()) return null;
    const current = this.undoStack.pop();
    this.redoStack.push(current);
    const prev = this.undoStack[this.undoStack.length - 1];
    return JSON.parse(prev.data);
  }

  redo() {
    if (!this.canRedo()) return null;
    const next = this.redoStack.pop();
    this.undoStack.push(next);
    return JSON.parse(next.data);
  }
}
