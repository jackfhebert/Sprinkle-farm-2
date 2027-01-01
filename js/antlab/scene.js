// Sugar Ants: drawing. The board is a patch of farm seen from above: a
// cookie-crumb path from the anthill to the candy basket across the grass,
// candy towers on the tiles beside it, and little round ants marching.
// Style (PRD §8.0): palette colours only, light from the top-left, darker
// outlines, soft shadows.
import * as R from './round.js';
import { FLAT, tool } from './bigboard.js';
import { CANDY, CHARACTER, EARTH, SPRINKLES } from '../art/palette.js';
import { ball, oval, outline, shade, mix, sparkle, hash, shadow, sprinkle, gloss, tube, rrect, poly } from '../art/kit.js';
import { eyes } from '../art/disasters.js';
import { drawRound } from './roundworld.js';
import { zoneAt } from './plain.js';
import { PLACES, drawSwapOver, drawSwapUnder, drawWayIn, drawWayOut, placeBit, plainOpts, swapThings, tintOf } from './swapart.js';
import { drawRings } from './ringworld.js';
import { seat } from './orbit.js';
import { drawBeam, drawBee, drawBench, drawBlob, drawBridges, drawChest, drawCourier, drawDecoy, drawHeadlamp, drawStampCount, drawThrone, drawDust, drawMailway, drawKnight, drawNetFx, drawStamp, drawWall, drawZs, truceTower } from './truceart.js';
import { drawCane, drawCape, drawDadFinery, drawEmperorFinery, drawHaHa, drawWasp } from './royalart.js';
import { zipping } from './royals.js';
import { drawBarn, drawBurrow, drawCord, drawCritter, drawFog, drawGoods, drawMoonlight, drawMud, drawPaws, drawPeeyew, drawPerch, drawRunner, drawSpotBeam, drawStink, drawStitches, drawTricks, nightTower } from './nightart.js';
import { runnerAt, stunk } from './night.js';
import { drawBoat, drawReefGate, drawRubberRing, drawSeaBoard, drawSeaOver, drawSunk, drawSwimmer, isBag, seaThings, seaTower } from './tideart.js';
import { COSY, FLOATS, RAFT, raftAt, raftPoint } from './tide.js';
import { SEA } from '../art/sea.js';
import { DROP_COLORS, HUE, HUE_NAME, drawDropBoard, drawDropOver, drawMicrobe, drawStraw, drawWays, dropRound, dropThings, dropTower, microbeOpts } from './dropart.js';
import { PAPER_COLORS, drawDoodle, drawHole, drawPageBoard, drawPageOver, drawRook, faded, pageRound, pageThings, pageTower, paperOpts } from './paperart.js';
import { DREAM_COLORS, PALS, dreamThings, dreamTower, drawGate, drawNightBoard, drawNightOver, drawSleeper, lendAnts, nightRound, sleepOver } from './dreamart.js';
import { asleep } from './dream.js';
import { SONG_COLORS, drawPlayer, drawSongBoard, drawSongOver, drawStageDoor, flung, lendPlayers, songOn, songOpts, songRound, songThings, songTower } from './songart.js';
import { FEAST_COLORS, STAR_OF, cousinOn, cousinOpts, drawCousin, drawFeastBoard, drawFeastOver, drawTent, feastRound, feastThings, feastTower, partyHat, topCake } from './picnicart.js';
import { PAD, TEAMS, seatAt, seatNear } from './picnic.js';
import { cellIn, mid } from './layout.js';
import { phase as beatPhase } from './song.js';
import { POD_COLORS, drawFlyer, drawSkyBoard, drawSkyOver, onBack, podRound, podThings, podTower } from './podart.js';
import { TOY_COLORS, drawToy, drawToyBoard, drawToyOver, drawToybox, toyOpts, toyRound, toyThings, toyTower } from './toyart.js';
import { GLIDE_SECS, NET_WIDE } from './truce.js';
import { chests, skipHeight } from './court.js';
import { canDecoy, DECOY_COST } from './tribunal.js';
import { courierAt, DUST_WIDE, sneezing } from './pollen.js';
import { drawHive } from '../hivelab/scene.js';
import { PITCH_MAX, PITCH_MIN } from './globe.js';
import { XMAS_COLORS, drawGift } from './xmasart.js';
import { drawUnder, pickCell, FOLD_SECS, TIP_SECS } from './under.js';

const TAU = Math.PI * 2;
/** What a cross shopkeeper says (bazaar.js). */
const FUSSES = { wrong: 'Wrong stall!', clump: 'CRASH!', hiccup: 'What a BURP!', bumped: 'Ow! Be nice!', whole: 'Still stuck!', plop: 'Plop!', closed: 'We\'re shut!', flat: 'Pffft...', helmet: 'My helmet!', achoo: 'So dizzy!' };
export const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const ANT_COLOR = {
  ...TOY_COLORS,
  ...DROP_COLORS,
  ...PAPER_COLORS,
  ...DREAM_COLORS,
  ...POD_COLORS,
  ...SONG_COLORS,
  ...FEAST_COLORS,
  ...XMAS_COLORS,
  barnacle: EARTH.stone, kelpbee: CANDY.lime, gull: '#ffffff', bubblesub: CANDY.sky, jellyfish: CANDY.sky, kelpdigger: EARTH.leaf, crab: CANDY.cherry, admiral: CANDY.blueberry,
  fox: CHARACTER.fox, raccoon: EARTH.stone, skunk: CANDY.licorice, possum: EARTH.stone, owl: EARTH.bark, crow: CHARACTER.shadowBand, bat: CANDY.grape,
  snail: CANDY.peanut, worker: CANDY.chocolate, runner: CANDY.cherry, soldier: CANDY.grape, queen: CANDY.strawberry, fire: CANDY.tangerine, flyer: CANDY.sky, jelly: CANDY.lime, bean: CANDY.bubblegum,
  tiny: CANDY.caramel, leaf: CANDY.chocolate, digger: EARTH.soil, sneaky: CANDY.blueberry, hopper: CANDY.lime, beetle: CANDY.blueberry, king: CANDY.berryRed,
  unfinished: CANDY.grape, emperor: CANDY.chocolate, wasp: CANDY.tangerine, waspqueen: CANDY.gold, kingdad: CANDY.peanut, bigemp: CANDY.grape,
  scout: CANDY.mint, builder: CANDY.lemon, ladder: CANDY.peanut, ram: CANDY.chocolate, catapult: CANDY.chocolate,
  balloon: CANDY.tangerine, coat: CANDY.peanut, band: CANDY.cherry, snowball: CANDY.sky, bee: CANDY.lemon, judge: CANDY.tangerine, bomber: CANDY.bubblegum, drone: CANDY.gold, tow: CANDY.lemon, moth: CANDY.grape, syrup: CANDY.bubblegum,
};
/** How each place looks: two tile colours (a checker), and the edge. */
export const THEMES = {
  grass: [EARTH.grass, mix(EARTH.grass, EARTH.grassLight, 0.45), shade(EARTH.grass, 0.25)],
  blanket: [mix(CANDY.cherry, '#ffffff', 0.25), CANDY.cream, CANDY.berryRed],
  kitchen: [CANDY.cream, mix(CANDY.sky, '#ffffff', 0.45), shade(CANDY.sky, 0.3)],
  belt: [CANDY.cream, mix(CANDY.mint, '#ffffff', 0.5), shade(CANDY.mint, 0.3)],
  sand: [CANDY.peanut, mix(CANDY.peanut, CANDY.vanilla, 0.5), CANDY.caramel],
  ...PLACES,
  snow: ['#ffffff', mix(CANDY.sky, '#ffffff', 0.75), mix(CANDY.sky, '#ffffff', 0.3)],
  rain: [shade(EARTH.grass, 0.12), mix(EARTH.grass, CANDY.sky, 0.2), shade(EARTH.grass, 0.35)],
  night: [shade(EARTH.grass, 0.1), mix(EARTH.grass, EARTH.grassLight, 0.3), shade(EARTH.grass, 0.35)],
};
export const CANDY_COLORS = [CANDY.cherry, CANDY.lime, CANDY.lemon, CANDY.grape, CANDY.tangerine, CANDY.sky];

/**
 * An ant at (x, y) facing angle a, radius r (its belly). t walks the legs;
 * carry: candies on its back; hit 0..1 just bonked.
 */
export function drawAnt(ctx, x, y, a, r, kind, t, opts = {}) {
  const c = ANT_COLOR[kind] ?? CANDY.chocolate;
  const k = r / 11;
  if (R.ANTS[kind]?.crew) { const at = drawCritter(ctx, x, y, a, r, kind, t, opts); if (opts.carry) for (let i = 0; i < opts.carry; i++) drawGoods(ctx, at.x + i * 7, at.y - i * 5, 0.9, opts); return; }
  if (R.ANTS[kind]?.xmas) { ctx.save(); ctx.translate(x, y + r); drawGift(ctx, r * 0.72, kind, t, { ...opts, hx: Math.cos(a) }); ctx.restore(); return; }
  if (R.ANTS[kind]?.pod) { drawFlyer(ctx, x, y, a, r, kind, t, opts); return; }
  if (R.ANTS[kind]?.song || R.ANTS[kind]?.feast) { const at = (R.ANTS[kind].song ? drawPlayer : drawCousin)(ctx, x, y, a, r, kind, t, opts); for (let i = 0; i < (opts.carry ?? 0); i++) gumdrop(ctx, at.x - 6 + i * 9, at.y - i * 4, 6.5, CANDY_COLORS[((opts.id ?? 0) + i) % CANDY_COLORS.length]); return; }
  if (R.ANTS[kind]?.dream) {
    const who = PALS[(opts.id ?? 0) % PALS.length]; if (kind === 'pal') drawAnt(ctx, x, y, a, r, who, t, { id: opts.id, painted: 'r' }); else drawSleeper(ctx, x, y, a, r, kind, t, opts);
    for (let i = 0; i < (opts.carry ?? 0); i++) gumdrop(ctx, x - 15 + i * 8, y - r * 0.6 - i * 5, 6.5, CANDY_COLORS[((opts.id ?? 0) + i) % CANDY_COLORS.length]); return;
  }
  if (R.ANTS[kind]?.paper) { drawDoodle(ctx, x, y, a, r, kind, t, opts); for (let i = 0; i < (opts.carry ?? 0); i++) gumdrop(ctx, x + i * 8, y - r - 8 - i * 5 - (opts.up ? 26 : 0), 6.5, CANDY_COLORS[((opts.id ?? 0) + i) % CANDY_COLORS.length]); return; }
  if (R.ANTS[kind]?.drop) { drawMicrobe(ctx, x, y, r, kind, t, opts); return; }
  if (R.ANTS[kind]?.toy) { const at = drawToy(ctx, x, y, a, r, kind, t, opts); for (let i = 0; i < (opts.carry ?? 0); i++) gumdrop(ctx, at.x + i * 8, at.y - i * 5, 6.5, CANDY_COLORS[((opts.id ?? 0) + i) % CANDY_COLORS.length]); return; }
  if (R.ANTS[kind]?.sea) { const at = drawSwimmer(ctx, x, y, a, r, kind, t, opts); for (let i = 0; i < (opts.carry ?? 0); i++) gumdrop(ctx, at.x + i * 8, at.y - i * 5, 6.5, CANDY_COLORS[((opts.id ?? 0) + i) % CANDY_COLORS.length]); return; }
  if (kind === 'wasp' || kind === 'waspqueen') { carried(ctx, x, y - drawWasp(ctx, x, y, a, r, t, { ...opts, kind }), a, k, opts); return; }
  if (R.ANTS[kind]?.wings) { carried(ctx, x, y - drawBee(ctx, x, y, a, r, t, { wax: 1, ...opts, kind, judge: kind === 'judge' }), a, k, opts); return; }
  if (kind === 'syrup') { drawBlob(ctx, x, y, r, t, opts.hit); carried(ctx, x, y, a, k, opts); return; }
  const fly = R.ANTS[kind]?.fly;
  shadow(ctx, x + 2 * k, y + (fly ? 14 : 4) * k, (fly ? 11 : 16) * k, (fly ? 5 : 8) * k, fly ? 0.15 : 0.22);
  if (fly) y -= 16 * k + Math.sin(t * 7) * 2 * k;
  if (kind === 'hopper') y -= Math.abs(Math.sin(t * 7)) * 9 * k;
  ctx.save();
  if (kind === 'sneaky') ctx.globalAlpha *= 0.55;
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(k, k);
  if (kind === 'unfinished') {
    unfinishedAnt(ctx, c, a, t, x, opts);
    ctx.restore();
    carried(ctx, x, y, a, k, opts);
    return;
  }
  if (kind === 'bigemp') drawCape(ctx, t);
  if (kind === 'kingdad') drawCane(ctx, t);
  // Six legs, stepping.
  ctx.strokeStyle = shade(c, 0.35);
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const sw = Math.sin(t * 16 + i * 2.1) * 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-1 + (i - 1) * 4, 0);
      ctx.lineTo(-1 + (i - 1) * 6 + sw * side, side * 11);
      ctx.stroke();
    }
  }
  if (fly) {
    // Two pairs of see-through wings, flapping.
    const flap = 0.55 + Math.abs(Math.sin(t * 30)) * 0.6;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.strokeStyle = rgba(CANDY.sky, 0.9);
    ctx.lineWidth = 1;
    for (const side of [-1, 1]) for (const [dx, len] of [[-1, 15], [-6, 11]]) {
      ctx.beginPath(); ctx.ellipse(dx - 2, side * len * 0.55 * flap, len * 0.45, len * 0.6 * flap, side * 0.5, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  // Abdomen, thorax, head (head forward along +x).
  oval(ctx, -10, 0, 8.5, 7, c, { line: 1.3 });
  ball(ctx, 0, 0, 4.6, c, { glossy: false, line: 1.2 });
  ball(ctx, 8.5, 0, 6.2, c, { line: 1.3 });
  // Antennae.
  ctx.strokeStyle = shade(c, 0.35);
  ctx.lineWidth = 1.3;
  for (const side of [-1, 1]) {
    const wig = Math.sin(t * 6 + side) * 1.5;
    ctx.beginPath();
    ctx.moveTo(12, side * 2.5);
    ctx.quadraticCurveTo(17, side * (5 + wig), 19, side * (8 + wig));
    ctx.stroke();
    ball(ctx, 19, side * (8 + wig), 1.4, CANDY.lemon, { glossy: false, line: 0.6 });
  }
  // A face that looks up at you, whatever way it walks.
  ctx.save();
  ctx.translate(9.5, 0);
  ctx.rotate(-a);
  if (opts.hit > 0) {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 0.9;
    for (const dx of [-2.2, 2.2]) { ctx.beginPath(); ctx.arc(dx, -1, 1.3, 0, 4.6); ctx.stroke(); }
  } else {
    eyes(ctx, 0, -1, 2.2, 1.6, t + x * 0.01);
  }
  ctx.restore();
  if (kind === 'jelly' || kind === 'bean') {
    // Wobbly jelly: a big shine and a few sugar crystals.
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-12, -3, 3.5, 2, -0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [sx, sy] of [[-8, 3], [-13, 1], [-6, -2]]) ctx.fillRect(sx, sy, 1.4, 1.4);
  }
  if (kind === 'fire') {
    // A flickery flame tuft on its back end, and little candy jaws.
    const f = Math.sin(t * 20) * 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, -4); ctx.quadraticCurveTo(-24 - f, -2, -26, 0); ctx.quadraticCurveTo(-24 + f, 2, -16, 4); ctx.closePath();
    ctx.fillStyle = CANDY.lemon; ctx.fill(); outline(ctx, CANDY.toffee, 0.8);
    ctx.beginPath();
    ctx.moveTo(-17, -2); ctx.quadraticCurveTo(-21, 0, -17, 2); ctx.closePath();
    ctx.fillStyle = CANDY.cherry; ctx.fill();
    const open = opts.chew ? Math.abs(Math.sin(t * 14)) * 3 : 0.6;
    ctx.strokeStyle = CANDY.berryRed; ctx.lineWidth = 1.6;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(13.5, side * 2); ctx.quadraticCurveTo(17.5, side * (3 + open), 16, side * (0.5 + open * 0.3)); ctx.stroke(); }
  }
  if (kind === 'beetle') {
    // A round shiny candy shell over its back.
    oval(ctx, -5, 0, 13, 10, CANDY.blueberry, { line: 1.4 });
    ctx.strokeStyle = shade(CANDY.blueberry, 0.4); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(7, 0); ctx.stroke();
    for (const [sx, sy] of [[-9, -5], [-2, 4], [-12, 4]]) ball(ctx, sx, sy, 1.6, CANDY.lemon, { glossy: false, line: 0.5 });
  }
  if (kind === 'digger') {
    // A little candy-cane spade on its back, and muddy feet.
    ctx.strokeStyle = CANDY.cherry; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-4, 4); ctx.stroke();
    ctx.fillStyle = EARTH.stone;
    ctx.beginPath(); ctx.ellipse(-17, -7, 3.2, 2.2, 0.7, 0, TAU); ctx.fill(); outline(ctx, EARTH.stone, 0.8);
  }
  if (kind === 'sneaky') {
    // A little mask over its eyes.
    ctx.fillStyle = rgba(CANDY.licorice, 0.85);
    ctx.beginPath(); ctx.ellipse(9.5, 0, 3, 6.8, 0, 0, TAU); ctx.fill();
  }
  if (kind === 'leaf' && (opts.shield ?? 3) > 0) {
    // A big green leaf held up like an umbrella (smaller as it gets hit).
    const L = 8 + (opts.shield ?? 3) * 3;
    ctx.save(); ctx.rotate(-0.4);
    ctx.beginPath(); ctx.moveTo(-L * 0.9, 0); ctx.quadraticCurveTo(0, -L * 0.75, L * 0.6, 0); ctx.quadraticCurveTo(0, L * 0.75, -L * 0.9, 0);
    ctx.fillStyle = EARTH.leaf; ctx.fill(); outline(ctx, EARTH.leaf, 1.1);
    ctx.strokeStyle = shade(EARTH.leaf, 0.3); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-L * 0.8, 0); ctx.lineTo(L * 0.5, 0); ctx.stroke();
    ctx.restore();
  }
  if (kind === 'king') { // the Giant Ant: a champion's belt (only Queens and the King wear crowns)
    ctx.strokeStyle = CANDY.gold; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-10, -6.6); ctx.quadraticCurveTo(-7.5, 0, -10, 6.6); ctx.stroke();
    ball(ctx, -8.7, 0, 3, CANDY.lemon, { line: 0.7 });
  }
  if (kind === 'hopper') { // little springs on its feet
    ctx.strokeStyle = CANDY.strawberry; ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) for (const x of [-7, 5]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(x + (i % 2 ? 2 : -2), side * (9 + i)); ctx.stroke(); }
  }
  if (kind === 'bigemp' || kind === 'kingdad') { ctx.save(); ctx.translate(8.5, 0); ctx.rotate(-a); if (kind === 'bigemp') drawEmperorFinery(ctx, t, opts.blowing); else drawDadFinery(ctx, t, opts.joking); ctx.restore(); }
  if (kind === 'queen' || kind === 'emperor') {
    // A little gold crown on her head.
    ctx.save();
    ctx.translate(8.5, 0);
    ctx.rotate(-a);
    ctx.beginPath();
    ctx.moveTo(-5, -4); ctx.lineTo(-5, -10); ctx.lineTo(-2.5, -7); ctx.lineTo(0, -11); ctx.lineTo(2.5, -7); ctx.lineTo(5, -10); ctx.lineTo(5, -4); ctx.closePath();
    ctx.fillStyle = CANDY.gold; ctx.fill(); outline(ctx, CANDY.gold, 1);
    ball(ctx, 0, -6, 1.2, CANDY.cherry, { glossy: false, line: 0.5 });
    ctx.restore();
  }
  ctx.restore();
  carried(ctx, x, y, a, k, opts);
  if (opts.coffee) coffeeMug(ctx, x + Math.cos(a) * 16 * k, y + Math.sin(a) * 16 * k - (opts.sipping ? 12 : 6) * k, 5 * k, t, opts.sipping);
}

