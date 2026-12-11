/**
 * BubbleManager – 24 kiểu bong bóng hội thoại vector, hỗ trợ Đuôi cong Bézier 2 điểm & Bong bóng đôi (Connected Bubbles).
 */
class BubbleManager {
  static COLOR_THEMES = [
    { id: 'light', name: 'Trắng (Chính diện)', fill: '#ffffff', textColor: '#111111', borderColor: '#111111' },
    { id: 'dark', name: 'Đen (Đối lập)', fill: '#14161c', textColor: '#ffffff', borderColor: '#475569' },
    { id: 'dark-crimson', name: 'Đen đỏ (Phản diện)', fill: '#14161c', textColor: '#fca5a5', borderColor: '#ef4444' },
    { id: 'dark-gold', name: 'Đen vàng (Quyền lực)', fill: '#14161c', textColor: '#fde047', borderColor: '#f5c518' },
    { id: 'cream', name: 'Kem ấm (Hồi ức)', fill: '#fff8dc', textColor: '#1c1917', borderColor: '#78350f' },
    { id: 'blue', name: 'Xanh (Nội tâm)', fill: '#eff6ff', textColor: '#1e3a8a', borderColor: '#2563eb' },
    { id: 'red', name: 'Đỏ nhạt (Căng thẳng)', fill: '#fef2f2', textColor: '#991b1b', borderColor: '#dc2626' },
    { id: 'gray', name: 'Xám lạnh (Trầm lắng)', fill: '#e2e8f0', textColor: '#0f172a', borderColor: '#475569' }
  ];

  constructor() {
    this.styles = [
      // THÔNG THƯỜNG
      { id: 'oval', group: 'THÔNG THƯỜNG', name: 'Bầu dục cổ điển', category: 'bubble', defaultText: 'Xin chào! Hôm nay trời đẹp quá.' },
      { id: 'rounded', group: 'THÔNG THƯỜNG', name: 'Chữ nhật bo góc', category: 'bubble', defaultText: 'Câu chuyện bắt đầu từ đây...' },
      { id: 'rect', group: 'THÔNG THƯỜNG', name: 'Khung chữ nhật', category: 'bubble', defaultText: 'Thông báo quan trọng!' },
      { id: 'compact', group: 'THÔNG THƯỜNG', name: 'Bong bóng gọn', category: 'bubble', defaultText: 'Ổn rồi!' },
      // SUY NGHĨ
      { id: 'thought-cloud', group: 'SUY NGHĨ', name: 'Đám mây suy nghĩ', category: 'bubble', tailType: 'dots', defaultText: 'Mình nên làm gì tiếp theo nhỉ?' },
      { id: 'thought-dots', group: 'SUY NGHĨ', name: 'Bong bóng chấm tròn', category: 'bubble', tailType: 'dots', defaultText: 'Hmm... có gì đó lạ lắm.' },
      // CẢM XÚC MẠNH
      { id: 'shout', group: 'CẢM XÚC MẠNH', name: 'Hét lớn', category: 'bubble', defaultText: 'DỪNG LẠI NGAY!', fontWeight: '900' },
      { id: 'angry', group: 'CẢM XÚC MẠNH', name: 'Giận dữ', category: 'bubble', defaultText: 'KHÔNG THỂ CHẤP NHẬN!', fill: '#fff1f0', borderColor: '#c62828', fontWeight: '800' },
      { id: 'surprise', group: 'CẢM XÚC MẠNH', name: 'Ngạc nhiên', category: 'bubble', defaultText: 'CÁI GÌ CƠ?!', fontWeight: '800' },
      { id: 'shock', group: 'CẢM XÚC MẠNH', name: 'Hoảng hốt', category: 'bubble', defaultText: 'KHÔNG THỂ NÀO!!', fill: '#fffde7', fontWeight: '900' },
      { id: 'crying', group: 'CẢM XÚC MẠNH', name: 'Xúc động / Khóc', category: 'bubble', defaultText: 'Hu hu... cảm ơn cậu nhiều lắm...', borderStyle: 'wavy' },
      // NHẸ NHÀNG
      { id: 'whisper', group: 'NHẸ NHÀNG', name: 'Thì thầm', category: 'bubble', defaultText: 'Suỵt... nói nhỏ thôi...', borderStyle: 'dashed' },
      { id: 'gentle', group: 'NHẸ NHÀNG', name: 'Lời nói dịu dàng', category: 'bubble', defaultText: 'Mọi chuyện rồi sẽ ổn thôi.', borderWidth: 1.5, borderColor: '#555' },
      { id: 'secret', group: 'NHẸ NHÀNG', name: 'Trò chuyện bí mật', category: 'bubble', defaultText: 'Bí mật này chỉ hai ta biết...', borderStyle: 'dotted', fill: '#f5f7fa' },
      // DẪN CHUYỆN
      { id: 'narration-box', group: 'DẪN CHUYỆN', name: 'Khung dẫn chuyện', category: 'narration', hasTail: false, fill: '#fff8dc', defaultText: 'Và thế là hành trình mới chính thức bắt đầu...' },
      { id: 'caption-box', group: 'DẪN CHUYỆN', name: 'Thẻ tiêu đề', category: 'narration', hasTail: false, fill: '#f5c518', defaultText: 'CHƯƠNG 1: KHỞI ĐẦU', fontWeight: '800' },
      { id: 'inner-mono', group: 'DẪN CHUYỆN', name: 'Độc thoại nội tâm', category: 'narration', hasTail: false, fill: '#f0f4f8', borderStyle: 'dashed', defaultText: 'Lúc đó, tôi vẫn chưa nhận ra điều sắp xảy ra.' },
      { id: 'location-cap', group: 'DẪN CHUYỆN', name: 'Chú thích địa điểm', category: 'narration', hasTail: false, fill: '#181b22', textColor: '#ffffff', defaultText: 'HÀ NỘI — 07:30 SÁNG', fontWeight: '700' },
      { id: 'time-cap', group: 'DẪN CHUYỆN', name: 'Chú thích thời gian', category: 'narration', hasTail: false, fill: '#263238', textColor: '#f5c518', defaultText: 'BA NĂM SAU...', fontWeight: '800' },
      // ĐẶC BIỆT
      { id: 'radio', group: 'ĐẶC BIỆT', name: 'Bộ đàm / Radio', category: 'bubble', tailType: 'bolt', fill: '#eef7ff', defaultText: 'Alo! Nghe rõ trả lời! Rè rè...' },
      { id: 'telephone', group: 'ĐẶC BIỆT', name: 'Điện thoại', category: 'bubble', tailType: 'bolt', fill: '#f3f4f6', defaultText: 'Bíp — Tôi đang trên đường tới!' },
      { id: 'electronic', group: 'ĐẶC BIỆT', name: 'Giọng máy / Robot', category: 'bubble', tailType: 'bolt', fill: '#111827', textColor: '#38bdf8', borderColor: '#38bdf8', defaultText: '[HỆ THỐNG]: Đã kích hoạt chế độ tự động.' },
      { id: 'distorted', group: 'ĐẶC BIỆT', name: 'Giọng méo / Đe dọa', category: 'bubble', fill: '#1f1f24', textColor: '#f8fafc', borderColor: '#ef4444', defaultText: 'Ngươi... không thể thoát...' },
      { id: 'broken', group: 'ĐẶC BIỆT', name: 'Bong bóng vỡ / Run', category: 'bubble', borderStyle: 'dashed', defaultText: 'K-không... kịp... nữa rồi...' }
    ];
  }

