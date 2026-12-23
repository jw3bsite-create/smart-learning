/*
 * Der Wegweiser: welcher Weg welche Seite zeigt. `vollbild` sind Runden und
 * Übungen — sie füllen den Bildschirm, ohne Leiste. Alles andere ist eine
 * Seite mit Leiste.
 */

import React, { Suspense, lazy } from "react";
import { useDaten } from "../core/store.jsx";
import Uebersicht from "./stapel/Uebersicht.jsx";
import Stapelseite from "./stapel/Stapelseite.jsx";
import Ordner from "./stapel/Ordner.jsx";
import Suche from "./stapel/Suche.jsx";
import StapelAmPC from "./stapel/AmPC.jsx";
import Faecher from "./faecher/Brieftasche.jsx";
import FachOrdner from "./faecher/Ordner.jsx";
import FaecherAmPC from "./faecher/AmPC.jsx";
import Startseite from "./Startseite.jsx";
import Auffanglinie from "./Auffanglinie.jsx";
import Abrufen from "../modes/Abrufen.jsx";
import { UebungsBereich } from "./ueben/bereich.js";
import { START, zurueck, zurueckZu } from "./wege.js";
import { useListenTaste, useZweiSpalten } from "./bedienung.js";

/*
 * Seiten, die man beim Start nicht braucht, kommen erst, wenn man sie
 * öffnet. Vorher lag die ganze App in einem Block von fast einem Megabyte,
 * den das Telefon bei jedem Öffnen lesen musste. Was beim Start zu sehen ist
 * — Startseite, Fächer, Stapel, Abrufen —, bleibt sofort da; der Rest liegt
 * nach dem ersten Besuch im Vorrat des Dienst-Arbeiters und ist offline
 * genauso schnell.
 */
const Bearbeiten = lazy(() => import("./bearbeiten/Bearbeiten.jsx"));
const Uebernahme = lazy(() => import("./einlesen/Uebernahme.jsx"));
const Einstellungen = lazy(() => import("./Einstellungen.jsx"));
const Fortschritt = lazy(() => import("./rueckblick/Fortschritt.jsx"));
const Papierkorb = lazy(() => import("./Papierkorb.jsx"));
const KorbLauf = lazy(() => import("./KorbLauf.jsx"));
const Mehr = lazy(() => import("./Mehr.jsx"));
const Fehlerheft = lazy(() => import("./Fehlerheft.jsx"));
const Einschaetzung = lazy(() => import("./rueckblick/Einschaetzung.jsx"));
const Auswertung = lazy(() => import("./rueckblick/Auswertung.jsx"));
const Punkte = lazy(() => import("./punkte/Punkte.jsx"));
const Hilfe = lazy(() => import("./Hilfe.jsx"));
const Fragen = lazy(() => import("../modes/Fragen.jsx"));
const NeueKarten = lazy(() => import("./neuekarten/NeueKarten.jsx"));
const Feynman = lazy(() => import("../modes/Feynman.jsx"));
const Pretest = lazy(() => import("../modes/Pretest.jsx"));
const Tutor = lazy(() => import("../modes/Tutor.jsx"));
const Tutoren = lazy(() => import("./Tutoren.jsx"));
const Erklaerungen = lazy(() => import("./Erklaerungen.jsx"));
const Pruefungen = lazy(() => import("./Pruefungen.jsx"));
const Pruefung = lazy(() => import("../modes/Pruefung.jsx"));
const Karteikarten = lazy(() => import("../modes/Karteikarten.jsx"));
const Lernen = lazy(() => import("../modes/Lernen.jsx"));
const Schreiben = lazy(() => import("../modes/Schreiben.jsx"));
const Buchstabieren = lazy(() => import("../modes/Buchstabieren.jsx"));
const Test = lazy(() => import("../modes/Test.jsx"));
const Zuordnen = lazy(() => import("../modes/Zuordnen.jsx"));
const Meteor = lazy(() => import("../modes/Meteor.jsx"));
const Thema = lazy(() => import("../modes/Thema.jsx"));
const Aufgaben = lazy(() => import("../modes/Aufgaben.jsx"));


