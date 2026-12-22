/*
 * „Anders üben“: alles außer Abrufen und Karteikarten. Zählt als Übung;
 * nur „Ganzen Stapel abrufen“ zählt für das, was heute fällig ist. Am PC
 * stehen auch die Karteikarten hier (`mitKarteikarten`).
 */

import React from "react";
import { modiFuer } from "../../modes/modi.js";
import { stapelStand } from "../../core/warteschlange.js";
import { useDaten } from "../../core/store.jsx";
import { gehe } from "../wege.js";
import { Dialog, HilfeLink } from "../basis.jsx";

const FOLGE = ["lernen", "schreiben", "buchstabieren", "test", "zuordnen", "meteor", "thema", "aufgaben"];

export default function AndersUeben({ stapel, karten, abschnitt = null, mitKarteikarten = false, aufSchliessen }) {
  const { zustaende } = useDaten();
  const drin = abschnitt ? karten.filter((k) => k.abschnitt === abschnitt.id) : karten;
  const modi = modiFuer(drin);
  const weg = "/stapel/" + stapel.id;
  const los = (ziel) => () => { aufSchliessen(); gehe(ziel); };
  const stand = stapelStand(karten, zustaende, stapel);
  const ganz = stand.gesamt - stand.gesperrt;
  const wege = [
    ...(abschnitt ? [["Karteikarten", weg + "/karten/" + abschnitt.id]] : [...(mitKarteikarten && modi.some((m) => m.id === "karten") ? [["Karteikarten", weg + "/karten"]] : []), ["Prüfung", "/pruefung/neu/" + stapel.id]]),
    ...FOLGE.map((id) => modi.find((m) => m.id === id)).filter(Boolean).map((m) => [m.name, weg + "/" + m.id + (abschnitt ? "/" + abschnitt.id : "")]),
    ...(abschnitt ? [] : [["Erklären", "/erklaeren/neu/" + stapel.id], ["Vorab abfragen", "/vorab/" + stapel.id]]),
  ];
  return (
    <Dialog titel={abschnitt ? "„" + (abschnitt.titel || "Abschnitt") + "“ üben" : "Anders üben"} aufSchliessen={aufSchliessen}>
      <p className="neben ueben-satz">Zählt als Übung. Deine Termine ändert nur das Abrufen. <HilfeLink frage="uebung" titel="Warum zählen Übungen nicht?" /></p>
      <div className="ueben-wege">
        {wege.map(([name, ziel]) => <button key={ziel} type="button" onClick={los(ziel)}>{name}</button>)}
      </div>
      {!abschnitt && stapel.subjectId && ganz > 0 && (
        <button type="button" className="ueben-ganz" onClick={los("/abrufen/" + stapel.subjectId + "/stapel/" + stapel.id + "/ganz")}>
          <span>Ganzen Stapel abrufen</span>
          <span className="neben">{ganz === 1 ? "Eine Abfrage." : "Alle " + ganz + " Abfragen."} Was heute fällig ist, zählt.</span>
        </button>)}
    </Dialog>
  );
}
