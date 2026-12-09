(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  // Chống XSS khi chèn chuỗi vào HTML
  L.escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  // Tạo thẻ biểu tượng Google Material Symbols
  L.ico = (name, cls = 'ic-sm') =>
    `<span class="material-symbols-rounded ${cls}" aria-hidden="true">${name}</span>`;

  // Sinh ID duy nhất & hàm toán học
  L.uid = (prefix = 'id') =>
    prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

  L.clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  L.easeOutCubic = (t) => 1 - Math.pow(1 - L.clamp(t, 0, 1), 3);

  L.easeOutBack = (t) => {
    const x = L.clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  L.seededRand = (seed) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  };

  // Chuẩn hóa tên tệp xuất
  L.sanitizeFilename = (raw, fallback = 'lathedo_slide') => {
    const cleaned = String(raw || '')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, '_');
    return cleaned || fallback;
  };

  // Tải tệp an toàn trên mọi trình duyệt
  L.triggerDownload = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Thông báo Toast
  let toastTimer = null;
  L.showToast = (msg) => {
    const box = document.getElementById('toastBox');
    const el = document.getElementById('toastMsg');
    if (!box || !el) return;
    el.textContent = msg;
    box.classList.remove('opacity-0');
    box.classList.add('opacity-100');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      box.classList.remove('opacity-100');
      box.classList.add('opacity-0');
    }, 2400);
  };

  // Vẽ hình chữ nhật bo góc (có fallback cho trình duyệt cũ)
  L.drawRoundRectPath = (g, x, y, w, h, r) => {
    if (typeof g.roundRect === 'function') {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  };
})();