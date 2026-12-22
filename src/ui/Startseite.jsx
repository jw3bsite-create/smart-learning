/*
 * Die Startseite: eine Frage — was rufe ich jetzt ab?
 *
 * Seit dem 17.12.2026 (Auftrag „ruhiger und einheitlicher“, Handy und PC
 * gleich): zwei Zielbalken (Abi, Halbjahr) auf einer Fläche, Datum und
 * Begrüßung, die Karte „Heute 5 Karten“ (Lernsnack mit „Im Kopf“ zuerst),
 * eine Zeile mit Minuten, Abrufen und Tagen in Folge, dann „Weitermachen“:
 * die aktuelle Karte des zuletzt gelernten Stapels als Fläche, darunter die
 * Stapel als Liste. Kein Rot und nichts „Verschenktes“ — das steht unter
 * „Punkte“.
 *
 * Seit dem 17.12.2026 („Tiefe“, Rangordnung): Datum klein, darunter die
 * aktuelle Abruffrage als einzige Karte und größtes Element, eine Zeile mit
 * fällig, neu und Minuten, dann „Weitermachen“ als kurze Liste, höchstens
 * die Nachprüfung. Darunter, zum Scrollen (seit dem Abend wieder, Wunsch des
 * Nutzers): zuletzt gelernte Fächer, Reaktionsgleichung,
 * nächste Prüfungen, Vorschläge (`StartNebenbei` in `ui/Nebenbei.jsx`).
 */
import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { anzahl, datumKurz, tagesSchluessel } from "../core/util.js";
import { karteikartenStand, weitermachenFeld } from "../core/weitermachen.js";
import { useRunde } from "./runde.js";
import { rundeOffen } from "../core/runde.js";
import { gehe } from "../App.jsx";
import { Symbol, Sinnbild, Knopf, Leer, FachPunkt, Liste, Zeile, KLICKBAR } from "./basis.jsx";
import Formel from "./Formel.jsx";
import { seitenFuer } from "../core/kartenseiten.js";
import { straehne, MINDESTTAG } from "../core/straehne.js";
import { FlammeZeichen } from "./Flamme.jsx";
import { useLernzeiten } from "./Lernzeit.jsx";
import { summe, tagesBeginn, dauerText } from "../core/lernzeit.js";
import { aktiv } from "../core/massnahmen.js";
import { UmzugNeu, UmzugHinweis } from "./Umzug.jsx";
import AbrufEinstieg from "./AbrufEinstieg.jsx";
import RundenLeiste from "./RundenLeiste.jsx";
import { sicherAberFalschGestern } from "../core/fehler.js";
import { ZielFlaeche } from "./Ziele.jsx";
import { zuletztLesen, NICHT_GEOEFFNET } from "./zuletzt.js";
import { useStellenStand } from "./stellen.js";
import { StartNebenbei } from "./Nebenbei.jsx";
import Herkunft from "./Herkunft.jsx";
import { stapelHerkunft } from "../core/fachordner.js";

/*
 * Weitermachen als kurze Liste (17.12.2026; vorher Reiter mit Vorschau):
 * voller Stapelname, darunter wo man stand, ein Tipp setzt genau dort fort —
 * Karteikarten an ihrer Karte, Abrufen in seiner Runde (`weitermachenFeld`).
 */
