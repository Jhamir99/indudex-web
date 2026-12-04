import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import ca from "@messages/ca.json";
import en from "@messages/en.json";
import es from "@messages/es.json";

// Components rendered as a page renders them: with the page's messages, kept on a rerender too.
const MESSAGES = { en, es, ca };

export function renderIn(locale: keyof typeof MESSAGES, ui: ReactNode) {
  return render(ui, {
    wrapper: ({ children }) => (
      <NextIntlClientProvider
        locale={locale}
        messages={MESSAGES[locale]}
        timeZone="Europe/Madrid"
      >
        {children}
      </NextIntlClientProvider>
    ),
  });
}