/** The King Ant's coffee: a cream mug, steaming (more while he sips). */
function coffeeMug(ctx, x, y, u, t, sipping) {
  shadow(ctx, x + u * 0.3, y + u * 1.3, u * 1.1, u * 0.4, 0.18);
  // Handle, then the mug, then the coffee on top.
  ctx.strokeStyle = shade(CANDY.cream, 0.35); ctx.lineWidth = u * 0.35;
  ctx.beginPath(); ctx.arc(x + u * 1.05, y + u * 0.1, u * 0.5, -1.3, 1.3); ctx.stroke();
  rrect(ctx, x - u, y - u, u * 2, u * 2.1, u * 0.45);
  ctx.fillStyle = CANDY.cream; ctx.fill(); outline(ctx, CANDY.cream, u * 0.18);
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x - u * 0.7, y - u * 0.6, u * 0.3, u * 1.1);
  ctx.beginPath(); ctx.ellipse(x, y - u * 0.8, u * 0.8, u * 0.28, 0, 0, TAU);
  ctx.fillStyle = CANDY.chocolate; ctx.fill();
  // Steam.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = u * 0.22; ctx.lineCap = 'round';
  for (let i = 0; i < (sipping ? 3 : 2); i++) {
    const sx = x - u * 0.4 + i * u * 0.45, rise = ((t * 0.9 + i * 0.37) % 1);
    ctx.globalAlpha = 1 - rise;
    ctx.beginPath(); ctx.moveTo(sx, y - u * 1.2 - rise * u * 1.5);
    ctx.quadraticCurveTo(sx + u * 0.4 * Math.sin(t * 4 + i), y - u * 1.9 - rise * u * 1.5, sx, y - u * 2.6 - rise * u * 1.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Candy an ant dropped, waiting on the ground (a soft glow, so you spot it). */
export function looseCandy(ctx, x, y, l, t) {
  const glow = 0.35 + 0.2 * Math.sin(t * 5 + l.id);
  ctx.fillStyle = rgba(CANDY.lemon, glow); ctx.beginPath(); ctx.ellipse(x, y + 2, 17, 9, 0, 0, TAU); ctx.fill();
  shadow(ctx, x + 1, y + 5, 10, 4, 0.25);
  for (let i = 0; i < Math.min(3, l.n); i++) gumdrop(ctx, x + (i - (Math.min(3, l.n) - 1) / 2) * 11, y - 2 - Math.abs(Math.sin(t * 3 + l.id + i)) * 2, 7.5, CANDY_COLORS[(l.id + i) % CANDY_COLORS.length]);
}

/** Candies carried on an ant's back (drawn upright, over the body). */
function carried(ctx, x, y, a, k, opts) {
  for (let i = 0; i < (opts.carry ?? 0); i++) {
    const cx = x - Math.cos(a) * (9 - i * 6) * k, cy = y - Math.sin(a) * (9 - i * 6) * k - 6 * k;
    gumdrop(ctx, cx, cy, 6 * k, CANDY_COLORS[(opts.id + i) % CANDY_COLORS.length]);
  }
}

/**
 * An unfinished ant: a pencil sketch only partly coloured in. Its front is
 * done (head, a bit of colour, one antenna, legs down one side); its back is
 * still a dashed outline on plain paper with a few pencil scribbles, and the
 * other legs and antenna are only dotted in. Now and then it stops and a
 * little pencil pops out to draw in a bit more (opts.doodling).
 */
function unfinishedAnt(ctx, c, a, t, x, opts) {
  const pencil = shade(CANDY.licorice, 0);
  ctx.lineCap = 'round';
  // Legs down one side, stepping; the other side only dotted in.
  for (let i = 0; i < 3; i++) {
    const sw = Math.sin(t * 16 + i * 2.1) * 3;
    ctx.strokeStyle = shade(c, 0.35); ctx.lineWidth = 1.8; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(-1 + (i - 1) * 4, 0); ctx.lineTo(-1 + (i - 1) * 6 + sw, 11); ctx.stroke();
    ctx.strokeStyle = rgba(pencil, 0.45); ctx.lineWidth = 1; ctx.setLineDash([1.5, 2]);
    ctx.beginPath(); ctx.moveTo(-1 + (i - 1) * 4, 0); ctx.lineTo(-1 + (i - 1) * 6, -10); ctx.stroke();
  }
  // The back end: plain paper, a dashed outline and some scribbles.
  ctx.beginPath(); ctx.ellipse(-10, 0, 8.5, 7, 0, 0, TAU);
  ctx.fillStyle = CANDY.cream; ctx.fill();
  ctx.strokeStyle = rgba(pencil, 0.7); ctx.lineWidth = 1.1; ctx.setLineDash([2.5, 2]); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = rgba(c, 0.55); ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) { ctx.moveTo(-6 - i * 2.2, -3.5 + i * 0.4); ctx.lineTo(-4 - i * 2.2, 2.5 + i * 0.3); }
  ctx.stroke();
  // The middle: coloured in, but only half way (with a wobbly edge).
  ball(ctx, 0, 0, 4.6, CANDY.cream, { glossy: false, line: 1 });
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, TAU); ctx.clip();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.moveTo(0.5, -5); ctx.lineTo(-0.8, -2); ctx.lineTo(0.6, 0.5); ctx.lineTo(-0.6, 3); ctx.lineTo(0.5, 5); ctx.lineTo(5, 5); ctx.lineTo(5, -5); ctx.closePath(); ctx.fill();
  ctx.restore();
  // The head: all done.
  ball(ctx, 8.5, 0, 6.2, c, { line: 1.3 });
  // One antenna; the other is only dotted in.
  const wig = Math.sin(t * 6) * 1.5;
  ctx.strokeStyle = shade(c, 0.35); ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(12, 2.5); ctx.quadraticCurveTo(17, 5 + wig, 19, 8 + wig); ctx.stroke();
  ball(ctx, 19, 8 + wig, 1.4, CANDY.lemon, { glossy: false, line: 0.6 });
  ctx.strokeStyle = rgba(pencil, 0.45); ctx.lineWidth = 1; ctx.setLineDash([1.5, 2]);
  ctx.beginPath(); ctx.moveTo(12, -2.5); ctx.quadraticCurveTo(17, -5, 19, -8); ctx.stroke();
  ctx.setLineDash([]);
  // Its face looks up at you: one eye drawn, the other just a circle.
  ctx.save();
  ctx.translate(9.5, 0);
  ctx.rotate(-a);
  if (opts.hit > 0) {
    ctx.strokeStyle = CANDY.licorice; ctx.lineWidth = 0.9;
    for (const dx of [-2.2, 2.2]) { ctx.beginPath(); ctx.arc(dx, -1, 1.3, 0, 4.6); ctx.stroke(); }
  } else {
    eyes(ctx, 2.2, -1, 2.2, 1.6, t + x * 0.01);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = rgba(pencil, 0.6); ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(-2.2, -1, 1.7, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (opts.doodling) {
    // A little pencil, busily drawing in a bit more.
    const bob = Math.sin(t * 22) * 1.5;
    ctx.save();
    ctx.translate(-10 + bob, -9);
    ctx.rotate(-a + 0.6);
    ctx.fillStyle = CANDY.lemon; ctx.fillRect(-2, -12, 4, 9); outline(ctx, CANDY.lemon, 0.6);
    ctx.fillStyle = CANDY.strawberry; ctx.fillRect(-2, -15, 4, 3);
    ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(2, -3); ctx.lineTo(0, 1); ctx.closePath();
    ctx.fillStyle = CANDY.peanut; ctx.fill();
    ctx.fillStyle = CANDY.licorice; ctx.beginPath(); ctx.arc(0, 0.4, 0.7, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

/** A little gumdrop candy. */
export function gumdrop(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.6);
  ctx.quadraticCurveTo(x - r, y - r, x, y - r * 1.05);
  ctx.quadraticCurveTo(x + r, y - r, x + r, y + r * 0.6);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  outline(ctx, color, Math.max(0.8, r * 0.16));
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - r * 0.4 + i * r * 0.4, y - r * 0.2 + (i % 2) * r * 0.3, r * 0.1, 0, TAU); ctx.fill(); }
  gloss(ctx, x - r * 0.3, y - r * 0.5, r * 0.7, 0.6);
}

/** A tower on its tile (centre x, y, tile size s), aiming at angle aim. */
export function drawTower(ctx, kind, x, y, s, t, opts = {}) {
  const k = s / R.TILE;
  if (STAR_OF[kind]) { drawTower(ctx, STAR_OF[kind], x, y, s, t, { ...opts, tw: { hue: 'r', at: 'small', way: 0, ...opts.tw } }); partyHat(ctx, x + 15 * k, y - 17 * k, opts.tw?.id ?? 0, opts.level, k); return; } // (an All-Star: an old favourite in a party hat)
  const level = opts.level ?? 1;
  const chewed = opts.chewed ?? 0;
  if (opts.tw && faded(opts.tw)) { // (no colour in it just now: paper.js)
    ctx.save(); ctx.globalAlpha = 0.9; oval(ctx, x, y - 4 * k, 24 * k, 26 * k, '#ffffff', { glossy: false, line: 1.4 * k }); ctx.globalAlpha = 0.34; drawTower(ctx, kind, x, y, s, t, { ...opts, tw: { ...opts.tw, white: 0, smudged: false, unfinished: false } }); ctx.restore(); return;
  }
  if (kind === 'jawbreaker') return jawbreaker(ctx, x, y, k, level, opts.uses ?? R.towerStats('jawbreaker', level).uses, t);
  if (chewed > 0) x += Math.sin(t * 40) * 1.5 * k;
  if (kind === 'wafer') return waferWall(ctx, x, y, k, level, chewed);
  if (!opts.deep) shadow(ctx, x + 3 * k, y + 14 * k, 22 * k, 9 * k, 0.25);
  // A round cookie pad.
  if (!FLAT.has(kind) && !FLOATS.has(kind) && !['chime', 'rod', 'cushion'].includes(kind)) oval(ctx, x, y + 10 * k, 22 * k, 11 * k, CANDY.cookie, { glossy: false, line: 1.4 * k });
  ctx.fillStyle = rgba(CANDY.chocolate, 0.5);
  if (!FLAT.has(kind) && !FLOATS.has(kind) && !['chime', 'rod', 'cushion'].includes(kind)) for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 3) - 0.5) * 30 * k, y + 10 * k + (hash(i, 5) - 0.5) * 12 * k, 1.8 * k, 0, TAU); ctx.fill(); }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  if (feastTower(ctx, kind, t, opts)) { /* (at the picnic: picnicart.js) */ } else if (songTower(ctx, kind, t, opts)) { /* (on stage: songart.js) */ } else if (podTower(ctx, kind, t, opts)) { /* (up in the clouds: podart.js) */ } else if (dreamTower(ctx, kind, t, opts)) { /* (for waking people up: dreamart.js) */ } else if (pageTower(ctx, kind, t, opts)) { /* (out of the pencil case: paperart.js) */ } else if (dropTower(ctx, kind, t, opts)) { /* (a stall at the Bazaar: dropart.js) */ } else if (toyTower(ctx, kind, t, opts)) { /* (out of the toybox: toyart.js) */ } else if (seaTower(ctx, kind, t, opts)) { /* (a seaside tower: tideart.js) */ } else if (nightTower(ctx, kind, t, opts)) { /* (a Night Shift tower: nightart.js) */ } else if (kind === 'lollipop') {
    const lean = Math.cos(opts.aim ?? 0) * 0.25;
    ctx.rotate(lean);
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -12); }, CANDY.cream, 3.4);
    ball(ctx, 0, -18, 11, [CANDY.strawberry, CANDY.sky, CANDY.lemon][level - 1], { line: 1.4 });
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -18, 10.5, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) { const aa = i * 0.45 + t * 2, rr = i * 0.27; ctx.lineTo(Math.cos(aa) * rr, -18 + Math.sin(aa) * rr); }
    ctx.stroke();
    ctx.restore();
    gloss(ctx, -4, -23, 8, 0.6);
  } else if (kind === 'fizzer') {
    const shake = opts.recoil > 0 ? Math.sin(opts.recoil * 40) * 1.5 : 0;
    ctx.translate(shake, 0);
    const glass = [CANDY.mint, CANDY.lime, CANDY.sky][level - 1];
    ctx.beginPath();
    ctx.moveTo(-9, 10); ctx.lineTo(-9, -8); ctx.quadraticCurveTo(-9, -14, -4, -17); ctx.lineTo(-4, -24); ctx.lineTo(4, -24); ctx.lineTo(4, -17); ctx.quadraticCurveTo(9, -14, 9, -8); ctx.lineTo(9, 10); ctx.closePath();
    ctx.fillStyle = glass; ctx.fill(); outline(ctx, glass, 1.4);
    rrect(ctx, -9, -4, 18, 8, 2); ctx.fillStyle = CANDY.cherry; ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 6px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FIZZ', 0, 0.5);
    ball(ctx, 0, -25, 4.5, CANDY.cherry, { glossy: false, line: 1 });
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 4; i++) { const b = (t * 0.8 + i / 4) % 1; ctx.beginPath(); ctx.arc(-3 + (i % 2) * 6, 8 - b * 18, 1.3, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-7, -12, 2.5, 20);
  } else if (kind === 'caramel') {
    // A chocolate pot brimming with caramel, dripping down the sides.
    oval(ctx, 0, 2, 15, 12, CANDY.chocolate, { glossy: false, line: 1.4 });
    oval(ctx, 0, -7, 13, 5, [CANDY.caramel, CANDY.toffee, CANDY.gold][level - 1], { glossy: false, line: 1.1 });
    ctx.fillStyle = CANDY.caramel;
    for (const dx of [-8, 1, 8]) { rrect(ctx, dx - 1.8, -6, 3.6, 6 + (dx === 1 ? 5 : 2) + Math.sin(t * 2 + dx) * 1.2, 1.8); ctx.fill(); }
    gloss(ctx, -5, -8, 6, 0.6);
  } else if (kind === 'fan') {
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -12); }, CANDY.cream, 3.4);
    ctx.save();
    ctx.translate(0, -16);
    ctx.rotate(t * (4 + level * 2));
    for (let i = 0; i < 4; i++) {
      ctx.rotate(TAU / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -3, 12, -13); ctx.quadraticCurveTo(4, -9, 0, 0);
      ctx.fillStyle = i % 2 ? CANDY.cherry : '#ffffff'; ctx.fill();
      outline(ctx, CANDY.cherry, 1);
    }
    ctx.restore();
    ball(ctx, 0, -16, 3, CANDY.mint, { glossy: false, line: 1 });
  } else if (kind === 'cannon') {
    // A chocolate cannon on a cookie pad, barrel turned to the ants, a gumball in the mouth.
    const shake = opts.recoil > 0 ? opts.recoil * 6 : 0;
    oval(ctx, 0, 4, 14, 8, CANDY.darkChocolate, { glossy: false, line: 1.2 });
    const aim = opts.aim ?? -Math.PI / 4;
    ctx.save();
    ctx.translate(0, -4);
    ctx.rotate(aim);
    ctx.translate(-shake, 0);
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(16, 0); }, CANDY.chocolate, 12);
    rrect(ctx, 13, -7.5, 5, 15, 2); ctx.fillStyle = CANDY.toffee; ctx.fill(); outline(ctx, CANDY.toffee, 1);
    ball(ctx, 19, 0, 4.5, [CANDY.cherry, CANDY.grape, CANDY.sky][level - 1], { line: 0.8 });
    ctx.restore();
    ball(ctx, 0, -4, 7, CANDY.chocolate, { line: 1.2 });
    // spare gumballs
    ball(ctx, -11, 7, 3.4, CANDY.lime, { line: 0.7 }); ball(ctx, -6, 9, 3.4, CANDY.lemon, { line: 0.7 });
  } else if (kind === 'spinner') {
    // A peppermint swirl on a stick, spinning.
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -4); }, CANDY.cream, 3);
    const R0 = 12 + level;
    ball(ctx, 0, -12, R0, '#ffffff', { glossy: false, line: 1.3 });
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -12, R0 - 0.8, 0, TAU); ctx.clip();
    ctx.translate(0, -12); ctx.rotate(t * (5 + level * 2));
    ctx.fillStyle = [CANDY.cherry, CANDY.lime, CANDY.grape][level - 1];
    for (let i = 0; i < 6; i++) {
      ctx.rotate(TAU / 6);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(R0 * 0.7, -R0 * 0.2, R0, -R0 * 0.55); ctx.lineTo(R0, R0 * 0.05); ctx.quadraticCurveTo(R0 * 0.5, R0 * 0.1, 0, 0); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, -12, R0, 0, TAU); outline(ctx, CANDY.cherry, 0.8);
    gloss(ctx, -4, -17, 6, 0.6);
  } else if (kind === 'licorice') {
    // Licorice twists coming up out of a little hole, a red bud on top.
    ctx.fillStyle = EARTH.soilDark; ctx.beginPath(); ctx.ellipse(0, 8, 12, 4.5, 0, 0, TAU); ctx.fill();
    const col = [CANDY.licorice, CANDY.berryRed, CANDY.cherry][level - 1];
    const wig = Math.sin(t * 3) * 2;
    for (const [dx, h] of [[-6, 16], [5, 22], [0, 12]]) {
      tube(ctx, () => { ctx.beginPath(); ctx.moveTo(dx, 8); ctx.bezierCurveTo(dx - 6, 0, dx + 6 + wig, -h * 0.5, dx + wig * 0.5, -h); }, col, 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) { const yy = 8 - (h + 8) * i / 4; ctx.beginPath(); ctx.moveTo(dx - 2.5, yy + 1.5); ctx.lineTo(dx + 2.5, yy - 1.5); ctx.stroke(); }
    }
    ball(ctx, 5 + wig * 0.5, -23, 3.5, CANDY.strawberry, { line: 0.8 });
  } else if (kind === 'lantern') {
    // A glowing candy lantern on a lollipop stick.
    const glow = ctx.createRadialGradient(0, -16, 2, 0, -16, 26);
    glow.addColorStop(0, rgba(CANDY.lemon, 0.55)); glow.addColorStop(1, rgba(CANDY.lemon, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -16, 26, 0, TAU); ctx.fill();
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -6); }, CANDY.cream, 3.2);
    rrect(ctx, -8, -26, 16, 20, 5); ctx.fillStyle = [CANDY.lemon, CANDY.tangerine, CANDY.vanilla][level - 1]; ctx.fill(); outline(ctx, CANDY.gold, 1.3);
    rrect(ctx, -9.5, -28, 19, 4, 2); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 0.8);
    rrect(ctx, -9.5, -8, 19, 4, 2); ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 0.8);
    ball(ctx, 0, -16, 3.2 + Math.sin(t * 4) * 0.6, '#ffffff', { glossy: false, line: 0 });
    gloss(ctx, -3.5, -21, 5, 0.6);
  } else if (kind === 'gate' || kind === 'cookie' || kind === 'sign') {
    tool(ctx, kind, t, opts);
  } else if (kind === 'guard' || kind === 'net' || kind === 'boombox' || kind === 'lamp' || kind === 'snipper' || kind === 'shield') {
    truceTower(ctx, kind, t, opts);
  } else if (kind === 'umbrella') {
    // A big striped umbrella with a candy-cane handle.
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -28); }, CANDY.cream, 3);
    const w = 24 + level * 2, col = [CANDY.sky, CANDY.lime, CANDY.grape][level - 1];
    ctx.beginPath(); ctx.moveTo(-w, -18); ctx.quadraticCurveTo(-w * 0.8, -42, 0, -43); ctx.quadraticCurveTo(w * 0.8, -42, w, -18);
    for (let i = 4; i > 0; i--) { const a = -w + (i / 4) * 2 * w, b = a - w / 2; ctx.quadraticCurveTo((a + b) / 2, -24, b, -18); }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(ctx, col, 1.5);
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -44); ctx.quadraticCurveTo(side * w * 0.42, -38, side * w * 0.5, -14); ctx.lineTo(0, -14); ctx.quadraticCurveTo(side * w * 0.1, -34, 0, -44); ctx.fill(); }
    ctx.restore();
    ball(ctx, 0, -45, 3, CANDY.cherry, { glossy: false, line: 0.8 });
  } else if (kind === 'honey') {
    // A round honey pot with a dipper, honey running over the rim.
    oval(ctx, 0, 0, 14, 12, [CANDY.gold, CANDY.toffee, CANDY.caramel][level - 1], { line: 1.4 });
    oval(ctx, 0, -10, 10, 3.5, CANDY.toffee, { glossy: false, line: 1 });
    ctx.fillStyle = CANDY.gold;
    for (const dx of [-7, 3]) { rrect(ctx, dx - 1.8, -10, 3.6, 7 + Math.sin(t * 2 + dx) * 1.5, 1.8); ctx.fill(); }
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(3, -9); ctx.lineTo(11, -24); }, CANDY.peanut, 2.6);
    ball(ctx, 11.5, -25, 3.4, CANDY.peanut, { glossy: false, line: 0.8 });
    rrect(ctx, -7, -1, 14, 6, 2); ctx.fillStyle = CANDY.cream; ctx.fill();
    ctx.fillStyle = CANDY.gold; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2.4, 2.6, 0, 4.2); ctx.quadraticCurveTo(-2.4, 2.6, 0, 0); ctx.fill();
  }
  ctx.restore();
  if (chewed > 0) {
    // Bite marks round the cookie pad, more as the bite goes on.
    ctx.fillStyle = CANDY.licorice;
    const n = 1 + Math.floor(chewed * 4);
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x + (-16 + i * 9) * k, y + 19 * k, 3.2 * k, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = rgba(CANDY.cherry, 0.25 + 0.25 * chewed);
    ctx.beginPath(); ctx.arc(x, y - 6 * k, 26 * k, 0, TAU); ctx.fill();
  }
  // Level pips: one gold dot per upgrade.
  for (let i = 1; i < level; i++) ball(ctx, x + (i - level / 2) * 8 * k, y + 22 * k, 3 * k, CANDY.gold, { glossy: false, line: 0.8 * k });
}

