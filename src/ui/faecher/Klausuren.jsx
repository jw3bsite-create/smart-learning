/*
 * Die Klausuren eines Fachs (core/klausuren.js): was ansteht, und das Blatt,
 * auf dem man Datum und Stoff festlegt.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { klausurenVon, kommendeKlausuren, neueKlausur, ganzesFach, stapelDerKlausur, tageBis, tageText } from "../../core/klausuren.js";
import { ordnerImFach, stapelImFach, fachordnerZweig } from "../../core/fachordner.js";
import { pensumPruefen } from "../../core/warteschlange.js";
import { endspurtStapel } from "../../core/rundenbau.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, HakenZeile, Knopf, SymbolKnopf, Zeile } from "../basis.jsx";

/* Ein Datum aus dem Feld ist Mitternacht Ortszeit, nicht UTC; sonst rutscht es. */
const alsEingabe = (zeit) => {
  if (!zeit) return "";
  const d = new Date(zeit);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
};
const ausEingabe = (text) => {
  if (!text) return null;
  const [j, m, t] = text.split("-").map(Number);
  return new Date(j, m - 1, t).getTime();
};
export const datumLang = (ms) => new Date(ms).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long",
  ...(new Date(ms).getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });
/** „14. Januar“ */
export const tagUndMonat = (ms) => new Date(ms).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
const umschalten = (liste, id) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id]);

export function KlausurDialog({ fach, klausur, aufSpeichern, aufLoeschen, aufSchliessen }) {
  const { ordner, stapel } = useDaten();
  const [name, setName] = useState(klausur?.name || "");
  const [datum, setDatum] = useState(alsEingabe(klausur?.datum));
  const [ordnerIds, setOrdnerIds] = useState(klausur?.ordnerIds || []);
  const [stapelIds, setStapelIds] = useState(klausur?.stapelIds || []);
  const eigeneOrdner = ordner.filter((o) => o.subjectId === fach.id && !o.deleted);
  /* Ein gewählter Ordner bringt alles mit, was in ihm liegt. */
  const mitgebracht = new Set(ordnerIds.flatMap((id) => [...fachordnerZweig(eigeneOrdner, id)]));
  const ganz = !ordnerIds.length && !stapelIds.length;
  const ebene = (elternId, tief) => (
    <React.Fragment key={elternId || "oben"}>
      {ordnerImFach(ordner, fach.id, elternId).map((o) => {
        const ueber = mitgebracht.has(o.id) && !ordnerIds.includes(o.id);
        return (
          <React.Fragment key={o.id}>
            <HakenZeile tief={tief} name={o.name} unter="Ordner" an={ordnerIds.includes(o.id) || ueber} disabled={ueber} tun={() => setOrdnerIds((alt) => umschalten(alt, o.id))} />
            {ebene(o.id, tief + 1)}
          </React.Fragment>);
      })}
      {stapelImFach(stapel, ordner, fach.id, elternId).map((s) => {
        const ueber = mitgebracht.has(s.folderId);
        return <HakenZeile key={s.id} tief={tief} name={s.title || "Ohne Titel"} an={ueber || stapelIds.includes(s.id)} disabled={ueber} tun={() => setStapelIds((alt) => umschalten(alt, s.id))} />;
      })}
    </React.Fragment>);
  const speichern = () => {
    aufSpeichern({ ...(klausur || neueKlausur()), name: name.trim() || "Klausur", datum: ausEingabe(datum), ordnerIds,
      /* Was schon über einen Ordner dabei ist, steht nicht doppelt darin. */
      stapelIds: stapelIds.filter((id) => !mitgebracht.has(stapel.find((s) => s.id === id)?.folderId)) });
    aufSchliessen();
  };
  const hatStoff = stapel.some((s) => !s.deleted && s.subjectId === fach.id);
  return (
    <Dialog titel={klausur ? klausur.name || "Klausur" : "Klausur in " + fach.name} aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" disabled={!datum} onClick={speichern}>Speichern</Knopf>}>
      <label className="beschriftet">Datum<input className="feld" type="date" value={datum} onChange={(e) => setDatum(e.target.value)} /></label>
      <label className="beschriftet">Name<input className="feld" value={name} placeholder="Klausur" onChange={(e) => setName(e.target.value)} /></label>
      {hatStoff && (
        <>
          <h3 className="oben-24">Was drankommt</h3>
          <div className="blatt-zeilen oben-8">
            <HakenZeile name="Das ganze Fach" an={ganz} tun={() => { setOrdnerIds([]); setStapelIds([]); }} />
            {ebene(null, 0)}
          </div>
        </>)}
      {aufLoeschen && <button type="button" className="textknopf warnt oben-8" onClick={aufLoeschen}>Klausur löschen</button>}
    </Dialog>
  );
}

