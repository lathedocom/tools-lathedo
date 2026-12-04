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
    camera: 'zoom-in',
    headline: {
      text: index === 1 ? 'VÌ SAO PHONG CÁCH VOX LẠI CUỐN HÚT?' : `CẢNH ${index}: PHÂN TÍCH CHI TIẾT`,
      style: 'vox-bar',
      font: '"Oswald", sans-serif',
      anim: 'pop',
      highlightColor: '#f59e0b',
      startTime: 0.2,
      exitEffect: 'none',
      exitTime: 6
    },
    images: [],
    stickers: [],
    nodes: [
      { id: L.uid('n'), label: 'Điểm A', x: 340, y: 420, startTime: 0.8, exitEffect: 'none', exitTime: 6 },
      { id: L.uid('n'), label: 'Điểm B', x: 920, y: 310, startTime: 1.5, exitEffect: 'none', exitTime: 6 }
    ],
    connections: [],
    circles: [],
    subtitles: [
      {
        id: L.uid('sub'),
        text: 'Kéo thả trực tiếp các điểm ghim, ảnh hoặc khung phụ đề ngay trên màn hình.',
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
        exitTime: 6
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
      audioLaneMute: { bgm: false, voice: false, sfx: false }
    };
  };

  // Trạng thái toàn cục của ứng dụng
  L.state = {
    ...L.createInitialProject(),
    activeSceneIdx: 0,
    activeTab: 'scene',        // 'scene' | 'image' | 'red' | 'text'
    mobileTab: 'scene',        // 'layers' | 'scene' | 'image' | 'red' | 'text'
    mobileDrawerOpen: false,   // Mặc định đóng trên di động để khung hình to tối đa
    mobileSheetTall: false,
    audioDockOpen: false,      // Mặc định thu gọn bảng âm thanh để tiết kiệm diện tích
    selectedAudioId: null,
    selectedType: 'scene',     // 'scene' | 'image' | 'node' | 'circle' | 'subtitle'
    selectedId: null,
    currentTime: 0,
    isPlaying: false,
    playSingleScene: false,
    scrubPreview: false,
    isExporting: false,
    cancelExportFlag: false
  };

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

  L.clearImageCacheForId = (imId) => {
    const p1 = imId + '|';
    const p2 = imId + '~bw|';
    for (const k of L.processedImgCache.keys()) {
      if (k.startsWith(p1) || k.startsWith(p2)) L.processedImgCache.delete(k);
    }
  };

  L.releaseRawIfUnused = (src) => {
    if (!src) return;
    const stillUsed = L.state.scenes.some((sc) =>
      sc.bgImage === src || (sc.images || []).some((im) => im.src === src)
    );
    if (!stillUsed) L.rawImageCache.delete(src);
  };

  L.loadRawImage = (src, onLoad) => {
    if (!src) return null;
    let img = L.rawImageCache.get(src);
    if (img) {
      if (img.complete && img.naturalWidth > 0) return img;
      return null;
    }
    img = new Image();
    img.onload = () => {
      if (onLoad) requestAnimationFrame(() => onLoad(img));
    };
    img.src = src;
    L.rawImageCache.set(src, img);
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
    const srcs = new Set();
    L.state.scenes.forEach((s) => {
      if (s.bgImage) srcs.add(s.bgImage);
      (s.images || []).forEach((i) => { if (i.src) srcs.add(i.src); });
    });
    await Promise.all([...srcs].map(async (src) => {
      let img = L.rawImageCache.get(src);
      if (!img) {
        img = new Image();
        img.src = src;
        L.rawImageCache.set(src, img);
      }
      try { await img.decode(); } catch (_) {}
    }));
  };

  // Chuẩn hóa dữ liệu cảnh khi nạp từ bản nháp / file JSON cũ
  L.normalizeScene = (sc) => {
    const dur = Number(sc && sc.duration) || 6;
    const rawHl = sc && sc.headline;
    const hl = (rawHl && typeof rawHl === 'object')
      ? rawHl
      : { text: typeof rawHl === 'string' ? rawHl : '' };
    return {
      id: (sc && sc.id) || L.uid('sc'),
      duration: dur,
      atmosphere: (sc && sc.atmosphere) || 'voxgrid',
      bgImage: (sc && sc.bgImage) || null,
      camera: (sc && sc.camera) || 'zoom-in',
      headline: {
        text: hl.text ?? '',
        style: hl.style || 'vox-bar',
        font: hl.font || '"Oswald", sans-serif',
        anim: hl.anim || 'pop',
        highlightColor: hl.highlightColor || '#f59e0b',
        startTime: typeof hl.startTime === 'number' ? hl.startTime : 0.2,
        exitEffect: hl.exitEffect || 'none',
        exitTime: typeof hl.exitTime === 'number' ? hl.exitTime : dur
      },
      images: Array.isArray(sc && sc.images) ? sc.images : [],
      stickers: Array.isArray(sc && sc.stickers) ? sc.stickers : [],
      nodes: Array.isArray(sc && sc.nodes) ? sc.nodes : [],
      connections: Array.isArray(sc && sc.connections) ? sc.connections : [],
      circles: Array.isArray(sc && sc.circles) ? sc.circles : [],
      subtitles: (Array.isArray(sc && sc.subtitles) ? sc.subtitles : []).map((s) => ({
        id: (s && s.id) || L.uid('sub'),
        text: (s && s.text) ?? '',
        x: typeof (s && s.x) === 'number' ? s.x : Math.round((L.state.width || 1280) / 2),
        y: typeof (s && s.y) === 'number' ? s.y : Math.round((L.state.height || 720) - 80),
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
        bgOpacity: typeof (s && s.bgOpacity) === 'number' ? s.bgOpacity : 84,
        startTime: typeof (s && s.startTime) === 'number' ? s.startTime : 0.4,
        exitEffect: (s && s.exitEffect) || 'none',
        exitTime: typeof (s && s.exitTime) === 'number' ? s.exitTime : dur
      }))
    };
  };
})();
