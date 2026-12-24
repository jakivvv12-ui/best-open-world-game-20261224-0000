// Emberfall Vale — a parcel courier crosses one open valley: market, windmill, shrine,
// lighthouse, harbor and keep, on foot or by cart. Keyboard + mouse, fully offline.
import { WORLD, LANDMARKS, ROUTE, ROADS, RIVER, TREES, ROCKS, FLOWERS, STARS, VILLAGERS } from './world.js';

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const W = 1280, H = 720;
const byId = id => LANDMARKS.find(l => l.id === id);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const player = { x: 620, y: 2060, vx: 0, vy: 0, dir: 1, walk: 0, driving: false };
const cart = { x: 700, y: 2080, angle: -0.4 };
let leg = 0;                 // index into ROUTE: carry ROUTE[leg] gift to ROUTE[leg+1]
let carrying = true, coins = 0, starsGot = 0, won = false, showMap = false;
let banner = '', bannerT = 0, greet = '', greetT = 0, time = 0;
const keys = {};
let waypoint = null;

function taskText() {
  if (won) return 'The Vale Charter is delivered. Emberfall Vale is yours to roam!';
  const from = byId(ROUTE[leg]), to = byId(ROUTE[leg + 1]);
  return carrying
    ? `Carry ${from.gift} from ${from.name} to ${to.name} — ${to.keeper} is waiting.`
    : `Pick up the next parcel at ${from.name} from ${from.keeper}.`;
}
function say(text) { banner = text; bannerT = 5; }
let audio = null;
function chime(notes) { // tiny WebAudio arpeggio, created on first user gesture
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.12, audio.currentTime + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.11 + 0.34);
      o.connect(g).connect(audio.destination);
      o.start(audio.currentTime + i * 0.11); o.stop(audio.currentTime + i * 0.11 + 0.36);
    });
  } catch { /* silent vale is fine too */ }
}

// Screenshot presets: cover shows map+character+route+landmark+task at once.
if (shot === 'cover') { player.x = 700; player.y = 1900; cart.x = 760; cart.y = 1960; say('Ember Market — first parcel of the day!'); }
if (shot === 'play') { leg = 4; player.x = 2620; player.y = 1830; player.driving = true; cart.x = player.x; cart.y = player.y; coins = 160; starsGot = 7; say('Down the harbor road by cart!'); }
if (shot === 'map') { leg = 2; player.x = 1750; player.y = 520; showMap = true; coins = 90; starsGot = 4; }
if (shot === 'end') { leg = 5; carrying = false; won = true; player.x = 2050; player.y = 1460; cart.x = 1880; cart.y = 1560; coins = 300; starsGot = 12; say('Delivered! The whole vale celebrates.'); }

addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'm') showMap = !showMap;
  if (e.key.toLowerCase() === 'e') toggleCart();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
cv.addEventListener('click', e => {
  const r = cv.getBoundingClientRect();
  const mx = (e.clientX - r.left) * W / r.width, my = (e.clientY - r.top) * H / r.height;
  const cam = camera();
  waypoint = { x: cam.x + mx, y: cam.y + my };
});

function toggleCart() {
  if (player.driving) { player.driving = false; player.x = cart.x + 34; player.y = cart.y + 10; say('On foot again.'); }
  else if (Math.hypot(player.x - cart.x, player.y - cart.y) < 90) { player.driving = true; say('Driving the parcel cart — much faster!'); }
  else say('The cart is too far away. Walk to it and press E.');
}

function camera() {
  return {
    x: Math.max(0, Math.min(WORLD.w - W, player.x - W / 2)),
    y: Math.max(0, Math.min(WORLD.h - H, player.y - H / 2)),
  };
}

function blocked(x, y) {
  // River is deep except at the stone bridge; mountains ring the vale.
  if (x < 70 || y < 70 || x > WORLD.w - 70 || y > WORLD.h - 70) return true;
  if (Math.abs(x - RIVER.x) < RIVER.w / 2 && Math.abs(y - RIVER.bridgeY) > RIVER.bridgeH / 2) return true;
  return false;
}

