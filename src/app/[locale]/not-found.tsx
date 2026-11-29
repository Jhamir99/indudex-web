import { NotFoundPage } from "@/features/site-shell/not-found-page";

// Shown inside the locale's layout, in its language, when a page under it
// calls notFound(): an address that does not exist ([...rest]) or a page
// whose data is missing.
export default function NotFound() {
  return <NotFoundPage />;
}
