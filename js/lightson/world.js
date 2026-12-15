// Lights On!: the 3D farmyard at night (three.js).
//
// A little toy farmyard under a big moon: a red barn, a haystack, a shed, a
// candy cart, a gumdrop bush, a well, a stack of crates and a tractor, each
// with its own lamp. Moonlight from behind gives everything a cool rim and
// long soft shadows; the farmhouse windows glow; fireflies drift, mist
// creeps along the grass and the stars twinkle. When a lamp clicks on, a
// real spotlight (with shadows) pours warm light over its spot, with a soft
// beam and moths, and bloom makes the bulbs glow.
//
// Everything is built from code (boxes, spheres, capsules) in palette
// colours: light from the top-left-back (the moon), darker outlines come
// from the shading, soft shadows from the lights.
//
// The view only reads the round's state (round.js); hitTest() turns a tap
// into a spot or a burglar for the rules.

import * as THREE from '../vendor/three.min.js';
import { CANDY, EARTH, CHARACTER, SPRINKLES } from '../art/palette.js';
import { mix } from '../art/kit.js';
import { LEVELS, LIGHT_SECS, CAUGHT_SECS, INTRO_SECS, WALK_SPEED, FOG_BANKS, BIG_BOUNDS, PATH, FIELDS, inTheOpen, walkerPos, routeAhead, fogAt, crittersAbout } from './round.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (p) => 1 - (1 - p) ** 3;
const C = (hex) => new THREE.Color(hex);

// Night colours, mixed from the palette.
const NIGHT = {
  skyTop: mix(CANDY.licorice, CANDY.blueberry, 0.18),
  skyMid: mix(CANDY.blackberry, CANDY.blueberry, 0.5),
  skyLow: mix(mix(mix(CANDY.blueberry, CANDY.grape, 0.25), CANDY.licorice, 0.62), CANDY.bubblegum, 0.12),
  dawnLow: mix(CANDY.tangerine, CANDY.bubblegum, 0.4),
  dawnMid: mix(CANDY.sky, CANDY.grape, 0.35),
  fog: mix(mix(CANDY.blueberry, CANDY.grape, 0.25), CANDY.licorice, 0.62),
  // Thick fog on the big farm: moonlit, a little lighter, never white.
  fogLit: mix(mix(mix(CANDY.blueberry, CANDY.grape, 0.25), CANDY.licorice, 0.62), mix(CANDY.sky, CANDY.grape, 0.45), 0.3),
  grass: mix(EARTH.grassDark, CANDY.blueberry, 0.3),
  grassLit: mix(EARTH.grass, CANDY.sky, 0.15),
  path: mix(EARTH.soil, CANDY.blueberry, 0.3),
  // The big farm's path: a pale, moonlit dirt track, easy to follow.
  pathBig: mix(mix(CANDY.cookie, CANDY.caramel, 0.35), CANDY.blueberry, 0.2),
  moon: mix(CANDY.cream, CANDY.sky, 0.2),
  lamp: mix(CANDY.lemon, CANDY.tangerine, 0.25),
  window: mix(CANDY.lemon, CANDY.vanilla, 0.4),
  cornSoil: mix(mix(EARTH.soilDark, CANDY.blueberry, 0.3), CANDY.licorice, 0.2),
};

// ---- Little helpers --------------------------------------------------------------

const matCache = new Map();
/** A soft candy material (cached by colour and options). */
function mat(hex, { rough = 0.55, metal = 0, emissive = null, ei = 1 } = {}) {
  const k = `${hex}|${rough}|${metal}|${emissive}|${ei}`;
  if (!matCache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color: C(hex), roughness: rough, metalness: metal });
    if (emissive) { m.emissive = C(emissive); m.emissiveIntensity = ei; }
    matCache.set(k, m);
  }
  return matCache.get(k);
}

function mesh(geo, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/** A rounded box (soft toy edges). */
function roundBox(w, h, d, r = 0.08) {
  const shape = new THREE.Shape();
  const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
  shape.moveTo(x, y - r);
  shape.lineTo(x + ww, y - r);
  shape.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
  shape.lineTo(x + ww + r, y + hh);
  shape.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
  shape.lineTo(x, y + hh + r);
  shape.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh);
  shape.lineTo(x - r, y);
  shape.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  return g;
}

/**
 * A tuft of grass: three curved blades, each a smooth tapering strip, darker
 * at the root. Normals point up, so blades shade softly from either side.
 */
function grassTuft() {
  const pos = [], nor = [], col = [], idx = [];
  const SEG = 5;
  [[0, 0.36, 0.05], [2.1, 0.3, 0.045], [4.2, 0.27, 0.042]].forEach(([a, h, w], j) => {
    const dx = Math.cos(a), dz = Math.sin(a); // the way this blade bends
    const sx = -dz, sz = dx;                   // across the blade
    const base = pos.length / 3;
    const off = (j - 1) * 0.04;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, half = w * (1 - t * t * 0.95) * 0.5;
      const bend = 0.12 * t * t, y = h * (t - 0.12 * t * t);
      for (const side of [-1, 1]) {
        pos.push(off * sx + dx * bend + sx * half * side, y, off * sz + dz * bend + sz * half * side);
        nor.push(dx * 0.25, 1, dz * 0.25);
        const k = 0.5 + t * 0.6;
        col.push(k, k, k);
      }
      if (i < SEG) {
        const v = base + i * 2;
        idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.normalizeNormals();
  return g;
}

/**
 * A candy corn plant, taller than the farmer: a stalk, long arching leaves,
 * a candy-corn cob (yellow, orange, white tip) and a tassel on top. Vertex
 * colours (the instance colour tints the green).
 */
function cornPlant() {
  const pos = [], nor = [], col = [], idx = [];
  const green = C(mix(EARTH.leafDark, CANDY.blueberry, 0.3)), light = C(mix(EARTH.leaf, CANDY.sky, 0.3));
  const strip = (pts, w, c0, c1) => {
    // A ribbon along pts ([x, y, z]...), w wide across (ax, az), tapering to the tip.
    const base = pos.length / 3;
    pts.forEach(([x, y, z, ax, az], i) => {
      const t = i / (pts.length - 1), half = w * (1 - t * 0.85) * 0.5;
      const c = c0.clone().lerp(c1, t);
      for (const side of [-1, 1]) {
        pos.push(x + ax * half * side, y, z + az * half * side);
        nor.push(0, 1, 0);
        col.push(c.r, c.g, c.b);
      }
      if (i < pts.length - 1) { const v = base + i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    });
  };
  const H = 2.9;
  // The stalk: a thin six-sided tube.
  {
    const base = pos.length / 3, SIDES = 6;
    for (const [y, r] of [[0, 0.055], [H * 0.55, 0.045], [H, 0.02]]) {
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * TAU;
        pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
        nor.push(Math.cos(a), 0, Math.sin(a));
        const c = green.clone().lerp(light, y / H * 0.4);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < 2; j++) for (let k = 0; k < SIDES; k++) {
      const a = base + j * SIDES + k, b = base + j * SIDES + (k + 1) % SIDES;
      idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  }
  // Leaves: long ribbons that rise out and arch down, all round the stalk.
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4, y0 = 0.45 + k * 0.3, len = 1.05 - k * 0.06;
    const dx = Math.cos(a), dz = Math.sin(a);
    const pts = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5, out = t * len;
      pts.push([dx * out, y0 + Math.sin(t * Math.PI * 0.8) * 0.35 - t * t * 0.3, dz * out, -dz, dx]);
    }
    strip(pts, 0.16, green, light);
  }
  // The tassel.
  for (let k = 0; k < 4; k++) {
    const a = k * 1.6, dx = Math.cos(a), dz = Math.sin(a);
    strip([[0, H - 0.05, 0, -dz, dx], [dx * 0.12, H + 0.22, dz * 0.12, -dz, dx], [dx * 0.25, H + 0.3, dz * 0.25, -dz, dx]], 0.05, C(CANDY.vanilla), C(CANDY.cream));
  }
  // A candy-corn cob on the side: a cone in three bands.
  {
    const base = pos.length / 3, SIDES = 8, ox = 0.11, oy = 1.5;
    const bands = [[0, 0.1, CANDY.lemon], [0.14, 0.085, CANDY.lemon], [0.15, 0.08, CANDY.tangerine], [0.3, 0.05, CANDY.tangerine], [0.31, 0.045, CANDY.cream], [0.42, 0.005, CANDY.cream]];
    for (const [y, r, hex] of bands) {
      const c = C(hex);
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * TAU;
        pos.push(ox + Math.cos(a) * r, oy + y, Math.sin(a) * r);
        nor.push(Math.cos(a), 0.3, Math.sin(a));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < bands.length - 1; j++) for (let k = 0; k < SIDES; k++) {
      const a = base + j * SIDES + k, b = base + j * SIDES + (k + 1) % SIDES;
      idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.normalizeNormals();
  return g;
}

/** A soft round glow texture (for sprites: moon halo, fireflies, bulbs). */
function glowTexture(inner = 'rgba(255,255,255,1)', size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  r.addColorStop(0, inner);
  r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Soft cloudy texture for the ground fog (tiles seamlessly). */
function mistTexture() {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * N, y = Math.random() * N, r = 18 + Math.random() * 46;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      const grd = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      grd.addColorStop(0, 'rgba(255,255,255,0.32)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A soft, lumpy cloud (for fog banks you walk through). */
function puffTexture() {
  const N = 128;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, d = Math.random() * N * 0.18;
    const x = N / 2 + Math.cos(a) * d, y = N / 2 + Math.sin(a) * d, r = N * (0.2 + Math.random() * 0.22);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.28)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, N, N);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A rounded box path (older Safari has no ctx.roundRect). */
function pill(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** A word in a bubble, as a sprite ("Eep!", "hee hee", "meow!"). */
const textCache = new Map();
function textSprite(text, { color = CANDY.licorice, bg = CANDY.cream, size = 1 } = {}) {
  const k = `${text}|${color}|${bg}`;
  if (!textCache.has(k)) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = '800 64px "Baloo 2", system-ui, sans-serif';
    g.font = font;
    const w = Math.ceil(g.measureText(text).width) + 56;
    c.width = w; c.height = 104;
    g.font = font;
    g.fillStyle = bg;
    g.beginPath();
    pill(g, 4, 4, w - 8, 96, 44);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = mix(bg, CANDY.licorice, 0.35);
    g.stroke();
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, 56);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    textCache.set(k, { tex, aspect: w / 104 });
  }
  const { tex, aspect } = textCache.get(k);
  // (a little dimmer than white, so the glow doesn't wash the words out)
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: C('#ffffff').multiplyScalar(0.72), transparent: true, depthWrite: false, fog: false }));
  s.scale.set(0.62 * aspect * size, 0.62 * size, 1);
  s.renderOrder = 10;
  return s;
}

// ---- The hiding spots ------------------------------------------------------------
// Each returns { group, top, lamp: [x, y, z] (bulb, relative), post: bool }.

function buildBarn() {
  const g = new THREE.Group();
  const red = mat(CANDY.berryRed, { rough: 0.6 });
  const white = mat(CANDY.cream, { rough: 0.5 });
  g.add(mesh(roundBox(4.4, 3, 3.4, 0.12), red, { y: 1.5 }));
  // Roof: a triangular prism.
  // (a three-sided cylinder lying front to back, squashed: the gable faces you)
  const roof = new THREE.CylinderGeometry(2.75, 2.75, 3.7, 3, 1);
  g.add(mesh(roof, mat(CANDY.chocolate, { rough: 0.7 }), { y: 3.69, rx: -Math.PI / 2, sz: 0.5 }));
  // White trim and the big door with its X.
  for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.16, 3, 0.16), white, { x: sx * 2.2, y: 1.5, z: 1.72 }));
  g.add(mesh(new THREE.BoxGeometry(4.5, 0.16, 0.16), white, { y: 3.0, z: 1.72 }));
  g.add(mesh(roundBox(1.9, 2.2, 0.14, 0.05), mat(mix(CANDY.berryRed, CANDY.chocolate, 0.3)), { y: 1.1, z: 1.74 }));
  for (const r of [0.86, -0.86]) g.add(mesh(new THREE.BoxGeometry(0.14, 2.7, 0.06), white, { y: 1.1, z: 1.83, rz: r }));
  g.add(mesh(new THREE.BoxGeometry(2.0, 0.14, 0.06), white, { y: 2.2, z: 1.83 }));
  // A glowing hay-loft window.
  g.add(mesh(new THREE.CircleGeometry(0.42, 40), mat(NIGHT.window, { emissive: NIGHT.window, ei: 1.1 }), { y: 3.75, z: 1.87, cast: false }));
  return { group: g, top: 4.6, lamp: [0, 2.55, 1.95], post: false };
}

function buildHaystack() {
  const g = new THREE.Group();
  const hay = mat(mix(CANDY.lemon, CANDY.caramel, 0.3), { rough: 0.9 });
  g.add(mesh(new THREE.SphereGeometry(1, 36, 26), hay, { y: 0.55, sx: 1.55, sy: 1.05, sz: 1.3 }));
  g.add(mesh(new THREE.SphereGeometry(1, 36, 26), hay, { x: 0.5, y: 1.05, sx: 0.8, sy: 0.6, sz: 0.7 }));
  // Straw sticking out.
  const straw = new THREE.CylinderGeometry(0.018, 0.018, 0.5, 4);
  const strawMat = mat(mix(CANDY.lemon, CANDY.vanilla, 0.4), { rough: 0.8 });
  const n = 110;
  const inst = new THREE.InstancedMesh(straw, strawMat, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = (i * 2.399) % TAU, u = ((i * 0.618) % 1) * 0.95;
    const dir = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - u * u), u, Math.sin(a) * Math.sqrt(1 - u * u));
    v.set(dir.x * 1.55, 0.55 + dir.y * 1.05, dir.z * 1.3);
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.add(new THREE.Vector3(Math.sin(i) * 0.4, 0.3, Math.cos(i) * 0.4)).normalize());
    m4.compose(v, q, new THREE.Vector3(1, 0.6 + (i % 5) * 0.12, 1));
    inst.setMatrixAt(i, m4);
  }
  inst.castShadow = true;
  g.add(inst);
  return { group: g, top: 1.6, lamp: [1.75, 2.6, 0.7], post: true };
}

