/**
 * Core game logic, bellows interaction, and level management for Glacier Bellows.
 */
(function (global) {
  const { GameStates, TileTypes } = global.GlacierConstants;

  class GlacierGame {
    constructor({ levels, stateManager, renderer, onHudUpdate }) {
      this.levels = levels;
      this.state = stateManager;
      this.renderer = renderer;
      this.onHudUpdate = onHudUpdate || (() => {});

      this.levelIndex = 0;
      this.levelData = null;
      this.grid = [];
      this.goals = [];
      this.blocks = [];
      this.bellows = [];
      this.airPuffs = [];
      this.player = null;
      this.moves = 0;

      // Mouse / hover feedback state
      this.hoveredCell = null;
      this.lastFeedback = null; // { text, col, row, timer }

      this.loadLevel(0);
    }

    loadLevel(index) {
      const safeIndex = Math.max(0, Math.min(index, this.levels.length - 1));
      this.levelIndex = safeIndex;
      this.levelData = this.levels[safeIndex];
      this.moves = 0;

      this.goals = [];
      this.blocks = [];
      this.bellows = [];
      this.airPuffs = [];
      this.lastFeedback = null;

      this.grid = this.levelData.grid.map((row, r) =>
        row.map((cell, c) => {
          if (cell === TileTypes.GOAL) {
            this.goals.push({ col: c, row: r });
            return TileTypes.EMPTY;
          }
          if (cell === TileTypes.ICE_BLOCK) {
            this.blocks.push({ col: c, row: r, renderCol: c, renderRow: r });
            return TileTypes.EMPTY;
          }
          if (cell === TileTypes.BELLOWS) {
            const config = (this.levelData.bellowsAssemblies || []).find(
              (a) => a.col === c && a.row === r
            );
            this.bellows.push({
              col: c,
              row: r,
              direction: config ? config.direction : 0,
              targetDirection: config ? config.targetDirection : 0,
              connectionTo: config ? config.connectionTo : null,
              compression: 0, // 0 = relaxed, 1 = fully compressed air bladder
              charging: false,
              cooldown: 0,
            });
            return TileTypes.BELLOWS;
          }
          return cell;
        })
      );

      this.player = {
        col: this.levelData.playerStart.col,
        row: this.levelData.playerStart.row,
        renderCol: this.levelData.playerStart.col,
        renderRow: this.levelData.playerStart.row,
        facing: { dCol: 1, dRow: 0 },
      };

      this.notifyHud();
    }

    startGame() {
      this.loadLevel(this.levelIndex);
      this.state.set(GameStates.PLAYING);
      this.notifyHud();
    }

    restartLevel() {
      this.loadLevel(this.levelIndex);
      this.state.set(GameStates.PLAYING);
      this.notifyHud();
    }

    nextLevel() {
      if (this.levelIndex + 1 < this.levels.length) {
        this.loadLevel(this.levelIndex + 1);
        this.state.set(GameStates.PLAYING);
      } else {
        this.state.set(GameStates.GAME_COMPLETE);
      }
      this.notifyHud();
    }

    togglePause() {
      if (this.state.is(GameStates.PLAYING)) {
        this.state.set(GameStates.PAUSED);
      } else if (this.state.is(GameStates.PAUSED)) {
        this.state.set(GameStates.PLAYING);
      }
      this.notifyHud();
    }

    setHoveredCell(cell) {
      this.hoveredCell = cell;
    }

    findBellows(col, row) {
      return this.bellows.find((b) => b.col === col && b.row === row) || null;
    }

    getNearestBellows() {
      if (!this.player || this.bellows.length === 0) return null;
      let best = null;
      let bestDist = Infinity;
      for (const b of this.bellows) {
        const dist = Math.abs(b.col - this.player.col) + Math.abs(b.row - this.player.row);
        if (dist < bestDist) {
          bestDist = dist;
          best = b;
        }
      }
      return best;
    }

    startCompressBellows(bellows) {
      if (!bellows || !this.state.is(GameStates.PLAYING)) return;
      bellows.charging = true;
    }

    releaseCompressBellows(bellows) {
      if (!bellows || !this.state.is(GameStates.PLAYING)) return;
      bellows.charging = false;
      this.triggerBellowsGust(bellows);
    }

    getDirectionVector(direction) {
      const vectors = [
        { dCol: 1, dRow: 0 },  // 0: East
        { dCol: 0, dRow: 1 },  // 1: South
        { dCol: -1, dRow: 0 }, // 2: West
        { dCol: 0, dRow: -1 }, // 3: North
      ];
      return vectors[((direction % 4) + 4) % 4];
    }

    rotateBellows(targetBellows = null) {
      if (!this.state.is(GameStates.PLAYING)) return;
      const bellows = targetBellows || this.getNearestBellows();
      if (!bellows) return;

      bellows.direction = (bellows.direction + 1) % 4;
      const aligned = bellows.direction === bellows.targetDirection;
      this.lastFeedback = {
        text: aligned ? "Aligned!" : "Rotated",
        col: bellows.col,
        row: bellows.row,
        timer: 0.65,
      };
      this.notifyHud();
    }

    triggerBellowsGust(targetBellows = null) {
      if (!this.state.is(GameStates.PLAYING)) return;
      const bellows = targetBellows || this.getNearestBellows();
      if (!bellows) return;

      bellows.compression = 1;
      bellows.cooldown = 0.25;

      // Fire focused directional airflow along the bellows' aligned nozzle direction
      const dir = this.getDirectionVector(bellows.direction);
      const aligned = bellows.direction === bellows.targetDirection;

      this.airPuffs.push({
        col: bellows.col,
        row: bellows.row,
        dCol: dir.dCol,
        dRow: dir.dRow,
        progress: 0,
      });

      let pushedAny = false;
      // Push any ice block within 3 tiles along the nozzle airflow path
      for (let step = 1; step <= 3; step += 1) {
        const checkCol = bellows.col + dir.dCol * step;
        const checkRow = bellows.row + dir.dRow * step;
        const block = this.findBlock(checkCol, checkRow);
        if (block) {
          const destCol = checkCol + dir.dCol;
          const destRow = checkRow + dir.dRow;
          if (!this.isWall(destCol, destRow) && !this.findBlock(destCol, destRow)) {
            block.col = destCol;
            block.row = destRow;
            pushedAny = true;
          }
          break;
        }
        if (this.isWall(checkCol, checkRow)) break;
      }

      this.moves += 1;
      this.lastFeedback = {
        text: pushedAny
          ? "Gust!"
          : aligned
            ? "Airflow → Forge!"
            : "Air Puff",
        col: bellows.col,
        row: bellows.row,
        timer: 0.85,
      };

      if (this.checkWin()) {
        const isLastLevel = this.levelIndex === this.levels.length - 1;
        this.state.set(isLastLevel ? GameStates.GAME_COMPLETE : GameStates.LEVEL_COMPLETE);
      }

      this.notifyHud();
    }

    handleTileClick(col, row) {
      if (!this.state.is(GameStates.PLAYING) || !this.player) return;

      // 1. Clicking a bellows compresses & fires it
      const bellows = this.findBellows(col, row);
      if (bellows) {
        this.triggerBellowsGust(bellows);
        return;
      }

      // 2. Clicking an adjacent tile moves the player in that direction
      const dCol = col - this.player.col;
      const dRow = row - this.player.row;
      if (Math.abs(dCol) + Math.abs(dRow) === 1) {
        this.tryMove(dCol, dRow);
      }
    }

    tryMove(dCol, dRow) {
      if (!this.state.is(GameStates.PLAYING)) return;

      this.player.facing = { dCol, dRow };
      const nextCol = this.player.col + dCol;
      const nextRow = this.player.row + dRow;

      if (this.isWall(nextCol, nextRow)) {
        this.lastFeedback = {
          text: "Blocked",
          col: nextCol,
          row: nextRow,
          timer: 0.45,
        };
        return;
      }

      const block = this.findBlock(nextCol, nextRow);
      if (block) {
        const pushCol = nextCol + dCol;
        const pushRow = nextRow + dRow;
        if (this.isWall(pushCol, pushRow) || this.findBlock(pushCol, pushRow)) {
          this.lastFeedback = {
            text: "Can't Push",
            col: block.col,
            row: block.row,
            timer: 0.5,
          };
          return;
        }
        block.col = pushCol;
        block.row = pushRow;
      }

      this.player.col = nextCol;
      this.player.row = nextRow;
      this.moves += 1;

      if (this.checkWin()) {
        const isLastLevel = this.levelIndex === this.levels.length - 1;
        this.state.set(isLastLevel ? GameStates.GAME_COMPLETE : GameStates.LEVEL_COMPLETE);
      }

      this.notifyHud();
    }

    isWall(col, row) {
      if (row < 0 || row >= this.grid.length || col < 0 || col >= this.grid[0].length) {
        return true;
      }
      const tile = this.grid[row][col];
      return tile === TileTypes.WALL || tile === TileTypes.CREVASSE || tile === TileTypes.LEDGE;
    }

    findBlock(col, row) {
      return this.blocks.find((b) => b.col === col && b.row === row) || null;
    }

    checkWin() {
      return (
        this.goals.length > 0 &&
        this.goals.every((g) => this.findBlock(g.col, g.row) !== null)
      );
    }

    update(dt) {
      this.renderer.updateBackground(dt);

      const lerpFactor = Math.min(1, dt * 16);
      if (this.player) {
        this.player.renderCol += (this.player.col - this.player.renderCol) * lerpFactor;
        this.player.renderRow += (this.player.row - this.player.renderRow) * lerpFactor;
      }
      for (const block of this.blocks) {
        block.renderCol += (block.col - block.renderCol) * lerpFactor;
        block.renderRow += (block.row - block.renderRow) * lerpFactor;
      }

      // Update bellows air bladder compression/relaxation
      for (const b of this.bellows) {
        if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - dt);
        if (b.charging) {
          b.compression = Math.min(1, b.compression + dt * 3.2);
        } else {
          b.compression = Math.max(0, b.compression - dt * 2.8);
        }
      }

      // Update active air puff wave particles
      for (let i = this.airPuffs.length - 1; i >= 0; i -= 1) {
        this.airPuffs[i].progress += dt * 2.6;
        if (this.airPuffs[i].progress >= 1) {
          this.airPuffs.splice(i, 1);
        }
      }

      // Update floating input feedback
      if (this.lastFeedback) {
        this.lastFeedback.timer -= dt;
        if (this.lastFeedback.timer <= 0) {
          this.lastFeedback = null;
        }
      }
    }

    render() {
      this.renderer.render(this);
    }

    notifyHud() {
      this.onHudUpdate({
        levelNumber: this.levelIndex + 1,
        totalLevels: this.levels.length,
        moves: this.moves,
        state: this.state.get(),
      });
    }
  }

  global.GlacierGame = GlacierGame;
})(window);
