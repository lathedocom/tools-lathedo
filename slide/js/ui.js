(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  let contourRebuildTimer = null;

  function blockIfLocked(obj) {
    if (obj && obj.locked) {
      L.showToast('Lớp đang bị khóa, hãy mở khóa trước khi xóa');
      return true;
    }
    return false;
  }

  function exitEffectOptionsHtml(val) {
    const opts = [
      ['none', 'Không biến mất'],
      ['fade', 'Mờ dần (Fade out)'],
      ['shrink', 'Thu nhỏ biến mất'],
      ['kick_right', 'Bị đá văng sang phải'],
      ['kick_left', 'Bị đá văng sang trái'],
      ['drop', 'Rơi tụt xuống dưới'],
      ['fly_up', 'Bay vút lên trên'],
      ['glitch', 'Rung giật tan biến']
    ];
    return opts.map(([k, l]) => `<option value="${k}" ${val === k ? 'selected' : ''}>${l}</option>`).join('');
  }

  function fontOptionsHtml(val) {
    return L.FONTS.map((f) => `<option value='${L.escapeHtml(f.id)}' ${val === f.id ? 'selected' : ''}>${L.escapeHtml(f.label)}</option>`).join('');
  }

  function findElementByTypeId(sc, type, id) {
    if (!sc) return null;
    if (type === 'headline') return sc.headline || null;
    if (type === 'image') return (sc.images || []).find((i) => i.id === id) || null;
    if (type === 'sticker') return (sc.stickers || []).find((s) => s.id === id) || null;
    if (type === 'quote') return (sc.quotes || []).find((q) => q.id === id) || null;
    if (type === 'highlighter') return (sc.highlighters || []).find((h) => h.id === id) || null;
    if (type === 'counter') return (sc.counters || []).find((c) => c.id === id) || null;
    if (type === 'chart') return (sc.charts || []).find((c) => c.id === id) || null;
    if (type === 'node') return (sc.nodes || []).find((n) => n.id === id) || null;
    if (type === 'circle') return (sc.circles || []).find((c) => c.id === id) || null;
    if (type === 'subtitle') return (sc.subtitles || []).find((s) => s.id === id) || null;
    if (type === 'callout') return (sc.callouts || []).find((c) => c.id === id) || null;
    if (type === 'route') return (sc.routes || []).find((r) => r.id === id) || null;
    if (type === 'spotlight') return (sc.spotlights || []).find((sp) => sp.id === id) || null;
    if (type === 'linechart') return (sc.lineCharts || []).find((c) => c.id === id) || null;
    if (type === 'timeline') return (sc.timelines || []).find((t) => t.id === id) || null;
    if (type === 'piechart') return (sc.pieCharts || []).find((p) => p.id === id) || null;
    if (type === 'motionfx') return (sc.motionFx || []).find((m) => m.id === id) || null;
    if (type === 'social') return (sc.socialCards || []).find((s) => s.id === id) || null;
    if (type === 'censor') return (sc.censors || []).find((c) => c.id === id) || null;
    if (type === 'comparison') return (sc.comparisons || []).find((c) => c.id === id) || null;
    if (type === 'lowerthird') return (sc.lowerThirds || []).find((l) => l.id === id) || null;
    if (type === 'vectormap') return (sc.vectorMaps || []).find((m) => m.id === id) || null;
    return null;
  }

  function layerActionBtnsHtml(type, id, obj) {
    const isHidden = !!(obj && obj.hidden);
    const isLocked = !!(obj && obj.locked);
    return `
      <button data-ltype="${type}" data-lid="${id}" title="${isLocked ? 'Mở khóa lớp' : 'Khóa lớp (chống kéo nhầm)'}"
        class="layer-lock icon-btn-xs ${isLocked ? '!bg-amber-500/25 !text-amber-300' : 'text-zinc-500 hover:text-zinc-200'}">
        ${L.ico(isLocked ? 'lock' : 'lock_open', 'ic-xs')}
      </button>
      <button data-ltype="${type}" data-lid="${id}" title="${isHidden ? 'Hiện lớp' : 'Ẩn lớp'}"
        class="layer-hide icon-btn-xs ${isHidden ? '!bg-zinc-700 !text-zinc-400' : 'text-zinc-400 hover:text-zinc-100'}">
        ${L.ico(isHidden ? 'visibility_off' : 'visibility', 'ic-xs')}
      </button>
      <button data-ltype="${type}" data-lid="${id}" title="Xóa lớp"
        class="layer-del icon-btn-xs text-zinc-500 hover:!bg-red-500/25 hover:!text-red-300">
        ${L.ico('delete', 'ic-xs')}
      </button>
    `;
  }

  // Cập nhật nhãn phần tử cụ thể trên DOM mà không cần vẽ lại toàn bộ danh sách
  L.updateElementRowLabel = (id, newText) => {
    const row = document.querySelector(`.el-row[data-id="${id}"]`);
    if (!row) return;
    const titleSpan = row.querySelector('.truncate');
    if (!titleSpan) return;
    const icon = titleSpan.querySelector('.material-symbols-rounded');
    if (icon) {
      titleSpan.innerHTML = '';
      titleSpan.appendChild(icon);
      titleSpan.appendChild(document.createTextNode(' ' + newText));
    } else {
      titleSpan.textContent = newText;
    }
  };

  L.selectElement = (type, id, tab = null) => {
    L.state.selectedType = type;
    L.state.selectedId = id;
    let mobileRendered = false;
    if (tab) {
      L.state.activeTab = tab;
      if (window.innerWidth < 1024 && L.state.mobileDrawerOpen) {
        L.setMobileTab(tab, true);
        mobileRendered = tab !== 'layers';
      }
    }
    L.renderElementList();
    if (!mobileRendered) {
      L.renderTabsUI();
      L.renderInspector();
    }
    if (L.renderMiniTimeline) L.renderMiniTimeline();
    L.requestRender();
  };

  L.closeMobileSheet = () => {
    L.state.mobileDrawerOpen = false;
    const left = document.getElementById('leftSidebar');
    const right = document.getElementById('rightInspector');
    if (window.innerWidth < 1024 && left && right) {
      left.classList.add('mobile-hidden');
      right.classList.add('mobile-hidden');
    }
    document.querySelectorAll('.mob-tab').forEach((b) => {
      b.classList.remove('text-amber-400');
      b.classList.add('text-zinc-400');
    });
  };

  L.toggleMobileSheetHeight = () => {
    L.state.mobileSheetTall = !L.state.mobileSheetTall;
    const left = document.getElementById('leftSidebar');
    const right = document.getElementById('rightInspector');
    if (left) left.classList.toggle('sheet-tall', L.state.mobileSheetTall);
    if (right) right.classList.toggle('sheet-tall', L.state.mobileSheetTall);
    const iconName = L.state.mobileSheetTall ? 'expand_more' : 'expand_less';
    ['btnLeftSheetSize', 'btnRightSheetSize'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.innerHTML = L.ico(iconName, 'ic-sm');
    });
  };

  L.setMobileTab = (mtab, forceOpen = null) => {
    const isMobile = window.innerWidth < 1024;
    if (isMobile && forceOpen === null && L.state.mobileDrawerOpen && L.state.mobileTab === mtab) {
      L.closeMobileSheet();
      return;
    }

    L.state.mobileTab = mtab;
    L.state.mobileDrawerOpen = forceOpen !== null ? forceOpen : true;

    const left = document.getElementById('leftSidebar');
    const right = document.getElementById('rightInspector');
    const titleEl = document.getElementById('mobSheetTitle');
    const titles = {
      scene: 'Cài đặt Cảnh & Chuyển cảnh',
      image: 'Ảnh, Cắt xé & Vòng đời',
      red: 'Đường nối, Khoanh & Đồ họa VOX',
      text: 'Tiêu đề, Trích dẫn & Phụ đề'
    };

    if (isMobile && left && right) {
      if (!L.state.mobileDrawerOpen) {
        left.classList.add('mobile-hidden');
        right.classList.add('mobile-hidden');
      } else if (mtab === 'layers') {
        left.classList.remove('mobile-hidden');
        right.classList.add('mobile-hidden');
      } else {
        left.classList.add('mobile-hidden');
        right.classList.remove('mobile-hidden');
        L.state.activeTab = mtab;
        if (titleEl) titleEl.textContent = titles[mtab] || 'Chỉnh sửa';
        L.renderTabsUI();
        L.renderInspector();
      }
    }

    document.querySelectorAll('.mob-tab').forEach((b) => {
      const active = L.state.mobileDrawerOpen && b.dataset.mtab === mtab;
      b.classList.toggle('text-amber-400', active);
      b.classList.toggle('text-zinc-400', !active);
    });
  };

  L.syncRatioButtonsUI = () => {
    const is169 = L.state.width >= L.state.height;
    const b16 = document.getElementById('btnRatio169');
    const b916 = document.getElementById('btnRatio916');
    if (b16 && b916) {
      b16.classList.toggle('active', is169);
      b916.classList.toggle('active', !is169);
    }
    const m16 = document.getElementById('mobRatio169');
    const m916 = document.getElementById('mobRatio916');
    if (m16 && m916) {
      m16.className = is169
        ? 'py-2 rounded-lg bg-amber-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5'
        : 'py-2 rounded-lg bg-zinc-800 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-1.5';
      m916.className = !is169
        ? 'py-2 rounded-lg bg-amber-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5'
        : 'py-2 rounded-lg bg-zinc-800 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-1.5';
    }
  };

  L.setAspect = (w, h) => {
    if (L.state.width === w && L.state.height === h) return;
    const sx = w / L.state.width;
    const sy = h / L.state.height;
    const sr = Math.min(sx, sy);
    L.state.scenes.forEach((sc) => {
      if (typeof sc.focusX === 'number') sc.focusX = Math.round(sc.focusX * sx);
      if (typeof sc.focusY === 'number') sc.focusY = Math.round(sc.focusY * sy);
      (sc.cameraKeyframes || []).forEach((k) => {
        k.focusX = Math.round((k.focusX ?? L.state.width / 2) * sx);
        k.focusY = Math.round((k.focusY ?? L.state.height / 2) * sy);
      });
      if (sc.headline && typeof sc.headline === 'object') {
        if (typeof sc.headline.x === 'number') sc.headline.x = Math.round(sc.headline.x * sx);
        if (typeof sc.headline.y === 'number') sc.headline.y = Math.round(sc.headline.y * sy);
      }
      (sc.images || []).forEach((i) => {
        i.x = Math.round(i.x * sx);
        i.y = Math.round(i.y * sy);
        if (i.motion) {
          i.motion.dx = Math.round((i.motion.dx || 0) * sx);
          i.motion.dy = Math.round((i.motion.dy || 0) * sy);
        }
      });
      (sc.stickers || []).forEach((st) => { st.x = Math.round(st.x * sx); st.y = Math.round(st.y * sy); });
      (sc.quotes || []).forEach((q) => {
        q.x = Math.round(q.x * sx);
        q.y = Math.round(q.y * sy);
        if (q.boxWidth) q.boxWidth = Math.min(q.boxWidth, w - 40);
      });
      (sc.highlighters || []).forEach((hl) => {
        hl.x = Math.round(hl.x * sx);
        hl.y = Math.round(hl.y * sy);
        hl.w = Math.max(40, Math.round((hl.w || 280) * sx));
      });
      (sc.counters || []).forEach((cnt) => { cnt.x = Math.round(cnt.x * sx); cnt.y = Math.round(cnt.y * sy); });
      (sc.charts || []).forEach((ch) => {
        ch.x = Math.round(ch.x * sx);
        ch.y = Math.round(ch.y * sy);
        ch.w = Math.min(w - 40, Math.max(200, Math.round((ch.w || 480) * sx)));
        ch.h = Math.min(h - 60, Math.max(150, Math.round((ch.h || 290) * sy)));
      });
      (sc.nodes || []).forEach((n) => { n.x = Math.round(n.x * sx); n.y = Math.round(n.y * sy); });
      (sc.circles || []).forEach((c) => { c.x = Math.round(c.x * sx); c.y = Math.round(c.y * sy); c.r = Math.max(20, Math.round((c.r || 90) * sr)); });
      (sc.subtitles || []).forEach((s) => {
        s.x = Math.round(s.x * sx);
        s.y = Math.round(s.y * sy);
        if (s.boxWidth) s.boxWidth = Math.min(s.boxWidth, w - 40);
      });
      (sc.callouts || []).forEach((c) => {
        c.x1 = Math.round(c.x1 * sx); c.y1 = Math.round(c.y1 * sy);
        c.x2 = Math.round(c.x2 * sx); c.y2 = Math.round(c.y2 * sy);
        c.cx = Math.round(c.cx * sx); c.cy = Math.round(c.cy * sy);
      });
      (sc.routes || []).forEach((r) => {
        (r.points || []).forEach((p) => { p.x = Math.round(p.x * sx); p.y = Math.round(p.y * sy); });
      });
            (sc.lineCharts || []).forEach((lc) => {
        lc.x = Math.round(lc.x * sx);
        lc.y = Math.round(lc.y * sy);
        if (typeof lc.w === 'number') lc.w = Math.max(60, Math.round(lc.w * sx));
        if (typeof lc.h === 'number') lc.h = Math.max(60, Math.round(lc.h * sy));
      });
      (sc.timelines || []).forEach((t) => {
        t.x = Math.round(t.x * sx); t.y = Math.round(t.y * sy);
        if (t.w) t.w = Math.round(t.w * sx);
        if (t.h) t.h = Math.round(t.h * sy);
      });
      (sc.pieCharts || []).forEach((p) => {
        p.x = Math.round(p.x * sx); p.y = Math.round(p.y * sy);
        if (p.w) p.w = Math.round(p.w * sx);
        if (p.h) p.h = Math.round(p.h * sy);
      });
      (sc.motionFx || []).forEach((m) => {
        m.x = Math.round(m.x * sx); m.y = Math.round(m.y * sy);
        if (m.w) m.w = Math.round(m.w * sx);
        if (m.h) m.h = Math.round(m.h * sy);
      });
      (sc.socialCards || []).forEach((s) => {
        s.x = Math.round(s.x * sx); s.y = Math.round(s.y * sy);
        if (s.boxWidth) s.boxWidth = Math.min(s.boxWidth, w - 40);
      });
      (sc.censors || []).forEach((c) => {
        c.x = Math.round(c.x * sx); c.y = Math.round(c.y * sy);
        if (c.w) c.w = Math.round(c.w * sx); if (c.h) c.h = Math.round(c.h * sy);
      });
      (sc.comparisons || []).forEach((c) => {
        c.x = Math.round(c.x * sx); c.y = Math.round(c.y * sy);
        if (c.w) c.w = Math.round(c.w * sx); if (c.h) c.h = Math.round(c.h * sy);
      });
      (sc.lowerThirds || []).forEach((l) => {
        l.x = Math.round(l.x * sx); l.y = Math.round(l.y * sy);
      });
      (sc.vectorMaps || []).forEach((m) => {
        m.x = Math.round(m.x * sx); m.y = Math.round(m.y * sy);
        if (m.w) m.w = Math.round(m.w * sx); if (m.h) m.h = Math.round(m.h * sy);
      });
      (sc.spotlights || []).forEach((sp) => {
        sp.x = Math.round(sp.x * sx);
        sp.y = Math.round(sp.y * sy);
        if (typeof sp.w === 'number') sp.w = Math.max(40, Math.round(sp.w * sx));
        if (typeof sp.h === 'number') sp.h = Math.max(40, Math.round(sp.h * sy));
        if (typeof sp.panDx === 'number') sp.panDx = Math.round(sp.panDx * sx);
        if (typeof sp.panDy === 'number') sp.panDy = Math.round(sp.panDy * sy);
      });
    });
    L.state.width = w;
    L.state.height = h;
    if (L.clearAllBgCache) L.clearAllBgCache();
    else L.bgCacheMap.clear();
    L.commitHistory();
    L.syncRatioButtonsUI();
    L.renderInspector();
    L.requestRender();
    L.showToast(`Đã chuyển tỷ lệ ${w > h ? '16:9 Ngang' : '9:16 Dọc'}`);
  };

  L.clampSceneTimings = (sc) => {
    const d = Number(sc.duration) || 5;
    const fix = (o) => {
      if (!o) return;
      if (typeof o.startTime === 'number') o.startTime = Math.min(o.startTime, d);
      if (typeof o.midTime === 'number') o.midTime = Math.min(o.midTime, d);
      if (typeof o.exitTime === 'number') o.exitTime = Math.min(o.exitTime, d);
    };
    fix(sc.headline);
    (sc.images || []).forEach(fix);
    (sc.stickers || []).forEach(fix);
    (sc.quotes || []).forEach(fix);
    (sc.highlighters || []).forEach(fix);
    (sc.counters || []).forEach(fix);
    (sc.charts || []).forEach(fix);
    (sc.nodes || []).forEach(fix);
    (sc.connections || []).forEach(fix);
    (sc.circles || []).forEach(fix);
    (sc.subtitles || []).forEach(fix);
    (sc.callouts || []).forEach(fix); (sc.routes || []).forEach(fix);
    (sc.spotlights || []).forEach(fix);
    (sc.lineCharts || []).forEach(fix);
    (sc.timelines || []).forEach(fix);
    (sc.pieCharts || []).forEach(fix);
    (sc.motionFx || []).forEach(fix);
    (sc.socialCards || []).forEach(fix);
    (sc.censors || []).forEach(fix);
    (sc.comparisons || []).forEach(fix);
    (sc.lowerThirds || []).forEach(fix);
    (sc.vectorMaps || []).forEach(fix);
    (sc.cameraKeyframes || []).forEach((k) => {
      if (typeof k.time === 'number') k.time = Math.min(k.time, d);
    });
  };

  L.autoStaggerScene = (sc) => {
    const d = Number(sc.duration) || 5;
    const items = [
      ...(sc.images || []),
      ...(sc.quotes || []),
      ...(sc.highlighters || []),
      ...(sc.charts || []),
      ...(sc.counters || []),
      ...(sc.stickers || []),
      ...(sc.nodes || []),
      ...(sc.circles || []),
      ...(sc.subtitles || []),
      ...(sc.callouts || []), 
      ...(sc.routes || []),
      ...(sc.spotlights || []),
      ...(sc.lineCharts || []),
      ...(sc.timelines || []),
      ...(sc.pieCharts || []),
      ...(sc.motionFx || []),
      ...(sc.socialCards || []),
      ...(sc.censors || []),
      ...(sc.comparisons || []),
      ...(sc.lowerThirds || []),
      ...(sc.vectorMaps || []),
    ];
    const step = Math.min(0.65, (d * 0.65) / Math.max(1, items.length));
    let t = 0.25;
    items.forEach((it) => {
      it.startTime = +Math.min(d - 0.5, t).toFixed(1);
      t += step;
    });
    const nMap = new Map((sc.nodes || []).map((n) => [n.id, n]));
    (sc.connections || []).forEach((c) => {
      const a = nMap.get(c.from), b = nMap.get(c.to);
      const minT = Math.max(a?.startTime ?? 0, b?.startTime ?? 0) + 0.2;
      c.startTime = +Math.min(d - 0.3, minT).toFixed(1);
    });
    L.commitHistory();
    L.renderInspector();
    if (L.renderMiniTimeline) L.renderMiniTimeline();
    L.requestRender();
    L.showToast('Đã xếp kịch bản xuất hiện lần lượt');
  };

  // Nén ảnh đầu vào: dùng ObjectURL thay vì DataURL để tiết kiệm RAM và nạp nhanh hơn
  L.compressUploadedImage = (file, maxDim = 1920) => new Promise((resolve, reject) => {
    const tempUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight;
      if (Math.max(w, h) > maxDim) {
        const r = maxDim / Math.max(w, h);
        w = Math.round(w * r);
        h = Math.round(h * r);
      }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, w, h);

      const isPng = file.type === 'image/png' || file.type === 'image/webp' || /\.png$/i.test(file.name) || /\.webp$/i.test(file.name);
      let hasTransparency = false;
      if (isPng) {
        try {
          const probeW = Math.min(96, w);
          const probeH = Math.min(96, h);
          const probe = document.createElement('canvas');
          probe.width = probeW; probe.height = probeH;
          const pg = probe.getContext('2d', { willReadFrequently: true });
          pg.drawImage(img, 0, 0, probeW, probeH);
          const px = pg.getImageData(0, 0, probeW, probeH).data;
          for (let i = 3; i < px.length; i += 4) {
            if (px[i] < 245) { hasTransparency = true; break; }
          }
          probe.width = 0; probe.height = 0;
        } catch (_) {}
      }

      URL.revokeObjectURL(tempUrl);
      const mime = isPng ? 'image/png' : 'image/jpeg';
      const quality = isPng ? undefined : 0.92;

      c.toBlob(async (blob) => {
        c.width = 0; c.height = 0;
        if (!blob) {
          reject(new Error('Canvas toBlob failed'));
          return;
        }
        let assetId = null;
        if (L.storeImageBlobAsAsset) {
          assetId = await L.storeImageBlobAsAsset(blob);
        }
        const src = assetId && L.imageAssetUrls ? L.imageAssetUrls.get(assetId) : URL.createObjectURL(blob);
        resolve({
          assetId,
          src,
          name: file.name.replace(/\.[^.]+$/, ''),
          hasTransparency
        });
      }, mime, quality);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(tempUrl);
      reject(err);
    };
    img.src = tempUrl;
  });

  L.addImageObjectToScene = (source, name, frame = 'torn') => {
    const sc = L.getActiveScene();
    const offset = (sc.images.length % 5) * 28;
    let assetId = null;
    let src = null;

    if (typeof source === 'object' && source !== null) {
      assetId = source.assetId || null;
      src = source.src || null;
    } else if (typeof source === 'string') {
      if (source.startsWith('ast_')) assetId = source;
      else src = source;
    }

    const im = {
      id: L.uid('img'),
      name: name || 'Ảnh',
      assetId: assetId || null,
      src: assetId ? null : src,
      x: Math.round(L.state.width / 2 - 40 + offset),
      y: Math.round(L.state.height / 2 + offset * 0.6),
      scale: 0.85,
      rot: (sc.images.length % 2 === 0 ? -2 : 2),
      brightness: 100,
      contrast: 100,
      opacity: 100,
      flipX: false,
      frame,
      contourSize: 14,
      contourColor: '#f7f4ec',
      filters: { bw: false, crumple: false, stained: false, newspaper: false, noir: false },
      motion: { type: 'none', dx: 140, dy: 0 },
      anim: 'pop',
      startTime: 0.3,
      midEffect: 'none',
      midTime: +(sc.duration * 0.5).toFixed(1),
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };

    if (src && src.startsWith('data:') && L.storeImageDataUrlAsAsset) {
      L.storeImageDataUrlAsAsset(src).then((aid) => {
        if (aid) {
          const target = sc.images.find((i) => i.id === im.id);
          if (target) {
            target.assetId = aid;
            target.src = null;
          }
        }
      });
    }

    sc.images.push(im);
    L.commitHistory();
    L.selectElement('image', im.id, 'image');
    L.showToast(`Đã thêm: ${im.name}`);
  };

  L.copyImageToScene = (im, targetSceneIdx) => {
    const targetSc = L.state.scenes[targetSceneIdx];
    if (!im || !targetSc) return;
    const isSame = targetSceneIdx === L.state.activeSceneIdx;
    const copy = JSON.parse(JSON.stringify(im));
    copy.id = L.uid('img');
    copy.locked = false;
    if (isSame) {
      copy.x = Math.round(copy.x + 28);
      copy.y = Math.round(copy.y + 28);
    } else {
      const td = Number(targetSc.duration) || 6;
      if (typeof copy.startTime === 'number') copy.startTime = Math.min(copy.startTime, td);
      if (typeof copy.midTime === 'number') copy.midTime = Math.min(copy.midTime, td);
      if (typeof copy.exitTime === 'number') copy.exitTime = Math.min(copy.exitTime, td);
    }
    targetSc.images = targetSc.images || [];
    targetSc.images.push(copy);
    L.commitHistory();
    if (isSame) {
      L.selectElement('image', copy.id, 'image');
      L.showToast(`Đã nhân bản ảnh trong Cảnh ${targetSceneIdx + 1}`);
    } else {
      L.showToast(`Đã sao chép ảnh sang Cảnh ${targetSceneIdx + 1}`);
    }
  };

  L.addQuoteToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.quotes = sc.quotes || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const q = {
      id: L.uid('qt'),
      x: Math.round(W / 2),
      y: Math.round(H / 2),
      boxWidth: Math.min(620, W - 120),
      title: 'TRÍCH DẪN BÁO CHÍ',
      source: 'Nguồn: Báo cáo phân tích',
      body: 'Điểm mấu chốt nằm ở chỗ ==sự thay đổi nhỏ lặp lại liên tục== tạo nên hiệu ứng bùng nổ.',
      highlightColor: '#facc15',
      markAnim: 'wipe',
      style: 'paper',
      fontSize: 21,
      font: '"Playfair Display", "Be Vietnam Pro", serif',
      startTime: 0.4,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.quotes.push(q);
    L.commitHistory();
    L.selectElement('quote', q.id, 'text');
    L.showToast('Đã thêm trích dẫn báo chí');
  };

  L.addSubtitleToActiveScene = () => {
    const sc = L.getActiveScene();
    const newSub = {
      id: L.uid('sub'),
      text: 'Nhập phụ đề hoặc chú thích...',
      x: Math.round(L.state.width / 2),
      y: Math.round(L.state.height - 80 - (sc.subtitles.length % 3) * 45),
      boxWidth: Math.min(640, L.state.width - 80),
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
      startTime: 0.4,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.subtitles.push(newSub);
    L.commitHistory();
    L.selectElement('subtitle', newSub.id, 'text');
    L.showToast('Đã thêm phụ đề mới');
  };

  L.addNodeToActiveScene = () => {
    const sc = L.getActiveScene();
    const letter = String.fromCharCode(65 + (sc.nodes.length % 26));
    const node = {
      id: L.uid('n'),
      label: 'Điểm ' + letter,
      x: Math.round(L.state.width * (0.24 + (sc.nodes.length % 5) * 0.13)),
      y: Math.round(L.state.height * (0.35 + (sc.nodes.length % 3) * 0.14)),
      startTime: 0.5,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.nodes.push(node);
    L.commitHistory();
    L.selectElement('node', node.id, 'red');
    L.showToast(`Đã thêm điểm ghim ${letter}`);
  };

  L.addCircleToActiveScene = () => {
    const sc = L.getActiveScene();
    const cir = {
      id: L.uid('cir'),
      x: Math.round(L.state.width / 2),
      y: Math.round(L.state.height / 2),
      r: 95,
      startTime: 0.6,
      drawDuration: 0.55,
      color: '#ef4444',
      width: 5,
      style: 'hand',
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.circles.push(cir);
    L.commitHistory();
    L.selectElement('circle', cir.id, 'red');
    L.showToast('Đã thêm vòng khoanh đỏ');
  };

  L.addHighlighterToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.highlighters = sc.highlighters || [];
    const off = (sc.highlighters.length % 4) * 24;
    const h = {
      id: L.uid('hl'),
      x: Math.round(L.state.width / 2),
      y: Math.round(L.state.height / 2 - 20 + off),
      w: Math.min(340, L.state.width - 120),
      h: 42,
      rot: -1,
      color: '#facc15',
      opacity: 62,
      startTime: 0.6,
      drawDuration: 0.55,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.highlighters.push(h);
    L.commitHistory();
    L.selectElement('highlighter', h.id, 'red');
    L.showToast('Đã thêm vệt bút nhớ dòng');
  };

  L.addCounterToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.counters = sc.counters || [];
    const cnt = {
      id: L.uid('cnt'),
      x: Math.round(L.state.width / 2),
      y: Math.round(L.state.height / 2),
      startVal: 0,
      endVal: 1000000,
      prefix: '',
      suffix: '+',
      decimals: 0,
      label: 'LƯỢT XEM TRONG 24H',
      fontSize: 64,
      font: '"Oswald", sans-serif',
      color: '#f59e0b',
      bgStyle: 'dark',
      bgColor: '#09090b',
      startTime: 0.5,
      countDuration: 1.8,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.counters.push(cnt);
    L.commitHistory();
    L.selectElement('counter', cnt.id, 'red');
    L.showToast('Đã thêm số đếm tăng dần');
  };

  L.addChartToActiveScene = () => {
    const sc = L.getActiveScene();
    sc.charts = sc.charts || [];
    const ch = {
      id: L.uid('cht'),
      x: Math.round(L.state.width / 2),
      y: Math.round(L.state.height / 2 + 20),
      w: Math.min(480, L.state.width - 80),
      h: 290,
      title: 'TĂNG TRƯỞNG THEO NĂM',
      items: [
        { label: '2023', value: 32, color: '#38bdf8' },
        { label: '2024', value: 58, color: '#f59e0b' },
        { label: '2025', value: 84, color: '#10b981' },
        { label: '2026', value: 115, color: '#ef4444' }
      ],
      showValues: true,
      unit: '%',
      bgStyle: 'dark',
      bgColor: '#09090b',
      textColor: '#fafafa',
      startTime: 0.6,
      growDuration: 1.2,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.charts.push(ch);
    L.commitHistory();
    L.selectElement('chart', ch.id, 'red');
    L.showToast('Đã thêm biểu đồ cột');
  };

  L.addStickerToActiveScene = (kind = 'stamp', text = 'FAIL', color = '#ef4444') => {
    const sc = L.getActiveScene();
    sc.stickers = sc.stickers || [];
    const offset = (sc.stickers.length % 5) * 24;
    const st = {
      id: L.uid('stk'),
      kind,
      text,
      color,
      x: Math.round(L.state.width / 2 - 20 + offset),
      y: Math.round(L.state.height / 2 - 20 + offset),
      scale: 1,
      rot: kind === 'stamp' ? -12 : 0,
      opacity: 100,
      anim: kind === 'stamp' ? 'stamp' : 'pop',
      startTime: 0.6,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false
    };
    sc.stickers.push(st);
    L.commitHistory();
    L.selectElement('sticker', st.id, 'image');
    L.showToast(`Đã dán sticker: ${text}`);
  };

  L.duplicateScene = (idx) => {
    const copy = JSON.parse(JSON.stringify(L.state.scenes[idx]));
    copy.id = L.uid('sc');
    const remap = new Map();
   ['images', 'stickers', 'quotes', 'highlighters', 'counters', 'charts', 'nodes', 'circles', 'subtitles', 'callouts', 'routes', 'spotlights', 'lineCharts', 'timelines', 'pieCharts', 'motionFx', 'socialCards', 'censors', 'comparisons', 'lowerThirds', 'vectorMaps', 'cameraKeyframes'].forEach((k) => {
      (copy[k] || []).forEach((o) => {
        const nid = L.uid(k[0]);
        remap.set(o.id, nid);
        o.id = nid;
      });
    });
    (copy.connections || []).forEach((c) => {
      c.id = L.uid('c');
      c.from = remap.get(c.from) || c.from;
      c.to = remap.get(c.to) || c.to;
    });
    (copy.spotlights || []).forEach((sp) => {
      if (sp.targetKey && sp.targetKey.includes(':')) {
        const [t, oldId] = sp.targetKey.split(':');
        if (remap.has(oldId)) sp.targetKey = `${t}:${remap.get(oldId)}`;
      }
    });
    L.state.scenes.splice(idx + 1, 0, copy);
    L.state.activeSceneIdx = idx + 1;
    L.commitHistory();
    L.renderAllUI();
    L.requestRender();
    L.showToast('Đã nhân bản cảnh');
  };

  L.renderSceneList = () => {
    const wrap = document.getElementById('sceneList');
    if (!wrap) return;
    wrap.innerHTML = L.state.scenes.map((sc, idx) => {
      const active = idx === L.state.activeSceneIdx;
      const title = L.escapeHtml((sc.headline && sc.headline.text) ? sc.headline.text : `Cảnh ${idx + 1}`);
      const hasTrans = idx > 0 && sc.transition && sc.transition !== 'none';
      return `
        <div data-idx="${idx}" class="scene-card p-2 rounded-xl border cursor-pointer transition ${active ? 'bg-amber-500/15 border-amber-500/60' : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700'}">
          <div class="flex items-center justify-between gap-1">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-5 h-5 rounded-md text-[10px] font-extrabold flex items-center justify-center shrink-0 ${active ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-300'}">${idx + 1}</span>
              <span class="text-[11px] font-bold truncate ${active ? 'text-amber-200' : 'text-zinc-200'}">${title}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${hasTrans ? `<span title="Có hiệu ứng chuyển cảnh" class="text-sky-400 flex items-center">${L.ico('transition_fade', 'ic-xs')}</span>` : ''}
              <span class="text-[10px] font-mono text-zinc-400">${sc.duration}s</span>
            </div>
          </div>
          <div class="mt-1.5 flex items-center justify-end gap-1">
            <button data-act="play" data-idx="${idx}" title="Chạy riêng slide này" class="sc-act icon-btn-xs !bg-emerald-500/20 hover:!bg-emerald-500/35 !text-emerald-300">${L.ico('play_arrow', 'ic-xs filled')}</button>
            <button data-act="up" data-idx="${idx}" title="Đẩy lên" class="sc-act icon-btn-xs">${L.ico('keyboard_arrow_up', 'ic-sm')}</button>
            <button data-act="down" data-idx="${idx}" title="Đẩy xuống" class="sc-act icon-btn-xs">${L.ico('keyboard_arrow_down', 'ic-sm')}</button>
            <button data-act="dup" data-idx="${idx}" title="Nhân bản" class="sc-act icon-btn-xs">${L.ico('content_copy', 'ic-xs')}</button>
            <button data-act="del" data-idx="${idx}" title="Xóa cảnh" class="sc-act icon-btn-xs !bg-red-500/15 hover:!bg-red-500/30 !text-red-300">${L.ico('close', 'ic-xs')}</button>
          </div>
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('.scene-card').forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest('.sc-act')) return;
        const idx = parseInt(card.dataset.idx, 10);
        L.stopPlayback();
        L.state.activeSceneIdx = idx;
        L.state.currentTime = L.getSceneStartTime(idx);
        L.state.scrubPreview = false;
        L.state.pickingFocus = false;
        L.state.pickingKeyframeId = null;
        L.state.selectedType = 'scene';
        L.state.selectedId = null;
        L.renderAllUI();
        L.requestRender();
      };
    });

    wrap.querySelectorAll('.sc-act').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.idx, 10);
        const act = btn.dataset.act;
        if (act === 'play') {
          L.startPlayback(idx);
        } else if (act === 'up' && idx > 0) {
          [L.state.scenes[idx - 1], L.state.scenes[idx]] = [L.state.scenes[idx], L.state.scenes[idx - 1]];
          L.state.activeSceneIdx = idx - 1;
          L.commitHistory(); L.renderAllUI(); L.requestRender();
        } else if (act === 'down' && idx < L.state.scenes.length - 1) {
          [L.state.scenes[idx + 1], L.state.scenes[idx]] = [L.state.scenes[idx], L.state.scenes[idx + 1]];
          L.state.activeSceneIdx = idx + 1;
          L.commitHistory(); L.renderAllUI(); L.requestRender();
        } else if (act === 'dup') {
          L.duplicateScene(idx);
        } else if (act === 'del') {
          if (L.state.scenes.length <= 1) { L.showToast('Cần giữ lại ít nhất 1 cảnh'); return; }
          const removed = L.state.scenes.splice(idx, 1)[0];
          (removed.images || []).forEach((im) => {
            L.clearImageCacheForId(im.id);
            L.releaseRawIfUnused(im.assetId || im.src);
          });
          L.releaseRawIfUnused(removed.bgAssetId || removed.bgImage);
          L.state.activeSceneIdx = L.clamp(L.state.activeSceneIdx, 0, L.state.scenes.length - 1);
          L.commitHistory(); L.renderAllUI(); L.requestRender();
          L.showToast('Đã xóa cảnh');
        }
      };
    });
  };

  L.renderElementList = () => {
    const wrap = document.getElementById('elementList');
    if (!wrap) return;
    const sc = L.getActiveScene();
    const rows = [];

    if (sc.headline && sc.headline.text && sc.headline.text.trim()) {
      const hl = sc.headline;
      const sel = L.state.selectedType === 'headline';
      rows.push(`
        <div data-type="headline" data-id="headline" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${hl.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('title', 'ic-xs text-amber-400')} ${L.escapeHtml(hl.text)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('headline', 'headline', hl)}
          </div>
        </div>
      `);
    }

    for (let i = (sc.images || []).length - 1; i >= 0; i--) {
      const im = sc.images[i];
      const sel = L.state.selectedType === 'image' && L.state.selectedId === im.id;
      rows.push(`
        <div data-type="image" data-id="${im.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${im.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('image', 'ic-xs text-amber-400')} ${L.escapeHtml(im.name || 'Ảnh')}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            <button data-img-idx="${i}" data-dir="up" title="Đưa lên trên" class="layer-mv icon-btn-xs">${L.ico('keyboard_arrow_up', 'ic-xs')}</button>
            <button data-img-idx="${i}" data-dir="down" title="Đưa xuống dưới" class="layer-mv icon-btn-xs">${L.ico('keyboard_arrow_down', 'ic-xs')}</button>
            ${layerActionBtnsHtml('image', im.id, im)}
          </div>
        </div>
      `);
    }

    (sc.quotes || []).forEach((q, i) => {
      const sel = L.state.selectedType === 'quote' && L.state.selectedId === q.id;
      const lbl = q.title || q.body || `Trích dẫn #${i + 1}`;
      rows.push(`
        <div data-type="quote" data-id="${q.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${q.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('format_quote', 'ic-xs text-amber-300')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('quote', q.id, q)}
          </div>
        </div>
      `);
    });

    (sc.highlighters || []).forEach((h, i) => {
      const sel = L.state.selectedType === 'highlighter' && L.state.selectedId === h.id;
      rows.push(`
        <div data-type="highlighter" data-id="${h.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${h.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('ink_highlighter', 'ic-xs text-yellow-300')} Bút nhớ #${i + 1}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('highlighter', h.id, h)}
          </div>
        </div>
      `);
    });

    (sc.counters || []).forEach((cnt, i) => {
      const sel = L.state.selectedType === 'counter' && L.state.selectedId === cnt.id;
      const lbl = cnt.label || `${cnt.prefix || ''}${cnt.endVal ?? 0}${cnt.suffix || ''}` || `Số đếm #${i + 1}`;
      rows.push(`
        <div data-type="counter" data-id="${cnt.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${cnt.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('pin', 'ic-xs text-emerald-400')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('counter', cnt.id, cnt)}
          </div>
        </div>
      `);
    });

    (sc.charts || []).forEach((ch, i) => {
      const sel = L.state.selectedType === 'chart' && L.state.selectedId === ch.id;
      rows.push(`
        <div data-type="chart" data-id="${ch.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${ch.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('bar_chart', 'ic-xs text-sky-400')} ${L.escapeHtml(ch.title || `Biểu đồ #${i + 1}`)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('chart', ch.id, ch)}
          </div>
        </div>
      `);
    });

    (sc.stickers || []).forEach((st) => {
      const sel = L.state.selectedType === 'sticker' && L.state.selectedId === st.id;
      rows.push(`
        <div data-type="sticker" data-id="${st.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${st.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico(st.kind === 'stamp' ? 'approval' : 'mood', 'ic-xs text-amber-400')} ${L.escapeHtml(st.kind === 'stamp' ? `[${st.text}]` : st.text)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('sticker', st.id, st)}
          </div>
        </div>
      `);
    });

    (sc.nodes || []).forEach((n) => {
      const sel = L.state.selectedType === 'node' && L.state.selectedId === n.id;
      rows.push(`
        <div data-type="node" data-id="${n.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${n.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('push_pin', 'ic-xs text-red-400')} ${L.escapeHtml(n.label || 'Điểm ghim')}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('node', n.id, n)}
          </div>
        </div>
      `);
    });

    (sc.circles || []).forEach((c, i) => {
      const sel = L.state.selectedType === 'circle' && L.state.selectedId === c.id;
      rows.push(`
        <div data-type="circle" data-id="${c.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${c.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('radio_button_unchecked', 'ic-xs text-red-400')} Khoanh đỏ #${i + 1}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('circle', c.id, c)}
          </div>
        </div>
      `);
    });

    (sc.callouts || []).forEach((cl, i) => {
      const sel = L.state.selectedType === 'callout' && L.state.selectedId === cl.id;
      const lbl = cl.text || cl.label || `Chú thích #${i + 1}`;
      rows.push(`
        <div data-type="callout" data-id="${cl.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${cl.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('redo', 'ic-xs text-red-400')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('callout', cl.id, cl)}
          </div>
        </div>
      `);
    });

    (sc.routes || []).forEach((rt, i) => {
      const sel = L.state.selectedType === 'route' && L.state.selectedId === rt.id;
      const lbl = rt.label || rt.name || `Lộ trình #${i + 1}`;
      rows.push(`
        <div data-type="route" data-id="${rt.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${rt.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('alt_route', 'ic-xs text-red-400')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('route', rt.id, rt)}
          </div>
        </div>
      `);
    });

    (sc.spotlights || []).forEach((sp, i) => {
      const sel = L.state.selectedType === 'spotlight' && L.state.selectedId === sp.id;
      const lbl = sp.label || sp.name || `Đèn rọi #${i + 1}`;
      rows.push(`
        <div data-type="spotlight" data-id="${sp.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${sp.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('flare', 'ic-xs text-purple-300')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('spotlight', sp.id, sp)}
          </div>
        </div>
      `);
    });

        (sc.lineCharts || []).forEach((lc, i) => {
      const sel = L.state.selectedType === 'linechart' && L.state.selectedId === lc.id;
      const lbl = lc.title || lc.label || `Biểu đồ đường #${i + 1}`;
      rows.push(`
        <div data-type="linechart" data-id="${lc.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${lc.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('show_chart', 'ic-xs text-cyan-300')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('linechart', lc.id, lc)}
          </div>
        </div>
      `);
    });

    (sc.timelines || []).forEach((tl, i) => {
      const sel = L.state.selectedType === 'timeline' && L.state.selectedId === tl.id;
      const lbl = tl.title || tl.label || `Dòng thời gian #${i + 1}`;
      rows.push(`
        <div data-type="timeline" data-id="${tl.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${tl.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('linear_scale', 'ic-xs text-amber-300')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('timeline', tl.id, tl)}
          </div>
        </div>
      `);
    });
    (sc.pieCharts || []).forEach((p, idx) => {
      const sel = L.state.selectedType === 'piechart' && L.state.selectedId === p.id;
      const lbl = p.title || `Biểu đồ tròn #${idx + 1}`;
      rows.push(`
        <div data-type="piechart" data-id="${p.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${p.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('pie_chart', 'ic-xs text-emerald-400')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('piechart', p.id, p)}
          </div>
        </div>
      `);
    });

    (sc.motionFx || []).forEach((m, idx) => {
      const sel = L.state.selectedType === 'motionfx' && L.state.selectedId === m.id;
      const ico = m.kind === 'face_detect' ? 'face_retouching_natural' : 'radar';
      const colorCls = m.kind === 'face_detect' ? 'text-green-400' : 'text-rose-400';
      const lbl = m.label || (m.kind === 'face_detect' ? `Face Detect #${idx + 1}` : `Ripple #${idx + 1}`);
      rows.push(`
        <div data-type="motionfx" data-id="${m.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${m.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico(ico, 'ic-xs ' + colorCls)} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('motionfx', m.id, m)}
          </div>
        </div>
      `);
    });

    (sc.socialCards || []).forEach((s, idx) => {
      const sel = L.state.selectedType === 'social' && L.state.selectedId === s.id;
      const lbl = s.author || s.subreddit || `Bài đăng #${idx + 1}`;
      rows.push(`
        <div data-type="social" data-id="${s.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${s.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('forum', 'ic-xs text-sky-400')} ${L.escapeHtml(lbl)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('social', s.id, s)}
          </div>
        </div>
      `);
    });
    (sc.censors || []).forEach((c, idx) => {
      const sel = L.state.selectedType === 'censor' && L.state.selectedId === c.id;
      rows.push(`
        <div data-type="censor" data-id="${c.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${c.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('blur_on', 'ic-xs text-zinc-400')} Che mờ #${idx + 1}</span>
          <div class="flex items-center gap-0.5 shrink-0">${layerActionBtnsHtml('censor', c.id, c)}</div>
        </div>
      `);
    });
    (sc.comparisons || []).forEach((c, idx) => {
      const sel = L.state.selectedType === 'comparison' && L.state.selectedId === c.id;
      rows.push(`
        <div data-type="comparison" data-id="${c.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${c.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('compare', 'ic-xs text-amber-400')} So sánh #${idx + 1}</span>
          <div class="flex items-center gap-0.5 shrink-0">${layerActionBtnsHtml('comparison', c.id, c)}</div>
        </div>
      `);
    });
    (sc.lowerThirds || []).forEach((l, idx) => {
      const sel = L.state.selectedType === 'lowerthird' && L.state.selectedId === l.id;
      rows.push(`
        <div data-type="lowerthird" data-id="${l.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${l.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('badge', 'ic-xs text-emerald-400')} ${L.escapeHtml(l.title || `Lower Third #${idx + 1}`)}</span>
          <div class="flex items-center gap-0.5 shrink-0">${layerActionBtnsHtml('lowerthird', l.id, l)}</div>
        </div>
      `);
    });
    (sc.vectorMaps || []).forEach((m, idx) => {
      const sel = L.state.selectedType === 'vectormap' && L.state.selectedId === m.id;
      rows.push(`
        <div data-type="vectormap" data-id="${m.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${m.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('public', 'ic-xs text-sky-400')} ${L.escapeHtml(m.title || `Bản đồ #${idx + 1}`)}</span>
          <div class="flex items-center gap-0.5 shrink-0">${layerActionBtnsHtml('vectormap', m.id, m)}</div>
        </div>
      `);
    });
    (sc.subtitles || []).forEach((s, i) => {
      const sel = L.state.selectedType === 'subtitle' && L.state.selectedId === s.id;
      rows.push(`
        <div data-type="subtitle" data-id="${s.id}" class="el-row flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border cursor-pointer text-[11px] ${sel ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-bold' : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'} ${s.hidden ? 'opacity-45' : ''}">
          <span class="truncate flex items-center gap-1.5">${L.ico('subtitles', 'ic-xs text-sky-400')} ${L.escapeHtml(s.text || `Phụ đề #${i + 1}`)}</span>
          <div class="flex items-center gap-0.5 shrink-0">
            ${layerActionBtnsHtml('subtitle', s.id, s)}
          </div>
        </div>
      `);
    });

    wrap.innerHTML = rows.length ? rows.join('') : `<div class="text-[11px] text-zinc-500 text-center py-4">Chưa có thành phần nào trong cảnh.</div>`;

    wrap.querySelectorAll('.el-row').forEach((el) => {
      el.onclick = (e) => {
        if (e.target.closest('.layer-mv') || e.target.closest('.layer-lock') || e.target.closest('.layer-hide') || e.target.closest('.layer-del')) return;
        const t = el.dataset.type;
        const id = el.dataset.id;
        const tabMap = {
          headline: 'text',
          quote: 'text',
          social: 'text',
          image: 'image',
          sticker: 'image',
          highlighter: 'red',
          counter: 'red',
          chart: 'red',
          node: 'red',
          circle: 'red',
          callout: 'red',
          route: 'red',
          spotlight: 'red',
          linechart: 'red',
          timeline: 'red',
          piechart: 'red',
          motionfx: 'red',
          censor: 'red',
          comparison: 'red',
          lowerthird: 'text',
          vectormap: 'red',
          subtitle: 'text'
        };
        L.selectElement(t, id, tabMap[t] || 'scene');
      };
    });

    wrap.querySelectorAll('.layer-mv').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.imgIdx, 10);
        const dir = btn.dataset.dir;
        const arr = sc.images;
        if (dir === 'up' && idx < arr.length - 1) {
          [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
          L.commitHistory(); L.renderElementList(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        } else if (dir === 'down' && idx > 0) {
          [arr[idx], arr[idx - 1]] = [arr[idx - 1], arr[idx]];
          L.commitHistory(); L.renderElementList(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        }
      };
    });

    wrap.querySelectorAll('.layer-lock').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const target = findElementByTypeId(sc, btn.dataset.ltype, btn.dataset.lid);
        if (!target) return;
        target.locked = !target.locked;
        L.commitHistory();
        L.renderElementList();
        L.requestRender();
        L.showToast(target.locked ? 'Đã khóa lớp' : 'Đã mở khóa lớp');
      };
    });

    wrap.querySelectorAll('.layer-hide').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const target = findElementByTypeId(sc, btn.dataset.ltype, btn.dataset.lid);
        if (!target) return;
        target.hidden = !target.hidden;
        L.commitHistory();
        L.renderElementList();
        if (L.renderMiniTimeline) L.renderMiniTimeline();
        L.requestRender();
      };
    });

    wrap.querySelectorAll('.layer-del').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const type = btn.dataset.ltype;
        const id = btn.dataset.lid;
        const target = findElementByTypeId(sc, type, id);
        if (!target || blockIfLocked(target)) return;

        if (type === 'headline') {
          sc.headline.text = '';
        } else if (type === 'image') {
          sc.images = (sc.images || []).filter((i) => i.id !== id);
          if (L.clearImageCacheForId) L.clearImageCacheForId(id);
          if (L.releaseRawIfUnused) L.releaseRawIfUnused(target.assetId || target.src);
        } else if (type === 'node') {
          sc.nodes = (sc.nodes || []).filter((n) => n.id !== id);
          sc.connections = (sc.connections || []).filter((c) => c.from !== id && c.to !== id);
        } else {
          const arrMap = {
            sticker: 'stickers',
            quote: 'quotes',
            highlighter: 'highlighters',
            counter: 'counters',
            chart: 'charts',
            circle: 'circles',
            callout: 'callouts',
            route: 'routes',
            spotlight: 'spotlights',
            linechart: 'lineCharts',
            timeline: 'timelines',
            piechart: 'pieCharts',
            motionfx: 'motionFx',
            social: 'socialCards',
            censor: 'censors',
            comparison: 'comparisons',
            lowerthird: 'lowerThirds',
            vectormap: 'vectorMaps',
            subtitle: 'subtitles'
          };
          const key = arrMap[type];
          if (key && Array.isArray(sc[key])) {
            sc[key] = sc[key].filter((x) => x.id !== id);
          }
        }

        if (L.state.selectedType === type && L.state.selectedId === id) {
          L.state.selectedType = 'scene';
          L.state.selectedId = null;
        }
        L.commitHistory();
        if (type === 'headline') L.renderSceneList();
        L.renderElementList();
        L.renderInspector();
        if (L.renderMiniTimeline) L.renderMiniTimeline();
        L.requestRender();
        L.showToast('Đã xóa đối tượng');
      };
    });
  };

  L.renderTabsUI = () => {
    document.querySelectorAll('.insp-tab').forEach((b) => {
      const active = b.dataset.tab === L.state.activeTab;
      b.classList.toggle('border-amber-500', active);
      b.classList.toggle('text-amber-400', active);
      b.classList.toggle('border-transparent', !active);
      b.classList.toggle('text-zinc-400', !active);
    });
  };

  // Chụp khung hình hiện tại ra ảnh PNG Full HD (1920x1080 cho 16:9 hoặc 1080x1920 cho 9:16), ẩn toàn bộ khung chọn
  L.captureThumbnailPng = () => {
    const canvas = document.getElementById('stageCanvas');
    if (!canvas || !L.renderFrame || L.state.isExporting) return;
    const prevPickFoc = L.state.pickingFocus;
    const prevPickKf = L.state.pickingKeyframeId;
    const restoreState = () => {
      L.state.isExporting = false;
      L.state.pickingFocus = prevPickFoc;
      L.state.pickingKeyframeId = prevPickKf;
      if (L.clearAllProcessedImgCache) L.clearAllProcessedImgCache();
      L.renderFrame(1);
    };
    try {
      L.state.isExporting = true;
      L.state.pickingFocus = false;
      L.state.pickingKeyframeId = null;
      const scale = 1.5; // 1280x720 -> 1920x1080 | 720x1280 -> 1080x1920
      L.renderFrame(scale, { staticPng: true });
      canvas.toBlob((blob) => {
        restoreState();
        if (!blob) {
          L.showToast('Không thể tạo ảnh bìa PNG');
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `lathedo-thumbnail-canh-${L.state.activeSceneIdx + 1}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        L.showToast(`Đã lưu ảnh bìa PNG (${Math.round(L.state.width * scale)}×${Math.round(L.state.height * scale)})`);
      }, 'image/png');
    } catch (_) {
      restoreState();
      L.showToast('Lỗi khi chụp ảnh bìa PNG');
    }
  };

  // Render 4 tab trong bảng Inspector bên phải
  L.renderInspector = () => {
    const sc = L.getActiveScene();
    const body = document.getElementById('inspectorBody');
    if (!body) return;
    const dur = Number(sc.duration) || 6;

    // TAB 1: CẢNH
    if (L.state.activeTab === 'scene') {
      const transList = L.TRANSITIONS || [{ id: 'none', label: 'Cắt thẳng' }];
      const transDur = typeof sc.transitionDur === 'number' ? sc.transitionDur : 0.55;
      const fx = typeof sc.focusX === 'number' ? sc.focusX : Math.round(L.state.width / 2);
      const fy = typeof sc.focusY === 'number' ? sc.focusY : Math.round(L.state.height / 2);
      const fZoom = typeof sc.focusZoom === 'number' ? sc.focusZoom : 1.45;
      const isPickingFocus = !!L.state.pickingFocus;
      const safeOn = !!L.state.safeZone916;
      const isVertical = L.state.height > L.state.width;

      body.innerHTML = `
        <div class="space-y-3">
          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2.5">
           <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-amber-400 text-xs flex items-center gap-1.5">${L.ico('movie', 'ic-sm')} Cài Đặt Cảnh #${L.state.activeSceneIdx + 1}</span>
              <button id="btnSnapThumb" title="Chụp khung hình hiện tại ra ảnh bìa PNG Full HD (ẩn khung chọn)"
                class="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[10px] font-bold flex items-center gap-1">
                ${L.ico('photo_camera', 'ic-xs text-amber-300')} Ảnh bìa PNG
              </button>
            </div>
            <div>
              <div class="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
                <span>Thời lượng (giây)</span>
                <div class="flex items-center gap-1">
                  <input id="inpScDurNum" type="number" min="1" max="600" step="0.5" value="${dur}"
                    class="w-16 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-right font-mono text-amber-300 font-bold text-[11px]" />
                  <span class="text-[10px] text-zinc-500">s</span>
                </div>
              </div>
              <input id="rngScDur" type="range" min="1" max="${Math.max(120, Math.ceil(dur))}" step="0.5" value="${dur}" class="w-full" />
            </div>
            <div class="space-y-1.5">
              <label class="block text-[11px] text-zinc-400">Ảnh nền</label>
              <select id="selScAtm" class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs">
                ${L.ATMOSPHERES.map((a) => `<option value="${a.id}" ${sc.atmosphere === a.id ? 'selected' : ''}>${a.label}</option>`).join('')}
              </select>
              ${sc.atmosphere === 'custom_image' ? `
                <button id="btnPickBgImg" class="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5">
                  ${L.ico('add_photo_alternate', 'ic-sm')} ${(sc.bgAssetId || sc.bgImage) ? 'Đổi ảnh nền từ máy' : 'Chọn ảnh từ bộ nhớ'}
                </button>
              ` : ''}
            </div>
            <div class="space-y-1.5">
              <label class="block text-[11px] text-zinc-400">Chuyển động ống kính (Ken Burns)</label>
              <select id="selScCam" class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs">
                <option value="none" ${sc.camera === 'none' ? 'selected' : ''}>Đứng yên</option>
                <option value="zoom-in" ${sc.camera === 'zoom-in' ? 'selected' : ''}>Phóng to dần (Zoom In)</option>
                <option value="zoom-out" ${sc.camera === 'zoom-out' ? 'selected' : ''}>Thu nhỏ dần (Zoom Out)</option>
                <option value="pan-left" ${sc.camera === 'pan-left' ? 'selected' : ''}>Lướt sang trái (Pan Left)</option>
                <option value="pan-right" ${sc.camera === 'pan-right' ? 'selected' : ''}>Lướt sang phải (Pan Right)</option>
                <option value="keyframes" ${sc.camera === 'keyframes' ? 'selected' : ''}>Đa điểm dừng (Keyframes)</option>
              </select>
              ${sc.camera === 'keyframes' && L.renderCameraKeyframesPanel ? L.renderCameraKeyframesPanel(sc, dur) : (sc.camera && sc.camera !== 'none' ? `
                <div class="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-1.5">
                  <div class="flex items-center justify-between text-[10px]">
                    <span class="text-zinc-400">Tâm Zoom: <b class="font-mono text-cyan-300">(${fx}, ${fy})</b></span>
                    <button id="btnResetFocus" title="Đặt lại tâm về giữa khung" class="text-zinc-400 hover:text-zinc-200 underline">Về giữa</button>
                  </div>
                  <div>
                    <div class="flex justify-between text-[10px] text-zinc-400">
                      <span>Mức độ Focus sâu</span>
                      <b id="valFocusZoom" class="text-cyan-300">${Math.round(fZoom * 100)}%</b>
                    </div>
                    <input id="rngFocusZoom" type="range" min="1.1" max="2.8" step="0.05" value="${fZoom}" class="w-full" />
                  </div>
                  <button id="btnPickFocus" class="w-full py-1.5 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${isPickingFocus ? 'bg-cyan-500 text-zinc-950 border-cyan-300' : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/40 text-cyan-200'}">
                    ${L.ico('my_location', 'ic-sm')}
                    <span>${isPickingFocus ? 'Hãy bấm 1 điểm trên Canvas...' : 'Chọn tâm Zoom trên Canvas'}</span>
                  </button>
                </div>
              ` : '')}
            </div>
            <div class="pt-2 border-t border-zinc-800/80 space-y-2">
              <label class="block text-[11px] text-sky-300 font-semibold">Chuyển cảnh vào slide này (Transition)</label>
              <select id="selScTrans" class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs">
                ${transList.map((tr) => `<option value="${tr.id}" ${(sc.transition || 'none') === tr.id ? 'selected' : ''}>${tr.label}</option>`).join('')}
              </select>
              ${(sc.transition && sc.transition !== 'none') ? `
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời lượng chuyển cảnh</span><b id="valScTransDur" class="text-sky-300">${transDur.toFixed(2)}s</b></div>
                  <input id="rngScTransDur" type="range" min="0.2" max="1.5" step="0.05" value="${transDur}" class="w-full" />
                </div>
              ` : ''}
              ${L.state.activeSceneIdx === 0 ? `<div class="text-[10px] text-zinc-500">Hiệu ứng chuyển cảnh áp dụng từ Cảnh #2 trở đi khi phát toàn bộ video.</div>` : ''}
            </div>

            <div class="pt-2 border-t border-zinc-800/80 space-y-1.5">
              <label class="block text-[11px] text-amber-300 font-semibold">Chất liệu hạt toàn khung (6 FPS)</label>
              <select id="selGrainStyle" class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs">
                ${(L.GRAIN_STYLES || [{ id: 'none', label: 'Tắt' }]).map((gr) => `<option value="${gr.id}" ${(L.state.grainStyle || 'none') === gr.id ? 'selected' : ''}>${gr.label}</option>`).join('')}
              </select>
              ${(L.state.grainStyle && L.state.grainStyle !== 'none') ? `
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Cường độ hạt</span><b id="valGrainOpa" class="text-amber-300">${L.state.grainOpacity ?? 10}%</b></div>
                  <input id="rngGrainOpa" type="range" min="4" max="24" step="1" value="${L.state.grainOpacity ?? 10}" class="w-full" />
                </div>
              ` : ''}
            </div>

            ${L.renderChapterBarInspectorPanel ? L.renderChapterBarInspectorPanel(sc) : ''}

            <div class="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
              <div class="text-[10px]">
                <div class="font-semibold text-zinc-200">Vùng an toàn 9:16</div>
                <div class="text-zinc-500">${isVertical ? 'Khung dọc TikTok/Shorts' : 'Gợi ý dùng cho khung dọc 9:16'}</div>
              </div>
              <button id="btnToggleSafe916" class="px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition ${safeOn ? 'bg-rose-500/20 border-rose-500/50 text-rose-200' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'}">
                ${L.ico('grid_guides', 'ic-xs')}
                <span>${safeOn ? 'Đang bật' : 'Tắt'}</span>
              </button>
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-zinc-200 text-xs flex items-center gap-1.5">${L.ico('format_list_numbered', 'ic-sm text-amber-400')} Kịch Bản Xuất Hiện</span>
              <button id="btnAutoStagger" title="Xếp lần lượt tự động" class="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[10px] font-bold flex items-center gap-1">
                ${L.ico('bolt', 'ic-xs')} Xếp lần lượt
              </button>
            </div>
            <p class="text-[10px] text-zinc-400 leading-relaxed">
              Tự động phân bổ thời điểm bắt đầu nối tiếp nhau cho ảnh, trích dẫn, đồ họa VOX, sticker, điểm ghim, đường nối và chữ.
            </p>
            <div class="space-y-1 max-h-48 overflow-y-auto text-[10px]">
              ${[
                ...(sc.images || []).map((i) => ({ icon: 'image', name: i.name || 'Ảnh', t: i.startTime ?? 0 })),
                ...(sc.quotes || []).map((q, idx) => ({ icon: 'format_quote', name: q.title || `Trích dẫn #${idx + 1}`, t: q.startTime ?? 0 })),
                ...(sc.highlighters || []).map((h, idx) => ({ icon: 'ink_highlighter', name: `Bút nhớ #${idx + 1}`, t: h.startTime ?? 0 })),
                ...(sc.counters || []).map((c, idx) => ({ icon: 'pin', name: c.label || `Số đếm #${idx + 1}`, t: c.startTime ?? 0 })),
                ...(sc.charts || []).map((c, idx) => ({ icon: 'bar_chart', name: c.title || `Biểu đồ #${idx + 1}`, t: c.startTime ?? 0 })),
                ...(sc.stickers || []).map((st) => ({ icon: st.kind === 'stamp' ? 'approval' : 'mood', name: st.kind === 'stamp' ? `[${st.text}]` : st.text, t: st.startTime ?? 0 })),
                ...(sc.nodes || []).map((n) => ({ icon: 'push_pin', name: n.label || 'Ghim', t: n.startTime ?? 0 })),
                ...(sc.connections || []).map((c, idx) => ({ icon: 'timeline', name: `Đường nối #${idx + 1}`, t: c.startTime ?? 0 })),
               ...(sc.circles || []).map((c, idx) => ({ icon: 'radio_button_unchecked', name: `Khoanh #${idx + 1}`, t: c.startTime ?? 0 })),
                ...(sc.callouts || []).map((c, idx) => ({ icon: 'redo', name: c.label || `Mũi tên cong #${idx + 1}`, t: c.startTime ?? 0 })),
                ...(sc.routes || []).map((r, idx) => ({ icon: 'alt_route', name: r.name || `Lộ trình #${idx + 1}`, t: r.startTime ?? 0 })),
                ...(sc.spotlights || []).map((sp, idx) => ({ icon: 'flare', name: sp.name || `Đèn rọi #${idx + 1}`, t: sp.startTime ?? 0 })),
                ...(sc.lineCharts || []).map((lc, idx) => ({ icon: 'show_chart', name: lc.title || `Biểu đồ đường #${idx + 1}`, t: lc.startTime ?? 0 })),
                ...(sc.timelines || []).map((tl, idx) => ({ icon: 'linear_scale', name: tl.title || `Dòng thời gian #${idx + 1}`, t: tl.startTime ?? 0 })),
                ...(sc.pieCharts || []).map((p, idx) => ({ icon: 'pie_chart', name: p.title || `Biểu đồ tròn #${idx + 1}`, t: p.startTime ?? 0 })),
                ...(sc.motionFx || []).map((m, idx) => ({ icon: m.kind === 'face_detect' ? 'face_retouching_natural' : 'radar', name: m.label || (m.kind === 'face_detect' ? `Face Detect #${idx + 1}` : `Ripple #${idx + 1}`), t: m.startTime ?? 0 })),
                ...(sc.socialCards || []).map((s, idx) => ({ icon: 'forum', name: s.author || s.subreddit || `Bài đăng #${idx + 1}`, t: s.startTime ?? 0 })),
                ...(sc.subtitles || []).map((s, idx) => ({ icon: 'subtitles', name: s.text || `Phụ đề #${idx + 1}`, t: s.startTime ?? 0 }))
              ].sort((a, b) => a.t - b.t).map((it) => `
                <div class="flex items-center justify-between px-2 py-1 rounded bg-zinc-900/90 border border-zinc-800/80">
                  <span class="truncate flex items-center gap-1.5">${L.ico(it.icon, 'ic-xs text-zinc-400')} ${L.escapeHtml(it.name)}</span>
                  <span class="font-mono text-amber-400 shrink-0">${it.t.toFixed(1)}s</span>
                </div>
              `).join('') || '<div class="text-zinc-500 text-center py-2">Trống</div>'}
            </div>
          </div>
        </div>
      `;

      const applySceneDuration = (newDur, commit = false) => {
        const clamped = L.clamp(parseFloat(newDur) || 6, 1, 600);
        sc.duration = +clamped.toFixed(1);
        const rng = document.getElementById('rngScDur');
        const inp = document.getElementById('inpScDurNum');
        if (rng) {
          if (sc.duration > parseFloat(rng.max)) rng.max = String(Math.ceil(sc.duration));
          rng.value = String(sc.duration);
        }
        if (inp && document.activeElement !== inp) inp.value = String(sc.duration);
        const durBadge = document.querySelector(`.scene-card[data-idx="${L.state.activeSceneIdx}"] .font-mono`);
        if (durBadge) durBadge.textContent = sc.duration + 's';
        L.syncTimelineUI(true);
        if (commit) {
          L.clampSceneTimings(sc);
          L.renderSceneList();
          if (L.renderMiniTimeline) L.renderMiniTimeline();
          L.commitHistory();
        }
        L.requestRender();
      };
      document.getElementById('rngScDur').oninput = (e) => applySceneDuration(e.target.value, false);
      document.getElementById('rngScDur').onchange = (e) => applySceneDuration(e.target.value, true);
      const inpScDurNum = document.getElementById('inpScDurNum');
      if (inpScDurNum) {
        inpScDurNum.onchange = (e) => applySceneDuration(e.target.value, true);
      }

      const rngFocusZoom = document.getElementById('rngFocusZoom');
      if (rngFocusZoom) {
        rngFocusZoom.oninput = (e) => {
          sc.focusZoom = parseFloat(e.target.value);
          const lbl = document.getElementById('valFocusZoom');
          if (lbl) lbl.textContent = Math.round(sc.focusZoom * 100) + '%';
          L.requestRender();
        };
        rngFocusZoom.onchange = () => L.commitHistory();
      }
      document.getElementById('selScAtm').onchange = (e) => {
        sc.atmosphere = e.target.value;
        L.commitHistory();
        L.renderInspector();
        L.requestRender();
        if (sc.atmosphere === 'custom_image' && !sc.bgAssetId && !sc.bgImage) {
          const inpBg = document.getElementById('inpBgFile');
          if (inpBg) inpBg.click();
        }
      };
      const btnBg = document.getElementById('btnPickBgImg');
      if (btnBg) btnBg.onclick = () => document.getElementById('inpBgFile').click();
      document.getElementById('selScCam').onchange = (e) => {
        sc.camera = e.target.value;
        L.state.pickingFocus = false;
        L.state.pickingKeyframeId = null;
        if (sc.camera === 'keyframes' && L.ensureCameraKeyframes) L.ensureCameraKeyframes(sc);
        L.commitHistory();
        L.renderInspector();
        L.requestRender();
      };
      if (sc.camera === 'keyframes' && L.bindCameraKeyframesEvents) {
        L.bindCameraKeyframesEvents(sc, body);
      }
      const btnPickFoc = document.getElementById('btnPickFocus');
      if (btnPickFoc) {
        btnPickFoc.onclick = () => {
          L.state.pickingFocus = !L.state.pickingFocus;
          L.renderInspector();
          L.requestRender();
        };
      }
      const btnResetFoc = document.getElementById('btnResetFocus');
      if (btnResetFoc) {
        btnResetFoc.onclick = () => {
          sc.focusX = Math.round(L.state.width / 2);
          sc.focusY = Math.round(L.state.height / 2);
          L.state.pickingFocus = false;
          L.commitHistory();
          L.renderInspector();
          L.requestRender();
          L.showToast('Đã đặt tâm Camera về giữa khung');
        };
      }
      document.getElementById('selScTrans').onchange = (e) => {
        sc.transition = e.target.value;
        L.commitHistory();
        L.renderSceneList();
        L.renderInspector();
        L.requestRender();
      };
      if (document.getElementById('rngScTransDur')) {
        document.getElementById('rngScTransDur').oninput = (e) => {
          sc.transitionDur = parseFloat(e.target.value);
          document.getElementById('valScTransDur').textContent = sc.transitionDur.toFixed(2) + 's';
        };
        document.getElementById('rngScTransDur').onchange = () => L.commitHistory();
      }
      const btnSafe916 = document.getElementById('btnToggleSafe916');
      if (btnSafe916) {
        btnSafe916.onclick = () => {
          L.state.safeZone916 = !L.state.safeZone916;
          L.renderInspector();
          L.requestRender();
        };
      }
      const selGrain = document.getElementById('selGrainStyle');
      if (selGrain) {
        selGrain.onchange = (e) => {
          L.state.grainStyle = e.target.value;
          L.commitHistory(); L.renderInspector(); L.requestRender();
        };
      }
      const rngGrain = document.getElementById('rngGrainOpa');
      if (rngGrain) {
        rngGrain.oninput = (e) => {
          L.state.grainOpacity = parseInt(e.target.value, 10);
          document.getElementById('valGrainOpa').textContent = L.state.grainOpacity + '%';
          L.requestRender();
        };
        rngGrain.onchange = () => L.commitHistory();
      }
      if (L.bindChapterBarInspectorEvents) L.bindChapterBarInspectorEvents(sc);
      const btnSnap = document.getElementById('btnSnapThumb');
      if (btnSnap) btnSnap.onclick = L.captureThumbnailPng;
      document.getElementById('btnAutoStagger').onclick = () => L.autoStaggerScene(sc);
      return;
    }

    // TAB 2: ẢNH, CẮT XÉ, STICKER & VÒNG ĐỜI
    if (L.state.activeTab === 'image') {
      sc.stickers = sc.stickers || [];
      const stickerGalleryHtml = `
        <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
          <div class="font-bold text-amber-300 text-[11px] flex items-center gap-1.5">${L.ico('approval', 'ic-sm')} Sticker Con Dấu &amp; Cảm Xúc</div>
          <div class="grid grid-cols-4 gap-1 text-[9px] font-extrabold">
            ${L.STICKER_PRESETS.stamps.map((sp) => `
              <button data-stk-kind="stamp" data-stk-text="${L.escapeHtml(sp.text)}" data-stk-color="${sp.color}"
                class="add-stk-btn py-1 px-1 rounded border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 truncate"
                style="color:${sp.color};border-color:${sp.color}55;">[${L.escapeHtml(sp.text)}]</button>
            `).join('')}
          </div>
          <div class="grid grid-cols-6 gap-1">
            ${L.STICKER_PRESETS.emotions.map((em) => `
              <button data-stk-kind="emoji" data-stk-text="${em}" data-stk-color="#ffffff"
                class="add-stk-btn h-7 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-base flex items-center justify-center">${em}</button>
            `).join('')}
          </div>
        </div>
      `;

      const imgPackBarHtml = `
        <div class="grid grid-cols-2 gap-1.5">
          <button id="btnImportImgPack" title="Nhập ảnh đã xuất từ bản slide khác (hoặc lấy ảnh từ tệp dự án .json)" class="px-2 py-1.5 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[10px] font-semibold flex items-center justify-center gap-1">${L.ico('file_upload', 'ic-sm')} Nhập gói ảnh</button>
          <button id="btnExportImgPack" title="Xuất toàn bộ ảnh đã cắt/chỉnh sửa thành 1 tệp để tái sử dụng sau" class="px-2 py-1.5 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[10px] font-semibold flex items-center justify-center gap-1">${L.ico('collections', 'ic-sm')} Xuất gói ảnh</button>
        </div>
      `;

      const bindStickerAndPack = () => {
        body.querySelectorAll('.add-stk-btn').forEach((b) => {
          b.onclick = () => L.addStickerToActiveScene(b.dataset.stkKind, b.dataset.stkText, b.dataset.stkColor);
        });
        const btnImp = document.getElementById('btnImportImgPack');
        const btnExp = document.getElementById('btnExportImgPack');
        if (btnImp) btnImp.onclick = () => document.getElementById('inpImportImgPack')?.click();
        if (btnExp) btnExp.onclick = () => L.exportImagePack && L.exportImagePack(false);
      };

      const selStk = L.state.selectedType === 'sticker'
        ? sc.stickers.find((st) => st.id === L.state.selectedId) || null
        : null;

      if (selStk) {
        body.innerHTML = `
          <div class="space-y-3">
            <div class="grid grid-cols-2 gap-1.5">
              <button id="btnInspAddImg" class="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-semibold flex items-center justify-center gap-1">${L.ico('add_photo_alternate', 'ic-sm')} + Ảnh</button>
              <button id="btnInspAddCut2" class="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[10px] font-semibold flex items-center justify-center gap-1">${L.ico('content_cut', 'ic-sm')} + Cắt mới</button>
            </div>
            ${imgPackBarHtml}
            ${stickerGalleryHtml}

            <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-amber-500/40 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-amber-300 text-xs flex items-center gap-1.5">
                  ${L.ico(selStk.kind === 'stamp' ? 'approval' : 'mood', 'ic-sm')}
                  Đang sửa Sticker
                </span>
                <div class="flex items-center gap-1">
                  <button id="btnDupStk" title="Nhân bản sticker" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
                  <button id="btnDelStk" title="Xóa sticker" class="icon-btn-sm !bg-red-500/20 hover:!bg-red-500/35 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
                </div>
              </div>

              ${selStk.kind === 'stamp' ? `
                <div class="grid grid-cols-3 gap-1.5 items-center">
                  <input id="inpStkText" type="text" value="${L.escapeHtml(selStk.text || '')}" placeholder="Nội dung dấu..."
                    class="col-span-2 px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-bold uppercase text-white" />
                  <input id="inpStkColor" type="color" value="${selStk.color || '#ef4444'}" title="Màu con dấu" class="w-full h-8 rounded bg-transparent cursor-pointer" />
                </div>
              ` : ''}

              <div class="grid grid-cols-3 gap-1.5">
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ</span><b id="valStkScale" class="text-amber-300">${Math.round((selStk.scale || 1) * 100)}%</b></div>
                  <input id="rngStkScale" type="range" min="0.3" max="2.5" step="0.05" value="${selStk.scale || 1}" class="w-full" />
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Xoay</span><b id="valStkRot" class="text-amber-300">${selStk.rot || 0}°</b></div>
                  <input id="rngStkRot" type="range" min="-180" max="180" step="1" value="${selStk.rot || 0}" class="w-full" />
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Mờ</span><b id="valStkOpa">${selStk.opacity ?? 100}%</b></div>
                  <input id="rngStkOpa" type="range" min="15" max="100" step="5" value="${selStk.opacity ?? 100}" class="w-full" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block text-[10px] text-zinc-400">Bắt đầu</label>
                  <select id="selStkAnim" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                    <option value="stamp" ${selStk.anim === 'stamp' ? 'selected' : ''}>Đóng dấu mạnh (Stamp)</option>
                    <option value="pop" ${selStk.anim === 'pop' ? 'selected' : ''}>Bật nảy (Pop)</option>
                    <option value="drop_bounce" ${selStk.anim === 'drop_bounce' ? 'selected' : ''}>Thả rơi nảy</option>
                    <option value="fade" ${selStk.anim === 'fade' ? 'selected' : ''}>Hiện dần</option>
                    <option value="none" ${selStk.anim === 'none' ? 'selected' : ''}>Hiện ngay</option>
                  </select>
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valStkStart">${(selStk.startTime ?? 0).toFixed(1)}s</b></div>
                  <input id="rngStkStart" type="range" min="0" max="${dur}" step="0.1" value="${selStk.startTime ?? 0}" class="w-full" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block text-[10px] text-zinc-400">Kết thúc</label>
                  <select id="selStkExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                    ${exitEffectOptionsHtml(selStk.exitEffect || 'none')}
                  </select>
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valStkExit">${(selStk.exitTime ?? dur).toFixed(1)}s</b></div>
                  <input id="rngStkExit" type="range" min="0" max="${dur}" step="0.1" value="${selStk.exitTime ?? dur}" class="w-full" />
                </div>
              </div>
            </div>
          </div>
        `;

        document.getElementById('btnInspAddImg').onclick = () => document.getElementById('inpImgFiles').click();
        document.getElementById('btnInspAddCut2').onclick = () => document.getElementById('inpCutoutFile').click();
        bindStickerAndPack();

        document.getElementById('btnDupStk').onclick = () => {
          const copy = JSON.parse(JSON.stringify(selStk));
          copy.id = L.uid('stk');
          copy.locked = false;
          copy.x += 26; copy.y += 26;
          sc.stickers.push(copy);
          L.commitHistory();
          L.selectElement('sticker', copy.id, 'image');
          L.showToast('Đã nhân bản sticker');
        };
        document.getElementById('btnDelStk').onclick = () => {
          if (blockIfLocked(selStk)) return;
          sc.stickers = sc.stickers.filter((st) => st.id !== selStk.id);
          L.state.selectedType = 'scene'; L.state.selectedId = null;
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
        if (document.getElementById('inpStkText')) {
          document.getElementById('inpStkText').oninput = (e) => {
            selStk.text = e.target.value;
            L.updateElementRowLabel(selStk.id, `[${selStk.text}]`);
            L.requestRender();
          };
          document.getElementById('inpStkText').onchange = () => L.commitHistory();
          document.getElementById('inpStkColor').oninput = (e) => { selStk.color = e.target.value; L.requestRender(); };
          document.getElementById('inpStkColor').onchange = () => L.commitHistory();
        }
        document.getElementById('rngStkScale').oninput = (e) => { selStk.scale = parseFloat(e.target.value); document.getElementById('valStkScale').textContent = Math.round(selStk.scale * 100) + '%'; L.requestRender(); };
        document.getElementById('rngStkScale').onchange = () => L.commitHistory();
        document.getElementById('rngStkRot').oninput = (e) => { selStk.rot = parseInt(e.target.value, 10); document.getElementById('valStkRot').textContent = selStk.rot + '°'; L.requestRender(); };
        document.getElementById('rngStkRot').onchange = () => L.commitHistory();
        document.getElementById('rngStkOpa').oninput = (e) => { selStk.opacity = parseInt(e.target.value, 10); document.getElementById('valStkOpa').textContent = selStk.opacity + '%'; L.requestRender(); };
        document.getElementById('rngStkOpa').onchange = () => L.commitHistory();
        document.getElementById('selStkAnim').onchange = (e) => { selStk.anim = e.target.value; L.commitHistory(); L.requestRender(); };
        document.getElementById('rngStkStart').oninput = (e) => { selStk.startTime = parseFloat(e.target.value); document.getElementById('valStkStart').textContent = selStk.startTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngStkStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('selStkExit').onchange = (e) => { selStk.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
        document.getElementById('rngStkExit').oninput = (e) => { selStk.exitTime = parseFloat(e.target.value); document.getElementById('valStkExit').textContent = selStk.exitTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngStkExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        return;
      }

      const selImg = (sc.images || []).find((i) => i.id === L.state.selectedId) || sc.images[sc.images.length - 1] || null;
      if (selImg && L.state.selectedType !== 'image') {
        L.state.selectedType = 'image';
        L.state.selectedId = selImg.id;
      }

      if (!selImg) {
        body.innerHTML = `
          <div class="space-y-3">
            <div class="grid grid-cols-2 gap-2">
              <button id="btnInspAddImg" class="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-1.5">${L.ico('add_photo_alternate', 'ic-md')} Thêm Ảnh</button>
              <button id="btnInspAddCut" class="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5">${L.ico('content_cut', 'ic-md')} Cắt Xé Mới</button>
            </div>
            ${imgPackBarHtml}
            ${stickerGalleryHtml}
            <div class="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 text-center text-zinc-400 text-xs">
              Chưa có ảnh trong cảnh này. Hãy thêm ảnh, nhập gói ảnh đã lưu, cắt xé nhân vật hoặc dán sticker ở trên.
            </div>
          </div>
        `;
        document.getElementById('btnInspAddImg').onclick = () => document.getElementById('inpImgFiles').click();
        document.getElementById('btnInspAddCut').onclick = () => document.getElementById('inpCutoutFile').click();
        bindStickerAndPack();
        return;
      }

      const f = selImg.filters || {};
      const mot = selImg.motion || { type: 'none', dx: 120, dy: 0 };

      body.innerHTML = `
        <div class="space-y-3">
          <div class="grid grid-cols-3 gap-1.5">
            <button id="btnInspAddImg" title="Thêm ảnh mới" class="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-semibold flex items-center justify-center gap-1">${L.ico('add_photo_alternate', 'ic-sm')} Ảnh</button>
            <button id="btnInspAddCut2" title="Tải ảnh mới và cắt xé" class="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[10px] font-semibold flex items-center justify-center gap-1">${L.ico('content_cut', 'ic-sm')} Cắt mới</button>
            <button id="btnCutThisImg" title="Cắt xé ảnh đang chọn" class="px-2 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/50 text-amber-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('crop', 'ic-sm')} Cắt này</button>
          </div>
          ${imgPackBarHtml}
          ${stickerGalleryHtml}

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-amber-300 truncate flex items-center gap-1.5">${L.ico('image', 'ic-sm')} ${L.escapeHtml(selImg.name || 'Ảnh')}</span>
              <div class="flex items-center gap-1 shrink-0">
                <button id="btnExportImgPng" title="Xuất riêng ảnh này ra tệp PNG trong suốt để dùng lại" class="px-2 h-6 rounded-md bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1">${L.ico('download', 'ic-xs')} PNG</button>
                <button id="btnDelImg" title="Xóa ảnh" class="icon-btn-sm !bg-red-500/20 hover:!bg-red-500/35 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
              </div>
            </div>
            <div class="grid grid-cols-4 gap-1">
              <button id="btnLayTop" title="Đưa lên đầu cùng" class="py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('vertical_align_top', 'ic-sm')}</button>
              <button id="btnLayUp" title="Đưa lên 1 lớp" class="py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('arrow_upward', 'ic-sm')}</button>
              <button id="btnLayDown" title="Đưa xuống 1 lớp" class="py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('arrow_downward', 'ic-sm')}</button>
              <button id="btnLayBot" title="Đưa xuống đáy cùng" class="py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('vertical_align_bottom', 'ic-sm')}</button>
            </div>
            <div class="pt-1.5 border-t border-zinc-800/80 space-y-1.5">
              <button id="btnDupImgHere" title="Nhân bản ảnh vào cảnh hiện tại" class="w-full py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[11px] font-semibold flex items-center justify-center gap-1.5">
                ${L.ico('content_copy', 'ic-sm')} Nhân bản vào cảnh hiện tại
              </button>
              <div class="flex items-center gap-1.5">
                <select id="selCopyImgTarget" class="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px]">
                  ${L.state.scenes.map((sItem, sIdx) => {
                    const scTitle = (sItem.headline && sItem.headline.text) ? sItem.headline.text.slice(0, 22) : `Cảnh ${sIdx + 1}`;
                    const defIdx = L.state.scenes.length > 1 ? ((L.state.activeSceneIdx + 1) % L.state.scenes.length) : 0;
                    return `<option value="${sIdx}" ${sIdx === defIdx ? 'selected' : ''}>Cảnh ${sIdx + 1}${sIdx === L.state.activeSceneIdx ? ' (Hiện tại)' : ''}: ${L.escapeHtml(scTitle)}</option>`;
                  }).join('')}
                </select>
                <button id="btnCopyImgToScene" title="Chép ảnh sang cảnh đã chọn" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-bold flex items-center gap-1">
                  ${L.ico('drive_file_move', 'ic-sm')} Chép sang
                </button>
              </div>
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Thu phóng</span><b id="valImgScale" class="text-amber-300">${Math.round((selImg.scale || 1) * 100)}%</b></div>
                <input id="rngImgScale" type="range" min="0.2" max="2.5" step="0.02" value="${selImg.scale || 1}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Góc xoay</span><b id="valImgRot" class="text-amber-300">${selImg.rot || 0}°</b></div>
                <input id="rngImgRot" type="range" min="-180" max="180" step="1" value="${selImg.rot || 0}" class="w-full" />
              </div>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Sáng</span><b id="valImgBri">${selImg.brightness ?? 100}%</b></div>
                <input id="rngImgBri" type="range" min="40" max="170" step="5" value="${selImg.brightness ?? 100}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Tương phản</span><b id="valImgCon">${selImg.contrast ?? 100}%</b></div>
                <input id="rngImgCon" type="range" min="40" max="180" step="5" value="${selImg.contrast ?? 100}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Độ mờ</span><b id="valImgOpa">${selImg.opacity ?? 100}%</b></div>
                <input id="rngImgOpa" type="range" min="10" max="100" step="2" value="${selImg.opacity ?? 100}" class="w-full" />
              </div>
            </div>
            <button id="btnImgFlip" class="w-full py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold flex items-center justify-center gap-1.5">
              ${L.ico('flip', 'ic-sm')} Lật ngang (${selImg.flipX ? 'Đang lật' : 'Bình thường'})
            </button>
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div>
              <label class="block text-[10px] text-zinc-400 mb-1">Khung &amp; Vật liệu dán</label>
              <select id="selImgFrame" class="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs">
                <option value="none" ${selImg.frame === 'none' ? 'selected' : ''}>Không khung (Trong suốt / Cutout)</option>
                <option value="contour_torn" ${selImg.frame === 'contour_torn' ? 'selected' : ''}>Viền xé giấy theo dáng (Ảnh tách nền)</option>
                <option value="torn" ${selImg.frame === 'torn' ? 'selected' : ''}>Khung giấy xé vuông (Torn Paper)</option>
                <option value="polaroid" ${selImg.frame === 'polaroid' ? 'selected' : ''}>Khung Polaroid cổ điển</option>
                <option value="tape" ${selImg.frame === 'tape' ? 'selected' : ''}>Dán băng dính mờ (Masking Tape)</option>
                <option value="staple" ${selImg.frame === 'staple' ? 'selected' : ''}>Ghim bấm kim loại (Staples)</option>
                <option value="pin" ${selImg.frame === 'pin' ? 'selected' : ''}>Đinh ghim đỏ (Pushpin)</option>
              </select>
            </div>
            ${selImg.frame === 'none' ? `
              <button id="btnQuickContourTorn" class="w-full py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5">
                ${L.ico('auto_fix_high', 'ic-sm')} Thêm viền xé giấy theo dáng đối tượng
              </button>
            ` : ''}
            ${selImg.frame === 'contour_torn' ? `
              <div class="p-2 rounded-lg bg-zinc-900/90 border border-amber-500/30 space-y-2">
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Độ dày viền giấy</span><b id="valContourSize" class="text-amber-300">${selImg.contourSize ?? 14}px</b></div>
                  <input id="rngContourSize" type="range" min="4" max="28" step="1" value="${selImg.contourSize ?? 14}" class="w-full" />
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[10px] text-zinc-400">Màu viền giấy:</span>
                  <div class="flex items-center gap-1.5">
                    ${['#f7f4ec', '#ffffff', '#efe2c3', '#ef4444', '#f59e0b'].map((col) => `
                      <button data-ctcol="${col}" title="${col}" class="ct-col-btn w-5 h-5 rounded-full border ${(selImg.contourColor || '#f7f4ec') === col ? 'border-2 border-amber-400 scale-110' : 'border-zinc-600'}" style="background:${col};"></button>
                    `).join('')}
                    <input id="inpContourColor" type="color" value="${selImg.contourColor || '#f7f4ec'}" title="Màu viền tùy chỉnh" class="w-6 h-6 rounded bg-transparent cursor-pointer" />
                  </div>
                </div>
              </div>
            ` : ''}
            <div class="grid grid-cols-2 gap-1.5 text-[11px]">
              <label class="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-900 border border-zinc-800 cursor-pointer"><input id="chkFbw" type="checkbox" ${f.bw ? 'checked' : ''}> Đen trắng</label>
              <label class="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-900 border border-zinc-800 cursor-pointer"><input id="chkFcr" type="checkbox" ${f.crumple ? 'checked' : ''}> Nhàu nát</label>
              <label class="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-900 border border-zinc-800 cursor-pointer"><input id="chkFst" type="checkbox" ${f.stained ? 'checked' : ''}> Ố vàng / Cà phê</label>
              <label class="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-900 border border-zinc-800 cursor-pointer"><input id="chkFnp" type="checkbox" ${f.newspaper ? 'checked' : ''}> Giấy báo cũ</label>
              <label class="flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-900 border border-zinc-800 cursor-pointer col-span-2"><input id="chkFno" type="checkbox" ${f.noir ? 'checked' : ''}> Bụi xước Film Noir</label>
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <label class="text-[10px] font-bold text-zinc-300 flex items-center gap-1">${L.ico('animation', 'ic-sm text-amber-400')} Chuyển động nhân vật</label>
            <select id="selImgMot" class="w-full px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs">
              <option value="none" ${mot.type === 'none' ? 'selected' : ''}>Đứng yên</option>
              <option value="stopmotion" ${mot.type === 'stopmotion' ? 'selected' : ''}>Lắc giấy Stop-Motion (5 FPS)</option>
              <option value="float" ${mot.type === 'float' ? 'selected' : ''}>Bồng bềnh nhẹ</option>
              <option value="move" ${mot.type === 'move' ? 'selected' : ''}>Di chuyển A → B</option>
              <option value="move_stopmotion" ${mot.type === 'move_stopmotion' ? 'selected' : ''}>Di chuyển A → B + Lắc Stop-Motion</option>
            </select>
            ${(mot.type === 'move' || mot.type === 'move_stopmotion') ? `
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Dịch X</span><b id="valMotDx">${mot.dx || 0}px</b></div>
                  <input id="rngMotDx" type="range" min="-600" max="600" step="10" value="${mot.dx || 0}" class="w-full" />
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Dịch Y</span><b id="valMotDy">${mot.dy || 0}px</b></div>
                  <input id="rngMotDy" type="range" min="-400" max="400" step="10" value="${mot.dy || 0}" class="w-full" />
                </div>
              </div>
            ` : ''}
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div class="text-[10px] font-bold text-amber-300 flex items-center gap-1">${L.ico('auto_awesome', 'ic-sm')} Vòng Đời &amp; Kịch Bản</div>
            <div class="grid grid-cols-3 gap-1 text-[10px]">
              <button id="btnPreDead" title="Chuyển đen trắng + dấu X đỏ + mờ dần" class="py-1 rounded bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 font-semibold">Đã chết</button>
              <button id="btnPreKick" title="Bị đá văng khỏi khung hình" class="py-1 rounded bg-zinc-800 hover:bg-zinc-700 font-semibold">Đá văng</button>
              <button id="btnPreFade" title="Hiện lên rồi mờ dần" class="py-1 rounded bg-zinc-800 hover:bg-zinc-700 font-semibold">Hiện→Mờ</button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] text-zinc-400">Bắt đầu</label>
                <select id="selImgAnim" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  <option value="pop" ${selImg.anim === 'pop' ? 'selected' : ''}>Bật nảy (Pop)</option>
                  <option value="stamp" ${selImg.anim === 'stamp' ? 'selected' : ''}>Đóng dấu mạnh (Stamp)</option>
                  <option value="spin_in" ${selImg.anim === 'spin_in' ? 'selected' : ''}>Cuộn tròn xoay vào</option>
                  <option value="unroll" ${selImg.anim === 'unroll' ? 'selected' : ''}>Cuộn mở giấy</option>
                  <option value="smooth_wipe" ${selImg.anim === 'smooth_wipe' ? 'selected' : ''}>Vuốt phẳng dán giấy</option>
                  <option value="flip_in" ${selImg.anim === 'flip_in' ? 'selected' : ''}>Lật giấy 3D</option>
                  <option value="drop_bounce" ${selImg.anim === 'drop_bounce' ? 'selected' : ''}>Thả rơi nảy</option>
                  <option value="fade" ${selImg.anim === 'fade' ? 'selected' : ''}>Hiện dần (Fade)</option>
                  <option value="slide" ${selImg.anim === 'slide' ? 'selected' : ''}>Trượt lên</option>
                  <option value="slide_down" ${selImg.anim === 'slide_down' ? 'selected' : ''}>Trượt xuống</option>
                  <option value="slide_left" ${selImg.anim === 'slide_left' ? 'selected' : ''}>Trượt từ phải sang</option>
                  <option value="slide_right" ${selImg.anim === 'slide_right' ? 'selected' : ''}>Trượt từ trái sang</option>
                  <option value="none" ${selImg.anim === 'none' ? 'selected' : ''}>Hiện ngay</option>
                </select>
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valImgStart">${(selImg.startTime ?? 0).toFixed(1)}s</b></div>
                <input id="rngImgStart" type="range" min="0" max="${dur}" step="0.1" value="${selImg.startTime ?? 0}" class="w-full" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] text-zinc-400">Biến đổi giữa cảnh</label>
                <select id="selImgMid" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  <option value="none" ${(selImg.midEffect || 'none') === 'none' ? 'selected' : ''}>Không</option>
                  <option value="to_bw" ${selImg.midEffect === 'to_bw' ? 'selected' : ''}>Chuyển đen trắng</option>
                  <option value="dead_x" ${selImg.midEffect === 'dead_x' ? 'selected' : ''}>Đen trắng + Dấu X đỏ</option>
                  <option value="dim" ${selImg.midEffect === 'dim' ? 'selected' : ''}>Làm mờ tối xuống</option>
                  <option value="pop" ${selImg.midEffect === 'pop' ? 'selected' : ''}>Nhấn mạnh phóng nhẹ</option>
                </select>
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Mốc giữa</span><b id="valImgMid">${(selImg.midTime ?? dur * 0.5).toFixed(1)}s</b></div>
                <input id="rngImgMid" type="range" min="0" max="${dur}" step="0.1" value="${selImg.midTime ?? dur * 0.5}" class="w-full" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] text-zinc-400">Kết thúc</label>
                <select id="selImgExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  ${exitEffectOptionsHtml(selImg.exitEffect || 'none')}
                </select>
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valImgExit">${(selImg.exitTime ?? dur).toFixed(1)}s</b></div>
                <input id="rngImgExit" type="range" min="0" max="${dur}" step="0.1" value="${selImg.exitTime ?? dur}" class="w-full" />
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btnInspAddImg').onclick = () => document.getElementById('inpImgFiles').click();
      document.getElementById('btnInspAddCut2').onclick = () => document.getElementById('inpCutoutFile').click();
      document.getElementById('btnCutThisImg').onclick = () => {
        const rawRef = selImg.assetId || selImg.src;
        const realSrc = L.resolveImageSource ? L.resolveImageSource(rawRef) : rawRef;
        L.openCutoutStudio(realSrc, selImg.id);
      };
      bindStickerAndPack();

      const btnExpPng = document.getElementById('btnExportImgPng');
      if (btnExpPng) btnExpPng.onclick = () => L.exportSingleImagePng && L.exportSingleImagePng(selImg);

      document.getElementById('btnDelImg').onclick = () => {
        if (blockIfLocked(selImg)) return;
        sc.images = sc.images.filter((i) => i.id !== selImg.id);
        L.clearImageCacheForId(selImg.id);
        L.releaseRawIfUnused(selImg.assetId || selImg.src);
        L.state.selectedType = 'scene'; L.state.selectedId = null;
        L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };

      const moveLayer = (targetIdx) => {
        const idx = sc.images.findIndex((i) => i.id === selImg.id);
        if (idx < 0) return;
        const [item] = sc.images.splice(idx, 1);
        sc.images.splice(L.clamp(targetIdx, 0, sc.images.length), 0, item);
        L.commitHistory(); L.renderElementList(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
      };
      document.getElementById('btnLayTop').onclick = () => moveLayer(sc.images.length);
      document.getElementById('btnLayUp').onclick = () => moveLayer(sc.images.findIndex((i) => i.id === selImg.id) + 1);
      document.getElementById('btnLayDown').onclick = () => moveLayer(sc.images.findIndex((i) => i.id === selImg.id) - 1);
      document.getElementById('btnLayBot').onclick = () => moveLayer(0);
      document.getElementById('btnDupImgHere').onclick = () => L.copyImageToScene(selImg, L.state.activeSceneIdx);
      document.getElementById('btnCopyImgToScene').onclick = () => {
        const idx = parseInt(document.getElementById('selCopyImgTarget').value, 10);
        if (!Number.isNaN(idx)) L.copyImageToScene(selImg, idx);
      };

      document.getElementById('rngImgScale').oninput = (e) => { selImg.scale = parseFloat(e.target.value); document.getElementById('valImgScale').textContent = Math.round(selImg.scale * 100) + '%'; L.requestRender(); };
      document.getElementById('rngImgScale').onchange = () => L.commitHistory();
      document.getElementById('rngImgRot').oninput = (e) => { selImg.rot = parseInt(e.target.value, 10); document.getElementById('valImgRot').textContent = selImg.rot + '°'; L.requestRender(); };
      document.getElementById('rngImgRot').onchange = () => L.commitHistory();

      const bindAdj = (id, prop, valId) => {
        const el = document.getElementById(id);
        el.oninput = (e) => {
          selImg[prop] = parseInt(e.target.value, 10);
          document.getElementById(valId).textContent = selImg[prop] + '%';
          if (prop === 'opacity') {
            L.requestRender();
          } else {
            clearTimeout(contourRebuildTimer);
            contourRebuildTimer = setTimeout(() => {
              L.clearImageCacheForId(selImg.id);
              L.requestRender();
            }, 55);
          }
        };
        el.onchange = () => {
          if (prop !== 'opacity') {
            clearTimeout(contourRebuildTimer);
            L.clearImageCacheForId(selImg.id);
            L.requestRender();
          }
          L.commitHistory();
        };
      };
      bindAdj('rngImgBri', 'brightness', 'valImgBri');
      bindAdj('rngImgCon', 'contrast', 'valImgCon');
      bindAdj('rngImgOpa', 'opacity', 'valImgOpa');

      document.getElementById('btnImgFlip').onclick = () => {
        selImg.flipX = !selImg.flipX;
        L.clearImageCacheForId(selImg.id);
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
      document.getElementById('selImgFrame').onchange = (e) => {
        selImg.frame = e.target.value;
        L.clearImageCacheForId(selImg.id);
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
      if (document.getElementById('btnQuickContourTorn')) {
        document.getElementById('btnQuickContourTorn').onclick = () => {
          selImg.frame = 'contour_torn';
          selImg.contourSize = selImg.contourSize ?? 14;
          selImg.contourColor = selImg.contourColor || '#f7f4ec';
          L.clearImageCacheForId(selImg.id);
          L.commitHistory(); L.renderInspector(); L.requestRender();
          L.showToast('Đã thêm viền xé giấy theo dáng đối tượng');
        };
      }
      if (document.getElementById('rngContourSize')) {
        const scheduleContourRebuild = () => {
          clearTimeout(contourRebuildTimer);
          contourRebuildTimer = setTimeout(() => {
            L.clearImageCacheForId(selImg.id);
            L.requestRender();
          }, 65);
        };
        document.getElementById('rngContourSize').oninput = (e) => {
          selImg.contourSize = parseInt(e.target.value, 10);
          document.getElementById('valContourSize').textContent = selImg.contourSize + 'px';
          scheduleContourRebuild();
        };
        document.getElementById('rngContourSize').onchange = () => {
          clearTimeout(contourRebuildTimer);
          L.clearImageCacheForId(selImg.id);
          L.commitHistory();
          L.requestRender();
        };
        body.querySelectorAll('.ct-col-btn').forEach((b) => {
          b.onclick = () => {
            selImg.contourColor = b.dataset.ctcol;
            L.clearImageCacheForId(selImg.id);
            L.commitHistory(); L.renderInspector(); L.requestRender();
          };
        });
        document.getElementById('inpContourColor').oninput = (e) => {
          selImg.contourColor = e.target.value;
          scheduleContourRebuild();
        };
        document.getElementById('inpContourColor').onchange = () => {
          clearTimeout(contourRebuildTimer);
          L.clearImageCacheForId(selImg.id);
          L.commitHistory();
          L.requestRender();
        };
      }

      const bindFilt = (id, key) => {
        document.getElementById(id).onchange = (e) => {
          selImg.filters = selImg.filters || {};
          selImg.filters[key] = e.target.checked;
          L.clearImageCacheForId(selImg.id);
          L.commitHistory(); L.requestRender();
        };
      };
      bindFilt('chkFbw', 'bw');
      bindFilt('chkFcr', 'crumple');
      bindFilt('chkFst', 'stained');
      bindFilt('chkFnp', 'newspaper');
      bindFilt('chkFno', 'noir');

      document.getElementById('selImgMot').onchange = (e) => {
        selImg.motion = selImg.motion || { type: 'none', dx: 120, dy: 0 };
        selImg.motion.type = e.target.value;
        L.commitHistory(); L.renderInspector(); L.requestRender();
      };
      if (document.getElementById('rngMotDx')) {
        document.getElementById('rngMotDx').oninput = (e) => { selImg.motion.dx = parseInt(e.target.value, 10); document.getElementById('valMotDx').textContent = selImg.motion.dx + 'px'; L.requestRender(); };
        document.getElementById('rngMotDx').onchange = () => L.commitHistory();
        document.getElementById('rngMotDy').oninput = (e) => { selImg.motion.dy = parseInt(e.target.value, 10); document.getElementById('valMotDy').textContent = selImg.motion.dy + 'px'; L.requestRender(); };
        document.getElementById('rngMotDy').onchange = () => L.commitHistory();
      }

      document.getElementById('btnPreDead').onclick = () => {
        selImg.midEffect = 'dead_x'; selImg.midTime = +(dur * 0.45).toFixed(1);
        selImg.exitEffect = 'fade'; selImg.exitTime = +(dur * 0.8).toFixed(1);
        L.commitHistory(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); L.showToast('Đã áp kịch bản: Nhân vật đã chết');
      };
      document.getElementById('btnPreKick').onclick = () => {
        selImg.midEffect = 'none'; selImg.exitEffect = 'kick_right'; selImg.exitTime = +(dur * 0.65).toFixed(1);
        L.commitHistory(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); L.showToast('Đã áp kịch bản: Bị đá văng');
      };
      document.getElementById('btnPreFade').onclick = () => {
        selImg.anim = 'fade'; selImg.exitEffect = 'fade'; selImg.exitTime = +(dur * 0.78).toFixed(1);
        L.commitHistory(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); L.showToast('Đã áp kịch bản: Hiện rồi mờ đi');
      };

      document.getElementById('selImgAnim').onchange = (e) => { selImg.anim = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('rngImgStart').oninput = (e) => { selImg.startTime = parseFloat(e.target.value); document.getElementById('valImgStart').textContent = selImg.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngImgStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selImgMid').onchange = (e) => { selImg.midEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      document.getElementById('rngImgMid').oninput = (e) => { selImg.midTime = parseFloat(e.target.value); document.getElementById('valImgMid').textContent = selImg.midTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngImgMid').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selImgExit').onchange = (e) => { selImg.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      document.getElementById('rngImgExit').oninput = (e) => { selImg.exitTime = parseFloat(e.target.value); document.getElementById('valImgExit').textContent = selImg.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngImgExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      return;
    }

    // TAB 3: ĐƯỜNG & ĐỒ HỌA VOX
    if (L.state.activeTab === 'red') {
      sc.highlighters = sc.highlighters || [];
      sc.counters = sc.counters || [];
      sc.charts = sc.charts || [];

      const selHl = L.state.selectedType === 'highlighter'
        ? sc.highlighters.find((h) => h.id === L.state.selectedId) || null
        : null;
      const selCnt = L.state.selectedType === 'counter'
        ? sc.counters.find((c) => c.id === L.state.selectedId) || null
        : null;
      const selCht = L.state.selectedType === 'chart'
        ? sc.charts.find((c) => c.id === L.state.selectedId) || null
        : null;
      const selNode = (sc.nodes || []).find((n) => L.state.selectedType === 'node' && n.id === L.state.selectedId) || sc.nodes[0] || null;

      const highlighterPanelHtml = selHl ? `
        <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-yellow-400/50 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-yellow-300 text-xs flex items-center gap-1.5">${L.ico('ink_highlighter', 'ic-sm')} Bút Nhớ Dòng (Highlighter)</span>
            <div class="flex items-center gap-1">
              <button id="btnDupHl" title="Nhân bản vệt bút nhớ" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
              <button id="btnDelHl" title="Xóa bút nhớ" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] text-zinc-400">Màu bút dạ:</span>
            <div class="flex items-center gap-1.5">
              ${['#facc15', '#ef4444', '#4ade80', '#38bdf8', '#f472b6'].map((col) => `
                <button data-hlcol="${col}" class="hl-col-btn w-5 h-5 rounded-full border ${(selHl.color || '#facc15') === col ? 'border-2 border-white scale-110' : 'border-zinc-600'}" style="background:${col};"></button>
              `).join('')}
              <input id="inpHlMarkColor" type="color" value="${selHl.color || '#facc15'}" class="w-6 h-6 rounded bg-transparent cursor-pointer" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Dài</span><b id="valHlW" class="text-amber-300">${selHl.w || 280}px</b></div>
              <input id="rngHlW" type="range" min="40" max="${L.state.width - 40}" step="5" value="${selHl.w || 280}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao nét</span><b id="valHlH" class="text-amber-300">${selHl.h || 42}px</b></div>
              <input id="rngHlH" type="range" min="16" max="160" step="2" value="${selHl.h || 42}" class="w-full" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Góc nghiêng</span><b id="valHlRot">${selHl.rot || 0}°</b></div>
              <input id="rngHlRot" type="range" min="-45" max="45" step="1" value="${selHl.rot || 0}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Độ đậm</span><b id="valHlOpa">${selHl.opacity ?? 62}%</b></div>
              <input id="rngHlOpa" type="range" min="15" max="95" step="2" value="${selHl.opacity ?? 62}" class="w-full" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valHlMarkStart">${(selHl.startTime ?? 0).toFixed(1)}s</b></div>
              <input id="rngHlMarkStart" type="range" min="0" max="${dur}" step="0.1" value="${selHl.startTime ?? 0}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian tô</span><b id="valHlMarkDur">${(selHl.drawDuration || 0.55).toFixed(2)}s</b></div>
              <input id="rngHlMarkDur" type="range" min="0.15" max="3" step="0.05" value="${selHl.drawDuration || 0.55}" class="w-full" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 items-end">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valHlMarkExit">${(selHl.exitTime ?? dur).toFixed(1)}s</b></div>
              <input id="rngHlMarkExit" type="range" min="0" max="${dur}" step="0.1" value="${selHl.exitTime ?? dur}" class="w-full" />
            </div>
            <select id="selHlMarkExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${exitEffectOptionsHtml(selHl.exitEffect || 'none')}
            </select>
          </div>
        </div>
      ` : '';

      const counterPanelHtml = selCnt ? `
        <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-emerald-500/50 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-emerald-300 text-xs flex items-center gap-1.5">${L.ico('pin', 'ic-sm')} Số Đếm Tăng Dần (Counter)</span>
            <div class="flex items-center gap-1">
              <button id="btnDupCnt" title="Nhân bản số đếm" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
              <button id="btnDelCnt" title="Xóa số đếm" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <div>
              <label class="block text-[10px] text-zinc-400">Số bắt đầu</label>
              <input id="inpCntStart" type="number" step="any" value="${selCnt.startVal ?? 0}" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs text-white" />
            </div>
            <div>
              <label class="block text-[10px] text-zinc-400">Số kết thúc</label>
              <input id="inpCntEnd" type="number" step="any" value="${selCnt.endVal ?? 1000000}" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs text-white" />
            </div>
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <div>
              <label class="block text-[10px] text-zinc-400">Tiền tố</label>
              <input id="inpCntPre" type="text" value="${L.escapeHtml(selCnt.prefix || '')}" placeholder="$, +" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs text-white" />
            </div>
            <div>
              <label class="block text-[10px] text-zinc-400">Hậu tố</label>
              <input id="inpCntSuf" type="text" value="${L.escapeHtml(selCnt.suffix || '')}" placeholder="%, triệu" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs text-white" />
            </div>
            <div>
              <label class="block text-[10px] text-zinc-400">Số lẻ</label>
              <input id="inpCntDec" type="number" min="0" max="3" value="${selCnt.decimals || 0}" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-xs text-white" />
            </div>
          </div>
          <input id="inpCntLabel" type="text" value="${L.escapeHtml(selCnt.label || '')}" placeholder="Nhãn mô tả bên dưới số..."
            class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white" />
          <div class="grid grid-cols-3 gap-1.5 items-center">
            <select id="selCntBg" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              <option value="dark" ${(selCnt.bgStyle || 'dark') === 'dark' ? 'selected' : ''}>Hộp tối</option>
              <option value="light" ${selCnt.bgStyle === 'light' ? 'selected' : ''}>Hộp sáng</option>
              <option value="vox" ${selCnt.bgStyle === 'vox' ? 'selected' : ''}>Vàng VOX</option>
              <option value="none" ${selCnt.bgStyle === 'none' ? 'selected' : ''}>Không nền</option>
            </select>
            <select id="selCntFont" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${fontOptionsHtml(selCnt.font || '"Oswald", sans-serif')}
            </select>
            <input id="inpCntColor" type="color" value="${selCnt.color || '#f59e0b'}" title="Màu số" class="w-full h-7 rounded bg-transparent cursor-pointer" />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ số</span><b id="valCntSize" class="text-amber-300">${selCnt.fontSize || 64}px</b></div>
              <input id="rngCntSize" type="range" min="24" max="130" step="2" value="${selCnt.fontSize || 64}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Thời gian chạy</span><b id="valCntDur">${(selCnt.countDuration || 1.8).toFixed(1)}s</b></div>
              <input id="rngCntDur" type="range" min="0.3" max="6" step="0.1" value="${selCnt.countDuration || 1.8}" class="w-full" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valCntStart">${(selCnt.startTime ?? 0).toFixed(1)}s</b></div>
              <input id="rngCntStart" type="range" min="0" max="${dur}" step="0.1" value="${selCnt.startTime ?? 0}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valCntExit">${(selCnt.exitTime ?? dur).toFixed(1)}s</b></div>
              <input id="rngCntExit" type="range" min="0" max="${dur}" step="0.1" value="${selCnt.exitTime ?? dur}" class="w-full" />
            </div>
          </div>
          <select id="selCntExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
            ${exitEffectOptionsHtml(selCnt.exitEffect || 'none')}
          </select>
        </div>
      ` : '';

      const chartPanelHtml = selCht ? `
        <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-sky-500/50 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-sky-300 text-xs flex items-center gap-1.5">${L.ico('bar_chart', 'ic-sm')} Biểu Đồ Cột (Bar Chart)</span>
            <div class="flex items-center gap-1">
              <button id="btnDupCht" title="Nhân bản biểu đồ" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
              <button id="btnDelCht" title="Xóa biểu đồ" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
            </div>
          </div>
          <input id="inpChtTitle" type="text" value="${L.escapeHtml(selCht.title || '')}" placeholder="Tiêu đề biểu đồ..."
            class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white font-semibold" />
          <div class="grid grid-cols-3 gap-1.5 items-center">
            <select id="selChtBg" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              <option value="dark" ${(selCht.bgStyle || 'dark') === 'dark' ? 'selected' : ''}>Nền tối</option>
              <option value="light" ${selCht.bgStyle === 'light' ? 'selected' : ''}>Nền sáng</option>
              <option value="none" ${selCht.bgStyle === 'none' ? 'selected' : ''}>Trong suốt</option>
            </select>
            <input id="inpChtUnit" type="text" value="${L.escapeHtml(selCht.unit || '')}" placeholder="Đơn vị (%, $, tr)" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
            <label class="flex items-center gap-1 justify-end text-[10px] text-zinc-300 cursor-pointer">
              <input id="chkChtVals" type="checkbox" ${selCht.showValues !== false ? 'checked' : ''} /> Hiện số
            </label>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng</span><b id="valChtW" class="text-amber-300">${selCht.w || 480}px</b></div>
              <input id="rngChtW" type="range" min="200" max="${L.state.width - 40}" step="10" value="${selCht.w || 480}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao</span><b id="valChtH" class="text-amber-300">${selCht.h || 290}px</b></div>
              <input id="rngChtH" type="range" min="150" max="${L.state.height - 60}" step="10" value="${selCht.h || 290}" class="w-full" />
            </div>
          </div>

          <div class="space-y-1.5 pt-1 border-t border-zinc-800/80">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold text-zinc-300">Dữ liệu các cột (${(selCht.items || []).length})</span>
              <div class="flex items-center gap-1">
                <button id="btnPasteChtCsv" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 text-[10px] font-bold">Dán CSV</button>
                <button id="btnAddChtBar" class="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-500/40 text-sky-300 text-[10px] font-bold">+ Cột</button>
              </div>
            </div>
            <div class="space-y-1 max-h-40 overflow-y-auto">
              ${(selCht.items || []).map((it, bIdx) => `
                <div class="flex items-center gap-1">
                  <input data-bidx="${bIdx}" data-bprop="color" type="color" value="${it.color || '#f59e0b'}" class="cht-bar-inp w-6 h-6 rounded bg-transparent cursor-pointer shrink-0" />
                  <input data-bidx="${bIdx}" data-bprop="label" type="text" value="${L.escapeHtml(it.label || '')}" placeholder="Nhãn" class="cht-bar-inp flex-1 min-w-0 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                  <input data-bidx="${bIdx}" data-bprop="value" type="number" step="any" value="${it.value ?? 0}" class="cht-bar-inp w-16 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                  <button data-bidx="${bIdx}" title="Xóa cột" class="del-cht-bar icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valChtStart">${(selCht.startTime ?? 0).toFixed(1)}s</b></div>
              <input id="rngChtStart" type="range" min="0" max="${dur}" step="0.1" value="${selCht.startTime ?? 0}" class="w-full" />
            </div>
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Tốc độ mọc</span><b id="valChtDur">${(selCht.growDuration || 1.2).toFixed(1)}s</b></div>
              <input id="rngChtDur" type="range" min="0.2" max="4" step="0.1" value="${selCht.growDuration || 1.2}" class="w-full" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 items-end">
            <div>
              <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valChtExit">${(selCht.exitTime ?? dur).toFixed(1)}s</b></div>
              <input id="rngChtExit" type="range" min="0" max="${dur}" step="0.1" value="${selCht.exitTime ?? dur}" class="w-full" />
            </div>
            <select id="selChtExit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${exitEffectOptionsHtml(selCht.exitEffect || 'none')}
            </select>
          </div>
        </div>
      ` : '';

      body.innerHTML = `
        <div class="space-y-3">
          <div class="space-y-1.5">
            <div class="grid grid-cols-2 gap-1.5">
              <button id="btnTabAddNode" class="py-2 rounded-lg bg-red-600/25 hover:bg-red-600/35 border border-red-500/40 text-red-200 text-[11px] font-bold flex items-center justify-center gap-1">${L.ico('push_pin', 'ic-sm')} + Ghim</button>
              <button id="btnTabAddCir" class="py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1">${L.ico('radio_button_unchecked', 'ic-sm')} + Khoanh Đỏ</button>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button id="btnTabAddHl" title="Thêm vệt bút nhớ dòng VOX" class="py-1.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-400/40 text-yellow-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('ink_highlighter', 'ic-xs')} Bút nhớ</button>
              <button id="btnTabAddCnt" title="Thêm số đếm tăng dần" class="py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('pin', 'ic-xs')} Số đếm</button>
              <button id="btnTabAddCht" title="Thêm biểu đồ cột tăng dần" class="py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('bar_chart', 'ic-xs')} Biểu đồ</button>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button id="btnTabAddCal" title="Thêm mũi tên cong chú thích" class="py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('redo', 'ic-xs')} Mũi tên cong</button>
              <button id="btnTabAddRte" title="Thêm lộ trình bản đồ nhiều chặng" class="py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('alt_route', 'ic-xs')} Lộ trình bản đồ</button>
              <button id="btnTabAddSpt" title="Thêm đèn rọi làm tối nền tập trung vùng sáng" class="py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('flare', 'ic-xs')} Đèn rọi</button>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <button id="btnTabAddLch" title="Thêm biểu đồ đường biến thiên" class="py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('show_chart', 'ic-xs')} Biểu đồ đường</button>
              <button id="btnTabAddTml" title="Thêm thanh dòng thời gian lịch sử" class="py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('linear_scale', 'ic-xs')} Dòng thời gian</button>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button id="btnTabAddPie" title="Thêm biểu đồ tròn / Donut" class="py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('pie_chart', 'ic-xs')} Biểu đồ tròn</button>
              <button id="btnTabAddFace" title="Thêm khung nhận diện khuôn mặt / khóa mục tiêu" class="py-1.5 rounded-lg bg-green-500/20 hover:bg-green-500/30 border border-green-400/40 text-green-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('face_retouching_natural', 'ic-xs')} Face Detect</button>
              <button id="btnTabAddRip" title="Thêm hiệu ứng sóng lan tỏa (Ripple)" class="py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('radar', 'ic-xs')} Ripple</button>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button id="btnTabAddCen" title="Thêm khung che mờ / làm nhòe kiểm duyệt" class="py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('blur_on', 'ic-xs')} Che mờ</button>
              <button id="btnTabAddCmp" title="Thêm khung so sánh Trước / Sau trượt ngang" class="py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('compare', 'ic-xs')} Trước/Sau</button>
              <button id="btnTabAddMap" title="Thêm Bản đồ Vector Thế giới / Việt Nam" class="py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[10px] font-bold flex items-center justify-center gap-1">${L.ico('public', 'ic-xs')} Bản đồ</button>
            </div>
          </div>

          ${highlighterPanelHtml}
          ${counterPanelHtml}
          ${chartPanelHtml}
          ${L.renderAnnotationInspectorPanels ? L.renderAnnotationInspectorPanels(sc, dur, exitEffectOptionsHtml) : ''}
          ${L.renderSpotlightInspectorPanel ? L.renderSpotlightInspectorPanel(sc, dur, exitEffectOptionsHtml) : ''}
          ${L.renderExtraChartsInspectorPanels ? L.renderExtraChartsInspectorPanels(sc, dur, exitEffectOptionsHtml) : ''}
        ${L.renderMotionFxInspectorPanel ? L.renderMotionFxInspectorPanel(sc, dur, exitEffectOptionsHtml) : ''}
        ${L.renderVoxProRedPanels ? L.renderVoxProRedPanels(sc, dur, exitEffectOptionsHtml) : ''}
        ${L.renderVectorMapInspectorPanel ? L.renderVectorMapInspectorPanel(sc, dur, exitEffectOptionsHtml) : ''}

          ${selNode ? `
            <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
              <div class="flex items-center justify-between">
                <span class="font-bold text-red-300 text-xs flex items-center gap-1.5">${L.ico('push_pin', 'ic-sm')} Điểm Ghim</span>
                <button id="btnDelNode" title="Xóa điểm ghim" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
              </div>
              <input id="inpNodeLabel" type="text" value="${L.escapeHtml(selNode.label || '')}" placeholder="Nhãn điểm ghim..."
                class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white" />
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valNodeStart">${(selNode.startTime ?? 0).toFixed(1)}s</b></div>
                  <input id="rngNodeStart" type="range" min="0" max="${dur}" step="0.1" value="${selNode.startTime ?? 0}" class="w-full" />
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valNodeExit">${(selNode.exitTime ?? dur).toFixed(1)}s</b></div>
                  <input id="rngNodeExit" type="range" min="0" max="${dur}" step="0.1" value="${selNode.exitTime ?? dur}" class="w-full" />
                </div>
              </div>
              <select id="selNodeExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                ${exitEffectOptionsHtml(selNode.exitEffect || 'none')}
              </select>
            </div>
          ` : ''}

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div class="font-bold text-zinc-200 text-xs flex items-center gap-1.5">${L.ico('timeline', 'ic-sm text-red-400')} Đường Nối Điểm (${(sc.connections || []).length})</div>
            ${sc.nodes.length >= 2 ? `
              <div class="grid grid-cols-2 gap-1.5">
                <select id="selConnFrom" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  ${sc.nodes.map((n) => `<option value="${n.id}">${L.escapeHtml(n.label)}</option>`).join('')}
                </select>
                <select id="selConnTo" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  ${sc.nodes.map((n, i) => `<option value="${n.id}" ${i === 1 ? 'selected' : ''}>${L.escapeHtml(n.label)}</option>`).join('')}
                </select>
              </div>
              <button id="btnAddConn" class="w-full py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold flex items-center justify-center gap-1">${L.ico('add', 'ic-sm')} Nối Đường</button>
            ` : '<div class="text-[10px] text-zinc-500">Cần ít nhất 2 điểm ghim để nối đường.</div>'}

            <div class="space-y-2 pt-1">
              ${(sc.connections || []).map((c, idx) => {
                const nA = sc.nodes.find((n) => n.id === c.from);
                const nB = sc.nodes.find((n) => n.id === c.to);
                const dDur = Number(c.drawDuration) || 0.65;
                return `
                  <div class="p-2 rounded-lg bg-zinc-900/90 border border-zinc-800 space-y-1.5 text-[10px]">
                    <div class="flex items-center justify-between">
                      <span class="font-bold text-red-300">${L.escapeHtml(nA ? nA.label : '?')} → ${L.escapeHtml(nB ? nB.label : '?')}</span>
                      <button data-cid="${c.id}" title="Xóa đường nối" class="del-conn icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
                    </div>
                    <div class="grid grid-cols-3 gap-1.5 items-center">
                      <input data-cid="${c.id}" data-prop="color" type="color" value="${c.color || '#ef4444'}" class="conn-inp w-full h-6 rounded bg-transparent cursor-pointer" />
                      <select data-cid="${c.id}" data-prop="style" class="conn-inp px-1 py-1 rounded bg-zinc-950 border border-zinc-700">
                        <option value="solid" ${c.style === 'solid' ? 'selected' : ''}>Nét liền</option>
                        <option value="dashed" ${c.style === 'dashed' ? 'selected' : ''}>Nét đứt</option>
                        <option value="dotted" ${c.style === 'dotted' ? 'selected' : ''}>Nét chấm</option>
                      </select>
                      <label class="flex items-center gap-1 justify-end cursor-pointer">
                        <input data-cid="${c.id}" data-prop="arrow" type="checkbox" ${c.arrow ? 'checked' : ''} class="conn-chk" /> Mũi tên
                      </label>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5">
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Dày</span><b id="vcw_${idx}">${c.width || 4}px</b></div>
                        <input data-cid="${c.id}" data-prop="width" data-lbl="vcw_${idx}" type="range" min="2" max="12" step="1" value="${c.width || 4}" class="conn-rng w-full" />
                      </div>
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Võng</span><b id="vcs_${idx}">${c.sag ?? 28}</b></div>
                        <input data-cid="${c.id}" data-prop="sag" data-lbl="vcs_${idx}" type="range" min="-120" max="140" step="4" value="${c.sag ?? 28}" class="conn-rng w-full" />
                      </div>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5">
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Bắt đầu</span><b id="vct_${idx}">${(c.startTime ?? 0).toFixed(1)}s</b></div>
                        <input data-cid="${c.id}" data-prop="startTime" data-lbl="vct_${idx}" type="range" min="0" max="${dur}" step="0.1" value="${c.startTime ?? 0}" class="conn-rng w-full" />
                      </div>
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Thời gian vẽ</span><b id="vcd_${idx}">${dDur.toFixed(2)}s</b></div>
                        <input data-cid="${c.id}" data-prop="drawDuration" data-lbl="vcd_${idx}" type="range" min="0.15" max="4" step="0.05" value="${dDur}" class="conn-rng w-full" />
                      </div>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5 items-end">
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Kết thúc</span><b id="vce_${idx}">${(c.exitTime ?? dur).toFixed(1)}s</b></div>
                        <input data-cid="${c.id}" data-prop="exitTime" data-lbl="vce_${idx}" type="range" min="0" max="${dur}" step="0.1" value="${c.exitTime ?? dur}" class="conn-rng w-full" />
                      </div>
                      <select data-cid="${c.id}" data-prop="exitEffect" class="conn-inp px-1 py-1 rounded bg-zinc-950 border border-zinc-700">
                        ${exitEffectOptionsHtml(c.exitEffect || 'none')}
                      </select>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-amber-300 text-xs flex items-center gap-1.5">${L.ico('radio_button_unchecked', 'ic-sm')} Danh Sách Khoanh Đỏ (${(sc.circles || []).length})</span>
              <button id="btnAddCirInBox" class="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold flex items-center gap-0.5">
                ${L.ico('add', 'ic-xs')} Thêm
              </button>
            </div>
            <div class="space-y-2">
              ${(sc.circles || []).length ? (sc.circles || []).map((c, idx) => {
                const isSel = L.state.selectedType === 'circle' && L.state.selectedId === c.id;
                const dDur = Number(c.drawDuration) || 0.55;
                return `
                  <div data-cirid="${c.id}" class="cir-card p-2 rounded-lg border space-y-1.5 text-[10px] ${isSel ? 'bg-amber-500/10 border-amber-500/60' : 'bg-zinc-900/90 border-zinc-800'}">
                    <div class="flex items-center justify-between">
                      <button data-cirid="${c.id}" class="sel-cir-btn font-bold ${isSel ? 'text-amber-300' : 'text-zinc-200'} flex items-center gap-1">
                        ${L.ico('radio_button_unchecked', 'ic-xs')} Khoanh Đỏ #${idx + 1}
                      </button>
                      <button data-cirid="${c.id}" title="Xóa khoanh đỏ" class="del-cir icon-btn-xs !bg-red-500/20 !text-red-300">${L.ico('close', 'ic-xs')}</button>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5 items-center">
                      <input data-cirid="${c.id}" data-prop="color" type="color" value="${c.color || '#ef4444'}" class="cir-inp w-full h-6 rounded bg-transparent cursor-pointer" />
                      <select data-cirid="${c.id}" data-prop="style" class="cir-inp px-1 py-1 rounded bg-zinc-950 border border-zinc-700">
                        <option value="hand" ${c.style === 'hand' ? 'selected' : ''}>Vẽ tay bút dạ</option>
                        <option value="solid" ${c.style === 'solid' ? 'selected' : ''}>Nét liền tròn</option>
                        <option value="dashed" ${c.style === 'dashed' ? 'selected' : ''}>Nét đứt</option>
                        <option value="dotted" ${c.style === 'dotted' ? 'selected' : ''}>Nét chấm</option>
                      </select>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5">
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Bán kính</span><b id="vcr_${idx}">${c.r || 95}px</b></div>
                        <input data-cirid="${c.id}" data-prop="r" data-lbl="vcr_${idx}" type="range" min="25" max="320" step="5" value="${c.r || 95}" class="cir-rng w-full" />
                      </div>
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Độ dày</span><b id="vcrw_${idx}">${c.width || 5}px</b></div>
                        <input data-cirid="${c.id}" data-prop="width" data-lbl="vcrw_${idx}" type="range" min="2" max="16" step="1" value="${c.width || 5}" class="cir-rng w-full" />
                      </div>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5">
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Bắt đầu</span><b id="vcrs_${idx}">${(c.startTime ?? 0).toFixed(1)}s</b></div>
                        <input data-cirid="${c.id}" data-prop="startTime" data-lbl="vcrs_${idx}" type="range" min="0" max="${dur}" step="0.1" value="${c.startTime ?? 0}" class="cir-rng w-full" />
                      </div>
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Thời gian vẽ</span><b id="vcrd_${idx}">${dDur.toFixed(2)}s</b></div>
                        <input data-cirid="${c.id}" data-prop="drawDuration" data-lbl="vcrd_${idx}" type="range" min="0.15" max="4" step="0.05" value="${dDur}" class="cir-rng w-full" />
                      </div>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5 items-end">
                      <div>
                        <div class="flex justify-between text-zinc-400"><span>Kết thúc</span><b id="vcre_${idx}">${(c.exitTime ?? dur).toFixed(1)}s</b></div>
                        <input data-cirid="${c.id}" data-prop="exitTime" data-lbl="vcre_${idx}" type="range" min="0" max="${dur}" step="0.1" value="${c.exitTime ?? dur}" class="cir-rng w-full" />
                      </div>
                      <select data-cirid="${c.id}" data-prop="exitEffect" class="cir-inp px-1 py-1 rounded bg-zinc-950 border border-zinc-700">
                        ${exitEffectOptionsHtml(c.exitEffect || 'none')}
                      </select>
                    </div>
                  </div>
                `;
              }).join('') : '<div class="text-[10px] text-zinc-500 text-center py-2">Chưa có khoanh đỏ. Bấm "+ Thêm" để tạo mới.</div>'}
            </div>
          </div>
        </div>
      `;

      document.getElementById('btnTabAddNode').onclick = L.addNodeToActiveScene;
      document.getElementById('btnTabAddCir').onclick = L.addCircleToActiveScene;
      document.getElementById('btnAddCirInBox').onclick = L.addCircleToActiveScene;
      document.getElementById('btnTabAddHl').onclick = L.addHighlighterToActiveScene;
      document.getElementById('btnTabAddCnt').onclick = L.addCounterToActiveScene;
      document.getElementById('btnTabAddCht').onclick = L.addChartToActiveScene;
      const btnAddCal = document.getElementById('btnTabAddCal');
      const btnAddRte = document.getElementById('btnTabAddRte');
      if (btnAddCal && L.addCalloutToActiveScene) btnAddCal.onclick = L.addCalloutToActiveScene;
      if (btnAddRte && L.addRouteToActiveScene) btnAddRte.onclick = L.addRouteToActiveScene;
      if (L.bindAnnotationInspectorEvents) L.bindAnnotationInspectorEvents(sc, body, blockIfLocked);
      const btnAddSpt = document.getElementById('btnTabAddSpt');
      if (btnAddSpt && L.addSpotlightToActiveScene) btnAddSpt.onclick = L.addSpotlightToActiveScene;
      if (L.bindSpotlightInspectorEvents) L.bindSpotlightInspectorEvents(sc, blockIfLocked);
      const btnAddLch = document.getElementById('btnTabAddLch');
      const btnAddTml = document.getElementById('btnTabAddTml');
      const btnAddPie = document.getElementById('btnTabAddPie');
      const btnAddFace = document.getElementById('btnTabAddFace');
      const btnAddRip = document.getElementById('btnTabAddRip');
      if (btnAddLch && L.addLineChartToActiveScene) btnAddLch.onclick = L.addLineChartToActiveScene;
      if (btnAddTml && L.addTimelineBarToActiveScene) btnAddTml.onclick = L.addTimelineBarToActiveScene;
      if (btnAddPie && L.addPieChartToActiveScene) btnAddPie.onclick = L.addPieChartToActiveScene;
      if (btnAddFace && L.addMotionFxToActiveScene) btnAddFace.onclick = () => L.addMotionFxToActiveScene('face_detect');
      if (btnAddRip && L.addMotionFxToActiveScene) btnAddRip.onclick = () => L.addMotionFxToActiveScene('ripple');
      if (L.bindExtraChartsInspectorEvents) L.bindExtraChartsInspectorEvents(sc, body, blockIfLocked);
      if (L.bindMotionFxInspectorEvents) L.bindMotionFxInspectorEvents(sc, blockIfLocked);
      const btnAddCen = document.getElementById('btnTabAddCen');
      const btnAddCmp = document.getElementById('btnTabAddCmp');
      if (btnAddCen && L.addCensorToActiveScene) btnAddCen.onclick = L.addCensorToActiveScene;
      if (btnAddCmp && L.addComparisonToActiveScene) btnAddCmp.onclick = L.addComparisonToActiveScene;
      if (L.bindVoxProRedEvents) L.bindVoxProRedEvents(sc, blockIfLocked);
      const btnAddMap = document.getElementById('btnTabAddMap');
      if (btnAddMap && L.addVectorMapToActiveScene) btnAddMap.onclick = L.addVectorMapToActiveScene;
      if (L.bindVectorMapInspectorEvents) L.bindVectorMapInspectorEvents(sc, body, blockIfLocked);
      if (selHl) {
        document.getElementById('btnDupHl').onclick = () => {
          const copy = JSON.parse(JSON.stringify(selHl));
          copy.id = L.uid('hl');
          copy.locked = false;
          copy.y += 32;
          sc.highlighters.push(copy);
          L.commitHistory();
          L.selectElement('highlighter', copy.id, 'red');
          L.showToast('Đã nhân bản bút nhớ');
        };
        document.getElementById('btnDelHl').onclick = () => {
          if (blockIfLocked(selHl)) return;
          sc.highlighters = sc.highlighters.filter((h) => h.id !== selHl.id);
          L.state.selectedType = 'scene'; L.state.selectedId = null;
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
        body.querySelectorAll('.hl-col-btn').forEach((b) => {
          b.onclick = () => { selHl.color = b.dataset.hlcol; L.commitHistory(); L.renderInspector(); L.requestRender(); };
        });
        document.getElementById('inpHlMarkColor').oninput = (e) => { selHl.color = e.target.value; L.requestRender(); };
        document.getElementById('inpHlMarkColor').onchange = () => L.commitHistory();
        document.getElementById('rngHlW').oninput = (e) => { selHl.w = parseInt(e.target.value, 10); document.getElementById('valHlW').textContent = selHl.w + 'px'; L.requestRender(); };
        document.getElementById('rngHlW').onchange = () => L.commitHistory();
        document.getElementById('rngHlH').oninput = (e) => { selHl.h = parseInt(e.target.value, 10); document.getElementById('valHlH').textContent = selHl.h + 'px'; L.requestRender(); };
        document.getElementById('rngHlH').onchange = () => L.commitHistory();
        document.getElementById('rngHlRot').oninput = (e) => { selHl.rot = parseInt(e.target.value, 10); document.getElementById('valHlRot').textContent = selHl.rot + '°'; L.requestRender(); };
        document.getElementById('rngHlRot').onchange = () => L.commitHistory();
        document.getElementById('rngHlOpa').oninput = (e) => { selHl.opacity = parseInt(e.target.value, 10); document.getElementById('valHlOpa').textContent = selHl.opacity + '%'; L.requestRender(); };
        document.getElementById('rngHlOpa').onchange = () => L.commitHistory();
        document.getElementById('rngHlMarkStart').oninput = (e) => { selHl.startTime = parseFloat(e.target.value); document.getElementById('valHlMarkStart').textContent = selHl.startTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngHlMarkStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('rngHlMarkDur').oninput = (e) => { selHl.drawDuration = parseFloat(e.target.value); document.getElementById('valHlMarkDur').textContent = selHl.drawDuration.toFixed(2) + 's'; L.requestRender(); };
        document.getElementById('rngHlMarkDur').onchange = () => L.commitHistory();
        document.getElementById('rngHlMarkExit').oninput = (e) => { selHl.exitTime = parseFloat(e.target.value); document.getElementById('valHlMarkExit').textContent = selHl.exitTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngHlMarkExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('selHlMarkExit').onchange = (e) => { selHl.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      }

      if (selCnt) {
        document.getElementById('btnDupCnt').onclick = () => {
          const copy = JSON.parse(JSON.stringify(selCnt));
          copy.id = L.uid('cnt');
          copy.locked = false;
          copy.x += 28; copy.y += 28;
          sc.counters.push(copy);
          L.commitHistory();
          L.selectElement('counter', copy.id, 'red');
          L.showToast('Đã nhân bản số đếm');
        };
        document.getElementById('btnDelCnt').onclick = () => {
          if (blockIfLocked(selCnt)) return;
          sc.counters = sc.counters.filter((c) => c.id !== selCnt.id);
          L.state.selectedType = 'scene'; L.state.selectedId = null;
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
        document.getElementById('inpCntStart').oninput = (e) => { selCnt.startVal = parseFloat(e.target.value) || 0; L.requestRender(); };
        document.getElementById('inpCntStart').onchange = () => L.commitHistory();
        document.getElementById('inpCntEnd').oninput = (e) => { selCnt.endVal = parseFloat(e.target.value) || 0; L.requestRender(); };
        document.getElementById('inpCntEnd').onchange = () => L.commitHistory();
        document.getElementById('inpCntPre').oninput = (e) => { selCnt.prefix = e.target.value; L.requestRender(); };
        document.getElementById('inpCntPre').onchange = () => L.commitHistory();
        document.getElementById('inpCntSuf').oninput = (e) => { selCnt.suffix = e.target.value; L.requestRender(); };
        document.getElementById('inpCntSuf').onchange = () => L.commitHistory();
        document.getElementById('inpCntDec').oninput = (e) => { selCnt.decimals = L.clamp(parseInt(e.target.value, 10) || 0, 0, 3); L.requestRender(); };
        document.getElementById('inpCntDec').onchange = () => L.commitHistory();
        document.getElementById('inpCntLabel').oninput = (e) => {
          selCnt.label = e.target.value;
          L.updateElementRowLabel(selCnt.id, selCnt.label || `${selCnt.prefix || ''}${selCnt.endVal ?? 0}${selCnt.suffix || ''}`);
          L.requestRender();
        };
        document.getElementById('inpCntLabel').onchange = () => L.commitHistory();
        document.getElementById('selCntBg').onchange = (e) => { selCnt.bgStyle = e.target.value; L.commitHistory(); L.requestRender(); };
        document.getElementById('selCntFont').onchange = (e) => { selCnt.font = e.target.value; L.commitHistory(); L.requestRender(); };
        document.getElementById('inpCntColor').oninput = (e) => { selCnt.color = e.target.value; L.requestRender(); };
        document.getElementById('inpCntColor').onchange = () => L.commitHistory();
        document.getElementById('rngCntSize').oninput = (e) => { selCnt.fontSize = parseInt(e.target.value, 10); document.getElementById('valCntSize').textContent = selCnt.fontSize + 'px'; L.requestRender(); };
        document.getElementById('rngCntSize').onchange = () => L.commitHistory();
        document.getElementById('rngCntDur').oninput = (e) => { selCnt.countDuration = parseFloat(e.target.value); document.getElementById('valCntDur').textContent = selCnt.countDuration.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngCntDur').onchange = () => L.commitHistory();
        document.getElementById('rngCntStart').oninput = (e) => { selCnt.startTime = parseFloat(e.target.value); document.getElementById('valCntStart').textContent = selCnt.startTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngCntStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('rngCntExit').oninput = (e) => { selCnt.exitTime = parseFloat(e.target.value); document.getElementById('valCntExit').textContent = selCnt.exitTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngCntExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('selCntExit').onchange = (e) => { selCnt.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      }

      if (selCht) {
        document.getElementById('btnDupCht').onclick = () => {
          const copy = JSON.parse(JSON.stringify(selCht));
          copy.id = L.uid('cht');
          copy.locked = false;
          copy.x += 24; copy.y += 24;
          sc.charts.push(copy);
          L.commitHistory();
          L.selectElement('chart', copy.id, 'red');
          L.showToast('Đã nhân bản biểu đồ');
        };
        document.getElementById('btnDelCht').onclick = () => {
          if (blockIfLocked(selCht)) return;
          sc.charts = sc.charts.filter((c) => c.id !== selCht.id);
          L.state.selectedType = 'scene'; L.state.selectedId = null;
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
        document.getElementById('inpChtTitle').oninput = (e) => {
          selCht.title = e.target.value;
          L.updateElementRowLabel(selCht.id, selCht.title || 'Biểu đồ cột');
          L.requestRender();
        };
        document.getElementById('inpChtTitle').onchange = () => L.commitHistory();
        document.getElementById('selChtBg').onchange = (e) => {
          selCht.bgStyle = e.target.value;
          selCht.textColor = selCht.bgStyle === 'light' ? '#18181b' : '#fafafa';
          L.commitHistory(); L.requestRender();
        };
        document.getElementById('inpChtUnit').oninput = (e) => { selCht.unit = e.target.value; L.requestRender(); };
        document.getElementById('inpChtUnit').onchange = () => L.commitHistory();
        document.getElementById('chkChtVals').onchange = (e) => { selCht.showValues = e.target.checked; L.commitHistory(); L.requestRender(); };
        document.getElementById('rngChtW').oninput = (e) => { selCht.w = parseInt(e.target.value, 10); document.getElementById('valChtW').textContent = selCht.w + 'px'; L.requestRender(); };
        document.getElementById('rngChtW').onchange = () => L.commitHistory();
        document.getElementById('rngChtH').oninput = (e) => { selCht.h = parseInt(e.target.value, 10); document.getElementById('valChtH').textContent = selCht.h + 'px'; L.requestRender(); };
        document.getElementById('rngChtH').onchange = () => L.commitHistory();
        const btnChtCsv = document.getElementById('btnPasteChtCsv');
        if (btnChtCsv && L.openCsvPasteForChart) btnChtCsv.onclick = () => L.openCsvPasteForChart('bar', selCht);
        document.getElementById('btnAddChtBar').onclick = () => {
          const palette = ['#38bdf8', '#f59e0b', '#10b981', '#ef4444', '#a78bfa', '#f472b6'];
          const nextIdx = (selCht.items || []).length;
          selCht.items = selCht.items || [];
          selCht.items.push({
            label: `Mục ${nextIdx + 1}`,
            value: Math.round(30 + (nextIdx * 18) % 90),
            color: palette[nextIdx % palette.length]
          });
          L.commitHistory(); L.renderInspector(); L.requestRender();
        };
        body.querySelectorAll('.cht-bar-inp').forEach((inp) => {
          inp.oninput = (e) => {
            const idx = parseInt(inp.dataset.bidx, 10);
            const prop = inp.dataset.bprop;
            if (!selCht.items || !selCht.items[idx]) return;
            selCht.items[idx][prop] = prop === 'value' ? (parseFloat(e.target.value) || 0) : e.target.value;
            L.requestRender();
          };
          inp.onchange = () => L.commitHistory();
        });
        body.querySelectorAll('.del-cht-bar').forEach((b) => {
          b.onclick = () => {
            const idx = parseInt(b.dataset.bidx, 10);
            if (!selCht.items || selCht.items.length <= 1) { L.showToast('Cần giữ ít nhất 1 cột'); return; }
            selCht.items.splice(idx, 1);
            L.commitHistory(); L.renderInspector(); L.requestRender();
          };
        });
        document.getElementById('rngChtStart').oninput = (e) => { selCht.startTime = parseFloat(e.target.value); document.getElementById('valChtStart').textContent = selCht.startTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngChtStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('rngChtDur').oninput = (e) => { selCht.growDuration = parseFloat(e.target.value); document.getElementById('valChtDur').textContent = selCht.growDuration.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngChtDur').onchange = () => L.commitHistory();
        document.getElementById('rngChtExit').oninput = (e) => { selCht.exitTime = parseFloat(e.target.value); document.getElementById('valChtExit').textContent = selCht.exitTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngChtExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('selChtExit').onchange = (e) => { selCht.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      }

      if (selNode) {
        document.getElementById('btnDelNode').onclick = () => {
          if (blockIfLocked(selNode)) return;
          sc.nodes = sc.nodes.filter((n) => n.id !== selNode.id);
          sc.connections = sc.connections.filter((c) => c.from !== selNode.id && c.to !== selNode.id);
          L.state.selectedType = 'scene'; L.state.selectedId = null;
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
        document.getElementById('inpNodeLabel').oninput = (e) => {
          selNode.label = e.target.value;
          L.updateElementRowLabel(selNode.id, selNode.label || 'Điểm ghim');
          L.requestRender();
        };
        document.getElementById('inpNodeLabel').onchange = () => L.commitHistory();
        document.getElementById('rngNodeStart').oninput = (e) => { selNode.startTime = parseFloat(e.target.value); document.getElementById('valNodeStart').textContent = selNode.startTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngNodeStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('rngNodeExit').oninput = (e) => { selNode.exitTime = parseFloat(e.target.value); document.getElementById('valNodeExit').textContent = selNode.exitTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngNodeExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('selNodeExit').onchange = (e) => { selNode.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      }

      if (document.getElementById('btnAddConn')) {
        document.getElementById('btnAddConn').onclick = () => {
          const from = document.getElementById('selConnFrom').value;
          const to = document.getElementById('selConnTo').value;
          if (from === to) { L.showToast('Hãy chọn 2 điểm ghim khác nhau'); return; }
          const nA = sc.nodes.find((n) => n.id === from);
          const nB = sc.nodes.find((n) => n.id === to);
          const minStart = Math.max(nA?.startTime ?? 0, nB?.startTime ?? 0);
          sc.connections.push({
            id: L.uid('c'), from, to,
            startTime: Math.min(dur, +(minStart + 0.2).toFixed(1)),
            drawDuration: 0.65,
            color: '#ef4444', width: 4, style: 'solid', sag: 28, arrow: true,
            exitEffect: 'none', exitTime: dur
          });
          L.commitHistory(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
      }

      body.querySelectorAll('.del-conn').forEach((b) => {
        b.onclick = () => {
          sc.connections = sc.connections.filter((c) => c.id !== b.dataset.cid);
          L.commitHistory(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
      });
      body.querySelectorAll('.conn-inp').forEach((inp) => {
        inp.onchange = (e) => {
          const c = sc.connections.find((x) => x.id === inp.dataset.cid);
          if (!c) return;
          c[inp.dataset.prop] = e.target.value;
          L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
      });
      body.querySelectorAll('.conn-chk').forEach((chk) => {
        chk.onchange = (e) => {
          const c = sc.connections.find((x) => x.id === chk.dataset.cid);
          if (!c) return;
          c[chk.dataset.prop] = e.target.checked;
          L.commitHistory(); L.requestRender();
        };
      });
      body.querySelectorAll('.conn-rng').forEach((rng) => {
        rng.oninput = (e) => {
          const c = sc.connections.find((x) => x.id === rng.dataset.cid);
          if (!c) return;
          const val = parseFloat(e.target.value);
          c[rng.dataset.prop] = val;
          const lbl = document.getElementById(rng.dataset.lbl);
          if (lbl) {
            if (rng.dataset.prop === 'startTime' || rng.dataset.prop === 'exitTime') lbl.textContent = val.toFixed(1) + 's';
            else if (rng.dataset.prop === 'drawDuration') lbl.textContent = val.toFixed(2) + 's';
            else if (rng.dataset.prop === 'width') lbl.textContent = val + 'px';
            else lbl.textContent = String(val);
          }
          L.requestRender();
        };
        rng.onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      });

      body.querySelectorAll('.sel-cir-btn').forEach((b) => {
        b.onclick = () => L.selectElement('circle', b.dataset.cirid, 'red');
      });
      body.querySelectorAll('.del-cir').forEach((b) => {
        b.onclick = () => {
          const target = (sc.circles || []).find((c) => c.id === b.dataset.cirid);
          if (blockIfLocked(target)) return;
          sc.circles = sc.circles.filter((c) => c.id !== b.dataset.cirid);
          if (L.state.selectedType === 'circle' && L.state.selectedId === b.dataset.cirid) {
            L.state.selectedType = 'scene'; L.state.selectedId = null;
          }
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
      });
      body.querySelectorAll('.cir-inp').forEach((inp) => {
        inp.onchange = (e) => {
          const c = sc.circles.find((x) => x.id === inp.dataset.cirid);
          if (!c) return;
          c[inp.dataset.prop] = e.target.value;
          L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
      });
      body.querySelectorAll('.cir-rng').forEach((rng) => {
        rng.oninput = (e) => {
          const c = sc.circles.find((x) => x.id === rng.dataset.cirid);
          if (!c) return;
          const val = parseFloat(e.target.value);
          c[rng.dataset.prop] = val;
          const lbl = document.getElementById(rng.dataset.lbl);
          if (lbl) {
            if (rng.dataset.prop === 'startTime' || rng.dataset.prop === 'exitTime') lbl.textContent = val.toFixed(1) + 's';
            else if (rng.dataset.prop === 'drawDuration') lbl.textContent = val.toFixed(2) + 's';
            else lbl.textContent = val + 'px';
          }
          L.requestRender();
        };
        rng.onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      });
      return;
    }

    // TAB 4: CHỮ (TIÊU ĐỀ, TRÍCH DẪN ==TỪ KHÓA==, ĐA PHỤ ĐỀ & NHẬP .SRT)
    if (L.state.activeTab === 'text') {
      if (!sc.headline || typeof sc.headline !== 'object') sc.headline = L.normalizeScene(sc).headline;
      if (!Array.isArray(sc.quotes)) sc.quotes = [];
      if (!Array.isArray(sc.subtitles)) sc.subtitles = [];

      const hl = sc.headline;
      const selQuote = L.state.selectedType === 'quote'
        ? sc.quotes.find((q) => q.id === L.state.selectedId) || null
        : null;
      const selSub = (!selQuote && L.state.selectedType !== 'headline' && L.state.selectedType !== 'social' && L.state.selectedType !== 'lowerthird')
        ? (sc.subtitles.find((s) => L.state.selectedType === 'subtitle' && s.id === L.state.selectedId) || sc.subtitles[0] || null)
        : null;
      if (selSub && (L.state.selectedType !== 'subtitle' || L.state.selectedId !== selSub.id)) {
        L.state.selectedType = 'subtitle';
        L.state.selectedId = selSub.id;
      }

      const quoteSectionHtml = `
        <div class="p-2.5 rounded-xl bg-zinc-950/70 border ${selQuote ? 'border-amber-500/60' : 'border-zinc-800'} space-y-2">
          <div class="flex items-center justify-between gap-1">
            <span class="font-bold text-amber-300 text-xs flex items-center gap-1.5">${L.ico('format_quote', 'ic-sm')} Trích Dẫn (${sc.quotes.length})</span>
            <button id="btnTabAddQuote" class="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-[10px] font-bold flex items-center gap-0.5">
              ${L.ico('add', 'ic-xs')} Trích dẫn
            </button>
          </div>
          ${sc.quotes.length > 1 ? `
            <div class="flex flex-wrap gap-1">
              ${sc.quotes.map((q, idx) => `
                <button data-qid="${q.id}" class="qt-pick px-2 py-0.5 rounded-md border text-[10px] font-semibold ${selQuote && q.id === selQuote.id ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'}">
                  #${idx + 1}
                </button>
              `).join('')}
            </div>
          ` : ''}

          ${selQuote ? `
            <div class="space-y-2 pt-1 border-t border-zinc-800/80">
              <div class="flex items-center justify-between">
                <span class="text-[10px] text-amber-300 font-semibold">Mẹo: bọc chữ bằng <code class="text-yellow-300">==từ khóa==</code> để tự tô bút nhớ</span>
                <button id="btnDelQuote" title="Xóa trích dẫn" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <input id="inpQtTitle" type="text" value="${L.escapeHtml(selQuote.title || '')}" placeholder="Nhãn / Tiêu đề..."
                  class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                <input id="inpQtSource" type="text" value="${L.escapeHtml(selQuote.source || '')}" placeholder="Nguồn trích dẫn..."
                  class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
              </div>
              <textarea id="txtQtBody" rows="3" placeholder="Nhập nội dung, dùng ==từ khóa== để tô sáng..."
                class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white">${L.escapeHtml(selQuote.body || '')}</textarea>
              <div class="grid grid-cols-3 gap-1.5 items-center">
                <select id="selQtStyle" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  <option value="paper" ${(selQuote.style || 'paper') === 'paper' ? 'selected' : ''}>Giấy báo sáng</option>
                  <option value="dark" ${selQuote.style === 'dark' ? 'selected' : ''}>Thẻ tối VOX</option>
                </select>
                <select id="selQtMarkAnim" class="px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  <option value="wipe" ${(selQuote.markAnim || 'wipe') === 'wipe' ? 'selected' : ''}>Quét bút nhớ</option>
                  <option value="instant" ${selQuote.markAnim === 'instant' ? 'selected' : ''}>Hiện tô ngay</option>
                </select>
                <input id="inpQtMarkColor" type="color" value="${selQuote.highlightColor || '#facc15'}" title="Màu tô sáng ==từ khóa==" class="w-full h-7 rounded bg-transparent cursor-pointer" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng khung</span><b id="valQtW" class="text-amber-300">${selQuote.boxWidth || 620}px</b></div>
                  <input id="rngQtW" type="range" min="220" max="${Math.max(240, L.state.width - 40)}" step="10" value="${selQuote.boxWidth || 620}" class="w-full" />
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ chữ</span><b id="valQtSize" class="text-amber-300">${selQuote.fontSize || 21}px</b></div>
                  <input id="rngQtSize" type="range" min="15" max="38" step="1" value="${selQuote.fontSize || 21}" class="w-full" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valQtStart">${(selQuote.startTime ?? 0).toFixed(1)}s</b></div>
                  <input id="rngQtStart" type="range" min="0" max="${dur}" step="0.1" value="${selQuote.startTime ?? 0}" class="w-full" />
                </div>
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valQtExit">${(selQuote.exitTime ?? dur).toFixed(1)}s</b></div>
                  <input id="rngQtExit" type="range" min="0" max="${dur}" step="0.1" value="${selQuote.exitTime ?? dur}" class="w-full" />
                </div>
              </div>
              <select id="selQtExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                ${exitEffectOptionsHtml(selQuote.exitEffect || 'none')}
              </select>
            </div>
          ` : ''}
        </div>
      `;

      body.innerHTML = `
        <div class="space-y-3">
          <div class="p-2.5 rounded-xl bg-zinc-950/70 border ${L.state.selectedType === 'headline' ? 'border-amber-500/60' : 'border-zinc-800'} space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-amber-400 text-xs flex items-center gap-1.5">${L.ico('title', 'ic-sm')} Tiêu Đề Chính (Headline)</span>
              <button id="btnResetHlPos" title="Đưa tiêu đề về chính giữa phía trên" class="px-2 py-0.5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] text-zinc-200 flex items-center gap-1">
                ${L.ico('align_vertical_top', 'ic-xs')} Căn giữa trên
              </button>
            </div>
            <textarea id="txtHeadline" rows="2" placeholder="Nhập tiêu đề cảnh..."
              class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white">${L.escapeHtml(hl.text || '')}</textarea>
            <div class="grid grid-cols-2 gap-1.5">
              <select id="selHlStyle" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                <option value="vox-bar" ${hl.style === 'vox-bar' ? 'selected' : ''}>Thanh VOX nổi bật</option>
                <option value="dark-box" ${hl.style === 'dark-box' ? 'selected' : ''}>Hộp tối báo chí</option>
                <option value="clean" ${hl.style === 'clean' ? 'selected' : ''}>Chữ trần không nền</option>
              </select>
              <select id="selHlAnim" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                <option value="pop" ${hl.anim === 'pop' ? 'selected' : ''}>Bật nảy (Pop)</option>
                <option value="typewriter" ${hl.anim === 'typewriter' ? 'selected' : ''}>Máy đánh chữ</option>
                <option value="slide" ${hl.anim === 'slide' ? 'selected' : ''}>Trượt xuống</option>
                <option value="fade" ${hl.anim === 'fade' ? 'selected' : ''}>Hiện dần</option>
              </select>
            </div>
            <div class="grid grid-cols-3 gap-1.5 items-center">
              <select id="selHlFont" class="col-span-2 px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                ${fontOptionsHtml(hl.font || 'auto')}
              </select>
              <input id="inpHlColor" type="color" value="${hl.highlightColor || '#f59e0b'}" title="Màu thanh tiêu đề" class="w-full h-7 rounded bg-transparent cursor-pointer" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valHlStart">${(hl.startTime ?? 0).toFixed(1)}s</b></div>
                <input id="rngHlStart" type="range" min="0" max="${dur}" step="0.1" value="${hl.startTime ?? 0}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valHlExit">${(hl.exitTime ?? dur).toFixed(1)}s</b></div>
                <input id="rngHlExit" type="range" min="0" max="${dur}" step="0.1" value="${hl.exitTime ?? dur}" class="w-full" />
              </div>
            </div>
            <select id="selHlExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${exitEffectOptionsHtml(hl.exitEffect || 'none')}
            </select>
          </div>

          ${quoteSectionHtml}
          ${L.renderSocialCardsInspectorSection ? L.renderSocialCardsInspectorSection(sc, dur, exitEffectOptionsHtml) : ''}
          ${L.renderLowerThirdInspectorSection ? L.renderLowerThirdInspectorSection(sc, dur, exitEffectOptionsHtml) : ''}

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2.5">
            <div class="flex items-center justify-between gap-1">
              <span class="font-bold text-zinc-200 text-xs flex items-center gap-1.5">${L.ico('subtitles', 'ic-sm text-sky-400')} Phụ Đề (${sc.subtitles.length})</span>
              <div class="flex items-center gap-1">
                <button id="btnTabImportSrt" title="Nhập tệp phụ đề .srt tự sinh khung phụ đề đúng mốc thời gian" class="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-[10px] font-bold flex items-center gap-0.5">
                  ${L.ico('upload_file', 'ic-xs')} .SRT
                </button>
                <button id="btnTabAddSub" class="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[10px] font-bold flex items-center gap-0.5">
                  ${L.ico('add', 'ic-xs')} Phụ Đề
                </button>
              </div>
            </div>
            ${sc.subtitles.length > 1 ? `
              <div class="flex flex-wrap gap-1">
                ${sc.subtitles.map((s, idx) => `
                  <button data-sid="${s.id}" class="sub-pick px-2 py-0.5 rounded-md border text-[10px] font-semibold ${selSub && s.id === selSub.id ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'}">
                    #${idx + 1}
                  </button>
                `).join('')}
              </div>
            ` : ''}

            ${selSub ? `
              <div class="space-y-2 pt-1 border-t border-zinc-800/80">
                <div class="flex items-center justify-between">
                  <span class="text-[10px] text-amber-300 font-semibold">Đang sửa phụ đề đã chọn</span>
                  <button id="btnDelSub" title="Xóa phụ đề" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
                </div>
                <textarea id="txtSubText" rows="3" placeholder="Nhập nội dung phụ đề..."
                  class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white">${L.escapeHtml(selSub.text || '')}</textarea>

                <div class="grid grid-cols-5 gap-1">
                  <button data-pos="top" title="Đặt trên cùng" class="sub-pos py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('align_vertical_top', 'ic-sm')}</button>
                  <button data-pos="mid" title="Đặt chính giữa" class="sub-pos py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('align_vertical_center', 'ic-sm')}</button>
                  <button data-pos="bot" title="Đặt dưới cùng" class="sub-pos py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('align_vertical_bottom', 'ic-sm')}</button>
                  <button data-pos="left" title="Đặt bên trái" class="sub-pos py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('align_horizontal_left', 'ic-sm')}</button>
                  <button data-pos="right" title="Đặt bên phải" class="sub-pos py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('align_horizontal_right', 'ic-sm')}</button>
                </div>

                <div class="pt-1.5 border-t border-zinc-800/80 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] text-zinc-400">Dáng khung</span>
                    <div class="grid grid-cols-3 gap-1 flex-1 max-w-[160px]">
                      <button data-shape="wide" title="Khung chữ nhật ngang" class="sub-shape py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('crop_landscape', 'ic-sm')}</button>
                      <button data-shape="square" title="Khung vuông" class="sub-shape py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('crop_square', 'ic-sm')}</button>
                      <button data-shape="tall" title="Khung chữ nhật dọc" class="sub-shape py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center">${L.ico('crop_portrait', 'ic-sm')}</button>
                    </div>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng khung</span><b id="valSubW" class="text-amber-300">${selSub.boxWidth ? selSub.boxWidth + 'px' : 'Tự động'}</b></div>
                      <input id="rngSubW" type="range" min="140" max="960" step="10" value="${selSub.boxWidth || 560}" class="w-full" />
                    </div>
                    <div>
                      <div class="flex justify-between text-[10px] text-zinc-400"><span>Cao tối thiểu</span><b id="valSubH" class="text-amber-300">${selSub.minHeight ? selSub.minHeight + 'px' : 'Tự động'}</b></div>
                      <input id="rngSubH" type="range" min="0" max="600" step="10" value="${selSub.minHeight || 0}" class="w-full" />
                    </div>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <div class="text-[10px] text-zinc-400 mb-1">Căn ngang</div>
                      <div class="grid grid-cols-3 gap-1">
                        <button data-align="left" title="Căn trái" class="sub-align py-1 rounded-lg border flex items-center justify-center ${(selSub.align || 'center') === 'left' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}">${L.ico('format_align_left', 'ic-sm')}</button>
                        <button data-align="center" title="Căn giữa" class="sub-align py-1 rounded-lg border flex items-center justify-center ${(selSub.align || 'center') === 'center' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}">${L.ico('format_align_center', 'ic-sm')}</button>
                        <button data-align="right" title="Căn phải" class="sub-align py-1 rounded-lg border flex items-center justify-center ${(selSub.align || 'center') === 'right' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}">${L.ico('format_align_right', 'ic-sm')}</button>
                      </div>
                    </div>
                    <div>
                      <div class="text-[10px] text-zinc-400 mb-1">Căn dọc</div>
                      <div class="grid grid-cols-3 gap-1">
                        <button data-valign="top" title="Căn trên" class="sub-valign py-1 rounded-lg border flex items-center justify-center ${(selSub.vAlign || 'middle') === 'top' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}">${L.ico('vertical_align_top', 'ic-sm')}</button>
                        <button data-valign="middle" title="Căn giữa dọc" class="sub-valign py-1 rounded-lg border flex items-center justify-center ${(selSub.vAlign || 'middle') === 'middle' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}">${L.ico('vertical_align_center', 'ic-sm')}</button>
                        <button data-valign="bottom" title="Căn dưới" class="sub-valign py-1 rounded-lg border flex items-center justify-center ${(selSub.vAlign || 'middle') === 'bottom' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}">${L.ico('vertical_align_bottom', 'ic-sm')}</button>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="pt-1.5 border-t border-zinc-800/80 space-y-2">
                  <div class="text-[10px] text-zinc-400">Kiểu khung &amp; Màu sắc</div>
                  <div class="grid grid-cols-3 gap-1 text-[10px] font-semibold">
                    <button data-substyle="dark" class="sub-style-btn py-1 rounded-lg border ${(selSub.bgStyle || 'dark') === 'dark' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-900 border-zinc-700 text-zinc-200'}">Đen mờ</button>
                    <button data-substyle="light" class="sub-style-btn py-1 rounded-lg border ${selSub.bgStyle === 'light' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-100 border-zinc-300 text-zinc-900'}">Giấy sáng</button>
                    <button data-substyle="vox" class="sub-style-btn py-1 rounded-lg border ${selSub.bgStyle === 'vox' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-amber-400/90 border-amber-500 text-zinc-950'}">Vàng VOX</button>
                    <button data-substyle="red" class="sub-style-btn py-1 rounded-lg border ${selSub.bgStyle === 'red' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-red-600/85 border-red-500 text-white'}">Đỏ nổi</button>
                    <button data-substyle="outline" class="sub-style-btn py-1 rounded-lg border ${selSub.bgStyle === 'outline' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-950 border-zinc-500 text-zinc-200'}">Viền khung</button>
                    <button data-substyle="none" class="sub-style-btn py-1 rounded-lg border ${selSub.bgStyle === 'none' ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-300'}">Không nền</button>
                  </div>
                  <div class="grid grid-cols-3 gap-2 items-center">
                    <div>
                      <div class="text-[10px] text-zinc-400 mb-0.5">Màu nền</div>
                      <input id="inpSubBgColor" type="color" value="${selSub.bgColor || '#09090b'}" class="w-full h-7 rounded bg-transparent cursor-pointer" />
                    </div>
                    <div>
                      <div class="text-[10px] text-zinc-400 mb-0.5">Màu chữ</div>
                      <input id="inpSubTxtColor" type="color" value="${selSub.textColor || '#fafafa'}" class="w-full h-7 rounded bg-transparent cursor-pointer" />
                    </div>
                    <div>
                      <div class="flex justify-between text-[10px] text-zinc-400"><span>Mờ nền</span><b id="valSubBgOpa">${selSub.bgStyle === 'none' ? 0 : (selSub.bgOpacity ?? 84)}%</b></div>
                      <input id="rngSubBgOpa" type="range" min="0" max="100" step="2" value="${selSub.bgStyle === 'none' ? 0 : (selSub.bgOpacity ?? 84)}" class="w-full" />
                    </div>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-1.5">
                  <select id="selSubFont" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                    ${fontOptionsHtml(selSub.font || 'auto')}
                  </select>
                  <select id="selSubAnim" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                    <option value="fade" ${selSub.anim === 'fade' ? 'selected' : ''}>Hiện dần</option>
                    <option value="karaoke" ${selSub.anim === 'karaoke' ? 'selected' : ''}>Karaoke từng từ (9:16)</option>
                    <option value="typewriter" ${selSub.anim === 'typewriter' ? 'selected' : ''}>Máy đánh chữ</option>
                    <option value="slide" ${selSub.anim === 'slide' ? 'selected' : ''}>Trượt lên</option>
                    <option value="pop" ${selSub.anim === 'pop' ? 'selected' : ''}>Bật nảy</option>
                  </select>
                </div>
                ${selSub.anim === 'karaoke' ? `
                  <div class="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/35 space-y-2">
                    <div class="grid grid-cols-3 gap-1.5 items-center">
                      <select id="selSubKarStyle" class="col-span-2 px-2 py-1 rounded bg-zinc-900 border border-amber-500/40 text-[11px] text-amber-100">
                        <option value="pill" ${(selSub.karaokeStyle || 'pill') === 'pill' ? 'selected' : ''}>Nổi khối màu từng từ</option>
                        <option value="reveal" ${selSub.karaokeStyle === 'reveal' ? 'selected' : ''}>Cả câu mờ → Sáng rõ dần</option>
                        <option value="word_by_word" ${selSub.karaokeStyle === 'word_by_word' ? 'selected' : ''}>Chạy từng từ 1 (Shorts)</option>
                        <option value="cumulative" ${selSub.karaokeStyle === 'cumulative' ? 'selected' : ''}>Hiện dồn từng từ</option>
                        <option value="color_wave" ${selSub.karaokeStyle === 'color_wave' ? 'selected' : ''}>Đổi màu &amp; Nảy chữ</option>
                      </select>
                      <input id="inpSubKarCol" type="color" value="${selSub.karaokeColor || '#f59e0b'}" title="Màu nhấn từ Karaoke" class="w-full h-7 rounded bg-transparent cursor-pointer" />
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                      <div>
                        <div class="flex justify-between text-[10px] text-zinc-300"><span>Tốc độ chạy</span><b id="valSubKarSpd" class="text-amber-300">${(selSub.karaokeSpeed || 1).toFixed(1)}x</b></div>
                        <input id="rngSubKarSpd" type="range" min="0.4" max="2.5" step="0.1" value="${selSub.karaokeSpeed || 1}" class="w-full" />
                      </div>
                      <div>
                        <div class="flex justify-between text-[10px] text-zinc-300"><span>Phóng to nhấn</span><b id="valSubKarScale" class="text-amber-300">${selSub.karaokeScale || 112}%</b></div>
                        <input id="rngSubKarScale" type="range" min="100" max="150" step="2" value="${selSub.karaokeScale || 112}" class="w-full" />
                      </div>
                    </div>
                    <button id="btnApplyAllKar" title="Đồng bộ kiểu, tốc độ, phóng to và màu Karaoke cho toàn bộ phụ đề"
                      class="w-full py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-extrabold">
                      Áp kiểu Karaoke này cho toàn bộ phụ đề
                    </button>
                  </div>
                ` : ''}
                <div>
                  <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ chữ</span><b id="valSubSize">${selSub.fontSize || 22}px</b></div>
                  <input id="rngSubSize" type="range" min="14" max="72" step="1" value="${selSub.fontSize || 22}" class="w-full" />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valSubStart">${(selSub.startTime ?? 0).toFixed(1)}s</b></div>
                    <input id="rngSubStart" type="range" min="0" max="${dur}" step="0.1" value="${selSub.startTime ?? 0}" class="w-full" />
                  </div>
                  <div>
                    <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valSubExit">${(selSub.exitTime ?? dur).toFixed(1)}s</b></div>
                    <input id="rngSubExit" type="range" min="0" max="${dur}" step="0.1" value="${selSub.exitTime ?? dur}" class="w-full" />
                  </div>
                </div>
                <select id="selSubExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                  ${exitEffectOptionsHtml(selSub.exitEffect || 'none')}
                </select>
              </div>
            ` : '<div class="text-[11px] text-zinc-500 text-center py-2">Chưa có phụ đề. Bấm "+ Phụ Đề" hoặc ".SRT" để thêm.</div>'}
          </div>
        </div>
      `;

      document.getElementById('btnResetHlPos').onclick = () => {
        hl.x = Math.round(L.state.width / 2);
        hl.y = 62;
        L.commitHistory();
        L.requestRender();
        L.showToast('Đã đưa tiêu đề về chính giữa phía trên');
      };

      document.getElementById('txtHeadline').oninput = (e) => {
        const hadText = !!(hl.text && hl.text.trim());
        hl.text = e.target.value;
        const hasText = !!(hl.text && hl.text.trim());
        const cardTitle = document.querySelector(`.scene-card[data-idx="${L.state.activeSceneIdx}"] .truncate`);
        if (cardTitle) cardTitle.textContent = hl.text || `Cảnh ${L.state.activeSceneIdx + 1}`;
        if (hadText !== hasText) {
          L.renderElementList();
          if (L.renderMiniTimeline) L.renderMiniTimeline();
        } else {
          L.updateElementRowLabel('headline', hl.text);
        }
        L.requestRender();
      };
      document.getElementById('txtHeadline').onchange = () => L.commitHistory();
      document.getElementById('selHlStyle').onchange = (e) => { hl.style = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('selHlAnim').onchange = (e) => { hl.anim = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('selHlFont').onchange = (e) => { hl.font = e.target.value; L.commitHistory(); L.requestRender(); };
      document.getElementById('inpHlColor').oninput = (e) => { hl.highlightColor = e.target.value; L.requestRender(); };
      document.getElementById('inpHlColor').onchange = () => L.commitHistory();
      document.getElementById('rngHlStart').oninput = (e) => { hl.startTime = parseFloat(e.target.value); document.getElementById('valHlStart').textContent = hl.startTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngHlStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('rngHlExit').oninput = (e) => { hl.exitTime = parseFloat(e.target.value); document.getElementById('valHlExit').textContent = hl.exitTime.toFixed(1) + 's'; L.requestRender(); };
      document.getElementById('rngHlExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
      document.getElementById('selHlExit').onchange = (e) => { hl.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };

      // Sự kiện Trích dẫn báo chí + ==từ khóa==
      document.getElementById('btnTabAddQuote').onclick = L.addQuoteToActiveScene;
      body.querySelectorAll('.qt-pick').forEach((b) => {
        b.onclick = () => L.selectElement('quote', b.dataset.qid, 'text');
      });
      if (selQuote) {
        document.getElementById('btnDelQuote').onclick = () => {
          if (blockIfLocked(selQuote)) return;
          sc.quotes = sc.quotes.filter((q) => q.id !== selQuote.id);
          L.state.selectedType = 'scene'; L.state.selectedId = null;
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
        document.getElementById('inpQtTitle').oninput = (e) => {
          selQuote.title = e.target.value;
          L.updateElementRowLabel(selQuote.id, selQuote.title || selQuote.body || 'Trích dẫn');
          L.requestRender();
        };
        document.getElementById('inpQtTitle').onchange = () => L.commitHistory();
        document.getElementById('inpQtSource').oninput = (e) => { selQuote.source = e.target.value; L.requestRender(); };
        document.getElementById('inpQtSource').onchange = () => L.commitHistory();
        document.getElementById('txtQtBody').oninput = (e) => { selQuote.body = e.target.value; L.requestRender(); };
        document.getElementById('txtQtBody').onchange = () => L.commitHistory();
        document.getElementById('selQtStyle').onchange = (e) => { selQuote.style = e.target.value; L.commitHistory(); L.requestRender(); };
        document.getElementById('selQtMarkAnim').onchange = (e) => { selQuote.markAnim = e.target.value; L.commitHistory(); L.requestRender(); };
        document.getElementById('inpQtMarkColor').oninput = (e) => { selQuote.highlightColor = e.target.value; L.requestRender(); };
        document.getElementById('inpQtMarkColor').onchange = () => L.commitHistory();
        document.getElementById('rngQtW').oninput = (e) => { selQuote.boxWidth = parseInt(e.target.value, 10); document.getElementById('valQtW').textContent = selQuote.boxWidth + 'px'; L.requestRender(); };
        document.getElementById('rngQtW').onchange = () => L.commitHistory();
        document.getElementById('rngQtSize').oninput = (e) => { selQuote.fontSize = parseInt(e.target.value, 10); document.getElementById('valQtSize').textContent = selQuote.fontSize + 'px'; L.requestRender(); };
        document.getElementById('rngQtSize').onchange = () => L.commitHistory();
        document.getElementById('rngQtStart').oninput = (e) => { selQuote.startTime = parseFloat(e.target.value); document.getElementById('valQtStart').textContent = selQuote.startTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngQtStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('rngQtExit').oninput = (e) => { selQuote.exitTime = parseFloat(e.target.value); document.getElementById('valQtExit').textContent = selQuote.exitTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngQtExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('selQtExit').onchange = (e) => { selQuote.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      }
if (L.bindSocialCardsInspectorEvents) L.bindSocialCardsInspectorEvents(sc, body, blockIfLocked);
if (L.bindLowerThirdInspectorEvents) L.bindLowerThirdInspectorEvents(sc, body, blockIfLocked);
      document.getElementById('btnTabAddSub').onclick = L.addSubtitleToActiveScene;
      const btnTabSrt = document.getElementById('btnTabImportSrt');
      if (btnTabSrt) btnTabSrt.onclick = () => document.getElementById('inpSrtFile')?.click();

      body.querySelectorAll('.sub-pick').forEach((b) => {
        b.onclick = () => L.selectElement('subtitle', b.dataset.sid, 'text');
      });

      if (selSub) {
        document.getElementById('btnDelSub').onclick = () => {
          if (blockIfLocked(selSub)) return;
          sc.subtitles = sc.subtitles.filter((s) => s.id !== selSub.id);
          L.state.selectedType = 'scene'; L.state.selectedId = null;
          L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
        };
        document.getElementById('txtSubText').oninput = (e) => {
          selSub.text = e.target.value;
          L.updateElementRowLabel(selSub.id, selSub.text || 'Phụ đề');
          L.requestRender();
        };
        document.getElementById('txtSubText').onchange = () => L.commitHistory();
        body.querySelectorAll('.sub-pos').forEach((b) => {
          b.onclick = () => {
            const p = b.dataset.pos;
            if (p === 'top') { selSub.x = L.state.width / 2; selSub.y = 140; }
            else if (p === 'mid') { selSub.x = L.state.width / 2; selSub.y = L.state.height / 2; }
            else if (p === 'bot') { selSub.x = L.state.width / 2; selSub.y = L.state.height - 75; }
            else if (p === 'left') { selSub.x = L.state.width * 0.24; selSub.y = L.state.height * 0.54; }
            else if (p === 'right') { selSub.x = L.state.width * 0.76; selSub.y = L.state.height * 0.54; }
            L.commitHistory(); L.requestRender();
          };
        });
        body.querySelectorAll('.sub-shape').forEach((b) => {
          b.onclick = () => {
            const sh = b.dataset.shape;
            if (sh === 'wide') { selSub.boxWidth = Math.min(680, L.state.width - 80); selSub.minHeight = 0; }
            else if (sh === 'square') { selSub.boxWidth = 320; selSub.minHeight = 260; }
            else if (sh === 'tall') { selSub.boxWidth = 240; selSub.minHeight = 380; }
            L.commitHistory(); L.renderInspector(); L.requestRender();
          };
        });
        document.getElementById('rngSubW').oninput = (e) => {
          selSub.boxWidth = parseInt(e.target.value, 10);
          document.getElementById('valSubW').textContent = selSub.boxWidth + 'px';
          L.requestRender();
        };
        document.getElementById('rngSubW').onchange = () => L.commitHistory();
        document.getElementById('rngSubH').oninput = (e) => {
          selSub.minHeight = parseInt(e.target.value, 10);
          document.getElementById('valSubH').textContent = selSub.minHeight ? selSub.minHeight + 'px' : 'Tự động';
          L.requestRender();
        };
        document.getElementById('rngSubH').onchange = () => L.commitHistory();
        body.querySelectorAll('.sub-align').forEach((b) => {
          b.onclick = () => { selSub.align = b.dataset.align; L.commitHistory(); L.renderInspector(); L.requestRender(); };
        });
        body.querySelectorAll('.sub-valign').forEach((b) => {
          b.onclick = () => { selSub.vAlign = b.dataset.valign; L.commitHistory(); L.renderInspector(); L.requestRender(); };
        });
        body.querySelectorAll('.sub-style-btn').forEach((b) => {
          b.onclick = () => {
            const st = b.dataset.substyle;
            selSub.bgStyle = st;
            if (st === 'dark') { selSub.bgColor = '#09090b'; selSub.textColor = '#fafafa'; selSub.bgOpacity = 84; }
            else if (st === 'light') { selSub.bgColor = '#f7f4ec'; selSub.textColor = '#18181b'; selSub.bgOpacity = 95; }
            else if (st === 'vox') { selSub.bgColor = '#f59e0b'; selSub.textColor = '#09090b'; selSub.bgOpacity = 96; }
            else if (st === 'red') { selSub.bgColor = '#dc2626'; selSub.textColor = '#ffffff'; selSub.bgOpacity = 92; }
            else if (st === 'outline') { selSub.bgColor = '#09090b'; selSub.textColor = '#fafafa'; selSub.bgOpacity = 35; }
            else if (st === 'none') { selSub.bgOpacity = 0; }
            L.commitHistory(); L.renderInspector(); L.requestRender();
          };
        });
        document.getElementById('inpSubBgColor').oninput = (e) => {
          selSub.bgColor = e.target.value;
          if (selSub.bgStyle === 'none') { selSub.bgStyle = 'custom'; selSub.bgOpacity = 85; }
          L.requestRender();
        };
        document.getElementById('inpSubBgColor').onchange = () => L.commitHistory();
        document.getElementById('inpSubTxtColor').oninput = (e) => { selSub.textColor = e.target.value; L.requestRender(); };
        document.getElementById('inpSubTxtColor').onchange = () => L.commitHistory();
        document.getElementById('rngSubBgOpa').oninput = (e) => {
          const val = parseInt(e.target.value, 10);
          selSub.bgOpacity = val;
          if (val === 0) selSub.bgStyle = 'none';
          else if (selSub.bgStyle === 'none') selSub.bgStyle = 'custom';
          document.getElementById('valSubBgOpa').textContent = val + '%';
          L.requestRender();
        };
        document.getElementById('rngSubBgOpa').onchange = () => L.commitHistory();
        document.getElementById('selSubFont').onchange = (e) => { selSub.font = e.target.value; L.commitHistory(); L.requestRender(); };
        document.getElementById('selSubAnim').onchange = (e) => { selSub.anim = e.target.value; L.commitHistory(); L.renderInspector(); L.requestRender(); };
        const selKarStyle = document.getElementById('selSubKarStyle');
        if (selKarStyle) {
          selKarStyle.onchange = (e) => { selSub.karaokeStyle = e.target.value; L.commitHistory(); L.requestRender(); };
        }
        const rngKarSpd = document.getElementById('rngSubKarSpd');
        if (rngKarSpd) {
          rngKarSpd.oninput = (e) => {
            selSub.karaokeSpeed = parseFloat(e.target.value);
            document.getElementById('valSubKarSpd').textContent = selSub.karaokeSpeed.toFixed(1) + 'x';
            L.requestRender();
          };
          rngKarSpd.onchange = () => L.commitHistory();
        }
        const rngKarScale = document.getElementById('rngSubKarScale');
        if (rngKarScale) {
          rngKarScale.oninput = (e) => {
            selSub.karaokeScale = parseInt(e.target.value, 10);
            document.getElementById('valSubKarScale').textContent = selSub.karaokeScale + '%';
            L.requestRender();
          };
          rngKarScale.onchange = () => L.commitHistory();
        }
        const inpKarCol = document.getElementById('inpSubKarCol');
        if (inpKarCol) {
          inpKarCol.oninput = (e) => { selSub.karaokeColor = e.target.value; L.requestRender(); };
          inpKarCol.onchange = () => L.commitHistory();
        }
        const btnAllKar = document.getElementById('btnApplyAllKar');
        if (btnAllKar) {
          btnAllKar.onclick = () => {
            const col = selSub.karaokeColor || '#f59e0b';
            const style = selSub.karaokeStyle || 'pill';
            const spd = selSub.karaokeSpeed || 1.0;
            const sc = selSub.karaokeScale || 112;
            const fSz = selSub.fontSize || 22;
            let count = 0;
            (L.state.scenes || []).forEach((sItem) => {
              (sItem.subtitles || []).forEach((sb) => {
                sb.anim = 'karaoke';
                sb.karaokeColor = col;
                sb.karaokeStyle = style;
                sb.karaokeSpeed = spd;
                sb.karaokeScale = sc;
                sb.fontSize = fSz;
                count++;
              });
            });
            L.commitHistory();
            L.requestRender();
            L.showToast(`Đã đồng bộ Karaoke cho ${count} khung phụ đề`);
          };
        }
        document.getElementById('rngSubSize').oninput = (e) => { selSub.fontSize = parseInt(e.target.value, 10); document.getElementById('valSubSize').textContent = selSub.fontSize + 'px'; L.requestRender(); };
        document.getElementById('rngSubSize').onchange = () => L.commitHistory();
        document.getElementById('rngSubStart').oninput = (e) => { selSub.startTime = parseFloat(e.target.value); document.getElementById('valSubStart').textContent = selSub.startTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngSubStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('rngSubExit').oninput = (e) => { selSub.exitTime = parseFloat(e.target.value); document.getElementById('valSubExit').textContent = selSub.exitTime.toFixed(1) + 's'; L.requestRender(); };
        document.getElementById('rngSubExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
        document.getElementById('selSubExit').onchange = (e) => { selSub.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
      }
    }
  };

  L.renderAllUI = () => {
    L.renderSceneList();
    L.renderElementList();
    L.renderTabsUI();
    L.renderInspector();
    L.syncTimelineUI(true);
    if (L.renderMiniTimeline) L.renderMiniTimeline();
  };
})();