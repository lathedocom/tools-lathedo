const translations = {
    vi: {
        nav_home: "Trang chủ",
        hero_title: "Bộ công cụ web tối giản cho sáng tạo và làm việc.",
        hero_subtitle: "Chạy trực tiếp trên trình duyệt, xử lý cục bộ nhanh chóng, không cần cài đặt.",
        section_title: "Công cụ trực tuyến",
        slide_desc: "Tạo bài thuyết trình và video dạng slide trực quan ngay trên trình duyệt. Hỗ trợ bố cục linh hoạt, hiệu ứng chuyển cảnh mượt mà và biên tập nội dung nhanh chóng.",
        sprite_desc: "Công cụ căn chỉnh, sắp xếp khung hình và kiểm tra chuyển động cho sprite sheet 2D. Hỗ trợ xem trước animation theo từng frame và xuất lưới ảnh chuẩn xác cho game.",
        imgeditor_desc: "Trình chỉnh sửa ảnh gọn nhẹ ngay trên trình duyệt. Cắt ghép, thay đổi kích thước, điều chỉnh màu sắc và xuất ảnh nhanh mà không cần tải tệp lên máy chủ.",
        comic_desc: "Thiết kế khung truyện tranh, thêm bong bóng thoại và dàn trang trực quan. Hỗ trợ sắp xếp bố cục nhiều ô tranh và xuất bản thành hình ảnh độ nét cao.",
        btn_open_tool: "Mở công cụ"
    },
    en: {
        nav_home: "Home",
        hero_title: "Minimalist web tools built for creation and productivity.",
        hero_subtitle: "Run directly in your browser with fast local processing and zero installation.",
        section_title: "Web Tools",
        slide_desc: "Create visual presentations and slide-based videos directly in your browser. Features flexible layouts, smooth transitions, and fast content editing.",
        sprite_desc: "Align frames, organize layouts, and preview animations for 2D sprite sheets. Export clean, accurate grids ready for your game projects.",
        imgeditor_desc: "A lightweight browser-based image editor. Crop, resize, adjust colors, and export images quickly with all processing done locally on your device.",
        comic_desc: "Design comic panels, add speech bubbles, and arrange page layouts visually. Build multi-panel stories and export high-resolution images.",
        btn_open_tool: "Open Tool"
    }
};

let currentLang = localStorage.getItem("lathedo_tools_lang") || "vi";

function applyLanguage(lang) {
    document.documentElement.lang = lang;
    const dict = translations[lang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (dict[key]) {
            el.textContent = dict[key];
        }
    });
    const toggleBtn = document.getElementById("langToggle");
    if (toggleBtn) {
        toggleBtn.textContent = lang === "vi" ? "EN" : "VI";
    }
}

function toggleLanguage() {
    currentLang = currentLang === "vi" ? "en" : "vi";
    localStorage.setItem("lathedo_tools_lang", currentLang);
    applyLanguage(currentLang);
}

document.addEventListener("DOMContentLoaded", () => {
    applyLanguage(currentLang);
});