  getStyle(id) {
    return this.styles.find(s => s.id === id) || this.styles[0];
  }

  createBubbleObject(styleId, x = 140, y = 140) {
    const st = this.getStyle(styleId);
    const isNarr = st.hasTail === false;
    const w = isNarr ? 280 : 210;
    const h = isNarr ? 76 : 112;
    return {
      id: 'obj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: 'bubble',
      name: st.name,
      bubbleStyle: st.id,
      x, y, w, h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fill: st.fill || '#ffffff',
      borderColor: st.borderColor || '#111111',
      borderWidth: st.borderWidth !== undefined ? st.borderWidth : 2.5,
      borderStyle: st.borderStyle || 'solid',
      text: st.defaultText || 'Lời thoại...',
      fontFamily: '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif',
      fontSize: 15,
      fontWeight: st.fontWeight || '600',
      textColor: st.textColor || '#111111',
      textAlign: 'center',
      lineHeight: 1.35,
      padding: 14,
      hasTail: !isNarr,
      tailType: st.tailType || 'pointer',
      tailX: Math.round(w * 0.25),
      tailY: Math.round(h + 44),
      tailBaseX: Math.round(w * 0.42),
      tailCurve: 18,
      tailCtrlX: null,
      tailCtrlY: null,
      bubbleChainId: null
    };
  }

  getTailControlPoint(obj) {
    const w = obj.w || 200;
    const h = obj.h || 100;
    const bx = obj.tailBaseX ?? w * 0.42;
    const by = h / 2;
    const tx = obj.tailX ?? w * 0.25;
    const ty = obj.tailY ?? h + 42;
    const curve = obj.tailCurve ?? 16;
    const cx = obj.tailCtrlX !== null && obj.tailCtrlX !== undefined ? obj.tailCtrlX : (bx + tx) / 2 + curve;
    const cy = obj.tailCtrlY !== null && obj.tailCtrlY !== undefined ? obj.tailCtrlY : (by + ty) / 2;
    return { bx, by, tx, ty, cx, cy };
  }

