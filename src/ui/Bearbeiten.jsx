/*
 * Der Stapel im Bearbeitungszustand.
 *
 * Getippt wird in eigenen Zustandsfeldern je Zeile; erst nach kurzer Ruhe oder
 * beim Verlassen des Feldes wandert der Text in den Speicher. Sonst schriebe
 * jeder Tastendruck in die Datenbank.
 */

import { ZurueckKnopf } from "./basis.jsx";
import { flushSync } from "react-dom";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { bildAufnehmen, bildLoeschen, dateiAusEreignis } from "../core/media.js";
import { anzahl } from "../core/util.js";
import { kartenArt, KARTENARTEN, clozeTeile, lueckeSetzen, istLeererStapel } from "../core/model.js";
import { gehe, zurueckZu } from "../App.jsx";
import {
  Symbol, SymbolKnopf, Knopf, Menue, MenuePunkt, Bild, Stern, Leer, Dialog, useMerker, HilfeLink,
} from "./basis.jsx";
import { TextEinfuhr, BildEinfuhr, QuizletEinfuhr } from "./Einfuhr.jsx";
import Tonaufnahme from "./Tonaufnahme.jsx";
import Zeichenleiste from "./Zeichenleiste.jsx";
import Formel from "./Formel.jsx";
import { hatFormel, formelStellen, ersetzeFormel } from "../core/formel.js";
import FormelEditor from "./FormelEditor.jsx";
import KiGenerator from "./KiGenerator.jsx";
import { useZiehen } from "./ziehen.js";
import { gliederung, folgeVon } from "../core/abschnitte.js";
import { schritteAlsText, textAlsSchritte } from "../core/schritte.js";
import { karteMitRueckfrageLoeschen, bestaetigen } from "./Rueckfragen.jsx";
import WachsFeld from "./WachsFeld.jsx";
import Maskieren from "./Maskieren.jsx";
import DiagrammDialog from "./Diagramm.jsx";
import { originalZurueck, bildErsetzen } from "../core/verpixeln.js";
import { maskenFuer, maskenSetzen, maskenOhneBild } from "../core/masken.js";

/* ----------------------------- Eine Kartenzeile ------------------------ */

/*
 * Bedienung nur mit der Tastatur.
 *
 * Die Pfeiltasten gehören im Textfeld der Schreibmarke. Sie springen erst
 * weiter, wenn dort nichts mehr zu bewegen ist: rechts am Ende des Textes,
 * links am Anfang, hoch in der ersten Zeile, runter in der letzten. So
 * bleibt Tippen Tippen, und wer durch den Stapel will, kommt durch.
 */

/** Setzt den Fokus in ein Feld und die Schreibmarke an Anfang oder Ende. */
/* Der „+“ auf der Kante über einer Zeile: eine Karte genau hier. Er liegt
   frei über der Zeile, damit er beim Ziehen mitwandert und keinen eigenen
   Platz in der Liste braucht. */
/*
 * Lückentext anlegen (6.12.2026, Nutzer: „noch nicht eindeutig zu
 * bedienen“). Ein Wort markieren, „Lücke“ tippen — daraus wird {{Wort}}.
 * Darunter steht der Satz so, wie er abgefragt wird, mit nummerierten
 * Lücken; jede ist eine eigene Abfrage (`richtungenFuer`). Der Knopf hält
 * den Fokus im Feld (pointerdown), sonst ginge am Telefon die Markierung
 * verloren.
 */
function LueckenHilfe({ text, feld, aufAendern }) {
  const teile = clozeTeile(text);
  const luecken = teile.filter((t) => t.art === "luecke").length;
  const setzen = () => {
    const el = feld.current;
    const ende = String(text || "").length;
    const r = lueckeSetzen(text, el?.selectionStart ?? ende, el?.selectionEnd ?? ende);
    aufAendern(r.text);
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange?.(r.von, r.bis); });
  };
  return (
    <div className="luecken-hilfe oben-8">
      <div className="reihe umbruch" style={{ gap: "var(--a-2)" }}>
        <button type="button" className="knopf klein" onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()} onClick={setzen}>
          <Symbol name="raster" groesse={14} /> Lücke
        </button>
        <span className={"klein " + (luecken ? "matt" : "gelb-text")}>
          {luecken ? anzahl(luecken, "Lücke", "Lücken") + ", jede wird einzeln abgefragt"
            : "Noch keine Lücke: ein Wort markieren und auf Lücke tippen"}
        </span>
        <HilfeLink frage="lueckentext" titel="Wie lege ich einen Lückentext an?" />
      </div>
      {luecken > 0 && (
        <div className="luecken-vorschau klein oben-8" aria-label="So wird gefragt">
          {teile.map((t, i) => (t.art === "luecke"
            ? <span key={i} className="luecke-marke"><b>{t.nummer}</b> <Formel text={t.text} /></span>
            : <Formel key={i} text={t.text} />))}
        </div>
      )}
    </div>
  );
}

function HierEinfuegen({ aufKlick }) {
  return (
    <button type="button" className="hier-einfuegen" onClick={aufKlick}
      title="Karte hier einfügen" aria-label="Karte hier einfügen">
      <Symbol name="plus" groesse={15} />
    </button>
  );
}

