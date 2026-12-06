/**
 * ProjectManager – Quản lý dự án nhiều trang, khung Panel, lớp nội dung và nhóm đối tượng (100% Tiếng Việt).
 */
class ProjectManager {
  static ROLE_ORDER = {
    background: 10,
    character: 20,
    object: 25,
    bubble: 30,
    text: 35,
    effect: 40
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

  createNewProject(name = 'Truyện Chưa Đặt Tên', presetKey = 'A4') {
    const preset = this.templateManager.pagePresets[presetKey] || this.templateManager.pagePresets.A4;
    this.project = {
      version: '1.2',
      id: this.uid('proj'),
      name,
      pagePreset: presetKey,
      width: preset.width,
      height: preset.height,
      showPageNumber: true,
      pageNumberPos: 'bottom-center',
      pageNumberStart: 1,
      showWatermark: true,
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
    clone.objects.forEach(o => {
      const nid = this.uid(o.type);
      idMap.set(o.id, nid);
      o.id = nid;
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
    clone.objects.forEach(o => {
      const nid = this.uid(o.type);
      idMap.set(o.id, nid);
      o.id = nid;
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
    page.objects.push(obj);
    if (obj.panelId) {
      this.sortPanelChildrenByRole(obj.panelId);
    }
  }

  sortPanelChildrenByRole(panelId) {
    const page = this.getCurrentPage();
    if (!page) return;
    const children = page.objects.filter(o => o.type !== 'panel' && o.panelId === panelId);
    const others = page.objects.filter(o => !(o.type !== 'panel' && o.panelId === panelId));
    children.sort((a, b) => {
      const ra = ProjectManager.ROLE_ORDER[a.layerRole] || 20;
      const rb = ProjectManager.ROLE_ORDER[b.layerRole] || 20;
      return ra - rb;
    });
    page.objects = [...others, ...children];
  }

  getObjectById(id) {
    const page = this.getCurrentPage();
    return page ? page.objects.find(o => o.id === id) : null;
  }

  deleteObjects(ids) {
    const page = this.getCurrentPage();
    if (!page) return;
    const set = new Set(ids);
    page.objects = page.objects.filter(o => !set.has(o.id));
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
      page.objects.push(copy);
      created.push(copy.id);
    });
    return created;
  }

  reorderLayer(id, action) {
    const page = this.getCurrentPage();
    if (!page) return;
    const obj = this.getObjectById(id);
    if (!obj) return;

    if (obj.type !== 'panel' && obj.panelId) {
      const siblings = page.objects.filter(o => o.type !== 'panel' && o.panelId === obj.panelId);
      const others = page.objects.filter(o => !(o.type !== 'panel' && o.panelId === obj.panelId));
      const idx = siblings.findIndex(o => o.id === id);
      if (idx === -1) return;
      const [item] = siblings.splice(idx, 1);
      if (action === 'front') siblings.push(item);
      else if (action === 'back') siblings.unshift(item);
      else if (action === 'forward') siblings.splice(Math.min(siblings.length, idx + 1), 0, item);
      else if (action === 'backward') siblings.splice(Math.max(0, idx - 1), 0, item);
      page.objects = [...others, ...siblings];
      return;
    }

    const idx = page.objects.findIndex(o => o.id === id);
    if (idx === -1) return;
    const [item] = page.objects.splice(idx, 1);
    if (action === 'front') page.objects.push(item);
    else if (action === 'back') page.objects.unshift(item);
    else if (action === 'forward') page.objects.splice(Math.min(page.objects.length, idx + 1), 0, item);
    else if (action === 'backward') page.objects.splice(Math.max(0, idx - 1), 0, item);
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

  findPanelAtPoint(x, y) {
    const page = this.getCurrentPage();
    if (!page) return null;
    for (let i = page.objects.length - 1; i >= 0; i--) {
      const o = page.objects[i];
      if (o.type === 'panel' && o.visible && x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) {
        return o;
      }
    }
    return null;
  }
}
