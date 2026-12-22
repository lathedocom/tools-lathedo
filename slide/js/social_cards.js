(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const avatarCache = new Map();

  const VARIANT_META = {
    x_post:    { short: 'X',        label: 'Bài đăng X / Twitter',  color: '#0ea5e9', isChat: false },
    facebook:  { short: 'FB',       label: 'Bài đăng Facebook',     color: '#1877f2', isChat: false },
    tiktok:    { short: 'TikTok',   label: 'Bình luận TikTok',      color: '#fe2c55', isChat: false },
    instagram: { short: 'IG',       label: 'Bài đăng Instagram',    color: '#e1306c', isChat: false },
    youtube:   { short: 'YT',       label: 'Bình luận YouTube',     color: '#ff0000', isChat: false },
    reddit:    { short: 'Reddit',   label: 'Bình luận Reddit',      color: '#ff4500', isChat: false },
    telegram:  { short: 'Telegram', label: 'Hội thoại Telegram',    color: '#2aabee', isChat: true  },
    sms:       { short: 'SMS',      label: 'Hội thoại tin nhắn SMS', color: '#10b981', isChat: true  }
  };

  function getAvatarImg(dataUrl) {
    if (!dataUrl) return null;
    let img = avatarCache.get(dataUrl);
    if (img) return (img.complete && img.naturalWidth > 0) ? img : null;
    img = new Image();
    img.onload = () => { if (L.requestRender) L.requestRender(); };
    img.src = dataUrl;
    avatarCache.set(dataUrl, img);
    return null;
  }

  function compressAvatarFile(file, maxDim = 120) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = Math.min(maxDim, Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement('canvas');
          c.width = size; c.height = size;
          const g = c.getContext('2d');
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          const sc = Math.max(size / img.naturalWidth, size / img.naturalHeight);
          const dw = img.naturalWidth * sc;
          const dh = img.naturalHeight * sc;
          g.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
          const out = c.toDataURL('image/jpeg', 0.86);
          c.width = 0; c.height = 0;
          resolve(out);
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Phân tách ==từ khóa== và bẻ dòng giữ nguyên trạng thái tô sáng
  function parseInlineMarks(rawText) {
    const str = String(rawText || '');
    const tokens = [];
    const regex = /==([\s\S]+?)==/g;
    let lastIdx = 0;
    let match;
    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIdx) tokens.push({ text: str.slice(lastIdx, match.index), marked: false });
      if (match[1].length > 0) tokens.push({ text: match[1], marked: true });
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < str.length) tokens.push({ text: str.slice(lastIdx), marked: false });
    if (!tokens.length) tokens.push({ text: str, marked: false });
    return tokens;
  }

  const socialLayoutCache = new Map();

  function layoutMarkedText(g, rawText, maxWidth, fontSize) {
    const key = `${rawText}|${g.font}|${Math.round(maxWidth)}|${fontSize}`;
    if (socialLayoutCache.has(key)) return socialLayoutCache.get(key);
    const paras = String(rawText || '').split('\n');
    const lines = [];
    const spaceW = g.measureText(' ').width;

    for (const para of paras) {
      const tokens = parseInlineMarks(para);
      const words = [];
      for (const tok of tokens) {
        const parts = tok.text.split(/(\s+)/);
        for (const p of parts) {
          if (!p) continue;
          if (/^\s+$/.test(p)) {
            if (words.length) words[words.length - 1].trailSpace += p;
          } else {
            words.push({ text: p, marked: tok.marked, trailSpace: '' });
          }
        }
      }
      if (!words.length) {
        lines.push({ runs: [], width: 0 });
        continue;
      }

      let curRuns = [];
      let curW = 0;
      const flush = () => {
        const merged = [];
        for (const r of curRuns) {
          const prev = merged[merged.length - 1];
          if (prev && prev.marked === r.marked) prev.text += r.text;
          else merged.push({ ...r });
        }
        let w = 0;
        for (const r of merged) w += g.measureText(r.text).width;
        lines.push({ runs: merged, width: w });
        curRuns = [];
        curW = 0;
      };

      for (const wd of words) {
        const wordW = g.measureText(wd.text).width;
        const addW = (curRuns.length > 0 ? spaceW : 0) + wordW;
        if (curRuns.length > 0 && curW + addW > maxWidth) flush();
        const prefix = curRuns.length > 0 ? ' ' : '';
        curRuns.push({ text: prefix + wd.text, marked: wd.marked });
        curW += g.measureText(prefix + wd.text).width;
        if (wd.trailSpace && curW + spaceW <= maxWidth) {
          curRuns.push({ text: wd.trailSpace, marked: wd.marked });
          curW += spaceW;
        }
      }
      flush();
    }
    const res = { lines, lineHeight: fontSize * 1.38 };
    if (socialLayoutCache.size > 150) socialLayoutCache.clear();
    socialLayoutCache.set(key, res);
    return res;
  }

  function drawMarkedLines(g, layout, leftX, topY, textColor, hlColor, markP, baseAlpha) {
    let curY = topY;
    for (const ln of layout.lines) {
      const midY = curY + layout.lineHeight / 2;
      let rx = leftX;
      for (const r of ln.runs) {
        const rw = g.measureText(r.text).width;
        if (r.marked && markP > 0) {
          const hlW = Math.max(2, rw * markP);
          const hlH = layout.lineHeight * 0.78;
          g.save();
          g.globalAlpha = L.clamp(baseAlpha * 0.5, 0, 1);
          g.fillStyle = hlColor || '#facc15';
          g.fillRect(rx - 2, midY - hlH / 2 + 1, hlW + 4, hlH);
          g.restore();
        }
        g.fillStyle = textColor;
        g.fillText(r.text, rx, midY);
        rx += rw;
      }
      curY += layout.lineHeight;
    }
    return curY;
  }

  function drawVerifiedCheck(g, cx, cy, col = '#1d9bf0') {
    g.save();
    g.fillStyle = col;
    g.beginPath();
    g.arc(cx, cy, 7.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.9;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(cx - 3.2, cy);
    g.lineTo(cx - 0.8, cy + 2.5);
    g.lineTo(cx + 3.6, cy - 2.6);
    g.stroke();
    g.restore();
  }

  function drawAvatar(g, cx, cy, r, dataUrl, fallbackText, accentCol, igRing = false) {
    if (igRing) {
      const grad = g.createLinearGradient(cx - r, cy + r, cx + r, cy - r);
      grad.addColorStop(0, '#feda75');
      grad.addColorStop(0.35, '#fa7e1e');
      grad.addColorStop(0.65, '#d62976');
      grad.addColorStop(1, '#962fbf');
      g.save();
      g.strokeStyle = grad;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(cx, cy, r + 3.5, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    const img = getAvatarImg(dataUrl);
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.closePath();
    g.clip();
    if (img) {
      g.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    } else {
      g.fillStyle = accentCol || '#0ea5e9';
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      g.fillStyle = '#ffffff';
      g.font = `800 ${Math.round(r * 0.95)}px "Be Vietnam Pro", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const ch = String(fallbackText || 'A').replace(/^[@u/r/]+/i, '').trim().charAt(0).toUpperCase() || 'A';
      g.fillText(ch, cx, cy + 1);
    }
    g.restore();
  }

  function drawCardFrame(g, boxW, boxH, radius, bgFill, borderCol) {
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.38)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 8;
    g.fillStyle = bgFill;
    L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, radius);
    g.fill();
    g.restore();

    g.strokeStyle = borderCol;
    g.lineWidth = 1.5;
    L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, radius);
    g.stroke();
  }

  // =========================================================================
  // 1. TẠO MỚI THẺ MẠNG XÃ HỘI & TIN NHẮN (8 NỀN TẢNG)
  // =========================================================================
  function getVariantPreset(variant) {
    const map = {
      facebook: {
        subreddit: '',
        author: 'Trang Phân Tích Kinh Tế',
        handle: 'Công khai · 🌐',
        verified: true,
        upvotes: '',
        pinned: false,
        timestamp: '2 giờ trước',
        body: 'Con số thực tế cho thấy ==hơn 68% người dùng đã thay đổi thói quen== chỉ sau 6 tháng.',
        stats: '👍❤️😮 12.4K · 845 bình luận · 1.9K lượt chia sẻ'
      },
      tiktok: {
        subreddit: '',
        author: 'Góc Nhìn Nhanh',
        handle: '@gocnhin_nhanh',
        verified: true,
        upvotes: '',
        pinned: false,
        timestamp: '3 giờ trước',
        body: 'Không ai nói cho bạn biết ==bí mật nằm ngay ở giây thứ 15== của bản báo cáo này.',
        stats: '♥ 48.2K · 💬 1.4K · ↪ 6.1K'
      },
      instagram: {
        subreddit: '',
        author: 'visual.journal',
        handle: 'Hà Nội, Việt Nam',
        verified: true,
        upvotes: '',
        pinned: false,
        timestamp: '5 GIỜ TRƯỚC',
        body: 'Đằng sau bức ảnh tưởng chừng đơn giản là ==cả một chuỗi sự kiện kéo dài 10 năm==.',
        stats: '♡ 19.820 lượt thích · Xem tất cả 412 bình luận'
      },
      youtube: {
        subreddit: '',
        author: '@nguoi_xem_tinh_te',
        handle: '',
        verified: false,
        upvotes: '',
        pinned: true,
        timestamp: '1 ngày trước',
        body: 'Đoạn giải thích ở phút 04:20 cực kỳ dễ hiểu, ==cả biểu đồ lẫn dẫn chứng đều khớp hoàn toàn==!',
        stats: '👍 3.4K   👎   Phản hồi · 86 câu trả lời'
      },
      reddit: {
        subreddit: 'r/explainlikeimfive',
        author: 'u/phan_tich_du_lieu',
        handle: '',
        verified: false,
        upvotes: '14.2k',
        pinned: false,
        timestamp: '6 giờ trước',
        body: 'Điểm thú vị là ==hầu hết người dùng đều bỏ qua chi tiết này== khi nhìn vào số liệu tổng.',
        stats: '342 bình luận · Chia sẻ'
      },
      telegram: {
        subreddit: '',
        author: 'Nhóm Biên Tập Nội Bộ',
        handle: '24 thành viên, 5 trực tuyến',
        verified: false,
        upvotes: '',
        pinned: false,
        timestamp: '09:42',
        body: 'Bản số liệu quý 4 vừa được cập nhật xong.\n> Xác nhận ==tốc độ tăng trưởng vượt mốc 210%== so với cùng kỳ!\nTuyệt vời, đưa thẳng lên slide mở màn.',
        stats: ''
      },
      sms: {
        subreddit: '',
        author: 'Biên tập viên',
        handle: 'Đang hoạt động',
        verified: false,
        upvotes: '',
        pinned: false,
        timestamp: 'Hôm nay, 09:41',
        body: 'Bạn xem báo cáo mới công bố sáng nay chưa?\n> Rồi, ==tốc độ tăng gấp 3 lần dự báo== luôn!\nChốt đưa phần này lên mở đầu video nhé.',
        stats: ''
      },
      x_post: {
        subreddit: '',
        author: 'Tin Tức Phân Tích',
        handle: '@tintuc_vox',
        verified: true,
        upvotes: '',
        pinned: false,
        timestamp: '10:24 SA · 09 Th12, 2026',
        body: 'Báo cáo mới nhất chỉ ra ==3 xu hướng thay đổi hoàn toàn cuộc chơi== trong năm tới.',
        stats: '1.2K bình luận · 4.8K đăng lại · 28.5K thích'
      }
    };
    return map[variant] || map.x_post;
  }

  L.addSocialCardToActiveScene = (variant = 'x_post') => {
    const sc = L.getActiveScene();
    sc.socialCards = sc.socialCards || [];
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const off = (sc.socialCards.length % 4) * 20;
    const meta = VARIANT_META[variant] || VARIANT_META.x_post;

    const item = {
      id: L.uid('soc'),
      variant,
      theme: variant === 'tiktok' ? 'dark' : 'light',
      x: Math.round(W / 2 + off),
      y: Math.round(H / 2 + off),
      boxWidth: meta.isChat ? Math.min(470, W - 80) : Math.min(580, W - 80),
      fontSize: 19,
      highlightColor: '#facc15',
      markAnim: 'wipe',
      avatarDataUrl: null,
      msgInterval: 0.75,
      startTime: 0.5,
      exitEffect: 'none',
      exitTime: sc.duration,
      locked: false,
      hidden: false,
      ...getVariantPreset(variant)
    };

    sc.socialCards.push(item);
    L.commitHistory();
    L.selectElement('social', item.id, 'text');
    L.showToast(`Đã thêm ${meta.label}`);
  };

  // =========================================================================
  // 2. VẼ CANVAS 8 NỀN TẢNG SOCIAL & CHAT CARD
  // =========================================================================
  L.drawSocialCards = (g, scene, localT, animating, dur, W, H) => {
    for (const card of (scene.socialCards || [])) {
      if (card.hidden) continue;
      const startT = card.startTime ?? 0;
      if (animating && localT < startT) continue;
      const exitTf = animating
        ? L.computeExitTransform(card, localT, dur, W, H)
        : { visible: true, alpha: 1, dx: 0, dy: 0, dScale: 1 };
      if (!exitTf.visible) continue;

      const enterP = animating ? L.clamp((localT - startT) / 0.38, 0, 1) : 1;
      const baseAlpha = L.clamp(enterP * exitTf.alpha, 0, 1);
      const popS = animating ? (0.94 + 0.06 * L.easeOutCubic(enterP)) * (exitTf.dScale || 1) : (exitTf.dScale || 1);
      const markP = (card.markAnim || 'wipe') === 'wipe'
        ? (animating ? L.easeOutCubic(L.clamp((localT - startT - 0.3) / 0.65, 0, 1)) : 1)
        : 1;

      const isDark = card.theme === 'dark';
      const boxW = Math.max(240, Math.min(W - 40, Number(card.boxWidth) || 560));
      const fSize = L.clamp(Number(card.fontSize) || 19, 13, 34);
      const bgFill = isDark ? 'rgba(20, 22, 26, 0.96)' : '#ffffff';
      const borderCol = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(24,24,27,0.14)';
      const txtMain = isDark ? '#f4f4f5' : '#18181b';
      const txtMuted = isDark ? '#a1a1aa' : '#52525b';
      const variant = card.variant || 'x_post';

      g.save();
      g.translate(card.x + (exitTf.dx || 0), card.y + (exitTf.dy || 0));
      g.scale(popS, popS);
      g.globalAlpha = baseAlpha;
      g.textAlign = 'left';
      g.textBaseline = 'middle';

      // --- 1. X / TWITTER ---
      if (variant === 'x_post') {
        const pad = 22;
        const innerW = boxW - pad * 2;
        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const layout = layoutMarkedText(g, card.body || '', innerW, fSize);
        const bodyH = Math.max(layout.lineHeight, layout.lines.length * layout.lineHeight);
        const headerH = 52;
        const metaH = (card.timestamp ? 24 : 0) + (card.stats ? 30 : 0);
        const boxH = pad * 2 + headerH + 8 + bodyH + (metaH ? 12 + metaH : 0);
        L.subBoundsMap.set(card, { w: boxW, h: boxH });

        drawCardFrame(g, boxW, boxH, 14, bgFill, borderCol);

        const leftX = -boxW / 2 + pad;
        const topY = -boxH / 2 + pad;
        drawAvatar(g, leftX + 22, topY + 22, 22, card.avatarDataUrl, card.author || 'X', '#0ea5e9');

        g.font = '800 16px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMain;
        const authorTxt = card.author || 'Tài khoản';
        g.fillText(authorTxt, leftX + 54, topY + 14);
        if (card.verified) drawVerifiedCheck(g, leftX + 54 + g.measureText(authorTxt).width + 12, topY + 14, '#1d9bf0');

        g.font = '500 13px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMuted;
        g.fillText(card.handle || '@user', leftX + 54, topY + 34);

        g.font = '900 20px "Oswald", sans-serif';
        g.fillStyle = txtMuted;
        g.textAlign = 'right';
        g.fillText('𝕏', boxW / 2 - pad, topY + 18);
        g.textAlign = 'left';

        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        let curY = drawMarkedLines(g, layout, leftX, topY + headerH + 6, txtMain, card.highlightColor, markP, baseAlpha);

        if (card.timestamp) {
          curY += 10;
          g.font = '500 12px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText(card.timestamp, leftX, curY + 8);
          curY += 22;
        }
        if (card.stats) {
          g.strokeStyle = borderCol;
          g.lineWidth = 1;
          g.beginPath(); g.moveTo(leftX, curY + 4); g.lineTo(boxW / 2 - pad, curY + 4); g.stroke();
          g.font = '600 12px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText(card.stats, leftX, curY + 20);
        }

      // --- 2. FACEBOOK ---
      } else if (variant === 'facebook') {
        const pad = 22;
        const innerW = boxW - pad * 2;
        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const layout = layoutMarkedText(g, card.body || '', innerW, fSize);
        const bodyH = Math.max(layout.lineHeight, layout.lines.length * layout.lineHeight);
        const headerH = 50;
        const footerH = card.stats ? 38 : 0;
        const boxH = pad * 2 + headerH + 10 + bodyH + (footerH ? 10 + footerH : 0);
        L.subBoundsMap.set(card, { w: boxW, h: boxH });

        drawCardFrame(g, boxW, boxH, 12, bgFill, borderCol);

        const leftX = -boxW / 2 + pad;
        const topY = -boxH / 2 + pad;
        drawAvatar(g, leftX + 21, topY + 21, 21, card.avatarDataUrl, card.author || 'F', '#1877f2');

        g.font = '800 16px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMain;
        const authorTxt = card.author || 'Trang Facebook';
        g.fillText(authorTxt, leftX + 52, topY + 13);
        if (card.verified) drawVerifiedCheck(g, leftX + 52 + g.measureText(authorTxt).width + 12, topY + 13, '#1877f2');

        g.font = '500 12px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMuted;
        const subMeta = [card.timestamp, card.handle].filter(Boolean).join(' · ');
        g.fillText(subMeta || 'Vừa xong · 🌐', leftX + 52, topY + 33);

        // Huy hiệu tròn xanh Facebook góc trên phải
        const fx = boxW / 2 - pad - 13;
        const fy = topY + 18;
        g.fillStyle = '#1877f2';
        g.beginPath(); g.arc(fx, fy, 13, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff';
        g.font = '900 18px "Be Vietnam Pro", sans-serif';
        g.textAlign = 'center';
        g.fillText('f', fx + 0.5, fy + 2);
        g.textAlign = 'left';

        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const curY = drawMarkedLines(g, layout, leftX, topY + headerH + 8, txtMain, card.highlightColor, markP, baseAlpha);

        if (card.stats) {
          g.strokeStyle = borderCol;
          g.lineWidth = 1;
          g.beginPath(); g.moveTo(leftX, curY + 12); g.lineTo(boxW / 2 - pad, curY + 12); g.stroke();
          g.font = '600 13px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText(card.stats, leftX, curY + 30);
        }

      // --- 3. TIKTOK ---
      } else if (variant === 'tiktok') {
        const pad = 22;
        const innerW = boxW - pad * 2;
        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const layout = layoutMarkedText(g, card.body || '', innerW, fSize);
        const bodyH = Math.max(layout.lineHeight, layout.lines.length * layout.lineHeight);
        const headerH = 48;
        const footerH = card.stats ? 32 : 0;
        const boxH = pad * 2 + headerH + 8 + bodyH + (footerH ? 10 + footerH : 0);
        L.subBoundsMap.set(card, { w: boxW, h: boxH });

        drawCardFrame(g, boxW, boxH, 14, bgFill, borderCol);

        // Dải nhấn đôi Cyan + Đỏ hồng đặc trưng TikTok ở cạnh trái
        g.save();
        g.fillStyle = '#25f4ee';
        g.fillRect(-boxW / 2, -boxH / 2 + 16, 4, (boxH - 32) / 2);
        g.fillStyle = '#fe2c55';
        g.fillRect(-boxW / 2, 0, 4, (boxH - 32) / 2);
        g.restore();

        const leftX = -boxW / 2 + pad;
        const topY = -boxH / 2 + pad;
        drawAvatar(g, leftX + 20, topY + 20, 20, card.avatarDataUrl, card.author || 'T', '#fe2c55');

        g.font = '800 15px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMain;
        const authorTxt = card.author || 'TikToker';
        g.fillText(authorTxt, leftX + 50, topY + 13);
        if (card.verified) drawVerifiedCheck(g, leftX + 50 + g.measureText(authorTxt).width + 11, topY + 13, '#20d5ec');

        g.font = '500 12px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMuted;
        const subMeta = [card.handle, card.timestamp].filter(Boolean).join(' · ');
        g.fillText(subMeta || '@tiktok', leftX + 50, topY + 32);

        // Nốt nhạc TikTok 2 lớp lệch màu góc trên phải
        g.font = '900 22px "Be Vietnam Pro", sans-serif';
        g.textAlign = 'right';
        g.fillStyle = '#25f4ee'; g.fillText('♪', boxW / 2 - pad - 2, topY + 17);
        g.fillStyle = '#fe2c55'; g.fillText('♪', boxW / 2 - pad + 2, topY + 19);
        g.fillStyle = txtMain;   g.fillText('♪', boxW / 2 - pad, topY + 18);
        g.textAlign = 'left';

        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const curY = drawMarkedLines(g, layout, leftX, topY + headerH + 6, txtMain, card.highlightColor, markP, baseAlpha);

        if (card.stats) {
          g.font = '700 13px "Be Vietnam Pro", sans-serif';
          g.fillStyle = '#fe2c55';
          g.fillText(card.stats, leftX, curY + 20);
        }

      // --- 4. INSTAGRAM ---
      } else if (variant === 'instagram') {
        const pad = 22;
        const innerW = boxW - pad * 2;
        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const layout = layoutMarkedText(g, card.body || '', innerW, fSize);
        const bodyH = Math.max(layout.lineHeight, layout.lines.length * layout.lineHeight);
        const headerH = 52;
        const footerH = (card.stats ? 24 : 0) + (card.timestamp ? 20 : 0);
        const boxH = pad * 2 + headerH + 10 + bodyH + (footerH ? 12 + footerH : 0);
        L.subBoundsMap.set(card, { w: boxW, h: boxH });

        drawCardFrame(g, boxW, boxH, 14, bgFill, borderCol);

        const leftX = -boxW / 2 + pad;
        const topY = -boxH / 2 + pad;
        drawAvatar(g, leftX + 22, topY + 22, 19, card.avatarDataUrl, card.author || 'I', '#e1306c', true);

        g.font = '800 15px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMain;
        const authorTxt = card.author || 'instagram_user';
        g.fillText(authorTxt, leftX + 54, topY + 14);
        if (card.verified) drawVerifiedCheck(g, leftX + 54 + g.measureText(authorTxt).width + 11, topY + 14, '#0095f6');

        g.font = '500 12px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMuted;
        g.fillText(card.handle || '', leftX + 54, topY + 33);

        // Biểu tượng máy ảnh IG tối giản góc trên phải
        const ix = boxW / 2 - pad - 12;
        const iy = topY + 18;
        const igGrad = g.createLinearGradient(ix - 10, iy + 10, ix + 10, iy - 10);
        igGrad.addColorStop(0, '#feda75');
        igGrad.addColorStop(0.5, '#d62976');
        igGrad.addColorStop(1, '#4f5bd5');
        g.strokeStyle = igGrad;
        g.lineWidth = 2.2;
        L.drawRoundRectPath(g, ix - 11, iy - 11, 22, 22, 6);
        g.stroke();
        g.beginPath(); g.arc(ix, iy, 5, 0, Math.PI * 2); g.stroke();

        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        let curY = drawMarkedLines(g, layout, leftX, topY + headerH + 8, txtMain, card.highlightColor, markP, baseAlpha);

        if (card.stats) {
          curY += 12;
          g.font = '700 13px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMain;
          g.fillText(card.stats, leftX, curY + 8);
          curY += 22;
        }
        if (card.timestamp) {
          g.font = '600 10px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText(String(card.timestamp).toUpperCase(), leftX, curY + 8);
        }

      // --- 5. YOUTUBE COMMENT ---
      } else if (variant === 'youtube') {
        const pad = 22;
        const avtCol = 54;
        const innerW = boxW - pad * 2 - avtCol;
        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const layout = layoutMarkedText(g, card.body || '', innerW, fSize);
        const bodyH = Math.max(layout.lineHeight, layout.lines.length * layout.lineHeight);
        const pinH = card.pinned ? 20 : 0;
        const headerH = 26 + pinH;
        const footerH = card.stats ? 30 : 0;
        const boxH = Math.max(118, pad * 2 + headerH + 6 + bodyH + footerH);
        L.subBoundsMap.set(card, { w: boxW, h: boxH });

        drawCardFrame(g, boxW, boxH, 12, bgFill, borderCol);

        const leftX = -boxW / 2 + pad;
        const topY = -boxH / 2 + pad;
        drawAvatar(g, leftX + 20, topY + 24 + pinH * 0.5, 20, card.avatarDataUrl, card.author || 'Y', '#ff0000');

        // Nút Play đỏ YouTube góc trên phải
        const yx = boxW / 2 - pad - 15;
        const yy = topY + 14;
        g.fillStyle = '#ff0000';
        L.drawRoundRectPath(g, yx - 15, yy - 10, 30, 20, 5);
        g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(yx - 4, yy - 5);
        g.lineTo(yx + 6, yy);
        g.lineTo(yx - 4, yy + 5);
        g.closePath();
        g.fill();

        const contentX = leftX + avtCol;
        let curY = topY;

        if (card.pinned) {
          g.font = '600 11px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText('📌 Đã ghim bình luận nổi bật', contentX, curY + 8);
          curY += pinH;
        }

        g.font = '800 14px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMain;
        const authorTxt = card.author || '@user';
        g.fillText(authorTxt, contentX, curY + 12);
        let ax = contentX + g.measureText(authorTxt).width + 8;
        if (card.verified) {
          drawVerifiedCheck(g, ax + 4, curY + 12, '#71717a');
          ax += 16;
        }
        if (card.timestamp) {
          g.font = '500 12px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText(card.timestamp, ax, curY + 12);
        }

        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const afterY = drawMarkedLines(g, layout, contentX, curY + 28, txtMain, card.highlightColor, markP, baseAlpha);

        if (card.stats) {
          g.font = '600 12px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText(card.stats, contentX, afterY + 16);
        }

      // --- 6. REDDIT ---
      } else if (variant === 'reddit') {
        const pad = 20;
        const railW = 54;
        const innerW = boxW - pad * 2 - railW;
        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const layout = layoutMarkedText(g, card.body || '', innerW, fSize);
        const bodyH = Math.max(layout.lineHeight, layout.lines.length * layout.lineHeight);
        const headerH = 30;
        const footerH = card.stats ? 28 : 0;
        const boxH = Math.max(120, pad * 2 + headerH + 6 + bodyH + footerH);
        L.subBoundsMap.set(card, { w: boxW, h: boxH });

        drawCardFrame(g, boxW, boxH, 12, bgFill, borderCol);

        g.save();
        g.beginPath();
        L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 12);
        g.clip();
        g.fillStyle = isDark ? 'rgba(255,255,255,0.04)' : '#f4f4f5';
        g.fillRect(-boxW / 2, -boxH / 2, railW, boxH);
        g.restore();

        const rx = -boxW / 2 + railW / 2;
        const ry = -boxH / 2 + 28;
        g.fillStyle = '#ff4500';
        g.beginPath(); g.moveTo(rx, ry - 9); g.lineTo(rx + 8, ry + 1); g.lineTo(rx - 8, ry + 1); g.closePath(); g.fill();
        g.fillRect(rx - 3, ry, 6, 7);

        g.font = '800 12px "Be Vietnam Pro", sans-serif';
        g.fillStyle = '#ff4500';
        g.textAlign = 'center';
        g.fillText(String(card.upvotes || '1.5k'), rx, ry + 22);

        g.fillStyle = txtMuted;
        g.beginPath(); g.moveTo(rx, ry + 44); g.lineTo(rx + 7, ry + 35); g.lineTo(rx - 7, ry + 35); g.closePath(); g.fill();
        g.textAlign = 'left';

        const leftX = -boxW / 2 + railW + 16;
        const topY = -boxH / 2 + pad;

        g.font = '800 13px "Be Vietnam Pro", sans-serif';
        g.fillStyle = '#ff4500';
        const subTxt = card.subreddit || 'r/topic';
        g.fillText(subTxt, leftX, topY + 10);
        const subW = g.measureText(subTxt).width;
        g.font = '500 12px "Be Vietnam Pro", sans-serif';
        g.fillStyle = txtMuted;
        g.fillText(` · ${card.author || 'u/user'}${card.timestamp ? ' · ' + card.timestamp : ''}`, leftX + subW, topY + 10);

        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const afterY = drawMarkedLines(g, layout, leftX, topY + headerH + 2, txtMain, card.highlightColor, markP, baseAlpha);

        if (card.stats) {
          g.font = '600 12px "Be Vietnam Pro", sans-serif';
          g.fillStyle = txtMuted;
          g.fillText(card.stats, leftX, afterY + 14);
        }

      // --- 7 & 8. TELEGRAM & SMS (HỘI THOẠI TIN NHẮN) ---
      } else {
        const isTele = variant === 'telegram';
        const pad = 18;
        const headerH = 50;
        const maxBubW = Math.max(150, (boxW - pad * 2) * 0.78);
        const rawLines = String(card.body || '').split('\n').filter((l) => l.trim().length > 0);
        const interval = Math.max(0.15, Number(card.msgInterval) || 0.75);

        g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
        const msgs = rawLines.map((ln) => {
          const isRight = /^\s*(>|R:)/i.test(ln);
          const clean = ln.replace(/^\s*(>|R:)\s*/i, '');
          const lay = layoutMarkedText(g, clean, maxBubW - 28, fSize);
          const maxLnW = Math.max(...lay.lines.map((x) => x.width), 36);
          const bw = Math.min(maxBubW, maxLnW + (isTele ? 42 : 28));
          const bh = Math.max(lay.lineHeight, lay.lines.length * lay.lineHeight) + (isTele ? 22 : 16);
          return { isRight, lay, bw, bh };
        });

        const totalMsgH = msgs.reduce((s, m) => s + m.bh + 10, 0);
        const boxH = Math.max(134, headerH + pad + totalMsgH + pad);
        L.subBoundsMap.set(card, { w: boxW, h: boxH });

        const chatBg = isTele
          ? (isDark ? 'rgba(14, 22, 33, 0.97)' : '#d9e8f5')
          : (isDark ? 'rgba(18, 18, 22, 0.96)' : '#f4f4f5');
        drawCardFrame(g, boxW, boxH, 16, chatBg, borderCol);

        g.save();
        g.beginPath();
        L.drawRoundRectPath(g, -boxW / 2, -boxH / 2, boxW, boxH, 16);
        g.clip();
        g.fillStyle = isTele
          ? (isDark ? '#17212b' : '#2aabee')
          : (isDark ? 'rgba(255,255,255,0.06)' : '#ffffff');
        g.fillRect(-boxW / 2, -boxH / 2, boxW, headerH);
        g.restore();

        const topY = -boxH / 2;
        const headTxt = isTele && !isDark ? '#ffffff' : txtMain;
        const headSub = isTele && !isDark ? 'rgba(255,255,255,0.82)' : txtMuted;

        drawAvatar(g, -boxW / 2 + 28, topY + headerH / 2, 16, card.avatarDataUrl, card.author || (isTele ? 'T' : 'S'), isTele ? '#1c8adb' : '#10b981');
        g.font = '700 14px "Be Vietnam Pro", sans-serif';
        g.fillStyle = headTxt;
        g.fillText(card.author || (isTele ? 'Telegram' : 'Tin nhắn'), -boxW / 2 + 52, topY + 18);
        g.font = '500 11px "Be Vietnam Pro", sans-serif';
        g.fillStyle = headSub;
        g.fillText(card.handle || card.timestamp || '', -boxW / 2 + 52, topY + 35);

        if (isTele) {
          // Biểu tượng máy bay giấy nhỏ góc phải
          const px = boxW / 2 - 22;
          const py = topY + headerH / 2;
          g.fillStyle = headTxt;
          g.beginPath();
          g.moveTo(px + 9, py - 7);
          g.lineTo(px - 9, py);
          g.lineTo(px - 2, py + 2.5);
          g.lineTo(px + 2, py + 8);
          g.closePath();
          g.fill();
        }

        let curY = topY + headerH + 14;
        msgs.forEach((m, idx) => {
          const msgStart = startT + idx * interval;
          if (animating && localT < msgStart) {
            curY += m.bh + 10;
            return;
          }
          const mPop = animating ? L.easeOutBack(L.clamp((localT - msgStart) / 0.3, 0, 1)) : 1;
          const mMarkP = (card.markAnim || 'wipe') === 'wipe'
            ? (animating ? L.easeOutCubic(L.clamp((localT - msgStart - 0.18) / 0.55, 0, 1)) : 1)
            : 1;
          const bx = m.isRight ? (boxW / 2 - pad - m.bw) : (-boxW / 2 + pad);

          g.save();
          const pivX = m.isRight ? (bx + m.bw) : bx;
          const pivY = curY + m.bh / 2;
          g.translate(pivX, pivY);
          g.scale(mPop, mPop);
          g.translate(-pivX, -pivY);

          let bubBg, bubTxt;
          if (isTele) {
            if (m.isRight) {
              bubBg = isDark ? '#2b5278' : '#effdde';
              bubTxt = isDark ? '#f4f4f5' : '#18181b';
            } else {
              bubBg = isDark ? '#182533' : '#ffffff';
              bubTxt = isDark ? '#f4f4f5' : '#18181b';
            }
          } else {
            bubBg = m.isRight ? '#2563eb' : (isDark ? '#27272a' : '#ffffff');
            bubTxt = m.isRight ? '#ffffff' : txtMain;
          }

          g.fillStyle = bubBg;
          L.drawRoundRectPath(g, bx, curY, m.bw, m.bh, 14);
          g.fill();

          if (!m.isRight && !isDark) {
            g.strokeStyle = 'rgba(24,24,27,0.08)';
            g.lineWidth = 1;
            L.drawRoundRectPath(g, bx, curY, m.bw, m.bh, 14);
            g.stroke();
          }

          g.font = `500 ${fSize}px "Be Vietnam Pro", sans-serif`;
          drawMarkedLines(g, m.lay, bx + 13, curY + 8, bubTxt, card.highlightColor, mMarkP, baseAlpha);

          if (isTele) {
            g.font = '600 10px "Be Vietnam Pro", sans-serif';
            g.fillStyle = m.isRight ? (isDark ? '#7eb6e6' : '#4fae4e') : txtMuted;
            g.textAlign = 'right';
            g.fillText(`${card.timestamp || '09:42'}${m.isRight ? ' ✓✓' : ''}`, bx + m.bw - 10, curY + m.bh - 9);
            g.textAlign = 'left';
          }
          g.restore();

          curY += m.bh + 10;
        });
      }

      g.restore();
    }
  };

  // =========================================================================
  // 3. GIAO DIỆN INSPECTOR TRONG TAB 4 (CHỮ)
  // =========================================================================
  L.renderSocialCardsInspectorSection = (sc, dur, exitOptsFn) => {
    sc.socialCards = sc.socialCards || [];
    const sel = L.state.selectedType === 'social'
      ? sc.socialCards.find((s) => s.id === L.state.selectedId) || null
      : null;
    const selMeta = sel ? (VARIANT_META[sel.variant] || VARIANT_META.x_post) : null;

    const addBtns = [
      ['x_post',    '+ X',      'bg-sky-500/20 hover:bg-sky-500/30 border-sky-500/40 text-sky-200'],
      ['facebook',  '+ FB',     'bg-blue-500/20 hover:bg-blue-500/30 border-blue-500/40 text-blue-200'],
      ['tiktok',    '+ TikTok', 'bg-pink-500/20 hover:bg-pink-500/30 border-pink-500/40 text-pink-200'],
      ['instagram', '+ IG',     'bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border-fuchsia-500/40 text-fuchsia-200'],
      ['youtube',   '+ YT',     'bg-red-500/20 hover:bg-red-500/30 border-red-500/40 text-red-200'],
      ['reddit',    '+ Reddit', 'bg-orange-500/20 hover:bg-orange-500/30 border-orange-500/40 text-orange-200'],
      ['telegram',  '+ Tele',   'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-500/40 text-cyan-200'],
      ['sms',       '+ SMS',    'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/40 text-emerald-200']
    ];

    return `
      <div class="p-2.5 rounded-xl bg-zinc-950/70 border ${sel ? 'border-sky-500/60' : 'border-zinc-800'} space-y-2">
        <div class="flex items-center justify-between gap-1">
          <span class="font-bold text-sky-300 text-xs flex items-center gap-1.5">${L.ico('forum', 'ic-sm')} Bài Đăng &amp; Tin Nhắn (${sc.socialCards.length})</span>
        </div>
        <div class="grid grid-cols-4 gap-1">
          ${addBtns.map(([v, txt, cls]) => `
            <button data-addsoc="${v}" class="btn-add-soc py-1 rounded-lg border text-[10px] font-bold ${cls}">${txt}</button>
          `).join('')}
        </div>

        ${sc.socialCards.length > 1 ? `
          <div class="flex flex-wrap gap-1">
            ${sc.socialCards.map((s, idx) => {
              const m = VARIANT_META[s.variant] || VARIANT_META.x_post;
              return `
                <button data-socid="${s.id}" class="soc-pick px-2 py-0.5 rounded-md border text-[10px] font-semibold ${sel && s.id === sel.id ? 'bg-sky-500 text-zinc-950 border-sky-400' : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'}">
                  #${idx + 1} ${m.short}
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${sel ? `
          <div class="space-y-2 pt-1.5 border-t border-zinc-800/80">
            <div class="flex items-center justify-between">
              <span class="text-[10px] text-sky-300 font-semibold">${selMeta.isChat ? 'Dòng đầu bằng ">" sẽ căn phải · Hỗ trợ ==tô sáng==' : 'Bọc ==từ khóa== để tự quét bút nhớ'}</span>
              <div class="flex items-center gap-1">
                <button id="btnDupSoc" title="Nhân bản thẻ" class="icon-btn-sm">${L.ico('content_copy', 'ic-sm')}</button>
                <button id="btnDelSoc" title="Xóa thẻ" class="icon-btn-sm !bg-red-500/20 !text-red-300">${L.ico('delete', 'ic-sm')}</button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-1.5">
              <select id="selSocVar" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                ${Object.entries(VARIANT_META).map(([k, m]) => `<option value="${k}" ${sel.variant === k ? 'selected' : ''}>${m.label}</option>`).join('')}
              </select>
              <select id="selSocTheme" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                <option value="light" ${(sel.theme || 'light') === 'light' ? 'selected' : ''}>Nền sáng (Báo chí)</option>
                <option value="dark" ${sel.theme === 'dark' ? 'selected' : ''}>Nền tối (Dark Mode)</option>
              </select>
            </div>

            ${sel.variant === 'reddit' ? `
              <div class="grid grid-cols-3 gap-1.5">
                <input id="inpSocSub" type="text" value="${L.escapeHtml(sel.subreddit || '')}" placeholder="r/subreddit" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                <input id="inpSocAuthor" type="text" value="${L.escapeHtml(sel.author || '')}" placeholder="u/tac_gia" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                <input id="inpSocVotes" type="text" value="${L.escapeHtml(sel.upvotes || '')}" placeholder="14.2k" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-orange-300 font-bold" />
              </div>
            ` : `
              <div class="grid grid-cols-2 gap-1.5">
                <input id="inpSocAuthor" type="text" value="${L.escapeHtml(sel.author || '')}" placeholder="Tên hiển thị..." class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
                <input id="inpSocHandle" type="text" value="${L.escapeHtml(sel.handle || '')}" placeholder="${selMeta.isChat ? 'Trạng thái...' : (sel.variant === 'facebook' ? 'Công khai · 🌐' : '@handle / vị trí')}" class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
              </div>
              <div class="flex items-center justify-between gap-2 text-[10px]">
                <div class="flex items-center gap-1.5">
                  <button id="btnSocPickAvt" class="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-semibold">Ảnh đại diện</button>
                  ${sel.avatarDataUrl ? `<button id="btnSocClrAvt" class="text-red-300 hover:underline">Xóa ảnh</button>` : ''}
                  <input id="inpSocAvtFile" type="file" accept="image/*" class="hidden" />
                </div>
                <div class="flex items-center gap-2">
                  ${!selMeta.isChat ? `
                    <label class="flex items-center gap-1 text-sky-300 cursor-pointer"><input id="chkSocVer" type="checkbox" ${sel.verified ? 'checked' : ''} /> Tích xanh</label>
                  ` : ''}
                  ${sel.variant === 'youtube' ? `
                    <label class="flex items-center gap-1 text-red-300 cursor-pointer"><input id="chkSocPin" type="checkbox" ${sel.pinned ? 'checked' : ''} /> Đã ghim</label>
                  ` : ''}
                </div>
              </div>
            `}

            <textarea id="txtSocBody" rows="3" placeholder="Nhập nội dung..."
              class="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white">${L.escapeHtml(sel.body || '')}</textarea>

            <div class="grid grid-cols-2 gap-1.5">
              <input id="inpSocTime" type="text" value="${L.escapeHtml(sel.timestamp || '')}" placeholder="Thời gian..." class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
              ${!selMeta.isChat ? `
                <input id="inpSocStats" type="text" value="${L.escapeHtml(sel.stats || '')}" placeholder="Chỉ số tương tác..." class="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] text-white" />
              ` : `
                <div>
                  <div class="flex justify-between text-[9px] text-zinc-400"><span>Nhịp bật tin</span><b id="valSocInt" class="text-emerald-300">${(sel.msgInterval || 0.75).toFixed(2)}s</b></div>
                  <input id="rngSocInt" type="range" min="0.2" max="2.5" step="0.05" value="${sel.msgInterval || 0.75}" class="w-full" />
                </div>
              `}
            </div>

            <div class="grid grid-cols-3 gap-1.5 items-center">
              <select id="selSocMarkAnim" class="col-span-2 px-1.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
                <option value="wipe" ${(sel.markAnim || 'wipe') === 'wipe' ? 'selected' : ''}>Quét bút nhớ ==từ khóa==</option>
                <option value="instant" ${sel.markAnim === 'instant' ? 'selected' : ''}>Hiện tô sáng ngay</option>
              </select>
              <input id="inpSocHlCol" type="color" value="${sel.highlightColor || '#facc15'}" title="Màu bút nhớ" class="w-full h-7 rounded bg-transparent cursor-pointer" />
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Rộng khung</span><b id="valSocW" class="text-sky-300">${sel.boxWidth || 560}px</b></div>
                <input id="rngSocW" type="range" min="240" max="${Math.max(260, L.state.width - 40)}" step="10" value="${sel.boxWidth || 560}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Cỡ chữ</span><b id="valSocSize" class="text-sky-300">${sel.fontSize || 19}px</b></div>
                <input id="rngSocSize" type="range" min="13" max="32" step="1" value="${sel.fontSize || 19}" class="w-full" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Bắt đầu</span><b id="valSocStart">${(sel.startTime ?? 0).toFixed(1)}s</b></div>
                <input id="rngSocStart" type="range" min="0" max="${dur}" step="0.1" value="${sel.startTime ?? 0}" class="w-full" />
              </div>
              <div>
                <div class="flex justify-between text-[10px] text-zinc-400"><span>Kết thúc</span><b id="valSocExit">${(sel.exitTime ?? dur).toFixed(1)}s</b></div>
                <input id="rngSocExit" type="range" min="0" max="${dur}" step="0.1" value="${sel.exitTime ?? dur}" class="w-full" />
              </div>
            </div>
            <select id="selSocExit" class="w-full px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px]">
              ${exitOptsFn(sel.exitEffect || 'none')}
            </select>
          </div>
        ` : ''}
      </div>
    `;
  };

  L.bindSocialCardsInspectorEvents = (sc, body, blockIfLocked) => {
    body.querySelectorAll('.btn-add-soc').forEach((b) => {
      b.onclick = () => L.addSocialCardToActiveScene(b.dataset.addsoc);
    });
    body.querySelectorAll('.soc-pick').forEach((b) => {
      b.onclick = () => L.selectElement('social', b.dataset.socid, 'text');
    });

    const sel = L.state.selectedType === 'social'
      ? (sc.socialCards || []).find((s) => s.id === L.state.selectedId) || null
      : null;
    if (!sel) return;

    document.getElementById('btnDupSoc').onclick = () => {
      const copy = JSON.parse(JSON.stringify(sel));
      copy.id = L.uid('soc'); copy.locked = false; copy.x += 24; copy.y += 24;
      sc.socialCards.push(copy);
      L.commitHistory(); L.selectElement('social', copy.id, 'text');
    };
    document.getElementById('btnDelSoc').onclick = () => {
      if (blockIfLocked(sel)) return;
      sc.socialCards = sc.socialCards.filter((s) => s.id !== sel.id);
      L.state.selectedType = 'scene'; L.state.selectedId = null;
      L.commitHistory(); L.renderElementList(); L.renderInspector(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender();
    };
    document.getElementById('selSocVar').onchange = (e) => { sel.variant = e.target.value; L.commitHistory(); L.renderInspector(); L.requestRender(); };
    document.getElementById('selSocTheme').onchange = (e) => { sel.theme = e.target.value; L.commitHistory(); L.requestRender(); };

    const bindTxt = (id, prop, updateRow = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.oninput = (e) => {
        sel[prop] = e.target.value;
        if (updateRow) L.updateElementRowLabel(sel.id, sel.author || sel.subreddit || 'Bài đăng');
        L.requestRender();
      };
      el.onchange = () => L.commitHistory();
    };
    bindTxt('inpSocSub', 'subreddit');
    bindTxt('inpSocAuthor', 'author', true);
    bindTxt('inpSocVotes', 'upvotes');
    bindTxt('inpSocHandle', 'handle');
    bindTxt('txtSocBody', 'body');
    bindTxt('inpSocTime', 'timestamp');
    bindTxt('inpSocStats', 'stats');

    const chkVer = document.getElementById('chkSocVer');
    if (chkVer) chkVer.onchange = (e) => { sel.verified = e.target.checked; L.commitHistory(); L.requestRender(); };
    const chkPin = document.getElementById('chkSocPin');
    if (chkPin) chkPin.onchange = (e) => { sel.pinned = e.target.checked; L.commitHistory(); L.requestRender(); };

    const btnAvt = document.getElementById('btnSocPickAvt');
    const inpAvt = document.getElementById('inpSocAvtFile');
    if (btnAvt && inpAvt) {
      btnAvt.onclick = () => inpAvt.click();
      inpAvt.onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          sel.avatarDataUrl = await compressAvatarFile(f, 120);
          L.commitHistory(); L.renderInspector(); L.requestRender();
        } catch (_) {
          L.showToast('Không thể đọc ảnh đại diện');
        }
      };
    }
    const btnClr = document.getElementById('btnSocClrAvt');
    if (btnClr) btnClr.onclick = () => { sel.avatarDataUrl = null; L.commitHistory(); L.renderInspector(); L.requestRender(); };

    const rngInt = document.getElementById('rngSocInt');
    if (rngInt) {
      rngInt.oninput = (e) => { sel.msgInterval = parseFloat(e.target.value); document.getElementById('valSocInt').textContent = sel.msgInterval.toFixed(2) + 's'; L.requestRender(); };
      rngInt.onchange = () => L.commitHistory();
    }
    document.getElementById('selSocMarkAnim').onchange = (e) => { sel.markAnim = e.target.value; L.commitHistory(); L.requestRender(); };
    document.getElementById('inpSocHlCol').oninput = (e) => { sel.highlightColor = e.target.value; L.requestRender(); };
    document.getElementById('inpSocHlCol').onchange = () => L.commitHistory();
    document.getElementById('rngSocW').oninput = (e) => { sel.boxWidth = parseInt(e.target.value, 10); document.getElementById('valSocW').textContent = sel.boxWidth + 'px'; L.requestRender(); };
    document.getElementById('rngSocW').onchange = () => L.commitHistory();
    document.getElementById('rngSocSize').oninput = (e) => { sel.fontSize = parseInt(e.target.value, 10); document.getElementById('valSocSize').textContent = sel.fontSize + 'px'; L.requestRender(); };
    document.getElementById('rngSocSize').onchange = () => L.commitHistory();
    document.getElementById('rngSocStart').oninput = (e) => { sel.startTime = parseFloat(e.target.value); document.getElementById('valSocStart').textContent = sel.startTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngSocStart').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('rngSocExit').oninput = (e) => { sel.exitTime = parseFloat(e.target.value); document.getElementById('valSocExit').textContent = sel.exitTime.toFixed(1) + 's'; L.requestRender(); };
    document.getElementById('rngSocExit').onchange = () => { L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); };
    document.getElementById('selSocExit').onchange = (e) => { sel.exitEffect = e.target.value; L.commitHistory(); if (L.renderMiniTimeline) L.renderMiniTimeline(); L.requestRender(); };
  };
})();