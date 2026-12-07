/**
 * Level definitions for Color Cannon.
 * All eight campaign levels share the same engine schema.
 */
(function (global) {
  "use strict";

  function makeSequence(items, defaultSpeed) {
    return items.map(function (item) {
      return {
        delay: item.delay,
        lane: item.lane,
        color: item.color,
        speed: item.speed || defaultSpeed,
        waveCue: item.waveCue || ""
      };
    });
  }

  const LEVELS = [
    {
      id: 1,
      name: "Training Bay",
      goal: 8,
      timeLimit: null,
      hint: "Move: Left/Right or A/D | Paint: 1 Red, 2 Blue, 3 Yellow | Shoot: Space",
      description: "Learn movement, color switching, and firing with slow, widely spaced targets.",
      blockers: [],
      spawns: makeSequence(
        [
          { delay: 0.6, lane: 2, color: "red" },
          { delay: 2.2, lane: 0, color: "red" },
          { delay: 2.3, lane: 4, color: "blue" },
          { delay: 2.3, lane: 1, color: "blue" },
          { delay: 2.3, lane: 3, color: "yellow" },
          { delay: 2.2, lane: 2, color: "yellow" },
          { delay: 2.2, lane: 4, color: "red" },
          { delay: 2.2, lane: 0, color: "blue" },
          { delay: 2.1, lane: 3, color: "yellow" },
          { delay: 2.1, lane: 1, color: "red" },
          { delay: 2.1, lane: 2, color: "blue" },
          { delay: 2.1, lane: 4, color: "yellow" }
        ],
        46
      )
    }
  ];

  global.ColorCannonLevels = {
    LEVELS
  };
})(window);
