/*
 * Der Umzug am Rechner (core/umzug.js), in zwei Hälften:
 *
 *   UmzugAlt  auf dem eigenen Rechner: abgleichen oder sichern, dann die neue Fassung öffnen.
 *             Von der alten zur neuen Adresse geht es über ui/umzug/ (Regel 314)
 *   UmzugNeu  in der neuen Fassung: Ist alles angekommen?
 */

import React, { Suspense, useEffect, useState } from "react";
import { useDaten, useWolkeStand } from "../../core/store.jsx";
import * as wolke from "../../core/cloud.js";
import { herunterladen } from "../../core/datei.js";
import { dateiname } from "../../core/sicherung.js";
import { zaehlen, umzugLink, umzugLesen, umzugVergessen, umzugPruefen, umzugsziel, laeuftLokal, neueAdresse } from "../../core/umzug.js";
import { anzahl } from "../../core/util.js";
import { gehe } from "../wege.js";
import { Dialog, Knopf, Zeile } from "../basis.jsx";
import { spaeter } from "../spaeter.js";
import { useUmzug } from "../umzug/lage.js";

const NeuesBlatt = spaeter(() => import("../umzug/Umzugsblatt.jsx"));

function Umzugsblatt({ aufAbgleich, aufSchliessen }) {
  const { stapel, karten, alsSicherung } = useDaten();
  const wolkeStand = useWolkeStand();
  const [sitz, setSitz] = useState(undefined);
  const [zugang, setZugang] = useState(null);
  const [gesichert, setGesichert] = useState(false);
  useEffect(() => {
    wolke.sitzung().then(setSitz).catch(() => setSitz(null));
    wolke.zugangLesen().then(setZugang).catch(() => {});
  }, []);
  const stand = zaehlen({ stapel, karten });
  const bereit = sitz ? wolkeStand.zustand === "gut" : gesichert;
  const sichern = async () => { herunterladen(dateiname("voll"), JSON.stringify(await alsSicherung({ mitMedien: true })), "application/json"); setGesichert(true); };
  const oeffnen = () => window.open(umzugLink(sitz ? zugang : null, { ...stand, zeit: Date.now() }, umzugsziel()), "_blank");
  return (
    <Dialog titel="Umziehen" aufSchliessen={aufSchliessen}
      fuss={<><Knopf art={bereit ? "" : "voll"} onClick={sitz ? aufAbgleich : sichern}>{sitz ? "Abgleichen" : "Alles sichern"}</Knopf>
        <Knopf art={bereit ? "voll" : ""} onClick={oeffnen}>Neue Fassung öffnen</Knopf></>}>
      <p className="neben unten-16">Hier läuft Anchor über deinen Rechner. Die veröffentlichte Fassung geht auch ohne Netz und als eigene App. Deine {stand.stapel} Stapel mit {anzahl(stand.karten, "Karte", "Karten")} ziehen mit, hier bleibt alles stehen, bis du dich überzeugt hast.</p>
      <ol className="anleitung">
        <li>{sitz ? "Alles in die Cloud abgleichen." : "Alles sichern. Du bist nicht angemeldet, darum zieht eine Datei um."}</li>
        <li>{sitz ? "Die neue Fassung öffnen und dich dort anmelden." : "Die neue Fassung öffnen, dort unter Daten und Sicherung die Datei einlesen und „Alles ersetzen“ wählen."}</li>
        <li>Dort steht dann, ob alle Karten angekommen sind.</li>
      </ol>
    </Dialog>
  );
}

export function UmzugAlt({ aufAbgleich }) {
  const neu = neueAdresse(), { fertig } = useUmzug(), [offen, setOffen] = useState(false);
  if (!umzugsziel()) return null;
  return (
    <>
      <Zeile name={!neu ? "In die veröffentlichte Fassung umziehen" : "Zur neuen Adresse umziehen"} onClick={() => setOffen(true)} />
      {offen && neu && <Suspense fallback={null}><NeuesBlatt ziel={neu} abgleichen={aufAbgleich} aufUmgezogen={fertig} aufSchliessen={() => setOffen(false)} /></Suspense>}
      {offen && !neu && <Umzugsblatt aufAbgleich={aufAbgleich} aufSchliessen={() => setOffen(false)} />}
    </>
  );
}

export function UmzugNeu() {
  const { stapel, karten } = useDaten();
  const [soll, setSoll] = useState(() => umzugLesen());
  if (!soll || laeuftLokal()) return null;
  const p = umzugPruefen(soll, zaehlen({ stapel, karten }));
  return (
    <div className="mitteilungen knopfbreit" role="status">
      <div className="mitteilung">
        <p><strong>Umzug.</strong> {p.vollstaendig ? "Alles ist angekommen, " + anzahl(p.kartenDa, "Karte", "Karten") + "."
          : p.kartenDa + " von " + p.karten + " Karten sind da. Bist du angemeldet, hilft „Abgleich neu beginnen“. Mit einer Datei: Sicherung einlesen und „Alles ersetzen“."}</p>
        <div>
          {p.vollstaendig ? <Knopf art="klein" onClick={() => { umzugVergessen(); setSoll(null); }}>Erledigt</Knopf>
            : <><Knopf art="klein" onClick={() => gehe("/einstellungen/cloud")}>Cloud</Knopf><Knopf art="klein" onClick={() => gehe("/einstellungen/daten")}>Datei einlesen</Knopf></>}
        </div>
      </div>
    </div>
  );
}

/* Leer und am Windows-Rechner? Dann liegen die Karten vermutlich noch drüben. */
export function UmzugHinweis() {
  if (laeuftLokal() || umzugLesen() || !/Windows/.test(navigator.userAgent)) return null;
  return <p className="neben oben-24">Liegen deine Karten noch in der alten Fassung am PC? Öffne dort die Einstellungen und zieh von dort um.</p>;
}
