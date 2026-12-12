// js/templates.js
'use strict';

/* ============================================================================
5. PRESETS & 12 EDITABLE MULTI-LAYER TEMPLATES
   ============================================================================ */
const PRESET_SIZES = [
  { name: 'YouTube Thumb', w: 1280, h: 720, desc: '1280 × 720', ico: 'smart_display' },
  { name: 'Instagram Post', w: 1080, h: 1080, desc: '1080 × 1080', ico: 'crop_square' },
  { name: 'Story / TikTok', w: 1080, h: 1920, desc: '1080 × 1920', ico: 'smartphone' },
  { name: 'Poster 4:5', w: 1080, h: 1350, desc: '1080 × 1350', ico: 'article' },
  { name: 'Banner Web', w: 1600, h: 600, desc: '1600 × 600', ico: 'panorama_wide_angle' },
  { name: 'Blank Canvas', w: 1200, h: 800, desc: '1200 × 800', ico: 'crop_landscape' }
];

const TEMPLATES = [
  {
    id: 'tpl_yt_bold', name: 'YouTube Thumbnail Nổi Bật', category: 'YouTube',
    width: 1280, height: 720, bg: { type: 'gradient', color: '#0f172a', color2: '#1e3a8a', angle: 135 },
    layers: [
      { id: 't1', type: 'shape', name: 'Vòng sáng nền', shapeType: 'circle', x: 960, y: 360, width: 620, height: 620, rotation: 0, opacity: 0.35, blendMode: 'screen', visible: true, locked: false, fill: '#38bdf8', gradientEnd: '#818cf8', strokeWidth: 0 },
      { id: 't2', type: 'shape', name: 'Khung nhãn', shapeType: 'roundRect', x: 290, y: 155, width: 320, height: 64, radius: 16, rotation: -2, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#ef4444', strokeWidth: 0 },
      { id: 't3', type: 'text', name: 'Nhãn trên', text: 'MỚI NHẤT 2026', x: 290, y: 155, width: 310, height: 54, rotation: -2, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center' },
      { id: 't4', type: 'text', name: 'Tiêu đề chính', text: 'THIẾT KẾ\nCỰC NHANH', x: 420, y: 390, width: 680, height: 280, rotation: -2, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 112, fontWeight: '400', fontFamily: '"Anton", Impact, sans-serif', color: '#FFE600', gradientEnd: '#FF8C00', strokeColor: '#000000', strokeWidth: 10, shadowColor: 'rgba(0,0,0,0.85)', shadowBlur: 18, shadowY: 8, align: 'left', lineHeight: 1.1 },
      { id: 't5', type: 'shape', name: 'Mũi tên nhấn', shapeType: 'arrow', x: 960, y: 420, width: 220, height: 110, rotation: -15, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#22c55e', stroke: '#ffffff', strokeWidth: 6 }
    ]
  },
  {
    id: 'tpl_yt_gaming', name: 'Gaming Stream Thumbnail', category: 'YouTube',
    width: 1280, height: 720, bg: { type: 'gradient', color: '#140b29', color2: '#3b0764', angle: 120 },
    layers: [
      { id: 'g1', type: 'shape', name: 'Khối chéo', shapeType: 'rect', x: 980, y: 360, width: 520, height: 900, rotation: 16, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fill: '#7c3aed', gradientEnd: '#ec4899', strokeWidth: 0 },
      { id: 'g2', type: 'shape', name: 'Nhãn LIVE', shapeType: 'roundRect', x: 180, y: 110, width: 190, height: 58, radius: 14, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#dc2626', strokeWidth: 0 },
      { id: 'g3', type: 'text', name: 'Chữ LIVE', text: '● LIVE', x: 180, y: 110, width: 180, height: 50, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center' },
      { id: 'g4', type: 'text', name: 'Tiêu đề Game', text: 'LEO RANK\nTHẦN TỐC', x: 430, y: 380, width: 700, height: 280, rotation: -3, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 112, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#00F5FF', strokeColor: '#0f172a', strokeWidth: 10, shadowColor: '#ec4899', shadowBlur: 24, shadowY: 6, align: 'left', lineHeight: 1.08 },
      { id: 'g5', type: 'shape', name: 'Ngôi sao', shapeType: 'star', x: 1030, y: 200, width: 150, height: 150, rotation: 15, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#facc15', stroke: '#ffffff', strokeWidth: 5 }
    ]
  },
  {
    id: 'tpl_yt_banner', name: 'YouTube Channel Banner', category: 'YouTube',
    width: 1600, height: 600, bg: { type: 'gradient', color: '#09090b', color2: '#1e293b', angle: 135 },
    layers: [
      { id: 'yb1', type: 'shape', name: 'Vòng ánh sáng trái', shapeType: 'circle', x: 180, y: 300, width: 420, height: 420, rotation: 0, opacity: 0.25, blendMode: 'screen', visible: true, locked: false, fill: '#38bdf8', strokeWidth: 0 },
      { id: 'yb2', type: 'shape', name: 'Vòng ánh sáng phải', shapeType: 'circle', x: 1420, y: 300, width: 420, height: 420, rotation: 0, opacity: 0.25, blendMode: 'screen', visible: true, locked: false, fill: '#a855f7', strokeWidth: 0 },
      { id: 'yb3', type: 'text', name: 'Tên kênh', text: 'CREATIVE LAB', x: 800, y: 255, width: 1000, height: 120, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 92, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', gradientEnd: '#93c5fd', align: 'center' },
      { id: 'yb4', type: 'text', name: 'Lịch ra video', text: 'VIDEO MỚI MỖI THỨ 4 & CHỦ NHẬT • THIẾT KẾ & CÔNG NGHỆ', x: 800, y: 365, width: 1000, height: 60, rotation: 0, opacity: 0.85, blendMode: 'source-over', visible: true, locked: false, fontSize: 26, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#cbd5e1', align: 'center' }
    ]
  },
  {
    id: 'tpl_ig_sale', name: 'Instagram Flash Sale', category: 'Social Media',
    width: 1080, height: 1080, bg: { type: 'gradient', color: '#18181b', color2: '#4c0519', angle: 145 },
    layers: [
      { id: 's1', type: 'shape', name: 'Viền khung', shapeType: 'roundRect', x: 540, y: 540, width: 940, height: 940, radius: 42, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fill: 'transparent', stroke: '#f43f5e', strokeWidth: 6 },
      { id: 's2', type: 'shape', name: 'Huy hiệu Sale', shapeType: 'badge', x: 820, y: 240, width: 230, height: 230, rotation: 12, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#f43f5e', stroke: '#ffffff', strokeWidth: 4 },
      { id: 's3', type: 'text', name: 'Giảm giá', text: '-50%', x: 820, y: 240, width: 200, height: 90, rotation: 12, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 64, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center' },
      { id: 's4', type: 'text', name: 'Tiêu đề', text: 'SIÊU ƯU ĐÃI\nCUỐI TUẦN', x: 540, y: 530, width: 840, height: 260, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 96, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', gradientEnd: '#fda4af', shadowColor: 'rgba(0,0,0,0.6)', shadowBlur: 16, shadowY: 6, align: 'center', lineHeight: 1.15 },
      { id: 's5', type: 'shape', name: 'Nút CTA', shapeType: 'roundRect', x: 540, y: 820, width: 420, height: 86, radius: 43, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#f43f5e', strokeWidth: 0 },
      { id: 's6', type: 'text', name: 'Chữ nút', text: 'MUA NGAY HÔM NAY', x: 540, y: 820, width: 400, height: 60, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center' }
    ]
  },
  {
    id: 'tpl_story', name: 'Story / TikTok Cover', category: 'Social Media',
    width: 1080, height: 1920, bg: { type: 'gradient', color: '#0f766e', color2: '#0f172a', angle: 160 },
    layers: [
      { id: 'st1', type: 'shape', name: 'Thẻ kính mờ', shapeType: 'roundRect', x: 540, y: 960, width: 880, height: 920, radius: 44, rotation: 0, opacity: 0.16, blendMode: 'source-over', visible: true, locked: false, fill: '#ffffff', stroke: '#5eead4', strokeWidth: 3 },
      { id: 'st2', type: 'text', name: 'Tiêu đề Story', text: '5 MẸO CHỤP ẢNH\nBẰNG ĐIỆN THOẠI', x: 540, y: 780, width: 780, height: 260, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 78, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center', lineHeight: 1.2 },
      { id: 'st3', type: 'text', name: 'Mô tả', text: 'Ánh sáng tự nhiên • Bố cục 1/3\nChỉnh màu hậu kỳ ngay trên máy', x: 540, y: 1120, width: 760, height: 180, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 38, fontWeight: '600', fontFamily: '"Nunito", sans-serif', color: '#ccfbf1', align: 'center', lineHeight: 1.45 }
    ]
  },
  {
    id: 'tpl_podcast', name: 'Podcast / Talkshow Cover', category: 'Social Media',
    width: 1080, height: 1080, bg: { type: 'gradient', color: '#1e1b4b', color2: '#312e81', angle: 135 },
    layers: [
      { id: 'pc1', type: 'shape', name: 'Đĩa tròn nền', shapeType: 'circle', x: 540, y: 540, width: 760, height: 760, rotation: 0, opacity: 0.22, blendMode: 'screen', visible: true, locked: false, fill: '#6366f1', gradientEnd: '#ec4899', strokeWidth: 0 },
      { id: 'pc2', type: 'shape', name: 'Thẻ tập', shapeType: 'roundRect', x: 540, y: 210, width: 280, height: 60, radius: 30, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#f59e0b', strokeWidth: 0 },
      { id: 'pc3', type: 'text', name: 'Số tập', text: 'EPISODE #12', x: 540, y: 210, width: 260, height: 50, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#111827', align: 'center' },
      { id: 'pc4', type: 'text', name: 'Tên Podcast', text: 'CHUYỆN NGHỀ\nSÁNG TẠO', x: 540, y: 520, width: 860, height: 280, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 96, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center', lineHeight: 1.15 },
      { id: 'pc5', type: 'text', name: 'Host', text: 'PHÁT SÓNG TRÊN SPOTIFY & YOUTUBE', x: 540, y: 840, width: 800, height: 60, rotation: 0, opacity: 0.8, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#c7d2fe', align: 'center' }
    ]
  },
  {
    id: 'tpl_poster_event', name: 'Poster Sự Kiện Neon', category: 'Events',
    width: 1080, height: 1350, bg: { type: 'gradient', color: '#09090b', color2: '#1e1b4b', angle: 180 },
    layers: [
      { id: 'e1', type: 'shape', name: 'Ánh sáng Neon', shapeType: 'circle', x: 540, y: 460, width: 580, height: 580, rotation: 0, opacity: 0.45, blendMode: 'screen', visible: true, locked: false, fill: '#06b6d4', gradientEnd: '#a855f7', strokeWidth: 0 },
      { id: 'e2', type: 'text', name: 'Dòng phụ', text: 'LIVE CONCERT • HÀ NỘI', x: 540, y: 190, width: 880, height: 60, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#38bdf8', align: 'center' },
      { id: 'e3', type: 'text', name: 'Tên sự kiện', text: 'NEON\nNIGHTS\n2026', x: 540, y: 580, width: 900, height: 480, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 130, fontWeight: '400', fontFamily: '"Anton", Impact, sans-serif', color: '#00F5FF', strokeColor: '#ffffff', strokeWidth: 3, shadowColor: '#00F5FF', shadowBlur: 28, align: 'center', lineHeight: 1.05 },
      { id: 'e4', type: 'text', name: 'Thời gian', text: '20:00 • THỨ BẢY 25.12\nNHÀ HÁT LỚN • MIỄN PHÍ VÉ', x: 540, y: 1120, width: 860, height: 140, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 34, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'center', lineHeight: 1.4 }
    ]
  },
  {
    id: 'tpl_workshop', name: 'Poster Workshop / Webinar', category: 'Events',
    width: 1080, height: 1350, bg: { type: 'solid', color: '#f8fafc' },
    layers: [
      { id: 'w1', type: 'shape', name: 'Đầu trang xanh', shapeType: 'roundRect', x: 540, y: 240, width: 960, height: 340, radius: 36, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#2563eb', gradientEnd: '#4f46e5', strokeWidth: 0 },
      { id: 'w2', type: 'text', name: 'Nhãn Workshop', text: 'ONLINE WORKSHOP • MIỄN PHÍ', x: 540, y: 145, width: 860, height: 50, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#bfdbfe', align: 'center' },
      { id: 'w3', type: 'text', name: 'Chủ đề', text: 'TƯ DUY THIẾT KẾ\nCHO NGƯỜI MỚI', x: 540, y: 270, width: 880, height: 180, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 66, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center', lineHeight: 1.2 },
      { id: 'w4', type: 'shape', name: 'Khung nội dung', shapeType: 'roundRect', x: 540, y: 740, width: 960, height: 520, radius: 32, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#ffffff', stroke: '#e2e8f0', strokeWidth: 3, shadowBlur: 24, shadowColor: 'rgba(15,23,42,0.08)', shadowY: 8 },
      { id: 'w5', type: 'text', name: 'Nội dung chính', text: '• Quy tắc bố cục & căn lề\n• Phối màu hài hòa dễ ứng dụng\n• Thực hành tạo Poster trong 15 phút', x: 540, y: 740, width: 840, height: 360, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 42, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#1e293b', align: 'left', lineHeight: 1.65 },
      { id: 'w6', type: 'shape', name: 'Nút đăng ký', shapeType: 'roundRect', x: 540, y: 1160, width: 520, height: 96, radius: 48, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#10b981', strokeWidth: 0 },
      { id: 'w7', type: 'text', name: 'Chữ nút', text: 'ĐĂNG KÝ NGAY • 20:00 THỨ 6', x: 540, y: 1160, width: 500, height: 60, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center' }
    ]
  },
  {
    id: 'tpl_business', name: 'Banner Quảng Cáo Doanh Nghiệp', category: 'Marketing',
    width: 1600, height: 600, bg: { type: 'gradient', color: '#111827', color2: '#1f2937', angle: 90 },
    layers: [
      { id: 'b1', type: 'shape', name: 'Khối nhấn phải', shapeType: 'circle', x: 1320, y: 300, width: 520, height: 520, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fill: '#4F9CF9', gradientEnd: '#2563eb', strokeWidth: 0 },
      { id: 'b2', type: 'text', name: 'Tiêu đề chính', text: 'GIẢI PHÁP THIẾT KẾ SỐ', x: 520, y: 225, width: 920, height: 110, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 68, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'left' },
      { id: 'b3', type: 'text', name: 'Mô tả phụ', text: 'Nhanh chóng • Chuyên nghiệp • Hoạt động trực tiếp trên trình duyệt', x: 520, y: 335, width: 920, height: 70, rotation: 0, opacity: 0.85, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '600', fontFamily: '"Nunito", sans-serif', color: '#9ca3af', align: 'left' },
      { id: 'b4', type: 'shape', name: 'Nút hành động', shapeType: 'roundRect', x: 220, y: 455, width: 320, height: 72, radius: 18, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#4F9CF9', strokeWidth: 0 },
      { id: 'b5', type: 'text', name: 'Chữ nút', text: 'KHÁM PHÁ NGAY', x: 220, y: 455, width: 300, height: 50, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 26, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#ffffff', align: 'center' }
    ]
  },
  {
    id: 'tpl_food', name: 'Poster Ẩm Thực / Cafe Promo', category: 'Marketing',
    width: 1080, height: 1350, bg: { type: 'gradient', color: '#29170b', color2: '#5c2d16', angle: 150 },
    layers: [
      { id: 'f1', type: 'shape', name: 'Khung trang trí', shapeType: 'roundRect', x: 540, y: 675, width: 960, height: 1230, radius: 36, rotation: 0, opacity: 0.5, blendMode: 'source-over', visible: true, locked: false, fill: 'transparent', stroke: '#fbbf24', strokeWidth: 4 },
      { id: 'f2', type: 'text', name: 'Nhãn quán', text: 'SPECIALTY COFFEE & BAKERY', x: 540, y: 180, width: 820, height: 60, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#fcd34d', align: 'center' },
      { id: 'f3', type: 'text', name: 'Tên món', text: 'COMBO SÁNG\nNĂNG LƯỢNG', x: 540, y: 420, width: 860, height: 240, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 92, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#fffbeb', align: 'center', lineHeight: 1.15 },
      { id: 'f4', type: 'shape', name: 'Huy hiệu giá', shapeType: 'circle', x: 540, y: 790, width: 340, height: 340, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#f59e0b', gradientEnd: '#d97706', stroke: '#fef3c7', strokeWidth: 8 },
      { id: 'f5', type: 'text', name: 'Giá bán', text: 'CHỈ\n49K', x: 540, y: 790, width: 300, height: 220, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 82, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#29170b', align: 'center', lineHeight: 1.05 },
      { id: 'f6', type: 'text', name: 'Địa chỉ', text: 'ÁP DỤNG 07:00 – 11:00 HÀNG NGÀY\n01 CÀ PHÊ SỮA + 01 BÁNH SỪNG BÒ', x: 540, y: 1130, width: 860, height: 120, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#fde68a', align: 'center', lineHeight: 1.45 }
    ]
  },
  {
    id: 'tpl_quote', name: 'Quote Typography Tối Giản', category: 'Typography',
    width: 1080, height: 1080, bg: { type: 'solid', color: '#f5f0e6' },
    layers: [
      { id: 'q1', type: 'shape', name: 'Đường kẻ', shapeType: 'line', x: 540, y: 240, width: 160, height: 12, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#1c1917', strokeWidth: 4 },
      { id: 'q2', type: 'text', name: 'Trích dẫn', text: '“Sự đơn giản là đỉnh cao\ncủa sự tinh tế.”', x: 540, y: 520, width: 860, height: 280, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 66, fontWeight: '700', fontStyle: 'italic', fontFamily: '"Lora", Georgia, serif', color: '#1c1917', align: 'center', lineHeight: 1.35 },
      { id: 'q3', type: 'text', name: 'Tác giả', text: '— LEONARDO DA VINCI', x: 540, y: 770, width: 600, height: 60, rotation: 0, opacity: 0.75, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#44403c', align: 'center' }
    ]
  },
  {
    id: 'tpl_infographic', name: 'Infographic 3 Bước Học Nhanh', category: 'Education',
    width: 1080, height: 1350, bg: { type: 'gradient', color: '#0f172a', color2: '#1e293b', angle: 180 },
    layers: [
      { id: 'in1', type: 'text', name: 'Tiêu đề Infographic', text: '3 BƯỚC TẠO POSTER ĐẸP', x: 540, y: 150, width: 920, height: 100, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 64, fontWeight: '900', fontFamily: '"Nunito", sans-serif', color: '#38bdf8', align: 'center' },
      { id: 'in2', type: 'shape', name: 'Thẻ bước 1', shapeType: 'roundRect', x: 540, y: 390, width: 920, height: 230, radius: 28, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#1e293b', stroke: '#38bdf8', strokeWidth: 3 },
      { id: 'in3', type: 'text', name: 'Nội dung 1', text: '01. CHỌN BỐ CỤC RÕ RÀNG\nXác định tiêu đề chính, ảnh chủ thể và khoảng thở hợp lý.', x: 540, y: 390, width: 820, height: 170, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 34, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'left', lineHeight: 1.45 },
      { id: 'in4', type: 'shape', name: 'Thẻ bước 2', shapeType: 'roundRect', x: 540, y: 710, width: 920, height: 230, radius: 28, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#1e293b', stroke: '#a855f7', strokeWidth: 3 },
      { id: 'in5', type: 'text', name: 'Nội dung 2', text: '02. GIỚI HẠN 2–3 MÀU CHỦ ĐẠO\nĐảm bảo chữ và nền có độ tương phản cao để dễ đọc.', x: 540, y: 710, width: 820, height: 170, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 34, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'left', lineHeight: 1.45 },
      { id: 'in6', type: 'shape', name: 'Thẻ bước 3', shapeType: 'roundRect', x: 540, y: 1030, width: 920, height: 230, radius: 28, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#1e293b', stroke: '#22c55e', strokeWidth: 3 },
      { id: 'in7', type: 'text', name: 'Nội dung 3', text: '03. XUẤT ẢNH ĐÚNG TỶ LỆ\nDùng Scale 2x cho hình sắc nét trên mọi màn hình.', x: 540, y: 1030, width: 820, height: 170, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 34, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'left', lineHeight: 1.45 }
    ]
  }
];