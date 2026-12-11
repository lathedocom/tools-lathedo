// js/engines.js
'use strict';

/* ============================================================================
4. SHAPE ENGINE & TEXT ENGINE
   ============================================================================ */
const ShapeEngine = {
  SHAPES: [
    { id: 'rect', label: 'Vuông', ico: 'rectangle' },
    { id: 'roundRect', label: 'Bo góc', ico: 'rounded_corner' },
    { id: 'circle', label: 'Tròn', ico: 'circle' },
    { id: 'triangle', label: 'Tam giác', ico: 'change_history' },
    { id: 'star', label: 'Ngôi sao', ico: 'star' },
    { id: 'polygon', label: 'Lục giác', ico: 'hexagon' },
    { id: 'heart', label: 'Tim', ico: 'favorite' },
    { id: 'arrow', label: 'Mũi tên', ico: 'arrow_forward' },
    { id: 'line', label: 'Đường', ico: 'horizontal_rule' },
    { id: 'dashed', label: 'Nét đứt', ico: 'more_horiz' },
    { id: 'badge', label: 'Huy hiệu', ico: 'verified' },
    { id: 'bubble', label: 'Thoại', ico: 'chat_bubble' }
  ],
  draw(ctx, layer) {
    const w = layer.width, h = layer.height, hw = w / 2, hh = h / 2;
    ctx.beginPath();
    switch (layer.shapeType || 'rect') {
      case 'rect': ctx.rect(-hw, -hh, w, h); break;
      case 'roundRect': ctx.roundRect(-hw, -hh, w, h, Math.min(layer.radius ?? 24, hw, hh)); break;
      case 'circle': ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2); break;
      case 'triangle': ctx.moveTo(0, -hh); ctx.lineTo(hw, hh); ctx.lineTo(-hw, hh); ctx.closePath(); break;
      case 'star': {
        const sp = 5, out = Math.min(hw, hh), inn = out * 0.45;
        for (let i = 0; i < sp * 2; i++) {
          const r = i % 2 === 0 ? out : inn, a = (i * Math.PI) / sp - Math.PI / 2;
          i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); break;
      }
      case 'polygon': {
        const sides = 6, r = Math.min(hw, hh);
        for (let i = 0; i < sides; i++) {
          const a = (i * 2 * Math.PI) / sides - Math.PI / 2;
          i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); break;
      }
      case 'heart':
        ctx.moveTo(0, hh * 0.85);
        ctx.bezierCurveTo(-hw * 1.1, hh * 0.1, -hw * 0.9, -hh * 0.95, 0, -hh * 0.35);
        ctx.bezierCurveTo(hw * 0.9, -hh * 0.95, hw * 1.1, hh * 0.1, 0, hh * 0.85);
        ctx.closePath(); break;
      case 'arrow': {
        const sH = h * 0.36;
        ctx.moveTo(-hw, -sH / 2); ctx.lineTo(hw * 0.25, -sH / 2); ctx.lineTo(hw * 0.25, -hh);
        ctx.lineTo(hw, 0); ctx.lineTo(hw * 0.25, hh); ctx.lineTo(hw * 0.25, sH / 2); ctx.lineTo(-hw, sH / 2);
        ctx.closePath(); break;
      }
      case 'line':
      case 'dashed':
        ctx.save();
        if (layer.shapeType === 'dashed') ctx.setLineDash([14, 10]);
        ctx.strokeStyle = layer.fill || '#4F9CF9';
        ctx.lineWidth = Math.max(2, layer.strokeWidth || 6); ctx.lineCap = 'round';
        ctx.moveTo(-hw, 0); ctx.lineTo(hw, 0); ctx.stroke(); ctx.restore(); return;
      case 'badge': {
        const pts = 16, out = Math.min(hw, hh), inn = out * 0.84;
        for (let i = 0; i < pts * 2; i++) {
          const r = i % 2 === 0 ? out : inn, a = (i * Math.PI) / pts;
          i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); break;
      }
      case 'bubble': {
        const r = Math.min(20, hw, hh * 0.7), bh = h * 0.78;
        ctx.roundRect(-hw, -hh, w, bh, r);
        ctx.moveTo(-hw * 0.3, -hh + bh); ctx.lineTo(-hw * 0.55, hh); ctx.lineTo(0, -hh + bh); break;
      }
      case 'path': {
        const pts = layer.pathPoints || [];
        if (pts.length < 2) break;
        const px = (nx) => nx * w, py = (ny) => ny * h;
        ctx.moveTo(px(pts[0].x), py(pts[0].y));
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1], p1 = pts[i];
          ctx.bezierCurveTo(px(p0.outX), py(p0.outY), px(p1.inX), py(p1.inY), px(p1.x), py(p1.y));
        }
        if (layer.closedPath) {
          const p0 = pts[pts.length - 1], p1 = pts[0];
          ctx.bezierCurveTo(px(p0.outX), py(p0.outY), px(p1.inX), py(p1.inY), px(p1.x), py(p1.y));
          ctx.closePath();
        }
        break;
      }
    }
    if (layer.shadowBlur > 0) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = layer.shadowBlur; ctx.shadowOffsetX = layer.shadowX || 0; ctx.shadowOffsetY = layer.shadowY || 4;
    }
    if (layer.fill && layer.fill !== 'transparent') {
      if (layer.gradientEnd) {
        const g = ctx.createLinearGradient(-hw, -hh, hw, hh);
        g.addColorStop(0, layer.fill); g.addColorStop(1, layer.gradientEnd); ctx.fillStyle = g;
      } else ctx.fillStyle = layer.fill;
      ctx.fill();
    }
    ctx.shadowColor = 'transparent';
    if ((layer.strokeWidth || 0) > 0) { ctx.strokeStyle = layer.stroke || '#ffffff'; ctx.lineWidth = layer.strokeWidth; ctx.stroke(); }
  }
};