/** A wafer wall: a chunky block of wafer and cream, with a gold star for each upgrade. */
function waferWall(ctx, x, y, k, level, chewed) {
  shadow(ctx, x + 8 * k, y + 17 * k, 28 * k, 8 * k, 0.28);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const h = 22 + level * 5, top = 18 - h;
  // The front, in layers, then the top.
  rrect(ctx, -25, top, 50, h, 3); ctx.fillStyle = CANDY.cookie; ctx.fill();
  ctx.fillStyle = [CANDY.cream, CANDY.strawberry, CANDY.mint][level - 1];
  for (let i = 0; i < level + 1; i++) ctx.fillRect(-25, top + 6 + i * ((h - 8) / (level + 1)), 50, 4);
  rrect(ctx, -25, top, 50, h, 3); outline(ctx, CANDY.cookie, 1.5);
  poly(ctx, [[-25, top + 1], [-20, top - 13], [20, top - 13], [25, top + 1]], CANDY.peanut, 1.4);
  ctx.strokeStyle = rgba(CANDY.caramel, 0.6); ctx.lineWidth = 1.3;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 8.4, top); ctx.lineTo(i * 6.8, top - 12); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-22, top - 6); ctx.lineTo(22, top - 6); ctx.stroke();
  // Bites out of the top edge as it's chewed.
  ctx.fillStyle = CANDY.licorice;
  for (let i = 0; i < Math.ceil(chewed * 4); i++) { ctx.beginPath(); ctx.arc(-16 + i * 11, top + 2, 4.5, 0, Math.PI); ctx.fill(); }
  ctx.restore();
}

/** A jawbreaker sitting on the path: rings of candy, dots for the bonks left. */
function jawbreaker(ctx, x, y, k, level, uses, t) {
  shadow(ctx, x + 2 * k, y + 9 * k, 14 * k, 5 * k, 0.28);
  const r = (11 + level) * k;
  const rings = [CANDY.bubblegum, CANDY.lemon, CANDY.sky, CANDY.lime, CANDY.grape];
  ball(ctx, x, y, r, rings[0], { glossy: false, line: 1.3 * k });
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r - 0.6 * k, 0, TAU); ctx.clip();
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(x + r * 0.35, y + r * 0.35, r * (1.4 - i * 0.28), 0, TAU); ctx.fillStyle = rings[i]; ctx.fill(); }
  ctx.restore();
  gloss(ctx, x - r * 0.35, y - r * 0.4, r * 0.6, 0.7);
  for (let i = 0; i < uses; i++) ball(ctx, x + (i - (uses - 1) / 2) * 5 * k, y + r + 5 * k, 2 * k, CANDY.cream, { glossy: false, line: 0.6 * k });
}

// ---- The scene --------------------------------------------------------------------------------------

