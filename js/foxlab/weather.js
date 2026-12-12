// Which Fox Round-Up the next round is: the usual golden-hour one, a rainy
// or snowy one now and then (half of the wet rounds each), or a moonlit one when it's dark outside for real (by the
// player's own clock: before 7 in the morning or from 5 in the evening).

export const WEATHERS = Object.freeze(['golden', 'rain', 'snow', 'night']);
export const NIGHT_BEFORE = 7;  // hour (local): earlier than this is night
export const NIGHT_FROM = 17;   // hour (local): this or later is night
export const RAIN_CHANCE = 1 / 3; // rain or snow
export const SNOW_SHARE = 1 / 2;  // of those, how many are snow

export const isNight = (date) => date.getHours() < NIGHT_BEFORE || date.getHours() >= NIGHT_FROM;

/** Pick the weather for a round. force (e.g. from ?weather=rain) wins when it's a real one. */
export function pickWeather(date = new Date(), rng = Math.random, force = null) {
  if (WEATHERS.includes(force)) return force;
  if (isNight(date)) return 'night';
  const r = rng();
  if (r >= RAIN_CHANCE) return 'golden';
  return r < RAIN_CHANCE * (1 - SNOW_SHARE) ? 'rain' : 'snow';
}

/** What the end card says when the round is over. */
export const END_TITLE = Object.freeze({ golden: 'Sunset!', rain: 'Rainbow!', snow: 'Snow day!', night: 'Bedtime!' });
