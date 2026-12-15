/*
 * Ein Stapel aus einer Datei (6.12.2026, Wunsch des Nutzers): PDF, Word,
 * PowerPoint, Excel, OpenDocument, Text, Webseite. Gelesen wird in
 * `core/dateitext.js`; hier entscheidet der Mensch, was daraus wird:
 *
 *   Liste          je Zeile Vorder- und Rückseite (Vokabeln, Tabellen),
 *                  über dieselbe Durchsicht wie „Aus Text“.
 *   Überschriften  jede Überschrift ein Entwurf, der Text darunter als
 *                  Auszug. Die Rückseite schreibt man selbst (Entwürfe).
 *   Sprachmodell   der Text als Vorlage für den KI-Generator: Heraus kommen
 *                  nur Vorderseiten, die Rückseite bleibt eigene Arbeit (M8).
 *
 * Keiner der Wege legt aus einem Skript fertige Karten an: Das Formulieren
 * der Rückseite ist der Teil, bei dem man lernt.
 *
 * Der Stapel entsteht erst beim Anlegen und heißt wie die Datei.
 */

import React, { useMemo, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { textAusDatei, stapelNameAus, wegVorschlagen, DATEI_ANNAHME } from "../core/dateitext.js";
import { zerlege, rateTrenner } from "../core/importer.js";
import { neuerEntwurf } from "../core/model.js";
import { inHaeppchen } from "../core/generator.js";
import { anzahl } from "../core/util.js";
import { Dialog, Knopf, Symbol, HilfeLink } from "./basis.jsx";
import { Durchsicht } from "./Einfuhr.jsx";
import KiGenerator from "./KiGenerator.jsx";

/* Ein Auszug im Entwurf soll beim Schreiben helfen, nicht das Kapitel sein. */
const AUSZUG_HOECHSTENS = 1500;
const kuerzen = (s, n) => (s.length > n ? s.slice(0, s.lastIndexOf(" ", n) > n * 0.7 ? s.lastIndexOf(" ", n) : n) + " …" : s);

export default function DateiEinfuhr({ neuerStapel, aufStapeldatei, aufFertig, aufSchliessen }) {
  const { kartenAnlegenViele, entwuerfeAnlegen } = useDaten();
  const waehler = useRef(null);
  const [gelesen, setGelesen] = useState(null);
  const [liest, setLiest] = useState(false);
  const [meldung, setMeldung] = useState("");
  const [weg, setWeg] = useState(null);
  const [tauschen, setTauschen] = useState(false);
  const [bearbeitet, setBearbeitet] = useState(null);
  const [ohne, setOhne] = useState(() => new Set());     // abgewählte Überschriften
  const [vorlage, setVorlage] = useState("");
  const [legtAn, setLegtAn] = useState(false);
  const [ki, setKi] = useState(null);                    // Stapel für den Generator

  /* Listenpunkte tragen „• “ — als Vorderseite wäre das nur im Weg. */
  const liste = useMemo(() => {
    if (!gelesen?.text) return { paare: [], zeilen: 0 };
    const text = gelesen.text.replace(/^• /gm, "");
    const spalte = rateTrenner(text);
    return { ...zerlege(text, { spalte, tauschen }), zeilen: text.split("\n").filter((z) => z.trim()).length };
  }, [gelesen, tauschen]);
  const paare = bearbeitet ?? liste.paare;
  const abschnitte = gelesen?.abschnitte || [];
  const gewaehlt = abschnitte.filter((_, i) => !ohne.has(i));

  const dateiGewaehlt = async (f) => {
    if (!f) return;
    setLiest(true); setMeldung(""); setGelesen(null);
    try {
      const e = await textAusDatei(f);
      if (e.art === "stapeldatei") { aufStapeldatei({ inhalt: e.roh, dateiname: e.dateiname }); return; }
      if (e.hinweis) { setMeldung(e.hinweis); return; }
      const text = e.text.replace(/^• /gm, "");
      const z = zerlege(text, { spalte: rateTrenner(text) });
      setGelesen(e);
      setBearbeitet(null); setOhne(new Set()); setTauschen(false); setVorlage(e.text);
      setWeg(wegVorschlagen(z.paare.length, text.split("\n").filter((x) => x.trim()).length, e.abschnitte.length));
    } catch (fehler) {
      setMeldung("Die Datei ließ sich nicht lesen (" + (fehler?.message || fehler) + ").");
    } finally {
      setLiest(false);
      if (waehler.current) waehler.current.value = "";
    }
  };

  const name = stapelNameAus(gelesen?.dateiname);

  const anlegen = async () => {
    if (legtAn) return;
    setLegtAn(true);
    try {
      if (weg === "liste") {
        const brauchbar = paare.filter((p) => (p.term || "").trim() || (p.definition || "").trim());
        if (!brauchbar.length) return;
        const s = await neuerStapel(name);
        await kartenAnlegenViele(s.id, brauchbar);
        aufFertig(s.id);
      } else if (weg === "abschnitte") {
        if (!gewaehlt.length) return;
        const s = await neuerStapel(name);
        await entwuerfeAnlegen(gewaehlt.map((a) => neuerEntwurf({
          setId: s.id, term: a.titel, quelle: kuerzen(a.text, AUSZUG_HOECHSTENS), herkunft: "datei",
        })));
        aufFertig(s.id, "/stapel/" + s.id + "/entwuerfe");
      } else if (weg === "ki") {
        const s = await neuerStapel(name);
        setKi(s.id);
      }
    } finally {
      setLegtAn(false);
    }
  };

  if (ki) {
    return <KiGenerator setId={ki} anfang={vorlage} aufSchliessen={() => aufFertig(ki)} />;
  }

  const haeppchen = weg === "ki" && vorlage.trim() ? inHaeppchen(vorlage, 3000).length : 0;
  const knopfText = weg === "liste" ? anzahl(paare.length, "Karte anlegen", "Karten anlegen")
    : weg === "abschnitte" ? anzahl(gewaehlt.length, "Entwurf anlegen", "Entwürfe anlegen")
      : "Weiter zum Sprachmodell";
  const bereit = gelesen && (weg === "liste" ? paare.length > 0
    : weg === "abschnitte" ? gewaehlt.length > 0 : vorlage.trim().length >= 40);

  const WEGE = [
    ["liste", "Als Liste", liste.paare.length > 0],
    ["abschnitte", "Überschriften als Fragen", abschnitte.length > 0],
    ["ki", "Mit Sprachmodell", true],
  ].filter(([, , da]) => da);

  return (
    <Dialog weit titel="Stapel aus einer Datei" aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" onClick={anlegen} disabled={!bereit || legtAn}>{knopfText}</Knopf>
      </>}>
      <p className="klein matt oben-0 erklaerung">
        PDF, Word, PowerPoint, Excel, OpenDocument oder Text. Anchor holt den Text heraus;
        was daraus wird, entscheidest du. Aus Fließtext entstehen keine fertigen Karten:
        Die Rückseite schreibst du selbst, dabei lernst du.
      </p>

      {/* Eine Datei darf auch hierher gezogen werden; ohne Abfangen öffnete
          der Browser sie selbst. */}
      <div className="reihe umbruch unten-12" style={{ gap: "var(--a-2)" }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); dateiGewaehlt(e.dataTransfer?.files?.[0]); }}>
        <input ref={waehler} type="file" accept={DATEI_ANNAHME} style={{ display: "none" }}
          onChange={(e) => dateiGewaehlt(e.target.files[0])} />
        <Knopf art={gelesen ? "klein" : "voll"} symbol="hinauf" disabled={liest}
          onClick={() => waehler.current?.click()}>
          {liest ? "Lese die Datei …" : gelesen ? "Andere Datei" : "Datei auswählen"}
        </Knopf>
        <HilfeLink frage="datei" titel="Wie mache ich aus einer Datei Karten?" />
        {gelesen && (
          <span className="klein matt">
            <Symbol name="haken" groesse={14} /> {gelesen.dateiname || "Datei"} · {gelesen.artName}
            {gelesen.seiten ? " · " + (gelesen.art === "pptx" || gelesen.art === "odp"
              ? anzahl(gelesen.seiten, "Folie", "Folien")
              : gelesen.art === "xlsx" ? anzahl(gelesen.seiten, "Blatt", "Blätter")
                : anzahl(gelesen.seiten, "Seite", "Seiten")) : ""}
          </span>
        )}
      </div>

      {meldung && <div className="rueckmeldung schlecht klein unten-12">{meldung}</div>}

      {gelesen && (
        <>
          <div className="klein matt unten-8">Was soll daraus werden?</div>
          <div className="reihe umbruch unten-12" style={{ gap: "var(--a-2)" }} role="radiogroup" aria-label="Lesart">
            {WEGE.map(([k, n]) => (
              <button key={k} type="button" role="radio" aria-checked={weg === k}
                className={"knopf klein" + (weg === k ? " voll" : "")} onClick={() => setWeg(k)}>{n}</button>
            ))}
          </div>

          {weg === "liste" && (
            <>
              <p className="klein matt oben-0 erklaerung">
                Je Zeile eine Karte: links die Vorderseite, rechts die Rückseite (Tabelle,
                Tabulator, Gedankenstrich, Doppelpunkt …).
                {liste.uebrig.length > 0 && " " + anzahl(liste.uebrig.length,
                  "Zeile ohne Rückseite bleibt draußen", "Zeilen ohne Rückseite bleiben draußen") + "."}
              </p>
              <label className="schalter unten-12">
                <input type="checkbox" checked={tauschen}
                  onChange={(e) => { setTauschen(e.target.checked); setBearbeitet(null); }} />
                <span>Seiten vertauschen</span>
              </label>
              <Durchsicht paare={paare} setPaare={setBearbeitet} />
            </>
          )}

          {weg === "abschnitte" && (
            <>
              <p className="klein matt oben-0 erklaerung">
                Jede Überschrift wird ein Entwurf: die Überschrift als Vorderseite (dort noch
                änderbar, etwa zu einer Frage), der Text darunter als Auszug daneben. Die
                Rückseite schreibst du in deinen eigenen Worten.
              </p>
              <div className="liste">
                {abschnitte.map((a, i) => (
                  <label key={i} className="listenzeile datei-abschnitt">
                    <input type="checkbox" checked={!ohne.has(i)}
                      onChange={() => setOhne((alt) => {
                        const neu = new Set(alt);
                        if (neu.has(i)) neu.delete(i); else neu.add(i);
                        return neu;
                      })} />
                    <span className="dehnen">
                      <span>{a.titel}</span>
                      <span className="klein blass datei-auszug">{a.text}</span>
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}

          {weg === "ki" && (
            <>
              <p className="klein matt oben-0 erklaerung">
                Das Sprachmodell schlägt Vorderseiten vor, jede mit der Stelle, auf die sie sich
                stützt. Kürze den Text vorher auf das, was du lernen willst — je kürzer, desto
                genauer die Fragen.
              </p>
              <textarea className="feld" style={{ minHeight: 170 }} value={vorlage}
                onChange={(e) => setVorlage(e.target.value)} />
              {haeppchen > 1 && (
                <div className="klein blass oben-4">
                  {vorlage.length.toLocaleString("de-DE")} Zeichen, also {haeppchen} Aufrufe nacheinander.
                </div>
              )}
            </>
          )}
        </>
      )}
    </Dialog>
  );
}
