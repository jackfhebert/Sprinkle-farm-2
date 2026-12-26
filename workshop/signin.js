// Sign in with Google, right in the page (no server). Calls are billed to the
// Google Cloud project that owns the client ID.

/** The project's OAuth client ID. Not a secret: it only works from the site it was made for. */
export const CLIENT_ID = '';
const SCOPE = 'https://www.googleapis.com/auth/cloud-platform';

let token = null, until = 0; // kept in memory only; Google gives about an hour
export const signedIn = () => Boolean(token) && Date.now() < until;
export function forget() { token = null; }

/** A token to call Gemini with. Opens Google's popup if needed, so call it straight from a click. */
export function getToken(clientId) {
  if (signedIn()) return Promise.resolve(token);
  return new Promise((resolve, reject) => {
    const oauth = globalThis.google?.accounts?.oauth2;
    if (!oauth) { reject(new Error("Google's sign-in hasn't loaded yet. Try again in a second.")); return; }
    oauth.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      prompt: '',
      callback: (r) => {
        if (!r.access_token) { reject(new Error(r.error_description ?? r.error ?? 'Google gave no token')); return; }
        if (!oauth.hasGrantedAllScopes(r, SCOPE)) { reject(new Error('Tick the box that lets this page use Google Cloud, then try again.')); return; }
        token = r.access_token;
        until = Date.now() + (Number(r.expires_in) - 60) * 1000;
        resolve(token);
      },
      error_callback: (e) => reject(new Error(e.type === 'popup_failed_to_open' ? 'The browser blocked the sign-in popup. Allow popups and try again.'
        : e.type === 'popup_closed' ? 'The sign-in popup was closed.' : e.message ?? 'Sign-in failed')),
    }).requestAccessToken();
  });
}
