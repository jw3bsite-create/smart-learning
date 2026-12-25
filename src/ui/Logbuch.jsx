/*
 * Das Logbuch: Tage am Stück, Rekord und Ruhetage, darüber der Anglerfisch mit
 * seinem Licht und, wer sie gewählt hat, die Strichliste mit Anker. Es öffnet sich mit einem Tipp auf die Lerntage.
 * Gerechnet wird in core/straehne.js und core/laune.js. Hier steht nie ein
 * Vorwurf, auch nach langer Pause nicht. Solange ältere Antworten noch laden
 * (`verlaufDa`), bleiben Fisch und Zahlen leer, sonst feierte er einen Rekord,
 * der keiner ist. Ihr Platz bleibt.
 *
 * `ohneWeg`: Am Ende einer Runde führt es nirgendwohin. „Zurück“ von dort
 * begänne sonst eine neue Runde.
 */

import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { RUHETAGE_JE_MONAT, laengsteStraehne, rekordHeute, straehne } from "../core/straehne.js";
import { laune, wasserFarbe } from "../core/laune.js";
import { aussehenAus } from "../core/aussehen.js";
import { strichStand } from "../core/strichliste.js";
import { anzahl } from "../core/util.js";
import { gehe } from "./wege.js";
import { Dialog, Zeile } from "./basis.jsx";
import { Fisch } from "./Fisch.jsx";
import Ankerliste from "./Ankerliste.jsx";
import { useLerntag } from "./lerntag.js";

export default function Logbuch({ aufSchliessen, ohneWeg = false }) {
  const { reviews, einstellungen, offen, verlaufDa } = useDaten();
  const mindest = Number(einstellungen.mindesttagAbrufe) || undefined;
  const tag = useLerntag(), jetzt = useMemo(Date.now, [tag]);
  const { s, beste, rekord, fisch } = useMemo(() => {
    const reihe = straehne(reviews, { mindest, jetzt }), neu = rekordHeute(reviews, { mindest, jetzt });
    return { s: reihe, rekord: neu, beste: laengsteStraehne(reviews, undefined, mindest),
      fisch: laune({ jetzt, reviews, offen: offen.gesamt, mindest, straehne: reihe, rekord: neu }) };
  }, [reviews, mindest, jetzt, offen.gesamt]);
  const striche = useMemo(() => strichStand(reviews, { mindest, jetzt }), [reviews, mindest, jetzt]);
  return (
    <Dialog titel="Logbuch" aufSchliessen={aufSchliessen}>
      <div className="logbuch" aria-busy={!verlaufDa}>
        {aussehenAus(einstellungen).lerntage === "haengend" && <Ankerliste stand={striche} darf={verlaufDa} ohneSatz />}
        <div className="logbuch-wasser" style={{ background: wasserFarbe(jetzt) }}><Fisch {...fisch} /></div>
        <p className="logbuch-tage">{anzahl(s.laenge, "Tag", "Tage")} am Stück</p>
        {!s.laenge && s.mitHeute > 1 && <p className="logbuch-weiter unten-8">Lernst du heute, geht deine Reihe weiter. Dann sind es {s.mitHeute} Tage.</p>}
        <p className="neben unten-16">Mit jedem Tag am Stück leuchtet der Fisch weiter. Ganz dunkel wird er nie.</p>
        <Zeile name="Längste Reihe" wert={anzahl(beste, "Tag", "Tage") + (rekord ? ", seit heute" : "")} />
        <Zeile name="Ruhetage übrig" unter="in diesem Monat" wert={s.ruhetageUebrig + " von " + RUHETAGE_JE_MONAT} />
        {!ohneWeg && <Zeile name="Fortschritt ansehen" pfeil onClick={() => { aufSchliessen(); gehe("/statistik"); }} />}
      </div>
    </Dialog>
  );
}
