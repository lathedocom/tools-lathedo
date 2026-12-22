(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const registry = new Map();

  // Tự tính tâm (lx, ly) theo đa giác lớn nhất & khung bao bbox nếu dữ liệu chưa có sẵn
  function ensureItemMetrics(item) {
    if (typeof item.lx === 'number' && typeof item.ly === 'number' && item._bbox) return item;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let bestArea = -1, bestCx = 0, bestCy = 0;

    for (const part of String(item.d || '').split(/[Zz]/)) {
      const nums = part.match(/-?\d+(?:\.\d+)?/g);
      if (!nums || nums.length < 4) continue;
      let pMinX = Infinity, pMinY = Infinity, pMaxX = -Infinity, pMaxY = -Infinity;
      let sx = 0, sy = 0, cnt = 0;
      for (let i = 0; i < nums.length - 1; i += 2) {
        const x = parseFloat(nums[i]);
        const y = parseFloat(nums[i + 1]);
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (x < pMinX) pMinX = x; if (x > pMaxX) pMaxX = x;
        if (y < pMinY) pMinY = y; if (y > pMaxY) pMaxY = y;
        sx += x; sy += y; cnt++;
      }
      const area = (pMaxX - pMinX) * (pMaxY - pMinY);
      if (area > bestArea && cnt > 0) {
        bestArea = area;
        bestCx = sx / cnt;
        bestCy = sy / cnt;
      }
    }

    if (typeof item.lx !== 'number') item.lx = +bestCx.toFixed(1);
    if (typeof item.ly !== 'number') item.ly = +bestCy.toFixed(1);
    if (!item._bbox && minX !== Infinity) {
      item._bbox = { minX, maxX, minY, maxY };
    }
    return item;
  }

  function resolveBounds(cfg, list) {
    if (cfg.bounds && typeof cfg.bounds.minX === 'number') return cfg.bounds;
    if (cfg.viewBox) {
      const vb = cfg.viewBox;
      return { minX: vb.x, maxX: vb.x + vb.w, minY: vb.y, maxY: vb.y + vb.h };
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const it of list) {
      if (it._bbox) {
        if (it._bbox.minX < minX) minX = it._bbox.minX;
        if (it._bbox.maxX > maxX) maxX = it._bbox.maxX;
        if (it._bbox.minY < minY) minY = it._bbox.minY;
        if (it._bbox.maxY > maxY) maxY = it._bbox.maxY;
      }
    }
    return minX !== Infinity ? { minX, maxX, minY, maxY } : { minX: 0, maxX: 1000, minY: 0, maxY: 600 };
  }

  /**
   * Đăng ký 1 bản đồ SVG mới vào Lathedo Slide
   * @param {Object} cfg { id, label, viewBox|bounds, regions, defaultHighlights, searchPlaceholder, items }
   */
  L.registerVectorMap = (cfg) => {
    if (!cfg || !cfg.id || !Array.isArray(cfg.items)) return;
    const list = cfg.items.map((it) => ensureItemMetrics({ ...it }));
    const entry = {
      id: cfg.id,
      label: cfg.label || cfg.id,
      list,
      bounds: resolveBounds(cfg, list),
      cache: `_mapPathCache_${cfg.id}`,
      regions: Array.isArray(cfg.regions) ? cfg.regions : [],
      defaultHighlights: Array.isArray(cfg.defaultHighlights) ? cfg.defaultHighlights : [],
      searchPlaceholder: cfg.searchPlaceholder || `Gõ tìm nhanh trong ${cfg.label || cfg.id}...`
    };
    registry.set(cfg.id, entry);
  };

  // Trả về danh sách đầy đủ bản đồ (3 bản đồ gốc + tất cả bản đồ đăng ký thêm)
  L.getVectorMapList = () => {
    const builtins = [
      {
        id: 'world',
        label: 'Thế giới',
        list: Array.isArray(L.WORLD_COUNTRIES_SVG) ? L.WORLD_COUNTRIES_SVG : null,
        bounds: L.WORLD_MAP_BOUNDS,
        cache: '_worldPathCache',
        regions: [
          { id: 'na', name: 'Bắc Mỹ' }, { id: 'sa', name: 'Nam Mỹ' }, { id: 'eu', name: 'Châu Âu' },
          { id: 'af', name: 'Châu Phi' }, { id: 'as', name: 'Châu Á' }, { id: 'sea', name: 'Đông Nam Á' },
          { id: 'oc', name: 'Châu Đại Dương' }
        ],
        defaultHighlights: ['sea'],
        searchPlaceholder: 'Gõ tìm nhanh quốc gia (vd: viet nam, my, nhat...)'
      },
      {
        id: 'vietnam_new',
        label: 'VN (34 tỉnh - Mới)',
        list: Array.isArray(L.VN_MERGED_PROVINCES_SVG) ? L.VN_MERGED_PROVINCES_SVG : null,
        bounds: L.VN_MAP_BOUNDS,
        cache: '_vnNewPathCache',
        regions: [
          { id: 'vn_north', name: 'Miền Bắc' }, { id: 'vn_central', name: 'Miền Trung' },
          { id: 'vn_south', name: 'Miền Nam' }, { id: 'vn_islands', name: 'Hoàng Sa & Trường Sa' }
        ],
        defaultHighlights: ['vn_north', 'vn_islands'],
        searchPlaceholder: 'Gõ tìm nhanh tỉnh (vd: ha noi, hung yen...)'
      },
      {
        id: 'vietnam',
        label: 'VN (63 tỉnh - Cũ)',
        list: Array.isArray(L.VN_PROVINCES_SVG) ? L.VN_PROVINCES_SVG : null,
        bounds: L.VN_MAP_BOUNDS,
        cache: '_vnPathCache',
        regions: [
          { id: 'vn_north', name: 'Miền Bắc' }, { id: 'vn_central', name: 'Miền Trung' },
          { id: 'vn_south', name: 'Miền Nam' }, { id: 'vn_islands', name: 'Hoàng Sa & Trường Sa' }
        ],
        defaultHighlights: ['vn_north', 'vn_islands'],
        searchPlaceholder: 'Gõ tìm nhanh tỉnh (vd: ha noi, hung yen...)'
      }
    ];
    const out = [];
    const seen = new Set();
    for (const b of builtins) {
      out.push(registry.has(b.id) ? registry.get(b.id) : b);
      seen.add(b.id);
    }
    for (const [id, entry] of registry.entries()) {
      if (!seen.has(id)) out.push(entry);
    }
    return out;
  };

  L.getVectorMapConfig = (presetId) => {
    const all = L.getVectorMapList();
    return all.find((m) => m.id === presetId) || all[0] || null;
  };

  // Trả về tập hợp ID các vùng nhóm (để tách biệt với ID từng tỉnh/quốc gia)
  L.getVectorMapRegionKeys = (presetId = null) => {
    const keys = new Set();
    const list = presetId ? [L.getVectorMapConfig(presetId)].filter(Boolean) : L.getVectorMapList();
    for (const m of list) {
      for (const r of (m.regions || [])) keys.add(r.id);
    }
    return keys;
  };
})();
