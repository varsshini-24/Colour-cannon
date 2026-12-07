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
        waveCue: item.waveCue || "",
        cueOnly: Boolean(item.cueOnly)
      };
    });
  }

  function makeWaves(waves, defaultSpeed) {
    const spawns = [];
    waves.forEach(function (wave, index) {
      spawns.push({
        delay: index === 0 ? 0.35 : wave.breather || 3.0,
        cueOnly: true,
        waveCue: wave.cue || "Wave incoming"
      });
      wave.targets.forEach(function (item, tIndex) {
        spawns.push({
          delay: tIndex === 0 ? 1.0 : item.delay,
          lane: item.lane,
          color: item.color,
          speed: item.speed || wave.speed || defaultSpeed,
          waveCue: "",
          cueOnly: false
        });
      });
    });
    return spawns;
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
    },
    {
      id: 5,
      name: "Wave Break",
      goal: 15,
      timeLimit: 75,
      hint: "",
      description: "Clear short bursts of targets with a breather between waves.",
      blockers: [],
      spawns: makeWaves(
        [
          {
            cue: "Wave incoming",
            targets: [
              { lane: 1, color: "red" },
              { delay: 1.3, lane: 2, color: "red" },
              { delay: 1.3, lane: 3, color: "blue" },
              { delay: 1.3, lane: 0, color: "blue" },
              { delay: 1.3, lane: 4, color: "yellow" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.8,
            targets: [
              { lane: 4, color: "yellow" },
              { delay: 1.25, lane: 2, color: "blue" },
              { delay: 1.25, lane: 0, color: "red" },
              { delay: 1.25, lane: 3, color: "yellow" },
              { delay: 1.25, lane: 1, color: "blue" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.8,
            targets: [
              { lane: 0, color: "red" },
              { delay: 1.2, lane: 1, color: "yellow" },
              { delay: 1.2, lane: 2, color: "blue" },
              { delay: 1.2, lane: 3, color: "red" },
              { delay: 1.2, lane: 4, color: "yellow" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.7,
            targets: [
              { lane: 2, color: "blue" },
              { delay: 1.2, lane: 0, color: "yellow" },
              { delay: 1.2, lane: 4, color: "red" },
              { delay: 1.2, lane: 1, color: "blue" },
              { delay: 1.2, lane: 3, color: "red" }
            ]
          }
        ],
        58
      )
    },
    {
      id: 6,
      name: "Gate Timing",
      goal: 16,
      timeLimit: 80,
      hint: "",
      description: "Thread shots through open windows between two sliding blockers.",
      blockers: [
        { x: 190, y: 255, width: 145, height: 16, minX: 155, maxX: 645, speed: 130 },
        { x: 610, y: 335, width: 145, height: 16, minX: 155, maxX: 645, speed: -130 }
      ],
      spawns: makeSequence(
        [
          { delay: 0.6, lane: 2, color: "red" },
          { delay: 1.8, lane: 0, color: "blue" },
          { delay: 1.8, lane: 4, color: "yellow" },
          { delay: 1.8, lane: 1, color: "red" },
          { delay: 1.8, lane: 3, color: "blue" },
          { delay: 1.8, lane: 2, color: "yellow" },
          { delay: 1.75, lane: 4, color: "red" },
          { delay: 1.75, lane: 0, color: "yellow" },
          { delay: 1.75, lane: 3, color: "blue" },
          { delay: 1.75, lane: 1, color: "red" },
          { delay: 1.75, lane: 2, color: "blue" },
          { delay: 1.75, lane: 0, color: "red" },
          { delay: 1.75, lane: 4, color: "yellow" },
          { delay: 1.75, lane: 1, color: "blue" },
          { delay: 1.75, lane: 3, color: "yellow" },
          { delay: 1.75, lane: 2, color: "red" },
          { delay: 1.75, lane: 0, color: "blue" },
          { delay: 1.75, lane: 4, color: "red" },
          { delay: 1.75, lane: 3, color: "yellow" },
          { delay: 1.75, lane: 1, color: "blue" },
          { delay: 1.75, lane: 2, color: "yellow" }
        ],
        58
      )
    },
    {
      id: 7,
      name: "Paint Rush",
      goal: 18,
      timeLimit: 85,
      hint: "",
      description: "Handle a quicker target pace and mixed waves.",
      blockers: [],
      spawns: makeWaves(
        [
          {
            cue: "Wave incoming",
            targets: [
              { lane: 0, color: "red" },
              { delay: 1.25, lane: 2, color: "red" },
              { delay: 1.25, lane: 4, color: "blue" },
              { delay: 1.25, lane: 1, color: "blue" },
              { delay: 1.25, lane: 3, color: "yellow" },
              { delay: 1.25, lane: 2, color: "yellow" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.6,
            targets: [
              { lane: 4, color: "red" },
              { delay: 1.2, lane: 1, color: "yellow" },
              { delay: 1.2, lane: 3, color: "blue" },
              { delay: 1.2, lane: 0, color: "red" },
              { delay: 1.2, lane: 2, color: "blue" },
              { delay: 1.2, lane: 4, color: "yellow" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.5,
            targets: [
              { lane: 1, color: "blue" },
              { delay: 1.15, lane: 3, color: "red" },
              { delay: 1.15, lane: 0, color: "yellow" },
              { delay: 1.15, lane: 4, color: "blue" },
              { delay: 1.15, lane: 2, color: "red" },
              { delay: 1.15, lane: 1, color: "yellow" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.5,
            targets: [
              { lane: 3, color: "yellow" },
              { delay: 1.15, lane: 0, color: "blue" },
              { delay: 1.15, lane: 2, color: "red" },
              { delay: 1.15, lane: 4, color: "yellow" },
              { delay: 1.15, lane: 1, color: "red" },
              { delay: 1.15, lane: 3, color: "blue" }
            ]
          }
        ],
        68
      )
    },
    {
      id: 8,
      name: "Final Splash",
      goal: 20,
      timeLimit: 90,
      hint: "",
      description: "Combine staggered pairs, waves, color switching, and a sliding blocker.",
      blockers: [
        { x: 400, y: 285, width: 150, height: 16, minX: 160, maxX: 640, speed: 125 }
      ],
      spawns: makeWaves(
        [
          {
            cue: "Wave incoming",
            speed: 54,
            targets: [
              { lane: 1, color: "red" },
              { delay: 1.5, lane: 3, color: "blue" },
              { delay: 1.5, lane: 0, color: "yellow" },
              { delay: 1.5, lane: 4, color: "red" },
              { delay: 1.5, lane: 2, color: "blue" },
              { delay: 1.5, lane: 1, color: "yellow" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.6,
            speed: 58,
            targets: [
              { lane: 0, color: "red" },
              { delay: 0.95, lane: 2, color: "blue" },
              { delay: 2.1, lane: 4, color: "yellow" },
              { delay: 0.95, lane: 1, color: "red" },
              { delay: 2.1, lane: 3, color: "blue" },
              { delay: 0.95, lane: 0, color: "yellow" }
            ]
          },
          {
            cue: "Wave incoming",
            breather: 2.6,
            speed: 62,
            targets: [
              { lane: 2, color: "red" },
              { delay: 1.25, lane: 4, color: "blue" },
              { delay: 1.25, lane: 1, color: "yellow" },
              { delay: 1.25, lane: 3, color: "red" },
              { delay: 1.25, lane: 0, color: "blue" },
              { delay: 1.25, lane: 2, color: "yellow" }
            ]
          },
          {
            cue: "Final wave incoming",
            breather: 2.5,
            speed: 72,
            targets: [
              { lane: 0, color: "red" },
              { delay: 0.9, lane: 4, color: "blue" },
              { delay: 1.8, lane: 1, color: "yellow" },
              { delay: 0.9, lane: 3, color: "red" },
              { delay: 1.8, lane: 2, color: "blue" },
              { delay: 0.9, lane: 0, color: "yellow" },
              { delay: 1.7, lane: 4, color: "red" },
              { delay: 0.9, lane: 2, color: "yellow" }
            ]
          }
        ],
        60
      )
    }
  ];

  global.ColorCannonLevels = {
    LEVELS
  };
})(window);
