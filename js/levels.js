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
      name: "Drift Gate Forge",
      subtitle: "Align the bellows (Right-Click / Q) to channel air across the bridge to the forge.",
      grid: [
        [1, 1, 1, 7, 7, 1, 1, 1],
        [1, 8, 0, 0, 5, 0, 0, 1],
        [1, 0, 0, 3, 6, 2, 0, 1],
        [1, 0, 0, 0, 5, 0, 0, 1],
        [1, 7, 4, 0, 6, 0, 8, 1],
        [1, 1, 1, 1, 1, 1, 1, 1],
      ],
      playerStart: { col: 1, row: 2 },
      bellowsAssemblies: [
        {
          col: 2,
          row: 4,
          direction: 0,       // Points East across bridge (4,4) toward Forge (6,4)
          targetDirection: 0,
          connectionTo: { col: 6, row: 4 },
        },
      ],
    },
    {
      id: 2,
      name: "Twin Cryo Vents",
      subtitle: "Align both bridge bellows assemblies to feed airflow toward the forge hearths.",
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
      bellowsAssemblies: [
        {
          col: 3,
          row: 3,
          direction: 3,       // Starts North; can rotate to align with Forge (1,1) or (6,5)
          targetDirection: 1, // Aligned South/East toward lower forge bridge
          connectionTo: { col: 6, row: 5 },
        },
      ],
    },
  ];

  global.GlacierLevels = LEVELS;
})(window);
