/**
 * Level data for Glacier Bellows.
 * Prepared for two playable levels using a single-screen tile grid.
 *
 * Tile legend:
 *   0 = EMPTY     (snowy platform floor)
 *   1 = WALL      (snowy glacier barrier / raised platform)
 *   2 = GOAL      (thermal beacon target)
 *   3 = ICE_BLOCK (pushable ice crate)
 *   4 = BELLOWS   (bellows vent tile)
 *   5 = CREVASSE  (deep icy crevasse)
 *   6 = BRIDGE    (walkable icy bridge over a crevasse)
 *   7 = LEDGE     (exposed rocky cliff ledge)
 *   8 = FORGE     (warm glowing forge location / landmark)
 */
(function (global) {
  const LEVELS = [
    {
      id: 1,
      name: "Drift Gate Forge",
      subtitle: "Cross the icy bridge and push the ice block to the thermal beacon.",
      grid: [
        [1, 1, 1, 7, 7, 1, 1, 1],
        [1, 8, 0, 0, 5, 0, 0, 1],
        [1, 0, 0, 3, 6, 2, 0, 1],
        [1, 0, 0, 0, 5, 0, 0, 1],
        [1, 7, 4, 0, 6, 0, 8, 1],
        [1, 1, 1, 1, 1, 1, 1, 1],
      ],
      playerStart: { col: 1, row: 2 },
    },
    {
      id: 2,
      name: "Twin Cryo Vents",
      subtitle: "Use the bellows and icy bridges to align both blocks with the beacons.",
      grid: [
        [1, 1, 7, 1, 1, 1, 7, 1, 1],
        [1, 8, 0, 5, 1, 0, 0, 2, 1],
        [1, 0, 3, 6, 0, 0, 7, 0, 1],
        [1, 0, 0, 4, 1, 5, 0, 0, 1],
        [1, 0, 0, 0, 3, 6, 0, 2, 1],
        [1, 7, 0, 5, 0, 0, 8, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1],
      ],
      playerStart: { col: 1, row: 4 },
    },
  ];

  global.GlacierLevels = LEVELS;
})(window);
