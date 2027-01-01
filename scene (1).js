import {makeLook} from '/cartoon/look.js';

// "CHEF MUD" — oobleck story, 36 s, 1080x1920, 18 shots, fully deterministic
const L = makeLook({bg: '#aedbf0', fog: '#d8ecf2', fogDensity: 0.01, exposure: 0.94,
                    bloom: [0.25, 0.4, 0.94], blur: 5.0, focus: 2.6, seed: 47});
const {THREE, scene, camera, tex, line, brush, paint, add, box, mix, smooth, at} = L;
const INKB = '#2b211c';
const FONT = '"Arial Black", "DejaVu Sans", sans-serif';

// ---------- materials and textures ----------
const plain = (c) => paint({color: c});
const milk = paint({color: '#fbf6e6', roughness: 0.35});
const steel = paint({color: '#8d96a3', roughness: 0.35, metalness: 0.5});
const wood = paint({color: '#a8703f'});
const grass = tex(512, 512, (g, w, h) => { g.fillStyle = '#86b95c'; g.fillRect(0, 0, w, h); brush(g, w, h, '#5f9444', 220, 14, 0.5); }, [5, 5]);
const fence = tex(1024, 512, (g, w, h) => {
  g.fillStyle = '#d9a86c'; g.fillRect(0, 0, w, h); brush(g, w, h, '#f0c58a', 80, 40, 0.3);
  for (let i = 0; i <= 10; i++) line(g, i * w / 10, 0, i * w / 10, h, 6);
  line(g, 0, h * 0.3, w, h * 0.3, 6); line(g, 0, h * 0.75, w, h * 0.75, 6);
}, [2, 1]);
const label = (text, w3, h3, pos, bg = '#fff4d8', fg = INKB) => {
  const t = tex(512, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = '900 130px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 6, w - 50);
    for (const [a, b, c, d] of [[6, 6, w - 6, 6], [w - 6, 6, w - 6, h - 6], [w - 6, h - 6, 6, h - 6], [6, h - 6, 6, 6]]) line(g, a, b, c, d, 12);
  });
  return add(new THREE.PlaneGeometry(w3, h3), paint({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.2}), pos, [0, 0, 0], false);
};
const mesh = (geo, mat, pos, sc) => { const m = add(geo, mat, pos); if (sc) m.scale.set(...sc); return m; };
const ball = (r, mat, pos, sc) => mesh(new THREE.SphereGeometry(r, 24, 18), mat, pos, sc);

// ---------- sets, 12 m apart on x ----------
const ROOM = 0, YARD = 12, MICRO = 24, STUDY = 36;
const ground = (x, map) => add(new THREE.PlaneGeometry(11, 12), paint({map}), [x, 0, 0], [-Math.PI / 2, 0, 0], false);

// garage full of boxes
ground(ROOM, tex(256, 256, (g, w, h) => { g.fillStyle = '#b9ab97'; g.fillRect(0, 0, w, h); brush(g, w, h, '#9d8f7c', 60, 12, 0.4); }, [5, 5]));
box(9, 5, 0.2, plain('#7fa7b5'), [ROOM, 2.5, -1.05], 0.01);
const stack = [];
for (let row = 0; row < 10; row++) for (let col = 0; col < 9; col++) {
  const x = ROOM - 0.86 + col * 0.215 + (row % 2) * 0.02, y = 0.11 + row * 0.2;
  const a = box(0.19, 0.19, 0.18, plain((row + col) % 2 ? '#f3c64b' : '#edb738'), [x, y, -0.75], 0.012);
  const b = box(0.13, 0.07, 0.01, plain('#fff8e6'), [x, y, -0.655], 0.002);
  stack.push([a, b]);
}

