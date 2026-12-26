// Calls Gemini for small pieces of JSON, checks them, and tries again when
// something goes wrong. No page code here, so it can be unit-tested: fetch
// and the wait between tries are passed in.
//
// For the workshop only. Google's terms don't allow Gemini inside a game for
// kids, so nothing under js/ may import this (see docs/llm-experiments.md).

const API = 'https://generativelanguage.googleapis.com/v1beta/models';

/** Cheapest current models first choice first. Prices: dollars per million tokens (Dec 2026). */
export const MODELS = [
  { id: 'gemini-3.5-flash-lite', input: 0.30, output: 2.50 },
  { id: 'gemini-3.1-flash-lite', input: 0.25, output: 1.50 },
];

export function buildRequest({ system, prompt, schema }) {
  return {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      maxOutputTokens: 8192,
      thinkingConfig: { thinkingLevel: 'MINIMAL' },
      responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema } },
    },
  };
}

/** The JSON inside a Gemini reply. Returns { data } or { problem }. */
export function parseReply(body) {
  if (body?.promptFeedback?.blockReason) return { problem: `blocked: ${body.promptFeedback.blockReason}` };
  const c = body?.candidates?.[0];
  if (!c) return { problem: 'no reply in the response' };
  if (c.finishReason && c.finishReason !== 'STOP') return { problem: `stopped early: ${c.finishReason}` };
  const text = (c.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
  if (!text) return { problem: 'empty reply' };
  try {
    return { data: JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')) };
  } catch {
    return { problem: 'reply was not valid JSON' };
  }
}

/** Worth trying again? A bad sign-in or a bad request never fixes itself. */
export const canRetry = (status) => status === 408 || status === 429 || status >= 500;

/** How long Google asked us to wait, in ms (or null). */
export function askedWait(body) {
  const d = body?.error?.details?.find((x) => x?.retryDelay)?.retryDelay;
  const s = parseFloat(d);
  return Number.isFinite(s) ? s * 1000 : null;
}

const MAX_WAIT = 60000;
const realSleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/**
 * Ask for `count` good items. Good ones are kept; each new try asks only for
 * what is still missing, and says what was wrong last time.
 *
 * makePrompt(missing, kept, problems) returns { system, prompt, schema }.
 * check(data, kept) returns { good: [], problems: [] }.
 * Never throws for a failed call: returns { ok, items, tries, usage, ms },
 * where tries lists what happened each time.
 */
export async function generate({
  token, model, count, makePrompt, check,
  maxTries = 3, timeout = 60000, fetchFn = (...a) => fetch(...a), sleep = realSleep, onTry = () => {},
}) {
  const started = Date.now();
  const items = [], tries = [], usage = { input: 0, output: 0 };
  let problems = [];
  for (let n = 1; n <= maxTries && items.length < count; n++) {
    const t = { n, status: null, good: 0, problems: [], raw: null };
    let wait = 0, stop = false;
    try {
      const res = await fetchFn(`${API}/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(buildRequest(makePrompt(count - items.length, items, problems))),
        signal: AbortSignal.timeout(timeout),
      });
      t.status = res.status;
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        t.problems = [`HTTP ${res.status}: ${body?.error?.message ?? 'no details'}`];
        stop = !canRetry(res.status);
        wait = askedWait(body) ?? 1000 * 2 ** (n - 1);
        // Asked to wait longer than anyone would watch a page for (a daily limit, say).
        if (wait > MAX_WAIT) stop = true;
      } else {
        const m = body?.usageMetadata ?? {};
        usage.input += m.promptTokenCount ?? 0;
        usage.output += (m.candidatesTokenCount ?? 0) + (m.thoughtsTokenCount ?? 0);
        const { data, problem } = parseReply(body);
        if (problem) {
          t.problems = [problem];
          t.raw = body;
        } else {
          t.raw = data;
          const r = check(data, items);
          const good = r.good.slice(0, count - items.length);
          items.push(...good);
          t.good = good.length;
          t.problems = r.problems;
        }
        problems = t.problems;
      }
    } catch (e) {
      t.problems = [e?.name === 'TimeoutError' ? 'timed out' : `could not reach Google: ${e?.message ?? e}`];
      wait = 1000 * 2 ** (n - 1);
    }
    tries.push(t);
    onTry(t);
    if (stop) break;
    if (wait && n < maxTries) await sleep(wait);
  }
  return { ok: items.length >= count, items, tries, usage, ms: Date.now() - started };
}

/** Dollars for a call, or null for a model we have no price for. */
export function costOf(model, usage) {
  const m = MODELS.find((x) => x.id === model);
  return m ? (usage.input * m.input + usage.output * m.output) / 1e6 : null;
}
