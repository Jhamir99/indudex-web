"use client";

import { useCallback, useRef, useState } from "react";
import { directoryFiles } from "../data/directory-files";
import type { CompanyRow } from "../rows/companies";
import { cardFile } from "../rows/card-key";
import {
  type CardEnv,
  type CardModel,
  type CompanyCard,
  cardModel,
  type Say,
} from "./card-model";
import { cardKeyOf, rowKey } from "./row-key";

// One company's panel at a time (spec FR-7; the legacy's useCompanyPanel): its card file and the activities' names
// read ahead as a row is about to be pressed, so the panel opens whole; until then the row shows it is pressed.

type Opened = {
  key: string;
  row: CompanyRow;
  anchor: HTMLElement | null;
  model: CardModel | null;
  failed: boolean;
};

async function cardOf(version: string, row: CompanyRow) {
  const key = cardKeyOf(row);
  const file = await directoryFiles.cards(version, cardFile(key));
  // openapi-fetch widens the card's tuples into arrays: the card is the schema's.
  const card = (file.cards[key] ?? {}) as CompanyCard;
  const list = card.a
    ? await directoryFiles.activities(version).catch(() => null)
    : null;
  return { card, list };
}

export function useCompanyPanel(
  version: string | null,
  envOf: (row: CompanyRow) => CardEnv,
  say: Say,
) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const turn = useRef(0);
  // The row the last panel opened from: the focus goes back to it when the panel closes, after `opened` is gone.
  const returnTo = useRef<HTMLElement | null>(null);

  const readAhead = useCallback(
    (row: CompanyRow) => {
      if (version) void cardOf(version, row).catch(() => {});
    },
    [version],
  );

  const close = useCallback(() => {
    turn.current++;
    setOpened(null);
  }, []);

  const open = (row: CompanyRow, anchor: HTMLElement | null) => {
    const key = rowKey(row);
    if (opened?.key === key) return close();
    if (!version) return;
    const mine = ++turn.current;
    returnTo.current = anchor;
    setOpened({ key, row, anchor, model: null, failed: false });
    cardOf(version, row)
      .then(({ card, list }) => {
        if (turn.current !== mine) return;
        const model = cardModel(
          {
            name: row.name,
            note: row.note,
            country: row.country,
            count: row.count,
            total: row.total,
            town: row.town,
            there: row.there,
            site: row.site,
          },
          card,
          list,
          envOf(row),
          say,
        );
        setOpened((now) => (now?.key === key ? { ...now, model } : now));
      })
      .catch(() => {
        if (turn.current === mine)
          setOpened((now) =>
            now?.key === key ? { ...now, failed: true } : now,
          );
      });
  };

  return { opened, open, close, readAhead, returnTo };
}
