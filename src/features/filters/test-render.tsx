import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import ca from "@messages/ca.json";
import en from "@messages/en.json";
import es from "@messages/es.json";

// The panel's components rendered as a page renders them: with the page's messages.
const MESSAGES = { en, es, ca };

export function renderIn(locale: keyof typeof MESSAGES, ui: ReactNode) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={MESSAGES[locale]}
      timeZone="Europe/Madrid"
    >
      {ui}
    </NextIntlClientProvider>,
  );
}