function Weitermachen({ zuletzt }) {
  const { kartenVon, fachVon, ordner, faecher } = useDaten();
  const runde = useRunde();
  const stellen = useStellenStand();
  const eintraege = useMemo(() => new Map(zuletztLesen().map((e) => [e.setId, e])), [stellen]);
  const zeilen = useMemo(() => zuletzt.map(({ s, zeit }) => {
    let kk = null;
    try { kk = karteikartenStand((k) => localStorage.getItem(k), s.id, tagesSchluessel()); } catch (e) { /* gesperrt */ }
    const feld = weitermachenFeld({ eintrag: eintraege.get(s.id) || { setId: s.id }, kk,
      karten: kartenVon(s.id).filter((k) => !k.deleted), abschnitte: s.abschnitte || [] });
    return { s, zeit, feld };
  }), [zuletzt, eintraege, kartenVon, stellen]);

  const wo = (s, feld) => {
    if (feld?.art === "karteikarten") return "Karteikarten, Karte " + (feld.stelle + 1) + " von " + feld.gesamt;
    if (feld?.art === "abrufen") {
      const offen = runde && rundeOffen(runde) && runde.weg === feld.weg ? runde : null;
      return offen
        ? "Abrufen, " + Math.min(offen.stelle + 1, offen.aufgaben.length) + " von " + offen.aufgaben.length
        : "Abrufen";
    }
    return null;
  };
  /* Fach › Ordner zum Antippen, dahinter, wo man stand (19.12.2026). */
  const unter = (s, feld) => {
    const stufen = stapelHerkunft(s, ordner, faecher);
    const dort = wo(s, feld);
    if (!stufen.length) return dort || "Stapel";
    return <Herkunft stufen={stufen} danach={dort} />;
  };
  const oeffnen = (s, feld) => {
    if (feld?.art === "karteikarten") gehe("/stapel/" + s.id + "/karten");
    else if (feld?.art === "abrufen") gehe(feld.weg);
    else gehe("/stapel/" + s.id);
  };

  /* Die aktuelle Karte des zuletzt gelernten Stapels: nur ihre Frage — die
     Antwort zu zeigen hieße, die Lösung vor dem Abruf zu sehen (Leitsatz). */
  const [erste, ...rest] = zeilen;
  const karteVon = (feld) => {
    if (!feld) return null;
    if (feld.art === "abrufen") return feld.karte ? { karte: feld.karte, richtung: feld.richtung } : null;
    const karte = feld.karten?.[feld.start];
    return karte ? { karte, richtung: null } : null;
  };
  const stelle = (feld) => {
    if (feld?.art === "karteikarten") return "Karte " + (feld.stelle + 1) + " von " + feld.gesamt;
    if (feld?.art === "stapel") return "Karte " + (feld.start + 1) + " von " + feld.karten.length;
    return wo(erste.s, feld) || "";
  };
  const aktuell = karteVon(erste.feld);
  const frage = aktuell ? seitenFuer(aktuell.karte, aktuell.richtung || "td").frage : "";

  return (
    <section className="abschnitt">
      <h2 className="abschnitt-titel unten-8">Weitermachen</h2>
      <div className="flaeche weiter-karte" {...KLICKBAR} onClick={() => oeffnen(erste.s, erste.feld)}>
        <span className="weiter-karte-kopf">
          <strong className="dehnen">{erste.s.title || "Ohne Titel"}</strong>
          <span className="matt">{stelle(erste.feld)}</span>
        </span>
        <Herkunft className="klein" stufen={stapelHerkunft(erste.s, ordner, faecher)}
          farbe={fachVon(erste.s.subjectId)?.farbe} />
        {frage && <span className="frage-text" style={{ display: "block" }}><Formel text={frage} /></span>}
        {!frage && <span className="matt klein" style={{ display: "block" }}>{wo(erste.s, erste.feld)}</span>}
      </div>
      {rest.length > 0 && (
        <Liste className="oben-8">
          {rest.map(({ s, zeit, feld }) => (
            <Zeile key={s.id} onClick={() => oeffnen(s, feld)} geschachtelt
              vorn={s.subjectId && fachVon(s.subjectId) ? (
                <a href={"#/fach/" + s.subjectId} className="punkt-verweis" aria-label={"Zum Fach " + fachVon(s.subjectId).name}
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); gehe("/fach/" + s.subjectId); }}
                  onKeyDown={(e) => e.stopPropagation()}>
                  <FachPunkt farbe={fachVon(s.subjectId).farbe} />
                </a>) : null}
              name={s.title || "Ohne Titel"} unter={unter(s, feld)} wert={datumKurz(zeit)} />
          ))}
        </Liste>
      )}
    </section>
  );
}

