// Characters. Art units: 64 = one tile width, origin at the feet, up is -y.
// Each draw function takes (ctx, x, y, s, t, opts) where (x, y) is the
// screen point the character stands on and s is the art scale.
import { CHARACTER as C, EARTH, CANDY } from './palette.js';
import { ball, oval, shadow, outline, litFill, shade, rrect, gloss, mix, volume } from './kit.js';

function begin(ctx, x, y, s, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
}

function body(ctx, x, y, w, h, r, color) {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = litFill(ctx, x + w / 2, y + h / 2, Math.max(w, h) * 0.6, color);
  ctx.fill();
  outline(ctx, color, 1.4);
}

function face(ctx, t, cx, cy, blinkOffset = 0) {
  const blink = (t + blinkOffset) % 4.2 < 0.13 ? 0.15 : 1;
  // Eyes: glossy dark ovals with a catchlight.
  for (const ex of [-4, 4]) {
    ctx.fillStyle = '#3b2418';
    ctx.beginPath();
    ctx.ellipse(cx + ex, cy - 1, 1.7, 2.3 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
    if (blink > 0.5) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + ex - 0.55, cy - 1.9, 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rosy cheeks, soft-edged.
  for (const ex of [-6.8, 6.8]) {
    const g = ctx.createRadialGradient(cx + ex, cy + 3, 0, cx + ex, cy + 3, 2.8);
    g.addColorStop(0, 'rgba(255,130,120,0.55)');
    g.addColorStop(1, 'rgba(255,130,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + ex, cy + 3, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A round head with ears and a little button nose. */
function head(ctx, cx, cy, r) {
  for (const ex of [-1, 1]) {
    oval(ctx, cx + ex * r * 0.95, cy + r * 0.08, r * 0.22, r * 0.3, C.skin, { glossy: false, line: 1 });
  }
  ball(ctx, cx, cy, r, C.skin, { glossy: false, line: 1.3 });
  // Soft shading under the hat brim and along the jaw.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy - r * 0.3);
  g.addColorStop(0, 'rgba(160,80,60,0.3)');
  g.addColorStop(1, 'rgba(160,80,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r);
  ctx.restore();
  oval(ctx, cx + 0.4, cy + r * 0.1, r * 0.13, r * 0.11, mix(C.skin, C.cheek, 0.3), { glossy: false, line: 0 });
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.06, r * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

/** A tapered limb from (x0,y0) to (x1,y1), widths w0→w1, lit from the top-left. */
function limb(ctx, x0, y0, x1, y1, w0, w1, color) {
  const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
  const cx = Math.cos(a), cy = Math.sin(a);
  ctx.beginPath();
  ctx.moveTo(x0 - cx * w0 / 2, y0 - cy * w0 / 2);
  ctx.lineTo(x1 - cx * w1 / 2, y1 - cy * w1 / 2);
  ctx.arc(x1, y1, w1 / 2, a + Math.PI, a, true);
  ctx.lineTo(x0 + cx * w0 / 2, y0 + cy * w0 / 2);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) * 0.6 + w0, color);
  ctx.fill();
  outline(ctx, color, 1.2);
}

/** A chunky boot seen from the front: a cuff, a round toe, a sole and a shine. */
function boot(ctx, x, y, color) {
  rrect(ctx, x - 3.4, y - 6.5, 6.8, 4.5, 1.5);
  ctx.fillStyle = litFill(ctx, x, y - 4.5, 4, color);
  ctx.fill();
  outline(ctx, color, 1);
  ctx.beginPath();
  ctx.ellipse(x, y - 1.6, 4.8, 3.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = litFill(ctx, x, y - 1.8, 5, color);
  ctx.fill();
  outline(ctx, color, 1.1);
  ctx.fillStyle = shade(color, 0.45);
  ctx.beginPath();
  ctx.ellipse(x, y + 0.6, 4.6, 1.1, 0, 0, Math.PI);
  ctx.fill();
  gloss(ctx, x, y - 2, 3.6, 0.6);
}

/** A torso: shoulders tapering to the waist. */
function torso(ctx, top, bot, wTop, wBot, color) {
  ctx.beginPath();
  ctx.moveTo(-wTop / 2 + 3, top);
  ctx.quadraticCurveTo(-wTop / 2 - 1, top, -wTop / 2, top + 5);
  ctx.quadraticCurveTo(-wBot / 2 - 1, (top + bot) / 2, -wBot / 2, bot - 2);
  ctx.quadraticCurveTo(-wBot / 2, bot, -wBot / 2 + 3, bot);
  ctx.lineTo(wBot / 2 - 3, bot);
  ctx.quadraticCurveTo(wBot / 2, bot, wBot / 2, bot - 2);
  ctx.quadraticCurveTo(wBot / 2 + 1, (top + bot) / 2, wTop / 2, top + 5);
  ctx.quadraticCurveTo(wTop / 2 + 1, top, wTop / 2 - 3, top);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, (top + bot) / 2, (bot - top) * 0.8, color);
  ctx.fill();
  volume(ctx, 0, (top + bot) / 2, (bot - top) * 0.7);
  outline(ctx, color, 1.3);
}

/** A mitten-ish hand. */
function hand(ctx, x, y, r = 3.4) {
  ball(ctx, x, y, r, C.skin, { glossy: false, line: 1.05 });
  oval(ctx, x - r * 0.75, y - r * 0.2, r * 0.42, r * 0.55, C.skin, { glossy: false, line: 0.8, rot: -0.4 });
}

/**
 * The farmer: straw hat and pipe are required (the kids said so).
 * opts: { hop: 0..1 hop height, dir: 1 right / -1 left, action: 0..1 tool swing, step: radians through a stride }
 */
export function drawFarmer(ctx, x, y, s, t, opts = {}) {
  const hop = (opts.hop || 0) * 10;
  const bob = Math.sin(t * 3) * 0.8;
  shadow(ctx, x, y, 17 * s * (1 - (opts.hop || 0) * 0.3), 5.5 * s);
  begin(ctx, x, y, s, opts.dir || 1);
  ctx.translate(0, -hop + bob);
  const denim = C.overalls;

  // Legs and boots.
  // (opts.step: how far through a stride, in radians, when he's running)
  const stride = opts.step == null ? 0 : Math.sin(opts.step);
  for (const d of [-1, 1]) {
    const out = d * stride * 7, up = Math.max(0, d * Math.cos(opts.step ?? Math.PI / 2)) * 5;
    limb(ctx, d * 5 * (opts.step == null ? 1 : 0.6), -16, d * 5 * (opts.step == null ? 1 : 0.4) + out, -5 - up, 7.5, 6.5, denim);
    boot(ctx, d * 5.2 * (opts.step == null ? 1 : 0.4) + out, -1 - up, C.boot);
  }

  // Back arm.
  limb(ctx, -11, -30, -14.5, -19, 6.5, 5.5, C.shirt);
  hand(ctx, -15, -16.5);

  // Shirt body, then the overalls over it.
  torso(ctx, -35, -15, 24, 21, C.shirt);
  // A gingham hint on the shirt: two soft stripes.
  ctx.save();
  torso(ctx, -35, -15, 24, 21, C.shirt);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const sx of [-9, -3, 3, 9]) ctx.fillRect(sx, -36, 1.6, 22);
  ctx.restore();
  // Collar.
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(d * 6.5, -35.5);
    ctx.lineTo(d * 4.5, -30.5);
    ctx.closePath();
    ctx.fillStyle = shade(C.shirt, -0.25);
    ctx.fill();
    outline(ctx, C.shirt, 0.9);
  }
  // Overalls: bib and pants as one piece.
  ctx.beginPath();
  ctx.moveTo(-7, -29);
  ctx.lineTo(7, -29);
  ctx.lineTo(7.5, -21);
  ctx.quadraticCurveTo(11.5, -20.5, 11, -17);
  ctx.lineTo(10.5, -13);
  ctx.lineTo(-10.5, -13);
  ctx.lineTo(-11, -17);
  ctx.quadraticCurveTo(-11.5, -20.5, -7.5, -21);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, -21, 12, denim);
  ctx.fill();
  volume(ctx, 0, -21, 10);
  outline(ctx, denim, 1.3);
  // Stitching and a bib pocket.
  ctx.setLineDash([1.2, 1.2]);
  ctx.strokeStyle = 'rgba(255,230,168,0.7)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-5.8, -27.8); ctx.lineTo(5.8, -27.8);
  ctx.rect(-3.5, -26, 7, 4.5);
  ctx.moveTo(0, -20); ctx.lineTo(0, -13.5);
  ctx.stroke();
  ctx.setLineDash([]);
  // Straps and brass buttons.
  ctx.fillStyle = shade(denim, 0.15);
  for (const sx of [-7, 4.8]) {
    rrect(ctx, sx, -35, 2.4, 7, 1);
    ctx.fill();
  }
  ball(ctx, -5.8, -28.2, 1.5, CANDY.gold, { glossy: true, line: 0.6 });
  ball(ctx, 5.8, -28.2, 1.5, CANDY.gold, { glossy: true, line: 0.6 });

  // Front arm (swings for actions).
  const swing = Math.sin((opts.action || 0) * Math.PI) * 0.9;
  ctx.save();
  ctx.translate(11, -30);
  ctx.rotate(-swing);
  limb(ctx, 0, 0, 3, 11, 6.5, 5.5, C.shirt);
  ctx.strokeStyle = shade(C.shirt, -0.3);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0.6, 6.5); ctx.lineTo(4.8, 5.4);
  ctx.stroke();
  hand(ctx, 3.6, 13.5);
  ctx.restore();

  // Head, with grey-brown sideburns peeking out under the hat.
  ctx.fillStyle = '#8a5530';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(d * 9.6, -45, 2.6, 4.2, d * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  head(ctx, 0, -42, 11);
  face(ctx, t, 0, -41.2);
  // Bushy eyebrows.
  ctx.strokeStyle = '#8a5530';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 2.2, -45);
    ctx.quadraticCurveTo(d * 4.2, -46.2, d * 6.2, -45.2);
    ctx.stroke();
  }
  // A big curly mustache.
  ctx.beginPath();
  ctx.moveTo(0, -38.6);
  for (const d of [1, -1]) {
    ctx.moveTo(0, -38.6);
    ctx.bezierCurveTo(d * 3, -39.8, d * 6.5, -38.6, d * 7, -36.2);
    ctx.bezierCurveTo(d * 7.4, -34.6, d * 8.8, -35, d * 8.4, -36.4);
    ctx.bezierCurveTo(d * 8.6, -34, d * 5.8, -33.2, d * 4.4, -35.2);
    ctx.bezierCurveTo(d * 3, -34.8, d * 1, -35.2, 0, -36.4);
  }
  ctx.fillStyle = litFill(ctx, -1, -37.5, 7, '#8a5530');
  ctx.fill();
  outline(ctx, '#8a5530', 0.7);
  // Corncob pipe: stem from the mouth, a cob bowl with a glowing ember.
  ctx.strokeStyle = C.pipe;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -35.8);
  ctx.quadraticCurveTo(9, -33.8, 12.5, -36);
  ctx.stroke();
  rrect(ctx, 11, -43.5, 6.4, 8, [1.2, 1.2, 3, 3]);
  ctx.fillStyle = litFill(ctx, 14, -40, 5, CANDY.peanut);
  ctx.fill();
  outline(ctx, CANDY.peanut, 0.9);
  ctx.fillStyle = shade(CANDY.peanut, 0.25);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(12 + j * 2.6, -42 + i * 2.2, 1.1, 1.1);
  const ember = 0.7 + Math.sin(t * 5) * 0.3;
  ctx.fillStyle = `rgba(255,${110 + ember * 60},60,0.95)`;
  ctx.beginPath();
  ctx.ellipse(14.2, -43.5, 2.8, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Straw hat: a wide brim with a woven texture and a ragged edge, domed crown, red band.
  ctx.save();
  ctx.translate(0, -2.2);
  const brim = () => { ctx.beginPath(); ctx.ellipse(0, -50, 21.5, 6.6, 0, 0, Math.PI * 2); };
  brim();
  ctx.fillStyle = litFill(ctx, -4, -51, 22, C.straw);
  ctx.fill();
  ctx.save();
  brim();
  ctx.clip();
  ctx.strokeStyle = shade(C.straw, 0.22);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let k = -22; k <= 22; k += 2.6) { ctx.moveTo(k, -57); ctx.lineTo(k + 5, -43); }
  ctx.stroke();
  // Shade under the crown on the brim.
  ctx.fillStyle = 'rgba(120,70,20,0.18)';
  ctx.beginPath();
  ctx.ellipse(1.5, -48.6, 13, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  brim();
  outline(ctx, C.straw, 1.3);
  ctx.strokeStyle = shade(C.straw, 0.35);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let k = 0; k < 14; k++) {
    const a = Math.PI * (0.15 + 0.7 * (k / 13));
    const ex = Math.cos(a) * 21.5, ey = -50 + Math.sin(a) * 6.6;
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex * 1.04, ey + 1.1);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-11, -50);
  ctx.bezierCurveTo(-11.5, -65, 11.5, -65, 11, -50);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -2, -56, 12, C.straw);
  ctx.fill();
  volume(ctx, 0, -56, 10);
  outline(ctx, C.straw, 1.3);
  // Weave on the crown.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-11, -50);
  ctx.bezierCurveTo(-11.5, -65, 11.5, -65, 11, -50);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = shade(C.straw, 0.2);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let k = -14; k <= 14; k += 2.4) { ctx.moveTo(k, -64); ctx.lineTo(k - 3, -50); }
  for (let k = -63; k <= -50; k += 2.6) { ctx.moveTo(-12, k); ctx.lineTo(12, k + 0.6); }
  ctx.globalAlpha = 0.6;
  ctx.stroke();
  ctx.restore();
  // Band, with a little daisy tucked in.
  ctx.beginPath();
  ctx.moveTo(-11, -51.5);
  ctx.bezierCurveTo(-10.5, -55.5, 10.5, -55.5, 11, -51.5);
  ctx.lineTo(11, -50);
  ctx.bezierCurveTo(10, -47.5, -10, -47.5, -11, -50);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, -52, 10, C.hatBand);
  ctx.fill();
  outline(ctx, C.hatBand, 0.8);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    ball(ctx, -6 + Math.cos(a) * 1.7, -52 + Math.sin(a) * 1.7, 1.3, '#ffffff', { glossy: false, line: 0.4 });
  }
  ball(ctx, -6, -52, 1, CANDY.lemon, { glossy: false, line: 0.4 });
  gloss(ctx, -1, -58, 9, 0.45);
  ctx.restore();

  // Pipe smoke puffs drift up and fade.
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.55 + i / 3) % 1;
    const px = 15 + Math.sin(ph * 6 + i) * 2.5 + ph * 5;
    const py = -47 - ph * 22;
    const g = ctx.createRadialGradient(px, py, 0, px, py, 2 + ph * 4.5);
    g.addColorStop(0, `rgba(255,255,255,${(1 - ph) * 0.8})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, 2 + ph * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The burglar: a pure black "shadow man" silhouette (kept from v1 on
 * purpose). No highlights, no face — just a mask band and a dark wisp.
 * opts: { dir, walk: 0..1 walk-cycle phase driver (seconds) }
 */
export function drawBurglar(ctx, x, y, s, t, opts = {}) {
  const w = opts.walk ?? t;
  const step = Math.sin(w * 7);
  const lift = Math.abs(Math.sin(w * 7)) * 2.2;
  shadow(ctx, x, y, 15 * s, 5 * s, 0.3);
  begin(ctx, x, y, s, opts.dir || 1);

  // Dark wisp trailing behind.
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.8 + i / 5) % 1;
    ctx.fillStyle = `rgba(23,20,31,${(1 - ph) * 0.28})`;
    ctx.beginPath();
    ctx.arc(-10 - ph * 18, -18 - Math.sin(ph * 5 + i) * 4 - ph * 6, 3 + ph * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, -lift);
  const ink = C.shadowMan;
  ctx.fillStyle = ink;
  ctx.strokeStyle = C.shadowBand;
  ctx.lineWidth = 1;
  // Tiptoe legs.
  ctx.save();
  ctx.translate(-3, -14);
  ctx.rotate(step * 0.35);
  rrect(ctx, -2.5, 0, 5, 13, 2.5);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(3, -14);
  ctx.rotate(-step * 0.35);
  rrect(ctx, -2.5, 0, 5, 13, 2.5);
  ctx.fill();
  ctx.restore();
  // Body leaning forward, sneaky arms up front.
  ctx.save();
  ctx.rotate(0.12);
  rrect(ctx, -10, -34, 20, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = ink;
  ctx.moveTo(6, -28);
  ctx.quadraticCurveTo(15, -26, 15, -33 - step);
  ctx.moveTo(-6, -28);
  ctx.quadraticCurveTo(4, -22, 9, -27 + step);
  ctx.stroke();
  // Head, mask band, hat.
  ctx.beginPath();
  ctx.arc(1, -42, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = C.shadowBand;
  ctx.stroke();
  ctx.fillStyle = C.shadowBand;
  rrect(ctx, -9, -45, 20, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = ink;
  rrect(ctx, -16, -52, 34, 4, 2);
  ctx.fill();
  rrect(ctx, -9, -60, 20, 9, 3);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** A fox, side view facing right. opts: { dir, baby, walk } */
export function drawFox(ctx, x, y, s, t, opts = {}) {
  const k = opts.baby ? 0.62 : 1;
  const w = (opts.walk ?? t) * (opts.baby ? 11 : 8);
  shadow(ctx, x, y, 18 * s * k, 4.5 * s * k);
  begin(ctx, x, y, s * k, opts.dir || 1);
  ctx.translate(0, -Math.abs(Math.sin(w)) * 1.5);

  // Legs (back pair darker).
  const legs = [[-8, 0, true], [8, Math.PI, true], [-5, Math.PI, false], [11, 0, false]];
  for (const [lx, off, back] of legs) {
    const a = Math.sin(w + off) * 0.5;
    ctx.save();
    ctx.translate(lx, -9);
    ctx.rotate(a);
    rrect(ctx, -1.8, 0, 3.6, 9, 1.8);
    ctx.fillStyle = back ? C.foxDark : C.fox;
    ctx.fill();
    ctx.fillStyle = '#3b2418';
    ctx.fillRect(-1.8, 6.5, 3.6, 2.5);
    ctx.restore();
  }
  // Bushy tail with white tip.
  const wag = Math.sin(t * 4) * 0.15;
  ctx.save();
  ctx.translate(-13, -13);
  ctx.rotate(-0.5 + wag);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-8, 8, -24, 2, -22, -6);
  ctx.bezierCurveTo(-18, -12, -6, -6, 0, -3);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -10, -2, 12, C.fox);
  ctx.fill();
  outline(ctx, C.fox, 1.3);
  ball(ctx, -21, -3, 4, C.foxLight, { glossy: false, line: 1 });
  ctx.restore();
  // Body and belly.
  oval(ctx, 0, -13, 14, 7.5, C.fox, { glossy: true });
  ctx.beginPath();
  ctx.ellipse(2, -9.5, 9, 3.2, 0, 0, Math.PI);
  ctx.fillStyle = C.foxLight;
  ctx.fill();
  // Head: ears, cheeks, snout, nose, eye.
  ctx.save();
  ctx.translate(14, -19);
  for (const ex of [-4, 3]) {
    ctx.beginPath();
    ctx.moveTo(ex - 3.5, -4);
    ctx.lineTo(ex, -13);
    ctx.lineTo(ex + 3.5, -4);
    ctx.closePath();
    ctx.fillStyle = C.fox;
    ctx.fill();
    outline(ctx, C.fox, 1.1);
    ctx.beginPath();
    ctx.moveTo(ex - 1.6, -5);
    ctx.lineTo(ex, -10);
    ctx.lineTo(ex + 1.6, -5);
    ctx.fillStyle = C.foxDark;
    ctx.fill();
  }
  ball(ctx, 0, 0, 8, C.fox);
  ctx.beginPath();
  ctx.moveTo(1, 1);
  ctx.quadraticCurveTo(8, -2, 13, 2.5);
  ctx.quadraticCurveTo(8, 7, 1, 6);
  ctx.closePath();
  ctx.fillStyle = C.foxLight;
  ctx.fill();
  outline(ctx, C.foxLight, 1);
  ball(ctx, 13, 2.4, 1.9, '#3b2418', { glossy: false, line: 0.6 });
  const blink = (t + (opts.baby ? 1.3 : 0)) % 3.3 < 0.12 ? 0.2 : 1;
  ctx.fillStyle = '#3b2418';
  ctx.beginPath();
  ctx.ellipse(3, -2, 1.6, 2.2 * blink, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(3.2, -3.4, 0.9, 0.9);
  ctx.restore();
  ctx.restore();
}

/**
 * A helper: same build as the farmer, green shirt, cap instead of straw hat.
 * opts: { dir, sign: on strike (holds up a picket sign), hat: a fancy top
 * hat from a Big Table deal, boss: the Foreman's gold star }
 */
export function drawHelper(ctx, x, y, s, t, opts = {}) {
  if (opts.sleep) return drawSleepingHelper(ctx, x, y, s, t, opts);
  const bob = opts.sign ? Math.abs(Math.sin(t * 4 + 1)) * -1.6 : Math.sin(t * 3 + 1) * 0.8;
  shadow(ctx, x, y, 15 * s, 5 * s);
  begin(ctx, x, y, s * 0.9, opts.dir || 1);
  ctx.translate(0, bob);
  const pants = mix(CANDY.chocolate, '#ffffff', 0.15);
  limb(ctx, -4.5, -15, -4.5, -5, 7, 6, pants);
  limb(ctx, 4.5, -15, 4.5, -5, 7, 6, pants);
  boot(ctx, -4.8, -1, C.boot);
  boot(ctx, 4.8, -1, C.boot);
  limb(ctx, -10, -29, -13.5, -19, 6, 5, C.helperShirt);
  hand(ctx, -14, -16.5, 3.2);
  torso(ctx, -33, -13, 22, 20, C.helperShirt);
  // Belt with a gold buckle.
  rrect(ctx, -10, -16.5, 20, 3, 1);
  ctx.fillStyle = CANDY.darkChocolate;
  ctx.fill();
  rrect(ctx, -2, -17, 4, 4, 1);
  ctx.fillStyle = CANDY.gold;
  ctx.fill();
  // A cream neckerchief.
  ctx.beginPath();
  ctx.moveTo(-6.5, -33);
  ctx.quadraticCurveTo(0, -29.5, 6.5, -33);
  ctx.lineTo(0, -26);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, -31, 6, CANDY.cream);
  ctx.fill();
  outline(ctx, CANDY.cream, 0.8);
  // A sprinkle-tree patch on the chest.
  ball(ctx, 4.5, -23, 2.6, CANDY.bubblegum, { glossy: false, line: 0.6 });
  ctx.fillStyle = CANDY.caramel;
  ctx.fillRect(4, -21, 1, 2.4);
  limb(ctx, 10, -29, 13.5, -19, 6, 5, C.helperShirt);
  hand(ctx, 14, -16.5, 3.2);
  if (opts.boss) {
    // The Foreman's gold star.
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 1.6 : 3.8; ctx.lineTo(-4 + Math.cos(a) * r, -25 + Math.sin(a) * r); }
    ctx.closePath();
    ctx.fillStyle = CANDY.gold;
    ctx.fill();
    outline(ctx, CANDY.gold, 0.7);
  }
  // Brown hair under the cap.
  ctx.fillStyle = CANDY.chocolate;
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(d * 8.8, -44.5, 2.6, 3.6, d * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  head(ctx, 0, -41, 10.5);
  face(ctx, t, 0, -41.5, 1.7);
  ctx.beginPath();
  if (opts.sign) ctx.arc(0, -33.5, 2.6, Math.PI + 0.4, -0.4); // a grumpy frown
  else ctx.arc(0, -36.5, 3, 0.2, Math.PI - 0.2);
  ctx.strokeStyle = '#3b2418';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (opts.hat) {
    // A fancy top hat with a candy band.
    oval(ctx, 0, -48, 13, 3.2, CANDY.licorice, { line: 1.1 });
    rrect(ctx, -8, -66, 16, 18, 2);
    ctx.fillStyle = litFill(ctx, 0, -57, 11, CANDY.licorice);
    ctx.fill();
    outline(ctx, CANDY.licorice, 1.1);
    ctx.fillStyle = CANDY.strawberry;
    ctx.fillRect(-8, -53, 16, 3.5);
    gloss(ctx, -3.5, -62, 2.6, 0.6);
  }
  if (opts.sign) {
    // On strike: a picket sign held up high.
    const sw = Math.sin(t * 4 + 1) * 0.08;
    ctx.save();
    ctx.translate(14, -18);
    ctx.rotate(sw);
    ctx.fillStyle = CANDY.cookie;
    ctx.fillRect(-1.2, -50, 2.4, 50);
    rrect(ctx, -15, -68, 30, 18, 2.5);
    ctx.fillStyle = CANDY.cream;
    ctx.fill();
    outline(ctx, CANDY.cream, 1);
    ctx.fillStyle = CANDY.cherry;
    ctx.font = '800 6.4px "Baloo 2", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.scale(opts.dir || 1, 1); // keep the words readable when facing left
    ctx.fillText('STRIKE!', 0, -59);
    ctx.restore();
  }
  if (opts.hat) { ctx.restore(); return; }
  // Cap with a brim pointing forward.
  ctx.beginPath();
  ctx.moveTo(-10.5, -45);
  ctx.bezierCurveTo(-10.5, -57, 10.5, -57, 10.5, -45);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, -2, -51, 11, EARTH.leafDark);
  ctx.fill();
  volume(ctx, 0, -50, 9);
  outline(ctx, EARTH.leafDark, 1.3);
  ctx.strokeStyle = shade(EARTH.leafDark, 0.25);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -54.2); ctx.lineTo(0, -45.5);
  ctx.moveTo(-5.5, -53); ctx.quadraticCurveTo(-6.5, -49, -5.5, -45.3);
  ctx.moveTo(5.5, -53); ctx.quadraticCurveTo(6.5, -49, 5.5, -45.3);
  ctx.stroke();
  ball(ctx, 0, -54.4, 1.5, EARTH.leafDark, { glossy: false, line: 0.6 });
  ball(ctx, -3, -49.5, 2.2, CANDY.lemon, { glossy: false, line: 0.6 });
  oval(ctx, 9, -45, 8.2, 2.5, EARTH.leafDark, { glossy: true, line: 1.1 });
  ctx.restore();
}

/** A helper fast asleep (8 pm to 6 am): tucked in on a pillow, nightcap on, Zzz. */
export function drawSleepingHelper(ctx, x, y, s, t, opts = {}) {
  const breathe = Math.sin(t * 1.6 + (opts.phase ?? 0)) * 0.8;
  shadow(ctx, x, y, 20 * s, 6 * s);
  begin(ctx, x, y, s * 1.15, opts.dir || 1);
  // Pillow, then the head on it, then a candy-striped blanket over the body.
  oval(ctx, -13, -8, 9, 5.5, CANDY.cream, { glossy: false, line: 1.1 });
  ball(ctx, -12, -13, 8.5, C.skin);
  ctx.strokeStyle = '#3b2418';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  for (const ex of [-15.5, -9]) { ctx.beginPath(); ctx.arc(ex, -13.5, 1.8, 0.15, Math.PI - 0.15); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,130,120,0.45)';
  ctx.beginPath(); ctx.arc(-17, -10.5, 1.8, 0, Math.PI * 2); ctx.arc(-7, -10.5, 1.8, 0, Math.PI * 2); ctx.fill();
  // Nightcap with a pompom.
  ctx.beginPath();
  ctx.moveTo(-20, -16); ctx.quadraticCurveTo(-14, -27, -4, -20); ctx.quadraticCurveTo(-8, -15, -20, -16);
  ctx.fillStyle = C.helperShirt; ctx.fill(); outline(ctx, C.helperShirt, 1);
  ball(ctx, -3, -20, 2.6, CANDY.cream, { glossy: false, line: 0.9 });
  rrect(ctx, -7, -17 - breathe, 28, 15 + breathe, 7);
  ctx.fillStyle = litFill(ctx, 7, -8, 16, CANDY.blueberry);
  ctx.fill();
  outline(ctx, CANDY.blueberry, 1.2);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let k = -5; k < 22; k += 6) ctx.fillRect(k, -19, 2.5, 19);
  ctx.restore();
  // Zzz, drifting up.
  ctx.fillStyle = CANDY.grape;
  ctx.font = '800 10px "Baloo 2", system-ui, sans-serif';
  for (let i = 0; i < 2; i++) {
    const z = (t * 0.5 + i * 0.5 + (opts.phase ?? 0)) % 1;
    ctx.globalAlpha = 1 - z;
    ctx.fillText('z', -8 + z * 10 + i * 3, -26 - z * 16);
  }
  ctx.restore();
}