function update(dt) {
  time += dt;
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (!dx && !dy && waypoint) {
    const d = Math.hypot(waypoint.x - player.x, waypoint.y - player.y);
    if (d < 14) waypoint = null; else { dx = (waypoint.x - player.x) / d; dy = (waypoint.y - player.y) / d; }
  }
  const len = Math.hypot(dx, dy) || 1;
  const speed = player.driving ? 430 : (keys.shift ? 300 : 195);
  const nx = player.x + dx / len * speed * dt, ny = player.y + dy / len * speed * dt;
  if (!blocked(nx, player.y)) player.x = nx;
  if (!blocked(player.x, ny)) player.y = ny;
  if (dx || dy) { player.walk += dt * (player.driving ? 2 : 9); if (dx) player.dir = Math.sign(dx); }
  if (player.driving) { cart.x = player.x; cart.y = player.y; if (dx || dy) cart.angle = Math.atan2(dy, dx); }

  for (const v of VILLAGERS) {
    v.x += Math.sin(time * 0.24 + v.name.length * 2.1) * 14 * dt;
    v.y += Math.cos(time * 0.19 + v.name.length) * 11 * dt;
    if (Math.hypot(v.x - player.x, v.y - player.y) < 80 && greetT <= 0) { greet = `${v.name}: “${v.line}”`; greetT = 3.5; }
  }
  for (const s of STARS) if (!s.taken && Math.hypot(s.x - player.x, s.y - player.y) < 42) {
    s.taken = true; starsGot++; coins += 10; chime([880, 1318]); say(`Vale star collected! ${starsGot} of ${STARS.length} (+10 coins)`);
  }
  if (!won) {
    const target = byId(ROUTE[leg + 1]);
    if (carrying && Math.hypot(target.x - player.x, target.y - player.y) < 120) {
      coins += 40; leg++; chime([523, 659, 784, 1046]);
      if (leg >= ROUTE.length - 1) { won = true; carrying = false; say('The Vale Charter is delivered — you win! Free-roam the vale.'); }
      else { carrying = true; say(`Delivered to ${target.keeper} (+40 coins). Next: ${byId(ROUTE[leg + 1]).name}.`); }
    }
  }
  if (bannerT > 0) bannerT -= dt;
  if (greetT > 0) greetT -= dt;
}

