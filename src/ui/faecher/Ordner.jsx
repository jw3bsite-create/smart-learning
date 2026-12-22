/* Ein Ordner in einem Fach: seine Stapel, und Abrufen nur aus ihnen. */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { abrufStapel, fachordnerPfad } from "../../core/fachordner.js";
import { fachAngabe } from "../../core/faecherseite.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe, zurueck, erstellenOeffnen } from "../wege.js";
import { bestaetigen, erfragen } from "../Rueckfragen.jsx";
import { Knopf, Menue, MenuePunkt, SymbolKnopf } from "../basis.jsx";
import Seite, { Kopf } from "../Seite.jsx";
import { AbrufKnopf, Material } from "./Fach.jsx";
import { StapelHolen } from "./Dialoge.jsx";

export default function FachOrdner({ fachId, ordnerId }) {
  const { faecher, ordner, stapel, kartenVon, kartenNachStapel, zustaende, ordnerAendern, ordnerAufloesen } = useDaten();
  const [holt, setHolt] = useState(false);
  const fach = faecher.find((f) => f.id === fachId) || null;
  const der = ordner.find((o) => o.id === ordnerId && o.subjectId === fachId && !o.deleted) || null;
  /* Alles in diesem Ordner, auch in seinen Unterordnern. */
  const angabe = useMemo(() => {
    if (!fach || !der) return null;
    const drin = abrufStapel(stapel, ordner, fach.id, [der.id]);
    return fachAngabe({ fach, stapel: stapel.filter((s) => drin.has(s.id)), kartenVon, zustaende, faecher });
  }, [fach, der, stapel, ordner, kartenNachStapel, zustaende, faecher]);
  if (!angabe) {
    const wohin = fach ? "/fach/" + fach.id : "/faecher";
    return (
      <div className="mitte">
        <Kopf titel="Ordner" zurueck={() => zurueck(wohin)} />
        <div className="leerer-zustand"><h2>Diesen Ordner gibt es nicht mehr.</h2>
          <Knopf art="voll breit" className="oben-24" onClick={() => gehe(wohin)}>{fach ? "Zu " + fach.name : "Zu den Fächern"}</Knopf></div>
      </div>);
  }
  const pfad = fachordnerPfad(ordner, der.id).slice(0, -1);
  const ersatz = "/fach/" + fach.id + (pfad.length ? "/ordner/" + pfad[pfad.length - 1].id : "");
  const umbenennen = async () => {
    const name = await erfragen({ titel: "Ordner umbenennen", vorgabe: der.name, ja: "Umbenennen" });
    if (name) ordnerAendern(der.id, { name });
  };
  const aufloesen = async () => {
    if (!(await bestaetigen({ titel: "Ordner auflösen?", ja: "Auflösen",
      text: "Nur der Ordner verschwindet. Die Stapel darin bleiben und rücken eine Ebene hinauf." }))) return;
    await ordnerAufloesen(der.id);
    zurueck(ersatz);
  };
  return (
    <Seite titel={der.name} zurueck={() => zurueck(ersatz)} rechts={<>
      <SymbolKnopf symbol="plus" titel="Erstellen" groesse={26} onClick={erstellenOeffnen} />
      <Menue titel={der.name} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zum Ordner" groesse={26} />}>
        <MenuePunkt symbol="hinauf" onClick={() => setHolt(true)}>Stapel hierher holen</MenuePunkt>
        <MenuePunkt symbol="stift" onClick={umbenennen}>Umbenennen</MenuePunkt>
        <MenuePunkt symbol="ordner" onClick={aufloesen}>Ordner auflösen</MenuePunkt>
      </Menue>
    </>}>
      <p className="fach ordner-pfad fach-farbig" style={fachStil(fach.farbe)}>
        <button type="button" onClick={() => gehe("/fach/" + fach.id)}>{fach.name}</button>
        {pfad.map((o) => <React.Fragment key={o.id}> › <button type="button" onClick={() => gehe("/fach/" + fach.id + "/ordner/" + o.id)}>{o.name}</button></React.Fragment>)}
      </p>
      {angabe.zahl > 0 && <div className="stapel-knoepfe im-ordner"><AbrufKnopf ort={{ fachId: fach.id, ordnerAuswahl: [der.id] }} heute={angabe.heute} naechste={angabe.naechste} /></div>}
      <Material fach={fach} ordnerId={der.id} />
      {!angabe.stapel && (
        <div className="leerer-zustand">
          <p className="neben">Dieser Ordner ist noch leer.</p>
          <Knopf art="voll breit" onClick={erstellenOeffnen}>Stapel anlegen</Knopf>
          <Knopf art="breit" onClick={() => setHolt(true)}>Vorhandene hierher holen</Knopf>
        </div>)}
      {holt && <StapelHolen fach={fach} ordnerId={der.id} aufSchliessen={() => setHolt(false)} />}
    </Seite>
  );
}