const MODI_SEITEN = {
  karten: Karteikarten, lernen: Lernen, schreiben: Schreiben, buchstabieren: Buchstabieren, test: Test,
  zuordnen: Zuordnen, meteor: Meteor, thema: Thema, aufgaben: Aufgaben,
};

function vollbild(teile, stapel) {
  /* Das Abrufen ist der verbindliche Lernweg und bekommt die ganze Fläche. */
  if (teile[0] === "abrufen") {
    // /abrufen/<fach>/ordner/<id,id>: nur diese Ordner (core/fachordner.js)
    const start = teile.indexOf("start");
    return (<Abrufen fachId={teile[1] === "alle" ? null : teile[1] || null}
      // …/alle/faecher/<id,id>: vom Blatt am gedrückten Anker
      faecherIds={teile[2] === "faecher" && teile[3] ? teile[3].split(",") : null}
      ordnerAuswahl={teile[2] === "ordner" && teile[3] ? teile[3].split(",") : null}
      stapelAuswahl={teile[2] === "stapel" && teile[3] ? teile[3].split(",") : null}
      // …/bruecke/<schlüssel,…>: genau diese Karten (M4, core/bruecke.js)
      brueckeSchluessel={teile[2] === "bruecke" && teile[3] ? teile[3].split(",").map(decodeURIComponent) : null}
      // …/stapel/<id>/ganz: alle Karten des Stapels (nicht Fälliges als Übung)
      ganzerStapel={teile[2] === "stapel" && teile[4] === "ganz"}
      // …/start/<karte:richtung>: mit dieser Karte beginnen
      startSchluessel={start > 0 && teile[start + 1] ? decodeURIComponent(teile[start + 1]) : null}
      aufSchliessen={() => zurueck(START)} />);
  }

  /* Fragen ist ein Modus wie die anderen: ganze Fläche, eigener Kopf. Im
     Seitenrahmen stand die Logo-Leiste doppelt da und die Navigierleiste
     blieb stehen (8.12.2026). */
  if (teile[0] === "fragen") {
    return (<Fragen
      bereichArt={teile[1] === "fehler" ? "fehler" : teile[1] === "nachpruefung" ? "nachpruefung"
        : teile[1] === "haerte" ? "haerte" : teile[1] ? "fach" : "alles"}
      // /fragen/fehler/<fach|alle>/<zeitraum>: die Runde aus dem Fehlerheft
      zeitraum={teile[3]}
      bereichId={teile[1] === "fehler" ? (teile[2] && teile[2] !== "alle" ? teile[2] : null)
        : teile[1] === "nachpruefung" || teile[1] === "haerte" ? null : (teile[1] || null)}
      aufSchliessen={() => zurueck(teile[1] === "fehler" ? "/fehler" : teile[1] === "nachpruefung" ? START : "/mehr")} />);
  }

  /* Ohne Kennung ist es die Liste, eine gewöhnliche Seite (unten). */
  const eines = teile[1] && teile[1] !== "neu";
  if (teile[0] === "erklaeren" && eines) return <Feynman erklaerungId={teile[1]} aufSchliessen={() => zurueckZu("/erklaeren")} />;
  if (teile[0] === "pruefung" && eines) return <Pruefung pruefungId={teile[1]} aufSchliessen={() => zurueckZu("/pruefung")} />;
  if (teile[0] === "tutor" && eines) return <Tutor tutorSchluessel={teile[1]} aufSchliessen={() => zurueckZu("/tutor")} />;

  if (teile[0] === "vorab" && teile[1]) {
    return (<Pretest setId={teile[1]} aufSchliessen={() => zurueckZu("/stapel/" + teile[1])} />);
  }

  /* Probelauf mit einem gelöschten Stapel (ui/KorbLauf.jsx):
     /papierkorb/stapel/<id>/<modus>, beim Abrufen mit …/start/<karte>/<k>. */
  if (teile[0] === "papierkorb" && teile[1] === "stapel" && teile[3]) {
    const setId = teile[2];
    const modus = teile[3];
    const zumStapel = () => zurueckZu("/papierkorb/stapel/" + setId);
    const Modus = ["thema", "aufgaben"].includes(modus) ? null : MODI_SEITEN[modus];
    if (Modus || modus === "abrufen") {
      return (
        <KorbLauf stapelId={setId}>
          {(s) => (Modus ? <Modus setId={setId} aufSchliessen={zumStapel} /> : (
            <Abrufen fachId={s.subjectId} stapelAuswahl={[setId]}
              startSchluessel={teile[5] ? decodeURIComponent(teile[5]) : null}
              aufSchliessen={zumStapel} />))}
        </KorbLauf>);
    }
  }

  /* Eingelesenes durchsehen, in einem Stapel oder in allen. */
  if (teile[0] === "neu") return <NeueKarten />;
  if (teile[0] === "stapel" && (teile[2] === "neu" || teile[2] === "entwuerfe")) return <NeueKarten key={teile[1]} setId={teile[1]} />;

  /* Lernmodi bekommen die ganze Fläche. */
  if (teile[0] === "stapel" && teile[2] && teile[2] !== "bearbeiten") {
    const setId = teile[1];
    const modus = teile[2];
    // Nur ein Abschnitt? (ui/ueben/bereich.js)
    const bereich = teile[3]
      ? (stapel.find((s) => s.id === setId)?.abschnitte || []).find((a) => a.id === teile[3]) || null
      : null;
    const Modus = MODI_SEITEN[modus];
    if (Modus) {
      return (
        <UebungsBereich.Provider value={bereich}>
          <Modus setId={setId} aufSchliessen={() => zurueckZu("/stapel/" + setId)} />
        </UebungsBereich.Provider>);
    }
  }
  return null;
}

