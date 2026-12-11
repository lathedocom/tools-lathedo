// js/storage.js
'use strict';

/* ============================================================================
2. STORAGE & HISTORY MANAGERS
   ============================================================================ */
class StorageManager {
  constructor() { this.dbName = 'FreeCreativeStudioDB'; this.storeName = 'projects'; this.db = null; }
  async init() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = (e) => {
        if (!e.target.result.objectStoreNames.contains(this.storeName))
          e.target.result.createObjectStore(this.storeName, { keyPath: 'id' });
      };
      req.onsuccess = () => { this.db = req.result; resolve(this.db); };
      req.onerror = () => reject(req.error);
    });
  }
  async saveProject(project) {
    await this.init();
    project.updatedAt = Date.now();
    return new Promise((res, rej) => {
      const tx = this.db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).put(project);
      tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error);
    });
  }
  async listProjects() {
    await this.init();
    return new Promise((res, rej) => {
      const tx = this.db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).getAll();
      req.onsuccess = () => res((req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
      req.onerror = () => rej(req.error);
    });
  }
  async deleteProject(id) {
    await this.init();
    return new Promise((res, rej) => {
      const tx = this.db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).delete(id);
      tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error);
    });
  }
}

class HistoryManager {
  constructor(limit = 35) {
    this.limit = Utils.isMobile() ? Math.min(limit, 18) : limit;
    this.maxBytes = Utils.isMobile() ? 24 * 1024 * 1024 : 75 * 1024 * 1024;
    this.stack = []; this.index = -1;
  }
  reset(snap) { this.stack = [JSON.stringify(snap)]; this.index = 0; }
  push(snap) {
    const str = JSON.stringify(snap);
    if (this.stack[this.index] === str) return;
    this.stack = this.stack.slice(0, this.index + 1);
    this.stack.push(str);
    while (this.stack.length > this.limit) this.stack.shift();
    // Giới hạn tổng dung lượng RAM lịch sử (giữ tối thiểu 3 trạng thái gần nhất)
    let totalBytes = this.stack.reduce((acc, s) => acc + s.length * 2, 0);
    while (this.stack.length > 3 && totalBytes > this.maxBytes) {
      totalBytes -= this.stack.shift().length * 2;
    }
    this.index = this.stack.length - 1;
  }
  canUndo() { return this.index > 0; }
  canRedo() { return this.index < this.stack.length - 1; }
  undo() { if (!this.canUndo()) return null; this.index--; return JSON.parse(this.stack[this.index]); }
  redo() { if (!this.canRedo()) return null; this.index++; return JSON.parse(this.stack[this.index]); }
}