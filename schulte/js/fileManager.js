// Quản lý tệp tiến độ tự động (File System Access + IndexedDB)
class ProgressFileManager {
            constructor() {
                this.supportsFS = typeof window.showOpenFilePicker === 'function' && typeof window.showSaveFilePicker === 'function';
                this.activeHandle = null;
                this.activeFileName = null;
                this.dbName = 'SchulteProFileHandleDB';
                this.storeName = 'handles';
            }

            openIDB() {
                return new Promise((resolve, reject) => {
                    if (!window.indexedDB) return resolve(null);
                    const req = indexedDB.open(this.dbName, 1);
                    req.onupgradeneeded = () => {
                        const db = req.result;
                        if (!db.objectStoreNames.contains(this.storeName)) {
                            db.createObjectStore(this.storeName);
                        }
                    };
                    req.onsuccess = () => resolve(req.result);
                    req.onerror = () => reject(req.error);
                });
            }

            async saveHandleToIDB(handle) {
                this.activeHandle = handle;
                this.activeFileName = handle ? handle.name : null;
                try {
                    const db = await this.openIDB();
                    if (!db) return;
                    const tx = db.transaction(this.storeName, 'readwrite');
                    const store = tx.objectStore(this.storeName);
                    if (handle) store.put(handle, 'progressFile');
                    else store.delete('progressFile');
                } catch (_) {}
            }

            async loadHandleFromIDB() {
                if (!this.supportsFS) return null;
                try {
                    const db = await this.openIDB();
                    if (!db) return null;
                    return await new Promise((resolve) => {
                        const tx = db.transaction(this.storeName, 'readonly');
                        const req = tx.objectStore(this.storeName).get('progressFile');
                        req.onsuccess = () => {
                            const handle = req.result || null;
                            this.activeHandle = handle;
                            this.activeFileName = handle ? handle.name : null;
                            resolve(handle);
                        };
                        req.onerror = () => resolve(null);
                    });
                } catch (_) {
                    return null;
                }
            }

            async verifyPermission(handle, readWrite = true) {
                const opts = { mode: readWrite ? 'readwrite' : 'read' };
                if ((await handle.queryPermission(opts)) === 'granted') return true;
                if ((await handle.requestPermission(opts)) === 'granted') return true;
                return false;
            }

            async readFromStoredHandle() {
                if (!this.activeHandle) return null;
                const granted = await this.verifyPermission(this.activeHandle, true);
                if (!granted) throw new Error('Từ chối quyền truy cập tệp');
                const file = await this.activeHandle.getFile();
                this.activeFileName = file.name;
                return await file.text();
            }

            async pickAndReadOldFile(fallbackInputEl) {
                if (this.supportsFS) {
                    const [handle] = await window.showOpenFilePicker({
                        multiple: false,
                        types: [{
                            description: 'Schulte Progress JSON',
                            accept: { 'application/json': ['.json'] }
                        }]
                    });
                    await this.saveHandleToIDB(handle);
                    const file = await handle.getFile();
                    return { text: await file.text(), fileName: file.name, directHandle: true };
                }

                // Fallback cho Mobile / Safari / WebView
                return new Promise((resolve, reject) => {
                    const onChange = (e) => {
                        fallbackInputEl.removeEventListener('change', onChange);
                        const file = e.target.files && e.target.files[0];
                        if (!file) return reject(new Error('Cancelled'));
                        this.activeHandle = null;
                        this.activeFileName = file.name;
                        const reader = new FileReader();
                        reader.onload = () => {
                            fallbackInputEl.value = '';
                            resolve({ text: reader.result, fileName: file.name, directHandle: false });
                        };
                        reader.onerror = () => reject(reader.error);
                        reader.readAsText(file);
                    };
                    fallbackInputEl.addEventListener('change', onChange);
                    fallbackInputEl.click();
                });
            }

            async saveToLinkedFile(jsonString, defaultFileName = 'schulte-progress.json', silentIfNoPermission = false) {
                if (this.supportsFS) {
                    if (this.activeHandle) {
                        if (silentIfNoPermission) {
                            const perm = await this.activeHandle.queryPermission({ mode: 'readwrite' });
                            if (perm !== 'granted') return { mode: 'needs_gesture', fileName: this.activeHandle.name };
                        } else {
                            const granted = await this.verifyPermission(this.activeHandle, true);
                            if (!granted) throw new Error('Từ chối quyền ghi tệp');
                        }
                        const writable = await this.activeHandle.createWritable();
                        await writable.write(jsonString);
                        await writable.close();
                        return { mode: 'auto_saved', fileName: this.activeHandle.name };
                    }

                    if (silentIfNoPermission) {
                        return { mode: 'no_handle', fileName: null };
                    }

                    const handle = await window.showSaveFilePicker({
                        suggestedName: this.activeFileName || defaultFileName,
                        types: [{
                            description: 'Schulte Progress JSON',
                            accept: { 'application/json': ['.json'] }
                        }]
                    });
                    await this.saveHandleToIDB(handle);
                    const writable = await handle.createWritable();
                    await writable.write(jsonString);
                    await writable.close();
                    return { mode: 'auto_saved', fileName: handle.name };
                }

                if (silentIfNoPermission) {
                    return { mode: 'mobile_local_only', fileName: this.activeFileName };
                }

                const targetName = this.activeFileName || defaultFileName;
                this.triggerDownload(jsonString, targetName);
                this.activeFileName = targetName;
                return { mode: 'downloaded', fileName: targetName };
            }

            triggerDownload(jsonString, fileName) {
                const blob = new Blob([jsonString], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
        }
