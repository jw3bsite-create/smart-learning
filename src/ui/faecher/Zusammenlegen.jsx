/*
 * Zwei Fächer zusammenlegen, von den Fächern und von den Punkten aus: das
 * zweite Fach wählen, sehen, was an beiden hängt, entscheiden, was sich
 * widerspricht. Gerechnet wird in core/faecherzusammen.js.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { aehnlichHeissen } from "../../core/fachnamen.js";
import { eintragZu, vorschau, zusammenlegbar } from "../../core/faecherzusammen.js";
import { punkteText } from "../../core/noten.js";
import { ersetze } from "../wege.js";
import { meldeUeberall } from "../Kurzmeldung.jsx";
import { hinweisen } from "../Rueckfragen.jsx";
import { Dialog, FachPunkt, HakenZeile, Knopf, MenuePunkt, Zeile } from "../basis.jsx";

const mehrere = (n, eins, viele) => (n === 1 ? "1 " + eins : n + " " + viele);
const punkte = (p) => (p === null ? "–" : punkteText(p));
const haengtDaran = (e) => [e.fach ? "Lernfach" : "", e.noten.length ? "Punkte in " + [...new Set(e.noten.map((n) => n.halbjahr))].sort().join(", ") : ""].filter(Boolean).join(", ");

/** Der Punkt im Menü eines Fachs; ohne ein zweites Fach gibt es ihn nicht. */
export function ZusammenlegenPunkt({ onClick }) {
  const { faecher, notenfaecher } = useDaten();
  return zusammenlegbar({ faecher, notenfaecher }).length > 1
    && <MenuePunkt symbol="zusammen" onClick={onClick}>Mit anderem Fach zusammenlegen</MenuePunkt>;
}

