// Staging for screenshots: ?shot=cover|bite|catch|shop freezes the evening
// at a composed moment, so the pictures in screenshots/ are honest renders
// of this code at its best. Normal play never comes through here.

import { SPECIES, speciesById, rollCatch } from './species.js';
import { SPOTS } from './world.js';

function stockCreel(g, ids) {
  g.creel = ids.map((id) => rollCatch(g.rng, speciesById(id)));
  g.log = g.creel.map((c) => ({ ...c, hour: g.hour, spot: 'Pier End' }));
  for (const c of g.creel) g.best[c.species.id] = Math.max(g.best[c.species.id] || 0, c.weightKg);
}

function swimmers(g, list) {
  g.fish = list.map(([id, x, y, dir, scale]) => ({
    sp: speciesById(id), x, y, dir, speed: 22, scale,
    phase: x * 0.05, mood: 'cruise',
  }));
}

export function stageShot(g, name) {
  g.time = 12.34;
  g.wind = 0.35;
  if (name === 'cover') {
    // Golden hour, the Old King on the line, gauge singing, creel filling.
    g.hour = 18.85;
    g.phase = 'fight';
    g.spotIndex = 1;
    g.anglerX = SPOTS[1].x;
    g.coins = 84;
    g.earnedToday = 132;
    g.gear = { rod: 1, line: 1, lure: 1, creel: 1 };
    stockCreel(g, ['perch', 'bream', 'minnow']);
    const sp = speciesById('kingcarp');
    const caught = { species: sp, weightKg: 9.84, lengthCm: 112, value: 412, trophy: true, sizeT: 0.82 };
    g.cast = {
      fish: { sp, caught, x: 952, y: 512, runDir: 1, runTimer: 2, phase: 2.2, jumpT: 0 },
      dist: 11.4, stamina: 0.95, staminaMax: 1.72, tension: 0.78,
      surge: 1, surgeTimer: 0.4, overT: 0, reelClickT: 0,
    };
    g.casts = 9; g.hooked = 6; g.snapped = 1;
    swimmers(g, [
      ['perch', 820, 470, -1, 0.9], ['minnow', 700, 452, 1, 0.8],
      ['bream', 1080, 580, -1, 1.0], ['perch', 1160, 520, -1, 0.75],
    ]);
    g.ripples.push({ x: 952, y: 414, r: 10, t: 0.4, life: 1.6 });
    g.ripples.push({ x: 952, y: 418, r: 4, t: 0.1, life: 1.9 });
  } else if (name === 'bite') {
    // The plunge: bobber under, shadow committed, one heartbeat to strike.
    g.hour = 17.55;
    g.phase = 'bite';
    g.spotIndex = 0;
    g.anglerX = SPOTS[0].x;
    g.coins = 47;
    g.earnedToday = 38;
    stockCreel(g, ['minnow', 'perch']);
    g.cast = {
      lureX: 838, lureY: 512, depth01: 0.37, bobDip: 1, jigPulse: 0,
      committed: speciesById('pike'), biteEndsAt: 99, sweet: true,
    };
    swimmers(g, [
      ['pike', 884, 528, -1, 1.05], ['minnow', 660, 448, 1, 0.8],
      ['perch', 1040, 486, -1, 0.9], ['minnow', 1120, 440, -1, 0.7],
    ]);
    g.fish[0].mood = 'curious';
    g.ripples.push({ x: 838, y: 414, r: 8, t: 0.3, life: 1.4 });
    g.ripples.push({ x: 838, y: 418, r: 3, t: 0.05, life: 1.7 });
  } else if (name === 'catch') {
    // Night, and the lantern eel comes up glowing onto the card.
    g.hour = 20.55;
    g.phase = 'landed';
    g.spotIndex = 2;
    g.anglerX = SPOTS[2].x;
    g.coins = 121;
    g.earnedToday = 196;
    g.gear = { rod: 1, line: 2, lure: 2, creel: 1 };
    stockCreel(g, ['catfish', 'bream', 'perch', 'minnow']);
    const sp = speciesById('eel');
    g.lastCatch = {
      species: sp, weightKg: 1.87, lengthCm: 118, value: 214,
      trophy: true, sizeT: 0.88, isNew: true, isBest: true,
    };
    g.creel.push(g.lastCatch);
    g.best.eel = 1.87;
    swimmers(g, [
      ['catfish', 980, 612, -1, 1.0], ['eel', 1120, 648, -1, 0.9],
      ['perch', 860, 500, 1, 0.8],
    ]);
  } else if (name === 'shop') {
    // The tackle shed after dark: gear, prices, and a creel worth selling.
    g.hour = 20.15;
    g.phase = 'idle';
    g.panel = 'shop';
    g.spotIndex = 1;
    g.anglerX = SPOTS[1].x;
    g.coins = 156;
    g.earnedToday = 148;
    g.gear = { rod: 1, line: 1, lure: 1, creel: 0 };
    stockCreel(g, ['bream', 'perch', 'catfish', 'minnow']);
    swimmers(g, [
      ['perch', 900, 480, -1, 0.9], ['catfish', 1060, 600, -1, 1.0],
      ['minnow', 760, 446, 1, 0.75],
    ]);
  }
  return g;
}

export const SHOT_NAMES = ['cover', 'bite', 'catch', 'shop'];
export { SPECIES };