  _buildBodyOnly(obj, attrs) {
    const { w, h, bubbleStyle } = obj;
    const cx = w / 2, cy = h / 2, rx = w / 2, ry = h / 2;

    if (['shout', 'angry', 'surprise', 'shock', 'distorted'].includes(bubbleStyle)) {
      const spikes = bubbleStyle === 'shock' ? 20 : (bubbleStyle === 'angry' ? 16 : 14);
      const pts = [];
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes;
        const mult = i % 2 === 0 ? 1.05 : (bubbleStyle === 'shock' ? 0.72 : 0.8);
        pts.push(`${(cx + Math.cos(ang) * rx * mult).toFixed(1)},${(cy + Math.sin(ang) * ry * mult).toFixed(1)}`);
      }
      return `<polygon points="${pts.join(' ')}" ${attrs} />`;
    } else if (bubbleStyle === 'thought-cloud' || bubbleStyle === 'crying') {
      const bumps = 12;
      let d = '';
      for (let i = 0; i < bumps; i++) {
        const a1 = (i / bumps) * Math.PI * 2;
        const a2 = ((i + 1) / bumps) * Math.PI * 2;
        const am = (a1 + a2) / 2;
        const x1 = cx + Math.cos(a1) * rx * 0.88;
        const y1 = cy + Math.sin(a1) * ry * 0.88;
        const xm = cx + Math.cos(am) * rx * 1.08;
        const ym = cy + Math.sin(am) * ry * 1.08;
        const x2 = cx + Math.cos(a2) * rx * 0.88;
        const y2 = cy + Math.sin(a2) * ry * 0.88;
        d += (i === 0 ? `M ${x1.toFixed(1)} ${y1.toFixed(1)} ` : '') +
             `Q ${xm.toFixed(1)} ${ym.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} `;
      }
      return `<path d="${d} Z" ${attrs} />`;
    } else if (['rect', 'narration-box', 'caption-box', 'inner-mono', 'location-cap', 'time-cap', 'electronic'].includes(bubbleStyle)) {
      const r = bubbleStyle === 'electronic' ? 4 : 2;
      return `<rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ${attrs} />`;
    } else if (['rounded', 'compact', 'radio', 'telephone', 'broken'].includes(bubbleStyle)) {
      const r = Math.min(w, h) * 0.24;
      return `<rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ${attrs} />`;
    }
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${attrs} />`;
  }

  _buildTailOnly(obj, attrs) {
    if (!obj.hasTail) return '';
    const { w, bubbleStyle, tailType } = obj;
    const { bx, by, tx, ty, cx, cy } = this.getTailControlPoint(obj);

    if (tailType === 'dots' || bubbleStyle === 'thought-cloud' || bubbleStyle === 'thought-dots') {
      const steps = [0.52, 0.74, 0.94];
      const radii = [8, 5.5, 3.5];
      return steps.map((t, i) => {
        const mt = 1 - t;
        const px = mt * mt * bx + 2 * mt * t * cx + t * t * tx;
        const py = mt * mt * by + 2 * mt * t * cy + t * t * ty;
        return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${radii[i]}" ${attrs} />`;
      }).join('');
    } else if (tailType === 'bolt') {
      const mx1 = bx + (cx - bx) * 0.8 + 10;
      const my1 = by + (cy - by) * 0.8 - 6;
      const mx2 = cx + (tx - cx) * 0.45 - 10;
      const my2 = cy + (ty - cy) * 0.45 + 4;
      const d = `M ${bx - 9} ${by} L ${mx1.toFixed(1)} ${my1.toFixed(1)} L ${mx2.toFixed(1)} ${my2.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)} L ${(mx2 + 8).toFixed(1)} ${(my2 + 4).toFixed(1)} L ${(mx1 + 7).toFixed(1)} ${(my1 - 4).toFixed(1)} L ${bx + 9} ${by} Z`;
      return `<path d="${d}" ${attrs} />`;
    }

    // 2-Point Smooth Bézier Tail with perpendicular width at base and tapered curve
    const dx = tx - bx;
    const dy = ty - by;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const spread = Math.max(10, Math.min(22, w * 0.1));

    const b1x = bx + nx * spread;
    const b1y = by + ny * spread;
    const b2x = bx - nx * spread;
    const b2y = by - ny * spread;
    const c1x = cx + nx * (spread * 0.35);
    const c1y = cy + ny * (spread * 0.35);
    const c2x = cx - nx * (spread * 0.35);
    const c2y = cy - ny * (spread * 0.35);

    const d = `M ${b1x.toFixed(1)} ${b1y.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${b2x.toFixed(1)} ${b2y.toFixed(1)} Z`;
    return `<path d="${d}" ${attrs} />`;
  }

  /**
   * Smooth hourglass neck connecting two bubbles in a Connected Bubble chain (in global page coordinates)
   */
  buildConnectionBridge(b1, b2, attrs) {
    const x1 = b1.x + b1.w / 2;
    const y1 = b1.y + b1.h / 2;
    const x2 = b2.x + b2.w / 2;
    const y2 = b2.y + b2.h / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / dist;
    const ny = dx / dist;

    const neckEnd = Math.max(14, Math.min(28, Math.min(b1.w, b1.h, b2.w, b2.h) * 0.24));
    const neckMid = neckEnd * 0.56;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;

    const p1x = x1 + nx * neckEnd, p1y = y1 + ny * neckEnd;
    const p2x = x2 + nx * neckEnd, p2y = y2 + ny * neckEnd;
    const p3x = x2 - nx * neckEnd, p3y = y2 - ny * neckEnd;
    const p4x = x1 - nx * neckEnd, p4y = y1 - ny * neckEnd;
    const cm1x = mx + nx * neckMid, cm1y = my + ny * neckMid;
    const cm2x = mx - nx * neckMid, cm2y = my - ny * neckMid;

    const d = `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${cm1x.toFixed(1)} ${cm1y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} ` +
              `L ${p3x.toFixed(1)} ${p3y.toFixed(1)} Q ${cm2x.toFixed(1)} ${cm2y.toFixed(1)} ${p4x.toFixed(1)} ${p4y.toFixed(1)} Z`;
    return `<path d="${d}" ${attrs} />`;
  }

  buildBubbleSvgParts(obj, mode = 'full') {
    const { fill, borderColor, borderWidth, borderStyle } = obj;
    const dash = borderStyle === 'dashed' ? 'stroke-dasharray="7 5"' :
                 borderStyle === 'dotted' ? 'stroke-dasharray="2 4"' : '';

    if (mode === 'stroke-only') {
      const bw = (borderWidth ?? 2.5) * 2;
      const strokeAttrs = `fill="none" stroke="${borderColor}" stroke-width="${bw}" stroke-linejoin="round" ${dash}`;
      return {
        bodyMarkup: this._buildBodyOnly(obj, strokeAttrs),
        tailMarkup: this._buildTailOnly(obj, strokeAttrs)
      };
    }
    if (mode === 'fill-only') {
      const fillAttrs = `fill="${fill}" stroke="none"`;
      return {
        bodyMarkup: this._buildBodyOnly(obj, fillAttrs),
        tailMarkup: this._buildTailOnly(obj, fillAttrs)
      };
    }

    // Standard single-bubble 2-pass (eliminates tail-to-body interior seam too!)
    const bw = borderWidth ?? 2.5;
    if (obj.hasTail && obj.tailType !== 'dots' && obj.bubbleStyle !== 'thought-cloud' && obj.bubbleStyle !== 'thought-dots' && bw > 0) {
      const outerAttrs = `fill="${fill}" stroke="${borderColor}" stroke-width="${bw}" stroke-linejoin="round" ${dash}`;
      const innerFillAttrs = `fill="${fill}" stroke="none"`;
      return {
        tailMarkup: this._buildTailOnly(obj, outerAttrs),
        bodyMarkup: this._buildBodyOnly(obj, outerAttrs) + this._buildTailOnly(obj, innerFillAttrs) + this._buildBodyOnly(obj, innerFillAttrs)
      };
    }

    const strokeAttrs = `fill="${fill}" stroke="${borderColor}" stroke-width="${bw}" stroke-linejoin="round" ${dash}`;
    return {
      bodyMarkup: this._buildBodyOnly(obj, strokeAttrs),
      tailMarkup: this._buildTailOnly(obj, strokeAttrs)
    };
  }

 applyColorTheme(obj, themeId) {
    const theme = BubbleManager.COLOR_THEMES.find(t => t.id === themeId);
    if (!obj || !theme) return false;
    obj.fill = theme.fill;
    obj.textColor = theme.textColor;
    obj.borderColor = theme.borderColor;
    return true;
  }

  renderThumbSvg(style, scheme = 'light') {
    const sample = this.createBubbleObject(style.id, 0, 0);
    if (scheme === 'dark') {
      this.applyColorTheme(sample, 'dark');
    }
    sample.w = 82;
    sample.h = 46;
    sample.tailX = 20;
    sample.tailY = 64;
    sample.tailBaseX = 36;
    const { bodyMarkup, tailMarkup } = this.buildBubbleSvgParts(sample);
    return `<svg viewBox="-6 -6 94 76" xmlns="http://www.w3.org/2000/svg">${tailMarkup}${bodyMarkup}<text x="41" y="27" text-anchor="middle" font-size="11" font-weight="700" fill="${sample.textColor}">Aa</text></svg>`;
  }
}
