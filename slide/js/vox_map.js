(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  // =========================================================================
  // 1. DỮ LIỆU ĐỊA LÝ THỰC TẾ [KINH ĐỘ, VĨ ĐỘ] — BẢN ĐỒ THẾ GIỚI & VIỆT NAM
  // =========================================================================
  const MAP_PRESETS = {
    world: {
      label: 'Bản đồ Thế giới',
      bounds: { minLon: -172, maxLon: 180, minLat: -58, maxLat: 82 },
      cosLat: 0.78, // Tỷ lệ chiếu cân đối chuẩn báo chí
      regions: [
        {
          id: 'na', name: 'Bắc Mỹ', labelPos: [-102, 46],
          polys: [
            // Lục địa Bắc Mỹ & Trung Mỹ
            [
              [-166,60],[-164,66],[-156,71],[-140,70],[-128,70],[-118,68],[-106,68],[-94,68],
              [-86,65],[-92,60],[-94,56],[-86,52],[-79,52],[-78,58],[-76,62],[-68,58],[-62,53],
              [-55,52],[-60,46],[-67,45],[-70,42],[-75,38],[-76,35],[-81,31],[-80,25],[-82,25],
              [-83,29],[-89,29],[-94,29],[-97,26],[-97,21],[-92,18],[-89,21],[-87,21],[-88,16],
              [-84,15],[-83,10],[-79,9],[-78,8],[-81,8],[-85,10],[-88,13],[-93,15],[-98,16],
              [-105,19],[-106,23],[-110,28],[-114,31],[-110,23],[-112,24],[-117,32],[-121,35],
              [-124,40],[-124,48],[-130,54],[-138,59],[-148,61],[-154,58],[-162,55],[-166,60]
            ],
            // Greenland
            [[-52,60],[-42,60],[-34,66],[-22,70],[-18,77],[-28,82],[-46,83],[-64,79],[-70,76],[-58,72],[-54,66],[-52,60]],
            // Đảo Baffin
            [[-84,72],[-72,72],[-63,66],[-66,62],[-76,64],[-80,68],[-84,72]],
            // Cuba
            [[-85,22],[-81,23],[-76,21],[-74,20],[-78,20],[-82,21],[-85,22]]
          ]
        },
        {
          id: 'sa', name: 'Nam Mỹ', labelPos: [-59, -15],
          polys: [
            [
              [-78,8],[-75,11],[-71,12],[-66,10],[-61,10],[-54,5],[-50,1],[-44,-2],[-35,-6],
              [-35,-9],[-39,-14],[-40,-21],[-43,-23],[-48,-26],[-52,-32],[-54,-35],[-58,-38],
              [-64,-40],[-65,-45],[-68,-51],[-66,-55],[-71,-55],[-75,-49],[-74,-41],[-72,-33],
              [-71,-24],[-71,-18],[-76,-14],[-79,-8],[-81,-5],[-80,1],[-78,4],[-78,8]
            ]
          ]
        },
        {
          id: 'eu', name: 'Châu Âu', labelPos: [15, 51],
          polys: [
            // Châu Âu lục địa
            [
              [-9,37],[-9,43],[-2,43],[-4,48],[2,51],[6,53],[9,55],[8,57],[10,57],[12,55],
              [14,54],[19,55],[21,57],[24,59],[28,60],[22,63],[25,65],[20,63],[18,59],[15,56],
              [12,56],[11,59],[5,59],[5,62],[10,65],[16,69],[25,71],[31,70],[33,68],[40,66],
              [44,67],[58,69],[58,60],[58,52],[50,47],[42,47],[39,45],[35,45],[31,46],[28,43],
              [28,41],[24,40],[23,37],[20,39],[19,42],[14,45],[12,44],[16,41],[18,40],[16,38],
              [13,41],[9,44],[5,43],[2,41],[-1,38],[-5,36],[-9,37]
            ],
            // Anh Quốc
            [[-5,50],[-3,51],[-4,54],[-5,58],[-2,58],[0,55],[2,52],[1,51],[-5,50]],
            // Ireland
            [[-10,52],[-9,54],[-6,55],[-6,52],[-10,52]],
            // Iceland
            [[-24,64],[-22,66],[-15,66],[-14,64],[-20,63],[-24,64]]
          ]
        },
        {
          id: 'af', name: 'Châu Phi', labelPos: [20, 4],
          polys: [
            // Lục địa Châu Phi
            [
              [-6,35],[0,36],[10,37],[11,33],[15,32],[20,33],[25,31],[32,31],[34,27],[38,21],
              [41,15],[43,12],[51,11],[49,6],[45,2],[41,-2],[40,-10],[40,-15],[35,-21],[33,-26],
              [28,-33],[22,-34],[18,-34],[16,-29],[14,-22],[12,-15],[12,-6],[9,0],[9,4],[4,6],
              [-2,5],[-8,5],[-13,9],[-17,14],[-17,21],[-13,28],[-10,31],[-6,35]
            ],
            // Madagascar
            [[49,-12],[50,-16],[47,-25],[44,-25],[44,-18],[47,-14],[49,-12]]
          ]
        },
        {
          id: 'as', name: 'Châu Á', labelPos: [88, 46],
          polys: [
            // Lục địa Châu Á (trừ vùng Đông Nam Á tách riêng)
            [
              [27,40],[33,42],[41,41],[47,41],[50,47],[58,52],[58,60],[58,69],[68,72],[76,73],
              [88,74],[104,77],[116,74],[130,72],[144,72],[162,70],[178,66],[172,61],[162,59],
              [157,51],[154,58],[143,59],[136,54],[141,51],[136,44],[131,42],[128,39],[129,35],
              [126,35],[126,39],[122,40],[118,39],[122,37],[120,34],[122,31],[121,27],[116,23],
              [109,21],[106,22],[102,22.5],[98,27],[92,23],[89,22],[85,20],[81,15],[77,8],
              [74,14],[72,21],[68,23],[66,25],[60,25],[56,26],[51,30],[48,29],[52,25],[59,22],
              [55,17],[45,13],[43,13],[39,21],[35,28],[35,32],[36,36],[30,36],[27,38],[27,40]
            ],
            // Nhật Bản (Honshu & Hokkaido)
            [[130,33],[133,34],[137,35],[140,36],[141,40],[140,41],[138,38],[135,36],[131,34],[130,33]],
            [[140,42],[142,45],[145,44],[143,42],[140,42]],
            // Đài Loan
            [[120,23],[121,25],[122,25],[121,22],[120,23]],
            // Sri Lanka
            [[80,9],[82,7],[81,6],[80,7],[80,9]]
          ]
        },
        {
          id: 'sea', name: 'Đông Nam Á', labelPos: [106, 13],
          polys: [
            // Đông Dương & Bán đảo Mã Lai
            [
              [92,23],[98,27],[102,22.5],[106,22],[108,21.5],[106.5,20],[106,18],[108.5,16],
              [109.4,12.6],[107,10.3],[105,8.6],[104.5,10.4],[102.5,12],[100.5,13.5],[100,10],
              [102,6],[104,1.3],[102,2],[100,6],[98.5,11],[97.5,16],[94.5,16],[94,19],[92,23]
            ],
            // Sumatra
            [[95,5],[98,3],[104,-2],[106,-6],[104,-6],[100,-2],[96,2],[95,5]],
            // Java
            [[106,-6],[111,-7],[114,-8],[114,-9],[109,-8],[106,-7],[106,-6]],
            // Borneo
            [[109,1],[115,5],[118,6],[119,1],[116,-3],[111,-3],[109,1]],
            // Sulawesi
            [[119,-1],[122,1],[125,1],[122,-1],[122,-4],[120,-5],[119,-3],[119,-1]],
            // Philippines (Luzon & Mindanao)
            [[120,18],[122,18],[123,14],[121,13],[120,15],[120,18]],
            [[122,7],[126,9],[126,6],[124,6],[122,7]]
          ]
        },
        {
          id: 'oc', name: 'Châu Đại Dương', labelPos: [134, -25],
          polys: [
            // Úc
            [
              [114,-22],[119,-20],[123,-17],[126,-14],[131,-12],[136,-12],[136,-15],[140,-17],
              [142,-11],[145,-15],[149,-21],[153,-26],[153,-32],[150,-37],[146,-38],[141,-38],
              [136,-35],[131,-32],[124,-33],[115,-34],[114,-28],[114,-22]
            ],
            // Tasmania
            [[145,-41],[148,-41],[147,-43],[145,-43],[145,-41]],
            // Papua New Guinea
            [[132,-2],[136,-2],[141,-3],[147,-7],[150,-10],[146,-9],[141,-8],[135,-5],[132,-2]],
            // New Zealand
            [[173,-35],[178,-38],[175,-41],[174,-39],[173,-35]],
            [[171,-41],[174,-42],[169,-46],[167,-46],[171,-41]]
          ]
        }
      ]
    },

    vietnam: {
      label: 'Bản đồ Việt Nam',
      bounds: { minLon: 101.6, maxLon: 116.8, minLat: 7.8, maxLat: 23.8 },
      cosLat: 0.96, // Giữ đúng dáng chữ S mảnh mai theo vĩ độ 16°N
      regions: [
        {
          id: 'vn_north', name: 'Miền Bắc', labelPos: [105.0, 21.6],
          polys: [
            [
              [102.15,22.40],[102.45,22.72],[102.95,22.78],[103.50,22.74],[103.98,22.52],
              [104.35,22.82],[104.88,23.15],[105.32,23.39],[105.68,23.10],[106.05,22.98],
              [106.58,22.92],[106.85,22.62],[106.72,22.08],[107.12,21.76],[107.62,21.62],
              [108.05,21.54],[107.72,21.24],[107.30,21.02],[106.82,20.84],[106.64,20.55],
              [106.42,20.24],[106.12,20.00],[105.62,20.22],[105.05,20.42],[104.45,20.68],
              [103.85,20.76],[103.32,20.92],[102.95,21.28],[102.62,21.62],[102.30,22.02],
              [102.15,22.40]
            ]
          ]
        },
        {
          id: 'vn_central', name: 'Miền Trung', labelPos: [107.6, 15.2],
          polys: [
            [
              [104.45,20.68],[105.05,20.42],[105.62,20.22],[106.12,20.00],[105.90,19.65],
              [105.78,19.22],[105.68,18.78],[106.02,18.35],[106.45,18.00],[106.62,17.50],
              [107.18,16.95],[107.68,16.55],[108.15,16.20],[108.35,16.05],[108.58,15.58],
              [108.92,15.18],[109.12,14.48],[109.25,13.75],[109.38,13.10],[109.46,12.65],
              [109.25,12.22],[109.22,11.75],[109.02,11.35],[108.55,11.12],[108.12,10.92],
              [107.75,10.65],[107.50,11.05],[107.40,11.55],[107.22,12.10],[107.45,12.75],
              [107.52,13.55],[107.48,14.25],[107.56,14.68],[107.30,15.35],[107.05,16.05],
              [106.55,16.65],[106.10,17.20],[105.75,17.75],[105.25,18.35],[104.50,18.95],
              [104.05,19.35],[104.55,19.75],[104.45,20.68]
            ]
          ]
        },
        {
          id: 'vn_south', name: 'Miền Nam', labelPos: [106.0, 10.3],
          polys: [
            // Đất liền Đông Nam Bộ & ĐBSCL
            [
              [107.22,12.10],[107.40,11.55],[107.50,11.05],[107.75,10.65],[107.35,10.45],
              [107.08,10.33],[106.82,10.38],[106.75,10.12],[106.62,9.80],[106.35,9.50],
              [105.95,9.28],[105.45,9.02],[105.12,8.66],[104.78,8.56],[104.80,9.05],
              [104.98,9.58],[104.72,10.02],[104.45,10.38],[104.95,10.55],[105.20,10.95],
              [105.85,10.90],[106.15,11.10],[105.95,11.55],[106.45,11.88],[106.88,12.15],
              [107.22,12.10]
            ],
            // Đảo Phú Quốc
            [[103.84,10.42],[104.04,10.38],[104.02,10.03],[103.90,10.02],[103.84,10.22],[103.84,10.42]],
            // Côn Đảo
            [[106.56,8.74],[106.68,8.72],[106.65,8.63],[106.55,8.66],[106.56,8.74]]
          ]
        },
        {
          id: 'vn_islands', name: 'Hoàng Sa & Trường Sa', labelPos: [112.8, 13.5],
          isIslands: true,
          archipelagos: [
            {
              label: 'QĐ. Hoàng Sa',
              center: [112.0, 16.5],
              radiusDeg: 1.05,
              dots: [[111.55,16.55],[112.32,16.82],[112.25,16.22],[111.75,16.12],[112.05,16.50]]
            },
            {
              label: 'QĐ. Trường Sa',
              center: [114.0, 10.1],
              radiusDeg: 1.95,
              dots: [[111.92,8.65],[112.90,9.55],[114.28,10.22],[114.35,11.42],[115.45,10.45],[113.82,9.02],[114.70,9.65]]
            }
          ]
        }
      ]
    }
  };

  const MAP_THEMES = {
    dark_atlas:  { bg: '#09111d', bgCenter: '#13243d', grid: 'rgba(56,189,248,0.12)',  land: '#223247', stroke: '#4b6280', text: '#f1f5f9' },
    emerald_geo: { bg: '#061a23', bgCenter: '#0d3642', grid: 'rgba(45,212,191,0.12)',  land: '#1b4744', stroke: '#3c7a74', text: '#ecfeff' },
    sunset_vox:  { bg: '#f4ece1', bgCenter: '#fbf7f0', grid: 'rgba(120,53,15,0.08)',   land: '#dfd0bc', stroke: '#a89277', text: '#291d14' },
    vox_paper:   { bg: '#dde7ee', bgCenter: '#f1f6f9', grid: 'rgba(15,23,42,0.08)',    land: '#c5d2de', stroke: '#8ca0b5', text: '#0f172a' },
    blueprint:   { bg: '#081e3f', bgCenter: '#123a73', grid: 'rgba(147,197,253,0.18)', land: '#1c4da8', stroke: '#7db4fb', text: '#eff6ff' }
  };

  // Bảng màu tự phối nổi bật cho nhiều tỉnh / quốc gia (tránh đơn điệu 1 màu)
  const AUTO_PALETTE = ['#f59e0b', '#38bdf8', '#f43f5e', '#10b981', '#a855f7', '#fb923c', '#06b6d4', '#ec4899'];

  // =========================================================================
  // 2. PHÉP CHIẾU TỌA ĐỘ GIỮ NGUYÊN TỶ LỆ ĐỊA LÝ (KHÔNG BAO GIỜ BỊ MÉO)
  // =========================================================================
  function createMapProjection(preset, boxX, boxY, boxW, boxH) {
    const b = preset.bounds;
    const cosLat = preset.cosLat || 1;
    const geoW = (b.maxLon - b.minLon) * cosLat;
    const geoH = b.maxLat - b.minLat;
    const scale = Math.min(boxW / Math.max(0.01, geoW), boxH / Math.max(0.01, geoH));
    const drawW = geoW * scale;
    const drawH = geoH * scale;
    const offX = boxX + (boxW - drawW) / 2;
    const offY = boxY + (boxH - drawH) / 2;

    return {
      scale,
      drawW,
      drawH,
      offX,
      offY,
      project: (lon, lat) => [
        offX + (lon - b.minLon) * cosLat * scale,
        offY + (b.maxLat - lat) * scale
      ]
    };
  }

  // =========================================================================
  // 3. TẠO MỚI & VẼ BẢN ĐỒ VECTOR OFFLINE
  // =========================================================================
  L.addVectorMapToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.vectorMaps = sc.vectorMaps || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const item = {
      id: L.uid('vmp'),
      preset: 'world', // 'world' | 'vietnam'
      title: 'BẢN ĐỒ PHÂN TÍCH KHU VỰC',
      x: Math.round(W / 2),
      y: Math.round(H / 2 + 12),
      w: Math.min(820, W - 70),
      h: Math.min(460, H - 140),
      theme: 'dark_atlas',
      accentColor: '#f59e0b',
      highlights: ['sea'],
      showLabels: true,
      showGrid: true,
      startTime: 0.4,
      animDuration: 1.0,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.vectorMaps.push(item);
    L.commitHistory();
    L.selectElement('vectormap', item.id, 'red');
    L.showToast('Đã thêm Bản đồ Vector Offline (giữ chuẩn tỷ lệ địa lý)');
  };

  // Helper: Pha màu HEX cho Bản đồ nhiệt (Choropleth)
  function hexToRgb(hex) {
    const c = String(hex || '#f59e0b').replace('#', '');
    const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
    if (Number.isNaN(n)) return [245, 158, 11];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixColorRgba(hexA, hexB, t, alpha = 1) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    const k = L.clamp(t, 0, 1);
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgba(${r},${g},${bl},${alpha})`;
  }

  // Helper: Tạo pattern nét gạch chéo 45° (Diagonal Hatching) được cache siêu nhẹ
  const _hatchCache = new Map();
  function getHatchPattern(ctx, color) {
    const key = color || '#ffffff';
    if (_hatchCache.has(key)) return _hatchCache.get(key);
    const c = document.createElement('canvas');
    c.width = 10; c.height = 10;
    const h = c.getContext('2d');
    h.strokeStyle = key;
    h.lineWidth = 2;
    h.beginPath();
    h.moveTo(-2, 10); h.lineTo(10, -2);
    h.moveTo(0, 12); h.lineTo(12, 0);
    h.stroke();
    const pat = ctx.createPattern(c, 'repeat');
    _hatchCache.set(key, pat);
    return pat;
  }

  // Helper: Vẽ biểu tượng phương tiện vector bám dọc đường mũi tên (xoay theo góc ang)
  function drawFlowVehicleIcon(g, kind, x, y, ang, color) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.fillStyle = '#ffffff';
    g.strokeStyle = color || '#ef4444';
    g.lineWidth = 1.6;
    g.lineJoin = 'round';
    g.shadowColor = color || '#ef4444';
    g.shadowBlur = 8;

    if (kind === 'plane') {
      g.beginPath();
      g.moveTo(12, 0);
      g.lineTo(3, -2.5); g.lineTo(-3, -10); g.lineTo(-6, -10); g.lineTo(-2.5, -2.2);
      g.lineTo(-8, -1.8); g.lineTo(-10.5, -5); g.lineTo(-12.5, -5); g.lineTo(-10.5, 0);
      g.lineTo(-12.5, 5); g.lineTo(-10.5, 5); g.lineTo(-8, 1.8);
      g.lineTo(-2.5, 2.2); g.lineTo(-6, 10); g.lineTo(-3, 10); g.lineTo(3, 2.5);
      g.closePath();
      g.fill(); g.stroke();
    } else if (kind === 'ship') {
      g.beginPath();
      g.moveTo(12, 0); g.lineTo(4, -5); g.lineTo(-10, -4.5); g.lineTo(-11, 0);
      g.lineTo(-10, 4.5); g.lineTo(4, 5); g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = color || '#ef4444';
      g.fillRect(-5, -2.2, 6, 4.4);
    } else if (kind === 'truck') {
      L.drawRoundRectPath(g, -10, -5, 14, 10, 2);
      g.fill(); g.stroke();
      L.drawRoundRectPath(g, 4, -4, 6, 8, 1.5);
      g.fillStyle = color || '#ef4444';
      g.fill(); g.stroke();
    } else if (kind === 'missile') {
      g.beginPath();
      g.moveTo(13, 0); g.lineTo(5, -3.5); g.lineTo(-7, -3.5); g.lineTo(-11, -7);
      g.lineTo(-9, -2); g.lineTo(-11, 0); g.lineTo(-9, 2); g.lineTo(-11, 7);
      g.lineTo(-7, 3.5); g.lineTo(5, 3.5); g.closePath();
      g.fill(); g.stroke();
    }
    g.restore();
  }

  // Helper: Tạo vân hạt giấy báo (VOX Newsprint Grain) hoàn toàn offline, cache 1 lần
  let _paperGrainPatLight = null;
  let _paperGrainPatDark = null;
  function getPaperGrainPattern(ctx, isLightBg) {
    if (isLightBg && _paperGrainPatLight) return _paperGrainPatLight;
    if (!isLightBg && _paperGrainPatDark) return _paperGrainPatDark;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const p = c.getContext('2d');
    const img = p.createImageData(128, 128);
    const d = img.data;
    // Sinh hạt nhiễu cố định (deterministic) để không bị nhấp nháy khi phát video
    let seed = isLightBg ? 1337 : 4242;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < d.length; i += 4) {
      const v = rnd() > 0.5 ? (isLightBg ? 40 : 235) : (isLightBg ? 110 : 160);
      d[i] = v; d[i + 1] = v; d[i + 2] = v;
      d[i + 3] = Math.floor(rnd() * (isLightBg ? 26 : 18));
    }
    p.putImageData(img, 0, 0);
    // Thêm vài sợi vân giấy mảnh
    p.strokeStyle = isLightBg ? 'rgba(90, 70, 50, 0.08)' : 'rgba(255, 255, 255, 0.05)';
    p.lineWidth = 0.7;
    for (let k = 0; k < 14; k++) {
      const x = rnd() * 128, y = rnd() * 128;
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x + (rnd() - 0.5) * 18, y + (rnd() - 0.5) * 10);
      p.stroke();
    }
    const pat = ctx.createPattern(c, 'repeat');
    if (isLightBg) _paperGrainPatLight = pat;
    else _paperGrainPatDark = pat;
    return pat;
  }

  // Helper: Cache ảnh ghim tròn (Photo Pin) từ Data URL
  const _pinImgCache = new Map();
  function getPinImage(src) {
    if (!src) return null;
    if (_pinImgCache.has(src)) {
      const entry = _pinImgCache.get(src);
      return entry.ready ? entry.img : null;
    }
    const img = new Image();
    const entry = { img, ready: false };
    _pinImgCache.set(src, entry);
    img.onload = () => { entry.ready = true; if (L.requestRender) L.requestRender(); };
    img.src = src;
    return null;
  }

  // Helper: Vẽ ảnh ghim tròn có viền trắng + vòng màu nhấn + đổ bóng
  function drawCircularPhotoPin(g, img, cx, cy, dia, ringCol) {
    const r = dia / 2;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    g.fillStyle = '#090d16';
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;

    g.save();
    g.beginPath();
    g.arc(cx, cy, Math.max(2, r - 2), 0, Math.PI * 2);
    g.clip();
    // Vẽ ảnh cover đầy hình tròn
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const s = Math.max(dia / iw, dia / ih);
    g.drawImage(img, cx - (iw * s) / 2, cy - (ih * s) / 2, iw * s, ih * s);
    g.restore();

    // Vòng viền kép: trong trắng, ngoài màu nhấn
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, Math.max(2, r - 1.5), 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = ringCol || '#f59e0b';
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  L.drawVectorMaps = (g, scene, localT, animating, dur, W, H) => {
    for (const mp of (scene.vectorMaps || [])) {
      if (mp.hidden) continue;
      const startT = mp.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(mp, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.35, 0, 1) : 1;
      const animDur = Math.max(0.25, Number(mp.animDuration) || 1.0);
      const hlP = animating ? L.easeOutCubic(L.clamp((localT - startT - 0.15) / animDur, 0, 1)) : 1;

      const mw = Math.max(240, mp.w || 780);
      const mh = Math.max(160, mp.h || 440);
      const preset = MAP_PRESETS[mp.preset] || MAP_PRESETS.world;
      const theme = MAP_THEMES[mp.theme] || MAP_THEMES.dark_atlas;
      const accent = mp.accentColor || '#f59e0b';
      const hlSet = new Set(Array.isArray(mp.highlights) ? mp.highlights : []);

      g.save();
      g.translate(mp.x + (exitTf.dx || 0), mp.y + (exitTf.dy || 0));
      g.scale(exitTf.dScale || 1, exitTf.dScale || 1);
      g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);

      const x0 = -mw / 2;
      const y0 = -mh / 2;

      // Đổ bóng & nền đại dương chuyển sắc tạo chiều sâu
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.42)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 8;
      const oceanGrad = g.createRadialGradient(0, 0, Math.min(mw, mh) * 0.08, 0, 0, Math.max(mw, mh) * 0.72);
      oceanGrad.addColorStop(0, theme.bgCenter || theme.bg);
      oceanGrad.addColorStop(1, theme.bg);
      g.fillStyle = oceanGrad;
      L.drawRoundRectPath(g, x0, y0, mw, mh, 12);
      g.fill();
      g.restore();

      g.save();
      L.drawRoundRectPath(g, x0, y0, mw, mh, 12);
      g.clip();

      // Lưới kinh / vĩ tuyến & Lưới chiến thuật (dấu thập + tại giao điểm + thước mép khung)
      if (mp.showGrid !== false || mp.tacticalGrid) {
        const stepX = mw / 10;
        const stepY = mh / 6;
        if (mp.showGrid !== false) {
          g.strokeStyle = theme.grid;
          g.lineWidth = 1;
          for (let i = 1; i < 10; i++) {
            g.beginPath(); g.moveTo(x0 + i * stepX, y0); g.lineTo(x0 + i * stepX, y0 + mh); g.stroke();
          }
          for (let j = 1; j < 6; j++) {
            g.beginPath(); g.moveTo(x0, y0 + j * stepY); g.lineTo(x0 + mw, y0 + j * stepY); g.stroke();
          }
        }
        if (mp.tacticalGrid) {
          g.save();
          const isLightTheme = (mp.theme === 'vox_paper' || mp.theme === 'sunset_vox');
          g.strokeStyle = isLightTheme ? 'rgba(15, 23, 42, 0.34)' : 'rgba(148, 163, 184, 0.42)';
          g.lineWidth = 1.1;
          const arm = 4.5;
          // Dấu thập tọa độ + ở tất cả giao điểm lưới
          for (let i = 1; i < 10; i++) {
            const gx = x0 + i * stepX;
            for (let j = 1; j < 6; j++) {
              const gy = y0 + j * stepY;
              g.beginPath();
              g.moveTo(gx - arm, gy); g.lineTo(gx + arm, gy);
              g.moveTo(gx, gy - arm); g.lineTo(gx, gy + arm);
              g.stroke();
            }
          }
          // Vạch chia tọa độ ở 4 mép khung bản đồ
          g.globalAlpha *= 0.7;
          for (let i = 1; i < 20; i++) {
            const tx = x0 + (mw * i) / 20;
            const len = i % 2 === 0 ? 6 : 3;
            g.beginPath();
            g.moveTo(tx, y0); g.lineTo(tx, y0 + len);
            g.moveTo(tx, y0 + mh); g.lineTo(tx, y0 + mh - len);
            g.stroke();
          }
          for (let j = 1; j < 12; j++) {
            const ty = y0 + (mh * j) / 12;
            const len = j % 2 === 0 ? 6 : 3;
            g.beginPath();
            g.moveTo(x0, ty); g.lineTo(x0 + len, ty);
            g.moveTo(x0 + mw, ty); g.lineTo(x0 + mw - len, ty);
            g.stroke();
          }
          g.restore();
        }
      }

      const topPad = mp.title ? 38 : 14;

            // Helper tính khung bao phần đất liền chính của 1 path SVG (hỗ trợ cả lệnh hoa & thường)
      const getSvgMainBBox = (p) => {
        if (p._bbox) return p._bbox;
        const toks = String(p.d || '').match(/[MmLlHhVvCcSsQqTtAaZz]|-?\d*\.?\d+(?:[eE][+-]?\d+)?/g) || [];
        let cx = 0, cy = 0, sx = 0, sy = 0, cmd = '', i = 0;
        let bestArea = -1, bestBox = null;
        let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        const upd = (x, y) => { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; };
        const flush = () => {
          if (x1 !== Infinity) {
            const area = Math.max(0.01, (x2 - x1) * (y2 - y1));
            if (area > bestArea) { bestArea = area; bestBox = { minX: x1, maxX: x2, minY: y1, maxY: y2 }; }
          }
          x1 = y1 = Infinity; x2 = y2 = -Infinity;
        };
        while (i < toks.length) {
          const t = toks[i];
          if (/^[A-Za-z]$/.test(t)) {
            cmd = t; i++;
            if (cmd === 'Z' || cmd === 'z') { cx = sx; cy = sy; flush(); }
            continue;
          }
          if (cmd === 'M' || cmd === 'm') {
            flush();
            const x = parseFloat(toks[i]), y = parseFloat(toks[i + 1]); i += 2;
            if (cmd === 'm') { cx += x; cy += y; } else { cx = x; cy = y; }
            sx = cx; sy = cy; upd(cx, cy);
            cmd = cmd === 'm' ? 'l' : 'L';
          } else if (cmd === 'L' || cmd === 'l' || cmd === 'T' || cmd === 't') {
            const x = parseFloat(toks[i]), y = parseFloat(toks[i + 1]); i += 2;
            if (cmd === 'l' || cmd === 't') { cx += x; cy += y; } else { cx = x; cy = y; }
            upd(cx, cy);
          } else if (cmd === 'H' || cmd === 'h') {
            const x = parseFloat(toks[i]); i += 1;
            cx = cmd === 'h' ? cx + x : x; upd(cx, cy);
          } else if (cmd === 'V' || cmd === 'v') {
            const y = parseFloat(toks[i]); i += 1;
            cy = cmd === 'v' ? cy + y : y; upd(cx, cy);
          } else if (cmd === 'C' || cmd === 'c') {
            const x = parseFloat(toks[i + 4]), y = parseFloat(toks[i + 5]); i += 6;
            if (cmd === 'c') { cx += x; cy += y; } else { cx = x; cy = y; }
            upd(cx, cy);
          } else if (cmd === 'S' || cmd === 's' || cmd === 'Q' || cmd === 'q') {
            const x = parseFloat(toks[i + 2]), y = parseFloat(toks[i + 3]); i += 4;
            if (cmd === 's' || cmd === 'q') { cx += x; cy += y; } else { cx = x; cy = y; }
            upd(cx, cy);
          } else if (cmd === 'A' || cmd === 'a') {
            const x = parseFloat(toks[i + 5]), y = parseFloat(toks[i + 6]); i += 7;
            if (cmd === 'a') { cx += x; cy += y; } else { cx = x; cy = y; }
            upd(cx, cy);
          } else { i++; }
        }
        flush();
        p._bbox = bestBox || { minX: p.lx - 5, maxX: p.lx + 5, minY: p.ly - 5, maxY: p.ly + 5 };
        return p._bbox;
      };

      // Lấy bản đồ SVG động từ Map Registry (hỗ trợ không giới hạn số lượng bản đồ)
      const _regCfg = L.getVectorMapConfig ? L.getVectorMapConfig(mp.preset) : null;
      const svgMapCfg = (_regCfg && Array.isArray(_regCfg.list))
        ? { list: _regCfg.list, bounds: _regCfg.bounds, cache: _regCfg.cache }
        : null;

      if (svgMapCfg && Array.isArray(svgMapCfg.list) && typeof Path2D !== 'undefined') {
        if (!L[svgMapCfg.cache]) {
          L[svgMapCfg.cache] = new Map();
          svgMapCfg.list.forEach((p) => L[svgMapCfg.cache].set(p.id, new Path2D(p.d)));
        }
        const pathCache = L[svgMapCfg.cache];
        const b = svgMapCfg.bounds || { minX: 0, maxX: 1000, minY: 0, maxY: 600 };
        const needHeadroom = (mp.dataViz === 'bars' || mp.dataViz === 'bubbles' || mp.radarEnabled);
        const extraTop = needHeadroom ? Math.min(34, mh * 0.07) : 0;
        const boxX = x0 + 14;
        const boxY = y0 + topPad + extraTop;
        const boxW = mw - 28;
        const boxH = Math.max(80, mh - topPad - extraTop - 14);

        // Tỷ lệ và tâm toàn cảnh
        const baseSc = Math.min(boxW / Math.max(1, b.maxX - b.minX), boxH / Math.max(1, b.maxY - b.minY));
        const baseCx = (b.minX + b.maxX) / 2;
        const baseCy = (b.minY + b.maxY) / 2;

        // Chế độ camera & tách vùng: isolateMode = 'normal' | 'popout' | 'solo'
        const zoomMode = mp.zoomMode || (mp.autoFocus ? 'cinematic' : 'none');
        const isoMode = mp.isolateMode || 'normal';
        const hasDetailCard = isoMode !== 'normal' && !!(mp.detailText && mp.detailText.trim());
        const fillRatio = L.clamp(Number(mp.zoomFill || 0.62), 0.35, 0.85);
        const hlItems = svgMapCfg.list.filter((p) => hlSet.has(p.id) || hlSet.has(p.region));
        const zDelay = Math.max(0, Number(mp.zoomDelay ?? 0.7));
        const zDur = Math.max(0.25, Number(mp.zoomDuration ?? 1.1));
        const elapsedSinceStart = animating
          ? (localT - startT)
          : (mp._testAnimStart ? (performance.now() - mp._testAnimStart) / 1000 : 999);

        let targetSc = baseSc;
        let targetCx = baseCx;
        let targetCy = baseCy;
        const needFocusBounds = (zoomMode !== 'none' || isoMode !== 'normal') && hlItems.length > 0;
        if (needFocusBounds) {
          let fx1 = Infinity, fy1 = Infinity, fx2 = -Infinity, fy2 = -Infinity;
          hlItems.forEach((p) => {
            const bb = getSvgMainBBox(p);
            if (bb.minX < fx1) fx1 = bb.minX;
            if (bb.maxX > fx2) fx2 = bb.maxX;
            if (bb.minY < fy1) fy1 = bb.minY;
            if (bb.maxY > fy2) fy2 = bb.maxY;
          });
          if (fx1 !== Infinity) {
            const fw = Math.max(16, fx2 - fx1);
            const fh = Math.max(16, fy2 - fy1);
            const availW = hasDetailCard ? boxW * 0.44 : boxW * fillRatio;
            const availH = boxH * (hasDetailCard ? Math.min(0.76, fillRatio + 0.1) : fillRatio);
            const fitSc = Math.min(availW / fw, availH / fh);
            targetSc = L.clamp(fitSc, baseSc, baseSc * 12);
            targetCx = (fx1 + fx2) / 2;
            targetCy = (fy1 + fy2) / 2;
          }
        }

        // Tính tiến độ bay camera (focusT)
        let focusT = 0;
        if (zoomMode === 'focus' || (zoomMode === 'none' && isoMode === 'solo')) {
          focusT = 1;
        } else if (zoomMode === 'cinematic') {
          if (animating || mp._testAnimStart) {
            const rawZ = L.clamp((elapsedSinceStart - zDelay) / zDur, 0, 1);
            focusT = rawZ < 0.5 ? 4 * rawZ * rawZ * rawZ : 1 - Math.pow(-2 * rawZ + 2, 3) / 2;
          } else {
            focusT = mp._previewOverview ? 0 : 1;
          }
        }

        // Duy trì vòng lặp chạy thử cho Camera Zoom, Mũi tên, Camera Follow, Thanh gạt 63↔34, Radar & Số liệu
        if (!animating && mp._testAnimStart) {
          const fDelay = Math.max(0, Number(mp.flowDelay ?? 0.5));
          const fDur = Math.max(0.4, Number(mp.flowDuration ?? 1.8));
          const wDelay = Math.max(0, Number(mp.wipeDelay ?? 0.4));
          const wDur = Math.max(0.4, Number(mp.wipeDuration ?? 2.6));
          const maxTestDur = Math.max(
            zoomMode === 'cinematic' ? (zDelay + zDur + hlItems.length * 0.2 + 0.6) : 0,
            (mp.flowMode && mp.flowMode !== 'off') ? (fDelay + fDur + 0.8) : 0,
            mp.compareWipe ? (wDelay + wDur + 0.6) : 0,
            (mp.radarEnabled || mp.borderTrace || (mp.dataViz && mp.dataViz !== 'none')) ? 2.6 : 0,
            1.2
          );
          if (elapsedSinceStart < maxTestDur) requestAnimationFrame(() => L.requestRender());
          else mp._testAnimStart = 0;
        }

        // Tiến độ tách vùng (isoP): 0 = cả bản đồ bình thường, 1 = đã tách nổi / solo hoàn toàn
        let isoP = 0;
        if (isoMode !== 'normal' && hlItems.length > 0) {
          if (zoomMode === 'cinematic') {
            isoP = focusT;
          } else if (animating || mp._testAnimStart) {
            isoP = L.easeOutCubic(L.clamp((elapsedSinceStart - 0.15) / 0.55, 0, 1));
          } else {
            isoP = 1;
          }
        }

        // Nội suy zoom logarit + bù tâm mượt (dạt sang trái nếu có Thẻ chi tiết bên phải)
        const userZoom = L.clamp(Number(mp.zoom || 1), 1, 8);
        const useZoomBounds = zoomMode !== 'none' || isoMode === 'solo';
        const finalTargetSc = targetSc * userZoom;
        let sc = !useZoomBounds
          ? baseSc * userZoom
          : baseSc * Math.pow(Math.max(1, finalTargetSc / baseSc), focusT);

        let panWeight = focusT;
        if (Math.abs(finalTargetSc - baseSc) > 1e-4 && useZoomBounds) {
          panWeight = ((1 / baseSc) - (1 / sc)) / ((1 / baseSc) - (1 / finalTargetSc));
          panWeight = L.clamp(panWeight, 0, 1);
        }
        let finalSc = sc;
        let camCx = baseCx + (targetCx - baseCx) * panWeight;
        let camCy = baseCy + (targetCy - baseCy) * panWeight;

        // Hiệu ứng Camera bám theo đầu mũi tên / máy bay (Camera Follow)
        if (mp.cameraFollow && mp.flowMode && mp.flowMode !== 'off') {
          const regionKeysCF = L.getVectorMapRegionKeys ? L.getVectorMapRegionKeys(mp.preset) : new Set();
          const cfPts = (Array.isArray(mp.highlights) ? mp.highlights : [])
            .filter((id) => !regionKeysCF.has(id))
            .map((id) => svgMapCfg.list.find((x) => x.id === id))
            .filter(Boolean);
          if (cfPts.length >= 2) {
            const cfSegs = [];
            if (mp.flowMode === 'chain') {
              for (let i = 0; i < cfPts.length - 1; i++) cfSegs.push({ from: cfPts[i], to: cfPts[i + 1], idx: i });
            } else if (mp.flowMode === 'hub_in') {
              cfSegs.push({ from: cfPts[1], to: cfPts[0], idx: 0 });
            } else {
              cfSegs.push({ from: cfPts[0], to: cfPts[1], idx: 0 });
            }
            const fDelay = Math.max(0, Number(mp.flowDelay ?? 0.5));
            const fDur = Math.max(0.4, Number(mp.flowDuration ?? 1.8));
            const isCFAnim = animating || !!mp._testAnimStart;
            const rawU = isCFAnim ? L.clamp((elapsedSinceStart - fDelay) / fDur, 0, 1) : 0.65;
            const segIdx = Math.min(cfSegs.length - 1, Math.floor(rawU * cfSegs.length));
            const seg = cfSegs[segIdx];
            const localRaw = L.clamp(rawU * cfSegs.length - segIdx, 0, 1);
            const tProg = mp.flowMode === 'chain'
              ? (localRaw < 0.5 ? 2 * localRaw * localRaw : 1 - Math.pow(-2 * localRaw + 2, 2) / 2)
              : L.easeOutCubic(localRaw);

            const x1 = seg.from.lx, y1 = seg.from.ly;
            const x2 = seg.to.lx, y2 = seg.to.ly;
            const dx = x2 - x1, dy = y2 - y1;
            const dist = Math.hypot(dx, dy) || 1;
            const bendSign = (seg.idx % 2 === 0) ? 1 : -1;
            const nx = -dy / dist, ny = dx / dist;
            const sign = (ny * bendSign < 0) ? bendSign : -bendSign;
            const lift = dist * 0.24;
            const cx = (x1 + x2) / 2 + nx * lift * sign;
            const cy = (y1 + y2) / 2 + ny * lift * sign;
            const mt = 1 - tProg;
            const tipSvgX = mt * mt * x1 + 2 * mt * tProg * cx + tProg * tProg * x2;
            const tipSvgY = mt * mt * y1 + 2 * mt * tProg * cy + tProg * tProg * y2;

            const zoomBlend = isCFAnim
              ? L.easeOutCubic(L.clamp((elapsedSinceStart - Math.max(0, fDelay - 0.35)) / 0.55, 0, 1))
              : 1;
            const followSc = L.clamp(baseSc * Number(mp.followZoom || 2.8) * userZoom, baseSc * 1.4, baseSc * 10);
            finalSc = baseSc + (followSc - baseSc) * zoomBlend;
            camCx = baseCx + (tipSvgX - baseCx) * zoomBlend;
            camCy = baseCy + (tipSvgY - baseCy) * zoomBlend;
          }
        }

        const viewAnchorX = hasDetailCard
          ? boxX + boxW * (0.5 - 0.22 * isoP)
          : boxX + boxW * 0.5;
        const panPxX = (Number(mp.panX || 0) / 100) * boxW * (zoomMode === 'cinematic' ? focusT : 1);
        const panPxY = (Number(mp.panY || 0) / 100) * boxH * (zoomMode === 'cinematic' ? focusT : 1);
        const offX = viewAnchorX - camCx * finalSc + panPxX;
        const offY = boxY + boxH / 2 - camCy * finalSc + panPxY;
        sc = finalSc;

        // Lưu thông số chiếu để hỗ trợ chế độ chạm chọn tỉnh / kéo trực tiếp trên bản đồ
        mp._lastProj = {
          mpX: mp.x, mpY: mp.y, x0, y0, mw, mh,
          boxX, boxY, boxW, boxH, offX, offY, sc,
          list: svgMapCfg.list, cacheKey: svgMapCfg.cache
        };

        // Cắt khung bản đồ để khi phóng to không tràn lên tiêu đề
        g.save();
        L.drawRoundRectPath(g, x0 + 6, y0 + topPad - 4, mw - 12, mh - topPad - 2, 8);
        g.clip();

        // 1. Vẽ lớp đất nền — hoặc Thanh gạt so sánh trực tiếp 63 tỉnh cũ ↔ 34 tỉnh mới
        const canWipeVn = !!(
          mp.compareWipe &&
          (mp.preset === 'vietnam' || mp.preset === 'vietnam_new') &&
          Array.isArray(L.VN_PROVINCES_SVG) &&
          Array.isArray(L.VN_MERGED_PROVINCES_SVG)
        );

        if (canWipeVn) {
          if (!L._vnPathCache) {
            L._vnPathCache = new Map();
            L.VN_PROVINCES_SVG.forEach((p) => L._vnPathCache.set(p.id, new Path2D(p.d)));
          }
          if (!L._vnNewPathCache) {
            L._vnNewPathCache = new Map();
            L.VN_MERGED_PROVINCES_SVG.forEach((p) => L._vnNewPathCache.set(p.id, new Path2D(p.d)));
          }
          let wipeP = L.clamp(Number(mp.wipePos ?? 50) / 100, 0.06, 0.94);
          if (mp.wipeAnim !== false && (animating || mp._testAnimStart)) {
            const wDelay = Math.max(0, Number(mp.wipeDelay ?? 0.4));
            const wDur = Math.max(0.4, Number(mp.wipeDuration ?? 2.6));
            const rawW = L.clamp((elapsedSinceStart - wDelay) / wDur, 0, 1);
            const easeW = rawW < 0.5 ? 4 * rawW * rawW * rawW : 1 - Math.pow(-2 * rawW + 2, 3) / 2;
            wipeP = 0.08 + 0.84 * easeW;
          }
          const splitX = x0 + mw * wipeP;

          // Nửa trái: 63 tỉnh cũ
          g.save();
          g.beginPath();
          g.rect(x0, y0, Math.max(0, splitX - x0), mh);
          g.clip();
          g.translate(offX, offY);
          g.scale(sc, sc);
          for (const p of L.VN_PROVINCES_SVG) {
            const path = L._vnPathCache.get(p.id);
            if (!path) continue;
            g.fillStyle = theme.land;
            g.fill(path);
            g.strokeStyle = theme.stroke;
            g.lineWidth = 0.7 / sc;
            g.lineJoin = 'round';
            g.stroke(path);
          }
          g.restore();

          // Nửa phải: 34 tỉnh mới (nhấn tông màu khác biệt rõ rệt)
          g.save();
          g.beginPath();
          g.rect(splitX, y0, Math.max(0, x0 + mw - splitX), mh);
          g.clip();
          g.translate(offX, offY);
          g.scale(sc, sc);
          const newLandCol = mixColorRgba(theme.land, accent, 0.24, 1);
          const newStrokeCol = mixColorRgba(theme.stroke, accent, 0.55, 1);
          for (const p of L.VN_MERGED_PROVINCES_SVG) {
            const path = L._vnNewPathCache.get(p.id);
            if (!path) continue;
            g.fillStyle = newLandCol;
            g.fill(path);
            g.strokeStyle = newStrokeCol;
            g.lineWidth = 0.9 / sc;
            g.lineJoin = 'round';
            g.stroke(path);
          }
          g.restore();

          // Thanh quét dọc phát sáng & tay cầm + 2 nhãn 63 TỈNH CŨ / 34 TỈNH MỚI
          g.save();
          g.strokeStyle = accent;
          g.lineWidth = 2.5;
          g.shadowColor = accent;
          g.shadowBlur = 10;
          g.beginPath();
          g.moveTo(splitX, y0 + topPad - 2);
          g.lineTo(splitX, y0 + mh - 8);
          g.stroke();
          g.shadowBlur = 0;

          const midY = y0 + topPad + (mh - topPad) / 2;
          g.fillStyle = accent;
          g.beginPath();
          g.arc(splitX, midY, 12, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = '#ffffff';
          g.lineWidth = 1.6;
          g.stroke();
          g.fillStyle = '#09090b';
          g.font = '900 11px "Be Vietnam Pro", sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('⇄', splitX, midY + 0.5);

          const drawWipeBadge = (txt, bx, alignRight, col) => {
            g.font = '800 10.5px "Be Vietnam Pro", sans-serif';
            const tw = g.measureText(txt).width + 14;
            const rx = alignRight ? bx - tw : bx;
            const ry = y0 + topPad + 4;
            g.fillStyle = 'rgba(9, 13, 22, 0.86)';
            L.drawRoundRectPath(g, rx, ry, tw, 22, 5);
            g.fill();
            g.strokeStyle = col;
            g.lineWidth = 1.1;
            g.stroke();
            g.fillStyle = '#ffffff';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(txt, rx + tw / 2, ry + 11.5);
          };
          drawWipeBadge('63 TỈNH CŨ', x0 + 14, false, theme.stroke);
          drawWipeBadge('34 TỈNH MỚI', x0 + mw - 14, true, accent);
          g.restore();
        } else {
          const bgAlphaFactor = isoMode === 'solo'
            ? (1 - isoP)
            : (isoMode === 'popout' ? (1 - 0.80 * isoP) : 1);

          if (bgAlphaFactor > 0.015) {
            g.save();
            g.globalAlpha *= bgAlphaFactor;
            g.translate(offX, offY);
            g.scale(sc, sc);
            for (const p of svgMapCfg.list) {
              if (hlSet.has(p.id) || hlSet.has(p.region)) continue;
              const path = pathCache.get(p.id);
              if (!path) continue;
              g.fillStyle = theme.land;
              g.fill(path);
              g.strokeStyle = theme.stroke;
              g.lineWidth = 0.65 / sc;
              g.lineJoin = 'round';
              g.stroke(path);
            }
            g.restore();
          }
        }

        // 2. Vẽ các vùng đang chọn lên lớp trên cùng (nhấc nổi + đổ bóng sâu khi Tách nổi / Solo)
        if (hlItems.length > 0) {
          const popScale = isoMode === 'popout' ? (1 + 0.07 * isoP) : 1;
          const popLiftY = isoMode !== 'normal' ? (-4 * isoP) : 0;
          g.save();
          g.translate(offX + targetCx * sc, offY + targetCy * sc + popLiftY);
          g.scale(sc * popScale, sc * popScale);
          g.translate(-targetCx, -targetCy);

          if (isoMode !== 'normal' && isoP > 0.05) {
            g.shadowColor = 'rgba(0, 0, 0, 0.62)';
            g.shadowBlur = 22 * isoP;
            g.shadowOffsetX = 0;
            g.shadowOffsetY = 10 * isoP;
          }

          const regStyles = mp.regionStyles || {};
          const dataViz = mp.dataViz || 'none';
          const useAutoPalette = mp.multiColor !== false && dataViz !== 'choropleth' && hlItems.length > 1;
          const getItemColor = (p, idx) => {
            const st = regStyles[p.id] || {};
            if (st.color) return st.color;
            return useAutoPalette ? AUTO_PALETTE[idx % AUTO_PALETTE.length] : accent;
          };
          const numVals = hlItems
            .map((p) => Number(regStyles[p.id]?.value))
            .filter((v) => Number.isFinite(v) && v > 0);
          const minVal = numVals.length ? Math.min(...numVals) : 0;
          const maxVal = numVals.length ? Math.max(...numVals) : 1;

          hlItems.forEach((p, itemIdx) => {
            const path = pathCache.get(p.id);
            if (!path) return;
            const st = regStyles[p.id] || {};
            const baseCol = getItemColor(p, itemIdx);
            let itemFill = baseCol;
            if (dataViz === 'choropleth' && Number.isFinite(Number(st.value)) && Number(st.value) > 0) {
              const ratio = maxVal > minVal ? (Number(st.value) - minVal) / (maxVal - minVal) : 1;
              itemFill = mixColorRgba(theme.land, st.color || accent, 0.28 + 0.72 * ratio, 1);
            }

            g.fillStyle = theme.land;
            g.fill(path);

            if (hlP > 0.01) {
              g.save();
              g.shadowColor = 'transparent';
              g.globalAlpha = L.clamp(enterP * exitTf.alpha * hlP, 0, 1);
              g.fillStyle = itemFill;
              g.fill(path);

              // Phủ nét gạch chéo (Diagonal Hatching) nếu được bật cho vùng này
              if (st.hatch) {
                g.save();
                g.clip(path);
                g.scale(1 / (sc * popScale), 1 / (sc * popScale));
                const pat = getHatchPattern(g, 'rgba(255,255,255,0.48)');
                if (pat) {
                  const bb = getSvgMainBBox(p);
                  g.fillStyle = pat;
                  g.fillRect(
                    bb.minX * sc * popScale - 20, bb.minY * sc * popScale - 20,
                    (bb.maxX - bb.minX) * sc * popScale + 40, (bb.maxY - bb.minY) * sc * popScale + 40
                  );
                }
                g.restore();
              }
              g.restore();
            }

            // Viền tĩnh chuẩn
            g.save();
            g.shadowColor = 'transparent';
            g.strokeStyle = '#ffffff';
            g.lineWidth = (isoMode !== 'normal' ? (1.1 + 0.9 * isoP) : 1.1) / (sc * popScale);
            g.lineJoin = 'round';
            g.stroke(path);

            // Hiệu ứng Biên giới tự vẽ phát sáng (Animated Border Trace)
            if (mp.borderTrace) {
              const traceT = (animating || mp._testAnimStart) ? elapsedSinceStart : 0.8;
              const dashLen = 14 / (sc * popScale);
              g.strokeStyle = '#ffffff';
              g.shadowColor = itemFill;
              g.shadowBlur = 12;
              g.lineWidth = 2.4 / (sc * popScale);
              g.setLineDash([dashLen, dashLen * 0.8]);
              g.lineDashOffset = -traceT * (28 / (sc * popScale));
              g.stroke(path);
              g.setLineDash([]);
            }
            g.restore();
          });
          g.restore();
        }

        // Đóng khung cắt hẹp của lớp đất liền -> Cột 2.5D, Radar, Mũi tên & Nhãn KHÔNG bị cắt ở mép trên!
        g.restore();

        if (hlItems.length > 0) {
          const regStyles = mp.regionStyles || {};
          const dataViz = mp.dataViz || 'none';
          const useAutoPalette = mp.multiColor !== false && dataViz !== 'choropleth' && hlItems.length > 1;
          const getItemColor = (p, idx) => {
            const st = regStyles[p.id] || {};
            if (st.color) return st.color;
            return useAutoPalette ? AUTO_PALETTE[idx % AUTO_PALETTE.length] : accent;
          };
          const numVals = hlItems
            .map((p) => Number(regStyles[p.id]?.value))
            .filter((v) => Number.isFinite(v) && v > 0);
          const minVal = numVals.length ? Math.min(...numVals) : 0;
          const maxVal = numVals.length ? Math.max(...numVals) : 1;

          // 2A-1. Vẽ Cột 3D khối hộp / Bong bóng số liệu mọc từ tâm vùng (tự chống cắt trần & chống dính cột)
          if ((dataViz === 'bars' || dataViz === 'bubbles') && numVals.length > 0) {
            const growP = (animating || mp._testAnimStart)
              ? L.easeOutCubic(L.clamp((elapsedSinceStart - (zoomMode === 'cinematic' ? zDelay + zDur * 0.45 : 0.2)) / 0.85, 0, 1))
              : 1;
            const unitStr = (mp.dataUnit || '').trim();
            if (growP > 0.02) {
              const barW = Math.max(11, Math.min(18, boxW * 0.02));
              const depthX = Math.round(barW * 0.38);
              const depthY = Math.round(barW * 0.26);
              const barNodes = [];
              hlItems.forEach((p, itemIdx) => {
                const st = regStyles[p.id] || {};
                const val = Number(st.value);
                if (!Number.isFinite(val) || val <= 0) return;
                barNodes.push({
                  p, val, col: getItemColor(p, itemIdx),
                  cx: offX + p.lx * sc, cy: offY + p.ly * sc
                });
              });

              // Tự tách nhẹ theo phương ngang nếu 2 cột ở 2 tỉnh sát nhau (vd: Cần Thơ & Đồng Tháp)
              if (dataViz === 'bars' && barNodes.length > 1) {
                for (let iter = 0; iter < 6; iter++) {
                  for (let i = 0; i < barNodes.length; i++) {
                    for (let j = i + 1; j < barNodes.length; j++) {
                      const a = barNodes[i], b = barNodes[j];
                      const minGap = barW + depthX + 5;
                      if (Math.abs(a.cx - b.cx) < minGap && Math.abs(a.cy - b.cy) < 42) {
                        const push = (minGap - Math.abs(a.cx - b.cx)) * 0.52;
                        const dir = b.cx >= a.cx ? 1 : -1;
                        a.cx -= push * dir;
                        b.cx += push * dir;
                      }
                    }
                  }
                }
              }

              // Vẽ theo thứ tự từ trên xuống dưới để cột phía trước che đúng phối cảnh 3D
              barNodes.sort((a, b) => a.cy - b.cy);
              for (const bn of barNodes) {
                const { val, col, cx, cy } = bn;
                const ratio = maxVal > 0 ? val / maxVal : 1;
                const curVal = val * growP;
                const valTxt = (Number.isInteger(val) ? Math.round(curVal).toLocaleString('vi-VN') : curVal.toFixed(1)) + (unitStr ? ` ${unitStr}` : '');

                g.save();
                if (dataViz === 'bars') {
                  const maxAllowedH = Math.max(22, cy - (y0 + 34));
                  const idealH = Math.max(18, ratio * Math.min(115, boxH * 0.34));
                  const barH = Math.min(idealH, maxAllowedH) * growP;
                  const bx = cx - barW / 2;
                  const by = cy - barH;

                  // Vòng sáng chân đế
                  g.fillStyle = mixColorRgba(col, col, 0, 0.35);
                  g.beginPath();
                  g.ellipse(cx + depthX * 0.35, cy, barW * 0.72, barW * 0.3, 0, 0, Math.PI * 2);
                  g.fill();

                  // Mặt trước chuyển sắc dọc
                  g.shadowColor = 'rgba(0,0,0,0.45)';
                  g.shadowBlur = 10;
                  const fGrad = g.createLinearGradient(0, by, 0, cy);
                  fGrad.addColorStop(0, mixColorRgba(col, '#ffffff', 0.22, 1));
                  fGrad.addColorStop(1, mixColorRgba(col, '#000000', 0.25, 1));
                  g.fillStyle = fGrad;
                  g.fillRect(bx, by, barW, barH);
                  g.shadowBlur = 0;

                  // Mặt hông 3D (tối hơn)
                  g.fillStyle = mixColorRgba(col, '#000000', 0.42, 1);
                  g.beginPath();
                  g.moveTo(bx + barW, by);
                  g.lineTo(bx + barW + depthX, by - depthY);
                  g.lineTo(bx + barW + depthX, cy - depthY);
                  g.lineTo(bx + barW, cy);
                  g.closePath();
                  g.fill();

                  // Mặt đỉnh 3D (sáng rực)
                  g.fillStyle = mixColorRgba(col, '#ffffff', 0.48, 1);
                  g.beginPath();
                  g.moveTo(bx, by);
                  g.lineTo(bx + depthX, by - depthY);
                  g.lineTo(bx + barW + depthX, by - depthY);
                  g.lineTo(bx + barW, by);
                  g.closePath();
                  g.fill();

                  // Viền mảnh sắc nét
                  g.strokeStyle = 'rgba(255,255,255,0.55)';
                  g.lineWidth = 0.9;
                  g.strokeRect(bx, by, barW, barH);

                  // Thẻ số đếm ngay trên đỉnh cột
                  g.font = '800 11px "Be Vietnam Pro", sans-serif';
                  const tw = g.measureText(valTxt).width;
                  const tagX = cx + depthX * 0.4;
                  const tagY = by - depthY - 12;
                  g.fillStyle = 'rgba(9,13,22,0.88)';
                  L.drawRoundRectPath(g, tagX - tw / 2 - 5, tagY - 8, tw + 10, 16, 4);
                  g.fill();
                  g.strokeStyle = col;
                  g.lineWidth = 1;
                  g.stroke();
                  g.fillStyle = '#ffffff';
                  g.textAlign = 'center';
                  g.textBaseline = 'middle';
                  g.fillText(valTxt, tagX, tagY);
                } else {
                  const maxRad = Math.max(12, Math.min(36, boxH * 0.11, cy - (y0 + 26)));
                  const rad = (9 + Math.sqrt(ratio) * (maxRad - 9)) * growP;
                  const bGrad = g.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, 1, cx, cy, rad);
                  bGrad.addColorStop(0, mixColorRgba(col, '#ffffff', 0.45, 0.85));
                  bGrad.addColorStop(1, mixColorRgba(col, col, 0, 0.32));
                  g.fillStyle = bGrad;
                  g.beginPath();
                  g.arc(cx, cy, rad, 0, Math.PI * 2);
                  g.fill();
                  g.strokeStyle = col;
                  g.lineWidth = 2;
                  g.stroke();
                  g.font = '800 11px "Be Vietnam Pro", sans-serif';
                  g.textAlign = 'center';
                  g.textBaseline = 'middle';
                  g.lineWidth = 3;
                  g.strokeStyle = 'rgba(9,9,11,0.92)';
                  g.strokeText(valTxt, cx, cy);
                  g.fillStyle = '#ffffff';
                  g.fillText(valTxt, cx, cy);
                }
                g.restore();
              }
            }
          }

          // 2A-2. Thanh chú giải Bản đồ nhiệt (Legend) ở góc dưới trái
          if (dataViz === 'choropleth' && numVals.length > 0) {
            const legW = 136, legH = 38;
            const legX = boxX + 8;
            const legY = boxY + boxH - legH - 6;
            const unitStr = (mp.dataUnit || '').trim();
            g.save();
            g.fillStyle = 'rgba(9, 13, 22, 0.84)';
            L.drawRoundRectPath(g, legX, legY, legW, legH, 6);
            g.fill();
            g.strokeStyle = theme.stroke;
            g.lineWidth = 1;
            g.stroke();

            const grad = g.createLinearGradient(legX + 10, 0, legX + legW - 10, 0);
            grad.addColorStop(0, mixColorRgba(theme.land, accent, 0.25, 1));
            grad.addColorStop(1, accent);
            g.fillStyle = grad;
            L.drawRoundRectPath(g, legX + 10, legY + 8, legW - 20, 9, 3);
            g.fill();

            g.font = '700 9.5px "Be Vietnam Pro", sans-serif';
            g.fillStyle = '#e2e8f0';
            g.textBaseline = 'bottom';
            g.textAlign = 'left';
            g.fillText(String(minVal), legX + 10, legY + legH - 5);
            g.textAlign = 'right';
            g.fillText(`${maxVal}${unitStr ? ' ' + unitStr : ''}`, legX + legW - 10, legY + legH - 5);
            g.restore();
          }

          // 2A-3. Vòng tròn bán kính & Quét Radar tại điểm gốc A
          if (mp.radarEnabled) {
            const regionKeysRad = L.getVectorMapRegionKeys ? L.getVectorMapRegionKeys(mp.preset) : new Set();
            const firstId = (Array.isArray(mp.highlights) ? mp.highlights : []).find((id) => !regionKeysRad.has(id));
            const originItem = (firstId && svgMapCfg.list.find((x) => x.id === firstId)) || hlItems[0];
            if (originItem) {
              const rx = offX + originItem.lx * sc;
              const ry = offY + originItem.ly * sc;
              const rCol = mp.radarColor || '#22c55e';
              const maxR = L.clamp(Number(mp.radarRadius || 85), 25, 260) * Math.min(1.6, sc / Math.max(0.01, baseSc));
              const sweepAng = ((animating || mp._testAnimStart) ? elapsedSinceStart * 1.9 : 0.65) % (Math.PI * 2);

              g.save();
              // 3 vòng đồng tâm bán kính
              for (let k = 1; k <= 3; k++) {
                const rr = (maxR * k) / 3;
                g.strokeStyle = rCol;
                g.globalAlpha = L.clamp(enterP * exitTf.alpha * (k === 3 ? 0.85 : 0.42), 0, 1);
                g.lineWidth = k === 3 ? 1.8 : 1.1;
                g.setLineDash(k === 3 ? [] : [4, 4]);
                g.beginPath();
                g.arc(rx, ry, rr, 0, Math.PI * 2);
                g.stroke();
              }
              g.setLineDash([]);

              // Rẻ quạt quét radar
              g.fillStyle = mixColorRgba(rCol, rCol, 0, 0.22);
              g.beginPath();
              g.moveTo(rx, ry);
              g.arc(rx, ry, maxR, sweepAng - 0.55, sweepAng);
              g.closePath();
              g.fill();

              // Tia dẫn đầu radar
              g.strokeStyle = rCol;
              g.lineWidth = 2;
              g.beginPath();
              g.moveTo(rx, ry);
              g.lineTo(rx + Math.cos(sweepAng) * maxR, ry + Math.sin(sweepAng) * maxR);
              g.stroke();

              // Chấm tâm & nhãn bán kính (vd: 500 km)
              g.fillStyle = '#ffffff';
              g.beginPath();
              g.arc(rx, ry, 3.5, 0, Math.PI * 2);
              g.fill();
              if (mp.radarLabel && mp.radarLabel.trim()) {
                g.font = '800 10.5px "Be Vietnam Pro", sans-serif';
                g.textAlign = 'center';
                g.textBaseline = 'bottom';
                g.lineWidth = 3;
                g.strokeStyle = 'rgba(9,9,11,0.9)';
                g.strokeText(mp.radarLabel.trim(), rx, ry - maxR - 4);
                g.fillStyle = rCol;
                g.fillText(mp.radarLabel.trim(), rx, ry - maxR - 4);
              }
              g.restore();
            }
          }
        }

        // 2B. Vẽ hiệu ứng Mũi tên nhảy / Tỏa tiến công / Hội tụ / Hành trình A -> B -> C...
        const flowMode = mp.flowMode || 'off';
        if (flowMode !== 'off') {
          const regionKeysFlow = L.getVectorMapRegionKeys ? L.getVectorMapRegionKeys(mp.preset) : new Set();
          const orderedPts = (Array.isArray(mp.highlights) ? mp.highlights : [])
            .filter((id) => !regionKeysFlow.has(id))
            .map((id) => svgMapCfg.list.find((x) => x.id === id))
            .filter(Boolean);

          if (orderedPts.length >= 2) {
            const segments = [];
            if (flowMode === 'hub_out') {
              for (let i = 1; i < orderedPts.length; i++) segments.push({ from: orderedPts[0], to: orderedPts[i], idx: i - 1 });
            } else if (flowMode === 'hub_in') {
              for (let i = 1; i < orderedPts.length; i++) segments.push({ from: orderedPts[i], to: orderedPts[0], idx: i - 1 });
            } else if (flowMode === 'chain') {
              for (let i = 0; i < orderedPts.length - 1; i++) segments.push({ from: orderedPts[i], to: orderedPts[i + 1], idx: i });
            }

            const flowColor = mp.flowColor || '#ef4444';
            const flowStyle = mp.flowStyle || 'arc'; // 'arc' | 'attack'
            const fDelay = Math.max(0, Number(mp.flowDelay ?? 0.5));
            const fDur = Math.max(0.4, Number(mp.flowDuration ?? 1.8));
            const isFlowAnim = animating || !!mp._testAnimStart;
            const segCount = Math.max(1, segments.length);

            const drawSingleFlowArrow = (x1, y1, x2, y2, prog, bendSign) => {
              if (prog <= 0.01) return;
              const dx = x2 - x1;
              const dy = y2 - y1;
              const dist = Math.hypot(dx, dy);
              if (dist < 4) return;

              // Điểm điều khiển Bezier tạo độ cong nhảy lên trên
              const nx = -dy / dist;
              const ny = dx / dist;
              const lift = Math.min(95, Math.max(20, dist * 0.28));
              // Ưu tiên cong hướng lên trên màn hình nếu có thể
              const sign = (ny * bendSign < 0) ? bendSign : -bendSign;
              const cx = (x1 + x2) / 2 + nx * lift * sign;
              const cy = (y1 + y2) / 2 + ny * lift * sign;

              // Chia Bezier tại t = prog (de Casteljau)
              const t = L.clamp(prog, 0.01, 1);
              const mt = 1 - t;
              const q1x = x1 + (cx - x1) * t;
              const q1y = y1 + (cy - y1) * t;
              const tipX = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
              const tipY = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
              const tanX = 2 * mt * (cx - x1) + 2 * t * (x2 - cx);
              const tanY = 2 * mt * (cy - y1) + 2 * t * (y2 - cy);
              const ang = Math.atan2(tanY, tanX);

              g.save();
              if (flowStyle === 'attack') {
                // Kiểu MŨI TIẾN CÔNG (thân loe dần + mũi nhọn sắc nét)
                const steps = 20;
                const leftPts = [];
                const rightPts = [];
                const headLen = Math.min(20, Math.max(11, dist * 0.14));
                const tShaft = Math.max(0.02, t - (headLen / Math.max(dist, 1)) * 0.65);

                for (let s = 0; s <= steps; s++) {
                  const u = (s / steps) * tShaft;
                  const mu = 1 - u;
                  const px = mu * mu * x1 + 2 * mu * u * cx + u * u * x2;
                  const py = mu * mu * y1 + 2 * mu * u * cy + u * u * y2;
                  const tx = 2 * mu * (cx - x1) + 2 * u * (x2 - cx);
                  const ty = 2 * mu * (cy - y1) + 2 * u * (y2 - cy);
                  const tl = Math.hypot(tx, ty) || 1;
                  const pnx = -ty / tl;
                  const pny = tx / tl;
                  const halfW = 1.6 + (s / steps) * 4.6;
                  leftPts.push([px + pnx * halfW, py + pny * halfW]);
                  rightPts.push([px - pnx * halfW, py - pny * halfW]);
                }

                // Đầu mũi tên loe rộng
                const wingW = 11;
                const baseBackX = tipX - Math.cos(ang) * headLen;
                const baseBackY = tipY - Math.sin(ang) * headLen;
                const wnx = -Math.sin(ang);
                const wny = Math.cos(ang);

                g.shadowColor = flowColor;
                g.shadowBlur = 10;
                g.fillStyle = flowColor;
                g.beginPath();
                g.moveTo(leftPts[0][0], leftPts[0][1]);
                for (let s = 1; s < leftPts.length; s++) g.lineTo(leftPts[s][0], leftPts[s][1]);
                g.lineTo(baseBackX + wnx * wingW, baseBackY + wny * wingW);
                g.lineTo(tipX, tipY);
                g.lineTo(baseBackX - wnx * wingW, baseBackY - wny * wingW);
                for (let s = rightPts.length - 1; s >= 0; s--) g.lineTo(rightPts[s][0], rightPts[s][1]);
                g.closePath();
                g.fill();
                g.shadowBlur = 0;
                g.strokeStyle = 'rgba(255,255,255,0.88)';
                g.lineWidth = 1.2;
                g.lineJoin = 'round';
                g.stroke();
              } else {
                // Kiểu VÒNG CUNG NHẢY (VOX) — vệt sáng + đường cong nét đứt + mũi tên
                g.strokeStyle = flowColor;
                g.lineWidth = 6;
                g.globalAlpha *= 0.25;
                g.lineCap = 'round';
                g.beginPath();
                g.moveTo(x1, y1);
                g.quadraticCurveTo(q1x, q1y, tipX, tipY);
                g.stroke();

                g.globalAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);
                g.strokeStyle = flowColor;
                g.lineWidth = 2.6;
                g.setLineDash([7, 5]);
                g.beginPath();
                g.moveTo(x1, y1);
                g.quadraticCurveTo(q1x, q1y, tipX, tipY);
                g.stroke();
                g.setLineDash([]);

                // Đầu mũi tên hoặc Biểu tượng phương tiện bám theo đường cong
                const fIcon = mp.flowIcon || 'none';
                if (fIcon !== 'none') {
                  drawFlowVehicleIcon(g, fIcon, tipX, tipY, ang, flowColor);
                } else {
                  const headLen = 12;
                  g.fillStyle = flowColor;
                  g.strokeStyle = '#ffffff';
                  g.lineWidth = 1.2;
                  g.beginPath();
                  g.moveTo(tipX, tipY);
                  g.lineTo(tipX - headLen * Math.cos(ang - 0.48), tipY - headLen * Math.sin(ang - 0.48));
                  g.lineTo(tipX - headLen * 0.65 * Math.cos(ang), tipY - headLen * 0.65 * Math.sin(ang));
                  g.lineTo(tipX - headLen * Math.cos(ang + 0.48), tipY - headLen * Math.sin(ang + 0.48));
                  g.closePath();
                  g.fill();
                  g.stroke();
                }
              }
              if (flowStyle === 'attack' && (mp.flowIcon || 'none') !== 'none') {
                drawFlowVehicleIcon(g, mp.flowIcon, tipX, tipY, ang, flowColor);
              }

              // Chấm phát tại điểm xuất phát
              g.fillStyle = '#ffffff';
              g.strokeStyle = flowColor;
              g.lineWidth = 1.8;
              g.beginPath();
              g.arc(x1, y1, 3.6, 0, Math.PI * 2);
              g.fill();
              g.stroke();

              // Vòng sóng lan tỏa khi mũi tên chạm đích
              if (t >= 0.85) {
                const imp = L.clamp((t - 0.85) / 0.15, 0, 1);
                g.save();
                g.globalAlpha *= (1 - imp * 0.82);
                g.strokeStyle = '#ffffff';
                g.lineWidth = 2;
                g.beginPath();
                g.arc(x2, y2, 4 + imp * 16, 0, Math.PI * 2);
                g.stroke();
                g.strokeStyle = flowColor;
                g.lineWidth = 1.8;
                g.beginPath();
                g.arc(x2, y2, 3 + imp * 10, 0, Math.PI * 2);
                g.stroke();
                g.restore();
              }
              g.restore();
            };

            segments.forEach((seg, idx) => {
              const x1 = offX + seg.from.lx * sc;
              const y1 = offY + seg.from.ly * sc;
              const x2 = offX + seg.to.lx * sc;
              const y2 = offY + seg.to.ly * sc;
              let prog = 1;

              if (isFlowAnim) {
                if (flowMode === 'chain') {
                  // Hành trình nối tiếp: chạy lần lượt từng chặng
                  const segDur = fDur / segCount;
                  const raw = L.clamp((elapsedSinceStart - fDelay - idx * segDur) / Math.max(0.15, segDur), 0, 1);
                  prog = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
                } else {
                  // Tỏa ra / Hội tụ: phóng đồng loạt với độ trễ nhịp nhẹ 0.08s
                  const stag = Math.min(0.12, (fDur * 0.35) / segCount);
                  const singleDur = Math.max(0.25, fDur - stag * (segCount - 1));
                  const raw = L.clamp((elapsedSinceStart - fDelay - idx * stag) / singleDur, 0, 1);
                  prog = L.easeOutCubic(raw);
                }
              }

              const bendSign = (idx % 2 === 0) ? 1 : -1;
              drawSingleFlowArrow(x1, y1, x2, y2, prog, bendSign);
            });
          }
        }

        // Vẽ tên cho các quốc gia / tỉnh được chọn riêng lẻ (tự giãn chống đè + hiện lần lượt)
        if (mp.showLabels !== false) {
          const regionKeys = L.getVectorMapRegionKeys ? L.getVectorMapRegionKeys(mp.preset) : new Set();
          const explicitIds = [...hlSet].filter((id) => !regionKeys.has(id));
          const toLabel = svgMapCfg.list.filter((p) => p.isIslandGroup || explicitIds.includes(p.id));
          const lblSize = L.clamp(Number(mp.labelSize || 12), 7, 36);
          const lblPos = mp.labelPos || 'callout';
          const lblAnim = mp.labelAnim || 'stagger'; // 'stagger' (lần lượt) | 'all' (cùng lúc)
          const padX = Math.max(5, Math.round(lblSize * 0.5));
          const boxHLabel = Math.round(lblSize * 1.55);
          const gapY = Math.max(4, Math.round(lblSize * 0.35));

          // 1. Vẽ nhãn phụ (Hoàng Sa / Trường Sa khi chưa tô sáng)
          for (const p of toLabel) {
            if (hlSet.has(p.id) || hlSet.has(p.region)) continue;
            const fz = Math.max(8, Math.round(lblSize * 0.85));
            const lx = offX + p.lx * sc;
            const ly = offY + p.ly * sc;
            g.font = `600 ${fz}px "Be Vietnam Pro", sans-serif`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.lineWidth = 2.5;
            g.strokeStyle = 'rgba(9, 9, 11, 0.65)';
            g.strokeText(p.name, lx, ly);
            g.fillStyle = theme.text;
            g.fillText(p.name, lx, ly);
          }

          // 2. Gom các nhãn đang tô sáng (kèm Ảnh ghim tròn nếu có) để tính bố cục chống đè
          const regStylesLbl = mp.regionStyles || {};
          const useAutoPalLbl = mp.multiColor !== false && (mp.dataViz || 'none') !== 'choropleth' && hlItems.length > 1;
          const pinDia = L.clamp(Number(mp.pinSize || 34), 20, 64);

          g.font = `800 ${lblSize}px "Be Vietnam Pro", sans-serif`;
          const nodes = toLabel
            .filter((p) => hlSet.has(p.id) || hlSet.has(p.region))
            .map((p) => {
              const st = regStylesLbl[p.id] || {};
              const hlIdx = hlItems.indexOf(p);
              const col = st.color || (useAutoPalLbl && hlIdx >= 0 ? AUTO_PALETTE[hlIdx % AUTO_PALETTE.length] : accent);
              const photoImg = st.photo ? getPinImage(st.photo) : null;
              const tw = g.measureText(p.name).width;
              const lx = offX + p.lx * sc;
              const ly = offY + p.ly * sc;
              const bb = getSvgMainBBox(p);
              const bw = (photoImg && lblPos === 'callout') ? (tw + padX * 2 + pinDia + 4) : (tw + padX * 2);
              const bh = photoImg
                ? (lblPos === 'callout' ? Math.max(boxHLabel, Math.round(pinDia * 0.92)) : (boxHLabel + pinDia + 6))
                : boxHLabel;
              return {
                p, name: p.name, lx, ly, bb, col, photoImg,
                tw, bw, bh,
                rx: lx, ry: ly, dir: 1
              };
            });

          // Tính tiến độ hiện chữ cho từng nhãn (hỗ trợ hiện lần lượt từng tỉnh)
          const isAnimRun = animating || !!mp._testAnimStart;
          const revealBaseT = zoomMode === 'cinematic' ? (zDelay + zDur * 0.65) : 0.25;

          const getRevealP = (orderIdx) => {
            if (!isAnimRun) return 1;
            if (lblAnim === 'all') {
              if (zoomMode === 'cinematic') return L.clamp((focusT - 0.5) / 0.5, 0, 1);
              return L.clamp((elapsedSinceStart - 0.15) / 0.3, 0, 1);
            }
            const tItem = elapsedSinceStart - revealBaseT - orderIdx * 0.18;
            return L.easeOutCubic(L.clamp(tItem / 0.28, 0, 1));
          };

          if (nodes.length > 0 && lblPos === 'callout') {
            // Chia cân đối thành 2 cột Trái / Phải theo trung vị X của cụm tỉnh
            let leftNodes = [];
            let rightNodes = [];
            if (nodes.length === 1) {
              const n = nodes[0];
              const spaceL = n.lx - boxX;
              const spaceR = (boxX + boxW) - n.lx;
              if (spaceL > spaceR && spaceL > n.bw + 24) leftNodes.push(n);
              else rightNodes.push(n);
            } else {
              const byX = [...nodes].sort((a, b) => a.lx - b.lx);
              const splitIdx = Math.floor(byX.length / 2);
              leftNodes = byX.slice(0, splitIdx);
              rightNodes = byX.slice(splitIdx);
            }

            const minY = boxY + boxHLabel / 2 + 4;
            const maxY = boxY + boxH - boxHLabel / 2 - 4;

            const solveColumn = (col, dir) => {
              if (!col.length) return;
              col.sort((a, b) => a.ly - b.ly);
              col.forEach((n) => {
                n.dir = dir;
                n.ey = L.clamp(n.ly, boxY + n.bh / 2 + 4, boxY + boxH - n.bh / 2 - 4);
              });
              // Đẩy giãn từ trên xuống theo chiều cao từng thẻ (kể cả ảnh ghim lớn)
              for (let i = 1; i < col.length; i++) {
                const needStep = (col[i - 1].bh + col[i].bh) / 2 + gapY;
                if (col[i].ey < col[i - 1].ey + needStep) col[i].ey = col[i - 1].ey + needStep;
              }
              // Nếu chạm đáy thì đẩy ngược lên
              const lastMaxY = boxY + boxH - col[col.length - 1].bh / 2 - 4;
              if (col[col.length - 1].ey > lastMaxY) {
                col[col.length - 1].ey = lastMaxY;
                for (let i = col.length - 2; i >= 0; i--) {
                  const needStep = (col[i].bh + col[i + 1].bh) / 2 + gapY;
                  if (col[i].ey > col[i + 1].ey - needStep) col[i].ey = col[i + 1].ey - needStep;
                }
              }
              col.forEach((n) => {
                n.ey = L.clamp(n.ey, boxY + n.bh / 2 + 4, boxY + boxH - n.bh / 2 - 4);
              });

              const armGap = Math.max(20, lblSize * 1.7);
              const extremeX = dir < 0
                ? Math.min(...col.map((n) => n.lx)) - armGap
                : Math.max(...col.map((n) => n.lx)) + armGap;
              col.forEach((n) => {
                if (dir < 0) {
                  n.ex = L.clamp(extremeX, boxX + n.bw + 6, boxX + boxW - 6);
                  n.rx = n.ex - n.bw;
                } else {
                  n.ex = L.clamp(extremeX, boxX + 6, boxX + boxW - n.bw - 6);
                  n.rx = n.ex;
                }
                n.ry = n.ey - boxHLabel / 2;
              });
            };

            solveColumn(leftNodes, -1);
            solveColumn(rightNodes, 1);

            const ordered = [...nodes].sort((a, b) => a.ey - b.ey || a.lx - b.lx);
            ordered.forEach((n, idx) => {
              const rp = getRevealP(idx);
              if (rp <= 0.02) return;
              const slideX = (1 - rp) * 10 * n.dir;
              g.save();
              g.globalAlpha *= rp;

              // Đường chỉ gấp khúc từ tâm tỉnh ra thẻ tên
              const kneeX = n.lx + (n.ex - n.lx) * 0.42;
              g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
              g.lineWidth = 1.4;
              g.beginPath();
              g.moveTo(n.lx, n.ly);
              g.lineTo(kneeX, n.ey);
              g.lineTo(n.ex + slideX, n.ey);
              g.stroke();

              // Chấm tròn tại tâm tỉnh
              g.fillStyle = '#ffffff';
              g.beginPath();
              g.arc(n.lx, n.ly, Math.max(2.5, lblSize * 0.2), 0, Math.PI * 2);
              g.fill();
              g.strokeStyle = n.col;
              g.lineWidth = 1.4;
              g.stroke();

              // Thẻ tên (+ ảnh ghim tròn bung ra nổi bật nếu có)
              if (n.photoImg) {
                const pillX = n.dir > 0 ? (n.rx + slideX + pinDia * 0.5) : (n.rx + slideX);
                const pillW = n.bw - pinDia * 0.5;
                g.fillStyle = 'rgba(9, 9, 11, 0.9)';
                L.drawRoundRectPath(g, pillX, n.ry, pillW, boxHLabel, 6);
                g.fill();
                g.strokeStyle = n.col;
                g.lineWidth = 1.1;
                g.stroke();

                const photoCx = n.dir > 0 ? (n.rx + slideX + pinDia / 2) : (n.rx + slideX + n.bw - pinDia / 2);
                drawCircularPhotoPin(g, n.photoImg, photoCx, n.ey, pinDia * (0.7 + 0.3 * rp), n.col);

                const txtX = n.dir > 0 ? (n.rx + slideX + pinDia + 5) : (n.rx + slideX + padX);
                g.fillStyle = '#ffffff';
                g.textAlign = 'left';
                g.textBaseline = 'middle';
                g.fillText(n.name, txtX, n.ey);
              } else {
                g.fillStyle = 'rgba(9, 9, 11, 0.88)';
                L.drawRoundRectPath(g, n.rx + slideX, n.ry, n.bw, boxHLabel, 5);
                g.fill();
                g.strokeStyle = n.col;
                g.lineWidth = 1;
                g.stroke();

                g.fillStyle = '#ffffff';
                g.textAlign = 'left';
                g.textBaseline = 'middle';
                g.fillText(n.name, n.rx + slideX + padX, n.ey);
              }
              g.restore();
            });
          } else if (nodes.length > 0) {
            // Chế độ Phía trên / Ở giữa: tự đẩy tách các khung chữ bị chồng lấn
            nodes.forEach((n) => {
              const initY = lblPos === 'above'
                ? (offY + n.bb.minY * sc - n.bh * 0.7 - 4)
                : n.ly;
              n.cx = L.clamp(n.lx, boxX + n.bw / 2 + 4, boxX + boxW - n.bw / 2 - 4);
              n.cy = L.clamp(initY, boxY + n.bh / 2 + 4, boxY + boxH - n.bh / 2 - 4);
            });

            const padColl = 4;
            for (let iter = 0; iter < 14; iter++) {
              let moved = false;
              for (let i = 0; i < nodes.length; i++) {
                for (let j = i + 1; j < nodes.length; j++) {
                  const a = nodes[i], b = nodes[j];
                  const dx = b.cx - a.cx;
                  const dy = b.cy - a.cy;
                  const minDx = (a.bw + b.bw) / 2 + padColl;
                  const minDy = (a.bh + b.bh) / 2 + padColl;
                  if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
                    moved = true;
                    const pushY = (minDy - Math.abs(dy)) * 0.55;
                    const signY = dy >= 0 ? 1 : -1;
                    a.cy -= pushY * signY;
                    b.cy += pushY * signY;
                    const pushX = (minDx - Math.abs(dx)) * 0.12;
                    const signX = dx >= 0 ? 1 : -1;
                    a.cx -= pushX * signX;
                    b.cx += pushX * signX;
                  }
                }
              }
              nodes.forEach((n) => {
                n.cx = L.clamp(n.cx, boxX + n.bw / 2 + 4, boxX + boxW - n.bw / 2 - 4);
                n.cy = L.clamp(n.cy, boxY + n.bh / 2 + 4, boxY + boxH - n.bh / 2 - 4);
              });
              if (!moved) break;
            }

            const ordered = [...nodes].sort((a, b) => a.cy - b.cy || a.cx - b.cx);
            ordered.forEach((n, idx) => {
              const rp = getRevealP(idx);
              if (rp <= 0.02) return;
              const slideY = (1 - rp) * 6;
              g.save();
              g.globalAlpha *= rp;

              // Nếu nhãn bị đẩy tách khỏi tâm tỉnh -> kẻ đường nối mảnh để dễ nhận diện
              if (Math.hypot(n.cx - n.lx, n.cy - n.ly) > n.bh * 0.65) {
                g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
                g.lineWidth = 1.2;
                g.beginPath();
                g.moveTo(n.lx, n.ly);
                g.lineTo(n.cx, n.cy + slideY);
                g.stroke();
                g.fillStyle = '#ffffff';
                g.beginPath();
                g.arc(n.lx, n.ly, 2.2, 0, Math.PI * 2);
                g.fill();
              }

              const textCenterY = n.photoImg ? (n.cy + slideY + (pinDia + 4) / 2) : (n.cy + slideY);
              if (n.photoImg) {
                const photoCy = n.cy + slideY - boxHLabel / 2 - 2;
                drawCircularPhotoPin(g, n.photoImg, n.cx, photoCy, pinDia * (0.7 + 0.3 * rp), n.col);
              }
              if (lblPos === 'above') {
                g.fillStyle = 'rgba(9, 9, 11, 0.86)';
                L.drawRoundRectPath(g, n.cx - n.bw / 2, textCenterY - boxHLabel / 2, n.bw, boxHLabel, 5);
                g.fill();
                g.fillStyle = n.col;
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText(n.name, n.cx, textCenterY);
              } else {
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.lineWidth = Math.max(3, lblSize * 0.28);
                g.lineJoin = 'round';
                g.strokeStyle = 'rgba(9, 9, 11, 0.92)';
                g.strokeText(n.name, n.cx, textCenterY);
                g.fillStyle = '#ffffff';
                g.fillText(n.name, n.cx, textCenterY);
              }
              g.restore();
            });
          }
        }

        // Vẽ Thẻ thông tin chi tiết bên phải khi bật chế độ Tách nổi / Chỉ hiện vùng có nội dung
        if (hasDetailCard && isoP > 0.05) {
          const cardW = Math.max(150, boxW * 0.44);
          const cardX = boxX + boxW - cardW - 6 + (1 - isoP) * 28;
          const cardPad = 14;
          const titleFontSize = L.clamp(Math.round(boxH * 0.058), 14, 24);
          const bodyFontSize = L.clamp(Math.round(boxH * 0.038), 11, 16);
          const lineH = Math.round(bodyFontSize * 1.48);

          const rawTitle = hlItems.length === 1
            ? hlItems[0].name
            : (hlItems.length > 1 ? `${hlItems[0].name} (+${hlItems.length - 1})` : (mp.title || 'CHI TIẾT KHU VỰC'));

          // Tự ngắt dòng theo chiều rộng thẻ
          const rawLines = String(mp.detailText || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
          const wrappedRows = [];
          g.font = `500 ${bodyFontSize}px "Be Vietnam Pro", sans-serif`;
          const maxLineW = cardW - cardPad * 2 - 6;
          for (const rl of rawLines) {
            const colonIdx = rl.indexOf(':');
            if (colonIdx > 0 && colonIdx < 24) {
              const k = rl.slice(0, colonIdx + 1);
              const v = rl.slice(colonIdx + 1).trim();
              wrappedRows.push({ key: k, val: v });
            } else {
              const words = rl.split(/\s+/);
              let cur = '';
              for (const w of words) {
                const test = cur ? `${cur} ${w}` : w;
                if (g.measureText(test).width > maxLineW && cur) {
                  wrappedRows.push({ text: cur });
                  cur = w;
                } else cur = test;
              }
              if (cur) wrappedRows.push({ text: cur });
            }
          }

          const contentH = cardPad * 2 + titleFontSize + 14 + wrappedRows.length * lineH;
          const cardH = Math.min(boxH - 12, Math.max(96, contentH));
          const cardY = boxY + (boxH - cardH) / 2;

          g.save();
          g.globalAlpha *= isoP;
          g.fillStyle = theme.bg === '#e8eff2' ? 'rgba(255, 255, 255, 0.92)' : 'rgba(9, 13, 22, 0.86)';
          L.drawRoundRectPath(g, cardX, cardY, cardW, cardH, 10);
          g.fill();
          g.strokeStyle = accent;
          g.lineWidth = 1.4;
          g.stroke();

          // Thanh nhấn dọc bên trái thẻ
          g.fillStyle = accent;
          L.drawRoundRectPath(g, cardX, cardY + 10, 4, cardH - 20, 2);
          g.fill();

          // Tên khu vực nổi bật
          g.font = `800 ${titleFontSize}px "Oswald", "Be Vietnam Pro", sans-serif`;
          g.fillStyle = accent;
          g.textAlign = 'left';
          g.textBaseline = 'top';
          g.fillText(rawTitle.toUpperCase(), cardX + cardPad + 2, cardY + cardPad);

          // Đường kẻ phân cách
          const sepY = cardY + cardPad + titleFontSize + 6;
          g.strokeStyle = theme.stroke;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(cardX + cardPad + 2, sepY);
          g.lineTo(cardX + cardW - cardPad, sepY);
          g.stroke();

          // Các dòng thông tin chi tiết
          let ty = sepY + 8;
          for (const row of wrappedRows) {
            if (ty + bodyFontSize > cardY + cardH - 6) break;
            if (row.key) {
              g.font = `600 ${bodyFontSize}px "Be Vietnam Pro", sans-serif`;
              g.fillStyle = theme.bg === '#e8eff2' ? '#475569' : '#94a3b8';
              g.fillText(row.key, cardX + cardPad + 2, ty);
              const kw = g.measureText(row.key + ' ').width;
              g.font = `700 ${bodyFontSize}px "Be Vietnam Pro", sans-serif`;
              g.fillStyle = theme.text;
              g.fillText(row.val, cardX + cardPad + 2 + kw, ty, Math.max(30, maxLineW - kw));
            } else {
              g.font = `500 ${bodyFontSize}px "Be Vietnam Pro", sans-serif`;
              g.fillStyle = theme.text;
              g.fillText(row.text, cardX + cardPad + 2, ty, maxLineW);
            }
            ty += lineH;
          }
          g.restore();
        }

        // Khung báo hiệu đang bật chế độ chạm chọn trực tiếp trên bản đồ
        if (!animating && L._mapPickMode === mp.id) {
          g.save();
          g.strokeStyle = '#38bdf8';
          g.lineWidth = 2;
          g.setLineDash([6, 4]);
          L.drawRoundRectPath(g, x0 + 6, y0 + topPad - 4, mw - 12, mh - topPad - 2, 8);
          g.stroke();
          g.restore();
        }

        // Phủ lớp vân hạt giấy báo nhẹ (VOX Newsprint Texture)
        if (mp.paperGrain) {
          const isLightTheme = (mp.theme === 'vox_paper' || mp.theme === 'sunset_vox');
          const pat = getPaperGrainPattern(g, isLightTheme);
          if (pat) {
            g.save();
            g.fillStyle = pat;
            g.fillRect(x0, y0, mw, mh);
            g.restore();
          }
        }

        if (mp.title && mp.title.trim()) {
          g.font = '800 16px "Oswald", "Be Vietnam Pro", sans-serif';
          g.fillStyle = theme.text;
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillText(mp.title.toUpperCase(), x0 + 18, y0 + 21);
        }

        g.restore();
        g.strokeStyle = theme.stroke;
        g.lineWidth = 1.5;
        L.drawRoundRectPath(g, x0, y0, mw, mh, 12);
        g.stroke();
        g.restore();
        continue;
      }

      const proj = createMapProjection(preset, x0 + 16, y0 + topPad, mw - 32, mh - topPad - 14);

      // 1. Vẽ nền đất liền & vùng tô sáng cho từng khu vực
      for (const reg of preset.regions) {
        const isHl = hlSet.has(reg.id);

        if (reg.isIslands && Array.isArray(reg.archipelagos)) {
          for (const arch of reg.archipelagos) {
            const [cx, cy] = proj.project(arch.center[0], arch.center[1]);
            const rPx = Math.max(18, arch.radiusDeg * proj.scale);

            // Vòng ranh giới quần đảo nét đứt
            g.save();
            g.strokeStyle = isHl ? accent : theme.stroke;
            g.lineWidth = isHl ? 1.8 : 1.1;
            g.setLineDash([4, 4]);
            g.globalAlpha *= isHl ? (0.45 + 0.55 * hlP) : 0.65;
            g.beginPath();
            g.arc(cx, cy, rPx, 0, Math.PI * 2);
            g.stroke();
            g.restore();

            // Các chấm đảo thuộc quần đảo
            for (const [dlon, dlat] of arch.dots) {
              const [dx, dy] = proj.project(dlon, dlat);
              g.fillStyle = isHl ? accent : theme.stroke;
              g.beginPath();
              g.arc(dx, dy, isHl ? 3.2 : 2.3, 0, Math.PI * 2);
              g.fill();
            }

            if (mp.showLabels !== false) {
              g.font = `${isHl ? '800' : '600'} 11px "Be Vietnam Pro", sans-serif`;
              g.fillStyle = isHl ? accent : theme.text;
              g.textAlign = 'center';
              g.textBaseline = 'top';
              g.fillText(arch.label, cx, cy + rPx + 4);
            }
          }
          continue;
        }

        for (const poly of (reg.polys || [])) {
          g.beginPath();
          poly.forEach(([lon, lat], idx) => {
            const [rx, ry] = proj.project(lon, lat);
            if (idx === 0) g.moveTo(rx, ry);
            else g.lineTo(rx, ry);
          });
          g.closePath();

          g.fillStyle = theme.land;
          g.fill();

          if (isHl && hlP > 0.01) {
            g.save();
            g.globalAlpha = L.clamp(enterP * exitTf.alpha * hlP, 0, 1);
            g.fillStyle = accent;
            g.shadowColor = accent;
            g.shadowBlur = 10;
            g.fill();
            g.restore();
          }

          g.strokeStyle = isHl ? '#ffffff' : theme.stroke;
          g.lineWidth = isHl ? 1.7 : 1.05;
          g.lineJoin = 'round';
          g.stroke();
        }
      }

      // 2. Vẽ tên khu vực lên trên cùng để không bị đè bởi đường biên
      if (mp.showLabels !== false) {
        for (const reg of preset.regions) {
          if (reg.isIslands || !reg.labelPos) continue;
          const isHl = hlSet.has(reg.id);
          const [lx, ly] = proj.project(reg.labelPos[0], reg.labelPos[1]);
          g.font = `${isHl ? '800 12px' : '600 11px'} "Be Vietnam Pro", sans-serif`;
          const tw = g.measureText(reg.name).width;
          if (isHl) {
            g.fillStyle = 'rgba(9, 9, 11, 0.86)';
            L.drawRoundRectPath(g, lx - tw / 2 - 7, ly - 10, tw + 14, 20, 5);
            g.fill();
            g.fillStyle = accent;
          } else {
            g.fillStyle = theme.text;
          }
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(reg.name, lx, ly);
        }
      }

      // 3. Tiêu đề bản đồ
      if (mp.title && mp.title.trim()) {
        g.font = '800 16px "Oswald", "Be Vietnam Pro", sans-serif';
        g.fillStyle = theme.text;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(mp.title.toUpperCase(), x0 + 18, y0 + 21);
      }

      g.restore();

      g.strokeStyle = theme.stroke;
      g.lineWidth = 1.5;
      L.drawRoundRectPath(g, x0, y0, mw, mh, 12);
      g.stroke();

      g.restore();
    }
  };

    // =========================================================================
  // 4. BẢNG CHỈNH SỬA BẢN ĐỒ TRONG INSPECTOR & CHẠM CHỌN TRỰC TIẾP
  // =========================================================================
  const stripVi = (s) => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

  let _mapCanvasBound = false;
  let _hitCanvas = null;
  function ensureMapCanvasInteraction() {
    if (_mapCanvasBound) return;
    const cv = L.canvas || document.getElementById('stageCanvas') || document.querySelector('canvas');
    if (!cv) return;
    _mapCanvasBound = true;

    let dragState = null;

    const getActivePickMap = () => {
      if (!L._mapPickMode || L.state.selectedType !== 'vectormap' || L.state.selectedId !== L._mapPickMode) return null;
      const sc = L.getActiveScene && L.getActiveScene();
      const mp = sc && (sc.vectorMaps || []).find((m) => m.id === L._mapPickMode);
      return (mp && mp._lastProj) ? mp : null;
    };

    const toStagePt = (e) => {
      const rect = cv.getBoundingClientRect();
      const W = L.state.width || cv.width || 1280;
      const H = L.state.height || cv.height || 720;
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * H
      };
    };

    const isInsideMap = (mp, pt) => {
      const p = mp._lastProj;
      const lx = pt.x - p.mpX;
      const ly = pt.y - p.mpY;
      return lx >= p.x0 && lx <= p.x0 + p.mw && ly >= p.y0 && ly <= p.y0 + p.mh;
    };

    cv.addEventListener('pointerdown', (e) => {
      const mp = getActivePickMap();
      if (!mp) return;
      const pt = toStagePt(e);
      if (!isInsideMap(mp, pt)) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      dragState = {
        mp, startX: pt.x, startY: pt.y,
        initPanX: Number(mp.panX || 0), initPanY: Number(mp.panY || 0),
        moved: false
      };
    }, true);

    window.addEventListener('pointermove', (e) => {
      if (!dragState) return;
      const pt = toStagePt(e);
      const dx = pt.x - dragState.startX;
      const dy = pt.y - dragState.startY;
      if (Math.hypot(dx, dy) > 5) dragState.moved = true;
      if (dragState.moved) {
        const p = dragState.mp._lastProj;
        dragState.mp.panX = L.clamp(dragState.initPanX + (dx / Math.max(1, p.boxW)) * 100, -100, 100);
        dragState.mp.panY = L.clamp(dragState.initPanY + (dy / Math.max(1, p.boxH)) * 100, -100, 100);
        L.requestRender();
      }
    }, true);

    window.addEventListener('pointerup', (e) => {
      if (!dragState) return;
      const st = dragState;
      dragState = null;
      const mp = st.mp;
      if (st.moved) {
        L.commitHistory();
        L.renderInspector();
        return;
      }
      // Click / chạm nhẹ -> Hit-test đúng Path2D của tỉnh / quốc gia
      const pt = toStagePt(e);
      const p = mp._lastProj;
      const svgX = (pt.x - p.mpX - p.offX) / p.sc;
      const svgY = (pt.y - p.mpY - p.offY) / p.sc;
      const cache = L[p.cacheKey];
      if (!cache) return;
      if (!_hitCanvas) _hitCanvas = document.createElement('canvas');
      const hctx = _hitCanvas.getContext('2d');
      for (let i = p.list.length - 1; i >= 0; i--) {
        const item = p.list[i];
        const path = cache.get(item.id);
        if (path && hctx.isPointInPath(path, svgX, svgY)) {
          mp.highlights = Array.isArray(mp.highlights) ? mp.highlights : [];
          const idx = mp.highlights.indexOf(item.id);
          if (idx >= 0) {
            mp.highlights.splice(idx, 1);
            L.showToast(`Đã bỏ chọn: ${item.name}`);
          } else {
            mp.highlights.push(item.id);
            L.showToast(`Đã tô sáng: ${item.name}`);
          }
          L.commitHistory();
          L.renderInspector();
          L.requestRender();
          return;
        }
      }
    }, true);

    cv.addEventListener('wheel', (e) => {
      const mp = getActivePickMap();
      if (!mp) return;
      const pt = toStagePt(e);
      if (!isInsideMap(mp, pt)) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      mp.zoom = L.clamp(Number((Number(mp.zoom || 1) * factor).toFixed(2)), 1, 6);
      L.requestRender();
      clearTimeout(mp._wheelT);
      mp._wheelT = setTimeout(() => { L.commitHistory(); L.renderInspector(); }, 250);
    }, { capture: true, passive: false });
  }

  L.renderVectorMapInspectorPanel = (sc, dur, exitOptsFn) => {
    const sel = L.state.selectedType === 'vectormap'
      ? (sc.vectorMaps || []).find((m) => m.id === L.state.selectedId) || null
      : null;
    if (!sel) { L._mapPickMode = null; return ''; }

    const isVnPreset = sel.preset === 'vietnam' || sel.preset === 'vietnam_new';
    const allMaps = L.getVectorMapList ? L.getVectorMapList() : [];
    const curCfg = L.getVectorMapConfig ? L.getVectorMapConfig(sel.preset) : null;
    const svgItems = (curCfg && Array.isArray(curCfg.list)) ? curCfg.list : null;
    const regionKeys = L.getVectorMapRegionKeys ? L.getVectorMapRegionKeys(sel.preset) : new Set();
    const preset = (curCfg && curCfg.regions && curCfg.regions.length)
      ? { regions: curCfg.regions }
      : (isVnPreset ? MAP_PRESETS.vietnam : (MAP_PRESETS[sel.preset] || MAP_PRESETS.world));
    const hlSet = new Set(Array.isArray(sel.highlights) ? sel.highlights : []);
    const zoomMode = sel.zoomMode || (sel.autoFocus ? 'cinematic' : 'none');
    const isPickOn = L._mapPickMode === sel.id;
    const fillVal = Number(sel.zoomFill || 0.62);
    const isoMode = sel.isolateMode || 'normal';
    const flowMode = sel.flowMode || 'off';
    const flowStyle = sel.flowStyle || 'arc';
    const flowIcon = sel.flowIcon || 'none';
    const dataViz = sel.dataViz || 'none';
    const regStyles = sel.regionStyles || {};

    return `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-sky-500/50 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-bold text-sky-300 text-xs flex items-center gap-1.5">${L.ico('public', 'ic-sm')} Bản Đồ Vector Offline</span>
          <div class="flex items-center gap-1">
            <button id="btnDupMap" title="Nhân bản bản đồ" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
            <button id="btnDelMap" title="Xóa bản đồ" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
          </div>
        </div>

        <input id="inpMapTitle" type="text" value="${L.escapeHtml(sel.title || '')}" placeholder="Tiêu đề bản đồ..."
          class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-semibold" />

        <div class="grid grid-cols-3 gap-1.5 items-center">
          <select id="selMapPreset" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${allMaps.map((m) => `<option value="${m.id}" ${(sel.preset || 'world') === m.id ? 'selected' : ''}>${L.escapeHtml(m.label)}</option>`).join('')}
          </select>
          <select id="selMapTheme" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="dark_atlas" ${(sel.theme || 'dark_atlas') === 'dark_atlas' ? 'selected' : ''}>Atlas Tối</option>
            <option value="emerald_geo" ${sel.theme === 'emerald_geo' ? 'selected' : ''}>Địa lý Xanh</option>
            <option value="sunset_vox" ${sel.theme === 'sunset_vox' ? 'selected' : ''}>Báo chí Ấm</option>
            <option value="vox_paper" ${sel.theme === 'vox_paper' ? 'selected' : ''}>Giấy VOX</option>
            <option value="blueprint" ${sel.theme === 'blueprint' ? 'selected' : ''}>Blueprint</option>
          </select>
          <input id="inpMapCol" type="color" value="${sel.accentColor || '#f59e0b'}" title="Màu tô sáng khu vực" class="w-full h-7 rounded bg-transparent cursor-pointer" />
        </div>

        <!-- 1. CHỌN VÙNG / TỈNH / QUỐC GIA SIÊU NHANH -->
        <div class="p-2 rounded-lg bg-zinc-900/80 border border-zinc-800 space-y-1.5">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[10px] font-bold text-amber-300">Chọn khu vực tô sáng</span>
            <div class="flex items-center gap-1.5">
              ${Array.isArray(svgItems) ? `
                <button id="btnMapPickMode" class="px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${isPickOn ? 'bg-sky-500 text-zinc-950 border-sky-400' : 'bg-zinc-800 text-sky-300 border-zinc-700 hover:border-sky-400'}">
                  ${isPickOn ? '✓ Đang chạm bản đồ' : '🎯 Chạm trên bản đồ'}
                </button>
              ` : ''}
              ${hlSet.size > 0 ? `<button id="btnMapClearHl" class="text-[10px] text-red-300 hover:underline">Xóa hết</button>` : ''}
            </div>
          </div>
          ${isPickOn ? `<div class="text-[10px] text-sky-300/90 bg-sky-500/10 border border-sky-500/30 rounded px-2 py-1">Chạm vào tỉnh/nước trên bản đồ để bật/tắt tô sáng • Kéo để dịch • Lăn chuột để zoom.</div>` : ''}

          <div class="flex flex-wrap gap-1">
            ${preset.regions.map((r) => {
              const on = hlSet.has(r.id);
              return `<button data-mreg="${r.id}" class="map-reg-btn px-2 py-0.5 rounded-md border text-[10px] font-bold transition ${on ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-zinc-500'}">${L.escapeHtml(r.name)}</button>`;
            }).join('')}
          </div>

          ${Array.isArray(svgItems) && svgItems.length ? `
            <div class="space-y-1 pt-0.5">
              <input id="inpMapSearch" type="text" placeholder="${L.escapeHtml((curCfg && curCfg.searchPlaceholder) || 'Gõ tìm nhanh khu vực / quốc gia...')}"
                class="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-white placeholder:text-zinc-500" />
              <div id="mapSearchChips" class="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                ${svgItems.slice(0, 14).map((p) => {
                  const on = hlSet.has(p.id);
                  return `<button data-mreg="${p.id}" class="map-reg-btn px-1.5 py-0.5 rounded border text-[10px] font-semibold transition ${on ? 'bg-sky-500 text-zinc-950 border-sky-400' : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-sky-500/60'}">${L.escapeHtml(p.name)}</button>`;
                }).join('')}
              </div>
              ${[...hlSet].some((id) => !regionKeys.has(id)) ? `
                <div class="pt-1 border-t border-zinc-800/80 space-y-1">
                  <div class="text-[9px] text-zinc-400">Đã chọn (Màu riêng • Gạch chéo • Số liệu):</div>
                  <div class="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                    ${[...hlSet].filter((id) => !regionKeys.has(id)).map((pid, idx) => {
                      const pr = svgItems.find((x) => x.id === pid);
                      if (!pr) return '';
                      const badge = idx < 26 ? String.fromCharCode(65 + idx) : String(idx + 1);
                      const st = regStyles[pid] || {};
                      return `<div class="rounded-lg bg-zinc-950/90 border border-zinc-800 text-[11px]">
                        <div class="flex items-center gap-1.5 px-2 py-1.5">
                          ${idx > 0 ? `<button data-origin="${pid}" title="Đặt làm điểm gốc A" class="map-set-origin-btn px-1.5 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500 hover:text-zinc-950 text-amber-300 text-[10px] font-bold shrink-0">★A</button>` : `<span class="px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold shrink-0">${badge}</span>`}
                          <span class="flex-1 min-w-0 truncate text-zinc-100 font-semibold">${L.escapeHtml(pr.name)}</span>
                          <button data-rphoto="${pid}" title="${st.photo ? 'Đổi ảnh ghim tròn' : 'Gắn ảnh / cờ tròn cho khu vực này'}" class="map-rphoto-btn w-7 h-7 rounded-full border flex items-center justify-center overflow-hidden shrink-0 transition ${st.photo ? 'border-emerald-400' : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-sky-400 hover:text-sky-300 hover:bg-sky-500/15'}">${st.photo ? `<img src="${st.photo}" class="w-full h-full object-cover" />` : L.ico('add_a_photo', 'ic-sm')}</button>
                          <input data-rcol="${pid}" type="color" value="${st.color || sel.accentColor || '#f59e0b'}" title="Màu riêng" class="map-rcol-inp w-6 h-6 rounded bg-transparent cursor-pointer shrink-0" />
                          <button data-rhatch="${pid}" title="Bật/tắt gạch chéo vùng tranh chấp" class="map-rhatch-btn px-1.5 py-1 rounded border text-[10px] font-bold shrink-0 ${st.hatch ? 'bg-sky-500 text-zinc-950 border-sky-400' : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-zinc-500'}">///</button>
                          <input data-rval="${pid}" type="number" step="any" value="${st.value ?? ''}" placeholder="Số..." title="Số liệu vùng (dùng cho Bản đồ nhiệt / Cột / Bong bóng)" class="map-rval-inp w-14 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white shrink-0" />
                          <button data-mreg="${pid}" title="Bỏ chọn" class="map-reg-btn w-6 h-6 rounded flex items-center justify-center text-red-400 hover:bg-red-500/20 hover:text-red-300 font-bold shrink-0">✕</button>
                        </div>
                        ${st.photo ? `<div class="flex items-center justify-between px-2.5 py-1 border-t border-zinc-800/80 text-[10px] text-emerald-300"><span>✓ Đã gắn ảnh ghim tròn</span><button data-rphotodel="${pid}" class="map-rphoto-del text-red-300 hover:underline font-semibold">Gỡ ảnh</button></div>` : ''}
                      </div>`;
                    }).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <!-- 2. HIỆU ỨNG CAMERA: TOÀN CẢNH -> ZOOM VÀO KHU VỰC ĐÃ CHỌN -->
        <div class="p-2 rounded-lg bg-zinc-900/80 border border-emerald-500/35 space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold text-emerald-300">Hiệu ứng Camera & Phóng to</span>
            ${zoomMode === 'cinematic' ? `
              <div class="flex items-center gap-1">
                <button id="btnMapPrevToggle" class="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[9px] font-bold text-zinc-200">${sel._previewOverview ? 'Xem đích Zoom' : 'Xem Toàn cảnh'}</button>
                <button id="btnMapTestZoom" class="px-1.5 py-0.5 rounded bg-emerald-500 text-zinc-950 text-[9px] font-extrabold">▶ Chạy thử</button>
              </div>
            ` : ''}
          </div>
          <div class="grid grid-cols-3 gap-1">
            <button data-zmode="none" class="map-zmode-btn py-1 rounded text-[10px] font-bold border ${zoomMode === 'none' ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Toàn cảnh</button>
            <button data-zmode="cinematic" class="map-zmode-btn py-1 rounded text-[10px] font-bold border ${zoomMode === 'cinematic' ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Toàn cảnh → Zoom</button>
            <button data-zmode="focus" class="map-zmode-btn py-1 rounded text-[10px] font-bold border ${zoomMode === 'focus' ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Zoom sẵn</button>
          </div>

          ${zoomMode === 'cinematic' ? `
            <div class="grid grid-cols-2 gap-1.5 text-[10px]">
              <label class="block">
                <span class="text-zinc-400">Giữ toàn cảnh: <b id="lblMapZDelay" class="text-white">${Number(sel.zoomDelay ?? 0.7).toFixed(1)}s</b></span>
                <input id="rngMapZDelay" type="range" min="0" max="4" step="0.1" value="${Number(sel.zoomDelay ?? 0.7)}" class="w-full accent-emerald-500" />
              </label>
              <label class="block">
                <span class="text-zinc-400">Thời gian zoom: <b id="lblMapZDur" class="text-white">${Number(sel.zoomDuration ?? 1.1).toFixed(1)}s</b></span>
                <input id="rngMapZDur" type="range" min="0.3" max="3.5" step="0.1" value="${Number(sel.zoomDuration ?? 1.1)}" class="w-full accent-emerald-500" />
              </label>
            </div>
          ` : ''}

          ${zoomMode !== 'none' ? `
            <div class="flex items-center justify-between gap-1 text-[10px]">
              <span class="text-zinc-400">Độ cận cảnh:</span>
              <div class="flex gap-1">
                <button data-zfill="0.45" class="map-zfill-btn px-2 py-0.5 rounded border ${Math.abs(fillVal - 0.45) < 0.05 ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold' : 'bg-zinc-950 border-zinc-700 text-zinc-300'}">Rộng</button>
                <button data-zfill="0.62" class="map-zfill-btn px-2 py-0.5 rounded border ${Math.abs(fillVal - 0.62) < 0.05 ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold' : 'bg-zinc-950 border-zinc-700 text-zinc-300'}">Vừa</button>
                <button data-zfill="0.78" class="map-zfill-btn px-2 py-0.5 rounded border ${Math.abs(fillVal - 0.78) < 0.05 ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold' : 'bg-zinc-950 border-zinc-700 text-zinc-300'}">Cận</button>
              </div>
            </div>
          ` : ''}

          <div class="flex items-center justify-between gap-1 text-[10px] pt-0.5">
            <span class="text-zinc-400">Zoom tay (<b id="lblMapZoomVal" class="text-white">${Number(sel.zoom || 1).toFixed(1)}x</b>):</span>
            <div class="flex gap-1">
              ${[1, 1.5, 2.5, 4].map((zv) => `<button data-zquick="${zv}" class="map-zquick-btn px-1.5 py-0.5 rounded border ${Math.abs(Number(sel.zoom || 1) - zv) < 0.08 ? 'bg-sky-500 text-zinc-950 border-sky-400 font-bold' : 'bg-zinc-950 border-zinc-700 text-zinc-300'}">${zv}x</button>`).join('')}
              ${(Number(sel.panX || 0) !== 0 || Number(sel.panY || 0) !== 0) ? `<button id="btnMapResetCam" class="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">Về tâm</button>` : ''}
            </div>
          </div>
          <input id="rngMapZoom" type="range" min="1" max="6" step="0.1" value="${Number(sel.zoom || 1)}" class="w-full accent-amber-500" />
        </div>

        <!-- 2B. TÁCH VÙNG & CHI TIẾT KHU VỰC -->
        <div class="p-2 rounded-lg bg-zinc-900/80 border border-amber-500/35 space-y-1.5">
          <div class="text-[10px] font-bold text-amber-300">Tách vùng & Chi tiết khu vực</div>
          <div class="grid grid-cols-3 gap-1">
            <button data-isomode="normal" class="map-iso-btn py-1 rounded text-[10px] font-bold border ${isoMode === 'normal' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Bình thường</button>
            <button data-isomode="popout" class="map-iso-btn py-1 rounded text-[10px] font-bold border ${isoMode === 'popout' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Tách nổi</button>
            <button data-isomode="solo" class="map-iso-btn py-1 rounded text-[10px] font-bold border ${isoMode === 'solo' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Chỉ hiện vùng</button>
          </div>
          ${isoMode !== 'normal' ? `
            <textarea id="txtMapDetail" rows="3" placeholder="Nhập thông tin chi tiết (tùy chọn, mỗi dòng 1 ý)&#10;Vd:&#10;Diện tích: 3.359 km²&#10;Dân số: 8,5 triệu người&#10;Thủ đô nước CHXHCN Việt Nam"
              class="w-full px-2 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-white placeholder:text-zinc-500 leading-snug resize-y">${L.escapeHtml(sel.detailText || '')}</textarea>
          ` : ''}
        </div>

        <!-- 2C. MŨI TÊN NHẢY / TỎA TIẾN CÔNG / HỘI TỤ / HÀNH TRÌNH -->
        <div class="p-2 rounded-lg bg-zinc-900/80 border border-rose-500/35 space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold text-rose-300">Mũi tên Tiến công & Hành trình</span>
            ${flowMode !== 'off' ? `<button id="btnMapTestFlow" class="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-extrabold">▶ Chạy thử</button>` : ''}
          </div>
          <div class="grid grid-cols-4 gap-1">
            <button data-fmode="off" class="map-fmode-btn py-1 rounded text-[10px] font-bold border ${flowMode === 'off' ? 'bg-rose-500 text-white border-rose-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Tắt</button>
            <button data-fmode="hub_out" title="A tỏa mũi tên ra B, C, D, E (chọn 2 điểm = nhảy A→B)" class="map-fmode-btn py-1 rounded text-[10px] font-bold border ${flowMode === 'hub_out' ? 'bg-rose-500 text-white border-rose-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">A → B,C…</button>
            <button data-fmode="hub_in" title="Các điểm B, C, D hội tụ về A" class="map-fmode-btn py-1 rounded text-[10px] font-bold border ${flowMode === 'hub_in' ? 'bg-rose-500 text-white border-rose-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">B,C… → A</button>
            <button data-fmode="chain" title="Hành trình nối tiếp A → B → C → D" class="map-fmode-btn py-1 rounded text-[10px] font-bold border ${flowMode === 'chain' ? 'bg-rose-500 text-white border-rose-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">A→B→C</button>
          </div>
          ${flowMode !== 'off' ? `
            <div class="flex items-center justify-between gap-1.5 text-[10px]">
              <div class="flex gap-1">
                <button data-fstyle="arc" class="map-fstyle-btn px-2 py-0.5 rounded border ${flowStyle === 'arc' ? 'bg-sky-500 text-zinc-950 border-sky-400 font-bold' : 'bg-zinc-950 border-zinc-700 text-zinc-300'}">Vòng cung nhảy</button>
                <button data-fstyle="attack" class="map-fstyle-btn px-2 py-0.5 rounded border ${flowStyle === 'attack' ? 'bg-sky-500 text-zinc-950 border-sky-400 font-bold' : 'bg-zinc-950 border-zinc-700 text-zinc-300'}">Mũi tiến công</button>
              </div>
              <input id="inpMapFlowCol" type="color" value="${sel.flowColor || '#ef4444'}" title="Màu mũi tên" class="w-7 h-5 rounded bg-transparent cursor-pointer" />
            </div>
            <div class="grid grid-cols-2 gap-1.5 text-[10px]">
              <label class="block">
                <span class="text-zinc-400">Trễ bắt đầu: <b id="lblMapFDelay" class="text-white">${Number(sel.flowDelay ?? 0.5).toFixed(1)}s</b></span>
                <input id="rngMapFDelay" type="range" min="0" max="5" step="0.1" value="${Number(sel.flowDelay ?? 0.5)}" class="w-full accent-rose-500" />
              </label>
              <label class="block">
                <span class="text-zinc-400">Thời lượng: <b id="lblMapFDur" class="text-white">${Number(sel.flowDuration ?? 1.8).toFixed(1)}s</b></span>
                <input id="rngMapFDur" type="range" min="0.4" max="6" step="0.1" value="${Number(sel.flowDuration ?? 1.8)}" class="w-full accent-rose-500" />
              </label>
            </div>
            <div class="flex items-center justify-between gap-1 text-[10px]">
              <span class="text-zinc-400">Biểu tượng:</span>
              <select id="selMapFlowIcon" class="flex-1 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[10px] text-white">
                <option value="none" ${flowIcon === 'none' ? 'selected' : ''}>Mũi tên chuẩn</option>
                <option value="plane" ${flowIcon === 'plane' ? 'selected' : ''}>✈ Máy bay</option>
                <option value="ship" ${flowIcon === 'ship' ? 'selected' : ''}>🚢 Tàu thủy</option>
                <option value="truck" ${flowIcon === 'truck' ? 'selected' : ''}>🚚 Xe vận tải / cơ giới</option>
                <option value="missile" ${flowIcon === 'missile' ? 'selected' : ''}>🚀 Tên lửa / Mũi nhọn</option>
              </select>
            </div>
            <div class="pt-1 border-t border-zinc-800/80 space-y-1">
              <div class="flex items-center justify-between text-[10px]">
                <label class="flex items-center gap-1 cursor-pointer font-bold text-amber-300"><input id="chkMapCamFollow" type="checkbox" ${sel.cameraFollow ? 'checked' : ''} class="accent-amber-400" /> Camera bám đầu mũi tên</label>
                ${sel.cameraFollow ? `<span class="text-zinc-400">Zoom: <b id="lblMapCFZoom" class="text-white">${Number(sel.followZoom || 2.8).toFixed(1)}x</b></span>` : ''}
              </div>
              ${sel.cameraFollow ? `<input id="rngMapCFZoom" type="range" min="1.5" max="6" step="0.1" value="${Number(sel.followZoom || 2.8)}" class="w-full accent-amber-400" />` : ''}
            </div>
            <div class="text-[9px] text-zinc-400">Mẹo: Chọn 2 điểm để nhảy <b>A→B</b>; chọn thêm C, D, E để tỏa nhiều mũi hoặc đi chuỗi. Bấm <b>★A</b> để đổi điểm gốc.</div>
          ` : ''}
        </div>

        ${isVnPreset ? `
        <!-- 2C-2. THANH GẠT SO SÁNH VIỆT NAM 63 TỈNH CŨ ↔ 34 TỈNH MỚI -->
        <div class="p-2 rounded-lg bg-zinc-900/80 border border-sky-500/35 space-y-1.5">
          <div class="flex items-center justify-between text-[10px]">
            <label class="flex items-center gap-1 cursor-pointer font-bold text-sky-300"><input id="chkMapWipe" type="checkbox" ${sel.compareWipe ? 'checked' : ''} class="accent-sky-400" /> Thanh gạt 63 tỉnh cũ ↔ 34 tỉnh mới</label>
            ${sel.compareWipe ? `<button id="btnMapTestWipe" class="px-1.5 py-0.5 rounded bg-sky-500 text-zinc-950 text-[9px] font-extrabold">▶ Quét thử</button>` : ''}
          </div>
          ${sel.compareWipe ? `
            <div class="flex items-center justify-between gap-2 text-[10px]">
              <label class="flex items-center gap-1 cursor-pointer text-zinc-300"><input id="chkMapWipeAnim" type="checkbox" ${sel.wipeAnim !== false ? 'checked' : ''} class="accent-sky-400" /> Tự chạy khi phát</label>
              <span class="text-zinc-400">Vị trí: <b id="lblMapWipePos" class="text-white">${Math.round(Number(sel.wipePos ?? 50))}%</b></span>
            </div>
            <input id="rngMapWipePos" type="range" min="8" max="92" step="1" value="${Math.round(Number(sel.wipePos ?? 50))}" class="w-full accent-sky-400" />
          ` : ''}
        </div>
        ` : ''}

        <!-- 2D. DỮ LIỆU & KINH TẾ + ĐỊA CHÍNH TRỊ & QUÂN SỰ -->
        <div class="p-2 rounded-lg bg-zinc-900/80 border border-violet-500/35 space-y-2">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold text-violet-300">Biểu đồ số liệu trên bản đồ</span>
              <input id="inpMapDataUnit" type="text" value="${L.escapeHtml(sel.dataUnit || '')}" placeholder="Đơn vị (vd: triệu, %)"
                class="w-28 px-1.5 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[10px] text-white" />
            </div>
            <div class="grid grid-cols-4 gap-1">
              <button data-dviz="none" class="map-dviz-btn py-1 rounded text-[10px] font-bold border ${dataViz === 'none' ? 'bg-violet-500 text-white border-violet-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Tắt</button>
              <button data-dviz="choropleth" class="map-dviz-btn py-1 rounded text-[10px] font-bold border ${dataViz === 'choropleth' ? 'bg-violet-500 text-white border-violet-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Nhiệt</button>
              <button data-dviz="bars" class="map-dviz-btn py-1 rounded text-[10px] font-bold border ${dataViz === 'bars' ? 'bg-violet-500 text-white border-violet-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Cột 2.5D</button>
              <button data-dviz="bubbles" class="map-dviz-btn py-1 rounded text-[10px] font-bold border ${dataViz === 'bubbles' ? 'bg-violet-500 text-white border-violet-400' : 'bg-zinc-950 text-zinc-300 border-zinc-700'}">Bong bóng</button>
            </div>
          </div>

          <div class="flex items-center justify-between text-[10px] text-zinc-300 pt-0.5">
            <label class="flex items-center gap-1 cursor-pointer font-semibold text-amber-300"><input id="chkMapMultiCol" type="checkbox" ${sel.multiColor !== false ? 'checked' : ''} class="accent-amber-400" /> Tự phối màu đa sắc</label>
            <button id="btnMapAutoColor" class="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[9px] font-bold text-amber-200">🎨 Phối lại màu</button>
          </div>

          <div class="pt-1.5 border-t border-zinc-800 space-y-1.5">
            <div class="flex items-center justify-between text-[10px] text-zinc-200">
              <label class="flex items-center gap-1 cursor-pointer font-semibold text-cyan-300"><input id="chkMapBorderTrace" type="checkbox" ${sel.borderTrace ? 'checked' : ''} class="accent-cyan-400" /> Biên giới phát sáng</label>
              <label class="flex items-center gap-1 cursor-pointer font-semibold text-emerald-300"><input id="chkMapRadar" type="checkbox" ${sel.radarEnabled ? 'checked' : ''} class="accent-emerald-400" /> Quét Radar (tại A)</label>
            </div>
            ${sel.radarEnabled ? `
              <div class="grid grid-cols-3 gap-1.5 items-center text-[10px]">
                <label class="col-span-2 block">
                  <span class="text-zinc-400">Bán kính: <b id="lblMapRadR" class="text-white">${Math.round(Number(sel.radarRadius || 85))}px</b></span>
                  <input id="rngMapRadR" type="range" min="25" max="240" step="5" value="${Math.round(Number(sel.radarRadius || 85))}" class="w-full accent-emerald-400" />
                </label>
                <input id="inpMapRadCol" type="color" value="${sel.radarColor || '#22c55e'}" title="Màu Radar" class="w-full h-6 rounded bg-transparent cursor-pointer" />
              </div>
              <input id="inpMapRadLbl" type="text" value="${L.escapeHtml(sel.radarLabel || '')}" placeholder="Nhãn bán kính (vd: Bán kính 500 km)"
                class="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[10px] text-white" />
            ` : ''}
          </div>
        </div>

        <!-- 3. CHỮ CHÚ THÍCH, GHIM ẢNH & THẨM MỸ BẢN ĐỒ -->
        <input id="inpMapPinFile" type="file" accept="image/*" class="hidden" />
        <div class="p-2 rounded-lg bg-zinc-900/70 border border-zinc-800 space-y-1.5">
          <div class="grid grid-cols-2 gap-1 text-[10px] text-zinc-300">
            <label class="flex items-center gap-1 cursor-pointer"><input id="chkMapLbl" type="checkbox" ${sel.showLabels !== false ? 'checked' : ''} /> Hiện chữ chú thích</label>
            <label class="flex items-center gap-1 cursor-pointer"><input id="chkMapGrid" type="checkbox" ${sel.showGrid !== false ? 'checked' : ''} /> Lưới kinh/vĩ tuyến</label>
            <label class="flex items-center gap-1 cursor-pointer text-sky-300 font-semibold"><input id="chkMapTacticalGrid" type="checkbox" ${sel.tacticalGrid ? 'checked' : ''} class="accent-sky-400" /> Lưới chiến thuật (+)</label>
            <label class="flex items-center gap-1 cursor-pointer text-amber-200 font-semibold"><input id="chkMapPaperGrain" type="checkbox" ${sel.paperGrain ? 'checked' : ''} class="accent-amber-400" /> Vân giấy báo VOX</label>
          </div>
          ${Object.values(regStyles).some((s) => s && s.photo) ? `
            <label class="block text-[10px]">
              <span class="text-zinc-400">Cỡ ảnh ghim tròn: <b id="lblMapPinSizeVal" class="text-white">${Math.round(Number(sel.pinSize || 34))}px</b></span>
              <input id="rngMapPinSize" type="range" min="20" max="64" step="2" value="${Math.round(Number(sel.pinSize || 34))}" class="w-full accent-emerald-400" />
            </label>
          ` : ''}
          <div class="grid grid-cols-3 gap-1.5 text-[10px]">
            <label class="block">
              <span class="text-zinc-400">Cỡ chữ: <b id="lblMapFontVal" class="text-white">${Math.round(Number(sel.labelSize || 12))}px</b></span>
              <input id="rngMapLabelSize" type="range" min="7" max="36" step="1" value="${Math.round(Number(sel.labelSize || 12))}" class="w-full accent-sky-500" />
            </label>
            <label class="block">
              <span class="text-zinc-400">Vị trí chữ:</span>
              <select id="selMapLabelPos" class="w-full mt-0.5 px-1 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[10px] text-white">
                <option value="callout" ${(sel.labelPos || 'callout') === 'callout' ? 'selected' : ''}>Chỉ ra 2 bên</option>
                <option value="above" ${sel.labelPos === 'above' ? 'selected' : ''}>Phía trên</option>
                <option value="center" ${sel.labelPos === 'center' ? 'selected' : ''}>Giữa (viền)</option>
              </select>
            </label>
            <label class="block">
              <span class="text-zinc-400">Hiệu ứng chữ:</span>
              <select id="selMapLabelAnim" class="w-full mt-0.5 px-1 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-[10px] text-white">
                <option value="stagger" ${(sel.labelAnim || 'stagger') === 'stagger' ? 'selected' : ''}>Hiện lần lượt</option>
                <option value="all" ${sel.labelAnim === 'all' ? 'selected' : ''}>Cùng lúc</option>
              </select>
            </label>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valMapW">${sel.w || 780}px</b></div>
            <input id="rngMapW" type="range" min="240" max="${L.state.width - 20}" step="10" value="${sel.w || 780}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valMapH">${sel.h || 440}px</b></div>
            <input id="rngMapH" type="range" min="160" max="${L.state.height - 40}" step="10" value="${sel.h || 440}" class="w-full" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valMapStart">${(sel.startTime ?? 0).toFixed(1)}s</b></div>
            <input id="rngMapStart" type="range" min="0" max="${dur}" step="0.1" value="${sel.startTime ?? 0}" class="w-full" />
          </div>
          <div>
            <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valMapExit">${(sel.exitTime ?? dur).toFixed(1)}s</b></div>
            <input id="rngMapExit" type="range" min="0" max="${dur}" step="0.1" value="${sel.exitTime ?? dur}" class="w-full" />
          </div>
        </div>
        <select id="selMapExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
          ${exitOptsFn(sel.exitEffect || 'none')}
        </select>
      </div>
    `;
  };

  L.bindVectorMapInspectorEvents = (sc, body, blockIfLocked) => {
    const sel = L.state.selectedType === 'vectormap'
      ? (sc.vectorMaps || []).find((m) => m.id === L.state.selectedId) || null
      : null;
    if (!sel) return;
    ensureMapCanvasInteraction();

    const toggleRegionId = (rid) => {
      sel.highlights = Array.isArray(sel.highlights) ? sel.highlights : [];
      const idx = sel.highlights.indexOf(rid);
      if (idx >= 0) sel.highlights.splice(idx, 1);
      else sel.highlights.push(rid);
      L.commitHistory(); L.renderInspector(); L.requestRender();
    };

    document.getElementById('btnDupMap').onclick = () => {
      const copy = JSON.parse(JSON.stringify(sel));
      copy.id = L.uid('vmp'); copy.locked = false; copy.x += 24; copy.y += 24;
      sc.vectorMaps.push(copy); L.commitHistory(); L.selectElement('vectormap', copy.id, 'red');
    };
    document.getElementById('btnDelMap').onclick = () => {
      if (blockIfLocked(sel)) return;
      L._mapPickMode = null;
      sc.vectorMaps = sc.vectorMaps.filter((m) => m.id !== sel.id);
      L.state.selectedType = 'scene'; L.state.selectedId = null;
      L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
    };
    document.getElementById('inpMapTitle').oninput = (e) => {
      sel.title = e.target.value;
      L.updateElementRowLabel(sel.id, sel.title || 'Bản đồ Vector');
      L.requestRender();
    };
    document.getElementById('inpMapTitle').onchange = () => L.commitHistory();
    document.getElementById('selMapPreset').onchange = (e) => {
      sel.preset = e.target.value;
      sel.zoom = 1; sel.panX = 0; sel.panY = 0;
      const nextCfg = L.getVectorMapConfig ? L.getVectorMapConfig(sel.preset) : null;
      sel.highlights = (nextCfg && Array.isArray(nextCfg.defaultHighlights))
        ? [...nextCfg.defaultHighlights]
        : [];
      L.commitHistory(); L.renderInspector(); L.requestRender();
    };
    document.getElementById('selMapTheme').onchange = (e) => { sel.theme = e.target.value; L.commitHistory(); L.requestRender(); };
    document.getElementById('inpMapCol').oninput = (e) => { sel.accentColor = e.target.value; L.requestRender(); };
    document.getElementById('inpMapCol').onchange = () => L.commitHistory();

    const bindChipClicks = (rootEl) => {
      rootEl.querySelectorAll('.map-reg-btn').forEach((b) => {
        b.onclick = () => toggleRegionId(b.dataset.mreg);
      });
    };
    bindChipClicks(body);

    const btnPick = document.getElementById('btnMapPickMode');
    if (btnPick) {
      btnPick.onclick = () => {
        L._mapPickMode = (L._mapPickMode === sel.id) ? null : sel.id;
        L.renderInspector(); L.requestRender();
      };
    }

    const btnClrHl = document.getElementById('btnMapClearHl');
    if (btnClrHl) {
      btnClrHl.onclick = () => { sel.highlights = []; L.commitHistory(); L.renderInspector(); L.requestRender(); };
    }

    // Tìm nhanh tỉnh / quốc gia không dấu
    const inpSearch = document.getElementById('inpMapSearch');
    const chipsBox = document.getElementById('mapSearchChips');
    if (inpSearch && chipsBox) {
      const curCfg = L.getVectorMapConfig ? L.getVectorMapConfig(sel.preset) : null;
      const svgItems = (curCfg && Array.isArray(curCfg.list)) ? curCfg.list : [];
      inpSearch.oninput = (e) => {
        const q = stripVi(e.target.value);
        const hlSet = new Set(Array.isArray(sel.highlights) ? sel.highlights : []);
        const matched = q
          ? svgItems.filter((p) => stripVi(p.name).includes(q) || p.id.includes(q)).slice(0, 24)
          : svgItems.slice(0, 14);
        chipsBox.innerHTML = matched.length
          ? matched.map((p) => {
              const on = hlSet.has(p.id);
              return `<button data-mreg="${p.id}" class="map-reg-btn px-1.5 py-0.5 rounded border text-[10px] font-semibold transition ${on ? 'bg-sky-500 text-zinc-950 border-sky-400' : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-sky-500/60'}">${L.escapeHtml(p.name)}</button>`;
            }).join('')
          : `<span class="text-[10px] text-zinc-500 italic">Không tìm thấy kết quả</span>`;
        bindChipClicks(chipsBox);
      };
    }

    // Chế độ Tách vùng (Bình thường / Tách nổi / Chỉ hiện vùng) & Ghi chú chi tiết
    body.querySelectorAll('.map-iso-btn').forEach((b) => {
      b.onclick = () => {
        sel.isolateMode = b.dataset.isomode;
        if (sel.isolateMode !== 'normal' && (!sel.zoomMode || sel.zoomMode === 'none')) {
          sel.zoomMode = 'cinematic';
          sel.autoFocus = true;
        }
        sel._previewOverview = false;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });
    const txtDetail = document.getElementById('txtMapDetail');
    if (txtDetail) {
      txtDetail.oninput = (e) => { sel.detailText = e.target.value; L.requestRender(); };
      txtDetail.onchange = () => L.commitHistory();
    }

    // Đặt 1 tỉnh/thành phố làm điểm gốc A (đưa lên đầu mảng highlights)
    body.querySelectorAll('.map-set-origin-btn').forEach((b) => {
      b.onclick = () => {
        const oid = b.dataset.origin;
        sel.highlights = Array.isArray(sel.highlights) ? sel.highlights.filter((x) => x !== oid) : [];
        sel.highlights.unshift(oid);
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });

    // Chế độ Mũi tên Tiến công & Hành trình
    body.querySelectorAll('.map-fmode-btn').forEach((b) => {
      b.onclick = () => {
        sel.flowMode = b.dataset.fmode;
        if (sel.flowMode !== 'off') sel._testAnimStart = performance.now();
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });
    body.querySelectorAll('.map-fstyle-btn').forEach((b) => {
      b.onclick = () => {
        sel.flowStyle = b.dataset.fstyle;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });
    const inpFlowCol = document.getElementById('inpMapFlowCol');
    if (inpFlowCol) {
      inpFlowCol.oninput = (e) => { sel.flowColor = e.target.value; L.requestRender(); };
      inpFlowCol.onchange = () => L.commitHistory();
    }
    const btnTestFlow = document.getElementById('btnMapTestFlow');
    if (btnTestFlow) {
      btnTestFlow.onclick = () => {
        sel._previewOverview = false;
        sel._testAnimStart = performance.now();
        L.requestRender();
      };
    }
    const bindFlowRange = (id, lblId, key) => {
      const el = document.getElementById(id);
      const lb = document.getElementById(lblId);
      if (!el) return;
      el.oninput = (e) => {
        sel[key] = parseFloat(e.target.value);
        if (lb) lb.textContent = `${sel[key].toFixed(1)}s`;
        L.requestRender();
      };
      el.onchange = () => L.commitHistory();
    };
    bindFlowRange('rngMapFDelay', 'lblMapFDelay', 'flowDelay');
    bindFlowRange('rngMapFDur', 'lblMapFDur', 'flowDuration');

    const selFlowIcon = document.getElementById('selMapFlowIcon');
    if (selFlowIcon) selFlowIcon.onchange = (e) => { sel.flowIcon = e.target.value; L.commitHistory(); L.requestRender(); };

    const chkCamFollow = document.getElementById('chkMapCamFollow');
    if (chkCamFollow) {
      chkCamFollow.onchange = (e) => {
        sel.cameraFollow = e.target.checked;
        if (sel.cameraFollow) sel._testAnimStart = performance.now();
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    }
    const rngCFZoom = document.getElementById('rngMapCFZoom');
    if (rngCFZoom) {
      rngCFZoom.oninput = (e) => {
        sel.followZoom = parseFloat(e.target.value);
        const lb = document.getElementById('lblMapCFZoom');
        if (lb) lb.textContent = `${sel.followZoom.toFixed(1)}x`;
        L.requestRender();
      };
      rngCFZoom.onchange = () => L.commitHistory();
    }

    const chkWipe = document.getElementById('chkMapWipe');
    if (chkWipe) {
      chkWipe.onchange = (e) => {
        sel.compareWipe = e.target.checked;
        if (sel.compareWipe) sel._testAnimStart = performance.now();
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    }
    const btnTestWipe = document.getElementById('btnMapTestWipe');
    if (btnTestWipe) btnTestWipe.onclick = () => { sel._testAnimStart = performance.now(); L.requestRender(); };
    const chkWipeAnim = document.getElementById('chkMapWipeAnim');
    if (chkWipeAnim) chkWipeAnim.onchange = (e) => { sel.wipeAnim = e.target.checked; L.commitHistory(); L.requestRender(); };
    const rngWipePos = document.getElementById('rngMapWipePos');
    if (rngWipePos) {
      rngWipePos.oninput = (e) => {
        sel.wipePos = parseInt(e.target.value, 10);
        sel._testAnimStart = 0;
        const lb = document.getElementById('lblMapWipePos');
        if (lb) lb.textContent = `${sel.wipePos}%`;
        L.requestRender();
      };
      rngWipePos.onchange = () => L.commitHistory();
    }

    // Màu riêng, Gạch chéo & Số liệu cho từng vùng
    const ensureRegStyle = (pid) => {
      sel.regionStyles = sel.regionStyles || {};
      sel.regionStyles[pid] = sel.regionStyles[pid] || {};
      return sel.regionStyles[pid];
    };
    body.querySelectorAll('.map-rcol-inp').forEach((el) => {
      el.oninput = (e) => { ensureRegStyle(el.dataset.rcol).color = e.target.value; L.requestRender(); };
      el.onchange = () => L.commitHistory();
    });
    body.querySelectorAll('.map-rhatch-btn').forEach((el) => {
      el.onclick = () => {
        const st = ensureRegStyle(el.dataset.rhatch);
        st.hatch = !st.hatch;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });
    body.querySelectorAll('.map-rval-inp').forEach((el) => {
      el.oninput = (e) => {
        const st = ensureRegStyle(el.dataset.rval);
        const v = e.target.value.trim();
        st.value = v === '' ? undefined : parseFloat(v);
        L.requestRender();
      };
      el.onchange = () => L.commitHistory();
    });

    // Biểu đồ số liệu trên bản đồ (Nhiệt / Cột 2.5D / Bong bóng)
    body.querySelectorAll('.map-dviz-btn').forEach((b) => {
      b.onclick = () => {
        sel.dataViz = b.dataset.dviz;
        if (sel.dataViz !== 'none') sel._testAnimStart = performance.now();
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });
    const inpDataUnit = document.getElementById('inpMapDataUnit');
    if (inpDataUnit) {
      inpDataUnit.oninput = (e) => { sel.dataUnit = e.target.value; L.requestRender(); };
      inpDataUnit.onchange = () => L.commitHistory();
    }

    // Tự phối màu đa sắc & nút phối lại màu
    const chkMultiCol = document.getElementById('chkMapMultiCol');
    if (chkMultiCol) chkMultiCol.onchange = (e) => { sel.multiColor = e.target.checked; L.commitHistory(); L.requestRender(); };
    const btnAutoCol = document.getElementById('btnMapAutoColor');
    if (btnAutoCol) {
      btnAutoCol.onclick = () => {
        sel.multiColor = true;
        sel.regionStyles = sel.regionStyles || {};
        const shift = Math.floor(Math.random() * AUTO_PALETTE.length);
        (sel.highlights || []).forEach((pid, idx) => {
          sel.regionStyles[pid] = sel.regionStyles[pid] || {};
          sel.regionStyles[pid].color = AUTO_PALETTE[(idx + shift) % AUTO_PALETTE.length];
        });
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    }

    // Biên giới phát sáng & Quét Radar
    const chkBorder = document.getElementById('chkMapBorderTrace');
    if (chkBorder) chkBorder.onchange = (e) => {
      sel.borderTrace = e.target.checked;
      if (sel.borderTrace) sel._testAnimStart = performance.now();
      L.commitHistory(); L.requestRender();
    };
    const chkRadar = document.getElementById('chkMapRadar');
    if (chkRadar) chkRadar.onchange = (e) => {
      sel.radarEnabled = e.target.checked;
      if (sel.radarEnabled) sel._testAnimStart = performance.now();
      L.commitHistory(); L.renderInspector(); L.requestRender();
    };
    const rngRadR = document.getElementById('rngMapRadR');
    if (rngRadR) {
      rngRadR.oninput = (e) => {
        sel.radarRadius = parseInt(e.target.value, 10);
        const lb = document.getElementById('lblMapRadR');
        if (lb) lb.textContent = `${sel.radarRadius}px`;
        L.requestRender();
      };
      rngRadR.onchange = () => L.commitHistory();
    }
    const inpRadCol = document.getElementById('inpMapRadCol');
    if (inpRadCol) {
      inpRadCol.oninput = (e) => { sel.radarColor = e.target.value; L.requestRender(); };
      inpRadCol.onchange = () => L.commitHistory();
    }
    const inpRadLbl = document.getElementById('inpMapRadLbl');
    if (inpRadLbl) {
      inpRadLbl.oninput = (e) => { sel.radarLabel = e.target.value; L.requestRender(); };
      inpRadLbl.onchange = () => L.commitHistory();
    }

    // Chế độ Camera Zoom
    body.querySelectorAll('.map-zmode-btn').forEach((b) => {
      b.onclick = () => {
        sel.zoomMode = b.dataset.zmode;
        sel.autoFocus = sel.zoomMode !== 'none';
        sel._previewOverview = false;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });
    body.querySelectorAll('.map-zfill-btn').forEach((b) => {
      b.onclick = () => {
        sel.zoomFill = parseFloat(b.dataset.zfill);
        sel._previewOverview = false;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });
    body.querySelectorAll('.map-zquick-btn').forEach((b) => {
      b.onclick = () => {
        sel.zoom = parseFloat(b.dataset.zquick);
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });

    const btnPrevToggle = document.getElementById('btnMapPrevToggle');
    if (btnPrevToggle) {
      btnPrevToggle.onclick = () => {
        sel._previewOverview = !sel._previewOverview;
        sel._testAnimStart = 0;
        L.renderInspector(); L.requestRender();
      };
    }
    const btnTestZoom = document.getElementById('btnMapTestZoom');
    if (btnTestZoom) {
      btnTestZoom.onclick = () => {
        sel._previewOverview = false;
        sel._testAnimStart = performance.now();
        L.requestRender();
      };
    }

    const bindMapRange = (id, lblId, key, fmt) => {
      const el = document.getElementById(id);
      const lb = document.getElementById(lblId);
      if (!el) return;
      el.oninput = (e) => {
        sel[key] = parseFloat(e.target.value);
        if (lb) lb.textContent = fmt(sel[key]);
        L.requestRender();
      };
      el.onchange = () => { L.commitHistory(); L.renderInspector(); };
    };
    bindMapRange('rngMapZDelay', 'lblMapZDelay', 'zoomDelay', (v) => `${v.toFixed(1)}s`);
    bindMapRange('rngMapZDur', 'lblMapZDur', 'zoomDuration', (v) => `${v.toFixed(1)}s`);
    bindMapRange('rngMapZoom', 'lblMapZoomVal', 'zoom', (v) => `${v.toFixed(1)}x`);
    bindMapRange('rngMapLabelSize', 'lblMapFontVal', 'labelSize', (v) => `${Math.round(v)}px`);

    const btnResetCam = document.getElementById('btnMapResetCam');
    if (btnResetCam) {
      btnResetCam.onclick = () => {
        sel.zoom = 1; sel.panX = 0; sel.panY = 0;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    }

    const selLblPos = document.getElementById('selMapLabelPos');
    if (selLblPos) selLblPos.onchange = (e) => { sel.labelPos = e.target.value; L.commitHistory(); L.requestRender(); };
    const selLblAnim = document.getElementById('selMapLabelAnim');
    if (selLblAnim) selLblAnim.onchange = (e) => { sel.labelAnim = e.target.value; L.commitHistory(); L.requestRender(); };
    // Gắn ảnh / cờ tròn cho từng vùng (tự cắt vuông 180x180 gọn nhẹ)
    const inpPinFile = document.getElementById('inpMapPinFile');
    let pendingPhotoPid = null;
    if (inpPinFile) {
      body.querySelectorAll('.map-rphoto-btn').forEach((btn) => {
        btn.onclick = () => {
          pendingPhotoPid = btn.dataset.rphoto;
          inpPinFile.value = '';
          inpPinFile.click();
        };
      });
      inpPinFile.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !pendingPhotoPid) return;
        const pid = pendingPhotoPid;
        const reader = new FileReader();
        reader.onload = () => {
          const tmp = new Image();
          tmp.onload = () => {
            const sz = 180;
            const c = document.createElement('canvas');
            c.width = sz; c.height = sz;
            const ctx = c.getContext('2d');
            const side = Math.min(tmp.width, tmp.height);
            ctx.drawImage(tmp, (tmp.width - side) / 2, (tmp.height - side) / 2, side, side, 0, 0, sz, sz);
            ensureRegStyle(pid).photo = c.toDataURL('image/jpeg', 0.85);
            L.commitHistory(); L.renderInspector(); L.requestRender();
            L.showToast('Đã gắn ảnh ghim tròn lên bản đồ');
          };
          tmp.src = reader.result;
        };
        reader.readAsDataURL(file);
      };
    }
    body.querySelectorAll('.map-rphoto-del').forEach((btn) => {
      btn.onclick = () => {
        const st = ensureRegStyle(btn.dataset.rphotodel);
        delete st.photo;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
    });

    const rngPinSz = document.getElementById('rngMapPinSize');
    if (rngPinSz) {
      rngPinSz.oninput = (e) => {
        sel.pinSize = parseInt(e.target.value, 10);
        const lb = document.getElementById('lblMapPinSizeVal');
        if (lb) lb.textContent = `${sel.pinSize}px`;
        L.requestRender();
      };
      rngPinSz.onchange = () => L.commitHistory();
    }

    const chkTactical = document.getElementById('chkMapTacticalGrid');
    if (chkTactical) chkTactical.onchange = (e) => { sel.tacticalGrid = e.target.checked; L.commitHistory(); L.requestRender(); };
    const chkGrain = document.getElementById('chkMapPaperGrain');
    if (chkGrain) chkGrain.onchange = (e) => { sel.paperGrain = e.target.checked; L.commitHistory(); L.requestRender(); };

    document.getElementById('chkMapLbl').onchange = (e) => { sel.showLabels = e.target.checked; L.commitHistory(); L.requestRender(); };
    document.getElementById('chkMapGrid').onchange = (e) => { sel.showGrid = e.target.checked; L.commitHistory(); L.requestRender(); };
    document.getElementById('rngMapW').oninput = (e) => { sel.w = parseInt(e.target.value, 10); document.getElementById('valMapW').textContent = sel.w + 'px'; L.requestRender(); };
    document.getElementById('rngMapW').onchange = () => L.commitHistory();
    document.getElementById('rngMapH').oninput = (e) => { sel.h = parseInt(e.target.value, 10); document.getElementById('valMapH').textContent = sel.h + 'px'; L.requestRender(); };
    document.getElementById('rngMapH').onchange = () => L.commitHistory();
    document.getElementById('rngMapStart').oninput = (e) => { sel.startTime = parseFloat(e.target.value); document.getElementById('valMapStart').textContent = sel.startTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngMapStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('rngMapExit').oninput = (e) => { sel.exitTime = parseFloat(e.target.value); document.getElementById('valMapExit').textContent = sel.exitTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngMapExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('selMapExit').onchange = (e) => { sel.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
  };

  // =========================================================================
  // 5. THANH CĂN CHỈNH NHANH 1 CHẠM & CHIA ĐỀU KHOẢNG CÁCH (QUICK ALIGN BAR)
  // =========================================================================
  const ALIGN_ARR_MAP = {
    image: 'images', sticker: 'stickers', quote: 'quotes', highlighter: 'highlighters',
    counter: 'counters', chart: 'charts', linechart: 'lineCharts', timeline: 'timelines',
    piechart: 'pieCharts', spotlight: 'spotlights', motionfx: 'motionFx', social: 'socialCards',
    censor: 'censors', comparison: 'comparisons', lowerthird: 'lowerThirds', vectormap: 'vectorMaps',
    node: 'nodes', circle: 'circles', subtitle: 'subtitles'
  };

  L.alignSelectedObject = (action) => {
    const type = L.state.selectedType;
    const obj = L.getSelectedObject && L.getSelectedObject();
    if (!obj || obj.locked || type === 'scene' || type === 'callout' || type === 'route') return;

    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const pad = 48;
    const box = L.getElementBox ? L.getElementBox(type, obj) : null;
    const hw = box ? box.w / 2 : 60;
    const hh = box ? box.h / 2 : 40;

    if (action === 'left') obj.x = Math.round(pad + hw);
    else if (action === 'centerX') obj.x = Math.round(W / 2);
    else if (action === 'right') obj.x = Math.round(W - pad - hw);
    else if (action === 'top') obj.y = Math.round(pad + hh);
    else if (action === 'centerY') obj.y = Math.round(H / 2);
    else if (action === 'bottom') obj.y = Math.round(H - pad - hh);
    else if (action === 'centerAll') { obj.x = Math.round(W / 2); obj.y = Math.round(H / 2); }
    else if (action === 'distX' || action === 'distY') {
      const sc = L.getActiveScene();
      const key = ALIGN_ARR_MAP[type];
      const list = (key && sc[key] ? sc[key] : []).filter((it) => !it.hidden && !it.locked);
      if (list.length < 2) {
        L.showToast('Cần ít nhất 2 phần tử cùng loại để chia đều');
        return;
      }
      if (action === 'distX') {
        const sorted = [...list].sort((a, b) => (a.x || 0) - (b.x || 0));
        const step = (W - pad * 2) / sorted.length;
        sorted.forEach((it, idx) => { it.x = Math.round(pad + step * (idx + 0.5)); });
        L.showToast(`Đã chia đều ngang ${sorted.length} phần tử`);
      } else {
        const sorted = [...list].sort((a, b) => (a.y || 0) - (b.y || 0));
        const step = (H - pad * 2) / sorted.length;
        sorted.forEach((it, idx) => { it.y = Math.round(pad + step * (idx + 0.5)); });
        L.showToast(`Đã chia đều dọc ${sorted.length} phần tử`);
      }
    }

    L.commitHistory();
    L.requestRender();
  };

  function injectQuickAlignBar(body) {
    if (!body || !L.state) return;
    const type = L.state.selectedType;
    const obj = L.getSelectedObject && L.getSelectedObject();
    if (!obj || obj.locked || type === 'scene' || type === 'callout' || type === 'route') return;
    if (body.querySelector('#voxQuickAlignBar')) return;

    const bar = document.createElement('div');
    bar.id = 'voxQuickAlignBar';
    bar.className = 'mb-2.5 p-2 rounded-xl bg-zinc-950/90 border border-zinc-800 space-y-1.5';
    bar.innerHTML = `
      <div class="flex items-center justify-between text-[10px] text-zinc-400">
        <span class="font-bold text-zinc-300 flex items-center gap-1">${L.ico('straighten', 'ic-xs text-amber-400')} Căn Chỉnh Nhanh</span>
        <div class="flex items-center gap-1">
          <button data-aln="distX" title="Chia đều ngang các phần tử cùng loại" class="aln-btn px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[9px] font-bold text-sky-300">Đều ngang</button>
          <button data-aln="distY" title="Chia đều dọc các phần tử cùng loại" class="aln-btn px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[9px] font-bold text-sky-300">Đều dọc</button>
        </div>
      </div>
      <div class="grid grid-cols-7 gap-1">
        <button data-aln="left" title="Căn sát lề trái" class="aln-btn py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-300">${L.ico('align_horizontal_left', 'ic-sm')}</button>
        <button data-aln="centerX" title="Căn giữa ngang" class="aln-btn py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-300">${L.ico('align_horizontal_center', 'ic-sm')}</button>
        <button data-aln="right" title="Căn sát lề phải" class="aln-btn py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-300">${L.ico('align_horizontal_right', 'ic-sm')}</button>
        <button data-aln="centerAll" title="Đưa vào chính giữa khung hình" class="aln-btn py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 flex items-center justify-center text-amber-300">${L.ico('filter_center_focus', 'ic-sm')}</button>
        <button data-aln="top" title="Căn sát mép trên" class="aln-btn py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-300">${L.ico('align_vertical_top', 'ic-sm')}</button>
        <button data-aln="centerY" title="Căn giữa dọc" class="aln-btn py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-300">${L.ico('align_vertical_center', 'ic-sm')}</button>
        <button data-aln="bottom" title="Căn sát mép dưới" class="aln-btn py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-300">${L.ico('align_vertical_bottom', 'ic-sm')}</button>
      </div>
    `;
    body.insertBefore(bar, body.firstChild);
    bar.querySelectorAll('.aln-btn').forEach((b) => {
      b.onclick = () => L.alignSelectedObject(b.dataset.aln);
    });
  }

  function wrapInspectorForQuickAlign() {
    if (typeof L.renderInspector === 'function' && !L.renderInspector._alignWrapped) {
      const orig = L.renderInspector;
      L.renderInspector = (...args) => {
        const res = orig(...args);
        const body = document.getElementById('inspectorBody');
        if (body) injectQuickAlignBar(body);
        return res;
      };
      L.renderInspector._alignWrapped = true;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wrapInspectorForQuickAlign);
  } else {
    wrapInspectorForQuickAlign();
  }
})();
