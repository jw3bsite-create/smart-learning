/*
 * Die Startseite: eine Frage — was rufe ich jetzt ab?
 *
 * Seit dem 17.12.2026 („Tiefe“, Rangordnung): Datum klein, darunter die
 * aktuelle Abruffrage als einzige Karte und größtes Element, eine Zeile mit
 * fällig, neu und Minuten, dann „Weitermachen“ als kurze Liste, höchstens
 * ein Vorschlag und das Abi-Ziel als eine Zeile. Was früher darunter stand,
 * steht auf seiner Seite (`ui/Nebenbei.jsx`): Prüfungen, zuletzt gelernte
 * Fächer, anstehende Karten und Reaktionsgleichung auf „Fächer“, zuletzt
 * erstellte Stapel auf „Stapel“, alle Vorschläge und die Strähne unter
 * „Fortschritt“.
 */
import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { anzahl, datumKurz, tagesSchluessel } from "../core/util.js";
import { karteikartenStand, weitermachenFeld } from "../core/weitermachen.js";
import { useRunde } from "./runde.js";
import { rundeGilt } from "../core/runde.js";
import { gehe } from "../App.jsx";
import { Symbol, Sinnbild, Knopf, Leer, FachPunkt } from "./basis.jsx";
import { useLernzeiten } from "./Lernzeit.jsx";
import { summe, tagesBeginn, dauerText } from "../core/lernzeit.js";
import { aktiv } from "../core/massnahmen.js";
import { UmzugNeu, UmzugHinweis } from "./Umzug.jsx";
import AbrufEinstieg from "./AbrufEinstieg.jsx";
import RundenLeiste from "./RundenLeiste.jsx";
import { sicherAberFalschGestern } from "../core/fehler.js";
import { ZielZeile } from "./Ziele.jsx";
import { zuletztLesen, NICHT_GEOEFFNET } from "./zuletzt.js";
import { Abschnitt, StartKarten, useLernvorschlaege, VorschlagZeile } from "./Nebenbei.jsx";

/*
 * Weitermachen als kurze Liste (17.12.2026; vorher Reiter mit Vorschau):
 * voller Stapelname, darunter wo man stand, ein Tipp setzt genau dort fort —
 * Karteikarten an ihrer Karte, Abrufen in seiner Runde (`weitermachenFeld`).
 */
function Weitermachen({ zuletzt }) {
  const { kartenVon, fachVon } = useDaten();
  const runde = useRunde();
  const eintraege = useMemo(() => new Map(zuletztLesen().map((e) => [e.setId, e])), []);
  const zeilen = useMemo(() => zuletzt.map(({ s, zeit }) => {
    let kk = null;
    try { kk = karteikartenStand((k) => localStorage.getItem(k), s.id, tagesSchluessel()); } catch (e) { /* gesperrt */ }
    const feld = weitermachenFeld({ eintrag: eintraege.get(s.id) || { setId: s.id }, kk,
      karten: kartenVon(s.id).filter((k) => !k.deleted), abschnitte: s.abschnitte || [] });
    return { s, zeit, feld };
  }), [zuletzt, eintraege, kartenVon]);

  const wo = (s, feld) => {
    if (feld?.art === "karteikarten") return "Karteikarten, Karte " + (feld.stelle + 1) + " von " + feld.gesamt;
    if (feld?.art === "abrufen") {
      const offen = runde && rundeGilt(runde) && runde.weg === feld.weg ? runde : null;
      return offen
        ? "Abrufen, " + Math.min(offen.stelle + 1, offen.aufgaben.length) + " von " + offen.aufgaben.length
        : "Abrufen";
    }
    return s.subjectId && fachVon(s.subjectId) ? fachVon(s.subjectId).name : "Stapel";
  };
  const oeffnen = (s, feld) => {
    if (feld?.art === "karteikarten") gehe("/stapel/" + s.id + "/karten");
    else if (feld?.art === "abrufen") gehe(feld.weg);
    else gehe("/stapel/" + s.id);
  };

  return (
    <Abschnitt titel="Weitermachen">
      <div className="liste">
        {zeilen.map(({ s, zeit, feld }) => (
          <button type="button" key={s.id} className="listenzeile" onClick={() => oeffnen(s, feld)}>
            {s.subjectId && fachVon(s.subjectId) && <FachPunkt farbe={fachVon(s.subjectId).farbe} />}
            <span className="dehnen">
              <span className="zeile-name">{s.title || "Ohne Titel"}</span>
              <span className="klein matt zeile-unter">{wo(s, feld)}</span>
            </span>
            <span className="klein blass">{datumKurz(zeit)}</span>
          </button>
        ))}
      </div>
    </Abschnitt>
  );
}

