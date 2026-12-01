// Building: the two things that turn a beach into a home. A campfire —
// warmth and a wall of light the wolves will not cross. A lean-to — slow
// healing and a smaller warmth of its own. Placement is a ghost at the
// player's feet; the keys are 1 and 2, the price is in the HUD's hint.

import { sfx } from './audio.js';

export const RECIPES = {
  campfire: { label: 'Campfire', cost: { wood: 5, stone: 3 }, radius: 150 },
  leanto: { label: 'Lean-to', cost: { wood: 10 }, radius: 95 },
};

export function canAfford(inv, kind) {
  return Object.entries(RECIPES[kind].cost).every(([g, n]) => (inv[g] ?? 0) >= n);
}

export function tryBuild(G, kind) {
  const P = G.player;
  if (!canAfford(P.inv, kind)) return false;
  const x = P.x + Math.cos(P.dir) * 44, y = P.y + Math.sin(P.dir) * 44;
  if (!G.canStand(x, y)) return false;
  if (G.buildings.some(b => Math.hypot(b.x - x, b.y - y) < 52)) return false;
  for (const [g, n] of Object.entries(RECIPES[kind].cost)) P.inv[g] -= n;
  G.buildings.push({ kind, x, y, radius: RECIPES[kind].radius, lit: 0 });
  sfx.build();
  return true;
}

// Warmth check: inside any fire's light, or a lean-to's lee.
export function isWarm(G, x, y) {
  return G.buildings.some(b => Math.hypot(b.x - x, b.y - y) < b.radius);
}

export function drawBuilding(ctx, b, cam, t, night) {
  const x = b.x - cam.x, y = b.y - cam.y;
  if (x < -80 || y < -80 || x > cam.w + 80 || y > cam.h + 80) return;
  ctx.fillStyle = 'rgba(40, 50, 25, 0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (b.kind === 'campfire') {
    // Stone ring and crossed logs, always; flame when it is dark enough to matter.
    ctx.fillStyle = '#8d8d84';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 8, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#6e4f2a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 8, y + 4); ctx.lineTo(x + 8, y - 3); ctx.moveTo(x - 8, y - 3); ctx.lineTo(x + 8, y + 4); ctx.stroke();
    b.lit = night ? Math.min(1, b.lit + 0.05) : Math.max(0, b.lit - 0.03);
    // By day the fire smoulders: a thin smoke curl so the hearth reads.
    if (b.lit <= 0.05) {
      ctx.fillStyle = 'rgba(120, 120, 115, 0.35)';
      for (let i = 0; i < 3; i++) {
        const sy = y - 8 - ((t * 9 + i * 13) % 30);
        const sx = x + Math.sin(t * 1.7 + i * 2.1) * 3 + ((t * 9 + i * 13) % 30) * 0.22;
        ctx.beginPath(); ctx.arc(sx, sy, 2.6 + ((t * 9 + i * 13) % 30) * 0.1, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (b.lit > 0.05) {
      const flick = 1 + Math.sin(t * 11 + x) * 0.16 + Math.sin(t * 23 + y) * 0.08;
      ctx.fillStyle = `rgba(255, 122, 26, ${0.85 * b.lit})`;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 2);
      ctx.quadraticCurveTo(x, y - 16 * flick, x + 6, y + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255, 196, 64, ${0.9 * b.lit})`;
      ctx.beginPath();
      ctx.moveTo(x - 3.4, y + 2);
      ctx.quadraticCurveTo(x, y - 9 * flick, x + 3.4, y + 2);
      ctx.closePath(); ctx.fill();
    }
  } else {
    // Lean-to: two poles, a sloped leaf roof, a bedroll under it.
    ctx.strokeStyle = '#7a5a36';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(x - 14, y + 8); ctx.lineTo(x - 14, y - 12); ctx.moveTo(x + 14, y + 8); ctx.lineTo(x + 14, y - 12); ctx.stroke();
    ctx.fillStyle = '#5d9046';
    ctx.beginPath();
    ctx.moveTo(x - 23, y - 10); ctx.lineTo(x + 23, y - 10); ctx.lineTo(x + 16, y + 8); ctx.lineTo(x - 16, y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6fae52';
    ctx.fillRect(x - 23, y - 13, 46, 4.5);
    ctx.fillStyle = '#a5503c';
    ctx.fillRect(x - 10, y + 2, 20, 6.5);
  }
}
