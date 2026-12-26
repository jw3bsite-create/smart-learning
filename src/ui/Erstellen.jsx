/*
 * Erstellen: ein Blatt mit allem, was man neu anlegen kann. Das Plus bei
 * Fächern, Stapeln und Karten öffnet es, ebenso Alt+E.
 *
 * Es weiß, wo man steht: Im Fach ist das Fach vorausgewählt, im Ordner
 * landet der Stapel dort, auf einer Stapelseite geht es gleich um neue
 * Karten für diesen Stapel. Im Editor (`imEditor`) bleibt man nach dem Einlesen
 * dort.
 *
 * Beim Einlesen entsteht der Stapel erst mit den Karten; wer abbricht, hinterlässt
 * keinen leeren. Der erste Start öffnet es gleich beim Mitbringen (`anfang`) und legt
 * mit `vorher` erst die Fächer an, sobald wirklich ein Stapel entsteht.
 */

import React, { Suspense, useState } from "react";
import { spaeter } from "./spaeter.js";
import { useDaten } from "../core/store.jsx";
import { gehe } from "./wege.js";
import { Dialog, HakenZeile, Symbol, Knopf } from "./basis.jsx";
import { useSprachmodell } from "./sprachmodell.js";
import NeuesFach from "./faecher/NeuesFach.jsx";
import { KlausurDialog, klausurSpeichern } from "./faecher/Klausuren.jsx";

/* Erst bei Bedarf: Diese Blätter bringen viel mit. */
const Datei = spaeter(() => import("./einlesen/Datei.jsx"));
const Diagramm = spaeter(() => import("./Diagramm.jsx"));
const Foto = spaeter(() => import("./einlesen/Foto.jsx"));
const Liste = spaeter(() => import("./einlesen/Liste.jsx"));
const Modell = spaeter(() => import("./einlesen/Modell.jsx"));
const Stapeldatei = spaeter(() => import("./einlesen/Stapeldatei.jsx"));

function Weg({ symbol, name, zusatz, tun }) {
  return (
    <button type="button" onClick={tun}><Symbol name={symbol} groesse={24} />
      <span className="dehnen">{name}{zusatz && <span className="zeile-unter">{zusatz}</span>}</span></button>
  );
}

export default function ErstellenBlatt({ fachId = null, ordnerId = null, setId = null, imEditor = false, anfang = null, vorher = null, aufSchliessen }) {
  const { faecher, fachVon, stapelAnlegen, stapelAendern, fachAendern, ordnerAnlegen, karteAnlegen, kartenAnlegenViele } = useDaten();
  const mitKi = useSprachmodell();
  const fach = fachId ? fachVon(fachId) : null;
  const [schritt, setSchritt] = useState(setId ? "karten" : anfang);   // null | "stapel" | "mitbringen" | "karten" | "ordner" | "klausur" | "fach"
  const [ordnerName, setOrdnerName] = useState("");
  const [ordnerFach, setOrdnerFach] = useState(fachId);
  const [einfuhr, setEinfuhr] = useState(null);   // { art, anfang }
  const [klausurFach, setKlausurFach] = useState(null);

  const neuerStapel = async (name = "Neuer Stapel") => {
    const fachDazu = fachId || (await vorher?.()) || null;
    const s = await stapelAnlegen(name, ordnerId);
    if (fachDazu) await stapelAendern(s.id, { subjectId: fachDazu });
    return s;
  };
  const zu = (weg) => { aufSchliessen(); gehe(weg); };
  const schreiben = async () => {
    if (setId) { const k = await karteAnlegen(setId, "", ""); zu("/stapel/" + setId + "/bearbeiten/" + k.id); return; }
    const s = await neuerStapel();
    zu("/stapel/" + s.id + "/bearbeiten");
  };
  const aus = (art) => () => setEinfuhr({ art });

  if (einfuhr) {
    /* Der Stapel entsteht erst, wenn wirklich Karten hineinkommen. */
    const holen = async (name) => (setId ? { id: setId } : neuerStapel(name));
    const fertig = (id, weg) => (imEditor && !weg ? aufSchliessen() : zu(weg || "/stapel/" + id));
    const rest = { neu: !setId, setId, holen, aufSchliessen, aufFertig: fertig,
      aufAnlegen: async (paare, name, woher) => { const s = await holen(name); await kartenAnlegenViele(s.id, paare, { woher }); fertig(s.id); } };
    const { art } = einfuhr;
    return (
      <Suspense fallback={null}>
        {art === "stapeldatei" ? <Stapeldatei fachId={fachId} ordnerId={ordnerId} anfang={einfuhr.anfang} aufSchliessen={aufSchliessen} />
          : art === "datei" ? <Datei {...rest} aufStapeldatei={(anfang) => setEinfuhr({ art: "stapeldatei", anfang })} />
            : art === "foto" ? <Foto {...rest} />
              : art === "modell" ? <Modell {...rest} />
                : art === "diagramm" ? <Diagramm setId={setId} aufSchliessen={() => (imEditor ? aufSchliessen() : zu("/stapel/" + setId))} />
                  : <Liste {...rest} key={art} quizlet={art === "quizlet"} />}
      </Suspense>);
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
          {schritt !== "mitbringen" && <Weg symbol="stift" name="Selbst schreiben" tun={schreiben} />}
          <Weg symbol="papier" name="Aus einer Datei" zusatz="PDF, Word, PowerPoint, Excel, Text" tun={aus("datei")} />
          <Weg symbol="kamera" name="Aus einem Foto" tun={aus("foto")} />
          <Weg symbol="hinauf" name="Aus Text oder Liste" tun={aus("text")} />
          <Weg symbol="stapel" name="Aus Quizlet" tun={aus("quizlet")} />
          {mitKi && <Weg symbol="sprechblase" name="Vorschläge vom Sprachmodell" zusatz="Fragen aus deinem Text, die Antwort schreibst du" tun={aus("modell")} />}
          {setId && <Weg symbol="ziel" name="Ein Bild beschriften" zusatz="Jede Beschriftung wird eine Karte" tun={aus("diagramm")} />}
          {!setId && <Weg symbol="herunter" name="Stapeldatei" zusatz="Von jemandem, der Anchor nutzt, oder aus dem Chat" tun={aus("stapeldatei")} />}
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
