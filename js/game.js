/**
 * Color Cannon - Main Game Module
 */
(function (global) {
  "use strict";

  const PLAYFIELD = {
    width: 800,
    height: 560,
    dangerLineY: 470,
    cannonY: 515,
    lanes: [120, 260, 400, 540, 680]
  };

  const game = {
    canvas: null,
    ctx: null,
    lastTimestamp: 0,
    rafId: null,
    elapsed: 0
  };

  function drawPlayfield(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, PLAYFIELD.height);
    grad.addColorStop(0, "#091022");
    grad.addColorStop(1, "#111e3b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, PLAYFIELD.width, PLAYFIELD.height);

    // Subtle vertical lane guides so target paths stay easy to read
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (const laneX of PLAYFIELD.lanes) {
      ctx.beginPath();
      ctx.moveTo(laneX, 0);
      ctx.lineTo(laneX, PLAYFIELD.dangerLineY);
      ctx.stroke();
    }

    // Subtle cannon track band below danger line
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    ctx.fillRect(0, PLAYFIELD.dangerLineY, PLAYFIELD.width, PLAYFIELD.height - PLAYFIELD.dangerLineY);

    // Danger line
    ctx.strokeStyle = "rgba(248, 113, 113, 0.72)";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(0, PLAYFIELD.dangerLineY);
    ctx.lineTo(PLAYFIELD.width, PLAYFIELD.dangerLineY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(248, 113, 113, 0.65)";
    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("DANGER LINE", PLAYFIELD.width - 14, PLAYFIELD.dangerLineY - 7);
    ctx.restore();
  }

  function update(dt) {
    game.elapsed += dt;
  }

  function render() {
    if (!game.ctx) {
      return;
    }
    drawPlayfield(game.ctx);
  }

  function frame(timestamp) {
    if (!game.lastTimestamp) {
      game.lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - game.lastTimestamp) / 1000, 0.05);
    game.lastTimestamp = timestamp;

    update(dt);
    render();

    game.rafId = global.requestAnimationFrame(frame);
  }

  function init() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    canvas.width = PLAYFIELD.width;
    canvas.height = PLAYFIELD.height;
    game.canvas = canvas;
    game.ctx = ctx;

    render();
    game.rafId = global.requestAnimationFrame(frame);
  }

  document.addEventListener("DOMContentLoaded", init);

  global.ColorCannon = {
    PLAYFIELD,
    game
  };
})(window);