lendAnts(drawAnt);
lendPlayers(drawAnt);
export function createScene() {
  const fx = [];
  const recoil = {};
  const view = { k: 1, ox: 0, oy: 0 };
  let shake = 0, crowed = 0;

  function confetti(x, y, n, colors, speed = 120) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random());
      fx.push({ kind: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, max: 0.5 + Math.random() * 0.4, color: colors[i % colors.length], a: Math.random() * TAU });
    }
  }
  const text = (x, y, t, color, size = 18) => fx.push({ kind: 'text', x, y, vy: -40, life: 0, max: 1.1, text: t, color, r: size });

  return {
    view,
    hover: null,     // { c, r } under the mouse
    picked: null,    // tower kind being placed
    digging: false,  // Ant Raid: tapping the path digs a tunnel
    selected: null,  // a tower on the board
    tip: 1,          // the Underneath: how far through tipping up the ground is (1: done)
    folding: false,  // the very end: the world folds flat again
    yaw: 0, pitch: 0.4, // round worlds: which way it's turned
    spin: 0,         // and how fast it's still turning
    intro: 0,        // 1..0: the first turn, showing you all of it
    world: null,
    gulping: {},     // black holes with their mouths open (id: how far; fades away)
    moving: false,   // Wormholes: picking a new place for your swirl
    fire: 0,         // The Sugar Rocket: its engine is on (fades away)
    launch: 0,       // seconds since it took off (0: it hasn't)
    alt: 0,          // Lift-Off: how high it is, 0..1
    rise: 1,         // the Pop-Up Cake: how far its layers have popped up
    get tipping() { return this.tip < 1; },
    reset() { this.pan.x = this.pan.y = 0; this.lift = 0; this.tip = 1; this.folding = false; this.moving = false; this.gulping = {}; this.world = null; this.rise = 0; this.fire = 0; this.launch = 0; this.alt = 0;  fx.length = 0; shake = 0; this.hover = null; this.selected = null; },
    onEvent(e, s) {
      switch (e.type) {
        case 'build': confetti(e.x, e.y, 10, [CANDY.cookie, CANDY.cream, ...SPRINKLES.slice(0, 3)]); break;
        case 'upgrade': confetti(e.x, e.y - 10, 14, [CANDY.gold, CANDY.lemon, '#ffffff']); text(e.x, e.y - 34, `Level ${e.level}!`, CANDY.gold); break;
        case 'sell': text(e.x, e.y - 20, `+${e.sugar}`, CANDY.cream); confetti(e.x, e.y, 8, [CANDY.cookie]); break;
        case 'shoot': recoil[`${e.x},${e.y}`] = 0.3; if (s?.rings && e.id) recoil[e.id] = 0.3; break;
        case 'pop': {
          const c = ANT_COLOR[e.kind];
          const big = e.kind === 'queen' || e.kind === 'king';
          if (R.ANTS[e.kind]?.wings && !R.ANTS[e.kind].crew) text(e.x, e.y - 44, 'PAID!', CANDY.cream, 14); // (the stamp on its form)
          confetti(e.x, e.y, big ? 40 : 12, [c, shade(c, -0.3), ...SPRINKLES.slice(0, 4)], big ? 220 : 120);
          fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.3, color: '#ffffff', r: 18 });
          text(e.x, e.y - 14, `+${e.sugar}`, CANDY.cream, 16);
          if (big) shake = 0.4;
          break;
        }
        case 'whistle10': shake = 0.15; for (const w of s?.towers ?? []) fx.push({ kind: 'ring', x: w.x, y: w.y, life: 0, max: 0.4, color: CANDY.lemon, r: 26 }); break;
        case 'cupcake': text(e.x, e.y - 48, 'YUM!', CANDY.bubblegum, 18); confetti(e.x, e.y, 12, SPRINKLES, 130); break;
        case 'restock': text(e.x, e.y - 40, '+1 🍬', CANDY.cream, 18); break;
        case 'barrel10': text(e.x, e.y - 30, 'Glug!', CANDY.lemon, 14); confetti(e.x, e.y, 8, [CANDY.lemon, CANDY.caramel], 110); break;
        case 'photo': text(e.x, e.y - 42, e.of ? `${Math.min(e.n, e.of)} of ${e.of}!` : 'SNAP!', CANDY.cream, 17); break;
        case 'strike': text(e.x, e.y - 52, 'STRIKES A POSE', CANDY.mint, 16); break;
        case 'admire': text(e.x, e.y - 52, 'Ooh. Pickle.', CANDY.lime, 15); break;
        case 'crease': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.3, color: CANDY.strawberry, r: 18 }); break;
        case 'honk': text(e.x, e.y - 30, 'PARP!', CANDY.tangerine, 13); break;
        case 'nibble': text(e.x, e.y - 50, 'He took two.', CANDY.tangerine, 16); break;
        case 'dinner': text(e.x, e.y - 54, 'TIP OF THE GOGGLES', CANDY.mint, 19); confetti(e.x, e.y, 36, SPRINKLES, 210); break;
        case 'grab10': case 'home10': text(e.x, e.y - 34, e.type === 'home10' ? `🥪 +${e.sugar}` : 'Got one!', CANDY.cream, 15); break;
        case 'captain': shake = 0.18; text(e.x, e.y - 46, `GO, ${TEAMS[e.who].name}!`, CANDY.lemon, 20); confetti(e.x, e.y, 18, SPRINKLES, 170); break;
        case 'hop10': text(e.x, e.y - 40, 'Whisk!', CANDY.sky, 15); break;
        case 'perfect': text(e.x, e.y - 44, 'PERFECT!', CANDY.bubblegum, 21); confetti(e.x, e.y, 10, SPRINKLES, 150); break;
        case 'offBeat': text(e.x, e.y - 40, 'Nearly!', CANDY.vanilla, 13); break;
        case 'mood': text(e.x, e.y - 60, e.mood === 'forte' ? 'LOUD and QUICK!' : 'softly... slowly...', e.mood === 'forte' ? CANDY.tangerine : CANDY.sky, 18); break;
        case 'plucked': text(e.x, e.y - 24, 'TWANG!', CANDY.lemon, 16); break;
        case 'soak': text(e.x, e.y - 28, 'Slurp', CANDY.sky, 13); break;
        case 'chord': text(e.x, e.y - 30, 'TA-DAAA!', CANDY.bubblegum, 14); break;
        case 'burst9': confetti(e.x, e.y, 34, SPRINKLES, 230); break;
        case 'crash9': text(e.x, e.y - 40, 'CRASH!', CANDY.lemon, 16); break;
        case 'startled': text(e.x, e.y - 24, 'Eek! Sorry!', CANDY.grape, 13); break;
        case 'snipped9': text(e.x, e.y - 28, 'Snip!', CANDY.cherry, 18); break;
        case 'retied': text(e.x, e.y - 16, 'Tied!', CANDY.mint, 16); break;
        case 'humming': text(e.x, e.y - 24, '+1', CANDY.lemon, 14); break;
        case 'bong': text(e.x, e.y - 40, 'BONG!', CANDY.sky, 16); break;
        case 'hush': text(e.x, e.y - 20, '. . .', '#ffffff', 40); text(e.x, e.y + 24, `Bell-Clappers are here! +${e.sugar}`, CANDY.lemon, 18); break;
        case 'clap': text(e.x, e.y - 40, e.both ? 'DOUBLE CLAP!' : 'CLAP!', CANDY.lemon, e.both ? 32 : 22); shake = e.both ? 0.4 : 0.2; if (e.both) confetti(e.x, e.y, 36, SPRINKLES, 280); break;
        case 'conducted': text(e.x, e.y - 52, 'shhh...', CANDY.grape, 15); break;
        case 'layer': text(e.x, e.y - 30, `${e.name}! ♪`, CANDY.lemon, 34); confetti(e.x, e.y, 46, SPRINKLES, 280); break;
        case 'whaleHome': text(e.x, e.y - 40, `Home! +${e.sugar}`, CANDY.lemon, 17); confetti(e.x, e.y, 18, SPRINKLES, 170); break;
        case 'crumbs': text(e.x, e.y - 26, { bump: 'BUMP!', stray: 'Lost!', bonk: 'BONK!', bored: 'Off for a nap!', baby: 'Waaah!' }[e.why], CANDY.cherry, 17); confetti(e.x, e.y, 12, [CANDY.bubblegum, CANDY.sky, '#ffffff'], 130); if (e.why === 'bonk') shake = 0.2; break;
        case 'sneeze': text(e.x, e.y - 34, 'ACHOO!', CANDY.lime, 20); confetti(e.x, e.y, 9, [CANDY.sky, '#ffffff'], 150); break;
        case 'dusted': text(e.x, e.y - 30, 'Shoo! +1', CANDY.lime, 13); break;
        case 'docked': text(e.x, e.y - 34, e.n > 1 ? 'Ting-a-ling!' : 'Feather duster!', CANDY.lemon, 15); break;
        case 'grounded': text(e.x, e.y - 42, '+1', CANDY.lemon, 14); break;
        case 'frizzed': text(e.x, e.y - 34, 'Frizzy!', CANDY.lemon, 15); break;
        case 'smoothed': text(e.x, e.y - 30, 'All smooth', CANDY.mint, 13); break;
        case 'zoom': text(e.x, e.y - 30, 'Wheee!', CANDY.lemon, 14); break;
        case 'yeehaw': text(e.x, e.y, e.n ? `YEE-HAW! +${e.n}` : 'YEE-HAW!', CANDY.lemon, 34); shake = 0.35; confetti(e.x, e.y, 50, SPRINKLES, 300); break;
        case 'boingCloud': text(e.x, e.y - 30, 'BOING!', CANDY.bubblegum, 17); break;
        case 'parcel': text(e.x, e.y - 48, `Parcel! +${e.sugar}`, CANDY.lemon, 14); confetti(e.x, e.y, 22, SPRINKLES, 170); break;
        case 'tug': text(e.x, e.y - 20, 'Tug!', CANDY.vanilla, 15); break;
        case 'untangled': text(e.x, e.y - 20, `Untangled! +${e.sugar}`, CANDY.mint, 16); confetti(e.x, e.y, 14, ['#ffffff', CANDY.sky], 120); break;
        case 'foundMama': text(e.x, e.y - 24, 'Mama!', CANDY.bubblegum, 16); break;
        case 'speakUp': text(e.x, e.y - 84, 'Eh? Speak up!', CANDY.vanilla, 17); break;
        case 'heardYou': text(e.x, e.y - 84, 'Oh! THAT way!', CANDY.mint, 18); break;
        case 'baa': text(e.x, e.y - 20, 'Baa!', CANDY.vanilla, 13); break;
        case 'archOpen': text(e.x, e.y - 50, 'The arch is OPEN!', CANDY.lemon, 22); shake = 0.3; confetti(e.x, e.y, 40, SPRINKLES, 260); break;
        case 'cockadoodle': if (crowed > 0) break; crowed = 1.4; text(e.x, e.y - 48, e.echo ? '...doodle-doo...' : 'COCK-A-DOODLE-DOO!', e.echo ? CANDY.sky : CANDY.lemon, 13); break;
        case 'slipped': text(e.x, e.y - 30, 'Slipped under!', CANDY.tangerine, 14); break;
        case 'nodded': text(e.x, e.y - 34, 'Hummm... zzz', CANDY.grape, 15); break;
        case 'breakfast': text(e.x, e.y - 34, `Mmm, toast! +${e.sugar}`, CANDY.vanilla, 14); break;
        case 'zzzPop': text(e.x, e.y - 14, e.sugar ? `Pop! +${e.sugar}` : 'Pop!', CANDY.sky, 16); confetti(e.x, e.y, 10, [CANDY.sky, CANDY.grape, '#ffffff'], 110); break;
        case 'towerUp': text(e.x, e.y - 40, 'I\'m up!', CANDY.lime, 15); break;
        case 'unpicked': text(e.x, e.y - 40, 'Un-picked!', CANDY.bubblegum, 16); break;
        case 'stomp': confetti(e.x, e.y + 10, 5, [CANDY.peanut, CANDY.caramel], 100); shake = Math.max(shake, 0.12); break;
        case 'mama': shake = 0.35; break;
        case 'dawnBell': text(e.x, e.y - 54, 'BONGGGG!', CANDY.lemon, 26); shake = 0.4; confetti(e.x, e.y, 40, SPRINKLES, 260); break;
        case 'sameAgain': text(e.x, e.y - 40, 'Heard that before!', CANDY.sky, 13); break;
        case 'saved': text(e.x, e.y - 30, 'Saved!', CANDY.lime, 18); break;
        case 'fizz':
          fx.push({ kind: 'fizz', x: e.x, y: e.y, life: 0, max: 0.5, color: CANDY.mint, r: e.r });
          confetti(e.x, e.y, 10, [CANDY.mint, '#ffffff', CANDY.sky], 90);
          break;
        case 'gust': fx.push({ kind: 'gust', x: e.x, y: e.y, life: 0, max: 0.45, color: '#ffffff', r: e.range }); break;
        case 'bonk': confetti(e.x, e.y, e.big ? 8 : 3, e.big ? [CANDY.cherry, CANDY.lime, CANDY.lemon] : [CANDY.strawberry, '#ffffff'], e.big ? 120 : 60); break;
        case 'spin': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.35, color: CANDY.cherry, r: e.range }); break;
        case 'root': fx.push({ kind: 'root', x: e.x, y: e.y, life: 0, max: 0.5, color: CANDY.licorice, r: 14 }); if (e.under) text(e.x, e.y - 26, 'Got you!', CANDY.cream, 14); break;
        case 'crunch': text(e.x, e.y - 26, 'Bonk!', CANDY.bubblegum, 16); confetti(e.x, e.y, 6, [CANDY.bubblegum, CANDY.lemon, CANDY.sky], 90); break;
        case 'usedUp': text(e.x, e.y - 30, 'All gone!', CANDY.cream, 16); confetti(e.x, e.y, 12, [CANDY.bubblegum, CANDY.lemon, CANDY.sky, CANDY.lime], 140); break;
        case 'honey': confetti(e.x, e.y - 6, 5, [CANDY.gold, CANDY.toffee], 70); break;
        case 'grab': break;
        case 'chew': text(e.x, e.y - 34, 'Chomp chomp!', CANDY.tangerine, 16); break;
        case 'chomp': text(e.x, e.y - 34, 'Nibbled!', CANDY.tangerine); confetti(e.x, e.y, 8, [CANDY.cookie, CANDY.tangerine]); break;
        case 'eaten': text(e.x, e.y - 30, 'Eaten up!', CANDY.cherry); confetti(e.x, e.y, 18, [CANDY.cookie, CANDY.tangerine, CANDY.lemon], 150); break;
        case 'split':
          confetti(e.x, e.y, 14, [CANDY.lime, CANDY.bubblegum, '#ffffff'], 140);
          text(e.x, e.y - 34, e.kind === 'coat' ? 'Three ants!' : 'Splat! Two!', CANDY.lime, 18);
          break;
        case 'net': recoil[`${e.x},${e.y}`] = 0.3; fx.push({ kind: 'net', x: e.tx, y: e.ty, life: 0, max: 0.6, color: CANDY.gold, r: NET_WIDE * 0.7 }); text(e.tx, e.ty - 40, 'Gotcha!', CANDY.lemon, 17); break;
        case 'snip': recoil[`${e.tx},${e.ty}`] = 0.3; if (e.string) { text(e.x, e.y - 36, 'Snip!', CANDY.mint, 24); confetti(e.x, e.y, 12, [CANDY.cream, CANDY.gold], 130); } break;
        case 'wobble': text(e.x, e.y - 30, 'Heavy!', CANDY.cream, 17); break;
        case 'boing': recoil[`${e.tx},${e.ty}`] = 0.3; text(e.x, e.y - 34, 'Boing!', CANDY.gold, 20); break;
        case 'dash': text(e.x, e.y - 34, 'Zip!', CANDY.tangerine, 16); break;
        case 'pinch': text(e.x, e.y - 36, `Yoink! -${e.n}`, CANDY.lemon, 15); break;
        case 'pocket': text(e.x, e.y - 50, `+${e.n} back!`, CANDY.mint, 16); break;
        case 'stink': text(e.x, e.y - 34, 'Pfffft!', CANDY.lime, 16); break;
        case 'faint': text(e.x, e.y - 36, 'Alas!', CANDY.cream, 17); break;
        case 'tadaaa': text(e.x, e.y - 36, 'TA-DA!', CANDY.bubblegum, 20); confetti(e.x, e.y, 10, SPRINKLES, 110); break;
        case 'hoot': text(e.x, e.y - 46, 'Hoo-HOO!', CANDY.lemon, 16); fx.push({ kind: 'ring', x: e.x, y: e.y - 20, life: 0, max: 0.6, color: CANDY.lemon, r: 40 }); break;
        case 'freeze': text(e.x, e.y - 38, 'Eep!', CANDY.lemon, 14); break;
        case 'peeyew': text(e.x, e.y - 38, 'Pee-yew!', CANDY.lime, 14); break;
        case 'ventPuff': fx.push({ kind: 'gust', x: e.x, y: e.y, life: 0, max: 0.45, color: e.stink ? CANDY.lime : '#ffffff', r: e.range }); break;
        case 'curtain': recoil[`${e.x},${e.y}`] = 2; text(e.x, e.y - 44, 'Bravo!', CANDY.bubblegum, 17); break;
        case 'rundown': confetti(e.x, e.y - 12, 3, [CANDY.gold], 50); break;
        case 'wound': text(e.x, e.y - 34, 'Crank!', CANDY.gold, 13); break;
        case 'sold': text(e.x, e.y - 56, e.bear ? (e.sugar ? `Thank you! +${e.sugar}` : 'Ow, my head...') : `+${e.sugar}`, e.bear ? CANDY.lemon : CANDY.lime, e.bear ? 20 : 15); confetti(e.x, e.y - 14, e.bear ? 16 : 4, SPRINKLES, 110); break;
        case 'fuss': text(e.x, e.y - 50, FUSSES[e.why] ?? 'Oops!', e.lost ? CANDY.cherry : CANDY.tangerine, e.lost ? 19 : 16); if (e.lost) text(e.x, e.y - 74, `-${e.lost} pearl${e.lost > 1 ? 's' : ''}`, CANDY.bubblegum, 17); break;
        case 'halved': text(e.x, e.y - 34, 'Split!', CANDY.lemon, 17); confetti(e.x, e.y, 10, [CANDY.cherry, CANDY.lemon, CANDY.mint, CANDY.blueberry], 120); break;
        case 'soaked': text(e.x, e.y - 26, 'Slurp!', CANDY.mint, 14); confetti(e.x, e.y, 5, ['#ffffff', CANDY.sky], 70); break;
        case 'swelled': text(e.x, e.y - 40, 'FWOOMP!', '#ffffff', 24); confetti(e.x, e.y, 18, ['#ffffff', CANDY.sky], 150); break;
        case 'squeak': text(e.x, e.y - 34, e.left > 0 ? 'Squeak!' : 'Pop!', CANDY.sky, 17); confetti(e.x, e.y, 7, ['#ffffff', CANDY.sky], 110); break;
        case 'miteOff': text(e.x, e.y - 30, e.shoved ? 'Shoved off!' : 'Got it off!', CANDY.lime, 14); break;
        case 'clung': text(e.x, e.y - 30, 'Bzzt!', CANDY.lemon, 14); break;
        case 'gulped': text(e.x, e.y - 48, 'Gulp!', CANDY.bubblegum, 16); break;
        case 'letOut': text(e.x, e.y - 50, `${e.n} let out!`, CANDY.lime, 20); confetti(e.x, e.y, 24, ['#ffffff', CANDY.sky, CANDY.bubblegum], 200); break;
        case 'bounceOn': text(e.x, e.y - 26, 'Boing!', CANDY.lime, 15); break;
        case 'wobble': shake = 0.35; break;
        case 'opening': text(e.x, e.y - 66, 'OPEN!', CANDY.lime, 22); confetti(e.x, e.y - 20, 12, SPRINKLES, 130); break;
        case 'splat': confetti(e.x, e.y, 9, [HUE[e.hue], '#ffffff'], 130); break;
        case 'scribbled': text(e.x, e.y - 34, e.left ? `${e.left} more!` : 'All tidy!', HUE[e.hue], 17); break;
        case 'popUp': text(e.x, e.y - 44, 'Fwip!', CANDY.sky, 17); break;
        case 'flattened6': text(e.x, e.y - 30, 'Flat again!', CANDY.lime, 15); confetti(e.x, e.y - 20, 8, ['#ffffff', CANDY.mint], 110); break;
        case 'whited': text(e.x, e.y - 40, e.badger ? 'Rubbed out!' : 'Poof!', CANDY.bubblegum, 15); confetti(e.x, e.y, 12, ['#ffffff', CANDY.bubblegum, CANDY.sky], 90); break;
        case 'inked': text(e.x, e.y - 40, 'Good as new!', CANDY.lime, 14); confetti(e.x, e.y, 10, SPRINKLES, 110); break;
        case 'cameAlive': text(e.x, e.y - 44, 'Hello!', CANDY.lime, 20); confetti(e.x, e.y, 18, SPRINKLES, 150); break;
        case 'wall': case 'rubbedOut': case 'unwall': confetti(e.x, e.y, 7, [CANDY.tangerine, CANDY.cream], 80); break;
        case 'slid': text(e.x, e.y - 40, 'Eek!', CANDY.sky, 14); break;
        case 'dried': if (e.fan) text(e.x, e.y - 14, 'Dry!', CANDY.mint, 13); break;
        case 'blot': text(e.x, e.y - 40, 'A smudge!', CANDY.grape, 17); break;
        case 'scrubbed': text(e.x, e.y - 44, `All clean! +${e.sugar}`, CANDY.lime, 18); confetti(e.x, e.y, 16, [CANDY.bubblegum, '#ffffff'], 150); break;
        case 'patted': text(e.x, e.y - 46, 'Hrmph. Heh.', CANDY.bubblegum, 15); break;
        case 'inkHue': text(e.x, e.y - 44, `${HUE_NAME[e.hue]}!`, HUE[e.hue], 15); break;
        case 'foldUp': shake = 0.25; break;
        case 'pageTurn': shake = 0.3; break;
        case 'boil': text(e.x, e.y - 44, { warm: 'Warm syrup', fizz: 'ROLLING FIZZ!', steam: 'STEAM!' }[e.heat], { warm: CANDY.tangerine, fizz: CANDY.bubblegum, steam: CANDY.cream }[e.heat], 30); break;
        case 'giggle': text(e.x, e.y - 60, e.n % 2 ? 'Tee hee!' : 'Hee hee hee!', CANDY.bubblegum, 17); break;
        case 'happySneeze': text(e.x, e.y - 70, `ATCHOO! +${e.sugar}`, CANDY.lime, 32); confetti(e.x, e.y, 40, SPRINKLES, 260); shake = 0.3; break;
        case 'held': text(e.x, e.y - 40, 'Got it!', CANDY.lime, 17); break;
        case 'flipped': confetti(e.x, e.y, 6, [CANDY.lime, CANDY.cream], 90); break;
        case 'hue': text(e.x, e.y - 40, `${HUE_NAME[e.hue]}!`, HUE[e.hue], 17); break;
        case 'turned': text(e.x, e.y - 40, e.at === 'nose' ? 'For the nose' : 'For the path', CANDY.mint, 15); break;
        case 'sprang': text(e.x, e.y - 40, 'BOING!', CANDY.lime, 24); confetti(e.x, e.y - 8, 14, SPRINKLES, 150); break;
        case 'fort': text(e.x, e.y - 44, 'Building!', CANDY.lemon, 14); break;
        case 'cork': fx.push({ kind: 'ring', x: e.x, y: e.y - 10, life: 0, max: 0.35, color: CANDY.peanut, r: 26 }); text(e.x, e.y - 44, 'Bonk!', CANDY.peanut, 14); break;
        case 'fellApart': confetti(e.x, e.y, 14, [CANDY.cherry, CANDY.blueberry, CANDY.lemon], 120); break;
        case 'flat': text(e.x, e.y - 30, 'Flump!', CANDY.peanut, 15); break;
        case 'offEdge': text(e.x, e.y - 40, `Off it goes! +${e.sugar}`, CANDY.lime, 18); confetti(e.x, e.y, 14, SPRINKLES, 170); break;
        case 'pinned': text(e.x, e.y - 34, e.crosses ? `${e.wide.toFixed(1)} wide!` : 'It has to cross the path!', e.crosses ? CANDY.lime : CANDY.tangerine, 15); break;
        case 'twang': text(e.x, e.y - 40, e.wide > 3.5 ? 'TWAAANG!' : 'Twang!', CANDY.tangerine, 14 + Math.min(16, e.wide * 3.4)); break;
        case 'card': recoil[`${e.x},${e.y}`] = 0.3; break;
        case 'ding': recoil[`${e.x},${e.y}`] = 1; fx.push({ kind: 'ring', x: e.x, y: e.y - 8, life: 0, max: 0.8, color: CANDY.gold, r: e.range * 0.8 }); if (e.n) text(e.x, e.y - 44, 'Yawwwn...', CANDY.sky, 14); break;
        case 'toppled': text(e.x, e.y - 34, e.chain ? 'CHAIN!' : 'Clack clack clack!', e.chain ? CANDY.strawberry : '#ffffff', e.chain ? 24 : 15); break;
        case 'flattened': text(e.x, e.y - 52, `${e.n} flattened!`, CANDY.lemon, 22); shake = Math.max(shake, 0.12); break;
        case 'stoodUp': text(e.x, e.y - 40, 'All standing!', CANDY.lime, 14); break;
        case 'zip': text(e.x, e.y - 50, 'Wound up!', CANDY.gold, 13); break;
        case 'unkeyed': text(e.x, e.y - 34, 'Got your key!', CANDY.tangerine, 14); break;
        case 'salted': confetti(e.x, e.y - 6, 7, ['#ffffff'], 70); break;
        case 'clonk': recoil[`${e.x},${e.y}`] = 1; text(e.x, e.y - 44, 'CLONK!', CANDY.sky, 19); break;
        case 'woke': text(e.x, e.y - 50, 'MRRROW?', CANDY.bubblegum, 28); break;
        case 'fur': text(e.x, e.y - 50, 'Purrrr...', CANDY.bubblegum, 20); break;
        case 'zapped': text(e.x, e.y - 50, 'ZAP! Tiny towers!', CANDY.bubblegum, 26); confetti(e.x, e.y - 10, 24, [CANDY.bubblegum, '#ffffff'], 240); shake = 0.3; break;
        case 'shrunk': text(e.x, e.y, 'ZAAAAP!', CANDY.bubblegum, 60); for (const q of [200, 340, 480]) fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.9, color: CANDY.bubblegum, r: q }); confetti(e.x, e.y, 60, [CANDY.bubblegum, CANDY.lemon, '#ffffff'], 380); shake = 0.6; break;
        case 'spark': text(e.x, 40, 'Bzzzt! Honey-lightning!', CANDY.lemon, 26); fx.push({ kind: 'ring', x: e.x, y: 40, life: 0, max: 0.6, color: CANDY.lemon, r: 320 }); break;
        case 'twist': confetti(e.x, e.y - 12, 6, [CANDY.gold, CANDY.lemon], 110); break;
        case 'fuseLit': text(e.x, e.y - 60, 'A fuse! Quick!', CANDY.cherry, 24); break;
        case 'fuseOut': text(e.x, e.y - 50, `Pop! Out it comes! +${e.sugar}`, CANDY.lime, 22); confetti(e.x, e.y, 30, [CANDY.gold, CANDY.lemon, '#ffffff'], 220); break;
        case 'blew': text(e.x, e.y - 60, 'Fffffff!', CANDY.sky, 18); fx.push({ kind: 'gust', x: e.x, y: e.y - 14, life: 0, max: 0.4, color: '#ffffff', r: 50 }); break;
        case 'drawUp': text(e.x, e.y - 60, 'Up it goes!', '#ffffff', 19); break;
        case 'sweptUp': text(e.x, e.y - 26, `Swept! +${e.sugar}`, CANDY.lime, 14); break;
        case 'stamped': recoil[`${e.x},${e.y}`] = 0.4; break;
        case 'returned': text(e.x, e.y - 40, 'RETURN TO SENDER!', CANDY.cherry, 16); confetti(e.x, e.y, 8, [CANDY.cream, CANDY.cherry], 110); break;
        case 'pearl': recoil[`${e.x},${e.y}`] = 0.8; text(e.x, e.y - 40, `Snap! +${e.sugar}`, '#ffffff', 17); break;
        case 'toot': recoil[`${e.x},${e.y}`] = 1; text(e.x, e.y - 48, 'TOOOT!', CANDY.lemon, 20); for (const q of [0.55, 0.8, 1.05]) fx.push({ kind: 'ring', x: e.x, y: e.y - 14, life: 0, max: 0.4 + q * 0.3, color: '#ffffff', r: e.range * q * 0.75 }); break;
        case 'squawk': text(e.x, e.y - 44, 'SQUAWK!', '#ffffff', 17); confetti(e.x, e.y - 18, 8, ['#ffffff', CANDY.cream], 120); break;
        case 'blown': recoil[`${e.x},${e.y}`] = 0.6; break;
        case 'whirled': text(e.x, e.y - 34, 'Wheee!', CANDY.sky, 14); break;
        case 'tube': recoil[`${e.x},${e.y}`] = 0.8; text(e.x, e.y - 48, `Posted! +${e.sugar}`, CANDY.lime, 15); break;
        case 'hugged': text(e.x, e.y - 42, 'Hug!', CANDY.strawberry, 17); break;
        case 'spotted': text(e.x, e.y - 34, 'Found you!', CANDY.lemon, 14); break;
        case 'plop': if (e.down) confetti(e.x, e.y, 5, ['#ffffff', CANDY.sky], 70); break;
        case 'iced': text(e.x, e.y - 48, 'Brrr!', CANDY.sky, 18); break;
        case 'thawed': text(e.x, e.y - 46, `Cosy! +${e.sugar}`, CANDY.tangerine, 18); confetti(e.x, e.y - 10, 14, [CANDY.strawberry, CANDY.cream, CANDY.tangerine], 130); break;
        case 'weighed': text(e.x, e.y - 60, 'So heavy!', CANDY.tangerine, 17); break;
        case 'broadside': confetti(e.x, e.y - 22, 9, ['#ffffff', CANDY.cream], 90); break;
        case 'shellPop': fx.push({ kind: 'fizz', x: e.x, y: e.y, life: 0, max: 0.45, color: CANDY.bubblegum, r: e.r }); confetti(e.x, e.y, 10, SPRINKLES, 140); break;
        case 'flagged': confetti(e.x, e.y, 8, [CANDY.cherry, CANDY.cream], 90); break;
        case 'sorted': text(e.x, e.y - 40, `Right! +${e.sugar}`, CANDY.lime, 18); confetti(e.x, e.y, 12, SPRINKLES, 130); break;
        case 'wrongDock': text(e.x, e.y - 40, 'Oops! Not that one', CANDY.tangerine, 16); break;
        case 'bigHug': text(e.x, e.y - 90, 'BIG HUG!', CANDY.strawberry, 30); confetti(e.x, e.y - 30, 34, [CANDY.strawberry, CANDY.bubblegum, CANDY.cherry], 220); shake = 0.3; break;
        case 'achoo': text(e.x + 24, e.y - 40, 'ACHOOO!', CANDY.lime, 28); confetti(e.x, e.y, 24, ['#ffffff', CANDY.lime, CANDY.sky], 210); shake = 0.25; break;
        case 'bag': text(e.x, e.y - 70, 'The mailbag! TAP!', CANDY.gold, 24); break;
        case 'heave': confetti(e.x, e.y, 6, ['#ffffff', CANDY.sky], 110); break;
        case 'bagHome': text(e.x, e.y - 60, `Got it! +${e.sugar}`, CANDY.gold, 26); confetti(e.x, e.y, 40, [CANDY.gold, CANDY.lemon, '#ffffff'], 220); break;
        case 'bagSank': text(e.x, e.y - 50, 'Glug glug...', CANDY.sky, 20); break;
        case 'bottle': text(e.x, e.y - 40, 'BUUURP! A bottle!', CANDY.mint, 32); confetti(e.x, e.y, 40, ['#ffffff', CANDY.mint, CANDY.sky], 220); break;
        case 'tide': text(e.x, e.y, e.low ? 'Low tide!' : 'High tide!', e.low ? CANDY.peanut : CANDY.sky, 30); break;
        case 'yarn': recoil[`${e.x},${e.y}`] = 1; break;
        case 'wool': text(e.x, e.y - 34, 'Bonk!', CANDY.sky, 13); break;
        case 'popcorn': recoil[`${e.x},${e.y}`] = 1; text(e.x, e.y - 46, 'POP POP POP!', CANDY.lemon, 17); break;
        case 'boo': recoil[`${e.x},${e.y}`] = 1; text(e.x, e.y - 50, 'BOO!', CANDY.tangerine, 20); fx.push({ kind: 'ring', x: e.x, y: e.y - 10, life: 0, max: 0.5, color: CANDY.tangerine, r: 60 }); break;
        case 'tied': recoil[`${e.x},${e.y}`] = 1; text(e.x, e.y - 46, e.n > 2 ? `Tied up ${e.n}!` : 'Tied up!', CANDY.bubblegum, 15); break;
        case 'decoyed': text(e.x, e.y - 34, e.left ? 'Surprise!' : 'All out!', CANDY.gold, 16); confetti(e.x, e.y - 8, 12, SPRINKLES, 130); break;
        case 'fakeSack': text(e.x, e.y - 44, 'Just socks!', CANDY.mint, 18); confetti(e.x, e.y, 12, SPRINKLES, 120); break;
        case 'poke': text(e.x, e.y - 74, 'Poke! 1 hole', CANDY.tangerine, 17); break;
        case 'snatch': text(e.x, e.y - 44, 'Snatched!', CANDY.cherry, 18); break;
        case 'hopped': text(e.x, e.y - 34, 'Whee!', CANDY.lemon, 17); break;
        case 'delivered': text(e.x, e.y - 50, `Safe! +${e.sugar}`, CANDY.lime, 20); confetti(e.x, e.y - 10, 14, SPRINKLES, 140); break;
        case 'truth': text(e.x, e.y - 50, 'Wait! What\'s that paper?', CANDY.lemon, 22); confetti(e.x, e.y, 24, [CANDY.cream, CANDY.sky], 150); break;
        case 'unplug': text(e.x, e.y - 50, 'Click! Lights out!', CANDY.grape, 22); break;
        case 'plug': text(e.x, e.y - 50, 'Lights on!', CANDY.lemon, 22); confetti(e.x, e.y, 16, [CANDY.lemon, CANDY.gold], 140); break;
        case 'lateFee': text(e.x, e.y - 44, 'LATE FEE!', CANDY.cherry, 26); shake = 0.2; break;
        case 'decoy': confetti(e.x, e.y, 10, [CANDY.cherry, CANDY.lemon], 110); break;
        case 'duped': text(e.x, e.y - 30, `Ooh, candy! +${e.sugar}`, CANDY.lemon, 16); break;
        case 'tada': confetti(e.x, e.y, 16, SPRINKLES, 140); text(e.x, e.y - 46, 'Ta-da!', CANDY.mint, 20); break;
        case 'push': text(e.x, e.y - 30, 'Go go go!', CANDY.mint, 18); break;
        case 'royalBuzz': text(e.x, e.y - 50, 'BZZZT! Hurry!', CANDY.gold, 22); fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.7, color: CANDY.gold, r: 90 }); break;
        case 'queenJoins': text(e.x, e.y - 56, 'I\'ll help!', CANDY.mint, 26); confetti(e.x, e.y, 30, SPRINKLES, 200); break;
        case 'royalHelp': fx.push({ kind: 'ring', x: e.tx, y: e.ty, life: 0, max: 0.4, color: CANDY.gold, r: 34 }); confetti(e.tx, e.ty, 6, [CANDY.gold, CANDY.lemon], 100); break;
        case 'dust': confetti(e.x, e.y, 6, [CANDY.lemon, CANDY.vanilla], 60); break;
        case 'swept': text(e.x, e.y - 40, 'Whoosh!', CANDY.mint, 18); break;
        case 'waxOff': text(e.x, e.y - 34, 'Crack!', CANDY.gold, 18); confetti(e.x, e.y, 14, [CANDY.gold, CANDY.toffee, CANDY.vanilla], 140); break;
        case 'bumpedMail': text(e.x, e.y - 30, 'Eek!', CANDY.cream, 17); break;
        case 'posted': text(e.x, e.y - 44, 'CANCELLED!', CANDY.mint, 24); confetti(e.x, e.y, 24, SPRINKLES, 170); break;
        case 'cancelled': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.4, color: CANDY.mint, r: 30 }); break;
        case 'nap': text(e.x, e.y - 34, 'Yawn...', CANDY.sky, 15); break;
        case 'stamp': text(e.x, e.y - 34, 'STAMP!', CANDY.cherry, 20); confetti(e.x, e.y, 8, [CANDY.cherry, CANDY.cream], 90); shake = 0.15; break;
        case 'candyMoved': text(e.x, e.y - 50, 'Moved!', CANDY.cream, 24); confetti(e.x, e.y, 30, SPRINKLES, 200); shake = 0.4; break;
        case 'clash': confetti(e.x, e.y - 6, 4, [CANDY.lemon, CANDY.cream], 80); break;
        case 'balloonPop': confetti(e.x, e.y - 40, 16, SPRINKLES, 150); text(e.x, e.y - 60, 'POP!', CANDY.bubblegum, 18); break;
        case 'rolled': confetti(e.x, e.y, 6, ['#ffffff', CANDY.sky], 80); break;
        case 'emptied': text(e.x, e.y - 40, 'This one\'s empty!', CANDY.cream, 20); break;
        case 'burst': confetti(e.x, e.y, 26, ['#ffffff', CANDY.sky, CANDY.cream], 200); text(e.x, e.y - 40, `${e.n} ant${e.n > 1 ? 's' : ''} fell out!`, CANDY.sky, 18); break;
        case 'bumped': text(e.x, e.y - 30, `Moved! +${e.sugar}`, CANDY.cream); confetti(e.x, e.y, 10, [CANDY.cookie, CANDY.gold]); break;
        case 'newHill':
          confetti(e.x, e.y, 30, [EARTH.soil, EARTH.soilLight, EARTH.soilDark, CANDY.cherry], 200);
          text(e.x, e.y - 50, 'A new anthill!', CANDY.cream, 24);
          shake = 0.5;
          break;
        case 'dig':
          for (const h of [e.a, e.b]) { confetti(h.x, h.y, 16, [EARTH.soil, EARTH.soilLight, EARTH.soilDark], 140); fx.push({ kind: 'ring', x: h.x, y: h.y, life: 0, max: 0.5, color: EARTH.soilLight, r: 30 }); }
          text((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2 - 20, 'A tunnel!', CANDY.cream, 22);
          shake = 0.3;
          break;
        case 'leaf': confetti(e.x, e.y, 6, [EARTH.leaf, EARTH.leafDark, CANDY.lime], 90); if (!e.left) text(e.x, e.y - 30, 'No more leaf!', CANDY.lime, 16); break;
        case 'rain': text(e.x ?? 448, e.y ?? 40, 'Whoosh! Rain!', CANDY.sky, 22); break;
        case 'swap':
          confetti(e.x, e.y, 30, SPRINKLES, 200);
          text(e.x, e.y - 50, 'Switcheroo!', CANDY.cream, 24);
          shake = 0.4;
          break;
        case 'dizzy':
          confetti(e.x, e.y, 10, [CANDY.lemon, '#ffffff', CANDY.sky], 110);
          fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.4, color: CANDY.lemon, r: 20 });
          text(e.x, e.y - 16, 'Dizzy! Home!', CANDY.lemon, 15);
          break;
        case 'raise': text(e.x, e.y - 50, e.n ? 'Splash!' : 'Up it goes!', CANDY.cream, 24); break;
        case 'splash': confetti(e.x, e.y, 10, [CANDY.strawberry, CANDY.bubblegum, '#ffffff'], 130); break;
        case 'ford': text(e.x, e.y - 30, 'A shallow spot!', CANDY.cream, 24); confetti(e.x, e.y, 20, [CANDY.strawberry, CANDY.cookie, '#ffffff'], 120); break;
        case 'plank': text(e.x, e.y - 40, ['Tap tap tap!', 'Bang bang!', 'Nearly there!'][Math.round(e.k * 4) - 1] ?? 'Tap tap!', CANDY.peanut, 17); break;
        case 'planks': text(e.x, e.y - 40, 'Their own bridge!', CANDY.cream, 26); confetti(e.x, e.y, 30, [CANDY.cookie, CANDY.peanut, CANDY.lemon], 180); shake = 0.3; break;
        case 'scouted': text(e.x, e.y - 50, 'This way, everyone!', CANDY.mint, 22); break;
        case 'scoutPopped': text(e.x, e.y - 40, 'No news today!', CANDY.lime, 20); break;
        case 'gate': confetti(e.x, e.y, 6, [CANDY.cookie, CANDY.cherry], 70); break;
        case 'gateStuck': text(e.x, e.y - 34, 'Creak! Stuck!', CANDY.tangerine, 17); break;
        case 'crumbsGone': text(e.x, e.y - 24, 'All eaten!', CANDY.cream, 15); break;
        case 'signRead': text(e.tx, e.ty - 50, 'Hey! That\'s silly!', CANDY.tangerine, 17); break;
        case 'lob': text(e.x, e.y - 60, 'Boing!', CANDY.lemon, 18); break;
        case 'lobbed': text(e.x, e.y - 44, e.dazed ? 'Dizzy!' : 'Bonk! Down a level', CANDY.tangerine, 18); confetti(e.x, e.y - 10, 14, SPRINKLES, 150); shake = 0.2; break;
        case 'smash': text(e.x, e.y - 34, 'CRASH!', CANDY.cherry, 26); confetti(e.x, e.y, 26, [CANDY.cookie, CANDY.cream, CANDY.peanut], 200); shake = 0.35; break;
        case 'loose': text(e.x, e.y - 34, 'Dropped it!', CANDY.cream, 15); break;
        case 'relay': text(e.x, e.y - 34, 'Mine now!', CANDY.tangerine, 17); break;
        case 'dropped': text(e.x, e.y - 34, 'Dropped it!', CANDY.cream, 14); break;
        case 'home': {
          confetti(e.x ?? 60, e.y ?? 60, 14, SPRINKLES, 140);
          break;
        }
        case 'tunnel':
          confetti(e.x, e.y, 22, [EARTH.soil, EARTH.soilLight, EARTH.soilDark], 160);
          text(e.x, e.y - 30, 'Tunnel!', CANDY.cream, 22);
          shake = 0.25;
          break;
        case 'waveDone': if (s?.level.tip && !s.open) shake = 0.35; break;
        case 'tip': if (e.sugar) text(e.x, e.y - 30, `+${e.sugar}`, CANDY.lemon, 16); else this.tip = 0; break;
        case 'melted': confetti(e.x, e.y, 12, [CANDY.strawberry, CANDY.bubblegum, CANDY.sky], 80); text(e.x, e.y - 34, e.gone ? 'Washed away!' : 'Melting!', CANDY.bubblegum, 17); break;
        case 'hide': text(e.x, e.y - 26, 'Pop!', CANDY.cream, 13); break;
        case 'size': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.35, color: e.size > 0 ? CANDY.bubblegum : CANDY.sky, r: e.size > 0 ? 26 : 12 }); break;
        // Everybody together, and playing the other side (plain.js, swap.js).
        case 'pause': fx.push({ kind: 'ring', x: e.x, y: e.y, life: 0, max: 0.35, color: CANDY.sky, r: e.range }); recoil[`${e.x},${e.y}`] = 0.3; break;
        case 'crowAll': text(e.x ?? s.W / 2, e.y ?? s.H * 0.3, 'COCK-A-DOODLE-DOO!', CANDY.cherry, 26); shake = 0.2; break;
        case 'breeze': text(s.W / 2, s.H * 0.3, 'The wind\'s changed!', CANDY.sky, 24); break;
        case 'splosh': confetti(e.x, e.y, 10, [CANDY.cherry, CANDY.lemon, CANDY.blueberry], 110); break;
        case 'shushed': text(e.x, e.y - 30, 'Shhh...', CANDY.sky, 22); break;
        case 'rubbed': text(e.x, e.y - 26, 'Rubbed out!', CANDY.cream, 15); break;
        case 'soldOut': text(e.x, e.y - 40, 'Got plenty!', CANDY.lemon, 15); break;
        case 'whee': text(e.x, e.y - 36, 'Wheee!', CANDY.lemon, 22); confetti(e.x, e.y, 8, [CANDY.lemon, CANDY.bubblegum, CANDY.sky]); break;
        case 'gulp': this.gulping[e.id] = 1; break;
        case 'merge': this.gulping[e.id] = 1.4; shake = 0.5; text(e.x, e.y - 80, e.left > 1 ? 'Two in one!' : 'ONE BIG ONE!', CANDY.bubblegum, 32); confetti(e.x, e.y - 20, 40, [CANDY.grape, CANDY.bubblegum, CANDY.sky, CANDY.lemon]); break;
        case 'burp': this.gulping[e.id] = 1.4; shake = 0.2; text(e.x, e.y - 70, 'BUUURP!', CANDY.lime, 30); confetti(e.x, e.y - 20, 18, [CANDY.lime, CANDY.mint, '#ffffff']); break;
        case 'warp': confetti(e.x, e.y, 3, [CANDY.strawberry, CANDY.sky, '#ffffff']); confetti(e.tx, e.ty, 4, [CANDY.strawberry, CANDY.sky, '#ffffff']); break;
        case 'holeMoved': confetti(e.x, e.y, 16, [CANDY.blueberry, CANDY.sky, '#ffffff']); break;
        case 'holeHop': confetti(e.x, e.y, 16, [CANDY.strawberry, CANDY.bubblegum, '#ffffff']); text(e.x, e.y - 30, 'Hop!', CANDY.strawberry, 22); break;
        case 'puff': this.fire = 1; shake = 0.25; break;
        case 'gravity': if (s) text(s.W / 2, s.H * 0.3, e.on ? 'Gravity on!' : 'Gravity off!', e.on ? CANDY.lemon : CANDY.sky, 26); break;
        case 'win': if (s?.level.rocket) this.launch = 0.01; if (s?.level.finale) this.folding = true; for (let i = 0; i < 8; i++) confetti(80 + i * 100, 120 + (i % 3) * 120, 16, SPRINKLES, 200); break;
        default: break;
      }
    },
    update(dt) {
      this.tip = this.folding ? Math.max(0, this.tip - dt / FOLD_SECS) : Math.min(1, this.tip + dt / TIP_SECS);
      this.rise = Math.min(1, this.rise + dt / 1.6);
      this.fire = Math.max(0, this.fire - dt / 1.2);
      for (const k in this.gulping) this.gulping[k] = Math.max(0, this.gulping[k] - dt * 1.6);
      if (this.world) {
        if (this.intro > 0) { this.intro = Math.max(0, this.intro - dt / 2.6); this.yaw = this.home - TAU * this.intro ** 3; }
        this.yaw += this.spin * dt;
        this.spin *= Math.exp(-dt * 3);
        if (this.turning) { this.intro = 0; this.yaw += this.turning * dt * 1.7; }
      }
      if (this.launch) this.launch += dt;
      for (const p of fx) {
        p.life += dt;
        if (p.kind === 'bit') { p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt * 8; }
        if (p.kind === 'text') { p.y += p.vy * dt; p.vy *= 0.97; }
      }
      for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life >= fx[i].max) fx.splice(i, 1);
      for (const key in recoil) { recoil[key] -= dt; if (recoil[key] <= 0) delete recoil[key]; }
      shake = Math.max(0, shake - dt); crowed -= dt;
    },
    /** Round worlds: the basket starts at the front (after one whole turn, to show it's round). */
    aimAt(s) {
      if (this.world === s) return;
      this.world = s;
      this.home = s.basket.x / (s.W / TAU);
      this.pitch = s.globe === 'donut' ? 0.85 : s.globe === 'tree' ? 0.16 : 0.35;
      this.yaw = this.home - TAU; this.intro = 1; this.spin = 0;
    },
    /** Turn it by hand: a drag of dx, dy screen px. */
    drag(dx, dy) {
      const v = this.tiltView;
      if (!v?.big) return;
      this.intro = 0;
      this.yaw -= dx / (v.all * v.k);
      const most = PITCH_MAX[this.world.globe], least = PITCH_MIN[this.world.globe];
      this.pitch = Math.max(least, Math.min(most, this.pitch + dy / (v.all * v.k)));
    },
    /** A big board on a phone: closer in, and you drag it about (null: all of it fits). */
    pan: { x: 0, y: 0 },
    look(s, W, H) {
      if (!s.tall || s.cols < 12) return null;
      const far = W * 0.42, deep = H * 0.3;
      this.pan.x = Math.max(-far, Math.min(far, this.pan.x)); this.pan.y = Math.max(-deep, Math.min(deep, this.pan.y));
      return { zoom: 1.6, ...this.pan };
    },
    /** Screen point → board tile. */
    toCell(px, py) {
      if (this.orbit) { // the nearest place on a ring (or the tower standing there)
        const s = this.orbit, v = this.tiltView;
        let best = [-1, -1], near = Math.max(24, 32 * v.k);
        s.rings.forEach((o, q) => { for (let i = 0; i < o.n; i++) {
          const g = seat(s, q, i), p = v.project(g.x, g.y, R.towerOn(s, i, q) && !this.picked ? 18 : 2), d = Math.hypot(px - p.x, py - p.y);
          if (d < near) { near = d; best = [i, q]; }
        } });
        return best;
      }
      if (this.under) return pickCell(this.under, this.tiltView, px, py, Boolean(this.picked));
      const x = (px - view.ox) / view.k, y = (py - view.oy) / view.k, i = this.sea ? raftAt(this.sea, x, y) : -1;
      if (this.feast) { const n = seatNear(this.feast, x, y); if (n >= 0) return [PAD + n, 0]; }
      return i >= 0 ? [RAFT + i, 0] : this.comb ? cellIn(this.comb, x, y) : R.cellAt(x, y);
    },
    /** Screen → a point on the (flat) board. */
    toBoard(px, py) { return { x: (px - view.ox) / view.k, y: (py - view.oy) / view.k }; },
    /** A board point → screen (for placing the tower panel). */
    toScreen(x, y) {
      if (this.under || this.orbit) return this.tiltView.project(x, y);
      return { x: view.ox + x * view.k, y: view.oy + y * view.k };
    },

    draw(ctx, s, W, H, now, pad = { top: 70, bottom: 110 }) {
      const t = now / 1000;
      this.under = s.open ? s : null;
      this.orbit = s.rings ? s : null;
      this.sea = s.whirl ? s : null;
      this.feast = s.feast?.seats ? s : null;
      this.comb = s.comb ? s : null; // (a honeycomb: layout.js)
      if (s.rings) { drawRings(ctx, s, W, H, t, pad, this, recoil, fx, shake * 10); return; }
      if (s.globe) { this.aimAt(s); drawRound(ctx, s, W, H, t, pad, this, recoil, fx, shake * 10); return; }
      if (s.open) { drawUnder(ctx, s, W, H, t, pad, this, recoil, fx, this.tip, shake * 10); return; }
      const k = Math.min((W - 16) / s.W, (H - pad.top - pad.bottom) / s.H);
      view.k = k;
      view.ox = (W - s.W * k) / 2;
      view.oy = pad.top + (H - pad.top - pad.bottom - s.H * k) / 2;
      // Grass all round.
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, s.level.feast ? feastRound(s.level.look)[0] : s.level.song ? songRound(s.level.look)[0] : s.level.pod ? podRound(s.level.look)[0] : s.level.dream ? nightRound(s.level.look)[0] : s.level.paper ? pageRound(s.level.look)[0] : s.level.drop ? dropRound(s.level.look)[0] : s.level.toy ? toyRound(s.level.look)[0] : s.level.sea ? SEA.deep : EARTH.grassLight);
      g.addColorStop(1, s.level.feast ? feastRound(s.level.look)[1] : s.level.song ? songRound(s.level.look)[1] : s.level.pod ? podRound(s.level.look)[1] : s.level.dream ? nightRound(s.level.look)[1] : s.level.paper ? pageRound(s.level.look)[1] : s.level.drop ? dropRound(s.level.look)[1] : s.level.toy ? toyRound(s.level.look)[1] : s.level.sea ? SEA.mid : EARTH.grassDark);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      const sh = shake > 0 ? shake * 10 : 0;
      ctx.translate(view.ox + (Math.random() - 0.5) * sh, view.oy + (Math.random() - 0.5) * sh);
      ctx.scale(k, k);
      board(ctx, s, t);
      if (s.level.raid) raidMarks(ctx, s, t, this);
      if (s.swap) drawSwapUnder(ctx, s, t);
      // The Tipping: the ants keep digging holes in the picnic (one too many...).
      if (s.level.tip) for (let i = 0, n = 0; i < 40 && n < s.wave * 3; i++) {
        const c = Math.floor(hash(i, 61) * s.cols), r = Math.floor(hash(i, 62) * s.rows);
        if (s.path.keys.has(`${c},${r}`) || R.isRock(s, c, r)) continue;
        n++;
        hole(ctx, (c + 0.5) * R.TILE, (r + 0.5) * R.TILE);
      }
      // Caramel puddles under everything.
      for (const tw of s.towers) {
        if (tw.kind !== 'caramel') continue;
        const st = R.towerStats('caramel', tw.level);
        ctx.beginPath(); ctx.arc(tw.x, tw.y, st.range, 0, TAU);
        ctx.fillStyle = rgba(CANDY.caramel, 0.16); ctx.fill();
        ctx.setLineDash([6, 6]); ctx.strokeStyle = rgba(CANDY.toffee, 0.45); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
      }
      // Lantern light and honey patches, under everything too.
      for (const tw of s.towers) {
        if (tw.kind !== 'lantern' && tw.kind !== 'honey') continue;
        const r = R.towerStats(tw.kind, tw.level).range;
        const col = tw.kind === 'lantern' ? CANDY.lemon : CANDY.gold;
        const g2 = ctx.createRadialGradient(tw.x, tw.y, 0, tw.x, tw.y, r);
        g2.addColorStop(0, rgba(col, 0.22)); g2.addColorStop(1, rgba(col, 0.05));
        ctx.beginPath(); ctx.arc(tw.x, tw.y, r, 0, TAU); ctx.fillStyle = g2; ctx.fill();
        ctx.setLineDash([4, 6]); ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
      }
      // The selected tower's reach.
      if (this.selected && s.towers.includes(this.selected)) {
        if (s.level.rook) drawRook(ctx, this.selected.x, this.selected.y, R.reach(s, this.selected), CANDY.cream); else ring(ctx, this.selected.x, this.selected.y, R.reach(s, this.selected), CANDY.cream);
      }
      // Anthill and basket.
      (s.hills ?? [s.hill]).forEach((h, i) => { if (s.level.pod || (s.level.plain && drawWayIn(ctx, s, h, t, () => hive(ctx, h.x, h.y, t, s, false)))) return; if (s.level.feast) drawTent(ctx, h.x, h.y, t); else if (s.level.song) drawStageDoor(ctx, h.x, h.y, t, s); else if (s.level.dream) drawGate(ctx, h.x, h.y, t); else if (s.level.paper) drawHole(ctx, h.x, h.y, t); else if (s.level.drop) drawStraw(ctx, h.x, h.y, t); else if (s.level.toy) drawToybox(ctx, h.x, h.y, t); else if (s.level.sea) { if (!s.path.routes.every((rt) => rt.air || rt.points[0] !== h)) drawReefGate(ctx, h.x, h.y, t); } else if (s.level.moon) drawBurrow(ctx, h.x, h.y, t); else if (s.level.hive && !(s.level.comb && i === 0)) hive(ctx, h.x, h.y, t, s, i === 0 || Boolean(s.level.comb)); else if (!s.level.rocket) anthill(ctx, h.x, h.y, t, s, i === 0 && !s.level.comb); });
      const bs = s.baskets ?? [s.basket];
      if (s.level.cord) drawCord(ctx, s, t);
      if (s.swap && drawWayOut(ctx, s, t)) { /* (swapart.js) */ } else if (s.level.drop || s.level.pod) { /* (stalls, not a basket: dropart.js) */ } else if (s.level.barn || s.level.letters) drawBarn(ctx, s.basket.x, s.basket.y, t, { dark: s.dark > 0, n: s.level.letters ? s.stolen : Math.min(s.run?.home ?? 0, s.level.panels ?? 0), of: s.level.panels, letters: s.level.letters });
      else if (s.barge) { /* (it's with everybody else, below: it sails) */ } else bs.forEach((b, i) => { if (s.level.sea) drawBoat(ctx, b.x, b.y, t); basket(ctx, b.x, b.y, Math.floor(s.candies / bs.length) + (i < s.candies % bs.length ? 1 : 0), t); });
      if (s.level.feast) topCake(ctx, s, t);
      // Towers and ants, back to front.
      const things = [
        ...(s.swap ? swapThings(ctx, s, t, drawAnt) : []),
        ...(s.level.sea ? seaThings(ctx, s, t) : []),
        ...(s.level.toy ? toyThings(ctx, s, t) : []),
        ...(s.level.drop ? dropThings(ctx, s, t) : []),
        ...(s.level.paper ? pageThings(ctx, s, t) : []),
        ...(s.level.dream ? dreamThings(ctx, s, t) : []),
        ...(s.level.pod ? podThings(ctx, s, t) : []),
        ...(s.level.song ? songThings(ctx, s, t) : []),
        ...(s.level.feast ? feastThings(ctx, s, t) : []),
        ...(s.barge ? [{ y: s.barge.y + 10, draw: () => { drawBoat(ctx, s.barge.x, s.barge.y, t, { weigh: s.barge.weigh }); basket(ctx, s.barge.x, s.barge.y, s.candies, t); } }] : []),
        ...s.towers.map((tw) => ({ y: tw.y, draw: () => drawTower(ctx, tw.kind, tw.x, tw.y, R.TILE, t, { now: s.time, phase: s.song && beatPhase(s), beat: s.song?.beat, tiers: s.level.tiers, level: tw.level, aim: tw.aim, uses: tw.uses, tw: s.level.plain ? plainTower(tw) : tw, bag: isBag(s, tw), playing: (tw.playing || tw.pouring || tw.beam || tw.kind === 'popcorn' || tw.kind === 'firefly') && s.phase === 'wave', recoil: recoil[`${tw.x},${tw.y}`] ?? 0, chewed: tw.chewer ? Math.max(0.05, tw.chewed ?? 0) : 0 }) })),
        ...(s.level.owls ? s.towers.map((tw) => ({ y: tw.y + 1, draw: () => drawPerch(ctx, tw.x, tw.y, t) })) : []),
        ...(s.run?.out ?? []).filter((c) => c.wait <= 0).map((c) => ({ y: runnerAt(s, c).y + 1, draw: () => drawRunner(ctx, s, c, t) })),
        ...(s.level.comb ? [{ y: 5000, draw: () => drawBridges(ctx, s) }] : []), // (over whoever's on the ground, and under the bees)
        ...(s.level.noFly ? [] : chests(s)).map((c) => ({ y: c.y + 1, draw: () => drawChest(ctx, c, t) })),
        ...(s.decoys ?? []).map((c) => { const p = R.pointAt(s, Math.max(0, c.d), c.route); return { y: p.y, draw: () => drawDecoy(ctx, p.x, p.y, t, c.left) }; }),
        ...(s.throne ? [{ y: s.throne.y, draw: () => drawThrone(ctx, s.throne, t, { buzz: s.royal?.t > 0, ours: s.royal?.ours }) }, { y: s.bench.y, draw: () => drawBench(ctx, s.bench, t, !s.ants.some((a) => a.kind === 'judge')) }] : []),
        ...(s.mail?.out ?? []).map((c) => { const p = courierAt(s, c); return { y: p.y, draw: () => drawCourier(ctx, p, c, t) }; }),
        ...s.towers.flatMap((tw) => (tw.knights ?? []).map((n) => ({ y: n.y, draw: () => drawKnight(ctx, n, t + n.i) }))),
        ...s.loose.map((l) => ({ y: l.y, draw: () => looseCandy(ctx, l.x, l.y, l, t) })),
        ...s.ants.map((a) => {
          const p = R.antAt(s, a); if (a.boing && (s.level.song || s.level.feast)) { const q = flung(a); p.x += q.x; p.y += q.y; } if (a.skip) p.y -= skipHeight(a);
          const ang = Math.atan2(p.dy * a.dir, p.dx * a.dir) + (a.rewind ? Math.PI : 0);
          if (R.isUnder(s, a) && s.level.sea) return { y: p.y - 100, draw: () => drawSunk(ctx, p.x, p.y, R.ANTS[a.kind].r, a.kind, t + a.wob * 3) };
          if (R.isUnder(s, a)) return { y: p.y - 100, draw: () => mound(ctx, p.x, p.y, R.ANTS[a.kind].r, t + a.wob * 3) };
          const glide = a.glide ? a.glide.t / GLIDE_SECS : 0, lift = !R.ANTS[a.kind].wings || s.level.plain ? 0 : R.inAir(a) ? 1 - glide : glide;
          if (s.level.pod) return { y: p.y + (R.ANTS[a.kind].r > 20 ? 400 : 440), draw: () => { drawFlyer(ctx, p.x, p.y, Math.atan2(p.dy, p.dx), R.ANTS[a.kind].r, a.kind, t, { id: a.id, still: Boolean(a.on), left: a.left, tug: s.time - (a.tug ?? -9), sneezing: a.dash > 0 }); onBack(ctx, s, a, p, t); } };
          return { y: p.y + (s.level.comb && lift > 0.5 ? 6000 : lift * 40), draw: () => {
            const r = R.ANTS[a.kind].r;
            const wob = Math.sin(t * 9 + a.wob * 6) * 1.2;
            if (s.level.sea && !R.ANTS[a.kind].sea) drawRubberRing(ctx, p.x, p.y + 3, r);
            drawAnt(ctx, p.x + (a.dir > 0 ? -1 : 1) * p.dy * wob, p.y + (a.dir > 0 ? 1 : -1) * p.dx * wob, ang, r, a.kind, a.chew ? t : t + a.wob * 3, { lift, zip: s.level.empire && zipping(a), blowing: a.blowing > 0, joking: a.joking > 0, ...(s.level.plain ? plainOpts(s, a) : R.ANTS[a.kind].toy ? toyOpts(s, a) : R.ANTS[a.kind].drop ? microbeOpts(s, a) : R.ANTS[a.kind].paper ? paperOpts(s, a) : R.ANTS[a.kind].song ? songOpts(s, a) : R.ANTS[a.kind].feast ? cousinOpts(s, a) : R.ANTS[a.kind].dream ? { awake: !asleep(a), still: a.hug > 0 || a.five > 0 || !asleep(a) } : null), cold: a.cold, heat: a.cold ? a.heat / a.max / COSY : 0, bare: a.bare, stamps: a.stamps, scared: a.scared, dim: a.dive > 0 && !(a.shown > 0), bubbled: a.inBubble > s.time, busy: a.busy, faint: a.faint, dash: a.dash > 0, clapping: a.busy > 0 && a.clapped === a.dir && !(a.lit > 0 && a.shy > 3), spray: a.kind === 'skunk' && ((a.trick ?? 0) + 0.8) % 4.4 < 1.4, letters: s.level.letters, nap: a.nap, wax: a.wax > 0 && !s.level.plain ? a.wax / (R.ANTS[a.kind].wax * s.level.tough) : 0, stamping: a.stamping, carry: a.carry, hit: a.hit / 0.15, id: a.id, chew: !!a.chew, shield: a.shield, doodling: a.doodling, coffee: a.coffee || a.trip?.phase === 'sip', sipping: a.trip?.phase === 'sip' });
            if (s.level.dream) sleepOver(ctx, s, a, p, r, t);
            if (s.level.song) songOn(ctx, s, a, p, t);
            if (s.level.feast) cousinOn(ctx, s, a, p, t);
            if (a.nap) drawZs(ctx, p.x, p.y - r - 8, t);
            if (a.laugh > 0) drawHaHa(ctx, p.x, p.y - r - 10 - lift * 18, t + a.wob);
            if (a.slow < 1) { ctx.fillStyle = rgba(CANDY.caramel, 0.6); ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.6, r * 1.1, r * 0.4, 0, 0, TAU); ctx.fill(); }
            if (a.hp < a.max && !s.level.dream && a.kind !== 'echo9' && a.kind !== 'platypus') hpBar(ctx, p.x, p.y - r - 12 - (R.ANTS[a.kind].fly ? 16 * r / 11 : lift * 18), r * 2.2, a.hp / a.max);
          } };
        }),
      ].sort((a, b) => a.y - b.y);
      for (const th of things) th.draw();
      if (s.phase === 'wave') for (const tw of s.towers) if (tw.beam) drawBeam(ctx, tw, t);
      for (const d of s.dust ?? []) d.stink ? drawStink(ctx, d, t) : drawDust(ctx, d, DUST_WIDE * 0.85, t);
      if (s.dust?.length && s.level.moon) for (const tw of s.towers) if (stunk(s, tw)) drawPeeyew(ctx, tw, t);
      if (s.dust?.some((d) => !d.stink)) for (const tw of s.towers) if (sneezing(s, tw)) { ctx.font = '800 13px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = CANDY.licorice; ctx.fillStyle = CANDY.cream; const up = Math.abs(Math.sin(t * 3 + tw.id)) * 5; ctx.strokeText('Achoo!', tw.x, tw.y - 34 - up); ctx.fillText('Achoo!', tw.x, tw.y - 34 - up); }
      // Shots.
      for (const shot of s.shots) {
        if (shot.kind === 'cannon') {
          shadow(ctx, shot.x, shot.y + 10, 6, 2.5, 0.2);
          ball(ctx, shot.x, shot.y, 7, CANDY.cherry, { line: 1 });
        } else if (shot.kind === 'lollipop') {
          ctx.save(); ctx.translate(shot.x, shot.y); ctx.rotate(shot.spin ?? 0);
          tube(ctx, () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 9); }, CANDY.cream, 2);
          ball(ctx, 0, 0, 5, shot.tint ? tintOf(shot.tint) : CANDY.strawberry, { line: 1 });
          ctx.restore();
        } else {
          const k2 = Math.min(1, shot.t / shot.flight);
          shadow(ctx, shot.fx + (shot.tx - shot.fx) * k2, shot.fy + (shot.ty - shot.fy) * k2 + 8, 7, 3, 0.2);
          ctx.save(); ctx.translate(shot.x, shot.y); ctx.rotate(shot.t * 14);
          rrect(ctx, -3.5, -8, 7, 14, 3); ctx.fillStyle = CANDY.mint; ctx.fill(); outline(ctx, CANDY.mint, 1);
          ball(ctx, 0, -9, 2.4, CANDY.cherry, { glossy: false, line: 0.6 });
          ctx.restore();
        }
      }
      weather(ctx, s, t);
      if (s.swap) drawSwapOver(ctx, s, t);
      if (s.phase === 'wave' || s.phase === 'raid') for (const tw of s.towers) if (tw.shining) drawSpotBeam(ctx, tw);
      if (s.level.moon) drawTricks(ctx, s, t);
      if (s.level.sea) drawSeaOver(ctx, s, t);
      if (s.level.toy) drawToyOver(ctx, s, t);
      if (s.level.drop) { drawWays(ctx, s, t); drawDropOver(ctx, s, t); }
      if (s.level.paper) drawPageOver(ctx, s, t);
      if (s.level.dream) drawNightOver(ctx, s, t);
      if (s.level.pod) drawSkyOver(ctx, s, t);
      if (s.level.song) drawSongOver(ctx, s, t);
      if (s.level.feast) drawFeastOver(ctx, s, t);
      if (s.level.stamps) { const p = s.mail.route.points.at(-1); drawStampCount(ctx, { x: Math.min(p.x, s.W - s.level.stamps * 13 - 40), y: p.x > s.W - s.level.stamps * 13 - 40 ? p.y + 34 : p.y }, s.mail.posted, s.level.stamps); }
      if (canDecoy(s)) for (const b of s.baskets ?? [s.basket]) { ctx.font = '800 15px "Baloo 2",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = CANDY.licorice; ctx.fillStyle = CANDY.lemon; const y = b.y - 46 - Math.abs(Math.sin(t * 3)) * 5; ctx.strokeText(`TAP! Decoy ${DECOY_COST}`, Math.min(b.x, s.W - 52), y); ctx.fillText(`TAP! Decoy ${DECOY_COST}`, Math.min(b.x, s.W - 52), y); }
      if (s.level.rocket) rocket(ctx, s.hill.x, s.hill.y + 14, t, { fuel: s.stolen / R.CANDIES, fire: this.fire, up: this.launch });
      // Where a new tower would go.
      if (this.picked && this.hover && s.phase !== 'won' && s.phase !== 'lost') ghost(ctx, s, this.picked, this.hover.c, this.hover.r, t);
      for (const p of fx) drawFx(ctx, p);
      ctx.restore();
    },
  };
}

