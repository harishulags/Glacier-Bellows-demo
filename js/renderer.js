/**
 * HTML5 Canvas 2D rendering structure for Glacier Bellows.
 */
(function (global) {
  const { GAME_WIDTH, GAME_HEIGHT, TileTypes, Colors } = global.GlacierConstants;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.stars = this.createStarfield(65);
    }

    createStarfield(count) {
      const stars = [];
      for (let i = 0; i < count; i += 1) {
        stars.push({
          x: Math.random() * GAME_WIDTH,
          y: Math.random() * GAME_HEIGHT,
          radius: 0.7 + Math.random() * 1.6,
          alpha: 0.25 + Math.random() * 0.7,
          speed: 0.15 + Math.random() * 0.4,
        });
      }
      return stars;
    }

    updateBackground(dt) {
      for (const star of this.stars) {
        star.alpha += Math.sin(performance.now() * 0.002 * star.speed) * dt * 0.2;
        if (star.alpha < 0.2) star.alpha = 0.2;
        if (star.alpha > 0.95) star.alpha = 0.95;
      }
    }

    render(game) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      this.drawSpaceBackground(ctx);

      if (game.levelData) {
        this.drawLevel(ctx, game);
      }

      this.drawCanvasStatus(ctx, game);
    }

    drawSpaceBackground(ctx) {
      const grad = ctx.createRadialGradient(
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.2,
        40,
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.5,
        GAME_WIDTH * 0.75
      );
      grad.addColorStop(0, "#0b1a33");
      grad.addColorStop(1, Colors.spaceBg);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      for (const star of this.stars) {
        ctx.fillStyle = `rgba(216, 240, 255, ${star.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawLevel(ctx, game) {
      const { grid, goals, blocks, player } = game;
      const rows = grid.length;
      const cols = grid[0].length;

      const tileSize = Math.floor(
        Math.min((GAME_WIDTH - 120) / cols, (GAME_HEIGHT - 140) / rows)
      );
      const offsetX = Math.floor((GAME_WIDTH - cols * tileSize) / 2);
      const offsetY = Math.floor((GAME_HEIGHT - rows * tileSize) / 2) + 12;

      // Draw floor and static tiles
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = offsetX + c * tileSize;
          const y = offsetY + r * tileSize;
          const tile = grid[r][c];

          if (tile === TileTypes.WALL) {
            ctx.fillStyle = Colors.wall;
            ctx.fillRect(x, y, tileSize, tileSize);
            ctx.strokeStyle = Colors.wallHighlight;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
          } else {
            ctx.fillStyle = Colors.floor;
            ctx.fillRect(x, y, tileSize, tileSize);
            ctx.strokeStyle = Colors.gridLine;
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, tileSize, tileSize);

            if (tile === TileTypes.BELLOWS) {
              this.drawBellowsTile(ctx, x, y, tileSize);
            }
          }
        }
      }

      // Draw goals
      for (const goal of goals) {
        const x = offsetX + goal.col * tileSize;
        const y = offsetY + goal.row * tileSize;
        ctx.fillStyle = Colors.goal;
        ctx.fillRect(x + 6, y + 6, tileSize - 12, tileSize - 12);
        ctx.strokeStyle = Colors.goalBorder;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 8, y + 8, tileSize - 16, tileSize - 16);
      }

      // Draw pushable ice blocks
      for (const block of blocks) {
        const x = offsetX + block.col * tileSize;
        const y = offsetY + block.row * tileSize;
        const onGoal = goals.some((g) => g.col === block.col && g.row === block.row);
        const pad = Math.max(6, Math.floor(tileSize * 0.12));

        ctx.fillStyle = onGoal ? Colors.blockOnGoal : Colors.block;
        ctx.beginPath();
        ctx.roundRect(x + pad, y + pad, tileSize - pad * 2, tileSize - pad * 2, 8);
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw player
      if (player) {
        const cx = offsetX + player.col * tileSize + tileSize / 2;
        const cy = offsetY + player.row * tileSize + tileSize / 2;
        const radius = tileSize * 0.32;

        ctx.fillStyle = Colors.player;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = Colors.playerCore;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawBellowsTile(ctx, x, y, size) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      const r = size * 0.22;

      ctx.strokeStyle = Colors.bellows;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - r * 1.3, cy);
      ctx.lineTo(cx + r * 1.3, cy);
      ctx.stroke();
    }

    drawCanvasStatus(ctx, game) {
      if (!game.levelData) return;

      ctx.fillStyle = "rgba(230, 244, 255, 0.9)";
      ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(
        `Level ${game.levelData.id}: ${game.levelData.name}`,
        22,
        32
      );

      ctx.fillStyle = "rgba(147, 180, 212, 0.85)";
      ctx.font = '13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(game.levelData.subtitle, 22, 52);
    }
  }

  global.Renderer = Renderer;
})(window);
