/**
 * ProjectManager – Quản lý dự án nhiều trang, khung Panel (gồm Tròn/Elip/Oval),
 * Dao cắt khung (Panel Knife), Rãnh khung đồng loạt (Gutter Spacing),
 * Phân lớp chuẩn (Screentone dưới nhân vật), Sắp xếp/Kéo-thả lớp, Bong bóng đôi, Khóa nền & Kịch bản.
 */
class ProjectManager {
  static ROLE_ORDER = {
    background: 10,
    'bg-effect': 15, // Screentone & Khung cảm xúc (nằm trên nền, dưới nhân vật)
    character: 20,
    object: 25,
    bubble: 30,
    text: 35,
    effect: 40       // Hiệu ứng hành động, chỉ dẫn & chữ tượng thanh (trên nhân vật)
  };

  static TEXT_PRESETS = [
    {
      id: 'plain', name: 'Văn bản tự do', desc: 'Chữ không nền, không viền',
      text: 'Nhập văn bản của bạn...', fontSize: 20, fontWeight: '600', textColor: '#111111',
      hasBg: false, bgColor: '#ffffff', bgOpacity: 1, borderWidth: 0, borderColor: '#111111', cornerRadius: 0, w: 220, h: 64
    },
    {
      id: 'heading', name: 'Tiêu đề lớn', desc: 'Chữ đậm nổi bật cho tiêu đề cảnh',
      text: 'TIÊU ĐỀ CẢNH', fontSize: 30, fontWeight: '800', textColor: '#111111',
      hasBg: false, bgColor: '#f5c518', bgOpacity: 1, borderWidth: 0, borderColor: '#111111', cornerRadius: 0, w: 260, h: 68
    },
    {
      id: 'box-light', name: 'Khung chữ nền sáng', desc: 'Khung văn bản có nền kem và viền mảnh',
      text: 'Khung văn bản có nền và viền tùy chỉnh...', fontSize: 15, fontWeight: '600', textColor: '#111111',
      hasBg: true, bgColor: '#fff8dc', bgOpacity: 0.96, borderWidth: 2, borderColor: '#111111', cornerRadius: 6, w: 260, h: 78
    },
    {
      id: 'box-accent', name: 'Thẻ tiêu đề vàng', desc: 'Khung chữ nổi bật phong cách biên tập',
      text: 'CHƯƠNG 1: KHỞI ĐẦU', fontSize: 17, fontWeight: '800', textColor: '#111111',
      hasBg: true, bgColor: '#f5c518', bgOpacity: 1, borderWidth: 2, borderColor: '#111111', cornerRadius: 4, w: 250, h: 56
    },
    {
      id: 'box-dark', name: 'Khung chữ nền tối', desc: 'Chữ sáng trên nền tối rõ nét',
      text: 'HÀ NỘI — 07:30 SÁNG', fontSize: 15, fontWeight: '700', textColor: '#f5c518',
      hasBg: true, bgColor: '#181b22', bgOpacity: 0.95, borderWidth: 1.5, borderColor: '#f5c518', cornerRadius: 6, w: 240, h: 54
    }
  ];

  constructor(templateManager) {
    this.templateManager = templateManager;
    this.project = null;
    this.currentPageIndex = 0;
    this.copiedPage = null;
  }

  uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  isEllipsePanel(panel) {
    return !!(
      panel &&
      panel.type === 'panel' &&
      ['circle', 'ellipse', 'oval'].includes(panel.shape) &&
      !(panel.points && panel.points.length >= 3)
    );
  }

  createNewProject(name = 'Truyện Chưa Đặt Tên', presetKey = 'A4') {
    const preset = this.templateManager.pagePresets[presetKey] || this.templateManager.pagePresets.A4;
    this.project = {
      version: '1.4',
      id: this.uid('proj'),
      name,
      pagePreset: presetKey,
      width: preset.width,
      height: preset.height,
      showPageNumber: true,
      pageNumberPos: 'bottom-center',
      pageNumberStart: 1,
      scriptText: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      pages: [this.createPage('Trang 1', preset.width, preset.height)]
    };
    this.currentPageIndex = 0;
    this.applyPageTemplate(this.templateManager.pageTemplates[0], { replace: true });
    return this.project;
  }

  createPage(name, width, height) {
    return {
      id: this.uid('page'),
      name,
      width: width || (this.project ? this.project.width : 794),
      height: height || (this.project ? this.project.height : 1123),
      background: '#ffffff',
      gutterSize: 12,
      objects: []
    };
  }