/* Begrüßung nach der Tageszeit. */
function gruss(stunde) {
  if (stunde < 5) return "Gute Nacht";
  if (stunde < 11) return "Guten Morgen";
  if (stunde < 18) return "Guten Tag";
  return "Guten Abend";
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
  const stellen = useStellenStand();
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
      .slice(0, 4);
  }, [reviews, stapelVon, stellen]);

  /* Abrufe heute und Tage in Folge (dieselbe Rechnung wie die Flamme). */
  const mindest = Number(einstellungen.mindesttagAbrufe) || MINDESTTAG;
  const folge = useMemo(() => straehne(reviews, { mindest }), [reviews, mindest]);

  /* Höchstens ein Vorschlag: zuerst die Nachprüfung „sicher, aber falsch“,
     sonst der erste Lernvorschlag. Alle stehen unter Fortschritt. */
  const woche = aktiv(einstellungen, "m2");
  const nachpruefen = useMemo(() => sicherAberFalschGestern(reviews, { karten, woche }), [reviews, karten, woche]);
  const ausWoche = nachpruefen.filter((e) => e.vorWoche).length;

  const leer = stapel.filter((s) => !s.deleted).length === 0;
  const datum = jetzt.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="mitte startseite">
      {!leer && <ZielFlaeche aufOeffnen={() => gehe("/punkte")} />}
      <p className="start-datum oben-16">{datum}</p>
      <h1 className="start-gruss">{gruss(jetzt.getHours())}</h1>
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
          {/* Die Karte: immer der Lernsnack (seit dem 19.12.2026 ohne Wahl,
              Wunsch des Nutzers: Karteikarten oben kann raus). */}
          {offen > 0 ? (
            <AbrufEinstieg startseite />
          ) : (
            <div className="start-fertig">
              <Symbol name="haken" groesse={22} />
              <p className="start-fertig-text">Für heute ist nichts mehr fällig.</p>
              <Knopf symbol="sprechblase" onClick={() => gehe("/fragen")}>Fragen üben</Knopf>
            </div>
          )}

          {/* Eine Zeile: Minuten, Abrufe, Tage in Folge — die Flamme gehört hierher. */}
          <p className="start-zahlen zahlen">
            {heuteZeit && <span><strong>{dauerText(heuteZeit.lernen)}</strong> gelernt</span>}
            <span><strong>{folge.heuteAbrufe}</strong> {folge.heuteAbrufe === 1 ? "Abruf" : "Abrufe"}</span>
            <button type="button" className="start-folge" onClick={() => gehe("/statistik")}>
              <FlammeZeichen an={folge.heuteGeschafft} gehalten={folge.heuteGehalten} groesse={15} />
              <strong>{folge.laenge}</strong> {folge.laenge === 1 ? "Tag" : "Tage"} in Folge
            </button>
            {heute.portion && !heute.portionGeschafft && <span className="matt">Portion {heute.heute} von {offen}</span>}
          </p>

          <RundenLeiste imFluss />

          {zuletzt.length > 0 && <Weitermachen zuletzt={zuletzt} />}

          {nachpruefen.length > 0 && (
            <Liste className="abschnitt">
              {(
                <Zeile onClick={() => gehe("/fragen/nachpruefung")} pfeil className="vorschlag"
                  vorn={<Sinnbild name="kreuz" ton="grau" />}
                  name={ausWoche === nachpruefen.length ? "Vor einer Woche sicher, aber falsch"
                    : ausWoche ? "Sicher, aber falsch: gestern und vor einer Woche" : "Gestern sicher, aber falsch"}
                  unter={anzahl(nachpruefen.length, "Karte", "Karten") + " nachprüfen"} />
              )}
            </Liste>
          )}

          {/* Weiter unten, zum Scrollen (Wunsch des Nutzers, 17.12.2026). */}
          <StartNebenbei />
        </>
      )}
    </div>
  );
}
