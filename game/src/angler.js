// The cast, the wait, the bite, the fight. One state machine for everything
// that happens between "hold to charge" and a fish thumping on the boards.
// The rule of the fight: reel when it rests, give line when it surges, and
// lean with its run — mashing the reel is how lines snap.

import { SPECIES, biteWeight, rollCatch } from './species.js';
import { VIEW, spotOf, rodOf, lineOf, lureOf, creelCap, say, DAY } from './world.js';
import { sfx } from './audio.js';

const SURFACE = VIEW.surfaceY;

export function rodTip(g) {
  // Where the line leaves the rod, given the phase: raised while charging,
  // dipped toward the water while a fish pulls.
  const baseX = g.anglerX + 26;
  const baseY = 318;
  const c = g.cast;
  if (g.phase === 'charging' && c) {
    const bend = c.power * 34;
    return { x: baseX + 118 - bend, y: baseY - 128 + bend * 0.7 };
  }
  if (g.phase === 'fight' && c && c.fish) {
    const pull = Math.min(1, c.tension) * 46;
    return { x: baseX + 128 - pull * 0.4, y: baseY - 96 + pull };
  }
  if (g.phase === 'waiting' || g.phase === 'bite' || g.phase === 'flying') {
    return { x: baseX + 126, y: baseY - 104 };
  }
  return { x: baseX + 108, y: baseY - 118 };
}

function splash(g, x, big = 1) {
  for (let i = 0; i < 16 * big; i++) {
    g.particles.push({
      x, y: SURFACE, vx: g.rng.range(-70, 70) * big, vy: g.rng.range(-190, -40) * big,
      life: g.rng.range(0.35, 0.8), t: 0, r: g.rng.range(1.5, 3.6), kind: 'drop',
    });
  }
  g.ripples.push({ x, y: SURFACE + 4, r: 6, t: 0, life: 1.6 });
  g.ripples.push({ x, y: SURFACE + 8, r: 2, t: -0.25, life: 1.9 });
}

function advanceClock(g, minutes) {
  g.hour += minutes / 60;
  if (g.hour >= DAY.endHour && !g.dayOver) {
    g.dayOver = true;
    g.goalMet = g.earnedToday + g.creel.reduce((s, c) => s + c.value, 0) >= DAY.goalCoins;
  }
}

export function moveSpot(g, dir) {
  if (g.phase !== 'idle') return;
  const next = Math.max(0, Math.min(2, g.spotIndex + dir));
  if (next === g.spotIndex) return;
  g.spotIndex = next;
  say(g, `${spotOf(g).name} — ${spotOf(g).note}`, 3);
  sfx.step();
}

function startCharge(g) {
  g.phase = 'charging';
  g.cast = { power: 0, dir: 1, wobble: 0 };
}

function releaseCast(g) {
  const c = g.cast;
  const rod = rodOf(g);
  const sweet = c.power > 0.72 && c.power < 0.9;
  const distPx = 190 + c.power * 430 * rod.cast;
  const drift = g.wind * 90 * c.power;
  const targetX = Math.min(VIEW.w - 60, g.anglerX + 150 + distPx + drift);
  const tip = rodTip(g);
  g.casts++;
  g.phase = 'flying';
  g.cast = {
    t: 0, dur: 0.75 + c.power * 0.45,
    fromX: tip.x, fromY: tip.y, toX: targetX, toY: SURFACE + 2,
    lureX: tip.x, lureY: tip.y, sweet,
    depth01: 0.06, jigPulse: 0,
  };
  sfx.cast(c.power);
  if (sweet) say(g, 'Sweet cast — right on the seam.', 1.8);
}

function lureLanded(g) {
  const c = g.cast;
  splash(g, c.toX, 1);
  sfx.splash();
  g.phase = 'waiting';
  c.lureX = c.toX;
  c.lureY = SURFACE + 14;
  c.waitT = 0;
  c.interestAt = g.rng.range(2.2, 5.5) * (c.sweet ? 0.55 : 1);
  c.nibblesLeft = -1; // decided when a fish commits
  c.nextEventAt = Infinity;
  c.committed = null;
  c.bobDip = 0;
}