// the backyard
ground(YARD, grass);
box(9, 2.4, 0.15, paint({map: fence}), [YARD, 1.2, -1.5], 0.01);
const POOL = [YARD, 0, 0.3], TOP = 0.2;
add(new THREE.TorusGeometry(0.62, 0.11, 20, 56), plain('#3f9fe0'), [POOL[0], 0.11, POOL[2]], [Math.PI / 2, 0, 0]);
add(new THREE.TorusGeometry(0.62, 0.07, 16, 56), plain('#ff8a5c'), [POOL[0], 0.23, POOL[2]], [Math.PI / 2, 0, 0]);
add(new THREE.CylinderGeometry(0.6, 0.6, TOP, 48), milk, [POOL[0], TOP / 2, POOL[2]]);
for (const dx of [-1.15, -0.85, 0.9, 1.15, 1.4]) ball(0.28, plain('#3f7f3c'), [YARD + dx, 0.22, -0.9], [1, 1.1, 1]);
const ripples = [0, 1, 2].map(() => add(new THREE.TorusGeometry(0.1, 0.012, 10, 48), plain('#d9cfae'), [POOL[0], TOP + 0.01, POOL[2]], [Math.PI / 2, 0, 0], false));

// sledgehammer: a head and a handle stretched between the hand and the head
const hHead = box(0.34, 0.18, 0.18, steel, [YARD, -2, 0], 0.03);
const hShaft = add(new THREE.CylinderGeometry(0.022, 0.022, 1, 12), wood, [YARD, -2, 0]);
function hammer(hand, headAt) {
  hHead.visible = hShaft.visible = true;
  const a = new THREE.Vector3(...hand), d = new THREE.Vector3(...headAt).sub(a);
  hHead.position.set(...headAt);
  hShaft.position.set(hand[0] + d.x / 2, hand[1] + d.y / 2, hand[2] + d.z / 2);
  hShaft.scale.set(1, d.length(), 1);
  hShaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  hHead.quaternion.copy(hShaft.quaternion);
}

// props
const marble = ball(0.07, paint({color: '#2f6fd0', roughness: 0.15, metalness: 0.2}), [YARD, -2, 0]);
const pebbles = [0, 1, 2, 3, 4].map(() => ball(0.035, plain('#77706a'), [YARD, -2, 0]));
const bag = box(0.3, 0.4, 0.16, plain('#f7f1df'), [YARD, -2, 0], 0.06);
const powder = [];
for (let i = 0; i < 28; i++) powder.push(ball(0.022, milk, [YARD, -2, 0]));
const spoon = add(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 10), wood, [YARD, -2, 0]);
const scaleBody = box(0.46, 0.2, 0.3, plain('#d8574b'), [YARD, -2, 0], 0.05);
const scalePan = add(new THREE.CylinderGeometry(0.19, 0.17, 0.04, 32), steel, [YARD, -2, 0]);
const scaleTag = label('2 : 1', 0.26, 0.13, [YARD, -2, 0], '#1f3a2a', '#8dffa8');
const table = box(0.9, 0.06, 0.45, wood, [YARD, -2, 0], 0.01);
const bills = [0, 1, 2, 3, 4, 5].map(() => box(0.17, 0.085, 0.006, plain('#6fb56a'), [YARD, -2, 0], 0.002));
const price = label('$5 JUMP', 0.6, 0.3, [YARD, -2, 0]);

// inside the mixture: starch grains and water drops
const grains = [], drops = [];
box(9, 9, 0.2, plain('#24436e'), [MICRO, 1, -1.6], 0.01);
for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) {
  grains.push({m: ball(0.095, plain((r + c) % 2 ? '#fff3cf' : '#f6e4ac'), [MICRO, -3, 0]), r, c});
}
for (let i = 0; i < 40; i++) drops.push(ball(0.035, paint({color: '#4fb6ff', roughness: 0.2}), [MICRO, -3, 0]));
const probe = box(0.34, 0.22, 0.2, steel, [MICRO, -3, 0], 0.04);
function micro(jam, t, probeAt) {
  grains.forEach(({m, r, c}, i) => {
    const loose = [MICRO - 0.65 + c * 0.26 + 0.035 * Math.sin(t * 3 + i), 0.35 + r * 0.25 + 0.035 * Math.cos(t * 2.6 + i * 2), 0];
    const tight = [MICRO - 0.5 + c * 0.19 + (r % 2) * 0.095, 0.55 + r * 0.166, 0];
    const p = mix(loose, tight, jam);
    const near = Math.max(0, 1 - Math.hypot(p[0] - probeAt[0], p[1] - probeAt[1]) / 0.34) * (1 - jam);
    p[0] += (p[0] < probeAt[0] ? -0.18 : 0.18) * near;
    m.position.set(...p);
  });
  drops.forEach((m, i) => {
    const x = ((i * 0.381) % 1) - 0.5, y = ((i * 0.618) % 1) - 0.5;
    m.position.set(MICRO + x * (1.4 + 1.4 * jam), 1.1 + y * (1.7 + 1.5 * jam) + 0.03 * Math.sin(t * 5 + i), 0.08);
  });
  probe.position.set(probeAt[0], probeAt[1], 0.12);
}

