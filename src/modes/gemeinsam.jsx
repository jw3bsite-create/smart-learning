/*
 * Gemeinsames für alle Lernmodi: Rahmen mit Kopfzeile, Anzeige einer
 * Kartenseite, Ergebnisbild am Ende und ein paar Beschaffungshelfer.
 */

import React, { useContext, useEffect, useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { sprich, schweig } from "../core/speech.js";
import { istUebbar } from "../core/kartenseiten.js";
import { istRelevant } from "../core/model.js";
import { gehe } from "../ui/wege.js";
import { modusNachName } from "./modi.js";
import { NurAnsehen } from "../ui/korbprobe.js";
import { UebungsBereich } from "../ui/ueben/bereich.js";
import { stapelGeoeffnet } from "../ui/zuletzt.js";
import { Symbol, SymbolKnopf, Knopf, Bild, useTastatur, Dialog, Menue, MenuePunkt } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import { brueckenSchluessel, brueckenKarten, brueckenWeg } from "../core/bruecke.js";
import { aktiv } from "../core/massnahmen.js";
import { aufgabeAusSchluessel } from "../core/warteschlange.js";

/** Ein Notstapel, damit ein fehlender Stapel keinen Absturz auslöst. */
const LEERER_STAPEL = {
  id: null, title: "", description: "", termLabel: "Vorderseite",
  defLabel: "Rückseite", termLang: "de", defLang: "de", richtungen: ["td"],
};

/**
 * Stapel, Karten und die üblichen Handgriffe für einen Modus.
 *
 * Gibt es den Stapel nicht — ein alter Verweis, ein gelöschter Stapel —, kommt
 * ein leerer zurück statt `undefined`. Sonst stürzt der Modus beim ersten
 * Zugriff auf einen Namen ab und hinterlässt eine weiße Seite; die Modi
 * fangen den leeren Fall über ihre Abbruchbedingung ohnehin ab.
 */
export { UebungsBereich };

/*
 * Lange Antworten bewertet der Mensch (core/text.js, `urteilen`): Lösung und
 * eigene Antwort nebeneinander, dazu „Gewusst“ und „Nicht gewusst“.
 */
/* Enter = „Gewusst“ (Wunsch des Nutzers, 1.12.2026). Erst nach einer kurzen
   Pause: Wer mit Enter abschickt und gleich noch einmal drückt, hat die
   Lösung nicht gelesen — das zweite Enter soll nicht als gewusst zählen. */
export const SELBST_ENTER_PAUSE = 500;

export function SelbstUrteil({ eingabe, loesung, aufGewusst, aufNicht, mitEnter = true }) {
  const seit = React.useRef(Date.now());
  const fertig = React.useRef(false);
  const gewusst = () => { if (!fertig.current) { fertig.current = true; aufGewusst(); } };
  const nicht = () => { if (!fertig.current) { fertig.current = true; aufNicht(); } };
  useTastatur({
    Enter: { auchBeimTippen: true, fn: () => { if (Date.now() - seit.current >= SELBST_ENTER_PAUSE) gewusst(); } },
  }, mitEnter);
  return (
    <div className="rueckmeldung selbst-urteil oben-16">
      <div className="klein matt">Vergleiche selbst: Stimmt das Wesentliche?</div>
      <div className="antwort-gitter oben-8" style={{ gap: "var(--a-4)" }}>
        <div>
          <div className="klein matt">Deine Antwort</div>
          <div style={{ whiteSpace: "pre-wrap" }}>{eingabe}</div>
        </div>
        <div>
          <div className="klein matt">Lösung</div>
          <div style={{ whiteSpace: "pre-wrap" }}><Formel text={loesung} /></div>
        </div>
      </div>
      <div className="reihe oben-12" style={{ justifyContent: "flex-end", gap: "var(--a-2)" }}>
        <Knopf onClick={nicht}><Symbol name="kreuz" groesse={15} /> Nicht gewusst</Knopf>
        <Knopf art="voll" onClick={gewusst}><Symbol name="haken" groesse={15} /> Gewusst
          {mitEnter && <span className="tastenhilfe nur-breit">↵</span>}</Knopf>
      </div>
    </div>
  );
}

/** Was bei Pflichtbegriffen genannt war und was fehlte. */
export function PflichtZeile({ pflicht }) {
  if (!pflicht) return null;
  return (
    <div className="klein oben-8">
      {pflicht.genannt.length > 0 && <span style={{ color: "var(--gruen)" }}>Genannt: {pflicht.genannt.join(", ")}</span>}
      {pflicht.genannt.length > 0 && pflicht.fehlt.length > 0 && " · "}
      {pflicht.fehlt.length > 0 && <span style={{ color: "var(--rot)" }}>Fehlt: {pflicht.fehlt.join(", ")}</span>}
    </div>
  );
}

/** Pflichtbegriffe gelten, wenn die Rückseite gefragt ist. */
export const pflichtFuer = (karte, richtung) => (richtung === "dt" ? null : karte?.pflicht || null);

export function useModus(setId) {
  const daten = useDaten();
  const bereich = useContext(UebungsBereich);
  const gefunden = daten.stapel.find((s) => s.id === setId);
  const alle = daten.kartenVon(setId);
  const karten = useMemo(() => (bereich ? alle.filter((k) => k.abschnitt === bereich.id) : alle),
    [alle, bereich]);
  useEffect(() => () => schweig(), []);
  /* Ein Übungsmodus ist ein bewusst geöffneter Stapel (ui/zuletzt.js) —
     nicht im Probelauf aus dem Papierkorb. */
  useEffect(() => { if (gefunden && !daten.probe) stapelGeoeffnet(setId); }, [setId]);
  return { ...daten, derStapel: gefunden || LEERER_STAPEL,
    stapelFehlt: !gefunden, karten };
}

/*
 * Was im leeren Zustand eines Modus steht.
 *
 * War „Nur Markierte“ gewählt und ist zu wenig markiert, verschwand mit den
 * Karten auch der Schalter, mit dem man es wieder ausmacht — man saß fest.
 * Dann steht hier der Weg zurück, sonst wie bisher „Karten anlegen“.
 */
export function LeerKnoepfe({ setId, nurMarkierte, aufAlle }) {
  if (nurMarkierte) {
    return (
      <>
        <p className="klein matt unten-12">
          Gewählt ist „Nur Markierte“, und dafür ist zu wenig markiert.
        </p>
        <Knopf art="voll" symbol="stapel" onClick={aufAlle}>Alle Karten zeigen</Knopf>
      </>
    );
  }
  return <Knopf onClick={() => gehe("/stapel/" + setId + "/bearbeiten")}>Karten anlegen</Knopf>;
}

/**
 * Karten, die sich üben lassen — leere Zeilen sollen keine Aufgabe werden.
 *
 * Geprüft wird auf der übersetzten Karte, nicht auf den Rohfeldern: Ein
 * Rechenweg hat keine Rückseite im alten Sinne, sehr wohl aber eine Antwort.
 * Vorher fielen solche Karten stillschweigend aus allen Übungsmodi heraus.
 */
export function useBrauchbar(karten, nurMarkierte = false) {
  return useMemo(() => karten.filter((k) =>
    (!nurMarkierte || k.starred) && istRelevant(k) && istUebbar(k)),
  [karten, nurMarkierte]);
}

export function ModusRahmen({ titel, symbol, aufSchliessen, anteil = null, rechts, unterKopf = null, children }) {
  /* Was der Modus tut, steht nicht mehr auf seiner Kachel, sondern hier
     hinter dem „?“ — wer ihn kennt, braucht den Satz nicht. */
  const erklaerung = modusNachName(titel)?.text || null;
  const [erklaert, setErklaert] = useState(false);
  const bereich = useContext(UebungsBereich);
  const nurAnsehen = useContext(NurAnsehen);
  /* Vollbild (17.12.2026, „Tiefe“): keine Logo-Leiste, keine Navigation.
     Oben nur Schließen, der Name klein über einem feinen Balken, rechts der
     Zähler und das Menü. Hinweise zur Karte stehen in einer Zeile darunter. */
  return (
    <div>
      <div className="modus-oben">
      <div className="modus-kopf">
        <SymbolKnopf symbol="kreuz" titel="Beenden" art="leer" onClick={aufSchliessen} />
        <div className="modus-mitte">
          <span className="modus-titel">
            <Symbol name={symbol} groesse={14} />
            <span className="modus-name">{titel}</span>
            {bereich && <span className="blass modus-name">{bereich.titel || "Abschnitt"}</span>}
          </span>
          {anteil !== null && (
            <span className="modus-fein" role="progressbar" aria-label="Was schon sitzt"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(anteil * 100)}>
              <span style={{ width: Math.round(anteil * 100) + "%" }} />
            </span>
          )}
        </div>
        {erklaerung && (
          <SymbolKnopf symbol="frage" titel={erklaert ? "Erklärung ausblenden" : "Was macht dieser Modus?"}
            art={"leer klein" + (erklaert ? " aktiv" : "")} aria-pressed={erklaert}
            onClick={() => setErklaert((x) => !x)} />
        )}
        {rechts}
      </div>
      {nurAnsehen && (
        <p className="korb-hinweis">Aus dem Papierkorb, nichts wird gespeichert</p>
      )}
      {unterKopf && <div className="modus-unterkopf">{unterKopf}</div>}
      </div>
      {erklaert && <div className="modus-erklaerung">{erklaerung}</div>}
      <div className="modus-flaeche">{children}</div>
    </div>
  );
}

