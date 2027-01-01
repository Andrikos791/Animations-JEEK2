import {makeLook} from '/cartoon/look.js';

// "THE KNOCK PLAN" — 20 s, 1080x1920, 13 shots, fully deterministic
const L = makeLook({bg: '#e7d3bd', fog: '#e9d5c0', fogDensity: 0.012, exposure: 0.94,
                    bloom: [0.3, 0.45, 0.93], blur: 6.0, focus: 2.4, seed: 31});
const {THREE, scene, camera, tex, line, brush, paint, add, box, mix, smooth, at} = L;
const INKB = '#2b211c';
const FONT = '"Arial Black", "Nunito", "DejaVu Sans", sans-serif';

// ---------- textures ----------
const plain = (c) => paint({color: c});
const brick = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#d9825f'; g.fillRect(0, 0, w, h); brush(g, w, h, '#ecA07a', 90, 45, 0.3);
  for (let r = 0; r <= 12; r++) {
    line(g, 0, r * h / 12, w, r * h / 12, 5);
    for (let c = 0; c < 6; c++) line(g, (c + (r % 2) / 2) * w / 6, r * h / 12, (c + (r % 2) / 2) * w / 6, (r + 1) * h / 12, 4);
  }
}, [3, 2]);
const wallpaper = (base, stripe) => tex(512, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) { g.fillStyle = stripe; g.fillRect(i * 64, 0, 24, h); }
  brush(g, w, h, '#ffffff', 40, 30, 0.07);
}, [4, 2]);
const planks = (base) => tex(512, 1024, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); brush(g, w, h, '#ffffff', 50, 40, 0.08);
  for (let i = 0; i <= 4; i++) line(g, i * w / 4, 0, i * w / 4, h, 6);
});
const tiles = (a, b) => tex(512, 512, (g, w, h) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 128, j * 128, 128, 128); }
  for (let i = 0; i <= 4; i++) { line(g, i * 128, 0, i * 128, h, 4); line(g, 0, i * 128, w, i * 128, 4); }
}, [5, 5]);
const sign = (text, bg, fg, w3, h3, pos) => {
  const t = tex(1024, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = '900 120px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 6, w - 60);
    line(g, 6, 6, w - 6, 6, 12); line(g, w - 6, 6, w - 6, h - 6, 12); line(g, w - 6, h - 6, 6, h - 6, 12); line(g, 6, h - 6, 6, 6, 12);
  });
  return add(new THREE.PlaneGeometry(w3, h3), paint({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.2}), pos, [0, 0, 0], false);
};

// ---------- set builders (each set lives 12 m apart on x) ----------
const OUT = 0, HALL = 12, PAST = 24, SHOP = 36, STREET = 48;
const ground = (x, map) => add(new THREE.PlaneGeometry(11, 12), paint({map}), [x, 0, 0], [-Math.PI / 2, 0, 0], false);
const wall = (x, mat) => box(9, 5, 0.2, mat, [x, 2.5, -0.75], 0.01);
const gold = paint({color: '#e0b04a', roughness: 0.45, metalness: 0.3});
const steel = paint({color: '#b9c0c8', roughness: 0.4, metalness: 0.4});
const wood = paint({color: '#8a5a38'});

