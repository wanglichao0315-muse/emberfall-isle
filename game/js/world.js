// The isle: one seeded island in a shallow sea — grass, sand, a pond, and
// the three things a castaway gathers: trees for wood, berry bushes for
// food, rocks for stone. Also the light: day, dusk, night and dawn are
// painted here, with fire-glow cut into the dark.

export const WORLD_W = 2100;
export const WORLD_H = 1550;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The island is an ellipse heart with a wobbled rim; `landAt` says whether
// a point is dry land, and how deep the grass is there.
export function makeWorld(seed) {
  const rand = mulberry32(seed);
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  const rim = [];
  for (let i = 0; i < 14; i++) rim.push(0.86 + rand() * 0.24);
  const island = { cx, cy, rx: 880, ry: 590, rim };
  const pond = { x: cx + 330, y: cy - 240, r: 92 };

  const nodes = [];
  const scatter = (kind, n, minGap) => {
    let placed = 0, guard = 0;
    while (placed < n && guard++ < 500) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 0.82;
      const x = cx + Math.cos(a) * island.rx * d, y = cy + Math.sin(a) * island.ry * d;
      if (Math.hypot(x - pond.x, y - pond.y) < pond.r + 46) continue;
      if (nodes.some(m => Math.hypot(m.x - x, m.y - y) < minGap)) continue;
      nodes.push({ kind, x, y, charges: 3, regrow: 0, sway: rand() * Math.PI * 2 });
      placed++;
    }
  };
  scatter('tree', 42, 74);
  scatter('bush', 20, 90);
  scatter('rock', 15, 96);
  return { island, pond, nodes, rand };
}

export function landFactor(world, x, y) {
  const { island } = world;
  const dx = (x - island.cx) / island.rx, dy = (y - island.cy) / island.ry;
  const d = Math.sqrt(dx * dx + dy * dy);
  const ang = Math.atan2(dy, dx);
  const idx = ((ang + Math.PI) / (Math.PI * 2) * island.rim.length) % island.rim.length;
  const rim = island.rim[Math.floor(idx)] ?? 1;
  return d / rim; // < 0.86 deep grass, < 1 sand rim, > 1 the sea
}

export function drawWorld(ctx, world, cam, t) {
  // The sea, in two blues with a slow shimmer.
  ctx.fillStyle = '#7fa8a0';
  ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 22; i++) {
    const px = ((i * 331 + t * 9) % (WORLD_W + 240)) - 120 - cam.x;
    const py = ((i * 479) % WORLD_H) - cam.y;
    ctx.beginPath(); ctx.ellipse(px, py, 60, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Sand, then grass, as two wobbled ellipses.
  blob(ctx, world, cam, 1.0, '#dcc488');
  blob(ctx, world, cam, 0.88, '#79a85b');
  blob(ctx, world, cam, 0.6, '#84b464');
  // Grass tufts.
  ctx.strokeStyle = 'rgba(70, 110, 52, 0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 130; i++) {
    const gx = ((i * 197) % 1900) + 100 - cam.x, gy = ((i * 281) % 1350) + 100 - cam.y;
    if (gx < -10 || gy < -10 || gx > cam.w + 10 || gy > cam.h + 10) continue;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 6); ctx.moveTo(gx + 5, gy); ctx.lineTo(gx + 8, gy - 5); ctx.stroke();
  }
  // The pond.
  const px = world.pond.x - cam.x, py = world.pond.y - cam.y;
  ctx.fillStyle = '#5d8fa8';
  ctx.beginPath(); ctx.ellipse(px, py, world.pond.r, world.pond.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240, 248, 255, 0.5)';
  ctx.beginPath(); ctx.ellipse(px, py, world.pond.r * 0.8, world.pond.r * 0.55, 0, 0.4, 2.4); ctx.stroke();
}

function blob(ctx, world, cam, scale, color) {
  const { island } = world;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const idx = Math.floor(((a + Math.PI) / (Math.PI * 2)) * island.rim.length) % island.rim.length;
    const r = island.rim[idx] * scale;
    const x = island.cx + Math.cos(a) * island.rx * r - cam.x;
    const y = island.cy + Math.sin(a) * island.ry * r - cam.y;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
}

