import { directoryResponse } from "@/features/about";

// IndudexBot's key directory (009 FR-6), at the address its signatures name, outside the locale prefixes (the proxy's
// matcher skips paths with a dot). Signed at each request.
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return directoryResponse(request);
}