function door(x, color) {
  box(0.86, 1.76, 0.08, plain('#f2e3c6'), [x, 0.88, -0.62], 0.015);
  add(new THREE.PlaneGeometry(0.74, 1.66), paint({map: planks(color)}), [x, 0.84, -0.575], [0, 0, 0], false);
  add(new THREE.SphereGeometry(0.04, 20, 14), gold, [x - 0.26, 0.82, -0.54]);
}
function padlock(x, y, z, s = 1, mat = gold) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.045), mat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.012, 10, 20, Math.PI), steel);
  ring.position.y = 0.045; g.add(body, ring); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); return g;
}
function piggy(x, y, z, s = 1) {
  const g = new THREE.Group(), pink = paint({color: '#f28aa5'}), dark = paint({color: INKB});
  const part = (geo, mat, p, sc = [1, 1, 1], r = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...sc); m.rotation.set(...r); m.castShadow = true; g.add(m);
  };
  part(new THREE.SphereGeometry(0.11, 28, 20), pink, [0, 0, 0], [1.25, 1, 1]);
  part(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 20), pink, [0, -0.005, 0.115], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const k of [-1, 1]) {
    part(new THREE.SphereGeometry(0.012, 10, 8), dark, [k * 0.018, -0.005, 0.145]);
    part(new THREE.SphereGeometry(0.014, 10, 8), dark, [k * 0.05, 0.04, 0.1]);
    part(new THREE.ConeGeometry(0.035, 0.065, 12), pink, [k * 0.07, 0.11, 0.02], [1, 1, 1], [0, 0, -k * 0.35]);
    part(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 10), pink, [k * 0.07, -0.11, 0.02]);
  }
  part(new THREE.BoxGeometry(0.07, 0.012, 0.018), dark, [0, 0.112, 0]);
  g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); return g;
}

// outside the mayor's house
ground(OUT, tiles('#c9b9a4', '#b9a690')); wall(OUT, paint({map: brick})); door(OUT + 0.42, '#5f8f7a');
sign('MAYOR', '#2f4f6f', '#ffe7a8', 0.62, 0.17, [OUT + 0.42, 1.9, -0.6]);
box(0.14, 0.22, 0.1, new THREE.MeshBasicMaterial({color: '#ffe2a0', toneMapped: false}), [OUT - 0.22, 1.55, -0.6], 0.03);
for (const dx of [-0.85, 1.05]) {
  box(0.26, 0.24, 0.26, plain('#a9523c'), [OUT + dx, 0.12, -0.4], 0.04);
  add(new THREE.SphereGeometry(0.2, 24, 18), plain('#5f9a55'), [OUT + dx, 0.4, -0.4]);
}
const knockMarks = [];
for (let i = 0; i < 14; i++) knockMarks.push(box(0.022, 0.16, 0.02, plain('#fff4df'), [OUT - 0.88 + i * 0.065, 1.35, -0.63], 0.005));

// inside the mayor's hall
ground(HALL, tiles('#a8644a', '#93523d')); wall(HALL, paint({map: wallpaper('#86506a', '#96607a')})); door(HALL + 0.38, '#7a4a32');
box(0.5, 0.64, 0.06, gold, [HALL - 0.52, 1.55, -0.62], 0.02);
box(0.4, 0.54, 0.04, plain('#3f6f86'), [HALL - 0.52, 1.55, -0.58], 0.01);
const doorLocks = [];
for (let i = 0; i < 18; i++) doorLocks.push(padlock(HALL + 0.17 + (i % 3) * 0.2, 1.45 - Math.floor(i / 3) * 0.19, -0.52, 1.15, i % 2 ? gold : steel));

// childhood bedroom
ground(PAST, planks('#b8976a')); wall(PAST, paint({map: wallpaper('#8fa3b8', '#9db1c4')}));
box(0.78, 0.86, 0.06, plain('#f2e3c6'), [PAST + 0.4, 1.35, -0.64], 0.02);
add(new THREE.PlaneGeometry(0.66, 0.74), new THREE.MeshBasicMaterial({color: '#1d2a55'}), [PAST + 0.4, 1.35, -0.6], [0, 0, 0], false);
add(new THREE.SphereGeometry(0.08, 24, 18), new THREE.MeshBasicMaterial({color: '#fff0bf', toneMapped: false}), [PAST + 0.56, 1.55, -0.6]);
box(0.03, 0.74, 0.03, plain('#f2e3c6'), [PAST + 0.4, 1.35, -0.575], 0.005);
box(0.8, 0.22, 0.6, plain('#c8584a'), [PAST - 0.75, 0.28, -0.3], 0.07);
box(0.28, 0.12, 0.4, plain('#f4eee2'), [PAST - 0.98, 0.44, -0.3], 0.06);
const oldPig = piggy(PAST + 0.1, 0.72, 0.28, 1.05);

