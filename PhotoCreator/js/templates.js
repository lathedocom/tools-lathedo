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
  },
  {
    id: 'tpl_yt_review', name: 'YouTube Review Công Nghệ', category: 'YouTube',
    width: 1280, height: 720, bg: { type: 'gradient', color: '#052e16', color2: '#0f172a', angle: 135 },
    layers: [
      { id: 'yr1', type: 'shape', name: 'Vòng sáng xanh', shapeType: 'circle', x: 960, y: 360, width: 540, height: 540, rotation: 0, opacity: 0.28, blendMode: 'screen', visible: true, locked: false, fill: '#45D968', gradientEnd: '#06b6d4', strokeWidth: 0 },
      { id: 'yr2', type: 'shape', name: 'Nhãn Review', shapeType: 'roundRect', x: 250, y: 140, width: 320, height: 58, radius: 14, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#45D968', strokeWidth: 0 },
      { id: 'yr3', type: 'text', name: 'Chữ nhãn', text: 'ĐÁNH GIÁ CHI TIẾT', x: 250, y: 140, width: 300, height: 48, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 26, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#0b140e', align: 'center' },
      { id: 'yr4', type: 'text', name: 'Tiêu đề Review', text: 'CÓ ĐÁNG\nMUA 2026?', x: 410, y: 390, width: 660, height: 300, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 118, fontWeight: '400', fontFamily: '"Anton", Impact, sans-serif', color: '#ffffff', strokeColor: '#052e16', strokeWidth: 8, shadowColor: 'rgba(0,0,0,0.75)', shadowBlur: 18, shadowY: 8, align: 'left', lineHeight: 1.08 },
      { id: 'yr5', type: 'shape', name: 'Huy hiệu điểm', shapeType: 'badge', x: 1020, y: 210, width: 210, height: 210, rotation: 10, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#facc15', stroke: '#ffffff', strokeWidth: 4 },
      { id: 'yr6', type: 'text', name: 'Điểm số', text: '9.5/10', x: 1020, y: 210, width: 190, height: 70, rotation: 10, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 46, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#111827', align: 'center' }
    ]
  },
  {
    id: 'tpl_yt_vlog', name: 'Vlog Du Lịch / Lifestyle', category: 'YouTube',
    width: 1280, height: 720, bg: { type: 'gradient', color: '#7c2d12', color2: '#1e1b4b', angle: 140 },
    layers: [
      { id: 'yv1', type: 'shape', name: 'Khung mảnh', shapeType: 'roundRect', x: 640, y: 360, width: 1160, height: 600, radius: 28, rotation: 0, opacity: 0.55, blendMode: 'source-over', visible: true, locked: false, fill: 'transparent', stroke: '#fed7aa', strokeWidth: 3 },
      { id: 'yv2', type: 'text', name: 'Số tập Vlog', text: 'VLOG DU LỊCH • TẬP 08', x: 640, y: 190, width: 800, height: 54, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '800', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#fdba74', align: 'center' },
      { id: 'yv3', type: 'text', name: 'Tiêu đề Vlog', text: 'MỘT NGÀY Ở\nĐÀ LẠT', x: 640, y: 390, width: 980, height: 240, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 98, fontWeight: '700', fontFamily: '"Lora", Georgia, serif', color: '#fff7ed', shadowColor: 'rgba(0,0,0,0.65)', shadowBlur: 20, shadowY: 6, align: 'center', lineHeight: 1.15 },
      { id: 'yv4', type: 'text', name: 'Dòng mô tả', text: 'CÀ PHÊ SÁNG • SĂN MÂY • ẨM THỰC ĐỊA PHƯƠNG', x: 640, y: 560, width: 900, height: 50, rotation: 0, opacity: 0.85, blendMode: 'source-over', visible: true, locked: false, fontSize: 24, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#ffedd5', align: 'center' }
    ]
  },
  {
    id: 'tpl_ig_carousel', name: 'Instagram Carousel Cover', category: 'Social Media',
    width: 1080, height: 1080, bg: { type: 'gradient', color: '#0f172a', color2: '#1e1b4b', angle: 145 },
    layers: [
      { id: 'ic1', type: 'shape', name: 'Thẻ số trang', shapeType: 'roundRect', x: 200, y: 150, width: 170, height: 56, radius: 28, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#45D968', strokeWidth: 0 },
      { id: 'ic2', type: 'text', name: 'Số trang', text: '01 / 07', x: 200, y: 150, width: 150, height: 44, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 26, fontWeight: '800', fontFamily: '"JetBrains Mono", monospace', color: '#0b140e', align: 'center' },
      { id: 'ic3', type: 'text', name: 'Tiêu đề chính', text: '7 THÓI QUEN\nĐỌC SÁCH\nHIỆU QUẢ', x: 540, y: 500, width: 860, height: 380, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 96, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#ffffff', gradientEnd: '#a7f3d0', align: 'left', lineHeight: 1.15 },
      { id: 'ic4', type: 'shape', name: 'Đường phân cách', shapeType: 'line', x: 540, y: 800, width: 860, height: 12, rotation: 0, opacity: 0.4, blendMode: 'source-over', visible: true, locked: false, fill: '#94a3b8', strokeWidth: 3 },
      { id: 'ic5', type: 'text', name: 'Kêu gọi lướt', text: 'LƯU LẠI & LƯỚT SANG TRÁI →', x: 540, y: 880, width: 860, height: 60, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#45D968', align: 'left' }
    ]
  },
  {
    id: 'tpl_fb_cover', name: 'Ảnh Bìa Facebook Cá Nhân', category: 'Social Media',
    width: 1640, height: 624, bg: { type: 'gradient', color: '#0b1120', color2: '#134e4a', angle: 120 },
    layers: [
      { id: 'fb1', type: 'shape', name: 'Thanh nhấn trái', shapeType: 'roundRect', x: 120, y: 312, width: 14, height: 340, radius: 7, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#45D968', strokeWidth: 0 },
      { id: 'fb2', type: 'shape', name: 'Khối trang trí phải', shapeType: 'circle', x: 1420, y: 312, width: 480, height: 480, rotation: 0, opacity: 0.22, blendMode: 'screen', visible: true, locked: false, fill: '#2dd4bf', strokeWidth: 0 },
      { id: 'fb3', type: 'text', name: 'Tên thương hiệu', text: 'CREATIVE STUDIO', x: 660, y: 235, width: 980, height: 110, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 82, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#ffffff', align: 'left' },
      { id: 'fb4', type: 'text', name: 'Chuyên môn', text: 'THIẾT KẾ ĐỒ HỌA • PHÁT TRIỂN ỨNG DỤNG • SÁNG TẠO NỘI DUNG', x: 660, y: 345, width: 980, height: 64, rotation: 0, opacity: 0.88, blendMode: 'source-over', visible: true, locked: false, fontSize: 26, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#99f6e4', align: 'left' },
      { id: 'fb5', type: 'text', name: 'Website', text: 'WWW.YOURWEBSITE.COM', x: 660, y: 440, width: 980, height: 50, rotation: 0, opacity: 0.75, blendMode: 'source-over', visible: true, locked: false, fontSize: 24, fontWeight: '700', fontFamily: '"JetBrains Mono", monospace', color: '#cbd5e1', align: 'left' }
    ]
  },
  {
    id: 'tpl_ecom_product', name: 'Sale Sàn TMĐT / Sản Phẩm', category: 'Marketing',
    width: 1080, height: 1080, bg: { type: 'gradient', color: '#ea580c', color2: '#991b1b', angle: 145 },
    layers: [
      { id: 'ec1', type: 'shape', name: 'Dải Freeship', shapeType: 'roundRect', x: 540, y: 120, width: 640, height: 74, radius: 37, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#fef08a', strokeWidth: 0 },
      { id: 'ec2', type: 'text', name: 'Chữ Freeship', text: 'FREESHIP TOÀN QUỐC • 12.12', x: 540, y: 120, width: 620, height: 54, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#991b1b', align: 'center' },
      { id: 'ec3', type: 'shape', name: 'Khung đặt ảnh SP', shapeType: 'roundRect', x: 540, y: 520, width: 760, height: 560, radius: 36, rotation: 0, opacity: 0.96, blendMode: 'source-over', visible: true, locked: false, fill: '#ffffff', stroke: '#fde047', strokeWidth: 6, shadowBlur: 24, shadowColor: 'rgba(0,0,0,0.35)', shadowY: 10 },
      { id: 'ec4', type: 'text', name: 'Gợi ý ảnh', text: 'CHÈN ẢNH SẢN PHẨM\nVÀO KHUNG NÀY', x: 540, y: 520, width: 620, height: 150, rotation: 0, opacity: 0.45, blendMode: 'source-over', visible: true, locked: false, fontSize: 42, fontWeight: '800', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#475569', align: 'center', lineHeight: 1.35 },
      { id: 'ec5', type: 'shape', name: 'Nhãn giá', shapeType: 'roundRect', x: 540, y: 920, width: 680, height: 112, radius: 24, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#18181b', stroke: '#facc15', strokeWidth: 4 },
      { id: 'ec6', type: 'text', name: 'Giá ưu đãi', text: 'SIÊU DEAL CHỈ 199K', x: 540, y: 920, width: 640, height: 80, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 54, fontWeight: '400', fontFamily: '"Anton", Impact, sans-serif', color: '#fde047', align: 'center' }
    ]
  },
  {
    id: 'tpl_hiring', name: 'Poster Tuyển Dụng Nhân Sự', category: 'Marketing',
    width: 1080, height: 1350, bg: { type: 'gradient', color: '#0f172a', color2: '#1e3a8a', angle: 160 },
    layers: [
      { id: 'hr1', type: 'shape', name: 'Nhãn Hiring', shapeType: 'roundRect', x: 540, y: 155, width: 340, height: 60, radius: 30, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#38bdf8', strokeWidth: 0 },
      { id: 'hr2', type: 'text', name: 'Chữ Hiring', text: 'WE ARE HIRING', x: 540, y: 155, width: 320, height: 48, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#0f172a', align: 'center' },
      { id: 'hr3', type: 'text', name: 'Vị trí tuyển', text: 'TUYỂN DỤNG\nTHIẾT KẾ ĐỒ HỌA', x: 540, y: 360, width: 920, height: 220, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 78, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#ffffff', align: 'center', lineHeight: 1.2 },
      { id: 'hr4', type: 'shape', name: 'Khung quyền lợi', shapeType: 'roundRect', x: 540, y: 780, width: 900, height: 460, radius: 32, rotation: 0, opacity: 0.96, blendMode: 'source-over', visible: true, locked: false, fill: '#ffffff', strokeWidth: 0, shadowBlur: 24, shadowColor: 'rgba(0,0,0,0.35)', shadowY: 10 },
      { id: 'hr5', type: 'text', name: 'Chi tiết công việc', text: '• Thu nhập: 15 – 25 Triệu + Thưởng\n• Làm việc linh hoạt (Hybrid / Remote)\n• Môi trường trẻ, thiết bị hiện đại\n• Đóng BHXH đầy đủ, du lịch hàng năm', x: 540, y: 780, width: 780, height: 340, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 36, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#1e293b', align: 'left', lineHeight: 1.65 },
      { id: 'hr6', type: 'shape', name: 'Nút ứng tuyển', shapeType: 'roundRect', x: 540, y: 1160, width: 520, height: 96, radius: 48, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#45D968', strokeWidth: 0 },
      { id: 'hr7', type: 'text', name: 'Chữ nút', text: 'GỬI CV NGAY HÔM NAY', x: 540, y: 1160, width: 480, height: 60, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#0b140e', align: 'center' }
    ]
  },
  {
    id: 'tpl_grand_opening', name: 'Poster Khai Trương Hồng Phát', category: 'Events',
    width: 1080, height: 1350, bg: { type: 'gradient', color: '#450a0a', color2: '#7f1d1d', angle: 165 },
    layers: [
      { id: 'go1', type: 'shape', name: 'Viền vàng ngoài', shapeType: 'roundRect', x: 540, y: 675, width: 960, height: 1230, radius: 32, rotation: 0, opacity: 0.85, blendMode: 'source-over', visible: true, locked: false, fill: 'transparent', stroke: '#fbbf24', strokeWidth: 5 },
      { id: 'go2', type: 'text', name: 'Lời mời', text: 'TRÂN TRỌNG KÍNH MỜI • GRAND OPENING', x: 540, y: 190, width: 860, height: 60, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '800', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#fde68a', align: 'center' },
      { id: 'go3', type: 'text', name: 'Tiêu đề lớn', text: 'KHAI TRƯƠNG\nHỒNG PHÁT', x: 540, y: 450, width: 880, height: 260, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 96, fontWeight: '700', fontFamily: '"Lora", Georgia, serif', color: '#fef08a', gradientEnd: '#f59e0b', shadowColor: 'rgba(0,0,0,0.55)', shadowBlur: 16, shadowY: 6, align: 'center', lineHeight: 1.2 },
      { id: 'go4', type: 'shape', name: 'Huy hiệu ưu đãi', shapeType: 'badge', x: 540, y: 800, width: 320, height: 320, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#f59e0b', gradientEnd: '#fbbf24', stroke: '#fffbeb', strokeWidth: 6 },
      { id: 'go5', type: 'text', name: 'Mức giảm', text: 'ƯU ĐÃI\n-30%', x: 540, y: 800, width: 260, height: 180, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 64, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#450a0a', align: 'center', lineHeight: 1.1 },
      { id: 'go6', type: 'text', name: 'Thời gian địa điểm', text: '08:30 • CHỦ NHẬT 20.12.2026\nTẶNG QUÀ CHO 100 KHÁCH ĐẦU TIÊN', x: 540, y: 1130, width: 860, height: 120, rotation: 0, opacity: 0.95, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#fef3c7', align: 'center', lineHeight: 1.45 }
    ]
  },
  {
    id: 'tpl_quote_dark', name: 'Quote Tối Giản Nền Tối', category: 'Typography',
    width: 1080, height: 1080, bg: { type: 'gradient', color: '#09090b', color2: '#18181b', angle: 180 },
    layers: [
      { id: 'qd1', type: 'shape', name: 'Thanh xanh nhấn', shapeType: 'roundRect', x: 540, y: 250, width: 120, height: 10, radius: 5, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#45D968', strokeWidth: 0 },
      { id: 'qd2', type: 'text', name: 'Câu trích dẫn', text: '“Kỷ luật là cầu nối giữa\nmục tiêu và thành tựu.”', x: 540, y: 520, width: 860, height: 280, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 68, fontWeight: '700', fontStyle: 'italic', fontFamily: '"Lora", Georgia, serif', color: '#f8fafc', align: 'center', lineHeight: 1.4 },
      { id: 'qd3', type: 'text', name: 'Tác giả', text: '— JIM ROHN', x: 540, y: 780, width: 600, height: 60, rotation: 0, opacity: 0.8, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '800', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#45D968', align: 'center' }
    ]
  },
  {
    id: 'tpl_book_cover', name: 'Bìa Ebook / Tài Liệu Số', category: 'Typography',
    width: 1080, height: 1440, bg: { type: 'gradient', color: '#1e293b', color2: '#0f172a', angle: 155 },
    layers: [
      { id: 'bk1', type: 'shape', name: 'Khối tròn nền', shapeType: 'circle', x: 540, y: 760, width: 620, height: 620, rotation: 0, opacity: 0.18, blendMode: 'screen', visible: true, locked: false, fill: '#38bdf8', gradientEnd: '#818cf8', strokeWidth: 0 },
      { id: 'bk2', type: 'shape', name: 'Gáy sách trái', shapeType: 'rect', x: 32, y: 720, width: 64, height: 1440, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fill: '#38bdf8', strokeWidth: 0 },
      { id: 'bk3', type: 'text', name: 'Nhãn trên', text: 'CẨM NANG THỰC HÀNH • 2026', x: 570, y: 200, width: 820, height: 54, rotation: 0, opacity: 0.85, blendMode: 'source-over', visible: true, locked: false, fontSize: 28, fontWeight: '800', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#7dd3fc', align: 'center' },
      { id: 'bk4', type: 'text', name: 'Tên sách', text: 'NGHỆ THUẬT\nTẬP TRUNG', x: 570, y: 560, width: 840, height: 280, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 98, fontWeight: '700', fontFamily: '"Lora", Georgia, serif', color: '#ffffff', align: 'center', lineHeight: 1.2 },
      { id: 'bk5', type: 'text', name: 'Phụ đề', text: 'Phương pháp ghi chú thông minh và\nxây dựng trí nhớ dài hạn mỗi ngày', x: 570, y: 840, width: 780, height: 130, rotation: 0, opacity: 0.85, blendMode: 'source-over', visible: true, locked: false, fontSize: 34, fontWeight: '600', fontFamily: '"Nunito", sans-serif', color: '#cbd5e1', align: 'center', lineHeight: 1.5 },
      { id: 'bk6', type: 'text', name: 'Tác giả', text: 'TÁC GIẢ: TÊN CỦA BẠN', x: 570, y: 1260, width: 760, height: 60, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 30, fontWeight: '800', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#38bdf8', align: 'center' }
    ]
  },
  {
    id: 'tpl_edu_compare', name: 'So Sánh Nên / Không Nên', category: 'Education',
    width: 1080, height: 1350, bg: { type: 'gradient', color: '#0f172a', color2: '#18181b', angle: 180 },
    layers: [
      { id: 'cp1', type: 'text', name: 'Tiêu đề so sánh', text: 'THIẾT KẾ: NÊN & KHÔNG NÊN', x: 540, y: 150, width: 960, height: 100, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 58, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#ffffff', align: 'center' },
      { id: 'cp2', type: 'shape', name: 'Cột Không Nên', shapeType: 'roundRect', x: 295, y: 740, width: 450, height: 920, radius: 28, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#1f161a', stroke: '#f05a5a', strokeWidth: 4 },
      { id: 'cp3', type: 'text', name: 'Tiêu đề trái', text: '✗ KHÔNG NÊN', x: 295, y: 360, width: 400, height: 70, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 40, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#f05a5a', align: 'center' },
      { id: 'cp4', type: 'text', name: 'Nội dung trái', text: '• Dùng quá 4 font chữ\n\n• Nền và chữ ít tương phản\n\n• Nhồi nhét sát mép khung\n\n• Xuất ảnh độ phân giải thấp', x: 295, y: 760, width: 380, height: 620, rotation: 0, opacity: 0.92, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#fecaca', align: 'left', lineHeight: 1.45 },
      { id: 'cp5', type: 'shape', name: 'Cột Nên Làm', shapeType: 'roundRect', x: 785, y: 740, width: 450, height: 920, radius: 28, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#122119', stroke: '#45D968', strokeWidth: 4 },
      { id: 'cp6', type: 'text', name: 'Tiêu đề phải', text: '✓ NÊN LÀM', x: 785, y: 360, width: 400, height: 70, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 40, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#45D968', align: 'center' },
      { id: 'cp7', type: 'text', name: 'Nội dung phải', text: '• Tối đa 2 font đồng bộ\n\n• Chữ nổi bật, dễ đọc ngay\n\n• Chừa vùng an toàn 6%\n\n• Xuất Scale 2x sắc nét', x: 785, y: 760, width: 380, height: 620, rotation: 0, opacity: 0.95, blendMode: 'source-over', visible: true, locked: false, fontSize: 32, fontWeight: '700', fontFamily: '"Nunito", sans-serif', color: '#dcfce7', align: 'left', lineHeight: 1.45 }
    ]
  },
  {
    id: 'tpl_edu_checklist', name: 'Checklist Học Tập (Story)', category: 'Education',
    width: 1080, height: 1920, bg: { type: 'gradient', color: '#064e3b', color2: '#0f172a', angle: 170 },
    layers: [
      { id: 'cl1', type: 'text', name: 'Tiêu đề Checklist', text: 'CHECKLIST\nMỖI NGÀY', x: 540, y: 300, width: 860, height: 220, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 92, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#ffffff', align: 'center', lineHeight: 1.15 },
      { id: 'cl2', type: 'shape', name: 'Mục 1', shapeType: 'roundRect', x: 540, y: 660, width: 880, height: 180, radius: 28, rotation: 0, opacity: 0.92, blendMode: 'source-over', visible: true, locked: false, fill: '#1e293b', stroke: '#45D968', strokeWidth: 3 },
      { id: 'cl3', type: 'text', name: 'Nội dung 1', text: '☑  Đọc 20 trang sách & ghi chú ý chính', x: 540, y: 660, width: 780, height: 100, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 38, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'left' },
      { id: 'cl4', type: 'shape', name: 'Mục 2', shapeType: 'roundRect', x: 540, y: 900, width: 880, height: 180, radius: 28, rotation: 0, opacity: 0.92, blendMode: 'source-over', visible: true, locked: false, fill: '#1e293b', stroke: '#45D968', strokeWidth: 3 },
      { id: 'cl5', type: 'text', name: 'Nội dung 2', text: '☑  Ôn tập Flashcard 15 phút buổi sáng', x: 540, y: 900, width: 780, height: 100, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 38, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'left' },
      { id: 'cl6', type: 'shape', name: 'Mục 3', shapeType: 'roundRect', x: 540, y: 1140, width: 880, height: 180, radius: 28, rotation: 0, opacity: 0.92, blendMode: 'source-over', visible: true, locked: false, fill: '#1e293b', stroke: '#38bdf8', strokeWidth: 3 },
      { id: 'cl7', type: 'text', name: 'Nội dung 3', text: '☐  Hoàn thành 2 phiên Deep Work 45p', x: 540, y: 1140, width: 780, height: 100, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 38, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'left' },
      { id: 'cl8', type: 'shape', name: 'Mục 4', shapeType: 'roundRect', x: 540, y: 1380, width: 880, height: 180, radius: 28, rotation: 0, opacity: 0.92, blendMode: 'source-over', visible: true, locked: false, fill: '#1e293b', stroke: '#38bdf8', strokeWidth: 3 },
      { id: 'cl9', type: 'text', name: 'Nội dung 4', text: '☐  Tổng kết 3 điều học được cuối ngày', x: 540, y: 1380, width: 780, height: 100, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 38, fontWeight: '800', fontFamily: '"Nunito", sans-serif', color: '#f8fafc', align: 'left' }
    ]
  },
  {
    id: 'tpl_biz_card', name: 'Danh Thiếp Cá Nhân (Card)', category: 'Business',
    width: 1050, height: 600, bg: { type: 'gradient', color: '#111318', color2: '#1e293b', angle: 135 },
    layers: [
      { id: 'bc1', type: 'shape', name: 'Thanh nhấn dọc', shapeType: 'roundRect', x: 96, y: 300, width: 12, height: 420, radius: 6, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fill: '#45D968', strokeWidth: 0 },
      { id: 'bc2', type: 'shape', name: 'Logo tròn', shapeType: 'circle', x: 890, y: 150, width: 130, height: 130, rotation: 0, opacity: 0.2, blendMode: 'screen', visible: true, locked: false, fill: '#45D968', stroke: '#45D968', strokeWidth: 4 },
      { id: 'bc3', type: 'text', name: 'Họ tên', text: 'NGUYỄN MINH AN', x: 470, y: 175, width: 680, height: 80, rotation: 0, opacity: 1, blendMode: 'source-over', visible: true, locked: false, fontSize: 54, fontWeight: '900', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#ffffff', align: 'left' },
      { id: 'bc4', type: 'text', name: 'Chức danh', text: 'PRODUCT DESIGNER & DEVELOPER', x: 470, y: 245, width: 680, height: 50, rotation: 0, opacity: 0.9, blendMode: 'source-over', visible: true, locked: false, fontSize: 24, fontWeight: '800', fontFamily: '"Be Vietnam Pro", sans-serif', color: '#45D968', align: 'left' },
      { id: 'bc5', type: 'text', name: 'Thông tin liên hệ', text: 'TEL:  +84 912 345 678\nMAIL: hello@studio.vn\nWEB:  tools.lathedo.com', x: 470, y: 420, width: 680, height: 150, rotation: 0, opacity: 0.85, blendMode: 'source-over', visible: true, locked: false, fontSize: 24, fontWeight: '600', fontFamily: '"JetBrains Mono", monospace', color: '#cbd5e1', align: 'left', lineHeight: 1.65 }
    ]
  }
];