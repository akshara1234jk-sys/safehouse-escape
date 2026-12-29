export const GAME_STATES = {
  MENU: 'menu',
  LEVEL_SELECT: 'level_select',
  INSTRUCTIONS: 'instructions',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'game_over',
  VICTORY: 'victory',
};

export function createInitialState() {
  return {
    phase: GAME_STATES.MENU,
    currentRoom: 'living-room',
    unlockedRooms: ['living-room', 'study', 'basement'],
    inventory: [],
    timerSeconds: 0,
    timeLimitSeconds: 180,
    score: 0,
    detectionStatus: 'UNSEEN', // 'UNSEEN' | 'HIDDEN' | 'ALERT'
    soundEnabled: true,
  };
}
