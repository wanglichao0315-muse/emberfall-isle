// Emberfall Isle — the conductor. One castaway, one island, a day that
// lasts 170 seconds and a night that has teeth. Gather by day, build
// before dusk, and spend the dark inside the firelight. Survive three
// nights and a sail comes.

import { makeWorld, drawWorld, drawNode, drawLighting, landFactor, darkness, phaseName, isNight, WORLD_W, WORLD_H } from './world.js';
import { Survivor, drawSurvivor } from './survivor.js';
import { Wolf, spawnWolves, drawWolf } from './creatures.js';
import { tryBuild, isWarm, drawBuilding } from './build.js';
import { refreshHud, toast, banner } from './hud.js';
import { sfx } from './audio.js';

const DAY_SECONDS = 170;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');

function newGame(seed) {
  const world = makeWorld(seed);
  const player = new Survivor(world.island.cx - 60, world.island.cy + 40);
  return {
    world, player,
    wolves: [], buildings: [], floaters: [],
    phase: 0.08, day: 1, phaseLabel: 'Morning',
    nightsSurvived: 0, rescued: false, over: false,
    canStand(x, y) {
      return landFactor(world, x, y) < 0.99 && Math.hypot(x - world.pond.x, y - world.pond.y) > world.pond.r * 0.8;
    },
  };
}

let G = newGame(20261130);
const keys = new Set();
let mouse = null;

addEventListener('keydown', e => {
  keys.add(e.key.toLowerCase());
  if (e.key === '1') buildOrComplain('campfire');
  if (e.key === '2') buildOrComplain('leanto');
  if (e.key.toLowerCase() === 'q') {
    const ate = G.player.eat();
    if (!ate) toast('Nothing to eat — gather berries by day, or take a wolf\'s meat by night.');
  }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
});
canvas.addEventListener('mousedown', () => { swing(); if (G.over) location.reload(); });

function buildOrComplain(kind) {
  if (G.over) return;
  if (!tryBuild(G, kind)) {
    toast(kind === 'campfire' ? 'A campfire needs 5 wood and 3 stone — and room to stand.' : 'A lean-to needs 10 wood — and room to stand.');
  } else {
    toast(kind === 'campfire' ? 'A campfire. Warmth, light, and a wall the wolves respect.' : 'A lean-to. Sleep\'s poor cousin, but it keeps the cold off.');
  }
}

function swing() {
  const P = G.player;
  if (P.swingT > 0 || G.over) return;
  P.swingT = 0.28;
  if (mouse) P.dir = Math.atan2(mouse.y + cam.y - P.y, mouse.x + cam.x - P.x);
  sfx.swing();
  for (const w of G.wolves) {
    if (w.dead) continue;
    const d = Math.hypot(w.x - P.x, w.y - P.y);
    if (d > 56) continue;
    const ang = Math.atan2(w.y - P.y, w.x - P.x);
    let diff = Math.abs(ang - P.dir); diff = Math.min(diff, Math.PI * 2 - diff);
    if (diff > 1.15) continue;
    w.hp -= 15; w.hurtT = 0.25;
    w.x += Math.cos(ang) * 16; w.y += Math.sin(ang) * 16;
    sfx.hit();
    G.floaters.push({ x: w.x, y: w.y - 24, text: 'Whack!', color: '#fff3d6', a: 1 });
    if (w.hp <= 0) {
      w.dead = true;
      P.inv.meat++; P.score += 25;
      G.floaters.push({ x: w.x, y: w.y - 40, text: '+1 meat', color: '#ffc46b', a: 1 });
    }
  }
}

function step(dt) {
  const P = G.player;
  const prev = G.phase;
  G.phase += dt / DAY_SECONDS;
  if (G.phase >= 1) { G.phase -= 1; }
  G.phaseLabel = phaseName(G.phase);

  // Nightfall: the wolves come out.
  if (prev < 0.55 && G.phase >= 0.55) {
    spawnWolves(G, 1 + G.day);
    toast('Night falls. The gloom wolves are out — stay in the firelight.');
  }
  // Dawn: they slink off, and the island pays its wage.
  if (prev < 0.88 && G.phase >= 0.88) {
    G.wolves = G.wolves.filter(w => w.dead);
    G.nightsSurvived++;
    P.score += 100;
    for (const n of G.world.nodes) if (n.kind === 'bush') n.charges = 3;
    sfx.dawn();
    if (G.nightsSurvived === 3 && !G.rescued) {
      G.rescued = true; P.score += 300;
      toast('A sail on the horizon — three nights survived, and you are rescued. The island is yours to keep playing.', 8000);
    } else {
      toast(`Night ${G.nightsSurvived} survived — +100. The bushes have fruited again.`);
    }
  }
  if (prev > G.phase) G.day++; // wrapped past dawn into a new day

  // Movement.
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  P.move(dt, dx, dy, G.canStand);

  // Gathering: hold E near a node that still has something to give.
  const gathering = (keys.has('e') || keys.has(' ')) && !G.over;
  if (gathering) {
    let best = null, bd = 50;
    for (const n of G.world.nodes) {
      if (n.charges <= 0) continue;
      const d = Math.hypot(n.x - P.x, n.y - P.y);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) {
      if (P.gatherNode !== best) { P.gatherNode = best; P.gatherT = 0; }
      P.gatherT += dt / 0.85;
      P.dir = Math.atan2(best.y - P.y, best.x - P.x);
      if (Math.random() < dt * 6) sfx.chop();
      if (P.gatherT >= 1) {
        best.charges--; P.gatherT = 0; P.gathered++;
        const give = best.kind === 'tree' ? ['wood', 2] : best.kind === 'bush' ? ['berry', 2] : ['stone', 2];
        P.inv[give[0]] += give[1]; P.score += 4;
        sfx.gather();
        G.floaters.push({ x: best.x, y: best.y - 34, text: `+${give[1]} ${give[0]}`, color: '#fff3d6', a: 1 });
      }
    } else { P.gatherNode = null; P.gatherT = 0; }
  } else { P.gatherNode = null; P.gatherT = 0; }

  if (P.swingT > 0) P.swingT -= dt;

  // Needs, with the fire's say in them.
  const warm = isWarm(G, P.x, P.y);
  P.needs(dt, isNight(G.phase), warm);
  if (Math.random() < dt * 0.7 && warm && isNight(G.phase)) sfx.crackle();

  // Wolves.
  for (const w of G.wolves) w.step(dt, G);
  G.wolves = G.wolves.filter(w => !w.dead || w.deadT < 1.2);

  // Floaters rise and fade.
  for (const f of G.floaters) { f.y -= dt * 26; f.a -= dt * 0.8; }
  G.floaters = G.floaters.filter(f => f.a > 0);

  if (P.health <= 0 && !G.over) {
    G.over = true;
    banner(`The island keeps another castaway.<small>You survived ${G.nightsSurvived} night${G.nightsSurvived === 1 ? '' : 's'} and scored ${P.score}.<br>Click to wash ashore again.</small>`);
  }
}

