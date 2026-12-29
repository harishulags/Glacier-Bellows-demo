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
    GAME_COMPLETE: "GAME_COMPLETE",
  });

  const TileTypes = Object.freeze({
    EMPTY: 0,
    WALL: 1,
    GOAL: 2,
    ICE_BLOCK: 3,
    BELLOWS: 4, // Placeholder for future directional bellows/wind puzzle mechanic
  });

  const Colors = Object.freeze({
    spaceBg: "#040814",
    star: "#d8f0ff",
    gridLine: "rgba(125, 211, 252, 0.12)",
    floor: "rgba(16, 30, 56, 0.65)",
    wall: "#1e3a5f",
    wallHighlight: "#38bdf8",
    goal: "rgba(52, 211, 153, 0.25)",
    goalBorder: "#34d399",
    block: "#7dd3fc",
    blockOnGoal: "#34d399",
    bellows: "#f59e0b",
    player: "#e0f2fe",
    playerCore: "#38bdf8",
  });

  global.GlacierConstants = {
    GAME_WIDTH,
    GAME_HEIGHT,
    GameStates,
    TileTypes,
    Colors,
  };
})(window);