/** A honeycomb of a board, in three soft shades (no two alike side by side). */
function combs(ctx, s, ca, cb) {
  ctx.fillStyle = shade(cb, 0.12); ctx.fillRect(0, 0, s.W, s.H);
  const far = R.TILE / Math.sqrt(3) - 1, turn = s.comb.tall ? 0 : Math.PI / 6, shades = [ca, cb, mix(ca, cb, 0.5)];
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
    const { x, y } = mid(s, c, r), [a, b] = s.comb.tall ? [r, c] : [c, r]; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const w = turn + i * Math.PI / 3; if (i) ctx.lineTo(x + Math.cos(w) * far, y + Math.sin(w) * far); else ctx.moveTo(x + Math.cos(w) * far, y + Math.sin(w) * far); }
    ctx.closePath(); ctx.fillStyle = shades[(a + (b % 2) * (s.comb.shift ? 2 : 1)) % 3]; ctx.fill();
  }
}
/** The parts of the board that never move are painted once and kept as a picture: painting 240 tiles every frame is slow on a phone. */
const kept = { pic: null, was: [] };
const EDGE = 30; // (a bit of room round the outside, for anything that pokes out)
function keep(ctx, s, paint) {
  const m = ctx.getTransform?.();
  if (!(m?.a > 0) || m.b || m.c || typeof document === 'undefined' || !document.createElement) { paint(ctx); return; }
  const w = Math.ceil((s.W + EDGE * 2) * m.a), h = Math.ceil((s.H + EDGE * 2) * m.a), now = [s.level, s.path, s.path.routes?.length, s.path.cells.length, s.comb, s.cols, s.rows, m.a];
  if (!kept.pic || now.some((q, i) => q !== kept.was[i])) {
    kept.pic ??= document.createElement('canvas'); const c = kept.pic.getContext?.('2d'); if (!c) { paint(ctx); return; }
    kept.pic.width = w; kept.pic.height = h; c.setTransform(m.a, 0, 0, m.a, EDGE * m.a, EDGE * m.a); paint(c); kept.was = now;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, Math.round(m.e - EDGE * m.a), Math.round(m.f - EDGE * m.a)); ctx.drawImage(kept.pic, 0, 0); ctx.restore(); // (on whole pixels, so it's sharp)
}
const MOVES = new Set(['harbor', 'stage']); // (waves and twinkles: these do have to be painted every time)