export default function Startseite() {
  const { stapel, stapelVon, reviews, karten, einstellungen, offen: heute } = useDaten();
  const jetzt = new Date();
  /* „offen“ ist die Zahl im Abrufen: Fälliges plus neue Karten bis zum Tageslimit. */
  const offen = heute.gesamt;
  const bloecke = useLernzeiten();
  const heuteZeit = bloecke ? summe(bloecke, tagesBeginn(jetzt.getTime())) : null;

  /* Zuletzt gelernt: nur bewusst geöffnete Stapel (ui/zuletzt.js) und
     Übungsantworten — nicht, was im Abrufen eines Fachs zufällig dran war. */
  const zuletzt = useMemo(() => {
    const juengster = new Map();
    const merken = (id, zeit) => { if ((juengster.get(id) || 0) < zeit) juengster.set(id, zeit); };
    for (const r of reviews) {
      if (!r || r.deleted || !r.setId || NICHT_GEOEFFNET.has(r.modus)) continue;
      merken(r.setId, r.zeit);
    }
    for (const x of zuletztLesen()) merken(x.setId, x.zeit);
    return [...juengster.entries()]
      .map(([id, zeit]) => ({ s: stapelVon(id), zeit }))
      .filter((x) => x.s && !x.s.deleted)
      .sort((a, b) => b.zeit - a.zeit)
      .slice(0, 3);
  }, [reviews, stapelVon]);

  /* Höchstens ein Vorschlag: zuerst die Nachprüfung „sicher, aber falsch“,
     sonst der erste Lernvorschlag. Alle stehen unter Fortschritt. */
  const woche = aktiv(einstellungen, "m2");
  const nachpruefen = useMemo(() => sicherAberFalschGestern(reviews, { karten, woche }), [reviews, karten, woche]);
  const vorschlaege = useLernvorschlaege();
  const ausWoche = nachpruefen.filter((e) => e.vorWoche).length;

  const leer = stapel.filter((s) => !s.deleted).length === 0;
  const datum = jetzt.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="mitte startseite">
      <h1 className="start-datum">{datum}</h1>
      <UmzugNeu knapp />

      {leer ? (
        <Leer symbol="stapel" titel="Willkommen bei Anchor"
          text="Am Anfang steht ein Fach, darin liegen deine Stapel. Oder probier erst die Beispieldaten aus.">
          <div className="reihe" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf art="voll gross" symbol="plus" onClick={() => gehe("/faecher")}>Erstes Fach anlegen</Knopf>
            <Knopf art="gross" symbol="zahnrad" onClick={() => gehe("/einstellungen/erweitert")}>Beispieldaten ansehen</Knopf>
          </div>
          <UmzugHinweis />
        </Leer>
      ) : (
        <>
          {/* Die Frage: Lernsnack oder, auf Wunsch, die Karteikarten (Einstellungen → Lernen). */}
          {offen > 0 ? (
            einstellungen.startseiteModus === "karteikarten" ? <StartKarten /> : <AbrufEinstieg startseite />
          ) : (
            <div className="start-fertig">
              <Symbol name="haken" groesse={22} />
              <p className="start-fertig-text">Für heute ist nichts mehr fällig.</p>
              <Knopf symbol="wuerfel" onClick={() => gehe("/fragen")}>Fragen üben</Knopf>
            </div>
          )}

          {/* Eine Zeile, keine Kachel: fällig, neu, Minuten. */}
          {offen > 0 && (
            <p className="start-zahlen zahlen">
              {heute.portion ? (
                heute.portionGeschafft
                  ? <span><strong>Portion geschafft</strong>, {offen} offen</span>
                  : <span><strong>{heute.heute}</strong> heute von {offen}</span>
              ) : (
                <>
                  <span><strong>{heute.faellig}</strong> fällig</span>
                  {heute.neu > 0 && <span><strong>{heute.neu}</strong> neu</span>}
                </>
              )}
              {heuteZeit && <span><strong>{dauerText(heuteZeit.lernen)}</strong> gelernt</span>}
            </p>
          )}

          <RundenLeiste imFluss />

          {zuletzt.length > 0 && <Weitermachen zuletzt={zuletzt} />}

          {(nachpruefen.length > 0 || vorschlaege.length > 0) && (
            <div className="liste abschnitt">
              {nachpruefen.length > 0 ? (
                <button type="button" className="listenzeile vorschlag" onClick={() => gehe("/fragen/nachpruefung")}>
                  <Sinnbild name="kreuz" ton="rot" />
                  <span className="dehnen">
                    <strong>{ausWoche === nachpruefen.length ? "Vor einer Woche sicher, aber falsch"
                      : ausWoche ? "Sicher, aber falsch: gestern und vor einer Woche" : "Gestern sicher, aber falsch"}</strong>
                    <span className="klein matt vorschlag-text">
                      {anzahl(nachpruefen.length, "Karte", "Karten")} nachprüfen</span>
                  </span>
                  <Symbol name="weiter" groesse={16} />
                </button>
              ) : <VorschlagZeile v={vorschlaege[0]} />}
            </div>
          )}

          <div className="abschnitt">
            <ZielZeile aufOeffnen={() => gehe("/punkte")} />
          </div>
        </>
      )}
    </div>
  );
}
