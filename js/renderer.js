/**
 * HTML5 Canvas 2D rendering system for Glacier Bellows.
 * Renders a single-screen alpine icefield environment with snowy platforms,
 * crevasses, animated snow particles, and crisp DPR-scaled game objects.
 */
(function (global) {
  const { GAME_WIDTH, GAME_HEIGHT, TileTypes, Colors } = global.GlacierConstants;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.time = 0;
      this.snowflakes = this.createSnowflakes(70);

      // Handle crisp HiDPI scaling while preserving logical 800x600 coordinates
      this.setupScaling();
      window.addEventListener("resize", () => this.setupScaling());
    }

    setupScaling() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetWidth = Math.round(GAME_WIDTH * dpr);
      const targetHeight = Math.round(GAME_HEIGHT * dpr);

      if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
        this.canvas.width = targetWidth;
        this.canvas.height = targetHeight;
      }

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = true;
    }

    createSnowflakes(count) {
      const flakes = [];
      for (let i = 0; i < count; i += 1) {
        flakes.push({
          x: Math.random() * GAME_WIDTH,
          y: Math.random() * GAME_HEIGHT,
          radius: 1 + Math.random() * 2.2,
          speedY: 18 + Math.random() * 34,
          driftX: -12 + Math.random() * 24,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.35 + Math.random() * 0.55,
        });
      }
      return flakes;
    }

    updateBackground(dt) {
      this.time += dt;
      for (const flake of this.snowflakes) {
        flake.y += flake.speedY * dt;
        flake.x += (flake.driftX + Math.sin(this.time * 1.4 + flake.phase) * 14) * dt;

        if (flake.y > GAME_HEIGHT + 6) {
          flake.y = -6;
          flake.x = Math.random() * GAME_WIDTH;
        }
        if (flake.x < -6) flake.x = GAME_WIDTH + 6;
        if (flake.x > GAME_WIDTH + 6) flake.x = -6;
      }
    }

    render(game) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      this.drawAlpineBackground(ctx);

      if (game.levelData) {
        this.drawLevel(ctx, game);
      }

      this.drawSnowfall(ctx);
      this.drawCanvasStatus(ctx, game);
    }

    drawAlpineBackground(ctx) {
      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT * 0.65);
      skyGrad.addColorStop(0, Colors.skyTop);
      skyGrad.addColorStop(0.55, Colors.skyMid);
      skyGrad.addColorStop(1, Colors.skyHorizon);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // Subtle aurora ribbon across the upper sky
      ctx.save();
      ctx.globalAlpha = 0.16;
      const auroraGrad = ctx.createLinearGradient(0, 40, GAME_WIDTH, 180);
      auroraGrad.addColorStop(0, "rgba(56, 189, 248, 0)");
      auroraGrad.addColorStop(0.35, "rgba(56, 189, 248, 0.9)");
      auroraGrad.addColorStop(0.65, "rgba(52, 211, 153, 0.85)");
      auroraGrad.addColorStop(1, "rgba(52, 211, 153, 0)");
      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, 110);
      for (let x = 0; x <= GAME_WIDTH; x += 40) {
        const wave = Math.sin(x * 0.008 + this.time * 0.45) * 18;
        ctx.lineTo(x, 95 + wave);
      }
      ctx.lineTo(GAME_WIDTH, 165);
      ctx.lineTo(0, 165);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Far alpine mountain range
      ctx.fillStyle = Colors.peakFar;
      ctx.beginPath();
      ctx.moveTo(0, 320);
      ctx.lineTo(110, 180);
      ctx.lineTo(220, 260);
      ctx.lineTo(350, 150);
      ctx.lineTo(480, 250);
      ctx.lineTo(615, 165);
      ctx.lineTo(735, 245);
      ctx.lineTo(800, 195);
      ctx.lineTo(800, 420);
      ctx.lineTo(0, 420);
      ctx.closePath();
      ctx.fill();

      // Midground snow-capped peaks
      const peaks = [
        [0, 355, 140, 225, 275, 355],
        [200, 355, 360, 200, 520, 355],
        [460, 355, 645, 215, 810, 355],
      ];
      for (const [x1, y1, px, py, x2, y2] of peaks) {
        ctx.fillStyle = Colors.peakMid;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(px, py);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();

        // Sunlit snow cap highlight
        ctx.fillStyle = Colors.peakSnow;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - (px - x1) * 0.28, py + (y1 - py) * 0.34);
        ctx.lineTo(px - 6, py + (y1 - py) * 0.26);
        ctx.lineTo(px + 12, py + (y2 - py) * 0.32);
        ctx.lineTo(px + (x2 - px) * 0.25, py + (y2 - py) * 0.3);
        ctx.closePath();
        ctx.fill();
      }

      // Expansive lower alpine icefield plane
      const iceGrad = ctx.createLinearGradient(0, 310, 0, GAME_HEIGHT);
      iceGrad.addColorStop(0, Colors.icefieldBase);
      iceGrad.addColorStop(1, Colors.icefieldShade);
      ctx.fillStyle = iceGrad;
      ctx.fillRect(0, 310, GAME_WIDTH, GAME_HEIGHT - 310);

      // Subtle distant horizon mist band
      const mistGrad = ctx.createLinearGradient(0, 285, 0, 355);
      mistGrad.addColorStop(0, "rgba(232, 246, 255, 0)");
      mistGrad.addColorStop(0.5, "rgba(232, 246, 255, 0.35)");
      mistGrad.addColorStop(1, "rgba(232, 246, 255, 0)");
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, 285, GAME_WIDTH, 70);

      // Decorative diagonal ice cracks in the foreground background
      ctx.save();
      ctx.strokeStyle = "rgba(44, 96, 138, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(45, 510);
      ctx.lineTo(130, 540);
      ctx.lineTo(190, 525);
      ctx.moveTo(640, 545);
      ctx.lineTo(720, 515);
      ctx.lineTo(775, 535);
      ctx.stroke();
      ctx.restore();
    }

    drawLevel(ctx, game) {
      const { grid, goals, blocks, player } = game;
      const rows = grid.length;
      const cols = grid[0].length;

      const tileSize = Math.floor(
        Math.min((GAME_WIDTH - 110) / cols, (GAME_HEIGHT - 145) / rows)
      );
      const boardW = cols * tileSize;
      const boardH = rows * tileSize;
      const offsetX = Math.floor((GAME_WIDTH - boardW) / 2);
      const offsetY = Math.floor((GAME_HEIGHT - boardH) / 2) + 22;

      // Soft drop shadow beneath the entire playable icefield platform
      ctx.fillStyle = "rgba(7, 24, 41, 0.32)";
      ctx.beginPath();
      ctx.roundRect(offsetX - 6, offsetY + 8, boardW + 12, boardH + 8, 12);
      ctx.fill();

      // Static floor, crevasses, bellows vents, and snowy platform walls
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = offsetX + c * tileSize;
          const y = offsetY + r * tileSize;
          const tile = grid[r][c];

          if (tile === TileTypes.WALL) {
            this.drawSnowyPlatform(ctx, x, y, tileSize);
          } else if (tile === TileTypes.CREVASSE) {
            this.drawCrevasse(ctx, x, y, tileSize, c, r);
          } else {
            this.drawIceFloorTile(ctx, x, y, tileSize, (r + c) % 2 === 0);
            if (tile === TileTypes.BELLOWS) {
              this.drawBellowsTile(ctx, x, y, tileSize);
            }
          }
        }
      }

      // Draw goals (thermal beacons)
      for (const goal of goals) {
        const x = offsetX + goal.col * tileSize;
        const y = offsetY + goal.row * tileSize;
        this.drawGoalBeacon(ctx, x, y, tileSize);
      }

      // Draw pushable ice blocks using smooth render coordinates
      for (const block of blocks) {
        const drawCol = block.renderCol !== undefined ? block.renderCol : block.col;
        const drawRow = block.renderRow !== undefined ? block.renderRow : block.row;
        const x = offsetX + drawCol * tileSize;
        const y = offsetY + drawRow * tileSize;
        const onGoal = goals.some((g) => g.col === block.col && g.row === block.row);
        this.drawIceBlock(ctx, x, y, tileSize, onGoal);
      }

      // Draw player using smooth render coordinates
      if (player) {
        const drawCol = player.renderCol !== undefined ? player.renderCol : player.col;
        const drawRow = player.renderRow !== undefined ? player.renderRow : player.row;
        const cx = offsetX + drawCol * tileSize + tileSize / 2;
        const cy = offsetY + drawRow * tileSize + tileSize / 2;
        this.drawPlayer(ctx, cx, cy, tileSize);
      }
    }

    drawIceFloorTile(ctx, x, y, size, alt) {
      ctx.fillStyle = alt ? Colors.floorLight : Colors.floorDark;
      ctx.fillRect(x, y, size, size);

      ctx.strokeStyle = Colors.gridLine;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, size, size);
    }

    drawSnowyPlatform(ctx, x, y, size) {
      const capHeight = Math.max(8, Math.floor(size * 0.28));

      // Dark glacial cliff face / base
      ctx.fillStyle = Colors.platformBody;
      ctx.fillRect(x, y, size, size);

      // Lower shadow ledge for 2.5D depth
      ctx.fillStyle = Colors.platformEdge;
      ctx.fillRect(x, y + size - 7, size, 7);

      // Top thick snow cap
      ctx.fillStyle = Colors.snowCap;
      ctx.fillRect(x, y, size, capHeight);

      // Soft scalloped snow overhang
      ctx.fillStyle = Colors.snowShadow;
      ctx.fillRect(x, y + capHeight - 3, size, 4);

      // Subtle icy facet highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.beginPath();
      ctx.moveTo(x + 4, y + capHeight + 4);
      ctx.lineTo(x + size * 0.45, y + capHeight + 4);
      ctx.lineTo(x + 4, y + size - 10);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(15, 41, 66, 0.4)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    }

    drawCrevasse(ctx, x, y, size, col, row) {
      // Deep chasm base
      const grad = ctx.createLinearGradient(x, y, x, y + size);
      grad.addColorStop(0, Colors.crevasseDeep);
      grad.addColorStop(0.5, "#0d2b45");
      grad.addColorStop(1, Colors.crevasseDeep);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, size, size);

      // Jagged glacial fissure glow inside
      const pulse = 0.75 + Math.sin(this.time * 2.2 + col + row) * 0.25;
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.45 * pulse).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + size * 0.18, y + size * 0.15);
      ctx.lineTo(x + size * 0.46, y + size * 0.48);
      ctx.lineTo(x + size * 0.34, y + size * 0.65);
      ctx.lineTo(x + size * 0.78, y + size * 0.86);
      ctx.stroke();

      // Icy rim edges
      ctx.strokeStyle = Colors.crevasseRim;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
      ctx.restore();
    }

    drawGoalBeacon(ctx, x, y, size) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      const pulse = 0.88 + Math.sin(this.time * 3.2) * 0.12;
      const r = size * 0.34 * pulse;

      ctx.fillStyle = Colors.goal;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = Colors.goalBorder;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = Colors.goalCore;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(4, size * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }

    drawBellowsTile(ctx, x, y, size) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      const r = size * 0.24;
      const puff = (this.time * 1.4) % 1;

      // Brass/amber vent ring
      ctx.fillStyle = "rgba(245, 158, 11, 0.2)";
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = Colors.bellows;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - r * 1.25, cy);
      ctx.lineTo(cx + r * 1.25, cy);
      ctx.stroke();

      // Subtle animated air puff ring
      ctx.strokeStyle = `rgba(254, 243, 199, ${(1 - puff) * 0.6})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.7 + puff * 0.9), 0, Math.PI * 2);
      ctx.stroke();
    }

    drawIceBlock(ctx, x, y, size, onGoal) {
      const pad = Math.max(6, Math.floor(size * 0.12));
      const w = size - pad * 2;
      const h = size - pad * 2;
      const bx = x + pad;
      const by = y + pad;

      // Block drop shadow
      ctx.fillStyle = "rgba(7, 24, 41, 0.25)";
      ctx.beginPath();
      ctx.roundRect(bx + 2, by + 4, w, h, 8);
      ctx.fill();

      // Ice crate body
      const grad = ctx.createLinearGradient(bx, by, bx + w, by + h);
      grad.addColorStop(0, onGoal ? Colors.blockOnGoal : Colors.block);
      grad.addColorStop(1, onGoal ? Colors.blockOnGoalShade : Colors.blockShade);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, h, 8);
      ctx.fill();

      // Top frost highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      ctx.beginPath();
      ctx.roundRect(bx + 4, by + 4, w - 8, Math.max(6, h * 0.22), 4);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, w, h, 8);
      ctx.stroke();
    }

    drawPlayer(ctx, cx, cy, size) {
      const bob = Math.sin(this.time * 4.2) * 2;
      const radius = size * 0.31;

      // Ground shadow
      ctx.fillStyle = "rgba(7, 24, 41, 0.28)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + radius * 0.85, radius * 0.8, radius * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Explorer suit halo / outer shell
      ctx.fillStyle = Colors.player;
      ctx.beginPath();
      ctx.arc(cx, cy + bob, radius, 0, Math.PI * 2);
      ctx.fill();

      // Visor / core
      ctx.fillStyle = Colors.playerCore;
      ctx.beginPath();
      ctx.arc(cx, cy + bob - radius * 0.08, radius * 0.56, 0, Math.PI * 2);
      ctx.fill();

      // Warm scarf/accent dot
      ctx.fillStyle = Colors.playerAccent;
      ctx.beginPath();
      ctx.arc(cx, cy + bob + radius * 0.52, radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSnowfall(ctx) {
      for (const flake of this.snowflakes) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flake.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawCanvasStatus(ctx, game) {
      if (!game.levelData) return;

      // Frosted header pill
      ctx.fillStyle = "rgba(10, 29, 55, 0.62)";
      ctx.beginPath();
      ctx.roundRect(16, 12, 430, 52, 10);
      ctx.fill();

      ctx.fillStyle = "rgba(244, 251, 255, 0.96)";
      ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(
        `Level ${game.levelData.id}: ${game.levelData.name}`,
        28,
        34
      );

      ctx.fillStyle = "rgba(186, 230, 253, 0.9)";
      ctx.font = '12.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(game.levelData.subtitle, 28, 53);
    }
  }

  global.Renderer = Renderer;
})(window);