  getCurrentPage() {
    if (!this.project || !this.project.pages.length) return null;
    this.currentPageIndex = Math.max(0, Math.min(this.currentPageIndex, this.project.pages.length - 1));
    return this.project.pages[this.currentPageIndex];
  }

  getPanels(page = null) {
    const p = page || this.getCurrentPage();
    return p ? p.objects.filter(o => o.type === 'panel') : [];
  }

  getPanelChildren(panelId, page = null) {
    const p = page || this.getCurrentPage();
    return p ? p.objects.filter(o => o.type !== 'panel' && o.panelId === panelId) : [];
  }

  getFreeObjects(page = null) {
    const p = page || this.getCurrentPage();
    if (!p) return [];
    const panelIds = new Set(p.objects.filter(o => o.type === 'panel').map(o => o.id));
    return p.objects.filter(o => o.type !== 'panel' && (!o.panelId || !panelIds.has(o.panelId)));
  }

  addPage(name) {
    const idx = this.project.pages.length + 1;
    const p = this.createPage(name || `Trang ${idx}`, this.project.width, this.project.height);
    this.project.pages.push(p);
    this.currentPageIndex = this.project.pages.length - 1;
    return p;
  }

  duplicateCurrentPage() {
    const cur = this.getCurrentPage();
    if (!cur) return null;
    const clone = JSON.parse(JSON.stringify(cur));
    clone.id = this.uid('page');
    clone.name = cur.name + ' (Bản sao)';
    const idMap = new Map();
    const chainMap = new Map();
    const groupMap = new Map();
    clone.objects.forEach(o => {
      const nid = this.uid(o.type);
      idMap.set(o.id, nid);
      o.id = nid;
      if (o.bubbleChainId) {
        if (!chainMap.has(o.bubbleChainId)) chainMap.set(o.bubbleChainId, this.uid('bchain'));
        o.bubbleChainId = chainMap.get(o.bubbleChainId);
      }
      if (o.groupId) {
        if (!groupMap.has(o.groupId)) groupMap.set(o.groupId, this.uid('grp'));
        o.groupId = groupMap.get(o.groupId);
      }
    });
    clone.objects.forEach(o => {
      if (o.panelId && idMap.has(o.panelId)) o.panelId = idMap.get(o.panelId);
    });
    this.project.pages.splice(this.currentPageIndex + 1, 0, clone);
    this.currentPageIndex += 1;
    return clone;
  }

  copyCurrentPage() {
    const cur = this.getCurrentPage();
    if (cur) this.copiedPage = JSON.parse(JSON.stringify(cur));
  }

  pastePage() {
    if (!this.copiedPage) return null;
    const clone = JSON.parse(JSON.stringify(this.copiedPage));
    clone.id = this.uid('page');
    clone.name = clone.name + ' (Đã dán)';
    const idMap = new Map();
    const chainMap = new Map();
    const groupMap = new Map();
    clone.objects.forEach(o => {
      const nid = this.uid(o.type);
      idMap.set(o.id, nid);
      o.id = nid;
      if (o.bubbleChainId) {
        if (!chainMap.has(o.bubbleChainId)) chainMap.set(o.bubbleChainId, this.uid('bchain'));
        o.bubbleChainId = chainMap.get(o.bubbleChainId);
      }
      if (o.groupId) {
        if (!groupMap.has(o.groupId)) groupMap.set(o.groupId, this.uid('grp'));
        o.groupId = groupMap.get(o.groupId);
      }
    });
    clone.objects.forEach(o => {
      if (o.panelId && idMap.has(o.panelId)) o.panelId = idMap.get(o.panelId);
    });
    this.project.pages.splice(this.currentPageIndex + 1, 0, clone);
    this.currentPageIndex += 1;
    return clone;
  }

  deletePage(index) {
    if (this.project.pages.length <= 1) return false;
    this.project.pages.splice(index, 1);
    this.currentPageIndex = Math.max(0, Math.min(this.currentPageIndex, this.project.pages.length - 1));
    return true;
  }

  reorderPage(fromIdx, toIdx) {
    if (fromIdx === toIdx) return;
    const [moved] = this.project.pages.splice(fromIdx, 1);
    this.project.pages.splice(toIdx, 0, moved);
    this.currentPageIndex = toIdx;
  }

