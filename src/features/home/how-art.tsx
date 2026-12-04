import { CopyIcon } from "lucide-react";

// How it works's three drawings, the legacy's own (web/app/features/search/HowItWorks.tsx), their classes mapped to
// the site's tokens so they follow light and dark (legacy ground → background, line → border, accent → primary,
// ink → foreground, surface → muted). Pictures only: the step's words say it all, so they are hidden from screen
// readers where they are drawn.

const card = "fill-background stroke-border [stroke-width:1.2]";
const on = "fill-primary";
const tick =
  "fill-none stroke-background [stroke-width:1.7] [stroke-linecap:round] [stroke-linejoin:round]";
const bar = "fill-n-500 opacity-45";

// Filter on your device: a list with two ticks and one left empty.
export function FilterArt() {
  return (
    <svg viewBox="0 0 120 72">
      <rect className={card} x="18" y="8" width="84" height="56" rx="8" />
      <rect className={on} x="29" y="17" width="11" height="11" rx="3" />
      <path className={tick} d="M31.6 22.6l2.3 2.3 4-4.4" />
      <rect className={bar} x="46" y="20" width="44" height="5" rx="2.5" />
      <rect className={on} x="29" y="31" width="11" height="11" rx="3" />
      <path className={tick} d="M31.6 36.6l2.3 2.3 4-4.4" />
      <rect className={bar} x="46" y="34" width="32" height="5" rx="2.5" />
      <rect
        className="fill-none stroke-n-500 [stroke-width:1.2]"
        x="29.6"
        y="45.6"
        width="9.8"
        height="9.8"
        rx="2.6"
      />
      <rect
        className="fill-n-500 opacity-25"
        x="46"
        y="48"
        width="38"
        height="5"
        rx="2.5"
      />
    </svg>
  );
}

// Keep your code: the code in its field, and the copy button.
export function CodeArt() {
  return (
    <svg viewBox="0 0 120 72">
      <rect className={card} x="4" y="24" width="84" height="24" rx="12" />
      <text
        className="fill-primary font-mono text-[13px] font-semibold"
        x="14"
        y="40.5"
        textLength="62"
        lengthAdjust="spacingAndGlyphs"
      >
        #p=BAQIEA
      </text>
      <circle
        className="fill-none stroke-border [stroke-width:1.2]"
        cx="104"
        cy="36"
        r="12"
      />
      <CopyIcon
        x="98"
        y="30"
        width="12"
        height="12"
        className="text-foreground"
        strokeWidth={2.4}
      />
    </svg>
  );
}

// Apply at the source: an offer's card with an arrow leading out.
export function SourceArt() {
  return (
    <svg viewBox="0 0 120 72">
      <rect className={card} x="20" y="18" width="70" height="46" rx="8" />
      <rect
        className="fill-foreground opacity-70"
        x="30"
        y="28"
        width="40"
        height="6"
        rx="3"
      />
      <rect className={bar} x="30" y="39" width="30" height="5" rx="2.5" />
      <rect
        className="fill-none stroke-primary [stroke-width:1.2]"
        x="30"
        y="49"
        width="22"
        height="8"
        rx="4"
      />
      <circle
        className="fill-primary stroke-muted [stroke-width:3]"
        cx="90"
        cy="18"
        r="13"
      />
      <path
        className="fill-none stroke-background [stroke-width:1.9] [stroke-linecap:round] [stroke-linejoin:round]"
        d="M85.5 22.5l9-9M87.2 13.5h7.3v7.3"
      />
    </svg>
  );
}
