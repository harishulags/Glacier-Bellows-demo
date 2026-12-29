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
      name: "Twin Cryo Vents",
      subtitle: "Align the bellows (Q / Right-Click) to maintain both linked hearths above 300°C.",
      targetTemp: 300,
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
      tokens: [
        { col: 2.2, row: 1.3 },
        { col: 5.2, row: 2.3 },
        { col: 7.2, row: 2.3 },
      ],
      bellowsAssemblies: [
        {
          col: 3,
          row: 3,
          direction: 3,       // Starts North; rotate to align (targetDirection: 1)
          targetDirection: 1,
          connections: [
            { col: 6, row: 5 },
            { col: 1, row: 1 },
          ],
        },
      ],
    },
  ];

  global.GlacierLevels = LEVELS;
})(window);
