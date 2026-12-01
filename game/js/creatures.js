// Gloom wolves: the night made teeth. They slip out of the dark at
// nightfall, stalk the castaway, and will not cross the firelight. A club
// answers them; a killed wolf is meat, which is the island's whole economy
// of courage.

import { sfx } from './audio.js';

export class Wolf {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.dir = 0;
    this.hp = 30;
    this.speed = 118 + Math.random() * 22;
    this.biteT = 0;
    this.hurtT = 0;
    this.prowl = Math.random() * Math.PI * 2;
    this.dead = false;
    this.deadT = 0;
  }

  step(dt, G) {
    const P = G.player;
    if (this.dead) { this.deadT += dt; return; }
    this.prowl += dt;
    if (this.biteT > 0) this.biteT -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    const dx = P.x - this.x, dy = P.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;

    // Fire fear: the nearest lit campfire pushes a wall of light.
    let feared = null;
    for (const f of G.buildings) {
      if (f.kind !== 'campfire') continue;
      const fd = Math.hypot(f.x - this.x, f.y - this.y);
      if (fd < f.radius + 26) { feared = { x: f.x, y: f.y, d: fd }; break; }
    }

    let mx = 0, my = 0;
    if (feared) {
      mx = (this.x - feared.x) / (feared.d || 1);
      my = (this.y - feared.y) / (feared.d || 1);
    } else if (dist > 30) {
      mx = dx / dist; my = dy / dist;
      // A prowl wobble so they circle as they close.
      const wob = Math.sin(this.prowl * 2.2) * 0.35;
      const rx = mx * Math.cos(wob) - my * Math.sin(wob);
      const ry = mx * Math.sin(wob) + my * Math.cos(wob);
      mx = rx; my = ry;
    }
    this.dir = Math.atan2(my, mx);
    const nx = this.x + mx * this.speed * dt;
    const ny = this.y + my * this.speed * dt;
    if (G.canStand(nx, ny)) { this.x = nx; this.y = ny; }

    // The bite.
    if (!feared && dist < 30 && this.biteT <= 0 && P.alive) {
      P.hurt(8);
      this.biteT = 0.95;
      G.floaters.push({ x: P.x, y: P.y - 30, text: '-8', color: '#e05545', a: 1 });
    }
  }
}

export function spawnWolves(G, count) {
  const { island } = G.world;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const x = island.cx + Math.cos(a) * island.rx * 0.78;
    const y = island.cy + Math.sin(a) * island.ry * 0.78;
    G.wolves.push(new Wolf(x, y));
  }
  if (count > 0) sfx.growl();
}

export function drawWolf(ctx, w, cam, t) {
  const x = w.x - cam.x, y = w.y - cam.y;
  if (x < -60 || y < -60 || x > cam.w + 60 || y > cam.h + 60) return;
  ctx.fillStyle = 'rgba(20, 20, 30, 0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 15, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(w.dir);
  const fade = w.dead ? Math.max(0, 1 - w.deadT / 1.2) : 1;
  ctx.globalAlpha = fade;
  // Body: a low dark shape, lighter when it flashes from a club hit.
  ctx.fillStyle = w.hurtT > 0 ? '#5a5a72' : '#2c2c3a';
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  // Head and ears.
  ctx.beginPath(); ctx.ellipse(15, 0, 7.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(11, -4); ctx.lineTo(13.5, -9); ctx.lineTo(15.5, -4);
  ctx.moveTo(16, -4); ctx.lineTo(19, -8.5); ctx.lineTo(20.5, -3.5);
  ctx.closePath(); ctx.fill();
  // Tail.
  ctx.strokeStyle = '#2c2c3a';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-21, -3 + Math.sin(t * 6 + w.prowl) * 2, -25, 1); ctx.stroke();
  ctx.restore();
  // Eyes: two amber points that read across a dark screenshot.
  if (!w.dead) {
    const ex = x + Math.cos(w.dir) * 19, ey = y + Math.sin(w.dir) * 19;
    const px = Math.cos(w.dir + Math.PI / 2), py = Math.sin(w.dir + Math.PI / 2);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(ex + px * 3, ey + py * 3, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ex - px * 3, ey - py * 3, 1.7, 0, Math.PI * 2); ctx.fill();
  }
}