/** Wege, die am PC links die Liste der Stapel zeigen und rechts den offenen. */
const istStapelWeg = (teile) => !teile[0] || teile[0] === "ohnefach" || (teile[0] === "stapel" && (!teile[2] || teile[2] === "karte"));
const istFachWeg = (teile) => teile[0] === "faecher" || teile[0] === "fach";

function seite(teile, abgleichen, zwei, stapel) {
  let inhalt = <Uebersicht />;
  // /pruefung/neu/<stapel>, /pruefung/neu/fach/<fach> und /erklaeren/neu/<stapel> beginnen gleich mit dem Blatt.
  const neuAus = teile[1] === "neu" ? stapel.find((s) => s.id === teile[2]) || null : null;
  const neuFach = teile[1] === "neu" && teile[2] === "fach" ? teile[3] : null;
  if (zwei && istStapelWeg(teile))
    inhalt = <StapelAmPC setId={teile[0] === "stapel" ? teile[1] : null} zielKarte={teile[2] === "karte" ? teile[3] : null} mitFilter={teile[0] === "ohnefach" ? "ohneFach" : "alle"} />;
  else if (zwei && istFachWeg(teile)) inhalt = <FaecherAmPC fachId={teile[0] === "fach" ? teile[1] : null} ordnerId={teile[2] === "ordner" ? teile[3] : null} />;
  else if (teile[0] === "start") inhalt = <Startseite />;
  else if (teile[0] === "ohnefach") inhalt = <Uebersicht mitFilter="ohneFach" />;
  else if (teile[0] === "ordner") inhalt = <Ordner ordnerId={teile[1] || null} />;
  else if (teile[0] === "suche") inhalt = <Suche begriff={decodeURIComponent(teile[1] || "")} />;
  else if (teile[0] === "stapel" && teile[2] === "bearbeiten") inhalt = <Bearbeiten setId={teile[1]} zielKarte={teile[3] || null} />;
  else if (teile[0] === "stapel" && teile[1]) inhalt = <Stapelseite key={teile[1]} setId={teile[1]} zielKarte={teile[2] === "karte" ? teile[3] : null} />;
  else if (teile[0] === "einstellungen")
    inhalt = <Einstellungen teil={teile[1] || null} aufAbgleich={() => abgleichen(false)} />;
  else if (teile[0] === "mehr") inhalt = <Mehr />;
  else if (teile[0] === "statistik") inhalt = <Fortschritt />;
  else if (teile[0] === "papierkorb") inhalt = <Papierkorb art={teile[1] || null} kennung={teile[2] || null} />;
  else if (teile[0] === "fach" && teile[2] === "ordner") inhalt = <FachOrdner fachId={teile[1]} ordnerId={teile[3]} />;
  /* Liste und Fach sind eine Seite: Die Karte wächst zur Seite. */
  else if (teile[0] === "faecher" || teile[0] === "fach") inhalt = <Faecher fachId={teile[0] === "fach" ? teile[1] : null} />;
  else if (teile[0] === "erklaeren") inhalt = <Erklaerungen vorgabe={neuAus} />;
  else if (teile[0] === "pruefung")
    inhalt = <Pruefungen vorgabe={neuFach ? { subjectId: neuFach } : neuAus} zurueckNach={neuFach ? "/fach/" + neuFach : neuAus ? "/stapel/" + neuAus.id : "/mehr"} />;
  else if (teile[0] === "tutor") inhalt = <Tutoren />;
  else if (teile[0] === "kalibrierung") inhalt = <Einschaetzung />;
  else if (teile[0] === "auswertung") inhalt = <Auswertung />;
  else if (teile[0] === "fehler") inhalt = <Fehlerheft fachId={teile[1] || null} />;
  else if (teile[0] === "punkte") inhalt = <Punkte fachId={teile[1] === "fach" ? teile[2] : null} />;
  else if (teile[0] === "hilfe") inhalt = <Hilfe frage={teile[1] || null} />;
  // Vom Quizlet-Knopf: die Karten stehen im Weg (core/quizletknopf.js).
  else if (teile[0] === "quizlet") inhalt = <Uebernahme daten={teile[1] || ""} />;

  return inhalt;
}