function pickSpecies(g) {
  const c = g.cast;
  const lure = lureOf(g);
  let total = 0;
  const weights = SPECIES.map((sp) => {
    const w = biteWeight(sp, spotOf(g).id, g.hour, c.depth01, lure.tier);
    total += w;
    return w;
  });
  if (total <= 0) return null;
  let roll = g.rng.next() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function fishCommits(g) {
  const c = g.cast;
  const sp = pickSpecies(g);
  if (!sp) {
    // Wrong water, wrong hour, wrong depth: the bay stays silent.
    c.interestAt = g.time + g.rng.range(3, 6);
    if (g.rng.chance(0.5)) say(g, 'Nothing down there wants this. Change depth, spot, or hour.', 2.6);
    return;
  }
  c.committed = sp;
  c.nibblesLeft = Math.max(0, sp.nibble - 1 + g.rng.int(0, 1));
  c.nextEventAt = g.time + g.rng.range(0.7, 1.6);
  // A shadow slides in under the lure: the fish you are about to argue with.
  g.fish.push({
    sp, x: c.lureX + g.rng.range(160, 260), y: c.lureY + 26,
    dir: -1, speed: 46, scale: 0.8 + sp.weightKg[1] / 14, phase: g.rng.range(0, 6),
    mood: 'curious', lureX: c.lureX,
  });
}

function realBite(g) {
  const c = g.cast;
  g.phase = 'bite';
  c.biteEndsAt = g.time + 0.52 + g.gear.rod * 0.07;
  c.bobDip = 1;
  splash(g, c.lureX, 0.7);
  sfx.bite();
}

function spooked(g, why) {
  say(g, why, 2.4);
  g.phase = 'idle';
  g.cast = null;
  advanceClock(g, 7);
  sfx.miss();
}

function hookFish(g) {
  const c = g.cast;
  const sp = c.committed;
  const caught = rollCatch(g.rng, sp);
  const dist = Math.max(7, (c.lureX - g.anglerX) / 26);
  g.hooked++;
  g.phase = 'fight';
  g.cast = {
    fish: {
      sp, caught,
      x: c.lureX, y: c.lureY + 18,
      runDir: g.rng.chance(0.5) ? -1 : 1,
      runTimer: g.rng.range(1.2, 2.4),
      phase: g.rng.range(0, 6),
      jumpT: 0,
    },
    dist,
    stamina: sp.stamina * (0.7 + caught.sizeT * 0.7),
    staminaMax: sp.stamina * (0.7 + caught.sizeT * 0.7),
    tension: 0.35,
    surge: 0, // 0 resting, 1 winding up, 2 surging
    surgeTimer: g.rng.range(1.4, 2.6),
    overT: 0,
    reelClickT: 0,
  };
  splash(g, c.lureX, 1.3);
  g.shake = Math.max(g.shake, 3);
  sfx.hook();
  say(g, `${sp.name}! Reel when it rests — give line when it surges!`, 2.8);
}

function snapLine(g) {
  const c = g.cast;
  g.snapped++;
  splash(g, c.fish.x, 1.6);
  g.shake = 7;
  sfx.snap();
  say(g, `The line sang, then snapped. The ${c.fish.sp.name} keeps the lure.`, 3);
  g.phase = 'idle';
  g.cast = null;
  advanceClock(g, 11);
}

function landFish(g) {
  const c = g.cast;
  const caught = c.fish.caught;
  splash(g, g.anglerX + 120, 1.8);
  g.shake = 4;
  sfx.land();
  if (g.creel.length >= creelCap(g)) {
    say(g, `Creel full — the ${caught.species.name} slips back. Sell at the shop (B).`, 3.2);
    g.phase = 'idle';
    g.cast = null;
    advanceClock(g, 12);
    return;
  }
  g.creel.push(caught);
  g.log.push({ ...caught, hour: g.hour, spot: spotOf(g).name });
  const prevBest = g.best[caught.species.id] || 0;
  caught.isBest = caught.weightKg > prevBest;
  caught.isNew = prevBest === 0;
  if (caught.isBest) g.best[caught.species.id] = caught.weightKg;
  g.lastCatch = caught;
  g.phase = 'landed';
  g.cast = null;
  advanceClock(g, 12);
  sfx.catchFanfare(caught.species.rarity);
}

function updateFight(g, input, dt) {
  const c = g.cast;
  const f = c.fish;
  const sp = f.sp;
  const rod = rodOf(g);
  const line = lineOf(g);
  const cap = rod.tensionCap * line.strength;
  const sizePull = 0.65 + f.caught.sizeT * 0.8;

  // The fish decides: rest, wind up (the tell), surge.
  c.surgeTimer -= dt;
  if (c.surgeTimer <= 0) {
    if (c.surge === 0) { c.surge = 1; c.surgeTimer = 0.55; sfx.windup(); }
    else if (c.surge === 1) {
      c.surge = 2;
      c.surgeTimer = g.rng.range(0.8, 1.5) * (0.6 + sp.surge);
      f.runDir = g.rng.chance(0.5) ? -1 : 1;
      splash(g, f.x, 0.9);
    } else {
      c.surge = 0;
      c.surgeTimer = g.rng.range(1.3, 2.6) / (0.5 + sp.surge);
      c.stamina = Math.max(0, c.stamina - 0.16 * sp.surge - 0.05);
    }
  }
  const surging = c.surge === 2 && c.stamina > 0.02;
  const spent = c.stamina <= 0.02;

  // Leaning with the run bleeds tension; leaning against it doubles down.
  const lean = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const leanFactor = lean === 0 ? 1 : (lean === f.runDir ? 0.45 : 1.7);

  const reeling = input.held;
  if (reeling) {
    const gain = (0.34 + sp.strength * 0.5 * sizePull) * (surging ? 2.1 : 1) * leanFactor;
    c.tension += gain * dt * (spent ? 0.35 : 1);
    const reelRate = (3.4 + g.gear.rod * 0.7) * (spent ? 1.5 : 1) * (surging ? 0.25 : 1);
    c.dist -= reelRate * dt;
    if (!surging) c.stamina = Math.max(0, c.stamina - dt * 0.055);
    c.reelClickT -= dt;
    if (c.reelClickT <= 0) { sfx.reel(c.tension); c.reelClickT = 0.09; }
  } else {
    c.tension -= dt * (surging ? 0.55 : 0.95);
    if (surging) c.dist += dt * (2.6 + sp.strength * 2.4) * sizePull;
    else c.dist += dt * 0.22; // it sulks away slowly if you do nothing
  }
  if (surging && !reeling) c.tension += dt * 0.3 * sp.strength * leanFactor;
  c.tension = Math.max(0.06, Math.min(1.9, c.tension));
  c.dist = Math.max(0, Math.min(46, c.dist));

  // Over the cap, the line gives you a heartbeat of warning, then parts.
  if (c.tension > cap) {
    c.overT += dt;
    g.shake = Math.max(g.shake, 2.5);
    if (c.overT > 0.28) { snapLine(g); return; }
  } else c.overT = Math.max(0, c.overT - dt * 2);

  // Where the fish is: distance sets x, stamina sets how deep it can sulk.
  const targetX = g.anglerX + 130 + c.dist * 26 + f.runDir * (surging ? 46 : 12);
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
  const depthY = SURFACE + 40 + (c.stamina / c.staminaMax) * 150 + sp.depth[0] * 90;
  f.y += (Math.min(spotOf(g).floor - 26, depthY) - f.y) * Math.min(1, dt * 2.2);
  f.phase += dt * (surging ? 16 : 7);

  // Near the boards, a fresh fish jumps. It is showing off. Reel through it.
  if (c.dist < 6.5 && surging && f.jumpT <= 0 && g.rng.chance(dt * 1.4)) {
    f.jumpT = 0.62;
    sfx.jump();
  }
  if (f.jumpT > 0) f.jumpT -= dt;

  if (g.rng.chance(dt * 6)) g.ripples.push({ x: f.x, y: SURFACE + 5, r: 4, t: 0, life: 1.2 });
  if (c.dist <= 0.4) landFish(g);
}

export function updateAngler(g, input, dt) {
  const c = g.cast;
  switch (g.phase) {
    case 'idle':
      if (input.pressed && !g.panel) startCharge(g);
      break;
    case 'charging': {
      c.power += c.dir * dt * 1.15;
      if (c.power >= 1) { c.power = 1; c.dir = -1; }
      if (c.power <= 0.04 && c.dir < 0) c.dir = 1;
      if (!input.held) releaseCast(g);
      break;
    }
    case 'flying': {
      c.t += dt;
      const t = Math.min(1, c.t / c.dur);
      c.lureX = c.fromX + (c.toX - c.fromX) * t;
      const arc = Math.sin(t * Math.PI) * (150 + (c.toX - c.fromX) * 0.16);
      c.lureY = c.fromY + (c.toY - c.fromY) * t - arc;
      if (t >= 1) lureLanded(g);
      break;
    }
    case 'waiting': {
      const floor = spotOf(g).floor;
      // The lure sinks slowly; a tap jigs it up and calls attention.
      c.lureY = Math.min(floor - 16, c.lureY + dt * 26);
      if (input.pressed) {
        c.lureY = Math.max(SURFACE + 12, c.lureY - 54);
        c.jigPulse = 1;
        c.interestAt = Math.min(c.interestAt, g.time + g.rng.range(0.8, 2.0));
        g.ripples.push({ x: c.lureX, y: SURFACE + 4, r: 3, t: 0, life: 1 });
        sfx.jig();
      }
      c.jigPulse = Math.max(0, c.jigPulse - dt * 1.6);
      c.depth01 = Math.max(0, Math.min(1, (c.lureY - SURFACE) / (VIEW.floorY - SURFACE)));
      c.bobDip = Math.max(0, c.bobDip - dt * 3);
      if (!c.committed && g.time >= c.interestAt) fishCommits(g);
      if (c.committed && g.time >= c.nextEventAt) {
        if (c.nibblesLeft > 0) {
          c.nibblesLeft--;
          c.bobDip = 0.45;
          c.nextEventAt = g.time + g.rng.range(0.65, 1.5);
          g.ripples.push({ x: c.lureX, y: SURFACE + 4, r: 3, t: 0, life: 0.9 });
          sfx.nibble();
        } else realBite(g);
      }
      if (input.pressed && c.committed && g.time < c.nextEventAt) {
        // Struck at a nibble: the shadow is gone before the hook arrives.
        spooked(g, 'Too eager — that was only a nibble. Wait for the plunge.');
      }
      break;
    }
    case 'bite': {
      c.bobDip = 1;
      if (input.pressed) hookFish(g);
      else if (g.time > c.biteEndsAt) spooked(g, 'It spat the hook. The plunge is the moment — strike then.');
      break;
    }
    case 'fight':
      updateFight(g, input, dt);
      break;
    case 'landed':
      if (input.pressed) {
        g.phase = g.dayOver ? 'dayend' : 'idle';
        g.lastCatch = null;
      }
      break;
    default:
      break;
  }
}

export function sellCreel(g) {
  if (g.creel.length === 0) return 0;
  const total = g.creel.reduce((s, c) => s + c.value, 0);
  g.coins += total;
  g.earnedToday += total;
  g.creel = [];
  sfx.coins();
  return total;
}
