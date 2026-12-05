/**
 * TextEffectManager (Chữ tượng thanh) & GraphicEffectManager (14 Hiệu ứng đồ họa vector)
 */
class TextEffectManager {
  constructor() {
    this.presets = [
      { id: 'boom', text: 'BÙM!', style: 'Nổ lớn', color: '#ff3b30', outline: '#111111', outline2: '#ffd60a', fontSize: 56, skew: -8, rotation: -6, bg: 'burst' },
      { id: 'pow', text: 'BỐP!', style: 'Va chạm', color: '#ffd60a', outline: '#111111', outline2: '#ff3b30', fontSize: 54, skew: -10, rotation: 5 },
      { id: 'bang', text: 'ĐOÀNG!', style: 'Sắc cạnh', color: '#ff9500', outline: '#111111', outline2: '#ffffff', fontSize: 52, skew: -6, rotation: -4 },
      { id: 'crash', text: 'RẦM!', style: 'Méo mạnh', color: '#ef4444', outline: '#000000', outline2: '#fde047', fontSize: 50, skew: -12, rotation: -8 },
      { id: 'whoosh', text: 'VÙÙ~', style: 'Tốc độ', color: '#38bdf8', outline: '#0f172a', outline2: '#e0f2fe', fontSize: 44, skew: -18, rotation: -3 },
      { id: 'thud', text: 'BỊCH', style: 'Chữ đậm', color: '#94a3b8', outline: '#0f172a', outline2: '#ffffff', fontSize: 48, skew: 0, rotation: 2 },
      { id: 'click', text: 'TÁCH', style: 'Gọn nhẹ', color: '#f8fafc', outline: '#111827', outline2: '#f5c518', fontSize: 36, skew: -4, rotation: 0 },
      { id: 'tap', text: 'CỘC!', style: 'Uốn lượn', color: '#a78bfa', outline: '#1e1b4b', outline2: '#ffffff', fontSize: 38, skew: -5, rotation: 4 },
      { id: 'rumble', text: 'ẦM ẦM...', style: 'Rung chuyển', color: '#78716c', outline: '#111111', outline2: '#d6d3d1', fontSize: 42, skew: -4, rotation: -2 },
      { id: 'zap', text: 'XẸT!!', style: 'Tia điện', color: '#facc15', outline: '#1e3a8a', outline2: '#60a5fa', fontSize: 52, skew: -14, rotation: 6 },
      { id: 'smash', text: 'CHOANG!', style: 'Nổ vỡ', color: '#f97316', outline: '#111111', outline2: '#fef08a', fontSize: 50, skew: -10, rotation: -5, bg: 'burst' }
    ];
  }

  createSfxObject(presetId, x = 180, y = 180) {
    const p = this.presets.find(item => item.id === presetId) || this.presets[0];
    return {
      id: 'obj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: 'sfx',
      name: `Âm thanh: ${p.text}`,
      x, y,
      w: 240,
      h: 96,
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
      useGradient: false,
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
      { id: 'speed-lines', name: 'Đường tốc độ', color: '#111111' },
      { id: 'motion-lines', name: 'Vệt chuyển động', color: '#1e293b' },
      { id: 'impact-burst', name: 'Chớp va chạm', color: '#f5c518' },
      { id: 'star-burst', name: 'Tia sao nổ', color: '#ff3b30' },
      { id: 'shockwave', name: 'Sóng xung kích', color: '#38bdf8' },
      { id: 'dust-cloud', name: 'Đám bụi mù', color: '#cbd5e1' },
      { id: 'smoke', name: 'Làn khói', color: '#94a3b8' },
      { id: 'spark', name: 'Tia sáng lóe', color: '#facc15' },
      { id: 'focus-lines', name: 'Tia tập trung', color: '#111111' },
      { id: 'arrow', name: 'Mũi tên chỉ dẫn', color: '#f5c518' },
      { id: 'callout', name: 'Khung chú thích', color: '#ef4444' },
      { id: 'circle-highlight', name: 'Vòng khoanh nhấn', color: '#ef4444' },
      { id: 'underline', name: 'Gạch chân nổi bật', color: '#f5c518' },
      { id: 'deco-shape', name: 'Hình trang trí', color: '#4f9cff' }
    ];
  }

  createGfxObject(effectId, x = 160, y = 160) {
    const ef = this.effects.find(e => e.id === effectId) || this.effects[0];
    return {
      id: 'obj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: 'gfx',
      name: ef.name,
      effectId: ef.id,
      x, y,
      w: 220,
      h: 160,
      rotation: 0,
      opacity: 0.95,
      visible: true,
      locked: false,
      color: ef.color,
      strokeColor: '#111111',
      strokeWidth: 2
    };
  }