/** Ist dieser Weg eine Runde oder Übung, also ohne Leiste? */
export const istVollbild = (teile, stapel) => vollbild(teile, stapel) !== null;

export default function Wegweiser({ weg, teile, abgleichen }) {
  const { stapel } = useDaten();
  const zwei = useZweiSpalten();
  useListenTaste(zwei && (istStapelWeg(teile) || (teile[0] === "fach" && Boolean(teile[1]))));
  /* Die Startkarte gehört nicht zum Ort: Das Abrufen nimmt sie nach dem
     Beginn aus der Adresse, und die Runde soll dabei weiterlaufen. */
  const ort = istFachWeg(teile) && (zwei || teile[2] !== "ordner") ? "/faecher"
    : teile[0] === "punkte" ? "/punkte" : zwei && istStapelWeg(teile) ? "/stapel" : weg.replace(/^(\/abrufen\/.+)\/start\/.*$/, "$1");
  const lernen = vollbild(teile, stapel);
  /* Jede Seite in ihrer eigenen Auffanglinie. Der Schlüssel ist der Weg:
     Wer nach einem Absturz woandershin geht, bekommt eine frische Hülle. */
  const gefangen = (
    <Auffanglinie bereich key={ort}>
      <Suspense fallback={<div className="mitte seite-laedt" aria-busy="true"><p className="neben" style={{ paddingTop: "40vh", textAlign: "center" }}>Einen Augenblick …</p></div>}>
        {lernen || seite(teile, abgleichen, zwei, stapel)}
      </Suspense>
    </Auffanglinie>
  );
  return lernen ? gefangen : <main className="buehne">{gefangen}</main>;
}
