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
    ['Xoay góc chẵn 15°', 'Giữ Shift + Xoay'],
    ['Ẩn / Hiện bảng Cảnh bên trái (Web)', '['],
    ['Ẩn / Hiện bảng Công cụ bên phải (Web)', ']'],
    ['Xem thử toàn màn hình (Fullscreen)', 'F'],
    ['Chọn nhiều đối tượng (Multi-select)', 'Shift + Click / Kéo']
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
          title: 'Quản lý lớp (Lên/Xuống/Solo), Căn chỉnh & Chép/Dán kiểu',
          tag: 'Cột trái · Inspector',
          steps: [
            'Ở mục "Thành phần" bên trái, bấm biểu tượng Ổ khóa để chống kéo nhầm/xóa nhầm, hoặc biểu tượng Mắt để tạm ẩn lớp.',
            'Khi chọn một đối tượng, dùng thanh "Căn Chỉnh Nhanh" để căn sát mép, đưa vào giữa hoặc chia đều khoảng cách; dùng 3 nút "Xuống lớp", "Lên lớp" và "Solo lớp" khi nhiều lớp chồng đè.',
            'Dùng nút "Chép kiểu" và "Dán kiểu" để sao chép nhanh màu sắc, font chữ, khung ảnh, hiệu ứng vào/ra sang các đối tượng khác giúp đồng bộ phong cách toàn video.'
          ]
        },
        {
          title: 'Không gian làm việc Web & Thanh công cụ thông minh Mobile',
          tag: 'Web · Mobile',
          steps: [
            'Trên bản Web: bấm 2 tay cầm ở giữa mép trái/phải (hoặc nhấn phím [ và ]) để ẩn/hiện 2 bảng công cụ và mở rộng sân khấu; bấm vào bất kỳ đối tượng nào sẽ tự mở bảng công cụ tương ứng.',
            'Trên Mobile: khi chọn đối tượng, thanh công cụ mini 1 hàng nằm ngay trên thanh Phát sẽ tự đổi nút chuyên biệt theo đúng loại đối tượng (Bản đồ, Chữ, Ảnh, Biểu đồ) mà không che mất khung hình.'
          ]
        },
        {
          title: 'Chọn nhiều đối tượng (Multi-select) & Xem thử toàn màn hình',
          tag: 'Thanh tiện ích · Phím F',
          steps: [
            'Chọn nhiều đối tượng trên Web: giữ Shift rồi bấm nhiều đối tượng, hoặc giữ Shift + kéo khung chọn trên Canvas.',
            'Chọn nhiều đối tượng trên Mobile: bấm nút "Chọn nhóm" trên thanh tiện ích ngay phía trên thanh Phát, rồi chạm lần lượt từng đối tượng hoặc kéo khung bằng 1 ngón tay để di chuyển, căn thẳng hàng và dời mốc startTime đồng loạt cả cụm.',
            'Xem thử toàn màn hình: nhấn phím F hoặc bấm nút "Toàn màn" trên thanh tiện ích để kiểm tra chính tả và nhịp chuyển cảnh trước khi xuất MP4 (nhấn F hoặc Esc để thoát).'
          ]
        }
      ]
    },
    {
      id: 'maps',
      label: 'Bản đồ Vector',
      icon: 'public',
      items: [
        {
          title: 'Bản đồ Thế giới & Việt Nam (34 tỉnh mới / 63 tỉnh cũ)',
          tag: 'Tab Đường → Bản đồ',
          steps: [
            'Bấm nút "Bản đồ" trong Tab Đường, chọn loại bản đồ: Thế giới, VN (34 tỉnh - Mới) hoặc VN (63 tỉnh - Cũ) kèm đầy đủ Phú Quốc, Côn Đảo, Hoàng Sa & Trường Sa.',
            'Chọn nhanh vùng tô sáng bằng cách gõ tên không dấu vào ô tìm kiếm (vd: ha noi, hung yen, my, nhat), hoặc bấm "🎯 Chạm trên bản đồ" để chạm thẳng vào tỉnh/nước trên sân khấu, kéo dịch và lăn chuột phóng to.',
            'Nhãn chú thích tự động tách đều sang 2 bên (hoặc đẩy giãn chống đè) và hiện lần lượt từng vùng, không bao giờ che mất khu vực.'
          ]
        },
        {
          title: 'Camera Toàn cảnh → Zoom & Tách vùng chi tiết',
          tag: 'Bản đồ → Camera & Tách vùng',
          steps: [
            'Chọn chế độ "Toàn cảnh → Zoom" để camera giữ toàn cảnh trong vài giây đầu rồi lướt mượt vào đúng tỉnh/quốc gia đã chọn (bấm "▶ Chạy thử" để xem trước).',
            'Mục "Tách vùng & Chi tiết khu vực": chọn "Tách nổi" (làm mờ bản đồ nền và nhấc nổi vùng chọn) hoặc "Chỉ hiện vùng" (ẩn toàn bộ xung quanh), sau đó nhập các dòng thông số để tự bung thẻ chi tiết bên phải.'
          ]
        },
        {
          title: 'Mũi tên Tiến công, Camera bám mũi tên & Thanh gạt 63 ↔ 34 tỉnh',
          tag: 'Bản đồ → Mũi tên & So sánh',
          steps: [
            'Chọn thứ tự các thành phố A, B, C, D... (bấm nút ★A để đổi điểm gốc), chọn chế độ "A → B,C…", "B,C… → A" hoặc "A→B→C", đổi kiểu "Vòng cung nhảy" / "Mũi tiến công" và chọn biểu tượng phương tiện (✈ Máy bay, 🚢 Tàu thủy, 🚚 Xe, 🚀 Tên lửa).',
            'Tích "Camera bám đầu mũi tên" và chỉnh mức Zoom (1.5x–6x) để camera tự phóng cận và lia mượt theo đầu mũi tên đi qua từng tỉnh/quốc gia.',
            'Với bản đồ Việt Nam, tích "Thanh gạt 63 tỉnh cũ ↔ 34 tỉnh mới" để kéo hoặc tự chạy thanh quét so sánh trực tiếp 2 bản đồ địa giới trên cùng một tọa độ.'
          ]
        },
        {
          title: 'Biểu đồ số liệu, Radar, Ghim ảnh tròn & Vân giấy VOX',
          tag: 'Bản đồ → Dữ liệu & Thẩm mỹ',
          steps: [
            'Nhập số liệu vào ô "Số..." cạnh từng tỉnh đã chọn rồi bật "Nhiệt" (Choropleth kèm chú giải), "Cột 3D" hoặc "Bong bóng" để biểu đồ mọc trực tiếp từ tâm vùng.',
            'Đổi màu riêng từng tỉnh, bật nút "///" để gạch chéo vùng tranh chấp, hoặc bấm icon 📷 (Add a Photo) để gắn ảnh di tích/quốc kỳ tròn bung ra cạnh nhãn tên.',
            'Bật "Biên giới phát sáng", "Quét Radar (tại A)", "Lưới chiến thuật (+)" và "Vân giấy báo VOX" để tăng chiều sâu cho bản đồ.'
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
          title: 'Cuộn tài liệu báo chí & Bút nhớ tự quét dòng (Document Scroll)',
          tag: 'Tab Ảnh → Cuộn tài liệu',
          steps: [
            'Tải ảnh chụp trang báo, văn bản luật hoặc trang sách dài, chọn ảnh đó rồi bật mục "Cuộn Tài Liệu & Quét Dòng" ở cuối Inspector.',
            'Chỉnh "Cao khung nhìn", "Điểm đầu (%)" → "Điểm cuối (%)" và "Trễ bắt đầu" để trang văn bản tự cuộn dọc mượt khi phát video.',
            'Tích "Vệt bút nhớ tự quét dòng", chỉnh "Vị trí dòng (%)", độ dày và màu nét để vệt bút nhớ tự quét ngang qua đúng dòng quan trọng trong lúc tài liệu đang cuộn.'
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
          title: 'Lọc nhanh công cụ & Biểu đồ Cột, Đường, Tròn, Timeline',
          tag: 'Tab Đường',
          steps: [
            'Dùng 4 nút lọc trên đầu Tab Đường ("Tất cả", "Chú thích", "Biểu đồ & Bản đồ", "Hiệu ứng") để tìm nhanh công cụ trên màn hình nhỏ.',
            'Bấm "Biểu đồ" (Cột), "Biểu đồ đường", "Biểu đồ tròn" hoặc "Dòng thời gian"; kéo 4 góc trên Canvas để đổi kích thước khung.',
            'Biểu đồ đường: tick "Nhấn" ở mốc bất kỳ và nhập ghi chú để tự bật thẻ nổi bật. Biểu đồ tròn: tick "Tách" để đẩy lát cắt quan trọng ra ngoài.'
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
          title: 'Điểm ghim, Đường chỉ đỏ có nhãn chữ, Khoanh đỏ, Bút nhớ & Số đếm',
          tag: 'Tab Đường',
          steps: [
            'Thêm ít nhất 2 Điểm ghim rồi chọn điểm đầu/cuối ở mục "Đường Nối Điểm" để tạo dây chỉ đỏ nối sự kiện.',
            'Nhập nhãn ngắn vào khối "Nhãn chữ trên Đường chỉ đỏ" (vd: "Tài trợ 50M$", "Đối tác 2024"), đổi nền Tối/Sáng và cỡ chữ để thẻ nhãn tự bật ra giữa dây nối.',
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
          title: 'Multi-track Timeline, Khớp Voice/SRT & Phát lặp A–B',
          tag: 'Thanh dưới → Timeline / Lặp A-B',
          steps: [
            'Bấm nút "Timeline" ngay trên thanh Phát để kéo trực tiếp thanh ngang hoặc 2 đầu mút chỉnh giây bắt đầu/kết thúc cho từng đối tượng; bấm "⏱ Khớp cảnh theo Voice/SRT" để tự chỉnh thời lượng cảnh theo đúng độ dài lời thoại.',
            'Dùng cụm "Đặt A | Đặt B | Lặp A-B" trên thanh Phát để lặp liên tục một đoạn ngắn đang căn chỉnh chuyển động mà không cần kéo kim phát lại nhiều lần.',
            'Mở nút "Âm thanh" để nạp Giọng đọc (Voice), Nhạc nền (BGM) và Hiệu ứng (SFX); quan sát sóng âm Waveform để cắt đoạn A–B và bật "Auto-Ducking" tự giảm nhạc nền khi có giọng đọc.'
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
          title: 'Lưu gói dự án .ZIP, Xuất lẻ từng cảnh & MP4 Mediabunny',
          tag: 'Thanh trên → Lưu / Xuất',
          steps: [
            'Ảnh tải lên được tự động tối ưu sang WebP nhẹ; nếu mở bản nháp thiếu ảnh trong bộ nhớ trình duyệt, khung cảnh báo sẽ hiện ngay nút "Chọn lại ảnh" để phục hồi 1 chạm.',
            'Bấm biểu tượng Lưu gói .ZIP để đóng gói trọn bộ ảnh, âm thanh, Brand Kit và kịch bản thành 1 tệp duy nhất mang sang máy khác mở lại đầy đủ.',
            'Bấm "Xuất" để chọn độ phân giải (720p/1080p) và phạm vi xuất: "Toàn bộ dự án" hoặc "Chỉ Cảnh hiện tại" (xuất nhanh từng đoạn rời ghép vào CapCut).',
            'Chọn định dạng MP4 (H.264) để xuất bằng Mediabunny Offline (mã hóa từng khung hình chuẩn 30 FPS + âm thanh AAC + hộp moov fastStart tua mượt trên Windows, điện thoại và CapCut).'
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
                ${L.ico ? L.ico('select_all', 'ic-sm') : ''} 1. Thao tác trực tiếp & Quản lý lớp
              </div>
              <p class="text-[11px] text-zinc-300 leading-relaxed">
                Kéo trực tiếp <b class="text-zinc-100">Tiêu đề, Ảnh, Sticker, Bút nhớ, Số đếm, Biểu đồ, Bản đồ &amp; Phụ đề</b>. Dùng thanh <b class="text-zinc-100">Căn Chỉnh Nhanh</b>, <b class="text-zinc-100">Lên/Xuống/Solo lớp</b> và phím <code class="text-amber-300">[</code> <code class="text-amber-300">]</code> để ẩn/hiện 2 cột công cụ trên Web.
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
                ${L.ico ? L.ico('public', 'ic-sm') : ''} 3. Bản đồ Vector &amp; Đồ họa VOX
              </div>
              <p class="text-[11px] text-zinc-300 leading-relaxed">
                Tab <b class="text-zinc-100">Đường</b> có sẵn <b class="text-zinc-100">Bản đồ Thế giới &amp; Việt Nam (34/63 tỉnh)</b> hỗ trợ chạm chọn tỉnh, bay Zoom, tách vùng chi tiết, mũi tên tiến công, cột 3D, Radar &amp; ghim ảnh tròn; cùng Biểu đồ, Lộ trình &amp; Đèn rọi Spotlight.
              </p>
            </div>
            <div class="p-3 rounded-xl bg-zinc-950/75 border border-zinc-800 space-y-1.5">
              <div class="font-bold text-xs text-amber-300 flex items-center gap-1.5">
                ${L.ico ? L.ico('subtitles', 'ic-sm') : ''} 4. Timeline đa tầng, Lặp A–B &amp; Âm thanh
              </div>
              <p class="text-[11px] text-zinc-300 leading-relaxed">
                Mở <b class="text-zinc-100">Timeline</b> để kéo thời gian từng lớp và bấm <b class="text-zinc-100">Khớp Voice/SRT</b>; dùng <b class="text-zinc-100">Đặt A / B / Lặp A-B</b> để rà đoạn chuyển động phức tạp. Mở <b class="text-zinc-100">Âm thanh</b> bật Ducking &amp; Auto-SFX, hoặc nạp nhanh phụ đề <b class="text-zinc-100">.SRT</b>.
              </p>
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800 text-[11px] text-zinc-300 leading-relaxed">
            <b class="text-zinc-100">Lưu &amp; Xuất:</b> Nút Lưu đóng gói trọn bộ thành tệp <code class="text-amber-300">.zip</code>. Trong hộp thoại <b class="text-zinc-100">Xuất</b>, có thể chọn <b class="text-zinc-100">Toàn bộ</b> hoặc <b class="text-zinc-100">Chỉ Cảnh hiện tại</b>, xuất <b class="text-zinc-100">MP4 chuẩn Mediabunny Offline</b> (H.264 + AAC + fastStart) không rớt khung và tua mượt trên mọi thiết bị.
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
            <input id="inpHelpSearch" type="text" placeholder="Tìm nhanh tính năng (vd: bản đồ, radar, timeline, spotlight, keyframes, srt, telegram)..."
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
