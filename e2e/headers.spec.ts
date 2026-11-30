import { expect, test } from "@playwright/test";

// The privacy and safety headers of next.config.ts, on a page, a missing page
// and a file.
for (const path of ["/en", "/es/no-existe", "/flags/gb.svg"]) {
  test(`${path} carries the security headers`, async ({ request }) => {
    const response = await request.get(path);
    const headers = response.headers();

    expect(headers["referrer-policy"]).toBe("same-origin");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
}
