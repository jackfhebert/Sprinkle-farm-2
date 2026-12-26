// Google sign-in and Gemini calls through Firebase. Calls are billed to the
// Firebase project; the browser stays signed in between visits.
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const SAVE = 'sprinkle-workshop-firebase';
const FIELDS = ['apiKey', 'authDomain', 'projectId', 'appId', 'siteKey'];

/** The workshop's Firebase project, once it's settled. None of this is secret. */
export const CONFIG = null;

/** Read the link setup.sh prints (the part after #), or null. */
export function readLink(hash) {
  try {
    const c = JSON.parse(atob(hash.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/')));
    return FIELDS.every((f) => typeof c[f] === 'string' && c[f]) ? Object.fromEntries(FIELDS.map((f) => [f, c[f]])) : null;
  } catch { return null; }
}

/** The project to use: built in, from the setup link (then remembered), or remembered. */
export function findConfig(hash, storage) {
  if (CONFIG) return CONFIG;
  const linked = readLink(hash);
  try {
    if (linked) storage.setItem(SAVE, JSON.stringify(linked));
    return linked ?? JSON.parse(storage.getItem(SAVE));
  } catch { return linked; }
}

/** What Gemini is asked, in the SDK's words. */
export const modelParams = (model, { system, schema }) => ({
  model,
  systemInstruction: system,
  generationConfig: {
    maxOutputTokens: 8192,
    responseMimeType: 'application/json',
    responseJsonSchema: schema,
    thinkingConfig: { thinkingLevel: 'MINIMAL' },
  },
});

/** Connect to the project. onUser(user or null) is called now and whenever it changes. */
export async function connect({ siteKey, ...config }, onUser, load = (name) => import(`${SDK}${name}.js`)) {
  const [{ initializeApp }, auth, check, ai] = await Promise.all(['app', 'auth', 'app-check', 'ai'].map(load));
  const app = initializeApp(config);
  check.initializeAppCheck(app, { provider: new check.ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true });
  const me = auth.getAuth(app);
  const gemini = ai.getAI(app, { backend: new ai.GoogleAIBackend() });
  auth.onAuthStateChanged(me, onUser);
  return {
    /** Opens Google's popup if nobody's signed in, so call it straight from a click. */
    signIn: () => (me.currentUser ? Promise.resolve() : auth.signInWithPopup(me, new auth.GoogleAuthProvider())),
    signOut: () => auth.signOut(me),
    call: async (model, request, timeout) =>
      (await ai.getGenerativeModel(gemini, modelParams(model, request), { timeout }).generateContent(request.prompt)).response,
  };
}
