import "server-only";
import createClient from "openapi-fetch";
import type { paths } from "./schema";

// indudex-api as the site's server reaches it (009's sources page): `API_URL` where the browser's address is not the
// API's from the server (inside Docker, `http://localhost:4000` is the web's own container), else the browser's.
// Read at each call, as the browser's client does, so a test can point it elsewhere.
export const serverApi = () =>
  createClient<paths>({
    baseUrl:
      process.env.API_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:4000",
    fetch: (request) => globalThis.fetch(request),
  });
