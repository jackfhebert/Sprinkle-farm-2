// The world map: which sneaking levels are in which place, and where the
// places go along the path (pure, no DOM). nestmap.js does the walking and
// the drawing, worldart.js draws the little pictures.
import { CANDY, EARTH } from '../art/palette.js';

// from: its first sneaking level (they run up to the next place's). sky: the colours behind its own map, top to bottom.
// deep: it's one of the lands in The Deep Down, along the bottom.
export const PLACES = Object.freeze([
  { art: 'hill', name: 'The Anthill', from: 0, tint: CANDY.tangerine, sky: [CANDY.sky, CANDY.cream] },
  { art: 'vault', name: 'The Bee Vault', from: 6, tint: CANDY.gold, sky: [CANDY.lemon, CANDY.cream] },
  { art: 'town', name: 'Moonlit Town', from: 10, tint: CANDY.blueberry, sky: [CANDY.blackberry, CANDY.blueberry], dark: true },
  { art: 'sea', name: 'Under the Sea', from: 14, tint: CANDY.sky, sky: [CANDY.sky, CANDY.blueberry] },
  { art: 'toys', name: 'The Toy Loft', from: 19, tint: CANDY.cherry, sky: [CANDY.vanilla, CANDY.peanut] },
  { art: 'drop', name: 'The Syrup Drop', from: 23, tint: CANDY.mint, sky: [CANDY.mint, CANDY.sky] },
  { art: 'book', name: 'The Sketchbook', from: 26, tint: CANDY.strawberry, sky: [CANDY.cream, CANDY.vanilla] },
  { art: 'dream', name: 'Dream Orchard', from: 31, tint: CANDY.grape, sky: [CANDY.blueberry, CANDY.grape], dark: true },
  { art: 'cloud', name: 'The Cloud Ship', from: 35, tint: CANDY.sky, sky: [CANDY.sky, CANDY.cream] },
  { art: 'music', name: 'Moon Music', from: 39, tint: CANDY.lemon, sky: [CANDY.blackberry, CANDY.grape], dark: true },
  { art: 'picnic', name: 'The Big Picnic', from: 44, tint: CANDY.berryRed, sky: [CANDY.sky, EARTH.grassLight] },
  { art: 'carrot', name: 'Veggie Patch', from: 48, deep: true, tint: CANDY.tangerine, sky: [EARTH.soilLight, EARTH.soilDark], dark: true },
  { art: 'crystal', name: 'Crystal Caves', from: 54, deep: true, tint: CANDY.grape, sky: [CANDY.grape, CANDY.blackberry], dark: true },
  { art: 'igloo', name: 'The Igloo', from: 60, deep: true, tint: CANDY.sky, sky: [CANDY.sky, CANDY.blueberry] },
  { art: 'cogs', name: 'Clock Burrow', from: 66, deep: true, tint: CANDY.caramel, sky: [CANDY.caramel, EARTH.soilDark], dark: true },
  { art: 'pillow', name: 'Dream Burrow', from: 72, deep: true, tint: CANDY.blueberry, sky: [CANDY.blueberry, CANDY.blackberry], dark: true },
  { art: 'crown', name: 'Royal Cellar', from: 78, deep: true, tint: CANDY.berryRed, sky: [CANDY.berryRed, CANDY.blackberry], dark: true },
]);
export const NEST_COUNT = 84;
/** The sneaking levels in a place. */
export const inPlace = (i) => Array.from({ length: (PLACES[i + 1]?.from ?? NEST_COUNT) - PLACES[i].from }, (_, k) => PLACES[i].from + k);
/** Which place a sneaking level is in. */
export const placeOf = (nest) => PLACES.findLastIndex((p) => p.from <= nest);

// Back and forth, so each place is next to the one after it.
const row = (n, x0, x1, y, back = false) => Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * (back ? n - 1 - i : i)) / (n - 1), y + (i % 2 ? 14 : -4)]);
/** Where the 17 places go. ground: everything from here down is underground. */
export const WORLD = {
  wide: { w: 1160, h: 560, ground: 372, at: [...row(6, 100, 1060, 136), ...row(5, 150, 1010, 306, true), ...row(6, 100, 1060, 484)] },
  tall: { w: 560, h: 1000, ground: 660, at: [...row(3, 95, 465, 120), ...row(3, 95, 465, 280, true), ...row(3, 95, 465, 440), ...row(2, 180, 440, 600, true), ...row(3, 95, 465, 776), ...row(3, 95, 465, 936, true)] },
};
/** Where the doors go in a place with this many. */
export const placeLayout = (n) => ({
  wide: { w: 1060, h: 500, at: Array.from({ length: n }, (_, i) => [n < 2 ? 530 : 165 + (730 * i) / (n - 1), i % 2 ? 410 : 200]) },
  tall: { w: 560, h: 110 + n * 150, at: Array.from({ length: n }, (_, i) => [i % 2 ? 410 : 150, 150 + i * 150]) },
});
