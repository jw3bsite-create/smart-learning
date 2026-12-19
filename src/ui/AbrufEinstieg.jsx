/*
 * Abrufen oben im Stapel und auf der Startseite — der „Lernsnack“ (Wort des
 * Nutzers): ein vollwertiger kleiner Abruf in der Kachel. Einschätzung,
 * Antwort tippen, aufdecken, bewerten, und zwar **hier**, ohne Sprung.
 * Bewertet wird ganz normal verbucht (FSRS, Strähne, Kalibrierung); eine
 * Karte nur anzusehen, ohne dass es zählt, wäre genau das Erleichtern, das
 * der Leitsatz verbietet. Wie viele Karten, wählt der Nutzer (5/10/20/ohne
 * Ende) — Umfang, keine Auswahl (Regel 7). Ein Tipp auf die Kachel führt ins
 * große Abrufen, mit derselben Karte, ihrem Stand und derselben Menge.
 *
 * Auf der Startseite seit dem 27.11.2026, oben im Stapel seit dem
 * 28.11.2026 (vorher stand dort nur die erste Frage, die weiterleitete) —
 * dort mit den Karten dieses Stapels.
 *
 * Alle drei Zustände stehen in denselben zwei Kästen: Das „Blatt“ ist so
 * hoch wie das Längere von Frage und Lösung, die Handlungszeile immer gleich
 * hoch. So springt beim Umschalten nichts (Wunsch des Nutzers, 27.11.2026).
 *
 * Welche Karten kommen, entscheidet wie immer der Plan (`baueSitzung`), auf
 * der Startseite gewichtet nach der Nähe der Klausuren.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDaten, useMaskenVerzeichnis } from "../core/store.jsx";
import { loesungsBild } from "../core/masken.js";
import { baueSitzung } from "../core/warteschlange.js";
import { snackStand, snackEintrag, BEREICH_START } from "../core/snack.js";
import { gewichtNachKlausur, klausurHoechst } from "../core/klausuren.js";
import { aktiv } from "../core/massnahmen.js";
import { startPhase, nachTippen, nachKonfidenz, eingabeWiederOffen } from "../core/ablauf.js";
import { kernpunkte as kernpunkteVon, ohneKernpunkte, vorbelegung, leichtErlaubt, kernpunktDaten } from "../core/kernpunkte.js";
import { seitenFuer } from "../core/kartenseiten.js";
import { KONFIDENZ, NOTEN, NOTEN_NAMEN } from "../core/fsrs.js";
import { gleichwertig } from "../core/text.js";
import { anzahl, tagesSchluessel } from "../core/util.js";
import { gehe } from "../App.jsx";
import { wachsend, uebergeben } from "./uebergang.js";
import { Symbol, SymbolKnopf, Knopf, Bild, Menue, MenuePunkt, useMerker } from "./basis.jsx";
import Formel from "./Formel.jsx";
import { ANTWORTFELD, NOTEN_SINN, useUntereinander, useTippSchutz, erstesMal } from "./bedienung.js";
import { bestaetigen } from "./Rueckfragen.jsx";

/*
 * Die Frage auf der Startseite wechselt nicht bei jedem Blick dorthin,
 * sondern frühestens nach einer halben Minute (Nutzer, 27.11.2026): Wer
 * zwischen Start und Stapel hin und her geht, soll dieselbe Frage
 * wiederfinden. Die Wahl steht hier neben der Komponente, damit sie den
 * Wechsel der Seite übersteht; ein Neuladen setzt sie zurück.
 */
const WAHL_GILT = 30000;
const wahlen = new Map();                 // je Kachel (Startseite, Stapel)
function wahlFuer(bereich) {
  if (!wahlen.has(bereich)) wahlen.set(bereich, { schluessel: null, zeit: 0, stand: null });
  return wahlen.get(bereich);
}

