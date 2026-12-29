import { createInitialState } from './state.js';
import { ROOMS } from './levels.js';

export class GameEngine {
  constructor(canvas, onStatusChange = () => {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStatusChange = onStatusChange;
    this.state = createInitialState();
    this.rafId = null;
  }

  start() {
    this.onStatusChange(`Room: ${ROOMS[this.state.currentRoom].name}`);
    this.render();
  }

  render() {
    const { ctx, canvas } = this;
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#e6e9ef';
    ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAFEHOUSE ESCAPE', canvas.width / 2, canvas.height / 2 - 12);

    ctx.fillStyle = '#8b93a7';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Initial project structure ready', canvas.width / 2, canvas.height / 2 + 24);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
