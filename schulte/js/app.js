// Bộ điều khiển chính ứng dụng SCHULTE
class SchulteApp {
            constructor() {
                this.audio = new SynthAudio();
                this.store = new ProgressStore();
                this.fileMgr = new ProgressFileManager();

                // Cấu hình mặc định
                this.mode = 'classic';
                this.size = 5;
                this.showCenterDot = true;
                this.dimSolved = true;
                this.showNextTarget = true;

                // Trạng thái ván chơi
                this.status = 'idle'; // idle | countdown | memorizing | playing | paused | finished
                this.cells = [];
                this.cellMap = new Map();
                this.sequence = [];
                this.stepIdx = 0;
                this.errors = 0;
                this.accumulatedMs = 0;
                this.lastResumeTs = 0;
                this.rafTimer = null;
                this.memTimer = null;
                this.countdownTimer = null;
                this.clearConfirmPending = false;
                this.toastTimer = null;

                this.bindDOM();
                this.bindEvents();
                this.syncDockUI();
                this.updateStreakHUD();
                this.updateLinkedFileUI();
                this.newGame();
                this.initStartupPrompt();
            }

            bindDOM() {
                this.gridEl = document.getElementById('schulte-grid');
                this.dotEl = document.getElementById('center-focus-dot');
                this.hudTargetEl = document.getElementById('hud-target');
                this.hudTargetIconBox = document.getElementById('hud-target-icon-box');
                this.hudTimerEl = document.getElementById('hud-timer');
                this.hudErrorsEl = document.getElementById('hud-errors');
                this.hudBestEl = document.getElementById('hud-best');
                this.hudStreakEl = document.getElementById('hud-streak');

                this.btnStartPause = document.getElementById('btn-start-pause');
                this.iconPlay = document.getElementById('icon-play');
                this.iconPause = document.getElementById('icon-pause');
                this.labelStartPause = document.getElementById('label-start-pause');

                this.memWrapper = document.getElementById('memory-bar-wrapper');
                this.memProgress = document.getElementById('memory-progress');
                this.memCountdownText = document.getElementById('memory-countdown-text');
                this.countdownOverlay = document.getElementById('overlay-countdown');
                this.countdownNumberEl = document.getElementById('countdown-number');
                this.pauseOverlay = document.getElementById('overlay-pause');
                this.resultOverlay = document.getElementById('overlay-result');
                this.startupModal = document.getElementById('modal-startup');
                this.fallbackFileInput = document.getElementById('input-import-json');
            }

            vibrate(ms = 10) {
                if (navigator.vibrate) {
                    try { navigator.vibrate(ms); } catch (_) {}
                }
            }

            showToast(msg) {
                const toast = document.getElementById('global-toast');
                const text = document.getElementById('global-toast-text');
                text.textContent = msg;
                toast.classList.remove('hidden');
                if (this.toastTimer) clearTimeout(this.toastTimer);
                this.toastTimer = setTimeout(() => toast.classList.add('hidden'), 2600);
            }

            updateStreakHUD() {
                this.hudStreakEl.textContent = `${this.store.getActiveStreak()}d`;
            }

            updateBestHUD() {
                const best = this.store.getBest(this.mode, this.size);
                this.hudBestEl.textContent = best !== null ? `${best.toFixed(2)}s` : '--';
            }

            updateLinkedFileUI() {
                const fileName = this.fileMgr.activeFileName;
                const hudStatus = document.getElementById('hud-file-status');
                const headerBadge = document.getElementById('header-file-badge');
                const saveAutoLabel = document.getElementById('label-save-auto-file');
                const saveTargetBadge = document.getElementById('badge-save-target');
                const backupToast = document.getElementById('backup-toast');

                if (fileName) {
                    hudStatus.textContent = fileName;
                    headerBadge.classList.remove('hidden');
                    headerBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full wada-accent-bg inline-block"></span><span class="truncate max-w-[95px]">${fileName}</span>`;
                    if (saveAutoLabel) saveAutoLabel.textContent = `Lưu vào: ${fileName}`;
                    if (saveTargetBadge) saveTargetBadge.textContent = this.fileMgr.activeHandle ? 'Tự động' : 'Tải về';
                    if (backupToast) backupToast.textContent = fileName;
                } else {
                    hudStatus.textContent = 'Tệp';
                    headerBadge.classList.add('hidden');
                    headerBadge.innerHTML = '';
                    if (saveAutoLabel) saveAutoLabel.textContent = 'Liên kết & Lưu tệp tiến độ';
                    if (saveTargetBadge) saveTargetBadge.textContent = '1 chạm';
                    if (backupToast) backupToast.textContent = 'Chưa liên kết file';
                }
            }

            // 1. HỘP THOẠI TIẾP TỤC TIẾN ĐỘ KHI MỞ LẠI TRANG WEB
            async initStartupPrompt() {
                const storedHandle = await this.fileMgr.loadHandleFromIDB();
                const hasLocalData = this.store.data.totalGames > 0;
                this.updateLinkedFileUI();
                if (hasLocalData || storedHandle) {
                    this.openStartupModal(storedHandle);
                }
            }

