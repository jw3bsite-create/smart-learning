/*
 * Die Abschnitte von „Fortschritt“: am Telefon untereinander, am PC teils im
 * Blatt; dort stehen mit `alle` gleich sämtliche Zeilen.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { MINDESTTAG, TAGESPENSUM, abrufeJeTag, laengsteStraehne, straehne } from "../../core/straehne.js";
import { reiheText, standText, stapelStaende, tageszeile, uebungText, wasSitzt, zuletztGeuebt } from "../../core/rueckblick.js";
import { dranText } from "../../core/warteschlange.js";
import { eigenleistung } from "../../core/generator.js";
import { anzahl, datumKurz } from "../../core/util.js";
import { MODI } from "../../modes/modi.js";
import { useBreit, useZweiSpalten } from "../bedienung.js";
import { AnStelle, useStelle } from "../stelle.js";
import { Dialog, Zeile } from "../basis.jsx";
import Linienfeld from "../Linienfeld.jsx";
import Tiefen from "./Tiefen.jsx";
import StapelZeile from "../stapel/StapelZeile.jsx";

/** So viele Stapel und Übungen stehen auf der Seite, der Rest im Blatt. */
const VORN = 5;
const RUNDEN = 12;
const MODUS_NAME = { ...Object.fromEntries(MODI.map((m) => [m.id, m.name])), aufgabe: "Aufgabe", abrufen: "Abrufen", fragen: "Schnellrunde" };

export function Reihe() {
  const { reviews, einstellungen } = useDaten();
  const mindest = Number(einstellungen.mindesttagAbrufe) || MINDESTTAG;
  const stelle = useStelle();
  const amPC = useBreit();
  const { s, beste, tage } = useMemo(() => ({
    s: straehne(reviews, { mindest }), beste: laengsteStraehne(reviews, TAGESPENSUM, mindest),
    tage: tageszeile(abrufeJeTag(reviews), { pensum: TAGESPENSUM, mindest }),
  }), [reviews, mindest]);
  const heute = tage[tage.length - 1];
  const tag = (id) => tage.find((t) => t.id === id) || heute;
  return (
    <section>
      <h2>In Folge</h2>
      <p className="rueck-zahl">{anzahl(s.laenge, "Tag", "Tage")}</p>
      <p className="neben">{reiheText(s, { pensum: TAGESPENSUM, mindest, beste })}</p>
      <Linienfeld name="Die letzten drei Monate durchgehen" klasse="tage" lote={tage} stelle={stelle} ersatz={heute.id} text={(id) => tag(id).text} beimZeigen={amPC} />
      <div className="rueck-tag"><AnStelle stelle={stelle}>{(id) => <><p>{tag(id).tag}</p><p>{tag(id).was}</p></>}</AnStelle></div>
    </section>
  );
}

export function WasSitzt() {
  const { karten, zustaende, stapelVon, offen } = useDaten();
  const { gesamt, stufen } = useMemo(() => wasSitzt(karten, zustaende, stapelVon), [karten, zustaende, stapelVon]);
  if (!gesamt) return null;
  return (
    <section>
      <h2>Was sitzt</h2>
      <p className="neben">{stufen[3].anzahl === 1 ? "Eine" : stufen[3].anzahl} von {anzahl(gesamt, "Abfrage", "Abfragen")} {stufen[3].anzahl === 1 ? "sitzt" : "sitzen"} fest.
        {" "}Heute: {dranText(offen) || "nichts fällig"}.</p>
      <Tiefen stufen={stufen} />
    </section>
  );
}

export function JeStapel({ alle: alleGleich = false }) {
  const { stapel, kartenNachStapel, zustaende, kartenVon, fachVon } = useDaten();
  const [alle, setAlle] = useState(false);
  const amPC = useZweiSpalten();
  const liste = useMemo(() => stapelStaende(stapel, kartenNachStapel, zustaende), [stapel, kartenNachStapel, zustaende]);
  if (!liste.length) return null;
  const zeile = (s) => <StapelZeile key={s.stapel.id} stapel={s.stapel} karten={kartenVon(s.stapel.id)} zustaende={zustaende} fach={fachVon(s.stapel.subjectId)} zusatz={standText(s)} amPC={amPC} />;
  return (
    <section>
      <h2>Stapel</h2>
      {(alleGleich ? liste : liste.slice(0, VORN)).map(zeile)}
      {!alleGleich && liste.length > VORN && <Zeile name="Alle Stapel" wert={liste.length} onClick={() => setAlle(true)} />}
      {alle && <Dialog titel="Alle Stapel" aufSchliessen={() => setAlle(false)}>{liste.map(zeile)}</Dialog>}
    </section>
  );
}

export function Uebungen({ alle: alleGleich = false }) {
  const { sitzungen, stapelVon, fachVon } = useDaten();
  const [alle, setAlle] = useState(false);
  const letzte = useMemo(() => zuletztGeuebt(sitzungen, { stapelVon, fachVon }).slice(0, RUNDEN), [sitzungen, stapelVon, fachVon]);
  if (!letzte.length) return null;
  const zeile = (z) => <Zeile key={z.id} name={z.name} unter={uebungText(z, MODUS_NAME)} wert={datumKurz(z.zeit)} />;
  return (
    <section>
      <h2>Zuletzt geübt</h2>
      {(alleGleich ? letzte : letzte.slice(0, VORN)).map(zeile)}
      {!alleGleich && letzte.length > VORN && <Zeile name="Mehr zeigen" onClick={() => setAlle(true)} />}
      {alle && <Dialog titel="Zuletzt geübt" aufSchliessen={() => setAlle(false)}>{letzte.map(zeile)}</Dialog>}
    </section>
  );
}

/* Ein Stapel aus übernommenen Vorschlägen ist voll, das Gedächtnis leer: Darum steht das hier. */
export function Herkunft() {
  const { karten } = useDaten();
  const e = useMemo(() => eigenleistung(karten), [karten]);
  if (!e.ki_uebernommen && !e.ki_vorderseite) return null;
  return (
    <section>
      <h2>Woher deine Karten kommen</h2>
      {e.anteilUebernommen > 0.3 && <p className="unten-12">Mehr als jede dritte Karte hast du unverändert übernommen. Schreib die Antworten öfter selbst, davon bleibt am meisten hängen.</p>}
      {[["Selbst geschrieben", e.selbst], ["Vorschlag, Antwort von dir", e.ki_vorderseite], ["Aus Listen und Dateien", e.einfuhr], ["Vorschlag übernommen", e.ki_uebernommen]]
        .map(([name, zahl]) => <Zeile key={name} name={name} wert={zahl} />)}
    </section>
  );
}