/** `fachId` von der Seite eines Fachs, `notenfachId` von der eines Punktefachs. */
export default function Zusammenlegen({ fachId = null, notenfachId = null, aufSchliessen }) {
  const daten = useDaten();
  const { faecher, notenfaecher, faecherZusammenlegen } = daten;
  const [plan, setPlan] = useState({ zwei: null, name: "", kurz: "", wahl: {} });
  const eintraege = useMemo(() => zusammenlegbar({ faecher, notenfaecher }), [faecher, notenfaecher]);
  const eins = fachId ? eintraege.find((e) => e.fach?.id === fachId) : eintragZu(eintraege, notenfachId);
  const ganz = { ...plan, eins: eins?.id };
  const v = useMemo(() => (eins && plan.zwei ? vorschau(daten, ganz) : null), [daten, plan, eins]);
  if (!eins) return null;

  if (!plan.zwei) {
    const andere = eintraege.filter((e) => e !== eins).map((e) => ({ ...e, aehnlich: aehnlichHeissen(e.name, eins.name) })).sort((a, b) => b.aehnlich - a.aehnlich);
    const nehmen = (zwei) => { const { name, kurz } = vorschau(daten, { eins: eins.id, zwei }); setPlan({ zwei, name, kurz, wahl: {} }); };
    return (
      <Dialog titel="Mit welchem Fach?" aufSchliessen={aufSchliessen}>
        <p className="neben unten-8">„{eins.name}“ und das andere werden ein Fach, bei den Stapeln und bei den Punkten.</p>
        {andere.map((e) => <Zeile key={e.id} vorn={<FachPunkt farbe={e.fach?.farbe} />} name={e.name} unter={(e.aehnlich ? "heißt ähnlich, " : "") + haengtDaran(e)} pfeil onClick={() => nehmen(e.id)} />)}
      </Dialog>);
  }
  if (!v) return null;

  const offen = v.halbjahre.flatMap((h) => h.fragen).filter((f) => !f.gewaehlt).length, name = plan.name.trim();
  const zwei = eintraege.find((e) => e.id === plan.zwei);
  const los = async () => {
    const ziel = v.halbjahre.find((h) => h.teile.some((t) => t.id === notenfachId))?.ziel;
    const zurueck = await faecherZusammenlegen({ ...ganz, name }).catch(() => null);
    aufSchliessen();
    if (!zurueck) { hinweisen({ titel: "Nicht zusammengelegt", text: "Es ließ sich nicht speichern. Beide Fächer sind, wie sie waren." }); return; }
    if (ziel && ziel !== notenfachId) ersetze("/punkte/fach/" + ziel);
    meldeUeberall(eins.name + " und " + zwei.name + " sind jetzt " + name, { knopf: "Zurücknehmen", zurueck });
  };
  const setzen = (feld) => (e) => setPlan({ ...plan, [feld]: e.target.value });
  return (
    <Dialog titel="Zusammenlegen" aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" disabled={!name || v.besetzt || offen > 0} onClick={los}>{offen ? "Erst entscheiden, was gilt" : "Zusammenlegen"}</Knopf>}>
      <div className={v.halbjahre.length ? "zusammen-namen" : undefined}>
        <label className="beschriftung">Name<input className="feld" value={plan.name} enterKeyHint="done" onChange={setzen("name")} /></label>
        {v.halbjahre.length > 0 && <label className="beschriftung">Kürzel<input className="feld" value={plan.kurz} maxLength={5} enterKeyHint="done" onChange={setzen("kurz")} /></label>}
      </div>
      {v.besetzt && <p className="auskunft schlecht oben-12">„{name}“ gibt es schon als drittes Fach. Leg erst eines der beiden damit zusammen.</p>}
      {v.lernfaecher.length > 0 && <>
        <div className="wahl-kopf"><h3>Stapel und Klausuren</h3></div>
        {v.lernfaecher.map((f, i) => <Zeile key={i} vorn={<FachPunkt farbe={f.farbe} />} name={f.name}
          unter={[mehrere(f.stapel, "Stapel", "Stapel"), mehrere(f.karten, "Karte", "Karten"), f.klausuren ? mehrere(f.klausuren, "Klausur", "Klausuren") : ""].filter(Boolean).join(", ")} />)}
        {v.lernfaecher.length > 1 && <p className="neben oben-12">Farbe und Tageslimit kommen von {v.lernfaecher[0].name}.
          {v.amSelbenTag && " Klausuren am selben Tag werden eine."}{v.ganzesFach && " Eine Klausur über das ganze Fach gilt dann für alle Stapel."}</p>}
      </>}
      {v.halbjahre.length > 0 && <div className="wahl-kopf"><h3>Punkte</h3></div>}
      {v.halbjahre.map((h) => (
        <div key={h.id}>
          <Zeile name={h.id} unter={h.teile.map((t) => t.name + " " + punkte(t.punkte)).join(", ")} wert={h.teile.length < 2 ? "" : h.fragen.some((f) => !f.gewaehlt) ? "offen" : "wird " + punkte(h.punkte)} />
          {h.fragen.map((f) => (
            <div key={f.id} className="blatt-zeilen zusammen-frage" role="group" aria-label={f.frage + " " + h.id}>
              <p>{f.frage}</p>
              {f.wahl.map((w) => <HakenZeile key={w.wert} name={w.name} unter={"steht bei " + w.von} an={f.gewaehlt === w.wert} tun={() => setPlan({ ...plan, wahl: { ...plan.wahl, [f.id]: w.wert } })} />)}
            </div>))}
        </div>))}
      <p className="neben oben-24">Kein Stapel und keine Leistung geht dabei verloren. Gleiche vorher alle Geräte ab. Anchor legt zuerst eine Kopie an.</p>
    </Dialog>
  );
}

/** Beim Anlegen: Es gibt schon etwas, das ähnlich heißt. Schließen legt nichts an. */
export function AehnlichesFach({ name, da, nehmen, trotzdem, aufSchliessen }) {
  return (
    <Dialog titel={"„" + da + "“ gibt es schon"} aufSchliessen={aufSchliessen}
      fuss={<><Knopf onClick={trotzdem}>Trotzdem anlegen</Knopf><Knopf art="voll" onClick={nehmen}>{da.length > 14 ? "Vorhandenes" : da} nehmen</Knopf></>}>
      <p className="neben">Ist „{name.trim()}“ dasselbe Fach? Zwei Fächer für dasselbe rechnen und planen getrennt.</p>
    </Dialog>
  );
}
