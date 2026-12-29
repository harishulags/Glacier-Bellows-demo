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
      this.airflowPulses = []; // Traveling compressed-air packets along bellows->forge pathways
      this.forgeHeat = {};     // Keyed by "col,row" -> 0..1000 °C heat level stoked by airflow
      this.tokens = [];        // Lightweight physics tokens affected by gravity, wind & bellows
      this.cornices = [];      // Shearing snow cornice hazards (active in Level 2 only)
      this.wind = {
        phase: "CALM",         // CALM | WARNING | GUSTING
        direction: 1,          // 1 = East (→), -1 = West (←)
        timer: 4.5,
        duration: 4.5,
        strength: 0,
      };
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
      this.airflowPulses = [];
      this.forgeHeat = {};
      this.tokens = (this.levelData.tokens || []).map((t) => ({
        col: t.col,
        row: t.row,
        vx: 0,
        vy: 0,
        radius: 0.22,
        onGround: false,
      }));
      this.cornices = (this.levelData.snowCornices || []).map((c) => ({
        col: c.col,
        row: c.row,
        phase: "IDLE",         // IDLE | WARNING | COLLAPSING | RESETTING
        timer: 3.5 + (c.delay || 0),
        duration: 3.5 + (c.delay || 0),
        collapseProgress: 0,
      }));
      this.tutorialFiredAir = false;
      this.hearthHoldTimer = 0; // Seconds all linked hearths have stayed >= targetTemp
      this.levelTimer = this.levelData.timeLimit || 90;
      this.failReason = "";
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
            const connections = config
              ? config.connections || (config.connectionTo ? [config.connectionTo] : [])
              : [];
            this.bellows.push({
              col: c,
              row: r,
              direction: config ? config.direction : 0,
              targetDirection: config ? config.targetDirection : 0,
              connections,
              connectionTo: connections[0] || null,
              compression: 0,      // 0 = relaxed, 1 = fully compressed
              pressure: 0,         // 0..100 numeric pressure value
              phase: "IDLE",       // IDLE | COMPRESSING | PRESSURIZED | RELEASING | RECOVERING
              charging: false,
              cooldown: 0,
            });
            return TileTypes.BELLOWS;
          }
          if (cell === TileTypes.FORGE) {
            this.forgeHeat[`${c},${r}`] = 20; // Ambient glacier temperature (°C)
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
      const target = bellows || this.getNearestBellows();
      if (!target || !this.state.is(GameStates.PLAYING)) return;
      target.charging = true;
      target.phase = target.pressure >= 80 ? "PRESSURIZED" : "COMPRESSING";
      this.notifyHud();
    }

    releaseCompressBellows(bellows) {
      const target = bellows || this.getNearestBellows();
      if (!target || !this.state.is(GameStates.PLAYING)) return;
      const releasePressure = Math.max(25, Math.round(target.pressure));
      target.charging = false;
      target.phase = "RELEASING";
      this.triggerBellowsGust(target, releasePressure);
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
      if (global.GlacierAudio) global.GlacierAudio.playRotate();
      const aligned = bellows.direction === bellows.targetDirection;
      this.lastFeedback = {
        text: aligned ? "Aligned!" : "Rotated",
        col: bellows.col,
        row: bellows.row,
        timer: 0.65,
      };
      this.notifyHud();
    }

    triggerBellowsGust(targetBellows = null, releasePressure = 60) {
      if (!this.state.is(GameStates.PLAYING)) return;
      const bellows = targetBellows || this.getNearestBellows();
      if (!bellows) return;

      bellows.compression = Math.max(bellows.compression, releasePressure / 100);
      bellows.pressure = releasePressure;
      bellows.cooldown = 0.28;
      bellows.phase = "RELEASING";
      if (global.GlacierAudio) global.GlacierAudio.playBellowsGust(releasePressure);

      // Higher pressure grants longer airflow push range (1..3 tiles)
      const reach = releasePressure >= 80 ? 3 : releasePressure >= 45 ? 2 : 1;
      const dir = this.getDirectionVector(bellows.direction);
      const aligned = bellows.direction === bellows.targetDirection;

      this.airPuffs.push({
        col: bellows.col,
        row: bellows.row,
        dCol: dir.dCol,
        dRow: dir.dRow,
        progress: 0,
        power: releasePressure / 100,
      });

      // If connected to linked forge hearths and aligned, send compressed air to all of them
      if (bellows.connections && bellows.connections.length > 0 && aligned) {
        this.tutorialFiredAir = true;
        const shareFactor = bellows.connections.length > 1 ? 0.8 : 1;
        for (const target of bellows.connections) {
          this.airflowPulses.push({
            fromCol: bellows.col,
            fromRow: bellows.row,
            toCol: target.col,
            toRow: target.row,
            progress: 0,
            pressure: Math.round(releasePressure * shareFactor),
            speed: 1.05 + (releasePressure / 100) * 1.15,
          });
        }
      }

      let pushedAny = false;
      for (let step = 1; step <= reach; step += 1) {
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

      // Push lightweight gameplay tokens along the bellows airflow vector
      for (const token of this.tokens) {
        const dx = token.col - (bellows.col + 0.5);
        const dy = token.row - (bellows.row + 0.5);
        const dist = Math.hypot(dx, dy);
        if (dist < reach + 1.4) {
          const strength = (releasePressure / 100) * 6.5;
          token.vx += dir.dCol * strength;
          token.vy += dir.dRow * strength - 1.4; // Slight upward lift on gust
          token.onGround = false;
        }
      }

      this.moves += 1;
      this.lastFeedback = {
        text: pushedAny
          ? `Gust! (${releasePressure}%)`
          : aligned
            ? `Airflow → Forge! (${releasePressure}%)`
            : `Air Puff (${releasePressure}%)`,
        col: bellows.col,
        row: bellows.row,
        timer: 0.9,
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
      // Push lightweight gameplay tokens along the bellows airflow vector
      for (const token of this.tokens) {
        const dx = token.col - (bellows.col + 0.5);
        const dy = token.row - (bellows.row + 0.5);
        const dist = Math.hypot(dx, dy);
        if (dist < reach + 1.4) {
          const strength = (releasePressure / 100) * 6.5;
          token.vx += dir.dCol * strength;
          token.vy += dir.dRow * strength - 1.4; // Slight upward lift on gust
          token.onGround = false;
        }
      }

      this.moves += 1;

      if (this.checkWin()) {
        const isLastLevel = this.levelIndex === this.levels.length - 1;
        this.state.set(isLastLevel ? GameStates.GAME_COMPLETE : GameStates.LEVEL_COMPLETE);
      }

      this.notifyHud();
    }

    isSolidPlatform(col, row) {
      if (row < 0 || row >= this.grid.length || col < 0 || col >= this.grid[0].length) {
        return true;
      }
      const tile = this.grid[row][col];
      return tile === TileTypes.WALL || tile === TileTypes.LEDGE;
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

      // Update bellows air bladder compression states & pressure values
      let pressureChanged = false;
      for (const b of this.bellows) {
        const prevRounded = Math.round(b.pressure);
        if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - dt);

        if (b.charging) {
          b.compression = Math.min(1, b.compression + dt * 1.15);
          b.pressure = Math.min(100, b.pressure + dt * 115);
          b.phase = b.pressure >= 80 ? "PRESSURIZED" : "COMPRESSING";
        } else if (b.cooldown > 0) {
          b.phase = "RELEASING";
          b.compression = Math.max(0, b.compression - dt * 2.2);
          b.pressure = Math.max(0, b.pressure - dt * 240);
        } else if (b.compression > 0.01 || b.pressure > 0.5) {
          b.phase = "RECOVERING";
          b.compression = Math.max(0, b.compression - dt * 1.8);
          b.pressure = Math.max(0, b.pressure - dt * 140);
        } else {
          b.compression = 0;
          b.pressure = 0;
          b.phase = "IDLE";
        }

        if (Math.round(b.pressure) !== prevRounded) {
          pressureChanged = true;
        }
      }
      if (pressureChanged) this.notifyHud();

      // Update shearing snow cornice hazards (warning & collapse cycles; Level 2+)
      for (const c of this.cornices) {
        c.timer -= dt;
        if (c.phase === "COLLAPSING") {
          c.collapseProgress = Math.min(1, 1 - c.timer / c.duration);
        } else {
          c.collapseProgress = 0;
        }

        if (c.timer <= 0) {
          if (c.phase === "IDLE") {
            c.phase = "WARNING";
            c.duration = 2.2;
            c.timer = 2.2;
          } else if (c.phase === "WARNING") {
            c.phase = "COLLAPSING";
            c.duration = 0.9;
            c.timer = 0.9;
            if (global.GlacierAudio) global.GlacierAudio.playCorniceCrack();
            // Apply downward shear force to nearby tokens & chill nearby forge hearths
            for (const token of this.tokens) {
              if (Math.abs(token.col - (c.col + 0.5)) < 1.3 && token.row >= c.row && token.row < c.row + 3) {
                token.vy += 4.5;
                token.vx += (Math.random() - 0.5) * 2.2;
                token.onGround = false;
              }
            }
            for (const key of Object.keys(this.forgeHeat)) {
              const [fc, fr] = key.split(",").map(Number);
              if (Math.abs(fc - c.col) <= 2 && fr >= c.row && fr <= c.row + 2) {
                this.forgeHeat[key] = Math.max(20, this.forgeHeat[key] - 18);
              }
            }
            this.lastFeedback = {
              text: "Cornice Shear!",
              col: c.col,
              row: c.row,
              timer: 0.75,
            };
          } else if (c.phase === "COLLAPSING") {
            c.phase = "RESETTING";
            c.duration = 2.5;
            c.timer = 2.5;
          } else {
            c.phase = "IDLE";
            c.duration = 4.5;
            c.timer = 4.5;
          }
        }
      }

      // Update periodic alpine wind gust cycle (CALM -> WARNING -> GUSTING)
      const windScale = (this.levelData && this.levelData.windCycleScale) || 1.0;
      this.wind.timer -= dt;
      if (this.wind.timer <= 0) {
        if (this.wind.phase === "CALM") {
          this.wind.phase = "WARNING";
          this.wind.duration = 2.0 * windScale;
          this.wind.timer = this.wind.duration;
          this.wind.strength = 0.25;
        } else if (this.wind.phase === "WARNING") {
          this.wind.phase = "GUSTING";
          this.wind.duration = 2.2 * windScale;
          this.wind.timer = this.wind.duration;
          this.wind.strength = 1.0;
        } else {
          this.wind.phase = "CALM";
          this.wind.duration = 4.5 * windScale;
          this.wind.timer = this.wind.duration;
          this.wind.strength = 0;
          this.wind.direction *= -1; // Alternate East / West gusts
        }
      }

      // Physics update for lightweight gameplay tokens (gravity, wind gusts, platform/ledge collisions)
      const gravity = 7.5;
      const windX =
        this.wind.phase === "GUSTING"
          ? this.wind.direction * 6.8
          : this.wind.phase === "WARNING"
            ? this.wind.direction * 1.1
            : Math.sin(performance.now() * 0.0008) * 0.4;
      for (const token of this.tokens) {
        token.vy += gravity * dt;
        token.vx += (token.onGround ? 0 : windX) * dt;
        token.vx *= Math.pow(token.onGround ? 0.08 : 0.72, dt);

        const nextCol = token.col + token.vx * dt;
        const rowCheck = Math.floor(token.row);
        if (
          this.isSolidPlatform(Math.floor(nextCol - token.radius), rowCheck) ||
          this.isSolidPlatform(Math.floor(nextCol + token.radius), rowCheck)
        ) {
          token.vx *= -0.45;
        } else {
          token.col = nextCol;
        }

        const nextRow = token.row + token.vy * dt;
        const colCheck = Math.floor(token.col);
        if (token.vy > 0 && this.isSolidPlatform(colCheck, Math.floor(nextRow + token.radius))) {
          token.row = Math.floor(nextRow + token.radius) - token.radius;
          token.vy = Math.abs(token.vy) > 1.2 ? -token.vy * 0.35 : 0;
          token.onGround = token.vy === 0;
        } else if (token.vy < 0 && this.isSolidPlatform(colCheck, Math.floor(nextRow - token.radius))) {
          token.row = Math.floor(nextRow - token.radius) + 1 + token.radius;
          token.vy *= -0.35;
        } else {
          token.row = nextRow;
          token.onGround = false;
        }
      }

      // Update active air puff wave particles
      for (let i = this.airPuffs.length - 1; i >= 0; i -= 1) {
        this.airPuffs[i].progress += dt * 2.6;
        if (this.airPuffs[i].progress >= 1) {
          this.airPuffs.splice(i, 1);
        }
      }

      // Update traveling airflow pulses along bellows -> forge pathways
      for (let i = this.airflowPulses.length - 1; i >= 0; i -= 1) {
        const pulse = this.airflowPulses[i];
        pulse.progress += dt * pulse.speed;
        if (pulse.progress >= 1) {
          const key = `${pulse.toCol},${pulse.toRow}`;
          const prevTemp = this.forgeHeat[key] !== undefined ? this.forgeHeat[key] : 20;
          const gain = Math.round(pulse.pressure * 4.5); // Up to +450°C at full pressure
          this.forgeHeat[key] = Math.min(1000, prevTemp + gain);
          if (global.GlacierAudio) global.GlacierAudio.playForgeHeat();
          this.lastFeedback = {
            text: `Forge +${gain}°C`,
            col: pulse.toCol,
            row: pulse.toRow,
            timer: 0.9,
          };
          this.airflowPulses.splice(i, 1);
          this.notifyHud();
        }
      }

      // Gradually cool forge hearths toward ambient (20°C) when airflow is insufficient
      const coolingRate = (this.levelData && this.levelData.coolingRate) || 32;
      let tempChanged = false;
      for (const key of Object.keys(this.forgeHeat)) {
        const prevRounded = Math.round(this.forgeHeat[key]);
        if (this.forgeHeat[key] > 20) {
          this.forgeHeat[key] = Math.max(20, this.forgeHeat[key] - dt * coolingRate);
        }
        if (Math.round(this.forgeHeat[key]) !== prevRounded) {
          tempChanged = true;
        }
      }
      if (tempChanged) this.notifyHud();

      // Track level countdown timer & lose condition (LEVEL_FAILED)
      if (this.state.is(GameStates.PLAYING) && this.levelTimer > 0) {
        this.levelTimer = Math.max(0, this.levelTimer - dt);
        if (this.levelTimer === 0) {
          this.failReason = "Time expired before all linked hearths were sustained.";
          this.state.set(GameStates.LEVEL_FAILED);
          this.notifyHud();
          return;
        }
      }

      // Track hold-duration objective when all linked hearths are maintained >= targetTemp
      if (this.state.is(GameStates.PLAYING) && this.levelData && this.levelData.holdDuration) {
        const { heatedCount, totalHearths } = this.getHearthStatus();
        if (totalHearths > 0 && heatedCount === totalHearths) {
          this.hearthHoldTimer = Math.min(
            this.levelData.holdDuration,
            this.hearthHoldTimer + dt
          );
          if (this.hearthHoldTimer >= this.levelData.holdDuration) {
            const isLastLevel = this.levelIndex === this.levels.length - 1;
            this.state.set(isLastLevel ? GameStates.GAME_COMPLETE : GameStates.LEVEL_COMPLETE);
            this.notifyHud();
          }
        } else if (this.hearthHoldTimer > 0) {
          this.hearthHoldTimer = Math.max(0, this.hearthHoldTimer - dt * 0.5);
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

    getTutorialStep() {
      if (!this.levelData || !this.levelData.isTutorial) return null;
      const b = this.getNearestBellows();
      const aligned = b && b.direction === b.targetDirection;
      const { heatedCount, totalHearths, targetTemp } = this.getHearthStatus();

      if (!aligned) {
        return {
          step: 1,
          total: 4,
          text: "Press Q or Right-Click the bellows to align airflow East (→) toward the forge.",
        };
      }
      if (!this.tutorialFiredAir) {
        return {
          step: 2,
          total: 4,
          text: "Hold Space / E (or Left-Click the bellows) to compress the air bladder, then release!",
        };
      }
      if (heatedCount < totalHearths) {
        return {
          step: 3,
          total: 4,
          text: `Pump the bellows to heat all linked hearths to ${targetTemp}°C (${heatedCount}/${totalHearths}).`,
        };
      }
      if (heatedCount < totalHearths) {
        return {
          step: 3,
          total: 4,
          text: `Pump the bellows to heat all linked hearths to ${targetTemp}°C (${heatedCount}/${totalHearths}).`,
        };
      }
      if (this.levelData.holdDuration) {
        const remaining = Math.max(0, this.levelData.holdDuration - this.hearthHoldTimer).toFixed(1);
        return {
          step: 4,
          total: 4,
          text: `Maintain both hearths ≥ ${targetTemp}°C! Hold steady for ${remaining}s more.`,
        };
      }
      return {
        step: 4,
        total: 4,
        text: "Great! Now push the ice block across the icy bridge onto the green thermal beacon.",
      };
    }

    getTargetTemp() {
      return (this.levelData && this.levelData.targetTemp) || 250;
    }

    getHearthStatus() {
      const targetTemp = this.getTargetTemp();
      const temps = Object.values(this.forgeHeat);
      const heatedCount = temps.filter((t) => t >= targetTemp).length;
      return { heatedCount, totalHearths: temps.length, targetTemp };
    }

    notifyHud() {
      const primaryBellows = this.getNearestBellows();
      const temps = Object.values(this.forgeHeat);
      const maxForgeTemp = temps.length > 0 ? Math.round(Math.max(...temps)) : 20;
      const { heatedCount, totalHearths, targetTemp } = this.getHearthStatus();
      const aligned = primaryBellows
        ? primaryBellows.direction === primaryBellows.targetDirection
        : false;
      const airflowStatus =
        this.airflowPulses.length > 0
          ? "FLOWING"
          : aligned
            ? "ALIGNED"
            : "MISALIGNED";

      this.onHudUpdate({
        levelNumber: this.levelIndex + 1,
        totalLevels: this.levels.length,
        moves: this.moves,
        timeRemaining: Math.ceil(this.levelTimer || 0),
        pressure: primaryBellows ? Math.round(primaryBellows.pressure) : 0,
        bellowsPhase: primaryBellows ? primaryBellows.phase : "IDLE",
        airflowStatus,
        aligned,
        forgeTemp: maxForgeTemp,
        heatedCount,
        totalHearths,
        targetTemp,
        objective: this.levelData ? this.levelData.subtitle : "",
        state: this.state.get(),
      });
    }
  }

  global.GlacierGame = GlacierGame;
})(window);
