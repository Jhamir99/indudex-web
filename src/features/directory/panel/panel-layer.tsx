"use client";

import { useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent } from "@/shared/ui/popover";
import { Sheet, SheetContent } from "@/shared/ui/sheet";
import { PANEL_NAME_ID } from "./company-panel";

// The layer a company's panel opens in (spec FR-7; the legacy's popover): from tablet width a popover anchored to its
// row (under or over it, wherever it fits), on a phone a sheet from the foot of the screen. Either is a dialog: the
// focus goes to the company's name and back to the row; Escape, a press outside, the close button or the row again
// shut it (a press on the row is left to the row, which toggles it).

const PHONE = "(width < 48rem)";
// A browser without matchMedia (jsdom) is no phone.
const subscribe = (change: () => void) => {
  const query = window.matchMedia?.(PHONE);
  query?.addEventListener("change", change);
  return () => query?.removeEventListener("change", change);
};
const onPhone = () => window.matchMedia?.(PHONE).matches ?? false;

export function PanelLayer({
  open,
  anchor,
  name,
  returnTo,
  onClose,
  children,
}: {
  open: boolean;
  anchor: HTMLElement | null;
  // The company's name in the panel, which the focus goes to.
  name: RefObject<HTMLHeadingElement | null>;
  // The row the focus goes back to.
  returnTo: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("Directory");
  const phone = useSyncExternalStore(subscribe, onPhone, () => false);
  const change = (
    next: boolean,
    details: { reason?: string; event?: Event },
  ) => {
    if (next) return;
    const target = details.event?.target;
    if (
      details.reason === "outside-press" &&
      target instanceof Node &&
      anchor?.contains(target)
    )
      return;
    onClose();
  };
  if (phone)
    return (
      <Sheet open={open} onOpenChange={change}>
        <SheetContent
          side="bottom"
          aria-labelledby={PANEL_NAME_ID}
          closeLabel={t("close")}
          initialFocus={name}
          finalFocus={returnTo}
          className="max-h-[85dvh] overflow-y-auto rounded-t-2xl p-5"
        >
          {children}
        </SheetContent>
      </Sheet>
    );
  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverContent
        anchor={anchor}
        aria-labelledby={PANEL_NAME_ID}
        side="bottom"
        align="start"
        initialFocus={name}
        finalFocus={returnTo}
        className="max-h-[70vh] w-[min(30rem,calc(100vw-2rem))] overflow-y-auto p-5"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-2 right-2"
          aria-label={t("close")}
          onClick={onClose}
        >
          <XIcon aria-hidden="true" />
        </Button>
        {children}
      </PopoverContent>
    </Popover>
  );
}