function board(ctx, s, t) {
  if (s.level.sea) { drawSeaBoard(ctx, s, t); return; }
  if (s.level.toy) { drawToyBoard(ctx, s, t); return; }
  if (s.level.drop) { drawDropBoard(ctx, s, t); return; }
  if (s.level.paper) { drawPageBoard(ctx, s, t); return; }
  if (s.level.dream) { drawNightBoard(ctx, s, t); return; }
  if (s.level.pod) { drawSkyBoard(ctx, s, t); return; }
  if (s.level.song) { drawSongBoard(ctx, s, t); return; }
  if (s.level.feast) { drawFeastBoard(ctx, s, t); return; }
  keep(ctx, s, (c) => stillBoard(c, s));
  const theme = s.level.theme ?? 'grass', places = s.level.zones ? true : MOVES.has(theme);
  if (places) for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const place = s.level.zones ? zoneAt(s, c, r) : theme; if (MOVES.has(place) && !s.path.keys.has(`${c},${r}`) && !(s.level.zone && !R.inZone(s, c, r))) placeBit(ctx, place, c, r, t); }
  movingBoard(ctx, s, t, theme);
}
function stillBoard(ctx, s) {
  const T = R.TILE;
  const theme = s.level.theme ?? 'grass';
  const [ca, cb, edge] = THEMES[theme] ?? THEMES.grass;
  const grassy = theme === 'grass' || theme === 'rain' || theme === 'night';
  // Soft checker of tiles (grass, a picnic blanket, kitchen tiles, sand, snow).
  if (s.comb) combs(ctx, s, ca, cb);
  for (let c = 0; c < s.cols; c++) {
    for (let r = 0; r < s.rows; r++) {
      const place = s.level.zones ? zoneAt(s, c, r) : theme;
      if (!s.comb) { const own = place === theme ? null : THEMES[place]; ctx.fillStyle = (c + r) % 2 ? own?.[0] ?? ca : own?.[1] ?? cb; ctx.fillRect(c * T, r * T, T, T); }
      if (PLACES[place]) { if (!s.path.keys.has(`${c},${r}`) && !(MOVES.has(place) && !(s.level.zone && !R.inZone(s, c, r)))) placeBit(ctx, place, c, r, 0); continue; }
      if (place !== theme) { if (!s.path.keys.has(`${c},${r}`)) themeBit(ctx, place, c, r, T); continue; }
      if (!grassy) { if (!s.path.keys.has(`${c},${r}`)) themeBit(ctx, theme, c, r, T); continue; }
      // A few tufts and flowers for life.
      if (hash(c, r, 1) < 0.35 && !s.path.keys.has(`${c},${r}`)) {
        const at = mid(s, c, r), x = at.x - T / 2 + 10 + hash(c, r, 2) * (T - 20), y = at.y - T / 2 + 10 + hash(c, r, 3) * (T - 20);
        if (hash(c, r, 4) < 0.3) {
          for (let i = 0; i < 5; i++) ball(ctx, x + Math.cos(i * 1.26) * 3, y + Math.sin(i * 1.26) * 3, 2.2, SPRINKLES[(c + r) % 5] === '#ffffff' ? CANDY.bubblegum : SPRINKLES[(c + r) % 5], { glossy: false, line: 0.5 });
          ball(ctx, x, y, 1.8, CANDY.lemon, { glossy: false, line: 0.5 });
        } else {
          ctx.strokeStyle = EARTH.grassDark; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x - 4, y - 5); ctx.moveTo(x, y); ctx.lineTo(x, y - 7); ctx.moveTo(x + 3, y); ctx.lineTo(x + 4, y - 5); ctx.stroke();
        }
      }
    }
  }
  // One Side Only: the other side is fenced off.
  if (s.level.zone) {
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
      if (R.inZone(s, c, r) || s.path.keys.has(`${c},${r}`)) continue;
      ctx.fillStyle = rgba(CANDY.licorice, 0.18); ctx.fillRect(c * T, r * T, T, T);
      ctx.strokeStyle = rgba(CANDY.cream, 0.5); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c * T + 14, r * T + 14); ctx.lineTo(c * T + T - 14, r * T + T - 14); ctx.moveTo(c * T + T - 14, r * T + 14); ctx.lineTo(c * T + 14, r * T + T - 14); ctx.stroke();
    }
  }
  // A soft frame.
  ctx.strokeStyle = edge; ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, s.W - 3, s.H - 3);
  // The cookie-crumb path.
  // (Every route: all the edges first, then all the fills, so forks join up.)
  const { routes, line } = ground(ctx, s);
  line(); ctx.strokeStyle = shade(CANDY.cookie, 0.35); ctx.lineWidth = T * 0.78; ctx.stroke();
  line(); ctx.strokeStyle = CANDY.cookie; ctx.lineWidth = T * 0.7; ctx.stroke();
  line(); ctx.strokeStyle = rgba(CANDY.peanut, 0.8); ctx.lineWidth = T * 0.36; ctx.stroke();
  // Crumbs and chocolate chips along it.
  const odd = Boolean(s.comb || s.level.curvy); // (a swoop doesn't fill its tiles: keep the crumbs on the line)
  for (const [i, [c, r]] of (odd ? routes.flatMap((rt) => Array.from({ length: Math.floor(rt.length / T) }, (_, n) => { const p = R.pointAt(s, (n + 0.5) * T, s.path.routes.indexOf(rt)); return [p.x / T - 0.5, p.y / T - 0.5]; })) : s.path.cells).entries()) {
    for (let j = 0; j < 3; j++) {
      const spread = odd ? 0.4 : 0.6, x = (c + 0.5 + (hash(i, j, 7) - 0.5) * spread) * T, y = (r + 0.5 + (hash(i, j, 9) - 0.5) * spread) * T;
      ctx.fillStyle = j ? rgba(CANDY.chocolate, 0.55) : rgba(CANDY.cream, 0.7);
      ctx.beginPath(); ctx.arc(x, y, j ? 2 : 1.5, 0, TAU); ctx.fill();
    }
  }
}
/** The paths on the ground, and how to trace them. */
function ground(ctx, s) {
  const routes = (s.path.routes ?? [s.path]).filter((rt) => !rt.under && !rt.air);
  const line = () => {
    ctx.beginPath();
    for (const rt of routes) rt.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  return { routes, line };
}
function movingBoard(ctx, s, t, theme) {
  const T = R.TILE, { routes, line } = ground(ctx, s);
  // Conveyor Belt: grey stripes rolling along towards the basket.
  if (theme === 'belt') {
    ctx.save();
    line(); ctx.strokeStyle = rgba(EARTH.stone, 0.85); ctx.lineWidth = T * 0.62; ctx.stroke();
    ctx.setLineDash([6, 14]); ctx.lineDashOffset = -t * 40;
    line(); ctx.strokeStyle = rgba(CANDY.licorice, 0.35); ctx.lineWidth = T * 0.5; ctx.stroke();
    ctx.restore();
  }
  // Little arrows showing the way (out to the basket).
  ctx.fillStyle = rgba(CANDY.chocolate, 0.25);
  routes.forEach((rt) => {
    const ri = s.path.routes.indexOf(rt);
    for (let d = 70; d < rt.length - 40; d += 140) {
      const p = R.pointAt(s, d + ((t * 30) % 140), ri);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.dy, p.dx));
      ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  });
  // Where flying ants fly: a dotted trail of little sky-blue dots over the grass.
  for (const rt of s.path.routes ?? []) {
    if (!rt.air || rt.comb) continue;
    ctx.fillStyle = rgba(CANDY.sky, 0.55);
    for (let d = 40; d < rt.length - 40; d += 22) {
      const k = (d + t * 40) % rt.length;
      const a = rt.points[0], b = rt.points[rt.points.length - 1];
      ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * (k / rt.length), a.y + (b.y - a.y) * (k / rt.length), 2.6, 0, TAU); ctx.fill();
    }
  }
  // Tunnels: a dotted line of loose earth between two holes.
  for (const tn of s.tunnels ?? []) {
    ctx.setLineDash([4, 10]); ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(EARTH.soilDark, 0.45); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(tn.a.x, tn.a.y); ctx.lineTo(tn.b.x, tn.b.y); ctx.stroke();
    ctx.setLineDash([]);
    for (const h of [tn.a, tn.b]) hole(ctx, h.x, h.y);
  }
  if (s.level.moon) { drawPaws(ctx, s); drawStitches(ctx, s, t); }
  if (s.mail) drawMailway(ctx, s, t);
  for (const [c, r] of s.stamps ?? []) drawStamp(ctx, c, r);
  for (const [c, r] of [...(s.wall ?? [])].sort((p, q) => p[1] - q[1])) s.level.mud ? drawMud(ctx, c, r, t) : drawWall(ctx, c, r);
  // Candy rocks: nothing can be built on them.
  for (const [c, r] of s.rockList ?? []) drawRock(ctx, mid(s, c, r).x, mid(s, c, r).y, T, c * 31 + r * 17, t);
}

