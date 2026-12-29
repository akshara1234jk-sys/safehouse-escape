import { createInitialState, GAME_STATES } from './state.js';
import { LEVELS, ROOMS } from './levels.js';
import { Player } from './player.js';
import { getPlayerBounds, rectsOverlap, resolveSolidCollisions } from './collision.js';
import { buildBuildingMap } from './map.js';
import { updateGuardAI, isPlayerInVisionCone } from './guard.js';

const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;
const MAX_DELTA_SECONDS = 0.1;

export class GameEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStatusChange = callbacks.onStatusChange || (() => {});
    this.onTimerChange = callbacks.onTimerChange || (() => {});

    this.state = createInitialState();
    this.rafId = null;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.lastReportedSecond = -1;
    this.running = false;
    this.audioCtx = null;

    this.buttons = [];
    this.hoveredButtonId = null;
    this.dustMotes = this.createDustMotes(30);
    this.keys = new Set();
    this.player = new Player(90, 360);
    this.map = null;
    this.solids = [];
    this.interactables = [];
    this.guards = [];
    this.cameras = [];
    this.lasers = [];
    this.movingHazards = [];
    this.lockedDoors = [];
    this.activePrompt = null;
    this.hasKey = false;

    this.handleResize = this.handleResize.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.loop = this.loop.bind(this);
  }

  createDustMotes(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random() * BASE_WIDTH,
      y: Math.random() * 380,
      radius: 1 + Math.random() * 1.8,
      speedX: (Math.random() - 0.5) * 14,
      speedY: 6 + Math.random() * 10,
      alpha: 0.12 + Math.random() * 0.25,
    }));
  }

  playSfx(type = 'click') {
    if (!this.state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      if (type === 'pickup') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (type === 'switch') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.setValueAtTime(520, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'victory') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.1);
        osc.frequency.setValueAtTime(659, now + 0.2);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.28);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.32);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        osc.start(now);
        osc.stop(now + 0.07);
      }
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  playUiClick() {
    this.playSfx('click');
  }

  saveBestScore(levelId, score) {
    try {
      const key = `safehouse-escape-best-${levelId}`;
      const prev = Number(localStorage.getItem(key) || 0);
      if (score > prev) {
        localStorage.setItem(key, String(score));
        return score;
      }
      return prev;
    } catch {
      return score;
    }
  }

  toggleSound() {
    this.state.soundEnabled = !this.state.soundEnabled;
    this.buttons = this.buildButtonsForState(this.state.phase);
    if (this.state.soundEnabled) {
      this.playUiClick();
    }
  }

  start() {
    if (this.running) return;
    this.running = true;

    this.setState(GAME_STATES.MENU);
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setState(nextPhase) {
    this.state.phase = nextPhase;
    this.hoveredButtonId = null;
    this.buttons = this.buildButtonsForState(nextPhase);
    this.updateStatus();
  }

  startLevel(levelId) {
    const level = ROOMS[levelId] || LEVELS[0];
    this.state.currentRoom = level.id;
    this.state.timeLimitSeconds = level.timeLimitSeconds;
    this.state.timerSeconds = 0;
    this.state.inventory = [];
    this.state.score = 0;
    this.state.detectionStatus = 'UNSEEN';
    this.lastReportedSecond = -1;
    this.hasKey = false;
    this.activePrompt = null;
    this.alertingGuards = 0;
    this.bestScore = 0;
    this.setupRoomEntities();
    this.player.reset(this.map.spawn.x, this.map.spawn.y);
    this.onTimerChange(0);
    this.setState(GAME_STATES.PLAYING);
  }

  setupRoomEntities() {
    this.map = buildBuildingMap(this.state.currentRoom);
    this.lockedDoors = this.map.lockedDoors || [];
    this.cameras = this.map.cameras || [];
    this.lasers = this.map.lasers || [];
    this.movingHazards = this.map.movingHazards || [];
    this.solids = [...this.map.walls, ...this.map.furniture, ...this.lockedDoors.filter((d) => !d.open)];
    this.interactables = this.map.interactables;
    this.guards = this.map.guards;
  }

  buildButtonsForState(phase) {
    const cx = BASE_WIDTH / 2;
    const soundButton = {
      id: 'sound',
      label: this.state.soundEnabled ? 'SOUND: ON' : 'SOUND: OFF',
      x: BASE_WIDTH - 146,
      y: 22,
      w: 122,
      h: 34,
      isToggle: true,
      active: this.state.soundEnabled,
      action: () => this.toggleSound(),
    };

    if (phase === GAME_STATES.MENU) {
      return [
        soundButton,
        {
          id: 'play',
          label: 'PLAY MISSION',
          x: cx - 135,
          y: 274,
          w: 270,
          h: 52,
          primary: true,
          action: () => this.startLevel(this.state.currentRoom),
        },
        {
          id: 'levels',
          label: 'LEVEL SELECT',
          x: cx - 135,
          y: 340,
          w: 270,
          h: 44,
          action: () => this.setState(GAME_STATES.LEVEL_SELECT),
        },
        {
          id: 'instructions',
          label: 'INSTRUCTIONS',
          x: cx - 135,
          y: 396,
          w: 270,
          h: 44,
          action: () => this.setState(GAME_STATES.INSTRUCTIONS),
        },
      ];
    }

    if (phase === GAME_STATES.INSTRUCTIONS) {
      return [
        soundButton,
        {
          id: 'back',
          label: 'BACK TO MENU',
          x: cx - 110,
          y: 422,
          w: 220,
          h: 44,
          primary: true,
          action: () => this.setState(GAME_STATES.MENU),
        },
      ];
    }

    if (phase === GAME_STATES.LEVEL_SELECT) {
      const cardW = 156;
      const cardH = 140;
      const gap = 16;
      const startX = cx - (cardW * LEVELS.length + gap * (LEVELS.length - 1)) / 2;
      const cards = LEVELS.map((level, i) => ({
        id: `level-${level.id}`,
        label: level.name,
        subtitle: `LEVEL ${level.number} · ${Math.floor(level.timeLimitSeconds / 60)}m`,
        x: startX + i * (cardW + gap),
        y: 210,
        w: cardW,
        h: cardH,
        isCard: true,
        action: () => this.startLevel(level.id),
      }));
      cards.push(soundButton, {
        id: 'back',
        label: 'BACK TO MENU',
        x: cx - 110,
        y: 392,
        w: 220,
        h: 42,
        action: () => this.setState(GAME_STATES.MENU),
      });
      return cards;
    }

    if (phase === GAME_STATES.PAUSED) {
      return [
        soundButton,
        { id: 'resume', label: 'RESUME', x: cx - 120, y: 225, w: 240, h: 46, primary: true, action: () => this.setState(GAME_STATES.PLAYING) },
        { id: 'restart', label: 'RESTART LEVEL', x: cx - 120, y: 283, w: 240, h: 42, action: () => this.startLevel(this.state.currentRoom) },
        { id: 'levels', label: 'LEVEL SELECT', x: cx - 120, y: 337, w: 240, h: 42, action: () => this.setState(GAME_STATES.LEVEL_SELECT) },
        { id: 'menu', label: 'MAIN MENU', x: cx - 120, y: 391, w: 240, h: 42, action: () => this.setState(GAME_STATES.MENU) },
      ];
    }

    if (phase === GAME_STATES.GAME_OVER) {
      return [
        soundButton,
        { id: 'retry', label: 'TRY AGAIN', x: cx - 120, y: 295, w: 240, h: 46, primary: true, action: () => this.startLevel(this.state.currentRoom) },
        { id: 'levels', label: 'LEVEL SELECT', x: cx - 120, y: 353, w: 240, h: 42, action: () => this.setState(GAME_STATES.LEVEL_SELECT) },
        { id: 'menu', label: 'MAIN MENU', x: cx - 120, y: 407, w: 240, h: 42, action: () => this.setState(GAME_STATES.MENU) },
      ];
    }

    if (phase === GAME_STATES.VICTORY) {
      return [
        soundButton,
        {
          id: 'next',
          label: 'NEXT LEVEL',
          x: cx - 120,
          y: 295,
          w: 240,
          h: 46,
          primary: true,
          action: () => {
            const idx = LEVELS.findIndex((l) => l.id === this.state.currentRoom);
            const next = LEVELS[(idx + 1) % LEVELS.length];
            this.startLevel(next.id);
          },
        },
        { id: 'replay', label: 'PLAY AGAIN', x: cx - 120, y: 353, w: 240, h: 42, action: () => this.startLevel(this.state.currentRoom) },
        { id: 'menu', label: 'MAIN MENU', x: cx - 120, y: 407, w: 240, h: 42, action: () => this.setState(GAME_STATES.MENU) },
      ];
    }

    return [
      { id: 'pause', label: 'PAUSE', x: BASE_WIDTH - 108, y: 18, w: 88, h: 34, action: () => this.setState(GAME_STATES.PAUSED) },
    ];
  }

  updateStatus() {
    const roomName = ROOMS[this.state.currentRoom].name;
    switch (this.state.phase) {
      case GAME_STATES.MENU:
        this.onStatusChange('Main Menu');
        break;
      case GAME_STATES.LEVEL_SELECT:
        this.onStatusChange('Select Level');
        break;
      case GAME_STATES.INSTRUCTIONS:
        this.onStatusChange('Briefing');
        break;
      case GAME_STATES.PLAYING:
        this.onStatusChange(`Room: ${roomName}`);
        break;
      case GAME_STATES.PAUSED:
        this.onStatusChange('Paused');
        break;
      case GAME_STATES.GAME_OVER:
        this.onStatusChange('Game Over');
        break;
      case GAME_STATES.VICTORY:
        this.onStatusChange('Escaped!');
        break;
      default:
        this.onStatusChange(roomName);
    }
  }

  handleResize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  getCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * BASE_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * BASE_HEIGHT,
    };
  }

  findButtonAt(x, y) {
    return this.buttons.find(
      (btn) => x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h
    );
  }

  handlePointerMove(event) {
    const { x, y } = this.getCanvasCoords(event);
    const hit = this.findButtonAt(x, y);
    this.hoveredButtonId = hit ? hit.id : null;
    this.canvas.style.cursor = hit ? 'pointer' : 'default';
  }

  handlePointerDown(event) {
    const { x, y } = this.getCanvasCoords(event);
    const hit = this.findButtonAt(x, y);
    if (hit && hit.action) {
      if (hit.id !== 'sound') this.playUiClick();
      hit.action();
    }
  }

  handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  handleKeyDown(event) {
    this.keys.add(event.code);
    if (event.key === 'Escape') {
      if (this.state.phase === GAME_STATES.PLAYING) {
        this.setState(GAME_STATES.PAUSED);
      } else if (this.state.phase === GAME_STATES.PAUSED) {
        this.setState(GAME_STATES.PLAYING);
      } else if (
        this.state.phase === GAME_STATES.LEVEL_SELECT ||
        this.state.phase === GAME_STATES.INSTRUCTIONS
      ) {
        this.setState(GAME_STATES.MENU);
      }
    } else if (
      this.state.phase === GAME_STATES.PLAYING &&
      (event.key === 'e' || event.key === 'E')
    ) {
      this.handleInteract();
    } else if (
      this.state.phase === GAME_STATES.MENU &&
      (event.key === 'Enter' || event.key === ' ')
    ) {
      event.preventDefault();
      this.playUiClick();
      this.startLevel(this.state.currentRoom);
    }
  }

  handleInteract() {
    if (!this.activePrompt) return;
    if (this.activePrompt.id === 'keycard' && !this.activePrompt.collected) {
      this.activePrompt.collected = true;
      this.hasKey = true;
      this.state.inventory.push('Keycard');
      this.state.score += 250;
      this.playSfx('pickup');
    } else if (this.activePrompt.id === 'switch-cam' && !this.activePrompt.activated) {
      this.activePrompt.activated = true;
      for (const cam of this.cameras) {
        cam.active = false;
        cam.suspicion = 0;
      }
      this.state.score += 150;
      this.playSfx('switch');
    } else if (this.activePrompt.id === 'switch-gate' && !this.activePrompt.activated) {
      this.activePrompt.activated = true;
      for (const door of this.lockedDoors) {
        door.open = true;
      }
      this.solids = [...this.map.walls, ...this.map.furniture];
      this.state.score += 150;
      this.playSfx('switch');
    } else if (this.activePrompt.id === 'exit-door') {
      if (this.hasKey) {
        const remaining = Math.max(0, Math.floor(this.state.timeLimitSeconds - this.state.timerSeconds));
        this.state.score += 500 + remaining * 2;
        this.bestScore = this.saveBestScore(this.state.currentRoom, this.state.score);
        this.playSfx('victory');
        this.setState(GAME_STATES.VICTORY);
      }
    }
  }

  loop(timestamp) {
    if (!this.running) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DELTA_SECONDS);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  }

  update(dt) {
    this.elapsedTime += dt;

    if (this.state.phase !== GAME_STATES.PAUSED) {
      for (const mote of this.dustMotes) {
        mote.x += mote.speedX * dt;
        mote.y += mote.speedY * dt;

        if (mote.y > 380) {
          mote.y = -4;
          mote.x = Math.random() * BASE_WIDTH;
        }
        if (mote.x < 0) mote.x = BASE_WIDTH;
        if (mote.x > BASE_WIDTH) mote.x = 0;
      }
    }

    if (this.state.phase === GAME_STATES.PLAYING) {
      this.player.update(dt, this.keys, {
        minX: 32,
        maxX: BASE_WIDTH - 32,
        minY: 36,
        maxY: BASE_HEIGHT - 28,
      });

      // Resolve solid wall & furniture collisions
      resolveSolidCollisions(this.player, this.solids);

      const playerBox = getPlayerBounds(this.player);

      // Standing inside a hiding zone automatically conceals the player
      if (this.map && this.map.hidingZones.some((z) => rectsOverlap(playerBox, z))) {
        this.player.isHiding = true;
        this.player.state = 'hiding';
      }

      // Update patrolling guards, vision cone detection & alert feedback
      let maxSuspicion = 0;
      let alertingGuards = 0;
      for (const g of this.guards) {
        updateGuardAI(g, dt, this.solids);

        if (g.suspicion === undefined) g.suspicion = 0;
        const seesPlayer = isPlayerInVisionCone(g, this.player, this.solids);

        if (seesPlayer) {
          g.suspicion = Math.min(1, g.suspicion + dt * 1.4);
          g.pauseTimer = Math.max(g.pauseTimer ?? 0, 0.12);
        } else {
          g.suspicion = Math.max(0, g.suspicion - dt * 0.9);
        }

        if (g.suspicion > 0.08) alertingGuards += 1;
        if (g.suspicion > maxSuspicion) maxSuspicion = g.suspicion;

        if (g.suspicion >= 1 || (!this.player.isHiding && rectsOverlap(playerBox, g))) {
          this.state.detectionStatus = 'DETECTED';
          this.playSfx('gameover');
          this.setState(GAME_STATES.GAME_OVER);
          return;
        }
      }

      // Update rotating security cameras & detection zones
      for (const cam of this.cameras) {
        if (!cam.active) continue;
        const mid = (cam.minAngle + cam.maxAngle) / 2;
        const amp = (cam.maxAngle - cam.minAngle) / 2;
        cam.angle = mid + Math.sin(this.elapsedTime * cam.sweepSpeed) * amp;

        let sees = false;
        if (!this.player.isHiding) {
          const dx = this.player.x - cam.x;
          const dy = this.player.y - cam.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= cam.range) {
            const ang = Math.atan2(dy, dx);
            const diff = Math.abs(Math.atan2(Math.sin(ang - cam.angle), Math.cos(ang - cam.angle)));
            if (diff <= cam.halfFov) {
              sees = true;
            }
          }
        }

        cam.suspicion = sees
          ? Math.min(1, cam.suspicion + dt * 1.35)
          : Math.max(0, cam.suspicion - dt * 0.9);
        if (cam.suspicion > 0.08) alertingGuards += 1;
        if (cam.suspicion > maxSuspicion) maxSuspicion = cam.suspicion;

        if (cam.suspicion >= 1) {
          this.state.detectionStatus = 'DETECTED';
          this.setState(GAME_STATES.GAME_OVER);
          return;
        }
      }

      // Update timed laser barriers (synchronized on/off cycles)
      for (const laser of this.lasers) {
        const t = (this.elapsedTime + laser.phase) % laser.cycle;
        laser.active = t < laser.onDuration;
        laser.warning = !laser.active && t > laser.cycle - 0.5;

        if (laser.active && rectsOverlap(playerBox, laser)) {
          this.state.detectionStatus = 'DETECTED';
          this.setState(GAME_STATES.GAME_OVER);
          return;
        }
      }

      // Update moving hazards (security drones)
      for (const hz of this.movingHazards) {
        hz.y += hz.dir * hz.speed * dt;
        if (hz.y <= hz.minY) {
          hz.y = hz.minY;
          hz.dir = 1;
        } else if (hz.y + hz.h >= hz.maxY) {
          hz.y = hz.maxY - hz.h;
          hz.dir = -1;
        }

        if (rectsOverlap(playerBox, hz)) {
          this.state.detectionStatus = 'DETECTED';
          this.setState(GAME_STATES.GAME_OVER);
          return;
        }
      }

      this.alertingGuards = alertingGuards;
      if (this.player.isHiding) {
        this.state.detectionStatus = 'HIDDEN';
      } else if (alertingGuards > 0) {
        this.state.detectionStatus = alertingGuards > 1 ? `ALERT x${alertingGuards}` : 'ALERT';
      } else {
        this.state.detectionStatus = 'UNSEEN';
      }

      // Interactive object collision check
      this.activePrompt = null;
      for (const obj of this.interactables) {
        if (obj.collected) continue;
        if (rectsOverlap(playerBox, obj)) {
          this.activePrompt = obj;
          break;
        }
      }

      this.state.timerSeconds += dt;
      const remaining = Math.max(0, Math.ceil(this.state.timeLimitSeconds - this.state.timerSeconds));
      if (remaining !== this.lastReportedSecond) {
        this.lastReportedSecond = remaining;
        this.onTimerChange(remaining);
      }

      if (this.state.timerSeconds >= this.state.timeLimitSeconds) {
        this.setState(GAME_STATES.GAME_OVER);
      }
    }
  }

  render() {
    const { ctx, canvas } = this;
    const scaleX = canvas.width / BASE_WIDTH;
    const scaleY = canvas.height / BASE_HEIGHT;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    this.drawBackground(ctx);
    this.drawDustMotes(ctx);

    switch (this.state.phase) {
      case GAME_STATES.MENU:
        this.drawMenuScreen(ctx);
        break;
      case GAME_STATES.INSTRUCTIONS:
        this.drawInstructionsScreen(ctx);
        break;
      case GAME_STATES.LEVEL_SELECT:
        this.drawLevelSelectScreen(ctx);
        break;
      case GAME_STATES.PLAYING:
        this.drawPlayingScreen(ctx);
        break;
      case GAME_STATES.PAUSED:
        this.drawOverlayCard(ctx, 'PAUSED', 'Take a breath. The clock is stopped.');
        break;
      case GAME_STATES.GAME_OVER:
        this.drawOverlayCard(ctx, 'GAME OVER', 'Time ran out. The safehouse remains locked.', '#ef4444');
        break;
      case GAME_STATES.VICTORY: {
        const idx = LEVELS.findIndex((l) => l.id === this.state.currentRoom);
        const nextLevel = LEVELS[(idx + 1) % LEVELS.length];
        const nextLabel = idx < LEVELS.length - 1
          ? `Next: Level ${nextLevel.number} · ${nextLevel.name}`
          : 'All 5 levels cleared!';
        const bestText = this.bestScore ? `  ·  Best: ${this.bestScore}` : '';
        this.drawOverlayCard(
          ctx,
          'ESCAPED!',
          `Time: ${this.formatTime(Math.floor(this.state.timerSeconds))}  ·  Score: ${this.state.score}${bestText}  ·  ${nextLabel}`,
          '#22c55e'
        );
        break;
      }
    }

    this.drawButtons(ctx);
    ctx.restore();
  }

  formatTime(totalSeconds) {
    const m = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const s = String(totalSeconds % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  drawBackground(ctx) {
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 380);
    wallGrad.addColorStop(0, '#18202c');
    wallGrad.addColorStop(1, '#10151f');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, BASE_WIDTH, 380);

    const floorGrad = ctx.createLinearGradient(0, 380, 0, BASE_HEIGHT);
    floorGrad.addColorStop(0, '#1f1915');
    floorGrad.addColorStop(1, '#0e0b09');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 380, BASE_WIDTH, BASE_HEIGHT - 380);

    ctx.fillStyle = '#0d1016';
    ctx.fillRect(0, 374, BASE_WIDTH, 8);

    // Subtle tactical grid on walls
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < BASE_WIDTH; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 380);
      ctx.stroke();
    }
    for (let y = 0; y < 380; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(BASE_WIDTH, y);
      ctx.stroke();
    }

    // Sweeping stealth spotlight beam
    const sweepX = BASE_WIDTH / 2 + Math.sin(this.elapsedTime * 0.55) * 260;
    const beamGrad = ctx.createLinearGradient(sweepX, 0, sweepX, 420);
    beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.10)');
    beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(sweepX - 18, 0);
    ctx.lineTo(sweepX + 18, 0);
    ctx.lineTo(sweepX + 150, 420);
    ctx.lineTo(sweepX - 150, 420);
    ctx.closePath();
    ctx.fill();

    // Warm overhead lamp flicker
    const flicker = 0.92 + Math.sin(this.elapsedTime * 3.1) * 0.05 + Math.sin(this.elapsedTime * 7.7) * 0.03;
    const lampGlow = ctx.createRadialGradient(BASE_WIDTH / 2, 110, 20, BASE_WIDTH / 2, 210, 460);
    lampGlow.addColorStop(0, `rgba(245, 158, 11, ${0.20 * flicker})`);
    lampGlow.addColorStop(0.5, `rgba(245, 158, 11, ${0.05 * flicker})`);
    lampGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    // Locked door silhouette
    ctx.fillStyle = '#0f131b';
    ctx.fillRect(720, 140, 120, 234);
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 4;
    ctx.strokeRect(720, 140, 120, 234);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(742, 260, 5, 0, Math.PI * 2);
    ctx.fill();

    // Vignette
    const vignette = ctx.createRadialGradient(BASE_WIDTH / 2, BASE_HEIGHT / 2, 220, BASE_WIDTH / 2, BASE_HEIGHT / 2, 620);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
  }

  drawDustMotes(ctx) {
    ctx.fillStyle = '#fde68a';
    for (const mote of this.dustMotes) {
      ctx.globalAlpha = mote.alpha;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawMenuScreen(ctx) {
    const cx = BASE_WIDTH / 2;

    // Top-left stealth tag
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('OPS // BLACKOUT', 26, 44);

    // Subtle crosshair emblem behind title
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, 162, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 78, 162);
    ctx.lineTo(cx - 48, 162);
    ctx.moveTo(cx + 48, 162);
    ctx.lineTo(cx + 78, 162);
    ctx.stroke();

    // Kicker
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('CLASSIFIED ESCAPE OPERATION', cx, 118);

    // Main title
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.fillText('SAFEHOUSE ESCAPE', cx, 178);

    // Accent divider line
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 56, 198, 112, 3);

    // Tagline
    ctx.fillStyle = '#9aa5b8';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Stay unseen. Unlock the exits. Escape before time runs out.', cx, 232);

    // Bottom hint
    ctx.fillStyle = '#64748b';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK PLAY TO BEGIN', cx, 492);
  }

  drawInstructionsScreen(ctx) {
    const cx = BASE_WIDTH / 2;

    ctx.fillStyle = 'rgba(9, 11, 16, 0.72)';
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    // Briefing panel
    ctx.fillStyle = 'rgba(18, 23, 33, 0.96)';
    ctx.strokeStyle = '#2f3848';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, cx - 290, 92, 580, 306, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('MISSION BRIEFING', cx, 130);

    ctx.fillStyle = '#eef1f6';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText('How to Escape', cx, 166);

    const lines = [
      ['CLICK / TAP', 'Investigate objects, doors, and hidden clues inside the room.'],
      ['STEALTH', 'Stay alert and watch the countdown before the safehouse locks down.'],
      ['PAUSE', 'Press ESC or click PAUSE anytime to freeze the mission timer.'],
      ['AUDIO', 'Use the top-right SOUND button to toggle interface sound effects.'],
    ];

    ctx.textAlign = 'left';
    lines.forEach(([key, desc], idx) => {
      const y = 216 + idx * 42;
      ctx.fillStyle = '#f59e0b';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText(key, cx - 246, y);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(desc, cx - 122, y);
    });
  }

  drawLevelSelectScreen(ctx) {
    ctx.fillStyle = 'rgba(9, 11, 16, 0.58)';
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('SELECT LEVEL', BASE_WIDTH / 2, 122);

    ctx.fillStyle = '#eef1f6';
    ctx.font = '700 36px system-ui, sans-serif';
    ctx.fillText('Choose a Safehouse Room', BASE_WIDTH / 2, 166);
  }

  drawPlayingScreen(ctx) {
    if (!this.map) return;

    // 1. Rooms & corridor floors
    for (const r of this.map.rooms) {
      ctx.fillStyle = r.color;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Subtle floor tile grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;
      for (let x = r.x; x < r.x + r.w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, r.y);
        ctx.lineTo(x, r.y + r.h);
        ctx.stroke();
      }
      for (let y = r.y; y < r.y + r.h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(r.x, y);
        ctx.lineTo(r.x + r.w, y);
        ctx.stroke();
      }

      // Room label
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillText(r.name, r.x + 12, r.y + 20);
    }

    // 2. Escape route floor chevrons (highlighted once keycard is acquired)
    const routeAlpha = this.hasKey ? 0.55 + Math.sin(this.elapsedTime * 5) * 0.25 : 0.14;
    ctx.strokeStyle = this.hasKey ? `rgba(34, 197, 94, ${routeAlpha})` : `rgba(148, 163, 184, ${routeAlpha})`;
    ctx.lineWidth = 3;
    for (let x = 700; x <= 870; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x - 6, 245);
      ctx.lineTo(x + 4, 255);
      ctx.lineTo(x - 6, 265);
      ctx.stroke();
    }

    // 3. Hiding zones (shadowed alcoves)
    for (const z of this.map.hidingZones) {
      ctx.fillStyle = 'rgba(9, 13, 22, 0.72)';
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.setLineDash([]);
    }

    // 4. Walls & locked doors
    for (const w of this.map.walls) {
      ctx.fillStyle = '#0f141c';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#2d3748';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    for (const door of this.lockedDoors) {
      if (door.open) continue;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.fillRect(door.x, door.y, door.w, door.h);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(door.x, door.y, door.w, door.h);
    }

    // 5. Furniture & props
    for (const f of this.map.furniture) {
      const colors = {
        desk: '#3a2d23',
        crate: '#4a3728',
        server: '#1f2937',
        cabinet: '#2c3545',
        sofa: '#2b2438',
        table: '#3f3227',
      };
      ctx.fillStyle = colors[f.kind] || '#2a3342';
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.strokeStyle = '#11161f';
      ctx.lineWidth = 2;
      ctx.strokeRect(f.x, f.y, f.w, f.h);
      if (f.kind === 'server') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(f.x + 8, f.y + 8, 6, 4);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(f.x + 18, f.y + 8, 6, 4);
      }
    }

    // 6. Interactive Keycard, Switches & Exit Door
    for (const obj of this.interactables) {
      if (obj.id === 'keycard' && !obj.collected) {
        const pulse = 0.7 + Math.sin(this.elapsedTime * 5) * 0.3;
        ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
        ctx.fillRect(obj.x + 5, obj.y + 4, 20, 12);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(obj.x + 5, obj.y + 4, 20, 12);
      } else if (obj.id === 'switch-cam' || obj.id === 'switch-gate') {
        ctx.fillStyle = obj.activated ? '#22c55e' : '#38bdf8';
        ctx.fillRect(obj.x + 4, obj.y + 4, obj.w - 8, obj.h - 8);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(obj.x + 4, obj.y + 4, obj.w - 8, obj.h - 8);
      } else if (obj.id === 'exit-door') {
        ctx.fillStyle = this.hasKey ? 'rgba(34, 197, 94, 0.35)' : 'rgba(239, 68, 68, 0.28)';
        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
        ctx.strokeStyle = this.hasKey ? '#22c55e' : '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
        ctx.textAlign = 'center';
        ctx.fillStyle = this.hasKey ? '#86efac' : '#fca5a5';
        ctx.font = '700 9px system-ui, sans-serif';
        ctx.fillText('EXIT', obj.x + obj.w / 2, obj.y + obj.h / 2 + 3);
      }
    }

    // 6.5 Subtle guard patrol route indicators for stealth navigation
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    for (const g of this.guards) {
      const pts = g.waypoints && g.waypoints.length >= 2
        ? g.waypoints
        : [{ x: g.minX, y: g.y }, { x: g.maxX - g.w, y: g.y }];
      ctx.beginPath();
      ctx.moveTo(pts[0].x + g.w / 2, pts[0].y + g.h / 2);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x + g.w / 2, pts[i].y + g.h / 2);
      }
      if (pts.length > 2) ctx.closePath();
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 6.6 Rotating security cameras & moving vision cones
    for (const cam of this.cameras) {
      if (cam.active) {
        const sus = cam.suspicion ?? 0;
        ctx.fillStyle =
          sus > 0.55
            ? 'rgba(239, 68, 68, 0.32)'
            : sus > 0.08
            ? 'rgba(249, 115, 22, 0.24)'
            : 'rgba(56, 189, 248, 0.16)';
        ctx.beginPath();
        ctx.moveTo(cam.x, cam.y);
        ctx.arc(cam.x, cam.y, cam.range, cam.angle - cam.halfFov, cam.angle + cam.halfFov);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = cam.active ? '#1e293b' : '#111827';
      ctx.beginPath();
      ctx.arc(cam.x, cam.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cam.active ? (cam.suspicion > 0.08 ? '#ef4444' : '#38bdf8') : '#475569';
      ctx.beginPath();
      ctx.arc(cam.x, cam.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6.7 Timed laser barriers
    for (const laser of this.lasers) {
      if (laser.active) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.fillRect(laser.x, laser.y, laser.w, laser.h);
        ctx.fillStyle = 'rgba(254, 202, 202, 0.9)';
        ctx.fillRect(laser.x + 2, laser.y, Math.max(1, laser.w - 4), laser.h);
      } else if (laser.warning) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
        ctx.fillRect(laser.x, laser.y, laser.w, laser.h);
      }
      // Emitter caps
      ctx.fillStyle = '#334155';
      ctx.fillRect(laser.x - 3, laser.y - 3, laser.w + 6, 6);
      ctx.fillRect(laser.x - 3, laser.y + laser.h - 3, laser.w + 6, 6);
    }

    // 6.8 Moving hazards (security drones)
    for (const hz of this.movingHazards) {
      const cx = hz.x + hz.w / 2;
      const cy = hz.y + hz.h / 2;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Patrolling guards
    for (const g of this.guards) {
      const gx = g.x + g.w / 2;
      const gy = g.y + g.h / 2;
      ctx.save();
      ctx.translate(gx, gy);
      // Guard shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Vision cone (shifts from amber -> orange -> red as suspicion rises)
      const sus = g.suspicion ?? 0;
      const range = g.visionRange ?? 145;
      const halfSpread = Math.tan(Math.acos(0.82)) * range;
      const coneColor =
        sus > 0.55
          ? `rgba(239, 68, 68, ${0.22 + sus * 0.18})`
          : sus > 0.08
          ? `rgba(249, 115, 22, ${0.18 + sus * 0.15})`
          : 'rgba(245, 158, 11, 0.14)';
      ctx.fillStyle = coneColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(g.dir * range, -halfSpread);
      ctx.lineTo(g.dir * range, halfSpread);
      ctx.closePath();
      ctx.fill();

      // Guard body (top-down shoulders + helmet)
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.roundRect(-12, -10, 24, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sus > 0.08 ? '#fef08a' : '#ef4444';
      ctx.fillRect(g.dir > 0 ? 3 : -7, -2, 4, 4);

      // Alert feedback badge & suspicion bar above guard
      if (sus > 0.05) {
        ctx.textAlign = 'center';
        ctx.fillStyle = sus > 0.55 ? '#ef4444' : '#f59e0b';
        ctx.font = '800 16px system-ui, sans-serif';
        ctx.fillText(sus > 0.55 ? '!' : '?', 0, -24);

        ctx.fillStyle = 'rgba(15, 19, 27, 0.85)';
        ctx.fillRect(-16, -20, 32, 4);
        ctx.fillStyle = sus > 0.55 ? '#ef4444' : '#f59e0b';
        ctx.fillRect(-16, -20, 32 * sus, 4);
      }
      ctx.restore();
    }

    // 8. Player
    this.player.render(ctx);

    // 9. Interactive prompt banner
    if (this.activePrompt) {
      const text =
        this.activePrompt.id === 'keycard'
          ? 'Press E to pick up Keycard'
          : this.activePrompt.id === 'switch-cam'
          ? this.activePrompt.activated
            ? 'Security Cameras disabled'
            : 'Press E to disable Security Cameras'
          : this.activePrompt.id === 'switch-gate'
          ? this.activePrompt.activated
            ? 'Security Gate unlocked'
            : 'Press E to unlock Security Gate'
          : this.hasKey
          ? 'Press E to unlock Exit Door'
          : 'Exit Door locked — find the Keycard in Security Office';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 19, 27, 0.92)';
      ctx.fillRect(BASE_WIDTH / 2 - 190, 482, 380, 32);
      ctx.strokeStyle = this.hasKey && this.activePrompt.id === 'exit-door' ? '#22c55e' : '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(BASE_WIDTH / 2 - 190, 482, 380, 32);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(text, BASE_WIDTH / 2, 502);
    }

    // 10. Gameplay HUD Bar (top)
    const level = ROOMS[this.state.currentRoom];
    const remainingSec = Math.max(0, Math.ceil(this.state.timeLimitSeconds - this.state.timerSeconds));
    const timerColor = remainingSec <= 30 ? '#ef4444' : remainingSec <= 60 ? '#f59e0b' : '#e2e8f0';
    const statusColors = {
      UNSEEN: '#22c55e',
      HIDDEN: '#38bdf8',
      ALERT: '#f59e0b',
      DETECTED: '#ef4444',
    };
    const detColor = statusColors[this.state.detectionStatus] || (this.alertingGuards > 0 ? '#f59e0b' : '#22c55e');
    const keyLocation =
      this.state.currentRoom === 'living-room'
        ? 'Start Zone'
        : this.state.currentRoom === 'study'
        ? 'Locked Study'
        : this.state.currentRoom === 'rooftop'
        ? 'Stairwell'
        : this.state.currentRoom === 'extraction'
        ? 'Infiltration Bay'
        : 'Security Office';
    const objectiveText = this.hasKey
      ? 'Reach Exit Door & Escape'
      : `Find Keycard in ${keyLocation}`;

    // Left HUD: Level & Score
    ctx.fillStyle = 'rgba(11, 15, 23, 0.88)';
    ctx.fillRect(20, 14, 240, 44);
    ctx.strokeStyle = '#2a3240';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 14, 240, 44);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${level.number} · ${level.name.toUpperCase()}`, 32, 30);
    ctx.fillStyle = '#eef1f6';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(`SCORE  ${String(this.state.score).padStart(4, '0')}`, 32, 49);

    // Center HUD: Countdown Timer & Detection Status
    ctx.fillStyle = 'rgba(11, 15, 23, 0.88)';
    ctx.fillRect(BASE_WIDTH / 2 - 155, 14, 310, 44);
    ctx.strokeStyle = detColor;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(BASE_WIDTH / 2 - 155, 14, 310, 44);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.fillText('TIME LEFT', BASE_WIDTH / 2 - 75, 29);
    ctx.fillStyle = timerColor;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(this.formatTime(remainingSec), BASE_WIDTH / 2 - 75, 49);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(BASE_WIDTH / 2, 22, 1, 28);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.fillText('STATUS', BASE_WIDTH / 2 + 78, 29);
    ctx.fillStyle = detColor;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(this.state.detectionStatus, BASE_WIDTH / 2 + 78, 49);

    // Bottom-left HUD: Escape Objective
    ctx.fillStyle = 'rgba(11, 15, 23, 0.86)';
    ctx.fillRect(20, BASE_HEIGHT - 46, 330, 30);
    ctx.strokeStyle = this.hasKey ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, BASE_HEIGHT - 46, 330, 30);
    ctx.textAlign = 'left';
    ctx.fillStyle = this.hasKey ? '#86efac' : '#fde68a';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(`OBJECTIVE: ${objectiveText}`, 32, BASE_HEIGHT - 27);
  }

  drawOverlayCard(ctx, title, subtitle, accent = '#f59e0b') {
    ctx.fillStyle = 'rgba(9, 11, 16, 0.65)';
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText(title, BASE_WIDTH / 2, 180);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(subtitle, BASE_WIDTH / 2, 222);
  }

  drawButtons(ctx) {
    for (const btn of this.buttons) {
      const hovered = btn.id === this.hoveredButtonId;

      if (btn.isCard) {
        ctx.fillStyle = hovered ? 'rgba(245, 158, 11, 0.16)' : 'rgba(21, 26, 34, 0.9)';
        ctx.strokeStyle = hovered ? '#f59e0b' : '#2f3848';
        ctx.lineWidth = 2;
        this.roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#f59e0b';
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.fillText(btn.subtitle, btn.x + btn.w / 2, btn.y + 52);

        ctx.fillStyle = '#eef1f6';
        ctx.font = '700 22px system-ui, sans-serif';
        ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 88);
      } else if (btn.isToggle) {
        ctx.fillStyle = hovered ? 'rgba(42, 50, 64, 0.95)' : 'rgba(15, 19, 27, 0.85)';
        ctx.strokeStyle = btn.active ? '#f59e0b' : '#475569';
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = btn.active ? '#f59e0b' : '#94a3b8';
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
        ctx.textBaseline = 'alphabetic';
      } else {
        if (btn.primary) {
          ctx.fillStyle = hovered ? '#fbbf24' : '#f59e0b';
          ctx.strokeStyle = hovered ? '#fde68a' : '#f59e0b';
        } else {
          ctx.fillStyle = hovered ? 'rgba(42, 50, 64, 0.95)' : 'rgba(21, 26, 34, 0.9)';
          ctx.strokeStyle = hovered ? '#f59e0b' : '#2f3848';
        }
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = btn.primary ? '#0f1115' : '#eef1f6';
        ctx.font = '700 15px system-ui, sans-serif';
        ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
        ctx.textBaseline = 'alphabetic';
      }
    }
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
