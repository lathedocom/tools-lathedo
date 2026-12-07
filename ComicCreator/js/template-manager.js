/**
 * TemplateManager – 38 Mẫu bố cục trang có thể chỉnh sửa, 16 hình dạng Khung (gồm Tròn, Elip, Oval) & quản lý Mẫu cá nhân.
 */
class TemplateManager {
  constructor(storage) {
    this.storage = storage;
    this.customTemplates = [];
    this.pagePresets = {
      A4: { label: 'A4', width: 794, height: 1123 },
      A5: { label: 'A5', width: 559, height: 794 },
      Vuong: { label: 'Vuông (1:1)', width: 1080, height: 1080 },
      '16:9': { label: '16:9 Ngang', width: 1280, height: 720 },
      '9:16': { label: '9:16 Dọc', width: 720, height: 1280 },
      Webtoon: { label: 'Webtoon dọc', width: 800, height: 2400 }
    };

    this.panelShapes = [
      { id: 'rect', name: 'Hình chữ nhật', w: 260, h: 200 },
      { id: 'square', name: 'Hình vuông', w: 220, h: 220 },
      { id: 'h-rect', name: 'Chữ nhật ngang', w: 360, h: 160 },
      { id: 'v-rect', name: 'Chữ nhật dọc', w: 170, h: 320 },
      { id: 'rounded', name: 'Bo góc mềm', w: 260, h: 200, radius: 22 },
      { id: 'circle', name: 'Hình tròn', w: 220, h: 220 },
      { id: 'ellipse', name: 'Hình Elip ngang', w: 300, h: 190 },
      { id: 'oval', name: 'Hình Oval dọc', w: 190, h: 280 },
      { id: 'trapezoid', name: 'Hình thang', w: 280, h: 200, points: [[0.12,0],[0.88,0],[1,1],[0,1]] },
      { id: 'parallelogram', name: 'Hình bình hành', w: 280, h: 200, points: [[0.15,0],[1,0],[0.85,1],[0,1]] },
      { id: 'diag-left', name: 'Cắt chéo trái', w: 280, h: 220, points: [[0,0],[1,0],[0.78,1],[0,1]] },
      { id: 'diag-right', name: 'Cắt chéo phải', w: 280, h: 220, points: [[0.22,0],[1,0],[1,1],[0,1]] },
      { id: 'polygon', name: 'Đa giác lục giác', w: 240, h: 220, points: [[0.25,0],[0.75,0],[1,0.5],[0.75,1],[0.25,1],[0,0.5]] },
      { id: 'irregular', name: 'Khung phá cách', w: 280, h: 220, points: [[0.04,0.06],[0.96,0],[1,0.88],[0.82,1],[0,0.92]] },
      { id: 'overlapping', name: 'Khung chèn chồng', w: 240, h: 190, borderWidth: 4, shadow: true },
      { id: 'borderless', name: 'Khung không viền', w: 260, h: 200, borderWidth: 0 }
    ];

    this.pageTemplates = this._buildDefaultPageTemplates();
  }

  async loadCustomTemplates() {
    this.customTemplates = await this.storage.getCustomTemplates();
    return this.customTemplates;
  }

  async saveCustomTemplate(tpl) {
    await this.storage.saveCustomTemplate(tpl);
    await this.loadCustomTemplates();
  }

  async deleteCustomTemplate(id) {
    await this.storage.deleteCustomTemplate(id);
    await this.loadCustomTemplates();
  }