const TEXT_PRESETS = {
  rounded:   { name: 'Rounded',   fontFamily: '"Nunito", ui-rounded, sans-serif', fontWeight: '900', color: '#FFFFFF', strokeColor: '#1e293b', strokeWidth: 4, shadowColor: 'rgba(0,0,0,0.45)', shadowBlur: 12, shadowY: 4, gradientEnd: '#93c5fd', bgHighlight: '' },
  thumbnail: { name: 'Thumbnail', fontFamily: 'Impact, "Arial Black", sans-serif', fontWeight: '900', color: '#FFE600', strokeColor: '#000000', strokeWidth: 8, shadowColor: 'rgba(0,0,0,0.85)', shadowBlur: 14, shadowY: 6, gradientEnd: '#FF8C00', bgHighlight: '' },
  cinematic: { name: 'Cinematic', fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: '700', color: '#F5F5F5', strokeColor: '#000000', strokeWidth: 0, shadowColor: 'rgba(0,0,0,0.75)', shadowBlur: 18, shadowY: 4, gradientEnd: '', bgHighlight: '' },
  neon:      { name: 'Neon',      fontFamily: '"Nunito", sans-serif', fontWeight: '900', color: '#00F5FF', strokeColor: '#FFFFFF', strokeWidth: 2, shadowColor: '#00F5FF', shadowBlur: 24, shadowY: 0, gradientEnd: '', bgHighlight: '' },
  retro:     { name: 'Retro',     fontFamily: '"Arial Black", sans-serif', fontWeight: '900', color: '#FF5E7E', strokeColor: '#2B193D', strokeWidth: 6, shadowColor: '#FFD166', shadowBlur: 0, shadowX: 5, shadowY: 5, gradientEnd: '', bgHighlight: '' },
  editorial: { name: 'Highlight', fontFamily: '"Nunito", sans-serif', fontWeight: '800', color: '#FFFFFF', strokeColor: '#000000', strokeWidth: 0, shadowColor: 'transparent', shadowBlur: 0, shadowY: 0, gradientEnd: '', bgHighlight: '#111827' }
};

