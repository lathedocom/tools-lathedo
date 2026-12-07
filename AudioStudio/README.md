# Lathedo Audio Studio

Trình biên tập âm thanh đa track chạy thuần trên trình duyệt (client-side, offline-first), giao diện tối Material 3, hỗ trợ ghi âm trực tiếp từ Micro, 11 hiệu ứng DSP & công cụ thông minh, định dạng dự án nhị phân `.lap` và xuất **MP3 / WAV / M4A / OGG**.

## Tính năng chính

* **Biên tập đa track & tách tiếng Video:** Kéo thả tệp Audio (`.mp3`, `.wav`, `.ogg`, `.m4a`) hoặc Video (`.mp4`, `.webm`, `.mov`) để tự động tách âm thanh. Hỗ trợ 6 lệnh biên tập (`Cut`, `Copy`, `Paste`, `Delete`, `Trim`, `Split`), Undo/Redo thông minh (tự điều chỉnh theo tốc độ track, giữ nguyên thông số mixer) và đổi tên track trực tiếp (bấm đúp).
* **Ghi âm trực tiếp từ Micro (`R`):** Chọn micro đầu vào, hiển thị sóng âm & mức tín hiệu trực tiếp, đếm ngược `3 – 2 – 1` kèm tiếng bíp và phát kèm nhạc nền khi thu (Overdub).
* **Nhạc nền thông minh & Auto-Ducking:** Tự động cắt/lặp nhạc nền có crossfade chồng `30 ms` khớp độ dài giọng nói; chế độ **Auto-Ducking** không phá hủy tự động hạ âm lượng nhạc nền theo phong bì biên độ giọng nói (hiển thị trực quan trên sóng âm và giữ nguyên khi xuất file).
* **Fade từng clip & Hít nam châm (`G`):** Kéo trực tiếp 2 nút tròn góc trên mỗi clip để tạo Fade In/Out riêng; bật hít nam châm theo lưới thời gian, playhead và mép clip (giữ `Alt` để tạm tắt).
* **11 Hiệu ứng DSP & Công cụ thông minh:**
  * Chạy nền trên **Web Worker** (`js/dsp-worker.js`): Giảm tạp âm FFT (Spectral Subtraction), Tempo WSOLA (giữ nguyên cao độ), Pitch Shifting (nội suy Catmull-Rom Cubic).
  * **EQ 5 băng tần + Low-Cut** (60–120 Hz, 7 preset giọng nói/podcast, đồ thị đáp ứng tần số trực tiếp, hỗ trợ bật trực tiếp lên track hoặc ghi cứng vào clip).
  * **Xóa khoảng lặng tự động (Jump Cut):** Quét nhanh bằng Mipmap Peak Cache, nghe thử trước khi cắt và tự thêm vi-fade làm mượt điểm nối.
  * Reverb (10 preset), Distortion (11-in-1), Compressor, Delay đa hồi âm và Echo cổ điển.
* **Dự án nhị phân `.lap` (v3) & Xuất MP3 / WAV / M4A / OGG:**
  * Lưu/mở dự án `.lap` 32-bit float không suy hao với mã nhận dạng `LAPF`, kiểm tra phiên bản và căn biên 4 byte.
  * Xuất âm thanh qua **Mediabunny + `@mediabunny/mp3-encoder`** (MP3 128/192/320 kbps, M4A/AAC, OGG/Opus) hoặc bộ mã hóa **WAV 16-bit PCM** nội bộ, đi kèm Master Limiter, tầng chặn đỉnh Safety Ceiling và tùy chọn Normalize `-0.5 dBFS`.

## Cấu trúc thư mục

```text
lathedo-audio-studio/
├── index.html
├── style.css
├── .gitignore
├── README.md
└── js/
    ├── state.js            # Trạng thái lõi, AudioContext, Safety Ceiling & Peak Cache phân cấp
    ├── history.js          # Undo/Redo (bảo toàn mixer, EQ & Ducking)
    ├── media.js            # Nhập Audio/Video, Smart BGM Fit & khớp lại nhạc nền
    ├── editing.js          # 6 lệnh biên tập & Xóa khoảng lặng tự động (Jump Cut)
    ├── playback.js         # Phát đa track, Live 5-Band EQ, Cached Auto-Ducking & Seek
    ├── timeline.js         # Sticky Canvas ảo hóa, Snap nam châm, Clip Fade handles & Inline Rename
    ├── dsp-worker.js       # Web Worker chuyên biệt cho FFT Denoise, WSOLA & Pitch Cubic
    ├── dsp.js              # Điều phối Worker, 5-Band EQ & 8 thuật toán DSP
    ├── fx-modal.js         # Giao diện 11 tab DSP & Công cụ thông minh
    ├── export-project.js   # Bảng xuất MP3/WAV/M4A/OGG (Mediabunny) & Lưu/Mở .lap v3
    ├── recorder.js         # Ghi âm Micro (Countdown, Overdub, Live Waveform)
    └── app.js              # Gắn sự kiện, kéo-thả toàn trang & phím tắt
```

## Chạy cục bộ & Triển khai GitHub Pages

1. **Chạy thử cục bộ (khuyên dùng để dùng đầy đủ Web Worker, Ghi âm Micro và Mediabunny WASM):**
   ```bash
   python -m http.server 8080
   ```
   Sau đó mở `http://localhost:8080`.
2. **Đẩy lên GitHub Pages:**
   * Đẩy toàn bộ nội dung thư mục lên repository GitHub.
   * Vào **Settings → Pages**, chọn nhánh `main` (thư mục `/root`) và lưu lại.
3. **Xuất MP3 100% offline (tùy chọn):**
   * Khi có mạng, ứng dụng tự nạp Mediabunny qua jsDelivr CDN ngay lần đầu xuất MP3.
   * Để xuất MP3 không cần Internet, tải `mediabunny.min.cjs` và `mediabunny-mp3-encoder.min.cjs` đặt vào thư mục `js/`.

## Phím tắt

| Phím | Chức năng |
| :--- | :--- |
| `Space` / `K` | Phát / Tạm dừng |
| `←` / `→` | Tua lùi / tới 1 giây (`Shift` + `←`/`→` hoặc `J`/`L` tua 5 giây) |
| `Home` / `End` | Về đầu / cuối bản phối |
| `R` | Mở hộp thoại Ghi âm Micro |
| `G` | Bật / tắt Hít nam châm (giữ `Alt` khi kéo để tắt tạm) |
| `Ctrl+X` / `C` / `V` | Cắt / Sao chép / Dán |
| `Delete` / `T` / `S` | Xóa vùng chọn / Trim / Split |
| `Ctrl+Z` / `Ctrl+Y` | Hoàn tác / Làm lại |
| `+` / `-` / `0` | Phóng to / Thu nhỏ / Thu vừa màn hình |

## Ghi công & Giấy phép thư viện

* **Mediabunny** — MPL-2.0 (`https://github.com/Vanilagy/mediabunny`)
* **@mediabunny/mp3-encoder** — MPL-2.0 (`https://mediabunny.dev/guide/extensions/mp3-encoder`)
* **LAME MP3 Encoder v3.100** (bên trong `@mediabunny/mp3-encoder`) — LGPL (`https://lame.sourceforge.io`)
* **Material Icons** — Apache-2.0 (`https://fonts.google.com/icons`)