  buildGfxSvgMarkup(obj) {
    const { effectId, w, h, color, strokeColor, strokeWidth } = obj;
    const cx = w / 2, cy = h / 2;
    switch (effectId) {
      case 'speed-lines': {
        let lines = '';
        for (let i = 0; i < 14; i++) {
          const y = (h / 14) * i + 4;
          const x1 = (i % 3) * (w * 0.08);
          const x2 = w - ((i + 1) % 2) * (w * 0.12);
          lines += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="${(i % 3) + 1.5}" stroke-linecap="round"/>`;
        }
        return lines;
      }
      case 'motion-lines': {
        let paths = '';
        for (let i = 0; i < 6; i++) {
          const y = 16 + i * ((h - 32) / 5);
          paths += `<path d="M 8 ${y} Q ${w * 0.5} ${y - 24} ${w - 8} ${y}" fill="none" stroke="${color}" stroke-width="${2.5 + (i % 2)}" stroke-linecap="round"/>`;
        }
        return paths;
      }
      case 'impact-burst':
      case 'star-burst': {
        const spikes = effectId === 'impact-burst' ? 16 : 10;
        const pts = [];
        for (let i = 0; i < spikes * 2; i++) {
          const a = (i * Math.PI) / spikes;
          const rX = (i % 2 === 0 ? 0.5 : 0.22) * w;
          const rY = (i % 2 === 0 ? 0.5 : 0.22) * h;
          pts.push(`${(cx + Math.cos(a) * rX).toFixed(1)},${(cy + Math.sin(a) * rY).toFixed(1)}`);
        }
        return `<polygon points="${pts.join(' ')}" fill="${color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/>`;
      }
      case 'shockwave':
        return [0.48, 0.34, 0.2].map((r, idx) =>
          `<ellipse cx="${cx}" cy="${cy}" rx="${w * r}" ry="${h * r}" fill="none" stroke="${color}" stroke-width="${4 - idx}" stroke-dasharray="${idx === 1 ? '10 6' : 'none'}"/>`
        ).join('');
      case 'dust-cloud':
      case 'smoke': {
        const circles = [
          [0.3, 0.62, 0.22], [0.5, 0.52, 0.26], [0.7, 0.62, 0.21], [0.42, 0.4, 0.18], [0.62, 0.42, 0.17]
        ];
        return circles.map(([rx, ry, rr]) =>
          `<circle cx="${w * rx}" cy="${h * ry}" r="${Math.min(w, h) * rr}" fill="${color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/>`
        ).join('');
      }
      case 'spark':
        return `<path d="M ${cx} 4 L ${cx + w * 0.12} ${cy - h * 0.12} L ${w - 4} ${cy} L ${cx + w * 0.12} ${cy + h * 0.12} L ${cx} ${h - 4} L ${cx - w * 0.12} ${cy + h * 0.12} L 4 ${cy} L ${cx - w * 0.12} ${cy - h * 0.12} Z" fill="${color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/>`;
      case 'focus-lines': {
        let rays = '';
        const count = 24;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const x1 = cx + Math.cos(a) * w * 0.22;
          const y1 = cy + Math.sin(a) * h * 0.22;
          const x2 = cx + Math.cos(a) * w * 0.52;
          const y2 = cy + Math.sin(a) * h * 0.52;
          rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${i % 2 === 0 ? 3 : 1.5}"/>`;
        }
        return rays;
      }
      case 'arrow':
        return `<path d="M 8 ${cy - h * 0.14} L ${w * 0.65} ${cy - h * 0.14} L ${w * 0.65} ${h * 0.15} L ${w - 8} ${cy} L ${w * 0.65} ${h * 0.85} L ${w * 0.65} ${cy + h * 0.14} L 8 ${cy + h * 0.14} Z" fill="${color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/>`;
      case 'callout':
        return `<rect x="6" y="6" width="${w - 12}" height="${h * 0.72}" rx="12" fill="${color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/><polygon points="${w * 0.25},${h * 0.78} ${w * 0.42},${h * 0.78} ${w * 0.2},${h - 6}" fill="${color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/>`;
      case 'circle-highlight':
        return `<ellipse cx="${cx}" cy="${cy}" rx="${w * 0.45}" ry="${h * 0.42}" fill="none" stroke="${color}" stroke-width="${Math.max(4, strokeWidth * 2)}" stroke-dasharray="14 6"/>`;
      case 'underline':
        return `<path d="M 8 ${cy} Q ${w * 0.5} ${cy - 18} ${w - 8} ${cy + 4}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"/>`;
      default:
        return `<polygon points="${cx},6 ${w - 8},${cy} ${cx},${h - 6} 8,${cy}" fill="${color}" stroke="${strokeColor}" stroke-width="${strokeWidth}"/>`;
    }
  }

  renderThumbSvg(ef) {
    const sample = this.createGfxObject(ef.id, 0, 0);
    sample.w = 88;
    sample.h = 62;
    return `<svg viewBox="0 0 88 62" xmlns="http://www.w3.org/2000/svg">${this.buildGfxSvgMarkup(sample)}</svg>`;
  }
}
