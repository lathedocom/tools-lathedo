/**
 * BubbleManager – 24 kiểu bong bóng hội thoại & khung dẫn chuyện vector (100% Tiếng Việt).
 */
class BubbleManager {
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
      fontFamily: '"Be Vietnam Pro", "Segoe UI", Roboto, Arial, sans-serif',
      fontSize: 15,
      fontWeight: st.fontWeight || '600',
      textColor: st.textColor || '#111111',
      textAlign: 'center',
      lineHeight: 1.35,
      padding: 14,
      hasTail: !isNarr,
      tailType: st.tailType || 'pointer',
      tailX: w * 0.25,
      tailY: h + 44,
      tailBaseX: w * 0.38,
      tailCurve: 18
    };
  }

  buildBubbleSvgParts(obj) {
    const { w, h, bubbleStyle, fill, borderColor, borderWidth, borderStyle, hasTail, tailType } = obj;
    const dash = borderStyle === 'dashed' ? 'stroke-dasharray="7 5"' :
                 borderStyle === 'dotted' ? 'stroke-dasharray="2 4"' : '';
    const strokeAttrs = `fill="${fill}" stroke="${borderColor}" stroke-width="${borderWidth}" stroke-linejoin="round" ${dash}`;

    let bodyMarkup = '';
    const cx = w / 2, cy = h / 2, rx = w / 2, ry = h / 2;

    if (['shout', 'angry', 'surprise', 'shock', 'distorted'].includes(bubbleStyle)) {
      const spikes = bubbleStyle === 'shock' ? 20 : (bubbleStyle === 'angry' ? 16 : 14);
      const pts = [];
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes;
        const mult = i % 2 === 0 ? 1.05 : (bubbleStyle === 'shock' ? 0.72 : 0.8);
        pts.push(`${(cx + Math.cos(ang) * rx * mult).toFixed(1)},${(cy + Math.sin(ang) * ry * mult).toFixed(1)}`);
      }
      bodyMarkup = `<polygon points="${pts.join(' ')}" ${strokeAttrs} />`;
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
      bodyMarkup = `<path d="${d} Z" ${strokeAttrs} />`;
    } else if (['rect', 'narration-box', 'caption-box', 'inner-mono', 'location-cap', 'time-cap', 'electronic'].includes(bubbleStyle)) {
      const r = bubbleStyle === 'electronic' ? 4 : 2;
      bodyMarkup = `<rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ${strokeAttrs} />`;
    } else if (['rounded', 'compact', 'radio', 'telephone', 'broken'].includes(bubbleStyle)) {
      const r = Math.min(w, h) * 0.24;
      bodyMarkup = `<rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ${strokeAttrs} />`;
    } else {
      bodyMarkup = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${strokeAttrs} />`;
    }

    let tailMarkup = '';
    if (hasTail) {
      const tx = obj.tailX ?? w * 0.25;
      const ty = obj.tailY ?? h + 42;
      const bx = obj.tailBaseX ?? w * 0.42;
      const by = cy;
      const curve = obj.tailCurve ?? 16;

      if (tailType === 'dots' || bubbleStyle === 'thought-cloud' || bubbleStyle === 'thought-dots') {
        const steps = [0.58, 0.78, 0.96];
        const radii = [8, 5.5, 3.5];
        tailMarkup = steps.map((t, i) => {
          const px = bx + (tx - bx) * t;
          const py = by + (ty - by) * t;
          return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${radii[i]}" ${strokeAttrs} />`;
        }).join('');
      } else if (tailType === 'bolt') {
        const mx1 = bx + (tx - bx) * 0.45 + 10;
        const my1 = by + (ty - by) * 0.45 - 6;
        const mx2 = bx + (tx - bx) * 0.65 - 10;
        const my2 = by + (ty - by) * 0.65 + 4;
        const d = `M ${bx - 9} ${by} L ${mx1} ${my1} L ${mx2} ${my2} L ${tx} ${ty} L ${mx2 + 8} ${my2 + 4} L ${mx1 + 7} ${my1 - 4} L ${bx + 9} ${by} Z`;
        tailMarkup = `<path d="${d}" ${strokeAttrs} />`;
      } else {
        const spread = Math.max(10, Math.min(22, w * 0.1));
        const c1x = (bx - spread + tx) / 2 + curve;
        const c1y = (by + ty) / 2;
        const c2x = (bx + spread + tx) / 2 + curve * 0.5;
        const c2y = (by + ty) / 2;
        const d = `M ${(bx - spread).toFixed(1)} ${by.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${(bx + spread).toFixed(1)} ${by.toFixed(1)} Z`;
        tailMarkup = `<path d="${d}" ${strokeAttrs} />`;
      }
    }

    return { bodyMarkup, tailMarkup };
  }

  renderThumbSvg(style) {
    const sample = this.createBubbleObject(style.id, 0, 0);
    sample.w = 82;
    sample.h = 46;
    sample.tailX = 20;
    sample.tailY = 64;
    sample.tailBaseX = 36;
    const { bodyMarkup, tailMarkup } = this.buildBubbleSvgParts(sample);
    return `<svg viewBox="-6 -6 94 76" xmlns="http://www.w3.org/2000/svg">${tailMarkup}${bodyMarkup}<text x="41" y="27" text-anchor="middle" font-size="11" font-weight="700" fill="${sample.textColor}">Aa</text></svg>`;
  }
}