function buildShed() {
  const g = new THREE.Group();
  g.add(mesh(roundBox(2.4, 2.0, 2.0, 0.1), mat(mix(CANDY.mint, EARTH.leafDark, 0.15)), { y: 1.0 }));
  g.add(mesh(roundBox(2.8, 0.16, 2.5, 0.05), mat(CANDY.strawberry, { rough: 0.5 }), { y: 2.2, rx: 0.18 }));
  g.add(mesh(roundBox(0.9, 1.5, 0.1, 0.04), mat(mix(CANDY.mint, CANDY.blueberry, 0.4)), { y: 0.78, z: 1.03 }));
  g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(CANDY.gold, { metal: 0.6, rough: 0.3 }), { x: 0.3, y: 0.8, z: 1.1 }));
  g.add(mesh(new THREE.BoxGeometry(0.55, 0.45, 0.04), mat(NIGHT.window, { emissive: NIGHT.window, ei: 1.4 }), { x: -0.85, y: 1.3, z: 1.02, cast: false }));
  return { group: g, top: 2.4, lamp: [0.75, 1.95, 1.25], post: false };
}

function buildCart() {
  const g = new THREE.Group();
  const wood = mat(CANDY.cookie, { rough: 0.75 });
  g.add(mesh(roundBox(2.3, 0.6, 1.4, 0.06), wood, { y: 0.8 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(mesh(new THREE.TorusGeometry(0.42, 0.08, 16, 40), mat(CANDY.chocolate), { x: sx * 0.75, y: 0.45, z: sz * 0.74 }));
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 10), mat(CANDY.gold, { metal: 0.5, rough: 0.35 }), { x: sx * 0.75, y: 0.45, z: sz * 0.76, rx: Math.PI / 2 }));
  }
  // A pile of candy pumpkins and gumdrops.
  const cols = [CANDY.tangerine, CANDY.strawberry, CANDY.lemon, CANDY.grape, CANDY.mint, CANDY.tangerine];
  cols.forEach((c, i) => g.add(mesh(new THREE.SphereGeometry(0.32, 36, 26), mat(c, { rough: 0.35 }), { x: -0.7 + i * 0.28, y: 1.2 + (i % 2) * 0.18, z: ((i * 37) % 5) * 0.12 - 0.25, sy: 0.85 })));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), wood, { x: -1.6, y: 0.75, rz: 1.25 }));
  return { group: g, top: 1.5, lamp: [-1.55, 2.6, 0.75], post: true };
}

function buildBush() {
  const g = new THREE.Group();
  const greens = [mix(EARTH.leaf, CANDY.mint, 0.3), EARTH.leafDark, mix(EARTH.leaf, CANDY.lime, 0.3), CANDY.pistachio];
  const blobs = [[0, 0.65, 0, 0.9], [-0.75, 0.5, 0.1, 0.7], [0.8, 0.5, -0.1, 0.72], [0.3, 1.1, -0.2, 0.62], [-0.4, 1.05, 0.15, 0.55], [0.1, 0.45, 0.55, 0.6]];
  blobs.forEach(([x, y, z, r], i) => g.add(mesh(new THREE.SphereGeometry(r, 36, 26), mat(greens[i % greens.length], { rough: 0.7 }), { x, y, z })));
  // Gumdrop berries.
  const berries = [CANDY.cherry, CANDY.grape, CANDY.lemon, CANDY.bubblegum];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.1, y = 0.5 + (i % 3) * 0.32;
    g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(berries[i % 4], { rough: 0.3 }), { x: Math.cos(a) * 0.95, y, z: 0.35 + Math.abs(Math.sin(a)) * 0.35 }));
  }
  return { group: g, top: 1.5, lamp: [1.45, 2.5, 0.45], post: true };
}

function buildWell() {
  const g = new THREE.Group();
  const stone = mat(EARTH.stone, { rough: 0.85 });
  g.add(mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.85, 40), stone, { y: 0.42 }));
  g.add(mesh(new THREE.TorusGeometry(0.85, 0.1, 16, 56), mat(mix(EARTH.stone, CANDY.cream, 0.3)), { y: 0.86, rx: Math.PI / 2 }));
  g.add(mesh(new THREE.CircleGeometry(0.76, 48), mat(mix(CANDY.blueberry, CANDY.licorice, 0.6), { rough: 0.1 }), { y: 0.8, rx: -Math.PI / 2, cast: false }));
  for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), mat(EARTH.bark), { x: sx * 0.75, y: 1.5 }));
  g.add(mesh(new THREE.ConeGeometry(1.25, 0.7, 4, 1), mat(CANDY.strawberry, { rough: 0.5 }), { y: 2.45, ry: Math.PI / 4 }));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), mat(EARTH.bark), { y: 1.85, rz: Math.PI / 2 }));
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.25, 40), mat(CANDY.sky, { metal: 0.3 }), { x: 0.2, y: 1.45 }));
  return { group: g, top: 1.0, lamp: [0, 2.0, 0.0], post: false };
}

function buildCrates() {
  const g = new THREE.Group();
  const wood = mat(CANDY.caramel, { rough: 0.75 });
  const dark = mat(mix(CANDY.caramel, CANDY.chocolate, 0.4));
  const box = (x, y, z, s, ry) => {
    g.add(mesh(roundBox(s, s, s, 0.05), wood, { x, y: y + s / 2, z, ry }));
    for (const dy of [-0.3, 0.3]) g.add(mesh(new THREE.BoxGeometry(s + 0.02, 0.07, s + 0.02), dark, { x, y: y + s / 2 + dy * s, z, ry }));
  };
  box(-0.5, 0, 0, 0.95, 0.15);
  box(0.5, 0, 0.1, 0.9, -0.1);
  box(0, 0.92, 0, 0.8, 0.3);
  // A lollipop poking out of the top crate.
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), mat(CANDY.cream), { x: 0.1, y: 2.0, z: 0.05, rz: 0.2 }));
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 40), mat(CANDY.bubblegum, { rough: 0.3 }), { x: 0.02, y: 2.4, z: 0.05, rx: Math.PI / 2, rz: 0.2 }));
  return { group: g, top: 1.75, lamp: [-1.35, 2.5, 0.6], post: true };
}

function buildTractor() {
  const g = new THREE.Group();
  const body = mat(CANDY.lime, { rough: 0.4 });
  const black = mat(CANDY.licorice, { rough: 0.8 });
  g.add(mesh(roundBox(1.4, 0.9, 1.1, 0.15), body, { x: -0.55, y: 0.95 }));            // hood
  g.add(mesh(roundBox(1.1, 1.5, 1.2, 0.12), body, { x: 0.55, y: 1.25 }));             // cab
  g.add(mesh(roundBox(1.3, 0.1, 1.4, 0.04), mat(CANDY.cherry), { x: 0.55, y: 2.05 })); // roof
  g.add(mesh(new THREE.BoxGeometry(0.8, 0.55, 1.24), mat(mix(CANDY.sky, CANDY.licorice, 0.3), { rough: 0.1, metal: 0.2 }), { x: 0.55, y: 1.55, cast: false }));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 10), black, { x: -0.9, y: 1.65 }));
  for (const sz of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.35, 40), black, { x: 0.65, y: 0.62, z: sz * 0.72, rx: Math.PI / 2 }));
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.37, 40), mat(CANDY.lemon), { x: 0.65, y: 0.62, z: sz * 0.72, rx: Math.PI / 2 }));
    g.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 40), black, { x: -0.85, y: 0.38, z: sz * 0.6, rx: Math.PI / 2 }));
  }
  for (const sz of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.11, 12, 10), mat(CANDY.cream, { emissive: CANDY.cream, ei: 0.6 }), { x: -1.25, y: 1.05, z: sz * 0.35, cast: false }));
  return { group: g, top: 2.1, lamp: [1.35, 2.5, 0.65], post: true };
}

const BUILD = { barn: buildBarn, haystack: buildHaystack, shed: buildShed, cart: buildCart, bush: buildBush, well: buildWell, crates: buildCrates, tractor: buildTractor };

// ---- The burglar -------------------------------------------------------------------
// The shadow man: an all-black silhouette (no face), with his mask band and
// hat, tiptoeing with a lumpy sack of candy over his shoulder.

const BURGLAR_SIZE = 1.2;

function buildBurglar() {
  const ink = mat(CHARACTER.shadowMan, { rough: 0.45 });
  const band = mat(CHARACTER.shadowBand, { rough: 0.5 });
  const root = new THREE.Group();     // on the ground, turns to face where he goes
  const body = new THREE.Group();     // bobs and leans
  body.scale.setScalar(1);
  root.add(body);
  root.scale.setScalar(BURGLAR_SIZE);
  const torso = mesh(new THREE.CapsuleGeometry(0.36, 0.5, 10, 28), ink, { y: 0.98, sx: 1, sz: 0.85 });
  body.add(torso);
  const head = new THREE.Group();
  head.position.y = 1.62;
  body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.3, 36, 26), ink));
  head.add(mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.09, 40, 1, true), band, { y: 0.02 }));
  head.add(mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 40), ink, { y: 0.2 }));
  head.add(mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.3, 40), ink, { y: 0.36 }));
  head.add(mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.06, 40), band, { y: 0.25 }));
  const limb = (len) => {
    const pivot = new THREE.Group();
    pivot.add(mesh(new THREE.CapsuleGeometry(0.1, len, 6, 16), ink, { y: -len / 2 - 0.05 }));
    return pivot;
  };
  const legL = limb(0.5), legR = limb(0.5);
  legL.position.set(-0.15, 0.68, 0);
  legR.position.set(0.15, 0.68, 0);
  body.add(legL, legR);
  const armL = limb(0.42), armR = limb(0.42);
  armL.position.set(-0.4, 1.3, 0);
  armR.position.set(0.4, 1.3, 0);
  body.add(armL, armR);
  // The sack (a separate group, so it can be dropped).
  const sack = new THREE.Group();
  const cloth = mat(mix(CANDY.peanut, CANDY.cream, 0.2), { rough: 0.9 });
  sack.add(mesh(new THREE.SphereGeometry(0.42, 36, 26), cloth, { sy: 1.1 }));
  sack.add(mesh(new THREE.SphereGeometry(0.2, 36, 26), cloth, { x: 0.18, y: 0.28, z: 0.12 }));
  sack.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 10), mat(CANDY.caramel), { y: 0.5 }));
  sack.add(mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 14), mat(CANDY.strawberry), { y: 0.45, rx: Math.PI / 2 }));
  sack.add(mesh(new THREE.CircleGeometry(0.13, 12), mat(CANDY.bubblegum), { x: 0.1, y: -0.05, z: 0.42, cast: false }));
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6;
    sack.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(SPRINKLES[i], { emissive: SPRINKLES[i], ei: 0.35, rough: 0.3 }), { x: Math.cos(a) * 0.12, y: 0.62, z: Math.sin(a) * 0.12, cast: false }));
  }
  sack.position.set(-0.35, 1.45, -0.35);
  body.add(sack);
  // A big tappable shape round him (invisible).
  const hit = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 1.2, 4, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
  hit.position.y = 1.1;
  root.add(hit);
  root.traverse((o) => { if (o.isMesh && o !== hit) o.castShadow = true; });
  const bang = textSprite('!', { color: CANDY.cherry, bg: CANDY.cream, size: 1.3 });
  bang.position.set(0, 2.7, 0);
  bang.visible = false;
  root.add(bang);
  const eep = textSprite('Eep!', { color: CANDY.licorice, bg: CANDY.vanilla });
  eep.position.set(0.9, 2.45, 0);
  eep.visible = false;
  root.add(eep);
  return { root, body, head, legL, legR, armL, armR, sack, hit, bang, eep, heading: 0, walk: 0 };
}

// ---- Surprise critters (a lamp finds them instead) ----------------------------------

function buildCat() {
  const g = new THREE.Group();
  const fur = mat(CANDY.tangerine, { rough: 0.7 });
  g.add(mesh(new THREE.SphereGeometry(0.32, 36, 26), fur, { y: 0.32, sx: 1.3, sz: 0.9 }));
  g.add(mesh(new THREE.SphereGeometry(0.24, 36, 26), fur, { x: 0.35, y: 0.62 }));
  for (const sz of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.08, 0.16, 8), fur, { x: 0.35, y: 0.86, z: sz * 0.12 }));
  for (const sz of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(CANDY.licorice), { x: 0.56, y: 0.66, z: sz * 0.09, cast: false }));
  g.add(mesh(new THREE.CapsuleGeometry(0.05, 0.4, 4, 8), fur, { x: -0.45, y: 0.55, rz: 0.5 }));
  return g;
}
function buildOwl() {
  const g = new THREE.Group();
  const f = mat(mix(CANDY.caramel, CANDY.chocolate, 0.25), { rough: 0.7 });
  g.add(mesh(new THREE.SphereGeometry(0.34, 36, 26), f, { y: 0.4, sy: 1.2 }));
  for (const sz of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(0.12, 12, 10), mat(CANDY.cream), { x: 0.24, y: 0.55, z: sz * 0.13, cast: false }));
    g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(CANDY.licorice), { x: 0.33, y: 0.55, z: sz * 0.13, cast: false }));
    g.add(mesh(new THREE.ConeGeometry(0.06, 0.16, 6), f, { y: 0.86, z: sz * 0.16 }));
  }
  g.add(mesh(new THREE.ConeGeometry(0.05, 0.12, 6), mat(CANDY.lemon), { x: 0.34, y: 0.45, rz: -Math.PI / 2 }));
  return g;
}
function buildFrog() {
  const g = new THREE.Group();
  const f = mat(CANDY.lime, { rough: 0.35 });
  g.add(mesh(new THREE.SphereGeometry(0.3, 36, 26), f, { y: 0.24, sy: 0.75, sx: 1.2 }));
  for (const sz of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), f, { x: 0.15, y: 0.46, z: sz * 0.14 }));
    g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(CANDY.licorice), { x: 0.21, y: 0.49, z: sz * 0.14, cast: false }));
  }
  g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(CANDY.bubblegum), { x: 0.36, y: 0.25, sx: 0.4, cast: false }));
  return g;
}
function buildHedgehog() {
  const g = new THREE.Group();
  const prickles = mat(mix(CANDY.chocolate, CANDY.caramel, 0.35), { rough: 0.8 });
  const face = mat(mix(CANDY.cookie, CANDY.cream, 0.4), { rough: 0.7 });
  g.add(mesh(new THREE.SphereGeometry(0.34, 36, 26), prickles, { y: 0.24, sx: 1.25, sy: 0.72 }));
  // Soft little prickles all over his back.
  const spike = new THREE.ConeGeometry(0.045, 0.16, 8);
  for (let i = 0; i < 46; i++) {
    const a = (i * 2.399) % TAU, h = (i / 46) * 0.85;
    const nx = Math.cos(a) * Math.sqrt(1 - h * h), nz = Math.sin(a) * Math.sqrt(1 - h * h);
    if (nx > 0.55) continue; // not on his face
    const m = mesh(spike, prickles, { x: nx * 0.4, y: 0.22 + h * 0.26, z: nz * 0.3, cast: false });
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx * 0.8, h + 0.3, nz).normalize());
    g.add(m);
  }
  g.add(mesh(new THREE.SphereGeometry(0.17, 24, 18), face, { x: 0.36, y: 0.2, sx: 1.3 }));
  g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(CANDY.licorice), { x: 0.58, y: 0.2, cast: false }));
  for (const sz of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(CANDY.licorice), { x: 0.44, y: 0.29, z: sz * 0.08, cast: false }));
  return g;
}

