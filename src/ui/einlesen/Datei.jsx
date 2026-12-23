/*
 * Ein Stapel aus einer Datei: PDF, Word, PowerPoint, Excel, OpenDocument, Text,
 * Webseite (gelesen in core/dateitext.js). Was daraus wird, entscheidet der
 * Mensch:
 *
 *   Liste          je Zeile Frage und Antwort, mit der üblichen Durchsicht.
 *   Überschriften  jede Überschrift ein Entwurf, der Text darunter als Auszug.
 *   Sprachmodell   der Text als Vorlage für Vorschläge (Modell.jsx).
 *
 * Kein Weg macht aus einem Skript fertige Karten: Die Antwort zu formulieren
 * ist der Teil, bei dem man lernt.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { DATEI_ANNAHME, stapelNameAus, textAusDatei, wegVorschlagen } from "../../core/dateitext.js";
import { gelesenSatz, listeLesen } from "../../core/einlesen.js";
import { fehlerSatz } from "../../core/grenzen.js";
import { neuerEntwurf } from "../../core/model.js";
import { anzahl } from "../../core/util.js";
import { HakenZeile, Knopf, Pillen } from "../basis.jsx";
import { Auskunft } from "../einstellungen/teile.jsx";
import { useSprachmodell } from "../sprachmodell.js";
import Einleseblatt, { ablegen, DateiKnopf } from "./Blatt.jsx";
import Lesart from "./Lesart.jsx";
import Modell from "./Modell.jsx";

/* Ein Auszug im Entwurf soll beim Schreiben helfen, nicht das Kapitel sein. */
const AUSZUG_HOECHSTENS = 1500;
const kuerzen = (s, n) => (s.length > n ? s.slice(0, s.lastIndexOf(" ", n) > n * 0.7 ? s.lastIndexOf(" ", n) : n) + " …" : s);
/* Listenpunkte tragen „• “; auf der Karte wäre das nur im Weg. */
const ohnePunkte = (text) => String(text || "").replace(/^• /gm, "");
const SEITEN = { pptx: ["Folie", "Folien"], odp: ["Folie", "Folien"], xlsx: ["Tabellenblatt", "Tabellenblätter"] };

