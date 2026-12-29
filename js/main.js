/**
 * Entry point and main game loop for Glacier Bellows.
 */
(function () {
  const { GameStates } = window.GlacierConstants;
  const levels = window.GlacierLevels;

  const canvas = document.getElementById("gameCanvas");
  const hudLevel = document.getElementById("hudLevel");
  const hudMoves = document.getElementById("hudMoves");
  const hudState = document.getElementById("hudState");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlaySubtitle = document.getElementById("overlaySubtitle");

  const btnStart = document.getElementById("btnStart");
  const btnNext = document.getElementById("btnNext");
  const btnRestart = document.getElementById("btnRestart");
  const btnResume = document.getElementById("btnResume");

  const btnLevel1 = document.getElementById("btnLevel1");
  const btnLevel2 = document.getElementById("btnLevel2");
  const btnFooterPause = document.getElementById("btnFooterPause");
  const btnFooterReset = document.getElementById("btnFooterReset");

  const stateManager = new window.StateManager(GameStates.MENU);
  const renderer = new window.Renderer(canvas);
  const game = new window.GlacierGame({
    levels,
    stateManager,
    renderer,
    onHudUpdate: ({ levelNumber, totalLevels, moves, state }) => {
      hudLevel.textContent = `${levelNumber} / ${totalLevels}`;
      hudMoves.textContent = String(moves);
      hudState.textContent = state;
    },
  });

  function updateOverlay(state) {
    btnStart.classList.add("hidden");
    btnNext.classList.add("hidden");
    btnRestart.classList.add("hidden");
    btnResume.classList.add("hidden");

    if (state === GameStates.PLAYING) {
      overlay.classList.add("hidden");
      return;
    }

    overlay.classList.remove("hidden");

    switch (state) {
      case GameStates.MENU:
        overlayTitle.textContent = "Glacier Bellows";
        overlaySubtitle.textContent =
          "A 2D space puzzle adventure across frozen orbital stations.";
        btnStart.classList.remove("hidden");
        break;
      case GameStates.PAUSED:
        overlayTitle.textContent = "Paused";
        overlaySubtitle.textContent = "Take a breath in the void.";
        btnResume.classList.remove("hidden");
        btnRestart.classList.remove("hidden");
        break;
      case GameStates.LEVEL_COMPLETE:
        overlayTitle.textContent = `Level ${game.levelIndex + 1} Complete!`;
        overlaySubtitle.textContent = `Solved in ${game.moves} moves.`;
        btnNext.classList.remove("hidden");
        btnRestart.classList.remove("hidden");
        break;
      case GameStates.GAME_COMPLETE:
        overlayTitle.textContent = "All Levels Complete!";
        overlaySubtitle.textContent = "You cleared both Glacier Bellows stations.";
        btnRestart.textContent = "Replay Level";
        btnRestart.classList.remove("hidden");
        btnStart.textContent = "Play From Level 1";
        btnStart.classList.remove("hidden");
        break;
      default:
        break;
    }
  }

  stateManager.onChange((nextState) => {
    updateOverlay(nextState);
    game.notifyHud();
  });

  // UI buttons
  btnStart.addEventListener("click", () => {
    if (stateManager.is(GameStates.GAME_COMPLETE)) {
      game.loadLevel(0);
    }
    btnStart.textContent = "Start Game";
    btnRestart.textContent = "Restart Level";
    game.startGame();
  });
  btnNext.addEventListener("click", () => game.nextLevel());
  btnRestart.addEventListener("click", () => game.restartLevel());
  btnResume.addEventListener("click", () => game.togglePause());

  btnLevel1.addEventListener("click", () => {
    game.loadLevel(0);
    stateManager.set(GameStates.PLAYING);
  });
  btnLevel2.addEventListener("click", () => {
    game.loadLevel(1);
    stateManager.set(GameStates.PLAYING);
  });
  btnFooterPause.addEventListener("click", () => game.togglePause());
  btnFooterReset.addEventListener("click", () => game.restartLevel());

  // Keyboard input
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }

    if (key === "p" || key === "escape") {
      game.togglePause();
      return;
    }

    if (key === "r") {
      game.restartLevel();
      return;
    }

    if (!stateManager.is(GameStates.PLAYING)) return;

    switch (key) {
      case "arrowup":
      case "w":
        game.tryMove(0, -1);
        break;
      case "arrowdown":
      case "s":
        game.tryMove(0, 1);
        break;
      case "arrowleft":
      case "a":
        game.tryMove(-1, 0);
        break;
      case "arrowright":
      case "d":
        game.tryMove(1, 0);
        break;
      default:
        break;
    }
  });

  // Initialize overlay and start the main game loop
  updateOverlay(stateManager.get());

  let lastTimestamp = performance.now();
  function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;

    game.update(dt);
    game.render();

    window.requestAnimationFrame(gameLoop);
  }

  window.requestAnimationFrame(gameLoop);
})();
