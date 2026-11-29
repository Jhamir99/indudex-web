import type { ReactNode } from "react";

// The pages of text, centred and 640 px wide at most. Wide pages (the search,
// the directory) use the frame's whole 1200 px instead.
export function TextColumn({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-text">{children}</div>;
}

// A page's name, in Archivo set a little wider, as the legacy's titles.
export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="m-0 mt-10 font-wide text-[36px] leading-none font-bold stretch-display md:mt-12 md:text-[44px]">
      {children}
    </h1>
  );
}

// The rule under a page's heading; `tight` leaves less room under it, for a
// page whose search box follows at once.
export function PageRule({ tight = false }: { tight?: boolean }) {
  return (
    <div
      className={tight ? "my-6 h-px bg-border" : "mt-6 mb-8 h-px bg-border"}
    />
  );
}

// A page's name, a line under it, and the rule.
export function PageHead({
  title,
  lead,
  tight = false,
}: {
  title: string;
  lead: string;
  tight?: boolean;
}) {
  return (
    <>
      <PageTitle>{title}</PageTitle>
      <p className="m-0 mt-3 text-base text-n-800">{lead}</p>
      <PageRule tight={tight} />
    </>
  );
}
