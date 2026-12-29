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

  // Level 2: Layered Locked Study with 3 guards, varied patrol routes
  // (horizontal, vertical, and rectangular loop), more obstacles, and strategic hiding spots.
  if (levelId === 'study') {
    const rooms = [
      { name: 'FOYER', x: 18, y: 310, w: 190, h: 212, color: '#1b2029' },
      { name: 'WEST ARCHIVE', x: 18, y: 18, w: 220, h: 274, color: '#1a202b' },
      { name: 'CENTRAL HALL', x: 208, y: 200, w: 340, h: 322, color: '#171c24' },
      { name: 'LOCKED STUDY', x: 252, y: 18, w: 320, h: 168, color: '#1e222e' },
      { name: 'EAST GALLERY', x: 562, y: 18, w: 210, h: 504, color: '#1b1d26' },
      { name: 'ESCAPE BALCONY', x: 786, y: 18, w: 156, h: 504, color: '#142021' },
    ];

    const walls = [
      // Outer perimeter
      { id: 'wall-top', x: 0, y: 0, w: 960, h: wallT },
      { id: 'wall-bottom', x: 0, y: 540 - wallT, w: 960, h: wallT },
      { id: 'wall-left', x: 0, y: 0, w: wallT, h: 540 },
      { id: 'wall-right', x: 960 - wallT, y: 0, w: wallT, h: 540 },

      // Foyer / West Archive divider (doorway x=82..152)
      { id: 'l2-foyer-n1', x: 18, y: 292, w: 64, h: 14 },
      { id: 'l2-foyer-n2', x: 152, y: 292, w: 56, h: 14 },

      // West Archive / Study divider (doorway y=96..162)
      { id: 'l2-arch-e1', x: 238, y: 18, w: 14, h: 78 },
      { id: 'l2-arch-e2', x: 238, y: 162, w: 14, h: 44 },

      // Foyer / Central Hall divider (doorway y=384..456)
      { id: 'l2-foyer-e1', x: 208, y: 306, w: 14, h: 78 },
      { id: 'l2-foyer-e2', x: 208, y: 456, w: 14, h: 66 },

      // Study south wall (doorway x=376..450)
      { id: 'l2-study-s1', x: 252, y: 186, w: 124, h: 14 },
      { id: 'l2-study-s2', x: 450, y: 186, w: 112, h: 14 },

      // East Gallery west wall (two doorways: y=92..162 and y=360..436)
      { id: 'l2-gal-w1', x: 562, y: 18, w: 14, h: 74 },
      { id: 'l2-gal-w2', x: 562, y: 162, w: 14, h: 198 },
      { id: 'l2-gal-w3', x: 562, y: 436, w: 14, h: 86 },

      // Escape Balcony west wall (doorway y=226..306)
      { id: 'l2-exit-w1', x: 772, y: 18, w: 14, h: 208 },
      { id: 'l2-exit-w2', x: 772, y: 306, w: 14, h: 216 },
    ];

    const furniture = [
      // West Archive bookshelves
      { id: 'l2-shelf-1', kind: 'cabinet', x: 56, y: 66, w: 46, h: 92 },
      { id: 'l2-shelf-2', kind: 'cabinet', x: 146, y: 66, w: 46, h: 92 },

      // Locked Study desk & server
      { id: 'l2-study-desk', kind: 'desk', x: 356, y: 46, w: 112, h: 42 },
      { id: 'l2-study-server', kind: 'server', x: 274, y: 34, w: 56, h: 32 },

      // Central Hall cover obstacles
      { id: 'l2-hall-table', kind: 'table', x: 342, y: 332, w: 92, h: 52 },
      { id: 'l2-hall-crate', kind: 'crate', x: 278, y: 434, w: 56, h: 46 },

      // East Gallery display obstacles
      { id: 'l2-gal-crate-1', kind: 'crate', x: 642, y: 196, w: 56, h: 56 },
      { id: 'l2-gal-sofa', kind: 'sofa', x: 626, y: 34, w: 86, h: 30 },

      // Escape Balcony cover
      { id: 'l2-exit-crate', kind: 'crate', x: 816, y: 132, w: 58, h: 46 },
    ];

    const hidingZones = [
      { id: 'l2-hide-foyer', label: 'HIDING SPOT', x: 34, y: 446, w: 56, h: 56 },
      { id: 'l2-hide-arch', label: 'HIDING SPOT', x: 170, y: 222, w: 56, h: 56 },
      { id: 'l2-hide-study', label: 'HIDING SPOT', x: 492, y: 34, w: 56, h: 56 },
      { id: 'l2-hide-hall', label: 'HIDING SPOT', x: 486, y: 444, w: 60, h: 56 },
      { id: 'l2-hide-gal', label: 'HIDING SPOT', x: 702, y: 444, w: 56, h: 56 },
    ];

    const interactables = [
      { id: 'keycard', label: 'Keycard', x: 396, y: 98, w: 30, h: 20, collected: false },
      { id: 'exit-door', label: 'Exit Door', x: 904, y: 226, w: 38, h: 80 },
    ];

    const guards = [
      // Guard 1: Horizontal patrol across the Locked Study
      {
        x: 310,
        y: 132,
        w: 30,
        h: 22,
        waypoints: [
          { x: 274, y: 132 },
          { x: 516, y: 132 },
        ],
        speed: 88,
        dir: 1,
        turnDelay: 0.7,
      },
      // Guard 2: Rectangular loop patrol around the Central Hall table
      {
        x: 264,
        y: 264,
        w: 30,
        h: 22,
        waypoints: [
          { x: 264, y: 264 },
          { x: 486, y: 264 },
          { x: 486, y: 416 },
          { x: 264, y: 416 },
        ],
        speed: 82,
        dir: 1,
        turnDelay: 0.55,
      },
      // Guard 3: Vertical patrol through the East Gallery
      {
        x: 610,
        y: 112,
        w: 30,
        h: 22,
        waypoints: [
          { x: 610, y: 98 },
          { x: 610, y: 430 },
        ],
        speed: 94,
        dir: 1,
        turnDelay: 0.6,
      },
    ];

    return {
      rooms,
      walls,
      furniture,
      hidingZones,
      interactables,
      guards,
      spawn: { x: 112, y: 368 },
    };
  }

  // Level 3: The Basement — rotating security cameras, moving vision cones,
  // locked security gate, and interactive switches.
  if (levelId === 'basement') {
    const rooms = [
      { name: 'SECURITY OFFICE', x: 18, y: 18, w: 280, h: 234, color: '#1a222c' },
      { name: 'ENTRY TUNNEL', x: 18, y: 266, w: 230, h: 256, color: '#1b2029' },
      { name: 'VAULT CORRIDOR', x: 248, y: 18, w: 492, h: 504, color: '#161b23' },
      { name: 'EXIT AIRLOCK', x: 754, y: 18, w: 188, h: 504, color: '#142021' },
    ];

    const walls = [
      { id: 'wall-top', x: 0, y: 0, w: 960, h: wallT },
      { id: 'wall-bottom', x: 0, y: 540 - wallT, w: 960, h: wallT },
      { id: 'wall-left', x: 0, y: 0, w: wallT, h: 540 },
      { id: 'wall-right', x: 960 - wallT, y: 0, w: wallT, h: 540 },

      // Security Office / Entry Tunnel divider (doorway x=96..176)
      { id: 'l3-sec-s1', x: 18, y: 252, w: 78, h: 14 },
      { id: 'l3-sec-s2', x: 176, y: 252, w: 72, h: 14 },

      // Security Office east wall (doorway y=86..160)
      { id: 'l3-sec-e1', x: 298, y: 18, w: 14, h: 68 },
      { id: 'l3-sec-e2', x: 298, y: 160, w: 14, h: 106 },

      // Entry Tunnel east wall (doorway y=346..428)
      { id: 'l3-ent-e1', x: 248, y: 266, w: 14, h: 80 },
      { id: 'l3-ent-e2', x: 248, y: 428, w: 14, h: 94 },

      // Exit Airlock west wall (locked gate fills y=220..308)
      { id: 'l3-exit-w1', x: 740, y: 18, w: 14, h: 202 },
      { id: 'l3-exit-w2', x: 740, y: 308, w: 14, h: 214 },
    ];

    const lockedDoors = [
      { id: 'security-gate', label: 'Security Gate', x: 740, y: 220, w: 14, h: 88, open: false },
    ];

    const furniture = [
      { id: 'l3-desk', kind: 'desk', x: 64, y: 66, w: 96, h: 40 },
      { id: 'l3-server-1', kind: 'server', x: 212, y: 34, w: 62, h: 34 },
      { id: 'l3-crate-1', kind: 'crate', x: 432, y: 148, w: 62, h: 52 },
      { id: 'l3-crate-2', kind: 'crate', x: 432, y: 342, w: 62, h: 52 },
      { id: 'l3-crate-3', kind: 'crate', x: 584, y: 236, w: 66, h: 56 },
    ];

    const hidingZones = [
      { id: 'l3-hide-1', label: 'SHADOW ALCOVE', x: 180, y: 452, w: 56, h: 56 },
      { id: 'l3-hide-2', label: 'DARK RECESS', x: 346, y: 452, w: 64, h: 56 },
      { id: 'l3-hide-3', label: 'DARK RECESS', x: 522, y: 34, w: 64, h: 56 },
      { id: 'l3-hide-4', label: 'SHADOW CORNER', x: 666, y: 452, w: 60, h: 56 },
    ];

    const interactables = [
      { id: 'keycard', label: 'Keycard', x: 96, y: 118, w: 30, h: 20, collected: false },
      { id: 'switch-cam', label: 'Camera Override Switch', x: 356, y: 56, w: 34, h: 24, activated: false },
      { id: 'switch-gate', label: 'Gate Unlock Switch', x: 626, y: 458, w: 34, h: 24, activated: false },
      { id: 'exit-door', label: 'Exit Door', x: 904, y: 224, w: 38, h: 80 },
    ];

    const cameras = [
      {
        id: 'cam-north',
        x: 500,
        y: 26,
        minAngle: Math.PI * 0.25,
        maxAngle: Math.PI * 0.75,
        angle: Math.PI * 0.5,
        sweepSpeed: 0.75,
        range: 165,
        halfFov: 0.28,
        active: true,
        suspicion: 0,
      },
      {
        id: 'cam-south',
        x: 556,
        y: 514,
        minAngle: -Math.PI * 0.75,
        maxAngle: -Math.PI * 0.25,
        angle: -Math.PI * 0.5,
        sweepSpeed: 0.85,
        range: 165,
        halfFov: 0.28,
        active: true,
        suspicion: 0,
      },
    ];

    const guards = [
      {
        x: 340,
        y: 256,
        w: 30,
        h: 22,
        waypoints: [
          { x: 340, y: 256 },
          { x: 520, y: 256 },
        ],
        speed: 96,
        dir: 1,
        turnDelay: 0.55,
      },
      {
        x: 682,
        y: 120,
        w: 30,
        h: 22,
        waypoints: [
          { x: 682, y: 96 },
          { x: 682, y: 420 },
        ],
        speed: 102,
        dir: 1,
        turnDelay: 0.5,
      },
    ];

    return {
      rooms,
      walls,
      lockedDoors,
      furniture,
      hidingZones,
      interactables,
      cameras,
      guards,
      spawn: { x: 102, y: 368 },
    };
  }

  // Level 4: Rooftop Extraction — finale combining guards, cameras, switch, locked gate & exit.
  if (levelId === 'rooftop') {
    const rooms = [
      { name: 'STAIRWELL', x: 18, y: 18, w: 180, h: 504, color: '#1a202c' },
      { name: 'ROOF DECK', x: 198, y: 18, w: 542, h: 504, color: '#151b24' },
      { name: 'HELIPAD', x: 754, y: 18, w: 188, h: 504, color: '#142021' },
    ];

    const walls = [
      { id: 'wall-top', x: 0, y: 0, w: 960, h: wallT },
      { id: 'wall-bottom', x: 0, y: 540 - wallT, w: 960, h: wallT },
      { id: 'wall-left', x: 0, y: 0, w: wallT, h: 540 },
      { id: 'wall-right', x: 960 - wallT, y: 0, w: wallT, h: 540 },

      // Stairwell divider (two doorways: y=110..180 and y=350..420)
      { id: 'l4-st-1', x: 198, y: 18, w: 14, h: 92 },
      { id: 'l4-st-2', x: 198, y: 180, w: 14, h: 170 },
      { id: 'l4-st-3', x: 198, y: 420, w: 14, h: 102 },

      // Helipad divider (locked gate y=224..312)
      { id: 'l4-hp-1', x: 740, y: 18, w: 14, h: 206 },
      { id: 'l4-hp-2', x: 740, y: 312, w: 14, h: 210 },
    ];

    const lockedDoors = [
      { id: 'security-gate', label: 'Helipad Gate', x: 740, y: 224, w: 14, h: 88, open: false },
    ];

    const furniture = [
      { id: 'l4-vent-1', kind: 'server', x: 340, y: 120, w: 72, h: 48 },
      { id: 'l4-vent-2', kind: 'server', x: 340, y: 370, w: 72, h: 48 },
      { id: 'l4-crate-1', kind: 'crate', x: 540, y: 236, w: 68, h: 56 },
    ];

    const hidingZones = [
      { id: 'l4-hide-1', label: 'SHADOW ALCOVE', x: 242, y: 452, w: 62, h: 56 },
      { id: 'l4-hide-2', label: 'DARK RECESS', x: 458, y: 34, w: 62, h: 56 },
      { id: 'l4-hide-3', label: 'SHADOW CORNER', x: 660, y: 452, w: 60, h: 56 },
    ];

    const interactables = [
      { id: 'keycard', label: 'Keycard', x: 86, y: 256, w: 30, h: 20, collected: false },
      { id: 'switch-cam', label: 'Camera Override Switch', x: 252, y: 44, w: 34, h: 24, activated: false },
      { id: 'switch-gate', label: 'Helipad Gate Switch', x: 560, y: 458, w: 34, h: 24, activated: false },
      { id: 'exit-door', label: 'Exit Door', x: 904, y: 224, w: 38, h: 84 },
    ];

    const cameras = [
      {
        id: 'l4-cam-1',
        x: 470,
        y: 26,
        minAngle: Math.PI * 0.25,
        maxAngle: Math.PI * 0.75,
        angle: Math.PI * 0.5,
        sweepSpeed: 0.9,
        range: 170,
        halfFov: 0.28,
        active: true,
        suspicion: 0,
      },
      {
        id: 'l4-cam-2',
        x: 610,
        y: 514,
        minAngle: -Math.PI * 0.75,
        maxAngle: -Math.PI * 0.25,
        angle: -Math.PI * 0.5,
        sweepSpeed: 0.95,
        range: 170,
        halfFov: 0.28,
        active: true,
        suspicion: 0,
      },
    ];

    const guards = [
      {
        x: 270,
        y: 226,
        w: 30,
        h: 22,
        waypoints: [
          { x: 270, y: 226 },
          { x: 486, y: 226 },
        ],
        speed: 105,
        dir: 1,
        turnDelay: 0.45,
      },
      {
        x: 668,
        y: 110,
        w: 30,
        h: 22,
        waypoints: [
          { x: 668, y: 96 },
          { x: 668, y: 416 },
        ],
        speed: 110,
        dir: 1,
        turnDelay: 0.45,
      },
    ];

    const lasers = [
      // Synchronized alternating laser barriers across the Roof Deck
      { id: 'laser-1', x: 300, y: 18, w: 6, h: 170, cycle: 3.6, onDuration: 1.8, phase: 0 },
      { id: 'laser-2', x: 420, y: 188, w: 6, h: 164, cycle: 3.6, onDuration: 1.8, phase: 1.8 },
      { id: 'laser-3', x: 520, y: 352, w: 6, h: 170, cycle: 3.6, onDuration: 1.8, phase: 0 },
    ];

    const movingHazards = [
      // Sweeping security drone bar moving vertically between crates
      { id: 'drone-1', x: 455, y: 120, w: 22, h: 22, minY: 60, maxY: 450, speed: 125, dir: 1 },
      { id: 'drone-2', x: 632, y: 380, w: 22, h: 22, minY: 70, maxY: 450, speed: 135, dir: -1 },
    ];

    return {
      rooms,
      walls,
      lockedDoors,
      furniture,
      hidingZones,
      interactables,
      cameras,
      lasers,
      movingHazards,
      guards,
      spawn: { x: 100, y: 390 },
    };
  }

  // Level 5: Final Escape — combines guards, cameras, hiding spots, locked gate,
  // interactive switches, timed lasers, moving hazard, and final safe extraction zone.
  if (levelId === 'extraction') {
    const rooms = [
      { name: 'INFILTRATION BAY', x: 18, y: 18, w: 180, h: 504, color: '#1a202c' },
      { name: 'CORE COMPOUND', x: 198, y: 18, w: 542, h: 504, color: '#151922' },
      { name: 'FINAL SAFE ZONE', x: 754, y: 18, w: 188, h: 504, color: '#12241f' },
    ];

    const walls = [
      { id: 'wall-top', x: 0, y: 0, w: 960, h: wallT },
      { id: 'wall-bottom', x: 0, y: 540 - wallT, w: 960, h: wallT },
      { id: 'wall-left', x: 0, y: 0, w: wallT, h: 540 },
      { id: 'wall-right', x: 960 - wallT, y: 0, w: wallT, h: 540 },

      // Infiltration Bay divider (doorways y=90..158 and y=370..438)
      { id: 'l5-inf-1', x: 198, y: 18, w: 14, h: 72 },
      { id: 'l5-inf-2', x: 198, y: 158, w: 14, h: 212 },
      { id: 'l5-inf-3', x: 198, y: 438, w: 14, h: 84 },

      // Final Safe Zone divider (locked gate y=224..312)
      { id: 'l5-sz-1', x: 740, y: 18, w: 14, h: 206 },
      { id: 'l5-sz-2', x: 740, y: 312, w: 14, h: 210 },
    ];

    const lockedDoors = [
      { id: 'security-gate', label: 'Vault Gate', x: 740, y: 224, w: 14, h: 88, open: false },
    ];

    const furniture = [
      { id: 'l5-desk', kind: 'desk', x: 60, y: 210, w: 84, h: 40 },
      { id: 'l5-srv-1', kind: 'server', x: 320, y: 120, w: 62, h: 40 },
      { id: 'l5-srv-2', kind: 'server', x: 320, y: 376, w: 62, h: 40 },
      { id: 'l5-table', kind: 'table', x: 486, y: 236, w: 86, h: 56 },
      { id: 'l5-crate', kind: 'crate', x: 618, y: 120, w: 54, h: 48 },
    ];

    const hidingZones = [
      { id: 'l5-hide-1', label: 'SHADOW ALCOVE', x: 234, y: 454, w: 58, h: 54 },
      { id: 'l5-hide-2', label: 'DARK RECESS', x: 416, y: 34, w: 60, h: 54 },
      { id: 'l5-hide-3', label: 'SHADOW CORNER', x: 656, y: 454, w: 60, h: 54 },
      { id: 'l5-hide-4', label: 'SAFE COVER', x: 416, y: 454, w: 60, h: 54 },
    ];

    const interactables = [
      { id: 'keycard', label: 'Keycard', x: 88, y: 266, w: 30, h: 20, collected: false },
      { id: 'switch-cam', label: 'Camera Override Switch', x: 242, y: 40, w: 34, h: 24, activated: false },
      { id: 'switch-gate', label: 'Vault Gate Switch', x: 526, y: 458, w: 34, h: 24, activated: false },
      { id: 'exit-door', label: 'Exit Door', x: 904, y: 224, w: 38, h: 88 },
    ];

    const cameras = [
      {
        id: 'l5-cam-1',
        x: 452,
        y: 26,
        minAngle: Math.PI * 0.25,
        maxAngle: Math.PI * 0.75,
        angle: Math.PI * 0.5,
        sweepSpeed: 0.95,
        range: 170,
        halfFov: 0.28,
        active: true,
        suspicion: 0,
      },
      {
        id: 'l5-cam-2',
        x: 590,
        y: 514,
        minAngle: -Math.PI * 0.75,
        maxAngle: -Math.PI * 0.25,
        angle: -Math.PI * 0.5,
        sweepSpeed: 1.0,
        range: 170,
        halfFov: 0.28,
        active: true,
        suspicion: 0,
      },
    ];

    const lasers = [
      { id: 'l5-laser-1', x: 294, y: 18, w: 6, h: 170, cycle: 3.4, onDuration: 1.7, phase: 0 },
      { id: 'l5-laser-2', x: 404, y: 188, w: 6, h: 164, cycle: 3.4, onDuration: 1.7, phase: 1.7 },
    ];

    const movingHazards = [
      { id: 'l5-drone-1', x: 604, y: 180, w: 22, h: 22, minY: 185, maxY: 450, speed: 140, dir: 1 },
    ];

    const guards = [
      {
        x: 248,
        y: 256,
        w: 30,
        h: 22,
        waypoints: [
          { x: 248, y: 256 },
          { x: 446, y: 256 },
        ],
        speed: 100,
        dir: 1,
        turnDelay: 0.5,
      },
      {
        x: 470,
        y: 190,
        w: 30,
        h: 22,
        waypoints: [
          { x: 470, y: 190 },
          { x: 584, y: 190 },
          { x: 584, y: 318 },
          { x: 470, y: 318 },
        ],
        speed: 96,
        dir: 1,
        turnDelay: 0.45,
      },
      {
        x: 682,
        y: 108,
        w: 30,
        h: 22,
        waypoints: [
          { x: 682, y: 90 },
          { x: 682, y: 422 },
        ],
        speed: 112,
        dir: 1,
        turnDelay: 0.4,
      },
    ];

    return {
      rooms,
      walls,
      lockedDoors,
      furniture,
      hidingZones,
      interactables,
      cameras,
      lasers,
      movingHazards,
      guards,
      spawn: { x: 96, y: 400 },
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
