import { createInitialState, GAME_STATES } from './state.js';
import { LEVELS, ROOMS } from './levels.js';
import { Player } from './player.js';
import { getPlayerBounds, rectsOverlap, resolveSolidCollisions } from './collision.js';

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
    this.player = new Player(110, 445);
    this.solids = [];
    this.interactables = [];
    this.guard = null;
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

  playUiClick() {
    if (!this.state.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, this.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(240, this.audioCtx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.065);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + 0.07);
    } catch {
      // Ignore audio errors if blocked by browser policy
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
    this.lastReportedSecond = -1;
    this.hasKey = false;
    this.activePrompt = null;
    this.player.reset(110, 445);
    this.setupRoomEntities();
    this.onTimerChange(0);
    this.setState(GAME_STATES.PLAYING);
  }

  setupRoomEntities() {
    // Solid walls and floor obstacles (AABBs)
    this.solids = [
      { id: 'crate-left', label: 'Crate', x: 300, y: 405, w: 66, h: 42 },
      { id: 'desk-mid', label: 'Desk', x: 510, y: 452, w: 96, h: 36 },
    ];

    // Interactive objects (AABBs)
    this.interactables = [
      { id: 'keycard', label: 'Keycard', x: 542, y: 420, w: 30, h: 20, collected: false },
      { id: 'exit-door', label: 'Exit Door', x: 720, y: 374, w: 120, h: 26 },
    ];

    // Patrolling guard (AABB)
    this.guard = {
      x: 430,
      y: 416,
      w: 32,
      h: 22,
      minX: 385,
      maxX: 690,
      speed: 88,
      dir: 1,
    };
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
      const cardW = 240;
      const cardH = 140;
      const gap = 28;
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
      this.playUiClick();
    } else if (this.activePrompt.id === 'exit-door') {
      if (this.hasKey) {
        this.playUiClick();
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
        minX: 48,
        maxX: BASE_WIDTH - 48,
        minY: 388,
        maxY: 498,
      });

      // Resolve solid wall & obstacle collisions
      resolveSolidCollisions(this.player, this.solids);

      // Update patrolling guard
      if (this.guard) {
        this.guard.x += this.guard.dir * this.guard.speed * dt;
        if (this.guard.x <= this.guard.minX) {
          this.guard.x = this.guard.minX;
          this.guard.dir = 1;
        } else if (this.guard.x + this.guard.w >= this.guard.maxX) {
          this.guard.x = this.guard.maxX - this.guard.w;
          this.guard.dir = -1;
        }
      }

      const playerBox = getPlayerBounds(this.player);

      // Guard collision (triggers game over if player is not hiding)
      if (this.guard && !this.player.isHiding && rectsOverlap(playerBox, this.guard)) {
        this.setState(GAME_STATES.GAME_OVER);
        return;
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
      const wholeSeconds = Math.floor(this.state.timerSeconds);
      if (wholeSeconds !== this.lastReportedSecond) {
        this.lastReportedSecond = wholeSeconds;
        this.onTimerChange(wholeSeconds);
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
      case GAME_STATES.VICTORY:
        this.drawOverlayCard(ctx, 'ESCAPED!', `Cleared in ${this.formatTime(Math.floor(this.state.timerSeconds))}`, '#22c55e');
        break;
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
    // Draw obstacles (solid AABBs)
    for (const s of this.solids) {
      ctx.fillStyle = s.id === 'crate-left' ? '#3b2f26' : '#2a3342';
      ctx.fillRect(s.x, s.y - 18, s.w, s.h + 18);
      ctx.strokeStyle = '#181c24';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x, s.y - 18, s.w, s.h + 18);
    }

    // Draw interactive keycard
    for (const obj of this.interactables) {
      if (obj.id === 'keycard' && !obj.collected) {
        const pulse = 0.7 + Math.sin(this.elapsedTime * 5) * 0.3;
        ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
        ctx.fillRect(obj.x + 6, obj.y + 4, 18, 11);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1;
        ctx.strokeRect(obj.x + 6, obj.y + 4, 18, 11);
      }
    }

    // Draw patrolling guard
    if (this.guard) {
      const g = this.guard;
      const gx = g.x + g.w / 2;
      const gy = g.y + g.h;
      ctx.save();
      ctx.translate(gx, gy);
      // Guard shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Guard body
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-11, -50, 22, 34);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-10, -18, 8, 16);
      ctx.fillRect(2, -18, 8, 16);
      // Guard head & visor
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(0, -60, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(g.dir > 0 ? 2 : -10, -63, 8, 4);
      ctx.restore();
    }

    this.player.render(ctx);

    // Interactive prompt banner
    if (this.activePrompt) {
      const text =
        this.activePrompt.id === 'keycard'
          ? 'Press E to pick up Keycard'
          : this.hasKey
          ? 'Press E to unlock Exit Door'
          : 'Exit Door locked — find the Keycard';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 19, 27, 0.88)';
      ctx.fillRect(BASE_WIDTH / 2 - 150, 326, 300, 34);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(BASE_WIDTH / 2 - 150, 326, 300, 34);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(text, BASE_WIDTH / 2, 348);
    }

    const level = ROOMS[this.state.currentRoom];
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(15, 19, 27, 0.76)';
    ctx.fillRect(20, 18, 280, 56);
    ctx.strokeStyle = '#2a3240';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 18, 280, 56);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${level.number}${this.hasKey ? ' · KEYCARD ACQUIRED' : ''}`, 34, 38);

    ctx.fillStyle = '#eef1f6';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(level.name, 34, 61);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.7)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('WASD / Arrows: Move  ·  SHIFT/C: Hide  ·  E: Interact  ·  ESC: Pause', BASE_WIDTH / 2, BASE_HEIGHT - 20);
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