/** A tower as its own drawing wants to see it, when it's a long way from home (nothing of its arc's rules to show). */
const plainTower = (tw) => ({ id: tw.id, kind: tw.kind, level: tw.level, x: tw.x, y: tw.y, aim: tw.aim ?? 0, rang: tw.rang ?? -9, hue: 'r', star: 'ants', at: 'small', way: 0, ready: true, on: true, hushed: 0 });
/** A little something on a tile, for each place. */
function themeBit(ctx, theme, c, r, T) {
  const h = hash(c, r, 11);
  const x = c * T + 12 + hash(c, r, 12) * (T - 24), y = r * T + 12 + hash(c, r, 13) * (T - 24);
  if (theme === 'blanket') {
    // checks on the cloth
    ctx.fillStyle = rgba(CANDY.berryRed, 0.12); ctx.fillRect(c * T + T * 0.45, r * T, T * 0.1, T); ctx.fillRect(c * T, r * T + T * 0.45, T, T * 0.1);
    if (h < 0.12) for (let i = 0; i < 3; i++) ball(ctx, x + i * 4, y + (i % 2) * 3, 2.2, CANDY.cookie, { glossy: false, line: 0.5 });
  } else if (theme === 'kitchen' || theme === 'belt') {
    ctx.strokeStyle = rgba(CANDY.sky, 0.35); ctx.lineWidth = 1; ctx.strokeRect(c * T + 1, r * T + 1, T - 2, T - 2);
    if (h < 0.08) sprinkle(ctx, x, y, 7, h * 40, SPRINKLES[Math.floor(h * 60) % 5]);
  } else if (theme === 'sand') {
    if (h < 0.3) { ctx.fillStyle = rgba(CANDY.caramel, 0.35); ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.arc(x + 5, y + 3, 1.2, 0, TAU); ctx.fill(); }
    else if (h < 0.36) { ctx.beginPath(); ctx.ellipse(x, y, 5, 3.5, 0, Math.PI, 0); ctx.fillStyle = CANDY.bubblegum; ctx.fill(); outline(ctx, CANDY.bubblegum, 0.8); }
  } else if (theme === 'snow') {
    if (h < 0.25) { ctx.fillStyle = rgba(CANDY.sky, 0.35); ctx.beginPath(); ctx.ellipse(x, y, 7, 3, 0, 0, TAU); ctx.fill(); }
  }
}

/** Night (dark, with each tower's light) and rain, over the board. */
function weather(ctx, s, t) {
  if (s.level.moon) { if (!(s.dark > 0)) drawMoonlight(ctx, s, t); for (const f of s.fog ?? []) drawFog(ctx, f, t); }
  if (R.isNight(s) || s.level.rocket) { // (the rocket's night is only for looks: towers see as far as ever)
    ctx.save();
    ctx.fillStyle = rgba(CANDY.blackberry, 0.42);
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.globalCompositeOperation = 'lighter';
    for (const tw of s.towers) {
      const r = tw.kind === 'lantern' ? R.towerStats('lantern', tw.level).range : R.reach(s, tw);
      const g = ctx.createRadialGradient(tw.x, tw.y, 0, tw.x, tw.y, r);
      g.addColorStop(0, rgba(CANDY.lemon, tw.kind === 'lantern' ? 0.45 : 0.22)); g.addColorStop(1, rgba(CANDY.lemon, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tw.x, tw.y, r, 0, TAU); ctx.fill();
    }
    if (s.level.hive) for (const a of s.ants) if (R.ANTS[a.kind].wings && a.kind !== 'moth') { const p = R.antAt(s, a); drawHeadlamp(ctx, p.x, p.y - (R.inAir(a) ? 18 : 0), Math.atan2(p.dy * a.dir, p.dx * a.dir)); }
    ctx.restore();
    // stars and a moon in the corner
    ball(ctx, s.W - 40, 36, 16, s.level.rocket ? CANDY.bubblegum : CANDY.vanilla, { line: 1 }); // (that's where it's going)
    for (let i = 0; i < 12; i++) sparkle(ctx, hash(i, 1, 5) * s.W, hash(i, 2, 5) * s.H * 0.4, 3, t * 2 + i, '#ffffff');
  }
  if (s.level.rain || s.level.theme === 'rain') {
    ctx.save();
    ctx.strokeStyle = rgba(CANDY.sky, 0.5); ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      const x = (hash(i, 3, 3) * s.W + t * 60) % s.W, y = (hash(i, 4, 4) * s.H + t * 380) % s.H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke();
    }
    ctx.restore();
  }
}

