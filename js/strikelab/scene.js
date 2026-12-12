// The Big Table: the barn at sunset, drawn on a canvas.
//
// The farmer sits on the left, the striking crew on the right with picket
// signs (the spokes-helper has a megaphone). The patience candle burns down
// in the middle of the table. Faces show how each helper feels: that's how
// you read them. Speech bubbles, vote thumbs, laughs, confetti, fancy hats
// and walk-offs are all drawn here.
//
// The stage is laid out in a 1280 × 620 box, scaled to fit the space above
// the dialog panel.
import { CANDY, EARTH, CHARACTER as C } from '../art/palette.js';
import { ball, oval, shadow, outline, litFill, shade, rrect, gloss, sparkle, ease, hash, mix } from '../art/kit.js';
import { drawFarmer } from '../art/characters.js';
import { PATIENCE } from './haggle.js';

export const STAGE_W = 1280;
export const STAGE_H = 620;
const TABLE_Y = 478;          // top edge of the table
const FARMER_Y = TABLE_Y + 62;  // the farmer's feet (hidden by the table)
const CREW_Y = TABLE_Y + 16;    // a crew member's waist
const FARMER_X = 240;
const CANDLE_X = 470;
const CREW_LEFT = 640;
const CREW_RIGHT = 1150;
const CREW_SCALE = 3.4;

/** Where helper i of n stands, and how big they are drawn. */
export function crewX(i, n) {
  if (n <= 1) return (CREW_LEFT + CREW_RIGHT) / 2;
  const pad = n <= 3 ? 50 : 0;
  return CREW_LEFT + pad + ((CREW_RIGHT - CREW_LEFT - 2 * pad) * i) / (n - 1);
}
const crewScale = (n) => (n >= 5 ? CREW_SCALE * 0.88 : CREW_SCALE);
const FARMER_SCALE = 3.7;

/** Each helper's shirt and cap, from the palette. */
export const LOOKS = [
  { shirt: C.helperShirt, cap: EARTH.leafDark },
  { shirt: CANDY.blueberry, cap: CANDY.darkChocolate },
  { shirt: CANDY.tangerine, cap: CANDY.berryRed },
  { shirt: CANDY.grape, cap: CANDY.blackberry },
  { shirt: CANDY.mint, cap: CANDY.chocolate },
  { shirt: CANDY.lemon, cap: CANDY.cherry },
  { shirt: CANDY.bubblegum, cap: CANDY.blueberry },
  { shirt: CANDY.lime, cap: CANDY.toffee },
];
/** A helper's look (helpers from haggle.js carry a look number). */
export const lookOf = (h, i = 0) => LOOKS[(h?.look ?? i) % LOOKS.length];
const SIGNS = ['NO SUGAR, NO WORK!', 'STRIKE!', 'FAIR DEAL!', 'ON STRIKE!', 'CANDY CREW UNITE!', 'NO DEAL, NO WORK!'];
const FONT = '"Baloo 2", system-ui, sans-serif';
/** Speech text is never smaller than this on screen (CSS px), however small the barn is drawn. */
export const MIN_BUBBLE_FONT = 17;
/** How far the barn wall reaches above the stage (stage units), for tall phone screens. */
const WALL_UP = 2400;
/** About where the tops of the picket signs are (stage units). */
const SIGN_TOP = 160;

