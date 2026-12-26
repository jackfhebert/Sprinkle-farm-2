# LLM experiments

Small experiments: have a cheap Gemini model write game content, check it,
rate it, and learn which prompts work. Checked against Google's docs on
26 December 2026.

## Two findings that shape the design

1. **Gemini can't run inside the game.** The [Gemini API terms][terms] forbid
   using it in a site "directed towards or is likely to be accessed by
   individuals under the age of 18". Google Cloud's [service terms][cloud] say
   the same, so Vertex AI doesn't get round it. Hiding it behind a sign-in
   wouldn't either: the rule is about who the site is for.
2. **Google sign-in doesn't use the player's quota.** Calls count against, and
   are billed to, the app's Google Cloud project. A [forum reply][forum] says
   there is no self-serve way to use a visitor's own free tier. Firebase AI
   Logic can add sign-in and per-user *limits*, but the project still pays.

## So: a workshop, then the game

```
workshop (the owner's debug page)    game (what kids play)
theme -> Gemini -> checks -> rate -> pick the best -> plain data in js/
```

The game ships chosen lines as ordinary data. It never calls Gemini, so it
stays instant, free and offline-friendly, and a grown-up has read every line.
Whether shipping reviewed output in a kids' game is fine is our reading of the
terms (the ban is on using the *service* in the site), not legal advice.

## What's built

`workshop/` makes two things, three at a time: silly demands for the Big
Table, and art for new Sugar Ants.

- Nothing free-form goes in the prompt: only a theme from a fixed list.
- Replies must match a JSON schema, then pass our own checks (length, format,
  repeats, a small word filter).
- Up to three tries. Good items are kept; the next try asks only for what's
  missing and says what was wrong. A refused call stops at once.
- Items get 1 to 5 candies. The log lives in the browser and downloads as JSONL.
- It's at sprinkle.farm/workshop, but nothing links to it and search engines are
  asked to skip it. You sign in with Google through Firebase, and
  calls are billed to the Firebase project (`workshop/firebase.js`).

Ant art: Gemini sends a list of shapes (ellipses, polygons and lines, each
labelled leg, wing, head and so on), never code. The checks: palette colours,
inside the box, one head facing right, six legs, two antennae, nothing
floating. Our code draws it, moves the legs and adds the eyes, so any ant can
walk. Each one shows up close and at game size behind a plain ant. Whether it
looks good is what the candies are for.

Open <https://sprinkle.farm/workshop/>. "Pretend" works
without signing in. For real calls, run `workshop/setup.sh` once in Cloud Shell. Free-tier
prompts and replies may be used by Google to improve its products; ours hold
nothing personal.

## Later

- **Level layouts.** Same client with a new schema. The check is the
  valuable part: let the game's own rules (and robot player, where it has one)
  prove a level can be finished before anyone rates it.
- **Database.** Log rows are already flat, one per item. Spanner is built for
  far more than this and bills for capacity even when idle. Start with JSONL,
  then BigQuery (it can cluster and query) or Firestore (easy from a web page).
- **Player ratings.** Rating a shipped line doesn't involve Gemini. The
  existing cookie-free counter could take an event such as `rate/wilds/<id>/4`,
  with no sign-in or personal data.
- **Learning.** Compare average candies by prompt version and theme first.
  Clustering and recommendations need hundreds of ratings to say anything.

[terms]: https://ai.google.dev/gemini-api/terms
[cloud]: https://cloud.google.com/terms/service-terms
[forum]: https://discuss.ai.google.dev/t/feature-request-let-browser-apps-use-each-signed-in-users-own-gemini-quota-or-subscription-no-developer-billing/215421