// the lock shop
ground(SHOP, tiles('#d6b98c', '#c4a374')); wall(SHOP, paint({map: wallpaper('#3f7f82', '#488a8d')}));
sign('LOCKS & KEYS', '#f1b434', INKB, 1.25, 0.31, [SHOP, 2.0, -0.6]);
for (const y of [0.98, 1.34, 1.68]) {
  box(1.9, 0.04, 0.22, wood, [SHOP, y, -0.55], 0.008);
  for (let i = 0; i < 8; i++) if (!(y === 1.34 && (i === 5 || i === 6))) padlock(SHOP - 0.8 + i * 0.23, y + 0.08, -0.52, 1, i % 3 ? gold : steel);
}
const shelfPig = piggy(SHOP + 0.43, 1.47, -0.48, 1.0);
box(1.7, 0.6, 0.32, wood, [SHOP, 0.3, 0.42], 0.03);
const cash = [0, 1, 2, 3].map(() => box(0.17, 0.085, 0.006, plain('#79b86a'), [SHOP, 0.65, 0.6], 0.002));

// the street with the queue
ground(STREET, tiles('#b7b0a6', '#a59e94')); wall(STREET, paint({map: brick}));
sign('LOCKS  SOLD HERE', '#f1b434', INKB, 1.5, 0.36, [STREET, 1.95, -0.6]);

// ---------- light (follows the set being filmed) ----------
scene.add(new THREE.HemisphereLight('#fff3df', '#8a7a64', 1.15));
const sun = new THREE.DirectionalLight('#ffe2bc', 1.15);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

// ---------- people ----------
const base = {hat: false, apron: null, buttons: false, holding: 'none'};
const HERO = {...base, seed: 4, hair: '#2b211c', top: '#ec7a2e', topShade: '#c55a1c', zip: true, face: 'smirk'};
const MAYOR = {...base, seed: 9, hair: '#a9a29a', top: '#6b4a86', topShade: '#4f3566', tie: '#c8362f', collar: '#f6f3ee', face: 'tired'};
const KID = {...base, seed: 9, hair: '#6a4326', top: '#6b4a86', topShade: '#4f3566', collar: '#f6f3ee', face: 'happy'};
const THIEF = {...base, seed: 13, hair: '#17120f', top: '#33303a', topShade: '#211f27', face: 'smirk'};

const who = (looks, x, z, h = 1.74) => { const m = L.person(looks, [x, 0, z], h, 0.26); m.userData.home = m.position.clone(); return m; };
const heroOut = who(HERO, OUT - 0.2, -0.22);
const mayorHall = who(MAYOR, HALL - 0.18, -0.15);
const kid = who(KID, PAST - 0.16, 0.05, 1.2);
const thief = who(THIEF, PAST + 0.5, -0.2);
const heroShop = who(HERO, SHOP - 0.32, 0.02);
const mayorShop = who(MAYOR, SHOP + 0.3, 0.75, 1.62);
const queue = [
  who(MAYOR, STREET - 0.5, 0.45),
  who({...base, seed: 21, hair: '#b0522c', top: '#3b8fd9', topShade: '#2d6fae', face: 'shock'}, STREET - 0.05, 0.05, 1.62),
  who({...base, seed: 22, hair: '#3a2a20', top: '#4cab6a', topShade: '#368350', face: 'tired'}, STREET + 0.36, -0.15, 1.72),
  who({...base, seed: 23, hair: '#e0b04a', top: '#e85d9a', topShade: '#bd4479', face: 'shock'}, STREET + 0.68, -0.4, 1.55),
];

