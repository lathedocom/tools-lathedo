/**
 * TextEffectManager (23 mẫu Chữ tượng thanh) & GraphicEffectManager
 * (Hiệu ứng Hành động & Chỉ dẫn sắc nét + Manga Screentone & Khung cảm xúc phân lớp chuẩn)
 */
class TextEffectManager {
  constructor() {
    this.presets = [
      // HÀNH ĐỘNG & VA CHẠM
      { id: 'boom', text: 'BÙM!', style: 'Nổ lớn', color: '#ff3b30', outline: '#111111', outline2: '#ffd60a', fontSize: 56, skew: -8, rotation: -6, bg: 'burst', useGradient: true, w: 240, h: 100 },
      { id: 'pow', text: 'BỐP!', style: 'Va chạm', color: '#ffd60a', outline: '#111111', outline2: '#ff3b30', fontSize: 54, skew: -10, rotation: 5, w: 230, h: 96 },
      { id: 'bang', text: 'ĐOÀNG!', style: 'Sắc cạnh', color: '#ff9500', outline: '#111111', outline2: '#ffffff', fontSize: 50, skew: -6, rotation: -4, useGradient: true, w: 260, h: 96 },
      { id: 'crash', text: 'RẦM!', style: 'Méo mạnh', color: '#ef4444', outline: '#000000', outline2: '#fde047', fontSize: 52, skew: -12, rotation: -8, w: 230, h: 96 },
      { id: 'smash', text: 'CHOANG!', style: 'Nổ vỡ', color: '#f97316', outline: '#111111', outline2: '#fef08a', fontSize: 46, skew: -10, rotation: -5, bg: 'burst', useGradient: true, w: 280, h: 100 },
      { id: 'slash', text: 'XOẸT!', style: 'Chém gió', color: '#e2e8f0', outline: '#0f172a', outline2: '#38bdf8', fontSize: 52, skew: -20, rotation: -7, useGradient: true, w: 240, h: 94 },
      { id: 'dash', text: 'VÚT!', style: 'Lao nhanh', color: '#38bdf8', outline: '#0c4a6e', outline2: '#bae6fd', fontSize: 50, skew: -22, rotation: -4, useGradient: true, w: 220, h: 92 },
      { id: 'whoosh', text: 'VÙÙ~', style: 'Tốc độ', color: '#38bdf8', outline: '#0f172a', outline2: '#e0f2fe', fontSize: 44, skew: -18, rotation: -3, w: 220, h: 88 },
      { id: 'clang', text: 'KENG!', style: 'Kim loại', color: '#f8fafc', outline: '#1e293b', outline2: '#facc15', fontSize: 48, skew: -10, rotation: 6, useGradient: true, w: 240, h: 94 },
      { id: 'crack', text: 'RẮC!', style: 'Nứt vỡ', color: '#fbbf24', outline: '#18181b', outline2: '#f87171', fontSize: 48, skew: -8, rotation: -5, w: 220, h: 92 },
      { id: 'splash', text: 'TÙM!', style: 'Rơi nước', color: '#0ea5e9', outline: '#082f49', outline2: '#e0f2fe', fontSize: 50, skew: -6, rotation: 3, useGradient: true, w: 220, h: 94 },
      { id: 'punch', text: 'BỤP!', style: 'Đấm mạnh', color: '#f43f5e', outline: '#111111', outline2: '#fde047', fontSize: 52, skew: -12, rotation: -6, bg: 'burst', w: 230, h: 98 },
      { id: 'thud', text: 'BỊCH', style: 'Chữ đậm', color: '#94a3b8', outline: '#0f172a', outline2: '#ffffff', fontSize: 48, skew: 0, rotation: 2, w: 220, h: 92 },
      { id: 'zap', text: 'XẸT!!', style: 'Tia điện', color: '#facc15', outline: '#1e3a8a', outline2: '#60a5fa', fontSize: 52, skew: -14, rotation: 6, useGradient: true, w: 230, h: 96 },
      { id: 'rumble', text: 'ẦM ẦM...', style: 'Rung chuyển', color: '#78716c', outline: '#111111', outline2: '#d6d3d1', fontSize: 42, skew: -4, rotation: -2, w: 270, h: 90 },
      { id: 'click', text: 'TÁCH', style: 'Gọn nhẹ', color: '#f8fafc', outline: '#111827', outline2: '#f5c518', fontSize: 36, skew: -4, rotation: 0, w: 190, h: 80 },
      { id: 'tap', text: 'CỘC!', style: 'Gõ cửa', color: '#a78bfa', outline: '#1e1b4b', outline2: '#ffffff', fontSize: 38, skew: -5, rotation: 4, w: 190, h: 82 },

      // CẢM XÚC & KHÔNG KHÍ
      { id: 'heartbeat', text: 'THÌNH THỊCH', style: 'Tim đập', color: '#fb7185', outline: '#4c0519', outline2: '#ffe4e6', fontSize: 34, skew: -6, rotation: -3, useGradient: true, w: 300, h: 84 },
      { id: 'huh', text: 'HẢ?!', style: 'Ngớ người', color: '#f59e0b', outline: '#1c1917', outline2: '#fef3c7', fontSize: 50, skew: -8, rotation: 7, w: 200, h: 92 },
      { id: 'snore', text: 'KHÒ...', style: 'Ngủ say', color: '#93c5fd', outline: '#1e3a8a', outline2: '#eff6ff', fontSize: 38, skew: -10, rotation: -6, w: 210, h: 82 },
      { id: 'sob', text: 'HIC...', style: 'Khóc nấc', color: '#60a5fa', outline: '#1e293b', outline2: '#e0f2fe', fontSize: 36, skew: -4, rotation: 3, w: 190, h: 80 },
      { id: 'sparkle-sfx', text: 'LẤP LÁNH~', style: 'Lung linh', color: '#fde047', outline: '#a16207', outline2: '#ffffff', fontSize: 34, skew: -8, rotation: -4, useGradient: true, w: 280, h: 84 },
      { id: 'shiver', text: 'RÙNG MÌNH...', style: 'Ớn lạnh', color: '#a5b4fc', outline: '#0f172a', outline2: '#312e81', fontSize: 32, skew: -5, rotation: -2, w: 300, h: 84 }
    ];
  }

