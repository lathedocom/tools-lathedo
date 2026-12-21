(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  L.VOX_TEMPLATES = [
    {
      id: 'vox_intro',
      name: 'Bìa Mở Đầu VOX',
      desc: 'Nền lưới kẻ ô sáng, thanh tiêu đề vàng nổi bật và lời dẫn mở màn.',
      icon: 'auto_awesome',
      accent: 'text-amber-400',
      build: (W, H, idx) => {
        const sc = L.createDefaultScene(idx);
        sc.duration = 5;
        sc.atmosphere = 'voxgrid';
        sc.camera = 'zoom-in';
        sc.focusX = Math.round(W / 2);
        sc.focusY = Math.round(H * 0.45);
        sc.headline.text = 'VÌ SAO ĐIỀU NÀY QUAN TRỌNG?';
        sc.headline.x = Math.round(W / 2);
        sc.headline.y = Math.round(H * 0.42);
        sc.headline.style = 'vox-bar';
        sc.headline.highlightColor = '#f59e0b';
        sc.nodes = [];
        sc.connections = [];
        sc.subtitles = [
          {
            id: L.uid('sub'),
            text: 'Bóc tách câu chuyện từ dữ liệu gốc chỉ trong vài phút.',
            x: Math.round(W / 2),
            y: Math.round(H * 0.58),
            boxWidth: Math.min(620, W - 80),
            minHeight: 0,
            align: 'center',
            vAlign: 'middle',
            fontSize: W >= 1000 ? 24 : 20,
            font: 'auto',
            anim: 'fade',
            bgStyle: 'dark',
            bgColor: '#09090b',
            textColor: '#fafafa',
            bgOpacity: 88,
            startTime: 0.6,
            exitEffect: 'none',
            exitTime: 5,
            locked: false,
            hidden: false
          }
        ];
        return sc;
      }
    },
    {
      id: 'press_quote',
      name: 'Trích Dẫn Báo Chí',
      desc: 'Nền giấy báo lưu trữ cùng thẻ trích dẫn tự tô sáng ==từ khóa==.',
      icon: 'format_quote',
      accent: 'text-yellow-300',
      build: (W, H, idx) => {
        const sc = L.createDefaultScene(idx);
        sc.duration = 6;
        sc.atmosphere = 'archive';
        sc.camera = 'zoom-in';
        sc.focusX = Math.round(W / 2);
        sc.focusY = Math.round(H * 0.52);
        sc.headline.text = 'TRÍCH TỪ HỒ SƠ BÁO CHÍ';
        sc.headline.x = Math.round(W / 2);
        sc.headline.y = 66;
        sc.headline.style = 'dark-box';
        sc.nodes = [];
        sc.connections = [];
        sc.subtitles = [];
        sc.quotes = [
          {
            id: L.uid('qt'),
            x: Math.round(W / 2),
            y: Math.round(H * 0.54),
            boxWidth: Math.min(720, W - 90),
            title: 'BÁO CÁO PHÂN TÍCH • 2026',
            source: 'Nguồn: Tài liệu công bố chính thức',
            body: 'Thay đổi lớn nhất không đến từ một cú hích duy nhất, mà từ ==hiệu ứng tích lũy của những điều chỉnh nhỏ== lặp lại mỗi ngày.',
            highlightColor: '#facc15',
            markAnim: 'wipe',
            style: 'paper',
            fontSize: W >= 1000 ? 25 : 20,
            font: '"Playfair Display", "Be Vietnam Pro", serif',
            startTime: 0.4,
            exitEffect: 'none',
            exitTime: 6,
            locked: false,
            hidden: false
          }
        ];
        return sc;
      }
    },
    {
      id: 'data_story',
      name: 'Số Liệu & Biểu Đồ',
      desc: 'Số đếm tăng dần kết hợp biểu đồ cột và mũi tên cong chỉ điểm.',
      icon: 'bar_chart',
      accent: 'text-sky-400',
      build: (W, H, idx) => {
        const isWide = W >= H;
        const sc = L.createDefaultScene(idx);
        sc.duration = 7;
        sc.atmosphere = 'minimal';
        sc.camera = 'none';
        sc.headline.text = 'CON SỐ BIẾT NÓI';
        sc.headline.x = Math.round(W / 2);
        sc.headline.y = 60;
        sc.nodes = [];
        sc.connections = [];
        sc.subtitles = [];
        sc.counters = [
          {
            id: L.uid('cnt'),
            x: Math.round(isWide ? W * 0.25 : W * 0.5),
            y: Math.round(isWide ? H * 0.54 : H * 0.27),
            startVal: 0,
            endVal: 320,
            prefix: '+',
            suffix: '%',
            decimals: 0,
            label: 'TỐC ĐỘ TĂNG TRƯỞNG',
            fontSize: isWide ? 72 : 56,
            font: '"Oswald", sans-serif',
            color: '#f59e0b',
            bgStyle: 'dark',
            bgColor: '#09090b',
            startTime: 0.4,
            countDuration: 1.8,
            exitEffect: 'none',
            exitTime: 7,
            locked: false,
            hidden: false
          }
        ];
        sc.charts = [
          {
            id: L.uid('cht'),
            x: Math.round(isWide ? W * 0.68 : W * 0.5),
            y: Math.round(isWide ? H * 0.56 : H * 0.64),
            w: isWide ? 540 : Math.min(580, W - 70),
            h: isWide ? 340 : 320,
            title: 'BIẾN ĐỘNG QUA CÁC NĂM',
            items: [
              { label: '2023', value: 28, color: '#38bdf8' },
              { label: '2024', value: 54, color: '#f59e0b' },
              { label: '2025', value: 86, color: '#10b981' },
              { label: '2026', value: 118, color: '#ef4444' }
            ],
            showValues: true,
            unit: '%',
            bgStyle: 'dark',
            bgColor: '#09090b',
            textColor: '#fafafa',
            startTime: 0.9,
            growDuration: 1.4,
            exitEffect: 'none',
            exitTime: 7,
            locked: false,
            hidden: false
          }
        ];
        sc.callouts = [
          {
            id: L.uid('cal'),
            label: 'Đỉnh tăng trưởng',
            x1: Math.round(isWide ? W * 0.56 : W * 0.34),
            y1: Math.round(isWide ? H * 0.24 : H * 0.44),
            x2: Math.round(isWide ? W * 0.81 : W * 0.76),
            y2: Math.round(isWide ? H * 0.42 : H * 0.55),
            cx: Math.round(isWide ? W * 0.72 : W * 0.62),
            cy: Math.round(isWide ? H * 0.22 : H * 0.42),
            color: '#ef4444',
            width: 4,
            style: 'solid',
            startTime: 2.3,
            drawDuration: 0.65,
            exitEffect: 'none',
            exitTime: 7,
            locked: false,
            hidden: false
          }
        ];
        return sc;
      }
    },
    {
      id: 'versus_split',
      name: 'So Sánh 2 Phe',
      desc: 'Bố cục đối chiếu 2 quan điểm hoặc 2 lựa chọn kèm con dấu nhấn mạnh.',
      icon: 'compare',
      accent: 'text-emerald-400',
      build: (W, H, idx) => {
        const isWide = W >= H;
        const sc = L.createDefaultScene(idx);
        sc.duration = 6;
        sc.atmosphere = 'editorial';
        sc.camera = 'none';
        sc.headline.text = 'SO SÁNH 2 CÁCH TIẾP CẬN';
        sc.headline.x = Math.round(W / 2);
        sc.headline.y = 60;
        sc.nodes = [];
        sc.connections = [];
        const boxW = isWide ? Math.round(W * 0.4) : Math.min(560, W - 80);
        sc.subtitles = [
          {
            id: L.uid('sub'),
            text: 'CÁCH CŨ\n• Tốn nhiều bước thủ công\n• Khó kiểm soát thời lượng\n• Dễ lệch nhịp âm thanh',
            x: Math.round(isWide ? W * 0.27 : W * 0.5),
            y: Math.round(isWide ? H * 0.54 : H * 0.34),
            boxWidth: boxW,
            minHeight: isWide ? 240 : 180,
            align: 'left',
            vAlign: 'middle',
            fontSize: 21,
            font: 'auto',
            anim: 'slide',
            bgStyle: 'dark',
            bgColor: '#18181b',
            textColor: '#fafafa',
            bgOpacity: 92,
            startTime: 0.4,
            exitEffect: 'none',
            exitTime: 6,
            locked: false,
            hidden: false
          },
          {
            id: L.uid('sub'),
            text: 'CÁCH MỚI\n• Tự động đồng bộ nhịp cảnh\n• Tô sáng & biểu đồ sẵn có\n• Đóng gói trọn bộ 1 chạm',
            x: Math.round(isWide ? W * 0.73 : W * 0.5),
            y: Math.round(isWide ? H * 0.54 : H * 0.68),
            boxWidth: boxW,
            minHeight: isWide ? 240 : 180,
            align: 'left',
            vAlign: 'middle',
            fontSize: 21,
            font: 'auto',
            anim: 'slide',
            bgStyle: 'vox',
            bgColor: '#f59e0b',
            textColor: '#09090b',
            bgOpacity: 96,
            startTime: 1.1,
            exitEffect: 'none',
            exitTime: 6,
            locked: false,
            hidden: false
          }
        ];
        sc.stickers = [
          {
            id: L.uid('stk'),
            kind: 'stamp',
            text: 'CHECK ✓',
            color: '#10b981',
            x: Math.round(isWide ? W * 0.84 : W * 0.74),
            y: Math.round(isWide ? H * 0.36 : H * 0.58),
            scale: 0.85,
            rot: -14,
            opacity: 100,
            anim: 'stamp',
            startTime: 2.0,
            exitEffect: 'none',
            exitTime: 6,
            locked: false,
            hidden: false
          }
        ];
        return sc;
      }
    },
    {
      id: 'red_string_board',
      name: 'Bảng Điều Tra Chỉ Đỏ',
      desc: 'Bảng ghim tối kèm 3 đầu mối nối chỉ đỏ và vòng khoanh tâm điểm.',
      icon: 'hub',
      accent: 'text-red-400',
      build: (W, H, idx) => {
        const sc = L.createDefaultScene(idx);
        sc.duration = 7;
        sc.atmosphere = 'corkboard';
        sc.camera = 'zoom-in';
        sc.focusX = Math.round(W * 0.52);
        sc.focusY = Math.round(H * 0.48);
        sc.headline.text = 'MỐI LIÊN HỆ ĐẰNG SAU';
        sc.headline.x = Math.round(W / 2);
        sc.headline.y = 60;
        sc.headline.style = 'dark-box';
        const n1 = { id: L.uid('n'), label: 'Đầu mối #1', x: Math.round(W * 0.22), y: Math.round(H * 0.58), startTime: 0.4, exitEffect: 'none', exitTime: 7, locked: false, hidden: false };
        const n2 = { id: L.uid('n'), label: 'Nhân tố trung tâm', x: Math.round(W * 0.52), y: Math.round(H * 0.42), startTime: 1.0, exitEffect: 'none', exitTime: 7, locked: false, hidden: false };
        const n3 = { id: L.uid('n'), label: 'Hệ quả cuối', x: Math.round(W * 0.8), y: Math.round(H * 0.6), startTime: 1.8, exitEffect: 'none', exitTime: 7, locked: false, hidden: false };
        sc.nodes = [n1, n2, n3];
        sc.connections = [
          { id: L.uid('c'), from: n1.id, to: n2.id, startTime: 1.2, drawDuration: 0.65, color: '#ef4444', width: 4, style: 'solid', sag: 32, arrow: true, exitEffect: 'none', exitTime: 7 },
          { id: L.uid('c'), from: n2.id, to: n3.id, startTime: 2.0, drawDuration: 0.65, color: '#ef4444', width: 4, style: 'solid', sag: 36, arrow: true, exitEffect: 'none', exitTime: 7 }
        ];
        sc.circles = [
          { id: L.uid('cir'), x: n2.x, y: n2.y, r: 85, startTime: 2.7, drawDuration: 0.6, color: '#ef4444', width: 5, style: 'hand', exitEffect: 'none', exitTime: 7, locked: false, hidden: false }
        ];
        sc.subtitles = [];
        return sc;
      }
    },
    {
      id: 'map_journey',
      name: 'Lộ Trình Bản Đồ',
      desc: 'Bản đồ địa hình sáng với tuyến đường 3 chặng và máy bay di chuyển.',
      icon: 'alt_route',
      accent: 'text-rose-400',
      build: (W, H, idx) => {
        const sc = L.createDefaultScene(idx);
        sc.duration = 7;
        sc.atmosphere = 'dayatlas';
        sc.camera = 'pan-right';
        sc.headline.text = 'HÀNH TRÌNH DỊCH CHUYỂN';
        sc.headline.x = Math.round(W / 2);
        sc.headline.y = 60;
        sc.nodes = [];
        sc.connections = [];
        sc.subtitles = [];
        sc.routes = [
          {
            id: L.uid('rte'),
            name: 'Tuyến chính',
            points: [
              { x: Math.round(W * 0.18), y: Math.round(H * 0.66), label: 'Khởi điểm' },
              { x: Math.round(W * 0.5), y: Math.round(H * 0.36), label: 'Điểm trung chuyển' },
              { x: Math.round(W * 0.82), y: Math.round(H * 0.56), label: 'Đích đến' }
            ],
            color: '#dc2626',
            width: 5,
            style: 'dashed',
            smooth: true,
            marker: 'plane',
            startTime: 0.5,
            drawDuration: 2.8,
            exitEffect: 'none',
            exitTime: 7,
            locked: false,
            hidden: false
          }
        ];
        return sc;
      }
    }
  ];

  L.addSceneFromTemplate = (tplId) => {
    const tpl = L.VOX_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const W = L.state.width || 1280;
    const H = L.state.height || 720;
    const sc = L.normalizeScene(tpl.build(W, H, L.state.scenes.length + 1));
    L.state.scenes.push(sc);
    L.state.activeSceneIdx = L.state.scenes.length - 1;
    L.state.selectedType = 'scene';
    L.state.selectedId = null;
    L.commitHistory();
    L.renderAllUI();
    L.requestRender();
    L.closeTemplatesModal();
    L.showToast(`Đã tạo cảnh từ mẫu: ${tpl.name}`);
  };

  L.openTemplatesModal = () => {
    const modal = document.getElementById('templatesModal');
    const grid = document.getElementById('templatesGrid');
    if (!modal || !grid) return;

    grid.innerHTML = L.VOX_TEMPLATES.map((t) => `
      <button data-tpl="${t.id}" class="tpl-card text-left p-3 rounded-xl bg-zinc-950/90 hover:bg-zinc-800/90 border border-zinc-800 hover:border-amber-500/60 transition flex flex-col gap-1.5">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center shrink-0">
            ${L.ico(t.icon, 'ic-md ' + t.accent)}
          </div>
          <span class="font-extrabold text-xs text-white">${L.escapeHtml(t.name)}</span>
        </div>
        <p class="text-[11px] text-zinc-400 leading-relaxed">${L.escapeHtml(t.desc)}</p>
      </button>
    `).join('');

    grid.querySelectorAll('.tpl-card').forEach((b) => {
      b.onclick = () => L.addSceneFromTemplate(b.dataset.tpl);
    });
    modal.classList.remove('hidden');
  };

  L.closeTemplatesModal = () => {
    const modal = document.getElementById('templatesModal');
    if (modal) modal.classList.add('hidden');
  };

  L.initTemplates = () => {
    const btnOpen = document.getElementById('btnOpenTemplates');
    const btnClose = document.getElementById('btnCloseTemplates');
    const modal = document.getElementById('templatesModal');
    if (btnOpen) btnOpen.onclick = L.openTemplatesModal;
    if (btnClose) btnClose.onclick = L.closeTemplatesModal;
    if (modal) {
      modal.onclick = (e) => {
        if (e.target === modal) L.closeTemplatesModal();
      };
    }
  };
})();