// Night creatures that wander the big farm (they face +x, like the others).
function buildRaccoon() {
  const g = new THREE.Group();
  const fur = mat(mix(CANDY.licorice, CANDY.cream, 0.42), { rough: 0.75 });
  const dark = mat(mix(CANDY.licorice, CANDY.blueberry, 0.15), { rough: 0.6 });
  const pale = mat(mix(CANDY.cream, CANDY.sky, 0.15), { rough: 0.7 });
  g.add(mesh(new THREE.SphereGeometry(0.36, 36, 26), fur, { y: 0.42, sx: 1.35, sz: 0.85 }));
  const head = new THREE.Group();
  head.position.set(0.48, 0.62, 0);
  g.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.24, 36, 26), fur, { sx: 1.05 }));
  head.add(mesh(new THREE.SphereGeometry(0.12, 20, 14), pale, { x: 0.2, y: -0.05, sx: 1.2 }));
  head.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), dark, { x: 0.33, y: -0.03, cast: false }));
  // The mask: just like a burglar's!
  head.add(mesh(new THREE.SphereGeometry(0.245, 32, 12, 0, TAU, 1.25, 0.45), dark, { x: 0.02, y: 0.02, cast: false }));
  for (const sz of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.05, 12, 10), pale, { x: 0.225, y: 0.05, z: sz * 0.095, cast: false }));
    head.add(mesh(new THREE.ConeGeometry(0.08, 0.14, 12), fur, { x: -0.04, y: 0.24, z: sz * 0.13 }));
  }
  // A big stripy tail.
  for (let i = 0; i < 5; i++) {
    g.add(mesh(new THREE.SphereGeometry(0.13 - i * 0.01, 20, 14), i % 2 ? dark : fur, { x: -0.48 - i * 0.14, y: 0.45 + i * 0.08, sx: 0.8 }));
  }
  for (const [lx, lz] of [[0.3, 0.17], [0.3, -0.17], [-0.3, 0.17], [-0.3, -0.17]]) g.add(mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 10), dark, { x: lx, y: 0.14, z: lz }));
  g.scale.setScalar(1.2);
  return g;
}
function buildSheep() {
  const g = new THREE.Group();
  const wool = mat(mix(CANDY.cream, CANDY.sky, 0.12), { rough: 0.95 });
  const face = mat(mix(CANDY.licorice, CANDY.grape, 0.2), { rough: 0.7 });
  for (const [x, y, z, r] of [[0, 0.75, 0, 0.42], [0.3, 0.78, 0.15, 0.32], [0.3, 0.78, -0.15, 0.32], [-0.3, 0.76, 0.16, 0.33], [-0.3, 0.76, -0.16, 0.33], [0, 0.98, 0, 0.32], [0.05, 0.62, 0.22, 0.3], [0.05, 0.62, -0.22, 0.3], [-0.45, 0.8, 0, 0.28]]) {
    g.add(mesh(new THREE.SphereGeometry(r, 24, 18), wool, { x, y, z }));
  }
  const head = new THREE.Group();
  head.position.set(0.62, 0.92, 0);
  g.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.2, 24, 18), face, { sx: 1.25, sy: 0.95 }));
  head.add(mesh(new THREE.SphereGeometry(0.16, 20, 14), wool, { x: -0.05, y: 0.15 }));
  for (const sz of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(CANDY.cream), { x: 0.16, y: 0.05, z: sz * 0.1, cast: false }));
    head.add(mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 10), face, { x: -0.04, y: 0.04, z: sz * 0.22, rx: sz * 1.2 }));
  }
  for (const [lx, lz] of [[0.28, 0.17], [0.28, -0.17], [-0.28, 0.17], [-0.28, -0.17]]) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 10), face, { x: lx, y: 0.25, z: lz }));
  return g;
}
function buildBunny() {
  const g = new THREE.Group();
  const fur = mat(mix(CANDY.cream, CANDY.cookie, 0.35), { rough: 0.8 });
  const pink = mat(CANDY.bubblegum, { rough: 0.6 });
  g.add(mesh(new THREE.SphereGeometry(0.26, 32, 22), fur, { y: 0.26, sx: 1.2 }));
  g.add(mesh(new THREE.SphereGeometry(0.17, 28, 20), fur, { x: 0.27, y: 0.45 }));
  for (const sz of [-1, 1]) {
    g.add(mesh(new THREE.CapsuleGeometry(0.05, 0.28, 4, 10), fur, { x: 0.22, y: 0.74, z: sz * 0.07, rz: 0.25, rx: sz * 0.15 }));
    g.add(mesh(new THREE.CapsuleGeometry(0.025, 0.22, 4, 8), pink, { x: 0.24, y: 0.74, z: sz * 0.1, rz: 0.25, rx: sz * 0.15, cast: false }));
    g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), mat(CANDY.licorice), { x: 0.4, y: 0.5, z: sz * 0.08, cast: false }));
  }
  g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), pink, { x: 0.44, y: 0.44, cast: false }));
  g.add(mesh(new THREE.SphereGeometry(0.09, 16, 12), mat(CANDY.cream), { x: -0.32, y: 0.3 }));
  return g;
}
const CRITTER_BUILD = { raccoon: buildRaccoon, sheep: buildSheep, bunny: buildBunny };

/** A little bat: a round body and two flappy wings. */
function buildBat() {
  const g = new THREE.Group();
  const m = mat(mix(CANDY.licorice, CANDY.grape, 0.3), { rough: 0.6 });
  g.add(mesh(new THREE.SphereGeometry(0.13, 20, 14), m, { cast: false }));
  for (const sz of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.04, 0.09, 8), m, { y: 0.13, z: sz * 0.06, cast: false }));
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.quadraticCurveTo(0.2, 0.25, 0.55, 0.12); shape.lineTo(0.42, 0.02); shape.lineTo(0.5, -0.08); shape.lineTo(0.32, -0.04); shape.lineTo(0.2, -0.12); shape.lineTo(0, -0.04);
  const wingGeo = new THREE.ShapeGeometry(shape, 8);
  const wm = m.clone();
  wm.side = THREE.DoubleSide;
  const wings = [];
  for (const sz of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.z = sz * 0.08;
    const w = new THREE.Mesh(wingGeo, wm);
    w.rotation.y = sz > 0 ? -Math.PI / 2 : Math.PI / 2;
    pivot.add(w);
    g.add(pivot);
    wings.push(pivot);
  }
  g.userData.wings = wings;
  return g;
}

const SURPRISE_BUILD = { cat: buildCat, owl: buildOwl, frog: buildFrog, hedgehog: buildHedgehog };
const SURPRISE_SAY = { cat: 'meow!', owl: 'hoo!', frog: 'ribbit!', hedgehog: 'snuffle!' };

// ---- The world -----------------------------------------------------------------------

/**
 * Build the farmyard on a canvas. level 2: the big farm, with the view
 * strolling along the path in front. Returns { resize, update, render,
 * hitTest, onEvent, setHover, lookBy, lookHold, dispose }.
 */