// Newton's study
ground(STUDY, tex(256, 256, (g, w, h) => { g.fillStyle = '#7a4a32'; g.fillRect(0, 0, w, h); for (let i = 0; i <= 4; i++) line(g, i * 64, 0, i * 64, h, 4); }, [6, 6]));
box(9, 5, 0.2, plain('#5b3f5e'), [STUDY, 2.5, -0.9], 0.01);
label('NEWTON', 0.7, 0.35, [STUDY, 1.75, -0.78], '#e0b04a');
const apple = ball(0.09, plain('#d8362f'), [STUDY, -2, 0]);

// ---------- light ----------
scene.add(new THREE.HemisphereLight('#fff6e6', '#8a7a64', 1.2));
const sun = new THREE.DirectionalLight('#ffe6c0', 1.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

// ---------- people ----------
const base = {hat: false, apron: null, buttons: false, holding: 'none'};
const KID = {...base, seed: 5, hair: '#3a2416', top: '#f08a24', topShade: '#c66a12', zip: true, face: 'smirk'};
const BULLY = {...base, seed: 13, hair: '#8c2f1c', top: '#3c3a46', topShade: '#27252f', face: 'angry'};
const NEWTON = {...base, seed: 9, hair: '#d8d4cc', top: '#6a2f3a', topShade: '#4b1f28', collar: '#f6f3ee', face: 'shock'};
const pal = [['#3b8fd9', '#2d6fae', '#b0522c'], ['#4cab6a', '#368350', '#2b211c'], ['#e85d9a', '#bd4479', '#e0b04a']];
const who = (looks, h) => { const m = L.person(looks, [YARD, 0, -3], h, 0.26); m.position.set(YARD, -5, 0); m.userData.h = h * m.userData.canvas.height / 2000; return m; };
const kid = who(KID, 1.35);
const bully = who(BULLY, 1.75);
const friends = pal.map(([top, topShade, hair], i) => who({...base, seed: 20 + i, top, topShade, hair, face: 'happy'}, 1.45));
const newton = who(NEWTON, 1.7);
const cast = [kid, bully, ...friends, newton];

// contact shadows stay where a person was created (behind the fence), so nothing stray shows on the ground
const put = (m, x, z, dy = 0) => { m.visible = true; m.position.set(x, m.userData.h / 2 + dy, z); };
function wig(c, p) {
  const g = c.getContext('2d');
  g.save(); g.translate(0, p.bob || 0); g.translate(500, 945); g.rotate((p.tilt || 0) * Math.PI / 180); g.translate(-500, -945);
  g.fillStyle = '#d8d4cc'; g.strokeStyle = INKB; g.lineWidth = 11;
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(500 + s * (238 + (i % 2) * 22), 720 + i * 72, 52, 0, 7); g.fill(); g.stroke(); }
  g.restore();
}
function pose(m, p, extra) { L.face(m); L.act(m, p); if (extra) L.redraw(m, (c) => extra(c, p)); }
const blink = (t, ...times) => times.some((a) => t >= a && t < a + 0.09);
const alive = (t, i = 0) => ({lean: 1.8 * Math.sin(t * 2.4 + i), tilt: 4 * Math.sin(t * 1.9 + i), bob: 10 * Math.sin(t * 4 + i)});

