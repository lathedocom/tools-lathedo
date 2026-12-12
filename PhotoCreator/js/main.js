// js/main.js
'use strict';

window.addEventListener('DOMContentLoaded', () => {
  window.FreeCreativeStudio = new AppController();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!document.getElementById('home-view').classList.contains('hidden')) window.FreeCreativeStudio.renderHome();
      else window.FreeCreativeStudio.engine.requestRender();
    });
  }
});