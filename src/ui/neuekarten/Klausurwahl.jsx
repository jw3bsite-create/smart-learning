/*
 * „Nur kurz, bis zur Klausur“: Bis zu welcher? Gehört der Stapel zu genau
 * einer kommenden Klausur, wird nicht gefragt; sonst steht hier die Wahl, und
 * sie gilt für diesen Stapel, solange die Seite offen ist.
 *
 *   const [bisWann, blatt] = useKlausurwahl();
 *   bisWann(setId, (klausur) => …);
 */

import React, { useRef, useState } from "react";
import { klausurenVon, neueKlausur } from "../../core/klausuren.js";
import { klausurenFuerStapel } from "../../core/neuekarten.js";
import { useDaten } from "../../core/store.jsx";
import { Dialog, HakenZeile, Knopf, Symbol } from "../basis.jsx";
import { KlausurDialog, datumLang, klausurSpeichern } from "../faecher/Klausuren.jsx";

export function useKlausurwahl() {
  const { stapel, ordner, faecher, stapelVon, fachVon, fachAendern, stapelAendern } = useDaten();
  const gemerkt = useRef(new Map());
  const [frage, setFrage] = useState(null);        // { setId, weiter, neu }

  const nehmen = async (setId, klausur, weiter) => {
    let k = klausur;
    /* Der alte einzelne Prüfungstermin ist noch keine echte Klausur: Jetzt
       bekommt er eine Kennung, die an den Karten stehen bleiben kann. */
    if (k.id === "termin") {
      const fach = fachVon(stapelVon(setId).subjectId);
      k = { ...neueKlausur(k), name: k.name };
      await fachAendern(fach.id, { klausuren: klausurenVon(fach).map((x) => (x.id === "termin" ? k : x)) });
    }
    gemerkt.current.set(setId, k);
    setFrage(null);
    weiter(k);
  };
  const bisWann = (setId, weiter) => {
    const schon = gemerkt.current.get(setId);
    if (schon) { weiter(schon); return; }
    const s = stapelVon(setId);
    const { passend } = klausurenFuerStapel(s, fachVon(s.subjectId), stapel, ordner);
    if (passend.length === 1) nehmen(setId, passend[0], weiter);
    else setFrage({ setId, weiter });
  };
  /** Nach „Rückgängig“ wird wieder gefragt. */
  const vergessen = (setId) => gemerkt.current.delete(setId);

  let blatt = null;
  if (frage) {
    const s = stapelVon(frage.setId), fach = fachVon(s?.subjectId);
    const zu = () => setFrage(null);
    if (!s) blatt = null;
    else if (!fach) {
      blatt = (
        <Dialog titel="Zu welchem Fach gehört der Stapel?" aufSchliessen={zu}>
          {faecher.length ? <div className="blatt-zeilen">{faecher.map((f) => <HakenZeile key={f.id} name={f.name} tun={() => stapelAendern(s.id, { subjectId: f.id })} />)}</div>
            : <p className="neben unten-16">Leg zuerst ein Fach an, dann hat die Klausur einen Platz.</p>}
        </Dialog>);
    } else if (frage.neu) {
      blatt = <KlausurDialog fach={fach} klausur={neueKlausur({ stapelIds: [s.id] })} aufSchliessen={() => setFrage((f) => f && { ...f, neu: false })}
        aufSpeichern={async (k) => { await klausurSpeichern(fach, k, fachAendern); nehmen(s.id, k, frage.weiter); }} />;
    } else {
      const { passend, andere } = klausurenFuerStapel(s, fach, stapel, ordner);
      blatt = (
        <Dialog titel="Bis zu welcher Klausur?" aufSchliessen={zu}>
          {passend.length + andere.length > 0 ? (
            <div className="blatt-zeilen">{[...passend, ...andere].map((k) => <HakenZeile key={k.id} name={k.name || "Klausur"} unter={datumLang(k.datum)} tun={() => nehmen(s.id, k, frage.weiter)} />)}</div>
          ) : <p className="neben unten-16">In {fach.name} steht noch keine Klausur an. Trag sie ein: Nach dem Tag kommt nichts mehr dran, was nur bis dahin zählt.</p>}
          <Knopf art="breit" className="oben-16" onClick={() => setFrage({ ...frage, neu: true })}><Symbol name="plus" groesse={20} />Klausur eintragen</Knopf>
        </Dialog>);
    }
  }
  return [bisWann, blatt, vergessen];
}