  applyPageTemplate(tpl, options = { replace: false }) {
    const page = options.newPage ? this.addPage(tpl.name) : this.getCurrentPage();
    if (!page) return;
    if (options.replace) {
      page.objects = page.objects.filter(o => o.type !== 'panel');
    }
    page.gutterSize = page.gutterSize ?? 12;
    const newPanels = tpl.panels.map((p, idx) => ({
      id: this.uid('panel'),
      type: 'panel',
      name: `Khung ${idx + 1}`,
      shape: p.shape || 'rect',
      x: Math.round(p.x * page.width),
      y: Math.round(p.y * page.height),
      w: Math.round(p.w * page.width),
      h: Math.round(p.h * page.height),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fill: p.fill || '#f8fafc',
      borderColor: '#111111',
      borderWidth: p.borderWidth !== undefined ? p.borderWidth : 3,
      borderStyle: p.borderStyle || 'solid',
      cornerRadius: p.radius || (p.shape === 'rounded' ? 18 : 0),
      points: p.points ? JSON.parse(JSON.stringify(p.points)) : null,
      clipping: true
    }));

    if (options.replace) {
      const validIds = new Set(newPanels.map(p => p.id));
      page.objects.forEach(o => {
        if (o.panelId && !validIds.has(o.panelId)) {
          o.panelId = null;
        }
      });
    }
    page.objects = [...newPanels, ...page.objects];
  }

  createPanelFromShape(shapeDef, x = 80, y = 80) {
    const existingCount = this.getPanels().length;
    return {
      id: this.uid('panel'),
      type: 'panel',
      name: `${shapeDef.name} ${existingCount + 1}`,
      shape: shapeDef.id,
      x, y,
      w: shapeDef.w || 260,
      h: shapeDef.h || 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fill: '#f8fafc',
      borderColor: '#111111',
      borderWidth: shapeDef.borderWidth !== undefined ? shapeDef.borderWidth : 3,
      borderStyle: 'solid',
      cornerRadius: shapeDef.radius || 0,
      points: shapeDef.points ? JSON.parse(JSON.stringify(shapeDef.points)) : null,
      clipping: true
    };
  }

  // ============================================================================
  // PANEL KNIFE / GUTTER SPLIT (Sutherland-Hodgman Half-Plane Polygon Clipping)
  // ============================================================================
  _getPanelPolygonWorld(panel) {
    let rawPts;
    if (panel.points && panel.points.length >= 3) {
      rawPts = panel.points.map(([px, py]) => [panel.x + px * panel.w, panel.y + py * panel.h]);
    } else if (this.isEllipsePanel(panel)) {
      const steps = 32;
      const cx = panel.x + panel.w / 2;
      const cy = panel.y + panel.h / 2;
      const rx = panel.w / 2;
      const ry = panel.h / 2;
      rawPts = [];
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        rawPts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
      }
    } else {
      rawPts = [
        [panel.x, panel.y],
        [panel.x + panel.w, panel.y],
        [panel.x + panel.w, panel.y + panel.h],
        [panel.x, panel.y + panel.h]
      ];
    }

    if (!panel.rotation) return rawPts;
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    const rad = (panel.rotation * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    return rawPts.map(([px, py]) => {
      const dx = px - cx, dy = py - cy;
      return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
    });
  }

