(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  L.FONTS = [
    { id: 'auto', label: 'Mặc định theo kiểu' },
    { id: '"Be Vietnam Pro", sans-serif', label: 'Be Vietnam Pro (Hiện đại)' },
    { id: '"Oswald", sans-serif', label: 'Oswald (Tiêu đề VOX)' },
    { id: '"Playfair Display", serif', label: 'Playfair Display (Báo chí)' },
    { id: '"Roboto Mono", monospace', label: 'Roboto Mono (Máy chữ)' },
    { id: '"Montserrat", sans-serif', label: 'Montserrat (Đậm nét)' },
    { id: '"Merriweather", serif', label: 'Merriweather (Tài liệu)' },
    { id: '"Chakra Petch", sans-serif', label: 'Chakra Petch (Kỹ thuật)' }
  ];

  L.ATMOSPHERES = [
    { id: 'corkboard', label: 'Bảng điều tra hình sự (Tối)' },
    { id: 'topo', label: 'Bản đồ tác chiến (Tối)' },
    { id: 'blueprint', label: 'Bản vẽ kỹ thuật Blueprint (Tối)' },
    { id: 'minimal', label: 'Lưới Studio tối giản (Tối)' },
    { id: 'archive', label: 'Hồ sơ giấy báo cũ (Sáng)' },
    { id: 'voxgrid', label: 'Giấy kẻ ô vuông VOX (Sáng)' },
    { id: 'editorial', label: 'Giấy mỹ thuật trắng ngà (Sáng)' },
    { id: 'dayatlas', label: 'Bản đồ địa hình sáng (Sáng)' },
    { id: 'dotcream', label: 'Sổ tay chấm bi kem (Sáng)' },
    { id: 'custom_image', label: 'Chọn ảnh từ máy...' }
  ];

  L.TRANSITIONS = [
    { id: 'none', label: 'Cắt thẳng (Mặc định)' },
    { id: 'crossfade', label: 'Mờ chuyển tiếp (Crossfade)' },
    { id: 'whip_left', label: 'Lướt nhanh sang trái (Whip Pan)' },
    { id: 'whip_right', label: 'Lướt nhanh sang phải (Whip Pan)' },
    { id: 'paper_wipe', label: 'Xé / Lật giấy VOX (Paper Wipe)' },
    { id: 'zoom_through', label: 'Phóng xuyên cảnh (Zoom-through)' }
  ];

  // Bộ mẫu Sticker Con dấu (Stamp) & Cảm xúc (Emotion)
  L.STICKER_PRESETS = {
    stamps: [
      { id: 'fail', text: 'FAIL', color: '#ef4444' },
      { id: 'reject', text: 'REJECT', color: '#dc2626' },
      { id: 'check', text: 'CHECK ✓', color: '#10b981' },
      { id: 'approved', text: 'APPROVED', color: '#22c55e' },
      { id: 'secret', text: 'TOP SECRET', color: '#ef4444' },
      { id: 'fake', text: 'FAKE', color: '#f97316' },
      { id: 'warning', text: 'WARNING', color: '#f59e0b' },
      { id: 'solved', text: 'SOLVED', color: '#38bdf8' }
    ],
    emotions: [
      '😡', '😱', '🤔', '💀', '💡', '🔥',
      '❤️', '💔', '❓', '❗', '👍', '👎',
      '⭐', '👑', '🎯', '💸', '🚫', '✅'
    ]
  };

  L.createDefaultScene = (index = 1) => ({
    id: L.uid('sc'),
    duration: 6,
    atmosphere: index % 2 === 1 ? 'voxgrid' : 'corkboard',
    bgImage: null,
    bgAssetId: null,
    camera: 'zoom-in',
    focusX: 640,
    focusY: 360,
    focusZoom: 1.45,
    cameraKeyframes: [],
    chapterTitle: '',
    transition: index === 1 ? 'none' : 'whip_left',
    transitionDur: 0.55,
    headline: {
      text: index === 1 ? 'VÌ SAO PHONG CÁCH VOX LẠI CUỐN HÚT?' : `CẢNH ${index}: PHÂN TÍCH CHI TIẾT`,
      x: 640,
      y: 62,
      style: 'vox-bar',
      font: '"Oswald", sans-serif',
      anim: 'pop',
      highlightColor: '#f59e0b',
      startTime: 0.2,
      exitEffect: 'none',
      exitTime: 6,
      locked: false,
      hidden: false
    },
    images: [],
    stickers: [],
    quotes: [],
    highlighters: [],
    counters: [],
    charts: [],
    callouts: [],
    routes: [],
    spotlights: [],
    lineCharts: [],
    timelines: [],
    pieCharts: [],
    motionFx: [],
    socialCards: [],
    censors: [],
    comparisons: [],
    lowerThirds: [],
    vectorMaps: [],
    nodes: [
      { id: L.uid('n'), label: 'Điểm A', x: 340, y: 420, startTime: 0.8, exitEffect: 'none', exitTime: 6, locked: false, hidden: false },
      { id: L.uid('n'), label: 'Điểm B', x: 920, y: 310, startTime: 1.5, exitEffect: 'none', exitTime: 6, locked: false, hidden: false }
    ],
    connections: [],
    circles: [],
    subtitles: [
      {
        id: L.uid('sub'),
        text: 'Kéo thả trực tiếp các điểm ghim, ảnh, tiêu đề hoặc khung phụ đề ngay trên màn hình.',
        x: 640,
        y: 635,
        boxWidth: 680,
        minHeight: 0,
        align: 'center',
        vAlign: 'middle',
        fontSize: 22,
        font: 'auto',
        anim: 'fade',
        bgStyle: 'dark',
        bgColor: '#09090b',
        textColor: '#fafafa',
        bgOpacity: 84,
        startTime: 0.5,
        exitEffect: 'none',
        exitTime: 6,
        locked: false,
        hidden: false
      }
    ]
  });

  L.createInitialProject = () => {
    const s1 = L.createDefaultScene(1);
    s1.connections.push({
      id: L.uid('c'),
      from: s1.nodes[0].id,
      to: s1.nodes[1].id,
      startTime: 1.8,
      drawDuration: 0.65,
      color: '#ef4444',
      width: 4,
      style: 'solid',
      sag: 28,
      arrow: true,
      exitEffect: 'none',
      exitTime: 6
    });
    return {
      width: 1280,
      height: 720,
      exportRes: 1080,
      exportFormat: (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) ? 'mp4' : 'webm',
      exportFilename: 'lathedo_slide',
      scenes: [s1],
      audioTracks: [],
      audioLaneMute: { bgm: false, voice: false, sfx: false },
      audioDucking: false,
      audioDuckLevel: 25,
      autoSfxEnabled: false,
      autoSfxVolume: 65,
      grainStyle: 'none',
      grainOpacity: 10
    };
  };

  // Trạng thái toàn cục của ứng dụng
  L.state = {
    ...L.createInitialProject(),
    activeSceneIdx: 0,
    activeTab: 'scene',
    mobileTab: 'scene',
    mobileDrawerOpen: false,
    mobileSheetTall: false,
    audioDockOpen: false,
    miniTimelineOpen: false,
    pickingFocus: false,
    safeZone916: false,
    selectedAudioId: null,
    selectedType: 'scene', // 'scene' | 'headline' | 'image' | 'sticker' | 'quote' | 'highlighter' | 'counter' | 'chart' | 'node' | 'circle' | 'subtitle'
    selectedId: null,
    currentTime: 0,
    isPlaying: false,
    playSingleScene: false,
    scrubPreview: false,
    isExporting: false,
    cancelExportFlag: false
  };

  // Đường gióng nam châm (Smart Guides) hiển thị tạm khi đang kéo
  L.activeGuides = { x: null, y: null };

  // Các bộ nhớ đệm (Caches)
  L.rawImageCache = new Map();
  L.processedImgCache = new Map();
  L.bgCacheMap = new Map();
  L.wrapCache = new Map();
  L.subBoundsMap = new WeakMap();

  L.getActiveScene = () => {
    L.state.activeSceneIdx = L.clamp(L.state.activeSceneIdx, 0, Math.max(0, L.state.scenes.length - 1));
    return L.state.scenes[L.state.activeSceneIdx];
  };

  L.getTotalDuration = () =>
    L.state.scenes.reduce((acc, s) => acc + (Number(s.duration) || 4), 0);

  L.getSceneStartTime = (idx) => {
    let t = 0;
    for (let i = 0; i < idx; i++) t += (Number(L.state.scenes[i].duration) || 4);
    return t;
  };

  L.getSceneAtTime = (globalT) => {
    let acc = 0;
    for (let i = 0; i < L.state.scenes.length; i++) {
      const d = Number(L.state.scenes[i].duration) || 4;
      if (globalT < acc + d || i === L.state.scenes.length - 1) {
        return { scene: L.state.scenes[i], idx: i, localT: L.clamp(globalT - acc, 0, d) };
      }
      acc += d;
    }
    return { scene: L.state.scenes[0], idx: 0, localT: 0 };
  };

  // Lấy đối tượng đang được chọn trên cảnh hiện tại
  L.getSelectedObject = () => {
    const sc = L.getActiveScene();
    if (!sc) return null;
    const t = L.state.selectedType;
    const id = L.state.selectedId;
    if (t === 'headline') return sc.headline || null;
    if (t === 'image') return (sc.images || []).find((i) => i.id === id) || null;
    if (t === 'sticker') return (sc.stickers || []).find((s) => s.id === id) || null;
    if (t === 'quote') return (sc.quotes || []).find((q) => q.id === id) || null;
    if (t === 'highlighter') return (sc.highlighters || []).find((h) => h.id === id) || null;
    if (t === 'counter') return (sc.counters || []).find((c) => c.id === id) || null;
    if (t === 'chart') return (sc.charts || []).find((c) => c.id === id) || null;
    if (t === 'callout') return (sc.callouts || []).find((c) => c.id === id) || null;
    if (t === 'route') return (sc.routes || []).find((r) => r.id === id) || null;
    if (t === 'node') return (sc.nodes || []).find((n) => n.id === id) || null;
    if (t === 'circle') return (sc.circles || []).find((c) => c.id === id) || null;
    if (t === 'subtitle') return (sc.subtitles || []).find((s) => s.id === id) || null;
    if (t === 'spotlight') return (sc.spotlights || []).find((s) => s.id === id) || null;
    if (t === 'linechart') return (sc.lineCharts || []).find((c) => c.id === id) || null;
    if (t === 'timeline') return (sc.timelines || []).find((tl) => tl.id === id) || null;
    if (t === 'piechart') return (sc.pieCharts || []).find((p) => p.id === id) || null;
    if (t === 'motionfx') return (sc.motionFx || []).find((m) => m.id === id) || null;
    if (t === 'social') return (sc.socialCards || []).find((s) => s.id === id) || null;
    if (t === 'censor') return (sc.censors || []).find((c) => c.id === id) || null;
    if (t === 'comparison') return (sc.comparisons || []).find((c) => c.id === id) || null;
    if (t === 'lowerthird') return (sc.lowerThirds || []).find((l) => l.id === id) || null;
    if (t === 'vectormap') return (sc.vectorMaps || []).find((m) => m.id === id) || null;
    return null;
  };

  // Tính khung bao (bounding box) & khả năng co giãn/xoay của phần tử
  L.getElementBox = (type, obj) => {
    if (!obj) return null;
    const W = L.state.width || 1280;
    if (type === 'image') {
      const off = L.getProcessedImageCache ? L.getProcessedImageCache(obj) : null;
      const sc = obj.scale || 1;
      const w = off ? ((off._logicalW || off.width) - 84) * sc : 240 * sc;
      const h = off ? ((off._logicalH || off.height) - 84) * sc : 180 * sc;
      return {
        x: obj.x, y: obj.y, w: Math.max(24, w), h: Math.max(24, h),
        rot: ((obj.rot || 0) * Math.PI) / 180,
        canScale: true, canRotate: true, mode: 'scale'
      };
    }
    if (type === 'sticker') {
      const sc = obj.scale || 1;
      const bnd = L.subBoundsMap.get(obj) || { w: 120 * sc, h: 72 * sc };
      const deg = obj.rot ?? (obj.kind === 'stamp' ? -12 : 0);
      return {
        x: obj.x, y: obj.y, w: Math.max(28, bnd.w), h: Math.max(28, bnd.h),
        rot: (deg * Math.PI) / 180,
        canScale: true, canRotate: true, mode: 'scale'
      };
    }
    if (type === 'quote') {
      const bnd = L.subBoundsMap.get(obj) || { w: obj.boxWidth || 560, h: 170 };
      return {
        x: obj.x, y: obj.y,
        w: Math.max(180, bnd.w), h: Math.max(80, bnd.h),
        rot: 0,
        canScale: true, canRotate: false, mode: 'quote_box'
      };
    }
    if (type === 'highlighter') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(40, obj.w || 280),
        h: Math.max(16, obj.h || 40),
        rot: ((obj.rot || 0) * Math.PI) / 180,
        canScale: true, canRotate: true, mode: 'wh'
      };
    }
    if (type === 'counter') {
      const bnd = L.subBoundsMap.get(obj) || { w: 260, h: 96 };
      return {
        x: obj.x, y: obj.y,
        w: Math.max(80, bnd.w), h: Math.max(48, bnd.h),
        rot: 0,
        canScale: true, canRotate: false, mode: 'fontSize'
      };
    }
    if (type === 'chart') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(180, obj.w || 460),
        h: Math.max(140, obj.h || 280),
        rot: 0,
        canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'linechart') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(220, obj.w || 540),
        h: Math.max(160, obj.h || 310),
        rot: 0,
        canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'timeline') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(240, obj.w || 780),
        h: Math.max(150, obj.h || 230),
        rot: 0,
        canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'piechart') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(240, obj.w || 480),
        h: Math.max(180, obj.h || 320),
        rot: 0,
        canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'motionfx') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(50, obj.w || 180),
        h: Math.max(50, obj.h || 180),
        rot: 0,
        canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'social') {
      const b = L.subBoundsMap && L.subBoundsMap.get(obj);
      return {
        x: obj.x, y: obj.y,
        w: (b && b.w) || obj.boxWidth || 540,
        h: (b && b.h) || 200,
        rot: 0,
        canScale: false, canRotate: false, mode: 'none'
      };
    }
    if (type === 'censor') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(36, obj.w || 240), h: Math.max(24, obj.h || 96),
        rot: 0, canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'comparison') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(220, obj.w || 680), h: Math.max(150, obj.h || 400),
        rot: 0, canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'lowerthird') {
      const b = L.subBoundsMap && L.subBoundsMap.get(obj);
      return {
        x: obj.x, y: obj.y,
        w: (b && b.w) || 320, h: (b && b.h) || 72,
        rot: 0, canScale: false, canRotate: false, mode: 'none'
      };
    }
    if (type === 'vectormap') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(240, obj.w || 780), h: Math.max(160, obj.h || 440),
        rot: 0, canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'spotlight') {
      return {
        x: obj.x, y: obj.y,
        w: Math.max(40, obj.w || 360),
        h: Math.max(40, obj.h || 180),
        rot: 0,
        canScale: true, canRotate: false, mode: 'wh'
      };
    }
    if (type === 'subtitle') {
      const bnd = L.subBoundsMap.get(obj) || { w: obj.boxWidth || 360, h: Math.max(obj.minHeight || 0, 72) };
      return {
        x: obj.x, y: obj.y, w: Math.max(60, bnd.w), h: Math.max(36, bnd.h),
        rot: 0,
        canScale: true, canRotate: false, mode: 'box'
      };
    }
    if (type === 'circle') {
      const r = obj.r || 90;
      return {
        x: obj.x, y: obj.y, w: r * 2, h: r * 2,
        rot: 0,
        canScale: true, canRotate: false, mode: 'radius'
      };
    }
    if (type === 'headline') {
      const bnd = L.subBoundsMap.get(obj) || { w: 460, h: 72 };
      const hx = typeof obj.x === 'number' ? obj.x : Math.round(W / 2);
      const hy = typeof obj.y === 'number' ? obj.y : 62;
      return {
        x: hx, y: hy, w: Math.max(80, bnd.w), h: Math.max(40, bnd.h),
        rot: 0,
        canScale: false, canRotate: false, mode: 'move'
      };
    }
    return null;
  };

  // Tính tọa độ 4 góc co giãn & tay nắm xoay trên hệ tọa độ Canvas
  L.getHandlePoints = (box) => {
    if (!box) return null;
    const hw = box.w / 2;
    const hh = box.h / 2;
    const cos = Math.cos(box.rot || 0);
    const sin = Math.sin(box.rot || 0);
    const toWorld = (lx, ly) => ({
      x: box.x + lx * cos - ly * sin,
      y: box.y + lx * sin + ly * cos
    });

    const corners = box.canScale
      ? [
          { id: 'nw', ...toWorld(-hw, -hh) },
          { id: 'ne', ...toWorld(hw, -hh) },
          { id: 'se', ...toWorld(hw, hh) },
          { id: 'sw', ...toWorld(-hw, hh) }
        ]
      : [];

    const rotStemOffset = 34;
    const rotate = box.canRotate
      ? {
          id: 'rot',
          ...toWorld(0, -hh - rotStemOffset),
          anchor: toWorld(0, -hh)
        }
      : null;

    return { corners, rotate };
  };

  L.clearAllProcessedImgCache = () => {
    for (const canvas of L.processedImgCache.values()) {
      if (canvas && typeof canvas.width === 'number') {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
    L.processedImgCache.clear();
  };

  L.clearAllBgCache = () => {
    for (const canvas of L.bgCacheMap.values()) {
      if (canvas && typeof canvas.width === 'number') {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
    L.bgCacheMap.clear();
  };

  L.clearImageCacheForId = (imId) => {
    const p1 = imId + '|';
    const p2 = imId + '~bw|';
    for (const [k, canvas] of L.processedImgCache.entries()) {
      if (k.startsWith(p1) || k.startsWith(p2)) {
        if (canvas && typeof canvas.width === 'number') {
          canvas.width = 0;
          canvas.height = 0;
        }
        L.processedImgCache.delete(k);
      }
    }
  };

  L.releaseRawIfUnused = (ref) => {
    if (!ref) return;
    const stillUsed = L.state.scenes.some((sc) =>
      sc.bgAssetId === ref ||
      sc.bgImage === ref ||
      (sc.images || []).some((im) => im.assetId === ref || im.src === ref)
    );
    if (!stillUsed) {
      const img = L.rawImageCache.get(ref);
      if (img) {
        img.src = '';
        L.rawImageCache.delete(ref);
      }
    }
  };

  L.resolveImageSource = (ref) => {
    if (!ref) return null;
    if (L.imageAssetUrls && L.imageAssetUrls.has(ref)) {
      return L.imageAssetUrls.get(ref);
    }
    return ref;
  };

  L.loadRawImage = (ref, onLoad) => {
    if (!ref) return null;
    let img = L.rawImageCache.get(ref);
    if (img) {
      if (img.complete && img.naturalWidth > 0) return img;
      return null;
    }
    const realSrc = L.resolveImageSource(ref);
    if (!realSrc) return null;

    img = new Image();
    img.onload = () => {
      if (onLoad) requestAnimationFrame(() => onLoad(img));
    };
    img.src = realSrc;
    L.rawImageCache.set(ref, img);
    return null;
  };

  L.preloadFonts = async () => {
    if (!document.fonts || typeof document.fonts.load !== 'function') return;
    const specs = [
      '800 48px "Oswald"',
      '800 48px "Playfair Display"',
      '700 48px "Roboto Mono"',
      '800 48px "Be Vietnam Pro"',
      '600 22px "Be Vietnam Pro"',
      '800 48px "Montserrat"',
      '700 48px "Merriweather"',
      '700 48px "Chakra Petch"'
    ];
    try {
      await Promise.all(specs.map((s) => document.fonts.load(s, 'Tiếng Việt ÀẠỒỲĐ')));
    } catch (_) {}
    if (L.requestRender) L.requestRender();
  };

  L.preloadAllImages = async () => {
    const refs = new Set();
    L.state.scenes.forEach((s) => {
      const bgRef = s.bgAssetId || s.bgImage;
      if (bgRef) refs.add(bgRef);
      (s.images || []).forEach((i) => {
        const imRef = i.assetId || i.src;
        if (imRef) refs.add(imRef);
      });
      (s.comparisons || []).forEach((c) => {
        if (c.assetA || c.srcA) refs.add(c.assetA || c.srcA);
        if (c.assetB || c.srcB) refs.add(c.assetB || c.srcB);
      });
    });

    await Promise.all([...refs].map(async (ref) => {
      let img = L.rawImageCache.get(ref);
      if (!img) {
        const realSrc = L.resolveImageSource(ref);
        if (!realSrc) return;
        img = new Image();
        img.src = realSrc;
        L.rawImageCache.set(ref, img);
      }
      try { await img.decode(); } catch (_) {}
    }));
  };

  L.normalizeScene = (sc) => {
    const dur = Number(sc && sc.duration) || 6;
    const W = L.state ? (L.state.width || 1280) : 1280;
    const H = L.state ? (L.state.height || 720) : 720;
    const rawHl = sc && sc.headline;
    const hl = (rawHl && typeof rawHl === 'object')
      ? rawHl
      : { text: typeof rawHl === 'string' ? rawHl : '' };
    return {
      id: (sc && sc.id) || L.uid('sc'),
      duration: dur,
      atmosphere: (sc && sc.atmosphere) || 'voxgrid',
      bgImage: (sc && sc.bgImage) || null,
      bgAssetId: (sc && sc.bgAssetId) || null,
      camera: (sc && sc.camera) || 'zoom-in',
      focusX: typeof (sc && sc.focusX) === 'number' ? sc.focusX : Math.round(W / 2),
      focusY: typeof (sc && sc.focusY) === 'number' ? sc.focusY : Math.round(H / 2),
      focusZoom: typeof (sc && sc.focusZoom) === 'number' ? L.clamp(sc.focusZoom, 1.05, 3.0) : 1.45,
      chapterTitle: typeof (sc && sc.chapterTitle) === 'string' ? sc.chapterTitle : '',
      cameraKeyframes: (Array.isArray(sc && sc.cameraKeyframes) ? sc.cameraKeyframes : []).map((k) => ({
        id: (k && k.id) || L.uid('ckf'),
        time: Math.max(0, Number(k && k.time) || 0),
        focusX: typeof (k && k.focusX) === 'number' ? k.focusX : 640,
        focusY: typeof (k && k.focusY) === 'number' ? k.focusY : 360,
        zoom: L.clamp(Number(k && k.zoom) || 1, 1.0, 3.0),
        easing: (k && k.easing) || 'easeInOut'
      })),
      transition: (sc && sc.transition) || 'none',
      transitionDur: typeof (sc && sc.transitionDur) === 'number' ? sc.transitionDur : 0.55,
      headline: {
        text: hl.text ?? '',
        x: typeof hl.x === 'number' ? hl.x : Math.round(W / 2),
        y: typeof hl.y === 'number' ? hl.y : 62,
        style: hl.style || 'vox-bar',
        font: hl.font || '"Oswald", sans-serif',
        anim: hl.anim || 'pop',
        highlightColor: hl.highlightColor || '#f59e0b',
        startTime: typeof hl.startTime === 'number' ? hl.startTime : 0.2,
        exitEffect: hl.exitEffect || 'none',
        exitTime: typeof hl.exitTime === 'number' ? hl.exitTime : dur,
        locked: !!hl.locked,
        hidden: !!hl.hidden
      },
      images: (Array.isArray(sc && sc.images) ? sc.images : []).map((im) => ({
        ...im,
        id: (im && im.id) || L.uid('img'),
        assetId: (im && im.assetId) || null,
        src: (im && im.src) || null,
        name: (im && im.name) || 'Ảnh',
        startTime: typeof (im && im.startTime) === 'number' ? im.startTime : 0.3,
        midTime: typeof (im && im.midTime) === 'number' ? im.midTime : +(dur * 0.5).toFixed(1),
        exitTime: typeof (im && im.exitTime) === 'number' ? im.exitTime : dur,
        locked: !!(im && im.locked),
        hidden: !!(im && im.hidden)
      })),
      stickers: (Array.isArray(sc && sc.stickers) ? sc.stickers : []).map((st) => ({
        ...st,
        locked: !!(st && st.locked),
        hidden: !!(st && st.hidden)
      })),
      quotes: (Array.isArray(sc && sc.quotes) ? sc.quotes : []).map((q) => ({
        id: (q && q.id) || L.uid('qt'),
        x: typeof (q && q.x) === 'number' ? q.x : Math.round(W / 2),
        y: typeof (q && q.y) === 'number' ? q.y : Math.round(H / 2),
        boxWidth: Number(q && q.boxWidth) || Math.min(620, W - 120),
        title: (q && q.title) ?? 'BÁO CHÍ / TÀI LIỆU',
        source: (q && q.source) ?? 'Nguồn: Hồ sơ lưu trữ',
        body: (q && q.body) ?? 'Nội dung trích dẫn có thể ==tô sáng từ khóa== tự động kiểu VOX.',
        highlightColor: (q && q.highlightColor) || '#facc15',
        markAnim: (q && q.markAnim) || 'wipe',
        style: (q && q.style) || 'paper',
        fontSize: Number(q && q.fontSize) || 21,
        font: (q && q.font) || '"Playfair Display", "Be Vietnam Pro", serif',
        startTime: typeof (q && q.startTime) === 'number' ? q.startTime : 0.4,
        exitEffect: (q && q.exitEffect) || 'none',
        exitTime: typeof (q && q.exitTime) === 'number' ? q.exitTime : dur,
        locked: !!(q && q.locked),
        hidden: !!(q && q.hidden)
      })),
      highlighters: (Array.isArray(sc && sc.highlighters) ? sc.highlighters : []).map((h) => ({
        id: (h && h.id) || L.uid('hl'),
        x: typeof (h && h.x) === 'number' ? h.x : Math.round(W / 2),
        y: typeof (h && h.y) === 'number' ? h.y : Math.round(H / 2),
        w: Number(h && h.w) || 280,
        h: Number(h && h.h) || 40,
        rot: Number(h && h.rot) || 0,
        color: (h && h.color) || '#facc15',
        opacity: typeof (h && h.opacity) === 'number' ? h.opacity : 62,
        startTime: typeof (h && h.startTime) === 'number' ? h.startTime : 0.6,
        drawDuration: Number(h && h.drawDuration) || 0.55,
        exitEffect: (h && h.exitEffect) || 'none',
        exitTime: typeof (h && h.exitTime) === 'number' ? h.exitTime : dur,
        locked: !!(h && h.locked),
        hidden: !!(h && h.hidden)
      })),
      counters: (Array.isArray(sc && sc.counters) ? sc.counters : []).map((cnt) => ({
        id: (cnt && cnt.id) || L.uid('cnt'),
        x: typeof (cnt && cnt.x) === 'number' ? cnt.x : Math.round(W / 2),
        y: typeof (cnt && cnt.y) === 'number' ? cnt.y : Math.round(H / 2),
        startVal: typeof (cnt && cnt.startVal) === 'number' ? cnt.startVal : 0,
        endVal: typeof (cnt && cnt.endVal) === 'number' ? cnt.endVal : 1000000,
        prefix: (cnt && cnt.prefix) ?? '',
        suffix: (cnt && cnt.suffix) ?? '',
        decimals: Number(cnt && cnt.decimals) || 0,
        label: (cnt && cnt.label) ?? 'SỐ LIỆU MINH HỌA',
        fontSize: Number(cnt && cnt.fontSize) || 64,
        font: (cnt && cnt.font) || '"Oswald", sans-serif',
        color: (cnt && cnt.color) || '#f59e0b',
        bgStyle: (cnt && cnt.bgStyle) || 'dark',
        bgColor: (cnt && cnt.bgColor) || '#09090b',
        startTime: typeof (cnt && cnt.startTime) === 'number' ? cnt.startTime : 0.5,
        countDuration: Number(cnt && cnt.countDuration) || 1.8,
        exitEffect: (cnt && cnt.exitEffect) || 'none',
        exitTime: typeof (cnt && cnt.exitTime) === 'number' ? cnt.exitTime : dur,
        locked: !!(cnt && cnt.locked),
        hidden: !!(cnt && cnt.hidden)
      })),
      charts: (Array.isArray(sc && sc.charts) ? sc.charts : []).map((ch) => ({
        id: (ch && ch.id) || L.uid('cht'),
        x: typeof (ch && ch.x) === 'number' ? ch.x : Math.round(W / 2),
        y: typeof (ch && ch.y) === 'number' ? ch.y : Math.round(H / 2 + 20),
        w: Number(ch && ch.w) || 480,
        h: Number(ch && ch.h) || 290,
        title: (ch && ch.title) ?? 'BIỂU ĐỒ SO SÁNH',
        items: Array.isArray(ch && ch.items) && ch.items.length
          ? ch.items
          : [
              { label: '2022', value: 35, color: '#38bdf8' },
              { label: '2023', value: 62, color: '#f59e0b' },
              { label: '2024', value: 94, color: '#ef4444' }
            ],
        showValues: ch && typeof ch.showValues === 'boolean' ? ch.showValues : true,
        unit: (ch && ch.unit) ?? '%',
        bgStyle: (ch && ch.bgStyle) || 'dark',
        bgColor: (ch && ch.bgColor) || '#09090b',
        textColor: (ch && ch.textColor) || '#fafafa',
        startTime: typeof (ch && ch.startTime) === 'number' ? ch.startTime : 0.6,
        growDuration: Number(ch && ch.growDuration) || 1.2,
        exitEffect: (ch && ch.exitEffect) || 'none',
        exitTime: typeof (ch && ch.exitTime) === 'number' ? ch.exitTime : dur,
        locked: !!(ch && ch.locked),
        hidden: !!(ch && ch.hidden)
      })),
      callouts: (Array.isArray(sc && sc.callouts) ? sc.callouts : []).map((c) => ({
        ...c,
        id: (c && c.id) || L.uid('cal'),
        locked: !!(c && c.locked),
        hidden: !!(c && c.hidden)
      })),
      routes: (Array.isArray(sc && sc.routes) ? sc.routes : []).map((r) => ({
        ...r,
        id: (r && r.id) || L.uid('rte'),
        points: Array.isArray(r && r.points) ? r.points : [],
        locked: !!(r && r.locked),
        hidden: !!(r && r.hidden)
      })),
      spotlights: (Array.isArray(sc && sc.spotlights) ? sc.spotlights : []).map((s) => ({
        ...s,
        id: (s && s.id) || L.uid('spt'),
        locked: !!(s && s.locked),
        hidden: !!(s && s.hidden)
      })),
      lineCharts: (Array.isArray(sc && sc.lineCharts) ? sc.lineCharts : []).map((c) => ({
        ...c,
        id: (c && c.id) || L.uid('lch'),
        items: Array.isArray(c && c.items) ? c.items : [],
        locked: !!(c && c.locked),
        hidden: !!(c && c.hidden)
      })),
      timelines: (Array.isArray(sc && sc.timelines) ? sc.timelines : []).map((t) => ({
        ...t,
        id: (t && t.id) || L.uid('tml'),
        events: Array.isArray(t && t.events) ? t.events : [],
        locked: !!(t && t.locked),
        hidden: !!(t && t.hidden)
      })),
      pieCharts: (Array.isArray(sc && sc.pieCharts) ? sc.pieCharts : []).map((p) => ({
        ...p,
        id: (p && p.id) || L.uid('pie'),
        items: Array.isArray(p && p.items) ? p.items : [],
        locked: !!(p && p.locked),
        hidden: !!(p && p.hidden)
      })),
      motionFx: (Array.isArray(sc && sc.motionFx) ? sc.motionFx : []).map((m) => ({
        ...m,
        id: (m && m.id) || L.uid('mfx'),
        locked: !!(m && m.locked),
        hidden: !!(m && m.hidden)
      })),
      socialCards: (Array.isArray(sc && sc.socialCards) ? sc.socialCards : []).map((s) => ({
        ...s,
        id: (s && s.id) || L.uid('soc'),
        locked: !!(s && s.locked),
        hidden: !!(s && s.hidden)
      })),
      censors: (Array.isArray(sc && sc.censors) ? sc.censors : []).map((c) => ({
        ...c, id: (c && c.id) || L.uid('cen'), locked: !!(c && c.locked), hidden: !!(c && c.hidden)
      })),
      comparisons: (Array.isArray(sc && sc.comparisons) ? sc.comparisons : []).map((c) => ({
        ...c, id: (c && c.id) || L.uid('cmp'), locked: !!(c && c.locked), hidden: !!(c && c.hidden)
      })),
      lowerThirds: (Array.isArray(sc && sc.lowerThirds) ? sc.lowerThirds : []).map((l) => ({
        ...l, id: (l && l.id) || L.uid('lth'), locked: !!(l && l.locked), hidden: !!(l && l.hidden)
      })),
      vectorMaps: (Array.isArray(sc && sc.vectorMaps) ? sc.vectorMaps : []).map((m) => ({
        ...m,
        id: (m && m.id) || L.uid('vmp'),
        highlights: Array.isArray(m && m.highlights) ? m.highlights : [],
        locked: !!(m && m.locked),
        hidden: !!(m && m.hidden)
      })),
      nodes: (Array.isArray(sc && sc.nodes) ? sc.nodes : []).map((n) => ({
        ...n,
        locked: !!(n && n.locked),
        hidden: !!(n && n.hidden)
      })),
      connections: Array.isArray(sc && sc.connections) ? sc.connections : [],
      circles: (Array.isArray(sc && sc.circles) ? sc.circles : []).map((c) => ({
        ...c,
        locked: !!(c && c.locked),
        hidden: !!(c && c.hidden)
      })),
      subtitles: (Array.isArray(sc && sc.subtitles) ? sc.subtitles : []).map((s) => ({
        id: (s && s.id) || L.uid('sub'),
        text: (s && s.text) ?? '',
        x: typeof (s && s.x) === 'number' ? s.x : Math.round(W / 2),
        y: typeof (s && s.y) === 'number' ? s.y : Math.round(H - 80),
        boxWidth: typeof (s && s.boxWidth) === 'number' ? s.boxWidth : 640,
        minHeight: typeof (s && s.minHeight) === 'number' ? s.minHeight : 0,
        align: (s && s.align) || 'center',
        vAlign: (s && s.vAlign) || 'middle',
        fontSize: Number(s && s.fontSize) || 22,
        font: (s && s.font) || 'auto',
        anim: (s && s.anim) || 'fade',
        bgStyle: (s && s.bgStyle) || 'dark',
        bgColor: (s && s.bgColor) || '#09090b',
        textColor: (s && s.textColor) || '#fafafa',
        karaokeColor: (s && s.karaokeColor) || '#f59e0b',
        karaokeStyle: (s && s.karaokeStyle) || 'pill',
        karaokeSpeed: typeof (s && s.karaokeSpeed) === 'number' ? s.karaokeSpeed : 1.0,
        karaokeScale: typeof (s && s.karaokeScale) === 'number' ? s.karaokeScale : 112,
        bgOpacity: typeof (s && s.bgOpacity) === 'number' ? s.bgOpacity : 84,
        startTime: typeof (s && s.startTime) === 'number' ? s.startTime : 0.4,
        exitEffect: (s && s.exitEffect) || 'none',
        exitTime: typeof (s && s.exitTime) === 'number' ? s.exitTime : dur,
        locked: !!(s && s.locked),
        hidden: !!(s && s.hidden)
      }))
    };
  };
})();