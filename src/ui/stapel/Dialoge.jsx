/* Angaben, Ruhen lassen und Zusammenführen: die Blätter der Stapelseite. */

import React, { useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { SPRACHEN } from "../../core/speech.js";
import { Dialog, Knopf, Pillen } from "../basis.jsx";

const angelegt = (ms) => new Date(ms).toLocaleDateString("de-DE", { day: "numeric", month: "long",
  ...(new Date(ms).getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });

export function AngabenDialog({ stapel, aufSchliessen }) {
  const { stapelAendern, faecher } = useDaten();
  const setzen = (feld) => (e) => stapelAendern(stapel.id, { [feld]: e.target.value });
  const Sprache = ({ feld, name }) => (
    <label className="beschriftet">{name}
      <select className="feld" value={stapel[feld]} onChange={setzen(feld)}>{SPRACHEN.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>);
  return (
    <Dialog titel="Angaben" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      <label className="beschriftet">Name<input className="feld" value={stapel.title} onChange={setzen("title")} /></label>
      <label className="beschriftet">Fach
        <select className="feld" value={stapel.subjectId || ""} onChange={(e) => stapelAendern(stapel.id, { subjectId: e.target.value || null })}>
          <option value="">Ohne Fach</option>{faecher.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select></label>
      <label className="beschriftet">Beschreibung<textarea className="feld" value={stapel.description || ""} onChange={setzen("description")} /></label>
      <div className="knopf-paar">{Sprache({ feld: "termLang", name: "Sprache der Frage" })}{Sprache({ feld: "defLang", name: "Sprache der Antwort" })}</div>
      <p className="neben erklaerung">Die Sprache bestimmt, welche Stimme vorliest.</p>
      {stapel.createdAt && <p className="neben oben-8">Angelegt am {angelegt(stapel.createdAt)}.</p>}
    </Dialog>
  );
}

/*
 * Einen Stapel im Abrufen ruhen lassen (core/model.js, `ruht`), etwa wenn der
 * frühere Stoff für die nächste Arbeit nicht gebraucht wird.
 */
export function RuhenDialog({ stapel, aufSchliessen }) {
  const { stapelAendern } = useDaten();
  const [tage, setTage] = useState(50);
  return (
    <Dialog titel="Ruhen lassen?" aufSchliessen={aufSchliessen} fuss={<>
      <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
      <Knopf art="voll" onClick={() => { stapelAendern(stapel.id, { ruht: { seit: Date.now(), tage } }); aufSchliessen(); }}>Ruhen lassen</Knopf></>}>
      <p className="neben unten-16">Der Stapel kommt im Abrufen nicht mehr dran und zählt nicht mehr als fällig. Was in der Zeit fällig wird, wartet und ist danach eher vergessen. Zurückholen kannst du ihn jederzeit.</p>
      <p className="unten-8">Erinnern nach Tagen</p>
      <Pillen label="Erinnern nach Tagen" wahl={[14, 30, 50, 90].map((t) => ({ wert: t, name: String(t) }))} wert={tage} setzen={setTage} />
      <p className="neben oben-12 unten-8">Dann steht unter „Mehr“ ganz oben, dass er noch ruht.</p>
    </Dialog>
  );
}

/* Die Karten ziehen mit Lernstand um, jede Quelle wird ein Abschnitt, die
   leeren Stapel gehen in den Papierkorb. */
export function ZusammenDialog({ stapel: ziel, aufSchliessen }) {
  const { stapel, faecher, stapelZusammenfuehren } = useDaten();
  const [gewaehlt, setGewaehlt] = useState([]);
  const fachName = (id) => faecher.find((f) => f.id === id)?.name || "Ohne Fach";
  const andere = stapel.filter((s) => !s.deleted && s.id !== ziel.id)
    .sort((a, b) => (a.subjectId === ziel.subjectId ? 0 : 1) - (b.subjectId === ziel.subjectId ? 0 : 1) || String(a.title).localeCompare(String(b.title), "de"));
  const um = (id) => setGewaehlt((alt) => (alt.includes(id) ? alt.filter((x) => x !== id) : [...alt, id]));
  return (
    <Dialog titel="Hierher holen" aufSchliessen={aufSchliessen} fuss={<>
      <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
      <Knopf art="voll" disabled={!gewaehlt.length} onClick={async () => { await stapelZusammenfuehren(ziel.id, gewaehlt); aufSchliessen(); }}>
        {gewaehlt.length > 1 ? gewaehlt.length + " Stapel holen" : "Holen"}</Knopf></>}>
      <p className="neben unten-8">{andere.length ? "Die Karten ziehen mit ihrem Lernstand um, jeder Stapel wird ein Abschnitt. Die leeren Stapel gehen in den Papierkorb." : "Es gibt keinen anderen Stapel."}</p>
      {andere.map((s) => (
        <label key={s.id} className="schalter"><input type="checkbox" checked={gewaehlt.includes(s.id)} onChange={() => um(s.id)} />
          <span>{s.title || "Ohne Titel"}<span className="zeile-unter">{fachName(s.subjectId)}</span></span></label>))}
    </Dialog>
  );
}
