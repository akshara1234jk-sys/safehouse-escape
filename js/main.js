import { GameEngine } from '../game/engine.js';

const canvas = document.getElementById('game-canvas');
const statusEl = document.getElementById('status');
const timerEl = document.getElementById('timer');

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

const engine = new GameEngine(canvas, {
  onStatusChange: (message) => {
    statusEl.textContent = message;
  },
  onTimerChange: (totalSeconds) => {
    timerEl.textContent = formatTime(totalSeconds);
  },
});

engine.start();