const TextEngine = {
  getFontString(layer) {
    return `${layer.fontStyle === 'italic' ? 'italic ' : ''}${layer.fontWeight || '800'} ${layer.fontSize || 48}px ${layer.fontFamily || '"Nunito", sans-serif'}`;
  },
  wrapLines(ctx, text, maxWidth) {
    const lines = [];
    for (const para of (text || '').split('\n')) {
      if (!para) { lines.push(''); continue; }
      const words = para.split(' ');
      let cur = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = cur + ' ' + words[i];
        if (ctx.measureText(test).width <= maxWidth) cur = test;
        else { lines.push(cur); cur = words[i]; }
      }
      lines.push(cur);
    }
    return lines;
  },
  drawGlyph(ctx, ch, x, y, layer, fillStyle) {
    if (layer.shadowBlur > 0 || layer.shadowX || layer.shadowY) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = layer.shadowBlur || 0; ctx.shadowOffsetX = layer.shadowX || 0; ctx.shadowOffsetY = layer.shadowY || 0;
    }
    if ((layer.strokeWidth || 0) > 0) {
      ctx.strokeStyle = layer.strokeColor || '#000000'; ctx.lineWidth = layer.strokeWidth; ctx.lineJoin = 'round';
      ctx.strokeText(ch, x, y);
    }
    ctx.fillStyle = fillStyle;
    ctx.fillText(ch, x, y);
  },
  draw(ctx, layer) {
    ctx.save();
    ctx.font = this.getFontString(layer);
    ctx.textBaseline = 'middle';
    const align = layer.align || 'center';
    const fs = layer.fontSize || 48, lh = fs * (layer.lineHeight || 1.25), padX = 12;
    const tracking = layer.letterSpacing || 0;
    const warpType = layer.warpType || 'none', warpAmt = layer.warpAmount || 0;

    // 1. Chế độ chữ dọc (Vertical Text)
    if (layer.vertical) {
      ctx.textAlign = 'center';
      const cols = (layer.text || 'Nhập văn bản').split('\n');
      const colW = lh, stepY = fs * 1.05 + tracking;
      const totalW = cols.length * colW;
      const maxChars = Math.max(1, ...cols.map(c => [...c].length));
      const totalH = maxChars * stepY;
      let fillStyle = layer.color || '#ffffff';
      if (layer.gradientEnd) {
        const g = ctx.createLinearGradient(0, -totalH / 2, 0, totalH / 2);
        g.addColorStop(0, layer.color || '#ffffff'); g.addColorStop(1, layer.gradientEnd); fillStyle = g;
      }
      if (layer.bgHighlight) {
        ctx.fillStyle = layer.bgHighlight;
        ctx.beginPath(); ctx.roundRect(-totalW / 2 - 10, -totalH / 2 - 10, totalW + 20, totalH + 20, 12); ctx.fill();
      }
      cols.forEach((colText, cIdx) => {
        const chars = [...colText];
        const x = -totalW / 2 + colW / 2 + cIdx * colW;
        const startY = -((chars.length - 1) * stepY) / 2;
        chars.forEach((ch, rIdx) => {
          ctx.save();
          this.drawGlyph(ctx, ch, x, startY + rIdx * stepY, layer, fillStyle);
          ctx.restore();
        });
      });
      ctx.restore();
      return;
    }

    const lines = this.wrapLines(ctx, layer.text || 'Nhập văn bản', Math.max(40, layer.width - padX * 2));
    const totalH = lines.length * lh;
    if (layer.bgHighlight && warpType === 'none') {
      ctx.fillStyle = layer.bgHighlight;
      ctx.beginPath(); ctx.roundRect(-layer.width / 2, -totalH / 2 - 8, layer.width, totalH + 16, 12); ctx.fill();
    }
    const startY = -totalH / 2 + lh / 2;
    let fillStyle = layer.color || '#ffffff';
    if (layer.gradientEnd) {
      const g = ctx.createLinearGradient(0, -totalH / 2, 0, totalH / 2);
      g.addColorStop(0, layer.color || '#ffffff'); g.addColorStop(1, layer.gradientEnd); fillStyle = g;
    }

    // 2. Chế độ chữ ngang (có hỗ trợ Letter Spacing & Warp Arc/Wave)
    const needsPerChar = tracking !== 0 || (warpType !== 'none' && warpAmt !== 0);
    lines.forEach((line, idx) => {
      const y = startY + idx * lh;
      if (!needsPerChar) {
        ctx.textAlign = align;
        const xPos = align === 'left' ? -layer.width / 2 + padX : align === 'right' ? layer.width / 2 - padX : 0;
        ctx.save();
        this.drawGlyph(ctx, line, xPos, y, layer, fillStyle);
        if (layer.underline) {
          const w = ctx.measureText(line).width;
          const ux = align === 'left' ? xPos : align === 'right' ? xPos - w : xPos - w / 2;
          ctx.shadowColor = 'transparent'; ctx.fillRect(ux, y + fs * 0.42, w, Math.max(2, fs * 0.06));
        }
        ctx.restore();
        return;
      }

      const chars = [...line];
      const widths = chars.map(ch => ctx.measureText(ch).width);
      const lineW = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * tracking;
      const startX = align === 'left' ? -layer.width / 2 + padX : align === 'right' ? layer.width / 2 - padX - lineW : -lineW / 2;
      ctx.textAlign = 'center';

      let curX = startX;
      chars.forEach((ch, ci) => {
        const cw = widths[ci], cx = curX + cw / 2;
        ctx.save();
        if (warpType === 'arc' && warpAmt !== 0) {
          const spanRad = Utils.degToRad(warpAmt * 2.2);
          const radius = Math.max(fs * 0.8, lineW / Math.max(0.05, Math.abs(spanRad)));
          const sign = warpAmt > 0 ? 1 : -1;
          const tNorm = lineW > 0 ? (cx / (lineW / 2)) : 0;
          const theta = tNorm * (Math.abs(spanRad) / 2) * sign;
          ctx.translate(0, y + sign * radius);
          ctx.rotate(theta);
          this.drawGlyph(ctx, ch, 0, -sign * radius, layer, fillStyle);
        } else if (warpType === 'wave' && warpAmt !== 0) {
          const phase = lineW > 0 ? ((cx - startX) / lineW) * Math.PI * 2 : 0;
          const dy = Math.sin(phase) * (warpAmt * fs * 0.008);
          this.drawGlyph(ctx, ch, cx, y + dy, layer, fillStyle);
        } else {
          this.drawGlyph(ctx, ch, cx, y, layer, fillStyle);
        }
        ctx.restore();
        curX += cw + tracking;
      });
    });
    ctx.restore();
  }
};