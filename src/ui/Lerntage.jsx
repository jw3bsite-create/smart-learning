/*
 * Die Lerntage auf der Startseite und am Ende einer Runde: die Strichliste mit
 * Anker (Ankerliste.jsx). Gezählt wird in core/straehne.js.
 */

import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { strichStand } from "../core/strichliste.js";
import Ankerliste from "./Ankerliste.jsx";
import { useLerntag } from "./lerntag.js";

/* So lange, wie noch Antworten laden: derselbe Platz, aber nichts darin. */
const NICHTS = { tage: 0, heute: false, nummern: [0] };

/** `darf`: Der Anker darf aufleuchten (am Ende einer Runde erst nach der Fahrt). */
export default function Lerntage({ darf = true }) {
  const { reviews, einstellungen, verlaufDa } = useDaten();
  const mindest = Number(einstellungen.mindesttagAbrufe) || undefined;
  const tag = useLerntag();
  const stand = useMemo(() => strichStand(reviews, { verlaufDa, mindest }), [reviews, verlaufDa, mindest, tag]);
  if (!stand) return <span className="lerntage-laden" aria-hidden="true"><Ankerliste stand={NICHTS} steht /></span>;
  return <Ankerliste stand={stand} darf={darf} />;
}