/*
 * Der Stand einer Karte im Snack — als ein Ganzes, damit nichts davon
 * verloren geht: Er übersteht den Seitenwechsel (über `wahl`) und geht beim
 * Sprung ins große Abrufen mit (`uebergeben`). Vorher begann die Karte dort
 * von vorn, die getippte Antwort war weg (Nutzer, 27.11.2026).
 */
const LEER = { schluessel: null, phase: "konfidenz", konfidenz: null, eingabe: "", beginn: 0, erinnert: null, haken: [] };

/*
 * Zähler und Bewertetes stehen im Gerät, damit sie Seitenwechsel und
 * Neuladen überstehen (core/snack.js).
 */
const SNACK_SPEICHER = "kk:snack";
const heuteJetzt = () => ({ jetzt: Date.now(), lerntag: tagesSchluessel() });
function gemerktesLesen() {
  try { return JSON.parse(localStorage.getItem(SNACK_SPEICHER)); } catch (e) { return null; }
}
function snackLaden(bereich) {
  const s = snackStand(gemerktesLesen(), bereich, heuteJetzt());
  return { geschafft: s.geschafft, erledigt: new Set(s.erledigt) };
}
function snackSpeichern(bereich, geschafft, erledigt) {
  try {
    localStorage.setItem(SNACK_SPEICHER, JSON.stringify(
      snackEintrag(gemerktesLesen(), bereich, { geschafft, erledigt: [...erledigt] }, heuteJetzt())));
  } catch (e) { /* voll oder gesperrt */ }
}

/* Länger als eine Minute vor einer Karte zu sitzen heißt: Es lief etwas
   anderes nebenher. Solche Zeiten verderben die Mediane (Fallstrick 70). */
const ZEIT_GRENZE = 60000;

const STUFEN = [
  [KONFIDENZ.SICHER, "Sicher", "haken", "var(--gruen)"],
  [KONFIDENZ.UNSICHER, "Unsicher", "auge", "var(--gelb)"],
  [KONFIDENZ.KEINE_AHNUNG, "Keine Ahnung", "kreuz", "var(--rot)"],
];

const NOTEN_FARBEN = {
  [NOTEN.NOCHMAL]: "var(--rot)",
  [NOTEN.SCHWER]: "var(--gelb)",
  [NOTEN.GUT]: "var(--ton-blau)",
  [NOTEN.LEICHT]: "var(--gruen)",
};

/* Wie viele Karten ein Snack hat. 0 heißt: ohne Ende. Der dritte Wert ist
   die gleich große Runde im großen Abrufen (`GROESSEN` in Abrufen.jsx). */
const SNACK_GROESSEN = [[5, "Klein · 5", "klein"], [10, "Mittel · 10", "mittel"],
  [20, "Groß · 20", "gross"], [0, "Ohne Ende", "frei"]];

export default function AbrufEinstieg({ setId = null, derStapel = null, auswahlFach = null, startseite = false }) {
  if (startseite) return <Lernsnack />;
  /* `key`: Ein anderer Stapel ist eine andere Kachel mit eigenem Zähler. */
  return <Lernsnack key={setId} setId={setId} derStapel={derStapel} auswahlFach={auswahlFach} />;
}

/* ----------------------------- Der Lernsnack ---------------------------- */

