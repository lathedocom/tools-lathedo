/\* ========================================================================= STYLE.CSS - GIAO DIỆN TÙY CHỈNH, HIỆU ỨNG SÓNG ÂM & MOBILE SAFE AREA ========================================================================= \*/

* { -webkit-tap-highlight-color: transparent; font-family: 'Nunito', sans-serif; }

html, body { height: 100%; min-height: 100dvh; background-color: #f8fafc; color: #1e293b; overscroll-behavior-y: contain; }

button, \[role="button"\] { touch-action: manipulation; }

.material-symbols-rounded { font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24; user-select: none; vertical-align: middle; }

/\* Ẩn thanh cuộn ngang cho các thanh lọc trên Mobile \*/ .no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

/\* Hiệu ứng nhịp thở cho Micro đang thu & Loa đang phát \*/ @keyframes micPulse { 0% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.04); opacity: 0.88; } 100% { transform: scale(1); opacity: 1; } }

.mic-recording { animation: micPulse 0.9s infinite ease-in-out; background-color: #c92a2a !important; color: #ffffff !important; }

.tts-speaking { animation: micPulse 0.7s infinite ease-in-out; box-shadow: 0 0 0 4px rgba(18, 184, 134, 0.28); }

/\* Safe Area cho điện thoại có tai thỏ / thanh điều hướng dưới \*/ .pb-safe { padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 5.25rem); }

.bottom-nav-safe { padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 0.35rem); }

@media (min-width: 768px) { .pb-safe { padding-bottom: 2.5rem; } }

/\* Hiệu ứng chuyển động GPU mượt mà cho các Bottom Sheet \*/ #bottom-sheet-backdrop, #audio-sheet-backdrop, #stats-sheet-backdrop { transition: opacity 0.22s ease; }

#bottom-sheet-panel, #audio-sheet-panel, #stats-sheet-panel { transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1); padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 1.25rem); }

.sheet-hidden #bottom-sheet-backdrop, .sheet-hidden #audio-sheet-backdrop, .sheet-hidden #stats-sheet-backdrop { opacity: 0; pointer-events: none; }

.sheet-hidden #bottom-sheet-panel, .sheet-hidden #audio-sheet-panel, .sheet-hidden #stats-sheet-panel { transform: translateY(100%); }

.sheet-open #bottom-sheet-backdrop, .sheet-open #audio-sheet-backdrop, .sheet-open #stats-sheet-backdrop { opacity: 1; pointer-events: auto; }

.sheet-open #bottom-sheet-panel, .sheet-open #audio-sheet-panel, .sheet-open #stats-sheet-panel { transform: translateY(0); }