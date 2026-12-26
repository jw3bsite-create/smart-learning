/*
 * Einstellungen: eine Liste, in der schon steht, was gerade gilt. Jede Zeile
 * führt auf ihre eigene Seite (`#/einstellungen/<seite>`, ui/einstellungen/).
 */

import React, { useEffect, useState } from "react";
import { useDaten, useWolkeStand } from "../core/store.jsx";
import { GRUENDE, aussehenAus, istHell } from "../core/aussehen.js";
import { VORGABE_MENGE, mengeName } from "../core/rundenwahl.js";
import { letzteText } from "../core/sicherung.js";
import { zeitplanKurz, zeitplanOrdnen } from "../core/pushplan.js";
import * as erinnerung from "../core/erinnerung.js";
import * as kurzbefehl from "../core/kurzbefehl.js";
import * as wolke from "../core/cloud.js";
import { Dialog, Knopf, Zeile, ZurueckKnopf, useMerker } from "./basis.jsx";
import { useZweiSpalten } from "./bedienung.js";
import HomeAnleitung, { HOME_TITEL } from "./HomeBildschirm.jsx";
import { amHandy, useInstallLage, installieren } from "./installieren.js";
import { hinweisen } from "./Rueckfragen.jsx";
import { abiDatum } from "../core/abitur.js";
import { useAbitur } from "./abitur.js";
import { gehe, zurueck } from "./wege.js";
import Seite from "./Seite.jsx";
import { einfuehrungAnsehen } from "./erststart/stand.js";
import Aussehen from "./einstellungen/Aussehen.jsx";
import Lernen from "./einstellungen/Lernen.jsx";
import Abitur from "./Abitur.jsx";
import Lernregeln from "./einstellungen/Lernregeln.jsx";
import Erinnerung from "./einstellungen/Erinnerung.jsx";
import Stimme from "./einstellungen/Stimme.jsx";
import Cloud from "./einstellungen/Cloud.jsx";
import Daten from "./einstellungen/Daten.jsx";
import Erweitert from "./einstellungen/Erweitert.jsx";
import { UmzugNeu } from "./einstellungen/Umzug.jsx";

const SEITEN = {
  aussehen: ["Aussehen", Aussehen], lernen: ["Lernen", Lernen], abitur: ["Abitur", Abitur], erinnerung: ["Erinnerung", Erinnerung], stimme: ["Stimme", Stimme],
  cloud: ["Cloud und Geräte", Cloud], daten: ["Daten und Sicherung", Daten], erweitert: ["Erweitert", Erweitert],
  regeln: ["Lernregeln", Lernregeln, "/einstellungen/lernen"],
};

const systemDunkel = () => !window.matchMedia?.("(prefers-color-scheme: light)").matches;

/** Was rechts in den Zeilen steht. Was erst gelesen werden muss, kommt nach. */
function useStand() {
  const { einstellungen: e, karten } = useDaten();
  const wolkeStand = useWolkeStand();
  const [menge] = useMerker("abrufGroesse", VORGABE_MENGE);
  const [gelesen, setGelesen] = useState({});
  useEffect(() => {
    let da = true;
    const setzen = (teil) => { if (da) setGelesen((x) => ({ ...x, ...teil })); };
    (async () => {
      const [r, adresse] = await Promise.all([erinnerung.einstellungLesen(), kurzbefehl.adresseLesen().catch(() => "")]);
      setzen({ erinnerung: r.an ? zeitplanKurz(zeitplanOrdnen(r.zeitplan, r.stunde)) : adresse ? "Kurzbefehl" : "aus" });
    })();
    wolke.sitzung().catch(() => null).then((s) => setzen({ cloud: s ? "verbunden" : "aus" }));
    return () => { da = false; };
  }, [wolkeStand.zeit]);
  const abi = useAbitur();
  const a = aussehenAus(e), runde = mengeName(menge);
  return {
    ...gelesen,
    aussehen: istHell(a, systemDunkel()) ? "Hell" : GRUENDE[a.grundfarbe].name,
    lernen: menge === "frei" ? "Runde mit allen von heute" : "Runde mit " + runde,
    abitur: abiDatum(abi) || "nicht gewählt",
    stimme: e.vorlesenAutomatisch ? "liest vor" : "aus",
    cloud: gelesen.cloud === "verbunden" && wolkeStand.zustand === "fehler" ? "Abgleich hakt" : gelesen.cloud,
    daten: e.letzteSicherung ? letzteText(e.letzteSicherung) + " gesichert" : karten.length ? "nie gesichert" : "",
  };
}