  _clipPolygonHalfPlane(poly, originX, originY, nx, ny, minSignedDist) {
    if (!poly.length) return [];
    const out = [];
    const evalDist = (p) => (p[0] - originX) * nx + (p[1] - originY) * ny - minSignedDist;

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const da = evalDist(a);
      const db = evalDist(b);
      const aIn = da >= -1e-4;
      const bIn = db >= -1e-4;

      if (aIn && bIn) {
        out.push(b);
      } else if (aIn && !bIn) {
        const t = da / (da - db);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      } else if (!aIn && bIn) {
        const t = da / (da - db);
        out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        out.push(b);
      }
    }
    return out;
  }

  _polygonArea(poly) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      area += x1 * y2 - x2 * y1;
    }
    return Math.abs(area) * 0.5;
  }

  _pointInPolygon(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  _segmentIntersectsPolygon(x1, y1, x2, y2, poly) {
    if (this._pointInPolygon(x1, y1, poly) || this._pointInPolygon(x2, y2, poly)) return true;
    const cross = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const segsHit = (ax, ay, bx, by, cx, cy, dx, dy) => {
      const d1 = cross(cx, cy, dx, dy, ax, ay);
      const d2 = cross(cx, cy, dx, dy, bx, by);
      const d3 = cross(ax, ay, bx, by, cx, cy);
      const d4 = cross(ax, ay, bx, by, dx, dy);
      return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
    };
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      if (segsHit(x1, y1, x2, y2, a[0], a[1], b[0], b[1])) return true;
    }
    return false;
  }

  _isAxisAlignedRect(poly, minX, minY, maxX, maxY) {
    if (poly.length !== 4) return false;
    const eps = 1.5;
    return poly.every(([px, py]) =>
      (Math.abs(px - minX) <= eps || Math.abs(px - maxX) <= eps) &&
      (Math.abs(py - minY) <= eps || Math.abs(py - maxY) <= eps)
    );
  }

  _polygonToPanel(basePanel, poly, nameSuffix) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    poly.forEach(([px, py]) => {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    });
    const w = Math.max(24, Math.round(maxX - minX));
    const h = Math.max(24, Math.round(maxY - minY));
    const isRect = this._isAxisAlignedRect(poly, minX, minY, maxX, maxY);
    const normPts = isRect
      ? null
      : poly.map(([px, py]) => [
          Number(Math.max(0, Math.min(1, (px - minX) / Math.max(1, maxX - minX))).toFixed(4)),
          Number(Math.max(0, Math.min(1, (py - minY) / Math.max(1, maxY - minY))).toFixed(4))
        ]);

    return {
      ...JSON.parse(JSON.stringify(basePanel)),
      id: this.uid('panel'),
      name: `${basePanel.name}${nameSuffix}`,
      shape: isRect ? 'rect' : 'polygon',
      x: Math.round(minX),
      y: Math.round(minY),
      w,
      h,
      rotation: 0,
      points: normPts
    };
  }

  /**
   * Splits every unlocked visible panel intersected by segment (x1,y1)-(x2,y2) into 2 panels with a gutter.
   * Returns count of split panels.
   */
  splitPanelsByLine(x1, y1, x2, y2, gutterSize = null) {
    const page = this.getCurrentPage();
    if (!page) return 0;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 16) return 0;

    const nx = -dy / len;
    const ny = dx / len;
    const halfGutter = Math.max(2, (gutterSize !== null ? gutterSize : (page.gutterSize ?? 12)) / 2);

    const panels = this.getPanels(page).filter(p => p.visible !== false && !p.locked);
    let splitCount = 0;

    for (const panel of panels) {
      const worldPoly = this._getPanelPolygonWorld(panel);
      if (!this._segmentIntersectsPolygon(x1, y1, x2, y2, worldPoly)) continue;

      const polyA = this._clipPolygonHalfPlane(worldPoly, x1, y1, nx, ny, halfGutter);
      const polyB = this._clipPolygonHalfPlane(worldPoly, x1, y1, -nx, -ny, halfGutter);
      if (polyA.length < 3 || polyB.length < 3) continue;
      if (this._polygonArea(polyA) < 400 || this._polygonArea(polyB) < 400) continue;

      const panelA = this._polygonToPanel(panel, polyA, 'A');
      const panelB = this._polygonToPanel(panel, polyB, 'B');

      const idx = page.objects.findIndex(o => o.id === panel.id);
      if (idx === -1) continue;
      page.objects.splice(idx, 1, panelA, panelB);

      // Reassign children to whichever split half contains their center
      page.objects.forEach(child => {
        if (child.type !== 'panel' && child.panelId === panel.id) {
          const cx = child.x + child.w / 2;
          const cy = child.y + child.h / 2;
          const dSide = (cx - x1) * nx + (cy - y1) * ny;
          child.panelId = dSide >= 0 ? panelA.id : panelB.id;
        }
      });

      splitCount++;
    }
    return splitCount;
  }

  /**
   * Uniformly adjusts interior gutter spacing between all panels on a page without drifting outer margins.
   */
  captureGutterSnapshot(page = null) {
    const p = page || this.getCurrentPage();
    if (!p) return null;
    const panels = this.getPanels(p).filter(o => !o.locked);
    if (panels.length < 2) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    panels.forEach(pl => {
      if (pl.x < minX) minX = pl.x;
      if (pl.y < minY) minY = pl.y;
      if (pl.x + pl.w > maxX) maxX = pl.x + pl.w;
      if (pl.y + pl.h > maxY) maxY = pl.y + pl.h;
    });
    return {
      baseGutter: p.gutterSize ?? 12,
      bounds: { minX, minY, maxX, maxY },
      items: panels.map(pl => ({ id: pl.id, x: pl.x, y: pl.y, w: pl.w, h: pl.h }))
    };
  }

  applyGutterFromSnapshot(snapshot, newGutter, page = null) {
    const p = page || this.getCurrentPage();
    if (!p) return;
    p.gutterSize = newGutter;
    if (!snapshot || !snapshot.items.length) return;

    const halfDelta = (newGutter - snapshot.baseGutter) / 2;
    const { minX, minY, maxX, maxY } = snapshot.bounds;
    const marginTol = 20;

    snapshot.items.forEach(orig => {
      const panel = p.objects.find(o => o.id === orig.id);
      if (!panel) return;
      let left = orig.x;
      let top = orig.y;
      let right = orig.x + orig.w;
      let bottom = orig.y + orig.h;

      if (left > minX + marginTol) left += halfDelta;
      if (right < maxX - marginTol) right -= halfDelta;
      if (top > minY + marginTol) top += halfDelta;
      if (bottom < maxY - marginTol) bottom -= halfDelta;

      if (right - left >= 30) {
        panel.x = Math.round(left);
        panel.w = Math.round(right - left);
      }
      if (bottom - top >= 30) {
        panel.y = Math.round(top);
        panel.h = Math.round(bottom - top);
      }
    });
  }

  // ============================================================================
  // LOCK / UNLOCK BACKGROUND LAYERS IN ACTIVE PANEL (OR PAGE)
  // ============================================================================
  areBackgroundsLocked(panelId = null) {
    const page = this.getCurrentPage();
    if (!page) return false;
    const bgs = page.objects.filter(o =>
      o.type !== 'panel' && o.layerRole === 'background' && (!panelId || o.panelId === panelId)
    );
    return bgs.length > 0 && bgs.every(o => o.locked);
  }

  toggleLockBackgrounds(panelId = null) {
    const page = this.getCurrentPage();
    if (!page) return { count: 0, locked: false };
    let bgs = page.objects.filter(o =>
      o.type !== 'panel' && o.layerRole === 'background' && (!panelId || o.panelId === panelId)
    );
    if (!bgs.length && panelId) {
      bgs = page.objects.filter(o => o.type !== 'panel' && o.layerRole === 'background');
    }
    if (!bgs.length) return { count: 0, locked: false };
    const nextLock = !bgs.every(o => o.locked);
    bgs.forEach(o => { o.locked = nextLock; });
    return { count: bgs.length, locked: nextLock };
  }

  // ============================================================================
  // CONNECTED BUBBLES (BONG BÓNG ĐÔI)
  // ============================================================================
  spawnConnectedBubble(sourceBubble) {
    if (!sourceBubble || sourceBubble.type !== 'bubble') return null;
    if (!sourceBubble.bubbleChainId) {
      sourceBubble.bubbleChainId = this.uid('bchain');
    }
    const copy = JSON.parse(JSON.stringify(sourceBubble));
    copy.id = this.uid('bubble');
    copy.name = sourceBubble.name + ' (Nối)';
    copy.x = Math.round(sourceBubble.x + sourceBubble.w * 0.68);
    copy.y = Math.round(sourceBubble.y + sourceBubble.h * 0.52);
    copy.text = 'Và câu tiếp theo...';
    copy.hasTail = false;
    copy.bubbleChainId = sourceBubble.bubbleChainId;
    this.addObject(copy);
    return copy;
  }

  connectBubbles(ids) {
    const bubbles = ids
      .map(id => this.getObjectById(id))
      .filter(o => o && o.type === 'bubble');
    if (bubbles.length < 2) return false;
    const existingChain = bubbles.find(b => b.bubbleChainId)?.bubbleChainId;
    const chainId = existingChain || this.uid('bchain');
    const ref = bubbles[0];
    bubbles.forEach((b, idx) => {
      b.bubbleChainId = chainId;
      b.panelId = ref.panelId;
      b.overflowMode = ref.overflowMode;
      b.overlayOtherPanels = ref.overlayOtherPanels;
      if (idx > 0) b.hasTail = false;
    });
    return true;
  }

  disconnectBubble(id) {
    const obj = this.getObjectById(id);
    if (!obj || !obj.bubbleChainId) return false;
    const oldChain = obj.bubbleChainId;
    obj.bubbleChainId = null;
    const page = this.getCurrentPage();
    if (page) {
      const remaining = page.objects.filter(o => o.bubbleChainId === oldChain);
      if (remaining.length <= 1) {
        remaining.forEach(r => { r.bubbleChainId = null; });
      }
    }
    return true;
  }

  createTextObject(presetId = 'plain', x = 140, y = 140, panelId = null) {
    const p = ProjectManager.TEXT_PRESETS.find(t => t.id === presetId) || ProjectManager.TEXT_PRESETS[0];
    return {
      id: this.uid('text'),
      type: 'text',
      name: p.name,
      panelId: panelId || null,
      layerRole: 'text',
      overflowMode: 'clipped',
      x: Math.round(x),
      y: Math.round(y),
      w: p.w,
      h: p.h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: p.text,
      fontFamily: '"Be Vietnam Pro", "Segoe UI", Arial, sans-serif',
      fontSize: p.fontSize,
      fontWeight: p.fontWeight,
      fontStyle: 'normal',
      textColor: p.textColor,
      textAlign: 'center',
      lineHeight: 1.35,
      padding: 10,
      hasBg: p.hasBg,
      bgColor: p.bgColor,
      bgOpacity: p.bgOpacity,
      borderColor: p.borderColor,
      borderWidth: p.borderWidth,
      cornerRadius: p.cornerRadius
    };
  }

  /**
   * Inserts object at the right role slot inside its panel without overwriting manual z-order edits.
   */
  addObject(obj) {
    const page = this.getCurrentPage();
    if (!page) return;
    if (obj.type !== 'panel') {
      if (!obj.overflowMode) obj.overflowMode = 'clipped';
      if (!obj.layerRole) {
        obj.layerRole = obj.type === 'bubble' ? 'bubble'
          : obj.type === 'text' ? 'text'
          : (obj.type === 'sfx' || obj.type === 'gfx') ? 'effect'
          : 'character';
      }
    }

    if (obj.type !== 'panel' && obj.panelId) {
      const newRank = ProjectManager.ROLE_ORDER[obj.layerRole] || 20;
      let lastLeqIdx = -1;
      let firstSiblingIdx = -1;
      for (let i = 0; i < page.objects.length; i++) {
        const o = page.objects[i];
        if (o.type !== 'panel' && o.panelId === obj.panelId) {
          if (firstSiblingIdx === -1) firstSiblingIdx = i;
          const r = ProjectManager.ROLE_ORDER[o.layerRole] || 20;
          if (r <= newRank) lastLeqIdx = i;
        }
      }
      if (lastLeqIdx !== -1) {
        page.objects.splice(lastLeqIdx + 1, 0, obj);
        return;
      }
      if (firstSiblingIdx !== -1) {
        page.objects.splice(firstSiblingIdx, 0, obj);
        return;
      }
    }

    page.objects.push(obj);
  }

  sortPanelChildrenByRole(panelId) {
    const page = this.getCurrentPage();
    if (!page) return;
    const predicate = o => o.type !== 'panel' && o.panelId === panelId;
    const children = page.objects.filter(predicate);
    children.sort((a, b) => {
      const ra = ProjectManager.ROLE_ORDER[a.layerRole] || 20;
      const rb = ProjectManager.ROLE_ORDER[b.layerRole] || 20;
      return ra - rb;
    });
    this._replaceGroupOrder(page, predicate, children);
  }

  getObjectById(id) {
    const page = this.getCurrentPage();
    return page ? page.objects.find(o => o.id === id) : null;
  }

  deleteObjects(ids) {
    const page = this.getCurrentPage();
    if (!page || !ids.length) return;
    const set = new Set(ids);

    // Dọn chuỗi bong bóng đôi và nhóm trước khi xóa
    const affectedGroups = new Set();
    const deletedPanels = new Set();
    page.objects.forEach(o => {
      if (set.has(o.id)) {
        if (o.type === 'bubble' && o.bubbleChainId) this.disconnectBubble(o.id);
        if (o.groupId) affectedGroups.add(o.groupId);
        if (o.type === 'panel') deletedPanels.add(o.id);
      }
    });

    page.objects = page.objects.filter(o => !set.has(o.id));

    // Giải phóng đối tượng con nếu khung cha bị xóa
    if (deletedPanels.size) {
      page.objects.forEach(o => {
        if (o.panelId && deletedPanels.has(o.panelId)) {
          o.panelId = null;
        }
      });
    }

    // Dọn nhóm chỉ còn 1 đối tượng
    if (affectedGroups.size) {
      affectedGroups.forEach(gid => {
        const members = page.objects.filter(o => o.groupId === gid);
        if (members.length <= 1) {
          members.forEach(m => { delete m.groupId; });
        }
      });
    }
  }

  duplicateObjects(ids) {
    const page = this.getCurrentPage();
    if (!page) return [];
    const created = [];
    ids.forEach(id => {
      const orig = this.getObjectById(id);
      if (!orig) return;
      const copy = JSON.parse(JSON.stringify(orig));
      copy.id = this.uid(copy.type);
      copy.name = copy.name + ' (Bản sao)';
      copy.x += 20;
      copy.y += 20;
      if (copy.bubbleChainId) copy.bubbleChainId = null;
      if (copy.groupId) delete copy.groupId;
      const idx = page.objects.indexOf(orig);
      if (idx !== -1) page.objects.splice(idx + 1, 0, copy);
      else page.objects.push(copy);
      created.push(copy.id);
    });
    return created;
  }

  _replaceGroupOrder(page, predicate, orderedGroup) {
    let cursor = 0;
    for (let i = 0; i < page.objects.length; i++) {
      if (predicate(page.objects[i])) {
        page.objects[i] = orderedGroup[cursor++];
      }
    }
  }

  reorderLayer(id, action) {
    const page = this.getCurrentPage();
    if (!page) return false;
    const obj = this.getObjectById(id);
    if (!obj) return false;

    const panelIds = new Set(page.objects.filter(o => o.type === 'panel').map(o => o.id));
    let predicate;
    if (obj.type === 'panel') {
      predicate = o => o.type === 'panel';
    } else if (obj.panelId && panelIds.has(obj.panelId)) {
      const pid = obj.panelId;
      predicate = o => o.type !== 'panel' && o.panelId === pid;
    } else {
      predicate = o => o.type !== 'panel' && (!o.panelId || !panelIds.has(o.panelId));
    }

    const group = page.objects.filter(predicate);
    const idx = group.findIndex(o => o.id === id);
    if (idx === -1) return false;

    let nextIdx = idx;
    if (action === 'front') nextIdx = group.length - 1;
    else if (action === 'back') nextIdx = 0;
    else if (action === 'forward') nextIdx = Math.min(group.length - 1, idx + 1);
    else if (action === 'backward') nextIdx = Math.max(0, idx - 1);

    if (nextIdx === idx) return false;
    const [item] = group.splice(idx, 1);
    group.splice(nextIdx, 0, item);
    this._replaceGroupOrder(page, predicate, group);
    return true;
  }

  /**
   * Moves dragId immediately before or after targetId in render z-order.
   * For non-panel objects, also updates panelId to match targetId's panel (cross-panel drag & drop).
   */
  moveLayerRelative(dragId, targetId, insertAfter = true) {
    if (!dragId || !targetId || dragId === targetId) return false;
    const page = this.getCurrentPage();
    if (!page) return false;

    const dragObj = this.getObjectById(dragId);
    const targetObj = this.getObjectById(targetId);
    if (!dragObj || !targetObj) return false;

    // Không kéo khung vào đối tượng con hoặc ngược lại bằng hàm này
    if ((dragObj.type === 'panel') !== (targetObj.type === 'panel')) return false;

    if (dragObj.type !== 'panel') {
      dragObj.panelId = targetObj.panelId || null;
    }

    const fromIdx = page.objects.indexOf(dragObj);
    if (fromIdx === -1) return false;
    page.objects.splice(fromIdx, 1);

    const targetIdx = page.objects.indexOf(targetObj);
    if (targetIdx === -1) {
      page.objects.push(dragObj);
    } else {
      page.objects.splice(insertAfter ? targetIdx + 1 : targetIdx, 0, dragObj);
    }
    return true;
  }

  /**
   * Reassigns a non-panel layer into another panel (or null for free page level) on top of that container.
   */
  moveLayerToPanel(dragId, targetPanelId = null) {
    const page = this.getCurrentPage();
    if (!page) return false;
    const dragObj = this.getObjectById(dragId);
    if (!dragObj || dragObj.type === 'panel') return false;

    dragObj.panelId = targetPanelId || null;
    const idx = page.objects.indexOf(dragObj);
    if (idx !== -1) {
      page.objects.splice(idx, 1);
      page.objects.push(dragObj);
    }
    return true;
  }

  groupObjects(ids) {
    if (ids.length < 2) return null;
    const groupId = this.uid('grp');
    ids.forEach(id => {
      const o = this.getObjectById(id);
      if (o) o.groupId = groupId;
    });
    return groupId;
  }

  ungroupObjects(ids) {
    ids.forEach(id => {
      const o = this.getObjectById(id);
      if (o) delete o.groupId;
    });
  }

  _moveObjectWithPanelChildren(obj, dx, dy, selectedSet) {
    if (!dx && !dy) return;
    obj.x = Math.round(obj.x + dx);
    obj.y = Math.round(obj.y + dy);
    if (obj.type === 'panel') {
      const page = this.getCurrentPage();
      if (!page) return;
      page.objects.forEach(child => {
        if (child.type !== 'panel' && child.panelId === obj.id && !child.locked && !selectedSet.has(child.id)) {
          child.x = Math.round(child.x + dx);
          child.y = Math.round(child.y + dy);
        }
      });
    }
  }

  /**
   * Căn lề các đối tượng đang chọn (left, center-x, right, top, center-y, bottom).
   * Nếu chỉ chọn 1 đối tượng không phải khung, tự căn theo khung cha hoặc trang.
   */
  alignObjects(ids, mode) {
    const objs = ids.map(id => this.getObjectById(id)).filter(o => o && !o.locked);
    if (!objs.length) return false;
    const selectedSet = new Set(objs.map(o => o.id));

    let minX, maxX, minY, maxY;
    if (objs.length === 1) {
      const o = objs[0];
      const page = this.getCurrentPage();
      const parent = (o.type !== 'panel' && o.panelId) ? this.getObjectById(o.panelId) : null;
      minX = parent ? parent.x : 0;
      minY = parent ? parent.y : 0;
      maxX = parent ? (parent.x + parent.w) : (page ? page.width : 794);
      maxY = parent ? (parent.y + parent.h) : (page ? page.height : 1123);
    } else {
      minX = Math.min(...objs.map(o => o.x));
      minY = Math.min(...objs.map(o => o.y));
      maxX = Math.max(...objs.map(o => o.x + o.w));
      maxY = Math.max(...objs.map(o => o.y + o.h));
    }

    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    let changed = false;

    objs.forEach(o => {
      let nx = o.x;
      let ny = o.y;
      if (mode === 'left') nx = minX;
      else if (mode === 'center-x') nx = midX - o.w / 2;
      else if (mode === 'right') nx = maxX - o.w;
      else if (mode === 'top') ny = minY;
      else if (mode === 'center-y') ny = midY - o.h / 2;
      else if (mode === 'bottom') ny = maxY - o.h;

      const dx = Math.round(nx) - o.x;
      const dy = Math.round(ny) - o.y;
      if (dx || dy) {
        this._moveObjectWithPanelChildren(o, dx, dy, selectedSet);
        changed = true;
      }
    });
    return changed;
  }

  /**
   * Phân bố khoảng trống đều nhau giữa >= 3 đối tượng theo trục 'h' (ngang) hoặc 'v' (dọc).
   */
  distributeObjects(ids, axis = 'h') {
    const objs = ids.map(id => this.getObjectById(id)).filter(o => o && !o.locked);
    if (objs.length < 3) return false;
    const selectedSet = new Set(objs.map(o => o.id));
    let changed = false;

    if (axis === 'h') {
      const sorted = [...objs].sort((a, b) => a.x - b.x);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalSpan = (last.x + last.w) - first.x;
      const sumW = sorted.reduce((s, o) => s + o.w, 0);
      const gap = (totalSpan - sumW) / (sorted.length - 1);
      let cursor = first.x + first.w + gap;
      for (let i = 1; i < sorted.length - 1; i++) {
        const dx = Math.round(cursor) - sorted[i].x;
        if (dx) {
          this._moveObjectWithPanelChildren(sorted[i], dx, 0, selectedSet);
          changed = true;
        }
        cursor += sorted[i].w + gap;
      }
    } else {
      const sorted = [...objs].sort((a, b) => a.y - b.y);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const totalSpan = (last.y + last.h) - first.y;
      const sumH = sorted.reduce((s, o) => s + o.h, 0);
      const gap = (totalSpan - sumH) / (sorted.length - 1);
      let cursor = first.y + first.h + gap;
      for (let i = 1; i < sorted.length - 1; i++) {
        const dy = Math.round(cursor) - sorted[i].y;
        if (dy) {
          this._moveObjectWithPanelChildren(sorted[i], 0, dy, selectedSet);
          changed = true;
        }
        cursor += sorted[i].h + gap;
      }
    }
    return changed;
  }

  findPanelAtPoint(x, y) {
    const page = this.getCurrentPage();
    if (!page) return null;
    for (let i = page.objects.length - 1; i >= 0; i--) {
      const o = page.objects[i];
      if (o.type !== 'panel' || o.visible === false) continue;

      if (this.isEllipsePanel(o)) {
        const cx = o.x + o.w / 2;
        const cy = o.y + o.h / 2;
        let lx = x - cx;
        let ly = y - cy;
        if (o.rotation) {
          const rad = (-o.rotation * Math.PI) / 180;
          const cos = Math.cos(rad), sin = Math.sin(rad);
          const rx = lx * cos - ly * sin;
          const ry = lx * sin + ly * cos;
          lx = rx;
          ly = ry;
        }
        const rx = Math.max(1, o.w / 2);
        const ry = Math.max(1, o.h / 2);
        if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) {
          return o;
        }
      } else if ((o.points && o.points.length >= 3) || o.rotation) {
        if (this._pointInPolygon(x, y, this._getPanelPolygonWorld(o))) {
          return o;
        }
      } else if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) {
        return o;
      }
    }
    return null;
  }
}
