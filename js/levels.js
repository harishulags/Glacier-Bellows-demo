/**
 * Level data for Glacier Bellows.
 * Prepared for two playable levels using a tile grid.
 *
 * Tile legend:
 *   0 = EMPTY (space station floor)
 *   1 = WALL  (glacier/hull barrier)
 *   2 = GOAL  (thermal beacon target)
 *   3 = ICE_BLOCK (pushable ice crate)
 *   4 = BELLOWS (bellows vent tile)
 */
(function (global) {
  const LEVELS = [
    {
      id: 1,
      name: "Drift Gate",
      subtitle: "Push the ice block onto the thermal beacon.",
      grid: [
        [1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 3, 0, 2, 0, 1],
        [1, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 4, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1],
      ],
      playerStart: { col: 1, row: 2 },
    },
    {
      id: 2,
      name: "Twin Cryo Vents",
      subtitle: "Align both ice blocks with the orbital beacons.",
      grid: [
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 2, 1],
        [1, 0, 3, 0, 0, 0, 1, 0, 1],
        [1, 0, 0, 4, 1, 0, 0, 0, 1],
        [1, 0, 0, 0, 3, 0, 0, 2, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
      ],
      playerStart: { col: 1, row: 4 },
    },
  ];

  global.GlacierLevels = LEVELS;
})(window);
