/*
 * Das Gerüst: Aussehen, Wegweiser, Leiste und was im Hintergrund läuft.
 */

import React, { Suspense, useEffect, useState } from "react";
import { useDaten } from "./core/store.jsx";
import { anwenden } from "./core/aussehen.js";
import { maustastenEinrichten } from "./core/maustasten.js";
import { useTastatur } from "./ui/basis.jsx";
import { gehe, START } from "./ui/wege.js";
import { spaeter } from "./ui/spaeter.js";
import { bewegt } from "./ui/uebergang.js";
import { useHintergrund } from "./ui/hintergrund.js";
import { istVollbild, teileVon } from "./ui/Wegweiser.jsx";
import Buehne, { Startbild, useBuehnenweg } from "./ui/Buehne.jsx";
import Leiste, { Fortsetzen } from "./ui/Leiste.jsx";
import Seitenleiste from "./ui/Seitenleiste.jsx";
import { useLeisteDa, useSeitenleiste } from "./ui/seitenlage.js";
import { useErststart } from "./ui/erststart/stand.js";
import ErstellenBlatt from "./ui/Erstellen.jsx";
import Zeitmesser from "./ui/Zeitmesser.jsx";
import { Ladefehler, Hinweise } from "./ui/Meldungen.jsx";
import { useUmzug } from "./ui/umzug/lage.js";
import RueckfragenWurzel from "./ui/Rueckfragen.jsx";

/* Die meisten sehen das nie. */
const Ankunft = spaeter(() => import("./ui/umzug/Ankunft.jsx"));
const AlteAdresse = spaeter(() => import("./ui/umzug/AlteAdresse.jsx"));
const Erststart = spaeter(() => import("./ui/erststart/Erststart.jsx"));
const Hinweisrunde = spaeter(() => import("./ui/erststart/Hinweisrunde.jsx"));
const KontoAngebot = spaeter(() => import("./ui/erststart/KontoAngebot.jsx"));

/** Der Zugang aus einem Link, die Rückkehr aus einer Mail und die Hilfe gehen vor. */
const gehtVor = ([a, b]) => a === "hilfe" || (a === "einstellungen" && b === "cloud");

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

/** Steht die Seitenleiste da, breit oder schmal, zeigt sie die Runde selbst. */
function Schwebend({ weg, seite }) {
  const da = useLeisteDa();
  return seite && da ? null : <Fortsetzen weg={weg} />;
}

export default function App() {
  const { bereit, ladefehler, einstellungen, stapel } = useDaten();
  const [lage, setLage, wechsel] = useBuehnenweg();
  const { weg, kommt } = lage;
  const teile = teileVon(weg);
  const abgleichen = useHintergrund();
  useAussehen(einstellungen);
  /* Die Seitentasten der Maus: zurück und vor. */
  useEffect(() => maustastenEinrichten(), []);
  const seite = useSeitenleiste();
  const leisteDa = useNachhall(!istVollbild(teile, stapel), 340);

  const erst = useErststart();
  const umzug = useUmzug();

  if (ladefehler) return <Ladefehler text={ladefehler} />;
  if (!bereit) return <Startbild />;
  const ohneLeiste = istVollbild(teile, stapel);
  if (umzug.ankunft) return <Suspense fallback={<Startbild />}><Ankunft /></Suspense>;
  if ((umzug.lage === "umgezogen" || umzug.lage === "leer") && !ohneLeiste && !gehtVor(teile) && teile[0] !== "einstellungen")
    return <><RueckfragenWurzel /><Suspense fallback={<Startbild />}><AlteAdresse {...umzug} abgleichen={abgleichen} /></Suspense></>;
  const einrichten = erst.lage === "einrichten" || erst.lage === "warten" || (erst.lage === "home" && weg === START);
  if (einrichten && !ohneLeiste && !gehtVor(teile)) {
    if (erst.lage === "warten") return <Startbild />;
    return <><RueckfragenWurzel /><Suspense fallback={<Startbild />}><Erststart {...erst} abgleichen={abgleichen} /></Suspense></>;
  }
  return (
    <>
      <Zeitmesser weg={weg} />
      <RueckfragenWurzel />
      <Hinweise inRunde={ohneLeiste} />
      {/* Vor der Seite: Mit Tab kommt man links zuerst hin, und die Seite misst sich schon im richtigen Platz. */}
      {seite && <Seitenleiste weg={teileVon(kommt ?? weg)} inRunde={ohneLeiste} />}
      <Buehne lage={lage} setLage={setLage} wechsel={wechsel} abgleichen={abgleichen} />
      {/* Die Marke gleitet schon beim Tipp, nicht erst, wenn die Seite steht. */}
      {!seite && leisteDa && <Leiste weg={teileVon(kommt ?? weg)} geht={ohneLeiste} />}
      {weg === START && kommt === null && <Suspense fallback={null}>{umzug.lage === "fragen" ? <AlteAdresse {...umzug} abgleichen={abgleichen} /> : erst.lage === "hinweise" ? <Hinweisrunde {...erst} /> : !erst.lage && <KontoAngebot />}</Suspense>}
      {!ohneLeiste && <><Schwebend weg={weg} seite={seite} /><Erstellen teile={teile} weg={weg} /></>}
    </>
  );
}
