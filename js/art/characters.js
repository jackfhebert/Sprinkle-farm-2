// Characters. Art units: 64 = one tile width, origin at the feet, up is -y.
// Each draw function takes (ctx, x, y, s, t, opts) where (x, y) is the
// screen point the character stands on and s is the art scale.
import { CHARACTER as C, EARTH, CANDY } from './palette.js';
import { ball, oval, shadow, outline, litFill, shade, rrect, gloss } from './kit.js';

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
  ctx.fillStyle = '#3b2418';
  ctx.beginPath();
  ctx.ellipse(cx - 4, cy - 1, 1.4, 2 * blink, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 4, cy - 1, 1.4, 2 * blink, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,130,120,0.45)';
  ctx.beginPath();
  ctx.arc(cx - 6.5, cy + 3, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 6.5, cy + 3, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * The farmer: straw hat and pipe are required (the kids said so).
 * opts: { hop: 0..1 hop height, dir: 1 right / -1 left, action: 0..1 tool swing }
 */
export function drawFarmer(ctx, x, y, s, t, opts = {}) {
  const hop = (opts.hop || 0) * 10;
  const bob = Math.sin(t * 3) * 0.8;
  shadow(ctx, x, y, 17 * s * (1 - (opts.hop || 0) * 0.3), 5.5 * s);
  begin(ctx, x, y, s, opts.dir || 1);
  ctx.translate(0, -hop + bob);

  // Boots and legs.
  oval(ctx, -5.5, -2, 5, 3.4, C.boot, { glossy: false, line: 1.2 });
  oval(ctx, 5.5, -2, 5, 3.4, C.boot, { glossy: false, line: 1.2 });
  body(ctx, -9, -14, 7, 12, 3, C.overalls);
  body(ctx, 2, -14, 7, 12, 3, C.overalls);

  // Shirt, then overalls bib on top.
  body(ctx, -12, -34, 24, 18, 8, C.shirt);
  const swing = Math.sin((opts.action || 0) * Math.PI) * 0.9;
  // Arms (sleeves) and hands; the front arm swings for actions.
  ball(ctx, -13.5, -24, 5, C.shirt, { glossy: false });
  ball(ctx, -15, -16.5, 3.4, C.skin, { glossy: false, line: 1.1 });
  ctx.save();
  ctx.translate(13, -27);
  ctx.rotate(-swing);
  ball(ctx, 0.5, 3, 5, C.shirt, { glossy: false });
  ball(ctx, 2, 10.5, 3.4, C.skin, { glossy: false, line: 1.1 });
  ctx.restore();
  body(ctx, -11, -21, 22, 10, 5, C.overalls);
  body(ctx, -7, -29, 14, 12, 3, C.overalls);
  ctx.fillStyle = shade(C.overalls, 0.3);
  ctx.fillRect(-7, -33, 2.2, 6);
  ctx.fillRect(4.8, -33, 2.2, 6);
  ball(ctx, -4.5, -26, 1.4, '#ffd84a', { glossy: false, line: 0.6 });
  ball(ctx, 4.5, -26, 1.4, '#ffd84a', { glossy: false, line: 0.6 });

  // Head.
  ball(ctx, 0, -42, 11, C.skin);
  face(ctx, t, 0, -42);
  // Bushy mustache.
  ctx.fillStyle = '#8a5530';
  ctx.beginPath();
  ctx.ellipse(-2.6, -37.3, 3.4, 1.8, 0.25, 0, Math.PI * 2);
  ctx.ellipse(2.6, -37.3, 3.4, 1.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Pipe: stem from the mouth, bowl with a glowing ember.
  ctx.strokeStyle = C.pipe;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -36);
  ctx.quadraticCurveTo(9, -34, 13, -36);
  ctx.stroke();
  rrect(ctx, 11, -43, 6, 7.5, [1, 1, 3, 3]);
  ctx.fillStyle = litFill(ctx, 14, -40, 5, C.pipe);
  ctx.fill();
  outline(ctx, C.pipe, 1);
  ctx.fillStyle = `rgba(255,${120 + Math.sin(t * 5) * 40},60,0.9)`;
  ctx.fillRect(12, -43.5, 4, 1.5);

  // Straw hat: wide brim, domed crown, red band.
  ctx.beginPath();
  ctx.ellipse(0, -50, 21, 6.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = litFill(ctx, 0, -50, 21, C.straw);
  ctx.fill();
  outline(ctx, C.straw, 1.4);
  ctx.beginPath();
  ctx.moveTo(-11, -50);
  ctx.bezierCurveTo(-11, -64, 11, -64, 11, -50);
  ctx.closePath();
  ctx.fillStyle = litFill(ctx, 0, -55, 11, C.straw);
  ctx.fill();
  outline(ctx, C.straw, 1.4);
  ctx.beginPath();
  ctx.moveTo(-11, -51);
  ctx.bezierCurveTo(-10.5, -55, 10.5, -55, 11, -51);
  ctx.lineTo(11, -50);
  ctx.bezierCurveTo(10, -47.5, -10, -47.5, -11, -50);
  ctx.fillStyle = C.hatBand;
  ctx.fill();
  // Straw weave marks.
  ctx.strokeStyle = shade(C.straw, 0.25);
  ctx.lineWidth = 0.7;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 3.5, -56);
    ctx.lineTo(i * 4, -59.5 + Math.abs(i) * 0.8);
    ctx.stroke();
  }
  gloss(ctx, 0, -56, 10, 0.5);

  // Pipe smoke puffs drift up and fade.
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.55 + i / 3) % 1;
    const px = 15 + Math.sin(ph * 6 + i) * 2.5 + ph * 5;
    const py = -46 - ph * 22;
    ctx.fillStyle = `rgba(255,255,255,${(1 - ph) * 0.75})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.8 + ph * 4, 0, Math.PI * 2);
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
  oval(ctx, -5, -2, 4.5, 3.2, C.boot, { glossy: false, line: 1.2 });
  oval(ctx, 5, -2, 4.5, 3.2, C.boot, { glossy: false, line: 1.2 });
  body(ctx, -8.5, -14, 7, 12, 3, '#6b5a4a');
  body(ctx, 1.5, -14, 7, 12, 3, '#6b5a4a');
  body(ctx, -11, -33, 22, 21, 8, C.helperShirt);
  ball(ctx, -13, -23, 4.5, C.helperShirt, { glossy: false });
  ball(ctx, 13, -23, 4.5, C.helperShirt, { glossy: false });
  ball(ctx, -14, -16.5, 3.2, C.skin, { glossy: false, line: 1.1 });
  ball(ctx, 14, -16.5, 3.2, C.skin, { glossy: false, line: 1.1 });
  if (opts.boss) {
    // The Foreman's gold star.
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 1.6 : 3.8; ctx.lineTo(-4 + Math.cos(a) * r, -25 + Math.sin(a) * r); }
    ctx.closePath();
    ctx.fillStyle = CANDY.gold;
    ctx.fill();
    outline(ctx, CANDY.gold, 0.7);
  }
  ball(ctx, 0, -41, 10.5, C.skin);
  face(ctx, t, 0, -41, 1.7);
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
  ctx.fillStyle = litFill(ctx, 0, -50, 10, EARTH.leafDark);
  ctx.fill();
  outline(ctx, EARTH.leafDark, 1.3);
  oval(ctx, 9, -45, 8, 2.4, EARTH.leafDark, { glossy: false, line: 1.1 });
  ctx.restore();
}

/** A helper fast asleep (7 pm to 6 am): tucked in on a pillow, nightcap on, Zzz. */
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
