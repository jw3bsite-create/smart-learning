/*
 * Erstellen — ein Blatt von unten mit allem, was man neu anlegen kann
 * (Wunsch des Nutzers, 26.11.2026: „Erstellen und Lernen sind das Wichtigste“).
 *
 * Erreichbar je nach Einstellung über den runden +-Knopf über der
 * Navigierleiste oder über „Erstellen“ in der Navigierleiste selbst
 * (Fächer und Stapel dann vereint). Steht man in einem Fach, ist es
 * vorausgewählt — so entstehen keine Stapel ohne Fach aus Versehen.
 *
 * Aufbau seit dem 3.12.2026 (Wunsch des Nutzers): Neuer Stapel, Ordner,
 * Klausur, Fach. „Neuer Stapel“ fragt danach, woraus — „Selbst schreiben“
 * steht hervorgehoben oben, darunter Bild, Text, Quizlet. Ordner bekommen
 * gleich ein Fach (core/fachordner.js: ein Ordner mit `subjectId`).
 *
 * „Aus Datei“ (6.12.2026) legt den Stapel erst beim Anlegen an, benannt
 * nach der Datei; eine Stapeldatei geht weiter an deren eigenen Dialog.
 */

import React, { lazy, Suspense, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { gehe } from "../App.jsx";
import { Dialog, Sinnbild, Symbol, FachPunkt, Knopf } from "./basis.jsx";
import { TextEinfuhr, BildEinfuhr, QuizletEinfuhr } from "./Einfuhr.jsx";
import StapeldateiEinfuhr from "./Stapeldatei.jsx";
import { NeuesFach } from "./Faecher.jsx";
import { KlausurDialog, klausurSpeichern } from "./Klausuren.jsx";

/* Erst bei Bedarf: Der Dialog bringt den Generator und das Lesen der Formate mit. */
const DateiEinfuhr = lazy(() => import("./DateiEinfuhr.jsx"));

function Zeile({ symbol, ton, titel, text, onClick, hervor = false }) {
  return (
    <button type="button" className={"listenzeile erstellen-zeile" + (hervor ? " hervor" : "")} onClick={onClick}>
      <Sinnbild name={symbol} ton={ton} />
      <span className="dehnen">
        <span>{titel}</span>
        {text && <span className="klein blass" style={{ display: "block" }}>{text}</span>}
      </span>
      <Symbol name="weiter" groesse={16} className="blass" />
    </button>
  );
}

export default function ErstellenBlatt({ fachId = null, aufSchliessen }) {
  const { faecher, fachVon, stapelAnlegen, stapelAendern, fachAendern, ordnerAnlegen } = useDaten();
  const fach = fachId ? fachVon(fachId) : null;
  const [schritt, setSchritt] = useState(null);   // null | "stapel" | "ordner" | "klausur" | "fach"
  const [ordnerName, setOrdnerName] = useState("");
  const [ordnerFach, setOrdnerFach] = useState(fachId);
  const offeneFaecher = faecher.filter((f) => !f.deleted);
  const [einfuhr, setEinfuhr] = useState(null);   // { art, setId }
  const [klausurFach, setKlausurFach] = useState(null);

  const neuerStapel = async (name = "Neuer Stapel") => {
    const s = await stapelAnlegen(name, null);
    if (fachId) await stapelAendern(s.id, { subjectId: fachId });
    return s;
  };

  const leer = async () => { const s = await neuerStapel(); aufSchliessen(); gehe("/stapel/" + s.id + "/bearbeiten"); };
  const aus = async (art) => {
    if (art === "datei") { setEinfuhr({ art }); return; }
    const s = await neuerStapel(); setEinfuhr({ art, setId: s.id });
  };
  const einfuhrFertig = () => { const id = einfuhr.setId; setEinfuhr(null); aufSchliessen(); gehe("/stapel/" + id); };

  /* Ein Ordner im Fach steht auf dessen Seite; ohne Fach im Ordnerbaum. */
  const ordnerAnlegenUndOeffnen = async (e) => {
    e?.preventDefault();
    const o = await ordnerAnlegen(ordnerName.trim() || "Neuer Ordner", null, ordnerFach || null);
    aufSchliessen();
    gehe(ordnerFach ? "/fach/" + ordnerFach : "/ordner/" + o.id);
  };

  if (einfuhr?.art === "datei") {
    return (
      <Suspense fallback={null}>
        <DateiEinfuhr neuerStapel={neuerStapel} aufSchliessen={aufSchliessen}
          aufStapeldatei={(anfang) => setEinfuhr({ art: "stapeldatei", anfang })}
          aufFertig={(id, weg) => { setEinfuhr(null); aufSchliessen(); gehe(weg || "/stapel/" + id); }} />
      </Suspense>
    );
  }
  if (einfuhr?.art === "stapeldatei") {
    return <StapeldateiEinfuhr fachId={fachId} anfang={einfuhr.anfang} aufSchliessen={aufSchliessen} />;
  }
  if (einfuhr) {
    const Teil = { text: TextEinfuhr, bild: BildEinfuhr, quizlet: QuizletEinfuhr }[einfuhr.art];
    return <Teil setId={einfuhr.setId} aufSchliessen={einfuhrFertig} />;
  }
  if (schritt === "fach") return <NeuesFach aufSchliessen={aufSchliessen} />;
  if (klausurFach) {
    return (
      <KlausurDialog fach={klausurFach} klausur={null}
        aufSpeichern={(k) => klausurSpeichern(klausurFach, k, fachAendern)}
        aufSchliessen={() => { setKlausurFach(null); aufSchliessen(); }} />
    );
  }

  return (
    <Dialog titel={fach ? "Erstellen in " + fach.name : "Erstellen"} aufSchliessen={aufSchliessen}>
      {!schritt && (
        <div className="liste">
          <Zeile symbol="stapel" ton="lila" titel="Neuer Stapel" text="selbst, aus Datei, Bild, Text oder Quizlet"
            onClick={() => setSchritt("stapel")} />
          <Zeile symbol="ordner" ton="gruen" titel="Ordner" text={fach ? "in " + fach.name : "einem Fach zuordnen"}
            onClick={() => setSchritt("ordner")} />
          <Zeile symbol="papier" ton="rot" titel="Klausur" text={fach ? "in " + fach.name : "Fach wählen"}
            onClick={() => (fach ? setKlausurFach(fach) : setSchritt("klausur"))} />
          <Zeile symbol="buch" ton="gruen" titel="Fach" onClick={() => setSchritt("fach")} />
        </div>
      )}

      {schritt === "stapel" && (
        <>
          <div className="klein matt unten-8">Woraus?</div>
          <div className="liste">
            <Zeile hervor symbol="schreiben" ton="lila" titel="Selbst schreiben" text="leer, Karten von Hand" onClick={leer} />
            <Zeile symbol="papier" ton="gelb" titel="Aus Datei" text="PDF, Word, PowerPoint, Excel, Text" onClick={() => aus("datei")} />
            <Zeile symbol="kamera" ton="orange" titel="Aus Bild" text="Foto eines Arbeitsblatts" onClick={() => aus("bild")} />
            <Zeile symbol="hinauf" ton="tuerkis" titel="Aus Text oder Liste" text="einfügen, auch aus Word oder einer Tabelle" onClick={() => aus("text")} />
            <Zeile symbol="stapel" ton="blau" titel="Aus Quizlet" onClick={() => aus("quizlet")} />
          </div>
        </>
      )}

      {schritt === "ordner" && (
        <form onSubmit={ordnerAnlegenUndOeffnen}>
          <label className="beschriftung" htmlFor="neuer-ordner">Name</label>
          <input id="neuer-ordner" className="feld unten-16" autoFocus value={ordnerName}
            placeholder="Neuer Ordner" onChange={(e) => setOrdnerName(e.target.value)} />
          <div className="klein matt unten-8">In welches Fach?</div>
          <div className="liste unten-16" role="radiogroup" aria-label="Fach des Ordners">
            {offeneFaecher.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={ordnerFach === f.id}
                className={"listenzeile" + (ordnerFach === f.id ? " gewaehlt" : "")}
                onClick={() => setOrdnerFach(f.id)}>
                <FachPunkt farbe={f.farbe} />
                <span className="dehnen">{f.name}</span>
                {ordnerFach === f.id && <Symbol name="haken" groesse={16} />}
              </button>
            ))}
            <button type="button" role="radio" aria-checked={!ordnerFach}
              className={"listenzeile" + (!ordnerFach ? " gewaehlt" : "")} onClick={() => setOrdnerFach(null)}>
              <Sinnbild name="ordner" ton="grau" />
              <span className="dehnen">Ohne Fach</span>
              {!ordnerFach && <Symbol name="haken" groesse={16} />}
            </button>
          </div>
          <Knopf art="voll" type="submit">Ordner anlegen</Knopf>
        </form>
      )}

      {schritt === "klausur" && (
        <>
          <div className="klein matt unten-8">Für welches Fach?</div>
          <div className="liste">
            {offeneFaecher.map((f) => (
              <button key={f.id} type="button" className="listenzeile" onClick={() => setKlausurFach(f)}>
                <FachPunkt farbe={f.farbe} />
                <span className="dehnen">{f.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
}
