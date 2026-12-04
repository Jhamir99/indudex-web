import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import es from "@messages/es.json";

// The page rendered in Spanish, with the site's messages, as the layout provides them.
export const renderInSpanish = (ui: ReactNode) =>
  render(ui, {
    wrapper: ({ children }) => (
      <NextIntlClientProvider
        locale="es"
        messages={es}
        timeZone="Europe/Madrid"
      >
        {children}
      </NextIntlClientProvider>
    ),
  });