/* Der alte Prüfungstermin eines Fachs ist noch keine echte Klausur: Beim
   ersten Speichern bekommt er eine eigene Kennung. */
const echte = (liste) => liste.map((x) => (x.id === "termin" ? { ...neueKlausur(x), name: x.name } : x));

/** Eine Klausur ins Fach schreiben, neu oder geändert. */
export function klausurSpeichern(fach, k, fachAendern) {
  const alle = klausurenVon(fach);
  return fachAendern(fach.id, { klausuren: echte(alle.some((x) => x.id === k.id) ? alle.map((x) => (x.id === k.id ? k : x)) : [...alle, k]) });
}

/** Die Klausuren unten im Fach. */
export default function Klausuren({ fach }) {
  const { fachAendern, stapel, ordner, karten, zustaende, stapelVon } = useDaten();
  const [offen, setOffen] = useState(null);       // "neu" | Klausur
  const [fruehere, setFruehere] = useState(false);
  const kommend = kommendeKlausuren(fach);
  const vorbei = klausurenVon(fach).filter((k) => k.datum && !kommend.includes(k)).sort((a, b) => b.datum - a.datum);
  const pensum = useMemo(() => (kommend.length ? pensumPruefen(karten, zustaende, endspurtStapel(stapelVon, fach, stapel, ordner), fach) : null), [karten, zustaende, stapelVon, fach, stapel, ordner]);
  const loeschen = async (k) => {
    if (!(await bestaetigen({ titel: "Klausur löschen?", ja: "Löschen", text: "Nur der Termin verschwindet. Die Stapel bleiben, wie sie sind." }))) return;
    fachAendern(fach.id, { klausuren: echte(klausurenVon(fach).filter((x) => x.id !== k.id)) });
    setOffen(null);
  };
  const stoff = (k) => {
    if (ganzesFach(k)) return "";
    const n = stapelDerKlausur(k, fach, stapel, ordner).size;
    return n === 1 ? ", ein Stapel" : ", " + n + " Stapel";
  };
  const zeile = (k) => <Zeile key={k.id} name={k.name || "Klausur"} unter={datumLang(k.datum) + stoff(k)} wert={kommend.includes(k) ? tageText(tageBis(k)) : ""} onClick={() => setOffen(k)} />;
  return (
    <section>
      <div className="karten-kopf"><h2>Klausuren</h2><SymbolKnopf symbol="plus" titel="Klausur eintragen" groesse={26} onClick={() => setOffen("neu")} /></div>
      {pensum && pensum.offen > 0 && pensum.tage > 0 && <p className="neben unten-16">{pensum.text}</p>}
      {kommend.map(zeile)}
      {!kommend.length && <p className="neben">Noch keine eingetragen. Ab dreißig Tagen vorher kommen ihre Karten bevorzugt dran.</p>}
      {vorbei.length > 0 && (
        <button type="button" className="textknopf ruhig" aria-expanded={fruehere} onClick={() => setFruehere((x) => !x)}>{vorbei.length === 1 ? "Eine frühere" : vorbei.length + " frühere"}</button>)}
      {fruehere && vorbei.map(zeile)}
      {offen && <KlausurDialog fach={fach} klausur={offen === "neu" ? null : offen} aufSpeichern={(k) => klausurSpeichern(fach, k, fachAendern)}
        aufLoeschen={offen === "neu" ? null : () => loeschen(offen)} aufSchliessen={() => setOffen(null)} />}
    </section>
  );
}