const cam = { x: 0, y: 0, w: 1280, h: 800 };
function render(t) {
  const P = G.player;
  cam.x = Math.max(0, Math.min(WORLD_W - cam.w, P.x - cam.w / 2));
  cam.y = Math.max(0, Math.min(WORLD_H - cam.h, P.y - cam.h / 2));
  drawWorld(ctx, G.world, cam, t);
  const drawables = [];
  for (const n of G.world.nodes) drawables.push({ y: n.y, draw: () => drawNode(ctx, n, cam, t) });
  for (const b of G.buildings) drawables.push({ y: b.y, draw: () => drawBuilding(ctx, b, cam, t, isNight(G.phase)) });
  for (const w of G.wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, cam, t) });
  drawables.push({ y: P.y, draw: () => drawSurvivor(ctx, P, cam, t) });
  drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());
  drawLighting(ctx, cam, G.phase, G.buildings.filter(b => b.kind === 'campfire'), P);
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Georgia, serif';
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.max(0, f.a);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
  refreshHud(G);
}

// Staged scenes for the screenshots: real renders of the game's own state.
function setupScene(name) {
  const P = G.player, C = G.world.island;
  const fire = { kind: 'campfire', x: C.cx + 48, y: C.cy + 52, radius: 150, lit: 0 };
  const lean = { kind: 'leanto', x: C.cx - 128, y: C.cy + 2, radius: 95, lit: 0 };
  if (name === 'cover') {
    G.phase = 0.16; G.phaseLabel = 'Morning';
    P.x = C.cx - 20; P.y = C.cy + 30; P.dir = 0.6;
    P.inv = { wood: 7, stone: 4, berry: 6, meat: 0 }; P.score = 128; P.hunger = 76;
    G.buildings = [fire, lean];
  } else if (name === 'gather') {
    G.phase = 0.3; G.phaseLabel = 'Afternoon';
    const tree = G.world.nodes.filter(n => n.kind === 'tree')
      .sort((a, b) => Math.hypot(a.x - C.cx, a.y - C.cy) - Math.hypot(b.x - C.cx, b.y - C.cy))[0];
    P.x = tree.x - 34; P.y = tree.y + 10; P.dir = Math.atan2(tree.y - P.y, tree.x - P.x);
    P.gatherNode = tree; P.gatherT = 0.55;
    P.inv = { wood: 4, stone: 2, berry: 3, meat: 0 }; P.score = 64;
    G.floaters.push({ x: tree.x, y: tree.y - 36, text: '+2 wood', color: '#fff3d6', a: 1 });
  } else if (name === 'night') {
    G.phase = 0.7; G.phaseLabel = 'Night'; fire.lit = 1;
    P.x = C.cx - 26; P.y = C.cy + 52; P.dir = 0.2;
    P.inv = { wood: 3, stone: 1, berry: 4, meat: 1 };
    P.health = 82; P.hunger = 58; P.warmth = 64; P.score = 186;
    G.buildings = [fire, lean];
    const w = new Wolf(fire.x + 178, fire.y - 96);
    w.dir = Math.atan2(P.y - w.y, P.x - w.x);
    G.wolves = [w];
  } else if (name === 'dawn') {
    G.phase = 0.93; G.phaseLabel = 'Dawn'; G.day = 2; G.nightsSurvived = 1;
    P.x = C.cx - 30; P.y = C.cy + 44; P.dir = -0.4;
    P.inv = { wood: 5, stone: 2, berry: 5, meat: 1 }; P.score = 314; P.hunger = 66;
    G.buildings = [fire, lean];
    const w = new Wolf(C.cx + 420, C.cy - 160);
    w.dir = 0.4;
    G.wolves = [w];
    toast('Night 1 survived — +100. The bushes have fruited again.', 60000);
  }
}

if (shot) setupScene(shot);
else toast('Washed ashore on Emberfall Isle. Gather by day — and be by a fire when the dark comes.', 6000);

let last = performance.now();
function frame(now) {
  const t = now / 1000;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot && !G.over) step(dt);
  render(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
