import { createInitialState } from './state.js';
import { ROOMS } from './levels.js';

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

    this.dustMotes = this.createDustMotes(28);

    this.handleResize = this.handleResize.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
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

  start() {
    if (this.running) return;
    this.running = true;

    this.updateStatus();
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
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

  handleKeyDown(event) {
    if (event.key === 'Escape') {
      if (this.state.phase === 'playing') {
        this.state.phase = 'paused';
        this.updateStatus();
      } else if (this.state.phase === 'paused') {
        this.state.phase = 'playing';
        this.updateStatus();
      }
    } else if (
      this.state.phase === 'title' &&
      (event.key === 'Enter' || event.key === ' ')
    ) {
      event.preventDefault();
      this.beginGame();
    }
  }

  handlePointerDown() {
    if (this.state.phase === 'title' || this.state.phase === 'paused') {
      this.beginGame();
    }
  }

  beginGame() {
    this.state.phase = 'playing';
    this.updateStatus();
  }

  updateStatus() {
    const roomName = ROOMS[this.state.currentRoom].name;
    if (this.state.phase === 'paused') {
      this.onStatusChange('Paused');
    } else if (this.state.phase === 'title') {
      this.onStatusChange(`Room: ${roomName}`);
    } else {
      this.onStatusChange(`Room: ${roomName}`);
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

    // Ambient dust motion runs even on the title screen
    if (this.state.phase !== 'paused') {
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

    // Continuous gameplay timer updates only while actively playing
    if (this.state.phase === 'playing') {
      this.state.timerSeconds += dt;
      const wholeSeconds = Math.floor(this.state.timerSeconds);
      if (wholeSeconds !== this.lastReportedSecond) {
        this.lastReportedSecond = wholeSeconds;
        this.onTimerChange(wholeSeconds);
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

    if (this.state.phase === 'title') {
      this.drawTitleOverlay(ctx);
    } else if (this.state.phase === 'paused') {
      this.drawPausedOverlay(ctx);
    }

    ctx.restore();
  }

  drawBackground(ctx) {
    // Wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 380);
    wallGrad.addColorStop(0, '#1b2230');
    wallGrad.addColorStop(1, '#121721');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, BASE_WIDTH, 380);

    // Subtle wooden floor
    const floorGrad = ctx.createLinearGradient(0, 380, 0, BASE_HEIGHT);
    floorGrad.addColorStop(0, '#221b17');
    floorGrad.addColorStop(1, '#120e0c');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 380, BASE_WIDTH, BASE_HEIGHT - 380);

    // Baseboard line
    ctx.fillStyle = '#0e1118';
    ctx.fillRect(0, 374, BASE_WIDTH, 8);

    // Subtle wall paneling
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 2;
    for (let x = 80; x < BASE_WIDTH; x += 160) {
      ctx.strokeRect(x, 40, 120, 300);
    }

    // Flickering warm overhead lamp glow
    const flicker = 0.92 + Math.sin(this.elapsedTime * 3.1) * 0.05 + Math.sin(this.elapsedTime * 7.7) * 0.03;
    const lampGlow = ctx.createRadialGradient(
      BASE_WIDTH / 2,
      110,
      20,
      BASE_WIDTH / 2,
      210,
      460
    );
    lampGlow.addColorStop(0, `rgba(245, 158, 11, ${0.22 * flicker})`);
    lampGlow.addColorStop(0.5, `rgba(245, 158, 11, ${0.06 * flicker})`);
    lampGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    // Silhouette of a locked door on the right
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
    const vignette = ctx.createRadialGradient(
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2,
      220,
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2,
      620
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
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

  drawTitleOverlay(ctx) {
    ctx.textAlign = 'center';

    ctx.fillStyle = '#f59e0b';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('SAFEHOUSE ESCAPE', BASE_WIDTH / 2, 210);

    ctx.fillStyle = '#eef1f6';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText('Locked In. Find a Way Out.', BASE_WIDTH / 2, 262);

    ctx.fillStyle = '#9aa5b8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Click, tap, or press Enter to start', BASE_WIDTH / 2, 308);
  }

  drawPausedOverlay(ctx) {
    ctx.fillStyle = 'rgba(9, 11, 16, 0.55)';
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#eef1f6';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', BASE_WIDTH / 2, BASE_HEIGHT / 2 - 8);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Click or press ESC to resume', BASE_WIDTH / 2, BASE_HEIGHT / 2 + 28);
  }
}
