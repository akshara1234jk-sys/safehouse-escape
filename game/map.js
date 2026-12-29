/**
 * Top-down guarded safehouse floor plan (960 x 540).
 * Includes outer/interior walls, corridors, rooms, furniture, hiding zones, and escape route.
 */
export function buildBuildingMap(levelId = 'living-room') {
  const wallT = 18;

  // Level 1: Beginner-friendly tutorial with simple corridors, 1 patrolling guard,
  // generous hiding spots, and a clearly marked safe exit.
  if (levelId === 'living-room') {
    const rooms = [
      { name: 'START ZONE', x: 18, y: 18, w: 220, h: 504, color: '#1b222c' },
      { name: 'MAIN CORRIDOR', x: 238, y: 140, w: 516, h: 260, color: '#171c24' },
      { name: 'SAFE EXIT', x: 754, y: 18, w: 188, h: 504, color: '#142021' },
    ];

    const walls = [
      // Outer perimeter
      { id: 'wall-top', x: 0, y: 0, w: 960, h: wallT },
      { id: 'wall-bottom', x: 0, y: 540 - wallT, w: 960, h: wallT },
      { id: 'wall-left', x: 0, y: 0, w: wallT, h: 540 },
      { id: 'wall-right', x: 960 - wallT, y: 0, w: wallT, h: 540 },

      // Simple top & bottom corridor walls
      { id: 'tut-top', x: 238, y: 126, w: 516, h: 14 },
      { id: 'tut-bot', x: 238, y: 400, w: 516, h: 14 },

      // Divider before Start Zone (wide opening y=200..340)
      { id: 'tut-start-1', x: 238, y: 18, w: 14, h: 182 },
      { id: 'tut-start-2', x: 238, y: 340, w: 14, h: 182 },

      // Divider before Safe Exit (wide opening y=200..340)
      { id: 'tut-exit-1', x: 754, y: 18, w: 14, h: 182 },
      { id: 'tut-exit-2', x: 754, y: 340, w: 14, h: 182 },
    ];

    const furniture = [
      { id: 'tut-desk', kind: 'desk', x: 72, y: 140, w: 90, h: 38 },
      { id: 'tut-crate-1', kind: 'crate', x: 380, y: 242, w: 56, h: 48 },
      { id: 'tut-crate-2', kind: 'crate', x: 560, y: 242, w: 56, h: 48 },
    ];

    const hidingZones = [
      { id: 'hide-tut-1', label: 'HIDING SPOT', x: 274, y: 156, w: 68, h: 58 },
      { id: 'hide-tut-2', label: 'HIDING SPOT', x: 468, y: 328, w: 68, h: 58 },
      { id: 'hide-tut-3', label: 'HIDING SPOT', x: 664, y: 156, w: 68, h: 58 },
    ];

    const interactables = [
      { id: 'keycard', label: 'Keycard', x: 102, y: 192, w: 30, h: 20, collected: false },
      { id: 'exit-door', label: 'Exit Door', x: 904, y: 222, w: 38, h: 96 },
    ];

    const guards = [
      {
        x: 470,
        y: 204,
        w: 30,
        h: 22,
        minX: 350,
        maxX: 700,
        speed: 62,
        dir: 1,
      },
    ];

    return {
      rooms,
      walls,
      furniture,
      hidingZones,
      interactables,
      guards,
      spawn: { x: 118, y: 272 },
    };
  }

  // Room floor zones (for subtle floor coloring & labels)
  const rooms = [
    { name: 'ENTRY HALL', x: 18, y: 270, w: 230, h: 252, color: '#1b2029' },
    { name: 'SECURITY OFFICE', x: 18, y: 18, w: 300, h: 234, color: '#1a222c' },
    { name: 'CENTRAL CORRIDOR', x: 248, y: 196, w: 460, h: 112, color: '#171c24' },
    { name: 'STORAGE', x: 248, y: 308, w: 290, h: 214, color: '#1c1b1f' },
    { name: 'GUARD LOUNGE', x: 468, y: 18, w: 300, h: 178, color: '#1d2028' },
    { name: 'EXIT AIRLOCK', x: 768, y: 18, w: 174, h: 504, color: '#161f24' },
  ];

  // Solid walls (outer boundary + interior dividers with doorways)
  const walls = [
    // Outer perimeter
    { id: 'wall-top', x: 0, y: 0, w: 960, h: wallT },
    { id: 'wall-bottom', x: 0, y: 540 - wallT, w: 960, h: wallT },
    { id: 'wall-left', x: 0, y: 0, w: wallT, h: 540 },
    { id: 'wall-right', x: 960 - wallT, y: 0, w: wallT, h: 540 },

    // Divider between Security Office & Entry Hall (with doorway at x=100..180)
    { id: 'w-sec-1', x: 18, y: 252, w: 82, h: 14 },
    { id: 'w-sec-2', x: 180, y: 252, w: 68, h: 14 },

    // Divider east of Security Office (doorway into corridor y=196..252)
    { id: 'w-sec-east', x: 318, y: 18, w: 14, h: 150 },

    // Divider north of Guard Lounge / Corridor (doorway x=580..652)
    { id: 'w-lounge-1', x: 468, y: 188, w: 112, h: 14 },
    { id: 'w-lounge-2', x: 652, y: 188, w: 116, h: 14 },
    { id: 'w-lounge-west', x: 468, y: 18, w: 14, h: 120 },

    // Divider between Entry Hall & Storage (doorway y=370..446)
    { id: 'w-store-west-1', x: 248, y: 308, w: 14, h: 62 },
    { id: 'w-store-west-2', x: 248, y: 446, w: 14, h: 76 },

    // Divider between Storage & Corridor (doorway x=360..440)
    { id: 'w-store-top-1', x: 248, y: 308, w: 112, h: 14 },
    { id: 'w-store-top-2', x: 440, y: 308, w: 98, h: 14 },

    // Divider west of Exit Airlock (doorway y=218..292)
    { id: 'w-exit-1', x: 754, y: 18, w: 14, h: 200 },
    { id: 'w-exit-2', x: 754, y: 292, w: 14, h: 230 },
  ];

  // Furniture & solid props
  const furniture = [
    // Security Office
    { id: 'sec-desk', kind: 'desk', x: 62, y: 74, w: 98, h: 42 },
    { id: 'sec-server', kind: 'server', x: 236, y: 34, w: 62, h: 34 },
    { id: 'sec-cabinet', kind: 'cabinet', x: 34, y: 170, w: 40, h: 52 },

    // Entry Hall
    { id: 'entry-bench', kind: 'sofa', x: 52, y: 444, w: 108, h: 36 },

    // Storage Room
    { id: 'crate-1', kind: 'crate', x: 294, y: 366, w: 54, h: 44 },
    { id: 'crate-2', kind: 'crate', x: 294, y: 432, w: 54, h: 44 },
    { id: 'crate-3', kind: 'crate', x: 438, y: 416, w: 66, h: 52 },

    // Guard Lounge
    { id: 'lounge-table', kind: 'table', x: 562, y: 84, w: 92, h: 48 },
    { id: 'lounge-sofa', kind: 'sofa', x: 562, y: 34, w: 92, h: 30 },

    // Exit Airlock cover crate
    { id: 'exit-crate', kind: 'crate', x: 806, y: 120, w: 62, h: 46 },
  ];

  // Hiding areas (shadowed alcoves / closets)
  const hidingZones = [
    { id: 'hide-entry', label: 'SHADOW ALCOVE', x: 184, y: 454, w: 54, h: 54 },
    { id: 'hide-storage', label: 'STORAGE CLOSET', x: 362, y: 454, w: 62, h: 54 },
    { id: 'hide-corridor', label: 'DARK RECESS', x: 362, y: 120, w: 68, h: 58 },
    { id: 'hide-airlock', label: 'SHADOW CORNER', x: 786, y: 440, w: 72, h: 64 },
  ];

  // Interactive objects
  const interactables = [
    { id: 'keycard', label: 'Keycard', x: 96, y: 126, w: 30, h: 20, collected: false },
    { id: 'exit-door', label: 'Exit Door', x: 904, y: 218, w: 38, h: 74 },
  ];

  // Speed scales slightly by level
  const speedMult = levelId === 'basement' ? 1.3 : levelId === 'study' ? 1.15 : 1.0;

  // Patrolling guards
  const guards = [
    {
      x: 420,
      y: 236,
      w: 30,
      h: 22,
      minX: 332,
      maxX: 730,
      speed: 95 * speedMult,
      dir: 1,
    },
    {
      x: 560,
      y: 382,
      w: 30,
      h: 22,
      minX: 370,
      maxX: 710,
      speed: 78 * speedMult,
      dir: -1,
    },
  ];

  return {
    rooms,
    walls,
    furniture,
    hidingZones,
    interactables,
    guards,
    spawn: { x: 90, y: 360 },
  };
}
