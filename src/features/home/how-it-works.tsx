import { useTranslations } from "next-intl";
import { CodeArt, FilterArt, SourceArt } from "./how-art";

// How it works (spec FR-3; the legacy's HowItWorks): three numbered steps in a frame like the panel's, each drawn
// with a short name and one line; side by side from tablet width with a chevron between them, the drawing beside the
// words on a phone. A Server Component: its words are in the page's HTML.

const STEPS = [
  { art: FilterArt, name: "filterName", line: "filterLine" },
  { art: CodeArt, name: "codeName", line: "codeLine" },
  { art: SourceArt, name: "sourceName", line: "sourceLine" },
] as const;

export function HowItWorks() {
  const t = useTranslations("Home");
  return (
    <section
      aria-labelledby="how-title"
      className="rounded-lg border border-border bg-background px-4 py-4 md:px-6 md:py-5"
    >
      <h2
        id="how-title"
        className="font-head text-sm font-semibold tracking-wide text-muted-foreground uppercase"
      >
        {t("howTitle")}
      </h2>
      <ol className="mt-3 grid list-none gap-3 md:mt-4 md:grid-cols-3 md:gap-6">
        {STEPS.map(({ art: Art, name, line }, i) => (
          <li
            key={name}
            className="grid grid-cols-[104px_minmax(0,1fr)] items-center gap-4 md:flex md:flex-col md:items-stretch md:gap-3"
          >
            <div
              aria-hidden="true"
              className="relative flex h-16 items-center justify-center rounded-2xl bg-muted md:h-24 [&>svg]:h-full [&>svg]:w-auto"
            >
              <Art />
              {i < STEPS.length - 1 && (
                <span className="absolute top-1/2 -right-[17px] hidden size-2.5 -translate-y-1/2 rotate-45 border-t-[1.5px] border-r-[1.5px] border-n-500 md:block" />
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="flex items-center gap-2 text-[15px] leading-5 font-semibold text-foreground">
                {/* The list numbers the steps for screen readers; this number is for the eyes. */}
                <span
                  aria-hidden="true"
                  className="inline-flex size-5 flex-none items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground"
                >
                  {i + 1}
                </span>
                {t(name)}
              </h3>
              <p className="text-[13px] leading-5 text-muted-foreground">
                {t(line)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