export default function Datei({ neu, holen, aufAnlegen, aufStapeldatei, aufFertig, aufSchliessen }) {
  const { entwuerfeAnlegen } = useDaten();
  const mitKi = useSprachmodell();
  const [datei, setDatei] = useState(null);
  const [liest, setLiest] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const [weg, setWeg] = useState(null);
  const [wahl, setWahl] = useState({});
  const [ohne, setOhne] = useState(() => new Set());
  const [ki, setKi] = useState(false);
  const liste = useMemo(() => listeLesen(ohnePunkte(datei?.text), wahl), [datei, wahl]);
  const abschnitte = datei?.abschnitte || [];
  const gewaehlt = abschnitte.filter((_, i) => !ohne.has(i));
  const name = stapelNameAus(datei?.dateiname);

  const lesen = async (f) => {
    setLiest(true); setHinweis("");
    try {
      const e = await textAusDatei(f);
      if (e.art === "stapeldatei") { aufStapeldatei({ inhalt: e.roh, dateiname: e.dateiname }); return; }
      if (e.hinweis || !e.text) { setHinweis(e.hinweis || "In dieser Datei steht kein Text."); return; }
      const text = ohnePunkte(e.text);
      setWahl({}); setOhne(new Set()); setDatei(e);
      setWeg(wegVorschlagen(listeLesen(text).paare.length, text.split("\n").filter((z) => z.trim()).length, e.abschnitte.length));
    } catch (e) { setHinweis(fehlerSatz(e, "Diese Datei lässt sich nicht lesen. Ist sie vielleicht mit einem Passwort geschützt?")); } finally { setLiest(false); }
  };

  const entwerfen = async () => {
    const s = await holen(name);
    await entwuerfeAnlegen(gewaehlt.map((a) => neuerEntwurf({ setId: s.id, term: a.titel, quelle: kuerzen(a.text, AUSZUG_HOECHSTENS), herkunft: "datei" })));
    aufFertig(s.id, "/stapel/" + s.id + "/neu");
  };

  if (ki) return <Modell anfang={datei.text} name={name} holen={holen} aufFertig={aufFertig} aufSchliessen={aufSchliessen} />;

  const wege = datei ? [
    ...(liste.paare.length ? [{ wert: "liste", name: "Als Liste" }] : []),
    ...(abschnitte.length ? [{ wert: "abschnitte", name: "Überschriften" }] : []),
    ...(mitKi ? [{ wert: "ki", name: "Vorschläge" }] : []),
  ] : [];
  const auswahl = wege.length > 1 && <Pillen label="Was daraus wird" className="unten-16" wahl={wege} wert={weg} setzen={setWeg} />;
  const andere = <DateiKnopf annahme={DATEI_ANNAHME} disabled={liest} aufWahl={lesen}>{liest ? "Wird gelesen …" : "Andere Datei"}</DateiKnopf>;
  const woher = datei && (datei.dateiname || "Datei") + (datei.seiten ? ", " + anzahl(datei.seiten, ...(SEITEN[datei.art] || ["Seite", "Seiten"])) : "") + ". ";

  return (
    <Einleseblatt titel="Aus einer Datei" neu={neu} name={name} woher={name} aufAnlegen={aufAnlegen} aufSchliessen={aufSchliessen}
      gelesen={weg === "liste" ? liste.paare : null} aufZurueck={() => setDatei(null) || setWeg(null)}
      satz={woher + gelesenSatz(liste)} lesen={<>{auswahl}<Lesart wahl={wahl} setzen={setWahl} /></>}
      fuss={!datei ? <DateiKnopf art="voll" annahme={DATEI_ANNAHME} disabled={liest} aufWahl={lesen}>{liest ? "Wird gelesen …" : "Datei wählen"}</DateiKnopf>
        : weg === "abschnitte" ? <>{andere}<Knopf art="voll" disabled={!gewaehlt.length} onClick={entwerfen}>{anzahl(gewaehlt.length, "Frage übernehmen", "Fragen übernehmen")}</Knopf></>
          : mitKi ? <>{andere}<Knopf art="voll" onClick={() => setKi(true)}>Weiter</Knopf></> : andere}>
      {!datei ? (
        <div {...ablegen(lesen)}>
          <p className="neben">PDF, Word, PowerPoint, Excel, OpenDocument oder Text. Aus einer Tabelle oder Vokabelliste werden Karten, aus einem Skript Fragen, deren Antwort du selbst schreibst.</p>
          <Auskunft gut={false}>{hinweis}</Auskunft>
        </div>
      ) : (
        <>
          {auswahl}
          {weg === "abschnitte" ? (
            <>
              <p className="neben unten-8">{woher}Jede Überschrift wird eine Frage, der Text darunter hilft dir beim Schreiben der Antwort.</p>
              <div className="blatt-zeilen einlese-auszuege">
                {abschnitte.map((a, i) => (
                  <HakenZeile key={i} name={a.titel} unter={a.text} an={!ohne.has(i)}
                    tun={() => setOhne((alt) => { const n = new Set(alt); if (!n.delete(i)) n.add(i); return n; })} />))}
              </div>
            </>
          ) : mitKi ? <p className="neben">{woher}Das Sprachmodell schlägt Fragen zu diesem Text vor. Die Antworten schreibst du selbst.</p>
            : <p className="neben">{woher}Darin steht nur fließender Text, ohne Liste und ohne Überschriften. Daraus macht Anchor keine Karten: Schreib sie selbst, dabei lernst du am meisten.</p>}
          <Auskunft gut={false}>{hinweis}</Auskunft>
        </>)}
    </Einleseblatt>
  );
}
