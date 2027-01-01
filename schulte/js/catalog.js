// Bộ icon SVG nội bộ, danh mục hình học, bảng màu & hệ thống xếp hạng 5 cấp bậc
const ICON_PATHS = {
  "grid-3x3": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M3 9h18M3 15h18M9 3v18M15 3v18\"/>",
  "flame": "<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>",
  "folder-sync": "<path d=\"M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v.5\"/><path d=\"M12 10v4h4\"/><path d=\"m12 14 1.535-1.605a5 5 0 0 1 8 1.5\"/><path d=\"M22 22v-4h-4\"/><path d=\"m22 18-1.535 1.605a5 5 0 0 1-8-1.5\"/>",
  "package": "<path d=\"m7.5 4.27 9 5.15\"/><path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/><path d=\"m3.3 7 8.7 5 8.7-5\"/><path d=\"M12 22V12\"/>",
  "volume-2": "<polygon points=\"11 5 6 9 2 9 2 15 6 15 11 19 11 5\"/><path d=\"M15.54 8.46a5 5 0 0 1 0 7.07\"/><path d=\"M19.07 4.93a10 10 0 0 1 0 14.14\"/>",
  "volume-x": "<polygon points=\"11 5 6 9 2 9 2 15 6 15 11 19 11 5\"/><line x1=\"22\" x2=\"16\" y1=\"9\" y2=\"15\"/><line x1=\"16\" x2=\"22\" y1=\"9\" y2=\"15\"/>",
  "bar-chart-3": "<path d=\"M3 3v18h18\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>",
  "help-circle": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>",
  "crosshair": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"22\" x2=\"18\" y1=\"12\" y2=\"12\"/><line x1=\"6\" x2=\"2\" y1=\"12\" y2=\"12\"/><line x1=\"12\" x2=\"12\" y1=\"6\" y2=\"2\"/><line x1=\"12\" x2=\"12\" y1=\"22\" y2=\"18\"/>",
  "play": "<polygon points=\"6 3 20 12 6 21 6 3\"/>",
  "pause": "<rect width=\"4\" height=\"16\" x=\"6\" y=\"4\"/><rect width=\"4\" height=\"16\" x=\"14\" y=\"4\"/>",
  "rotate-ccw": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>",
  "eye": "<path d=\"M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "hard-drive-download": "<path d=\"M12 2v8\"/><path d=\"m16 6-4 4-4-4\"/><rect width=\"20\" height=\"8\" x=\"2\" y=\"14\" rx=\"2\"/><path d=\"M6 18h.01\"/><path d=\"M10 18h.01\"/>",
  "save": "<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\"/><path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\"/><path d=\"M7 3v4a1 1 0 0 0 1 1h7\"/>",
  "arrow-up-0-1": "<path d=\"m3 8 4-4 4 4\"/><path d=\"M7 4v16\"/><rect x=\"15\" y=\"4\" width=\"4\" height=\"6\" ry=\"2\"/><path d=\"M17 20v-6h-2\"/><path d=\"M15 20h4\"/>",
  "arrow-down-1-0": "<path d=\"m3 16 4 4 4-4\"/><path d=\"M7 20V4\"/><path d=\"M17 10V4h-2\"/><path d=\"M15 10h4\"/><rect x=\"15\" y=\"14\" width=\"4\" height=\"6\" ry=\"2\"/>",
  "case-upper": "<path d=\"m3 15 4-8 4 8\"/><path d=\"M4 13h6\"/><path d=\"M15 11h4.5a2 2 0 0 1 0 4H15V7h4a2 2 0 0 1 0 4\"/>",
  "contrast": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 18a6 6 0 0 0 0-12v12z\"/>",
  "shapes": "<path d=\"M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><circle cx=\"17.5\" cy=\"17.5\" r=\"3.5\"/>",
  "palette": "<circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\"/><path d=\"M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z\"/>",
  "shuffle": "<path d=\"M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22\"/><path d=\"m18 2 4 4-4 4\"/><path d=\"M2 6h1.9c1.5 0 2.9.9 3.6 2.2\"/><path d=\"M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8\"/><path d=\"m18 14 4 4-4 4\"/>",
  "eye-off": "<path d=\"M9.88 9.88a3 3 0 1 0 4.24 4.24\"/><path d=\"M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68\"/><path d=\"M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61\"/><line x1=\"2\" x2=\"22\" y1=\"2\" y2=\"22\"/>",
  "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>",
  "ghost": "<path d=\"M9 10h.01\"/><path d=\"M15 10h.01\"/><path d=\"M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z\"/>",
  "trophy": "<path d=\"M6 9H4.5a2.5 2.5 0 0 1 0-5H6\"/><path d=\"M18 9h1.5a2.5 2.5 0 0 0 0-5H18\"/><path d=\"M4 22h16\"/><path d=\"M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22\"/><path d=\"M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22\"/><path d=\"M18 2H6v7a6 6 0 0 0 12 0V2Z\"/>",
  "x": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>",
  "folder-open": "<path d=\"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2\"/>",
  "book-open": "<path d=\"M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z\"/><path d=\"M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z\"/>",
  "timer": "<line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>",
  "history": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/><path d=\"M12 7v5l4 2\"/>",
  "file-json": "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1\"/><path d=\"M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1\"/>",
  "sparkles": "<path d=\"m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z\"/><path d=\"M5 3v4\"/><path d=\"M19 17v4\"/><path d=\"M3 5h4\"/><path d=\"M17 19h4\"/>",
  "check-circle-2": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>"
};

