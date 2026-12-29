/**
 * Shared constants and configuration for Glacier Bellows.
 */
(function (global) {
  const GAME_WIDTH = 800;
  const GAME_HEIGHT = 600;

  const GameStates = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    LEVEL_FAILED: "LEVEL_FAILED",
    GAME_COMPLETE: "GAME_COMPLETE",
  });

  const TileTypes = Object.freeze({
    EMPTY: 0,
    WALL: 1,       // Snowy glacier platform / ice barrier
    GOAL: 2,       // Thermal beacon goal
    ICE_BLOCK: 3,  // Pushable glacier crate
    BELLOWS: 4,    // Glacial bellows vent
    CREVASSE: 5,   // Deep icy crevasse hazard/chasm
    BRIDGE: 6,     // Walkable icy bridge spanning a crevasse
    LEDGE: 7,      // Exposed rocky cliff ledge (solid)
    FORGE: 8,      // Warm geothermal forge location (goal/landmark)
  });

  const Colors = Object.freeze({
    // Alpine sky & atmosphere
    skyTop: "#0a1d37",
    skyMid: "#1b456e",
    skyHorizon: "#7fb8d9",
    peakFar: "#274b6d",
    peakMid: "#3c6a8e",
    peakSnow: "#e8f6ff",
    icefieldBase: "#b9ddf0",
    icefieldShade: "#7baed0",

    // Platforms & terrain
    floorLight: "rgba(220, 242, 255, 0.72)",
    floorDark: "rgba(176, 214, 238, 0.65)",
    gridLine: "rgba(44, 96, 138, 0.16)",
    platformBody: "#2d5a7b",
    platformEdge: "#183750",
    snowCap: "#f4fbff",
    snowShadow: "#c8e3f5",

    // Crevasse
    crevasseRim: "#5fa8d3",
    crevasseDeep: "#071829",
    crevasseGlow: "rgba(56, 189, 248, 0.35)",

    // Game objects
    goal: "rgba(16, 185, 129, 0.28)",
    goalBorder: "#34d399",
    goalCore: "#a7f3d0",
    block: "#93e0ff",
    blockShade: "#3898c8",
    blockOnGoal: "#34d399",
    blockOnGoalShade: "#0f766e",
    bellows: "#f59e0b",
    bellowsRim: "#fef3c7",
    player: "#f8fafc",
    playerCore: "#0ea5e9",
    playerAccent: "#fb923c",
  });

  global.GlacierConstants = {
    GAME_WIDTH,
    GAME_HEIGHT,
    GameStates,
    TileTypes,
    Colors,
  };
})(window);
