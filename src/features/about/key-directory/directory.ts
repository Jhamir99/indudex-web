import "server-only";
import { signed, type SigningKey } from "./signing";

// IndudexBot's key directory (spec FR-6; indudex-scrapper's `directoryWorker`, which the legacy ran as a Pages
// Function): the key's public half, the answer signed for the site that publishes it. Cloudflare refuses a proof dated
// earlier than the request (signature_stale), so this server signs at each request, now, as the legacy's worker picked
// the proof of the current half minute.

export const DIRECTORY_TYPE =
  "application/http-message-signatures-directory+json";
const PROOF_LIFE_S = 300;
// As the legacy's worker: a cache may keep the answer for half a minute.
const CACHE_S = 30;

export function directoryAnswer(
  key: SigningKey,
  authority: string,
  now = Date.now(),
): { body: string; headers: Record<string, string> } {
  const created = Math.floor(now / 1000);
  const { input, value } = signed(key, [['"@authority";req', authority]], {
    created,
    expires: created + PROOF_LIFE_S,
    tag: "http-message-signatures-directory",
  });
  return {
    body: JSON.stringify({ keys: [{ ...key.jwk, kid: key.keyid }] }),
    headers: {
      "Content-Type": DIRECTORY_TYPE,
      "Cache-Control": `public, max-age=${CACHE_S}`,
      "Signature-Input": `binding0=${input}`,
      Signature: `binding0=${value}`,
    },
  };
}
