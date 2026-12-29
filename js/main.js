import { GameEngine } from '../game/engine.js';

const canvas = document.getElementById('game-canvas');
const statusEl = document.getElementById('status');

const engine = new GameEngine(canvas, (message) => {
  statusEl.textContent = message;
});

engine.start();
