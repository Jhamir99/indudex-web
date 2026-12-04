import "server-only";
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  sign,
  type KeyObject,
} from "node:crypto";

// IndudexBot's key, as indudex-scrapper's src/shared/http/bot-signature.ts reads and uses it (`signingKey`,
// `thumbprint`, `signed`), copied: Web Bot Auth (HTTP Message Signatures, RFC 9421) with an Ed25519 key, named by its
// JWK SHA-256 thumbprint (RFC 7638, RFC 8037 A.3). The private key lives only in the server's environment
// (BOT_SIGNING_KEY: PKCS#8 DER in base64, one line), never in a page. Change both copies together.

export type Jwk = { kty: string; crv: string; x: string };
export type SigningKey = { privateKey: KeyObject; jwk: Jwk; keyid: string };

export const thumbprint = ({ crv, kty, x }: Jwk): string =>
  createHash("sha256")
    .update(JSON.stringify({ crv, kty, x }))
    .digest("base64url");

// The key BOT_SIGNING_KEY holds, with its public half and its name; null without one. Throws on one that does not
// parse.
export function signingKey(pkcs8: string | undefined): SigningKey | null {
  if (!pkcs8) return null;
  const privateKey = createPrivateKey({
    key: Buffer.from(pkcs8, "base64"),
    format: "der",
    type: "pkcs8",
  });
  const { kty, crv, x } = createPublicKey(privateKey).export({ format: "jwk" });
  if (kty !== "OKP" || crv !== "Ed25519" || !x)
    throw new Error("BOT_SIGNING_KEY is not an Ed25519 key");
  const jwk = { kty, crv, x };
  return { privateKey, jwk, keyid: thumbprint(jwk) };
}

// One signature: the signature base of RFC 9421 §2.5 (one line per covered component, then its parameters) signed.
export type Params = {
  created: number;
  expires: number;
  nonce?: string;
  tag: string;
};
export function signed(
  key: SigningKey,
  components: [string, string][],
  { created, expires, nonce, tag }: Params,
) {
  const input = `(${components.map(([name]) => name).join(" ")});created=${created};expires=${expires};keyid="${key.keyid}";alg="ed25519"${nonce ? `;nonce="${nonce}"` : ""};tag="${tag}"`;
  const base = [
    ...components.map(([name, value]) => `${name}: ${value}`),
    `"@signature-params": ${input}`,
  ].join("\n");
  return {
    input,
    base,
    value: `:${sign(null, Buffer.from(base), key.privateKey).toString("base64")}:`,
  };
}
