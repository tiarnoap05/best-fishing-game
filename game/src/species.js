// The fish of Duskline bay: seven species, each with its own hours, its own
// water, its own temper on the line. The art for each lives in fishart.js,
// keyed by the same id.

export const SPECIES = [
  {
    id: 'minnow', name: 'Ember Minnow', latin: 'Phoxinus vesper',
    blurb: 'A thumb of living copper. The pier cats owe it rent.',
    depth: [0.08, 0.3], spots: ['reeds', 'pier'], hours: [16, 20],
    weightKg: [0.05, 0.3], lengthCm: [8, 16], value: 4, rarity: 1,
    strength: 0.25, stamina: 0.3, surge: 0.2, nibble: 3,
    body: '#e8843c', belly: '#ffd9a0', fin: '#c85a24', stripe: '#a03d14',
  },
  {
    id: 'perch', name: 'Glass Perch', latin: 'Perca vitrea',
    blurb: 'So clear you can watch its heart argue with the hook.',
    depth: [0.25, 0.55], spots: ['reeds', 'pier', 'rocks'], hours: [16, 21],
    weightKg: [0.3, 1.4], lengthCm: [18, 38], value: 12, rarity: 1,
    strength: 0.45, stamina: 0.5, surge: 0.35, nibble: 2,
    body: '#b8d4d8', belly: '#eef7f4', fin: '#7fa8b4', stripe: '#5d8896',
  },
  {
    id: 'bream', name: 'Copper Bream', latin: 'Abramis cuprea',
    blurb: 'Round as a dropped coin, and about as eager to leave.',
    depth: [0.45, 0.75], spots: ['pier', 'rocks'], hours: [16.5, 21.5],
    weightKg: [0.8, 3.2], lengthCm: [28, 52], value: 26, rarity: 2,
    strength: 0.65, stamina: 0.75, surge: 0.4, nibble: 2,
    body: '#c47a3a', belly: '#f2c184', fin: '#96531f', stripe: '#7c4218',
  },
  {
    id: 'pike', name: 'Reed Pike', latin: 'Esox arundinis',
    blurb: 'A green torpedo that has read your diary and disapproves.',
    depth: [0.2, 0.5], spots: ['reeds'], hours: [16, 19.5],
    weightKg: [1.2, 5.5], lengthCm: [45, 95], value: 48, rarity: 3,
    strength: 0.95, stamina: 0.6, surge: 0.85, nibble: 1,
    body: '#4d7a3a', belly: '#cfd9a3', fin: '#33541f', stripe: '#2c4a1c',
  },
  {
    id: 'catfish', name: 'Moon Catfish', latin: 'Silurus lunae',
    blurb: 'Whiskers first, opinions later. Only clocks in after dark.',
    depth: [0.65, 0.95], spots: ['pier', 'rocks'], hours: [19, 22.5],
    weightKg: [2.0, 9.0], lengthCm: [50, 110], value: 70, rarity: 3,
    strength: 1.05, stamina: 1.0, surge: 0.55, nibble: 2,
    body: '#4a4a68', belly: '#9a97b8', fin: '#33334e', stripe: '#2a2a42',
  },
  {
    id: 'eel', name: 'Lantern Eel', latin: 'Anguilla lucerna',
    blurb: 'It carries its own light down where the pier lamps give up.',
    depth: [0.7, 1.0], spots: ['rocks'], hours: [19.5, 22.5],
    weightKg: [0.6, 2.4], lengthCm: [60, 130], value: 130, rarity: 4,
    strength: 0.8, stamina: 0.85, surge: 0.95, nibble: 1,
    body: '#2e6b6b', belly: '#a8e6d5', fin: '#1d4a4a', stripe: '#b8ffd9',
  },
  {
    id: 'kingcarp', name: 'Old King Carp', latin: 'Cyprinus rex',
    blurb: 'One fish. Every angler on this pier has a story about him.',
    depth: [0.5, 0.9], spots: ['pier', 'rocks'], hours: [17.5, 22],
    weightKg: [6.0, 14.0], lengthCm: [80, 130], value: 320, rarity: 5,
    strength: 1.45, stamina: 1.5, surge: 0.8, nibble: 3,
    body: '#d9a441', belly: '#f7e3ae', fin: '#a8741f', stripe: '#8a5c14',
  },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// How likely a species is to be the one that finds your lure, given where
// you stand, what o'clock the sky says, how deep the lure hangs, and what
// is tied to the end of the line. Zero means: not here, not now.
export function biteWeight(sp, spotId, hour, depth01, lureTier) {
  if (!sp.spots.includes(spotId)) return 0;
  if (hour < sp.hours[0] || hour > sp.hours[1]) return 0;
  const mid = (sp.depth[0] + sp.depth[1]) / 2;
  const spread = Math.max(0.12, (sp.depth[1] - sp.depth[0]) / 2);
  const depthFit = Math.max(0, 1 - Math.abs(depth01 - mid) / (spread * 1.9));
  if (depthFit <= 0) return 0;
  const common = [0, 34, 22, 11, 4.5, 1.1][sp.rarity];
  // Better lures do not summon fish from nowhere; they tilt the table
  // toward the rare end of it.
  const lureTilt = 1 + lureTier * 0.55 * (sp.rarity - 1);
  return common * depthFit * lureTilt;
}

export function rollCatch(rng, sp) {
  const t = rng.bell();
  const weight = sp.weightKg[0] + t * (sp.weightKg[1] - sp.weightKg[0]);
  const length = sp.lengthCm[0] + t * (sp.lengthCm[1] - sp.lengthCm[0]);
  const trophy = t > 0.86;
  const value = Math.round(sp.value * (0.55 + t * 1.15) * (trophy ? 1.6 : 1));
  return { species: sp, weightKg: weight, lengthCm: length, value, trophy, sizeT: t };
}
