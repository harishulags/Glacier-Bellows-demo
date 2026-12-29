/**
 * Core game logic and level management for Glacier Bellows.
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
      this.player = null;
      this.moves = 0;

      this.loadLevel(0);
    }

    loadLevel(index) {
      const safeIndex = Math.max(0, Math.min(index, this.levels.length - 1));
      this.levelIndex = safeIndex;
      this.levelData = this.levels[safeIndex];
      this.moves = 0;

      this.goals = [];
      this.blocks = [];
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
          return cell;
        })
      );

      this.player = {
        col: this.levelData.playerStart.col,
        row: this.levelData.playerStart.row,
        renderCol: this.levelData.playerStart.col,
        renderRow: this.levelData.playerStart.row,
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

    tryMove(dCol, dRow) {
      if (!this.state.is(GameStates.PLAYING)) return;

      const nextCol = this.player.col + dCol;
      const nextRow = this.player.row + dRow;

      if (this.isWall(nextCol, nextRow)) return;

      const block = this.findBlock(nextCol, nextRow);
      if (block) {
        const pushCol = nextCol + dCol;
        const pushRow = nextRow + dRow;
        if (this.isWall(pushCol, pushRow) || this.findBlock(pushCol, pushRow)) {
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
      return tile === TileTypes.WALL || tile === TileTypes.CREVASSE;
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
