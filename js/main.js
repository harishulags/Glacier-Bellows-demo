/**
 * Entry point and main game loop for Glacier Bellows.
 */
(function () {
  const { GameStates } = window.GlacierConstants;
  const levels = window.GlacierLevels;

  const canvas = document.getElementById("gameCanvas");
  const hudLevel = document.getElementById("hudLevel");
  const hudTime = document.getElementById("hudTime");
  const hudMoves = document.getElementById("hudMoves");
  const hudPressure = document.getElementById("hudPressure");
  const hudPressureBar = document.getElementById("hudPressureBar");
  const hudAirflow = document.getElementById("hudAirflow");
  const hudForgeTemp = document.getElementById("hudForgeTemp");
  const hudHearths = document.getElementById("hudHearths");
  const hudObjective = document.getElementById("hudObjective");
  const hudWarning = document.getElementById("hudWarning");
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
  const btnMute = document.getElementById("btnMute");

  const stateManager = new window.StateManager(GameStates.MENU);
  const renderer = new window.Renderer(canvas);
  const game = new window.GlacierGame({
    levels,
    stateManager,
    renderer,
    onHudUpdate: ({
      levelNumber,
      totalLevels,
      timeRemaining,
      moves,
      pressure,
      airflowStatus,
      aligned,
      forgeTemp,
      heatedCount,
      totalHearths,
      targetTemp,
      objective,
      state,
    }) => {
      hudLevel.textContent = `${levelNumber} / ${totalLevels}`;
      if (hudTime) hudTime.textContent = `${timeRemaining ?? 0}s`;
      hudMoves.textContent = String(moves);
      if (hudPressure) hudPressure.textContent = `${pressure || 0}%`;
      if (hudPressureBar) hudPressureBar.style.width = `${pressure || 0}%`;
      if (hudAirflow) {
        hudAirflow.textContent = airflowStatus || "IDLE";
        hudAirflow.className = "status-pill";
        if (airflowStatus === "FLOWING" || aligned) {
          hudAirflow.classList.add("aligned");
        } else {
          hudAirflow.classList.add("warning");
        }
      }
      if (hudForgeTemp) hudForgeTemp.textContent = `${forgeTemp || 20}°C`;
      if (hudHearths) hudHearths.textContent = `${heatedCount || 0} / ${totalHearths || 0}`;
      if (hudObjective && objective) hudObjective.textContent = `Objective: ${objective}`;
      if (hudWarning) {
        if (!aligned && state === GameStates.PLAYING) {
          hudWarning.textContent = "Warning: Bellows misaligned — press Q or Right-Click to align!";
          hudWarning.classList.remove("hidden");
        } else if (heatedCount < totalHearths && state === GameStates.PLAYING) {
          hudWarning.textContent = `Hearths cooling — heat all linked hearths to ${targetTemp || 250}°C!`;
          hudWarning.classList.remove("hidden");
        } else {
          hudWarning.classList.add("hidden");
        }
      }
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
        overlaySubtitle.textContent = `Solved in ${game.moves} moves with ${Math.ceil(game.levelTimer)}s remaining.`;
        btnNext.classList.remove("hidden");
        btnRestart.textContent = "Replay Level";
        btnRestart.classList.remove("hidden");
        break;
      case GameStates.LEVEL_FAILED:
        overlayTitle.textContent = `Level ${game.levelIndex + 1} Failed`;
        overlaySubtitle.textContent = game.failReason || "The forge hearths cooled down before time ran out.";
        btnRestart.textContent = "Instant Restart";
        btnRestart.classList.remove("hidden");
        btnStart.textContent = "Back to Level 1";
        btnStart.classList.remove("hidden");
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
    if (window.GlacierAudio) {
      if (nextState === GameStates.LEVEL_COMPLETE || nextState === GameStates.GAME_COMPLETE) {
        window.GlacierAudio.playWin();
      } else if (nextState === GameStates.LEVEL_FAILED) {
        window.GlacierAudio.playFail();
      }
    }
    game.notifyHud();
  });

  // UI buttons
  btnStart.addEventListener("click", () => {
    if (window.GlacierAudio) window.GlacierAudio.unlock();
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

  if (btnMute) {
    btnMute.addEventListener("click", () => {
      if (!window.GlacierAudio) return;
      window.GlacierAudio.unlock();
      const muted = window.GlacierAudio.toggleMute();
      btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
    });
  }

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

  // Helper to convert mouse event to logical grid cell
  function getGridCellFromMouse(event) {
    const rect = canvas.getBoundingClientRect();
    const logicalX = ((event.clientX - rect.left) / rect.width) * window.GlacierConstants.GAME_WIDTH;
    const logicalY = ((event.clientY - rect.top) / rect.height) * window.GlacierConstants.GAME_HEIGHT;
    return renderer.screenToGrid(logicalX, logicalY, game);
  }

  let activePressedBellows = null;

  canvas.addEventListener("mousemove", (event) => {
    const cell = getGridCellFromMouse(event);
    game.setHoveredCell(cell);

    if (cell && stateManager.is(GameStates.PLAYING)) {
      const isBellows = Boolean(game.findBellows(cell.col, cell.row));
      const isAdjacent =
        game.player &&
        Math.abs(cell.col - game.player.col) + Math.abs(cell.row - game.player.row) === 1 &&
        !game.isWall(cell.col, cell.row);
      canvas.style.cursor = isBellows || isAdjacent ? "pointer" : "default";
    } else {
      canvas.style.cursor = "default";
    }
  });

  canvas.addEventListener("mouseleave", () => {
    game.setHoveredCell(null);
    canvas.style.cursor = "default";
    if (activePressedBellows) {
      game.releaseCompressBellows(activePressedBellows);
      activePressedBellows = null;
    }
  });

  canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (!stateManager.is(GameStates.PLAYING)) return;
    const cell = getGridCellFromMouse(event);
    if (!cell) return;
    const bellows = game.findBellows(cell.col, cell.row);
    if (bellows) {
      game.rotateBellows(bellows);
    }
  });

  canvas.addEventListener("mousedown", (event) => {
    if (event.button !== 0 || !stateManager.is(GameStates.PLAYING)) return;
    const cell = getGridCellFromMouse(event);
    if (!cell) return;

    const bellows = game.findBellows(cell.col, cell.row);
    if (bellows) {
      activePressedBellows = bellows;
      game.startCompressBellows(bellows);
    } else {
      game.handleTileClick(cell.col, cell.row);
    }
  });

  window.addEventListener("mouseup", () => {
    if (activePressedBellows) {
      game.releaseCompressBellows(activePressedBellows);
      activePressedBellows = null;
    }
  });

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
      case " ":
      case "e":
        if (!event.repeat) {
          game.startCompressBellows();
        }
        break;
      case "q":
        game.rotateBellows();
        break;
      default:
        break;
    }
  });

  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (!stateManager.is(GameStates.PLAYING)) return;
    if (key === " " || key === "e") {
      game.releaseCompressBellows();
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
