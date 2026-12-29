export const LEVELS = [
  {
    id: 'living-room',
    number: 1,
    name: 'Living Room',
    description: 'A dimly lit safehouse living room. The front door is bolted shut.',
    timeLimitSeconds: 180,
  },
  {
    id: 'study',
    number: 2,
    name: 'Locked Study',
    description: 'Scattered dossiers, a safe, and a ticking wall clock.',
    timeLimitSeconds: 240,
  },
  {
    id: 'basement',
    number: 3,
    name: 'The Basement',
    description: 'Cold concrete and heavy steel. Find the final exit code.',
    timeLimitSeconds: 300,
  },
  {
    id: 'rooftop',
    number: 4,
    name: 'Rooftop Exit',
    description: 'Final extraction. Bypass the rooftop cameras and guards to escape.',
    timeLimitSeconds: 300,
  },
  {
    id: 'extraction',
    number: 5,
    name: 'Final Escape',
    description: 'The ultimate stealth challenge. Outsmart guards, cameras, gates, and lasers.',
    timeLimitSeconds: 360,
  },
];

export const ROOMS = Object.fromEntries(
  LEVELS.map((level) => [level.id, level])
);