/*
 * Das „···“ oben rechts in Abrufen und Karteikarten (8.12.2026, Wunsch des
 * Nutzers): eigene Einträge des Modus, dann Tastenkürzel und der Weg in die
 * Einstellungen. Die Taste „?“ öffnet die Kürzel direkt.
 *
 * `kuerzel`: [[["1", "2"], "Was sie tun"], …] — je Zeile die Tasten und ein Satz.
 * Die Runde bleibt beim Wechsel in die Einstellungen erhalten (Regel 93,
 * Karteikarten je Stapel), zurück führt der Verlauf.
 */
export function ModusMenue({ kuerzel = [], children }) {
  const [offen, setOffen] = useState(false);
  useTastatur({ "?": () => setOffen(true) }, kuerzel.length > 0);
  return (
    <>
      <span className="modus-mehr">
        <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" />}>
          {children}
          {kuerzel.length > 0 && (
            <MenuePunkt symbol="auge" onClick={() => setOffen(true)}>Tastenkürzel</MenuePunkt>
          )}
          <MenuePunkt symbol="zahnrad" onClick={() => gehe("/einstellungen")}>Einstellungen</MenuePunkt>
        </Menue>
      </span>
      {offen && (
        <Dialog titel="Tastenkürzel" aufSchliessen={() => setOffen(false)}>
          <div className="kuerzel-liste">
            {kuerzel.map(([tasten, text]) => (
              <div key={text} className="kuerzel-zeile">
                <span className="kuerzel-tasten">
                  {tasten.map((t) => <span key={t} className="tastenhilfe">{t}</span>)}
                </span>
                <span className="matt">{text}</span>
              </div>
            ))}
          </div>
          <p className="klein blass oben-12">Solange du in ein Feld tippst, gelten nur Enter und die Leertaste.</p>
        </Dialog>
      )}
    </>
  );
}