  createSfxObject(presetId, x = 180, y = 180) {
    const p = this.presets.find(item => item.id === presetId) || this.presets[0];
    return {
      id: 'obj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: 'sfx',
      name: `Âm thanh: ${p.text}`,
      x, y,
      w: p.w || 240,
      h: p.h || 96,
      rotation: p.rotation || 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: p.text,
      sfxStyle: p.style,
      fontFamily: 'Impact, "Arial Black", "Be Vietnam Pro", sans-serif',
      fontSize: p.fontSize || 48,
      color: p.color,
      gradientEnd: p.outline2 || p.color,
      useGradient: !!p.useGradient,
      outlineColor: p.outline || '#111111',
      outlineWidth: 6,
      doubleOutlineColor: p.outline2 || '#ffffff',
      doubleOutlineWidth: 11,
      shadow: true,
      letterSpacing: 2,
      skew: p.skew || -8,
      bgShape: p.bg || 'none',
      bgColor: '#fff176'
    };
  }
}

class GraphicEffectManager {
  constructor() {
    this.effects = [
      // MANGA SCREENTONE & KHUNG CẢM XÚC (Mặc định nằm trên ảnh nền, dưới nhân vật)
      { id: 'tone-halftone-dots', group: 'SCREENTONE & CẢM XÚC', name: 'Chấm bi Halftone', color: '#111111', defaultOpacity: 0.45, defaultSize: [320, 260], fitPanel: true, defaultRole: 'bg-effect' },
      { id: 'tone-halftone-grad', group: 'SCREENTONE & CẢM XÚC', name: 'Halftone chuyển sắc', color: '#0f172a', defaultOpacity: 0.55, defaultSize: [320, 260], fitPanel: true, defaultRole: 'bg-effect' },
      { id: 'tone-crosshatch', group: 'SCREENTONE & CẢM XÚC', name: 'Sọc chéo Manga', color: '#111111', defaultOpacity: 0.4, defaultSize: [320, 260], fitPanel: true, defaultRole: 'bg-effect' },
      { id: 'tone-diagonal', group: 'SCREENTONE & CẢM XÚC', name: 'Sọc nghiêng đều', color: '#1e293b', defaultOpacity: 0.38, defaultSize: [320, 260], fitPanel: true, defaultRole: 'bg-effect' },
      { id: 'mood-vignette', group: 'SCREENTONE & CẢM XÚC', name: 'Tối góc kịch tính', color: '#090b10', defaultOpacity: 0.78, defaultSize: [340, 280], fitPanel: true, defaultRole: 'bg-effect' },
      { id: 'mood-flashback', group: 'SCREENTONE & CẢM XÚC', name: 'Khung mờ hồi tưởng', color: '#ffffff', defaultOpacity: 0.92, defaultSize: [340, 280], fitPanel: true, defaultRole: 'bg-effect' },
      { id: 'mood-gloom', group: 'SCREENTONE & CẢM XÚC', name: 'Đường u ám trầm cảm', color: '#1e293b', defaultOpacity: 0.75, defaultSize: [320, 220], fitPanel: true, defaultRole: 'bg-effect' },
      { id: 'mood-sparkle-shoujo', group: 'SCREENTONE & CẢM XÚC', name: 'Lung linh Shoujo', color: '#fde047', defaultOpacity: 0.85, defaultSize: [300, 240], fitPanel: true, defaultRole: 'bg-effect' },

      // HIỆU ỨNG HÀNH ĐỘNG & CHỈ DẪN (Mặc định nằm trên nhân vật)
      { id: 'speed-lines', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Đường tốc độ', color: '#111111', defaultSize: [300, 180], defaultRole: 'effect' },
      { id: 'motion-lines', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Vệt chuyển động', color: '#0f172a', defaultSize: [260, 150], defaultRole: 'effect' },
      { id: 'impact-burst', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Chớp va chạm', color: '#f59e0b', defaultSize: [210, 190], defaultRole: 'effect' },
      { id: 'star-burst', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Tia sao nổ', color: '#ef4444', defaultSize: [210, 190], defaultRole: 'effect' },
      { id: 'shockwave', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Sóng xung kích', color: '#38bdf8', defaultSize: [230, 180], defaultRole: 'effect' },
      { id: 'dust-cloud', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Đám bụi mù', color: '#e2e8f0', defaultSize: [240, 145], defaultRole: 'effect' },
      { id: 'smoke', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Làn khói', color: '#cbd5e1', defaultSize: [220, 175], defaultRole: 'effect' },
      { id: 'spark', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Tia sáng lóe', color: '#facc15', defaultSize: [140, 140], defaultRole: 'effect' },
      { id: 'focus-lines', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Tia tập trung', color: '#111111', defaultSize: [320, 240], fitPanel: true, defaultRole: 'effect' },
      { id: 'arrow', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Mũi tên chỉ dẫn', color: '#f5c518', defaultSize: [190, 110], defaultRole: 'effect' },
      { id: 'callout', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Khung chú thích', color: '#ef4444', defaultSize: [200, 120], defaultRole: 'effect' },
      { id: 'circle-highlight', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Vòng khoanh nhấn', color: '#ef4444', defaultSize: [180, 120], defaultRole: 'effect' },
      { id: 'underline', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Gạch chân nổi bật', color: '#f5c518', defaultSize: [220, 56], defaultRole: 'effect' },
      { id: 'deco-shape', group: 'HÀNH ĐỘNG & CHỈ DẪN', name: 'Hình trang trí', color: '#38bdf8', defaultSize: [150, 150], defaultRole: 'effect' }
    ];
  }

  createGfxObject(effectId, x = 160, y = 160) {
    const ef = this.effects.find(e => e.id === effectId) || this.effects[0];
    const [dw, dh] = ef.defaultSize || [220, 160];
    return {
      id: 'obj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: 'gfx',
      name: ef.name,
      effectId: ef.id,
      layerRole: ef.defaultRole || 'effect',
      x, y,
      w: dw,
      h: dh,
      rotation: 0,
      opacity: ef.defaultOpacity !== undefined ? ef.defaultOpacity : 0.95,
      visible: true,
      locked: false,
      color: ef.color,
      strokeColor: '#111111',
      strokeWidth: 2,
      density: 10
    };
  }

  // Deterministic pseudo-random helper so effects stay 100% consistent across renders & exports
  _rand(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  buildGfxSvgMarkup(obj, idPrefix = '') {
    const { effectId, w, h, color, strokeColor, strokeWidth } = obj;
    const cx = w / 2, cy = h / 2;
    const uid = `${idPrefix}gfx_${String(obj.id || effectId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const step = Math.max(4, Math.min(28, parseFloat(obj.density) || 10));
    const sw = Math.max(0.8, parseFloat(strokeWidth) || 1.8);

    switch (effectId) {
      // ==================== SCREENTONE & CẢM XÚC ====================
      case 'tone-halftone-dots': {
        const r = Math.max(1.2, step * 0.24).toFixed(2);
        return (
          `<defs>` +
          `<pattern id="${uid}_pat" width="${step}" height="${step}" patternUnits="userSpaceOnUse">` +
          `<circle cx="${(step * 0.25).toFixed(1)}" cy="${(step * 0.25).toFixed(1)}" r="${r}" fill="${color}"/>` +
          `<circle cx="${(step * 0.75).toFixed(1)}" cy="${(step * 0.75).toFixed(1)}" r="${r}" fill="${color}"/>` +
          `</pattern>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${uid}_pat)"/>`
        );
      }
      case 'tone-halftone-grad': {
        const r = Math.max(1.4, step * 0.28).toFixed(2);
        return (
          `<defs>` +
          `<pattern id="${uid}_pat" width="${step}" height="${step}" patternUnits="userSpaceOnUse">` +
          `<circle cx="${(step * 0.5).toFixed(1)}" cy="${(step * 0.5).toFixed(1)}" r="${r}" fill="${color}"/>` +
          `</pattern>` +
          `<linearGradient id="${uid}_fade" x1="0%" y1="0%" x2="0%" y2="100%">` +
          `<stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>` +
          `<stop offset="55%" stop-color="#ffffff" stop-opacity="0.5"/>` +
          `<stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>` +
          `</linearGradient>` +
          `<mask id="${uid}_mask"><rect x="0" y="0" width="${w}" height="${h}" fill="url(#${uid}_fade)"/></mask>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${uid}_pat)" mask="url(#${uid}_mask)"/>`
        );
      }
      case 'tone-crosshatch': {
        const lsw = Math.max(0.8, sw * 0.6).toFixed(2);
        return (
          `<defs>` +
          `<pattern id="${uid}_pat" width="${step}" height="${step}" patternUnits="userSpaceOnUse">` +
          `<path d="M 0 ${step} L ${step} 0 M 0 0 L ${step} ${step}" stroke="${color}" stroke-width="${lsw}"/>` +
          `</pattern>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${uid}_pat)"/>`
        );
      }
      case 'tone-diagonal': {
        const lsw = Math.max(0.8, sw * 0.65).toFixed(2);
        return (
          `<defs>` +
          `<pattern id="${uid}_pat" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
          `<line x1="0" y1="0" x2="0" y2="${step}" stroke="${color}" stroke-width="${lsw}"/>` +
          `</pattern>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${uid}_pat)"/>`
        );
      }
      case 'mood-vignette': {
        return (
          `<defs>` +
          `<radialGradient id="${uid}_vig" cx="50%" cy="50%" r="65%">` +
          `<stop offset="42%" stop-color="${color}" stop-opacity="0"/>` +
          `<stop offset="78%" stop-color="${color}" stop-opacity="0.48"/>` +
          `<stop offset="100%" stop-color="${color}" stop-opacity="0.96"/>` +
          `</radialGradient>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${uid}_vig)"/>`
        );
      }
      case 'mood-flashback': {
        const inset = Math.max(12, Math.min(w, h) * 0.14);
        const rx = Math.max(10, inset * 1.4);
        return (
          `<defs>` +
          `<filter id="${uid}_blur" x="-20%" y="-20%" width="140%" height="140%">` +
          `<feGaussianBlur stdDeviation="${Math.max(4, inset * 0.35).toFixed(1)}"/>` +
          `</filter>` +
          `<mask id="${uid}_fbm">` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>` +
          `<rect x="${inset}" y="${inset}" width="${Math.max(10, w - inset * 2)}" height="${Math.max(10, h - inset * 2)}" rx="${rx}" fill="#000000" filter="url(#${uid}_blur)"/>` +
          `</mask>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="${color}" mask="url(#${uid}_fbm)"/>`
        );
      }
      case 'mood-gloom': {
        const count = Math.max(12, Math.round(w / Math.max(5, step * 0.7)));
        let lines = '';
        for (let i = 0; i < count; i++) {
          const x = (w / count) * i + 2;
          const len = h * (0.42 + this._rand(i + 11) * 0.52);
          const halfW = (i % 3 === 0 ? 1.3 : 0.65);
          lines += `<polygon points="${(x - halfW).toFixed(1)},0 ${(x + halfW).toFixed(1)},0 ${x.toFixed(1)},${len.toFixed(1)}" fill="${color}" fill-opacity="${(0.55 + this._rand(i + 3) * 0.4).toFixed(2)}"/>`;
        }
        return (
          `<defs>` +
          `<linearGradient id="${uid}_gf" x1="0%" y1="0%" x2="0%" y2="100%">` +
          `<stop offset="0%" stop-color="${color}" stop-opacity="0.58"/>` +
          `<stop offset="52%" stop-color="${color}" stop-opacity="0.14"/>` +
          `<stop offset="100%" stop-color="${color}" stop-opacity="0"/>` +
          `</linearGradient>` +
          `</defs>` +
          `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${uid}_gf)"/>${lines}`
        );
      }
      case 'mood-sparkle-shoujo': {
        const spots = [
          [0.14, 0.2, 16], [0.82, 0.18, 22], [0.24, 0.78, 20],
          [0.86, 0.72, 15], [0.52, 0.14, 12], [0.1, 0.52, 11], [0.74, 0.44, 14]
        ];
        const circles = spots.map(([px, py, r]) =>
          `<circle cx="${(w * px).toFixed(1)}" cy="${(h * py).toFixed(1)}" r="${r}" fill="${color}" fill-opacity="0.28" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.2"/>`
        ).join('');
        const stars = [[0.18, 0.22, 13], [0.84, 0.24, 16], [0.78, 0.78, 13], [0.28, 0.72, 11]].map(([px, py, s]) => {
          const sx = w * px, sy = h * py;
          const q = s * 0.16;
          return `<path d="M ${sx} ${sy - s} Q ${sx + q} ${sy - q} ${sx + s} ${sy} Q ${sx + q} ${sy + q} ${sx} ${sy + s} Q ${sx - q} ${sy + q} ${sx - s} ${sy} Q ${sx - q} ${sy - q} ${sx} ${sy - s} Z" fill="#ffffff" stroke="${color}" stroke-width="1"/>`;
        }).join('');
        return circles + stars;
      }

      // ==================== HÀNH ĐỘNG & CHỈ DẪN (VẼ LẠI CHÂN THỰC) ====================
      case 'speed-lines': {
        // Manga tapered horizontal speed needles: dense near top/bottom edges, lighter in center
        const count = 24;
        let needles = '';
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count;
          const edgeFactor = Math.abs(t - 0.5) * 2; // 0 at center, 1 at top/bottom
          const jitterY = (this._rand(i * 3 + 1) - 0.5) * (h / count) * 0.7;
          const y = Math.max(2, Math.min(h - 2, t * h + jitterY));
          const thick = (0.7 + edgeFactor * 2.2 + this._rand(i * 5 + 2) * 1.4) * (sw / 2);
          const fromLeft = i % 2 === 0;
          const startX = fromLeft ? 0 : w * (0.04 + this._rand(i + 7) * 0.24);
          const endX = fromLeft ? w * (0.68 + this._rand(i + 13) * 0.32) : w;
          const midX = startX + (endX - startX) * (fromLeft ? 0.22 : 0.78);
          const op = (0.35 + edgeFactor * 0.55).toFixed(2);
          needles += `<polygon points="${startX.toFixed(1)},${(y - (fromLeft ? thick : 0)).toFixed(1)} ${midX.toFixed(1)},${(y - thick * 0.65).toFixed(1)} ${endX.toFixed(1)},${(y - (fromLeft ? 0 : thick)).toFixed(1)} ${midX.toFixed(1)},${(y + thick * 0.65).toFixed(1)} ${startX.toFixed(1)},${(y + (fromLeft ? thick : 0)).toFixed(1)}" fill="${color}" fill-opacity="${op}"/>`;
        }
        return needles;
      }

      case 'motion-lines': {
        // Sleek tapered curved motion swooshes with fading gradient tails
        const defs =
          `<defs>` +
          `<linearGradient id="${uid}_ml" x1="0%" y1="50%" x2="100%" y2="50%">` +
          `<stop offset="0%" stop-color="${color}" stop-opacity="0"/>` +
          `<stop offset="45%" stop-color="${color}" stop-opacity="0.72"/>` +
          `<stop offset="100%" stop-color="${color}" stop-opacity="0.96"/>` +
          `</linearGradient>` +
          `</defs>`;
        const tracks = [
          [0.06, 0.22, 0.94, 0.18, -0.14, 3.2, 0.92],
          [0.14, 0.36, 0.86, 0.33, -0.11, 2.0, 0.75],
          [0.02, 0.50, 0.98, 0.48, -0.13, 4.2, 1.00],
          [0.18, 0.65, 0.92, 0.63, -0.10, 2.4, 0.80],
          [0.08, 0.80, 0.84, 0.79, -0.09, 3.0, 0.88]
        ];
        const swooshes = tracks.map(([x1r, y1r, x2r, y2r, lift, thickness, op]) => {
          const x1 = w * x1r, y1 = h * y1r;
          const x2 = w * x2r, y2 = h * y2r;
          const qx = (x1 + x2) * 0.52;
          const qy = (y1 + y2) * 0.5 + h * lift;
          const t = thickness * Math.max(0.7, sw / 2);
          return `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${qx.toFixed(1)} ${(qy - t).toFixed(1)} ${x2.toFixed(1)} ${(y2 - t * 0.25).toFixed(1)} L ${x2.toFixed(1)} ${(y2 + t * 0.25).toFixed(1)} Q ${qx.toFixed(1)} ${(qy + t * 0.75).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="url(#${uid}_ml)" opacity="${op}"/>`;
        }).join('');
        return defs + swooshes;
      }

      case 'impact-burst':
      case 'star-burst': {
        // 2-layer asymmetric dynamic manga burst + glowing radial core + flying debris rays
        const isImpact = effectId === 'impact-burst';
        const spikes = isImpact ? 15 : 11;
        const outerPts = [];
        const innerPts = [];
        let debris = '';

        for (let i = 0; i < spikes * 2; i++) {
          const jitterAng = (this._rand(i * 7 + 5) - 0.5) * 0.14;
          const a = (i * Math.PI) / spikes + jitterAng;
          const isTip = i % 2 === 0;
          const rOut = isTip
            ? (isImpact ? 0.42 + this._rand(i + 1) * 0.08 : 0.44 + this._rand(i + 2) * 0.06)
            : (isImpact ? 0.16 + this._rand(i + 3) * 0.07 : 0.20 + this._rand(i + 4) * 0.06);
          const rIn = rOut * (isTip ? 0.62 : 0.58);
          outerPts.push(`${(cx + Math.cos(a) * w * rOut).toFixed(1)},${(cy + Math.sin(a) * h * rOut).toFixed(1)}`);
          innerPts.push(`${(cx + Math.cos(a + 0.08) * w * rIn).toFixed(1)},${(cy + Math.sin(a + 0.08) * h * rIn).toFixed(1)}`);

          if (isTip && i % 4 === 0) {
            const d1 = rOut + 0.03;
            const d2 = Math.min(0.5, rOut + 0.085);
            const sx = cx + Math.cos(a) * w * d1;
            const sy = cy + Math.sin(a) * h * d1;
            const ex = cx + Math.cos(a) * w * d2;
            const ey = cy + Math.sin(a) * h * d2;
            debris += `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${strokeColor}" stroke-width="${Math.max(1.5, sw)}" stroke-linecap="round"/>`;
          }
        }
        return (
          `<defs>` +
          `<radialGradient id="${uid}_ib" cx="50%" cy="50%" r="52%">` +
          `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>` +
          `<stop offset="48%" stop-color="${color}" stop-opacity="1"/>` +
          `<stop offset="100%" stop-color="${color}" stop-opacity="0.92"/>` +
          `</radialGradient>` +
          `</defs>` +
          `<polygon points="${outerPts.join(' ')}" fill="url(#${uid}_ib)" stroke="${strokeColor}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<polygon points="${innerPts.join(' ')}" fill="#ffffff" fill-opacity="0.72"/>` +
          debris
        );
      }

      case 'shockwave': {
        // Variable-thickness eccentric shockwave ring + crisp ripple + energy arcs
        const rx1 = w * 0.44, ry1 = h * 0.42;
        const rx2 = w * 0.36, ry2 = h * 0.34;
        const defs =
          `<defs>` +
          `<radialGradient id="${uid}_sw" cx="50%" cy="50%" r="50%">` +
          `<stop offset="55%" stop-color="${color}" stop-opacity="0"/>` +
          `<stop offset="82%" stop-color="${color}" stop-opacity="0.32"/>` +
          `<stop offset="100%" stop-color="${color}" stop-opacity="0"/>` +
          `</radialGradient>` +
          `</defs>`;
        // Outer crescent-weighted ring via evenodd two slightly offset ellipses
        const ringPath =
          `M ${(cx - rx1).toFixed(1)} ${cy.toFixed(1)} ` +
          `A ${rx1.toFixed(1)} ${ry1.toFixed(1)} 0 1 0 ${(cx + rx1).toFixed(1)} ${cy.toFixed(1)} ` +
          `A ${rx1.toFixed(1)} ${ry1.toFixed(1)} 0 1 0 ${(cx - rx1).toFixed(1)} ${cy.toFixed(1)} Z ` +
          `M ${(cx - rx2 + w * 0.025).toFixed(1)} ${(cy - h * 0.015).toFixed(1)} ` +
          `A ${rx2.toFixed(1)} ${ry2.toFixed(1)} 0 1 1 ${(cx + rx2 + w * 0.025).toFixed(1)} ${(cy - h * 0.015).toFixed(1)} ` +
          `A ${rx2.toFixed(1)} ${ry2.toFixed(1)} 0 1 1 ${(cx - rx2 + w * 0.025).toFixed(1)} ${(cy - h * 0.015).toFixed(1)} Z`;

        let streaks = '';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + 0.15;
          const rA = 0.27 + (i % 2) * 0.04;
          const rB = 0.47;
          streaks += `<line x1="${(cx + Math.cos(a) * w * rA).toFixed(1)}" y1="${(cy + Math.sin(a) * h * rA).toFixed(1)}" x2="${(cx + Math.cos(a) * w * rB).toFixed(1)}" y2="${(cy + Math.sin(a) * h * rB).toFixed(1)}" stroke="${color}" stroke-width="${(i % 2 === 0 ? 1.8 : 1.1)}" stroke-linecap="round" opacity="0.72"/>`;
        }
        return (
          defs +
          `<ellipse cx="${cx}" cy="${cy}" rx="${(w * 0.48).toFixed(1)}" ry="${(h * 0.46).toFixed(1)}" fill="url(#${uid}_sw)"/>` +
          `<path d="${ringPath}" fill="${color}" fill-rule="evenodd" fill-opacity="0.88"/>` +
          `<ellipse cx="${cx}" cy="${cy}" rx="${(w * 0.25).toFixed(1)}" ry="${(h * 0.23).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${Math.max(1.5, sw * 0.85)}" stroke-dasharray="16 7 5 7" opacity="0.85"/>` +
          streaks
        );
      }

      case 'dust-cloud': {
        // Organic billowy comic dust cloud silhouette + soft shading + swirling speed puffs
        const defs =
          `<defs>` +
          `<linearGradient id="${uid}_dc" x1="0%" y1="0%" x2="0%" y2="100%">` +
          `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>` +
          `<stop offset="55%" stop-color="${color}" stop-opacity="0.96"/>` +
          `<stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.22"/>` +
          `</linearGradient>` +
          `</defs>`;
        const cloudD =
          `M ${(w * 0.16).toFixed(1)} ${(h * 0.82).toFixed(1)} ` +
          `C ${(w * 0.04).toFixed(1)} ${(h * 0.82).toFixed(1)}, ${(w * 0.03).toFixed(1)} ${(h * 0.56).toFixed(1)}, ${(w * 0.16).toFixed(1)} ${(h * 0.52).toFixed(1)} ` +
          `C ${(w * 0.14).toFixed(1)} ${(h * 0.30).toFixed(1)}, ${(w * 0.34).toFixed(1)} ${(h * 0.20).toFixed(1)}, ${(w * 0.45).toFixed(1)} ${(h * 0.30).toFixed(1)} ` +
          `C ${(w * 0.52).toFixed(1)} ${(h * 0.12).toFixed(1)}, ${(w * 0.76).toFixed(1)} ${(h * 0.16).toFixed(1)}, ${(w * 0.78).toFixed(1)} ${(h * 0.38).toFixed(1)} ` +
          `C ${(w * 0.94).toFixed(1)} ${(h * 0.40).toFixed(1)}, ${(w * 0.96).toFixed(1)} ${(h * 0.74).toFixed(1)}, ${(w * 0.80).toFixed(1)} ${(h * 0.82).toFixed(1)} ` +
          `Q ${(w * 0.64).toFixed(1)} ${(h * 0.90).toFixed(1)} ${(w * 0.48).toFixed(1)} ${(h * 0.84).toFixed(1)} ` +
          `Q ${(w * 0.30).toFixed(1)} ${(h * 0.90).toFixed(1)} ${(w * 0.16).toFixed(1)} ${(h * 0.82).toFixed(1)} Z`;
        const swirls =
          `<path d="M ${(w * 0.28).toFixed(1)} ${(h * 0.64).toFixed(1)} C ${(w * 0.32).toFixed(1)} ${(h * 0.48).toFixed(1)}, ${(w * 0.48).toFixed(1)} ${(h * 0.48).toFixed(1)}, ${(w * 0.46).toFixed(1)} ${(h * 0.62).toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${(sw * 0.7).toFixed(1)}" stroke-linecap="round" opacity="0.45"/>` +
          `<path d="M ${(w * 0.58).toFixed(1)} ${(h * 0.54).toFixed(1)} C ${(w * 0.64).toFixed(1)} ${(h * 0.42).toFixed(1)}, ${(w * 0.76).toFixed(1)} ${(h * 0.46).toFixed(1)}, ${(w * 0.72).toFixed(1)} ${(h * 0.60).toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${(sw * 0.7).toFixed(1)}" stroke-linecap="round" opacity="0.45"/>` +
          `<circle cx="${(w * 0.08).toFixed(1)}" cy="${(h * 0.36).toFixed(1)}" r="${Math.min(w, h) * 0.055}" fill="${color}" stroke="${strokeColor}" stroke-width="${(sw * 0.75).toFixed(1)}"/>` +
          `<circle cx="${(w * 0.91).toFixed(1)}" cy="${(h * 0.28).toFixed(1)}" r="${Math.min(w, h) * 0.045}" fill="${color}" stroke="${strokeColor}" stroke-width="${(sw * 0.75).toFixed(1)}"/>`;
        return defs + `<path d="${cloudD}" fill="${color}" stroke="${strokeColor}" stroke-width="${sw}" stroke-linejoin="round"/><path d="${cloudD}" fill="url(#${uid}_dc)" opacity="0.65"/>` + swirls;
      }

      case 'smoke': {
        // Rising organic smoke plume with soft vertical fade & curling inner wisps
        const defs =
          `<defs>` +
          `<linearGradient id="${uid}_sm" x1="0%" y1="100%" x2="0%" y2="0%">` +
          `<stop offset="0%" stop-color="${color}" stop-opacity="0.92"/>` +
          `<stop offset="65%" stop-color="${color}" stop-opacity="0.58"/>` +
          `<stop offset="100%" stop-color="${color}" stop-opacity="0.12"/>` +
          `</linearGradient>` +
          `</defs>`;
        const plumeD =
          `M ${(w * 0.42).toFixed(1)} ${(h * 0.94).toFixed(1)} ` +
          `C ${(w * 0.24).toFixed(1)} ${(h * 0.86).toFixed(1)}, ${(w * 0.16).toFixed(1)} ${(h * 0.64).toFixed(1)}, ${(w * 0.30).toFixed(1)} ${(h * 0.52).toFixed(1)} ` +
          `C ${(w * 0.14).toFixed(1)} ${(h * 0.42).toFixed(1)}, ${(w * 0.18).toFixed(1)} ${(h * 0.16).toFixed(1)}, ${(w * 0.42).toFixed(1)} ${(h * 0.14).toFixed(1)} ` +
          `C ${(w * 0.54).toFixed(1)} ${(h * 0.04).toFixed(1)}, ${(w * 0.82).toFixed(1)} ${(h * 0.10).toFixed(1)}, ${(w * 0.80).toFixed(1)} ${(h * 0.32).toFixed(1)} ` +
          `C ${(w * 0.92).toFixed(1)} ${(h * 0.44).toFixed(1)}, ${(w * 0.84).toFixed(1)} ${(h * 0.66).toFixed(1)}, ${(w * 0.68).toFixed(1)} ${(h * 0.70).toFixed(1)} ` +
          `C ${(w * 0.72).toFixed(1)} ${(h * 0.84).toFixed(1)}, ${(w * 0.56).toFixed(1)} ${(h * 0.96).toFixed(1)}, ${(w * 0.42).toFixed(1)} ${(h * 0.94).toFixed(1)} Z`;
        const wisps =
          `<path d="M ${(w * 0.48).toFixed(1)} ${(h * 0.84).toFixed(1)} C ${(w * 0.38).toFixed(1)} ${(h * 0.70).toFixed(1)}, ${(w * 0.58).toFixed(1)} ${(h * 0.56).toFixed(1)}, ${(w * 0.46).toFixed(1)} ${(h * 0.40).toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${(sw * 0.7).toFixed(1)}" stroke-linecap="round" opacity="0.38"/>` +
          `<path d="M ${(w * 0.62).toFixed(1)} ${(h * 0.56).toFixed(1)} C ${(w * 0.72).toFixed(1)} ${(h * 0.44).toFixed(1)}, ${(w * 0.64).toFixed(1)} ${(h * 0.26).toFixed(1)}, ${(w * 0.52).toFixed(1)} ${(h * 0.24).toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${(sw * 0.65).toFixed(1)}" stroke-linecap="round" opacity="0.32"/>`;
        return defs + `<path d="${plumeD}" fill="url(#${uid}_sm)" stroke="${strokeColor}" stroke-width="${(sw * 0.75).toFixed(1)}" stroke-opacity="0.48"/>` + wisps;
      }

      case 'spark': {
        // Razor-sharp curved 4-point glint with soft glowing halo + companion sparkles
        const defs =
          `<defs>` +
          `<radialGradient id="${uid}_sp" cx="50%" cy="50%" r="50%">` +
          `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>` +
          `<stop offset="38%" stop-color="${color}" stop-opacity="0.55"/>` +
          `<stop offset="100%" stop-color="${color}" stop-opacity="0"/>` +
          `</radialGradient>` +
          `</defs>`;
        const star = (sx, sy, rx, ry, fillVal, strokeVal, stw) => {
          const qx = rx * 0.14, qy = ry * 0.14;
          return `<path d="M ${sx} ${(sy - ry).toFixed(1)} Q ${(sx + qx).toFixed(1)} ${(sy - qy).toFixed(1)} ${(sx + rx).toFixed(1)} ${sy} Q ${(sx + qx).toFixed(1)} ${(sy + qy).toFixed(1)} ${sx} ${(sy + ry).toFixed(1)} Q ${(sx - qx).toFixed(1)} ${(sy + qy).toFixed(1)} ${(sx - rx).toFixed(1)} ${sy} Q ${(sx - qx).toFixed(1)} ${(sy - qy).toFixed(1)} ${sx} ${(sy - ry).toFixed(1)} Z" fill="${fillVal}" stroke="${strokeVal}" stroke-width="${stw}" stroke-linejoin="round"/>`;
        };
        const diagRays =
          `<line x1="${(cx - w * 0.22).toFixed(1)}" y1="${(cy - h * 0.22).toFixed(1)}" x2="${(cx + w * 0.22).toFixed(1)}" y2="${(cy + h * 0.22).toFixed(1)}" stroke="${color}" stroke-width="${Math.max(1.2, sw * 0.75)}" stroke-linecap="round" opacity="0.8"/>` +
          `<line x1="${(cx + w * 0.22).toFixed(1)}" y1="${(cy - h * 0.22).toFixed(1)}" x2="${(cx - w * 0.22).toFixed(1)}" y2="${(cy + h * 0.22).toFixed(1)}" stroke="${color}" stroke-width="${Math.max(1.2, sw * 0.75)}" stroke-linecap="round" opacity="0.8"/>`;
        return (
          defs +
          `<ellipse cx="${cx}" cy="${cy}" rx="${(w * 0.44).toFixed(1)}" ry="${(h * 0.44).toFixed(1)}" fill="url(#${uid}_sp)"/>` +
          diagRays +
          star(cx, cy, w * 0.46, h * 0.46, color, strokeColor, (sw * 0.7).toFixed(1)) +
          star(cx, cy, w * 0.26, h * 0.26, '#ffffff', 'none', 0) +
          star(w * 0.80, h * 0.22, w * 0.12, h * 0.12, '#ffffff', color, 1) +
          star(w * 0.20, h * 0.76, w * 0.09, h * 0.09, '#ffffff', color, 1)
        );
      }

      case 'focus-lines': {
        // Authentic manga beta-flash tapered radial triangles framing an open elliptical center
        const count = 42;
        const maxR = Math.hypot(w, h) * 0.62;
        let rays = '';
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (this._rand(i * 3 + 2) - 0.5) * 0.05;
          const innerScale = 0.27 + this._rand(i * 5 + 1) * 0.14;
          const halfAng = (0.010 + this._rand(i * 7 + 4) * 0.022) * (sw / 2);
          const tx = cx + Math.cos(a) * (w * innerScale);
          const ty = cy + Math.sin(a) * (h * innerScale);
          const b1x = cx + Math.cos(a - halfAng) * maxR;
          const b1y = cy + Math.sin(a - halfAng) * maxR;
          const b2x = cx + Math.cos(a + halfAng) * maxR;
          const b2y = cy + Math.sin(a + halfAng) * maxR;
          rays += `<polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${b1x.toFixed(1)},${b1y.toFixed(1)} ${b2x.toFixed(1)},${b2y.toFixed(1)}" fill="${color}" fill-opacity="${(0.62 + (i % 3 === 0 ? 0.34 : 0.12)).toFixed(2)}"/>`;
        }
        return `<g clip-path="url(#${uid}_flclip)"><defs><clipPath id="${uid}_flclip"><rect x="0" y="0" width="${w}" height="${h}"/></clipPath></defs>${rays}</g>`;
      }

      case 'arrow': {
        // Smooth curved editorial arrow (Vox-style tapered shaft + clean arrowhead)
        const shaft =
          `M ${(w * 0.06).toFixed(1)} ${(h * 0.76).toFixed(1)} ` +
          `Q ${(w * 0.36).toFixed(1)} ${(h * 0.18).toFixed(1)} ${(w * 0.80).toFixed(1)} ${(h * 0.42).toFixed(1)}`;
        const head =
          `M ${(w * 0.66).toFixed(1)} ${(h * 0.22).toFixed(1)} ` +
          `L ${(w * 0.90).toFixed(1)} ${(h * 0.44).toFixed(1)} ` +
          `L ${(w * 0.63).toFixed(1)} ${(h * 0.62).toFixed(1)}`;
        const thick = Math.max(4, Math.min(w, h) * 0.085);
        return (
          `<path d="${shaft}" fill="none" stroke="${strokeColor}" stroke-width="${(thick + sw * 2).toFixed(1)}" stroke-linecap="round" opacity="0.85"/>` +
          `<path d="${head}" fill="none" stroke="${strokeColor}" stroke-width="${(thick + sw * 2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>` +
          `<path d="${shaft}" fill="none" stroke="${color}" stroke-width="${thick.toFixed(1)}" stroke-linecap="round"/>` +
          `<path d="${head}" fill="none" stroke="${color}" stroke-width="${thick.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`
        );
      }

      case 'callout': {
        // Sleek rounded editorial callout tag with soft shadow and clean curved tail
        const r = Math.min(18, h * 0.22);
        const bh = h * 0.74;
        const body =
          `M ${r + 6} 6 L ${w - r - 6} 6 Q ${w - 6} 6 ${w - 6} ${r + 6} ` +
          `L ${w - 6} ${bh - r} Q ${w - 6} ${bh} ${w - r - 6} ${bh} ` +
          `L ${w * 0.38} ${bh} Q ${w * 0.28} ${h * 0.86} ${w * 0.18} ${h - 6} ` +
          `Q ${w * 0.24} ${bh + 2} ${w * 0.24} ${bh} ` +
          `L ${r + 6} ${bh} Q 6 ${bh} 6 ${bh - r} L 6 ${r + 6} Q 6 6 ${r + 6} 6 Z`;
        return (
          `<path d="${body}" transform="translate(3 4)" fill="rgba(0,0,0,0.22)"/>` +
          `<path d="${body}" fill="${color}" stroke="${strokeColor}" stroke-width="${sw}" stroke-linejoin="round"/>` +
          `<line x1="${(r + 12).toFixed(1)}" y1="14" x2="${(w - r - 12).toFixed(1)}" y2="14" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.32"/>`
        );
      }

      case 'circle-highlight': {
        // Organic hand-drawn marker loop with slight overlap like a real red pen
        const padX = w * 0.08, padY = h * 0.1;
        const loop1 =
          `M ${(w * 0.62).toFixed(1)} ${(padY * 1.15).toFixed(1)} ` +
          `C ${(w * 0.16).toFixed(1)} ${(padY * 0.5).toFixed(1)}, ${(padX * 0.6).toFixed(1)} ${(h * 0.36).toFixed(1)}, ${(padX * 1.1).toFixed(1)} ${(h * 0.58).toFixed(1)} ` +
          `C ${(padX * 1.6).toFixed(1)} ${(h * 0.88).toFixed(1)}, ${(w * 0.62).toFixed(1)} ${(h - padY * 0.6).toFixed(1)}, ${(w - padX * 0.9).toFixed(1)} ${(h * 0.64).toFixed(1)} ` +
          `C ${(w - padX * 0.3).toFixed(1)} ${(h * 0.34).toFixed(1)}, ${(w * 0.82).toFixed(1)} ${(padY * 0.9).toFixed(1)}, ${(w * 0.44).toFixed(1)} ${(padY * 1.55).toFixed(1)}`;
        const penW = Math.max(3.5, sw * 2.1);
        return (
          `<path d="${loop1}" fill="none" stroke="${color}" stroke-width="${penW.toFixed(1)}" stroke-linecap="round" opacity="0.92"/>` +
          `<path d="${loop1}" fill="none" stroke="${color}" stroke-width="${(penW * 0.45).toFixed(1)}" stroke-linecap="round" transform="translate(1.5 -1.2)" opacity="0.45"/>`
        );
      }

      case 'underline': {
        // Organic tapered highlighter/brush underline stroke
        const midY = h * 0.55;
        const ribbon =
          `M ${(w * 0.03).toFixed(1)} ${(midY + h * 0.14).toFixed(1)} ` +
          `Q ${(w * 0.48).toFixed(1)} ${(midY - h * 0.34).toFixed(1)} ${(w * 0.97).toFixed(1)} ${(midY + h * 0.04).toFixed(1)} ` +
          `Q ${(w * 0.48).toFixed(1)} ${(midY - h * 0.06).toFixed(1)} ${(w * 0.03).toFixed(1)} ${(midY + h * 0.24).toFixed(1)} Z`;
        const subStroke =
          `M ${(w * 0.14).toFixed(1)} ${(midY + h * 0.24).toFixed(1)} ` +
          `Q ${(w * 0.52).toFixed(1)} ${(midY + h * 0.02).toFixed(1)} ${(w * 0.88).toFixed(1)} ${(midY + h * 0.16).toFixed(1)}`;
        return (
          `<path d="${ribbon}" fill="${color}" opacity="0.92"/>` +
          `<path d="${subStroke}" fill="none" stroke="${color}" stroke-width="${Math.max(2, h * 0.07).toFixed(1)}" stroke-linecap="round" opacity="0.58"/>`
        );
      }

      default: {
        // Clean layered editorial geometric badge
        const r = Math.min(w, h) * 0.42;
        return (
          `<polygon points="${cx},${(cy - r).toFixed(1)} ${(cx + r).toFixed(1)},${cy} ${cx},${(cy + r).toFixed(1)} ${(cx - r).toFixed(1)},${cy}" fill="${color}" fill-opacity="0.24" stroke="${color}" stroke-width="${sw}"/>` +
          `<polygon points="${cx},${(cy - r * 0.68).toFixed(1)} ${(cx + r * 0.68).toFixed(1)},${cy} ${cx},${(cy + r * 0.68).toFixed(1)} ${(cx - r * 0.68).toFixed(1)},${cy}" fill="${color}" stroke="${strokeColor}" stroke-width="${(sw * 0.85).toFixed(1)}"/>` +
          `<circle cx="${cx}" cy="${cy}" r="${(r * 0.16).toFixed(1)}" fill="#ffffff"/>`
        );
      }
    }
  }

  renderThumbSvg(ef) {
    const sample = this.createGfxObject(ef.id, 0, 0);
    sample.id = 'thumb_' + ef.id;
    sample.w = 88;
    sample.h = 62;
    sample.density = 8;
    const needsLightBg = [
      'tone-halftone-dots', 'tone-halftone-grad', 'tone-crosshatch', 'tone-diagonal',
      'mood-vignette', 'mood-gloom', 'speed-lines', 'motion-lines', 'focus-lines'
    ].includes(ef.id);
    const bg = needsLightBg
      ? `<rect x="0" y="0" width="88" height="62" fill="#f8fafc" rx="4"/>`
      : (ef.id === 'mood-flashback' ? `<rect x="0" y="0" width="88" height="62" fill="#334155" rx="4"/>` : '');
    return `<svg viewBox="0 0 88 62" xmlns="http://www.w3.org/2000/svg">${bg}${this.buildGfxSvgMarkup(sample, 'th_')}</svg>`;
  }
}
