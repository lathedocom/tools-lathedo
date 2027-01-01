// Lưu trữ tiến độ cục bộ & JSON
class ProgressStore {
            constructor() {
                this.key = 'schulte_pro_wada148_v2';
                this.data = this.load();
            }

            defaultData() {
                return {
                    version: 2,
                    totalGames: 0,
                    bests: {},
                    history: [],
                    streak: { count: 0, lastDate: null }
                };
            }

            load() {
                try {
                    const raw = localStorage.getItem(this.key);
                    if (!raw) return this.defaultData();
                    const parsed = JSON.parse(raw);
                    return {
                        ...this.defaultData(),
                        ...parsed,
                        bests: parsed.bests || {},
                        history: Array.isArray(parsed.history) ? parsed.history : [],
                        streak: parsed.streak || { count: 0, lastDate: null }
                    };
                } catch (_) {
                    return this.defaultData();
                }
            }

            save() {
                try {
                    localStorage.setItem(this.key, JSON.stringify(this.data));
                } catch (_) {}
            }

            reset() {
                this.data = this.defaultData();
                this.save();
            }

            todayStr() {
                const d = new Date();
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
            }

            yesterdayStr() {
                const d = new Date();
                d.setDate(d.getDate() - 1);
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
            }

            getActiveStreak() {
                const { count, lastDate } = this.data.streak;
                if (!lastDate) return 0;
                const today = this.todayStr();
                const yest = this.yesterdayStr();
                if (lastDate === today || lastDate === yest) return count;
                return 0;
            }

            updateStreakOnPlay() {
                const today = this.todayStr();
                const yest = this.yesterdayStr();
                const { lastDate, count } = this.data.streak;
                if (lastDate === today) return;
                if (lastDate === yest) {
                    this.data.streak = { count: count + 1, lastDate: today };
                } else {
                    this.data.streak = { count: 1, lastDate: today };
                }
            }

            recordGame({ mode, size, time, errors, accuracy, tier }) {
                const k = `${mode}_${size}`;
                const prevBest = this.data.bests[k];
                const isNewBest = prevBest === undefined || time < prevBest;
                if (isNewBest) this.data.bests[k] = time;

                this.data.totalGames += 1;
                this.updateStreakOnPlay();

                this.data.history.unshift({
                    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    ts: Date.now(),
                    mode,
                    size,
                    time,
                    errors,
                    accuracy,
                    tier
                });

                // Giữ tối đa 500 bản ghi gần nhất
                if (this.data.history.length > 500) {
                    this.data.history = this.data.history.slice(0, 500);
                }
                this.save();
                return { isNewBest, best: this.data.bests[k] };
            }

            getBest(mode, size) {
                return this.data.bests[`${mode}_${size}`] ?? null;
            }

            exportJSON() {
                return JSON.stringify({
                    ...this.data,
                    exportedAt: new Date().toISOString()
                }, null, 2);
            }

            importAndMergeJSON(jsonText, replace = true) {
                const parsed = JSON.parse(jsonText);
                if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.history)) {
                    throw new Error('Invalid JSON structure');
                }
                if (replace) {
                    this.data = {
                        ...this.defaultData(),
                        ...parsed,
                        bests: parsed.bests || {},
                        history: parsed.history || [],
                        streak: parsed.streak || { count: 0, lastDate: null }
                    };
                }
                this.save();
            }
        }