/*
 * Der Hinweis einer Karte, erst auf Wunsch.
 *
 * Steht er gleich neben der Frage, liest man ihn mit, ehe man es selbst
 * versucht hat — und das Abrufen wird zum Wiedererkennen. Ein Druck auf den
 * Knopf zeigt ihn; bei der nächsten Karte ist er wieder zu.
 */
export function Hinweis({ text }) {
  const [offen, setOffen] = useState(false);
  useEffect(() => { setOffen(false); }, [text]);
  if (!text) return null;
  if (offen) {
    return (
      <div className="klein blass hinweis-text" onClick={(e) => e.stopPropagation()}>
        Hinweis: <Formel text={text} />
      </div>
    );
  }
  return (
    <button type="button" className="knopf klein leer hinweis-knopf"
      onClick={(e) => { e.stopPropagation(); setOffen(true); }}>
      <Symbol name="auge" groesse={15} /> Hinweis zeigen
    </button>
  );
}

/** Eine Kartenseite: Text, Bild und ein Knopf zum Vorlesen. */
export function Seite({ text, bild, sprache, vorlesen = true, klasse = "frage-text", aufgedeckt = false }) {
  const lang = (text || "").length > 90;
  return (
    <>
      {bild && <Bild kennung={bild} vergroessern aufgedeckt={aufgedeckt} />}
      {text && (
        <div className={klasse + (lang ? " lang" : "")}>
          <Formel text={text} />
          {vorlesen && (
            <SymbolKnopf symbol="laut" titel="Vorlesen" art="leer klein"
              onClick={(e) => { e.stopPropagation(); sprich(text, sprache); }} />
          )}
        </div>
      )}
    </>
  );
}

/** Abschlussbild mit Zahlen und den nächsten Schritten. */
/*
 * Die Brücke ins Abrufen (M4, core/bruecke.js): genau ein Angebot nach einer
 * guten Runde. Angezeigt und angenommen wird festgehalten
 * (`einstellungen.brueckenLog`, für die Auswertung).
 */
