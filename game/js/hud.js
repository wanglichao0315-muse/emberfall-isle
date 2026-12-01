// The castaway's ledger: health, hunger and warmth bars, the day and its
// phase, the inventory slots, the score, and the toast line that narrates.

const el = id => document.getElementById(id);
let toastTimer = 0;

export function toast(msg, ms = 3600) {
  const t = el('toast');
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.style.opacity = 0; }, ms);
}

export function refreshHud(G) {
  const P = G.player;
  el('day-label').textContent = `Day ${G.day}`;
  el('phase-label').textContent = G.phaseLabel;
  setBar('h-health', P.health);
  setBar('h-hunger', P.hunger);
  setBar('h-warmth', P.warmth);
  el('h-score').textContent = P.score;
  el('i-wood').textContent = P.inv.wood;
  el('i-stone').textContent = P.inv.stone;
  el('i-berry').textContent = P.inv.berry;
  el('i-meat').textContent = P.inv.meat;
}

function setBar(id, v) {
  el(id).style.width = Math.max(0, Math.min(100, v)) + '%';
}

export function banner(html) {
  const b = el('banner');
  if (html === null) { b.classList.add('hidden'); return; }
  b.innerHTML = html;
  b.classList.remove('hidden');
}