function renderIcons(root = document) {
            root.querySelectorAll('i[data-lucide]').forEach((el) => {
                const name = el.getAttribute('data-lucide');
                const inner = ICON_PATHS[name];
                if (!inner) return;
                const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                svg.setAttribute('viewBox', '0 0 24 24');
                svg.setAttribute('width', '16');
                svg.setAttribute('height', '16');
                svg.setAttribute('fill', 'none');
                svg.setAttribute('stroke', 'currentColor');
                svg.setAttribute('stroke-width', '2');
                svg.setAttribute('stroke-linecap', 'round');
                svg.setAttribute('stroke-linejoin', 'round');
                svg.setAttribute('data-lucide', name);
                if (el.id) svg.id = el.id;
                if (el.className) svg.setAttribute('class', el.className);
                svg.innerHTML = inner;
                el.replaceWith(svg);
            });
        }

const SHAPE_CATALOG = [
  {
    "key": "circle",
    "svg": "<circle cx=\"12\" cy=\"12\" r=\"7.5\" fill=\"currentColor\"/>"
  },
  {
    "key": "ring",
    "svg": "<circle cx=\"12\" cy=\"12\" r=\"7.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\"/>"
  },
  {
    "key": "square",
    "svg": "<rect x=\"5\" y=\"5\" width=\"14\" height=\"14\" rx=\"2\" fill=\"currentColor\"/>"
  },
  {
    "key": "sq_out",
    "svg": "<rect x=\"5\" y=\"5\" width=\"14\" height=\"14\" rx=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\"/>"
  },
  {
    "key": "tri_up",
    "svg": "<polygon points=\"12,4 20,19 4,19\" fill=\"currentColor\"/>"
  },
  {
    "key": "tri_dn",
    "svg": "<polygon points=\"4,5 20,5 12,20\" fill=\"currentColor\"/>"
  },
  {
    "key": "diamond",
    "svg": "<polygon points=\"12,3 21,12 12,21 3,12\" fill=\"currentColor\"/>"
  },
  {
    "key": "dia_out",
    "svg": "<polygon points=\"12,4 20,12 12,20 4,12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"/>"
  },
  {
    "key": "hex",
    "svg": "<polygon points=\"12,3 19.5,7.5 19.5,16.5 12,21 4.5,16.5 4.5,7.5\" fill=\"currentColor\"/>"
  },
  {
    "key": "star",
    "svg": "<polygon points=\"12,3 14.8,9 21,9.7 16.3,14 17.6,20.5 12,17.2 6.4,20.5 7.7,14 3,9.7 9.2,9\" fill=\"currentColor\"/>"
  },
  {
    "key": "plus",
    "svg": "<path d=\"M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z\" fill=\"currentColor\"/>"
  },
  {
    "key": "cross",
    "svg": "<path d=\"M6 6l12 12M18 6L6 18\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/>"
  },
  {
    "key": "moon",
    "svg": "<path d=\"M16.5 4.5A8 8 0 1 0 19.5 16.5A6.2 6.2 0 0 1 16.5 4.5Z\" fill=\"currentColor\"/>"
  },
  {
    "key": "heart",
    "svg": "<path d=\"M12 20s-7.5-4.8-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.2-7.5 10-7.5 10z\" fill=\"currentColor\"/>"
  },
  {
    "key": "bolt",
    "svg": "<polygon points=\"13,3 5,13 11,13 10,21 19,10 13,10\" fill=\"currentColor\"/>"
  },
  {
    "key": "drop",
    "svg": "<path d=\"M12 3.5C12 3.5 5.5 11 5.5 15a6.5 6.5 0 0 0 13 0c0-4-6.5-11.5-6.5-11.5z\" fill=\"currentColor\"/>"
  },
  {
    "key": "arrow_u",
    "svg": "<path d=\"M12 4l7 7h-4.5v9h-5v-9H5z\" fill=\"currentColor\"/>"
  },
  {
    "key": "arrow_r",
    "svg": "<path d=\"M20 12l-7 7v-4.5H4v-5h9V5z\" fill=\"currentColor\"/>"
  },
  {
    "key": "hourglass",
    "svg": "<polygon points=\"5,4 19,4 12,12 19,20 5,20 12,12\" fill=\"currentColor\"/>"
  },
  {
    "key": "semi_top",
    "svg": "<path d=\"M4 16a8 8 0 0 1 16 0z\" fill=\"currentColor\"/>"
  },
  {
    "key": "bars",
    "svg": "<rect x=\"4\" y=\"5\" width=\"16\" height=\"3.2\" rx=\"1.5\" fill=\"currentColor\"/><rect x=\"4\" y=\"10.4\" width=\"16\" height=\"3.2\" rx=\"1.5\" fill=\"currentColor\"/><rect x=\"4\" y=\"15.8\" width=\"16\" height=\"3.2\" rx=\"1.5\" fill=\"currentColor\"/>"
  },
  {
    "key": "bullseye",
    "svg": "<circle cx=\"12\" cy=\"12\" r=\"8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\"/><circle cx=\"12\" cy=\"12\" r=\"3.2\" fill=\"currentColor\"/>"
  },
  {
    "key": "pentagon",
    "svg": "<polygon points=\"12,3 20.5,9.5 17.2,19.5 6.8,19.5 3.5,9.5\" fill=\"currentColor\"/>"
  },
  {
    "key": "clover",
    "svg": "<circle cx=\"12\" cy=\"7.5\" r=\"3.5\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"16.5\" r=\"3.5\" fill=\"currentColor\"/><circle cx=\"7.5\" cy=\"12\" r=\"3.5\" fill=\"currentColor\"/><circle cx=\"16.5\" cy=\"12\" r=\"3.5\" fill=\"currentColor\"/>"
  },
  {
    "key": "shield",
    "svg": "<path d=\"M12 3l7.5 3v6c0 4.8-3.2 7.8-7.5 9-4.3-1.2-7.5-4.2-7.5-9V6z\" fill=\"currentColor\"/>"
  }
];