export function Bruecke({ richtigIds, richtig, gesamt, modus }) {
  const { zustaende, karten, stapelVon, einstellungen, setzeEinstellung } = useDaten();
  const [schluessel] = useState(() => {
    if (!aktiv(einstellungen, "m4")) return [];
    // Nur, was das Abrufen auch nehmen würde: Stapel mit Fach, nicht abgehakt, nicht ruhend.
    const mitFach = (id) => { const s = stapelVon(id); return s && s.subjectId ? s : null; };
    return brueckenSchluessel({ richtigIds, richtig, gesamt, zustaende,
      passt: (s) => Boolean(aufgabeAusSchluessel(s, { karten, zustaende, stapelVon: mitFach })) });
  });
  const n = brueckenKarten(schluessel);
  const zeit = useMemo(() => Date.now(), []);
  const vermerken = (angenommen) => {
    const log = (einstellungen.brueckenLog || []).filter((e) => e.zeit !== zeit).slice(-499);
    setzeEinstellung("brueckenLog", [...log, { zeit, modus, karten: n, angenommen }]);
  };
  useEffect(() => { if (n) vermerken(false); }, []);
  if (!n) return null;
  return (
    <div className="kachel bruecke oben-16" style={{ textAlign: "left" }}>
      <div className="reihe" style={{ gap: "var(--a-3)", flexWrap: "wrap" }}>
        <Symbol name="blitz" groesse={18} style={{ color: "var(--akzent-text)" }} />
        <span className="dehnen">
          <strong>{n} davon jetzt echt abrufen</strong>
          <span className="klein matt" style={{ display: "block" }}>
            Sie sind heute oder in den nächsten Tagen ohnehin dran. Abrufen festigt mehr als Wiedererkennen.
          </span>
        </span>
        <Knopf art="voll" symbol="blitz" onClick={() => { vermerken(true); gehe(brueckenWeg(schluessel)); }}>
          Abrufen</Knopf>
      </div>
    </div>
  );
}

export function Ergebnis({ titel, richtig, gesamt, kinder, children, setId, aufNochmal, aufWeiter }) {
  const anteil = gesamt ? Math.round(100 * richtig / gesamt) : 0;
  const lob = anteil === 100 ? "Fehlerlos."
    : anteil >= 85 ? "Das sitzt."
      : anteil >= 60 ? "Solide, der Rest kommt mit der Wiederholung."
        : "Noch wacklig. Bleib dran, die Wiederholung ist eingeplant.";
  return (
    <div style={{ textAlign: "center", paddingTop: "var(--a-5)" }}>
      <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-zahl)" }}>{anteil}<span style={{ fontSize: "var(--s-6)" }}>%</span></div>
      <h2 className="oben-8">{titel}</h2>
      <p className="matt">{richtig} von {gesamt} richtig. {lob}</p>
      {children || kinder}
      <div className="reihe" style={{ justifyContent: "center", marginTop: "var(--a-5)", flexWrap: "wrap" }}>
        {aufNochmal && <Knopf art="voll gross" symbol="zurueckSetzen" onClick={aufNochmal}>Noch eine Runde</Knopf>}
        {aufWeiter}
        <Knopf art="gross" onClick={() => gehe("/stapel/" + setId)}>Zum Stapel</Knopf>
      </div>
    </div>
  );
}

/** Zeile mit Einstellungen über einem Modus (Richtung, Auswahl). */
export function ModusLeiste({ children }) {
  return <div className="reihe umbruch" style={{ marginBottom: "var(--a-4)", gap: "var(--a-3)" }}>{children}</div>;
}

export function Wahl({ beschriftung, wert, setzen, moeglichkeiten }) {
  return (
    <label className="reihe klein matt" style={{ gap: "var(--a-2)" }}>
      {beschriftung}
      <select className="feld klein" style={{ width: "auto", padding: "var(--a-1) var(--a-5) var(--a-1) var(--a-2)" }}
        value={wert} onChange={(e) => setzen(e.target.value)}>
        {moeglichkeiten.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select>
    </label>
  );
}

/** Welche Seite gefragt wird, für WahlZeile und WahlBlatt. */
export const RICHTUNGEN = (derStapel, beide = "Beide Seiten") => {
  const vorn = derStapel?.termLabel || "Vorderseite", hinten = derStapel?.defLabel || "Rückseite";
  return [{ wert: "td", name: vorn }, { wert: "dt", name: hinten }, { wert: "beide", name: beide }];
};

/** Was über der Frage steht: die gesuchte Seite. */
export const gesucht = (derStapel, richtung) => (richtung === "dt" ? derStapel?.termLabel || "Vorderseite" : derStapel?.defLabel || "Rückseite") + " gesucht";

export const kartenZahl = (n) => (n === 1 ? "Eine Karte" : n + " Karten");

/* Die Übersetzung einer Karte in Frage und Antwort liegt im Kern, damit sie
   ohne Browser prüfbar ist. Hier nur weitergereicht, damit die Modi sich
   nicht ändern müssen. */
export { seitenFuer, sprachenFuer } from "../core/kartenseiten.js";
