// The legacy's logo (its docs/research/logo.md): the three lines of an I,
// leaning at 135°, in the theme's two logo tones with its foot drawn in the
// brand colour. Hidden under 360 px wide (`max-[360px]` is "narrower than
// 360 px" in Tailwind 4), so the menu fits one line.
export function Logo() {
  return (
    <svg
      className="size-6 flex-none max-[360px]:hidden md:size-7"
      viewBox="-29.09 -29.09 59.42 59.42"
      aria-hidden="true"
    >
      <g transform="rotate(-45)">
        <rect
          className="fill-logo-top"
          x="-20"
          y="-18"
          width="40"
          height="7.15"
          rx="3.58"
        />
        <rect
          className="fill-logo-mid"
          x="-9"
          y="-5.85"
          width="18"
          height="8.45"
          rx="4.23"
        />
        <rect
          className="fill-none stroke-primary"
          x="-20.58"
          y="8.77"
          width="41.16"
          height="8.06"
          rx="4.03"
          strokeWidth="2.34"
        />
      </g>
    </svg>
  );
}
