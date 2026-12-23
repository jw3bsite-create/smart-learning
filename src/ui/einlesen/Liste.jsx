/*
 * Karten aus einer Liste: eingefügter Text, oder ein Stapel aus Quizlet
 * (`quizlet`). Quizlet gibt seine Karten nicht über einen Link heraus; darum
 * stehen dort die Wege, auf denen sie herüberkommen (QuizletWege.jsx).
 */

import React, { useMemo, useState } from "react";
import { gelesenSatz, listeLesen } from "../../core/einlesen.js";
import { fehlerSatz } from "../../core/grenzen.js";
import { dateiLesen } from "../../core/quizletdatei.js";
import { anzahl } from "../../core/util.js";
import { Knopf, useMerker } from "../basis.jsx";
import { Auskunft } from "../einstellungen/teile.jsx";
import Einleseblatt, { ablegen, DateiKnopf } from "./Blatt.jsx";
import Lesart from "./Lesart.jsx";
import QuizletWege from "./QuizletWege.jsx";

const ANNAHME = ".pdf,.webarchive,.html,.htm,.mhtml,.mht,.txt,.csv,.tsv,application/pdf,text/html,text/plain,text/csv";

export default function Liste({ quizlet = false, neu, aufAnlegen, aufSchliessen }) {
  const [text, setText] = useState("");
  const [wahl, setWahl] = useState({});
  const [durchsicht, setDurchsicht] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const [ausDatei, setAusDatei] = useState("");
  const [liest, setLiest] = useState(false);
  const [weg, setWeg] = useMerker("quizletWegWahl", "datei");
  const g = useMemo(() => listeLesen(text, wahl), [text, wahl]);
  const mitDatei = quizlet && weg === "datei";

  /* Was ganz hereinkommt (Datei, Zwischenablage), geht gleich zur Durchsicht. */
  const nimm = (neuer, { woher = "", gleich = false } = {}) => {
    setText(neuer); setWahl({}); setHinweis(""); setAusDatei(woher);
    if (gleich && listeLesen(neuer).paare.length) setDurchsicht(true);
  };
  const datei = async (f) => {
    setLiest(true); setHinweis("");
    try {
      const e = await dateiLesen(f);
      if (e.hinweis) setHinweis(e.hinweis); else nimm(e.text, { woher: e.art === "text" ? "" : f.name, gleich: true });
    } catch (e) { setHinweis(fehlerSatz(e, "Diese Datei lässt sich nicht lesen.")); } finally { setLiest(false); }
  };
  const einfuegen = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim()) nimm(t, { gleich: true }); else setHinweis("In der Zwischenablage ist nichts.");
    } catch { setHinweis("Das Einfügen ist hier gesperrt. Halte das Feld unten gedrückt und wähle Einsetzen."); }
  };

  const lesart = <Lesart wahl={wahl} setzen={setWahl} />;
  return (
    <Einleseblatt titel={quizlet ? "Aus Quizlet" : "Aus Text oder Liste"} woher={quizlet ? "quizlet" : "text"} neu={neu} aufAnlegen={aufAnlegen} aufSchliessen={aufSchliessen}
      gelesen={durchsicht ? g.paare : null} aufZurueck={() => setDurchsicht(false)}
      satz={ausDatei ? "Gelesen aus " + ausDatei + "." : gelesenSatz(g)} lesen={ausDatei ? null : lesart}
      fuss={g.paare.length ? <Knopf art="voll" onClick={() => setDurchsicht(true)}>Weiter mit {anzahl(g.paare.length, "Karte", "Karten")}</Knopf>
        : mitDatei ? <DateiKnopf art="voll" annahme={ANNAHME} disabled={liest} aufWahl={datei}>{liest ? "Wird gelesen …" : "Datei wählen"}</DateiKnopf>
          : <Knopf art="voll" onClick={einfuegen}>Einfügen</Knopf>}>
      <div {...(quizlet ? ablegen(datei) : {})}>
        {quizlet ? <QuizletWege weg={weg} setWeg={setWeg} />
          : <p className="neben unten-16">Je Zeile eine Karte: erst die Frage, dann ein Tabulator, Komma oder Gedankenstrich, dann die Antwort.</p>}
        <textarea className="feld einlese-feld" value={text} spellCheck={false} aria-label="Text der Karten"
          placeholder={quizlet ? "Oder den Text hier einfügen" : "la casa, das Haus\nel perro, der Hund"} onChange={(e) => nimm(e.target.value)} />
        <Auskunft gut={false}>{hinweis}</Auskunft>
        {g.art === "link" && (
          <Auskunft>Das ist nur der Link. Die Karten gibt Quizlet nur dir in deinem Browser: Öffne den Stapel und hol sie auf einem der Wege{quizlet ? " oben" : " unter „Aus Quizlet“"}.
            <div className="oben-12"><Knopf art="klein" symbol="teilen" onClick={() => window.open(g.link, "_blank", "noopener")}>Bei Quizlet öffnen</Knopf></div></Auskunft>)}
        {/* Der Weg zum Blatt bleibt stehen, auch wenn dort gerade die richtige Lesart gefunden wurde: Es hängt daran. */}
        {text.trim() && g.art !== "link" && <>{!g.paare.length && <Auskunft gut={false}>Daraus werden noch keine Karten.</Auskunft>}{lesart}</>}
      </div>
    </Einleseblatt>
  );
}