export function drawNode(ctx, node, cam, t) {
  const x = node.x - cam.x, y = node.y - cam.y;
  if (x < -70 || y < -70 || x > cam.w + 70 || y > cam.h + 70) return;
  ctx.fillStyle = 'rgba(40, 50, 25, 0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (node.kind === 'tree') {
    if (node.charges <= 0) { // a stump
      ctx.fillStyle = '#8a6a44';
      ctx.fillRect(x - 5, y - 6, 10, 9);
      return;
    }
    ctx.fillStyle = '#7a5a36';
    ctx.fillRect(x - 3.5, y - 12, 7, 16);
    const sway = Math.sin(t * 1.3 + node.sway) * 2;
    ctx.fillStyle = '#4e7d3a';
    ctx.beginPath(); ctx.arc(x + sway, y - 26, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d9046';
    ctx.beginPath(); ctx.arc(x - 10 + sway, y - 17, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 11 + sway, y - 18, 12.5, 0, Math.PI * 2); ctx.fill();
  } else if (node.kind === 'bush') {
    ctx.fillStyle = '#557f3e';
    ctx.beginPath(); ctx.arc(x, y - 8, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#679550';
    ctx.beginPath(); ctx.arc(x - 8, y - 4, 9, 0, Math.PI * 2); ctx.fill();
    if (node.charges > 0) {
      ctx.fillStyle = '#c0392b';
      for (let i = 0; i < 6; i++) {
        const a = i * 1.7 + node.sway;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 9, y - 8 + Math.sin(a) * 6, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else { // rock
    ctx.fillStyle = '#8d8d84';
    ctx.beginPath();
    ctx.moveTo(x - 15, y + 3); ctx.lineTo(x - 8, y - 11); ctx.lineTo(x + 3, y - 15); ctx.lineTo(x + 14, y - 5); ctx.lineTo(x + 15, y + 3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.moveTo(x - 8, y - 11); ctx.lineTo(x + 3, y - 15); ctx.lineTo(x + 5, y - 4); ctx.lineTo(x - 4, y - 3); ctx.closePath(); ctx.fill();
    if (node.charges <= 0) { ctx.fillStyle = 'rgba(90,90,84,0.6)'; ctx.fillRect(x - 9, y, 18, 3); }
  }
}

// Darkness by phase, with warm holes where the fires burn.
export function drawLighting(ctx, cam, phase, fires, playerPos) {
  const dark = darkness(phase);
  if (dark <= 0.01) return;
  ctx.fillStyle = `rgba(9, 13, 38, ${dark * 0.78})`;
  ctx.fillRect(0, 0, cam.w, cam.h);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of fires) {
    const x = f.x - cam.x, y = f.y - cam.y;
    const g = ctx.createRadialGradient(x, y, 6, x, y, f.radius);
    g.addColorStop(0, `rgba(255, 166, 66, ${0.34 * dark + 0.1})`);
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, f.radius, 0, Math.PI * 2); ctx.fill();
  }
  // The castaway carries a little light of their own, so night is playable.
  const g2 = ctx.createRadialGradient(playerPos.x - cam.x, playerPos.y - cam.y, 4, playerPos.x - cam.x, playerPos.y - cam.y, 95);
  g2.addColorStop(0, `rgba(255, 214, 140, ${0.16 * dark})`);
  g2.addColorStop(1, 'rgba(255, 214, 140, 0)');
  ctx.fillStyle = g2;
  ctx.beginPath(); ctx.arc(playerPos.x - cam.x, playerPos.y - cam.y, 95, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function darkness(phase) {
  if (phase < 0.42) return 0;
  if (phase < 0.55) return (phase - 0.42) / 0.13;      // dusk falls
  if (phase < 0.88) return 1;                           // night
  if (phase < 0.97) return 1 - (phase - 0.88) / 0.09;   // dawn breaks
  return 0;
}

export function phaseName(phase) {
  if (phase < 0.2) return 'Morning';
  if (phase < 0.42) return 'Afternoon';
  if (phase < 0.55) return 'Dusk';
  if (phase < 0.88) return 'Night';
  return 'Dawn';
}

export function isNight(phase) { return phase >= 0.55 && phase < 0.88; }
