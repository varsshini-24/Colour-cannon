/**
 * Automated unit and integration tests for Color Cannon.
 */
(function (global) {
  "use strict";

  const results = [];

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || "Assertion failed");
    }
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(
        (message ? message + ": " : "") +
          "expected " +
          JSON.stringify(expected) +
          ", got " +
          JSON.stringify(actual)
      );
    }
  }

  function test(name, fn) {
    try {
      fn();
      results.push({ name, passed: true, error: null });
    } catch (err) {
      results.push({
        name,
        passed: false,
        error: err && err.message ? err.message : String(err)
      });
    }
  }

  function resetStorage() {
    const CC = global.ColorCannon;
    if (global.localStorage) {
      global.localStorage.removeItem(CC.STORAGE_KEY);
    }
    CC.loadProgress();
  }

  function runAllTests() {
    const CC = global.ColorCannon;
    const levels = global.ColorCannonLevels.LEVELS;

    // Stop live RAF loop during deterministic tests
    if (CC.game.rafId) {
      global.cancelAnimationFrame(CC.game.rafId);
      CC.game.rafId = null;
    }

    test("All 8 campaign levels are configured with valid goals and surplus targets", function () {
      assertEqual(levels.length, 8, "Should have 8 levels");
      const expectedNames = [
        "Training Bay",
        "Moving Walls",
        "Color Shuffle",
        "Double Lane",
        "Wave Break",
        "Gate Timing",
        "Paint Rush",
        "Final Splash"
      ];
      levels.forEach(function (level, idx) {
        assertEqual(level.id, idx + 1, "Level id");
        assertEqual(level.name, expectedNames[idx], "Level name");
        const realTargets = level.spawns.filter(function (s) {
          return !s.cueOnly;
        });
        assert(
          realTargets.length >= level.goal + 2,
          level.name + " should have at least goal + 2 targets"
        );
        realTargets.forEach(function (spawn) {
          assert(
            spawn.lane >= 0 && spawn.lane < CC.PLAYFIELD.lanes.length,
            "Valid lane in " + level.name
          );
          assert(
            Boolean(CC.PAINTS[spawn.color]),
            "Valid paint color in " + level.name
          );
        });
      });
    });

    test("Matching projectile and target clears target and awards 100 points", function () {
      resetStorage();
      CC.startLevel(0);
      CC.game.targets = [];
      CC.game.projectiles = [];
      CC.spawnTarget(2, "blue", 40, 0);
      CC.game.targets[0].y = 200;

      CC.selectPaint("blue");
      CC.game.cannon.x = CC.PLAYFIELD.lanes[2];
      CC.fireProjectile();
      CC.game.projectiles[0].y = 205;

      CC.resolveProjectileTargetCollisions();

      assertEqual(CC.game.targets.length, 0, "Matching target removed");
      assertEqual(CC.game.projectiles.length, 0, "Projectile removed");
      assertEqual(CC.game.score, 100, "Score incremented by 100");
      assertEqual(CC.game.cleared, 1, "Cleared count incremented");
    });

    test("Wrong-color projectile disappears while leaving target in play", function () {
      resetStorage();
      CC.startLevel(0);
      CC.game.targets = [];
      CC.game.projectiles = [];
      CC.spawnTarget(1, "yellow", 40, 0);
      CC.game.targets[0].y = 210;

      CC.selectPaint("red");
      CC.game.cannon.x = CC.PLAYFIELD.lanes[1];
      CC.fireProjectile();
      CC.game.projectiles[0].y = 215;

      CC.resolveProjectileTargetCollisions();

      assertEqual(CC.game.targets.length, 1, "Target remains in play");
      assertEqual(CC.game.projectiles.length, 0, "Wrong-color projectile removed");
      assertEqual(CC.game.score, 0, "Score unchanged");
      assertEqual(CC.game.cleared, 0, "Cleared count unchanged");
    });

    test("Moving blocker absorbs projectile and triggers Blocked cue", function () {
      resetStorage();
      CC.startLevel(1); // Level 2 Moving Walls
      CC.game.projectiles = [];
      CC.game.cues = [];
      const blocker = CC.game.blockers[0];
      assert(Boolean(blocker), "Level 2 has a blocker");

      CC.selectPaint("red");
      CC.game.cannon.x = blocker.x;
      CC.fireProjectile();
      CC.game.projectiles[0].y = blocker.y + blocker.height / 2 + 2;

      CC.resolveProjectileBlockerCollisions();

      assertEqual(CC.game.projectiles.length, 0, "Projectile absorbed by blocker");
      assert(
        CC.game.cues.some(function (c) {
          return c.text === "Blocked!";
        }),
        "Blocked feedback cue shown"
      );
    });

    test("Targets crossing danger line deduct lives and trigger loss at zero", function () {
      resetStorage();
      CC.startLevel(0);
      CC.game.targets = [];
      CC.game.spawnQueue = [];
      assertEqual(CC.game.lives, 3, "Starts with 3 lives");

      for (let i = 0; i < 3; i += 1) {
        CC.spawnTarget(0, "red", 50, 0);
        CC.game.targets[0].y = CC.PLAYFIELD.dangerLineY;
        CC.updateTargets(0.016);
      }

      assertEqual(CC.game.lives, 0, "Lives reach 0");
      assertEqual(CC.game.status, "lost", "Status becomes lost");
    });

    test("Countdown timer ticks down and triggers loss when expired", function () {
      resetStorage();
      CC.startLevel(1); // 65s timer
      assertEqual(CC.game.timeRemaining, 65, "Timer starts at 65s");

      CC.updateTimer(20);
      assertEqual(CC.game.timeRemaining, 45, "Timer counts down");
      assertEqual(CC.game.status, "playing", "Still playing before expiry");

      CC.updateTimer(50);
      assertEqual(CC.game.timeRemaining, 0, "Timer clamps at 0");
      assertEqual(CC.game.status, "lost", "Level lost when timer expires");
      assertEqual(CC.game.endReason, "Time ran out!", "Timer expiry reason recorded");
    });

    test("Pausing freezes timer and movement until resumed", function () {
      resetStorage();
      CC.startLevel(1);
      CC.game.input.left = true;
      const startX = CC.game.cannon.x;
      const startTime = CC.game.timeRemaining;

      CC.pauseGame();
      assertEqual(CC.game.status, "paused", "Game paused");
      assertEqual(CC.game.input.left, false, "Inputs cleared on pause");

      CC.update(1.5);
      assertEqual(CC.game.cannon.x, startX, "Cannon does not move while paused");
      assertEqual(CC.game.timeRemaining, startTime, "Timer frozen while paused");

      CC.resumeGame();
      assertEqual(CC.game.status, "playing", "Game resumed");
      CC.update(0.5);
      assert(CC.game.timeRemaining < startTime, "Timer resumes ticking");
    });

    test("Restart resets score, lives, cleared targets, entities, and timer", function () {
      resetStorage();
      CC.startLevel(1);
      CC.game.score = 400;
      CC.game.lives = 1;
      CC.game.cleared = 4;
      CC.game.timeRemaining = 12;
      CC.game.cannon.x = 150;
      CC.spawnTarget(0, "red", 50, 0);
      CC.fireProjectile();

      CC.restartLevel();

      assertEqual(CC.game.status, "playing", "Status reset to playing");
      assertEqual(CC.game.score, 0, "Score reset to 0");
      assertEqual(CC.game.lives, 3, "Lives reset to 3");
      assertEqual(CC.game.cleared, 0, "Cleared reset to 0");
      assertEqual(CC.game.timeRemaining, 65, "Timer reset to level timeLimit");
      assertEqual(CC.game.cannon.x, CC.PLAYFIELD.width / 2, "Cannon centered");
      assertEqual(CC.game.targets.length, 0, "Targets cleared");
      assertEqual(CC.game.projectiles.length, 0, "Projectiles cleared");
    });

    test("Progress persistence saves and restores unlocks, cleared levels, best scores, and mute", function () {
      resetStorage();
      CC.startLevel(0);
      CC.game.score = 800;
      CC.game.cleared = 8;
      CC.winLevel();
      CC.toggleMute();

      // Mutate in-memory state and reload from localStorage
      CC.game.unlockedLevel = 1;
      CC.game.clearedLevels = {};
      CC.game.bestScores = {};
      CC.game.muted = false;

      const loaded = CC.loadProgress();
      assertEqual(loaded.unlockedLevel, 2, "Level 2 unlocked in storage");
      assertEqual(loaded.clearedLevels[1], true, "Level 1 marked cleared");
      assertEqual(loaded.bestScores[1], 800, "Level 1 best score saved");
      assertEqual(loaded.muted, true, "Mute preference saved");

      // Corrupt storage should fall back safely without throwing
      global.localStorage.setItem(CC.STORAGE_KEY, "{not-valid-json");
      const fallback = CC.loadProgress();
      assertEqual(fallback.unlockedLevel, 1, "Corrupt JSON falls back safely");
      resetStorage();
    });

    const passed = results.filter(function (r) {
      return r.passed;
    }).length;
    const failed = results.length - passed;

    global.__TEST_RESULTS__ = {
      total: results.length,
      passed: passed,
      failed: failed,
      results: results
    };

    const summaryEl = document.getElementById("test-summary");
    const listEl = document.getElementById("test-results");
    if (summaryEl) {
      summaryEl.textContent =
        passed + " / " + results.length + " tests passed" + (failed ? " (" + failed + " failed)" : "");
      summaryEl.className = "summary " + (failed === 0 ? "summary--pass" : "summary--fail");
    }
    if (listEl) {
      listEl.innerHTML = "";
      results.forEach(function (r) {
        const li = document.createElement("li");
        li.className = "result " + (r.passed ? "result--pass" : "result--fail");
        li.textContent = (r.passed ? "PASS: " : "FAIL: ") + r.name + (r.error ? " — " + r.error : "");
        listEl.appendChild(li);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    setTimeout(runAllTests, 20);
  });
})(window);
