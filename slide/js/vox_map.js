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
    dark_atlas: { bg: '#0b131e', grid: 'rgba(56,189,248,0.13)', land: '#1e293b', stroke: '#475569', text: '#e2e8f0' },
    vox_paper:  { bg: '#e8eff2', grid: 'rgba(15,23,42,0.08)',  land: '#cbd5e1', stroke: '#94a3b8', text: '#0f172a' },
    blueprint:  { bg: '#0c274d', grid: 'rgba(147,197,253,0.18)', land: '#1d4ed8', stroke: '#93c5fd', text: '#eff6ff' }
  };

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

      // Đổ bóng & nền đại dương
      g.save();
      g.shadowColor = 'rgba(0,0,0,0.42)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 8;
      g.fillStyle = theme.bg;
      L.drawRoundRectPath(g, x0, y0, mw, mh, 12);
      g.fill();
      g.restore();

      g.save();
      L.drawRoundRectPath(g, x0, y0, mw, mh, 12);
      g.clip();

      // Lưới kinh / vĩ tuyến
      if (mp.showGrid !== false) {
        g.strokeStyle = theme.grid;
        g.lineWidth = 1;
        const stepX = mw / 10;
        const stepY = mh / 6;
        for (let i = 1; i < 10; i++) {
          g.beginPath(); g.moveTo(x0 + i * stepX, y0); g.lineTo(x0 + i * stepX, y0 + mh); g.stroke();
        }
        for (let j = 1; j < 6; j++) {
          g.beginPath(); g.moveTo(x0, y0 + j * stepY); g.lineTo(x0 + mw, y0 + j * stepY); g.stroke();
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

      // Vẽ Bản đồ chuẩn SVG Path2D cho Thế giới (world.svg) & Việt Nam (63 / 34 tỉnh)
      const svgMapCfg =
        mp.preset === 'vietnam_new' ? { list: L.VN_MERGED_PROVINCES_SVG, bounds: L.VN_MAP_BOUNDS, cache: '_vnNewPathCache' }
        : mp.preset === 'vietnam' ? { list: L.VN_PROVINCES_SVG, bounds: L.VN_MAP_BOUNDS, cache: '_vnPathCache' }
        : (mp.preset === 'world' && Array.isArray(L.WORLD_COUNTRIES_SVG)) ? { list: L.WORLD_COUNTRIES_SVG, bounds: L.WORLD_MAP_BOUNDS, cache: '_worldPathCache' }
        : null;

      if (svgMapCfg && Array.isArray(svgMapCfg.list) && typeof Path2D !== 'undefined') {
        if (!L[svgMapCfg.cache]) {
          L[svgMapCfg.cache] = new Map();
          svgMapCfg.list.forEach((p) => L[svgMapCfg.cache].set(p.id, new Path2D(p.d)));
        }
        const pathCache = L[svgMapCfg.cache];
        const b = svgMapCfg.bounds || { minX: 0, maxX: 1000, minY: 0, maxY: 600 };
        const boxX = x0 + 14;
        const boxY = y0 + topPad;
        const boxW = mw - 28;
        const boxH = mh - topPad - 14;

        // Tỷ lệ và tâm toàn cảnh
        const baseSc = Math.min(boxW / Math.max(1, b.maxX - b.minX), boxH / Math.max(1, b.maxY - b.minY));
        const baseCx = (b.minX + b.maxX) / 2;
        const baseCy = (b.minY + b.maxY) / 2;

        // Chế độ camera: 'cinematic' (Toàn cảnh -> Zoom vào vùng), 'focus' (Zoom sẵn), 'none' (Toàn cảnh)
        const zoomMode = mp.zoomMode || (mp.autoFocus ? 'cinematic' : 'none');
        const fillRatio = L.clamp(Number(mp.zoomFill || 0.62), 0.35, 0.85);
        const hlItems = svgMapCfg.list.filter((p) => hlSet.has(p.id) || hlSet.has(p.region));

        let targetSc = baseSc;
        let targetCx = baseCx;
        let targetCy = baseCy;
        if (zoomMode !== 'none' && hlItems.length > 0) {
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
            const fitSc = Math.min((boxW * fillRatio) / fw, (boxH * fillRatio) / fh);
            targetSc = L.clamp(fitSc, baseSc, baseSc * 7.5);
            targetCx = (fx1 + fx2) / 2;
            targetCy = (fy1 + fy2) / 2;
          }
        }

        // Tính tiến độ bay camera (focusT)
        let focusT = 0;
        if (zoomMode === 'focus') {
          focusT = 1;
        } else if (zoomMode === 'cinematic') {
          const zDelay = Math.max(0, Number(mp.zoomDelay ?? 0.7));
          const zDur = Math.max(0.25, Number(mp.zoomDuration ?? 1.1));
          if (animating) {
            const rawZ = L.clamp((localT - startT - zDelay) / zDur, 0, 1);
            focusT = rawZ < 0.5 ? 4 * rawZ * rawZ * rawZ : 1 - Math.pow(-2 * rawZ + 2, 3) / 2;
          } else if (mp._testAnimStart) {
            const elapsed = (performance.now() - mp._testAnimStart) / 1000;
            const rawZ = L.clamp((elapsed - zDelay) / zDur, 0, 1);
            focusT = rawZ < 0.5 ? 4 * rawZ * rawZ * rawZ : 1 - Math.pow(-2 * rawZ + 2, 3) / 2;
            const extraLblDur = Math.max(0.6, hlItems.length * 0.22 + 0.5);
            if (elapsed < zDelay + zDur + extraLblDur) requestAnimationFrame(() => L.requestRender());
            else mp._testAnimStart = 0;
          } else {
            focusT = mp._previewOverview ? 0 : 1;
          }
        }

        // Nội suy zoom logarit + bù tâm theo đường thẳng (mượt như Google Earth)
        const userZoom = L.clamp(Number(mp.zoom || 1), 1, 8);
        const finalTargetSc = targetSc * userZoom;
        const sc = zoomMode === 'none'
          ? baseSc * userZoom
          : baseSc * Math.pow(Math.max(1, finalTargetSc / baseSc), focusT);

        let panWeight = focusT;
        if (Math.abs(finalTargetSc - baseSc) > 1e-4 && zoomMode !== 'none') {
          panWeight = ((1 / baseSc) - (1 / sc)) / ((1 / baseSc) - (1 / finalTargetSc));
          panWeight = L.clamp(panWeight, 0, 1);
        }
        const camCx = baseCx + (targetCx - baseCx) * panWeight;
        const camCy = baseCy + (targetCy - baseCy) * panWeight;
        const panPxX = (Number(mp.panX || 0) / 100) * boxW * (zoomMode === 'cinematic' ? focusT : 1);
        const panPxY = (Number(mp.panY || 0) / 100) * boxH * (zoomMode === 'cinematic' ? focusT : 1);
        const offX = boxX + boxW / 2 - camCx * sc + panPxX;
        const offY = boxY + boxH / 2 - camCy * sc + panPxY;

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

        g.save();
        g.translate(offX, offY);
        g.scale(sc, sc);

        for (const p of svgMapCfg.list) {
          const path = pathCache.get(p.id);
          if (!path) continue;
          const isHl = hlSet.has(p.id) || hlSet.has(p.region);

          g.fillStyle = theme.land;
          g.fill(path);

          if (isHl && hlP > 0.01) {
            g.save();
            g.globalAlpha = L.clamp(enterP * exitTf.alpha * hlP, 0, 1);
            g.fillStyle = accent;
            g.fill(path);
            g.restore();
          }

          g.strokeStyle = isHl ? '#ffffff' : theme.stroke;
          g.lineWidth = (isHl ? 1.1 : 0.65) / sc;
          g.lineJoin = 'round';
          g.stroke(path);
        }
        g.restore();

        // Vẽ tên cho các quốc gia / tỉnh được chọn riêng lẻ (tự giãn chống đè + hiện lần lượt)
        if (mp.showLabels !== false) {
          const regionKeys = new Set(['na', 'sa', 'eu', 'af', 'as', 'sea', 'oc', 'vn_north', 'vn_central', 'vn_south', 'vn_islands']);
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

          // 2. Gom các nhãn đang tô sáng để tính bố cục chống đè
          g.font = `800 ${lblSize}px "Be Vietnam Pro", sans-serif`;
          const nodes = toLabel
            .filter((p) => hlSet.has(p.id) || hlSet.has(p.region))
            .map((p) => {
              const tw = g.measureText(p.name).width;
              const lx = offX + p.lx * sc;
              const ly = offY + p.ly * sc;
              const bb = getSvgMainBBox(p);
              return {
                p, name: p.name, lx, ly, bb,
                tw, bw: tw + padX * 2, bh: boxHLabel,
                rx: lx, ry: ly, dir: 1
              };
            });

          // Tính tiến độ hiện chữ cho từng nhãn (hỗ trợ hiện lần lượt từng tỉnh)
          const isAnimRun = animating || !!mp._testAnimStart;
          const zDelay = Math.max(0, Number(mp.zoomDelay ?? 0.7));
          const zDur = Math.max(0.25, Number(mp.zoomDuration ?? 1.1));
          const revealBaseT = zoomMode === 'cinematic' ? (zDelay + zDur * 0.65) : 0.25;
          const elapsedSinceStart = animating
            ? (localT - startT)
            : (mp._testAnimStart ? (performance.now() - mp._testAnimStart) / 1000 : 999);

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
              const step = boxHLabel + gapY;
              col.forEach((n) => { n.dir = dir; n.ey = L.clamp(n.ly, minY, maxY); });
              // Đẩy giãn từ trên xuống
              for (let i = 1; i < col.length; i++) {
                if (col[i].ey < col[i - 1].ey + step) col[i].ey = col[i - 1].ey + step;
              }
              // Nếu chạm đáy thì đẩy ngược lên
              const over = col[col.length - 1].ey - maxY;
              if (over > 0) {
                col[col.length - 1].ey = maxY;
                for (let i = col.length - 2; i >= 0; i--) {
                  if (col[i].ey > col[i + 1].ey - step) col[i].ey = col[i + 1].ey - step;
                }
              }
              col.forEach((n) => { n.ey = L.clamp(n.ey, minY, maxY); });

              // Đặt cột thẻ ra ngoài mép cụm tỉnh để không đè lên phần đất đang tô sáng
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
                n.ry = n.ey - n.bh / 2;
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
              g.strokeStyle = accent;
              g.lineWidth = 1.4;
              g.stroke();

              // Thẻ tên
              g.fillStyle = 'rgba(9, 9, 11, 0.88)';
              L.drawRoundRectPath(g, n.rx + slideX, n.ry, n.bw, n.bh, 5);
              g.fill();
              g.strokeStyle = accent;
              g.lineWidth = 1;
              g.stroke();

              g.fillStyle = '#ffffff';
              g.textAlign = 'left';
              g.textBaseline = 'middle';
              g.fillText(n.name, n.rx + slideX + padX, n.ey);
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

              if (lblPos === 'above') {
                g.fillStyle = 'rgba(9, 9, 11, 0.86)';
                L.drawRoundRectPath(g, n.cx - n.bw / 2, n.cy + slideY - n.bh / 2, n.bw, n.bh, 5);
                g.fill();
                g.fillStyle = accent;
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText(n.name, n.cx, n.cy + slideY);
              } else {
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.lineWidth = Math.max(3, lblSize * 0.28);
                g.lineJoin = 'round';
                g.strokeStyle = 'rgba(9, 9, 11, 0.92)';
                g.strokeText(n.name, n.cx, n.cy + slideY);
                g.fillStyle = '#ffffff';
                g.fillText(n.name, n.cx, n.cy + slideY);
              }
              g.restore();
            });
          }
        }
        g.restore();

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
    const svgItems = sel.preset === 'vietnam_new'
      ? L.VN_MERGED_PROVINCES_SVG
      : (sel.preset === 'vietnam' ? L.VN_PROVINCES_SVG : (Array.isArray(L.WORLD_COUNTRIES_SVG) ? L.WORLD_COUNTRIES_SVG : null));
    const regionKeys = new Set(['na', 'sa', 'eu', 'af', 'as', 'sea', 'oc', 'vn_north', 'vn_central', 'vn_south', 'vn_islands']);
    const preset = isVnPreset ? MAP_PRESETS.vietnam : (MAP_PRESETS[sel.preset] || MAP_PRESETS.world);
    const hlSet = new Set(Array.isArray(sel.highlights) ? sel.highlights : []);
    const zoomMode = sel.zoomMode || (sel.autoFocus ? 'cinematic' : 'none');
    const isPickOn = L._mapPickMode === sel.id;
    const fillVal = Number(sel.zoomFill || 0.62);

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
            <option value="world" ${(sel.preset || 'world') === 'world' ? 'selected' : ''}>Thế giới</option>
            <option value="vietnam_new" ${sel.preset === 'vietnam_new' ? 'selected' : ''}>VN (34 tỉnh - Mới)</option>
            <option value="vietnam" ${sel.preset === 'vietnam' ? 'selected' : ''}>VN (63 tỉnh - Cũ)</option>
          </select>
          <select id="selMapTheme" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            <option value="dark_atlas" ${(sel.theme || 'dark_atlas') === 'dark_atlas' ? 'selected' : ''}>Atlas Tối</option>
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
              <input id="inpMapSearch" type="text" placeholder="${isVnPreset ? 'Gõ tìm nhanh tỉnh (vd: ha noi, hung yen...)' : 'Gõ tìm nhanh quốc gia (vd: viet nam, my, nhat...)'}"
                class="w-full px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-[11px] text-white placeholder:text-zinc-500" />
              <div id="mapSearchChips" class="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                ${svgItems.slice(0, 14).map((p) => {
                  const on = hlSet.has(p.id);
                  return `<button data-mreg="${p.id}" class="map-reg-btn px-1.5 py-0.5 rounded border text-[10px] font-semibold transition ${on ? 'bg-sky-500 text-zinc-950 border-sky-400' : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-sky-500/60'}">${L.escapeHtml(p.name)}</button>`;
                }).join('')}
              </div>
              ${[...hlSet].some((id) => !regionKeys.has(id)) ? `
                <div class="pt-1 border-t border-zinc-800/80 flex flex-wrap gap-1 items-center">
                  <span class="text-[9px] text-zinc-400">Đã chọn:</span>
                  ${[...hlSet].filter((id) => !regionKeys.has(id)).map((pid) => {
                    const pr = svgItems.find((x) => x.id === pid);
                    return pr ? `<button data-mreg="${pid}" title="Bấm để bỏ chọn" class="map-reg-btn px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-bold">${L.escapeHtml(pr.name)} ✕</button>` : '';
                  }).join('')}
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

        <!-- 3. CHỮ CHÚ THÍCH & LƯỚI -->
        <div class="p-2 rounded-lg bg-zinc-900/70 border border-zinc-800 space-y-1.5">
          <div class="flex items-center justify-between text-[10px] text-zinc-300">
            <label class="flex items-center gap-1 cursor-pointer"><input id="chkMapLbl" type="checkbox" ${sel.showLabels !== false ? 'checked' : ''} /> Hiện chữ chú thích</label>
            <label class="flex items-center gap-1 cursor-pointer"><input id="chkMapGrid" type="checkbox" ${sel.showGrid !== false ? 'checked' : ''} /> Hiện lưới tọa độ</label>
          </div>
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
      sel.highlights = (sel.preset === 'vietnam' || sel.preset === 'vietnam_new')
        ? ['vn_north', 'vn_islands']
        : ['sea'];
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
      const svgItems = sel.preset === 'vietnam_new'
        ? L.VN_MERGED_PROVINCES_SVG
        : (sel.preset === 'vietnam' ? L.VN_PROVINCES_SVG : (L.WORLD_COUNTRIES_SVG || []));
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
