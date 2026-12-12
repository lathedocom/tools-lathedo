// js/utils.js
'use strict';

/* ============================================================================
1. UTILITIES & SECURITY
   ============================================================================ */
const Utils = {
  uid: () => 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
  clamp: (v, min, max) => Math.max(min, Math.min(max, v)),
  deepClone: (obj) => JSON.parse(JSON.stringify(obj)),
  degToRad: (d) => (d * Math.PI) / 180,
  radToDeg: (r) => (r * 180) / Math.PI,
  isMobile: () => window.innerWidth <= 820,
  defaultAdjustments: () => ({
    brightness: 0, exposure: 0, contrast: 0, highlights: 0, shadows: 0,
    saturation: 0, vibrance: 0, temperature: 0, tint: 0, hue: 0,
    sharpen: 0, blur: 0, grain: 0, vignette: 0,
    filter: 'none', filterIntensity: 100,
    levels: { inBlack: 0, gamma: 1, inWhite: 255, outBlack: 0, outWhite: 255 },
    curves: { rgb: [[0, 0], [255, 255]], r: [[0, 0], [255, 255]], g: [[0, 0], [255, 255]], b: [[0, 0], [255, 255]] },
    chromaKey: { enabled: false, color: '#00ff00', tolerance: 38, smoothness: 16, spill: 25 },
    fxType: 'none', fxAmount: 40, fxAngle: 0
  }),
  defaultLayerStyle: () => ({
    shadowColor: '#000000', shadowBlur: 0, shadowX: 0, shadowY: 8,
    glowColor: '#45D968', glowBlur: 0,
    strokeColor: '#ffffff', strokeWidth: 0
  }),
  hexToRgb(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#000000');
    return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 0, g: 0, b: 0 };
  },
  contrastRatio(hex1, hex2) {
    const lum = (hex) => {
      const { r, g, b } = this.hexToRgb(hex);
      const a = [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    };
    const l1 = lum(hex1), l2 = lum(hex2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  },
  sanitizeSVG(svgText) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    doc.querySelectorAll('script, foreignObject, iframe, object, embed').forEach(el => el.remove());
    doc.querySelectorAll('*').forEach(el => {
      for (const attr of [...el.attributes]) {
        const n = attr.name.toLowerCase(), v = attr.value.trim().toLowerCase();
        if (n.startsWith('on') || v.startsWith('javascript:')) el.removeAttribute(attr.name);
      }
    });
    return new XMLSerializer().serializeToString(doc.documentElement);
  },
  toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._t);
    this._t = setTimeout(() => el.classList.remove('show'), 2200);
  }
};