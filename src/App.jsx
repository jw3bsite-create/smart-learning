/*
 * Das Gerüst: Aussehen, Wegweiser, Leiste und was im Hintergrund läuft.
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "./core/store.jsx";
import { anwenden } from "./core/aussehen.js";
import { maustastenEinrichten } from "./core/maustasten.js";
import { useTastatur } from "./ui/basis.jsx";
import { gehe, useWeg } from "./ui/wege.js";
import { useHintergrund } from "./ui/hintergrund.js";
import Wegweiser, { istVollbild } from "./ui/Wegweiser.jsx";
import { useZweiSpalten } from "./ui/bedienung.js";
import Leiste, { Fortsetzen } from "./ui/Leiste.jsx";
import ErstellenBlatt from "./ui/Erstellen.jsx";
import Zeitmesser from "./ui/Zeitmesser.jsx";
import { Ladefehler, Hinweise } from "./ui/Meldungen.jsx";
import RueckfragenWurzel from "./ui/Rueckfragen.jsx";

/** Das Aussehen an die Wurzel hängen und beim Wechsel von Hell und Dunkel mitgehen. */
function useAussehen(einstellungen) {
  useEffect(() => {
    const wurzel = document.documentElement;
    const setzen = () => anwenden(wurzel, einstellungen);
    setzen();
    if (einstellungen.helligkeit !== "auto") return undefined;
    const beobachter = window.matchMedia("(prefers-color-scheme: dark)");
    beobachter.addEventListener("change", setzen);
    return () => beobachter.removeEventListener("change", setzen);
  }, [einstellungen]);
}

/** Das Erstellen-Blatt mit seinen Kürzeln: Alt+E öffnet es, Alt+N legt gleich einen leeren Stapel an. */
function Erstellen({ teile, weg }) {
  const { stapelAnlegen, stapelAendern } = useDaten();
  const [offen, setOffen] = useState(false);
  useEffect(() => { setOffen(false); }, [weg]);
  useEffect(() => {
    const auf = (e) => setOffen(e.detail?.neu ? "neu" : "hier");
    window.addEventListener("anchor:erstellen", auf);
    return () => window.removeEventListener("anchor:erstellen", auf);
  }, []);
  const setHier = teile[0] === "stapel" ? teile[1] : null;
  const ordnerHier = teile[0] === "ordner" ? teile[1] || null : teile[0] === "fach" && teile[2] === "ordner" ? teile[3] : null;
  const fachHier = teile[0] === "fach" ? teile[1] : null;
  /* Auch aus einem Feld heraus, nie in Dialogen (useTastatur). Geprüft wird
     `code`, weil Alt am Mac ein anderes Zeichen liefert. */
  const alt = (e) => e.altKey && !e.ctrlKey && !e.metaKey;
  useTastatur({
    KeyN: { auchBeimTippen: true, wenn: alt, fn: async () => {
      const s = await stapelAnlegen("Neuer Stapel", ordnerHier);
      if (fachHier) await stapelAendern(s.id, { subjectId: fachHier });
      gehe("/stapel/" + s.id + "/bearbeiten");
    } },
    KeyE: { auchBeimTippen: true, wenn: alt, fn: () => setOffen("hier") },
  });
  return offen ? <ErstellenBlatt fachId={fachHier} ordnerId={ordnerHier} setId={offen === "neu" ? null : setHier} aufSchliessen={() => setOffen(false)} /> : null;
}

/* Diese Seiten kommen mit den Antworten der letzten Wochen aus. Alle anderen
   rechnen mit der ganzen Historie und warten, bis sie da ist (core/bestand.js). */
const OHNE_VERLAUF = new Set(["start", "abrufen", "faecher", "fach"]);
const kommtOhneAus = (teile, zwei) => OHNE_VERLAUF.has(teile[0]) || (!zwei && teile[0] === "stapel" && teile.length === 2);

const Startbild = () => <div className="startbild" role="status" aria-label="Anchor wird geöffnet"><img src="./logo-96.png" alt="" /></div>;

export default function App() {
  const { bereit, verlaufDa, ladefehler, einstellungen, stapel } = useDaten();
  const weg = useWeg();
  const teile = weg.split("/").filter(Boolean);
  const zwei = useZweiSpalten();
  const abgleichen = useHintergrund();
  useAussehen(einstellungen);
  /* Die Seitentasten der Maus: zurück und vor. */
  useEffect(() => maustastenEinrichten(), []);

  if (ladefehler) return <Ladefehler text={ladefehler} />;
  if (!bereit) return <Startbild />;
  const ohneLeiste = istVollbild(teile, stapel);
  return (
    <>
      <Zeitmesser weg={weg} />
      <RueckfragenWurzel />
      <Hinweise inRunde={ohneLeiste} />
      {verlaufDa || kommtOhneAus(teile, zwei) ? <Wegweiser weg={weg} teile={teile} abgleichen={abgleichen} /> : <Startbild />}
      {!ohneLeiste && <><Leiste weg={teile} /><Fortsetzen /><Erstellen teile={teile} weg={weg} /></>}
    </>
  );
}
