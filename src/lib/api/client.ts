import createClient from "openapi-fetch";
import type { paths } from "./schema";

// The only client for indudex-api. Types come from its OpenAPI spec:
// regenerate them with `pnpm api:types` after the API changes.
export const api = createClient<paths>({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
  // Looked up at each call, not kept from when the client was made, so a mock installed later (msw in tests) sees it.
  fetch: (request) => globalThis.fetch(request),
});