function renderShapeSVG(shape, colorVariant, sizeClass = 'w-8 h-8') {
            const colorCls = colorVariant === 'accent' ? 'wada-accent-text' : '';
            return `<svg viewBox="0 0 24 24" class="${sizeClass} ${colorCls} inline-block shrink-0" aria-hidden="true">${shape.svg}</svg>`;
        }

function generateDistinctPalette(count) {
            const tiers = [
                { s: 78, l: 48 }, // Rực rỡ chuẩn
                { s: 82, l: 28 }, // Đậm sâu
                { s: 72, l: 70 }, // Sáng pastel rõ nét
                { s: 45, l: 45 }  // Trầm trung tính
            ];
            const huesPerTier = Math.ceil(count / tiers.length);
            const palette = [];
            for (let t = 0; t < tiers.length; t++) {
                for (let h = 0; h < huesPerTier; h++) {
                    if (palette.length >= count) break;
                    const hue = Math.round((h * (360 / huesPerTier) + t * 17) % 360);
                    const { s, l } = tiers[t];
                    palette.push({
                        id: `C_${palette.length}`,
                        hex: `hsl(${hue}, ${s}%, ${l}%)`,
                        isLight: l > 62
                    });
                }
            }
            return palette;
        }

const MODE_LABELS = {
  "classic": "Tăng",
  "reverse": "Giảm",
  "alphabet": "Chữ",
  "gorbov": "2 Màu",
  "shapes": "Hình",
  "colors": "Màu",
  "shuffle": "Đảo",
  "memory": "Mù"
};
const MODE_MULTIPLIER = {
  "classic": 1,
  "reverse": 1.15,
  "alphabet": 1.25,
  "gorbov": 1.45,
  "shapes": 1.5,
  "colors": 1.55,
  "shuffle": 1.75,
  "memory": 1.85
};
const BASE_BENCHMARKS_BY_SIZE = {
  "3": {
    "grandmaster": 4.5,
    "master": 6.5,
    "good": 9,
    "fair": 13
  },
  "4": {
    "grandmaster": 10,
    "master": 14,
    "good": 19,
    "fair": 26
  },
  "5": {
    "grandmaster": 18,
    "master": 25,
    "good": 35,
    "fair": 48
  },
  "6": {
    "grandmaster": 32,
    "master": 44,
    "good": 60,
    "fair": 82
  },
  "7": {
    "grandmaster": 52,
    "master": 70,
    "good": 95,
    "fair": 128
  }
};