const ROCK_CANDY = [CANDY.bubblegum, CANDY.sky, CANDY.mint, CANDY.grape, CANDY.lemon];

/** A big grey boulder with rock-candy crystals poking out, filling a tile of size T. */
export function drawRock(ctx, x, y, T, n = 0, t = 0) {
  const k = T / 56;
  shadow(ctx, x + 4 * k, y + 14 * k, 25 * k, 9 * k, 0.3);
  // A lumpy outline: points round a circle, pushed in and out a bit.
  const pts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU - 0.3;
    const rr = (19 + hash(n, i, 3) * 5) * k;
    pts.push([x + Math.cos(a) * rr * 1.08, y + 2 * k + Math.sin(a) * rr * 0.86]);
  }
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const [qx, qy] = pts[(i + 1) % pts.length];
    if (i === 0) ctx.moveTo((px + qx) / 2, (py + qy) / 2);
    else ctx.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2);
  });
  ctx.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - 18 * k, y - 18 * k, x + 18 * k, y + 20 * k);
  g.addColorStop(0, mix(EARTH.stone, CANDY.cream, 0.45));
  g.addColorStop(1, shade(EARTH.stone, 0.18));
  ctx.fillStyle = g; ctx.fill();
  outline(ctx, EARTH.stone, 1.8);
  // A crack and a soft top-left shine.
  ctx.strokeStyle = shade(EARTH.stone, 0.3); ctx.lineWidth = 1.4 * k; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 6 * k, y + 14 * k); ctx.lineTo(x + 9 * k, y + 7 * k); ctx.lineTo(x + 14 * k, y + 5 * k); ctx.stroke();
  ctx.fillStyle = rgba(CANDY.cream, 0.45);
  ctx.beginPath(); ctx.ellipse(x - 8 * k, y - 7 * k, 7 * k, 4 * k, -0.6, 0, TAU); ctx.fill();
  // Rock-candy crystals growing out of the top.
  const m = 2 + Math.floor(hash(n, 9, 1) * 2);
  for (let i = 0; i < m; i++) {
    const col = ROCK_CANDY[Math.floor(hash(n, i, 5) * ROCK_CANDY.length)];
    const cx = x + (-8 + i * 9 + hash(n, i, 6) * 4) * k, cy = y - 4 * k + hash(n, i, 7) * 6 * k;
    const h = (9 + hash(n, i, 8) * 6) * k, w = 4.2 * k, tilt = (i - (m - 1) / 2) * 0.35;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
    ctx.beginPath();
    ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.7); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.7); ctx.lineTo(w, 0); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    outline(ctx, col, 1.4);
    ctx.fillStyle = rgba(CANDY.cream, 0.6);
    ctx.beginPath(); ctx.moveTo(-w * 0.6, -1 * k); ctx.lineTo(-w * 0.6, -h * 0.66); ctx.lineTo(-w * 0.1, -h * 0.86); ctx.lineTo(-w * 0.1, -1 * k); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  sparkle(ctx, x - 6 * k, y - 16 * k, 3.5 * k, t * 2 + n);
}

/** The ants' rocket: a candy-striped cone, its foot at (x, y). fuel, fire: 0..1; up: seconds since take-off. */
export function rocket(ctx, x, y, t, { fuel = 0, fire = 0, up = 0 } = {}) {
  const go = up > 0, high = Math.max(0, up - 0.8), burn = go ? 1 : fire;
  const rattle = burn > 0.2 ? Math.sin(t * 60) * 1.5 : 0;
  if (!high) shadow(ctx, x + 6, y + 4, 34, 12, 0.3);
  if (burn > 0) for (let i = 0; i < 9; i++) { // smoke rolling out along the ground
    const k = (t * 1.3 + i / 9) % 1, side = i % 2 ? 1 : -1;
    ctx.fillStyle = rgba(CANDY.cream, 0.75 * (1 - k) * burn); ctx.beginPath(); ctx.arc(x + side * k * (30 + i * 5), y + 2 - k * 12, 7 + k * 15, 0, TAU); ctx.fill();
  }
  ctx.save(); ctx.translate(x + rattle, y - 12 - high * high * 260);
  if (burn > 0) for (const [w, h, col] of [[13, 46, CANDY.tangerine], [8, 32, CANDY.lemon], [4, 18, '#ffffff']]) {
    const len = h * burn * (0.85 + Math.sin(t * 40 + w) * 0.15) * (go ? 1.5 : 1);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-w, 6); ctx.quadraticCurveTo(-w, 6 + len * 0.6, 0, 6 + len); ctx.quadraticCurveTo(w, 6 + len * 0.6, w, 6); ctx.closePath(); ctx.fill();
  }
  for (const side of [-1, 1]) { // fins
    ctx.beginPath(); ctx.moveTo(side * 14, -26); ctx.quadraticCurveTo(side * 32, -14, side * 30, 10); ctx.lineTo(side * 13, 2); ctx.closePath();
    ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1.5);
  }
  rrect(ctx, -10, 0, 20, 8, 3); ctx.fillStyle = EARTH.stone; ctx.fill(); outline(ctx, EARTH.stone, 1.3);
  const body = () => { ctx.beginPath(); ctx.moveTo(-16, 2); ctx.bezierCurveTo(-26, -34, -18, -66, 0, -84); ctx.bezierCurveTo(18, -66, 26, -34, 16, 2); ctx.closePath(); };
  body(); ctx.fillStyle = CANDY.cream; ctx.fill();
  ctx.save(); body(); ctx.clip();
  ctx.strokeStyle = CANDY.bubblegum; ctx.lineWidth = 7; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-28, -2 - i * 17); ctx.lineTo(28, -16 - i * 17); ctx.stroke(); }
  ctx.fillStyle = CANDY.cherry; ctx.fillRect(-30, -90, 60, 26);
  ctx.fillStyle = rgba(CANDY.blackberry, 0.14); ctx.fillRect(8, -90, 24, 96);
  ctx.restore(); body(); outline(ctx, CANDY.bubblegum, 1.8);
  // A window with somebody in it, and the tank: it fills up with your candy.
  ball(ctx, 0, -46, 10.5, CANDY.gold, { glossy: false, line: 1.4 }); ball(ctx, 0, -46, 8, CANDY.sky, { glossy: false, line: 0.8 });
  ball(ctx, 0, -43, 5, CANDY.chocolate, { glossy: false, line: 0.8 }); eyes(ctx, 0, -44, 2.2, 1.5, t);
  rrect(ctx, -5, -29, 10, 24, 5); ctx.fillStyle = CANDY.blackberry; ctx.fill(); outline(ctx, CANDY.gold, 1.4);
  const f = Math.max(0, Math.min(1, fuel)) * 20;
  if (f > 0) { rrect(ctx, -3, -7 - f, 6, f, Math.min(3, f / 2)); ctx.fillStyle = CANDY.lime; ctx.fill(); }
  gloss(ctx, -8, -58, 7, 0.5);
  ctx.restore();
}

/** The Wax Tax: a beehive, with the candy they've taken piled on top. */
export function hive(ctx, x, y, t, s, pile) {
  drawHive(ctx, x, y - 4, 26, 'lemon', 0, t);
  if (pile) for (let i = 0; i < Math.min(10, s.stolen); i++) gumdrop(ctx, x - 14 + (i % 5) * 7, y - 34 - Math.floor(i / 5) * 7, 4, CANDY_COLORS[i % CANDY_COLORS.length]);
}

export function anthill(ctx, x, y, t, s, pile = true) {
  shadow(ctx, x + 4, y + 18, 34, 12, 0.3);
  ctx.beginPath();
  ctx.moveTo(x - 32, y + 18);
  ctx.quadraticCurveTo(x - 22, y - 22, x, y - 26);
  ctx.quadraticCurveTo(x + 22, y - 22, x + 32, y + 18);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - 30, y - 26, x + 30, y + 18);
  g.addColorStop(0, EARTH.soilLight);
  g.addColorStop(1, EARTH.soilDark);
  ctx.fillStyle = g; ctx.fill();
  outline(ctx, EARTH.soil, 1.6);
  ctx.fillStyle = rgba(CANDY.cream, 0.5);
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(x + (hash(i, 1) - 0.5) * 44, y + 10 - hash(i, 2) * 26, 1.4, 0, TAU); ctx.fill(); }
  oval(ctx, x + 2, y - 2, 9, 6, EARTH.soilDark, { glossy: false, line: 1 });
  ctx.fillStyle = CANDY.licorice;
  ctx.beginPath(); ctx.ellipse(x + 2, y - 1, 6, 4, 0, 0, TAU); ctx.fill();
  // Stolen candies piled on top.
  if (pile) for (let i = 0; i < Math.min(10, s.stolen); i++) gumdrop(ctx, x - 14 + (i % 5) * 7, y - 22 - Math.floor(i / 5) * 7, 4, CANDY_COLORS[i % CANDY_COLORS.length]);
  // A little flag.
  tube(ctx, () => { ctx.beginPath(); ctx.moveTo(x + 18, y - 4); ctx.lineTo(x + 18, y - 40); }, CANDY.cream, 2);
  ctx.beginPath(); ctx.moveTo(x + 18, y - 40); ctx.lineTo(x + 34, y - 34 + Math.sin(t * 4) * 2); ctx.lineTo(x + 18, y - 28); ctx.closePath();
  ctx.fillStyle = CANDY.cherry; ctx.fill(); outline(ctx, CANDY.cherry, 1);
}

/**
 * Ant Raid marks: the tunnels you dug (loose earth along the path between
 * two holes), the path your ants will take (bright moving dots), and where a
 * tunnel would go.
 */
function raidMarks(ctx, s, t, scene) {
  const T = R.TILE;
  for (const tn of s.digs ?? []) {
    ctx.save();
    ctx.setLineDash([5, 9]); ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(EARTH.soilDark, 0.55); ctx.lineWidth = T * 0.42;
    ctx.beginPath();
    for (let d = tn.a; d <= tn.b; d += 8) { const p = R.pointAt(s, d, tn.route); d === tn.a ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    ctx.restore();
    for (const h of [tn.from, tn.to]) hole(ctx, h.x, h.y);
  }
  if (s.phase !== 'won') {
    const rt = s.path.routes[s.pick];
    const pulse = 0.55 + 0.25 * Math.sin(t * 4);
    ctx.save(); ctx.globalAlpha = pulse;
    for (let d = 20; d < rt.length - 20; d += 34) {
      const p = R.pointAt(s, (d + t * 50) % rt.length, s.pick);
      ball(ctx, p.x, p.y, 4.2, CANDY.bubblegum, { glossy: false, line: 0.8 });
    }
    ctx.restore();
    const h = rt.points[0];
    ctx.fillStyle = rgba(CANDY.bubblegum, 0.25 + 0.15 * Math.sin(t * 4));
    ctx.beginPath(); ctx.arc(h.x, h.y, 40, 0, TAU); ctx.fill();
  }
  const hv = scene.hover;
  if (scene.digging && hv && s.path.keys.has(`${hv.c},${hv.r}`)) {
    const x = (hv.c + 0.5) * T, y = (hv.r + 0.5) * T;
    ctx.save(); ctx.globalAlpha = 0.6 + 0.2 * Math.sin(t * 6); hole(ctx, x, y); ctx.restore();
  }
}

/** A tunnel hole in the path. */
function hole(ctx, x, y) {
  oval(ctx, x, y + 2, 17, 11, EARTH.soilLight, { glossy: false, line: 1.4 });
  ctx.fillStyle = EARTH.soilDark;
  ctx.beginPath(); ctx.ellipse(x, y + 3, 11, 7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = CANDY.licorice;
  ctx.beginPath(); ctx.ellipse(x, y + 4, 7.5, 4.5, 0, 0, TAU); ctx.fill();
}

/** An ant under the ground: a little moving hump of earth. */
function mound(ctx, x, y, r, t) {
  const bob = Math.sin(t * 10) * 1.2;
  oval(ctx, x, y + 2, r * 0.9, r * 0.55 + bob * 0.3, EARTH.soilLight, { glossy: false, line: 1 });
  ctx.fillStyle = rgba(EARTH.soilDark, 0.6);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + (i - 1) * r * 0.45, y + bob - r * 0.1, 1.6, 0, TAU); ctx.fill(); }
}

export function basket(ctx, x, y, n, t) {
  shadow(ctx, x + 4, y + 20, 34, 11, 0.3);
  // Candies piled in (behind the front rim).
  for (let i = 0; i < n; i++) {
    const row = i < 5 ? 0 : i < 8 ? 1 : 2;
    const inRow = i < 5 ? i : i < 8 ? i - 5 : i - 8;
    const count = [5, 3, 2][row];
    gumdrop(ctx, x + (inRow - (count - 1) / 2) * 10, y - 4 - row * 8, 6.5, CANDY_COLORS[i % CANDY_COLORS.length]);
  }
  // The basket.
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 2); ctx.lineTo(x + 30, y - 2); ctx.lineTo(x + 24, y + 20); ctx.lineTo(x - 24, y + 20); ctx.closePath();
  ctx.fillStyle = CANDY.caramel; ctx.fill(); outline(ctx, CANDY.caramel, 1.6);
  ctx.save(); ctx.clip();
  ctx.strokeStyle = rgba(CANDY.chocolate, 0.45); ctx.lineWidth = 1.5;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(x + i * 6, y - 2); ctx.lineTo(x + i * 5, y + 20); ctx.stroke(); }
  for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(x - 30, y + 4 + j * 6); ctx.lineTo(x + 30, y + 4 + j * 6); ctx.stroke(); }
  ctx.restore();
  rrect(ctx, x - 32, y - 5, 64, 6, 3); ctx.fillStyle = CANDY.toffee; ctx.fill(); outline(ctx, CANDY.toffee, 1.2);
  // The handle.
  ctx.beginPath(); ctx.arc(x, y - 2, 26, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = shade(CANDY.caramel, 0.35); ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = CANDY.caramel; ctx.lineWidth = 3; ctx.stroke();
  if (n) sparkle(ctx, x + 12, y - 18, 4, t * 3, '#ffffff');
}

export function hpBar(ctx, x, y, w, k) {
  rrect(ctx, x - w / 2, y, w, 5, 2.5); ctx.fillStyle = 'rgba(46,34,48,0.45)'; ctx.fill();
  rrect(ctx, x - w / 2 + 1, y + 1, Math.max(0, (w - 2) * k), 3, 1.5); ctx.fillStyle = k > 0.5 ? CANDY.lime : k > 0.25 ? CANDY.lemon : CANDY.cherry; ctx.fill();
}

function ring(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = rgba(color, 0.18); ctx.fill();
  ctx.strokeStyle = rgba(color, 0.8); ctx.lineWidth = 2; ctx.stroke();
}

function ghost(ctx, s, kind, c, r, t) {
  if (c >= PAD && !s.feast?.seats) return;
  if (c < RAFT && (c < 0 || r < 0 || c >= s.cols || r >= s.rows)) return;
  const { x, y } = c >= PAD ? seatAt(s, c - PAD) : c >= RAFT ? raftPoint(s, c - RAFT) : mid(s, c, r);
  const ok = R.canBuildHere(s, c, r, kind) && s.sugar >= R.TOWERS[kind].cost && R.towersLeft(s) > 0;
  if (R.towerOn(s, c, r)) return;
  if (s.level.rook) drawRook(ctx, x, y, R.reach(s, { kind, level: 1, x, y }), ok ? CANDY.cream : CANDY.cherry); else ring(ctx, x, y, R.reach(s, { kind, level: 1, x, y }), ok ? CANDY.cream : CANDY.cherry);
  ctx.save();
  ctx.globalAlpha = ok ? 0.75 : 0.35;
  drawTower(ctx, kind, x, y, R.TILE, t);
  ctx.restore();
}

export function drawFx(ctx, p) {
  const k = p.life / p.max;
  ctx.save();
  if (p.kind === 'bit') {
    ctx.globalAlpha = 1 - k;
    sprinkle(ctx, p.x, p.y, 7, p.a, p.color);
  } else if (p.kind === 'ring') {
    ctx.globalAlpha = 1 - k;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + k), 0, TAU);
    ctx.strokeStyle = p.color; ctx.lineWidth = 3 * (1 - k) + 0.5; ctx.stroke();
  } else if (p.kind === 'net') {
    drawNetFx(ctx, p);
  } else if (p.kind === 'fizz') {
    ctx.globalAlpha = 0.5 * (1 - k);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * k), 0, TAU);
    ctx.fillStyle = p.color; ctx.fill();
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < 8; i++) { const a = i * 0.8; ball(ctx, p.x + Math.cos(a) * p.r * k * 0.8, p.y + Math.sin(a) * p.r * k * 0.8, 3 * (1 - k) + 0.5, '#ffffff', { glossy: false, line: 0 }); }
  } else if (p.kind === 'gust') {
    ctx.globalAlpha = 0.7 * (1 - k);
    ctx.strokeStyle = p.color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = i * (TAU / 6) + k * 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.3 + 0.7 * k), a, a + 0.6); ctx.stroke();
    }
  } else if (p.kind === 'root') {
    // A licorice spike pokes up and sinks back.
    const h = p.r * 2 * Math.sin(k * Math.PI);
    tube(ctx, () => { ctx.beginPath(); ctx.moveTo(p.x - 3, p.y + 6); ctx.quadraticCurveTo(p.x + 4, p.y - h * 0.4, p.x, p.y - h); }, p.color, 4);
  } else if (p.kind === 'text') {
    ctx.globalAlpha = Math.min(1, (1 - k) * 2);
    ctx.font = `800 ${p.r}px "Baloo 2", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = CANDY.chocolate; ctx.lineJoin = 'round';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}
