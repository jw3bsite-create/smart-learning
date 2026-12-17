/*
 * Was früher auf der Startseite stand und seit dem 17.12.2026 („Tiefe“,
 * Rangordnung) auf seiner passenden Seite steht: Prüfungen, zuletzt gelernte
 * Fächer, anstehende Karten und die Reaktionsgleichung auf „Fächer“, die
 * zuletzt erstellten Stapel auf „Stapel“, alle Lernvorschläge unter
 * „Fortschritt“. Nur Wege: nichts wird verbucht, keine Karte ausgewählt
 * (Regel 7).
 */
import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { tageBisPruefung, baueSitzung } from "../core/warteschlange.js";
import { datumKurz } from "../core/util.js";
import { lernvorschlaege, zuletztGelernteFaecher, zuletztErstellteStapel } from "../core/vorschlaege.js";
import { gewichtNachKlausur, klausurHoechst } from "../core/klausuren.js";
import { chemieFach } from "../core/reaktionen.js";
import { gehe } from "../App.jsx";
import { Sinnbild, FachPunkt } from "./basis.jsx";
import KartenVorschau from "./KartenVorschau.jsx";
import ReaktionDesTages from "./Reaktion.jsx";

export function Abschnitt({ titel, children, rechts }) {
  return (
    <section className="abschnitt">
      <div className="reihe abschnitt-kopf-zeile">
        <h2 className="abschnitt-titel dehnen">{titel}</h2>
        {rechts}
      </div>
      {children}
    </section>
  );
}

/* Die anstehenden Karten aller Fächer zum Blättern, gewichtet nach der Nähe
   der Klausuren. Ansehen verbucht nichts. */
export function StartKarten() {
  const { karten, zustaende, stapelVon, faecher, stapel, ordner, einstellungen } = useDaten();
  const hoechst = klausurHoechst(einstellungen);
  const liste = useMemo(() => {
    const gewicht = gewichtNachKlausur(faecher, stapel, ordner, Date.now(), hoechst);
    const s = baueSitzung({ karten, zustaende, stapelVon, faecherVon: () => faecher, umfang: 100000, gewicht });
    const gesehen = new Set();
    return s.aufgaben.map((a) => a.karte).filter((k) => !gesehen.has(k.id) && gesehen.add(k.id));
  }, [karten, zustaende, stapelVon, faecher, stapel, ordner, hoechst]);
  if (!liste.length) return null;
  return <KartenVorschau karten={liste} reihenfolgeBehalten alleHeuteDran />;
}

/* Lernvorschläge (core/vorschlaege.js): welcher Weg lohnt, nie welche Karten. */
export function useLernvorschlaege() {
  const { reviews, karten, faecher, stapel, offen } = useDaten();
  return useMemo(() => lernvorschlaege({ reviews, karten, faecher, stapel, offen: offen.gesamt }),
    [reviews, karten, faecher, stapel, offen]);
}

export function VorschlagZeile({ v }) {
  return (
    <button type="button" className="listenzeile vorschlag" onClick={() => gehe(v.weg)}>
      <Sinnbild name={v.sinnbild} ton={v.ton} />
      <span className="dehnen">
        <strong>{v.titel}</strong>
        <span className="klein matt vorschlag-text">{v.text}</span>
      </span>
    </button>
  );
}

export function Lernvorschlaege() {
  const liste = useLernvorschlaege();
  if (!liste.length) return null;
  return (
    <Abschnitt titel="Vorschläge">
      <div className="liste">{liste.map((v) => <VorschlagZeile key={v.id} v={v} />)}</div>
    </Abschnitt>
  );
}

/* Unten auf der Seite „Fächer“. */
export function FaecherNebenbei() {
  const { reviews, faecher, einstellungen, offen } = useDaten();
  const zuletzt = useMemo(() => zuletztGelernteFaecher(reviews, faecher), [reviews, faecher]);
  const pruefungen = useMemo(() => faecher
    .map((f) => ({ fach: f, tage: tageBisPruefung(f) }))
    .filter((x) => x.tage !== null && x.tage >= 0)
    .sort((a, b) => a.tage - b.tage)
    .slice(0, 3), [faecher]);
  return (
    <>
      {pruefungen.length > 0 && (
        <Abschnitt titel="Nächste Prüfungen">
          <div className="liste">
            {pruefungen.map(({ fach, tage }) => (
              <button type="button" key={fach.id} className="listenzeile" onClick={() => gehe("/fach/" + fach.id)}>
                <FachPunkt farbe={fach.farbe} />
                <span className="dehnen">{fach.name}
                  {fach.naechsteKlausur?.name && <span className="klein blass"> {fach.naechsteKlausur.name}</span>}
                </span>
                <span className="klein zahlen" style={{ color: tage < 30 ? "var(--gelb)" : "var(--schrift-matt)" }}>
                  {tage === 0 ? "heute" : tage === 1 ? "morgen" : "in " + tage + " Tagen"}
                </span>
                <span className="klein blass nur-breit zahlen">{datumKurz(fach.pruefungsdatum)}</span>
              </button>
            ))}
          </div>
        </Abschnitt>
      )}
      {zuletzt.length > 0 && (
        <Abschnitt titel="Zuletzt gelernt">
          <div className="liste">
            {zuletzt.map(({ fach, zeit }) => (
              <button type="button" key={fach.id} className="listenzeile" onClick={() => gehe("/fach/" + fach.id)}>
                <FachPunkt farbe={fach.farbe} />
                <span className="dehnen">{fach.name}</span>
                <span className="klein blass">{datumKurz(zeit)}</span>
              </button>
            ))}
          </div>
        </Abschnitt>
      )}
      {offen.gesamt > 0 && (
        <Abschnitt titel="Anstehende Karten" rechts={<span className="klein blass">zählt nicht als Abruf</span>}>
          <StartKarten />
        </Abschnitt>
      )}
      {chemieFach(faecher) && einstellungen.reaktionAufStart !== false && (
        <Abschnitt titel="Reaktionsgleichung des Tages">
          <ReaktionDesTages />
        </Abschnitt>
      )}
    </>
  );
}

/* Unten auf der Seite „Stapel“. */
export function NeueStapel() {
  const { stapel, fachVon } = useDaten();
  const neue = useMemo(() => zuletztErstellteStapel(stapel), [stapel]);
  if (!neue.length) return null;
  return (
    <Abschnitt titel="Zuletzt erstellt">
      <div className="liste">
        {neue.map((st) => (
          <button type="button" key={st.id} className="listenzeile" onClick={() => gehe("/stapel/" + st.id)}>
            <span className="dehnen">{st.title || "Ohne Titel"}
              {st.subjectId && fachVon(st.subjectId) && (
                <span className="klein blass zeile-unter">{fachVon(st.subjectId).name}</span>)}
            </span>
            <span className="klein blass">{datumKurz(st.createdAt)}</span>
          </button>
        ))}
      </div>
    </Abschnitt>
  );
}
