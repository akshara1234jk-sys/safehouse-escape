import { createInitialState } from './state.js';
import { ROOMS } from './levels.js';

const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;

export class GameEngine {
  constructor(canvas, onStatusChange = () => {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStatusChange = onStatusChange;
    this.state = createInitialState();
    this.rafId = null;

    this.handleResize = this.handleResize.bind(this);
  }

  start() {
    this.onStatusChange(`Room: ${ROOMS[this.state.currentRoom].name}`);
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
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

    this.render();
  }

  render() {
    const { ctx, canvas } = this;
    const scaleX = canvas.width / BASE_WIDTH;
    const scaleY = canvas.height / BASE_HEIGHT;

    ctx.save();
    ctx.scale(scaleX, scaleY);

    this.drawBackground(ctx);
    this.drawTitleOverlay(ctx);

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

    // Warm overhead lamp glow
    const lampGlow = ctx.createRadialGradient(
      BASE_WIDTH / 2,
      110,
      20,
      BASE_WIDTH / 2,
      210,
      460
    );
    lampGlow.addColorStop(0, 'rgba(245, 158, 11, 0.20)');
    lampGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.06)');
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

  drawTitleOverlay(ctx) {
    ctx.textAlign = 'center';

    ctx.fillStyle = '#f59e0b';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('SAFEHOUSE ESCAPE', BASE_WIDTH / 2, 215);

    ctx.fillStyle = '#eef1f6';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText('Locked In. Find a Way Out.', BASE_WIDTH / 2, 268);

    ctx.fillStyle = '#9aa5b8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Responsive canvas screen ready', BASE_WIDTH / 2, 310);
  }

  stop() {
    window.removeEventListener('resize', this.handleResize);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
