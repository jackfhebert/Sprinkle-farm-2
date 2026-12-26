# Workshop Design Doc: Bounded Live Gemini Generation

## Goal

Keep the game 100% static HTML/JS (`js/`), while using a separate, owner-only page (`workshop/`) to generate and validate small batches of game content via real Gemini calls billed to the owner's Firebase / Google Cloud project.

---

## Architecture (Plain HTML/JS, No Backend)

```text
Browser (sprinkle.farm/workshop/)
  ├── Google Sign-In (Firebase Auth popup)
  ├── App Check (reCAPTCHA Enterprise, enforced)
  └── Firebase AI Logic (GoogleAIBackend) ──▶ Gemini (JSON schema output)
                                                 │
                                                 ▼
                                    parseReply() + game checks
                                    (checkWilds / checkAnts)
                                                 │
                                                 ▼
                                    Rate (1–5 candies) & export JSONL
                                    ──▶ manually copy winners into js/
```

- **Isolation:** Nothing under `js/` imports `workshop/`. The game only ever reads static data.
- **No mocks:** Only real Firebase-authenticated Gemini calls are supported.

---

## Keeping Work & Cost Bounded

### 1. Scope & Engineering Bounds
- **No custom backend:** Firebase Auth, App Check, and Firebase AI Logic handle auth, abuse protection, and API proxying from CDN-loaded ES modules (`workshop/firebase.js`).
- **No new UI/storage systems yet:** Keep ratings in `localStorage` with JSONL download (`workshop/log.js`). Defer BigQuery/Firestore until there are enough rated items to matter.
- **Two fixed experiments only:** `wilds` (Big Table demands) and `ants` (Sugar Ants shape art), with fixed theme dropdowns (no free-text prompt input).

### 2. Spend & Abuse Bounds
- **Client-side caps (`workshop/gemini.js`, `workshop/main.js`):**
  - `COUNT = 3` items per click, `maxTries = 3` per run.
  - `maxOutputTokens: 8192`, `thinkingConfig: { thinkingLevel: 'MINIMAL' }`.
  - Flash-Lite models only (`gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`).
  - Retry stops immediately on non-retryable errors (`4xx` except `408`/`429`) or `retryDelay > 60s`.
- **Project-side caps (Google Cloud / Firebase Console):**
  - `workshop/setup.sh` enforces `firebaseAuthRequired: true` and App Check (`ENFORCED`) on `firebaseml.googleapis.com`.
  - Set a **Cloud Billing budget alert** (e.g., $5) and **API quota limits** (low requests-per-minute / requests-per-day) in Google Cloud Console.
  - Optional: set Firebase AI Logic per-user rate limits, or restrict access to your own Google account.

---

## Verifying End-to-End Game Parseability

### What is already verified (offline unit tests in `test/workshop.test.js`)
- `checkWilds()` normalizes replies into the exact `WILDS` format used by `js/strikelab/haggle.js` (`{ thing, demand, right, wrong: [[say, reply], ...] }`), and existing game `WILDS` pass `checkWilds()`.
- `checkAnts()` validates shape types, `CANDY`/`EARTH` palette colors, bounding box (`26 x 20`), head/leg/antenna counts, and connectivity; `drawShapeAnt()` renders without canvas errors.
- `parseReply()` strips thought parts and code fences and validates JSON.

### What still needs live verification (bounded 3-step check)
Because `CONFIG` in `workshop/firebase.js` is `null`, no live call has been executed yet. To verify real calls end-to-end:

1. **Provision & connect:** Run `workshop/setup.sh <PROJECT_ID>` in Cloud Shell and open the generated `https://sprinkle.farm/workshop/#...` link (or `http://localhost:<port>/workshop/#...` with `localhost` added to authorized domains).
2. **Verify SDK & model compatibility:** Click **Make 3** once for `Silly demands (Big Table)` and once for `Ant art (Sugar Ants)`. Confirm:
   - Firebase Auth popup succeeds.
   - `gemini-3.5-flash-lite` (and `gemini-3.1-flash-lite`) are accepted by `GoogleAIBackend` with `responseJsonSchema` and `thinkingConfig: { thinkingLevel: 'MINIMAL' }` (no `400`/`404` errors).
3. **Verify game parseability:**
   - Download the JSONL log from the workshop UI.
   - Confirm at least one `wilds` item drops straight into `WILDS` in `js/strikelab/haggle.js` and renders/plays in `strike-lab.html`.
   - Confirm at least one `ants` item renders and animates cleanly in the workshop canvas (and can be drawn by `drawShapeAnt`).

---

## Next Steps (When Ready)
1. Commit and push the mock removal.
2. Run `workshop/setup.sh <PROJECT_ID>` to get your config link.
3. Run the 2 live test clicks above and check the downloaded JSONL against the game.
