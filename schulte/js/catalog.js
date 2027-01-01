// Danh mục hình học, bảng màu & hệ thống xếp hạng 5 cấp bậc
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
