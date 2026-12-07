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
    },
    {
      id: 2,
      name: "Moving Walls",
      goal: 10,
      timeLimit: 65,
      hint: "",
      description: "Time shots through gaps around one sliding blocker.",
      blockers: [
        { x: 240, y: 295, width: 170, height: 18, minX: 165, maxX: 635, speed: 135 }
      ],
      spawns: makeSequence(
        [
          { delay: 0.7, lane: 1, color: "red" },
          { delay: 2.0, lane: 3, color: "blue" },
          { delay: 2.0, lane: 2, color: "yellow" },
          { delay: 2.0, lane: 0, color: "red" },
          { delay: 2.0, lane: 4, color: "blue" },
          { delay: 2.0, lane: 1, color: "yellow" },
          { delay: 1.9, lane: 3, color: "red" },
          { delay: 1.9, lane: 2, color: "blue" },
          { delay: 1.9, lane: 0, color: "yellow" },
          { delay: 1.9, lane: 4, color: "red" },
          { delay: 1.9, lane: 2, color: "blue" },
          { delay: 1.9, lane: 1, color: "yellow" },
          { delay: 1.9, lane: 3, color: "red" },
          { delay: 1.9, lane: 0, color: "blue" },
          { delay: 1.9, lane: 4, color: "yellow" }
        ],
        52
      )
    },
    {
      id: 3,
      name: "Color Shuffle",
      goal: 12,
      timeLimit: 65,
      hint: "",
      description: "Switch colors often as targets arrive from alternating lanes.",
      blockers: [],
      spawns: makeSequence(
        [
          { delay: 0.6, lane: 0, color: "red" },
          { delay: 1.85, lane: 4, color: "blue" },
          { delay: 1.85, lane: 1, color: "yellow" },
          { delay: 1.85, lane: 3, color: "red" },
          { delay: 1.85, lane: 2, color: "yellow" },
          { delay: 1.8, lane: 0, color: "blue" },
          { delay: 1.8, lane: 4, color: "red" },
          { delay: 1.8, lane: 1, color: "blue" },
          { delay: 1.8, lane: 3, color: "yellow" },
          { delay: 1.8, lane: 2, color: "red" },
          { delay: 1.75, lane: 4, color: "yellow" },
          { delay: 1.75, lane: 0, color: "blue" },
          { delay: 1.75, lane: 3, color: "red" },
          { delay: 1.75, lane: 1, color: "yellow" },
          { delay: 1.75, lane: 2, color: "blue" },
          { delay: 1.75, lane: 0, color: "red" },
          { delay: 1.75, lane: 4, color: "yellow" }
        ],
        56
      )
    },
    {
      id: 4,
      name: "Double Lane",
      goal: 14,
      timeLimit: 70,
      hint: "",
      description: "Handle staggered pairs arriving in two lanes.",
      blockers: [],
      spawns: makeSequence(
        [
          { delay: 0.6, lane: 1, color: "red" },
          { delay: 1.0, lane: 3, color: "red" },

          { delay: 2.5, lane: 0, color: "blue" },
          { delay: 1.0, lane: 2, color: "yellow" },

          { delay: 2.5, lane: 2, color: "yellow" },
          { delay: 1.0, lane: 4, color: "blue" },

          { delay: 2.5, lane: 1, color: "red" },
          { delay: 1.0, lane: 4, color: "yellow" },

          { delay: 2.5, lane: 0, color: "blue" },
          { delay: 1.0, lane: 3, color: "red" },

          { delay: 2.5, lane: 1, color: "yellow" },
          { delay: 1.0, lane: 3, color: "blue" },

          { delay: 2.4, lane: 2, color: "red" },
          { delay: 1.0, lane: 4, color: "yellow" },

          { delay: 2.4, lane: 0, color: "yellow" },
          { delay: 1.0, lane: 2, color: "blue" },

          { delay: 2.4, lane: 1, color: "red" },
          { delay: 1.0, lane: 4, color: "red" }
        ],
        56
      )
    }
  ];

  global.ColorCannonLevels = {
    LEVELS
  };
})(window);
