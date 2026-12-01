// The castaway: movement, the three needs (health, hunger, warmth), the
// gather swing and the club swing, and the drawing of one small person in
// a big island — straw hat, red shirt, and a shadow that keeps them honest.

import { sfx } from './audio.js';

export class Survivor {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.dir = 0;             // facing, radians
    this.moving = false;
    this.speed = 148;
    this.health = 100;
    this.hunger = 100;
    this.warmth = 100;
    this.inv = { wood: 0, stone: 0, berry: 0, meat: 0 };
    this.gatherT = 0;         // progress 0..1 on the current node
    this.gatherNode = null;
    this.swingT = 0;          // club swing animation / cooldown
    this.hurtT = 0;
    this.stepPhase = 0;
    this.score = 0;
    this.gathered = 0;
  }

  get alive() { return this.health > 0; }

  move(dt, dx, dy, canStand) {
    this.moving = dx !== 0 || dy !== 0;
    if (!this.moving) return;
    const len = Math.hypot(dx, dy);
    this.dir = Math.atan2(dy, dx);
    const nx = this.x + (dx / len) * this.speed * dt;
    const ny = this.y + (dy / len) * this.speed * dt;
    if (canStand(nx, ny)) { this.x = nx; this.y = ny; }
    else if (canStand(nx, this.y)) { this.x = nx; }
    else if (canStand(this.x, ny)) { this.y = ny; }
    this.stepPhase += dt * 9;
  }

  // Needs tick: hunger always drains; cold and starvation bite health.
  needs(dt, night, warm) {
    this.hunger = Math.max(0, this.hunger - dt * (100 / 165));
    if (night && !warm) this.warmth = Math.max(0, this.warmth - dt * 4.2);
    else this.warmth = Math.min(100, this.warmth + dt * (warm ? 26 : 6));
    if (this.hunger <= 0) this.health -= dt * 1.6;
    if (this.warmth <= 0 && night) this.health -= dt * 2.2;
    if (!night && this.hunger > 40 && this.warmth > 30) this.health = Math.min(100, this.health + dt * 0.55);
    if (this.hurtT > 0) this.hurtT -= dt;
  }

  eat() {
    if (this.inv.meat > 0) { this.inv.meat--; this.hunger = Math.min(100, this.hunger + 55); sfx.eat(); return 'meat'; }
    if (this.inv.berry > 0) { this.inv.berry--; this.hunger = Math.min(100, this.hunger + 30); sfx.eat(); return 'berry'; }
    return null;
  }

  hurt(dmg) {
    this.health -= dmg;
    this.hurtT = 0.35;
    sfx.hurt();
  }
}

export function drawSurvivor(ctx, p, cam, t) {
  const x = p.x - cam.x, y = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.stepPhase) * 2 : Math.sin(t * 2) * 0.7;
  ctx.fillStyle = 'rgba(40, 50, 25, 0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 13, 11, 4, 0, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  ctx.scale(1.3, 1.3); // the island is wide; the castaway draws large
  // Legs scissor when walking.
  const legSwing = p.moving ? Math.sin(p.stepPhase) * 5 : 0;
  ctx.strokeStyle = '#4a3b2c';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(0, 4); ctx.lineTo(legSwing, 12);
  ctx.moveTo(0, 4); ctx.lineTo(-legSwing, 12);
  ctx.stroke();
  // Body: a red shirt, unmistakable at screenshot size.
  ctx.fillStyle = p.hurtT > 0 ? '#e05545' : '#b03a30';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // The club arm, swung toward the facing when attacking.
  const swing = p.swingT > 0 ? Math.sin((p.swingT / 0.28) * Math.PI) : 0;
  const armA = p.dir + 0.7 - swing * 1.5;
  ctx.strokeStyle = '#d9a066';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(armA) * 11, Math.sin(armA) * 11); ctx.stroke();
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(Math.cos(armA) * 10, Math.sin(armA) * 10);
  ctx.lineTo(Math.cos(armA) * (16 + swing * 4), Math.sin(armA) * (16 + swing * 4));
  ctx.stroke();
  // Head and the straw hat, brim tipped toward the facing.
  ctx.fillStyle = '#d9a066';
  ctx.beginPath(); ctx.arc(0, -11, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3c878';
  ctx.beginPath(); ctx.ellipse(Math.cos(p.dir) * 1.6, -13.5, 9.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -14.5, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Gather progress ring.
  if (p.gatherNode && p.gatherT > 0) {
    ctx.strokeStyle = 'rgba(255, 243, 214, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 26, 9, -Math.PI / 2, -Math.PI / 2 + p.gatherT * Math.PI * 2); ctx.stroke();
  }
}