function Lernsnack({ setId = null, derStapel = null, auswahlFach = null }) {
  const {
    karten, zustaende, faecher, fachVon, stapelVon, stapel, ordner, abrufVerbuchen, einstellungen, offen,
  } = useDaten();
  const bereich = setId ? "stapel:" + setId : BEREICH_START;
  const wahl = wahlFuer(bereich);
  /* Im Stapel: nur seine Karten, nach dem Tageslimit seines Fachs. */
  const fach = derStapel ? fachVon(derStapel.subjectId) : null;
  const weg = setId ? "/abrufen/" + derStapel.subjectId + "/stapel/" + setId : "/abrufen/alle";
  const hoechst = klausurHoechst(einstellungen);
  const gewicht = useMemo(() => gewichtNachKlausur(faecher, stapel, ordner, Date.now(), hoechst),
    [faecher, stapel, ordner, hoechst]);
  const gemerkt = useRef(null);
  /* Wie im großen Abrufen (Einstellungen → Lernen, Vorgabe automatisch). */
  const untereinander = useUntereinander();

  /* Die Menge merkt sich die Startseite für sich, alle Stapel gemeinsam. */
  const [groesse, setGroesse] = useMerker(setId ? "snackGroesseStapel" : "snackGroesse", 5);
  /* „Im Kopf“ zuerst (17.12.2026, Auftrag des Nutzers): Die Einschätzung
     steht gleich da, ein Tipp darauf deckt auf — wie „Ein Tipp“ im großen
     Abrufen, verbucht als Antwort ohne Eingabe (Regel 45). „Lieber tippen“
     öffnet das Feld. Seit dem 19.12.2026 nur für die eine Karte (Nutzer:
     am PC stand sonst dauerhaft das Feld statt der Einschätzung); die
     nächste Karte beginnt wieder mit der Einschätzung. */
  const [tippenBei, setTippenBei] = useState(null);
  const [gesamtZeigen, setGesamtZeigen] = useState(false);
  const [anfang] = useState(() => snackLaden(bereich));
  const [erledigt, setErledigt] = useState(anfang.erledigt);
  const [geschafft, setGeschafft] = useState(anfang.geschafft);
  const [stand, setStand] = useState(() => (Date.now() - wahl.zeit < WAHL_GILT && wahl.stand) || LEER);
  const beginn = useRef(Date.now());
  const bewertet = useRef(false);
  const unterwegs = useRef(false);
  const feld = useRef(null);

  const sitzung = useMemo(() => {
    if (!setId) {
      return baueSitzung({
        karten, zustaende, stapelVon, faecherVon: () => faecher, umfang: 100000, gewicht,
      });
    }
    return fach ? baueSitzung({
      karten, zustaende, fach, stapelVon: (id) => (id === setId ? derStapel : null),
      faecherVon: () => faecher, umfang: 100000,
    }) : null;
  }, [karten, zustaende, stapelVon, faecher, gewicht, setId, derStapel, fach]);

  const aufgaben = (sitzung?.aufgaben || []).filter((a) => !erledigt.has(a.schluessel));
  const bei = (k) => (k ? aufgaben.find((a) => a.schluessel === k) : null);
  /* Erst die Frage, die hier schon steht; sonst die zuletzt gewählte,
     solange sie noch gilt; sonst die nächste aus dem Plan. */
  const voll = groesse > 0 && geschafft >= groesse;
  const aufgabe = voll ? null
    : bei(gemerkt.current)
      || (Date.now() - wahl.zeit < WAHL_GILT ? bei(wahl.schluessel) : null)
      || aufgaben[0] || null;
  if (aufgabe && aufgabe.schluessel !== wahl.schluessel) {
    wahl.schluessel = aufgabe.schluessel;
    wahl.zeit = Date.now();
  }

  /* Der Stand gilt nur für die Karte, zu der er gehört. Für jede andere
     beginnt es bei der Einschätzung — abgeleitet, nicht nachgestellt. */
  const meins = Boolean(aufgabe && stand.schluessel === aufgabe.schluessel);
  /* Einschätzung nach dem Antworten (M2, core/ablauf.js). */
  const danach = aktiv(einstellungen, "m2");
  const phase = meins ? stand.phase : startPhase({ danach });
  const konfidenz = meins ? stand.konfidenz : null;
  const eingabe = meins ? stand.eingabe : "";
  const haken = (meins && stand.haken) || [];
  /* Im Kopf: noch nichts getippt, Einschätzung gleich zur Hand (nur mit M2). */
  const lieberTippen = Boolean(tippenBei) && tippenBei === aufgabe?.schluessel;
  const setLieberTippen = (ja) => setTippenBei(ja ? aufgabe?.schluessel || null : null);
  const imKopf = danach && phase === "tippen" && !lieberTippen && !eingabe && aufgabe?.karte.art !== "mehrschritt";
  /* Nach jedem Zustandswechsel kurz keine Tipps auf die neuen Knöpfe. */
  const schutz = useTippSchutz(phase + ":" + (imKopf ? "kopf" : "") + (aufgabe?.schluessel || ""));

  /* Neue Karte: die Uhr läuft ab jetzt — oder weiter, wenn ihr Stand schon da ist. */
  if (aufgabe && aufgabe.schluessel !== gemerkt.current) {
    gemerkt.current = aufgabe.schluessel;
    beginn.current = meins && stand.beginn ? stand.beginn : Date.now();
    bewertet.current = false;
  }
  if (!aufgabe) gemerkt.current = null;

  const setze = (teil) => setStand((s) => ({
    // Ein neuer Stand beginnt mit der Phase, die gerade zu sehen ist (M2).
    ...(s.schluessel === aufgabe.schluessel ? s : { ...LEER, phase, beginn: beginn.current }),
    schluessel: aufgabe.schluessel, ...teil,
  }));

  /* Der Stand wird gemerkt, damit er einen Seitenwechsel übersteht; jede
     Handlung verlängert die halbe Minute. */
  useEffect(() => {
    if (!stand.schluessel) return;
    wahl.stand = stand;
    wahl.zeit = Date.now();
  }, [stand]);

  /* Nur nach echten Änderungen schreiben, nicht schon beim Öffnen. */
  const ersterLauf = useRef(true);
  useEffect(() => {
    if (ersterLauf.current) { ersterLauf.current = false; return; }
    snackSpeichern(bereich, geschafft, erledigt);
  }, [geschafft, erledigt]);

  /* Beim Tippen steht der Zeiger im Feld — tippen, ohne zu zielen. */
  useEffect(() => { if (phase === "tippen") feld.current?.focus(); }, [phase, aufgabe?.schluessel]);

  const seiten = aufgabe ? seitenFuer(aufgabe.karte, aufgabe.richtung) : null;
  const masken = useMaskenVerzeichnis();
  /* Kernpunkte (M1): im Blatt als Abhakliste; die verdeckte Seite hält die Höhe. */
  const kp = aufgabe && aktiv(einstellungen, "m1") && aufgabe.karte.art !== "mehrschritt"
    ? kernpunkteVon(seiten.antwort) : [];
  const vorbelegt = vorbelegung(kp.length, haken.length);
  const leichtDa = leichtErlaubt(kp.length, !eingabe.trim());
  const stimmtGenau = Boolean(aufgabe && eingabe.trim() && seiten.antwort
    && gleichwertig(eingabe, seiten.antwort));

  /* Ins große Abrufen — mit dieser Karte und ihrem ganzen Stand. Ein Tipp
     irgendwo auf die Kachel tut das; Knöpfe und das Feld tun, was auf ihnen
     steht. */
  const insAbrufen = () => {
    if (unterwegs.current) return;
    unterwegs.current = true;
    if (aufgabe) {
      uebergeben({
        schluessel: aufgabe.schluessel, konfidenz, eingabe,
        aufgedeckt: phase === "aufgedeckt", beginn: beginn.current,
        erinnert: meins ? stand.erinnert : null,
        groesse: SNACK_GROESSEN.find(([wert]) => wert === groesse)?.[2],
        /* Vorsprung (Flow-Recherche): Was hier schon beantwortet ist, zählt
           in der großen Runde als geschafft. */
        vorsprung: geschafft,
      });
    }
    const k = konfidenz;
    wachsend(() => gehe(weg
      + (aufgabe ? "/start/" + encodeURIComponent(aufgabe.schluessel) + (k ? "/" + k : "") : "")));
  };
  const tippen = (e) => { if (!e.target.closest("button, input, a, textarea, select")) insAbrufen(); };

  /* Im Stapel steht darüber die Wahl des Fachs. */
  const stapelZeile = setId && auswahlFach && (
    <div className="reihe unten-8" style={{ gap: "var(--a-2)" }}>
      <span className="dehnen" />
      {auswahlFach}
    </div>
  );
  /* Der Kopf der Karte: „Heute 5 Karten“; die ganze Menge erst auf Tipp. */
  const alleOffen = setId ? aufgaben.length : offen?.gesamt ?? aufgaben.length;
  const snackTitel = (setId ? "Abrufen · " : "Heute ")
    + (groesse > 0 ? anzahl(groesse, "Karte", "Karten") : "ohne Ende");

  const aufdecken = () => {
    if (phase !== "tippen") return;
    setze({ phase: nachTippen({ danach }), erinnert: Date.now() - beginn.current });
  };

  const bewerten = async (note) => {
    if (phase !== "aufgedeckt" || !aufgabe || bewertet.current) return;
    bewertet.current = true;
    const schluessel = aufgabe.schluessel;
    const erinnert = stand.erinnert;
    await abrufVerbuchen({
      karte: aufgabe.karte, stapel: aufgabe.stapel, richtung: aufgabe.richtung,
      bewertung: note, konfidenz, antwortzeit: Date.now() - beginn.current,
      erinnerungszeit: erinnert !== null && erinnert < ZEIT_GRENZE ? erinnert : null,
      eingabeLeer: !eingabe.trim(), fach: fachVon(aufgabe.fachId),
      flag: "normal", modus: "abrufen",
      kernpunkte: kernpunktDaten(kp.length, haken.length, note),
    });
    /* Auch Falsches kommt nicht gleich wieder — sonst stünde dieselbe Karte
       sofort erneut da. Im großen Abrufen regelt das die Wiedervorlage. */
    setErledigt((alt) => new Set(alt).add(schluessel));
    setGeschafft((n) => n + 1);
    setStand(LEER);
    wahl.stand = null;
    gemerkt.current = null;
  };

  /* Wie im großen Abrufen: „Schwer“ nach „Keine Ahnung“ ohne Eingabe ist
     fast immer als „falsch“ gemeint — einmal je Gerät ein Hinweis. */
  const bewertenMitHinweis = async (note) => {
    if (note === NOTEN.SCHWER && konfidenz === KONFIDENZ.KEINE_AHNUNG && !eingabe.trim()
      && erstesMal("schwer-ohne-ahnung")) {
      const nochmal = await bestaetigen({
        titel: "„Schwer“ heißt: gewusst, mit Mühe",
        text: "Du hattest keine Ahnung und nichts getippt. Wusstest du es nicht, ist „Nochmal“ richtig — "
          + "„Schwer“ zählt als Erfolg, und die Karte käme erst viel später wieder.",
        ja: "Nochmal nehmen", nein: "Doch „Schwer“",
      });
      return bewerten(nochmal ? NOTEN.NOCHMAL : NOTEN.SCHWER);
    }
    return bewerten(note);
  };

  /* Der Snack ist voll, oder es steht nichts mehr an. */
  if (!aufgabe) {
    if (!setId && !geschafft && !aufgaben.length) return null;   // dann der übliche Knopf der Startseite
    return (
      <div className="kachel abruf-einstieg auf-start">
        {stapelZeile}
        <div className="reihe" style={{ gap: "var(--a-3)", flexWrap: "wrap" }}>
          <span className="dehnen">
            {geschafft > 0 ? <strong>{anzahl(geschafft, "Karte", "Karten") + " geschafft"}</strong>
              : <span className="matt">{setId ? "Nichts fällig in diesem Stapel." : "Alles durch"}</span>}
            {aufgaben.length > 0 && <span className="klein matt"> · {aufgaben.length} warten noch</span>}
          </span>
          {aufgaben.length > 0 && (
            <Knopf art="klein" onClick={() => setGeschafft(0)}>Weiter</Knopf>
          )}
          <Knopf art="klein voll" symbol="blitz" onClick={() => gehe(weg)}>
            {setId && !geschafft && !aufgaben.length ? "Trotzdem abrufen" : "Groß abrufen"}
          </Knopf>
        </div>
      </div>
    );
  }

  /* Die eigene Antwort steht in der Hinweiszeile — im Blatt ließe sie es beim
     Tippen wachsen, und genau das soll nicht sein. */
  const kopf = imKopf ? "Im Kopf beantwortet? Wie sicher bist du?" : phase === "konfidenz"
    ? (danach ? (eingabe.trim() ? "Du: " + eingabe + " · wie sicher?" : "Im Kopf · wie sicher?") : "Wie sicher bist du dir?")
    : phase === "tippen" ? "Antwort tippen, dann Fertig"
      : eingabe.trim() ? "Du: " + eingabe + (stimmtGenau ? " · stimmt genau" : "")
        : "Du entscheidest, ob es zählt";

  /* Übereinander: ein großes Feld; nebeneinander: eine Zeile. Enter deckt auf. */
  const feldEigenschaften = {
    ref: feld, className: "feld", value: eingabe, placeholder: "Antwort tippen …", ...ANTWORTFELD,
    onChange: (e) => setze({ eingabe: e.target.value }),
    onKeyDown: (e) => { if (e.key === "Enter") { e.preventDefault(); aufdecken(); } },
  };

  return (
    <div className={"kachel abruf-einstieg auf-start tippbar" + (untereinander ? " snack-hoch" : "")}
      onClick={tippen}>
      {stapelZeile}
      <div className="reihe snack-kopf" style={{ gap: "var(--a-2)" }}>
        <button type="button" className="snack-titel dehnen eine-zeile" aria-expanded={gesamtZeigen}
          onClick={() => setGesamtZeigen((x) => !x)}>
          <strong>{snackTitel}</strong>
          {gesamtZeigen && <span className="matt"> · {alleOffen} offen insgesamt</span>}
        </button>
        <span className="klein blass mono">
          {groesse > 0 ? geschafft + " / " + groesse : geschafft || ""}
        </span>
        <Menue knopf={<Knopf art="klein leer" symbol="stapel" title="Wie viele Karten?">
          {groesse > 0 ? groesse : "∞"}</Knopf>}>
          {SNACK_GROESSEN.map(([wert, name]) => (
            <MenuePunkt key={wert} symbol={wert === groesse ? "haken" : null}
              onClick={() => { setGroesse(wert); setGeschafft(0); }}>{name}</MenuePunkt>
          ))}
        </Menue>
      </div>

      {/* Das Blatt: Frage und Lösung liegen übereinander, darum bleibt es
          gleich hoch, egal welche Seite gerade zu sehen ist. */}
      <div className="snack-blatt">
        <div className={"snack-seite" + (phase === "aufgedeckt" ? " verdeckt" : "")}>
          {seiten.frageBild && <Bild kennung={seiten.frageBild} />}
          {seiten.frage && <div className={"frage-text" + (seiten.frage.length > 90 ? " lang" : "")}>
            <Formel text={seiten.frage} /></div>}
        </div>
        <div className={"snack-seite" + (phase === "aufgedeckt" ? "" : " verdeckt")}>
          {/* Eigenes Lösungsbild oder das Fragebild offen, wenn es Masken trägt. */}
          {loesungsBild(seiten, masken) && <Bild kennung={loesungsBild(seiten, masken)} aufgedeckt />}
          {kp.length > 0 ? (
            <div className="kernpunkte snack-kernpunkte">
              {ohneKernpunkte(seiten.antwort) && <div className="klein matt unten-4"><Formel text={ohneKernpunkte(seiten.antwort)} /></div>}
              {kp.map((t, i) => (
                <label key={i} className={"kernpunkt" + (haken.includes(i) ? " an" : "")}>
                  <input type="checkbox" checked={haken.includes(i)} disabled={phase !== "aufgedeckt"}
                    onChange={() => setze({ haken: haken.includes(i) ? haken.filter((x) => x !== i) : [...haken, i] })} />
                  <span><Formel text={t} /></span>
                </label>
              ))}
            </div>
          ) : seiten.antwort && <div className={"frage-text" + (seiten.antwort.length > 90 ? " lang" : "")}>
            <Formel text={seiten.antwort} /></div>}
        </div>
      </div>

      {/* Die Hinweiszeile: eine Zeile, immer gleich hoch. */}
      <div className="reihe snack-hinweis" style={{ gap: "var(--a-2)" }}>
        <span className={"dehnen klein eine-zeile " + (stimmtGenau && phase === "aufgedeckt" ? "gruen-text" : "matt")}>
          {kopf}
        </span>
        {imKopf && (
          <Knopf art="klein leer" symbol="stift" onClick={() => setLieberTippen(true)}>Lieber tippen</Knopf>
        )}
        {danach && phase === "tippen" && !imKopf && !eingabe && (
          <Knopf art="klein leer" onClick={() => setLieberTippen(false)}>Im Kopf</Knopf>
        )}
        {/* Zurück zur Eingabe (8.12.2026): Die Lösung ist noch verdeckt. */}
        {eingabeWiederOffen(phase, { danach, mehrschritt: aufgabe?.karte.art === "mehrschritt" }) && (
          <SymbolKnopf symbol="stift" art="leer klein" titel="Weiterschreiben"
            onClick={() => setze({ phase: "tippen", erinnert: null })} />
        )}
      </div>

      {/* Die Handlungszeile: immer gleich hoch, nur der Inhalt wechselt. */}
      <div className="snack-zeile">
        {imKopf && (
          <div className="snack-wahl schutz-ein" style={{ "--schutz-ms": schutz.ms + "ms" }}>
            {STUFEN.map(([wert, name, symbol, farbe]) => (
              <button key={wert} type="button" className="antwort einschaetzung" style={{ "--farbe": farbe }}
                onClick={(e) => schutz.gilt(e) && setze({
                  konfidenz: wert, phase: nachKonfidenz({ danach }), erinnert: Date.now() - beginn.current,
                })}>
                <Symbol name={symbol} groesse={17} />
                <span>{name}</span>
              </button>
            ))}
          </div>
        )}
        {phase === "konfidenz" && (
          <div className="snack-wahl schutz-ein" style={{ "--schutz-ms": schutz.ms + "ms" }}>
            {STUFEN.map(([wert, name, symbol, farbe]) => (
              <button key={wert} type="button" className="antwort einschaetzung" style={{ "--farbe": farbe }}
                onClick={(e) => schutz.gilt(e) && setze({ konfidenz: wert, phase: nachKonfidenz({ danach }) })}>
                <Symbol name={symbol} groesse={17} />
                <span>{name}</span>
              </button>
            ))}
          </div>
        )}
        {phase === "tippen" && !imKopf && (
          <div className="abruf-einstieg-antwort">
            {untereinander ? <textarea {...feldEigenschaften} rows={2} /> : <input {...feldEigenschaften} />}
            <Knopf art="voll" className="schutz-ein" style={{ "--schutz-ms": schutz.ms + "ms" }}
              onClick={(e) => schutz.gilt(e) && aufdecken()}>{danach ? "Fertig" : "Aufdecken"}</Knopf>
          </div>
        )}
        {phase === "aufgedeckt" && (
          <div className="snack-noten schutz-ein" style={{ "--schutz-ms": schutz.ms + "ms" }}>
            {[NOTEN.NOCHMAL, NOTEN.SCHWER, NOTEN.GUT, NOTEN.LEICHT].filter((n) => n !== NOTEN.LEICHT || leichtDa).map((note) => (
              <button key={note} type="button" className={"antwort" + (vorbelegt === note ? " vorbelegt" : "")}
                style={{ borderColor: (vorbelegt ? vorbelegt === note : stimmtGenau && note === NOTEN.GUT) ? NOTEN_FARBEN[note] : undefined }}
                onClick={(e) => schutz.gilt(e) && bewertenMitHinweis(note)}>
                <span style={{ color: NOTEN_FARBEN[note], fontWeight: 600 }} title={NOTEN_SINN[note]}>{NOTEN_NAMEN[note]}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
