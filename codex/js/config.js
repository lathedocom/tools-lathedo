/**
 * js/config.js
 * Chứa cấu hình ngôn ngữ (~30 định dạng), tệp mẫu mặc định,
 * trạng thái toàn cục (state), tiện ích (utils) và lưu trữ localStorage.
 */
(() => {
  'use strict';

  const PCS = (window.PCS = window.PCS || {});

  PCS.STORAGE_KEY = 'pocket_codex_studio_v4';

  /* -------------------------------------------------------
     1. Supported Languages Registry (~30 formats)
     ------------------------------------------------------- */
  PCS.LANGUAGES = {
    html:       { name: 'HTML',       exts: ['html', 'htm'],       icon: 'html',          color: 'text-[#E06C75]', comment: '//' },
    css:        { name: 'CSS',        exts: ['css'],               icon: 'css',           color: 'text-[#7CB7F9]', comment: '//' },
    scss:       { name: 'SCSS',       exts: ['scss', 'sass'],      icon: 'css',           color: 'text-[#D19AD6]', comment: '//' },
    javascript: { name: 'JavaScript', exts: ['js', 'mjs', 'cjs'],  icon: 'javascript',    color: 'text-[#E5C07B]', comment: '//' },
    typescript: { name: 'TypeScript', exts: ['ts'],                icon: 'code',          color: 'text-[#60A5FA]', comment: '//' },
    jsx:        { name: 'JSX / TSX',  exts: ['jsx', 'tsx'],        icon: 'code_blocks',   color: 'text-[#56C2D6]', comment: '//' },
    vue:        { name: 'Vue',        exts: ['vue'],               icon: 'code_blocks',   color: 'text-[#7CC386]', comment: '//' },
    svg:        { name: 'SVG',        exts: ['svg'],               icon: 'draw',          color: 'text-[#FBBF24]', comment: '//' },
    json:       { name: 'JSON',       exts: ['json'],              icon: 'data_object',   color: 'text-[#56C2D6]', comment: '//' },
    java:       { name: 'Java',       exts: ['java'],              icon: 'coffee',        color: 'text-[#E09F7D]', comment: '//' },
    kotlin:     { name: 'Kotlin',     exts: ['kt', 'kts'],         icon: 'code',          color: 'text-[#C084FC]', comment: '//' },
    swift:      { name: 'Swift',      exts: ['swift'],             icon: 'bolt',          color: 'text-[#FB923C]', comment: '//' },
    dart:       { name: 'Dart',       exts: ['dart'],              icon: 'flutter',       color: 'text-[#38BDF8]', comment: '//' },
    xml:        { name: 'XML',        exts: ['xml'],               icon: 'code_blocks',   color: 'text-[#7CC386]', comment: '//' },
    gradle:     { name: 'Gradle',     exts: ['gradle'],            icon: 'build',         color: 'text-[#56C2D6]', comment: '//' },
    python:     { name: 'Python',     exts: ['py'],                icon: 'terminal',      color: 'text-[#FACC15]', comment: '#'  },
    c:          { name: 'C',          exts: ['c', 'h'],            icon: 'memory',        color: 'text-[#94A3B8]', comment: '//' },
    cpp:        { name: 'C++',        exts: ['cpp', 'hpp', 'cc'],  icon: 'memory',        color: 'text-[#60A5FA]', comment: '//' },
    csharp:     { name: 'C#',         exts: ['cs'],                icon: 'code',          color: 'text-[#A78BFA]', comment: '//' },
    go:         { name: 'Go',         exts: ['go'],                icon: 'terminal',      color: 'text-[#38BDF8]', comment: '//' },
    rust:       { name: 'Rust',       exts: ['rs'],                icon: 'settings',      color: 'text-[#FB923C]', comment: '//' },
    php:        { name: 'PHP',        exts: ['php'],               icon: 'php',           color: 'text-[#818CF8]', comment: '//' },
    ruby:       { name: 'Ruby',       exts: ['rb'],                icon: 'diamond',       color: 'text-[#F87171]', comment: '#'  },
    sql:        { name: 'SQL',        exts: ['sql'],               icon: 'database',      color: 'text-[#56C2D6]', comment: '--' },
    yaml:       { name: 'YAML',       exts: ['yaml', 'yml'],       icon: 'data_array',    color: 'text-[#F472B6]', comment: '#'  },
    toml:       { name: 'TOML',       exts: ['toml'],              icon: 'tune',          color: 'text-[#94A3B8]', comment: '#'  },
    markdown:   { name: 'Markdown',   exts: ['md', 'markdown'],    icon: 'article',       color: 'text-[#CBD5E1]', comment: '//' },
    shell:      { name: 'Shell/Bash', exts: ['sh', 'bash', 'zsh'], icon: 'terminal',      color: 'text-[#7CC386]', comment: '#'  },
    dockerfile: { name: 'Dockerfile', exts: ['dockerfile'],        icon: 'deployed_code', color: 'text-[#38BDF8]', comment: '#'  },
    text:       { name: 'Plain Text', exts: ['txt', 'env', 'ini'], icon: 'description',   color: 'text-[#94A3B8]', comment: '#'  }
  };

  PCS.EXT_TO_LANG = {};
  Object.entries(PCS.LANGUAGES).forEach(([id, cfg]) => {
    cfg.exts.forEach(ext => {
      PCS.EXT_TO_LANG[ext] = id;
    });
  });

  /* -------------------------------------------------------
     2. Default Multi-Language Starter Workspace
     ------------------------------------------------------- */
  PCS.DEFAULT_FILES = {
    'index.html': `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Pocket Codex Preview</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="card">
    <span class="pill">Pocket Codex Studio</span>
    <h1>Metallic Titanium IDE</h1>
    <p>Chỉnh sửa code và nhấn nút Play màu xanh để xem Live Preview & Logcat.</p>
    <button id="tapBtn">Nhấn thử (0)</button>
  </main>
  <script src="app.js"><\/script>
</body>
</html>`,
    'style.css': `* {
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif;
}

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at top, #25282E, #111215);
  color: #E2E8F0;
  padding: 20px;
}

.card {
  background: rgba(28, 30, 34, 0.92);
  border: 1px solid rgba(203, 213, 225, 0.22);
  border-radius: 18px;
  padding: 28px;
  max-width: 360px;
  text-align: center;
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.45);
}

.pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #0F172A;
  background: linear-gradient(135deg, #F8FAFC, #94A3B8);
  padding: 4px 12px;
  border-radius: 999px;
  margin-bottom: 12px;
}

button {
  margin-top: 16px;
  background: linear-gradient(180deg, #F8FAFC 0%, #CBD5E1 60%, #94A3B8 100%);
  color: #0F172A;
  border: none;
  padding: 11px 22px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}`,
    'app.js': `// Logic chạy thử và xuất trực tiếp sang Logcat
let count = 0;
const btn = document.getElementById('tapBtn');

function handleButtonTap() {
  count += 1;
  if (btn) {
    btn.textContent = \`Nhấn thử (\${count})\`;
  }
  console.log(\`Tap count = \${count}\`);

  if (count === 3) {
    console.warn('Đã đạt mốc 3 lần nhấn!');
  }
}

console.info('Pocket Codex Live Preview đã sẵn sàng.');
if (btn) {
  btn.addEventListener('click', handleButtonTap);
}`,
    'activity_main.xml': `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:orientation="vertical"
  android:gravity="center"
  android:background="#141518"
  android:padding="24dp">

  <TextView
    android:id="@+id/titleText"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="Pocket Codex XML Preview"
    android:textColor="#F8FAFC"
    android:textSize="20sp"
    android:textStyle="bold" />

  <TextView
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:layout_marginTop="8dp"
    android:text="Hỗ trợ dựng giao diện Android Layout &amp; Cây XML"
    android:textColor="#94A3B8"
    android:textSize="13sp" />

  <EditText
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:layout_marginTop="16dp"
    android:hint="Nhập nội dung thử nghiệm..." />

  <Button
    android:id="@+id/actionBtn"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:layout_marginTop="14dp"
    android:text="Chạy thử hành động" />
</LinearLayout>`,
    'MainActivity.kt': `package com.pocketcodex.studio

import android.os.Bundle
import android.util.Log
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
  companion object {
    private const val TAG = "PocketCodex"
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    initWorkspace("Metallic-UI")
  }

  private fun initWorkspace(themeName: String) {
    if (themeName.isNotEmpty()) {
      Log.i(TAG, "Loaded theme: $themeName")
    }
  }
}`,
    'server.py': `# Python FastAPI sample
from typing import Dict

def build_status(service: str, version: str) -> Dict[str, str]:
  if not service:
    return {"error": "Missing service name"}
  return {
    "service": service,
    "version": version,
    "status": "online"
  }

if __name__ == "__main__":
  info = build_status("PocketCodex", "4.0")
  print(info)`,
    'README.md': `# Pocket Codex Studio

Trình biên tập mã nguồn tối ưu cho cả **Web** và **Mobile**.

## Tính năng nổi bật
- Giao diện kim loại **Titanium / Space Gray** sắc nét
- Đường căn lề hàm dọc (**Indent Guides**) giống Android Studio
- Tìm kiếm & Thay thế chính xác, có highlight nổi bật
- Hỗ trợ gần **30 ngôn ngữ lập trình** và Live Preview (HTML, XML, SVG, Markdown)`
  };

  /* -------------------------------------------------------
     3. Shared Application State & DOM Container
     ------------------------------------------------------- */
  PCS.state = {
    projectName: 'PocketCodex',
    files: {},
    assets: {},          // { 'img/logo.png': 'data:image/...' } - chỉ lưu RAM
    collapsedDirs: new Set(),
    dirHandle: null,     // FileSystemDirectoryHandle khi mở bằng showDirectoryPicker
    fileHandles: {},     // { 'js/app.js': FileSystemFileHandle }
    openTabs: ['index.html', 'style.css', 'app.js', 'activity_main.xml', 'MainActivity.kt'],
    activeFile: 'index.html',
    langOverrides: {},
    dirtyFiles: new Set(),
    fontSize: 14,
    lineHeight: 22,
    charWidth: 8.4,
    showIndentGuides: true,
    accNavMode: false,
    isComposing: false,
    lastLineCount: 0,
    lastActiveLine: 1,
    logFilter: 'ALL',
    logs: [],
    undoStack: {},
    redoStack: {},
    drawerOpenDesktop: true,
    search: {
      query: '',
      matchCase: false,
      matches: [],
      activeIndex: -1
    }
  };

  PCS.el = {};

  /* -------------------------------------------------------
     4. Shared Utilities
     ------------------------------------------------------- */
  let toastTimer = null;

  PCS.utils = {
    getExtension(filename) {
      if (!filename) return 'txt';
      const lower = filename.toLowerCase();
      if (lower === 'dockerfile') return 'dockerfile';
      const parts = lower.split('.');
      return parts.length > 1 ? parts.pop() : 'txt';
    },

    getLangId(filename) {
      if (!filename) return 'text';
      if (PCS.state.langOverrides[filename]) return PCS.state.langOverrides[filename];
      return PCS.EXT_TO_LANG[PCS.utils.getExtension(filename)] || 'text';
    },

    getFileIcon(filename) {
      const cfg = PCS.LANGUAGES[PCS.utils.getLangId(filename)] || PCS.LANGUAGES.text;
      return { icon: cfg.icon, color: cfg.color };
    },

    showToast(msg) {
      if (!PCS.el.toast || !PCS.el.toastMsg) return;
      PCS.el.toastMsg.textContent = msg;
      PCS.el.toast.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => PCS.el.toast.classList.add('hidden'), 2400);
    },

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    },

    escapeAttr(str) {
      return PCS.utils.escapeHtml(str)
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  };

  /* -------------------------------------------------------
     5. LocalStorage Workspace Persistence
     ------------------------------------------------------- */
    PCS.storage = {
    loadWorkspace() {
      const state = PCS.state;
      try {
        const saved = localStorage.getItem(PCS.STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.files && Object.keys(parsed.files).length > 0) {
            state.projectName = parsed.projectName || 'PocketCodex';
            state.files = parsed.files;
            state.openTabs = (parsed.openTabs || Object.keys(state.files)).filter(f => f in state.files);
            if (state.openTabs.length === 0) state.openTabs = [Object.keys(state.files)[0]];
            state.activeFile = (parsed.activeFile in state.files) ? parsed.activeFile : state.openTabs[0];
            state.langOverrides = parsed.langOverrides || {};
            state.fontSize = parsed.fontSize || 14;
            if (typeof parsed.showIndentGuides === 'boolean') {
              state.showIndentGuides = parsed.showIndentGuides;
            }
            return;
          }
        }
      } catch (err) {
        console.error('Lỗi đọc Workspace:', err);
      }
      state.files = { ...PCS.DEFAULT_FILES };
    },

    saveWorkspace() {
      const state = PCS.state;
      try {
        localStorage.setItem(PCS.STORAGE_KEY, JSON.stringify({
          projectName: state.projectName,
          files: state.files,
          openTabs: state.openTabs,
          activeFile: state.activeFile,
          langOverrides: state.langOverrides,
          fontSize: state.fontSize,
          showIndentGuides: state.showIndentGuides
        }));
        // Nếu đang gắn thư mục ổ cứng, giữ nguyên dirtyFiles cho tới khi người dùng bấm Ctrl+S ghi xuống đĩa
        if (!state.dirHandle) {
          state.dirtyFiles.clear();
          if (PCS.ui && PCS.ui.renderTabs) PCS.ui.renderTabs();
          if (PCS.el.statusSaved) PCS.el.statusSaved.textContent = 'Đã lưu';
        } else if (PCS.el.statusSaved) {
          PCS.el.statusSaved.textContent = state.dirtyFiles.size > 0 ? 'Chưa ghi đĩa (Ctrl+S)' : 'Đã đồng bộ ổ cứng';
        }
      } catch (err) {
        if (PCS.el.statusSaved) PCS.el.statusSaved.textContent = state.dirHandle ? 'Chưa ghi đĩa (Ctrl+S)' : 'Chỉ lưu RAM (>5MB)';
        if (PCS.logcat && PCS.logcat.addLog) {
          PCS.logcat.addLog('W', 'Storage', 'Dự án vượt giới hạn localStorage (~5MB), đang giữ trong RAM.');
        }
      }
    }
  };

})();