(() => {
  'use strict';
  const L = (window.Lathedo = window.Lathedo || {});

  const SHORTCUTS = [
    ['Phát / Tạm dừng toàn bộ', 'Space'],
    ['Hoàn tác (Undo)', 'Ctrl + Z'],
    ['Làm lại (Redo)', 'Ctrl + Y'],
    ['Nhân bản phần tử đang chọn', 'Ctrl + D'],
    ['Xóa phần tử đang chọn', 'Del / Backspace'],
    ['Căn chỉnh vị trí (4px / 15px)', 'Mũi tên / +Shift'],
    ['Kéo tự do (tắt hút nam châm)', 'Giữ Alt + Kéo'],
    ['Xoay góc chẵn 15°', 'Giữ Shift + Xoay']
  ];

  const HELP_CATEGORIES = [
    {
      id: 'basics',
      label: 'Cảnh & Thao tác',
      icon: 'movie',
      items: [
        {
          title: 'Tạo cảnh mới & Dùng Thư viện Mẫu VOX',
          tag: 'Cột trái',
          steps: [
            'Bấm nút "+ Cảnh" ở cột trái để thêm slide trống, hoặc bấm "Mẫu" để chọn nhanh bố cục dựng sẵn (Bìa VOX, Số liệu, Trích dẫn, Lộ trình...).',
            'Đổi tỷ lệ khung hình 16:9 (YouTube) hoặc 9:16 (TikTok/Shorts) ngay trên thanh tiêu đề — toàn bộ tọa độ phần tử tự co giãn theo.',
            'Khi làm khung dọc 9:16, vào Tab Cảnh → bật "Vùng an toàn 9:16" để tránh đặt chữ vào vùng bị che nút tương tác.'
          ]
        },
        {
          title: 'Thời lượng cảnh linh hoạt (tới 600s) & Chuyển cảnh',
          tag: 'Tab Cảnh',
          steps: [
            'Kéo thanh trượt Thời lượng (1–120s) hoặc gõ thẳng số giây vào ô nhập số bên phải (hỗ trợ tối đa 600 giây/cảnh).',
            'Chọn hiệu ứng "Chuyển cảnh vào slide này" (Xé giấy VOX, Lướt ngang Whip Pan, Phóng xuyên, Mờ dần) — áp dụng từ Cảnh #2 trở đi.',
            'Bật "Chất liệu hạt toàn khung (6 FPS)" (Vân giấy VOX / Hạt phim báo chí) để tạo độ đồng bộ vật liệu cho toàn bộ video.'
          ]
        },
        {
          title: 'Quản lý lớp (Khóa / Ẩn) & Chỉnh vị trí chính xác',
          tag: 'Cột trái · Canvas',
          steps: [
            'Ở mục "Thành phần" bên trái, bấm biểu tượng Ổ khóa để chống kéo nhầm/xóa nhầm, hoặc biểu tượng Mắt để tạm ẩn lớp.',
            'Kéo 4 góc khung chọn để đổi cỡ, kéo nút tròn phía trên để xoay (giữ Shift để xoay góc chẵn 15°). Giữ Alt khi kéo để tắt nam châm hút đường gióng.'
          ]
        }
      ]
    },
    {
      id: 'camera',
      label: 'Camera & Chương',
      icon: 'videocam',
      items: [
        {
          title: 'Camera Ken Burns (1 tâm Focus sâu)',
          tag: 'Tab Cảnh',
          steps: [
            'Chọn "Phóng to dần (Zoom In)", "Thu nhỏ dần" hoặc "Lướt trái/phải" trong mục Chuyển động ống kính.',
            'Bấm "Chọn tâm Zoom trên Canvas" rồi chấm vào điểm cần tập trung (ví dụ: mặt nhân vật hoặc góc bản đồ), kéo "Mức độ Focus sâu" (110%–280%).'
          ]
        },
        {
          title: 'Camera Đa điểm dừng trong cùng 1 cảnh (Keyframes)',
          tag: 'Tab Cảnh',
          steps: [
            'Đổi Chuyển động ống kính sang "Đa điểm dừng (Keyframes)" — hệ thống tự tạo sẵn Mốc #1 và Mốc #2.',
            'Bấm "+ Thêm mốc" để tạo thêm điểm dừng cho cảnh dài. Ở từng mốc, bấm "Chấm tâm" rồi click trực tiếp lên Canvas, chỉnh Thời điểm và mức Phóng (100%–300%).',
            'Mẹo dừng cho người xem đọc: đặt chế độ "Giữ yên tại mốc này đến mốc sau (Hold)" hoặc tạo 2 mốc liên tiếp cùng tọa độ.'
          ]
        },
        {
          title: 'Thanh tiến trình chia chương (Chapter Progress Bar)',
          tag: 'Tab Cảnh',
          steps: [
            'Tick "Bật thanh" ở mục Chia Chương, chọn vị trí (Mép trên/dưới), kiểu hiển thị (VOX Báo chí / Bo tròn nổi / Tối giản) và màu nhấn.',
            'Nhập "Tên chương bắt đầu từ cảnh này" ở cảnh đầu mỗi phần (ví dụ: Cảnh 1 nhập "Bối cảnh", Cảnh 2 để trống sẽ tự gộp chung vào "Bối cảnh", Cảnh 3 nhập "Nguyên nhân").',
            'Bấm "Chép mốc YT" để sao chép sẵn danh sách mốc thời gian chuẩn dán thẳng vào phần mô tả video YouTube.'
          ]
        }
      ]
    },
    {
      id: 'images',
      label: 'Ảnh & Cắt xé',
      icon: 'image',
      items: [
        {
          title: 'Cắt xé nhân vật (Cutout Studio) & Viền giấy theo dáng',
          tag: 'Tab Ảnh',
          steps: [
            'Bấm "+ Cắt mới" (hoặc chọn 1 ảnh rồi bấm "Cắt này") để mở phòng cắt xé, tô/vẽ đường cắt lấy nhân vật nền trong suốt.',
            'Chọn khung "Viền xé giấy theo dáng (Ảnh tách nền)" để tự tạo viền giấy trắng/vàng rách tự nhiên ôm quanh nhân vật.'
          ]
        },
        {
          title: 'Chuyển động nhân vật & Vòng đời giữa/cuối cảnh',
          tag: 'Tab Ảnh',
          steps: [
            'Mục Chuyển động: chọn "Lắc giấy Stop-Motion (5 FPS)", "Bồng bềnh nhẹ" hoặc "Di chuyển A → B" (kéo Dịch X/Y để vẽ đường chạy).',
            'Mục Vòng đời: dùng nhanh 3 kịch bản dựng sẵn ("Đã chết" tự chuyển đen trắng + dấu X đỏ + mờ dần, "Đá văng", "Hiện→Mờ") hoặc tự chỉnh mốc Bắt đầu / Giữa cảnh / Kết thúc.'
          ]
        },
        {
          title: 'Sticker con dấu, Sao chép ảnh & Xuất/Nhập gói ảnh',
          tag: 'Tab Ảnh',
          steps: [
            'Bấm các mẫu Con dấu ([FAIL], [SECRET]...) hoặc Emoji để dán nhanh lên cảnh, chỉnh cỡ/góc xoay trực tiếp bằng tay nắm trên Canvas.',
            'Dùng "Chép sang" để đưa ảnh đã chỉnh sẵn sang cảnh khác, hoặc bấm "Xuất gói ảnh" / "PNG" để tái sử dụng tài nguyên cho dự án sau.'
          ]
        }
      ]
    },
    {
      id: 'vox_gfx',
      label: 'Đồ họa & Spotlight',
      icon: 'flare',
      items: [
        {
          title: 'Biểu đồ Cột, Đường, Tròn/Donut & Dòng thời gian',
          tag: 'Tab Đường',
          steps: [
            'Bấm "Biểu đồ" (Cột), "Biểu đồ đường", "Biểu đồ tròn" hoặc "Dòng thời gian" trong Tab Đường; kéo 4 góc trên Canvas để đổi kích thước khung.',
            'Biểu đồ đường: tick "Nhấn" ở mốc bất kỳ và nhập ghi chú để tự bật thẻ nổi bật khi đường chạy tới.',
            'Biểu đồ tròn: tick "Tách" để đẩy lát cắt quan trọng ra ngoài. Dòng thời gian: đổi "Trục Ngang" (16:9) hoặc "Trục Dọc" (9:16).'
          ]
        },
        {
          title: 'Mũi tên cong chú thích & Lộ trình bản đồ có ảnh',
          tag: 'Tab Đường',
          steps: [
            'Mũi tên cong: kéo 3 điểm điều khiển (Đuôi, Đỉnh cong, Đầu mũi tên) trực tiếp trên Canvas; chỉnh cỡ chữ, độ rộng hộp và thời gian hiện/giữ chữ độc lập với tốc độ vẽ mũi tên.',
            'Lộ trình bản đồ: bấm "+ Điểm" để thêm chặng, bấm biểu tượng ảnh cạnh mỗi chặng để gắn hình minh họa, và chọn thời điểm hiện chú thích ("Đúng lúc chạm" / "Hiện sẵn từ đầu" / "Sau khi chạm").'
          ]
        },
        {
          title: 'Đèn pin Spotlight, Face Detection & Ripple Effect',
          tag: 'Tab Đường',
          steps: [
            'Đèn rọi Spotlight: chọn 1 trong 7 hình dạng vùng sáng, chọn hiệu ứng ("Màn đen → Đèn bật → Mở rộng" hoặc "Thu nhỏ vùng sáng dồn chú ý"), bật "Chùm tia đèn pin hình nón" chiếu từ mép màn hình.',
            'Chế độ lia đèn pin: chọn "Tự động lia bám theo đối tượng" (bám sát ảnh di chuyển A→B) hoặc "Lia tự do A → B" (dùng nhanh nút Trái → Phải / Phải → Trái / Chéo góc).',
            'Face Detect & Ripple: dùng Face Detect để khóa mục tiêu khuôn mặt trong ảnh nhóm; dùng Ripple để tạo vòng sóng định vị trên bản đồ.'
          ]
        },
        {
          title: 'Điểm ghim, Đường chỉ đỏ, Khoanh đỏ, Bút nhớ & Số đếm',
          tag: 'Tab Đường',
          steps: [
            'Thêm ít nhất 2 Điểm ghim rồi chọn điểm đầu/cuối ở mục "Đường Nối Điểm" để tạo dây chỉ đỏ nối sự kiện.',
            'Dùng "Khoanh Đỏ" (vẽ tay bút dạ), "Bút nhớ" (quét ngang highlight) và "Số đếm" (tự chạy từ số bắt đầu tới số kết thúc) để nhấn mạnh số liệu.'
          ]
        }
      ]
    },
    {
      id: 'text_social',
      label: 'Chữ & Social Card',
      icon: 'forum',
      items: [
        {
          title: 'Tiêu đề chính (Headline) & Trích dẫn báo chí ==từ khóa==',
          tag: 'Tab Chữ',
          steps: [
            'Nhập Tiêu đề chính, chọn phong cách Thanh VOX nổi bật / Hộp tối / Chữ trần và kéo thả tự do vị trí trên Canvas.',
            'Bấm "+ Trích dẫn", nhập nội dung và bọc cụm từ quan trọng bằng ==từ khóa== (ví dụ: ==tăng gấp 3 lần==) — khi phát video, vệt bút nhớ sẽ tự quét ngang đúng vị trí chữ.'
          ]
        },
        {
          title: 'Thẻ Mạng xã hội & Hội thoại tin nhắn (8 nền tảng)',
          tag: 'Tab Chữ',
          steps: [
            'Chọn nhanh nút tạo: X/Twitter, Facebook, TikTok, Instagram, YouTube, Reddit, Telegram hoặc SMS; đổi nền Sáng/Tối, tải ảnh đại diện và bật Tích xanh / Đã ghim.',
            'Cả 8 nền tảng đều hỗ trợ bọc ==từ khóa== để tự quét bút nhớ.',
            'Riêng Telegram và SMS: mỗi xuống dòng là 1 tin nhắn mới; thêm dấu ">" ở đầu dòng để căn phải (tin nhắn gửi đi) và chỉnh "Nhịp bật tin" để các bong bóng nảy nối tiếp nhau.'
          ]
        },
        {
          title: 'Phụ đề đa khung & Nhập tệp .SRT tự động',
          tag: 'Tab Chữ',
          steps: [
            'Bấm "+ Phụ Đề" để thêm nhiều khung chữ trong cùng 1 cảnh, chọn nhanh dáng khung (ngang/vuông/dọc), căn lề và 6 kiểu màu.',
            'Bấm nút ".SRT" để nạp tệp phụ đề — hệ thống tự phân bổ từng câu đúng mốc thời gian qua tất cả các cảnh.'
          ]
        }
      ]
    },
    {
      id: 'audio_export',
      label: 'Âm thanh & Xuất',
      icon: 'movie_edit',
      items: [
        {
          title: 'Audio Dock 3 làn, Sóng âm (Waveform) & Auto-Ducking',
          tag: 'Thanh dưới → Âm thanh',
          steps: [
            'Mở nút "Âm thanh" ở thanh điều khiển dưới cùng để nạp Giọng đọc (Voice), Nhạc nền (BGM) và Hiệu ứng (SFX).',
            'Quan sát trực tiếp đường sóng âm Waveform trên từng clip để cắt đoạn A–B chính xác; bật "Auto-Ducking" để nhạc nền tự nhỏ xuống khi có giọng đọc.'
          ]
        },
        {
          title: 'Kho 8 SFX trầm ấm & Tự động gắn tiếng (Auto-SFX)',
          tag: 'Âm thanh → SFX',
          steps: [
            'Nghe thử và chèn nhanh 8 hiệu ứng âm thanh tổng hợp sẵn (Whoosh, Giấy sột soạt, Xé giấy, Đóng dấu, Bút dạ, Máy chữ, Pop, Nhấn số liệu) ngay tại vị trí kim phát.',
            'Bật công tắc "Auto-SFX" để hệ thống tự lồng tiếng khớp nhịp cho chuyển cảnh, đóng dấu, quét bút nhớ, số đếm và bong bóng tin nhắn.'
          ]
        },
        {
          title: 'Bộ nhận diện kênh (Brand Kit)',
          tag: 'Thanh trên → Brand Kit',
          steps: [
            'Bấm "Brand Kit" ở góc trên để cài đặt 4 màu thương hiệu, font chữ mặc định và tải logo PNG/WebP làm Watermark ở 1 trong 4 góc màn hình.',
            'Bấm "Áp dụng màu & font cho toàn bộ dự án" để đồng bộ 1 chạm, và dùng 4 chấm màu Brand Kit xuất hiện sẵn dưới các ô chọn màu trong Inspector.'
          ]
        },
        {
          title: 'Lưu gói dự án .ZIP & Xuất Video (WebCodecs / MediaRecorder)',
          tag: 'Thanh trên → Lưu / Xuất',
          steps: [
            'Bấm biểu tượng Lưu gói .ZIP để đóng gói toàn bộ ảnh, âm thanh, Brand Kit và kịch bản thành 1 tệp duy nhất mang sang máy khác mở lại đầy đủ.',
            'Bấm "Xuất" để chọn độ phân giải (720p/1080p) và xuất video: dùng WebCodecs Offline (xuất từng khung hình ổn định) hoặc MediaRecorder trực tiếp.'
          ]
        }
      ]
    }
  ];

  let viewMode = 'overview'; // 'overview' | 'detail'
  let activeCatId = 'basics';
  let searchQuery = '';

  function renderOverviewHtml() {
    return `
      <div class="space-y-4">
        <div class="space-y-2.5">
          <div class="text-[11px] font-extrabold tracking-wide text-amber-400 uppercase flex items-center gap-1.5">
            ${L.ico ? L.ico('auto_stories', 'ic-sm') : ''} QUY TRÌNH DỰNG SLIDE NHANH
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="p-3 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-1.5">
              <div class="font-bold text-xs text-amber-300 flex items-center gap-1.5">
                ${L.ico ? L.ico('select_all', 'ic-sm') : ''} 1. Thao tác trực tiếp trên Canvas
              </div>
              <p class="text-[11px] text-zinc-300 leading-relaxed">
                Kéo trực tiếp <b class="text-zinc-100">Tiêu đề, Ảnh, Sticker, Bút nhớ, Số đếm, Biểu đồ, Ghim &amp; Phụ đề</b>. Kéo 4 góc để đổi cỡ, kéo nút tròn phía trên để xoay. Dùng biểu tượng Khóa / Mắt ở cột Thành Phần để chống kéo nhầm lớp nền.
              </p>
            </div>
            <div class="p-3 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-1.5">
              <div class="font-bold text-xs text-sky-300 flex items-center gap-1.5">
                ${L.ico ? L.ico('web_asset', 'ic-sm') : ''} 2. Cảnh, Nền &amp; Chuyển cảnh
              </div>
              <p class="text-[11px] text-zinc-300 leading-relaxed">
                Ở tab <b class="text-zinc-100">Cảnh</b>, chọn nền VOX/ảnh từ máy, chuyển động ống kính (Ken Burns / Đa điểm Keyframes), chia chương và hiệu ứng chuyển cảnh (Whip Pan, Paper Wipe, Crossfade, Zoom-through) áp dụng từ Cảnh #2 trở đi.
              </p>
            </div>
            <div class="p-3 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-1.5">
              <div class="font-bold text-xs text-emerald-300 flex items-center gap-1.5">
                ${L.ico ? L.ico('show_chart', 'ic-sm') : ''} 3. Đồ họa VOX &amp; Cắt xé ảnh
              </div>
              <p class="text-[11px] text-zinc-300 leading-relaxed">
                Tab <b class="text-zinc-100">Ảnh</b> hỗ trợ tách nền cắt xé viền giấy, dán Sticker và vòng đời xuất hiện/biến mất. Tab <b class="text-zinc-100">Đường</b> có sẵn Điểm ghim, Đường nối, Khoanh đỏ, Bút nhớ, Số đếm, Biểu đồ, Lộ trình &amp; Đèn rọi Spotlight.
              </p>
            </div>
            <div class="p-3 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-1.5">
              <div class="font-bold text-xs text-amber-300 flex items-center gap-1.5">
                ${L.ico ? L.ico('subtitles', 'ic-sm') : ''} 4. Nhịp cảnh, Âm thanh &amp; .SRT
              </div>
              <p class="text-[11px] text-zinc-300 leading-relaxed">
                Mở <b class="text-zinc-100">Nhịp cảnh</b> để kéo dịch thời gian từng lớp cho khớp lời thoại. Mở <b class="text-zinc-100">Âm thanh</b> (3 hàng Nhạc nền / Giọng đọc / Hiệu ứng) bật Ducking &amp; Auto-SFX, và dùng nút <b class="text-zinc-100">.SRT</b> để nạp phụ đề hàng loạt.
              </p>
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 text-[11px] text-zinc-300 leading-relaxed">
            <b class="text-zinc-100">Lưu &amp; Xuất:</b> Nút Lưu đóng gói trọn bộ thành tệp <code class="text-amber-300">.zip</code> (gồm dự án + ảnh + âm thanh + Brand Kit) để mang sang máy khác không mất tài nguyên. Khi bấm <b class="text-zinc-100">Xuất Video</b>, hãy giữ tab trình duyệt mở ở phía trước để khung hình mượt nhất.
          </div>
        </div>

        <div class="space-y-2">
          <div class="text-[11px] font-extrabold tracking-wide text-amber-400 uppercase flex items-center gap-1.5">
            ${L.ico ? L.ico('keyboard', 'ic-sm') : ''} PHÍM TẮT NHANH
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            ${SHORTCUTS.map(([label, key]) => `
              <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-zinc-950/75 border border-zinc-800 text-[11px]">
                <span class="text-zinc-200">${label}</span>
                <kbd class="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 font-mono text-[10px] font-bold text-amber-300 shrink-0">${key}</kbd>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderDetailBody() {
    const body = document.getElementById('helpGuideBody');
    const tabsWrap = document.getElementById('helpGuideTabs');
    if (!body || !tabsWrap) return;

    const q = searchQuery.trim().toLowerCase();

    tabsWrap.innerHTML = HELP_CATEGORIES.map((c) => {
      const active = !q && c.id === activeCatId;
      return `
        <button data-hcat="${c.id}" class="hguide-tab shrink-0 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition ${active ? 'bg-amber-500 text-zinc-950 border-amber-400' : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600'}">
          ${L.ico ? L.ico(c.icon, 'ic-xs') : ''}
          <span>${c.label}</span>
        </button>
      `;
    }).join('');

    tabsWrap.querySelectorAll('.hguide-tab').forEach((b) => {
      b.onclick = () => {
        activeCatId = b.dataset.hcat;
        searchQuery = '';
        const inp = document.getElementById('inpHelpSearch');
        if (inp) inp.value = '';
        renderDetailBody();
      };
    });

    let blocks = [];
    if (q) {
      HELP_CATEGORIES.forEach((c) => {
        c.items.forEach((it) => {
          const hay = (it.title + ' ' + it.tag + ' ' + it.steps.join(' ')).toLowerCase();
          if (hay.includes(q)) blocks.push({ ...it, catLabel: c.label });
        });
      });
    } else {
      const cat = HELP_CATEGORIES.find((c) => c.id === activeCatId) || HELP_CATEGORIES[0];
      blocks = cat.items.map((it) => ({ ...it, catLabel: cat.label }));
    }

    if (!blocks.length) {
      body.innerHTML = `<div class="text-center text-zinc-400 text-xs py-10">Không tìm thấy hướng dẫn phù hợp với "${L.escapeHtml ? L.escapeHtml(searchQuery) : searchQuery}".</div>`;
      return;
    }

    body.innerHTML = `
      <div class="space-y-3">
        ${blocks.map((it) => `
          <div class="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-2">
            <div class="flex items-start justify-between gap-2">
              <h4 class="font-bold text-amber-300 text-xs sm:text-sm">${it.title}</h4>
              <span class="shrink-0 px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-[10px] font-semibold text-zinc-300">${q ? it.catLabel + ' · ' : ''}${it.tag}</span>
            </div>
            <ol class="space-y-1.5 text-[11px] sm:text-xs text-zinc-300 leading-relaxed list-decimal list-inside">
              ${it.steps.map((st) => `<li>${st}</li>`).join('')}
            </ol>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderHelpView() {
    const searchBar = document.getElementById('helpDetailToolbar');
    const body = document.getElementById('helpGuideBody');
    const btnToggle = document.getElementById('btnToggleHelpMode');
    const titleEl = document.getElementById('helpModalTitle');
    const subEl = document.getElementById('helpModalSubtitle');
    if (!body) return;

    if (viewMode === 'overview') {
      if (searchBar) searchBar.classList.add('hidden');
      if (titleEl) titleEl.textContent = 'Hướng Dẫn Sử Dụng & Phím Tắt';
      if (subEl) subEl.textContent = 'Làm chủ nhanh quy trình dựng Slide kiểu VOX trên Lathedo Slide';
      if (btnToggle) {
        btnToggle.innerHTML = `${L.ico ? L.ico('menu_book', 'ic-sm') : ''} <span>Hướng dẫn chi tiết từng tính năng</span>`;
        btnToggle.className = 'px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition';
      }
      body.innerHTML = renderOverviewHtml();
    } else {
      if (searchBar) searchBar.classList.remove('hidden');
      if (titleEl) titleEl.textContent = 'Hướng Dẫn Chi Tiết Từng Tính Năng';
      if (subEl) subEl.textContent = 'Tra cứu cách thực hiện đầy đủ các công cụ của Lathedo Slide';
      if (btnToggle) {
        btnToggle.innerHTML = `${L.ico ? L.ico('arrow_back', 'ic-sm') : ''} <span>Quay lại Quy trình nhanh &amp; Phím tắt</span>`;
        btnToggle.className = 'px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-zinc-200 text-xs font-bold flex items-center gap-1.5 transition';
      }
      renderDetailBody();
    }
    body.scrollTop = 0;
  }

  function mountHelpGuideModal() {
    const modal = document.getElementById('helpModal');
    if (!modal || modal.dataset.guideUpgraded) return;
    modal.dataset.guideUpgraded = '1';

    modal.innerHTML = `
      <div class="w-full max-w-3xl max-h-[90dvh] bg-zinc-900 border border-zinc-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div class="px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <span class="material-symbols-rounded ic-md">help</span>
            </div>
            <div>
              <h3 id="helpModalTitle" class="font-extrabold text-sm text-amber-300">Hướng Dẫn Sử Dụng &amp; Phím Tắt</h3>
              <p id="helpModalSubtitle" class="text-[11px] text-zinc-400">Làm chủ nhanh quy trình dựng Slide kiểu VOX trên Lathedo Slide</p>
            </div>
          </div>
          <button id="btnCloseHelp" class="icon-btn-sm">
            <span class="material-symbols-rounded ic-sm">close</span>
          </button>
        </div>

        <div id="helpDetailToolbar" class="hidden px-4 pt-3 pb-2 border-b border-zinc-800/80 space-y-2 bg-zinc-900/95">
          <div class="relative">
            <span class="material-symbols-rounded ic-sm text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
            <input id="inpHelpSearch" type="text" placeholder="Tìm nhanh tính năng (vd: spotlight, keyframes, srt, telegram, brand kit)..."
              class="w-full pl-8 pr-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white focus:outline-none focus:border-amber-500" />
          </div>
          <div id="helpGuideTabs" class="flex items-center gap-1.5 overflow-x-auto pb-1"></div>
        </div>

        <div id="helpGuideBody" class="flex-1 overflow-y-auto p-4"></div>

        <div class="px-4 py-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 bg-zinc-900/95">
          <button id="btnToggleHelpMode" type="button" class="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition"></button>
          <button id="btnDoneHelp" type="button" class="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs transition">Đã hiểu</button>
        </div>
      </div>
    `;

    const closeModal = () => modal.classList.add('hidden');
    const btnClose = modal.querySelector('#btnCloseHelp');
    const btnDone = modal.querySelector('#btnDoneHelp');
    const btnToggle = modal.querySelector('#btnToggleHelpMode');
    if (btnClose) btnClose.onclick = closeModal;
    if (btnDone) btnDone.onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };

    if (btnToggle) {
      btnToggle.onclick = () => {
        viewMode = viewMode === 'overview' ? 'detail' : 'overview';
        renderHelpView();
      };
    }

    const inpSearch = modal.querySelector('#inpHelpSearch');
    if (inpSearch) {
      inpSearch.oninput = (e) => {
        searchQuery = e.target.value;
        renderDetailBody();
      };
    }

    // Luôn mở về màn hình Quy trình nhanh & Phím tắt mỗi lần bấm nút ?
    const btnOpen = document.getElementById('btnOpenHelp');
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        viewMode = 'overview';
        renderHelpView();
      });
    }

    renderHelpView();
  }

  L.renderHelpGuide = (mode = 'overview') => {
    mountHelpGuideModal();
    viewMode = mode === 'detail' ? 'detail' : 'overview';
    renderHelpView();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountHelpGuideModal);
  } else {
    mountHelpGuideModal();
  }
})();