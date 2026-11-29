import { Link } from "@/i18n/navigation";
import { Logo } from "./logo";

// The logo and the name, at the start of the menu: the first page of the
// language being read (the Link adds its prefix).
export function Brand() {
  return (
    <Link
      href="/"
      className="mr-auto inline-flex items-center gap-2 font-head text-lg font-semibold tracking-brand text-foreground uppercase no-underline md:text-xl"
    >
      <Logo />
      Indudex
    </Link>
  );
}
