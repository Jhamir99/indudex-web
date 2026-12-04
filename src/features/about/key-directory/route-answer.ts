import "server-only";
import { directoryAnswer } from "./directory";
import { type SigningKey, signingKey } from "./signing";

// The directory's answer to a request: the key from BOT_SIGNING_KEY, read at each request (a key added or changed
// needs no build), or 404 without one. An unreadable key is said once in the server's log, never in the answer.
let told = false;
function keyFromEnvironment(): SigningKey | null {
  try {
    return signingKey(process.env.BOT_SIGNING_KEY);
  } catch (error) {
    if (!told) {
      told = true;
      console.error(
        `BOT_SIGNING_KEY could not be read: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    return null;
  }
}

export function directoryResponse(request: Request, now = Date.now()) {
  const key = keyFromEnvironment();
  if (!key)
    return Response.json(
      { error: "no-key" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  const authority = request.headers.get("host") ?? new URL(request.url).host;
  const { body, headers } = directoryAnswer(key, authority, now);
  return new Response(body, { headers });
}

// Tests start with nothing told.
export const forgetTold = () => {
  told = false;
};
