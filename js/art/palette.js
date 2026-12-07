// Sprinkle Farm palette. Every drawing picks colours from here — no ad-hoc hex
// values in draw code. Candy colours are bright pastels; earth colours ground
// the scene so the candy pops.

export const CANDY = {
  bubblegum: '#ff9fd2',
  strawberry: '#ff6f9c',
  cherry: '#ff5a5f',
  tangerine: '#ffa64d',
  lemon: '#ffd84a',
  lime: '#b6e85a',
  mint: '#6fe0b4',
  sky: '#7cc6ff',
  blueberry: '#6b8cff',
  grape: '#b48cff',
  cream: '#fff3d6',
  vanilla: '#ffe6a8',
  caramel: '#e0954a',
  chocolate: '#7a4528',
  darkChocolate: '#4a2617',
  cookie: '#e3a967',
  peanut: '#f2cf94',
  toffee: '#e08a2a',
  pistachio: '#a8d672',
  licorice: '#2e2230',
  gold: '#f5c542',
  blackberry: '#3a1d4f',
  berryRed: '#c8324e',
};

export const EARTH = {
  grass: '#8fd46a',
  grassLight: '#a6e07e',
  grassDark: '#6cb64d',
  leaf: '#5cc25a',
  leafDark: '#3f9a45',
  soil: '#8a5530',
  soilLight: '#a56a3d',
  soilDark: '#5e381d',
  bark: '#9b6235',
  stone: '#c9bfae',
  cane: '#7d3f56',
  bramble: '#5e9a4a',
};

export const CHARACTER = {
  skin: '#ffd2a8',
  cheek: '#ff9b8f',
  overalls: '#4f7fe0',
  shirt: '#ff6f61',
  straw: '#ffd45e',
  hatBand: '#e2453f',
  boot: '#6b3f22',
  pipe: '#7a4528',
  smoke: '#ffffff',
  helperShirt: '#33b07a',
  fox: '#ff8a3d',
  foxLight: '#fff1e2',
  foxDark: '#c4571c',
  shadowMan: '#17141f',
  shadowBand: '#38334a',
};

export const SPRINKLES = [CANDY.cherry, CANDY.sky, CANDY.lemon, CANDY.mint, CANDY.grape, '#ffffff'];

/** Named groups, for the art lab's palette display. */
export const PALETTE_GROUPS = [
  ['Candy', CANDY],
  ['Earth', EARTH],
  ['Characters', CHARACTER],
];
