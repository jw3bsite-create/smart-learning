/*
 * Eine Stapeldatei einlesen: Datei wählen oder Text einfügen, durchsehen,
 * anlegen. Der Stapel entsteht erst auf „Stapel anlegen“ — bis dahin ist
 * nichts gespeichert, und eine fehlerhafte Datei legt gar nichts an.
 */

import React, { useMemo, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { KARTENARTEN } from "../core/model.js";
import { stapeldateiLesen, passendesFach, artenZaehlen, istStapelDateiname } from "../core/stapeldatei.js";
import { abschnitteAusNamen } from "../core/abschnitte.js";
import { id as neueKennung } from "../core/model.js";
import { anzahl } from "../core/util.js";
import { gehe } from "./wege.js";
import { Dialog, Knopf, Symbol, SymbolKnopf } from "./basis.jsx";
import { freieFarbe } from "./Farbwahl.jsx";
import Formel, { Vorderseite } from "./Formel.jsx";

const NEU = "__neu__";

/* Die ersten Karten zur Ansicht — genug, um zu sehen, ob es die richtige Datei ist. */
function Kartenvorschau({ karten }) {
  const gezeigt = karten.slice(0, 6);
  return (
    <div style={{ display: "grid", gap: "var(--a-2)" }}>
      {gezeigt.map((k, i) => (
        <div key={i} className="kachel" style={{ minHeight: 0, padding: "var(--a-3) var(--a-3)", display: "block" }}>
          <div className="klein blass">{KARTENARTEN[k.art]}</div>
          <div><Vorderseite karte={k} /></div>
          {k.art === "mehrschritt" ? (
            <ol className="klein matt" style={{ margin: "var(--a-1) 0 0", paddingLeft: "var(--a-5)" }}>
              {k.schritte.map((s, j) => (
                <li key={j}>{s.frage && <span>{s.frage}: </span>}<Formel text={s.antwort} /></li>
              ))}
            </ol>
          ) : k.definition ? (
            <div className="klein matt oben-4">→ <Formel text={k.definition} /></div>
          ) : null}
        </div>
      ))}
      {karten.length > gezeigt.length && (
        <div className="klein blass">
          … und {anzahl(karten.length - gezeigt.length, "weitere Karte", "weitere Karten")}.
        </div>
      )}
    </div>
  );
}

/* Was beim Ablegen hereinkommt: Dateien, ganze Ordner (rekursiv) oder Text. */
async function ordnerLesen(eintrag) {
  const dateien = [];
  const lesen = async (e) => {
    if (e.isFile) {
      const f = await new Promise((ok, nein) => e.file(ok, nein));
      if (istStapelDateiname(f.name)) dateien.push(f);
    } else if (e.isDirectory) {
      const leser = e.createReader();
      for (;;) {
        const teil = await new Promise((ok, nein) => leser.readEntries(ok, nein));
        if (!teil.length) break;
        for (const x of teil) await lesen(x);
      }
    }
  };
  await lesen(eintrag);
  return dateien;
}

async function abgelegtes(dt) {
  const items = [...(dt.items || [])].filter((i) => i.kind === "file");
  let dateien = [];
  if (items.length && typeof items[0].webkitGetAsEntry === "function") {
    /* Die Einträge sofort holen: Nach dem ersten await ist die Liste leer. */
    const eintraege = items.map((i) => i.webkitGetAsEntry()).filter(Boolean);
    for (const e of eintraege) dateien.push(...await ordnerLesen(e));
  } else {
    dateien = [...(dt.files || [])].filter((f) => istStapelDateiname(f.name));
  }
  const texte = [];
  for (const f of dateien) texte.push({ inhalt: await f.text(), dateiname: f.name || "" });
  if (!texte.length && !items.length) {
    const t = dt.getData?.("text/plain") || "";
    if (t.trim()) texte.push({ inhalt: t, dateiname: "" });
  }
  return texte;
}

let zaehler = 0;
const eintragVon = (x) => ({ key: ++zaehler, inhalt: x.inhalt, dateiname: x.dateiname || "", titel: null, fachWahl: null });

export default function StapeldateiEinfuhr({ fachId = null, ordnerId = null, anfang = null, aufSchliessen }) {
  const { faecher, fachAnlegen, stapelAnlegen, stapelAendern, kartenAnlegenViele } = useDaten();
  const datei = useRef(null);
  const [eintraege, setEintraege] = useState(() => (anfang?.inhalt ? [eintragVon(anfang)] : []));
  const [text, setText] = useState("");
  const [ueber, setUeber] = useState(false);       // etwas wird über den Dialog gezogen
  const [offen, setOffen] = useState(null);        // Schlüssel des Eintrags mit aufgeklappter Durchsicht
  const [legtAn, setLegtAn] = useState(false);
  const [meldung, setMeldung] = useState("");

  const lebende = faecher.filter((f) => !f.deleted)
    .sort((a, b) => (a.name || "").localeCompare(b.name || "", "de"));

  /* Jeder Eintrag wird gelesen; Vorgaben für Fach und Titel kommen aus der Datei. */
  const gelesen = useMemo(() => eintraege.map((e) => {
    const g = stapeldateiLesen(e.inhalt, { dateiname: e.dateiname });
    const stapel = g.stapel || null;
    /* Das Fach der Seite, von der man kommt; sonst das gleichnamige aus der
       Datei; gibt es das nicht, ein neues dieses Namens. */
    const vorschlag = fachId || (!stapel?.fach ? "" : passendesFach(stapel.fach, faecher)?.id || NEU);
    return { ...e, g, stapel, fach: e.fachWahl ?? vorschlag,
      derTitel: e.titel ?? stapel?.titel ?? "" };
  }), [eintraege, faecher, fachId]);
  const gueltige = gelesen.filter((e) => e.stapel);

  const hinzu = (liste) => {
    if (!liste.length) { setMeldung("Darin war nichts Lesbares (.json, .csv, .tsv, .txt)."); return; }
    setMeldung("");
    setEintraege((alt) => [...alt, ...liste.map(eintragVon)]);
  };
  const dateienGewaehlt = async (fs) => {
    const liste = [];
    for (const f of [...(fs || [])]) liste.push({ inhalt: await f.text(), dateiname: f.name || "" });
    hinzu(liste);
  };
  const aendern = (key, was) => setEintraege((alt) => alt.map((e) => (e.key === key ? { ...e, ...was } : e)));
  const entfernen = (key) => setEintraege((alt) => alt.filter((e) => e.key !== key));

  const anlegen = async () => {
    if (!gueltige.length || legtAn) return;
    setLegtAn(true);
    try {
      const neueFaecher = new Map();          // Name → Kennung: ein neues Fach nur einmal
      const angelegt = [];
      for (const e of gueltige) {
        let subjectId = e.fach || null;
        if (e.fach === NEU) {
          if (!neueFaecher.has(e.stapel.fach)) {
            neueFaecher.set(e.stapel.fach, (await fachAnlegen(e.stapel.fach, freieFarbe(faecher))).id);
          }
          subjectId = neueFaecher.get(e.stapel.fach);
        }
        const s = await stapelAnlegen(e.derTitel.trim() || e.stapel.titel, ordnerId);
        /* Überschriften aus der Datei: gleiche Namen ein Abschnitt. */
        const { abschnitte, idVon } = abschnitteAusNamen(e.stapel.karten.map((k) => k.abschnitt),
          () => neueKennung("a"));
        await stapelAendern(s.id, {
          ...(subjectId ? { subjectId } : {}),
          ...(e.stapel.beschreibung ? { description: e.stapel.beschreibung } : {}),
          ...(abschnitte.length ? { abschnitte } : {}),
        });
        await kartenAnlegenViele(s.id, e.stapel.karten.map((k) => ({ ...k, abschnitt: idVon(k.abschnitt) })));
        angelegt.push({ id: s.id, subjectId });
      }
      aufSchliessen();
      const faecherDavon = new Set(angelegt.map((x) => x.subjectId));
      if (angelegt.length === 1) gehe("/stapel/" + angelegt[0].id);
      else if (faecherDavon.size === 1 && angelegt[0].subjectId) gehe("/fach/" + angelegt[0].subjectId);
      else gehe("/");
    } finally {
      setLegtAn(false);
    }
  };

  const gesamtKarten = gueltige.reduce((n, e) => n + e.stapel.karten.length, 0);
  const einzeln = gelesen.length === 1 ? gelesen[0] : null;

  /* Ablegen: über den ganzen Dialog, nicht nur über eine Fläche darin. */
  const ablegen = {
    onDragOver: (e) => { e.preventDefault(); setUeber(true); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setUeber(false); },
    onDrop: async (e) => {
      e.preventDefault(); setUeber(false);
      hinzu(await abgelegtes(e.dataTransfer));
    },
  };

  return (
    <Dialog titel="Stapeldatei einlesen" weit aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" disabled={!gueltige.length || legtAn} onClick={anlegen}>
          {gueltige.length > 1
            ? anzahl(gueltige.length, "Stapel", "Stapel") + " anlegen (" + anzahl(gesamtKarten, "Karte", "Karten") + ")"
            : gueltige.length === 1
              ? "Stapel anlegen (" + anzahl(gesamtKarten, "Karte", "Karten") + ")"
              : "Stapel anlegen"}
        </Knopf>
      </>}>
      <div {...ablegen} style={ueber ? { outline: "2px dashed var(--akzent-rand)", outlineOffset: 4, borderRadius: 8 } : undefined}>
      <p className="klein blass oben-0">
        Eine Stapeldatei (.json) trägt einen ganzen Stapel: Karten, Lückentexte,
        Rechenwege mit Schritten, Hinweise und Formeln. Auch eine Tabelle (.csv,
        mit Komma, Semikolon oder Tabulator) geht: Eine Spalte „Thema“ oder
        „Abschnitt“ — oder bei drei Spalten die erste — ergibt Abschnitte.
        Du kannst mehrere Dateien auf einmal wählen oder einen ganzen Ordner —
        oder Dateien und Text einfach hierher ziehen.
      </p>

      <div className="reihe umbruch" style={{ gap: "var(--a-2)", marginBottom: "var(--a-2)" }}>
        <input ref={datei} type="file" multiple
          accept=".json,application/json,.csv,text/csv,.tsv,.txt,text/plain"
          style={{ display: "none" }}
          onChange={(e) => { dateienGewaehlt(e.target.files); e.target.value = ""; }} />
        <Knopf art="voll" symbol="hinauf" onClick={() => datei.current?.click()}>
          {eintraege.length ? "Weitere Dateien" : "Dateien auswählen"}
        </Knopf>
        {eintraege.length > 0 && (
          <Knopf art="klein leer" onClick={() => { setEintraege([]); setMeldung(""); }}>
            Leeren
          </Knopf>
        )}
      </div>
      {meldung && <div className="rueckmeldung schlecht klein oben-4">{meldung}</div>}

      {!eintraege.length && (
        <textarea className="feld"
          style={{ minHeight: 120, fontFamily: "ui-monospace, monospace", fontSize: "max(16px, var(--s-4))" }}
          placeholder="… oder den Text der Stapeldatei hier einfügen"
          value={text}
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            /* Erst, wenn der Text ein Stapel ist, wird er ein Eintrag; vorher
               tippt oder fügt man noch ein. */
            if (t.trim() && stapeldateiLesen(t).stapel) { setEintraege([eintragVon({ inhalt: t })]); setText(""); }
          }} />
      )}
      {!eintraege.length && text.trim() && (() => {
        const g = stapeldateiLesen(text);
        return g.stapel ? null : (
          <div className="rueckmeldung schlecht klein oben-12">
            <strong>Nichts angelegt.</strong>
            <ul style={{ margin: "var(--a-2) 0 0", paddingLeft: "var(--a-4)" }}>
              {g.fehler.slice(0, 8).map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          </div>
        );
      })()}

      {einzeln && !einzeln.stapel && (
        <div className="rueckmeldung schlecht klein oben-12">
          <strong>Nichts angelegt.</strong>
          <ul style={{ margin: "var(--a-2) 0 0", paddingLeft: "var(--a-4)" }}>
            {einzeln.g.fehler.slice(0, 8).map((f, i) => <li key={i}>{f}</li>)}
            {einzeln.g.fehler.length > 8 && <li>… und {einzeln.g.fehler.length - 8} weitere.</li>}
          </ul>
        </div>
      )}

      {gelesen.map((e) => {
        const arten = e.stapel ? artenZaehlen(e.stapel.karten) : {};
        return (
          <div key={e.key} className={einzeln ? "" : "kachel oben-12"}
            style={einzeln ? undefined : { display: "block", minHeight: 0, padding: "10px 12px" }}>
            {!einzeln && (
              <div className="reihe unten-4">
                <span className="dehnen klein blass">{e.dateiname || "Eingefügter Text"}</span>
                <SymbolKnopf symbol="kreuz" titel="Entfernen" onClick={() => entfernen(e.key)} />
              </div>
            )}
            {!e.stapel && !einzeln && (
              <div className="rueckmeldung schlecht klein">
                <strong>Wird nicht angelegt.</strong>
                <ul style={{ margin: "var(--a-2) 0 0", paddingLeft: "var(--a-4)" }}>
                  {e.g.fehler.slice(0, 4).map((f, i) => <li key={i}>{f}</li>)}
                  {e.g.fehler.length > 4 && <li>… und {e.g.fehler.length - 4} weitere.</li>}
                </ul>
              </div>
            )}
            {e.stapel && (
              <>
                <div className="rueckmeldung gut klein oben-4">
                  <Symbol name="haken" groesse={15} />{" "}
                  {Object.entries(arten).map(([art, n]) => n + " × " + KARTENARTEN[art]).join(", ")}
                  {e.g.hinweise.length > 0 && (
                    <ul style={{ margin: "var(--a-2) 0 0", paddingLeft: "var(--a-4)" }}>
                      {e.g.hinweise.map((h, i) => <li key={i}>{h}</li>)}
                    </ul>
                  )}
                </div>
                <div className="antwort-gitter" style={{ gap: "var(--a-3)", marginTop: "var(--a-4)" }}>
                  <div>
                    <label className="beschriftung">Titel</label>
                    <input className="feld" value={e.derTitel} onChange={(ev) => aendern(e.key, { titel: ev.target.value })} />
                  </div>
                  <div>
                    <label className="beschriftung">Fach</label>
                    <select className="feld" value={e.fach} onChange={(ev) => aendern(e.key, { fachWahl: ev.target.value })}>
                      <option value="">Kein Fach</option>
                      {lebende.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                      {e.stapel.fach && !passendesFach(e.stapel.fach, faecher) && (
                        <option value={NEU}>Neues Fach „{e.stapel.fach}“</option>
                      )}
                    </select>
                  </div>
                </div>
                {einzeln ? (
                  <>
                    <label className="beschriftung oben-16">Durchsicht</label>
                    <Kartenvorschau karten={e.stapel.karten} />
                  </>
                ) : (
                  <>
                    <div className="oben-8">
                      <Knopf art="klein leer" onClick={() => setOffen(offen === e.key ? null : e.key)}>
                        {offen === e.key ? "Durchsicht schließen" : "Durchsehen (" + anzahl(e.stapel.karten.length, "Karte", "Karten") + ")"}
                      </Knopf>
                    </div>
                    {offen === e.key && <div className="oben-8"><Kartenvorschau karten={e.stapel.karten} /></div>}
                  </>
                )}
              </>
            )}
          </div>
        );
      })}
      </div>
    </Dialog>
  );
}
