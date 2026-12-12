// Which Fox Round-Up the next round is. In the daytime: usually the
// golden-hour one, and now and then a rainy, snowy, windy or foggy one
// (each has its own clue: puddles and a rainbow, paw prints in the snow,
// tails blown out of the crops by gusts, puffs of breath in the mist). A
// moonlit one when it's dark outside for real (by the player's own clock:
// before 7 in the morning or from 5 in the evening).

export const WEATHERS = Object.freeze(['golden', 'rain', 'snow', 'wind', 'fog', 'night']);
export const NIGHT_BEFORE = 7;  // hour (local): earlier than this is night
export const NIGHT_FROM = 17;   // hour (local): this or later is night
/** Daytime weathers and how often each comes up (adds up to 1). */
export const DAY_WEATHERS = Object.freeze([['rain', 0.15], ['snow', 0.15], ['wind', 0.15], ['fog', 0.15], ['golden', 0.4]]);

export const isNight = (date) => date.getHours() < NIGHT_BEFORE || date.getHours() >= NIGHT_FROM;

/** Pick the weather for a round. force (e.g. from ?weather=rain) wins when it's a real one. */
export function pickWeather(date = new Date(), rng = Math.random, force = null) {
  if (WEATHERS.includes(force)) return force;
  if (isNight(date)) return 'night';
  let r = rng();
  for (const [w, p] of DAY_WEATHERS) {
    if (r < p) return w;
    r -= p;
  }
  return 'golden';
}

/** What the end card says when the round is over. */
export const END_TITLE = Object.freeze({ golden: 'Sunset!', rain: 'Rainbow!', snow: 'Snow day!', wind: 'What a breeze!', fog: 'The mist lifts!', night: 'Bedtime!' });

/** The tip shown as a round starts. */
export const HINTS = Object.freeze({
  golden: 'Click a rustle to look · Click a fox you can see to whistle!',
  rain: 'Click a rustle to look · Click a fox you can see to whistle!',
  snow: 'Snow! Follow the paw prints: they lead to where a fox ran to hide.',
  wind: 'Windy! When a gust blows, look for a fox tail flapping out of the crops.',
  fog: 'Foggy! Look for little puffs of breath, and eyes that twinkle in the mist.',
  night: 'Skunks and opossums are out tonight. Look before you grab: only catch the foxes!',
});
