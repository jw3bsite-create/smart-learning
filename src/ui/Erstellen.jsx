/*
 * Erstellen: ein Blatt mit allem, was man neu anlegen kann. Das Plus bei
 * Fächern, Stapeln und Karten öffnet es, ebenso Alt+E.
 *
 * Es weiß, wo man steht: Im Fach ist das Fach vorausgewählt, im Ordner
 * landet der Stapel dort, auf einer Stapelseite geht es gleich um neue
 * Karten für diesen Stapel. Im Editor (`imEditor`) bleibt man nach dem Einlesen
 * dort.
 *
 * Aus einer Datei entsteht der Stapel erst beim Anlegen und heißt wie sie;
 * eine Stapeldatei geht weiter an ihren eigenen Dialog.
 */

import React, { lazy, Suspense, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { gehe } from "./wege.js";
import { Dialog, HakenZeile, Symbol, Knopf } from "./basis.jsx";
import { TextEinfuhr, BildEinfuhr, QuizletEinfuhr } from "./Einfuhr.jsx";
import StapeldateiEinfuhr from "./Stapeldatei.jsx";
import NeuesFach from "./faecher/NeuesFach.jsx";
import { KlausurDialog, klausurSpeichern } from "./faecher/Klausuren.jsx";

/* Erst bei Bedarf: Diese Dialoge bringen viel mit. */
const DateiEinfuhr = lazy(() => import("./DateiEinfuhr.jsx"));
const DiagrammDialog = lazy(() => import("./Diagramm.jsx"));

function Weg({ symbol, name, zusatz, tun }) {
  return (
    <button type="button" onClick={tun}><Symbol name={symbol} groesse={24} />
      <span className="dehnen">{name}{zusatz && <span className="zeile-unter">{zusatz}</span>}</span></button>
  );
}

export default function ErstellenBlatt({ fachId = null, ordnerId = null, setId = null, imEditor = false, aufSchliessen }) {
  const { faecher, fachVon, stapelAnlegen, stapelAendern, fachAendern, ordnerAnlegen, karteAnlegen } = useDaten();
  const fach = fachId ? fachVon(fachId) : null;
  const [schritt, setSchritt] = useState(setId ? "karten" : null);   // null | "stapel" | "karten" | "ordner" | "klausur" | "fach"
  const [ordnerName, setOrdnerName] = useState("");
  const [ordnerFach, setOrdnerFach] = useState(fachId);
  const [einfuhr, setEinfuhr] = useState(null);   // { art, setId }
  const [klausurFach, setKlausurFach] = useState(null);

  const neuerStapel = async (name = "Neuer Stapel") => {
    const s = await stapelAnlegen(name, ordnerId);
    if (fachId) await stapelAendern(s.id, { subjectId: fachId });
    return s;
  };
  const zu = (weg) => { aufSchliessen(); gehe(weg); };
  const schreiben = async () => {
    if (setId) { const k = await karteAnlegen(setId, "", ""); zu("/stapel/" + setId + "/bearbeiten/" + k.id); return; }
    const s = await neuerStapel();
    zu("/stapel/" + s.id + "/bearbeiten");
  };
  const aus = (art) => async () => setEinfuhr({ art, setId: setId || (art === "datei" ? null : (await neuerStapel()).id) });

  if (einfuhr?.art === "datei") {
    return (
      <Suspense fallback={null}>
        <DateiEinfuhr neuerStapel={setId ? async () => ({ id: setId }) : neuerStapel} aufSchliessen={aufSchliessen}
          aufStapeldatei={(anfang) => setEinfuhr({ art: "stapeldatei", anfang })}
          aufFertig={(id, weg) => (imEditor && !weg ? aufSchliessen() : zu(weg || "/stapel/" + id))} />
      </Suspense>);
  }
  if (einfuhr?.art === "stapeldatei") return <StapeldateiEinfuhr fachId={fachId} ordnerId={ordnerId} anfang={einfuhr.anfang} aufSchliessen={aufSchliessen} />;
  if (einfuhr) {
    const Teil = { text: TextEinfuhr, bild: BildEinfuhr, quizlet: QuizletEinfuhr, diagramm: DiagrammDialog }[einfuhr.art];
    return <Suspense fallback={null}><Teil setId={einfuhr.setId} aufSchliessen={() => (imEditor ? aufSchliessen() : zu("/stapel/" + einfuhr.setId))} /></Suspense>;
  }
  if (schritt === "fach") return <NeuesFach aufSchliessen={aufSchliessen} />;
  if (klausurFach) {
    return (
      <KlausurDialog fach={klausurFach} klausur={null} aufSpeichern={(k) => klausurSpeichern(klausurFach, k, fachAendern)}
        aufSchliessen={() => { setKlausurFach(null); aufSchliessen(); }} />);
  }

  const Fachwahl = ({ wert, setzen, ohne }) => [...faecher, ...(ohne ? [{ id: null, name: "Ohne Fach" }] : [])].map((f) => (
    <HakenZeile key={f.id || "ohne"} name={f.name} an={wert === f.id} tun={() => setzen(f)} />));

  if (schritt === "ordner") {
    /* Ein Ordner im Fach steht auf dessen Seite, ohne Fach bei den Stapeln.
       Aus einem Ordner heraus liegt der neue darin. */
    const anlegen = async (e) => {
      e.preventDefault();
      const o = await ordnerAnlegen(ordnerName.trim() || "Neuer Ordner", (ordnerFach || null) === (fachId || null) ? ordnerId : null, ordnerFach || null);
      zu((ordnerFach ? "/fach/" + ordnerFach : "") + "/ordner/" + o.id);
    };
    return (
      <Dialog titel="Neuer Ordner" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={anlegen}>Anlegen</Knopf>}>
        <form onSubmit={anlegen}><input className="feld unten-12" autoFocus value={ordnerName} placeholder="Name" aria-label="Name des Ordners" onChange={(e) => setOrdnerName(e.target.value)} /></form>
        <div className="blatt-zeilen"><Fachwahl wert={ordnerFach} setzen={(f) => setOrdnerFach(f.id)} ohne /></div>
      </Dialog>);
  }
  if (schritt === "klausur") {
    return (
      <Dialog titel="In welchem Fach?" aufSchliessen={aufSchliessen}>
        {faecher.length ? <div className="blatt-zeilen"><Fachwahl setzen={setKlausurFach} /></div> : <p className="neben unten-16">Leg zuerst ein Fach an.</p>}
      </Dialog>);
  }
  if (schritt) {
    return (
      <Dialog titel={setId ? "Neue Karten" : "Neuer Stapel"} aufSchliessen={aufSchliessen}>
        <div className="blatt-zeilen">
          <Weg symbol="stift" name="Selbst schreiben" tun={schreiben} />
          <Weg symbol="papier" name="Aus einer Datei" zusatz="PDF, Word, PowerPoint, Excel, Text" tun={aus("datei")} />
          <Weg symbol="kamera" name="Aus einem Foto" tun={aus("bild")} />
          <Weg symbol="hinauf" name="Aus Text oder Liste" tun={aus("text")} />
          <Weg symbol="stapel" name="Aus Quizlet" tun={aus("quizlet")} />
          {setId && <Weg symbol="ziel" name="Ein Bild beschriften" zusatz="Jede Beschriftung wird eine Karte" tun={aus("diagramm")} />}
          {!setId && <Weg symbol="herunter" name="Stapeldatei" zusatz="Von jemandem, der Anchor nutzt, oder aus dem Chat" tun={async () => setEinfuhr({ art: "stapeldatei" })} />}
        </div>
      </Dialog>);
  }
  return (
    <Dialog titel={fach ? "Neu in " + fach.name : "Neu"} aufSchliessen={aufSchliessen}>
      <div className="blatt-zeilen">
        <Weg symbol="stapel" name="Stapel" tun={() => setSchritt("stapel")} />
        <Weg symbol="ordner" name="Ordner" tun={() => setSchritt("ordner")} />
        <Weg symbol="kalender" name="Klausur" tun={() => (fach ? setKlausurFach(fach) : setSchritt("klausur"))} />
        <Weg symbol="buch" name="Fach" tun={() => setSchritt("fach")} />
      </div>
    </Dialog>
  );
}
