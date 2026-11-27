// Gobble Getaway — tuning and palette in one place.
//
// The turkey sprints from the farmyard to the pine woods, 1200 metres of
// fences, hay bales, rolling pumpkins, the farmer's carving knives and the
// kitchen oven. Everything here is a number a playtest can argue with.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 566;
export const TURKEY_X = 250;
export const GOAL_DISTANCE = 1200; // metres to the woods: escape
export const PIXELS_PER_METRE = 14;

// The bird. Width and height are the standing box; sliding halves the height.
export const TURKEY = {
  width: 66,
  height: 58,
  slideHeight: 30,
  gravity: 2600,
  jumpSpeed: 920,
  doubleJumpSpeed: 800,
  slideSeconds: 0.55,
};

// Speed of the scroll in pixels per second, by distance run.
export const SPEED = { start: 265, perMetre: 0.22, max: 560 };

export const LIVES_START = 3;
export const LIVES_MAX = 4;
export const INVULNERABLE_SECONDS = 1.4;

// Points.
export const SCORE = { perMetre: 1, corn: 50, pie: 150, feather: 25, escapeBonus: 500 };

// The farmer starts this far behind the turkey (pixels) and lunges closer
// on every hit; he drifts back when the turkey runs clean.
export const FARMER = { startGap: 210, lunge: 62, driftBack: 14, catchGap: 26 };

// Three stages. Each names what spawns, how often, and the sky it runs under.
export const STAGES = [
  {
    name: 'Farmyard',
    from: 0,
    to: 400,
    skyTop: '#2e1a4e',
    skyMid: '#c65a2e',
    skyLow: '#f2a541',
    ground: '#6b4423',
    grass: '#7d9b3a',
    hazards: ['fence', 'hay', 'pumpkin', 'mud'],
    gap: [1.05, 1.7],
    knifeEvery: null,
  },
  {
    name: 'Barn & Kitchen',
    from: 400,
    to: 800,
    skyTop: '#1c1038',
    skyMid: '#8e2f32',
    skyLow: '#e07b39',
    ground: '#5d3a20',
    grass: '#8a7a2e',
    hazards: ['fence', 'hay', 'pumpkin', 'oven', 'mud'],
    gap: [0.9, 1.45],
    knifeEvery: 3.8,
  },
  {
    name: 'Pine Woods',
    from: 800,
    to: 1200,
    skyTop: '#0d1f33',
    skyMid: '#274b63',
    skyLow: '#d97b2f',
    ground: '#4a3220',
    grass: '#4e7a35',
    hazards: ['fence', 'hay', 'pumpkin', 'oven', 'mud'],
    gap: [0.75, 1.2],
    knifeEvery: 3.2,
  },
];

// Hazard shapes: width, height, and how much of the box counts (forgiveness).
export const HAZARDS = {
  fence: { width: 26, height: 64, shrink: 0.22 },
  hay: { width: 62, height: 58, shrink: 0.18 },
  pumpkin: { width: 52, height: 46, shrink: 0.2, rollSpeed: 120 },
  oven: { width: 96, height: 78, shrink: 0.14, flameHeight: 70, flameSeconds: 1.1, restSeconds: 1.4 },
  mud: { width: 120, height: 12, shrink: 0, slows: 0.55 },
};

// A thrown knife flies at chest height: slide under it, or jump clean over it.
export const KNIFE = { width: 54, height: 14, speed: 620, flyHeight: 45 };

// Pickups.
export const PICKUPS = {
  corn: { width: 34, height: 44, bob: 6 },
  pie: { width: 40, height: 30, bob: 8 },
  feather: { width: 36, height: 40, bob: 10 },
};

// Autumn palette for the bird, the farmer and the props.
export const PALETTE = {
  turkeyBody: '#6d4a2f',
  turkeyDark: '#4e3018',
  turkeyLight: '#8a6742',
  tailA: '#b4762a',
  tailB: '#8e3b1f',
  tailC: '#d9a03c',
  wattle: '#c22f2f',
  beak: '#e8a33d',
  farmerShirt: '#7a2e2e',
  farmerOveralls: '#3f5a78',
  farmerHat: '#8a6b3a',
  farmerSkin: '#e8b98a',
  knifeBlade: '#d7dde3',
  ovenBody: '#3a3a40',
  ovenGlow: '#ff7a1a',
};
