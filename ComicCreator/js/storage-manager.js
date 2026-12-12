/**
 * StorageManager – IndexedDB persistence for active project, assets, and custom templates.
 */
class StorageManager {
  constructor() {
    this.dbName = 'ComicCreatorStudioDB';
    this.version = 1;
    this.db = null;
  }

  async init() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, this.version);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('templates')) {
          db.createObjectStore('templates', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        this.db = req.result;
        resolve(this.db);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async put(storeName, value) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async get(storeName, key) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async getAll(storeName) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async delete(storeName, key) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async saveActiveProject(projectData) {
    return this.put('projects', {
      id: 'active_project',
      updatedAt: Date.now(),
      data: projectData
    });
  }

  async loadActiveProject() {
    const rec = await this.get('projects', 'active_project');
    return rec ? rec.data : null;
  }

  async saveAsset(assetRecord) {
    return this.put('assets', assetRecord);
  }

  async saveAssetsBatch(records) {
    if (!records || !records.length) return true;
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('assets', 'readwrite');
      const store = tx.objectStore('assets');
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async getAsset(id) {
    return this.get('assets', id);
  }

  async getAllAssets() {
    return this.getAll('assets');
  }

  async deleteAsset(id) {
    return this.delete('assets', id);
  }

  async saveCustomTemplate(tpl) {
    return this.put('templates', tpl);
  }

  async getCustomTemplates() {
    return this.getAll('templates');
  }

  async deleteCustomTemplate(id) {
    return this.delete('templates', id);
  }
}