export function feldFokussieren(karteId, seite, stelle = "anfang") {
  const feld = document.querySelector(
    "textarea[data-karte=\"" + karteId + "\"][data-seite=\"" + seite + "\"]");
  if (!feld) return false;
  feld.focus();
  const wo = stelle === "ende" ? feld.value.length : 0;
  try { feld.setSelectionRange(wo, wo); } catch (e) { /* nicht jedes Feld kann das */ }
  feld.scrollIntoView({ block: "nearest" });
  return true;
}

const amAnfang = (feld) => feld.selectionStart === 0 && feld.selectionEnd === 0;
const amEnde = (feld) => feld.selectionStart === feld.value.length
  && feld.selectionEnd === feld.value.length;
const inErsterZeile = (feld) => !feld.value.slice(0, feld.selectionStart).includes("\n");
const inLetzterZeile = (feld) => !feld.value.slice(feld.selectionEnd).includes("\n");


function Zeile({
  karte, nummer, aendern, loeschen, aufHoch, aufRunter, aufNeueZeile, aufDarunter, aufDavor, aufWandern,
  ziehZeile = {}, anfassen = {},
}) {
  const [term, setTerm] = useState(karte.term);
  const [definition, setDefinition] = useState(karte.definition);
  const [hinweis, setHinweis] = useState(karte.hint || "");
  const [hinweisOffen, setHinweisOffen] = useState(Boolean(karte.hint));
  /* Pflichtbegriffe (01.12.2026): Was in einer Antwort vorkommen muss, damit
     sie in den Übungsmodi als richtig zählt (core/text.js, `urteilen`). */
  const [pflicht, setPflicht] = useState(karte.pflicht || "");
  const [pflichtOffen, setPflichtOffen] = useState(Boolean(karte.pflicht));
  /* Bildmasken (core/masken.js): welche Seite gerade im Masken-Dialog ist. */
  const [maskenSeite, setMaskenSeite] = useState(null);
  const istMehrschritt = kartenArt(karte) === "mehrschritt";
  const [schritteText, setSchritteText] = useState(schritteAlsText(karte.schritte));
  const uhr = useRef(null);
  const vorderesFeld = useRef(null);
  // Welche Formel gerade bearbeitet wird: { welche, feldName, index }
  const [formel, setFormel] = useState(null);

  /*
   * Gespeichert wird gesammelt: Was getippt ist, liegt in `ausstehend`, bis
   * eine halbe Sekunde Ruhe ist, das Feld verlassen wird oder die Seite geht.
   *
   * Vorher merkte sich die Zeile nur die jeweils letzte Änderung. Wer vorn
   * tippte und gleich hinten weiterschrieb, verlor die vordere; wer am Handy
   * zurückwischte oder die App wegschob, das zuletzt Getippte.
   */
  const ausstehend = useRef({});
  const aktuell = useRef({ karte, aendern });
  aktuell.current = { karte, aendern };

  const abschicken = () => {
    clearTimeout(uhr.current);
    const offen = ausstehend.current;
    ausstehend.current = {};
    const { karte: k, aendern: schreiben } = aktuell.current;
    /* Nur, was sich wirklich geändert hat. Ein bloßes Verlassen des Feldes
       gäbe der Karte sonst einen neuen Zeitstempel — und mit dem gewönne
       beim Abgleich ein alter Text gegen die Änderung vom anderen Gerät. */
    const echt = Object.fromEntries(Object.entries(offen)
      .filter(([feld, wert]) => JSON.stringify(wert)
        !== JSON.stringify(feld === "hint" || feld === "pflicht" ? k[feld] || "" : k[feld] ?? null)));
    if (Object.keys(echt).length) schreiben(k.id, echt);
  };
  const merken = (aenderung) => {
    ausstehend.current = { ...ausstehend.current, ...aenderung };
    clearTimeout(uhr.current);
    uhr.current = setTimeout(abschicken, 500);
  };
  const sofort = (aenderung) => {
    ausstehend.current = { ...ausstehend.current, ...aenderung };
    abschicken();
  };

  // Beim Verlassen der Seite, beim Wegschieben der App und beim Schließen
  // wird geschrieben, was noch aussteht.
  useEffect(() => {
    const verdeckt = () => { if (document.visibilityState === "hidden") abschicken(); };
    window.addEventListener("pagehide", abschicken);
    document.addEventListener("visibilitychange", verdeckt);
    return () => {
      window.removeEventListener("pagehide", abschicken);
      document.removeEventListener("visibilitychange", verdeckt);
      abschicken();
    };
  }, []);

  /* Änderungen von außen (Einfuhr, Abgleich, eigenes Speichern) übernehmen —
     aber nicht über etwas, das gerade getippt wird und noch aussteht. */
  const vonAussen = (feld, setzen, wert) => { if (!(feld in ausstehend.current)) setzen(wert); };
  useEffect(() => { vonAussen("term", setTerm, karte.term); }, [karte.term]);
  useEffect(() => { vonAussen("definition", setDefinition, karte.definition); }, [karte.definition]);
  useEffect(() => { vonAussen("hint", setHinweis, karte.hint || ""); }, [karte.hint]);
  useEffect(() => { vonAussen("pflicht", setPflicht, karte.pflicht || ""); }, [karte.pflicht]);
  useEffect(() => {
    // Nur, wenn sich wirklich etwas anderes ergibt: Sonst verschwände eine
    // eben angefangene leere Zeile, sobald das Getippte gespeichert ist.
    if (JSON.stringify(alsSchritte(schritteText)) === JSON.stringify(karte.schritte || [])) return;
    vonAussen("schritte", setSchritteText, schritteAlsText(karte.schritte));
  }, [JSON.stringify(karte.schritte || [])]);

  /** Zeilen zu Schritten (core/schritte.js). */
  const alsSchritte = textAlsSchritte;

  const merkenSchritte = (text) => merken({ schritte: alsSchritte(text) });
  const sofortSchritte = (text) => sofort({ schritte: alsSchritte(text) });

  const bildWaehlen = async (seite, datei) => {
    if (!datei) return;
    const alt = seite === "termImage" ? karte.termImage : karte.defImage;
    const kennung = await bildAufnehmen(datei);
    if (!kennung) return;
    if (alt) bildLoeschen(alt);
    // Ein neues Bild: Das Original eines verpixelten gilt nicht mehr,
    // die Masken des alten auch nicht.
    sofort({ ...bildErsetzen(seite === "termImage" ? "vorn" : "hinten", kennung),
      ...(maskenOhneBild(karte, alt) || {}) });
  };

  const seite = (welche, wert, setWert, feldName, platzhalter) => (
    <div className="seite">
      <WachsFeld
        ref={welche === "vorn" ? vorderesFeld : null}
        data-karte={karte.id} data-seite={welche}
        rows={1} placeholder={platzhalter} value={wert}
        style={{ minHeight: 54 }}
        onChange={(e) => { setWert(e.target.value); merken({ [feldName]: e.target.value }); }}
        onBlur={(e) => sofort({ [feldName]: e.target.value })}
        onPaste={(e) => {
          const datei = dateiAusEreignis(e);
          if (datei) { e.preventDefault(); bildWaehlen(welche === "vorn" ? "termImage" : "defImage", datei); }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); aufDarunter(); }
          if (e.key === "Tab" && welche === "hinten" && !e.shiftKey) aufNeueZeile(true);
          tasten(e, welche);
        }}
        onDrop={(e) => {
          const datei = dateiAusEreignis(e);
          if (datei) { e.preventDefault(); bildWaehlen(welche === "vorn" ? "termImage" : "defImage", datei); }
        }}
      />
      {welche === "vorn" && kartenArt(karte) === "cloze" && (
        <LueckenHilfe text={wert} feld={vorderesFeld}
          aufAendern={(neu) => { setWert(neu); sofort({ [feldName]: neu }); }} />
      )}
      {/* Enthaelt das Feld eine Formel, steht darunter, wie sie aussehen wird —
          im Feld selbst sieht man ja nur die Schreibweise. */}
      {hatFormel(wert) && (
        <div className="formel-vorschau">
          <Formel text={wert}
            aufFormel={(index) => setFormel({ welche, feldName, index, wert, setWert })} />
          {/* Ein Stift statt eines Satzes: Die Formel ist antippbar. */}
          <Symbol name="stift" groesse={13} className="formel-stift" />
        </div>
      )}
      {/* Bild und Aufnahme in einer Zeile: Auf dem Telefon waere sonst jede
          Karte doppelt so hoch, und man scrollt sich durch die Liste. */}
      <div className="reihe umbruch zeile-werkzeuge">
      {(welche === "vorn" ? karte.termImage : karte.defImage) ? (
        <div className="bild-mit-werkzeug">
          <div style={{ position: "relative", display: "inline-block" }}>
            <Bild kennung={welche === "vorn" ? karte.termImage : karte.defImage}
              klasse="" stil={{ maxHeight: 110, borderRadius: 8, display: "block" }} />
            <button className="knopf klein" style={{ position: "absolute", top: 4, right: 4 }}
              title="Bild entfernen"
              onClick={() => {
                const alt = welche === "vorn" ? karte.termImage : karte.defImage;
                bildLoeschen(alt);
                sofort({ ...bildErsetzen(welche, null), ...(maskenOhneBild(karte, alt) || {}) });
              }}><Symbol name="kreuz" groesse={14} /></button>
          </div>
          <div className="reihe" style={{ gap: "var(--a-1)", flexWrap: "wrap" }}>
            <button type="button" className="knopf klein leer" onClick={() => setMaskenSeite(welche)}>
              <Symbol name="raster" groesse={14} /> Masken
              {maskenFuer(karte, welche === "vorn" ? karte.termImage : karte.defImage).length > 0
                && " (" + maskenFuer(karte, welche === "vorn" ? karte.termImage : karte.defImage).length + ")"}</button>
            {(welche === "vorn" ? karte.termImageOriginal : karte.defImageOriginal) && (
              /* Ältere Karten: mit dem früheren Pinsel verpixelt (core/verpixeln.js). */
              <button type="button" className="knopf klein leer" title="Das Bild vor dem Verpixeln"
                onClick={() => sofort(originalZurueck(karte, welche))}>
                <Symbol name="zurueck" groesse={14} /> Original</button>
            )}
          </div>
        </div>
      ) : (
        <label className="knopf klein leer" style={{ cursor: "pointer" }}>
          <Symbol name="bild" groesse={15} /> Bild
          <input type="file" accept="image/*" style={{ display: "none" }}
            onChange={(e) => bildWaehlen(welche === "vorn" ? "termImage" : "defImage", e.target.files[0])} />
        </label>
      )}
      {/* Selbst einsprechen, schon beim Anlegen: Wer Vokabeln eintippt, spricht
          sie am besten gleich einmal. Beim Abrufen wird die Aufnahme dann
          wieder abgespielt. */}
      <Tonaufnahme knapp cardId={karte.id} seite={welche === "vorn" ? "t" : "d"} />
      </div>
    </div>
  );

  /**
   * Pfeiltasten am Rand des Feldes: weiter zur anderen Seite oder zur
   * Nachbarkarte. Mit Alt wandert die Karte selbst nach oben oder unten.
   */
  const tasten = (e, welche) => {
    const feld = e.currentTarget;
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const stelle = feld.selectionStart;
      (e.key === "ArrowUp" ? aufHoch : aufRunter)();
      // Nach dem Umsortieren wieder ins selbe Feld, an dieselbe Stelle.
      requestAnimationFrame(() => {
        const wieder = document.querySelector(
          "textarea[data-karte=\"" + karte.id + "\"][data-seite=\"" + welche + "\"]");
        if (!wieder) return;
        wieder.focus();
        try { wieder.setSelectionRange(stelle, stelle); } catch (f) { /* egal */ }
        wieder.scrollIntoView({ block: "nearest" });
      });
      return;
    }
    if (e.key === "ArrowRight" && amEnde(feld)) {
      if (welche === "vorn") { e.preventDefault(); aufWandern("seite", karte.id, "hinten", "anfang"); }
      else if (aufWandern("karte", karte.id, "vorn", "anfang", 1)) e.preventDefault();
      return;
    }
    if (e.key === "ArrowLeft" && amAnfang(feld)) {
      if (welche === "hinten") { e.preventDefault(); aufWandern("seite", karte.id, "vorn", "ende"); }
      else if (aufWandern("karte", karte.id, "hinten", "ende", -1)) e.preventDefault();
      return;
    }
    if (e.key === "ArrowUp" && inErsterZeile(feld)) {
      if (aufWandern("karte", karte.id, welche, "ende", -1)) e.preventDefault();
      return;
    }
    if (e.key === "ArrowDown" && inLetzterZeile(feld)) {
      if (aufWandern("karte", karte.id, welche, "anfang", 1)) e.preventDefault();
    }
  };

  const formelStelle = formel ? formelStellen(formel.wert)[formel.index] : null;
  const formelSetzen = (latex) => {
    const neu = ersetzeFormel(formel.wert, formelStelle, latex);
    formel.setWert(neu);
    // Der Rechenweg wird als Schritte gespeichert, nicht als Text.
    if (formel.feldName === "schritte") sofortSchritte(neu);
    else sofort({ [formel.feldName]: neu });
    setFormel(null);
  };

  return (
    <div data-zieh={ziehZeile["data-zieh"]} {...anfassen}
      className={"karten-zeile" + (ziehZeile.className ? " " + ziehZeile.className : "")}
      style={{ alignItems: "stretch", ...(ziehZeile.style || {}) }}>
      <HierEinfuegen aufKlick={aufDavor} />
      {maskenSeite && (() => {
        const bild = maskenSeite === "vorn" ? karte.termImage : karte.defImage;
        return (
          /* Die Zeile lässt sich ziehen; Züge auf dem Bild dürfen dort nicht ankommen. */
          <span onPointerDown={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}>
            <Maskieren kennung={bild} anfang={maskenFuer(karte, bild)}
              aufSchliessen={() => setMaskenSeite(null)}
              aufFertig={(liste) => { sofort(maskenSetzen(karte, bild, liste)); setMaskenSeite(null); }} />
          </span>
        );
      })()}
      {formelStelle && (
        <FormelEditor titel="Formel ändern" anfang={formelStelle.inhalt}
          aufAbbrechen={() => setFormel(null)}
          aufEntfernen={() => formelSetzen("")}
          aufFertig={(latex) => formelSetzen(latex)} />
      )}
      <div style={{ gridColumn: "1 / -1" }} className="reihe klein blass">
        <span className="mono">{nummer}</span>
        <div className="dehnen" />
        <Stern an={karte.starred} groesse={16}
          aufKlick={() => sofort({ starred: !karte.starred })} />
        <SymbolKnopf symbol="hoch" titel="Nach oben" onClick={aufHoch} />
        <SymbolKnopf symbol="runter" titel="Nach unten" onClick={aufRunter} />
        <select className="feld klein schrift-klein" style={{ width: "auto", padding: "var(--a-1) var(--a-5) var(--a-1) var(--a-2)" }}
          value={kartenArt(karte)}
          onChange={(e) => sofort({ art: e.target.value })}>
          {Object.entries(KARTENARTEN).map(([k, n]) => (
            <option key={k} value={k}>{n}</option>
          ))}
        </select>
        <SymbolKnopf symbol="muell" titel="Karte löschen"
          onClick={() => karteMitRueckfrageLoeschen(karte, loeschen)} />
      </div>
      {seite("vorn", term, setTerm, "term", kartenArt(karte) === "aufgabe"
        ? "Material und Aufgabenstellung"
        : kartenArt(karte) === "cloze" ? "Satz mit Lücken, etwa: Wasser zerfällt in {{Wasserstoff}} und Sauerstoff"
          : "Vorderseite: Begriff, Frage, Vokabel")}
      {istMehrschritt ? (
        <div className="seite">
          <label className="beschriftung">Rechenweg, ein Schritt je Zeile</label>
          <WachsFeld rows={4} value={schritteText}
            data-karte={karte.id} data-seite="hinten"
            placeholder={"f'(x) = 2x\nf'(x) = 0\nx = 0"}
            style={{ minHeight: 96, fontFamily: "ui-monospace, monospace" }}
            onChange={(e) => { setSchritteText(e.target.value); merkenSchritte(e.target.value); }}
            onBlur={(e) => sofortSchritte(e.target.value)}
            onKeyDown={(e) => tasten(e, "hinten")} />
          {hatFormel(schritteText) && (
            <div className="formel-vorschau" style={{ whiteSpace: "pre-wrap" }}>
              <Formel text={schritteText}
                aufFormel={(index) => setFormel({
                  welche: "hinten", feldName: "schritte", index,
                  wert: schritteText, setWert: setSchritteText,
                })} />
            </div>
          )}
          <p className="klein blass oben-8">
            Jede Zeile wird einzeln abgefragt. Ein Doppelpunkt trennt eine
            Anweisung von ihrem Ergebnis: <em>ableiten: f'(x) = 2x</em>
          </p>
        </div>
      ) : (
        seite("hinten", definition, setDefinition, "definition", kartenArt(karte) === "aufgabe"
          ? "Erwartungshorizont: je Punkt eine Zeile mit •, Punkte in Klammern, etwa • (3) nennt zwei Gründe"
          : kartenArt(karte) === "cloze" ? "Zusatz nach dem Aufdecken (freiwillig)"
            : "Rückseite: Erklärung, Antwort, Übersetzung")
      )}
      <div style={{ gridColumn: "1 / -1" }} className="zeile-zusatz">
        {/* Aufgabe (M9): Operator und Zeitvorgabe. */}
        {kartenArt(karte) === "aufgabe" && (
          <>
            <input className="feld" placeholder="Operator, etwa Erörtern Sie" defaultValue={karte.operator || ""}
              style={{ flex: "1 1 200px" }} onBlur={(e) => sofort({ operator: e.target.value.trim() })} />
            <input className="feld" inputMode="numeric" placeholder="Minuten" defaultValue={karte.minuten || ""}
              style={{ width: 110 }}
              onBlur={(e) => sofort({ minuten: Number(e.target.value.replace(/\D/g, "")) || null })} />
          </>
        )}
        {hinweisOffen ? (
          <WachsFeld rows={1} style={{ minHeight: 0 }} placeholder="Hinweis, erscheint auf Wunsch"
            value={hinweis}
            onChange={(e) => { setHinweis(e.target.value); merken({ hint: e.target.value }); }}
            onBlur={(e) => sofort({ hint: e.target.value })} />
        ) : (
          <button className="knopf klein leer" onClick={() => setHinweisOffen(true)}>
            <Symbol name="plus" groesse={14} /> Hinweis
          </button>
        )}
        {/* Kernpunkte (M1): eine neue Zeile mit „•“ auf der Rückseite. */}
        {!istMehrschritt && (
          <button className="knopf klein leer" title="Neue Zeile auf der Rückseite, die beim Abrufen abgehakt wird"
            onClick={() => {
              const neu = (definition.trim() ? definition.replace(/\s*$/, "") + "\n" : "") + "• ";
              setDefinition(neu); sofort({ definition: neu });
            }}>
            <Symbol name="plus" groesse={14} /> • Kernpunkt
          </button>
        )}
        {pflichtOffen ? (
          <WachsFeld rows={1} style={{ minHeight: 0 }}
            placeholder="Pflichtbegriffe, mit Komma getrennt — müssen in der Antwort vorkommen"
            value={pflicht}
            onChange={(e) => { setPflicht(e.target.value); merken({ pflicht: e.target.value }); }}
            onBlur={(e) => sofort({ pflicht: e.target.value })} />
        ) : !istMehrschritt && (
          <button className="knopf klein leer" onClick={() => setPflichtOffen(true)}
            title="Begriffe, die eine Antwort enthalten muss, damit sie beim Üben als richtig zählt">
            <Symbol name="plus" groesse={14} /> Pflichtbegriffe
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ Abschnitt ----------------------------- */

/*
 * Eine Zwischenüberschrift im Editor (core/abschnitte.js): Titel zum
 * Überschreiben, rücken, eine Karte darunter anlegen, entfernen. Entfernt
 * wird nur die Überschrift — die Karten gehen in den Abschnitt davor.
 */
function AbschnittZeile({ abschnitt, anzahlKarten, zug, anfassen = {}, griff = {}, frisch, umbenennen, hoch, runter,
  karteHier, entfernen, aufDavor }) {
  const [titel, setTitel] = useState(abschnitt.titel || "");
  useEffect(() => { setTitel(abschnitt.titel || ""); }, [abschnitt.titel]);
  return (
    <div data-zieh={zug["data-zieh"]} {...anfassen}
      className={"abschnitt-kopf" + (zug.className ? " " + zug.className : "")} style={zug.style}>
      {aufDavor && <HierEinfuegen aufKlick={aufDavor} />}
      {/* Zum Ziehen wie bei den Karten (1.12.2026): Das Feld nimmt fast die
          ganze Zeile ein, darum ein eigener Griff. Die Karten darunter gehören
          danach zur Überschrift, die über ihnen steht. */}
      <span {...griff} className="abschnitt-griff" title="Ziehen, um die Überschrift zu verschieben">
        <Symbol name="griff" groesse={16} />
      </span>
      <input className="abschnitt-titel" value={titel} autoFocus={frisch}
        placeholder="Überschrift, etwa „Merkmale der Romantik“" aria-label="Überschrift des Abschnitts"
        onChange={(e) => { setTitel(e.target.value); umbenennen(e.target.value); }} />
      <span className="klein blass nur-breit">{anzahl(anzahlKarten, "Karte", "Karten")}</span>
      <SymbolKnopf symbol="plus" titel="Karte in diesem Abschnitt anlegen" onClick={karteHier} />
      <SymbolKnopf symbol="hoch" titel="Abschnitt nach oben" onClick={hoch} />
      <SymbolKnopf symbol="runter" titel="Abschnitt nach unten" onClick={runter} />
      <SymbolKnopf symbol="muell" titel="Überschrift entfernen (die Karten bleiben)" onClick={entfernen} />
    </div>
  );
}

/* ------------------------------ Die Ansicht ---------------------------- */

export default function Bearbeiten({ setId, zielKarte = null }) {
  const {
    stapel, kartenVon, stapelAendern, karteAnlegen, karteEinfuegen, karteAendern, karteLoeschen,
    kartenGliedern, abschnittAnlegen, abschnittUmbenennen, abschnittRuecken, abschnittEntfernen,
    entwuerfe, stapelLoeschen,
  } = useDaten();
  const [frischerAbschnitt, setFrischerAbschnitt] = useState(null);
  const [textEinfuhr, setTextEinfuhr] = useState(false);
  const [quizlet, setQuizlet] = useState(false);
  const [zeichen, setZeichen] = useMerker("zeichenleisteOffen", false);
  const [bildEinfuhr, setBildEinfuhr] = useState(false);
  const [generator, setGenerator] = useState(false);
  const [hilfe, setHilfe] = useState(false);
  const [diagramm, setDiagramm] = useState(false);
  const unten = useRef(null);

  const derStapel = stapel.find((s) => s.id === setId);
  const karten = kartenVon(setId);
  const wartendeEntwuerfe = entwuerfe.filter((e) => e.setId === setId).length;
  /* Karten unter ihren Abschnitten, in der Reihenfolge der Anzeige
     (core/abschnitte.js). `reihe` sind nur die Karten, für Nummern und
     Pfeiltasten. Vor der Pruefung unten: Hooks muessen in fester Zahl laufen. */
  const liste = useMemo(() => gliederung(karten, derStapel?.abschnitte || []),
    [karten, derStapel?.abschnitte]);
  const folge = folgeVon(liste);
  const reihe = liste.filter((e) => e.art === "karte").map((e) => e.karte);
  const abschnitte = derStapel?.abschnitte || [];
  const { zeile, anfassen, griff } = useZiehen({
    kennungen: folge, aufOrdnen: (f) => kartenGliedern(setId, f), abstand: 18,
  });

  /* Leer verlassen (19.12.2026, Wunsch des Nutzers): Wer einen neuen Stapel
     weder benennt noch füllt und geht, wird gefragt, ob er weg soll. Die
     Rückfrage kommt nach dem Verlassen; liegt der Weg noch im Editor (React
     baut beim Entwickeln doppelt auf), fragt sie nicht. */
  const leer = useRef(false);
  leer.current = istLeererStapel(derStapel, karten, wartendeEntwuerfe);
  const loeschen = useRef(stapelLoeschen);
  loeschen.current = stapelLoeschen;
  useEffect(() => () => {
    if (!leer.current) return;
    const hier = "/stapel/" + setId;
    if (window.location.hash.replace(/^#/, "").startsWith(hier + "/bearbeiten")) return;
    setTimeout(async () => {
      if (!(await bestaetigen({
        titel: "Leeren Stapel löschen?",
        text: "Er hat noch keinen Namen und keine Karten. Du findest ihn danach im Papierkorb.",
        ja: "Löschen", nein: "Behalten", gefahr: true,
      }))) return;
      await loeschen.current(setId);
      const jetzt = window.location.hash.replace(/^#/, "");
      if (jetzt === hier || jetzt.startsWith(hier + "/")) gehe("/");
    }, 0);
  }, [setId]);

  /* „Bearbeiten“ an einer Karte (/stapel/<id>/bearbeiten/<karte>): gleich zu
     ihr, Zeiger ans Ende der Vorderseite, kurz hervorgehoben (01.12.2026;
     vorher landete man am Anfang des Stapels). */
  const angesprungen = useRef(null);
  useEffect(() => {
    if (!zielKarte || angesprungen.current === zielKarte || !karten.some((k) => k.id === zielKarte)) return;
    angesprungen.current = zielKarte;
    requestAnimationFrame(() => {
      const feld = document.querySelector('textarea[data-karte="' + zielKarte + '"][data-seite="vorn"]');
      if (!feld) return;
      const zeile = feld.closest(".karten-zeile");
      zeile?.scrollIntoView({ block: "center" });
      feld.focus({ preventScroll: true });
      try { feld.setSelectionRange(feld.value.length, feld.value.length); } catch (e) { /* egal */ }
      zeile?.classList.add("angesprungen");
      setTimeout(() => zeile?.classList.remove("angesprungen"), 1600);
    });
  }, [zielKarte, karten.length]);

  if (!derStapel) {
    return <div className="mitte"><Leer titel="Stapel nicht gefunden" /></div>;
  }

  /* Eine neue Karte unten kommt in den letzten Abschnitt — sonst stünde sie
     ganz oben, vor der ersten Überschrift. */
  const neueKarte = async (ansEnde = true,
    abschnitt = abschnitte.length ? abschnitte[abschnitte.length - 1].id : null) => {
    await karteAnlegen(setId, "", "", abschnitt);
    if (ansEnde) setTimeout(() => unten.current?.scrollIntoView({ behavior: "smooth" }), 60);
  };

  /* Eine Karte mitten hinein, vor den Eintrag `index`; der Zeiger steht
     danach in ihrer Vorderseite. */
  const einfuegen = (index) => {
    let neu = null;
    flushSync(() => { karteEinfuegen(setId, index, (k) => { neu = k; }); });
    if (neu) feldFokussieren(neu.id, "vorn");
  };

  /*
   * Wohin die Pfeiltasten führen. `art` ist "seite" (andere Seite derselben
   * Karte) oder "karte" (dieselbe oder andere Seite der Nachbarkarte).
   * → true, wenn es ein Ziel gab; sonst bleibt die Taste, was sie war.
   */
  const wandern = (art, karteId, seite, stelle, schritt = 0) => {
    if (art === "seite") return feldFokussieren(karteId, seite, stelle);
    const i = reihe.findIndex((k) => k.id === karteId);
    const nachbar = reihe[i + schritt];
    return nachbar ? feldFokussieren(nachbar.id, seite, stelle) : false;
  };

  /* Eine Stelle nach oben oder unten — über eine Überschrift hinweg heißt
     das: in den Abschnitt daneben. */
  const verschieben = (karteId, richtung) => {
    const index = folge.indexOf(karteId);
    const ziel = index + richtung;
    if (index < 0 || ziel < 0 || ziel >= folge.length) return;
    const neu = [...folge];
    [neu[index], neu[ziel]] = [neu[ziel], neu[index]];
    kartenGliedern(setId, neu);
  };

  const neuerAbschnitt = async () => {
    const a = await abschnittAnlegen(setId, "");
    if (a) {
      setFrischerAbschnitt(a.id);
      setTimeout(() => unten.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 60);
    }
  };

  return (
    <div className="mitte">
      <div className="kopfzeile">
        <ZurueckKnopf onClick={() => zurueckZu("/stapel/" + setId)} />
        <h1>Bearbeiten</h1>
        <div className="kopf-werkzeuge">
          <Knopf symbol="hinauf" onClick={() => setTextEinfuhr(true)}>Text einfügen</Knopf>
          <Knopf symbol="kamera" onClick={() => setBildEinfuhr(true)}>Aus Bild</Knopf>
          <Knopf symbol="blitz" onClick={() => setGenerator(true)}>Aus Vorlage</Knopf>
          <Knopf symbol="sigma" art={zeichen ? "voll" : ""} aria-pressed={zeichen}
            title="Mathematische Zeichen" onClick={() => setZeichen((z) => !z)}>
            Zeichen
          </Knopf>
          <Knopf art="voll" symbol="haken" onClick={() => zurueckZu("/stapel/" + setId)}>Fertig</Knopf>
        </div>
        <div className="kopf-mehr">
          <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" art="" />}>
            <MenuePunkt symbol="hinauf" onClick={() => setQuizlet(true)}>
              Aus Quizlet …</MenuePunkt>
            <MenuePunkt symbol="raster" onClick={() => setDiagramm(true)}>
              Diagramm beschriften …</MenuePunkt>
            <MenuePunkt symbol="auge" onClick={() => setHilfe(true)}>Tastenkürzel</MenuePunkt>
          </Menue>
        </div>
      </div>

      {zeichen && <Zeichenleiste aufSchliessen={() => setZeichen(false)} />}

      <input className="feld" value={derStapel.title}
        placeholder="Titel des Stapels, etwa „Englisch Vokabeln Unit 5“"
        style={{ fontSize: "max(16px, var(--s-5))", fontFamily: "var(--schrift-karten)", marginBottom: "var(--a-3)" }}
        onChange={(e) => stapelAendern(setId, { title: e.target.value })} />
      <WachsFeld value={derStapel.description || ""}
        placeholder="Beschreibung (freiwillig)"
        style={{ minHeight: 54, marginBottom: "var(--a-5)" }}
        onChange={(e) => stapelAendern(setId, { description: e.target.value })} />

      {wartendeEntwuerfe > 0 && (
        <div className="rueckmeldung fast unten-16">
          <div className="reihe">
            <Symbol name="papier" />
            <span className="dehnen">
              {anzahl(wartendeEntwuerfe, "Entwurf wartet", "Entwürfe warten")} auf eine Rückseite.
            </span>
            <Knopf art="klein" onClick={() => gehe("/stapel/" + setId + "/entwuerfe")}>
              Ansehen
            </Knopf>
          </div>
        </div>
      )}

      <div className="reihe unten-12">
        <h3 className="dehnen">
          {anzahl(karten.length, "Karte", "Karten")}
          {abschnitte.length > 0 && (
            <span className="klein blass" style={{ fontFamily: "var(--schrift-oberflaeche)", fontWeight: 400 }}>
              {" in " + anzahl(abschnitte.length, "Abschnitt", "Abschnitten")}
            </span>
          )}
        </h3>
        <span className="klein blass nur-breit">
          <span className="tastenhilfe">Strg</span> + <span className="tastenhilfe">↵</span> legt darunter eine Karte an
        </span>
      </div>

      {/* minmax(0, 1fr): Ohne feste Spalte wuchs die Liste mit ihrem breitesten
          Inhalt und ragte auf dem Telefon über den Rand. */}
      <div style={{ display: "grid", gap: "var(--a-4)", gridTemplateColumns: "minmax(0, 1fr)" }}>
        {liste.map((eintrag, i) => {
          if (eintrag.art === "abschnitt") {
            const a = eintrag.abschnitt;
            return (
              <AbschnittZeile key={"a" + a.id} abschnitt={a} zug={zeile(folge[i], i)}
                anfassen={anfassen(folge[i])} griff={griff(folge[i])}
                frisch={frischerAbschnitt === a.id}
                anzahlKarten={karten.filter((k) => k.abschnitt === a.id).length}
                umbenennen={(titel) => abschnittUmbenennen(setId, a.id, titel)}
                hoch={() => abschnittRuecken(setId, a.id, -1)}
                runter={() => abschnittRuecken(setId, a.id, 1)}
                karteHier={() => neueKarte(false, a.id)}
                aufDavor={i > 0 ? () => einfuegen(i) : null}
                entfernen={() => abschnittEntfernen(setId, a.id)} />
            );
          }
          const k = eintrag.karte;
          const nr = reihe.indexOf(k);
          return (
            <Zeile key={k.id} karte={k} nummer={nr + 1} aendern={karteAendern}
              loeschen={karteLoeschen} ziehZeile={zeile(k.id, i)}
              anfassen={anfassen(k.id)}
              aufHoch={() => verschieben(k.id, -1)} aufRunter={() => verschieben(k.id, 1)}
              aufWandern={wandern}
              aufDavor={() => einfuegen(i)}
              aufDarunter={() => einfuegen(i + 1)}
              aufNeueZeile={() => {
                if (nr === reihe.length - 1) neueKarte(true, k.abschnitt || null);
              }} />
          );
        })}
      </div>

      <div className="oben-16" ref={unten}>
        <div className="reihe umbruch">
          <Knopf art="gross" symbol="plus" onClick={() => neueKarte()}
            style={{ flex: "2 1 auto", justifyContent: "center" }}>
            Karte hinzufügen
          </Knopf>
          {/* Eine Zwischenüberschrift, keine Karte: „Merkmale der Romantik“. */}
          <Knopf art="gross" symbol="papier" onClick={neuerAbschnitt}
            style={{ flex: "1 1 auto", justifyContent: "center" }}>
            Überschrift
          </Knopf>
        </div>
      </div>

      {karten.length === 0 && (
        <div style={{ marginTop: "var(--a-4)", textAlign: "center" }}>
          <p className="matt klein unten-8">
            Schneller geht es mit „Text einfügen“, eine Liste aus dem Heft in
            einem Rutsch.
          </p>
          <Knopf art="klein" symbol="hinauf" onClick={() => setQuizlet(true)}>
            Stapel aus Quizlet übernehmen
          </Knopf>
        </div>
      )}

      {textEinfuhr && <TextEinfuhr setId={setId} aufSchliessen={() => setTextEinfuhr(false)} />}
      {quizlet && <QuizletEinfuhr setId={setId} aufSchliessen={() => setQuizlet(false)} />}
      {bildEinfuhr && <BildEinfuhr setId={setId} aufSchliessen={() => setBildEinfuhr(false)} />}
      {generator && <KiGenerator setId={setId} aufSchliessen={() => setGenerator(false)} />}

      {diagramm && <DiagrammDialog setId={setId} aufSchliessen={() => setDiagramm(false)} />}
      {hilfe && (
        <Dialog titel="Tastenkürzel beim Bearbeiten" aufSchliessen={() => setHilfe(false)}>
          <div style={{ display: "grid", gap: "var(--a-3)" }}>
            <div className="reihe"><span className="tastenhilfe">→</span>
              <span className="matt">Am Ende des Textes: zur Rückseite, dann zur nächsten Karte</span></div>
            <div className="reihe"><span className="tastenhilfe">←</span>
              <span className="matt">Am Anfang: zurück zur Vorderseite, dann zur Karte davor</span></div>
            <div className="reihe"><span className="tastenhilfe">↑</span>
              <span className="tastenhilfe">↓</span>
              <span className="matt">In der ersten oder letzten Zeile: eine Karte höher oder tiefer</span></div>
            <div className="reihe"><span className="tastenhilfe">Alt</span>
              <span className="tastenhilfe">↑</span>
              <span className="tastenhilfe">↓</span>
              <span className="matt">Die Karte selbst nach oben oder unten schieben</span></div>
            <div className="reihe"><span className="tastenhilfe">Strg</span>
              <span className="tastenhilfe">↵</span>
              <span className="matt">Neue Karte darunter anlegen</span></div>
            <div className="reihe"><span className="tastenhilfe">Tab</span>
              <span className="matt">Ins nächste Feld; am Ende entsteht eine neue Karte</span></div>
            <div className="reihe"><span className="tastenhilfe">Alt</span>
              <span className="tastenhilfe">N</span>
              <span className="matt">Überall außerhalb eines Feldes: neuer Stapel, gleich im Editor</span></div>
            <div className="reihe"><span className="tastenhilfe">Alt</span>
              <span className="tastenhilfe">E</span>
              <span className="matt">Überall außerhalb eines Feldes: Erstellen öffnen</span></div>
            <div className="reihe"><span className="tastenhilfe">Strg</span>
              <span className="tastenhilfe">V</span>
              <span className="matt">Ein Bild aus der Zwischenablage landet auf der Karte</span></div>
          </div>
          <p className="klein blass oben-12">
            Umordnen geht auch mit der Maus oder dem Finger: eine Karte an einer freien
            Stelle anfassen (am Telefon kurz gedrückt halten) und ziehen.
          </p>
        </Dialog>
      )}
    </div>
  );
}
