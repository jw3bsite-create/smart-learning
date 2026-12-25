/* Die Blätter eines Fachs: Name, Abrufen einstellen, Auswahl, Holen, Ordnen. */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { empfohleneRetention, RETENTION_MIN, RETENTION_MAX } from "../../core/massnahmen.js";
import { heuteAnstehend, lastprognose, zustaendeImPlan } from "../../core/warteschlange.js";
import { fachordnerPfad } from "../../core/fachordner.js";
import { prioritaetVon, ruht, PRIORITAETEN } from "../../core/model.js";
import { verschiebe } from "../../core/ordnen.js";
import { abrufKnopf } from "../../core/stapelseite.js";
import { groesseFuerRunde } from "../rundenwahl.js";
import { gehe } from "../wege.js";
import { useZiehen } from "../ziehen.js";
import { Dialog, FachPunkt, HakenZeile, Knopf, Pillen, Regler, Symbol, SymbolKnopf, useMerker } from "../basis.jsx";
import Farbwahl, { Farbprobe } from "../Farbwahl.jsx";

const nachTitel = (a, b) => (a.title || "").localeCompare(b.title || "", "de");
const umschalten = (liste, id) => (liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id]);

export function NameUndFarbe({ fach, aufSchliessen }) {
  const { fachAendern } = useDaten();
  const [name, setName] = useState(fach.name);
  const fertig = () => { if (name.trim() && name.trim() !== fach.name) fachAendern(fach.id, { name: name.trim() }); aufSchliessen(); };
  return (
    <Dialog titel="Name und Farbe" aufSchliessen={fertig} fuss={<Knopf art="voll" onClick={fertig}>Fertig</Knopf>}>
      <Farbprobe farbe={fach.farbe} name={name.trim() || fach.name} />
      <input className="feld unten-16" value={name} aria-label="Name des Fachs" onChange={(e) => setName(e.target.value)} />
      <Farbwahl wert={fach.farbe} setzen={(farbe) => fachAendern(fach.id, { farbe })} />
    </Dialog>
  );
}

const Stand = ({ name, wert }) => <div className="wahl-kopf"><h3>{name}</h3><span className="neben">{wert}</span></div>;

export function AbrufenEinstellen({ fach, aufSchliessen }) {
  const { fachAendern, karten, zustaende, stapelVon } = useDaten();
  const setzen = (feld) => (wert) => fachAendern(fach.id, { [feld]: wert });
  const ziel = Math.round((Number(fach.zielRetention) || 0.9) * 100);
  const empfohlen = empfohleneRetention(fach.name);
  const neu = Number(fach.neuProTag) || 0;
  const last = useMemo(() => lastprognose(zustaendeImPlan(karten, zustaende, stapelVon, fach.id), neu).heute, [karten, zustaende, stapelVon, fach.id, neu]);
  const beide = (fach.richtungen || ["td"]).includes("dt");
  return (
    <Dialog titel="Abrufen einstellen" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      <Stand name="So sicher willst du sein" wert={ziel + " %"} />
      <Regler name="So sicher willst du sein" text={ziel + " Prozent"} wert={ziel / 100} von={RETENTION_MIN} bis={RETENTION_MAX} schritt={0.01} setzen={setzen("zielRetention")} />
      <p className="neben">Kommt eine Karte wieder, weißt du sie in {ziel} von 100 Fällen noch. Mehr heißt deutlich mehr Wiederholungen.</p>
      {empfohlen !== null && Math.round(empfohlen * 100) !== ziel && (
        <button type="button" className="textknopf" onClick={() => setzen("zielRetention")(empfohlen)}>{Math.round(empfohlen * 100)} % nehmen, das reicht für dieses Fach</button>)}

      <Stand name="Neue Karten am Tag" wert={neu === 0 ? "keine" : "bis zu " + neu} />
      <Regler name="Neue Karten am Tag" wert={neu} von={0} bis={60} setzen={setzen("neuProTag")} />
      <p className="neben">{neu === 0 ? "Du wiederholst nur, Neues kommt nicht dazu." : "Jede kommt über die Monate mehrmals wieder. Auf Dauer sind das hier etwa " + last + " Abfragen am Tag."}</p>

      <div className="wahl-kopf"><h3>In der Schnellrunde</h3></div>
      <Pillen label="Dringlichkeit in der Schnellrunde" wert={prioritaetVon(fach)} setzen={setzen("prioritaet")}
        wahl={[1, 2, 3].map((p) => ({ wert: p, name: PRIORITAETEN[p].name }))} />
      <p className="neben oben-12">Wie oft das Fach drankommt, wenn du in der Schnellrunde frei übst. Deine Termine ändern sich dadurch nicht.</p>

      <label className="schalter oben-24"><input type="checkbox" checked={beide} onChange={(e) => setzen("richtungen")(e.target.checked ? ["td", "dt"] : ["td"])} />
        <span>Beide Richtungen abfragen<span className="zeile-unter">Gut für Vokabeln. Stapel mit eigener Einstellung behalten sie.</span></span></label>
    </Dialog>
  );
}