            openStartupModal(storedHandle = this.fileMgr.activeHandle) {
                const { data } = this.store;
                const streak = this.store.getActiveStreak();
                document.getElementById('startup-local-info').textContent = `${data.totalGames} ván • ${streak}d Streak`;

                const handleRow = document.getElementById('startup-handle-row');
                const primaryLabel = document.getElementById('label-startup-primary');
                const primaryBadge = document.getElementById('badge-startup-primary');

                if (storedHandle) {
                    handleRow.classList.remove('hidden');
                    document.getElementById('startup-handle-name').textContent = storedHandle.name;
                    primaryLabel.textContent = `Tiếp tục (${storedHandle.name})`;
                    primaryBadge.textContent = 'Tự động mở';
                } else {
                    handleRow.classList.add('hidden');
                    primaryLabel.textContent = data.totalGames > 0 ? 'Tiếp tục tiến độ' : 'Bắt đầu luyện tập';
                    primaryBadge.textContent = 'Dữ liệu máy';
                }
                this.startupModal.classList.remove('hidden');
            }

            async handleOpenOldFileFlow(closeStartup = true) {
                try {
                    const res = await this.fileMgr.pickAndReadOldFile(this.fallbackFileInput);
                    this.store.importAndMergeJSON(res.text, true);
                    this.updateStreakHUD();
                    this.updateBestHUD();
                    this.updateLinkedFileUI();
                    if (closeStartup) this.startupModal.classList.add('hidden');
                    this.showToast(`Đã mở & liên kết: ${res.fileName}`);
                } catch (err) {
                    if (err && err.name !== 'AbortError' && err.message !== 'Cancelled') {
                        this.showToast('Không thể đọc tệp tiến độ JSON!');
                    }
                }
            }

            // 2. TỰ ĐỘNG LƯU TIẾN ĐỘ VÀO TỆP CŨ SAU MỖI VÁN CHƠI
            async handleAutoSaveToFile(silent = false) {
                const feedbackEl = document.getElementById('post-save-feedback');
                try {
                    const defaultName = this.fileMgr.activeFileName || 'schulte-progress.json';
                    const res = await this.fileMgr.saveToLinkedFile(this.store.exportJSON(), defaultName, silent);
                    this.updateLinkedFileUI();

                    if (res.mode === 'auto_saved') {
                        if (feedbackEl) feedbackEl.textContent = `Đã tự động lưu vào ${res.fileName}`;
                        if (!silent) this.showToast(`Đã lưu tiến độ vào ${res.fileName}`);
                    } else if (res.mode === 'downloaded') {
                        if (feedbackEl) feedbackEl.textContent = `Đã tải ${res.fileName}`;
                        if (!silent) this.showToast(`Đã lưu tệp ${res.fileName}`);
                    } else if (res.mode === 'needs_gesture') {
                        if (feedbackEl) feedbackEl.textContent = `Chạm nút dưới để ghi vào ${res.fileName}`;
                    } else {
                        if (feedbackEl) feedbackEl.textContent = 'Đã lưu trên trình duyệt';
                    }
                } catch (err) {
                    if (err && err.name !== 'AbortError') {
                        if (feedbackEl) feedbackEl.textContent = 'Chưa ghi được ra tệp';
                        if (!silent) this.showToast('Không thể ghi tệp tiến độ!');
                    }
                }
            }

