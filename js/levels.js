/**
 * Level data for Glacier Bellows.
 * Prepared for two playable levels using a single-screen tile grid.
 *
 * Tile legend:
 *   0 = EMPTY     (snowy platform floor)
 *   1 = WALL      (snowy glacier barrier / raised platform)
 *   2 = GOAL      (thermal beacon target)
 *   3 = ICE_BLOCK (pushable ice crate)
 *   4 = BELLOWS   (crevasse-bridge bellows assembly)
 *   5 = CREVASSE  (deep icy crevasse)
 *   6 = BRIDGE    (walkable icy bridge over a crevasse)
 *   7 = LEDGE     (exposed rocky cliff ledge)
 *   8 = FORGE     (warm glowing forge hearth location)
 *
 * Directions: 0 = East (→), 1 = South (↓), 2 = West (←), 3 = North (↑)
 */
(function (global) {
  const LEVELS = [
    {
      id: 1,
      name: "Drift Gate Forge (Tutorial)",
      subtitle: "Hold both linked hearths at 250°C+ for 5s to complete the tutorial room!",
      isTutorial: true,
      targetTemp: 250,
      holdDuration: 5.0,
      timeLimit: 90,
      grid: [
        [1, 1, 1, 7, 7, 1, 1, 1],
        [1, 8, 0, 0, 5, 0, 0, 1],
        [1, 0, 0, 3, 6, 2, 0, 1],
        [1, 0, 0, 0, 5, 0, 0, 1],
        [1, 7, 4, 0, 6, 0, 8, 1],
        [1, 1, 1, 1, 1, 1, 1, 1],
      ],
      playerStart: { col: 1, row: 2 },
      tokens: [
        { col: 2.5, row: 1.4 },
        { col: 5.5, row: 1.4 },
      ],
      bellowsAssemblies: [
        {
          col: 2,
          row: 4,
          direction: 3,       // Starts North so player practices aligning to East (0)
          targetDirection: 0,
          connections: [
            { col: 6, row: 4 },
            { col: 1, row: 1 },
          ],
        },
      ],
    },
    {
      id: 2,
      name: "Twin Cryo Lanes",
      subtitle: "Challenge: Hold all 4 hearths at 350°C+ for 7.5s across both lanes under rapid gusts & cornices!",
      targetTemp: 350,
      holdDuration: 7.5,
      timeLimit: 75,
      coolingRate: 42,      // Faster heat loss in Level 2
      windCycleScale: 0.72, // More frequent wind gust cycles
      grid: [
        [1, 1, 7, 1, 1, 1, 7, 1, 1, 1, 1],
        [1, 8, 0, 4, 5, 6, 0, 3, 0, 2, 1],
        [1, 0, 0, 0, 5, 6, 7, 0, 0, 8, 1],
        [1, 7, 7, 5, 7, 7, 7, 5, 7, 7, 1],
        [1, 0, 0, 0, 5, 6, 7, 0, 0, 8, 1],
        [1, 8, 0, 4, 5, 6, 0, 3, 0, 2, 1],
        [1, 1, 7, 1, 1, 1, 7, 1, 1, 1, 1],
      ],
      playerStart: { col: 1, row: 4 },
      snowCornices: [
        { col: 2, row: 0, delay: 0.0 },
        { col: 6, row: 0, delay: 2.8 },
        { col: 5, row: 3, delay: 1.4 },
      ],
      tokens: [
        { col: 2.5, row: 1.3 },
        { col: 5.5, row: 1.3 },
        { col: 8.2, row: 1.3 },
        { col: 2.5, row: 4.3 },
        { col: 5.5, row: 4.3 },
      ],
      bellowsAssemblies: [
        {
          col: 3,
          row: 1,
          direction: 3,       // Upper lane bellows: starts North; align East (0)
          targetDirection: 0,
          connections: [
            { col: 1, row: 1 },
            { col: 9, row: 2 },
          ],
        },
        {
          col: 3,
          row: 5,
          direction: 1,       // Lower lane bellows: starts South; align East (0)
          targetDirection: 0,
          connections: [
            { col: 1, row: 5 },
            { col: 9, row: 4 },
          ],
        },
      ],
    },
  ];

  global.GlacierLevels = LEVELS;
})(window);