// repaint a person with a pose, then add what drawPerson does not have (moustache, sash, thief mask)
function extras(c, kind, p) {
  const g = c.getContext('2d');
  g.save(); g.translate(0, p.bob || 0);
  if (kind === 'mayor') {
    g.lineCap = 'round';
    g.strokeStyle = '#f1c146'; g.lineWidth = 46; g.beginPath(); g.moveTo(385, 1090); g.lineTo(612, 1500); g.stroke();
    g.fillStyle = '#f1c146'; g.strokeStyle = INKB; g.lineWidth = 11; g.beginPath(); g.arc(590, 1455, 38, 0, 7); g.fill(); g.stroke();
  }
  g.translate(500, 945); g.rotate((p.tilt || 0) * Math.PI / 180); g.translate(-500, -945);
  if (kind === 'mayor') {
    g.fillStyle = '#8f877e'; g.strokeStyle = INKB; g.lineWidth = 10;
    g.beginPath(); g.moveTo(500, 838); g.quadraticCurveTo(430, 800, 370, 868); g.quadraticCurveTo(440, 872, 500, 852);
    g.quadraticCurveTo(560, 872, 630, 868); g.quadraticCurveTo(570, 800, 500, 838); g.fill(); g.stroke();
  }
  if (kind === 'thief') {
    g.fillStyle = '#17120f';
    g.beginPath(); g.roundRect(268, 738, 464, 108, 50); g.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(500 + s * 70, 792, 40, 32, 0, 0, 7); g.fill();
      g.fillStyle = '#17120f'; g.beginPath(); g.arc(500 + s * 70 - 10, 794, 15, 0, 7); g.fill();
    }
  }
  g.restore();
}
function pose(m, p, kind) {
  L.face(m);
  L.act(m, p);                                    // L.act turns reach targets from metres into canvas units
  if (kind) L.redraw(m, (c) => extras(c, kind, p));
}
const move = (m, dx = 0, dy = 0) => { const h = m.userData.home; m.position.set(h.x + dx, h.y + dy, h.z); };
const blink = (t, ...times) => times.some((a) => t >= a && t < a + 0.09);
// breathing that never stops, so no one is ever frozen
const alive = (t, p = 0) => ({lean: 1.6 * Math.sin(t * 2.3 + p), tilt: 3.5 * Math.sin(t * 1.7 + p), bob: 9 * Math.sin(t * 4.1 + p)});

function cam(set, from, to, k, lookFrom, lookTo = lookFrom) {
  const a = mix(from, to, smooth(k)), b = mix(lookFrom, lookTo, smooth(k));
  camera.position.set(set + a[0], a[1], a[2]); camera.lookAt(set + b[0], b[1], b[2]);
  sun.position.set(set + 2.2, 4.5, 4); sun.target.position.set(set, 0.5, 0);
}
const head = (m, y = 1.08) => () => [m.position.x, y, m.position.z];
const knock = (u) => Math.max(0, Math.sin(u * 17));
const knockReach = (u) => [OUT + 0.25 + 0.07 * knock(u), 0.95 + 0.04 * knock(u), -0.4];

// ---------- the clip ----------
const shot = (from, to, focus, camFn, punches = [], start = 1) =>
  ({from, to, fade: 0, focusOn: focus, camera: (t, k) => camFn(t - from, k, t), zoom: {start, creep: 0.12, punches}});