            bindEvents() {
                // Event delegation cho toàn bộ lưới (chỉ 1 listener duy nhất thay vì 49 listener)
                this.gridEl.addEventListener('pointerdown', (e) => {
                    const btnEl = e.target.closest('.schulte-cell');
                    if (!btnEl) return;
                    e.preventDefault();
                    const cell = this.cellMap.get(btnEl.dataset.cellId);
                    if (cell) this.onCellTap(cell, btnEl);
                });

                // Nút tải gói mã nguồn tách file (.zip)
                document.getElementById('btn-download-zip')?.addEventListener('click', () => {
                    if (typeof window.downloadSeparatedSourceZip === 'function') {
                        window.downloadSeparatedSourceZip();
                        this.showToast('Đã tạo & tải gói schulte-web.zip');
                    }
                });

                // Nút Start / Pause / Resume
                this.btnStartPause.addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.vibrate(12);
                    this.toggleStartPause();
                });

                document.getElementById('btn-resume-overlay').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.vibrate(12);
                    if (this.status === 'paused') this.resumeGame();
                });

                document.getElementById('btn-reset').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.vibrate(10);
                    this.newGame();
                });

                document.getElementById('btn-play-again').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.vibrate(12);
                    this.newGame();
                });

                // Tự động tạm dừng nếu chuyển tab / ẩn ứng dụng
                document.addEventListener('visibilitychange', () => {
                    if (document.hidden && this.status === 'playing') {
                        this.pauseGame();
                    }
                });

                // Quản lý file trên Header
                document.getElementById('btn-file-manager').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    if (this.status === 'playing') this.pauseGame();
                    this.openStartupModal();
                });

                // Sự kiện trong Startup Modal
                document.getElementById('btn-close-startup').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.startupModal.classList.add('hidden');
                });

                document.getElementById('btn-startup-continue-primary').addEventListener('click', async () => {
                    if (this.fileMgr.activeHandle) {
                        try {
                            const text = await this.fileMgr.readFromStoredHandle();
                            if (text) {
                                this.store.importAndMergeJSON(text, true);
                                this.updateStreakHUD();
                                this.updateBestHUD();
                                this.updateLinkedFileUI();
                                this.startupModal.classList.add('hidden');
                                this.showToast(`Đã tự động nạp: ${this.fileMgr.activeFileName}`);
                                return;
                            }
                        } catch (_) {
                            this.showToast('Vui lòng chọn lại tệp tiến độ trên máy');
                            await this.handleOpenOldFileFlow(true);
                            return;
                        }
                    }
                    this.startupModal.classList.add('hidden');
                    if (this.store.data.totalGames > 0) {
                        this.showToast(`Tiếp tục tiến độ (${this.store.data.totalGames} ván)`);
                    }
                });

                document.getElementById('btn-startup-open-file').addEventListener('click', () => {
                    this.handleOpenOldFileFlow(true);
                });

                document.getElementById('btn-startup-fresh').addEventListener('pointerdown', async (e) => {
                    e.preventDefault();
                    this.store.reset();
                    await this.fileMgr.saveHandleToIDB(null);
                    this.updateStreakHUD();
                    this.updateBestHUD();
                    this.updateLinkedFileUI();
                    this.startupModal.classList.add('hidden');
                    this.showToast('Đã tạo phiên luyện tập mới');
                });

                // Nút Lưu tiến độ 1 chạm sau mỗi ván
                document.getElementById('btn-save-auto-file').addEventListener('click', () => {
                    this.handleAutoSaveToFile(false);
                });

                // Âm thanh
                document.getElementById('btn-sound').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.audio.enabled = !this.audio.enabled;
                    document.getElementById('icon-sound-on').classList.toggle('hidden', !this.audio.enabled);
                    document.getElementById('icon-sound-off').classList.toggle('hidden', this.audio.enabled);
                });

                // Chọn chế độ
                document.querySelectorAll('.mode-btn').forEach(btn => {
                    btn.addEventListener('pointerdown', (e) => {
                        e.preventDefault();
                        const newMode = btn.dataset.mode;
                        if (newMode === this.mode) return;
                        this.vibrate(8);
                        this.mode = newMode;
                        this.syncDockUI();
                        this.newGame();
                    });
                });

                // Chọn kích thước lưới
                document.querySelectorAll('.size-btn').forEach(btn => {
                    btn.addEventListener('pointerdown', (e) => {
                        e.preventDefault();
                        const newSize = parseInt(btn.dataset.size, 10);
                        if (newSize === this.size) return;
                        this.vibrate(8);
                        this.size = newSize;
                        this.syncDockUI();
                        this.newGame();
                    });
                });

                // 3 Tùy chọn thị giác
                document.getElementById('btn-opt-dot').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.showCenterDot = !this.showCenterDot;
                    this.syncDockUI();
                });

                document.getElementById('btn-opt-dim').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    this.dimSolved = !this.dimSolved;
                    this.syncDockUI();
                    this.renderGrid();
                });

                const toggleNext = (e) => {
                    e.preventDefault();
                    if (this.mode === 'shapes' || this.mode === 'colors') {
                        this.showToast('Chế độ Hình/Màu luôn hiển thị mục tiêu NEXT');
                        return;
                    }
                    this.showNextTarget = !this.showNextTarget;
                    this.syncDockUI();
                    this.updateTargetHUD();
                };
                document.getElementById('btn-opt-next').addEventListener('pointerdown', toggleNext);
                document.getElementById('btn-toggle-target').addEventListener('pointerdown', toggleNext);

                // Modal Thống kê
                document.getElementById('btn-stats').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    if (this.status === 'playing') this.pauseGame();
                    document.getElementById('stats-filter-mode').value = this.mode;
                    document.getElementById('stats-filter-size').value = String(this.size);
                    this.clearConfirmPending = false;
                    document.getElementById('btn-clear-data').textContent = 'Xóa dữ liệu';
                    this.renderStatsModal();
                    document.getElementById('modal-stats').classList.remove('hidden');
                });

                document.getElementById('btn-close-stats').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    document.getElementById('modal-stats').classList.add('hidden');
                });

                document.getElementById('stats-filter-mode').addEventListener('change', () => this.renderStatsModal());
                document.getElementById('stats-filter-size').addEventListener('change', () => this.renderStatsModal());

                document.getElementById('btn-export-json').addEventListener('click', async () => {
                    await this.handleAutoSaveToFile(false);
                    this.renderStatsModal();
                });

                document.getElementById('btn-stats-open-file').addEventListener('click', async () => {
                    await this.handleOpenOldFileFlow(false);
                    this.renderStatsModal();
                });

                document.getElementById('btn-clear-data').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    const btn = e.currentTarget;
                    if (!this.clearConfirmPending) {
                        this.clearConfirmPending = true;
                        btn.textContent = 'Chạm lại để xác nhận';
                        setTimeout(() => {
                            this.clearConfirmPending = false;
                            btn.textContent = 'Xóa dữ liệu';
                        }, 3000);
                    } else {
                        this.store.reset();
                        this.clearConfirmPending = false;
                        btn.textContent = 'Xóa dữ liệu';
                        this.updateStreakHUD();
                        this.updateBestHUD();
                        this.renderStatsModal();
                        this.showToast('Đã xóa toàn bộ lịch sử cục bộ');
                    }
                });

                // Modal Hướng dẫn
                document.getElementById('btn-help').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    if (this.status === 'playing') this.pauseGame();
                    document.getElementById('modal-help').classList.remove('hidden');
                });

                document.getElementById('btn-close-help').addEventListener('pointerdown', (e) => {
                    e.preventDefault();
                    document.getElementById('modal-help').classList.add('hidden');
                });
            }

            syncDockUI() {
                document.querySelectorAll('.mode-btn').forEach(btn => {
                    const active = btn.dataset.mode === this.mode;
                    btn.classList.toggle('wada-primary-bg', active);
                    btn.classList.toggle('border-transparent', active);
                    btn.classList.toggle('wada-surface', !active);
                    btn.classList.toggle('wada-border', !active);
                });

                document.querySelectorAll('.size-btn').forEach(btn => {
                    const active = parseInt(btn.dataset.size, 10) === this.size;
                    btn.classList.toggle('wada-accent-bg', active);
                    btn.classList.toggle('border-transparent', active);
                    btn.classList.toggle('wada-surface', !active);
                    btn.classList.toggle('wada-border', !active);
                });

                const applyOpt = (id, active) => {
                    const el = document.getElementById(id);
                    el.classList.toggle('wada-primary-bg', active);
                    el.classList.toggle('border-transparent', active);
                    el.classList.toggle('wada-surface', !active);
                    el.classList.toggle('wada-border', !active);
                };

                applyOpt('btn-opt-dot', this.showCenterDot);
                applyOpt('btn-opt-dim', this.dimSolved);
                applyOpt('btn-opt-next', this.showNextTarget || this.mode === 'shapes' || this.mode === 'colors');
                this.dotEl.classList.toggle('hidden', !this.showCenterDot);
                this.updateBestHUD();
            }

            syncStartPauseButton() {
                if (this.status === 'playing' || this.status === 'memorizing' || this.status === 'countdown') {
                    this.iconPlay.classList.add('hidden');
                    this.iconPause.classList.remove('hidden');
                    this.labelStartPause.textContent = this.status === 'countdown' ? 'Đếm...' : 'Tạm dừng';
                    this.btnStartPause.classList.remove('wada-accent-bg');
                    this.btnStartPause.classList.add('wada-primary-bg');
                } else if (this.status === 'paused') {
                    this.iconPlay.classList.remove('hidden');
                    this.iconPause.classList.add('hidden');
                    this.labelStartPause.textContent = 'Tiếp tục';
                    this.btnStartPause.classList.remove('wada-primary-bg');
                    this.btnStartPause.classList.add('wada-accent-bg');
                } else {
                    this.iconPlay.classList.remove('hidden');
                    this.iconPause.classList.add('hidden');
                    this.labelStartPause.textContent = 'Bắt đầu';
                    this.btnStartPause.classList.remove('wada-primary-bg');
                    this.btnStartPause.classList.add('wada-accent-bg');
                }
            }

            toggleStartPause() {
                if (this.status === 'idle') {
                    this.startCountdown(() => {
                        if (this.mode === 'memory') {
                            this.startMemorize();
                        } else {
                            this.startPlaying();
                        }
                    });
                } else if (this.status === 'countdown') {
                    this.stopTimers();
                    this.countdownOverlay.classList.add('hidden');
                    this.status = 'idle';
                    this.syncStartPauseButton();
                } else if (this.status === 'playing') {
                    this.pauseGame();
                } else if (this.status === 'paused') {
                    this.resumeGame();
                } else if (this.status === 'finished') {
                    this.newGame();
                }
            }

            startCountdown(onComplete) {
                this.stopTimers();
                this.status = 'countdown';
                this.syncStartPauseButton();
                this.pauseOverlay.classList.add('hidden');
                this.countdownOverlay.classList.remove('hidden');

                let count = 3;
                const renderCount = (val) => {
                    this.countdownNumberEl.textContent = val;
                    this.countdownNumberEl.classList.remove('countdown-pop');
                    void this.countdownNumberEl.offsetWidth;
                    this.countdownNumberEl.classList.add('countdown-pop');
                };

                renderCount(count);
                this.audio.countdownTick(false);
                this.vibrate(10);

                this.countdownTimer = setInterval(() => {
                    count--;
                    if (count > 0) {
                        renderCount(count);
                        this.audio.countdownTick(false);
                        this.vibrate(10);
                    } else {
                        clearInterval(this.countdownTimer);
                        this.countdownTimer = null;
                        this.countdownOverlay.classList.add('hidden');
                        this.audio.countdownTick(true);
                        this.vibrate(16);
                        onComplete();
                    }
                }, 750);
            }

            pauseGame() {
                if (this.status !== 'playing') return;
                this.accumulatedMs += performance.now() - this.lastResumeTs;
                if (this.rafTimer) cancelAnimationFrame(this.rafTimer);
                this.rafTimer = null;
                this.status = 'paused';
                this.pauseOverlay.classList.remove('hidden');
                this.syncStartPauseButton();
            }

            resumeGame() {
                if (this.status !== 'paused') return;
                this.pauseOverlay.classList.add('hidden');
                this.startCountdown(() => {
                    this.startPlaying();
                });
            }

            shuffle(arr) {
                for (let i = arr.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [arr[i], arr[j]] = [arr[j], arr[i]];
                }
                return arr;
            }

            excelLabel(idx) {
                let n = idx;
                let s = '';
                while (n >= 0) {
                    s = String.fromCharCode(65 + (n % 26)) + s;
                    n = Math.floor(n / 26) - 1;
                }
                return s;
            }

            buildBoard() {
                const total = this.size * this.size;
                this.cells = [];
                this.sequence = [];

                if (this.mode === 'gorbov') {
                    // Xanh chàm tăng dần (1..ceil), Đỏ chu sa giảm dần (floor..1) xen kẽ
                    const primaryCount = Math.ceil(total / 2);
                    const accentCount = Math.floor(total / 2);
                    for (let i = 1; i <= primaryCount; i++) {
                        this.cells.push({ id: `P_${i}`, label: String(i), variant: 'primary', solved: false });
                    }
                    for (let i = 1; i <= accentCount; i++) {
                        this.cells.push({ id: `A_${i}`, label: String(i), variant: 'accent', solved: false });
                    }
                    let pIdx = 1;
                    let aIdx = accentCount;
                    while (this.sequence.length < total) {
                        if (pIdx <= primaryCount) this.sequence.push(`P_${pIdx++}`);
                        if (aIdx >= 1) this.sequence.push(`A_${aIdx--}`);
                    }
                    this.shuffle(this.cells);
                } else if (this.mode === 'shapes') {
                    const pool = [];
                    SHAPE_CATALOG.forEach((sh) => {
                        pool.push({ id: `S_P_${sh.key}`, shape: sh, colorVariant: 'primary', solved: false });
                        pool.push({ id: `S_A_${sh.key}`, shape: sh, colorVariant: 'accent', solved: false });
                    });
                    this.shuffle(pool);
                    this.cells = pool.slice(0, total);
                    const targetOrder = [...this.cells];
                    this.shuffle(targetOrder);
                    this.sequence = targetOrder.map(c => c.id);
                } else if (this.mode === 'colors') {
                    const palette = generateDistinctPalette(total);
                    this.cells = palette.map(p => ({
                        id: p.id,
                        hex: p.hex,
                        isLight: p.isLight,
                        solved: false
                    }));
                    const targetOrder = [...this.cells];
                    this.shuffle(targetOrder);
                    this.sequence = targetOrder.map(c => c.id);
                } else if (this.mode === 'alphabet') {
                    for (let i = 0; i < total; i++) {
                        const lbl = this.excelLabel(i);
                        this.cells.push({ id: `L_${i}`, label: lbl, variant: 'normal', solved: false });
                        this.sequence.push(`L_${i}`);
                    }
                    this.shuffle(this.cells);
                } else if (this.mode === 'reverse') {
                    for (let i = total; i >= 1; i--) {
                        this.cells.push({ id: `N_${i}`, label: String(i), variant: 'normal', solved: false });
                        this.sequence.push(`N_${i}`);
                    }
                    this.shuffle(this.cells);
                } else {
                    // classic | shuffle | memory
                    for (let i = 1; i <= total; i++) {
                        this.cells.push({ id: `N_${i}`, label: String(i), variant: 'normal', solved: false });
                        this.sequence.push(`N_${i}`);
                    }
                    this.shuffle(this.cells);
                }

                // Lập chỉ mục O(1) theo cell.id để tối ưu tốc độ tra cứu khi chạm nhanh
                this.cellMap = new Map(this.cells.map(c => [c.id, c]));
            }

            stopTimers() {
                if (this.rafTimer) cancelAnimationFrame(this.rafTimer);
                if (this.memTimer) clearInterval(this.memTimer);
                if (this.countdownTimer) clearInterval(this.countdownTimer);
                this.rafTimer = null;
                this.memTimer = null;
                this.countdownTimer = null;
            }

            newGame() {
                this.stopTimers();
                this.stepIdx = 0;
                this.errors = 0;
                this.accumulatedMs = 0;
                this.lastResumeTs = 0;
                this.status = 'idle';

                this.hudTimerEl.innerHTML = `00.00<span class="text-xs font-semibold opacity-60">s</span>`;
                this.hudErrorsEl.textContent = '0';
                this.countdownOverlay.classList.add('hidden');
                this.pauseOverlay.classList.add('hidden');
                this.resultOverlay.classList.add('hidden');
                this.memWrapper.classList.add('hidden');

                this.buildBoard();
                this.updateTargetHUD();
                this.renderGrid();
                this.syncStartPauseButton();
            }

            startMemorize() {
                this.stopTimers();
                this.status = 'memorizing';
                this.syncStartPauseButton();
                this.renderGrid();

                const durationMs = Math.max(2500, this.size * 900);
                const startTs = performance.now();
                this.memWrapper.classList.remove('hidden');

                this.memTimer = setInterval(() => {
                    const elapsed = performance.now() - startTs;
                    const remain = Math.max(0, durationMs - elapsed);
                    const pct = (remain / durationMs) * 100;
                    this.memProgress.style.width = `${pct}%`;
                    this.memCountdownText.textContent = `${(remain / 1000).toFixed(1)}s`;

                    if (remain <= 0) {
                        clearInterval(this.memTimer);
                        this.memTimer = null;
                        this.memWrapper.classList.add('hidden');
                        this.startPlaying();
                        this.renderGrid();
                    }
                }, 50);
            }

            startPlaying() {
                this.status = 'playing';
                this.lastResumeTs = performance.now();
                this.syncStartPauseButton();

                const tick = () => {
                    if (this.status !== 'playing') return;
                    const totalMs = this.accumulatedMs + (performance.now() - this.lastResumeTs);
                    const sec = (totalMs / 1000).toFixed(2).padStart(5, '0');
                    this.hudTimerEl.innerHTML = `${sec}<span class="text-xs font-semibold opacity-60">s</span>`;
                    this.rafTimer = requestAnimationFrame(tick);
                };
                this.rafTimer = requestAnimationFrame(tick);
            }

            updateTargetHUD() {
                const isVisualMode = this.mode === 'shapes' || this.mode === 'colors';
                if (!this.showNextTarget && !isVisualMode) {
                    this.hudTargetEl.innerHTML = `<span class="opacity-40">••</span>`;
                    return;
                }
                if (this.stepIdx >= this.sequence.length) {
                    this.hudTargetEl.innerHTML = `<span>✓</span>`;
                    return;
                }
                const target = this.cellMap.get(this.sequence[this.stepIdx]);
                if (!target) return;

                if (this.mode === 'colors') {
                    this.hudTargetEl.innerHTML = `
                        <span class="inline-block w-8 h-5 rounded-md border border-black/20 shadow-2xs" style="background-color: ${target.hex};"></span>
                    `;
                } else if (this.mode === 'shapes') {
                    this.hudTargetEl.innerHTML = renderShapeSVG(target.shape, target.colorVariant, 'w-6 h-6');
                } else if (target.variant === 'accent') {
                    this.hudTargetEl.innerHTML = `<span class="wada-accent-text">${target.label}</span>`;
                } else {
                    this.hudTargetEl.innerHTML = `<span>${target.label}</span>`;
                }
            }

            renderGrid() {
                this.gridEl.style.gridTemplateColumns = `repeat(${this.size}, minmax(0, 1fr))`;
                this.gridEl.style.gridTemplateRows = `repeat(${this.size}, minmax(0, 1fr))`;
                this.gridEl.innerHTML = '';

                const fontSizeMap = {
                    3: 'text-3xl sm:text-4xl',
                    4: 'text-2xl sm:text-3xl',
                    5: 'text-xl sm:text-2xl',
                    6: 'text-base sm:text-xl',
                    7: 'text-sm sm:text-base'
                };
                const shapeSizeMap = {
                    3: 'w-11 h-11',
                    4: 'w-9 h-9',
                    5: 'w-7 h-7 sm:w-8 sm:h-8',
                    6: 'w-6 h-6',
                    7: 'w-5 h-5'
                };

                const fontCls = fontSizeMap[this.size] || 'text-xl';
                const shapeSizeCls = shapeSizeMap[this.size] || 'w-7 h-7';
                const frag = document.createDocumentFragment();

                this.cells.forEach((cell) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.dataset.cellId = cell.id;

                    const shouldDim = cell.solved && this.dimSolved;
                    const hideLabel = this.mode === 'memory' && this.status === 'playing' && !cell.solved;

                    let cls = `schulte-cell font-mono-num ${fontCls}`;
                    if (this.mode === 'gorbov' && !shouldDim) {
                        cls += cell.variant === 'accent' ? ' gorbov-accent' : ' gorbov-primary';
                    }
                    if (shouldDim) {
                        cls += ' solved-dim';
                    }
                    btn.className = cls;

                    if (hideLabel) {
                        btn.textContent = '';
                    } else if (this.mode === 'colors') {
                        btn.style.backgroundColor = shouldDim ? '' : cell.hex;
                        btn.style.borderColor = shouldDim ? 'transparent' : 'rgba(29, 53, 87, 0.28)';
                        btn.innerHTML = shouldDim ? '' : `<span class="w-2.5 h-2.5 rounded-full ${cell.isLight ? 'bg-black/15' : 'bg-white/20'}"></span>`;
                    } else if (this.mode === 'shapes') {
                        btn.innerHTML = renderShapeSVG(cell.shape, cell.colorVariant, shapeSizeCls);
                    } else {
                        btn.textContent = cell.label;
                    }

                    frag.appendChild(btn);
                });

                this.gridEl.appendChild(frag);
            }

            onCellTap(cell, btnEl) {
                if (this.status === 'finished' || this.status === 'memorizing' || this.status === 'paused' || this.status === 'countdown') return;

                // Nếu ở chế độ chờ (idle), chạm thẳng ô đầu tiên sẽ tự động chạy ngay
                if (this.status === 'idle') {
                    if (this.mode === 'memory') {
                        this.startMemorize();
                        return;
                    }
                    this.startPlaying();
                }

                const expectedId = this.sequence[this.stepIdx];
                if (cell.id === expectedId) {
                    cell.solved = true;
                    this.stepIdx++;
                    this.vibrate(10);
                    this.audio.tap(this.stepIdx / this.sequence.length);

                    if (this.stepIdx >= this.sequence.length) {
                        this.finishGame();
                        return;
                    }

                    this.updateTargetHUD();

                    if (this.mode === 'shuffle') {
                        this.shuffle(this.cells);
                        this.renderGrid();
                    } else if (this.mode === 'memory') {
                        this.renderGrid();
                    } else if (this.dimSolved) {
                        btnEl.style.backgroundColor = '';
                        btnEl.style.borderColor = '';
                        btnEl.innerHTML = '';
                        btnEl.classList.remove('gorbov-primary', 'gorbov-accent');
                        btnEl.classList.add('solved-dim');
                    }
                } else {
                    if (cell.solved) return;
                    this.errors++;
                    this.hudErrorsEl.textContent = String(this.errors);
                    this.vibrate([25, 30, 25]);
                    this.audio.error();
                    btnEl.classList.remove('cell-error');
                    void btnEl.offsetWidth;
                    btnEl.classList.add('cell-error');
                }
            }

            finishGame() {
                this.accumulatedMs += performance.now() - this.lastResumeTs;
                this.stopTimers();
                this.status = 'finished';
                this.syncStartPauseButton();
                this.audio.win();
                this.vibrate([20, 40, 25]);

                const elapsed = Math.max(0.01, this.accumulatedMs / 1000);
                const totalSteps = this.sequence.length;
                const accuracy = Math.round((totalSteps / (totalSteps + this.errors)) * 100);
                const evalRes = evaluatePerformance(this.mode, this.size, elapsed);

                const { isNewBest, best } = this.store.recordGame({
                    mode: this.mode,
                    size: this.size,
                    time: Number(elapsed.toFixed(2)),
                    errors: this.errors,
                    accuracy,
                    tier: evalRes.name
                });

                this.updateStreakHUD();
                this.updateBestHUD();
                this.updateTargetHUD();

                this.hudTimerEl.innerHTML = `${elapsed.toFixed(2)}<span class="text-xs font-semibold opacity-60">s</span>`;
                document.getElementById('result-time').textContent = `${elapsed.toFixed(2)}s`;
                document.getElementById('result-tier-name').textContent = evalRes.name;
                document.getElementById('result-next-milestone').textContent = evalRes.nextText;
                document.getElementById('result-accuracy').textContent = `${accuracy}%`;
                document.getElementById('result-errors').textContent = String(this.errors);
                document.getElementById('result-best').textContent = `${best.toFixed(2)}s`;
                document.getElementById('result-record-badge').classList.toggle('hidden', !isNewBest);
                this.updateLinkedFileUI();

                // Tô sáng thanh 5 bậc
                const bars = document.getElementById('result-tier-bars').children;
                for (let i = 0; i < bars.length; i++) {
                    bars[i].className = i < evalRes.level
                        ? 'h-1.5 rounded-full wada-accent-bg'
                        : 'h-1.5 rounded-full bg-black/10';
                }

                // Tự động ghi đè tệp cũ nếu đã được cấp quyền trước đó
                this.handleAutoSaveToFile(true);
                this.resultOverlay.classList.remove('hidden');
            }

            renderStatsModal() {
                const filterMode = document.getElementById('stats-filter-mode').value;
                const filterSize = parseInt(document.getElementById('stats-filter-size').value, 10);
                const history = this.store.data.history || [];
                const filtered = history.filter(h => h.mode === filterMode && h.size === filterSize);

                // Cập nhật 4 thẻ tổng quan
                document.getElementById('stat-total-games').textContent = String(this.store.data.totalGames || 0);
                document.getElementById('stat-streak').textContent = `${this.store.getActiveStreak()}d`;

                const best = this.store.getBest(filterMode, filterSize);
                document.getElementById('stat-best-time').textContent = best !== null ? `${best.toFixed(2)}s` : '--';

                if (filtered.length > 0) {
                    const avg = filtered.reduce((sum, item) => sum + item.time, 0) / filtered.length;
                    document.getElementById('stat-avg-time').textContent = `${avg.toFixed(2)}s`;
                } else {
                    document.getElementById('stat-avg-time').textContent = '--';
                }

                // Vẽ biểu đồ đường xu hướng 15 lượt gần nhất
                const chartEl = document.getElementById('stats-chart-container');
                const recent = filtered.slice(0, 15).reverse();
                if (recent.length < 2) {
                    chartEl.innerHTML = `<span class="text-xs opacity-50 font-semibold">Cần ít nhất 2 ván ở chế độ này để vẽ biểu đồ</span>`;
                } else {
                    const w = 320;
                    const h = 96;
                    const padX = 14;
                    const padY = 14;
                    const times = recent.map(r => r.time);
                    const minT = Math.min(...times);
                    const maxT = Math.max(...times);
                    const range = Math.max(0.5, maxT - minT);

                    const pts = recent.map((item, idx) => {
                        const x = padX + (idx / (recent.length - 1)) * (w - padX * 2);
                        const y = h - padY - ((maxT - item.time) / range) * (h - padY * 2);
                        return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), t: item.time };
                    });

                    const polyPoints = pts.map(p => `${p.x},${p.y}`).join(' ');
                    const circles = pts.map((p, idx) => {
                        const isLast = idx === pts.length - 1;
                        return `<circle cx="${p.x}" cy="${p.y}" r="${isLast ? 4 : 2.8}" fill="${isLast ? '#D94E34' : '#1D3557'}"/>`;
                    }).join('');

                    chartEl.innerHTML = `
                        <svg viewBox="0 0 ${w} ${h}" class="w-full h-full overflow-visible">
                            <line x1="${padX}" y1="${padY}" x2="${w - padX}" y2="${padY}" stroke="rgba(29,53,87,0.1)" stroke-dasharray="3 3"/>
                            <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="rgba(29,53,87,0.1)" stroke-dasharray="3 3"/>
                            <polyline fill="none" stroke="#1D3557" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${polyPoints}"/>
                            ${circles}
                            <text x="${padX}" y="${padY - 4}" font-size="9" fill="#1D3557" opacity="0.6" class="font-mono-num">${minT.toFixed(1)}s</text>
                            <text x="${padX}" y="${h - 2}" font-size="9" fill="#1D3557" opacity="0.6" class="font-mono-num">${maxT.toFixed(1)}s</text>
                        </svg>
                    `;
                }

                // Hiển thị bảng 5 mốc đánh giá cấp bậc
                const benchEl = document.getElementById('stats-benchmarks-list');
                const tiers = getBenchmarks(filterMode, filterSize);
                const bestTierName = best !== null ? evaluatePerformance(filterMode, filterSize, best).name : null;

                benchEl.innerHTML = tiers.map((t, idx) => {
                    const isAchieved = bestTierName === t.name;
                    const rangeText = t.maxSec === Infinity
                        ? `> ${tiers[idx - 1].maxSec.toFixed(1)}s`
                        : `≤ ${t.maxSec.toFixed(1)}s`;
                    return `
                        <div class="flex items-center justify-between px-2.5 py-1.5 rounded-xl ${isAchieved ? 'wada-primary-bg font-bold' : 'bg-black/[0.03]'}">
                            <span class="flex items-center gap-1.5">
                                <span class="font-mono-num text-[10px] opacity-70">Bậc ${t.level}</span>
                                <span>${t.name}</span>
                            </span>
                            <span class="font-mono-num font-bold">${rangeText}</span>
                        </div>
                    `;
                }).join('');

                // Hiển thị lịch sử gần đây
                const histEl = document.getElementById('stats-history-list');
                const list = filtered.slice(0, 20);
                if (list.length === 0) {
                    histEl.innerHTML = `<div class="text-center py-3 opacity-50">Chưa có ván nào ở chế độ này</div>`;
                } else {
                    histEl.innerHTML = list.map(item => {
                        const d = new Date(item.ts);
                        const dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                        return `
                            <div class="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/[0.03]">
                                <div class="flex items-center gap-2 min-w-0">
                                    <span class="font-mono-num font-extrabold">${item.time.toFixed(2)}s</span>
                                    <span class="text-[10px] px-1.5 py-0.5 rounded-md wada-surface border font-bold truncate">${item.tier || ''}</span>
                                </div>
                                <div class="flex items-center gap-2 text-[10px] opacity-65 shrink-0 font-mono-num">
                                    <span>${item.errors} err</span>
                                    <span>${dateStr}</span>
                                </div>
                            </div>
                        `;
                    }).join('');
                }
            }
        }

window.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) window.lucide.createIcons();
    window.schulteApp = new SchulteApp();
});
