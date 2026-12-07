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

  const PAINTS = {
    red: {
      key: "red",
      label: "Red Circle",
      shortLabel: "Red",
      shape: "circle",
      fill: "#ef4444",
      stroke: "#fecaca",
      glow: "rgba(239, 68, 68, 0.35)",
      hotkey: "1"
    },
    blue: {
      key: "blue",
      label: "Blue Square",
      shortLabel: "Blue",
      shape: "square",
      fill: "#3b82f6",
      stroke: "#bfdbfe",
      glow: "rgba(59, 130, 246, 0.35)",
      hotkey: "2"
    },
    yellow: {
      key: "yellow",
      label: "Yellow Triangle",
      shortLabel: "Yellow",
      shape: "triangle",
      fill: "#facc15",
      stroke: "#fef08a",
      glow: "rgba(250, 204, 21, 0.35)",
      hotkey: "3"
    }
  };

  const PAINT_ORDER = ["red", "blue", "yellow"];
  const FIRE_COOLDOWN_SECONDS = 0.24;
  const PROJECTILE_SPEED = 640;
  const TARGET_RADIUS = 22;
  const STARTING_LIVES = 3;
  const POINTS_PER_HIT = 100;
  const STORAGE_KEY = "colorCannonSaveV1";

  const game = {
    canvas: null,
    ctx: null,
    audioCtx: null,
    lastTimestamp: 0,
    rafId: null,
    elapsed: 0,
    status: "menu",
    endReason: "",
    unlockedLevel: 1,
    clearedLevels: {},
    bestScores: {},
    muted: false,
    currentLevelIndex: 0,
    currentLevel: null,
    score: 0,
    lives: STARTING_LIVES,
    cleared: 0,
    goal: 8,
    timeRemaining: null,
    selectedPaint: "red",
    fireCooldown: 0,
    projectiles: [],
    targets: [],
    blockers: [],
    particles: [],
    cues: [],
    waveBanner: null,
    dangerFlash: 0,
    shakeTimer: 0,
    spawnQueue: [],
    spawnCursor: 0,
    spawnTimer: 0.5,
    cannon: {
      x: 400,
      y: PLAYFIELD.cannonY,
      width: 64,
      height: 36,
      speed: 440
    },
    input: {
      left: false,
      right: false,
      fire: false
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
    const flashBoost = game.dangerFlash > 0 ? Math.min(1, game.dangerFlash / 0.45) : 0;
    ctx.strokeStyle =
      flashBoost > 0
        ? "rgba(248, 113, 113, " + (0.72 + 0.28 * flashBoost).toFixed(2) + ")"
        : "rgba(248, 113, 113, 0.72)";
    ctx.lineWidth = flashBoost > 0 ? 3.5 : 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(0, PLAYFIELD.dangerLineY);
    ctx.lineTo(PLAYFIELD.width, PLAYFIELD.dangerLineY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (flashBoost > 0) {
      ctx.fillStyle = "rgba(239, 68, 68, " + (0.18 * flashBoost).toFixed(2) + ")";
      ctx.fillRect(0, PLAYFIELD.dangerLineY - 12, PLAYFIELD.width, 28);
    }

    ctx.fillStyle = "rgba(248, 113, 113, 0.65)";
    ctx.font = "600 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("DANGER LINE", PLAYFIELD.width - 14, PLAYFIELD.dangerLineY - 7);
    ctx.restore();
  }

  function drawPaintShape(ctx, paintKey, x, y, radius, options) {
    const paint = PAINTS[paintKey] || PAINTS.red;
    const opts = options || {};
    const fill = opts.fill || paint.fill;
    const stroke = opts.stroke || paint.stroke;
    const lineWidth = opts.lineWidth != null ? opts.lineWidth : 2;

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;

    ctx.beginPath();
    if (paint.shape === "circle") {
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
    } else if (paint.shape === "square") {
      const size = radius * 1.72;
      ctx.rect(-size / 2, -size / 2, size, size);
    } else {
      // Equilateral-style upward triangle
      const h = radius * 1.15;
      ctx.moveTo(0, -h);
      ctx.lineTo(radius * 1.05, h * 0.82);
      ctx.lineTo(-radius * 1.05, h * 0.82);
      ctx.closePath();
    }

    ctx.fill();
    if (lineWidth > 0) {
      ctx.stroke();
    }
    ctx.restore();
  }

  function prefersReducedMotion() {
    return Boolean(
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function focusPlayfield() {
    if (game.canvas && typeof game.canvas.focus === "function") {
      game.canvas.focus({ preventScroll: true });
    }
  }

  function focusOverlayPrimary() {
    const overlay = document.getElementById("overlay-layer");
    if (!overlay || overlay.hidden) {
      return;
    }
    const target =
      overlay.querySelector(".btn-primary") ||
      overlay.querySelector("button:not(:disabled)");
    if (target && typeof target.focus === "function") {
      target.focus({ preventScroll: true });
    }
  }

  function getLevels() {
    if (global.ColorCannonLevels && Array.isArray(global.ColorCannonLevels.LEVELS)) {
      return global.ColorCannonLevels.LEVELS;
    }
    return [];
  }

  function loadProgress() {
    const levels = getLevels();
    const maxLevel = Math.max(1, levels.length);
    const defaults = {
      unlockedLevel: 1,
      clearedLevels: {},
      bestScores: {},
      muted: false
    };

    try {
      const raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) {
        Object.assign(game, defaults);
        return defaults;
      }
      const parsed = JSON.parse(raw);
      const unlocked = Number.isInteger(parsed.unlockedLevel)
        ? Math.max(1, Math.min(maxLevel, parsed.unlockedLevel))
        : 1;
      const cleared =
        parsed.clearedLevels && typeof parsed.clearedLevels === "object"
          ? parsed.clearedLevels
          : {};
      const scores =
        parsed.bestScores && typeof parsed.bestScores === "object"
          ? parsed.bestScores
          : {};
      const muted = Boolean(parsed.muted);

      game.unlockedLevel = unlocked;
      game.clearedLevels = cleared;
      game.bestScores = scores;
      game.muted = muted;
      return {
        unlockedLevel: unlocked,
        clearedLevels: cleared,
        bestScores: scores,
        muted: muted
      };
    } catch (_err) {
      Object.assign(game, defaults);
      return defaults;
    }
  }

  function saveProgress() {
    try {
      if (!global.localStorage) {
        return false;
      }
      const payload = {
        unlockedLevel: game.unlockedLevel,
        clearedLevels: game.clearedLevels,
        bestScores: game.bestScores,
        muted: Boolean(game.muted)
      };
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function getAudioContext() {
    if (game.muted) {
      return null;
    }
    try {
      const AudioCtor = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtor) {
        return null;
      }
      if (!game.audioCtx) {
        game.audioCtx = new AudioCtor();
      }
      if (game.audioCtx.state === "suspended") {
        game.audioCtx.resume();
      }
      return game.audioCtx;
    } catch (_err) {
      return null;
    }
  }

  function playTone(startFreq, endFreq, duration, waveType, volume, delay) {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }
    try {
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = waveType || "sine";
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq && endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }

      const vol = volume != null ? volume : 0.08;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_err) {
      // Ignore audio failures in restricted environments
    }
  }

  function playSound(effect) {
    if (game.muted) {
      return;
    }
    if (effect === "shoot") {
      playTone(420, 640, 0.06, "triangle", 0.06);
    } else if (effect === "match") {
      playTone(520, 780, 0.11, "sine", 0.09);
    } else if (effect === "wrong") {
      playTone(220, 145, 0.12, "sawtooth", 0.06);
    } else if (effect === "block") {
      playTone(300, 175, 0.07, "square", 0.05);
    } else if (effect === "life_lost") {
      playTone(250, 110, 0.24, "sawtooth", 0.08);
    } else if (effect === "wave") {
      playTone(640, 860, 0.13, "sine", 0.06);
    } else if (effect === "win") {
      playTone(523, 523, 0.1, "triangle", 0.08, 0);
      playTone(659, 659, 0.1, "triangle", 0.08, 0.1);
      playTone(784, 880, 0.18, "triangle", 0.09, 0.2);
    } else if (effect === "lose") {
      playTone(330, 220, 0.14, "sawtooth", 0.07, 0);
      playTone(220, 140, 0.22, "sawtooth", 0.07, 0.14);
    }
  }

  function toggleMute() {
    game.muted = !game.muted;
    saveProgress();
    updateHud();
    if (!game.muted) {
      playSound("wave");
    }
  }

  function updateHud() {
    const elLevel = document.getElementById("hud-level");
    const elScore = document.getElementById("hud-score");
    const elLives = document.getElementById("hud-lives");
    const elCleared = document.getElementById("hud-cleared");
    const elTimer = document.getElementById("hud-timer");
    const elPaint = document.getElementById("hud-paint");
    const elPaintIcon = document.getElementById("hud-paint-icon");
    const elPaintText = document.getElementById("hud-paint-text");
    const btnPause = document.getElementById("btn-pause");

    if (elLevel) {
      elLevel.textContent = game.currentLevel
        ? "L" + game.currentLevel.id + ": " + game.currentLevel.name
        : "Campaign Menu";
    }
    if (elScore) elScore.textContent = "Score: " + game.score;
    if (elLives) {
      const hearts = "♥".repeat(Math.max(0, game.lives)) + "♡".repeat(Math.max(0, STARTING_LIVES - game.lives));
      elLives.textContent = "Lives: " + hearts;
      elLives.setAttribute("aria-label", "Lives: " + game.lives + " of " + STARTING_LIVES);
    }
    if (elCleared) elCleared.textContent = "Cleared: " + game.cleared + " / " + game.goal;
    if (elTimer) {
      if (game.timeRemaining !== null) {
        const displaySecs = Math.max(0, Math.ceil(game.timeRemaining));
        elTimer.textContent = "Time: " + displaySecs + "s";
        elTimer.classList.toggle("hud-item--danger", displaySecs <= 10);
      } else {
        elTimer.textContent = "Time: No Limit";
        elTimer.classList.remove("hud-item--danger");
      }
    }
    if (elPaint) {
      const paint = PAINTS[game.selectedPaint] || PAINTS.red;
      elPaint.dataset.paint = paint.key;
      if (elPaintIcon) {
        elPaintIcon.className = "shape-icon shape-icon--" + paint.shape;
      }
      if (elPaintText) {
        elPaintText.textContent = paint.hotkey + ": " + paint.label;
      } else {
        elPaint.textContent = "Paint: " + paint.label;
      }
    }
    if (btnPause) {
      const inGame = game.status === "playing" || game.status === "paused";
      btnPause.hidden = !inGame;
      btnPause.textContent = game.status === "paused" ? "Resume" : "Pause";
    }

    const touchPause = document.getElementById("touch-pause");
    if (touchPause) {
      touchPause.textContent = game.status === "paused" ? "Resume" : "Pause";
      touchPause.disabled = game.status !== "playing" && game.status !== "paused";
    }

    const touchPaints = document.querySelectorAll(".touch-paint");
    touchPaints.forEach(function (btn) {
      const active = btn.dataset.paint === game.selectedPaint;
      btn.classList.toggle("touch-paint--active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const btnMute = document.getElementById("btn-mute");
    if (btnMute) {
      btnMute.textContent = game.muted ? "Sound: Off" : "Sound: On";
      btnMute.setAttribute("aria-pressed", game.muted ? "true" : "false");
    }
  }

  function selectPaint(paintKey) {
    if (!PAINTS[paintKey]) {
      return;
    }
    game.selectedPaint = paintKey;
    updateHud();
  }

  function drawCannon(ctx) {
    const { x, y } = game.cannon;
    const paint = PAINTS[game.selectedPaint] || PAINTS.red;

    ctx.save();
    ctx.translate(x, y);

    // Aim guide faint line upward from barrel
    ctx.strokeStyle = paint.glow;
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

    // Nozzle tip accented with active paint color
    ctx.fillStyle = paint.fill;
    ctx.strokeStyle = paint.stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-12, -36, 24, 8, 3);
    ctx.fill();
    ctx.stroke();

    // Cannon body
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-28, -10, 56, 22, 10);
    ctx.fill();
    ctx.stroke();

    // Active paint shape badge on cannon core
    drawPaintShape(ctx, game.selectedPaint, 0, 1, 7, { lineWidth: 1.5 });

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

  function createPaintLegend() {
    const legend = document.createElement("div");
    legend.className = "paint-legend";
    for (const key of PAINT_ORDER) {
      const paint = PAINTS[key];
      const pill = document.createElement("span");
      pill.className = "paint-pill";

      const icon = document.createElement("span");
      icon.className = "shape-icon shape-icon--" + paint.shape;
      icon.setAttribute("aria-hidden", "true");

      const text = document.createElement("span");
      text.textContent = paint.hotkey + ": " + paint.label;

      pill.appendChild(icon);
      pill.appendChild(text);
      legend.appendChild(pill);
    }
    return legend;
  }

  function clearInputs() {
    game.input.left = false;
    game.input.right = false;
    game.input.fire = false;
  }

  function pauseGame() {
    if (game.status !== "playing") {
      return;
    }
    game.status = "paused";
    clearInputs();
    updateHud();
    renderOverlay();
  }

  function resumeGame() {
    if (game.status !== "paused") {
      return;
    }
    game.status = "playing";
    clearInputs();
    updateHud();
    renderOverlay();
    focusPlayfield();
  }

  function togglePause() {
    if (game.status === "playing") {
      pauseGame();
    } else if (game.status === "paused") {
      resumeGame();
    }
  }

  function showMenu() {
    game.status = "menu";
    game.endReason = "";
    clearInputs();
    updateHud();
    renderOverlay();
  }

  function showLevelSelect() {
    game.status = "level_select";
    renderOverlay();
  }

  function showHowToPlay() {
    game.status = "how_to_play";
    renderOverlay();
  }

  function getLevelStatus(levelId) {
    if (game.clearedLevels && game.clearedLevels[levelId]) {
      return "Cleared";
    }
    if (levelId <= (game.unlockedLevel || 1)) {
      return "Available";
    }
    return "Locked";
  }

  function renderLevelSelectCard(card, title, desc, actions) {
    card.classList.add("overlay-card--wide");
    title.textContent = "Level Select";
    desc.textContent = "Choose an unlocked stage to play.";

    const grid = document.createElement("div");
    grid.className = "level-grid";

    const levels = getLevels();
    levels.forEach(function (level, index) {
      const status = getLevelStatus(level.id);
      const isLocked = status === "Locked";

      const item = document.createElement("button");
      item.type = "button";
      item.className = "level-card";
      item.disabled = isLocked;

      const top = document.createElement("div");
      top.className = "level-card-top";

      const num = document.createElement("span");
      num.className = "level-card-num";
      num.textContent = "Level " + level.id;

      const badge = document.createElement("span");
      badge.className = "level-badge level-badge--" + status.toLowerCase();
      badge.textContent = status;

      top.appendChild(num);
      top.appendChild(badge);

      const name = document.createElement("div");
      name.className = "level-card-name";
      name.textContent = level.name;

      const meta = document.createElement("div");
      meta.className = "level-card-meta";
      const timeText = level.timeLimit ? level.timeLimit + "s" : "No limit";
      const best = game.bestScores && game.bestScores[level.id] ? " • Best " + game.bestScores[level.id] : "";
      meta.textContent = "Goal: " + level.goal + " • " + timeText + best;

      item.appendChild(top);
      item.appendChild(name);
      item.appendChild(meta);

      if (!isLocked) {
        item.addEventListener("click", function () {
          startLevel(index);
        });
      }

      grid.appendChild(item);
    });

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(grid);

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "btn";
    backBtn.textContent = "Back to Menu";
    backBtn.addEventListener("click", showMenu);
    actions.appendChild(backBtn);
    card.appendChild(actions);
  }

  function renderHowToPlayCard(card, title, desc, actions) {
    card.classList.add("overlay-card--wide");
    title.textContent = "How to Play";
    desc.textContent = "Match each target's color and shape before it reaches the danger line.";

    const list = document.createElement("ul");
    list.className = "howto-list";
    const items = [
      ["Move", "Use Left / Right arrows or A / D (or touch buttons on mobile)."],
      ["Select Paint", "Press 1 for Red Circle, 2 for Blue Square, or 3 for Yellow Triangle."],
      ["Shoot", "Press Space to fire upward. Matching hits clear the target for +100 points."],
      ["Obstacles & Lives", "Wrong-color shots vanish and blockers absorb shots. You start with 3 lives; pause anytime with Esc."]
    ];
    for (const pair of items) {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = pair[0] + ": ";
      li.appendChild(strong);
      li.appendChild(document.createTextNode(pair[1]));
      list.appendChild(li);
    }

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(createPaintLegend());
    card.appendChild(list);

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "btn btn-primary";
    playBtn.textContent = "Start Playing";
    playBtn.addEventListener("click", function () {
      const targetIndex = Math.max(0, (game.unlockedLevel || 1) - 1);
      startLevel(targetIndex);
    });
    actions.appendChild(playBtn);

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "btn";
    backBtn.textContent = "Back to Menu";
    backBtn.addEventListener("click", showMenu);
    actions.appendChild(backBtn);

    card.appendChild(actions);
  }

  function renderOverlay() {
    const overlay = document.getElementById("overlay-layer");
    if (!overlay) {
      return;
    }

    if (game.status === "playing") {
      overlay.hidden = true;
      overlay.innerHTML = "";
      return;
    }

    overlay.hidden = false;
    const card = document.createElement("div");
    card.className = "overlay-card";

    const title = document.createElement("h2");
    const desc = document.createElement("p");
    const actions = document.createElement("div");
    actions.className = "overlay-actions";

    if (game.status === "menu") {
      const eyebrow = document.createElement("p");
      eyebrow.className = "menu-eyebrow";
      eyebrow.textContent = "8-Level Arcade Campaign";
      card.appendChild(eyebrow);

      title.textContent = "Color Cannon";
      desc.textContent =
        "Aim upward, match colors and shapes, and protect the danger line.";

      card.appendChild(title);
      card.appendChild(desc);
      card.appendChild(createPaintLegend());

      actions.className = "menu-actions";

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "btn btn-primary";
      playBtn.textContent = game.unlockedLevel > 1 ? "Continue (Level " + game.unlockedLevel + ")" : "Play";
      playBtn.addEventListener("click", function () {
        const targetIndex = Math.max(0, (game.unlockedLevel || 1) - 1);
        startLevel(targetIndex);
      });
      actions.appendChild(playBtn);

      const levelSelectBtn = document.createElement("button");
      levelSelectBtn.type = "button";
      levelSelectBtn.className = "btn";
      levelSelectBtn.textContent = "Level Select";
      levelSelectBtn.addEventListener("click", showLevelSelect);
      actions.appendChild(levelSelectBtn);

      const howBtn = document.createElement("button");
      howBtn.type = "button";
      howBtn.className = "btn";
      howBtn.textContent = "How to Play";
      howBtn.addEventListener("click", showHowToPlay);
      actions.appendChild(howBtn);

      card.appendChild(actions);
      overlay.innerHTML = "";
      overlay.appendChild(card);
      focusOverlayPrimary();
      return;
    }

    if (game.status === "paused") {
      title.textContent = "Game Paused";
      desc.textContent =
        (game.currentLevel ? "Level " + game.currentLevel.id + ": " + game.currentLevel.name : "Paused") +
        " • Cleared " +
        game.cleared +
        " / " +
        game.goal;

      actions.className = "menu-actions";

      const resumeBtn = document.createElement("button");
      resumeBtn.type = "button";
      resumeBtn.className = "btn btn-primary";
      resumeBtn.textContent = "Resume";
      resumeBtn.addEventListener("click", resumeGame);
      actions.appendChild(resumeBtn);

      const restartBtn = document.createElement("button");
      restartBtn.type = "button";
      restartBtn.className = "btn";
      restartBtn.textContent = "Restart Level";
      restartBtn.addEventListener("click", restartLevel);
      actions.appendChild(restartBtn);

      const levelsBtn = document.createElement("button");
      levelsBtn.type = "button";
      levelsBtn.className = "btn";
      levelsBtn.textContent = "Level Select";
      levelsBtn.addEventListener("click", showLevelSelect);
      actions.appendChild(levelsBtn);

      const menuBtn = document.createElement("button");
      menuBtn.type = "button";
      menuBtn.className = "btn";
      menuBtn.textContent = "Main Menu";
      menuBtn.addEventListener("click", showMenu);
      actions.appendChild(menuBtn);

      card.appendChild(title);
      card.appendChild(desc);
      card.appendChild(actions);

      overlay.innerHTML = "";
      overlay.appendChild(card);
      focusOverlayPrimary();
      return;
    }

    if (game.status === "won") {
      const levels = getLevels();
      const hasNext = game.currentLevelIndex < levels.length - 1;
      title.textContent = "Level " + (game.currentLevel ? game.currentLevel.id : game.currentLevelIndex + 1) + " Cleared!";
      desc.textContent =
        "Score: " + game.score + " • Targets cleared: " + game.cleared + " / " + game.goal;

      if (hasNext) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "btn btn-primary";
        nextBtn.textContent = "Next Level";
        nextBtn.addEventListener("click", function () {
          startLevel(game.currentLevelIndex + 1);
        });
        actions.appendChild(nextBtn);
      }

      const replayBtn = document.createElement("button");
      replayBtn.type = "button";
      replayBtn.className = hasNext ? "btn" : "btn btn-primary";
      replayBtn.textContent = "Replay";
      replayBtn.addEventListener("click", restartLevel);
      actions.appendChild(replayBtn);

      const menuBtn = document.createElement("button");
      menuBtn.type = "button";
      menuBtn.className = "btn";
      menuBtn.textContent = "Main Menu";
      menuBtn.addEventListener("click", showMenu);
      actions.appendChild(menuBtn);
    } else if (game.status === "campaign_complete") {
      title.textContent = "Campaign Complete!";
      desc.textContent =
        "You cleared all 8 levels of Color Cannon! Final Splash score: " + game.score;

      const restartAllBtn = document.createElement("button");
      restartAllBtn.type = "button";
      restartAllBtn.className = "btn btn-primary";
      restartAllBtn.textContent = "Play From Level 1";
      restartAllBtn.addEventListener("click", function () {
        startLevel(0);
      });
      actions.appendChild(restartAllBtn);

      const menuBtn = document.createElement("button");
      menuBtn.type = "button";
      menuBtn.className = "btn";
      menuBtn.textContent = "Main Menu";
      menuBtn.addEventListener("click", showMenu);
      actions.appendChild(menuBtn);
    } else if (game.status === "lost") {
      title.textContent = "Try Again";
      desc.textContent =
        (game.endReason || "Out of lives!") + " Score: " + game.score;

      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "btn btn-primary";
      retryBtn.textContent = "Retry";
      retryBtn.addEventListener("click", restartLevel);
      actions.appendChild(retryBtn);

      const menuBtn = document.createElement("button");
      menuBtn.type = "button";
      menuBtn.className = "btn";
      menuBtn.textContent = "Main Menu";
      menuBtn.addEventListener("click", showMenu);
      actions.appendChild(menuBtn);
    } else if (game.status === "level_select") {
      renderLevelSelectCard(card, title, desc, actions);
      overlay.innerHTML = "";
      overlay.appendChild(card);
      focusOverlayPrimary();
      return;
    } else if (game.status === "how_to_play") {
      renderHowToPlayCard(card, title, desc, actions);
      overlay.innerHTML = "";
      overlay.appendChild(card);
      focusOverlayPrimary();
      return;
    }

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(actions);

    overlay.innerHTML = "";
    overlay.appendChild(card);
    focusOverlayPrimary();
  }

  function winLevel() {
    if (game.status !== "playing") {
      return;
    }
    const levels = getLevels();
    const levelId = game.currentLevel ? game.currentLevel.id : game.currentLevelIndex + 1;
    game.clearedLevels[levelId] = true;
    if (!game.bestScores[levelId] || game.score > game.bestScores[levelId]) {
      game.bestScores[levelId] = game.score;
    }
    if (levelId >= game.unlockedLevel && levelId < levels.length) {
      game.unlockedLevel = levelId + 1;
    }
    saveProgress();
    const isFinalLevel = levels.length > 0 && game.currentLevelIndex >= levels.length - 1;
    game.status = isFinalLevel ? "campaign_complete" : "won";
    game.endReason = "";
    playSound("win");
    clearInputs();
    updateHud();
    renderOverlay();
  }

  function loseLevel(reason) {
    if (game.status !== "playing") {
      return;
    }
    game.status = "lost";
    game.endReason = reason || "Out of lives!";
    playSound("lose");
    clearInputs();
    updateHud();
    renderOverlay();
  }

  function startLevel(levelIndex) {
    const levels = getLevels();
    const safeIndex = levels.length
      ? Math.max(0, Math.min(levels.length - 1, levelIndex || 0))
      : 0;
    const level = levels[safeIndex] || {
      id: 1,
      name: "Training Bay",
      goal: 8,
      timeLimit: null,
      spawns: []
    };

    game.currentLevelIndex = safeIndex;
    game.currentLevel = level;
    game.status = "playing";
    game.endReason = "";
    game.score = 0;
    game.lives = STARTING_LIVES;
    game.cleared = 0;
    game.goal = level.goal;
    game.timeRemaining =
      typeof level.timeLimit === "number" && level.timeLimit > 0
        ? level.timeLimit
        : null;
    game.fireCooldown = 0;
    game.projectiles = [];
    game.targets = [];
    game.blockers = Array.isArray(level.blockers)
      ? level.blockers.map(function (b) {
          return {
            x: b.x,
            y: b.y,
            width: b.width,
            height: b.height || 16,
            minX: b.minX,
            maxX: b.maxX,
            speed: b.speed
          };
        })
      : [];
    game.particles = [];
    game.cues = [];
    game.waveBanner = null;
    game.dangerFlash = 0;
    game.shakeTimer = 0;
    game.spawnQueue = Array.isArray(level.spawns) ? level.spawns.slice() : [];
    game.spawnCursor = 0;
    game.spawnTimer = game.spawnQueue.length > 0 ? game.spawnQueue[0].delay : 0.6;
    game.cannon.x = PLAYFIELD.width / 2;
    clearInputs();
    selectPaint("red");
    updateHud();
    renderOverlay();
    focusPlayfield();
  }

  function restartLevel() {
    startLevel(game.currentLevelIndex);
  }

  function fireProjectile() {
    if (game.status !== "playing" || game.fireCooldown > 0) {
      return false;
    }
    game.projectiles.push({
      x: game.cannon.x,
      y: game.cannon.y - 40,
      radius: 10,
      speed: PROJECTILE_SPEED,
      color: game.selectedPaint
    });
    game.fireCooldown = FIRE_COOLDOWN_SECONDS;
    playSound("shoot");
    return true;
  }

  function updateProjectiles(dt) {
    if (game.fireCooldown > 0) {
      game.fireCooldown = Math.max(0, game.fireCooldown - dt);
    }
    if (game.input.fire && game.fireCooldown <= 0) {
      fireProjectile();
    }

    for (let i = game.projectiles.length - 1; i >= 0; i -= 1) {
      const proj = game.projectiles[i];
      proj.y -= proj.speed * dt;
      if (proj.y < -proj.radius * 2) {
        game.projectiles.splice(i, 1);
      }
    }
  }

  function drawProjectiles(ctx) {
    for (const proj of game.projectiles) {
      const paint = PAINTS[proj.color] || PAINTS.red;
      ctx.save();
      ctx.fillStyle = paint.glow;
      ctx.beginPath();
      ctx.ellipse(proj.x, proj.y + 12, proj.radius * 0.65, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawPaintShape(ctx, proj.color, proj.x, proj.y, proj.radius, { lineWidth: 2 });
    }
  }

  function handleKeyDown(event) {
    if (event.code === "Escape") {
      if (game.status === "playing" || game.status === "paused") {
        togglePause();
        event.preventDefault();
      } else if (game.status === "level_select" || game.status === "how_to_play") {
        showMenu();
        event.preventDefault();
      }
      return;
    }

    if (game.status !== "playing") {
      return;
    }
    if (event.code === "ArrowLeft" || event.code === "KeyA") {
      game.input.left = true;
      event.preventDefault();
    } else if (event.code === "ArrowRight" || event.code === "KeyD") {
      game.input.right = true;
      event.preventDefault();
    } else if (event.code === "Space") {
      game.input.fire = true;
      fireProjectile();
      event.preventDefault();
    } else if (event.key === "1" || event.code === "Digit1" || event.code === "Numpad1") {
      selectPaint("red");
    } else if (event.key === "2" || event.code === "Digit2" || event.code === "Numpad2") {
      selectPaint("blue");
    } else if (event.key === "3" || event.code === "Digit3" || event.code === "Numpad3") {
      selectPaint("yellow");
    }
  }

  function handleKeyUp(event) {
    if (event.code === "ArrowLeft" || event.code === "KeyA") {
      game.input.left = false;
    } else if (event.code === "ArrowRight" || event.code === "KeyD") {
      game.input.right = false;
    } else if (event.code === "Space") {
      game.input.fire = false;
    }
  }

  function spawnTarget(laneIndex, colorKey, speed, yOffset) {
    const safeLane = Math.max(0, Math.min(PLAYFIELD.lanes.length - 1, laneIndex));
    const paintKey = PAINTS[colorKey] ? colorKey : "red";
    game.targets.push({
      x: PLAYFIELD.lanes[safeLane],
      y: -TARGET_RADIUS - (yOffset || 0),
      lane: safeLane,
      radius: TARGET_RADIUS,
      speed: speed || 65,
      color: paintKey
    });
  }

  function showWaveBanner(text) {
    if (!text) {
      return;
    }
    game.waveBanner = {
      text: text,
      life: 1.9,
      maxLife: 1.9
    };
    playSound("wave");
  }

  function updateWaveBanner(dt) {
    if (!game.waveBanner) {
      return;
    }
    game.waveBanner.life -= dt;
    if (game.waveBanner.life <= 0) {
      game.waveBanner = null;
    }
  }

  function drawLevelHint(ctx) {
    if (game.status !== "playing" || !game.currentLevel || !game.currentLevel.hint) {
      return;
    }
    ctx.save();
    const boxW = 600;
    const boxH = 28;
    const bx = PLAYFIELD.width / 2 - boxW / 2;
    const by = 14;

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(game.currentLevel.hint, PLAYFIELD.width / 2, by + boxH / 2 + 0.5);
    ctx.restore();
  }

  function drawWaveBanner(ctx) {
    if (!game.waveBanner) {
      return;
    }
    const { text, life, maxLife } = game.waveBanner;
    const progress = 1 - life / maxLife;
    let alpha = 1;
    if (progress < 0.15) {
      alpha = progress / 0.15;
    } else if (progress > 0.75) {
      alpha = (1 - progress) / 0.25;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const bannerW = 240;
    const bannerH = 34;
    const bx = PLAYFIELD.width / 2 - bannerW / 2;
    const by = 48;

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bannerW, bannerH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e0f2fe";
    ctx.font = "700 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, PLAYFIELD.width / 2, by + bannerH / 2 + 0.5);
    ctx.restore();
  }

  function updateTargetSpawning(dt) {
    if (game.spawnCursor >= game.spawnQueue.length) {
      return;
    }
    game.spawnTimer -= dt;
    while (game.spawnCursor < game.spawnQueue.length && game.spawnTimer <= 0) {
      const nextSpawn = game.spawnQueue[game.spawnCursor];
      if (nextSpawn.waveCue) {
        showWaveBanner(nextSpawn.waveCue);
      }
      if (!nextSpawn.cueOnly) {
        spawnTarget(nextSpawn.lane, nextSpawn.color, nextSpawn.speed, 0);
      }
      game.spawnCursor += 1;
      if (game.spawnCursor < game.spawnQueue.length) {
        game.spawnTimer += game.spawnQueue[game.spawnCursor].delay;
      }
    }
  }

  function updateTargets(dt) {
    updateTargetSpawning(dt);
    for (let i = game.targets.length - 1; i >= 0; i -= 1) {
      const target = game.targets[i];
      if (target.wobble > 0) {
        target.wobble = Math.max(0, target.wobble - dt);
      }
      target.y += target.speed * dt;
      if (target.y + target.radius * 0.5 >= PLAYFIELD.dangerLineY) {
        game.targets.splice(i, 1);
        game.lives = Math.max(0, game.lives - 1);
        game.dangerFlash = 0.45;
        game.shakeTimer = prefersReducedMotion() ? 0 : 0.22;
        playSound("life_lost");
        spawnParticles(target.x, PLAYFIELD.dangerLineY, "#ef4444", 10);
        addCue(target.x, PLAYFIELD.dangerLineY - 12, "-1 Life", "#f87171");
        updateHud();
        if (game.lives <= 0) {
          loseLevel("A target crossed the danger line!");
          return;
        }
      }
    }
  }

  function drawTargets(ctx) {
    for (const target of game.targets) {
      const paint = PAINTS[target.color] || PAINTS.red;
      const wobbleOffset =
        target.wobble > 0 ? Math.sin(target.wobble * 55) * 4 : 0;
      const tx = target.x + wobbleOffset;

      ctx.save();
      ctx.fillStyle = "#16223b";
      ctx.strokeStyle = target.wobble > 0 ? "#fca5a5" : paint.fill;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, target.y, target.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawPaintShape(ctx, target.color, tx, target.y, target.radius * 0.56, {
        lineWidth: 1.8
      });
    }
  }

  function spawnParticles(x, y, color, count) {
    if (prefersReducedMotion()) {
      return;
    }
    const total = count || 8;
    for (let i = 0; i < total; i += 1) {
      const angle = (Math.PI * 2 * i) / total + (i % 2 ? 0.2 : -0.2);
      const speed = 55 + (i % 4) * 32;
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3 + (i % 3),
        color: color || "#f8fafc",
        life: 0.38,
        maxLife: 0.38
      });
    }
  }

  function updateFeedback(dt) {
    if (game.dangerFlash > 0) {
      game.dangerFlash = Math.max(0, game.dangerFlash - dt);
    }
    if (game.shakeTimer > 0) {
      game.shakeTimer = Math.max(0, game.shakeTimer - dt);
    }
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        game.particles.splice(i, 1);
      }
    }
  }

  function drawParticles(ctx) {
    ctx.save();
    for (const p of game.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function addCue(x, y, text, color) {
    game.cues.push({
      x,
      y,
      text,
      color: color || "#f8fafc",
      life: 0.75,
      maxLife: 0.75
    });
  }

  function updateCues(dt) {
    const floatSpeed = prefersReducedMotion() ? 0 : 28;
    for (let i = game.cues.length - 1; i >= 0; i -= 1) {
      const cue = game.cues[i];
      cue.life -= dt;
      cue.y -= floatSpeed * dt;
      if (cue.life <= 0) {
        game.cues.splice(i, 1);
      }
    }
  }

  function drawCues(ctx) {
    ctx.save();
    ctx.font = "700 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    for (const cue of game.cues) {
      const alpha = Math.max(0, Math.min(1, cue.life / cue.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#091022";
      ctx.fillText(cue.text, cue.x + 1, cue.y + 1);
      ctx.fillStyle = cue.color;
      ctx.fillText(cue.text, cue.x, cue.y);
    }
    ctx.restore();
  }

  function updateBlockers(dt) {
    for (const blocker of game.blockers) {
      if (blocker.flash > 0) {
        blocker.flash = Math.max(0, blocker.flash - dt);
      }
      blocker.x += blocker.speed * dt;
      if (blocker.x <= blocker.minX) {
        blocker.x = blocker.minX;
        blocker.speed = Math.abs(blocker.speed);
      } else if (blocker.x >= blocker.maxX) {
        blocker.x = blocker.maxX;
        blocker.speed = -Math.abs(blocker.speed);
      }
    }
  }

  function drawBlockers(ctx) {
    for (const blocker of game.blockers) {
      const left = blocker.x - blocker.width / 2;
      const top = blocker.y - blocker.height / 2;
      const isFlashing = blocker.flash > 0;

      ctx.save();
      ctx.fillStyle = isFlashing ? "#64748b" : "#475569";
      ctx.strokeStyle = isFlashing ? "#f8fafc" : "#cbd5e1";
      ctx.lineWidth = isFlashing ? 2.5 : 2;
      ctx.beginPath();
      ctx.roundRect(left, top, blocker.width, blocker.height, 6);
      ctx.fill();
      ctx.stroke();

      // Subtle inner stripe so blocker stands out from targets
      ctx.fillStyle = isFlashing ? "#e2e8f0" : "#94a3b8";
      ctx.fillRect(left + 10, top + 3, Math.max(8, blocker.width - 20), 3);
      ctx.restore();
    }
  }

  function resolveProjectileBlockerCollisions() {
    if (game.blockers.length === 0) {
      return;
    }
    for (let pi = game.projectiles.length - 1; pi >= 0; pi -= 1) {
      const proj = game.projectiles[pi];
      let blocked = false;

      for (const blocker of game.blockers) {
        const halfW = blocker.width / 2;
        const halfH = blocker.height / 2;
        const closestX = Math.max(blocker.x - halfW, Math.min(proj.x, blocker.x + halfW));
        const closestY = Math.max(blocker.y - halfH, Math.min(proj.y, blocker.y + halfH));
        const dx = proj.x - closestX;
        const dy = proj.y - closestY;

        if (dx * dx + dy * dy <= proj.radius * proj.radius) {
          game.projectiles.splice(pi, 1);
          blocker.flash = 0.16;
          playSound("block");
          spawnParticles(proj.x, blocker.y + halfH, "#cbd5e1", 7);
          addCue(proj.x, blocker.y + halfH + 14, "Blocked!", "#cbd5e1");
          blocked = true;
          break;
        }
      }

      if (blocked) {
        continue;
      }
    }
  }

  function resolveProjectileTargetCollisions() {
    for (let pi = game.projectiles.length - 1; pi >= 0; pi -= 1) {
      const proj = game.projectiles[pi];
      let hitHandled = false;

      for (let ti = game.targets.length - 1; ti >= 0; ti -= 1) {
        const target = game.targets[ti];
        if (target.y + target.radius < 0) {
          continue;
        }
        const dx = proj.x - target.x;
        const dy = proj.y - target.y;
        const hitDist = proj.radius + target.radius;
        if (dx * dx + dy * dy <= hitDist * hitDist) {
          game.projectiles.splice(pi, 1);
          hitHandled = true;

          if (proj.color === target.color) {
            game.targets.splice(ti, 1);
            game.score += POINTS_PER_HIT;
            game.cleared += 1;
            const paint = PAINTS[target.color] || PAINTS.red;
            playSound("match");
            spawnParticles(target.x, target.y, paint.fill, 12);
            addCue(target.x, target.y - 6, "+100", paint.fill);
            updateHud();
            if (game.cleared >= game.goal) {
              winLevel();
              return;
            }
          } else {
            target.wobble = 0.25;
            playSound("wrong");
            spawnParticles(proj.x, proj.y, "#fca5a5", 6);
            addCue(proj.x, proj.y - 8, "Wrong color!", "#fca5a5");
          }
          break;
        }
      }

      if (hitHandled) {
        continue;
      }
    }
  }

  function updateTimer(dt) {
    if (game.timeRemaining === null) {
      return;
    }
    const prevSec = Math.ceil(game.timeRemaining);
    game.timeRemaining = Math.max(0, game.timeRemaining - dt);
    const nextSec = Math.ceil(game.timeRemaining);
    if (nextSec !== prevSec) {
      updateHud();
    }
    if (game.timeRemaining <= 0) {
      loseLevel("Time ran out!");
    }
  }

  function update(dt) {
    if (game.status !== "playing") {
      return;
    }
    game.elapsed += dt;
    updateTimer(dt);
    if (game.status !== "playing") {
      return;
    }
    updateCannon(dt);
    updateBlockers(dt);
    updateProjectiles(dt);
    updateTargets(dt);
    resolveProjectileBlockerCollisions();
    resolveProjectileTargetCollisions();
    updateWaveBanner(dt);
    updateFeedback(dt);
    updateCues(dt);
  }

  function render() {
    if (!game.ctx) {
      return;
    }
    const ctx = game.ctx;
    ctx.save();
    if (game.shakeTimer > 0) {
      const mag = 4 * (game.shakeTimer / 0.22);
      ctx.translate(Math.sin(game.elapsed * 75) * mag, Math.cos(game.elapsed * 60) * mag * 0.5);
    }
    drawPlayfield(ctx);
    drawLevelHint(ctx);
    drawTargets(ctx);
    drawBlockers(ctx);
    drawProjectiles(ctx);
    drawCannon(ctx);
    drawParticles(ctx);
    drawWaveBanner(ctx);
    drawCues(ctx);
    ctx.restore();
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

  function bindHoldButton(element, onStart, onEnd) {
    if (!element) {
      return;
    }
    const start = function (event) {
      event.preventDefault();
      element.classList.add("is-pressed");
      onStart();
    };
    const stop = function (event) {
      if (event) {
        event.preventDefault();
      }
      element.classList.remove("is-pressed");
      onEnd();
    };

    element.addEventListener("pointerdown", start);
    element.addEventListener("pointerup", stop);
    element.addEventListener("pointercancel", stop);
    element.addEventListener("pointerleave", stop);
  }

  function setupTouchControls() {
    global.addEventListener(
      "pointerdown",
      function (event) {
        if (event.pointerType === "touch") {
          document.body.classList.add("touch-enabled");
        }
      },
      { passive: true }
    );

    const leftBtn = document.getElementById("touch-left");
    const rightBtn = document.getElementById("touch-right");
    const fireBtn = document.getElementById("touch-fire");
    const pauseBtn = document.getElementById("touch-pause");

    bindHoldButton(
      leftBtn,
      function () {
        if (game.status === "playing") {
          game.input.left = true;
        }
      },
      function () {
        game.input.left = false;
      }
    );

    bindHoldButton(
      rightBtn,
      function () {
        if (game.status === "playing") {
          game.input.right = true;
        }
      },
      function () {
        game.input.right = false;
      }
    );

    bindHoldButton(
      fireBtn,
      function () {
        if (game.status === "playing") {
          game.input.fire = true;
          fireProjectile();
        }
      },
      function () {
        game.input.fire = false;
      }
    );

    if (pauseBtn) {
      pauseBtn.addEventListener("click", togglePause);
    }

    const paintBtns = document.querySelectorAll(".touch-paint");
    paintBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectPaint(btn.dataset.paint);
      });
    });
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
    global.addEventListener("blur", clearInputs);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        clearInputs();
      }
    });

    const btnPause = document.getElementById("btn-pause");
    if (btnPause) {
      btnPause.addEventListener("click", togglePause);
    }

    const btnMute = document.getElementById("btn-mute");
    if (btnMute) {
      btnMute.addEventListener("click", toggleMute);
    }

    setupTouchControls();
    loadProgress();
    showMenu();
    render();
    game.rafId = global.requestAnimationFrame(frame);
  }

  document.addEventListener("DOMContentLoaded", init);

  global.ColorCannon = {
    PLAYFIELD,
    PAINTS,
    PAINT_ORDER,
    STORAGE_KEY,
    game,
    selectPaint,
    fireProjectile,
    spawnTarget,
    showWaveBanner,
    updateBlockers,
    resolveProjectileBlockerCollisions,
    resolveProjectileTargetCollisions,
    startLevel,
    restartLevel,
    pauseGame,
    resumeGame,
    togglePause,
    toggleMute,
    playSound,
    prefersReducedMotion,
    clearInputs,
    showMenu,
    showLevelSelect,
    showHowToPlay,
    getLevelStatus,
    loadProgress,
    saveProgress,
    updateTimer,
    updateTargets,
    updateProjectiles,
    updateCannon,
    update,
    updateHud,
    winLevel,
    loseLevel,
    drawPaintShape
  };
})(window);
