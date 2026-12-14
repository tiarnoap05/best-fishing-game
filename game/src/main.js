// Duskline — boot, the frame loop, and the small weather of the bay:
// ambient fish, a wandering wind, particles settling. The rules live in
// angler.js, the painting in render.js, the reading in hud.js.

import { makeRng, seedFromAddress, shotFromAddress } from './random.js';
import { SPECIES } from './species.js';
import { newGame, SPOTS } from './world.js';
import { updateAngler, moveSpot } from './angler.js';
import { drawScene } from './render.js';
import { drawHud, hudClick } from './hud.js';
import { makeInput } from './input.js';
import { setMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);

function fitToWindow() {
  const scale = Math.min(innerWidth / canvas.width, innerHeight / canvas.height);
  canvas.style.width = `${Math.floor(canvas.width * scale)}px`;
  canvas.style.height = `${Math.floor(canvas.height * scale)}px`;
}
addEventListener('resize', fitToWindow);
fitToWindow();

let g = newGame(makeRng(seedFromAddress()));
const shot = shotFromAddress();
if (shot) stageShot(g, shot);

let windTarget = 0;
let windTimer = 6;

function ambientFish(dt) {
  // Keep the water populated with whatever species the hour allows.
  const awake = SPECIES.filter((sp) => g.hour >= sp.hours[0] - 0.4 && g.hour <= sp.hours[1] + 0.4);
  const cruisers = g.fish.filter((f) => f.mood === 'cruise');
  if (cruisers.length < 8 && awake.length > 0 && g.rng.chance(dt * 0.7)) {
    const sp = awake[g.rng.int(0, awake.length - 1)];
    const dir = g.rng.chance(0.5) ? 1 : -1;
    const depthY = 408 + 30 + ((sp.depth[0] + sp.depth[1]) / 2) * 240;
    g.fish.push({
      sp,
      x: dir > 0 ? -90 : 1370,
      y: Math.min(660, depthY + g.rng.range(-24, 24)),
      dir,
      speed: g.rng.range(16, 40),
      scale: g.rng.range(0.65, 1.05),
      phase: g.rng.range(0, 6),
      mood: 'cruise',
    });
  }
  for (const f of g.fish) {
    f.phase += dt * 6;
    if (f.mood === 'curious') {
      // Slide in under the lure and hold there, deciding.
      const tx = (f.lureX ?? f.x) + 54;
      f.x += (tx - f.x) * Math.min(1, dt * 1.6);
      if (g.phase !== 'waiting' && g.phase !== 'bite') f.mood = 'leaving';
    } else {
      f.x += f.dir * f.speed * dt * (f.mood === 'leaving' ? 2.6 : 1);
      f.y += Math.sin(g.time * 0.9 + f.phase) * dt * 7;
    }
  }
  g.fish = g.fish.filter((f) => f.x > -220 && f.x < 1500);
}

function update(dt) {
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt * 16);

  // The angler walks to the chosen spot.
  const targetX = SPOTS[g.spotIndex].x;
  g.anglerX += (targetX - g.anglerX) * Math.min(1, dt * 5);

  windTimer -= dt;
  if (windTimer <= 0) {
    windTarget = g.rng.range(-1, 1);
    windTimer = g.rng.range(14, 30);
  }
  g.wind += (windTarget - g.wind) * Math.min(1, dt * 0.25);

  // Panel keys and spot changes ride on key taps, not holds.
  if (input.keys.has('b') && g.phase !== 'fight' && g.phase !== 'charging') {
    g.panel = g.panel === 'shop' ? null : 'shop';
  }
  if (input.keys.has('l') && g.phase !== 'fight' && g.phase !== 'charging') {
    g.panel = g.panel === 'log' ? null : 'log';
  }
  if (input.keys.has('escape')) g.panel = null;
  if (input.keys.has('m')) { g.muted = !g.muted; setMuted(g.muted); }
  if (g.phase === 'idle' && !g.panel) {
    if (input.keys.has('a') || input.keys.has('arrowleft')) moveSpot(g, -1);
    if (input.keys.has('d') || input.keys.has('arrowright')) moveSpot(g, 1);
  }

  if (input.clicked && hudClick(g, input.mouseX, input.mouseY)) {
    // The click belonged to a button; do not also cast with it.
    input.pressed = false;
    input.held = false;
  }

  if (g.phase === 'title') {
    if (input.pressed) { g.phase = 'idle'; input.pressed = false; }
  } else if (g.phase === 'dayend') {
    if (input.keys.has('r')) {
      const seed = seedFromAddress();
      g = newGame(makeRng(seed + 1));
      g.phase = 'idle';
    } else if (input.pressed && !g.panel) {
      g.phase = 'idle'; // the night is young; the goal is settled either way
      input.pressed = false;
    }
  } else if (!g.panel) {
    updateAngler(g, input, dt);
    if (g.dayOver && g.phase === 'idle') g.phase = 'dayend';
  }

  ambientFish(dt);
  for (const p of g.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
  }
  g.particles = g.particles.filter((p) => p.t < p.life);
  for (const r of g.ripples) r.t += dt;
  g.ripples = g.ripples.filter((r) => r.t < r.life);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  drawScene(ctx, g);
  drawHud(ctx, g);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
