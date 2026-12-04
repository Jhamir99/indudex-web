// @vitest-environment node
import { createPrivateKey, createPublicKey, verify } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DIRECTORY_TYPE, directoryAnswer } from "./directory";
import { directoryResponse, forgetTold } from "./route-answer";
import { signed, signingKey, thumbprint } from "./signing";

// IndudexBot's key directory (spec FR-6). RFC 8037's example Ed25519 key (appendix A.1), its thumbprint (A.3).
const RFC_JWK = {
  kty: "OKP",
  crv: "Ed25519",
  d: "nWGxne_9WmC6hEr0kuwsxERJxWl7MmkZcDusAxyuf2A",
  x: "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo",
};
const PKCS8 = createPrivateKey({ key: RFC_JWK, format: "jwk" })
  .export({ format: "der", type: "pkcs8" })
  .toString("base64");
const NOW = Date.parse("2026-12-04T10:00:00Z");
const publicKey = createPublicKey({
  key: { kty: "OKP", crv: "Ed25519", x: RFC_JWK.x },
  format: "jwk",
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  forgetTold();
});

describe("the key", () => {
  it("is named by its JWK thumbprint, as RFC 8037 gives it", () => {
    const key = signingKey(PKCS8);
    expect(key?.jwk).toEqual({ kty: "OKP", crv: "Ed25519", x: RFC_JWK.x });
    expect(key?.keyid).toBe("kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k");
    expect(thumbprint(key!.jwk)).toBe(key?.keyid);
    expect(signingKey(undefined)).toBeNull();
  });

  it("signs the RFC 9421 signature base", () => {
    const key = signingKey(PKCS8)!;
    const { input, base, value } = signed(
      key,
      [['"@authority";req', "indudex.com"]],
      { created: 1, expires: 301, tag: "http-message-signatures-directory" },
    );
    expect(base).toBe(
      `"@authority";req: indudex.com\n"@signature-params": ${input}`,
    );
    expect(
      verify(
        null,
        Buffer.from(base),
        publicKey,
        Buffer.from(value.slice(1, -1), "base64"),
      ),
    ).toBe(true);
  });
});

describe("the directory's answer", () => {
  it("is the public key, signed now for the site that publishes it", () => {
    const { body, headers } = directoryAnswer(
      signingKey(PKCS8)!,
      "indudex.com",
      NOW,
    );
    expect(JSON.parse(body)).toEqual({
      keys: [
        {
          kty: "OKP",
          crv: "Ed25519",
          x: RFC_JWK.x,
          kid: "kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k",
        },
      ],
    });
    expect(body).not.toContain(RFC_JWK.d);
    expect(headers["Content-Type"]).toBe(DIRECTORY_TYPE);
    expect(headers["Cache-Control"]).toBe("public, max-age=30");
    const created = NOW / 1000;
    expect(headers["Signature-Input"]).toBe(
      `binding0=("@authority";req);created=${created};expires=${created + 300};keyid="kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k";alg="ed25519";tag="http-message-signatures-directory"`,
    );
    const base = `"@authority";req: indudex.com\n"@signature-params": ${headers["Signature-Input"]!.slice("binding0=".length)}`;
    const signature = headers.Signature!.slice("binding0=:".length, -1);
    expect(
      verify(
        null,
        Buffer.from(base),
        publicKey,
        Buffer.from(signature, "base64"),
      ),
    ).toBe(true);
  });
});

describe("the route", () => {
  const ask = () =>
    directoryResponse(
      new Request(
        "http://localhost:3100/.well-known/http-message-signatures-directory",
        {
          headers: { host: "indudex.com" },
        },
      ),
      NOW,
    );

  it("answers 404 without a key", async () => {
    vi.stubEnv("BOT_SIGNING_KEY", "");
    const answer = ask();
    expect(answer.status).toBe(404);
    expect(await answer.json()).toEqual({ error: "no-key" });
  });

  it("answers 404 with a key it cannot read, said once in the log", () => {
    vi.stubEnv("BOT_SIGNING_KEY", "bm90IGEga2V5");
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(ask().status).toBe(404);
    expect(ask().status).toBe(404);
    expect(said).toHaveBeenCalledTimes(1);
  });

  it("answers the signed directory with a key, for the request's host", async () => {
    vi.stubEnv("BOT_SIGNING_KEY", PKCS8);
    const answer = ask();
    expect(answer.status).toBe(200);
    expect(answer.headers.get("Content-Type")).toBe(DIRECTORY_TYPE);
    expect(answer.headers.get("Signature")).toMatch(/^binding0=:.+:$/);
    expect((await answer.json()).keys[0].x).toBe(RFC_JWK.x);
  });
});