  _buildDefaultPageTemplates() {
    const g = 0.025;
    const m = 0.04;
    const grid = (cols, rows) => {
      const panels = [];
      const cw = (1 - 2 * m - (cols - 1) * g) / cols;
      const ch = (1 - 2 * m - (rows - 1) * g) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          panels.push({ x: m + c * (cw + g), y: m + r * (ch + g), w: cw, h: ch, shape: 'rect' });
        }
      }
      return panels;
    };

    return [
      // KỂ CHUYỆN (8)
      { id: 'st-4', group: 'KỂ CHUYỆN', name: '4 Khung cổ điển', desc: 'Lưới 2×2 cân đối cho kể chuyện cổ điển', panels: grid(2, 2) },
      { id: 'st-6', group: 'KỂ CHUYỆN', name: '6 Khung tiêu chuẩn', desc: 'Lưới 2×3 tiêu chuẩn truyện tranh', panels: grid(2, 3) },
      { id: 'st-9', group: 'KỂ CHUYỆN', name: '9 Khung chi tiết', desc: 'Lưới 3×3 nhịp kể chậm, giàu chi tiết', panels: grid(3, 3) },
      { id: 'st-asym', group: 'KỂ CHUYỆN', name: 'Lưới bất đối xứng', desc: 'Bố cục bất đối xứng tạo điểm nhấn', panels: [
        { x: 0.04, y: 0.04, w: 0.58, h: 0.30, shape: 'rect' },
        { x: 0.645, y: 0.04, w: 0.315, h: 0.30, shape: 'rect' },
        { x: 0.04, y: 0.365, w: 0.315, h: 0.28, shape: 'rect' },
        { x: 0.38, y: 0.365, w: 0.58, h: 0.28, shape: 'rect' },
        { x: 0.04, y: 0.67, w: 0.92, h: 0.29, shape: 'rect' }
      ]},
      { id: 'st-est', group: 'KỂ CHUYỆN', name: 'Toàn cảnh mở đầu', desc: 'Khung toàn cảnh lớn mở đầu + 3 khung cận', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.48, shape: 'rect' },
        { x: 0.04, y: 0.545, w: 0.29, h: 0.415, shape: 'rect' },
        { x: 0.355, y: 0.545, w: 0.29, h: 0.415, shape: 'rect' },
        { x: 0.67, y: 0.545, w: 0.29, h: 0.415, shape: 'rect' }
      ]},
      { id: 'st-seq', group: 'KỂ CHUYỆN', name: 'Chuỗi 4 khung ngang', desc: '4 khung ngang liên tiếp theo trình tự', panels: grid(1, 4) },
      { id: 'st-lshape', group: 'KỂ CHUYỆN', name: 'Bố cục chữ L (5 khung)', desc: '1 khung dọc dài bên trái + 4 khung nhỏ bên phải', panels: [
        { x: 0.04, y: 0.04, w: 0.38, h: 0.92, shape: 'rect' },
        { x: 0.445, y: 0.04, w: 0.245, h: 0.445, shape: 'rect' },
        { x: 0.715, y: 0.04, w: 0.245, h: 0.445, shape: 'rect' },
        { x: 0.445, y: 0.515, w: 0.245, h: 0.445, shape: 'rect' },
        { x: 0.715, y: 0.515, w: 0.245, h: 0.445, shape: 'rect' }
      ]},
      { id: 'st-cover', group: 'KỂ CHUYỆN', name: 'Trang bìa truyện', desc: 'Khung minh họa tràn trang + dải tiêu đề + thẻ tóm tắt', panels: [
        { x: 0.03, y: 0.03, w: 0.94, h: 0.94, shape: 'rect', borderWidth: 4 },
        { x: 0.08, y: 0.07, w: 0.84, h: 0.14, shape: 'borderless', borderWidth: 0, fill: '#f5c518' },
        { x: 0.14, y: 0.82, w: 0.72, h: 0.10, shape: 'rounded', radius: 10, fill: '#181b22', borderWidth: 2 }
      ]},

      // HÀNH ĐỘNG (8)
      { id: 'ac-diag', group: 'HÀNH ĐỘNG', name: 'Cắt chéo kịch tính', desc: 'Các khung cắt chéo mạnh mẽ cho cảnh hành động', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.26, shape: 'diag-left', points: [[0,0],[1,0],[1,0.78],[0,1]] },
        { x: 0.04, y: 0.29, w: 0.92, h: 0.36, shape: 'parallelogram', points: [[0,0.16],[1,0],[1,0.84],[0,1]] },
        { x: 0.04, y: 0.64, w: 0.92, h: 0.32, shape: 'diag-right', points: [[0,0.22],[1,0],[1,1],[0,1]] }
      ]},
      { id: 'ac-splash', group: 'HÀNH ĐỘNG', name: 'Tràn trang cao trào', desc: '1 khung tràn trang + 2 khung chèn chồng', panels: [
        { x: 0.03, y: 0.03, w: 0.94, h: 0.94, shape: 'rect' },
        { x: 0.07, y: 0.07, w: 0.34, h: 0.22, shape: 'overlapping', borderWidth: 4 },
        { x: 0.59, y: 0.71, w: 0.34, h: 0.22, shape: 'overlapping', borderWidth: 4 }
      ]},
      { id: 'ac-break', group: 'HÀNH ĐỘNG', name: 'Phá vỡ khung hình', desc: 'Khung trung tâm nổi bật phá vỡ lưới nền', panels: [
        { x: 0.04, y: 0.04, w: 0.44, h: 0.44, shape: 'rect' },
        { x: 0.52, y: 0.04, w: 0.44, h: 0.44, shape: 'rect' },
        { x: 0.04, y: 0.52, w: 0.44, h: 0.44, shape: 'rect' },
        { x: 0.52, y: 0.52, w: 0.44, h: 0.44, shape: 'rect' },
        { x: 0.22, y: 0.28, w: 0.56, h: 0.44, shape: 'irregular', points: [[0.06,0],[1,0.08],[0.94,1],[0,0.92]], borderWidth: 4 }
      ]},
      { id: 'ac-cine', group: 'HÀNH ĐỘNG', name: '3 Khung điện ảnh', desc: '3 khung màn ảnh rộng điện ảnh', panels: grid(1, 3) },
      { id: 'ac-vert', group: 'HÀNH ĐỘNG', name: 'Hành động cột dọc', desc: '3 cột dọc tốc độ cao', panels: grid(3, 1) },
      { id: 'ac-multi', group: 'HÀNH ĐỘNG', name: 'Đa góc máy nhanh', desc: 'Nhiều góc máy nhanh quanh tâm điểm', panels: [
        { x: 0.04, y: 0.04, w: 0.44, h: 0.24, shape: 'rect' },
        { x: 0.52, y: 0.04, w: 0.44, h: 0.24, shape: 'rect' },
        { x: 0.04, y: 0.31, w: 0.92, h: 0.34, shape: 'trapezoid', points: [[0.05,0],[0.95,0],[1,1],[0,1]] },
        { x: 0.04, y: 0.68, w: 0.29, h: 0.28, shape: 'rect' },
        { x: 0.355, y: 0.68, w: 0.29, h: 0.28, shape: 'rect' },
        { x: 0.67, y: 0.68, w: 0.29, h: 0.28, shape: 'rect' }
      ]},
      { id: 'ac-chase7', group: 'HÀNH ĐỘNG', name: '7 Khung nhịp nhanh', desc: 'Lưới biến thiên 2–3–2 cho cảnh rượt đuổi kịch tính', panels: [
        { x: 0.04, y: 0.04, w: 0.56, h: 0.28, shape: 'rect' },
        { x: 0.625, y: 0.04, w: 0.335, h: 0.28, shape: 'rect' },
        { x: 0.04, y: 0.345, w: 0.29, h: 0.31, shape: 'rect' },
        { x: 0.355, y: 0.345, w: 0.29, h: 0.31, shape: 'rect' },
        { x: 0.67, y: 0.345, w: 0.29, h: 0.31, shape: 'rect' },
        { x: 0.04, y: 0.68, w: 0.335, h: 0.28, shape: 'rect' },
        { x: 0.40, y: 0.68, w: 0.56, h: 0.28, shape: 'rect' }
      ]},
      { id: 'ac-vs', group: 'HÀNH ĐỘNG', name: 'Đối đầu kịch tính (VS)', desc: '2 khung cắt chéo đối diện + khung tròn tâm va chạm', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.48, shape: 'diag-left', points: [[0,0],[1,0],[1,0.72],[0,1]] },
        { x: 0.04, y: 0.46, w: 0.92, h: 0.50, shape: 'diag-right', points: [[0,0.28],[1,0],[1,1],[0,1]] },
        { x: 0.32, y: 0.37, w: 0.36, h: 0.26, shape: 'circle', borderWidth: 4, fill: '#fff8dc' }
      ]},

      // MANGA & WEBTOON (4)
      { id: 'mw-yonkoma', group: 'MANGA & WEBTOON', name: '4-Koma (Yonkoma)', desc: '4 khung đều xếp dọc cổ điển kiểu Nhật Bản', panels: [
        { x: 0.14, y: 0.04, w: 0.72, h: 0.215, shape: 'rect' },
        { x: 0.14, y: 0.275, w: 0.72, h: 0.215, shape: 'rect' },
        { x: 0.14, y: 0.51, w: 0.72, h: 0.215, shape: 'rect' },
        { x: 0.14, y: 0.745, w: 0.72, h: 0.215, shape: 'rect' }
      ]},
      { id: 'mw-manga5', group: 'MANGA & WEBTOON', name: 'Manga 5 khung động', desc: '1 khung mở lớn + 2 khung cắt chéo + 2 khung cận cảnh', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.28, shape: 'rect' },
        { x: 0.04, y: 0.345, w: 0.52, h: 0.32, shape: 'diag-left', points: [[0,0],[1,0],[0.82,1],[0,1]] },
        { x: 0.49, y: 0.345, w: 0.47, h: 0.32, shape: 'diag-right', points: [[0.20,0],[1,0],[1,1],[0,1]] },
        { x: 0.04, y: 0.69, w: 0.445, h: 0.27, shape: 'rect' },
        { x: 0.515, y: 0.69, w: 0.445, h: 0.27, shape: 'rect' }
      ]},
      { id: 'mw-webtoon', group: 'MANGA & WEBTOON', name: 'Webtoon nhịp thở', desc: '3 khung thoáng có khoảng trắng rộng cho đọc cuộn dọc', panels: [
        { x: 0.08, y: 0.05, w: 0.84, h: 0.24, shape: 'rounded', radius: 14 },
        { x: 0.14, y: 0.36, w: 0.72, h: 0.28, shape: 'rect' },
        { x: 0.04, y: 0.71, w: 0.92, h: 0.24, shape: 'borderless', borderWidth: 0, fill: '#eef2f7' }
      ]},
      { id: 'mw-eyestrip', group: 'MANGA & WEBTOON', name: 'Cận cảnh ánh mắt', desc: '2 khung lớn kèm 2 dải ngang mảnh bắt biểu cảm mắt', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.30, shape: 'rect' },
        { x: 0.04, y: 0.365, w: 0.92, h: 0.115, shape: 'rect' },
        { x: 0.04, y: 0.505, w: 0.92, h: 0.115, shape: 'rect' },
        { x: 0.04, y: 0.645, w: 0.92, h: 0.315, shape: 'rect' }
      ]},

      // HÌNH TRÒN & SÁNG TẠO (4)
      { id: 'cr-spotlight', group: 'HÌNH TRÒN & SÁNG TẠO', name: 'Tiêu điểm hình tròn', desc: '2 khung nền lớn + 1 khung tròn nổi bật trung tâm', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.44, shape: 'rect' },
        { x: 0.04, y: 0.52, w: 0.92, h: 0.44, shape: 'rect' },
        { x: 0.24, y: 0.31, w: 0.52, h: 0.37, shape: 'circle', borderWidth: 4, fill: '#ffffff' }
      ]},
      { id: 'cr-oval-mem', group: 'HÌNH TRÒN & SÁNG TẠO', name: 'Ký ức Oval lồng khung', desc: '3 khung hiện tại + 1 khung Oval hồi tưởng đặt giữa', panels: [
        { x: 0.04, y: 0.04, w: 0.445, h: 0.44, shape: 'rect' },
        { x: 0.515, y: 0.04, w: 0.445, h: 0.44, shape: 'rect' },
        { x: 0.04, y: 0.52, w: 0.92, h: 0.44, shape: 'rect' },
        { x: 0.28, y: 0.23, w: 0.44, h: 0.54, shape: 'oval', borderWidth: 3.5, borderStyle: 'dashed', fill: '#faf6ee' }
      ]},
      { id: 'cr-three-react', group: 'HÌNH TRÒN & SÁNG TẠO', name: '3 Khung tròn biểu cảm', desc: 'Toàn cảnh + 3 khung tròn phản ứng khuôn mặt + khung kết', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.40, shape: 'rect' },
        { x: 0.04, y: 0.47, w: 0.28, h: 0.20, shape: 'circle', borderWidth: 3 },
        { x: 0.36, y: 0.47, w: 0.28, h: 0.20, shape: 'circle', borderWidth: 3 },
        { x: 0.68, y: 0.47, w: 0.28, h: 0.20, shape: 'circle', borderWidth: 3 },
        { x: 0.04, y: 0.70, w: 0.92, h: 0.26, shape: 'rect' }
      ]},
      { id: 'cr-ellipse-cine', group: 'HÌNH TRÒN & SÁNG TẠO', name: 'Elip điện ảnh', desc: '4 khung góc đối xứng + 1 khung Elip lớn trung tâm', panels: [
        { x: 0.04, y: 0.04, w: 0.445, h: 0.25, shape: 'rect' },
        { x: 0.515, y: 0.04, w: 0.445, h: 0.25, shape: 'rect' },
        { x: 0.06, y: 0.33, w: 0.88, h: 0.34, shape: 'ellipse', borderWidth: 3.5, fill: '#f8fafc' },
        { x: 0.04, y: 0.71, w: 0.445, h: 0.25, shape: 'rect' },
        { x: 0.515, y: 0.71, w: 0.445, h: 0.25, shape: 'rect' }
      ]},

      // HỘI THOẠI (5)
      { id: 'dg-two', group: 'HỘI THOẠI', name: 'Đối thoại 2 người', desc: 'Đối thoại qua lại giữa 2 nhân vật', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.25, shape: 'rect' },
        { x: 0.04, y: 0.315, w: 0.445, h: 0.31, shape: 'rect' },
        { x: 0.515, y: 0.315, w: 0.445, h: 0.31, shape: 'rect' },
        { x: 0.04, y: 0.65, w: 0.445, h: 0.31, shape: 'rect' },
        { x: 0.515, y: 0.65, w: 0.445, h: 0.31, shape: 'rect' }
      ]},
      { id: 'dg-multi', group: 'HỘI THOẠI', name: 'Trò chuyện nhóm', desc: 'Hội thoại nhóm nhiều nhân vật', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.26, shape: 'rect' },
        { x: 0.04, y: 0.325, w: 0.29, h: 0.30, shape: 'rect' },
        { x: 0.355, y: 0.325, w: 0.29, h: 0.30, shape: 'rect' },
        { x: 0.67, y: 0.325, w: 0.29, h: 0.30, shape: 'rect' },
        { x: 0.04, y: 0.65, w: 0.445, h: 0.31, shape: 'rect' },
        { x: 0.515, y: 0.65, w: 0.445, h: 0.31, shape: 'rect' }
      ]},
      { id: 'dg-react', group: 'HỘI THOẠI', name: 'Cận cảnh biểu cảm', desc: 'Dải cận cảnh biểu cảm khuôn mặt', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.42, shape: 'rect' },
        { x: 0.04, y: 0.49, w: 0.92, h: 0.14, shape: 'rect' },
        { x: 0.04, y: 0.655, w: 0.92, h: 0.14, shape: 'rect' },
        { x: 0.04, y: 0.82, w: 0.92, h: 0.14, shape: 'rect' }
      ]},
      { id: 'dg-emo', group: 'HỘI THOẠI', name: 'Chuyển biến cảm xúc', desc: 'Nhịp chuyển cảm xúc từ xa đến gần', panels: [
        { x: 0.04, y: 0.04, w: 0.58, h: 0.44, shape: 'rect' },
        { x: 0.645, y: 0.04, w: 0.315, h: 0.21, shape: 'rect' },
        { x: 0.645, y: 0.27, w: 0.315, h: 0.21, shape: 'rect' },
        { x: 0.04, y: 0.51, w: 0.92, h: 0.45, shape: 'rounded', radius: 18 }
      ]},
      { id: 'dg-pause', group: 'HỘI THOẠI', name: 'Khoảng lặng kịch tính', desc: 'Khoảng lặng lớn dẫn tới cao trào', panels: [
        { x: 0.04, y: 0.04, w: 0.29, h: 0.24, shape: 'rect' },
        { x: 0.355, y: 0.04, w: 0.29, h: 0.24, shape: 'rect' },
        { x: 0.67, y: 0.04, w: 0.29, h: 0.24, shape: 'rect' },
        { x: 0.04, y: 0.31, w: 0.92, h: 0.65, shape: 'rect' }
      ]},

      // HỒI ỨC & SONG SONG (4)
      { id: 'fb-main', group: 'HỒI ỨC & SONG SONG', name: 'Cảnh hồi tưởng', desc: 'Khung hồi ức bo góc tách biệt dòng thời gian', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.24, shape: 'rect' },
        { x: 0.08, y: 0.31, w: 0.84, h: 0.36, shape: 'rounded', radius: 24, borderStyle: 'dashed', fill: '#f4f1ea' },
        { x: 0.04, y: 0.70, w: 0.92, h: 0.26, shape: 'rect' }
      ]},
      { id: 'fb-para', group: 'HỒI ỨC & SONG SONG', name: 'Hai tuyến song song', desc: 'Hai tuyến truyện song song trái – phải', panels: [
        { x: 0.04, y: 0.04, w: 0.44, h: 0.29, shape: 'rect' },
        { x: 0.52, y: 0.04, w: 0.44, h: 0.29, shape: 'rect' },
        { x: 0.04, y: 0.355, w: 0.44, h: 0.29, shape: 'rect' },
        { x: 0.52, y: 0.355, w: 0.44, h: 0.29, shape: 'rect' },
        { x: 0.04, y: 0.67, w: 0.44, h: 0.29, shape: 'rect' },
        { x: 0.52, y: 0.67, w: 0.44, h: 0.29, shape: 'rect' }
      ]},
      { id: 'fb-split', group: 'HỒI ỨC & SONG SONG', name: 'Chia đôi không gian', desc: 'Chia đôi không gian theo đường chéo', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.46, shape: 'diag-left', points: [[0,0],[1,0],[1,0.75],[0,1]] },
        { x: 0.04, y: 0.46, w: 0.92, h: 0.50, shape: 'diag-right', points: [[0,0.25],[1,0],[1,1],[0,1]] }
      ]},
      { id: 'fb-ba', group: 'HỒI ỨC & SONG SONG', name: 'Trước & Sau', desc: 'So sánh Trước & Sau trực quan', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.14, shape: 'borderless', borderWidth: 0, fill: '#f5c518' },
        { x: 0.04, y: 0.21, w: 0.44, h: 0.75, shape: 'rect' },
        { x: 0.52, y: 0.21, w: 0.44, h: 0.75, shape: 'rect' }
      ]},

      // GIẢI THÍCH / BIÊN TẬP (5)
      { id: 'ex-layout', group: 'GIẢI THÍCH / BIÊN TẬP', name: 'Bố cục giải thích', desc: 'Tiêu đề lớn + biểu đồ chính + 2 ghi chú', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.15, shape: 'borderless', borderWidth: 0, fill: '#f5c518' },
        { x: 0.04, y: 0.215, w: 0.92, h: 0.44, shape: 'rounded', radius: 12, fill: '#f8f9fb' },
        { x: 0.04, y: 0.68, w: 0.445, h: 0.28, shape: 'rounded', radius: 12, fill: '#f8f9fb' },
        { x: 0.515, y: 0.68, w: 0.445, h: 0.28, shape: 'rounded', radius: 12, fill: '#f8f9fb' }
      ]},
      { id: 'ex-time', group: 'GIẢI THÍCH / BIÊN TẬP', name: 'Dòng thời gian', desc: '4 mốc thời gian rõ ràng theo chiều dọc', panels: [
        { x: 0.04, y: 0.04, w: 0.92, h: 0.12, shape: 'borderless', borderWidth: 0, fill: '#181b22' },
        { x: 0.04, y: 0.19, w: 0.22, h: 0.17, shape: 'rounded', radius: 8, fill: '#f5c518' },
        { x: 0.29, y: 0.19, w: 0.67, h: 0.17, shape: 'rect', fill: '#f8f9fb' },
        { x: 0.04, y: 0.39, w: 0.22, h: 0.17, shape: 'rounded', radius: 8, fill: '#f5c518' },
        { x: 0.29, y: 0.39, w: 0.67, h: 0.17, shape: 'rect', fill: '#f8f9fb' },
        { x: 0.04, y: 0.59, w: 0.22, h: 0.17, shape: 'rounded', radius: 8, fill: '#f5c518' },
        { x: 0.29, y: 0.59, w: 0.67, h: 0.17, shape: 'rect', fill: '#f8f9fb' },
        { x: 0.04, y: 0.79, w: 0.22, h: 0.17, shape: 'rounded', radius: 8, fill: '#f5c518' },
        { x: 0.29, y: 0.79, w: 0.67, h: 0.17, shape: 'rect', fill: '#f8f9fb' }
      ]},
      { id: 'ex-comp', group: 'GIẢI THÍCH / BIÊN TẬP', name: 'So sánh 2 cột', desc: 'So sánh 2 cột A và B với phần tổng kết', panels: [
        { x: 0.04, y: 0.04, w: 0.44, h: 0.12, shape: 'rect', fill: '#20242e' },
        { x: 0.52, y: 0.04, w: 0.44, h: 0.12, shape: 'rect', fill: '#f5c518' },
        { x: 0.04, y: 0.185, w: 0.44, h: 0.52, shape: 'rect', fill: '#f8f9fb' },
        { x: 0.52, y: 0.185, w: 0.44, h: 0.52, shape: 'rect', fill: '#f8f9fb' },
        { x: 0.04, y: 0.73, w: 0.92, h: 0.23, shape: 'rounded', radius: 10, fill: '#eef2f7' }
      ]},
      { id: 'ex-break', group: 'GIẢI THÍCH / BIÊN TẬP', name: 'Phân tích chi tiết', desc: 'Đối tượng trung tâm + 4 ô phân tích chi tiết', panels: [
        { x: 0.04, y: 0.04, w: 0.44, h: 0.22, shape: 'rounded', radius: 8, fill: '#f8f9fb' },
        { x: 0.52, y: 0.04, w: 0.44, h: 0.22, shape: 'rounded', radius: 8, fill: '#f8f9fb' },
        { x: 0.16, y: 0.29, w: 0.68, h: 0.42, shape: 'rounded', radius: 16, fill: '#fff8dc' },
        { x: 0.04, y: 0.74, w: 0.44, h: 0.22, shape: 'rounded', radius: 8, fill: '#f8f9fb' },
        { x: 0.52, y: 0.74, w: 0.44, h: 0.22, shape: 'rounded', radius: 8, fill: '#f8f9fb' }
      ]},
      { id: 'ex-flow', group: 'GIẢI THÍCH / BIÊN TẬP', name: 'Quy trình 4 bước', desc: 'Quy trình 4 bước từ trên xuống dưới', panels: [
        { x: 0.04, y: 0.04, w: 0.44, h: 0.20, shape: 'rounded', radius: 10, fill: '#f8f9fb' },
        { x: 0.52, y: 0.27, w: 0.44, h: 0.20, shape: 'rounded', radius: 10, fill: '#f8f9fb' },
        { x: 0.04, y: 0.50, w: 0.44, h: 0.20, shape: 'rounded', radius: 10, fill: '#f8f9fb' },
        { x: 0.52, y: 0.73, w: 0.44, h: 0.22, shape: 'rounded', radius: 10, fill: '#fff3c4' }
      ]}
    ];
  }

  renderTemplateThumbSvg(tpl) {
    const shapes = tpl.panels.map(p => {
      const sw = p.borderWidth === 0 ? 0 : 1.5;
      const dash = p.borderStyle === 'dashed' ? ' stroke-dasharray="3 2"' : '';
      if (p.points && p.points.length) {
        const pts = p.points.map(([px, py]) =>
          `${((p.x + px * p.w) * 100).toFixed(1)},${((p.y + py * p.h) * 130).toFixed(1)}`
        ).join(' ');
        return `<polygon points="${pts}" fill="${p.fill || '#e6eaf2'}" stroke="#111" stroke-width="${sw}"${dash} />`;
      }
      if (['circle', 'ellipse', 'oval'].includes(p.shape)) {
        const cx = ((p.x + p.w / 2) * 100).toFixed(1);
        const cy = ((p.y + p.h / 2) * 130).toFixed(1);
        const rx = ((p.w / 2) * 100).toFixed(1);
        const ry = ((p.h / 2) * 130).toFixed(1);
        return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${p.fill || '#e6eaf2'}" stroke="#111" stroke-width="${sw}"${dash} />`;
      }
      const rx = p.shape === 'rounded' ? 4 : 0;
      return `<rect x="${(p.x * 100).toFixed(1)}" y="${(p.y * 130).toFixed(1)}" width="${(p.w * 100).toFixed(1)}" height="${(p.h * 130).toFixed(1)}" rx="${rx}" fill="${p.fill || '#e6eaf2'}" stroke="#111" stroke-width="${sw}"${dash} />`;
    }).join('');
    return `<svg viewBox="0 0 100 130" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="130" fill="#ffffff"/>${shapes}</svg>`;
  }

  renderPanelShapeThumbSvg(s) {
    if (s.points) {
      const pts = s.points.map(([px, py]) => `${(10 + px * 80).toFixed(1)},${(10 + py * 55).toFixed(1)}`).join(' ');
      return `<svg viewBox="0 0 100 75"><polygon points="${pts}" fill="#e6eaf2" stroke="#111" stroke-width="2.5"/></svg>`;
    }
    if (s.id === 'circle') {
      return `<svg viewBox="0 0 100 75"><circle cx="50" cy="37.5" r="28" fill="#e6eaf2" stroke="#111" stroke-width="2.5"/></svg>`;
    }
    if (s.id === 'ellipse') {
      return `<svg viewBox="0 0 100 75"><ellipse cx="50" cy="37.5" rx="40" ry="24" fill="#e6eaf2" stroke="#111" stroke-width="2.5"/></svg>`;
    }
    if (s.id === 'oval') {
      return `<svg viewBox="0 0 100 75"><ellipse cx="50" cy="37.5" rx="22" ry="30" fill="#e6eaf2" stroke="#111" stroke-width="2.5"/></svg>`;
    }
    const rx = s.radius ? 10 : 0;
    const sw = s.borderWidth === 0 ? 0 : (s.borderWidth || 2.5);
    const dash = s.borderWidth === 0 ? 'stroke-dasharray="4 3" stroke="#888" stroke-width="1.2"' : `stroke="#111" stroke-width="${sw}"`;
    return `<svg viewBox="0 0 100 75"><rect x="12" y="10" width="76" height="55" rx="${rx}" fill="#e6eaf2" ${dash}/></svg>`;
  }
}