function getBenchmarks(mode, size) {
            const base = BASE_BENCHMARKS_BY_SIZE[size] || BASE_BENCHMARKS_BY_SIZE[5];
            const mult = MODE_MULTIPLIER[mode] || 1.0;
            const round1 = (v) => Math.round(v * mult * 10) / 10;
            return [
                { level: 5, name: 'Đại kiện tướng', maxSec: round1(base.grandmaster) },
                { level: 4, name: 'Cao thủ', maxSec: round1(base.master) },
                { level: 3, name: 'Tốt', maxSec: round1(base.good) },
                { level: 2, name: 'Khá', maxSec: round1(base.fair) },
                { level: 1, name: 'Tập sự', maxSec: Infinity }
            ];
        }

function evaluatePerformance(mode, size, elapsedSec) {
            const tiers = getBenchmarks(mode, size);
            for (let i = 0; i < tiers.length; i++) {
                if (elapsedSec <= tiers[i].maxSec) {
                    const current = tiers[i];
                    if (i === 0) {
                        return {
                            level: current.level,
                            name: current.name,
                            nextText: 'Đạt cấp bậc cao nhất!'
                        };
                    }
                    const nextTier = tiers[i - 1];
                    const diff = Math.max(0.01, elapsedSec - nextTier.maxSec).toFixed(2);
                    return {
                        level: current.level,
                        name: current.name,
                        nextText: `Giảm thêm ${diff}s để đạt ${nextTier.name}`
                    };
                }
            }
            return { level: 1, name: 'Tập sự', nextText: 'Tiếp tục luyện tập!' };
        }