function cam(set, from, to, k, look, look2 = look) {
  const a = mix(from, to, smooth(k)), b = mix(look, look2, smooth(k));
  camera.position.set(set + a[0], a[1], a[2]); camera.lookAt(set + b[0], b[1], b[2]);
  sun.position.set(set + 2.4, 4.5, 3.5); sun.target.position.set(set, 0.3, 0);
}
// everything movable is put away at the start of every shot, so shots never leak into each other
function clear() {
  cast.forEach((m) => { m.visible = false; });
  [marble, bag, spoon, scaleBody, scalePan, scaleTag, table, price, apple, hHead, hShaft, ...pebbles, ...powder, ...bills, ...ripples]
    .forEach((m) => { m.visible = false; });
}
const show = (m, x, y, z) => { m.visible = true; m.position.set(x, y, z); };
function ring(u) {
  ripples.forEach((r, i) => { const a = at(u, i * 0.14, i * 0.14 + 0.7); r.visible = a > 0 && a < 1; r.scale.setScalar(1 + a * 4.5); });
}
function stir(t) {
  const x = YARD + 0.18 * Math.cos(t * 5), z = 0.3 + 0.15 * Math.sin(t * 5);
  show(spoon, x, 0.42, z); spoon.rotation.set(0.25 * Math.sin(t * 5), 0, -0.3 * Math.cos(t * 5));
  return [x, 0.65, z];
}
// the bully with the hammer: swing 0 = raised over the shoulder, 1 = on the surface
function swinger(swing, t, face = 'angry', extra = {}) {
  put(bully, YARD + 0.55, -0.42);
  const hand = mix([YARD + 0.38, 1.2, -0.15], [YARD + 0.3, 0.72, 0.05], swing);
  hammer(hand, mix([YARD + 0.75, 1.75, -0.2], [YARD + 0.02, TOP + 0.1, 0.35], swing));
  pose(bully, {face, lean: 6 - 20 * swing, tilt: 3 * Math.sin(t * 9), reachL: hand, reach: hand, ...extra});
}
function flying(a, t) {
  put(bully, YARD + 0.45 + 0.55 * a, -0.4 - 0.4 * a, 1.2 * Math.sin(Math.PI * a) - 0.15 * a);
  pose(bully, {face: 'shock', wave: 50 + 30 * Math.sin(t * 25), lean: 8, tilt: 10 * Math.sin(t * 20)});
  bully.rotateZ(-1.9 * smooth(a));
  hammer([YARD + 0.4 + a, 1.1 + a, -0.3], [YARD + 0.5 + 1.3 * a, 1.5 + 1.4 * a, -0.3]);
}
function crowd(face, t, u, excited) {
  friends.forEach((m, i) => {
    put(m, YARD - 0.62 + i * 0.3, -0.55 - (i % 2) * 0.18, excited * 0.07 * Math.abs(Math.sin(t * 9 + i * 2)));
    pose(m, {...alive(t, i * 2), face, blink: blink(u, 0.35 + i * 0.3), wave: excited ? 40 + 25 * Math.sin(t * 15 + i) : undefined});
  });
}

// ---------- the clip ----------
const head = (m) => () => [m.position.x, m.position.y + 0.15, m.position.z];
const spot = (x, y, z) => () => [x, y, z];
const shot = (from, to, focus, fn, punches = []) => ({from, to, fade: 0, focusOn: focus,
  camera: (t, k) => { clear(); fn(t - from, k, t); }, zoom: {start: 1, creep: 0.1, punches}});

