/*
 * Das Gerüst: Aussehen, Wegweiser, Leiste und was im Hintergrund läuft.
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "./core/store.jsx";
import { anwenden } from "./core/aussehen.js";
import { maustastenEinrichten } from "./core/maustasten.js";
import { useTastatur } from "./ui/basis.jsx";
import { ersetze, gehe } from "./ui/wege.js";
import { bewegt } from "./ui/uebergang.js";
import { useHintergrund } from "./ui/hintergrund.js";
import { istVollbild, teileVon } from "./ui/Wegweiser.jsx";
import Buehne, { Startbild, useBuehnenweg } from "./ui/Buehne.jsx";
import Leiste, { Fortsetzen } from "./ui/Leiste.jsx";
import { AbiFrage } from "./ui/Abitur.jsx";
import { useAbiFrage } from "./ui/abitur.js";
import ErstellenBlatt from "./ui/Erstellen.jsx";
import Zeitmesser from "./ui/Zeitmesser.jsx";
import { Ladefehler, Hinweise } from "./ui/Meldungen.jsx";
import RueckfragenWurzel from "./ui/Rueckfragen.jsx";
import { KurzmeldungWurzel } from "./ui/Kurzmeldung.jsx";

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

/** Bleibt noch `ms` stehen, nachdem es gehen soll. */
function useNachhall(da, ms) {
  const [noch, setNoch] = useState(da);
  useEffect(() => {
    if (da) { setNoch(true); return undefined; }
    const uhr = setTimeout(() => setNoch(false), bewegt() ? ms : 0);
    return () => clearTimeout(uhr);
  }, [da]);
  return da || noch;
}

export default function App() {
  const { bereit, ladefehler, einstellungen, stapel, fachVon } = useDaten();
  const [lage, setLage, wechsel] = useBuehnenweg();
  const { weg, kommt } = lage;
  const teile = teileVon(weg);
  /* Die Adresse nennt ein Fach, das inzwischen in einem anderen aufging. */
  const heutiges = (teile[0] === "fach" && fachVon(teile[1])?.id) || teile[1];
  useEffect(() => { if (heutiges !== teile[1]) ersetze(["", "fach", heutiges, ...teile.slice(2)].join("/")); }, [heutiges, teile[1]]);
  const abgleichen = useHintergrund();
  useAussehen(einstellungen);
  /* Die Seitentasten der Maus: zurück und vor. */
  useEffect(() => maustastenEinrichten(), []);
  const leisteDa = useNachhall(!istVollbild(teile, stapel), 340);

  const abi = useAbiFrage();

  if (ladefehler) return <Ladefehler text={ladefehler} />;
  if (!bereit) return <Startbild />;
  const ohneLeiste = istVollbild(teile, stapel);
  if (abi && !ohneLeiste) return abi === "fragen" ? <AbiFrage /> : <Startbild />;
  return (
    <>
      <Zeitmesser weg={weg} />
      <RueckfragenWurzel />
      <KurzmeldungWurzel />
      <Hinweise inRunde={ohneLeiste} />
      <Buehne lage={lage} setLage={setLage} wechsel={wechsel} abgleichen={abgleichen} />
      {/* Die Marke gleitet schon beim Tipp, nicht erst, wenn die Seite steht. */}
      {leisteDa && <Leiste weg={teileVon(kommt ?? weg)} geht={ohneLeiste} />}
      {!ohneLeiste && <><Fortsetzen weg={weg} /><Erstellen teile={teile} weg={weg} /></>}
    </>
  );
}
