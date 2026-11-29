import { notFound } from "next/navigation";

// Any address under a locale that no other page matches: a 404, shown by
// [locale]/not-found.tsx in that locale's language.
export default function UnknownPage() {
  notFound();
}