/* Am Telefon der Home-Bildschirm, am PC das Startmenü und der Weg aufs Telefon. Als App läuft es schon. */
function AlsApp() {
  const lage = useInstallLage(), handy = amHandy();
  const [offen, setOffen] = useState(false);
  const los = async () => {
    if (lage === "frage") { await installieren(); return; }
    await hinweisen({ titel: "Als App installieren",
      text: "In Edge oben rechts auf die drei Punkte, dann „Apps“ und „Diese Seite als App installieren“. In Chrome: drei Punkte, „Streamen, speichern und teilen“, „Seite als App installieren“. Anchor steht dann im Startmenü und geht auch ohne Netz." });
  };
  return (
    <>
      {!handy && lage !== "app" && <Zeile name="Als App installieren" onClick={los} />}
      {(!handy || lage !== "app") && <Zeile name={handy ? "Auf den Home-Bildschirm" : "Auch aufs Handy"} onClick={() => setOffen(true)} />}
      {offen && <Dialog titel={HOME_TITEL} aufSchliessen={() => setOffen(false)} fuss={<Knopf onClick={() => setOffen(false)}>Schließen</Knopf>}><HomeAnleitung amPC={!handy} /></Dialog>}
    </>);
}

export default function Einstellungen({ aufAbgleich, teil = null, stelle = null }) {
  const stand = useStand(), amPC = useZweiSpalten();
  /* Am PC steht rechts neben der Liste immer eine Seite offen. */
  const hier = SEITEN[teil] ? teil : amPC ? "aussehen" : null;
  const [name, Inhalt, davor = "/einstellungen"] = SEITEN[hier] || [];
  const zeilen = (
    <>
      {Object.entries(SEITEN).filter(([k]) => k !== "regeln").map(([k, [titel]]) => (
        <Zeile key={k} name={titel} wert={stand[k]} className={amPC && (k === hier || (hier === "regeln" && k === "lernen")) ? "hier" : ""} onClick={() => gehe("/einstellungen/" + k)} />))}
      <Zeile name="Hilfe" onClick={() => gehe("/hilfe")} />
      <Zeile name="Einführung noch einmal ansehen" onClick={einfuehrungAnsehen} />
      <AlsApp />
    </>);
  if (amPC) {
    return (
      <div className="zwei">
        <aside className="zwei-links" aria-label="Einstellungen">
          <div className="zwei-kopf"><h1>Einstellungen</h1></div>
          <div className="zwei-liste einst-liste"><UmzugNeu />{zeilen}</div>
        </aside>
        <div className="zwei-rechts einst-rechts" key={hier}>
          <div className="einst-kopf">{hier === "regeln" && <ZurueckKnopf onClick={() => zurueck(davor)} />}<h2>{name}</h2></div>
          <Inhalt aufAbgleich={aufAbgleich} stelle={stelle} />
        </div>
      </div>);
  }
  if (Inhalt) {
    return (
      <Seite key={teil} titel={name} gross={false} zurueck={() => zurueck(davor)}>
        <Inhalt aufAbgleich={aufAbgleich} stelle={stelle} />
      </Seite>
    );
  }
  return (
    <Seite titel="Einstellungen" gross={false} zurueck={() => zurueck("/mehr")}>
      <UmzugNeu />
      {zeilen}
    </Seite>
  );
}
