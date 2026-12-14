// The bay, the pier, the evening: where you can stand, what the shop sells,
// and the one state object every other module reads.

export const VIEW = { w: 1280, h: 720, surfaceY: 408, floorY: 692 };

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', x: 300,
    note: 'Warm, weedy, honest. Pike country before dark.',
    floor: 560, // the bottom rises here; deep lures snag the weed
  },
  {
    id: 'pier', name: 'Pier End', x: 470,
    note: 'The old boards. Everything passes under them eventually.',
    floor: 660,
  },
  {
    id: 'rocks', name: 'Rocky Deep', x: 640,
    note: 'Cold water off the point. Bring line you trust.',
    floor: 692,
  },
];

// Gear tiers. Each row is the next thing money can do for you; the shop
// shows one card per track and the stat that actually changes.
export const GEAR = {
  rod: {
    label: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Bamboo Cane', price: 0, cast: 1.0, tensionCap: 1.0, note: 'Grandfather\u2019s. It creaks in a friendly way.' },
      { name: 'Harbor Glass Rod', price: 60, cast: 1.18, tensionCap: 1.22, note: 'Casts farther, bends instead of arguing.' },
      { name: 'Duskline Carbon', price: 170, cast: 1.38, tensionCap: 1.5, note: 'Feather-light. The fish feel it last.' },
    ],
  },
  line: {
    label: 'Line', icon: 'line',
    tiers: [
      { name: 'Twine 4 lb', price: 0, strength: 1.0, note: 'Fine for minnows and apologies.' },
      { name: 'Braided 12 lb', price: 45, strength: 1.45, note: 'Forgives one mistake per fish.' },
      { name: 'Ghostwire 25 lb', price: 140, strength: 2.1, note: 'Nearly invisible. Nearly unbreakable.' },
    ],
  },
  lure: {
    label: 'Lure', icon: 'lure',
    tiers: [
      { name: 'Bread Crumb', price: 0, tier: 0, note: 'The ducks have opinions about this.' },
      { name: 'Copper Spoon', price: 55, tier: 1, note: 'Flashes like a dropped coin at dusk.' },
      { name: 'Firefly Jig', price: 150, tier: 2, note: 'Glows. The deep water notices.' },
    ],
  },
  creel: {
    label: 'Creel', icon: 'creel',
    tiers: [
      { name: 'Cloth Sack', price: 0, cap: 6, note: 'Holds six fish and one smell.' },
      { name: 'Wicker Creel', price: 40, cap: 10, note: 'Proper. The pier nods at you now.' },
      { name: 'Ice Chest', price: 110, cap: 16, note: 'Fish stay fresh, prices stay honest.' },
    ],
  },
};

export const DAY = { startHour: 16, endHour: 22, goalCoins: 300 };

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Sky keyframes through the evening: [hour, top, horizon, waterTop, waterDeep, sun]
export const SKY_KEYS = [
  [16.0, '#7ec8e8', '#fdeec9', '#3d8fa8', '#17506b', '#fff3b0'],
  [17.5, '#6fa8dc', '#ffd9a0', '#357f9e', '#14455f', '#ffe08a'],
  [18.7, '#5a6fb8', '#ffb37a', '#2c6a8c', '#103a55', '#ffb35c'],
  [19.6, '#3d4478', '#f28c6b', '#245a7d', '#0d3049', '#ff8a5c'],
  [20.4, '#232a52', '#8a5a7d', '#1a4a6b', '#0a2740', '#e8e4f0'],
  [21.2, '#141b38', '#3d4470', '#123c5c', '#071e33', '#f2f0e0'],
  [22.0, '#0e1430', '#2c3460', '#0e3352', '#061a2e', '#f2f0e0'],
];

function hexLerp(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function skyAt(hour) {
  const keys = SKY_KEYS;
  if (hour <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (hour <= keys[i][0]) {
      const t = (hour - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      return keys[i].slice(1).map((c, j) => hexLerp(keys[i - 1][j + 1], c, t));
    }
  }
  return keys[keys.length - 1].slice(1);
}

export function newGame(rng) {
  return {
    rng,
    phase: 'title', // title | idle | charging | flying | waiting | bite | fight | landed | dayend
    panel: null, // null | 'shop' | 'log'
    hour: DAY.startHour,
    coins: 25,
    earnedToday: 0,
    spotIndex: 1,
    anglerX: SPOTS[1].x,
    wind: 0, // -1..1, positive blows the cast right
    gear: { rod: 0, line: 0, lure: 0, creel: 0 },
    creel: [], // landed catches not yet sold
    log: [], // every catch of the evening, sold or not
    best: {}, // speciesId -> heaviest kg
    casts: 0,
    hooked: 0,
    snapped: 0,
    message: '',
    messageUntil: 0,
    time: 0,
    shake: 0,
    fish: [], // ambient swimmers
    particles: [],
    ripples: [],
    cast: null, // the live cast/fight, see angler.js
    lastCatch: null,
    muted: false,
    dayOver: false,
    goalMet: false,
  };
}

export const spotOf = (g) => SPOTS[g.spotIndex];
export const rodOf = (g) => GEAR.rod.tiers[g.gear.rod];
export const lineOf = (g) => GEAR.line.tiers[g.gear.line];
export const lureOf = (g) => GEAR.lure.tiers[g.gear.lure];
export const creelCap = (g) => GEAR.creel.tiers[g.gear.creel].cap;
export const creelValue = (g) => g.creel.reduce((s, c) => s + c.value, 0);

export function say(g, text, seconds = 2.6) {
  g.message = text;
  g.messageUntil = g.time + seconds;
}