L.play({
  seconds: 36,
  captions: [
    [0.1, 2.0, 'CLANG!'], [2.1, 3.6, 'WAIT… WHAT?'], [3.7, 5.6, '500 BOXES'], [5.7, 7.4, 'CHEAP CORNSTARCH'],
    [7.5, 9.4, '“CHEF MUD!”'], [9.5, 11.2, 'HE IGNORED IT'], [11.3, 13.0, 'EXACT RATIO'], [13.1, 14.8, 'SATURDAY.'],
    [14.9, 16.8, 'MARBLE SINKS'], [16.9, 17.6, 'THREE…'], [17.7, 18.4, 'TWO…'], [18.5, 19.2, 'ONE…'],
    [19.4, 21.0, 'NO SPLASH.'], [21.1, 23.0, 'BYE BYE!'], [23.1, 25.0, 'NOT NEWTONIAN!'], [25.1, 27.2, 'SLOW = LIQUID'],
    [27.3, 29.6, 'FAST = SOLID'], [29.7, 31.4, 'OOBLECK!'], [31.5, 33.8, 'FIVE BUCKS!'], [33.9, 36.0, 'BATCH TWO…'],
  ],
  shots: [
    // 1 cold open: the strike
    shot(0, 2.0, spot(YARD, 0.4, 0.3), (u, k, t) => {
      cam(YARD, [-0.1, 1.5, 3.5], [0.0, 1.4, 3.1], k, [0.1, 0.8, 0]);
      const hit = 0.45;
      if (u < hit) swinger(smooth(at(u, 0.1, hit)), t);
      else { flying(at(u, hit + 0.15, 1.8), t); ring(u - hit); camera.position.x += 0.05 * Math.sin(t * 70) * (1 - at(u, hit, 1.0)); }
      crowd('shock', t, u, 0);
    }, [[0.45, 0.3, 0.12]]),
    // 2 the crowd freezes
    shot(2.0, 3.6, spot(YARD - 0.3, 0.95, -0.6), (u, k, t) => {
      cam(YARD, [-0.35, 1.25, 2.0], [-0.33, 1.2, 1.65], k, [-0.32, 0.95, -0.6]);
      crowd('shock', t, u, 0);
    }, [[0.6, 0.25, 0.2]]),
    // 3 rewind: the boxes pile up
    shot(3.6, 5.6, spot(ROOM, 0.7, 0), (u, k, t) => {
      cam(ROOM, [0, 1.05, 2.5], [0, 1.3, 3.5], k, [0, 0.75, -0.4], [0, 1.0, -0.4]);
      const n = Math.floor(at(u, 0, 1.5) * stack.length);
      stack.forEach(([a, b], i) => { a.visible = b.visible = i < n; });
      put(kid, ROOM - 0.15, 0.1);
      pose(kid, {...alive(t), face: 'happy', blink: blink(u, 1.2), wave: 40 + 20 * Math.sin(t * 11)});
    }),
    // 4 pouring cornstarch
    shot(5.6, 7.4, spot(YARD, 0.7, 0), (u, k, t) => {
      cam(YARD, [-0.2, 1.55, 2.8], [-0.1, 1.45, 2.5], k, [-0.1, 0.6, 0]);
      const hands = [YARD - 0.22, 0.85, 0.0];
      show(bag, YARD - 0.18, 0.92, 0.05); bag.rotation.set(0, 0, -1.3 - 0.1 * Math.sin(t * 18));
      powder.forEach((m, i) => { const a = (u * 1.8 + i / powder.length) % 1; show(m, YARD - 0.02 + 0.2 * a + 0.03 * Math.sin(i * 7), 0.92 - 0.72 * a * a, 0.08 + 0.03 * Math.cos(i * 5)); });
      put(kid, YARD - 0.4, -0.45);
      pose(kid, {face: 'smirk', lean: 7 + 2 * Math.sin(t * 8), tilt: 5 * Math.sin(t * 3), reach: hands, reachL: hands, blink: blink(u, 1.0)});
    }, [[0.9, 0.18, 0.25]]),
    // 5 the friends laugh
    shot(7.4, 9.4, spot(YARD - 0.3, 0.95, -0.6), (u, k, t) => {
      cam(YARD, [-0.55, 1.2, 2.1], [-0.15, 1.2, 2.0], k, [-0.42, 0.9, -0.6], [-0.22, 0.9, -0.6]);
      crowd('happy', t, u, 1);
    }, [[0.5, 0.18, 0.2], [1.2, 0.18, 0.2]]),
    // 6 pebbles fly, he keeps stirring
    shot(9.4, 11.2, spot(YARD - 0.35, 0.9, -0.45), (u, k, t) => {
      cam(YARD, [0.1, 1.45, 2.9], [-0.15, 1.35, 2.5], k, [-0.05, 0.65, 0]);
      const hand = stir(t);
      put(kid, YARD - 0.42, -0.42);
      pose(kid, {face: u < 0.9 ? 'tired' : 'smirk', blink: blink(u, 0.85), lean: 6 + 3 * Math.sin(t * 5), tilt: 5 * Math.cos(t * 5), reach: hand});
      pebbles.forEach((m, i) => { const a = at(u, i * 0.28, i * 0.28 + 0.6); if (a > 0 && a < 1) show(m, YARD + 1.1 - 1.9 * a, 0.9 + 0.7 * Math.sin(Math.PI * a) - 0.3 * a, -0.2 + 0.05 * i); });
    }),
    // 7 the cracked kitchen scale
    shot(11.2, 13.0, spot(YARD - 0.05, 0.75, 0.6), (u, k, t) => {
      cam(YARD, [0.0, 1.3, 2.6], [0.0, 1.15, 2.1], k, [0, 0.82, 0.2]);
      show(table, YARD, 0.55, 0.62); show(scaleBody, YARD, 0.68, 0.62); show(scalePan, YARD, 0.8, 0.62); show(scaleTag, YARD, 0.68, 0.78);
      const n = Math.floor(at(u, 0.1, 1.2) * 12);
      powder.forEach((m, i) => { if (i < n) show(m, YARD - 0.08 + 0.04 * (i % 5), 0.84 + 0.025 * Math.floor(i / 5), 0.62); });
      put(kid, YARD - 0.18, -0.15);
      pose(kid, {face: u < 1.0 ? 'tired' : 'smirk', blink: blink(u, 0.96), lean: 4 * Math.sin(t * 3), tilt: 9 * smooth(at(u, 0.6, 1.2)), reach: [YARD - 0.12, 0.92, 0.5]});
    }, [[1.0, 0.25, 0.25]]),
    // 8 Saturday: the bully marches in
    shot(13.0, 14.8, head(bully), (u, k, t) => {
      cam(YARD, [0.2, 0.9, 3.2], [0.15, 0.85, 2.7], k, [0.35, 1.0, 0]);
      const x = YARD + 1.15 - 0.6 * smooth(k);
      put(bully, x, -0.1, 0.04 * Math.abs(Math.sin(t * 10)));
      hammer([x - 0.18, 0.75, 0.05], [x + 0.35, 1.5, -0.05]);
      pose(bully, {face: 'angry', walk: t * 10, lean: -5, tilt: 4 * Math.sin(t * 10), reachL: [x - 0.18, 0.75, 0.05], blink: blink(u, 1.1)});
    }, [[0.5, 0.15, 0.15], [1.0, 0.15, 0.15]]),
    // 9 a marble sinks right through
    shot(14.8, 16.8, spot(YARD, 0.35, 0.45), (u, k, t) => {
      cam(YARD, [0.0, 1.25, 2.1], [0.0, 1.05, 1.75], k, [0, 0.4, 0.4]);
      const fall = at(u, 0.15, 0.6), sink = at(u, 0.6, 1.8);
      show(marble, YARD, fall < 1 ? 0.95 - (0.95 - TOP - 0.06) * fall * fall : TOP + 0.06 - 0.16 * sink, 0.5);
      if (u > 0.6) ring((u - 0.6) * 0.8);
    }),
    // 10 countdown
    shot(16.8, 19.2, head(bully), (u, k, t) => {
      cam(YARD, [-0.1, 1.45, 3.4], [0.15, 1.35, 2.8], k, [0.1, 0.9, 0]);
      swinger(-0.12 * smooth(k), t, 'angry', {lean: 8 + 3 * Math.sin(t * 24) * k});
      crowd('happy', t, u, 1);
    }, [[0.8, 0.15, 0.15], [1.6, 0.15, 0.15]]),
    // 11 impact, seen close
    shot(19.2, 21.0, spot(YARD, 0.35, 0.4), (u, k, t) => {
      cam(YARD, [-0.35, 1.2, 2.3], [-0.25, 1.15, 2.1], k, [0.1, 0.55, 0.2]);
      const down = smooth(at(u, 0, 0.18)), bounce = Math.sin(Math.PI * at(u, 0.18, 0.7)) * 0.35;
      swinger(down - bounce, t, u < 0.2 ? 'angry' : 'shock', {tilt: 12 * Math.sin(t * 40) * (u > 0.18 ? 1 : 0)});
      if (u > 0.18) { ring(u - 0.18); camera.position.x += 0.04 * Math.sin(t * 75) * (1 - at(u, 0.18, 0.8)); }
    }, [[0.18, 0.4, 0.12]]),
    // 12 into the hedges
    shot(21.0, 23.0, head(bully), (u, k, t) => {
      cam(YARD, [0.1, 1.5, 3.9], [0.35, 1.35, 3.5], k, [0.3, 0.9, -0.3], [0.65, 0.7, -0.5]);
      flying(at(u, 0.05, 1.3), t);
      crowd('shock', t, u, 0);
    }, [[1.3, 0.25, 0.15]]),
    // 13 even Newton is confused
    shot(23.0, 25.0, head(newton), (u, k, t) => {
      cam(STUDY, [0, 1.35, 2.7], [0, 1.25, 2.2], k, [0, 1.08, 0]);
      put(newton, STUDY, 0);
      const a = at(u, 0.2, 0.75);
      show(apple, STUDY + 0.06, a < 1 ? 2.2 - 0.82 * a * a : 1.38 + 0.18 * Math.sin(Math.PI * at(u, 0.75, 1.15)), 0.05);
      pose(newton, {face: u < 0.75 ? 'tired' : 'shock', blink: blink(u, 0.72), lean: 3 * Math.sin(t * 5), tilt: 9 * Math.sin(Math.PI * at(u, 0.75, 1.4))}, wig);
    }, [[0.75, 0.3, 0.15]]),
    // 14 slow push: grains slide aside
    shot(25.0, 27.2, spot(MICRO, 1.05, 0), (u, k, t) => {
      cam(MICRO, [0, 1.1, 3.0], [0, 1.1, 2.7], k, [0, 1.1, 0]);
      micro(0, t, [MICRO + 0.06 * Math.sin(t * 2), 2.2 - 1.6 * at(u, 0.1, 2.2), 0]);
    }),
    // 15 fast hit: the grains jam
    shot(27.2, 29.6, spot(MICRO, 1.05, 0), (u, k, t) => {
      cam(MICRO, [0, 1.1, 2.9], [0, 1.1, 2.5], k, [0, 1.1, 0]);
      const jam = smooth(at(u, 0.5, 0.68));
      const y = u < 0.5 ? 2.25 - 0.55 * at(u, 0.3, 0.5) : 1.7 + 0.35 * smooth(at(u, 0.68, 1.3));
      micro(jam, t, [MICRO, y, 0]);
      if (u > 0.5) camera.position.x += 0.04 * Math.sin(t * 80) * (1 - at(u, 0.5, 1.1));
    }, [[0.5, 0.25, 0.12]]),
    // 16 the name of the trick
    shot(29.6, 31.4, head(kid), (u, k, t) => {
      cam(YARD, [-0.25, 1.25, 2.4], [-0.3, 1.15, 1.9], k, [-0.25, 0.8, -0.4]);
      put(kid, YARD - 0.28, -0.42);
      pose(kid, {...alive(t), face: u < 0.8 ? 'smirk' : 'happy', blink: blink(u, 0.76), wave: 45 + 20 * Math.sin(t * 10)});
    }, [[0.8, 0.25, 0.2]]),
    // 17 friends pay to run across
    shot(31.4, 33.8, spot(YARD, 0.8, 0.3), (u, k, t) => {
      cam(YARD, [-0.15, 1.45, 3.6], [0.15, 1.4, 3.3], k, [0, 0.75, 0]);
      show(price, YARD + 0.65, 1.55, -1.38);
      friends.forEach((m, i) => {
        const a = at(u, i * 0.5, i * 0.5 + 1.3), x = YARD - 1.05 + 2.1 * a;
        const inside = Math.abs(x - YARD) < 0.55;
        put(m, x, 0.35, (inside ? TOP : 0) + 0.12 * Math.abs(Math.sin(t * 11 + i)));
        pose(m, {face: 'happy', walk: a > 0 && a < 1 ? t * 13 + i : undefined, lean: 8 * Math.sin(t * 6 + i), wave: 50 + 20 * Math.sin(t * 16 + i)});
        if (inside && i === 1) ring((u * 2) % 1);
      });
    }),
    // 18 counting cash, stirring batch two
    shot(33.8, 36.0, head(kid), (u, k, t) => {
      cam(YARD, [-0.35, 1.3, 2.3], [-0.15, 1.5, 3.2], k, [-0.25, 0.8, -0.3], [-0.05, 0.65, 0]);
      const hand = stir(t), money = [YARD - 0.62, 0.82, -0.2];
      bills.forEach((m, i) => { if (i < 1 + Math.floor(u * 4)) { show(m, money[0] + 0.012 * i, money[1] + 0.012 * i, money[2] + 0.004 * i); m.rotation.set(0, 0, -0.5 + i * 0.16); } });
      put(kid, YARD - 0.42, -0.42);
      pose(kid, {face: u < 1.3 ? 'smirk' : 'happy', blink: blink(u, 1.26), lean: 3 * Math.sin(t * 5), tilt: 7 * Math.sin(t * 2.5), reach: hand, reachL: money});
    }, [[1.3, 0.2, 0.25]]),
  ],
  world(t) {},
});