export function createWorld(canvas, { level = 1 } = {}) {
  const LV = LEVELS[level] ?? LEVELS[1];
  const SPOTS = LV.spots;
  const BIG = LV.walk;
  const FX = LV.yardW + 3; // the fence down each side (the little yard)
  // The big farm: a fence all round, the loop path inside it.
  const BB = BIG_BOUNDS;
  // Distance to the path, quickly (path points bucketed into 4-unit cells).
  const CELL = 4, buckets = new Map();
  for (const q of PATH) {
    const k = `${Math.floor(q.x / CELL)},${Math.floor(q.z / CELL)}`;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(q);
  }
  const pathDist = (x, z) => {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    let best = Infinity;
    for (let r = 1; r <= 40; r++) {
      for (let i = cx - r; i <= cx + r; i++) for (let j = cz - r; j <= cz + r; j++) {
        for (const q of buckets.get(`${i},${j}`) ?? []) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < best) best = d; }
      }
      if (best <= (r * CELL) ** 2) break; // nothing nearer can be further out
    }
    return Math.sqrt(best);
  };
  const nearSpot = (x, z, r) => SPOTS.some((s) => Math.hypot(s.x - x, s.z - z) < (s.kind === 'barn' ? r + 1.6 : r));
  // The fields of tall corn between the big farm's paths.
  const inCornField = (x, z) => BIG && FIELDS.some((f) => f.tall && x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1);
  // Where corn grows: in a corn field, off the paths, and not crowding a hiding spot.
  const cornHere = (x, z) => inCornField(x, z) && pathDist(x, z) > 3.2 && !nearSpot(x, z, 4.2);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C(NIGHT.fog), 16, 52);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);

  const time = { value: 0 };
  // How hard the wind blows the grass and corn about (the weather sets it).
  const wind = { value: 1 };

  // -- Sky: a gradient dome that warms up at dawn.
  const skyU = { top: { value: C(NIGHT.skyTop) }, mid: { value: C(NIGHT.skyMid) }, low: { value: C(NIGHT.skyLow) }, dawn: { value: 0 }, dLow: { value: C(NIGHT.dawnLow) }, dMid: { value: C(NIGHT.dawnMid) }, haze: { value: 0 }, hazeCol: { value: C(NIGHT.fogLit) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 36, 26), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, low, dLow, dMid, hazeCol; uniform float dawn, haze; varying vec3 vp;
      void main(){ float h = clamp(vp.y, -0.1, 1.0);
        vec3 lo = mix(low, dLow, dawn), mi = mix(mid, dMid, dawn * 0.8), tp = mix(top, dMid * 0.6, dawn * 0.6);
        vec3 c = h < 0.18 ? mix(lo, mi, smoothstep(-0.05, 0.18, h)) : mix(mi, tp, smoothstep(0.18, 0.7, h));
        c = mix(c, hazeCol, haze * (1.0 - smoothstep(0.0, 0.6, h) * 0.45));
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  scene.add(sky);

  // -- Stars that twinkle.
  let starFade;
  {
    const n = 700, pos = new Float32Array(n * 3), ph = new Float32Array(n), sz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, y = 0.12 + Math.random() * 0.88, r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * 180, y * 180, Math.sin(a) * r * 180 - 20], i * 3);
      ph[i] = Math.random() * TAU;
      sz[i] = 1 + Math.random() * 2.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
    geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));
    const stars = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { time, fade: { value: 1 }, color: { value: C(CANDY.cream) } },
      vertexShader: `attribute float phase; attribute float size; uniform float time; varying float tw;
        void main(){ tw = 0.55 + 0.45 * sin(time * 2.0 + phase * 7.0); vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = size * (0.8 + tw * 0.5); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 color; uniform float fade; varying float tw;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(color * 1.6, a * tw * fade); }`,
    }));
    scene.add(stars);
    starFade = stars.material.uniforms.fade;
  }

  // -- The moon, with a halo.
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 36, 26), new THREE.MeshBasicMaterial({ color: C(NIGHT.moon).multiplyScalar(1.6), fog: false, transparent: true }));
  moon.position.set(-48, 46, -120);
  scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: C(NIGHT.moon), transparent: true, opacity: 0.55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(58, 58, 1);
  halo.position.copy(moon.position);
  scene.add(halo);

  // -- Light: cool moonlight from behind-left, a soft sky fill.
  const hemi = new THREE.HemisphereLight(C(mix(CANDY.sky, CANDY.grape, 0.4)), C(mix(CANDY.blackberry, EARTH.leafDark, 0.3)), 0.5);
  scene.add(hemi);
  // (the big farm is a little darker: lamps and lit windows matter more)
  const moonLight = new THREE.DirectionalLight(C(NIGHT.moon), BIG ? 0.85 : 1.1);
  moonLight.position.set(-14, 22, -16);
  moonLight.castShadow = true;
  // Crisp moon shadows; a phone or tablet gets a lighter shadow map.
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  moonLight.shadow.mapSize.set(touch ? 2048 : 4096, touch ? 2048 : 4096);
  Object.assign(moonLight.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16, near: 1, far: 70 });
  moonLight.shadow.bias = -0.0006;
  moonLight.shadow.radius = 4;
  scene.add(moonLight, moonLight.target);
  // A gentle front fill so faces of things aren't pitch black.
  const fill = new THREE.DirectionalLight(C(mix(CANDY.grape, CANDY.sky, 0.5)), 0.22);
  fill.position.set(6, 8, 18);
  scene.add(fill);

  // -- Ground: rolling grass, a dirt path, hills behind.
  {
    const gw = BIG ? BB.x1 - BB.x0 + 80 : 90, gd = BIG ? BB.z1 - BB.z0 + 80 : 70;
    const geo = new THREE.PlaneGeometry(gw, gd, Math.round(gw * (BIG ? 1.6 : 1.33)), Math.round(gd * (BIG ? 1.6 : 1.3)));
    geo.rotateX(-Math.PI / 2);
    if (BIG) geo.translate((BB.x0 + BB.x1) / 2, 0, (BB.z0 + BB.z1) / 2);
    const p = geo.attributes.position, colors = new Float32Array(p.count * 3);
    const grass = C(NIGHT.grass), lit = C(NIGHT.grassLit), path = C(BIG ? NIGHT.pathBig : NIGHT.path), soil = C(NIGHT.cornSoil), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      // Hills rise beyond the fence (all round, on the big farm).
      const out = BIG ? Math.max(0, x - BB.x1 - 3, BB.x0 - 3 - x) + Math.max(0, z - BB.z1 - 3, BB.z0 - 3 - z)
        : Math.max(0, Math.abs(x) - FX) + Math.max(0, -z - 9) * 1.3;
      const y = Math.pow(out, 1.25) * 0.22 + Math.sin(x * 0.35) * Math.cos(z * 0.4) * 0.12 * Math.min(1, out);
      p.setY(i, y);
      // A dirt path from the front of the yard to the barn door.
      const pz = clamp((z - 7) / -9, 0, 1), px = mix0(1.5, -6.5, pz);
      // (the big farm: the loop path we walk round)
      // (a crisp-edged track, 3 wide)
      const inFarm = BIG && x > BB.x0 && x < BB.x1 && z > BB.z0 && z < BB.z1;
      const pd = inFarm ? pathDist(x, z) : Infinity;
      const onPath = BIG ? (inFarm ? clamp((1.75 - pd) / 0.4, 0, 1) * 1.3 : 0)
        : z > -1.2 && z < 8 ? clamp(1 - Math.abs(x - px) / 1.1, 0, 1) : 0;
      const n = (Math.sin(x * 1.7 + z * 0.9) + Math.sin(x * 0.6 - z * 1.9)) * 0.5;
      c.copy(grass).lerp(lit, 0.14 + n * 0.08).lerp(path, onPath * onPath * 0.55);
      // (dark soil under the corn)
      if (BIG && pd > 3 && inCornField(x, z)) c.lerp(soil, clamp((pd - 3) / 1.5, 0, 1) * 0.55);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    ground.receiveShadow = true;
    scene.add(ground);
  }
  function mix0(a, b, t) { return a + (b - a) * t; }

  // Distant candy hills.
  const hills = [[-40, -42, 22, mix(CANDY.grape, CANDY.blackberry, 0.5)], [10, -50, 30, mix(CANDY.blueberry, CANDY.blackberry, 0.55)], [52, -40, 20, mix(CANDY.bubblegum, CANDY.blackberry, 0.6)]];
  if (BIG) {
    // Hills all the way round: we can look every way now.
    hills.length = 0;
    const cols = [CANDY.grape, CANDY.blueberry, CANDY.bubblegum, CANDY.mint, CANDY.sky].map((h) => mix(h, CANDY.blackberry, 0.55));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.2;
      const r = 22 + (i % 3) * 6;
      hills.push([Math.cos(a) * 118, Math.sin(a) * 96, r, cols[i % cols.length]]);
    }
  }
  hills.forEach(([x, z, r, col]) => {
    scene.add(mesh(new THREE.SphereGeometry(r, 36, 26), mat(col, { rough: 1 }), { x, y: -r * 0.55, z, sy: 0.55, cast: false }));
  });

  // -- Grass tufts that sway in the breeze (instanced).
  {
    const n = BIG ? 18000 : Math.round(2600 * (FX * 2 + 2) / 32);
    const blade = grassTuft();
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide, vertexColors: true });
    bladeMat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.uniforms.uWind = wind;
      sh.vertexShader = 'uniform float uTime, uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         float sway = sin(uTime * 1.6 + wp0.x * 0.7 + wp0.z * 0.5) * 0.5 + sin(uTime * 3.1 + wp0.x * 2.0) * 0.15;
         transformed.x += (sway * uWind + max(0.0, uWind - 1.0) * 0.6) * position.y * 0.45;`);
    };
    const inst = new THREE.InstancedMesh(blade, bladeMat, n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    const greens = [mix(EARTH.grassDark, CANDY.blueberry, 0.25), mix(EARTH.grass, CANDY.blueberry, 0.3), mix(EARTH.leaf, CANDY.blueberry, 0.3)];
    let k = 0;
    for (let tries = 0; k < n && tries < n * 4; tries++) {
      const x = BIG ? BB.x0 + Math.random() * (BB.x1 - BB.x0) : (Math.random() - 0.5) * (FX * 2 + 2);
      const z = BIG ? BB.z0 + Math.random() * (BB.z1 - BB.z0) : -8 + Math.random() * 18;
      if (SPOTS.some((s) => Math.hypot(s.x - x, s.z - z) < (s.kind === 'barn' ? 3 : 1.4))) continue;
      if (BIG && (pathDist(x, z) < 1.8 || cornHere(x, z))) continue;
      q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.4, Math.random() * TAU, (Math.random() - 0.5) * 0.4));
      const s = 0.55 + Math.random() * 0.6;
      m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s));
      inst.setMatrixAt(k, m4);
      inst.setColorAt(k, c.set(greens[k % 3]));
      k++;
    }
    inst.count = k;
    inst.receiveShadow = true;
    scene.add(inst);
  }

  // -- Candy crops in rows beyond the fence, and the fence.
  {
    const heads = [CANDY.bubblegum, CANDY.lemon, CANDY.mint, CANDY.grape, CANDY.tangerine, CANDY.sky];
    const stemGeo = new THREE.CylinderGeometry(0.04, 0.05, 1, 6);
    stemGeo.translate(0, 0.5, 0);
    const headGeo = new THREE.SphereGeometry(0.28, 22, 16);
    // Rows behind the little yard's fence; on the big farm, a field in the
    // middle of the loop (not on the path, not on a spot).
    const at = [];
    if (!BIG) {
      const m = 5 * Math.round((FX * 2 + 2) / 32 * 30);
      for (let i = 0; i < m; i++) {
        const row = i % 5;
        at.push([-(FX + 1) + (Math.floor(i / 5) / (m / 5)) * (FX * 2 + 2) + (row % 2) * 0.5, -7.2 - row * 0.9]);
      }
    }
    const n = at.length;
    const stems = new THREE.InstancedMesh(stemGeo, mat(mix(EARTH.leafDark, CANDY.blueberry, 0.2)), n);
    const tops = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ roughness: 0.35 }), n);
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [x, z] = at[i];
      const h = 0.8 + ((i * 7) % 5) * 0.12;
      m4.makeScale(1, h, 1).setPosition(x, 0, z);
      stems.setMatrixAt(i, m4);
      m4.makeScale(1, 1, 1).setPosition(x, h + 0.15, z);
      tops.setMatrixAt(i, m4);
      tops.setColorAt(i, c.set(heads[i % heads.length]));
    }
    stems.castShadow = tops.castShadow = true;
    scene.add(stems, tops);
    // Fence: posts and two rails, behind the yard and down the sides.
    const wood = mat(mix(CANDY.cookie, CANDY.cream, 0.25), { rough: 0.8 });
    const postGeo = roundBox(0.18, 1.1, 0.18, 0.04);
    const posts = [];
    if (BIG) {
      // All the way round the big farm.
      for (let x = BB.x0; x <= BB.x1 + 0.01; x += 1.5) posts.push([x, BB.z0], [x, BB.z1]);
      for (let z = BB.z0 + 1.5; z < BB.z1; z += 1.5) posts.push([BB.x0, z], [BB.x1, z]);
    } else {
      for (let x = -FX; x <= FX + 0.01; x += 1.5) posts.push([x, -6.4]);
      for (let z = -4.9; z <= 6; z += 1.5) posts.push([-FX, z], [FX, z]);
    }
    const pInst = new THREE.InstancedMesh(postGeo, wood, posts.length);
    posts.forEach(([x, z], i) => pInst.setMatrixAt(i, new THREE.Matrix4().setPosition(x, 0.55, z)));
    pInst.castShadow = pInst.receiveShadow = true;
    scene.add(pInst);
    for (const y of [0.45, 0.85]) {
      if (BIG) {
        const w = BB.x1 - BB.x0, d = BB.z1 - BB.z0, cx = (BB.x0 + BB.x1) / 2, cz = (BB.z0 + BB.z1) / 2;
        for (const z of [BB.z0, BB.z1]) scene.add(mesh(new THREE.BoxGeometry(w, 0.09, 0.07), wood, { x: cx, y, z }));
        for (const x of [BB.x0, BB.x1]) scene.add(mesh(new THREE.BoxGeometry(0.07, 0.09, d), wood, { x, y, z: cz }));
        continue;
      }
      scene.add(mesh(new THREE.BoxGeometry(FX * 2, 0.09, 0.07), wood, { y, z: -6.4 }));
      for (const sx of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(0.07, 0.09, 12.4), wood, { x: sx * FX, y, z: 0.1 }));
    }
  }

  // -- The farmhouse with its glowing windows, far back (the big farm has two).
  // (the big farm: two at the back, one at the front, just over the fence, facing in)
  for (const [hx, hz, hr] of BIG ? [[-14, BB.z0 - 6, 0], [17, BB.z0 - 6, 0], [3, BB.z1 + 6, Math.PI]] : [[0.5, -11, 0]]) {
    const house = new THREE.Group();
    house.add(mesh(roundBox(5, 3.2, 3.4, 0.12), mat(mix(CANDY.cream, CANDY.vanilla, 0.4)), { y: 1.6 }));
    house.add(mesh(new THREE.CylinderGeometry(3.1, 3.1, 3.8, 3), mat(CANDY.strawberry, { rough: 0.6 }), { y: 3.98, rx: -Math.PI / 2, sz: 0.5 }));
    house.add(mesh(roundBox(0.6, 1.3, 0.6, 0.05), mat(CANDY.chocolate), { x: 1.4, y: 4.6 }));
    const win = mat(NIGHT.window, { emissive: NIGHT.window, ei: 1.25 });
    for (const [x, y] of [[-1.5, 1.9], [1.5, 1.9], [0, 3.6]]) {
      house.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.05), win, { x, y, z: 1.72, cast: false }));
      house.add(mesh(new THREE.BoxGeometry(1.05, 0.1, 0.12), mat(CANDY.cream), { x, y: y - 0.45, z: 1.75 }));
    }
    house.add(mesh(roundBox(0.9, 1.6, 0.1, 0.04), mat(CANDY.berryRed), { y: 0.8, z: 1.72 }));
    house.position.set(hx, 0, hz);
    house.rotation.y = hr;
    scene.add(house);
    const glow = new THREE.PointLight(C(NIGHT.window), 3, 8, 1.6);
    glow.position.set(hx, 2, hz + Math.cos(hr) * 2.2);
    scene.add(glow);
  }

  // -- The spots and their lamps.
  const bulbOff = mat(mix(NIGHT.lamp, CANDY.cream, 0.4), { emissive: NIGHT.lamp, ei: 0.25, rough: 0.2 });
  const glowTex = glowTexture();
  const spots = SPOTS.map((p) => {
    const built = BUILD[p.kind]();
    const g = built.group;
    // (turned to face the path on the big farm: ry)
    const ry = p.ry ?? 0, cr = Math.cos(ry), sr = Math.sin(ry);
    const turn = (ox, oz) => [ox * cr + oz * sr, -ox * sr + oz * cr];
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry;
    scene.add(g);
    // The lamp: on a post, or on the building.
    const [lox, loz] = turn(built.lamp[0], built.lamp[2]);
    const lx = p.x + lox, ly = built.lamp[1], lz = p.z + loz;
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = ry;
    scene.add(lamp);
    const iron = mat(mix(CANDY.licorice, CANDY.blueberry, 0.25), { rough: 0.4, metal: 0.4 });
    if (built.post) {
      lamp.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, ly + 0.3, 10), iron, { y: (ly + 0.3) / 2 }));
      lamp.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), iron, { x: -0.22, y: ly + 0.28 }));
    }
    const housing = new THREE.Group();
    housing.position.set(built.post ? -0.42 : 0, ly, 0);
    lamp.add(housing);
    housing.add(mesh(new THREE.ConeGeometry(0.2, 0.16, 6), iron, { y: 0.17 }));
    const bulbMat = bulbOff.clone();
    const bulb = mesh(new THREE.SphereGeometry(0.13, 16, 12), bulbMat, { cast: false });
    housing.add(bulb);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + Math.PI / 4;
      housing.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 4), iron, { x: Math.cos(a) * 0.16, z: Math.sin(a) * 0.16, cast: false }));
    }
    const bulbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(NIGHT.lamp), transparent: true, opacity: 0.25, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    bulbGlow.scale.set(0.9, 0.9, 1);
    housing.add(bulbGlow);
    // The beam: a soft cone of light down to the ground.
    const target = new THREE.Vector3(p.out[0], 0, p.out[1]);
    const [hox, hoz] = turn(built.post ? -0.42 : 0, 0);
    const from = new THREE.Vector3(lx + hox, ly, lz + hoz);
    const len = from.distanceTo(target);
    const beamGeo = new THREE.ConeGeometry(Math.min(2.6, len * 0.55), len, 32, 1, true);
    beamGeo.translate(0, -len / 2, 0);
    const beamMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { color: { value: C(NIGHT.lamp) }, level: { value: 0 }, len: { value: len } },
      vertexShader: 'varying float vy; varying vec3 vn; varying vec3 vv; void main(){ vy = position.y; vn = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vv = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 color; uniform float level, len; varying float vy; varying vec3 vn; varying vec3 vv; void main(){ float d = clamp(-vy / len, 0.0, 1.0); float edge = pow(abs(dot(vn, vv)), 1.5); gl_FragColor = vec4(color, level * 0.3 * (1.0 - d * 0.8) * edge); }',
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(from);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), target.clone().sub(from).normalize());
    beam.renderOrder = 5;
    scene.add(beam);
    // A warm pool on the ground (cheap bounce light).
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ map: glowTex, color: C(NIGHT.lamp), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(p.out[0], 0.03, p.out[1]);
    scene.add(pool);
    // Moths round the bulb while it's on.
    const moths = [];
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(CANDY.cream), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.scale.set(0.12, 0.12, 1);
      housing.add(m);
      moths.push(m);
    }
    // A big invisible box to tap.
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(p.kind === 'barn' ? 5 : 2.8, built.top + 0.6, p.kind === 'barn' ? 4 : 2.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    hitBox.position.set(p.x, (built.top + 0.6) / 2, p.z);
    hitBox.rotation.y = ry;
    hitBox.userData.spot = p.i;
    scene.add(hitBox);
    return { p, g, built, bulb, bulbMat, bulbGlow, beam, beamMat, pool, moths, from, target, hitBox, level: 0, shake: 0, surprise: null, surpriseSay: null, hover: 0 };
  });

  // Three spotlights (with shadows) shared between the lamps that are on.
  const lights = [0, 1, 2].map(() => {
    const L = new THREE.SpotLight(C(NIGHT.lamp), 0, 16, 0.75, 0.55, 1.3);
    L.castShadow = true;
    L.shadow.mapSize.set(1024, 1024);
    L.shadow.bias = -0.0008;
    L.shadow.camera.near = 0.3;
    L.shadow.radius = 3;
    scene.add(L, L.target);
    return { L, spot: null };
  });

  // The farmer's torch (a quick flash when you tap a burglar in the open).
  const torch = { L: new THREE.PointLight(C(mix(CANDY.cream, CANDY.lemon, 0.3)), 0, 9, 1.4), level: 0 };
  scene.add(torch.L);

  // -- Fireflies and mist.
  const fireflies = [];
  {
    const tex = glowTex;
    for (let i = 0; i < (BIG ? 140 : 34); i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: C(mix(CANDY.lime, CANDY.lemon, 0.5)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.set(0.28, 0.28, 1);
      const f = { s, x: BIG ? BB.x0 + Math.random() * (BB.x1 - BB.x0) : (Math.random() - 0.5) * FX * 2, z: BIG ? BB.z0 + Math.random() * (BB.z1 - BB.z0) : -8 + Math.random() * 16, y: 0.4 + Math.random() * 2.2, ph: Math.random() * TAU, sp: 0.3 + Math.random() * 0.5 };
      scene.add(s);
      fireflies.push(f);
    }
  }
  // Ground fog: a few layers of drifting cloud just above the grass. Lamps
  // that are on light up the fog round them (a warm glow in the mist).
  const fogLamps = SPOTS.map(() => new THREE.Vector3());
  const fogLevels = SPOTS.map(() => 0);
  const mists = [];
  {
    const tex = mistTexture();
    [[0.25, 0.2, 0.02], [0.6, 0.14, -0.03]].forEach(([y, opacity, speed], li) => {
      const m = new THREE.Mesh(BIG ? new THREE.PlaneGeometry(BB.x1 - BB.x0 + 30, BB.z1 - BB.z0 + 24) : new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false,
        uniforms: {
          map: { value: tex }, time, speed: { value: speed }, seed: { value: li * 0.37 }, opacity: { value: opacity },
          base: { value: C(mix(NIGHT.fog, CANDY.sky, 0.25)) },
          lampColor: { value: C(NIGHT.lamp).multiplyScalar(1.3) },
          lamps: { value: fogLamps }, levels: { value: fogLevels },
        },
        vertexShader: 'varying vec3 vw; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vw = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D map; uniform float time, speed, seed, opacity; uniform vec3 base, lampColor;
          uniform vec3 lamps[${SPOTS.length}]; uniform float levels[${SPOTS.length}]; varying vec3 vw;
          void main(){
            vec2 uv = vw.xz * 0.045 + vec2(time * speed, seed);
            float n = texture2D(map, uv).r * 1.4 + texture2D(map, uv * 2.3 + vec2(-time * speed * 0.7, seed * 2.0)).r * 0.8;
            n = smoothstep(0.55, 1.15, n); // thin wisps, with grass showing between
            float edge = ${BIG
              ? `smoothstep(${(BB.x1 + 12).toFixed(1)}, ${(BB.x1 - 2).toFixed(1)}, abs(vw.x)) * smoothstep(${(BB.z0 - 10).toFixed(1)}, ${(BB.z0 + 2).toFixed(1)}, vw.z) * smoothstep(${(BB.z1 + 10).toFixed(1)}, ${(BB.z1 - 2).toFixed(1)}, vw.z)`
              : 'smoothstep(30.0, 14.0, abs(vw.x)) * smoothstep(-22.0, -9.0, vw.z) * smoothstep(20.0, 9.0, vw.z)'};
            float glow = 0.0;
            for (int i = 0; i < ${SPOTS.length}; i++) { vec2 d = vw.xz - lamps[i].xz; glow += levels[i] * exp(-dot(d, d) / 7.0); }
            glow = clamp(glow, 0.0, 1.0);
            vec3 col = mix(base, lampColor, glow);
            gl_FragColor = vec4(col, clamp(n * opacity * edge + glow * 0.28, 0.0, 0.9));
          }`,
      }));
      m.rotation.x = -Math.PI / 2;
      if (BIG) m.position.set((BB.x0 + BB.x1) / 2, y, (BB.z0 + BB.z1) / 2); else m.position.set(0, y, -1);
      m.renderOrder = 4 + li;
      scene.add(m);
      mists.push(m);
    });
  }

  // -- Sprinkle trail (instanced, glowing a little so you can see it at night).
  const MAX_TRAIL = 220;
  const trailGeo = new THREE.CapsuleGeometry(0.035, 0.12, 2, 6);
  const trail = new THREE.InstancedMesh(trailGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_TRAIL);
  trail.count = 0;
  scene.add(trail);
  const sprinkleCols = SPRINKLES.map((h) => C(h).multiplyScalar(1.25));

  // -- Candy bursting out of a dropped sack, and little dust puffs.
  const particles = [];

  // ---- The big farm: trees beyond the fields, flowers by the path, and fog banks --------
  const puffs = [];
  const walls = []; // the corn: taps don't go through it
  const cornMeshes = []; // (and the plants themselves, to see if a burglar shows between them)
  let fogK = 0;
  if (BIG) {
    // Gumdrop trees in the dark beyond the crops and past the fence ends.
    // Gumdrop trees all round, just beyond the fence: we see them whichever way we turn.
    const trees = [];
    for (let i = 0; i < 170; i++) {
      const a = Math.random() * TAU;
      const ex = Math.cos(a), ez = Math.sin(a);
      // Out to the fence's edge along this way, then a bit further.
      const k = Math.min(Math.abs((ex > 0 ? BB.x1 : BB.x0) / (ex || 1e-6)), Math.abs((ez > 0 ? BB.z1 : BB.z0 + 1.5) / (ez || 1e-6)));
      const r = k + 3 + Math.random() * 14;
      trees.push([ex * r, ez * r - 1.5, 1 + Math.random() * 0.6]);
    }
    // Tall lollipop trees: a long stick, a big round top.
    const TRUNK = 5.4;
    const trunkGeo = new THREE.CylinderGeometry(0.17, 0.27, TRUNK, 24);
    trunkGeo.translate(0, TRUNK / 2, 0);
    const crownGeo = new THREE.SphereGeometry(1.7, 30, 22);
    const trunks = new THREE.InstancedMesh(trunkGeo, mat(mix(CANDY.chocolate, CANDY.licorice, 0.3), { rough: 0.9 }), trees.length);
    const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), trees.length);
    const tops = [CANDY.mint, CANDY.bubblegum, CANDY.lime, CANDY.grape, CANDY.sky].map((h) => mix(h, CANDY.blackberry, 0.5));
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    trees.forEach(([x, z, k], i) => {
      m4.makeScale(k, k, k).setPosition(x, 0, z);
      trunks.setMatrixAt(i, m4);
      m4.makeScale(k, k * 0.95, k).setPosition(x, (TRUNK + 1.2) * k, z);
      crowns.setMatrixAt(i, m4);
      crowns.setColorAt(i, c.set(tops[i % tops.length]));
    });
    trunks.castShadow = crowns.castShadow = true;
    scene.add(trunks, crowns);
    // Candy flowers along the path edge (they slide by as we walk).
    const n = 420;
    const stemGeo = new THREE.CylinderGeometry(0.025, 0.03, 1, 5);
    stemGeo.translate(0, 0.5, 0);
    const headGeo = new THREE.SphereGeometry(0.08, 12, 9);
    const stems = new THREE.InstancedMesh(stemGeo, mat(mix(EARTH.leafDark, CANDY.blueberry, 0.2)), n);
    const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ roughness: 0.4 }), n);
    const cols = [CANDY.bubblegum, CANDY.lemon, CANDY.sky, CANDY.tangerine, CANDY.grape, CANDY.cream];
    for (let i = 0; i < n; i++) {
      // On either edge of the path, every so often.
      const q = PATH[Math.floor(Math.random() * PATH.length)], side = Math.random() < 0.5 ? -1 : 1, off = 2.0 + Math.random() * 0.7;
      const x = q.x + q.tz * side * off, z = q.z - q.tx * side * off, h = pathDist(x, z) < 1.9 ? 0 : 0.18 + Math.random() * 0.2;
      m4.makeScale(1, h, 1).setPosition(x, 0, z);
      stems.setMatrixAt(i, m4);
      m4.makeScale(1, 1, 1).setPosition(x, h + 0.05, z);
      heads.setMatrixAt(i, m4);
      heads.setColorAt(i, c.set(cols[i % cols.length]));
    }
    scene.add(stems, heads);
    // Pale stones along both edges of the path, so it's easy to follow in the dark.
    {
      const stoneGeo = new THREE.SphereGeometry(0.16, 16, 10);
      const marks = [];
      PATH.forEach((q, i) => {
        if (i % 2) return;
        for (const side of [-1, 1]) {
          const off = 1.72 + ((i * 7 + side * 3) % 5) * 0.03;
          const x = q.x + q.tz * side * off, z = q.z - q.tx * side * off;
          if (pathDist(x, z) > 1.6) marks.push([x, z, (i * 13 + (side > 0 ? 5 : 0)) % 7]);
        }
      });
      const stones = new THREE.InstancedMesh(stoneGeo, mat(mix(CANDY.cream, CANDY.sky, 0.25), { emissive: mix(CANDY.cream, CANDY.sky, 0.4), ei: 0.18, rough: 0.6 }), marks.length);
      marks.forEach(([x, z, r], i) => {
        const k = 0.85 + r * 0.05;
        m4.makeRotationY(r).scale(new THREE.Vector3(k * 1.2, k * 0.55, k)).setPosition(x, 0.05, z);
        stones.setMatrixAt(i, m4);
      });
      stones.receiveShadow = true;
      scene.add(stones);
    }
    // Candy corn, taller than the farmer, in the fields between the paths:
    // you only see down the lanes. One instanced mesh per field (so fields
    // out of view aren't drawn), swaying a little in the breeze.
    {
      const plant = cornPlant();
      const cornMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide, vertexColors: true });
      cornMat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = time;
        sh.uniforms.uWind = wind;
        sh.vertexShader = 'uniform float uTime, uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          `#include <begin_vertex>
           vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
           float sway = sin(uTime * 0.9 + wp0.x * 0.3 + wp0.z * 0.2) * 0.6 + sin(uTime * 2.1 + wp0.x) * 0.2;
           float gust = sin(uTime * 3.3 + wp0.x * 0.5 + wp0.z * 0.4) * 0.5 + 0.5;
           transformed.x += (sway * uWind + max(0.0, uWind - 1.0) * (0.8 + gust)) * position.y * position.y * 0.012;
           transformed.z += max(0.0, uWind - 1.0) * gust * position.y * position.y * 0.006;`);
      };
      const q4 = new THREE.Quaternion(), e3 = new THREE.Euler();
      for (const f of FIELDS) {
        if (!f.tall) continue;
        const at2 = [];
        for (let z = f.z0 + 0.5, row = 0; z < f.z1; z += 1.0, row++) {
          for (let x = f.x0 + 0.4 + (row % 2) * 0.35; x < f.x1; x += 0.75) {
            const xx = x + (Math.random() - 0.5) * 0.25, zz = z + (Math.random() - 0.5) * 0.2;
            if (cornHere(xx, zz)) at2.push([xx, zz]);
          }
        }
        const inst = new THREE.InstancedMesh(plant, cornMat, at2.length);
        at2.forEach(([x, z], i) => {
          const k = 0.92 + Math.random() * 0.22;
          q4.setFromEuler(e3.set((Math.random() - 0.5) * 0.08, Math.random() * TAU, (Math.random() - 0.5) * 0.08));
          m4.compose(new THREE.Vector3(x, 0, z), q4, new THREE.Vector3(k, k, k));
          inst.setMatrixAt(i, m4);
          inst.setColorAt(i, c.setScalar(0.8 + Math.random() * 0.2));
        });
        inst.computeBoundingSphere();
        inst.castShadow = !touch;
        inst.receiveShadow = true;
        scene.add(inst);
        cornMeshes.push(inst);
        // An invisible wall inside it: taps don't go through the corn. (Kept
        // back from every path, so it never stands on one.)
        let m = 3.5;
        const clear = () => PATH.every((p) => p.x < f.x0 + m - 1 || p.x > f.x1 - m + 1 || p.z < f.z0 + m - 1 || p.z > f.z1 - m + 1);
        while (!clear() && m < 9) m += 0.5;
        if (f.x1 - f.x0 > m * 2 + 1 && f.z1 - f.z0 > m * 2 + 1) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(f.x1 - f.x0 - m * 2, 2.8, f.z1 - f.z0 - m * 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
          wall.position.set((f.x0 + f.x1) / 2, 1.4, (f.z0 + f.z1) / 2);
          wall.visible = false; // (raycast still finds it)
          scene.add(wall);
          walls.push(wall);
        }
      }
    }
    // Fog banks: big soft clouds hanging in the air, thickest in each bank,
    // drifting slowly. We walk right through them.
    const tex = puffTexture();
    const add = (x, z) => {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: C(NIGHT.fogLit), transparent: true, opacity: 0, depthWrite: false }));
      const size = 5 + Math.random() * 6;
      m.scale.set(size, size * 0.6, 1);
      m.renderOrder = 6;
      scene.add(m);
      puffs.push({ m, x, z, y: 0.6 + Math.random() * 2.6, ph: Math.random() * TAU, k: fogAt(level, x, z) });
    };
    for (const [cx, cz, r] of FOG_BANKS) {
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r;
        add(cx + Math.cos(a) * d, cz + Math.sin(a) * d);
      }
    }
    for (let i = 0; i < 50; i++) add(BB.x0 + Math.random() * (BB.x1 - BB.x0), BB.z0 + Math.random() * (BB.z1 - BB.z0)); // a little everywhere
  }
  // Rain: streaks falling round wherever we are, slanted by the wind.
  let rainK = 0, gustK = 0, rain = null;
  if (BIG) {
    const N = touch ? 1400 : 2600, BOX = 18, TOP = 11;
    const pos = new Float32Array(N * 6), drops = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) drops.set([(Math.random() - 0.5) * BOX * 2, Math.random() * TOP, (Math.random() - 0.5) * BOX * 2], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: C(mix(CANDY.sky, CANDY.cream, 0.4)), transparent: true, opacity: 0, depthWrite: false }));
    lines.frustumCulled = false;
    lines.visible = false;
    scene.add(lines);
    rain = { N, BOX, TOP, pos, drops, geo, lines };
  }
  function stepRain(dt) {
    if (!rain) return;
    rain.lines.visible = rainK > 0.02;
    if (!rain.lines.visible) return;
    rain.lines.material.opacity = 0.42 * rainK;
    const { N, BOX, TOP, pos, drops } = rain;
    const fall = 13, blow = 1 + wind.value * 2;
    const cx = camera.position.x, cz = camera.position.z;
    for (let i = 0; i < N; i++) {
      let x = drops[i * 3], y = drops[i * 3 + 1], z = drops[i * 3 + 2];
      y -= fall * dt;
      x += blow * dt;
      if (y < 0) { y += TOP; x = (Math.random() - 0.5) * BOX * 2; z = (Math.random() - 0.5) * BOX * 2; }
      if (x > BOX) x -= BOX * 2;
      drops[i * 3] = x; drops[i * 3 + 1] = y; drops[i * 3 + 2] = z;
      const j = i * 6;
      pos[j] = cx + x; pos[j + 1] = y; pos[j + 2] = cz + z;
      pos[j + 3] = cx + x - blow * 0.04; pos[j + 4] = y + 0.45; pos[j + 5] = cz + z;
    }
    rain.geo.attributes.position.needsUpdate = true;
  }
  function stepFog(round, t, dt) {
    if (!BIG) return;
    // How foggy it is where we're standing (eased, so it rolls in and out).
    const weather = round.weather ?? 'clear';
    fogK += (fogAt(level, camX, camZ, weather) - fogK) * Math.min(1, dt * 1.5);
    const dawn = skyU.dawn.value;
    const k = fogK * (1 - dawn * 0.6);
    // Far things fade right into the mist (thicker still in a bank).
    scene.fog.near = mix0(12, 3, k);
    scene.fog.far = mix0(36, 16, k);
    scene.fog.color.copy(C(NIGHT.fog)).lerp(C(NIGHT.fogLit), k * 0.75).lerp(C(NIGHT.dawnMid), dawn * 0.5);
    skyU.haze.value = k * 0.9;
    starFade.value *= 1 - k * 0.85;
    halo.material.opacity *= 1 - k * 0.5;
    // Rain: clouds over the moon and stars, the moonlight dimmer, rain
    // streaking down, and the wind gusting.
    rainK += ((weather === 'rain' ? 1 : 0) - rainK) * Math.min(1, dt * 0.8);
    starFade.value *= 1 - rainK * 0.95;
    halo.material.opacity *= 1 - rainK * 0.85;
    moon.material.opacity = 1 - rainK * 0.85;
    moonLight.intensity = 0.85 * (1 - rainK * 0.4);
    gustK = Math.max(0, gustK - dt * 0.35);
    const calm = weather === 'fog' ? 0.4 : weather === 'rain' ? 1.8 : 1;
    wind.value += (calm + gustK * 1.3 * Math.sin(Math.min(1, gustK) * Math.PI) - wind.value) * Math.min(1, dt * 2);
    stepRain(dt);
    for (const p of puffs) {
      p.kw ??= {};
      p.k = p.kw[weather] ??= fogAt(level, p.x, p.z, weather);
      const x = p.x + Math.sin(t * 0.07 + p.ph) * 1.6 + (rainK > 0.01 ? Math.sin(t * 0.4 + p.ph) * 2.5 * rainK : 0);
      p.m.position.set(x, p.y + Math.sin(t * 0.3 + p.ph) * 0.15, p.z);
      const d = camera.position.distanceTo(p.m.position);
      // Fade out right in front of our face (no flat cardboard), and at dawn.
      p.m.material.opacity = 0.22 * p.k * clamp((d - 1.2) / 3.5, 0, 1) * (1 - dawn * 0.8);
    }
  }

  // ---- Night creatures (the big farm): raccoon, sheep and bunnies (from the
  // round), and just for looks, bats overhead and glowing eyes in the dark.
  const critters = new Map();
  const bats = [];
  const eyes = [];
  if (BIG) {
    for (let i = 0; i < 6; i++) {
      const g = buildBat();
      g.scale.setScalar(1.3);
      scene.add(g);
      bats.push({ g, ph: Math.random() * TAU, r: 2 + Math.random() * 3, h: 6 + Math.random() * 4, sp: 0.5 + Math.random() * 0.4, ax: 0, az: 0, swoop: null });
    }
    const eyeGeo = new THREE.SphereGeometry(0.07, 14, 10);
    const eyeCols = [mix(CANDY.lemon, CANDY.lime, 0.3), mix(CANDY.mint, CANDY.lime, 0.4), mix(CANDY.lemon, CANDY.tangerine, 0.2)];
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const m = new THREE.MeshBasicMaterial({ color: C(eyeCols[i % eyeCols.length]).multiplyScalar(1.4), fog: false, transparent: true, opacity: 0 });
      for (const sx of [-1, 1]) g.add(new THREE.Mesh(eyeGeo, m));
      g.children[0].position.x = -0.13; g.children[1].position.x = 0.13;
      g.visible = false;
      scene.add(g);
      eyes.push({ g, m, life: 0, age: 0, wait: 1 + Math.random() * 5 });
    }
  }
  let batSwoopIn = 6;
  function stepCreatures(round, t, dt) {
    if (!BIG) return;
    const fx = Math.sin(camYaw ?? 0), fz = Math.cos(camYaw ?? 0), rx = fz, rz = -fx;
    const cp = camera.position;
    // Critters from the round.
    const seen = new Set();
    for (const c of crittersAbout(round)) {
      seen.add(c.id);
      let v = critters.get(c.id);
      if (!v) {
        const g = CRITTER_BUILD[c.kind]();
        const hit = new THREE.Mesh(new THREE.SphereGeometry(c.kind === 'bunny' ? 0.7 : 0.95, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
        hit.position.y = 0.5;
        hit.userData.critter = c.id;
        g.add(hit);
        scene.add(g);
        v = { g, hit, lastX: c.x, lastZ: c.z, heading: 0, walk: Math.random() * 10 };
        critters.set(c.id, v);
      }
      const dx = c.x - v.lastX, dz = c.z - v.lastZ, moved = Math.hypot(dx, dz);
      if (moved > 1e-4) {
        const want = Math.atan2(-dz, dx);
        let d = want - v.heading;
        while (d > Math.PI) d -= TAU;
        while (d < -Math.PI) d += TAU;
        v.heading += d * Math.min(1, dt * 6);
      }
      v.walk += moved * (c.kind === 'bunny' ? 2.2 : 6);
      const hop = c.kind === 'bunny' ? Math.abs(Math.sin(v.walk)) * 0.35 : moved > 1e-4 ? Math.abs(Math.sin(v.walk)) * 0.04 : 0;
      v.g.position.set(c.x, hop, c.z);
      v.g.rotation.y = v.heading;
      v.lastX = c.x; v.lastZ = c.z;
    }
    for (const [id, v] of critters) if (!seen.has(id)) { scene.remove(v.g); critters.delete(id); }
    // A hedgehog rustling in a spot makes it wobble, just like a burglar.
    const hh = round.critters?.hedgehog;
    if (hh?.tell) spots[hh.spot].shake = 1;
    // Bats: circling high up ahead of us, and now and then one swoops across.
    batSwoopIn -= dt;
    bats.forEach((b, k) => {
      b.ax += (cp.x + fx * 14 + rx * (k - 2.5) * 3 - b.ax) * Math.min(1, dt * 0.5);
      b.az += (cp.z + fz * 14 + rz * (k - 2.5) * 3 - b.az) * Math.min(1, dt * 0.5);
      let x, y, z;
      if (b.swoop) {
        b.swoop.age += dt;
        const u = b.swoop.age / 1.8;
        const sx = b.swoop.from, ex = b.swoop.to;
        x = sx[0] + (ex[0] - sx[0]) * u; z = sx[1] + (ex[1] - sx[1]) * u;
        y = 3.2 - Math.sin(u * Math.PI) * 1.2;
        if (u >= 1) b.swoop = null;
      } else {
        const a = t * b.sp + b.ph;
        x = b.ax + Math.cos(a) * b.r; z = b.az + Math.sin(a) * b.r; y = b.h + Math.sin(a * 2) * 0.6;
      }
      const dxb = x - b.g.position.x, dzb = z - b.g.position.z;
      if (Math.hypot(dxb, dzb) > 1e-4) b.g.rotation.y = Math.atan2(-dzb, dxb);
      b.g.position.set(x, y, z);
      const flap = Math.sin(t * 18 + b.ph) * 0.9;
      b.g.userData.wings[0].rotation.x = flap;
      b.g.userData.wings[1].rotation.x = -flap;
      b.g.visible = skyU.dawn.value < 0.6;
    });
    if (batSwoopIn <= 0) {
      batSwoopIn = 7 + Math.random() * 8;
      const b = bats[Math.floor(Math.random() * bats.length)];
      const ahead = 6 + Math.random() * 3, side = Math.random() < 0.5 ? -1 : 1;
      b.swoop = { age: 0, from: [cp.x + fx * ahead - rx * side * 9, cp.z + fz * ahead - rz * side * 9], to: [cp.x + fx * ahead + rx * side * 9, cp.z + fz * ahead + rz * side * 9] };
    }
    // Glowing eyes peeping from the dark, blinking, then gone.
    for (const e of eyes) {
      if (e.life <= 0) {
        e.wait -= dt;
        e.g.visible = false;
        if (e.wait <= 0) {
          const ang = (Math.random() - 0.5) * 1.6, far = 8 + Math.random() * 10;
          const dx = Math.sin((camYaw ?? 0) + ang), dz = Math.cos((camYaw ?? 0) + ang);
          const x = cp.x + dx * far, z = cp.z + dz * far;
          // Not on the path or the open field, and not right in a spot.
          if (pathDist(x, z) < 2.5 || nearSpot(x, z, 1.5)) { e.wait = 0.3; continue; }
          e.g.position.set(x, 0.45 + Math.random() * 0.6, z);
          e.g.rotation.y = Math.atan2(cp.x - x, cp.z - z);
          e.life = 3 + Math.random() * 3; e.age = 0;
        }
        continue;
      }
      e.age += dt;
      e.g.visible = true;
      const fade = Math.min(1, e.age / 0.4, (e.life - e.age) / 0.4);
      e.m.opacity = Math.max(0, fade) * (1 - skyU.dawn.value);
      // Blink now and then.
      const blink = (e.age % 1.7) < 0.12 ? 0.1 : 1;
      e.g.scale.set(1, blink, 1);
      if (e.age >= e.life) { e.life = 0; e.wait = 2 + Math.random() * 5; }
    }
  }

  // ---- The guide: a bouncing lemon arrow and a pulsing ring on the spot to tap ----------
  const guide = new THREE.Group();
  const arrowMat = mat(CANDY.lemon, { emissive: CANDY.lemon, ei: 0.55, rough: 0.4 });
  const arrowEdge = mat(mix(CANDY.lemon, CANDY.tangerine, 0.55), { emissive: CANDY.tangerine, ei: 0.25 });
  const arrow = new THREE.Group();
  arrow.add(mesh(new THREE.ConeGeometry(0.55, 0.9, 24), arrowMat, { y: 0, rx: Math.PI, cast: false }));
  arrow.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.75, 40), arrowMat, { y: 0.8, cast: false }));
  arrow.add(mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 24), arrowEdge, { y: 0.45, rx: Math.PI / 2, cast: false }));
  guide.add(arrow);
  const arrowGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(CANDY.lemon), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  arrowGlow.scale.setScalar(2.6);
  arrow.add(arrowGlow);
  const ringMat = new THREE.MeshBasicMaterial({ color: C(CANDY.lemon), transparent: true, opacity: 0.6, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.35, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  guide.add(ring);
  guide.visible = false;
  scene.add(guide);
  let guideLevel = 0;
  function stepGuideArrow(round, t, dt) {
    const want = round.guide ?? null;
    guideLevel = clamp(guideLevel + (want !== null ? dt * 3 : -dt * 4), 0, 1);
    if (want !== null) {
      const sp = SPOTS[want];
      const top = spots[want].built.top;
      guide.position.set(sp.x, 0, sp.z + (sp.kind === 'barn' ? 1.6 : 0.4));
      arrow.position.y = Math.min(top, 4.6) + 1.3 + Math.abs(Math.sin(t * 3.2)) * 0.55;
    }
    guide.visible = guideLevel > 0.01;
    arrow.scale.setScalar(guideLevel);
    arrow.rotation.y = t * 1.6;
    const pulse = (t * 0.9) % 1;
    ring.position.y = 0.08;
    ring.scale.setScalar(0.8 + pulse * 0.9);
    ringMat.opacity = 0.6 * (1 - pulse) * guideLevel;
  }
  const candyGeo = new THREE.SphereGeometry(0.09, 10, 8);
  function burstCandy(x, y, z) {
    for (let i = 0; i < 26; i++) {
      const col = SPRINKLES[i % SPRINKLES.length];
      const m = mesh(candyGeo, mat(col, { emissive: col, ei: 0.5, rough: 0.3 }), { x, y, z, cast: false });
      scene.add(m);
      const a = Math.random() * TAU, sp = 1.5 + Math.random() * 2.5;
      particles.push({ m, vx: Math.cos(a) * sp, vy: 4 + Math.random() * 3, vz: Math.sin(a) * sp * 0.6 + 1.2, life: 1.6 + Math.random() * 0.5, age: 0 });
    }
  }
  const puffMat = new THREE.SpriteMaterial({ map: glowTex, color: C(mix(CANDY.cream, CANDY.grape, 0.3)), transparent: true, opacity: 0.5, depthWrite: false });
  function puff(x, z) {
    const s = new THREE.Sprite(puffMat.clone());
    s.position.set(x, 0.2, z);
    s.scale.set(0.4, 0.4, 1);
    scene.add(s);
    particles.push({ m: s, puff: true, life: 0.6, age: 0, vx: 0, vy: 0.6, vz: 0 });
  }
  // Floating words ("hee hee", "crunch!", "meow!").
  const words = [];
  function say(text, x, y, z, opts) {
    const s = textSprite(text, opts);
    s.position.set(x, y, z);
    scene.add(s);
    words.push({ s, age: 0, life: 1.4, y });
  }

  // -- Burglars: models made as they arrive.
  const burglars = new Map();
  const dropped = []; // sacks on the ground, about to burst

  // -- Size and camera.
  let W = 1, H = 1;
  // The glow pass draws into an off-screen image, which skips the canvas's own
  // edge smoothing: give that image 4x multisampling so edges stay smooth.
  const composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.5, 0.88);
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());

  function resize(w, h, dpr) {
    W = w; H = h;
    const pr = Math.min(2, dpr || 1);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // Back far enough that the yard fits across, however narrow the screen.
  // On a tall (portrait) screen: a wider lens and a steeper, more top-down
  // view, so the yard fills the height instead of floating in fog.
  function cameraFor(introP, now) {
    const tall = camera.aspect < 1;
    const fov = tall ? 52 : 38;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const vfov = (fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const dist = Math.max(17, (tall ? 9.6 : 12.5) / Math.tan(hfov / 2));
    const k = ease(introP);
    const sway = Math.sin(now * 0.00012) * 0.5;
    const up = tall ? 0.85 : 0.52, back = tall ? 0.5 : 0.92;
    camera.position.set(sway + (1 - k) * -6, mix0(30, dist * up, k), mix0(40, dist * back + 1, k));
    // (tall: aim past the yard, so it sits in the lower half with the sky above)
    camera.lookAt(0, mix0(2, 0.4, k), tall ? -8 : -1.4);
  }

  // The big farm: we stroll along the path in front, looking into the farm
  // and a little ahead, with a gentle bob as we walk.
  // The big farm: we walk round the path at eye height, looking where we're
  // going, turning the corners, with a gentle step bob. When the guide shows
  // a spot, we stop there and turn to look at it.
  let camX = 0, camZ = 0, camYaw = null, stepPhase = 0;
  // Looking round (dragging): how far to the side we look, on top of the
  // way we're going (radians; + is left), and whether a finger holds it.
  let lookYaw = 0, lookHeld = false, lookFree = 0;
  const LOOK_MAX = 1.9;
  function walkCamera(round, introP, now, dt) {
    const tall = camera.aspect < 1;
    const fov = tall ? 76 : 62;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const w = walkerPos(round);
    const speed = Math.abs(round.walk?.v ?? 0);
    const walking = Math.min(1, speed / WALK_SPEED);
    // Which way to look: a little way on along the route (so we turn into a
    // bend or the way we picked before we get there), or at the spot the
    // guide shows.
    const ahead = routeAhead(round, 7);
    let lx = ahead.x - w.x, lz = ahead.z - w.z;
    const al = Math.hypot(lx, lz);
    if (al < 1.5) { lx = w.tx; lz = w.tz; } else { lx /= al; lz /= al; }
    if (round.guide !== null && round.guide !== undefined && speed < 0.5) {
      const sp = SPOTS[round.guide];
      const dx = sp.x - w.x, dz = sp.z - w.z, dl = Math.hypot(dx, dz) || 1;
      if (dl < 12) { lx = dx / dl; lz = dz / dl; } // (only once we're by it)
    }
    const want = Math.atan2(lx, lz);
    if (camYaw === null) camYaw = want;
    let d = want - camYaw;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    camYaw += d * Math.min(1, dt * 2.2);
    // Looking round: let go, and a moment later the view drifts back ahead.
    if (!lookHeld) {
      lookFree += dt;
      if (lookFree > 1.2) lookYaw *= 1 - Math.min(1, dt * 1.6);
    }
    const fx = Math.sin(camYaw + lookYaw), fz = Math.cos(camYaw + lookYaw);
    // Steps: a bob up and down, and a little sway side to side.
    stepPhase += speed * dt * 2.4;
    const bob = Math.abs(Math.sin(stepPhase)) * 0.07 * walking;
    const sway = Math.sin(stepPhase) * 0.035 * walking;
    const eye = tall ? 2.5 : 2.15;
    const ex = w.x + fz * sway, ez = w.z - fx * sway;
    // The swoop in: from high up behind us, down to eye height.
    const k = ease(introP);
    camera.position.set(mix0(ex - fx * 10, ex, k), mix0(16, eye + bob, k), mix0(ez - fz * 10, ez, k));
    camera.lookAt(ex + fx * 10, mix0(0, eye - 0.9, k), ez + fz * 10);
    camX = w.x; camZ = w.z;
  }

  // ---- Per frame ----------------------------------------------------------------------

  function update(round, dt, now) {
    time.value = now / 1000;
    const t = time.value;
    const introP = round.phase === 'intro' ? clamp(round.introT / INTRO_SECS, 0, 1) : 1;
    if (BIG) walkCamera(round, introP, now, dt); else cameraFor(introP, now);
    // Moonlight shadows only cover so much: keep them round where we are.
    moonLight.position.set(-14 + camX, 22, -16 + camZ);
    moonLight.target.position.set(camX, 0, camZ);

    // Dawn: the last stretch of the night warms the sky and fades the stars.
    const night = round.t / round.secs;
    const dawn = round.phase === 'end' || round.phase === 'dawn' ? Math.min(1, (skyU.dawn.value || 0) + dt * 0.35) : clamp((night - 0.8) / 0.2, 0, 1) * 0.55;
    skyU.dawn.value = dawn;
    starFade.value = 0.6 * (1 - dawn);
    halo.material.opacity = 0.55 * (1 - dawn * 0.7);
    hemi.intensity = (BIG ? 0.38 : 0.5) + dawn * 1.4;
    renderer.toneMappingExposure = 1.0 + dawn * 0.3;
    scene.fog.color.copy(C(NIGHT.fog)).lerp(C(NIGHT.dawnMid), dawn * 0.5);

    // Lamps: brighten when on (with a little flicker as they click on), dim after.
    const want = [];
    for (const sp of spots) {
      const lamp = round.lamps[sp.p.i];
      const on = lamp.on > 0;
      const target = on ? 1 : 0;
      sp.level += (target - sp.level) * Math.min(1, dt * (on ? 14 : 5));
      const flick = on && lamp.on > LIGHT_SECS - 0.25 ? 0.6 + 0.4 * Math.sin(t * 90) : 1;
      const lv = sp.level * flick;
      sp.bulbMat.emissiveIntensity = 0.25 + lv * 7 + sp.hover * 0.6 + (lamp.cool > 0 ? 0 : Math.sin(t * 3 + sp.p.i) * 0.08);
      // (on the big farm a far lamp's glow fades in the fog too; a lit one still shows a little)
      const seen = BIG ? clamp((scene.fog.far - camera.position.distanceTo(sp.from)) / Math.max(1, scene.fog.far - scene.fog.near), 0, 1) : 1;
      sp.bulbGlow.material.opacity = (0.22 + lv * 0.85 + sp.hover * 0.25) * Math.max(seen, lv * 0.45);
      sp.bulbGlow.scale.setScalar((1.1 + lv * 2.6) * (1 + fogK * 1.3)); // lamps bloom out in the fog
      sp.beamMat.uniforms.level.value = lv * (1 + fogK * 0.8) * (BIG ? Math.max(0.35, seen) : 1);
      sp.pool.material.opacity = lv * 0.28;
      sp.moths.forEach((m, k) => {
        m.material.opacity = lv * 0.9;
        const a = t * (3 + k) + k * 2;
        m.position.set(Math.cos(a) * 0.35, 0.1 + Math.sin(a * 1.3) * 0.2, Math.sin(a) * 0.35);
      });
      if (sp.level > 0.02) want.push(sp);
      sp.hover += ((sp.hoverOn ? 1 : 0) - sp.hover) * Math.min(1, dt * 10);
      // Wobble (a burglar fidgeting inside).
      sp.shake = Math.max(0, sp.shake - dt * 1.6);
      sp.g.rotation.z = Math.sin(t * 38) * 0.035 * sp.shake;
      sp.g.rotation.x = Math.cos(t * 31) * 0.02 * sp.shake;
      // A cat, owl or frog the lamp found.
      if (lamp.found && !sp.surprise) {
        sp.surprise = SURPRISE_BUILD[lamp.found]();
        sp.surprise.position.set(sp.p.out[0] - 0.3, 0, sp.p.out[1] - 0.2);
        sp.surprise.rotation.y = -0.5;
        scene.add(sp.surprise);
        sp.surpriseAt = t;
      } else if (!lamp.found && sp.surprise) {
        scene.remove(sp.surprise);
        sp.surprise = null;
      }
      if (sp.surprise) {
        const k = clamp((t - sp.surpriseAt) / 0.35, 0, 1);
        sp.surprise.scale.setScalar(0.01 + ease(k) * 1.4);
        sp.surprise.position.y = Math.abs(Math.sin((t - sp.surpriseAt) * 6)) * 0.15 * (1 - k * 0.5);
      }
    }
    // Hand out the three real spotlights to the brightest lamps.
    want.sort((a, b) => b.level - a.level);
    lights.forEach((l, k) => {
      const sp = want[k];
      if (!sp) { l.L.intensity = 0; l.spot = null; return; }
      l.spot = sp;
      l.L.position.copy(sp.from);
      l.L.target.position.copy(sp.target);
      l.L.intensity = sp.level * 60;
    });
    torch.level = Math.max(0, torch.level - dt * 2.2);
    torch.L.intensity = torch.level * 45;

    // Burglars.
    const seen = new Set();
    for (const b of round.burglars) {
      if (b.state === 'gone') continue;
      seen.add(b.id);
      let v = burglars.get(b.id);
      if (!v) {
        v = buildBurglar();
        v.id = b.id;
        v.root.userData.burglar = b.id;
        v.hit.userData.burglar = b.id;
        v.lastX = b.x; v.lastZ = b.z;
        v.caughtT = 0;
        scene.add(v.root);
        burglars.set(b.id, v);
      }
      poseBurglar(v, b, dt, t);
    }
    for (const [id, v] of burglars) {
      if (!seen.has(id)) { scene.remove(v.root); burglars.delete(id); }
    }

    // Trail.
    const tr = round.trail.slice(-MAX_TRAIL);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    tr.forEach((p, i) => {
      const age = (round.t - p.t) / 11;
      const s = Math.max(0.05, 1 - age * age);
      q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, (p.x * 7 + p.z * 13) % TAU));
      m4.compose(new THREE.Vector3(p.x + Math.sin(i * 3.1) * 0.15, 0.05, p.z + Math.cos(i * 2.3) * 0.15), q, new THREE.Vector3(s, s, s));
      trail.setMatrixAt(i, m4);
      trail.setColorAt(i, sprinkleCols[p.c % sprinkleCols.length]);
    });
    trail.count = tr.length;
    trail.instanceMatrix.needsUpdate = true;
    if (trail.instanceColor) trail.instanceColor.needsUpdate = true;

    // Dropped sacks: sit a moment, then burst into candy.
    for (let i = dropped.length - 1; i >= 0; i--) {
      const d = dropped[i];
      d.age += dt;
      if (d.age < 0.45) {
        d.g.position.y = Math.max(0.42, d.g.position.y - dt * 6);
        d.g.rotation.z += dt * 2;
      } else {
        if (!d.burst) { d.burst = true; burstCandy(d.g.position.x, 0.6, d.g.position.z); }
        const k = clamp((d.age - 0.45) / 0.25, 0, 1);
        d.g.scale.setScalar(Math.max(0.01, 1 + k * 0.4 - k * k * 1.4));
        if (k >= 1) { scene.remove(d.g); dropped.splice(i, 1); }
      }
    }

    stepGuideArrow(round, t, dt);
    stepFog(round, t, dt);
    stepCreatures(round, t, dt);

    // Particles and words.
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.puff) {
        p.m.position.y += p.vy * dt;
        p.m.scale.setScalar(0.4 + p.age * 1.2);
        p.m.material.opacity = 0.45 * (1 - p.age / p.life);
      } else {
        p.vy -= 9 * dt;
        p.m.position.x += p.vx * dt;
        p.m.position.y = Math.max(0.09, p.m.position.y + p.vy * dt);
        p.m.position.z += p.vz * dt;
        if (p.m.position.y <= 0.09) { p.vy = Math.abs(p.vy) * 0.4; p.vx *= 0.7; p.vz *= 0.7; }
        p.m.scale.setScalar(Math.max(0.01, 1 - Math.max(0, p.age - p.life + 0.4) / 0.4));
      }
      if (p.age >= p.life) { scene.remove(p.m); particles.splice(i, 1); }
    }
    for (let i = words.length - 1; i >= 0; i--) {
      const w = words[i];
      w.age += dt;
      w.s.position.y = w.y + ease(Math.min(1, w.age / w.life)) * 0.7;
      w.s.material.opacity = Math.min(1, (w.life - w.age) / 0.3);
      if (w.age >= w.life) { scene.remove(w.s); words.splice(i, 1); }
    }

    // Fireflies and mist.
    for (const f of fireflies) {
      const a = t * f.sp + f.ph;
      f.s.position.set(f.x + Math.sin(a) * 1.4, f.y + Math.sin(a * 1.7) * 0.4, f.z + Math.cos(a * 0.8) * 1.1);
      f.s.material.opacity = (0.35 + 0.65 * Math.max(0, Math.sin(a * 3.3))) * (1 - dawn);
    }
    // The fog glows round lamps that are on.
    spots.forEach((sp, i) => {
      fogLamps[i].set(sp.p.out[0] * 0.6 + sp.from.x * 0.4, 0, sp.p.out[1] * 0.6 + sp.from.z * 0.4);
      fogLevels[i] = sp.level;
    });
    void mists;
  }

  function poseBurglar(v, b, dt, t) {
    const sp = b.spot !== null && b.spot !== undefined ? SPOTS[b.spot] : null;
    let x = b.x, z = b.z, y = 0;
    let crouch = 0, walkSpeed = 0, armsUp = 0, holdHat = 0, lean = 0, faceCam = false;
    v.bang.visible = false;
    v.eep.visible = false;
    const moving = b.state === 'enter' || b.state === 'sneak' || b.state === 'flee' || b.state === 'escape';
    if (moving) {
      walkSpeed = b.state === 'flee' ? 2.4 : b.state === 'escape' ? 2 : b.type === 'speedy' ? 1.7 : 1;
      lean = b.state === 'flee' || b.state === 'escape' ? 0.14 : 0.1;
      holdHat = b.state === 'flee' ? 1 : 0;
      if (Math.random() < dt * (b.state === 'flee' ? 10 : 2)) puff(b.x, b.z);
    }
    let sy = 1;
    if (b.state === 'hide' && sp) {
      // Crouch down low enough to be hidden behind the spot...
      const tall = 1.95 * BURGLAR_SIZE;
      const hidden = sp.peek > 0 ? clamp((sp.peek - 0.2) / tall, 0.42, 0.74) : 0.74;
      sy = hidden;
      crouch = 1;
      faceCam = true;
      const tell = b.tell?.kind;
      if (tell === 'peek') {
        // ...and pop up so the hat (and the top of his head) shows over it.
        const k = Math.sin(clamp(1 - b.tell.left / 1.4, 0, 1) * Math.PI);
        if (sp.peek > 0) {
          const want = sp.peek + 0.5;
          const up = clamp(want / tall, hidden, 1);
          sy = hidden + (up - hidden) * k;
          y = Math.max(0, (want - tall) / BURGLAR_SIZE) * k;
        } else {
          // (leans out round the side: the spot's own sideways)
          const r = sp.ry ?? 0;
          x += 2.45 * ease(k) * Math.cos(r); z -= 2.45 * ease(k) * Math.sin(r); sy = 0.85;
        }
      }
      if (tell === 'wobble' || tell === 'crunch') spots[sp.i].shake = 1;
    }
    if (b.state === 'caught') {
      // Leap out into the light, arms up: "!"
      const p = clamp(1 - b.timer / CAUGHT_SECS, 0, 1) * CAUGHT_SECS;
      const k = clamp(p / 0.45, 0, 1);
      let fx = b.fromX ?? b.x, fz = b.fromZ ?? b.z;
      const via = b.caughtAt !== null && b.caughtAt !== undefined ? SPOTS[b.caughtAt].via : null;
      if (via) {
        if (k < 0.5) { const kk = k * 2; x = fx + (via[0] - fx) * kk; z = fz + (via[1] - fz) * kk; }
        else { const kk = (k - 0.5) * 2; x = via[0] + (b.x - via[0]) * kk; z = via[1] + (b.z - via[1]) * kk; }
      } else {
        x = fx + (b.x - fx) * ease(k);
        z = fz + (b.z - fz) * ease(k);
      }
      const hop = b.caughtAt !== null && b.caughtAt !== undefined && !via ? SPOTS[b.caughtAt].peek + 0.5 : 0.8;
      y = Math.sin(k * Math.PI) * hop + (k >= 1 ? Math.abs(Math.sin(p * 9)) * 0.08 * Math.max(0, 1 - (p - 0.45)) : 0);
      armsUp = 1;
      faceCam = true;
      v.bang.visible = true;
      v.bang.position.y = 2.7 + Math.sin(t * 14) * 0.06;
      v.eep.visible = p > 0.2;
      if (v.sack.parent === v.body && p > 0.3) {
        // Drop the sack: it falls and bursts into candy.
        const wp = new THREE.Vector3();
        v.sack.getWorldPosition(wp);
        v.body.remove(v.sack);
        v.sack.position.copy(wp);
        scene.add(v.sack);
        dropped.push({ g: v.sack, age: 0 });
      }
    }
    if ((b.state === 'flee') && v.sack.parent === v.body) v.body.remove(v.sack);
    v.root.position.set(x, 0, z);
    v.body.position.y = y + (moving ? Math.abs(Math.sin(v.walk)) * 0.08 : Math.sin(t * 2.2 + b.id) * 0.015);
    // Turn to face where he's going (or the camera while hiding / caught).
    const dx = x - v.lastX, dz = z - v.lastZ;
    let want = v.heading;
    if (faceCam) want = Math.atan2(camera.position.x - x, camera.position.z - z) * 0.6;
    else if (Math.hypot(dx, dz) > 1e-4) want = Math.atan2(dx, dz);
    let d = want - v.heading;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    v.heading += d * Math.min(1, dt * 8);
    v.root.rotation.y = v.heading;
    v.lastX = x; v.lastZ = z;
    // Tiptoe: legs and arms swing; crouching squashes him down.
    v.walk += dt * 9 * walkSpeed;
    const sw = walkSpeed ? Math.sin(v.walk) : 0;
    v.legL.rotation.x = sw * 0.7;
    v.legR.rotation.x = -sw * 0.7;
    v.body.rotation.x = lean;
    v.body.scale.set(1 + crouch * 0.08, sy, 1 + crouch * 0.08);
    v.armL.rotation.x = armsUp ? Math.PI * 0.9 + Math.sin(t * 20) * 0.1 : -sw * 0.8 - 0.3;
    v.armR.rotation.x = armsUp ? Math.PI * 0.9 - Math.sin(t * 20) * 0.1 : holdHat ? Math.PI * 0.95 : sw * 0.8 - 0.6;
    v.armL.rotation.z = armsUp ? 0.35 : 0;
    v.armR.rotation.z = armsUp ? -0.35 : holdHat ? -0.25 : 0;
    v.head.rotation.z = b.state === 'hide' ? Math.sin(t * 1.3 + b.id) * 0.12 : 0;
  }

  // ---- Events (sounds are in main.js) -----------------------------------------------

  function onEvent(e, round) {
    const at = (i) => spots[i];
    switch (e.type) {
      case 'gust': gustK = 1; break;
      case 'tell': {
        const sp = SPOTS[e.spot];
        const top = at(e.spot).built.top;
        if (e.kind === 'giggle') say('hee hee', sp.x + 0.6, Math.min(top, 3) + 0.5, sp.z + 0.4, { color: CANDY.grape, bg: CANDY.cream });
        if (e.kind === 'crunch') {
          say('crunch!', sp.x - 0.4, Math.min(top, 3) + 0.4, sp.z + 0.4, { color: CANDY.chocolate, bg: CANDY.vanilla });
          burstCrumbs(sp.x, Math.min(top, 2), sp.z);
        }
        break;
      }
      case 'surprise': {
        const sp = SPOTS[e.i];
        say(SURPRISE_SAY[e.who], sp.out[0] + 0.4, 1.5, sp.out[1], { color: CANDY.blueberry, bg: CANDY.cream });
        break;
      }
      case 'catch':
        if (e.spot !== null) at(e.spot).shake = 1;
        break;
      case 'critter':
        say(e.say, e.x, e.kind === 'sheep' ? 1.8 : 1.4, e.z, { color: CANDY.grape, bg: CANDY.cream });
        break;
      case 'torch':
        // The farmer's torch: a quick flash on him.
        torch.L.position.set(e.x, 2.2, e.z + 1.2);
        torch.level = 1;
        break;
      case 'fizz':
        at(e.i).shake = 0.4;
        break;
      default:
        break;
    }
    void round;
  }

  function burstCrumbs(x, y, z) {
    for (let i = 0; i < 6; i++) {
      const m = mesh(candyGeo, mat(CANDY.cookie), { x, y, z, sx: 0.6, sy: 0.6, sz: 0.6, cast: false });
      scene.add(m);
      const a = Math.random() * TAU;
      particles.push({ m, vx: Math.cos(a) * 1.2, vy: 2 + Math.random() * 1.5, vz: Math.sin(a) * 1.2 + 0.6, life: 0.9, age: 0 });
    }
  }

  // ---- Taps ---------------------------------------------------------------------------

  const ray = new THREE.Raycaster();
  const tmpV = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  /** What's under a tap at (px, py) in CSS pixels: a burglar in the open, or a spot. */
  /** On the big farm, taps only reach what you can see through the fog. */
  const tapReach = () => (BIG ? scene.fog.far * 0.7 : Infinity);
  // A burglar can be tapped as far off as he can still be made out in the
  // fog (further than a spot: he's what you're looking for).
  const burglarReach = () => (BIG ? scene.fog.near + (scene.fog.far - scene.fog.near) * 0.85 : Infinity);
  const sightRay = new THREE.Raycaster();
  /** Can we see any of him (his legs, middle or head) past the corn? If so,
   *  a tap on him counts, wherever he's standing. */
  function seen(b) {
    if (!cornMeshes.length) return true;
    for (const y of [0.5, 1.2, 1.9]) {
      tmpV.set(b.x, y, b.z).sub(camera.position);
      const far = tmpV.length();
      sightRay.set(camera.position, tmpV.normalize());
      sightRay.far = Math.max(0, far - 0.5);
      if (!sightRay.intersectObjects(cornMeshes, false).length) return true;
    }
    return false;
  }
  // Who can be tapped: anyone out and about, and anyone peeking out of a
  // hiding spot (a tap on him counts as a tap on his spot).
  const tappable = (b) => inTheOpen(b) || (b.state === 'hide' && b.tell?.kind === 'peek');
  function hitTest(round, px, py) {
    ndc.set((px / W) * 2 - 1, -(py / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const reach = burglarReach();
    const near = (b) => Math.hypot(b.x - camera.position.x, b.z - camera.position.z) <= reach;
    // A burglar we can see: a tap on him counts, even standing in the corn.
    const them = round.burglars.filter((b) => tappable(b) && near(b));
    ray.far = reach;
    const hits = ray.intersectObjects(them.map((b) => burglars.get(b.id)?.hit).filter(Boolean), false);
    for (const h of hits) {
      const b = them.find((x) => x.id === h.object.userData.burglar);
      if (b && seen(b)) return { kind: 'burglar', id: b.id };
    }
    ray.far = tapReach();
    // Nothing else behind the corn can be tapped.
    const wall = walls.length ? ray.intersectObjects(walls, false)[0] : null;
    if (wall) ray.far = Math.min(ray.far, wall.distance);
    const hc = ray.intersectObjects([...critters.values()].map((v) => v.hit), false)[0];
    if (hc) return { kind: 'critter', id: hc.object.userData.critter };
    // A near miss on a burglar still counts: little hands are wobbly.
    const miss = Math.max(70, Math.min(W, H) * 0.08);
    let best = null, bestD = miss;
    for (const b of them) {
      if (!burglars.get(b.id)) continue;
      tmpV.set(b.x, 1.1, b.z).project(camera);
      if (tmpV.z > 1) continue; // behind us
      const d = Math.hypot((tmpV.x + 1) / 2 * W - px, (1 - tmpV.y) / 2 * H - py);
      if (d < bestD && seen(b)) { bestD = d; best = b; }
    }
    if (best) return { kind: 'burglar', id: best.id };
    const hs = ray.intersectObjects(spots.map((s) => s.hitBox), false)[0];
    if (hs) return { kind: 'spot', i: hs.object.userData.spot };
    return null;
  }

  function setHover(hit) {
    for (const sp of spots) sp.hoverOn = hit?.kind === 'spot' && hit.i === sp.p.i;
  }

  function render() {
    composer.render();
  }

  /** Looking round on the big farm: a finger (or mouse) drags the view
   *  side to side by dx pixels, the scene following the finger. */
  function lookBy(dx) {
    if (!BIG) return;
    const hfov = 2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    const wpx = renderer.domElement.clientWidth || 1;
    lookYaw = clamp(lookYaw + (dx * hfov) / wpx, -LOOK_MAX, LOOK_MAX);
  }
  function lookHold(on) {
    lookHeld = on;
    lookFree = 0;
  }

  return { resize, update, render, hitTest, onEvent, setHover, lookBy, lookHold, renderer };
}