/** Für eine Arbeit nur einen Teil des Fachs abrufen; der Rest bleibt fällig. */
export function NurBestimmte({ fach, aufSchliessen }) {
  const { stapel, ordner, karten, zustaende, stapelVon, faecher } = useDaten();
  const [gemerkt, setGemerkt] = useMerker("abrufStapel:" + fach.id, []);
  const eigene = stapel.filter((s) => !s.deleted && s.subjectId === fach.id);
  const waehlbar = new Set(eigene.filter((s) => !ruht(s)).map((s) => s.id));
  const gewaehlt = gemerkt.filter((id) => waehlbar.has(id));
  const ordnerHier = ordner.filter((o) => !o.deleted && o.subjectId === fach.id)
    .map((o) => ({ id: o.id, name: fachordnerPfad(ordner, o.id).map((x) => x.name).join(" › ") })).sort((a, b) => a.name.localeCompare(b.name, "de"));
  const kennt = new Set(ordnerHier.map((o) => o.id));
  const gruppen = [...ordnerHier.map((o) => ({ ...o, drin: eigene.filter((s) => s.folderId === o.id) })),
    { id: null, name: null, drin: eigene.filter((s) => !kennt.has(s.folderId)) }].filter((g) => g.drin.length);
  const heute = gewaehlt.length ? heuteAnstehend({ karten, zustaende, fach, faecherVon: () => faecher,
    stapelVon: (id) => (gewaehlt.includes(id) ? stapelVon(id) : null) }).gesamt : 0;
  const { text, menge } = abrufKnopf(heute);
  return (
    <Dialog titel="Welche Stapel?" aufSchliessen={aufSchliessen} fuss={
      <Knopf art="voll" disabled={!heute} onClick={() => { groesseFuerRunde(menge); gehe("/abrufen/" + fach.id + "/stapel/" + gewaehlt.join(",")); }}>
        {!gewaehlt.length ? "Stapel wählen" : heute ? text : "Heute ist hier nichts fällig"}</Knopf>}>
      <p className="neben unten-8">Etwa für eine Arbeit. Was in den übrigen fällig ist, wartet und kommt beim nächsten Mal dran.</p>
      <div className="blatt-zeilen">
        {gruppen.map((g) => {
          const frei = g.drin.filter((s) => waehlbar.has(s.id)).map((s) => s.id);
          const alle = frei.length > 0 && frei.every((id) => gewaehlt.includes(id));
          return (
            <React.Fragment key={g.id || "oben"}>
              {g.name && <HakenZeile name={g.name} an={alle} disabled={!frei.length} tun={() => setGemerkt((alt) => [...alt.filter((x) => !frei.includes(x)), ...(alle ? [] : frei)])} />}
              {[...g.drin].sort(nachTitel).map((s) => (
                <HakenZeile key={s.id} tief={g.name ? 1 : 0} name={s.title || "Ohne Titel"} unter={ruht(s) ? "Ruht gerade" : null} disabled={!waehlbar.has(s.id)}
                  an={gewaehlt.includes(s.id)} tun={() => setGemerkt((alt) => umschalten(alt, s.id))} />))}
            </React.Fragment>);
        })}
      </div>
    </Dialog>
  );
}

/** Vorhandene Stapel ins Fach oder in einen seiner Ordner holen. */
export function StapelHolen({ fach, ordnerId = null, aufSchliessen }) {
  const { stapel, faecher, stapelAendern } = useDaten();
  const [gewaehlt, setGewaehlt] = useState([]);
  const andere = stapel.filter((s) => !s.deleted && (ordnerId ? s.folderId !== ordnerId : s.subjectId !== fach.id))
    .sort((a, b) => (a.subjectId ? 1 : 0) - (b.subjectId ? 1 : 0) || nachTitel(a, b));
  const holen = async () => {
    for (const id of gewaehlt) await stapelAendern(id, { subjectId: fach.id, ...(ordnerId ? { folderId: ordnerId } : {}) });
    aufSchliessen();
  };
  return (
    <Dialog titel="Hierher holen" aufSchliessen={aufSchliessen} fuss={andere.length > 0 && (
      <Knopf art="voll" disabled={!gewaehlt.length} onClick={holen}>{gewaehlt.length > 1 ? gewaehlt.length + " Stapel holen" : "Holen"}</Knopf>)}>
      <p className="neben unten-8">{andere.length ? "Karten und Lernstand ziehen mit." : "Alle Stapel sind schon hier."}</p>
      <div className="blatt-zeilen">
        {andere.map((s) => (
          <HakenZeile key={s.id} name={s.title || "Ohne Titel"} unter={s.subjectId === fach.id ? fach.name : faecher.find((f) => f.id === s.subjectId)?.name || "Ohne Fach"}
            an={gewaehlt.includes(s.id)} tun={() => setGewaehlt((alt) => umschalten(alt, s.id))} />))}
      </div>
    </Dialog>
  );
}

/** Die Reihenfolge der Fächer: am Griff ziehen oder mit den Pfeilen. */
export function FaecherOrdnen({ aufSchliessen }) {
  const { faecher, faecherOrdnen } = useDaten();
  const kennungen = faecher.map((f) => f.id);
  const { zeile, griff } = useZiehen({ kennungen, aufOrdnen: faecherOrdnen, abstand: 0 });
  const ruecke = (i, nach) => () => faecherOrdnen(verschiebe(kennungen, i, nach));
  return (
    <Dialog titel="Fächer ordnen" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      {faecher.map((f, i) => {
        const z = zeile(f.id, i);
        return (
          <div key={f.id} {...z} className={"ordnen-zeile" + (z.className ? " " + z.className : "")}>
            <span className="ordnen-griff" {...griff(f.id)}><Symbol name="griff" groesse={24} strokeWidth={3} /></span>
            <FachPunkt farbe={f.farbe} /><span className="dehnen">{f.name}</span>
            <SymbolKnopf symbol="hoch" titel={f.name + " nach oben"} disabled={i === 0} onClick={ruecke(i, i - 1)} />
            <SymbolKnopf symbol="runter" titel={f.name + " nach unten"} disabled={i === faecher.length - 1} onClick={ruecke(i, i + 1)} />
          </div>);
      })}
    </Dialog>
  );
}