// ---------- drawing ----------
function drawTerrain(cam) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8fce6e'); g.addColorStop(1, '#69b455');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // meadow patches
  ctx.fillStyle = 'rgba(255,240,170,0.16)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 613) % WORLD.w) - cam.x, y = ((i * 389) % WORLD.h) - cam.y;
    ctx.beginPath(); ctx.ellipse(x, y, 190, 90, i, 0, 7); ctx.fill();
  }
  // sea to the east, mountains around the rim
  ctx.fillStyle = '#3d8bc2'; ctx.fillRect(WORLD.w - 260 - cam.x, -cam.y, 260, WORLD.h);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i++) ctx.fillRect(WORLD.w - 240 - cam.x + (i * 37) % 200, ((i * 173) % WORLD.h) - cam.y, 34, 4);
  for (let i = 0; i < 90; i++) {
    const t = i / 90, px = (t < 0.5 ? t * 2 * WORLD.w : (1 - t) * 2 * WORLD.w);
    const py = i % 2 ? 40 : WORLD.h - 40;
    mountain(px - cam.x, py - cam.y, 60 + (i * 29) % 50);
    mountain((i % 2 ? 40 : WORLD.w - 320) - cam.x, (i * 61) % WORLD.h - cam.y, 55 + (i * 41) % 45);
  }
  // river + bridge
  ctx.fillStyle = '#4aa3d8';
  ctx.fillRect(RIVER.x - RIVER.w / 2 - cam.x, -cam.y, RIVER.w, WORLD.h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 30; i++) ctx.fillRect(RIVER.x - 50 - cam.x + (i * 53) % 100, ((i * 211 + time * 40) % WORLD.h) - cam.y, 26, 4);
  ctx.fillStyle = '#9a8f7d';
  ctx.fillRect(RIVER.x - RIVER.w / 2 - 16 - cam.x, RIVER.bridgeY - RIVER.bridgeH / 2 - cam.y, RIVER.w + 32, RIVER.bridgeH);
  ctx.fillStyle = '#7d7261';
  for (let i = 0; i < 7; i++) ctx.fillRect(RIVER.x - RIVER.w / 2 - 16 - cam.x, RIVER.bridgeY - RIVER.bridgeH / 2 + i * 19 - cam.y, RIVER.w + 32, 3);
  // roads
  ctx.strokeStyle = '#d9c08a'; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(160,125,70,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => i ? ctx.lineTo(x - cam.x, y - cam.y) : ctx.moveTo(x - cam.x, y - cam.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);
}
function mountain(x, y, s) {
  ctx.fillStyle = '#7d8aa0';
  ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.6); ctx.lineTo(x, y - s); ctx.lineTo(x + s, y + s * 0.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(x - s * 0.28, y - s * 0.55); ctx.lineTo(x, y - s); ctx.lineTo(x + s * 0.28, y - s * 0.55); ctx.lineTo(x, y - s * 0.38); ctx.closePath(); ctx.fill();
}
function tree(x, y, r, hue) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x, y + 16 * r, 20 * r, 7 * r, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 3 * r, y, 6 * r, 16 * r);
  ctx.fillStyle = hue > 0.82 ? '#e08a3c' : hue > 0.6 ? '#3e8e4f' : '#2f7d3e';
  for (const [ox, oy, s] of [[0,-26,24],[-16,-12,17],[16,-12,17],[0,-8,19]]) {
    ctx.beginPath(); ctx.arc(x + ox * r, y + oy * r, s * r, 0, 7); ctx.fill();
  }
}
function house(x, y, roof) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - 34, y + 22, 72, 10);
  ctx.fillStyle = '#f3e5c8'; ctx.fillRect(x - 36, y - 18, 72, 44);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(x - 44, y - 18); ctx.lineTo(x, y - 52); ctx.lineTo(x + 44, y - 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 8, y + 2, 16, 24);
  ctx.fillStyle = '#ffe9a3'; ctx.fillRect(x - 28, y - 8, 13, 13); ctx.fillRect(x + 15, y - 8, 13, 13);
}
function landmark(l, cam) {
  const x = l.x - cam.x, y = l.y - cam.y;
  if (x < -220 || y < -220 || x > W + 220 || y > H + 220) return;
  if (l.kind === 'market') {
    house(x - 90, y - 30, '#c8553d'); house(x + 95, y - 20, '#588157'); house(x, y - 95, '#bc6c25');
    for (const [ox, c] of [[-55,'#e63946'],[0,'#f4a261'],[55,'#2a9d8f']]) {
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(x + ox - 26, y + 18, 52, 22);
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + ox - 32, y + 18); ctx.lineTo(x + ox, y - 16); ctx.lineTo(x + ox + 32, y + 18); ctx.closePath(); ctx.fill();
    }
  } else if (l.kind === 'windmill') {
    ctx.fillStyle = '#e9dcc3'; ctx.beginPath(); ctx.moveTo(x - 34, y + 60); ctx.lineTo(x - 16, y - 70); ctx.lineTo(x + 16, y - 70); ctx.lineTo(x + 34, y + 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a2673a'; ctx.beginPath(); ctx.moveTo(x - 24, y - 70); ctx.lineTo(x, y - 102); ctx.lineTo(x + 24, y - 70); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 58); ctx.rotate(time * 0.7);
    ctx.fillStyle = '#f7f3e8';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-7, -118, 14, 112); }
    ctx.restore();
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 10, y + 28, 20, 32);
  } else if (l.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#e63946' : '#ffffff'; ctx.fillRect(x - 24 + i * 2, y - 130 + i * 36, 48 - i * 4, 36); }
    ctx.fillStyle = '#333'; ctx.fillRect(x - 16, y - 158, 32, 28);
    ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(x, y - 144, 10, 0, 7); ctx.fill();
    const a = time * 0.5;
    ctx.fillStyle = 'rgba(255,230,109,0.28)';
    ctx.beginPath(); ctx.moveTo(x, y - 144); ctx.lineTo(x + Math.cos(a) * 340, y - 144 + Math.sin(a) * 120 - 46);
    ctx.lineTo(x + Math.cos(a) * 340, y - 144 + Math.sin(a) * 120 + 46); ctx.closePath(); ctx.fill();
  } else if (l.kind === 'harbor') {
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(x - 30, y - 10, 260, 26);
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 10 + i * 44, y + 12, 8, 34);
    for (const [ox, c] of [[70,'#e63946'],[160,'#2a9d8f']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + ox - 42, y + 66); ctx.lineTo(x + ox + 42, y + 66); ctx.lineTo(x + ox + 26, y + 92); ctx.lineTo(x + ox - 26, y + 92); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5b4028'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + ox, y + 66); ctx.lineTo(x + ox, y - 6); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + ox, y - 4); ctx.lineTo(x + ox + 34, y + 58); ctx.lineTo(x + ox, y + 58); ctx.closePath(); ctx.fill();
    }
    house(x - 110, y - 60, '#4361ee');
  } else if (l.kind === 'shrine') {
    ctx.fillStyle = '#b8c4b0'; ctx.fillRect(x - 70, y + 34, 140, 16);
    for (const ox of [-56, -19, 19, 56]) { ctx.fillStyle = '#dfe6d8'; ctx.fillRect(x + ox - 8, y - 52, 16, 88); }
    ctx.fillStyle = '#588157'; ctx.beginPath(); ctx.moveTo(x - 88, y - 52); ctx.lineTo(x, y - 104); ctx.lineTo(x + 88, y - 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 6, 17, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,209,102,0.35)'; ctx.beginPath(); ctx.arc(x, y - 6, 34 + Math.sin(time * 2.4) * 5, 0, 7); ctx.fill();
  } else if (l.kind === 'castle') {
    ctx.fillStyle = '#9aa5b1'; ctx.fillRect(x - 95, y - 70, 190, 140);
    for (const ox of [-95, 62]) { ctx.fillRect(x + ox, y - 128, 34, 198); }
    ctx.fillStyle = '#7c8794';
    for (let i = 0; i < 7; i++) ctx.fillRect(x - 95 + i * 28, y - 88, 16, 20);
    ctx.fillStyle = '#4a3728'; ctx.beginPath(); ctx.arc(x, y + 70, 30, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 30, y + 40, 60, 30);
    ctx.fillStyle = '#ffe9a3';
    for (const [ox, oy] of [[-60,-40],[0,-46],[60,-40],[-78,-100],[78,-100]]) ctx.fillRect(x + ox - 7, y + oy, 14, 20);
    ctx.strokeStyle = '#5b4028'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 88); ctx.lineTo(x, y - 150); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(x, y - 150);
    ctx.lineTo(x + 52, y - 138 + Math.sin(time * 5) * 4); ctx.lineTo(x, y - 124); ctx.closePath(); ctx.fill();
  }
  // name plate + target beacon
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,32,20,0.72)';
  const w = ctx.measureText(l.name).width + 22;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y + 84, w, 26, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(l.name, x, y + 102);
  if (!won && ROUTE[leg + 1] === l.id) {
    ctx.fillStyle = '#ffd166';
    const bob = Math.sin(time * 3.2) * 7;
    ctx.beginPath(); ctx.moveTo(x, y - 178 + bob); ctx.lineTo(x - 15, y - 206 + bob); ctx.lineTo(x + 15, y - 206 + bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y + 30, 86 + Math.sin(time * 3.2) * 9, 0, 7); ctx.stroke();
  }
}
function person(x, y, color, dir, walk, parcel) {
  const bob = Math.abs(Math.sin(walk)) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 20, 15, 5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3b2f2f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + 6 - bob); ctx.lineTo(x + Math.sin(walk) * 9, y + 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 6 - bob); ctx.lineTo(x - Math.sin(walk) * 9, y + 20); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - 11, y - 16 - bob, 22, 26, 8); ctx.fill();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 26 - bob, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#2d6a4f'; ctx.beginPath(); ctx.arc(x, y - 30 - bob, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(x + (dir > 0 ? 2 : -16), y - 32 - bob, 14, 4);
  if (parcel) { ctx.fillStyle = '#c98f4e'; ctx.fillRect(x + dir * 12 - 9, y - 8 - bob, 18, 15);
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2; ctx.strokeRect(x + dir * 12 - 9, y - 8 - bob, 18, 15); }
}
function drawCart(cam) {
  const x = cart.x - cam.x, y = cart.y - cam.y;
  ctx.save(); ctx.translate(x, y); ctx.rotate(player.driving ? cart.angle : -0.4);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 22, 46, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#a2673a'; ctx.beginPath(); ctx.roundRect(-44, -20, 88, 40, 8); ctx.fill();
  ctx.fillStyle = '#c98f4e'; ctx.fillRect(-38, -14, 30, 26); ctx.fillRect(-2, -14, 30, 26);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2; ctx.strokeRect(-38, -14, 30, 26); ctx.strokeRect(-2, -14, 30, 26);
  ctx.fillStyle = '#5b4028';
  for (const [ox, oy] of [[-28,-24],[28,-24],[-28,24],[28,24]]) { ctx.beginPath(); ctx.arc(ox, oy, 11, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#e9dcc3';
  for (const [ox, oy] of [[-28,-24],[28,-24],[-28,24],[28,24]]) { ctx.beginPath(); ctx.arc(ox, oy, 4, 0, 7); ctx.fill(); }
  ctx.restore();
  if (!player.driving && Math.hypot(player.x - cart.x, player.y - cart.y) < 130) {
    ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText('Press E to drive the cart', x, y - 44);
  }
}
function drawWorld() {
  const cam = camera();
  drawTerrain(cam);
  for (const f of FLOWERS) { const x = f.x - cam.x, y = f.y - cam.y;
    if (x > -10 && y > -10 && x < W + 10 && y < H + 10) {
      ctx.fillStyle = ['#ff8fab','#ffd166','#ffffff','#c77dff'][Math.floor(f.hue * 4)];
      ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); } }
  for (const r of ROCKS) { const x = r.x - cam.x, y = r.y - cam.y;
    if (x > -40 && y > -40 && x < W + 40 && y < H + 40) {
      ctx.fillStyle = '#8d99ae'; ctx.beginPath(); ctx.ellipse(x, y, 17 * r.r, 12 * r.r, r.hue, 0, 7); ctx.fill();
      ctx.fillStyle = '#aeb8c6'; ctx.beginPath(); ctx.ellipse(x - 4, y - 4, 9 * r.r, 6 * r.r, r.hue, 0, 7); ctx.fill(); } }
  for (const s of STARS) if (!s.taken) { const x = s.x - cam.x, y = s.y - cam.y;
    if (x > -20 && y > -20 && x < W + 20 && y < H + 20) {
      ctx.fillStyle = '#ffd700'; ctx.save(); ctx.translate(x, y + Math.sin(time * 2.6 + s.x) * 4); ctx.rotate(time);
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rad = i % 2 ? 6 : 14;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); } ctx.closePath(); ctx.fill(); ctx.restore(); } }
  // route guide dots toward the target landmark
  if (!won) {
    const t = byId(ROUTE[leg + 1]);
    ctx.fillStyle = 'rgba(255,209,102,0.9)';
    for (let i = 1; i <= 7; i++) {
      const d = i * 64, a = Math.atan2(t.y - player.y, t.x - player.x);
      ctx.beginPath(); ctx.arc(player.x + Math.cos(a) * d - cam.x, player.y + Math.sin(a) * d - cam.y, 5, 0, 7); ctx.fill();
    }
  }
  for (const l of LANDMARKS) landmark(l, cam);
  const sortedTrees = TREES.filter(t => t.x - cam.x > -60 && t.y - cam.y > -80 && t.x - cam.x < W + 60 && t.y - cam.y < H + 60)
    .sort((a, b) => a.y - b.y);
  for (const t of sortedTrees) if (t.y < player.y) tree(t.x - cam.x, t.y - cam.y, t.r, t.hue);
  drawCart(cam);
  for (const v of VILLAGERS) person(v.x - cam.x, v.y - cam.y, v.color, 1, time * 4 + v.name.length, false);
  person(player.x - cam.x, player.y - cam.y, '#e63946', player.dir, player.walk, carrying && !player.driving);
  for (const t of sortedTrees) if (t.y >= player.y) tree(t.x - cam.x, t.y - cam.y, t.r, t.hue);
  // drifting cloud shadows + birds
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 701 + time * 22) % (WORLD.w + 500)) - 250 - cam.x, y = ((i * 431) % WORLD.h) - cam.y;
    ctx.beginPath(); ctx.ellipse(x, y, 130, 40, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,50,60,0.8)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const x = ((i * 523 + time * 46) % (W + 200)) - 100, y = 70 + i * 34 + Math.sin(time * 2 + i) * 8;
    const flap = Math.sin(time * 9 + i * 2) * 6;
    ctx.beginPath(); ctx.moveTo(x - 11, y + flap); ctx.quadraticCurveTo(x, y - 5, x + 1, y);
    ctx.quadraticCurveTo(x + 3, y - 5, x + 13, y + flap); ctx.stroke();
  }
}
function drawMinimap(big) {
  const mw = big ? 880 : 252, mh = mw * WORLD.h / WORLD.w;
  const mx = big ? (W - mw) / 2 : W - mw - 16, my = big ? (H - mh) / 2 + 16 : 64;
  ctx.fillStyle = 'rgba(24,38,28,0.88)'; ctx.beginPath(); ctx.roundRect(mx - 8, my - 30, mw + 16, mh + 40, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(big ? 'EMBERFALL VALE — courier route map (M to close)' : 'VALE MAP · route', mx, my - 10);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  ctx.fillStyle = '#79b657'; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#3d8bc2'; ctx.fillRect(mx + (WORLD.w - 260) * sx, my, 260 * sx, mh);
  ctx.fillStyle = '#4aa3d8'; ctx.fillRect(mx + (RIVER.x - RIVER.w / 2) * sx, my, RIVER.w * sx, mh);
  ctx.strokeStyle = '#d9c08a'; ctx.lineWidth = big ? 5 : 3; ctx.lineJoin = 'round';
  for (const road of ROADS) { ctx.beginPath();
    road.forEach(([x, y], i) => i ? ctx.lineTo(mx + x * sx, my + y * sy) : ctx.moveTo(mx + x * sx, my + y * sy)); ctx.stroke(); }
  // the courier route, leg by leg: done green, current gold, ahead white
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const a = byId(ROUTE[i]), b = byId(ROUTE[i + 1]);
    ctx.strokeStyle = i < leg ? '#2fbf71' : i === leg ? '#ffd166' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = big ? 6 : 4; ctx.setLineDash(i === leg ? [] : [7, 6]);
    ctx.beginPath(); ctx.moveTo(mx + a.x * sx, my + a.y * sy); ctx.lineTo(mx + b.x * sx, my + b.y * sy); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const l of LANDMARKS) {
    const x = mx + l.x * sx, y = my + l.y * sy;
    ctx.fillStyle = !won && ROUTE[leg + 1] === l.id ? '#ffd166' : '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, big ? 8 : 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#234'; ctx.lineWidth = 2; ctx.stroke();
    if (big) { ctx.fillStyle = '#12240f'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center'; ctx.fillText(l.name, x, y - 14); }
  }
  ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(mx + player.x * sx, my + player.y * sy, big ? 9 : 6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('YOU', mx + player.x * sx, my + player.y * sy - (big ? 16 : 11));
}
function drawHUD() {
  ctx.fillStyle = 'rgba(20,32,20,0.82)'; ctx.beginPath(); ctx.roundRect(14, 12, 760, 76, 14); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL VALE — Parcel Courier', 30, 40);
  ctx.fillStyle = '#fff'; ctx.font = '16px system-ui';
  ctx.fillText('TASK: ' + taskText(), 30, 66);
  ctx.fillStyle = 'rgba(20,32,20,0.82)'; ctx.beginPath(); ctx.roundRect(14, H - 52, 880, 40, 12); ctx.fill();
  ctx.fillStyle = '#eaf6e3'; ctx.font = '15px system-ui';
  ctx.fillText(`WASD / arrows move · Shift sprint · E drive cart · Click set waypoint · M map    🪙 ${coins}   ★ ${starsGot}/${STARS.length}   Deliveries ${Math.min(leg, 5)}/5`, 28, H - 27);
  if (bannerT > 0) {
    ctx.font = 'bold 22px system-ui'; const w = ctx.measureText(banner).width + 44;
    ctx.fillStyle = 'rgba(90,52,16,0.9)'; ctx.beginPath(); ctx.roundRect((W - w) / 2, 100, w, 44, 14); ctx.fill();
    ctx.fillStyle = '#ffe9a3'; ctx.textAlign = 'center'; ctx.fillText(banner, W / 2, 129);
  }
  if (greetT > 0) {
    ctx.font = 'italic 17px system-ui'; const w = ctx.measureText(greet).width + 36;
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.beginPath(); ctx.roundRect((W - w) / 2, H - 108, w, 36, 12); ctx.fill();
    ctx.fillStyle = '#234'; ctx.textAlign = 'center'; ctx.fillText(greet, W / 2, H - 84);
  }
  if (won) {
    ctx.fillStyle = 'rgba(24,38,28,0.78)'; ctx.beginPath(); ctx.roundRect(W / 2 - 340, 150, 680, 190, 20); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 40px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('🏆 THE VALE CHARTER DELIVERED!', W / 2, 212);
    ctx.fillStyle = '#fff'; ctx.font = '20px system-ui';
    ctx.fillText(`Every landmark served · ${coins} coins · ${starsGot} vale stars`, W / 2, 256);
    ctx.fillText('Keep roaming: harbor, shrine, lighthouse and keep are all yours.', W / 2, 290);
  }
}
function frame(ts) {
  const dt = Math.min(0.05, (ts - (frame.last || ts)) / 1000); frame.last = ts;
  if (!shot) update(dt); else time += dt;
  drawWorld();
  drawHUD();
  drawMinimap(showMap);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
