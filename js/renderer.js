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
      if (game.wind) {
        this.drawWindEffects(ctx, game.wind);
      }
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

      // Diegetic pressure gauge ring & numeric readout while active
      if (bState && (bState.pressure > 1 || bState.charging)) {
        const pressure = Math.round(bState.pressure);
        const pct = Math.max(0, Math.min(1, bState.pressure / 100));
        const gaugeR = size * 0.44;
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * pct;

        ctx.save();
        // Background track
        ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, gaugeR, 0, Math.PI * 2);
        ctx.stroke();

        // Active pressure arc
        ctx.strokeStyle =
          pressure >= 80 ? "#fde047" : pressure >= 45 ? "#fb923c" : "#38bdf8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, gaugeR, startAngle, endAngle);
        ctx.stroke();

        // Pressure percentage label above tile
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#071829";
        ctx.fillText(`${pressure}%`, cx + 1, y - 3);
        ctx.fillStyle = pressure >= 80 ? "#fde047" : "#f8fafc";
        ctx.fillText(`${pressure}%`, cx, y - 4);
        ctx.restore();
      }
    }

    getBoardMetrics(game) {
      const rows = game.grid.length;
      const cols = game.grid[0].length;
      const tileSize = Math.floor(
        Math.min((GAME_WIDTH - 110) / cols, (GAME_HEIGHT - 145) / rows)
      );
      const boardW = cols * tileSize;
      const boardH = rows * tileSize;
      const offsetX = Math.floor((GAME_WIDTH - boardW) / 2);
      const offsetY = Math.floor((GAME_HEIGHT - boardH) / 2) + 22;
      return { rows, cols, tileSize, boardW, boardH, offsetX, offsetY };
    }

    screenToGrid(x, y, game) {
      if (!game.grid || game.grid.length === 0) return null;
      const { rows, cols, tileSize, offsetX, offsetY } = this.getBoardMetrics(game);
      const col = Math.floor((x - offsetX) / tileSize);
      const row = Math.floor((y - offsetY) / tileSize);
      if (col < 0 || col >= cols || row < 0 || row >= rows) return null;
      return { col, row };
    }

    drawLevel(ctx, game) {
      const { grid, goals, blocks, bellows, airPuffs, player, hoveredCell, lastFeedback } = game;
      const { rows, cols, tileSize, boardW, boardH, offsetX, offsetY } = this.getBoardMetrics(game);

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
          } else if (tile === TileTypes.LEDGE) {
            this.drawExposedLedge(ctx, x, y, tileSize);
          } else if (tile === TileTypes.CREVASSE) {
            this.drawCrevasse(ctx, x, y, tileSize, c, r);
          } else if (tile === TileTypes.BRIDGE) {
            this.drawCrevasse(ctx, x, y, tileSize, c, r);
            this.drawIcyBridge(ctx, x, y, tileSize);
          } else {
            this.drawIceFloorTile(ctx, x, y, tileSize, (r + c) % 2 === 0);
            if (tile === TileTypes.BELLOWS) {
              const bState = bellows ? bellows.find((b) => b.col === c && b.row === r) : null;
              this.drawBellowsTile(ctx, x, y, tileSize, bState);
            } else if (tile === TileTypes.FORGE) {
              const heat = (game.forgeHeat && game.forgeHeat[`${c},${r}`]) || 20;
              const targetTemp = game.getTargetTemp ? game.getTargetTemp() : 250;
              this.drawForgeTile(ctx, x, y, tileSize, c, r, heat, targetTemp);
            }
          }
        }
      }

      // Draw connection conduits & traveling airflow pulses linking bellows to forge hearths
      if (bellows) {
        this.drawBellowsConnections(ctx, bellows, offsetX, offsetY, tileSize, game.airflowPulses);
      }

      // Draw interactive hover highlight
      if (hoveredCell && game.state.is(global.GlacierConstants.GameStates.PLAYING)) {
        const isBellows = Boolean(game.findBellows(hoveredCell.col, hoveredCell.row));
        const isAdjacent =
          player &&
          Math.abs(hoveredCell.col - player.col) + Math.abs(hoveredCell.row - player.row) === 1 &&
          !game.isWall(hoveredCell.col, hoveredCell.row);
        if (isBellows || isAdjacent) {
          const hx = offsetX + hoveredCell.col * tileSize;
          const hy = offsetY + hoveredCell.row * tileSize;
          ctx.save();
          ctx.strokeStyle = isBellows ? "#fbbf24" : "#38bdf8";
          ctx.fillStyle = isBellows ? "rgba(251, 191, 36, 0.16)" : "rgba(56, 189, 248, 0.16)";
          ctx.lineWidth = 2.5;
          ctx.fillRect(hx + 2, hy + 2, tileSize - 4, tileSize - 4);
          ctx.strokeRect(hx + 2, hy + 2, tileSize - 4, tileSize - 4);
          ctx.restore();
        }
      }

      // Draw goals (thermal beacons)
      for (const goal of goals) {
        const x = offsetX + goal.col * tileSize;
        const y = offsetY + goal.row * tileSize;
        this.drawGoalBeacon(ctx, x, y, tileSize);
      }

      // Draw air puff waves from bellows
      if (airPuffs) {
        for (const puff of airPuffs) {
          const px =
            offsetX + (puff.col + puff.dCol * (puff.progress * 1.9)) * tileSize + tileSize / 2;
          const py =
            offsetY + (puff.row + puff.dRow * (puff.progress * 1.9)) * tileSize + tileSize / 2;
          const alpha = (1 - puff.progress) * 0.75;
          ctx.save();
          ctx.strokeStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, py, tileSize * (0.14 + puff.progress * 0.24), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw lightweight physics gameplay tokens
      if (game.tokens && game.tokens.length > 0) {
        for (const token of game.tokens) {
          const tx = offsetX + token.col * tileSize;
          const ty = offsetY + token.row * tileSize;
          const r = tileSize * (token.radius || 0.22);

          // Soft shadow underneath token
          ctx.fillStyle = "rgba(7, 24, 41, 0.25)";
          ctx.beginPath();
          ctx.ellipse(tx, ty + r * 0.9, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();

          // Shimmering gold/cyan token disc
          const grad = ctx.createRadialGradient(tx - r * 0.3, ty - r * 0.3, 2, tx, ty, r);
          grad.addColorStop(0, "#fef9c3");
          grad.addColorStop(0.55, "#facc15");
          grad.addColorStop(1, "#ca8a04");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(tx, ty, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = "#fffbeb";
          ctx.lineWidth = 1.8;
          ctx.stroke();

          // Subtle center diamond emblem
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.moveTo(tx, ty - r * 0.45);
          ctx.lineTo(tx + r * 0.32, ty);
          ctx.lineTo(tx, ty + r * 0.45);
          ctx.lineTo(tx - r * 0.32, ty);
          ctx.closePath();
          ctx.fill();
        }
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

      // Draw shearing snow cornice hazards (Level 2+)
      if (game.cornices && game.cornices.length > 0) {
        this.drawSnowCornices(ctx, game.cornices, offsetX, offsetY, tileSize);
      }

      // Draw floating input feedback badge
      if (lastFeedback) {
        const fx = offsetX + lastFeedback.col * tileSize + tileSize / 2;
        const fy = offsetY + lastFeedback.row * tileSize - 6 - (0.75 - lastFeedback.timer) * 18;
        const alpha = Math.min(1, lastFeedback.timer * 2.2);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#071829";
        ctx.fillText(lastFeedback.text, fx + 1, fy + 1);
        ctx.fillStyle = "#fef08a";
        ctx.fillText(lastFeedback.text, fx, fy);
        ctx.restore();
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

      // Diegetic pressure gauge ring & numeric readout while active
      if (bState && (bState.pressure > 1 || bState.charging)) {
        const pressure = Math.round(bState.pressure);
        const pct = Math.max(0, Math.min(1, bState.pressure / 100));
        const gaugeR = size * 0.44;
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * pct;

        ctx.save();
        // Background track
        ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, gaugeR, 0, Math.PI * 2);
        ctx.stroke();

        // Active pressure arc
        ctx.strokeStyle =
          pressure >= 80 ? "#fde047" : pressure >= 45 ? "#fb923c" : "#38bdf8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, gaugeR, startAngle, endAngle);
        ctx.stroke();

        // Pressure percentage label above tile
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#071829";
        ctx.fillText(`${pressure}%`, cx + 1, y - 3);
        ctx.fillStyle = pressure >= 80 ? "#fde047" : "#f8fafc";
        ctx.fillText(`${pressure}%`, cx, y - 4);
        ctx.restore();
      }
    }

    drawIcyBridge(ctx, x, y, size) {
      const marginY = Math.max(6, Math.floor(size * 0.16));
      const bridgeH = size - marginY * 2;
      const by = y + marginY;

      // Translucent crystal ice deck
      const grad = ctx.createLinearGradient(x, by, x, by + bridgeH);
      grad.addColorStop(0, "#e0f2fe");
      grad.addColorStop(0.5, "#7dd3fc");
      grad.addColorStop(1, "#38bdf8");
      ctx.fillStyle = grad;
      ctx.fillRect(x, by, size, bridgeH);

      // Ice plank seams for readability
      ctx.strokeStyle = "rgba(12, 74, 110, 0.35)";
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 2; i += 1) {
        const px = x + (size / 3) * i;
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px, by + bridgeH);
        ctx.stroke();
      }

      // Top and bottom frosty side rails
      ctx.fillStyle = "#f0f9ff";
      ctx.fillRect(x, by - 2, size, 4);
      ctx.fillStyle = "#0369a1";
      ctx.fillRect(x, by + bridgeH - 2, size, 4);
    }

    drawExposedLedge(ctx, x, y, size) {
      // Exposed dark slate/alpine rock body
      ctx.fillStyle = "#3f4c5c";
      ctx.fillRect(x, y, size, size);

      // Stratified rocky face bands
      ctx.fillStyle = "#2d3748";
      ctx.fillRect(x, y + size * 0.45, size, size * 0.25);
      ctx.fillStyle = "#1e2631";
      ctx.fillRect(x, y + size - 8, size, 8);

      // Light snow dusting along top edge only (shows exposed stone)
      ctx.fillStyle = "#dbeafe";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + size, y);
      ctx.lineTo(x + size, y + size * 0.16);
      ctx.lineTo(x + size * 0.65, y + size * 0.24);
      ctx.lineTo(x + size * 0.35, y + size * 0.14);
      ctx.lineTo(x, y + size * 0.22);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    }

    drawForgeTile(ctx, x, y, size, col, row, temp = 20, targetTemp = 250) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      const heatPct = Math.max(0, Math.min(1, (temp - 20) / 980));
      const isMaintained = temp >= targetTemp;
      const boost = 1 + heatPct * 0.45;
      const flicker = (0.86 + Math.sin(this.time * (5.2 + heatPct * 4) + col * 2 + row) * 0.14) * boost;

      // Warm radial geothermal glow
      const glow = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.52 * boost);
      glow.addColorStop(0, `rgba(251, 146, 60, ${Math.min(1, 0.72 * flicker).toFixed(2)})`);
      glow.addColorStop(0.55, `rgba(234, 88, 12, ${Math.min(1, 0.36 * flicker).toFixed(2)})`);
      glow.addColorStop(1, "rgba(234, 88, 12, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x, y, size, size);

      // Circular stone forge hearth
      ctx.fillStyle = "#292524";
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isMaintained ? "#34d399" : heatPct > 0.25 ? "#fbbf24" : "#78716c";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Molten ember core
      ctx.fillStyle = heatPct > 0.75 ? "#fef08a" : "#f97316";
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.21 * Math.min(1.3, flicker), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = heatPct > 0.5 ? "#ffffff" : "#fde047";
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.1 * Math.min(1.35, flicker), 0, Math.PI * 2);
      ctx.fill();

      // Rising ember spark dot
      const sparkY = cy - ((this.time * (22 + heatPct * 38) + col * 9 + row * 5) % (size * 0.38));
      const sparkX = cx + Math.sin(this.time * 4 + col) * 5;
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, 2 + heatPct * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Numeric temperature readout above forge hearth
      const roundedTemp = Math.round(temp);
      ctx.save();
      ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#071829";
      ctx.fillText(`${roundedTemp}°C`, cx + 1, y + 10);
      ctx.fillStyle =
        heatPct >= 0.7 ? "#fde047" : heatPct >= 0.25 ? "#fdba74" : "#bae6fd";
      ctx.fillText(`${roundedTemp}°C`, cx, y + 9);
      ctx.restore();

      // Compact forge temperature meter bar at bottom of tile
      const barW = size - 14;
      const barX = x + 7;
      const barY = y + size - 8;
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(barX, barY, barW, 4);
      ctx.fillStyle =
        heatPct >= 0.7 ? "#fde047" : heatPct >= 0.25 ? "#fb923c" : "#38bdf8";
      ctx.fillRect(barX, barY, barW * Math.max(0.05, heatPct), 4);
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

    drawBellowsConnections(ctx, bellowsList, offsetX, offsetY, tileSize, airflowPulses = []) {
      for (const b of bellowsList) {
        const targets = b.connections || (b.connectionTo ? [b.connectionTo] : []);
        const aligned = b.direction === b.targetDirection;
        const x1 = offsetX + b.col * tileSize + tileSize / 2;
        const y1 = offsetY + b.row * tileSize + tileSize / 2;

        for (const target of targets) {
          const x2 = offsetX + target.col * tileSize + tileSize / 2;
          const y2 = offsetY + target.row * tileSize + tileSize / 2;

          ctx.save();
          ctx.strokeStyle = aligned
            ? "rgba(251, 191, 36, 0.75)"
            : "rgba(148, 163, 184, 0.42)";
          ctx.lineWidth = aligned ? 3.5 : 2;
          ctx.setLineDash(aligned ? [8, 6] : [5, 7]);
          ctx.lineDashOffset = aligned ? -this.time * 28 : 0;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Directional flow chevron at midpoint
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const ang = Math.atan2(y2 - y1, x2 - x1);
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          ctx.strokeStyle = aligned ? "#fde047" : "#94a3b8";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-6, -5);
          ctx.lineTo(4, 0);
          ctx.lineTo(-6, 5);
          ctx.stroke();
          ctx.restore();

          // Anchor connection rivet dots at both ends
          for (const [ax, ay] of [[x1, y1], [x2, y2]]) {
            ctx.fillStyle = aligned ? "#fde047" : "#94a3b8";
            ctx.beginPath();
            ctx.arc(ax, ay, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Draw traveling compressed-air pulse packets
      for (const pulse of airflowPulses) {
        const x1 = offsetX + pulse.fromCol * tileSize + tileSize / 2;
        const y1 = offsetY + pulse.fromRow * tileSize + tileSize / 2;
        const x2 = offsetX + pulse.toCol * tileSize + tileSize / 2;
        const y2 = offsetY + pulse.toRow * tileSize + tileSize / 2;
        const px = x1 + (x2 - x1) * pulse.progress;
        const py = y1 + (y2 - y1) * pulse.progress;
        const strength = pulse.pressure / 100;
        const radius = 6 + strength * 8;

        ctx.save();
        const grad = ctx.createRadialGradient(px, py, 2, px, py, radius * 1.6);
        grad.addColorStop(0, strength >= 0.8 ? "#fef08a" : "#e0f2fe");
        grad.addColorStop(0.6, strength >= 0.8 ? "rgba(251, 146, 60, 0.75)" : "rgba(56, 189, 248, 0.65)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawBellowsTile(ctx, x, y, size, bState) {
      const cx = x + size / 2;
      const cy = y + size / 2;
      const compression = bState ? bState.compression : 0;
      const direction = bState ? bState.direction : 0;
      const aligned = bState ? bState.direction === bState.targetDirection : false;
      const angle = direction * (Math.PI / 2);
      const r = size * (0.28 - compression * 0.08);
      const puff = (this.time * 1.4) % 1;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Anchor plate / frame base
      ctx.fillStyle = "#3b2f2f";
      ctx.beginPath();
      ctx.roundRect(-size * 0.34, -size * 0.28, size * 0.56, size * 0.56, 6);
      ctx.fill();
      ctx.strokeStyle = aligned ? "#fde047" : "#b45309";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Accordion-pleated air bladder (compresses horizontally toward nozzle)
      const bladderW = size * 0.42 * (1 - compression * 0.35);
      ctx.fillStyle = compression > 0.1 ? "#fbbf24" : "#d97706";
      ctx.beginPath();
      ctx.ellipse(-size * 0.08, 0, bladderW * 0.55, r * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Brass directional nozzle pointing along +X (rotated by angle)
      ctx.fillStyle = aligned ? "#fde047" : "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(size * 0.12, -size * 0.12);
      ctx.lineTo(size * 0.38, -size * 0.06);
      ctx.lineTo(size * 0.38, size * 0.06);
      ctx.lineTo(size * 0.12, size * 0.12);
      ctx.closePath();
      ctx.fill();

      // Alignment chevron glow ahead of nozzle
      ctx.strokeStyle = aligned
        ? `rgba(254, 240, 138, ${(0.55 + (1 - puff) * 0.45).toFixed(2)})`
        : "rgba(186, 230, 253, 0.55)";
      ctx.lineWidth = 2;
      const tipX = size * 0.42 + puff * 6;
      ctx.beginPath();
      ctx.moveTo(tipX - 5, -5);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(tipX - 5, 5);
      ctx.stroke();

      ctx.restore();

      // Diegetic pressure gauge ring & numeric readout while active
      if (bState && (bState.pressure > 1 || bState.charging)) {
        const pressure = Math.round(bState.pressure);
        const pct = Math.max(0, Math.min(1, bState.pressure / 100));
        const gaugeR = size * 0.44;
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * pct;

        ctx.save();
        // Background track
        ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, gaugeR, 0, Math.PI * 2);
        ctx.stroke();

        // Active pressure arc
        ctx.strokeStyle =
          pressure >= 80 ? "#fde047" : pressure >= 45 ? "#fb923c" : "#38bdf8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, gaugeR, startAngle, endAngle);
        ctx.stroke();

        // Pressure percentage label above tile
        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "#071829";
        ctx.fillText(`${pressure}%`, cx + 1, y - 3);
        ctx.fillStyle = pressure >= 80 ? "#fde047" : "#f8fafc";
        ctx.fillText(`${pressure}%`, cx, y - 4);
        ctx.restore();
      }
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

    drawSnowCornices(ctx, cornices, offsetX, offsetY, tileSize) {
      for (const c of cornices) {
        const x = offsetX + c.col * tileSize;
        const y = offsetY + c.row * tileSize;
        const cx = x + tileSize / 2;
        const isWarn = c.phase === "WARNING";
        const isCollapse = c.phase === "COLLAPSING";
        const shake = isWarn ? Math.sin(this.time * 42 + c.col) * 2.5 : 0;

        ctx.save();
        // Overhanging snow cornice lip
        ctx.fillStyle = isWarn ? "#fef9c3" : "#f0f9ff";
        ctx.beginPath();
        ctx.roundRect(x + 2 + shake, y + 2, tileSize - 4, tileSize * 0.34, 6);
        ctx.fill();

        if (isWarn) {
          // Cracks & amber warning triangle
          ctx.strokeStyle = "#b45309";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - 8 + shake, y + 4);
          ctx.lineTo(cx - 2 + shake, y + tileSize * 0.25);
          ctx.lineTo(cx + 6 + shake, y + tileSize * 0.12);
          ctx.stroke();

          const pulse = 0.7 + Math.sin(this.time * 14) * 0.3;
          ctx.globalAlpha = pulse;
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.moveTo(cx, y - 14);
          ctx.lineTo(cx - 9, y + 2);
          ctx.lineTo(cx + 9, y + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#0f172a";
          ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = "center";
          ctx.fillText("!", cx, y - 1);
        } else if (isCollapse) {
          // Falling snow avalanche debris plunging downward
          const dropY = y + tileSize * 0.25 + c.collapseProgress * tileSize * 2.1;
          const alpha = 1 - c.collapseProgress * 0.7;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = "#e0f2fe";
          for (let i = -1; i <= 1; i += 1) {
            ctx.beginPath();
            ctx.arc(cx + i * 11, dropY + Math.abs(i) * 6, 7 - c.collapseProgress * 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    drawWindEffects(ctx, wind) {
      const dir = wind.direction;
      const isWarning = wind.phase === "WARNING";
      const isGusting = wind.phase === "GUSTING";

      // Sweeping horizontal wind streaks across the alpine icefield
      if (isWarning || isGusting) {
        const count = isGusting ? 18 : 7;
        const speed = isGusting ? 620 : 220;
        ctx.save();
        ctx.strokeStyle = isGusting
          ? "rgba(224, 242, 254, 0.55)"
          : "rgba(186, 230, 253, 0.28)";
        ctx.lineWidth = isGusting ? 2.2 : 1.4;
        for (let i = 0; i < count; i += 1) {
          const baseY = 90 + ((i * 31) % (GAME_HEIGHT - 160));
          const len = isGusting ? 65 + (i % 4) * 28 : 38;
          const rawX = ((this.time * speed + i * 113) % (GAME_WIDTH + len * 2)) - len;
          const x = dir > 0 ? rawX : GAME_WIDTH - rawX;
          ctx.beginPath();
          ctx.moveTo(x, baseY);
          ctx.lineTo(x + dir * len, baseY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Diegetic wind indicator badge in top-right corner
      const bx = GAME_WIDTH - 196;
      const by = 12;
      const bw = 180;
      const bh = 44;
      const pct = Math.max(0, Math.min(1, wind.timer / (wind.duration || 1)));

      ctx.save();
      ctx.fillStyle = isGusting
        ? "rgba(14, 116, 144, 0.85)"
        : isWarning
          ? "rgba(180, 83, 9, 0.82)"
          : "rgba(10, 29, 55, 0.62)";
      ctx.strokeStyle = isGusting
        ? "#7dd3fc"
        : isWarning
          ? "#fde047"
          : "rgba(125, 211, 252, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.stroke();

      const arrow = dir > 0 ? "→" : "←";
      const label = isGusting
        ? `GUSTING ${arrow}`
        : isWarning
          ? `WIND WARN ${arrow}`
          : `Wind Calm ${arrow}`;

      ctx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = isWarning ? "#fef08a" : "#f0f9ff";
      ctx.fillText(label, bx + bw / 2, by + 20);

      // Phase countdown bar
      ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
      ctx.fillRect(bx + 14, by + 30, bw - 28, 5);
      ctx.fillStyle = isGusting ? "#38bdf8" : isWarning ? "#fde047" : "#94a3b8";
      ctx.fillRect(bx + 14, by + 30, (bw - 28) * pct, 5);
      ctx.restore();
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

      // Step-by-step tutorial banner (Level 1) or sustained-heat challenge bar (Level 2+)
      if (game.getTutorialStep) {
        const tut = game.getTutorialStep();
        if (tut) {
          const bw = GAME_WIDTH - 64;
          const bx = 32;
          const by = GAME_HEIGHT - 48;
          ctx.save();
          ctx.fillStyle = "rgba(10, 29, 55, 0.86)";
          ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, 36, 8);
          ctx.fill();
          ctx.stroke();

          ctx.font = '600 12.5px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = "center";
          ctx.fillStyle = "#e0f2fe";
          ctx.fillText(`Step ${tut.step}/${tut.total}: ${tut.text}`, GAME_WIDTH / 2, by + 18);

          // Hold-duration progress bar inside banner
          if (game.levelData && game.levelData.holdDuration) {
            const pct = Math.max(0, Math.min(1, (game.hearthHoldTimer || 0) / game.levelData.holdDuration));
            const pbX = bx + 16;
            const pbY = by + 26;
            const pbW = bw - 32;
            ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
            ctx.fillRect(pbX, pbY, pbW, 5);
            ctx.fillStyle = pct >= 1 ? "#34d399" : "#38bdf8";
            ctx.fillRect(pbX, pbY, pbW * pct, 5);
          }
          ctx.restore();
        } else if (game.levelData && game.levelData.holdDuration) {
          const { heatedCount, totalHearths, targetTemp } = game.getHearthStatus();
          const hold = game.hearthHoldTimer || 0;
          const dur = game.levelData.holdDuration;
          const pct = Math.max(0, Math.min(1, hold / dur));
          const bw = GAME_WIDTH - 64;
          const bx = 32;
          const by = GAME_HEIGHT - 48;

          ctx.save();
          ctx.fillStyle = "rgba(10, 29, 55, 0.86)";
          ctx.strokeStyle = heatedCount === totalHearths ? "#34d399" : "rgba(251, 146, 60, 0.7)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, 36, 8);
          ctx.fill();
          ctx.stroke();

          ctx.font = '600 12.5px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = "center";
          ctx.fillStyle = heatedCount === totalHearths ? "#a7f3d0" : "#fed7aa";
          ctx.fillText(
            `Hold all ${totalHearths} hearths ≥ ${targetTemp}°C: ${heatedCount}/${totalHearths} lit  •  ${hold.toFixed(1)}s / ${dur.toFixed(1)}s`,
            GAME_WIDTH / 2,
            by + 18
          );

          const pbX = bx + 16;
          const pbY = by + 26;
          const pbW = bw - 32;
          ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
          ctx.fillRect(pbX, pbY, pbW, 5);
          ctx.fillStyle = pct >= 1 ? "#34d399" : heatedCount === totalHearths ? "#fde047" : "#fb923c";
          ctx.fillRect(pbX, pbY, pbW * pct, 5);
          ctx.restore();
        }
      }
    }
  }

  global.Renderer = Renderer;
})(window);