L.play({
  seconds: 20,
  captions: [
    [0.1, 1.5, 'BANG! BANG!'], [1.6, 3.0, 'THE MAYOR.'], [3.1, 4.5, 'EVERY. DAY.'], [4.6, 6.0, 'DAY 47.'],
    [6.1, 7.6, 'AGE SEVEN…'], [7.7, 9.2, 'A THIEF!'], [9.3, 10.7, 'NEVER AGAIN.'], [10.8, 12.2, 'MORE LOCKS!'],
    [12.3, 13.8, 'THE PLAN?'], [13.9, 15.4, 'BRILLIANT.'], [15.5, 17.0, 'WHOLE TOWN!'], [17.1, 18.5, 'KNOCK KNOCK.'],
    [18.6, 20.0, 'THANKS, GRANDPA.'],
  ],
  shots: [
    // 1 hook: pounding on the door
    shot(0, 1.5, head(heroOut), (u, k, t) => {
      const hit = knock(u);
      cam(OUT, [0.08, 1.2, 2.75], [0.12, 1.15, 2.5], k, [0.08, 0.98, -0.3]);
      camera.position.x += 0.018 * hit * Math.sin(t * 61);
      pose(heroOut, {face: u < 0.75 ? 'angry' : 'smirk', blink: blink(u, 0.7), lean: 3 + 4 * hit, tilt: -4 + 7 * hit,
                     bob: -14 * hit, reach: knockReach(u)});
    }, [[0.02, 0.2, 0.2], [0.75, 0.18, 0.25]]),

    // 2 the mayor jumps
    shot(1.5, 3.0, head(mayorHall), (u, k, t) => {
      cam(HALL, [-0.16, 1.15, 2.2], [-0.16, 1.15, 2.0], k, [-0.14, 1.0, -0.15]);
      move(mayorHall, 0.012 * Math.sin(t * 47) * (1 - k), 0.14 * Math.sin(Math.PI * at(u, 0.05, 0.45)));
      pose(mayorHall, {face: 'shock', blink: blink(u, 0.9), lean: -7 + 2 * Math.sin(t * 31), tilt: 6 * Math.sin(t * 9),
                       wave: 35 + 20 * Math.sin(t * 22)}, 'mayor');
    }, [[0.05, 0.35, 0.2], [0.9, 0.25, 0.2]]),

    // 3 the calm one
    shot(3.0, 4.5, head(heroOut), (u, k, t) => {
      cam(OUT, [-0.35, 1.08, 1.7], [-0.28, 1.08, 1.55], k, [-0.18, 1.02, -0.22]);
      pose(heroOut, {face: u < 0.65 ? 'smirk' : 'happy', blink: blink(u, 0.6), lean: -3 + 5 * k,
                     tilt: -6 + 13 * smooth(at(u, 0.5, 1.0)), wave: 25 + 14 * Math.sin(t * 13)});
    }, [[0.65, 0.22, 0.2]]),

    // 4 walking off, the tally grows
    shot(4.5, 6.0, head(heroOut), (u, k, t) => {
      cam(OUT, [-0.2, 1.3, 3.1], [-0.05, 1.3, 2.9], k, [-0.15, 0.95, -0.4]);
      knockMarks.forEach((m, i) => { m.visible = i < 3 + Math.floor(u * 9); });
      move(heroOut, -0.38 * k);
      pose(heroOut, {face: 'happy', walk: t * 9.5, bob: -Math.abs(Math.sin(t * 9.5)) * 18, lean: -4,
                     tilt: 4 * Math.sin(t * 9.5), blink: blink(u, 1.0)});
    }, [[0.8, 0.2, 0.25]]),

    // 5 childhood: happy with the piggy bank
    shot(6.0, 7.6, head(kid, 0.75), (u, k, t) => {
      cam(PAST, [0.0, 1.05, 2.45], [-0.02, 1.0, 2.15], k, [0.02, 0.8, 0]);
      move(thief, 1.4); oldPig.position.set(PAST + 0.08, 0.55 + 0.025 * Math.sin(t * 7), 0.3); oldPig.rotation.z = 0.12 * Math.sin(t * 7);
      pose(kid, {...alive(t), face: 'happy', blink: blink(u, 0.8), reach: [PAST + 0.06, 0.56, 0.28]});
    }, [[0.7, 0.25, 0.3]]),

    // 6 childhood: the thief
    shot(7.6, 9.2, head(kid, 0.8), (u, k, t) => {
      cam(PAST, [0.18, 1.15, 2.75], [0.1, 1.1, 2.6], k, [0.14, 0.88, 0]);
      const come = smooth(at(u, 0, 0.35)), run = smooth(at(u, 0.75, 1.55));
      move(thief, 0.6 * (1 - come) + 0.65 * run);
      const pig = [thief.position.x - 0.18, 0.72, 0.12];
      const grab = smooth(at(u, 0.4, 0.65));
      const p = mix([PAST + 0.08, 0.55, 0.3], pig, grab);
      oldPig.position.set(...p); oldPig.rotation.z = 0.2 * Math.sin(t * 15) * run;
      pose(thief, {face: 'smirk', walk: run > 0 ? t * 12 : undefined, lean: -8 + 18 * run, tilt: -5,
                   bob: -Math.abs(Math.sin(t * 12)) * 14, reachL: p}, 'thief');
      pose(kid, {face: u < 0.5 ? 'happy' : 'shock', blink: blink(u, 0.46), lean: -8 * grab, tilt: 8 * Math.sin(t * 11) * grab,
                 bob: -30 * Math.sin(Math.PI * at(u, 0.5, 0.85)), reach: [PAST + 0.2, 0.65, 0.25]});
    }, [[0.5, 0.3, 0.2]]),

    // 7 today: still haunted
    shot(9.2, 10.7, head(mayorHall), (u, k, t) => {
      cam(HALL, [-0.22, 1.08, 1.5], [-0.18, 1.08, 1.32], k, [-0.18, 1.03, -0.15]);
      move(mayorHall, 0.006 * Math.sin(t * 40));
      doorLocks.forEach((m) => { m.visible = false; });
      pose(mayorHall, {face: u < 0.75 ? 'shock' : 'angry', blink: blink(u, 0.7), lean: 2 * Math.sin(t * 18),
                       tilt: 5 * Math.sin(t * 3)}, 'mayor');
    }, [[0.75, 0.28, 0.2]]),

    // 8 locks pile up
    shot(10.7, 12.2, head(mayorHall), (u, k, t) => {
      cam(HALL, [0.1, 1.15, 2.6], [0.14, 1.1, 2.4], k, [0.1, 0.98, -0.3]);
      move(mayorHall, -0.06);
      const n = Math.floor(at(u, 0.05, 1.3) * 18);
      doorLocks.forEach((m, i) => { m.visible = i < n; m.scale.setScalar(1.15 + (i === n - 1 ? 0.6 : 0)); });
      const tap = Math.max(0, Math.sin(t * 19));
      pose(mayorHall, {face: u < 0.8 ? 'angry' : 'happy', blink: blink(u, 0.76), lean: 5 + 3 * tap, tilt: 7 * tap,
                       bob: -12 * tap, reach: [HALL + 0.22 + 0.05 * tap, 0.92 + 0.08 * tap, -0.4]}, 'mayor');
    }, [[0.5, 0.15, 0.2], [1.0, 0.15, 0.2]]),

    // 9 the plan: the shop is his
    shot(12.2, 13.8, head(heroShop), (u, k, t) => {
      cam(SHOP, [-0.1, 1.35, 3.3], [-0.2, 1.22, 2.35], k, [-0.08, 1.25, 0], [-0.2, 1.08, 0]);
      move(mayorShop, 3); cash.forEach((c) => { c.visible = false; }); shelfPig.visible = true;
      pose(heroShop, {...alive(t), face: 'smirk', blink: blink(u, 0.9), wave: 40 + 18 * Math.sin(t * 12)});
    }, [[0.9, 0.2, 0.25]]),

    // 10 the mayor pays
    shot(13.8, 15.4, head(heroShop), (u, k, t) => {
      cam(SHOP, [0.25, 1.35, 3.0], [0.15, 1.3, 2.75], k, [0.0, 0.92, 0.2]);
      move(mayorShop);
      cash.forEach((c, i) => {
        const a = smooth(at(u, 0.15 + i * 0.22, 0.55 + i * 0.22));
        c.visible = a > 0 && a < 1;
        c.position.set(SHOP + 0.2 - 0.45 * a, 0.75 + 0.22 * Math.sin(Math.PI * a), 0.78 - 0.18 * a);
        c.rotation.z = a * 5;
      });
      pose(mayorShop, {face: 'tired', blink: blink(u, 0.5, 1.2), lean: -5 * Math.sin(t * 5), tilt: 6 * Math.sin(t * 4),
                       reach: [SHOP + 0.18, 0.74, 0.74]}, 'mayor');
      pose(heroShop, {...alive(t, 2), face: u < 0.9 ? 'smirk' : 'happy', blink: blink(u, 0.86), reach: [SHOP - 0.08, 0.68, 0.45]});
    }, [[0.9, 0.3, 0.2]]),

    // 11 the whole town queues
    shot(15.4, 17.0, head(queue[1], 1.0), (u, k, t) => {
      cam(STREET, [-0.35, 1.35, 3.5], [0.2, 1.3, 3.25], k, [-0.05, 1.05, 0], [0.12, 1.05, 0]);
      queue.forEach((m, i) => {
        move(m, 0, 0.05 * Math.max(0, Math.sin(t * 8 - i * 1.1)));
        pose(m, {...alive(t, i * 1.6), blink: blink(u, 0.3 + i * 0.25),
                 wave: i % 2 ? 40 + 20 * Math.sin(t * 14 + i) : undefined}, i === 0 ? 'mayor' : undefined);
      });
    }, [[0.6, 0.18, 0.25], [1.1, 0.18, 0.25]]),

    // 12 knock knock again
    shot(17.0, 18.5, head(heroOut), (u, k, t) => {
      const split = u < 0.7;
      move(heroOut); move(mayorHall);
      knockMarks.forEach((m) => { m.visible = true; });
      doorLocks.forEach((m) => { m.visible = true; m.scale.setScalar(1.15); });
      if (split) {
        cam(OUT, [0.3, 1.15, 2.2], [0.3, 1.12, 2.0], k, [0.1, 0.98, -0.35]);
        pose(heroOut, {face: 'smirk', lean: 5 * knock(u), tilt: 6 * knock(u), bob: -14 * knock(u), reach: knockReach(u),
                       blink: blink(u, 0.4)});
      } else {
        cam(HALL, [-0.16, 1.15, 2.1], [-0.16, 1.15, 1.9], at(u, 0.7, 1.5), [-0.14, 1.0, -0.15]);
        pose(mayorHall, {face: 'shock', lean: 6 * Math.sin(t * 33), tilt: 8 * Math.sin(t * 21),
                         wave: 40 + 25 * Math.sin(t * 25), blink: blink(u, 1.15)}, 'mayor');
      }
    }, [[0.02, 0.2, 0.15], [0.7, 0.35, 0.15]]),

    // 13 payoff: the same piggy bank, on his own shelf
    shot(18.5, 20.0, head(heroShop), (u, k, t) => {
      const go = smooth(at(u, 0.15, 0.7));
      cam(SHOP, [0.42, 1.48, 0.95], [-0.02, 1.25, 2.35], go, [0.42, 1.45, -0.48], [0.04, 1.12, -0.1]);
      move(mayorShop, 3); cash.forEach((c) => { c.visible = false; });
      move(heroShop, 0.1);
      shelfPig.rotation.y = 0.25 * Math.sin(t * 6); shelfPig.rotation.z = 0.08 * Math.sin(t * 9);
      pose(heroShop, {face: u < 1.05 ? 'smirk' : 'happy', blink: blink(u, 1.0), lean: 4 * go, tilt: 8 * smooth(at(u, 0.6, 1.1)),
                      bob: 7 * Math.sin(t * 5), reach: [SHOP + 0.25, 1.22, -0.2]});
    }, [[1.05, 0.15, 0.25]]),
  ],
  world(t) {},
});
