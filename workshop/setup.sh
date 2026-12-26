#!/usr/bin/env bash
# One-time Firebase setup for the workshop page, to run in Google Cloud Shell:
#   bash <(curl -s https://sprinkle.farm/workshop/setup.sh) PROJECT_ID
# In your project it turns on Google sign-in (Firebase makes the OAuth client),
# Gemini through Firebase AI Logic, and App Check, then prints a link that
# connects the page. Safe to run again.
set -euo pipefail
SITE=sprinkle.farm
P=${1:-$(gcloud config get-value project 2>/dev/null)}
[ -n "$P" ] || { echo "Which project? Add its ID to the end of the command."; exit 1; }
N=$(gcloud projects describe "$P" --format='value(projectNumber)')
EMAIL=$(gcloud config get-value account 2>/dev/null)
FB=https://firebase.googleapis.com

# api METHOD URL [JSON]: prints the reply; on an error prints Google's message and fails.
api() {
  local out code
  out=$(curl -sS -w '\n%{http_code}' -X "$1" "$2" -H "Authorization: Bearer $(gcloud auth print-access-token)" \
    -H "x-goog-user-project: $P" -H 'Content-Type: application/json' ${3:+-d "$3"})
  code=${out##*$'\n'}; out=${out%$'\n'*}
  if [ "$code" -ge 400 ]; then echo "  $1 ${2%%\?*} said $code: $(jq -r '.error.message // .' <<<"$out" 2>/dev/null || echo "$out")" >&2; return 1; fi
  printf '%s' "$out"
}
# Wait for a long-running Firebase job (its JSON on stdin).
finish() {
  local op name
  op=$(cat); name=$(jq -r .name <<<"$op")
  for _ in $(seq 60); do
    if [ "$(jq -r '.done // false' <<<"$op")" = true ]; then
      if [ "$(jq -r 'has("error")' <<<"$op")" = true ]; then jq -r '"  " + .error.message' <<<"$op" >&2; return 1; fi
      return 0
    fi
    sleep 3; op=$(api GET "$FB/v1beta1/$name")
  done
  echo "  Firebase is taking too long. Run this again in a minute." >&2; return 1
}

echo "Setting up $P..."
echo "1/6 Turning on the services"
gcloud services enable --project "$P" --quiet firebase.googleapis.com identitytoolkit.googleapis.com firebasehosting.googleapis.com \
  firebasevertexai.googleapis.com generativelanguage.googleapis.com firebaseappcheck.googleapis.com recaptchaenterprise.googleapis.com apikeys.googleapis.com

echo "2/6 Firebase"
if ! api GET "$FB/v1beta1/projects/$P" >/dev/null 2>&1; then api POST "$FB/v1beta1/projects/$P:addFirebase" '{}' | finish; fi
app() { api GET "$FB/v1beta1/projects/$P/webApps?pageSize=100" | jq -r '[.apps[]? | select(.displayName == "Workshop")][0].appId // empty'; }
APP=$(app)
if [ -z "$APP" ]; then api POST "$FB/v1beta1/projects/$P/webApps" '{"displayName":"Workshop"}' | finish; APP=$(app); fi
# (Google's sign-in page is served from the project's own Firebase address.)
api POST "https://firebasehosting.googleapis.com/v1beta1/projects/$P/sites?siteId=$P" '{}' >/dev/null 2>&1 || true

echo "3/6 Google sign-in and Gemini"
api POST "$FB/v1alpha/firebase:provisionFirebaseApp" "$(jq -n --arg p "$P" --arg app "$APP" --arg email "$EMAIL" '{
  parent: "projects/\($p)", appNamespace: $app, displayName: "Workshop", webInput: {}, firebaseAiLogicInput: {},
  firebaseAuthInput: { googleSigninProviderMode: "PROVIDER_ENABLED", googleSigninProviderConfig: {
    publicDisplayName: "Sprinkle Workshop", customerSupportEmail: $email,
    oauthRedirectUris: ["https://\($p).firebaseapp.com/__/auth/handler"] } } }')" | finish

echo "4/6 Letting $SITE use it"
AUTH="https://identitytoolkit.googleapis.com/admin/v2/projects/$P/config"
DOMAINS=$(api GET "$AUTH" | jq -c --arg s "$SITE" '{authorizedDomains: ((.authorizedDomains // []) + [$s] | unique)}')
api PATCH "$AUTH?updateMask=authorizedDomains" "$DOMAINS" >/dev/null

echo "5/6 App Check"
KEY=$(gcloud recaptcha keys list --project "$P" --quiet --filter='displayName=workshop' --format='value(name)' --limit=1)
[ -n "$KEY" ] || KEY=$(gcloud recaptcha keys create --project "$P" --quiet --display-name=workshop --web --domains="$SITE" --integration-type=score --format='value(name)')
KEY=${KEY##*/}
AC=https://firebaseappcheck.googleapis.com/v1/projects/$N
api PATCH "$AC/apps/$APP/recaptchaEnterpriseConfig?updateMask=siteKey" "{\"siteKey\":\"$KEY\"}" >/dev/null
api PATCH "$AC/services/firebaseml.googleapis.com?updateMask=enforcementMode" '{"enforcementMode":"ENFORCED"}' >/dev/null

echo "6/6 Signed-in people only"
api PATCH "https://firebasevertexai.googleapis.com/v1beta/projects/$P/locations/global/config?updateMask=trafficFilter.firebaseAuthRequired" \
  '{"trafficFilter":{"firebaseAuthRequired":true}}' >/dev/null

CONFIG=$(api GET "$FB/v1beta1/projects/$P/webApps/$APP/config" | jq -c --arg k "$KEY" '{apiKey, authDomain, projectId, appId, siteKey: $k}')
echo
echo "Done! Open this to connect the page:"
echo "https://$SITE/workshop/#$(printf '%s' "$CONFIG" | base64 -w0 | tr '+/' '-_' | tr -d '=')"
