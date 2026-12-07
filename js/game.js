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
    cannonMinX: 52,
    cannonMaxX: 748,
    lanes: [120, 260, 400, 540, 680]
  };

  const game = {
    canvas: null,
    ctx: null,
    lastTimestamp: 0,
    rafId: null,
    elapsed: 0,
    cannon: {
      x: 400,
      y: PLAYFIELD.cannonY,
      width: 64,
      height: 36,
      speed: 440
    },
    input: {
      left: false,
      right: false
    }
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

  function drawCannon(ctx) {
    const { x, y } = game.cannon;

    ctx.save();
    ctx.translate(x, y);

    // Aim guide faint line upward from barrel
    ctx.strokeStyle = "rgba(226, 232, 240, 0.12)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, -PLAYFIELD.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Barrel
    ctx.fillStyle = "#cbd5e1";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-9, -32, 18, 26, 4);
    ctx.fill();
    ctx.stroke();

    // Nozzle tip
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(-12, -35, 24, 7, 3);
    ctx.fill();

    // Cannon body
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-28, -10, 56, 22, 10);
    ctx.fill();
    ctx.stroke();

    // Wheels
    for (const wx of [-18, 18]) {
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, 14, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(wx, 14, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function updateCannon(dt) {
    let dir = 0;
    if (game.input.left) dir -= 1;
    if (game.input.right) dir += 1;

    if (dir !== 0) {
      game.cannon.x += dir * game.cannon.speed * dt;
      if (game.cannon.x < PLAYFIELD.cannonMinX) {
        game.cannon.x = PLAYFIELD.cannonMinX;
      } else if (game.cannon.x > PLAYFIELD.cannonMaxX) {
        game.cannon.x = PLAYFIELD.cannonMaxX;
      }
    }
  }

  function handleKeyDown(event) {
    if (event.code === "ArrowLeft" || event.code === "KeyA") {
      game.input.left = true;
      event.preventDefault();
    } else if (event.code === "ArrowRight" || event.code === "KeyD") {
      game.input.right = true;
      event.preventDefault();
    }
  }

  function handleKeyUp(event) {
    if (event.code === "ArrowLeft" || event.code === "KeyA") {
      game.input.left = false;
    } else if (event.code === "ArrowRight" || event.code === "KeyD") {
      game.input.right = false;
    }
  }

  function update(dt) {
    game.elapsed += dt;
    updateCannon(dt);
  }

  function render() {
    if (!game.ctx) {
      return;
    }
    drawPlayfield(game.ctx);
    drawCannon(game.ctx);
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

    global.addEventListener("keydown", handleKeyDown);
    global.addEventListener("keyup", handleKeyUp);

    render();
    game.rafId = global.requestAnimationFrame(frame);
  }

  document.addEventListener("DOMContentLoaded", init);

  global.ColorCannon = {
    PLAYFIELD,
    game
  };
})(window);