export function createScene() {
  let view = { u: 1, ox: 0, oy: 0, w: 0, h: 0 };
  let bubble = null;            // { who, text, at }
  let votes = null;             // { votes: [bool], at }
  const parts = [];             // confetti, puffs, notes
  const texts = [];             // floating words ("HA HA!", "Boo")
  let chantAt = -1e9;
  let laughAt = -1e9;
  let doneAt = null;
  let outcome = null;
  const moodOverride = [];      // [{ mood, until }]
  let crewN = 4;                // how many helpers are at the table
  const xOf = (i) => crewX(i, crewN);

  function layout(w, h, stageH) {
    const u = Math.min(w / STAGE_W, stageH / STAGE_H);
    // Sit the barn on the dialog panel: on a tall phone, the space left above
    // it is where the speech bubbles go.
    view = { u, ox: (w - STAGE_W * u) / 2, oy: Math.max(0, stageH - STAGE_H * u), w, h, stageH };
    return view;
  }

  /** Where a speaker's head is, in stage units ('farmer' or a crew id). */
  function headOf(who) {
    if (who === 'farmer') return { x: FARMER_X, y: FARMER_Y - 62 * FARMER_SCALE };
    return { x: xOf(who), y: CREW_Y - 62 * crewScale(crewN) };
  }

  // ---- Background: barn wall, sunset window, lanterns, hay ----------------------------

  function drawBarn(ctx, t, s) {
    // Plank wall.
    const wall = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    wall.addColorStop(0, shade(EARTH.bark, 0.35));
    wall.addColorStop(1, shade(EARTH.bark, 0.1));
    ctx.fillStyle = wall;
    ctx.fillRect(-400, -WALL_UP, STAGE_W + 800, STAGE_H + WALL_UP + 200);
    for (let i = -6; i < 26; i++) {
      const x = i * 64;
      ctx.fillStyle = hash(i, 3) < 0.5 ? 'rgba(255,220,170,0.06)' : 'rgba(40,10,10,0.07)';
      ctx.fillRect(x, -WALL_UP, 64, STAGE_H + WALL_UP + 200);
      ctx.fillStyle = 'rgba(40,15,10,0.35)';
      ctx.fillRect(x, -WALL_UP, 2, STAGE_H + WALL_UP + 200);
      for (const ny of [60, 300]) { ctx.fillStyle = 'rgba(40,15,10,0.45)'; ctx.beginPath(); ctx.arc(x + 32, ny + hash(i, 7) * 40, 2, 0, Math.PI * 2); ctx.fill(); }
    }
    // Rafter beam.
    ctx.fillStyle = shade(EARTH.bark, 0.45);
    ctx.fillRect(-400, 18, STAGE_W + 800, 30);
    ctx.fillStyle = 'rgba(255,220,170,0.1)';
    ctx.fillRect(-400, 18, STAGE_W + 800, 5);

    // Big round window with the sunset outside.
    const wx = STAGE_W / 2, wy = 190, wr = 118;
    ctx.save();
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, wy - wr, 0, wy + wr);
    sky.addColorStop(0, CANDY.bubblegum);
    sky.addColorStop(0.5, CANDY.tangerine);
    sky.addColorStop(1, CANDY.lemon);
    ctx.fillStyle = sky;
    ctx.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
    ctx.fillStyle = CANDY.cream;
    ctx.beginPath(); ctx.arc(wx + 20, wy + 40, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix(EARTH.grassDark, CANDY.strawberry, 0.35);
    ctx.beginPath(); ctx.moveTo(wx - wr, wy + 70); ctx.quadraticCurveTo(wx - 40, wy + 20, wx + 30, wy + 66); ctx.quadraticCurveTo(wx + 80, wy + 40, wx + wr, wy + 60); ctx.lineTo(wx + wr, wy + wr); ctx.lineTo(wx - wr, wy + wr); ctx.fill();
    // Lollipop trees on the hill.
    for (const [lx, ly, c] of [[-60, 46, CANDY.strawberry], [62, 46, CANDY.mint]]) {
      ctx.fillStyle = CANDY.cream; ctx.fillRect(wx + lx - 1.5, wy + ly - 24, 3, 24);
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(wx + lx, wy + ly - 28, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 16;
    ctx.strokeStyle = shade(EARTH.bark, 0.2);
    ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(wx - wr, wy); ctx.lineTo(wx + wr, wy); ctx.moveTo(wx, wy - wr); ctx.lineTo(wx, wy + wr); ctx.stroke();
    // Sunbeams falling into the barn.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(wx, wy, wx + 120, STAGE_H);
    beam.addColorStop(0, 'rgba(255,200,120,0.16)');
    beam.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(wx - 70, wy); ctx.lineTo(wx + 70, wy); ctx.lineTo(wx + 300, STAGE_H); ctx.lineTo(wx - 60, STAGE_H); ctx.fill();
    ctx.restore();

    // A painted bedsheet banner.
    const bx = 1010, by = 70;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(t * 0.7) * 0.012);
    ctx.beginPath();
    ctx.moveTo(-120, 0); ctx.lineTo(120, 0); ctx.lineTo(116, 86); ctx.quadraticCurveTo(0, 76, -116, 88); ctx.closePath();
    ctx.fillStyle = CANDY.cream; ctx.fill();
    outline(ctx, CANDY.cream, 2);
    ctx.fillStyle = CANDY.cherry;
    ctx.font = `800 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.phase === 'done' && s.outcome?.kind === 'deal' ? 'DEAL!' : 'STRIKE!', 0, 44);
    ctx.restore();

    // Hay bales.
    for (const [hx, hy, k] of [[60, 470, 1], [130, 500, 0.8], [1240, 480, 1]]) {
      rrect(ctx, hx - 70 * k, hy - 50 * k, 140 * k, 70 * k, 10 * k);
      ctx.fillStyle = litFill(ctx, hx, hy - 20 * k, 80 * k, C.straw);
      ctx.fill();
      outline(ctx, C.straw, 2);
      ctx.strokeStyle = shade(C.straw, 0.3); ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * 22 * k, hy - 48 * k); ctx.lineTo(hx + i * 24 * k, hy + 18 * k); ctx.stroke(); }
    }

    // Lanterns with a warm, breathing glow.
    for (const lx of [120, 1160]) {
      const fl = 0.85 + Math.sin(t * 7 + lx) * 0.05 + Math.sin(t * 13 + lx) * 0.04;
      const g = ctx.createRadialGradient(lx, 150, 4, lx, 150, 190 * fl);
      g.addColorStop(0, 'rgba(255,214,120,0.55)');
      g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - 200, -50, 400, 400);
      ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, 48); ctx.lineTo(lx, 118); ctx.stroke();
      rrect(ctx, lx - 16, 118, 32, 46, 6);
      ctx.fillStyle = `rgba(255,${200 + fl * 40},120,1)`;
      ctx.fill();
      outline(ctx, CANDY.licorice, 2.4);
      ctx.fillStyle = CANDY.licorice;
      ctx.fillRect(lx - 19, 114, 38, 6); ctx.fillRect(lx - 19, 162, 38, 6);
    }
  }

  // ---- The table and the candle --------------------------------------------------------

  function drawTable(ctx, t) {
    // Tablecloth with candy stripes and a scalloped hem.
    const top = TABLE_Y, front = STAGE_H + 40;
    ctx.fillStyle = CANDY.cream;
    ctx.fillRect(-400, top, STAGE_W + 800, 26);
    ctx.fillStyle = shade(CANDY.cream, 0.08);
    ctx.fillRect(-400, top + 22, STAGE_W + 800, 4);
    ctx.save();
    ctx.beginPath(); ctx.rect(-400, top + 26, STAGE_W + 800, front - top);
    ctx.clip();
    for (let i = -10; i < 40; i++) {
      ctx.fillStyle = i % 2 ? CANDY.strawberry : CANDY.cream;
      ctx.fillRect(i * 48, top + 26, 48, front - top);
    }
    const sh = ctx.createLinearGradient(0, top + 26, 0, top + 70);
    sh.addColorStop(0, 'rgba(60,20,30,0.28)');
    sh.addColorStop(1, 'rgba(60,20,30,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(-400, top + 26, STAGE_W + 800, 44);
    ctx.restore();
    // A little pile of gold in front of the farmer.
    for (let i = 0; i < 7; i++) {
      const cx = FARMER_X + 70 + (i % 4) * 16 - (i >= 4 ? -8 : 0), cy = top + 10 - (i >= 4 ? 8 : 0);
      oval(ctx, cx, cy, 11, 5, CANDY.gold, { line: 1.2 });
    }
  }

  function drawCandle(ctx, t, patience) {
    const p = Math.max(0, patience) / PATIENCE;
    const x = CANDLE_X, base = TABLE_Y + 8;
    const hgt = 18 + 120 * p;
    // Holder.
    oval(ctx, x, base, 46, 12, CANDY.gold, { line: 2 });
    ctx.fillStyle = shade(CANDY.gold, 0.2);
    ctx.fillRect(x - 30, base - 12, 60, 10);
    // Wax with drips.
    rrect(ctx, x - 18, base - 12 - hgt, 36, hgt, [6, 6, 2, 2]);
    ctx.fillStyle = litFill(ctx, x, base - hgt / 2, 30, CANDY.vanilla);
    ctx.fill();
    outline(ctx, CANDY.vanilla, 1.6);
    ctx.fillStyle = CANDY.cream;
    for (const [dx, len] of [[-12, 22], [6, 34], [13, 14]]) {
      const l = Math.min(len, hgt * 0.6);
      rrect(ctx, x + dx - 3, base - 12 - hgt, 6, l, 3);
      ctx.fill();
    }
    if (patience <= 0) {
      // Smoke curling up from a blown-out wick.
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.6 + i / 4) % 1;
        ctx.fillStyle = `rgba(230,220,230,${(1 - ph) * 0.5})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(ph * 8 + i) * 8, base - 22 - hgt - ph * 80, 4 + ph * 10, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    // Wick and flame (it shrinks and flickers harder as patience runs out).
    const fy = base - 14 - hgt;
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, fy + 2); ctx.lineTo(x, fy - 6); ctx.stroke();
    const jit = (1 - p) * 0.5 + 0.12;
    const fl = 1 + Math.sin(t * 17) * jit * 0.4 + Math.sin(t * 29) * jit * 0.25;
    const fh = (22 + 16 * p) * fl;
    const glow = ctx.createRadialGradient(x, fy - fh * 0.5, 2, x, fy - fh * 0.5, 90 + 60 * p);
    glow.addColorStop(0, 'rgba(255,200,90,0.5)');
    glow.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 160, fy - 200, 320, 320);
    const lean = Math.sin(t * 3.3) * 3;
    ctx.beginPath();
    ctx.moveTo(x - 9, fy - 4);
    ctx.quadraticCurveTo(x - 10, fy - fh * 0.6, x + lean, fy - fh);
    ctx.quadraticCurveTo(x + 10, fy - fh * 0.6, x + 9, fy - 4);
    ctx.quadraticCurveTo(x, fy + 4, x - 9, fy - 4);
    const fg = ctx.createLinearGradient(0, fy - fh, 0, fy);
    fg.addColorStop(0, CANDY.lemon);
    fg.addColorStop(0.6, CANDY.tangerine);
    fg.addColorStop(1, CANDY.cherry);
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(x + lean * 0.3, fy - fh * 0.35, 3.5, fh * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ---- People --------------------------------------------------------------------------

  /** Eyes, brows and mouth for a mood. Local art units, head centre (0, 0). */
  function drawFace(ctx, t, mood, blinkOff) {
    const blink = (t + blinkOff) % 4.4 < 0.12 ? 0.15 : 1;
    const ink = '#3b2418';
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineCap = 'round';
    const look = mood === 'shifty' ? 2.2 * Math.sign(Math.sin(t * 1.3)) : 0;
    if (mood === 'delighted') {
      ctx.lineWidth = 1.6;
      for (const ex of [-4.2, 4.2]) { ctx.beginPath(); ctx.arc(ex, 0, 2.4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    } else {
      ctx.beginPath();
      ctx.ellipse(-4.2 + look, -0.5, 1.5, 2.1 * blink, 0, 0, Math.PI * 2);
      ctx.ellipse(4.2 + look, -0.5, 1.5, 2.1 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Brows.
    ctx.lineWidth = 1.3;
    const brow = { angry: 0.55, grumbly: 0.3, shifty: -0.15, okay: 0, happy: -0.1, delighted: -0.2 }[mood] ?? 0;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 6.5, -5.2 - brow * 2.2);
      ctx.lineTo(side * 2, -5.2 + brow * 2.6);
      ctx.stroke();
    }
    // Cheeks (red when angry).
    ctx.fillStyle = mood === 'angry' ? 'rgba(255,70,70,0.55)' : 'rgba(255,130,120,0.45)';
    ctx.beginPath(); ctx.arc(-6.8, 3.6, 2.3, 0, Math.PI * 2); ctx.arc(6.8, 3.6, 2.3, 0, Math.PI * 2); ctx.fill();
    // Mouth.
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (mood === 'delighted') {
      ctx.moveTo(-4, 3.6); ctx.quadraticCurveTo(0, 10, 4, 3.6); ctx.closePath();
      ctx.fillStyle = CANDY.berryRed; ctx.fill(); ctx.stroke();
    } else if (mood === 'happy') {
      ctx.arc(0, 3.2, 3.2, 0.25, Math.PI - 0.25); ctx.stroke();
    } else if (mood === 'okay') {
      ctx.moveTo(-2.6, 5); ctx.quadraticCurveTo(0, 6, 2.6, 5); ctx.stroke();
    } else if (mood === 'grumbly') {
      ctx.arc(0, 8, 3, Math.PI + 0.5, -0.5); ctx.stroke();
    } else if (mood === 'angry') {
      rrect(ctx, -3.6, 4.2, 7.2, 3.2, 1.2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1.2, 4.2); ctx.lineTo(-1.2, 7.4); ctx.moveTo(1.2, 4.2); ctx.lineTo(1.2, 7.4); ctx.stroke();
    } else if (mood === 'shifty') {
      ctx.moveTo(-3, 5.2); ctx.quadraticCurveTo(-1.5, 4, 0, 5.2); ctx.quadraticCurveTo(1.5, 6.4, 3, 5.2); ctx.stroke();
    }
  }

  /**
   * A crew member from the waist up (the table hides the rest).
   * opts: { mood, look: {shirt, cap}, prop: 'sign'|'megaphone'|null, sign, hat, foreman, arms: 'crossed'|'up'|null, bob }
   */
  function drawCrew(ctx, x, y, s, t, i, o) {
    const mood = o.mood;
    const bounce = mood === 'delighted' ? Math.abs(Math.sin(t * 7 + i)) * 4 : mood === 'happy' ? Math.abs(Math.sin(t * 3.5 + i)) * 1.5 : 0;
    const shake = o.laugh ? Math.sin(t * 40 + i) * 1.2 : 0;
    const stomp = mood === 'angry' ? Math.abs(Math.sin(t * 9 + i)) * 1.4 : 0;
    ctx.save();
    ctx.translate(x + shake, y - (bounce + stomp + (o.bob ?? 0)) * s * 0.3);
    ctx.scale(s, s);
    ctx.translate(0, Math.sin(t * 2.4 + i * 1.7) * 0.7);
    // Picket sign behind the body (held up on a stick).
    if (o.prop === 'sign') {
      const sy = -84 - (i % 2) * 10 + (o.chant ? -Math.abs(Math.sin(t * 6 + i * 0.6)) * 6 : 0);
      ctx.save();
      ctx.translate(13, 0);
      ctx.rotate(Math.sin(t * 1.6 + i) * 0.04 + (o.chant ? Math.sin(t * 6 + i) * 0.06 : 0));
      ctx.fillStyle = CANDY.cookie; ctx.fillRect(-1.6, sy + 10, 3.2, 70);
      outline(ctx, CANDY.cookie, 0.8);
      rrect(ctx, -22, sy - 12, 44, 26, 3);
      ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, 1.4);
      ctx.fillStyle = CANDY.cherry;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const words = o.sign.length > 10 ? o.sign.split(', ') : [o.sign];
      let px = words.length > 1 ? 7.5 : 9;
      ctx.font = `800 ${px}px ${FONT}`;
      const widest = Math.max(...words.map((w) => ctx.measureText(w).width));
      if (widest > 38) { px *= 38 / widest; ctx.font = `800 ${px}px ${FONT}`; }
      words.forEach((w, k) => ctx.fillText(w, 0, sy + 1 + (k - (words.length - 1) / 2) * 8.5));
      ctx.restore();
    }
    // Body.
    rrect(ctx, -12, -34, 24, 30, 9);
    ctx.fillStyle = litFill(ctx, 0, -24, 16, o.look.shirt); ctx.fill(); outline(ctx, o.look.shirt, 1.3);
    if (o.foreman) {
      // A shiny gold star badge.
      ctx.save(); ctx.translate(-5, -24);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 2 : 4.6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 0.8);
      ctx.restore();
      sparkle(ctx, -2, -28, 2.2, t + i);
    }
    // Arms.
    const arms = mood === 'grumbly' || mood === 'angry' ? 'crossed' : o.prop === 'megaphone' ? 'mega' : o.arms;
    if (arms === 'crossed') {
      rrect(ctx, -13, -22, 26, 8, 4); ctx.fillStyle = shade(o.look.shirt, 0.08); ctx.fill(); outline(ctx, o.look.shirt, 1.1);
      ball(ctx, -11, -18, 3.2, C.skin, { glossy: false, line: 1 }); ball(ctx, 11, -18, 3.2, C.skin, { glossy: false, line: 1 });
    } else if (arms === 'up') {
      for (const sd of [-1, 1]) {
        ctx.save(); ctx.translate(sd * 12, -28); ctx.rotate(sd * -2.5 + Math.sin(t * 8 + sd) * 0.15);
        rrect(ctx, -3.5, 0, 7, 14, 3.5); ctx.fillStyle = o.look.shirt; ctx.fill(); outline(ctx, o.look.shirt, 1);
        ball(ctx, 0, 16, 3.2, C.skin, { glossy: false, line: 1 }); ctx.restore();
      }
    } else {
      ball(ctx, -13.5, -22, 4.6, o.look.shirt, { glossy: false });
      ball(ctx, 13.5, -22, 4.6, o.look.shirt, { glossy: false });
      ball(ctx, -14, -15, 3.2, C.skin, { glossy: false, line: 1 });
      ball(ctx, 14, -15, 3.2, C.skin, { glossy: false, line: 1 });
    }
    // Head.
    ctx.save();
    ctx.translate(0, -46);
    if (mood === 'shifty') ctx.rotate(Math.sin(t * 1.3) * 0.06);
    ball(ctx, 0, 0, 11.5, C.skin);
    drawFace(ctx, t, mood, i * 1.3);
    if (mood === 'shifty') {
      // A worried sweat drop.
      ctx.fillStyle = CANDY.sky;
      ctx.beginPath(); ctx.moveTo(11, -6); ctx.quadraticCurveTo(14.5, 0, 11, 1.5); ctx.quadraticCurveTo(7.5, 0, 11, -6); ctx.fill();
    }
    // Cap, or a fancy top hat if the deal gave them one.
    if (o.hat) {
      oval(ctx, 0, -10, 15, 3.6, CANDY.licorice, { line: 1.2 });
      rrect(ctx, -9, -30, 18, 20, 2); ctx.fillStyle = litFill(ctx, 0, -20, 12, CANDY.licorice); ctx.fill(); outline(ctx, CANDY.licorice, 1.2);
      ctx.fillStyle = [CANDY.strawberry, CANDY.mint, CANDY.lemon, CANDY.sky][i % 4]; ctx.fillRect(-9, -16, 18, 4);
      ball(ctx, 6, -14, 2.4, [CANDY.lemon, CANDY.bubblegum, CANDY.grape, CANDY.cherry][i % 4], { line: 0.8 });
      gloss(ctx, -4, -26, 3, 0.6);
    } else {
      ctx.beginPath(); ctx.moveTo(-11.5, -4); ctx.bezierCurveTo(-11.5, -17, 11.5, -17, 11.5, -4); ctx.closePath();
      ctx.fillStyle = litFill(ctx, 0, -10, 11, o.look.cap); ctx.fill(); outline(ctx, o.look.cap, 1.2);
      oval(ctx, 9.5, -4, 8.5, 2.5, o.look.cap, { glossy: false, line: 1 });
    }
    ctx.restore();
    // Megaphone in hand.
    if (o.prop === 'megaphone') {
      ctx.save(); ctx.translate(-8, -32); ctx.rotate(-0.45 + (o.chant ? Math.sin(t * 6) * 0.08 : 0));
      ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(-18, -9); ctx.lineTo(-18, 9); ctx.lineTo(0, 3); ctx.closePath();
      ctx.fillStyle = litFill(ctx, -9, 0, 10, CANDY.cherry); ctx.fill(); outline(ctx, CANDY.cherry, 1.2);
      ctx.fillStyle = CANDY.cream; ctx.fillRect(-19, -9, 2.4, 18);
      ball(ctx, 2, 1, 3.2, C.skin, { glossy: false, line: 1 });
      ctx.restore();
    }
    ctx.restore();
    if (mood === 'angry') {
      // Little steam puffs.
      for (let k = 0; k < 2; k++) {
        const ph = (t * 1.2 + k * 0.5 + i * 0.3) % 1;
        ctx.fillStyle = `rgba(255,255,255,${(1 - ph) * 0.6})`;
        ctx.beginPath(); ctx.arc(x + (k ? 1 : -1) * (16 + ph * 10) * s, y - (68 + ph * 16) * s, (2 + ph * 3) * s, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (mood === 'delighted') for (let k = 0; k < 3; k++) sparkle(ctx, x + Math.cos(t * 2 + k * 2.1 + i) * 22 * s, y - (60 + Math.sin(t * 3 + k) * 10) * s, 4 * s, t + k);
  }

  // ---- Speech bubbles, votes, words ----------------------------------------------------

  function wrap(ctx, text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  /**
   * The speech bubble, drawn in screen pixels (not stage units) so the words
   * stay readable on a phone, where the barn itself is drawn small.
   */
  function drawBubble(ctx, now) {
    if (!bubble) return;
    const { u, ox, oy, w: vw } = view;
    const age = (now - bubble.at) / 1000;
    const pop = ease.back(age / 0.25);
    const head = headOf(bubble.who);
    const hx = ox + head.x * u, hy = oy + head.y * u;
    const fs = Math.max(24 * u, MIN_BUBBLE_FONT);
    const k = fs / 24;                 // everything else scales with the text
    const pad = 20 * k, lh = 30 * k;
    ctx.save();
    ctx.font = `700 ${fs}px ${FONT}`;
    const lines = wrap(ctx, bubble.text, Math.min(330 * k, vw - 20 - 2 * pad));
    const w = Math.min(vw - 20, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 2 * pad);
    const h = lines.length * lh + 26 * k;
    const farmer = bubble.who === 'farmer';
    const bx = Math.max(10, Math.min(vw - w - 10, hx - w / 2 + (farmer ? 60 * u : 0)));
    // Above the picket signs when there's room (a tall phone), else just over the head.
    const aboveSigns = oy + SIGN_TOP * u - 10 - h;
    const by = Math.max(8, aboveSigns >= 110 ? Math.min(aboveSigns, hy - h - 12 * k) : hy - h - Math.max(46 * u, 12 * k));
    const tipX = hx + (farmer ? 10 : -4) * u, tipY = hy - 32 * u;
    ctx.translate(tipX, tipY);
    ctx.scale(pop, pop);
    ctx.translate(-tipX, -tipY);
    ctx.shadowColor = 'rgba(60,20,30,0.3)';
    ctx.shadowBlur = 14 * k;
    ctx.shadowOffsetY = 5 * k;
    ctx.fillStyle = farmer ? CANDY.cream : '#ffffff';
    rrect(ctx, bx, by, w, h, 20 * k);
    ctx.fill();
    // Tail towards the speaker.
    const tx = Math.max(bx + 24 * k, Math.min(bx + w - 24 * k, hx));
    if (tipY > by + h) { ctx.beginPath(); ctx.moveTo(tx - 12 * k, by + h - 2); ctx.lineTo(tipX, tipY); ctx.lineTo(tx + 12 * k, by + h - 2); ctx.fill(); }
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = farmer ? CANDY.darkChocolate : CANDY.licorice;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    // Type the words out quickly.
    let left = Math.floor(age * 60);
    lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length + 1; ctx.fillText(part, bx + pad, by + 14 * k + i * lh); });
    ctx.restore();
  }

  function drawVotes(ctx, now) {
    if (!votes) return;
    votes.votes.forEach((yes, i) => {
      const age = (now - votes.at) / 1000 - i * 0.55;
      if (age < 0) return;
      const pop = ease.back(age / 0.3);
      const x = xOf(i), y = CREW_Y - 300;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pop, pop);
      ball(ctx, 0, 0, 30, yes ? CANDY.mint : CANDY.cherry, { line: 2.4 });
      // A thumb, up or down.
      ctx.rotate(yes ? 0 : Math.PI);
      // A fist with the thumb sticking up from its left side.
      ctx.fillStyle = '#ffffff';
      rrect(ctx, -9, -3, 20, 18, 6); ctx.fill();
      ctx.save(); ctx.translate(-6, -2); ctx.rotate(-0.25);
      rrect(ctx, -4.5, -16, 9, 18, 4.5); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = shade(yes ? CANDY.mint : CANDY.cherry, 0.15);
      ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const fy of [2.5, 7, 11.5]) { ctx.beginPath(); ctx.moveTo(1, fy); ctx.lineTo(9, fy); ctx.stroke(); }
      ctx.restore();
    });
  }

  function float(text, x, y, color, now) { texts.push({ text, x, y, color, at: now }); }

  function drawTexts(ctx, now) {
    for (let k = texts.length - 1; k >= 0; k--) {
      const f = texts[k];
      const age = (now - f.at) / 1000;
      if (age > 1.6) { texts.splice(k, 1); continue; }
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, age - 1) / 0.6;
      ctx.font = `800 30px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff';
      const yy = f.y - age * 40;
      ctx.strokeText(f.text, f.x, yy);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, yy);
      ctx.restore();
    }
  }

  function confetti(now, n = 90) {
    const colors = [CANDY.strawberry, CANDY.lemon, CANDY.mint, CANDY.sky, CANDY.grape, CANDY.tangerine];
    for (let k = 0; k < n; k++) {
      parts.push({ x: 300 + Math.random() * 900, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 120 + Math.random() * 160, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, c: colors[k % colors.length], at: now });
    }
  }

  function drawParts(ctx, now, dt) {
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.y > STAGE_H + 40) { parts.splice(k, 1); continue; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }
  }

  // ---- The frame -----------------------------------------------------------------------

  let lastNow = 0;
  /**
   * Draw a frame. ui: { moods: [mood per helper] | null (their own), offer: the deal
   * being built (for hats/foreman previews) | null }
   */
  function draw(ctx, s, w, h, stageH, now, ui = {}) {
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const t = now / 1000;
    layout(w, h, stageH);
    crewN = s.crew.length;
    ctx.save();
    ctx.fillStyle = shade(EARTH.bark, 0.4);
    ctx.fillRect(0, 0, w, h);
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.u, view.u);
    drawBarn(ctx, t, s);

    const out = s.outcome;
    const leaving = (i) => out && (out.kind === 'walkout' || (out.kind === 'noDeal' && !out.crew[i].stays));
    const walkT = doneAt != null ? (now - doneAt) / 1000 : 0;

    // The farmer (straw hat and pipe), chest-up behind the table.
    drawFarmer(ctx, FARMER_X, FARMER_Y, FARMER_SCALE, t, { dir: 1 });
    // The crew.
    const chant = now - chantAt < 2600;
    const laugh = now - laughAt < 1400;
    s.crew.forEach((hh, i) => {
      let x = xOf(i);
      let mood = moodOverride[i] && moodOverride[i].until > now ? moodOverride[i].mood : ui.moods?.[i] ?? (out ? out.crew[i].mood : 'grumbly');
      if (leaving(i)) {
        // Off they go, out of the barn door on the right.
        const k = Math.max(0, walkT - 0.6 - (s.crew.length - 1 - i) * 0.35);
        x += k * k * 160 + k * 120;
        if (x > STAGE_W + 200) return;
        mood = 'angry';
      }
      const deal = out?.kind === 'deal' ? out.offer : null;
      drawCrew(ctx, x, CREW_Y, crewScale(crewN), t, i, {
        mood,
        look: lookOf(hh, i),
        prop: deal ? null : i === s.rep ? 'megaphone' : 'sign',
        sign: SIGNS[((s.crew[0].look ?? 0) + i) % SIGNS.length],
        hat: Boolean(deal?.hats),
        foreman: deal ? deal.foreman === hh.id : false,
        arms: deal && (mood === 'delighted' || mood === 'happy') ? 'up' : null,
        chant: chant && !out,
        laugh,
      });
    });

    drawTable(ctx, t);
    drawCandle(ctx, t, s.patience);
    drawVotes(ctx, now);
    drawTexts(ctx, now);
    drawParts(ctx, now, dt);
    ctx.restore();
    // In screen pixels, on top of everything.
    drawBubble(ctx, now);
  }

  /** React to a rules event (call before showing its bubble). */
  function onEvent(e, s, now) {
    crewN = s.crew.length;
    if (e.type === 'say') {
      bubble = { who: e.who, text: e.text, at: now };
      if (e.who !== 'farmer' && e.mood) moodOverride[e.who] = { mood: e.mood, until: now + 3500 };
    } else if (e.type === 'chant') {
      chantAt = now;
    } else if (e.type === 'laugh') {
      laughAt = now;
      s.crew.forEach((_, i) => { moodOverride[i] = { mood: 'delighted', until: now + 2200 }; float('HA HA!', xOf(i), CREW_Y - 250, CANDY.strawberry, now + i * 120); });
    } else if (e.type === 'groan') {
      s.crew.forEach((_, i) => { moodOverride[i] = { mood: 'grumbly', until: now + 1800 }; float('Booo', xOf(i), CREW_Y - 250, CANDY.blackberry, now + i * 100); });
    } else if (e.type === 'votes') {
      votes = { votes: e.votes, at: now };
      e.moods.forEach((m, i) => { moodOverride[i] = { mood: m, until: now + 4000 }; });
    } else if (e.type === 'done') {
      outcome = e.outcome;
      doneAt = now;
      moodOverride.length = 0;
      if (outcome.kind === 'deal') confetti(now, outcome.crew.some((c) => c.mood === 'delighted') ? 140 : 60);
    }
  }

  return {
    draw,
    onEvent,
    layout,
    clearBubble() { bubble = null; },
    clearVotes() { votes = null; },
    reset() { bubble = null; votes = null; parts.length = 0; texts.length = 0; chantAt = laughAt = -1e9; doneAt = null; outcome = null; moodOverride.length = 0; },
    get bubble() { return bubble; },
    /** Where a crew member stands on screen (for tapping them). */
    crewAt(sx, sy) {
      for (let i = 0; i < crewN; i++) {
        const x = view.ox + xOf(i) * view.u, top = view.oy + (CREW_Y - 200) * view.u, bot = view.oy + TABLE_Y * view.u;
        if (Math.abs(sx - x) < (crewN >= 5 ? 52 : 60) * view.u && sy > top && sy < bot) return i;
      }
      return null;
    },
    get particleCount() { return parts.length; },
  };
}
