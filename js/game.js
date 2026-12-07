/**
 * Color Cannon - Main Game Module
 */
(function (global) {
  "use strict";

  function init() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    ctx.fillStyle = "#0b1326";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
