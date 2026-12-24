// Emberfall Vale — world data: one hand-laid open valley you can cross on foot or by cart.
// Coordinates are world pixels; the vale is 3600 x 2600, ringed by mountains and sea.
export const WORLD = { w: 3600, h: 2600 };

// Landmarks are the places the courier route visits; each has a keeper who hands over the next parcel.
export const LANDMARKS = [
  { id: 'market',    name: 'Ember Market',   x: 620,  y: 1980, kind: 'market',    keeper: 'Mira the Chandler',  gift: 'a crate of lantern oil' },
  { id: 'windmill',  name: 'Gale Windmill',  x: 980,  y: 760,  kind: 'windmill',  keeper: 'Old Fen the Miller', gift: 'a sack of stone-ground flour' },
  { id: 'harbor',    name: 'Lantern Harbor', x: 2920, y: 2050, kind: 'harbor',    keeper: 'Captain Sella',      gift: 'a coil of tarred rope' },
  { id: 'lighthouse',name: 'Beacon Rock',    x: 3220, y: 620,  kind: 'lighthouse',keeper: 'Warden Ivo',         gift: 'a polished beacon lens' },
  { id: 'shrine',    name: 'Moss Shrine',    x: 1750, y: 420,  kind: 'shrine',    keeper: 'Sister Wren',        gift: 'a bundle of dried sage' },
  { id: 'castle',    name: 'Highwatch Keep', x: 2050, y: 1350, kind: 'castle',    keeper: 'Castellan Rho',      gift: 'the Vale Charter itself' },
];

// The delivery route: pick up at one landmark, carry to the next, all the way to the Keep.
export const ROUTE = ['market', 'windmill', 'shrine', 'lighthouse', 'harbor', 'castle'];

// Roads the route follows (also drawn on the minimap as the courier's route line).
export const ROADS = [
  [[620,1980],[760,1600],[860,1180],[980,760]],
  [[980,760],[1300,560],[1750,420]],
  [[1750,420],[2350,380],[2900,480],[3220,620]],
  [[3220,620],[3180,1200],[3060,1700],[2920,2050]],
  [[2920,2050],[2500,1900],[2200,1600],[2050,1350]],
  [[2050,1350],[1400,1500],[900,1800],[620,1980]],
  [[1750,420],[1900,900],[2050,1350]],
  [[980,760],[1500,1100],[2050,1350]],
];

// A river cuts the vale north-south; the stone bridge at y=1500 is the dry crossing.
export const RIVER = { x: 1560, w: 150, bridgeY: 1500, bridgeH: 130 };

// Deterministic scatter so every visit (and every screenshot) sees the same vale.
export function scatter(seed, count, avoid) {
  let s = seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const out = [];
  while (out.length < count) {
    const x = 120 + rnd() * (WORLD.w - 240), y = 120 + rnd() * (WORLD.h - 240);
    if (Math.abs(x - RIVER.x) < RIVER.w) continue;
    if (avoid.some(a => (x - a.x) ** 2 + (y - a.y) ** 2 < 230 ** 2)) continue;
    out.push({ x, y, r: 0.7 + rnd() * 0.7, hue: rnd() });
  }
  return out;
}

export const TREES = scatter(1234567, 340, LANDMARKS);
export const ROCKS = scatter(7654321, 90, LANDMARKS);
export const FLOWERS = scatter(2468135, 260, []);
export const STARS = scatter(1357924, 24, LANDMARKS).map(p => ({ x: p.x, y: p.y, taken: false }));

// Villagers who wander the roads and greet the courier.
export const VILLAGERS = [
  { name: 'Pip',  x: 760,  y: 1650, color: '#e07a5f', line: 'Mind the bridge toll — one smile!' },
  { name: 'Ana',  x: 1400, y: 560,  color: '#81b29a', line: 'The shrine bells ring at dawn.' },
  { name: 'Boro', x: 3000, y: 1500, color: '#f2cc8f', line: 'Harbor gulls stole my lunch again.' },
  { name: 'Lux',  x: 2150, y: 1050, color: '#9b8bd4', line: 'Highwatch sees the whole vale.' },
  { name: 'Sef',  x: 1100, y: 1050, color: '#5f8dd3', line: 'Cart is faster than boots, friend.' },
];
