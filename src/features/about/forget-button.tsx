"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { forgetMarks } from "@/features/results";
import { Button } from "@/shared/ui/button";

// "Forget what I have seen" (spec FR-2): every mark the results keep in this browser, gone at once.
export function ForgetButton() {
  const t = useTranslations("About");
  const [forgotten, setForgotten] = useState(false);
  return (
    <p className="m-0 flex flex-wrap items-center gap-3">
      <Button
        type="button"
        variant="secondary"
        className="min-h-11 px-5"
        onClick={() => {
          forgetMarks();
          setForgotten(true);
        }}
      >
        {t("forget")}
      </Button>
      <span role="status" className="text-sm text-muted-foreground">
        {forgotten ? t("forgotten") : ""}
      </span>
    </p>
  );
}
