export function createInitialState() {
  return {
    phase: 'title', // 'title' | 'playing' | 'paused' | 'escaped'
    currentRoom: 'living-room',
    inventory: [],
    timerSeconds: 0,
  };
}
