/*
 * Die Seite eines Fachs: sein Material an einem Ort.
 *
 * Bis hierher gab es zwei Wege zu den Stapeln eines Fachs, und beide waren
 * Umwege: über die Ordner, die mit dem Fach nichts zu tun haben müssen, oder
 * über „Stapel zuordnen" im Menü der Fachübersicht, eine lange Liste aller
 * Stapel. Wer auf „Ethik" klickt, will sehen, was er für Ethik hat — und dort
 * Neues anlegen.
 *
 * Zwei Begriffe bleiben dabei getrennt, weil sie Verschiedenes sagen:
 * Der **Ordner** sagt, wo ein Stapel liegt. Das **Fach** sagt, wofür er zählt —
 * im Abrufen, im Fragemodus, bei der Prüfung. Ein Stapel gehört zu genau einem
 * Fach, liegt aber in einem beliebigen Ordner.
 *
 * Mit der Regel „keine Selbstauswahl der Wiederholungskarten" verträgt sich
 * das: Diese Seite zeigt und ordnet Material. Was beim Abrufen drankommt,
 * entscheidet weiter der Plan.
 *
 * Innerhalb eines Fachs gibt es Ordner („Analysis", „Klausur 1"), damit
 * zwanzig Stapel nicht alphabetisch durcheinanderstehen. Sie ordnen nur;
 * abgerufen wird weiter das ganze Fach. Die Regeln stehen in
 * core/fachordner.js. Dieselbe Seite zeigt das Fach (`ordnerId` leer) und
 * jeden seiner Ordner.
 */

import { ZurueckKnopf, titelKlasse } from "./basis.jsx";
import { zurueck } from "../App.jsx";
import { klausurJeStapel } from "../core/klausuren.js";
import KlausurenTeil from "./Klausuren.jsx";
import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { fachZaehlung, heuteAnstehend, stapelStand, zustaendeImPlan, pensumPruefen, tageBisPruefung } from "../core/warteschlange.js";
import { kalibrierungJeFach, kalibrierungInWorten } from "../core/kalibrierung.js";
import { tiefenprofil } from "../core/tiefenprofil.js";
import { Tiefenprofil, ProfilZeile } from "./Tiefenprofil.jsx";
import {
  ordnerImFach, stapelImFach, fachordnerZweig, fachordnerPfad, abrufStapel, OBEN,
} from "../core/fachordner.js";
import { anzahl } from "../core/util.js";
import { ruht } from "../core/model.js";
import { punkteText } from "../core/noten.js";
import { gehe, erstellenOeffnen } from "../App.jsx";
import { StapelKachel } from "./Bibliothek.jsx";
import { FachEinstellungen } from "./Faecher.jsx";
import { punkteZuLernfach } from "./Noten.jsx";
import StapeldateiEinfuhr from "./Stapeldatei.jsx";
import ReaktionDesTages from "./Reaktion.jsx";
import { chemieFach } from "../core/reaktionen.js";
import { erfragen, bestaetigen } from "./Rueckfragen.jsx";
import {
  Symbol, SymbolKnopf, Knopf, Menue, MenuePunkt, Leer, Dialog, FachPunkt, KLICKBAR, useMerker,
} from "./basis.jsx";

const nachTitel = (a, b) => (a.title || "").localeCompare(b.title || "", "de");
const pfadText = (ordner, kennung) => fachordnerPfad(ordner, kennung).map((o) => o.name).join(" › ");

export default function FachSeite({ fachId, ordnerId = null }) {
  const {
    faecher, ordner, stapel, karten, kartenNachStapel, zustaende, stapelVon,
    stapelAnlegen, stapelAendern, notenfaecher, ordnerAnlegen, ordnerAendern, ordnerAufloesen,
    reviews, fachLoeschen,
  } = useDaten();
  const [hinzufuegen, setHinzufuegen] = useState(false);
  const [einstellungen, setEinstellungen] = useState(false);
  const kalAlle = useMemo(() => kalibrierungJeFach(reviews), [reviews]);
  const [liestEin, setLiestEin] = useState(false);
  const [verschiebt, setVerschiebt] = useState(null);
  const [waehltAbruf, setWaehltAbruf] = useState(false);
  const [abrufWahl, setAbrufWahl] = useMerker("abrufStapel:" + fachId, []);

  const fach = faecher.find((f) => f.id === fachId) || null;
  const derOrdner = ordnerId
    ? ordner.find((o) => o.id === ordnerId && o.subjectId === fachId && !o.deleted) || null
    : null;
  const hier = derOrdner ? derOrdner.id : null;

  const alleImFach = useMemo(() => stapel.filter((s) => !s.deleted && s.subjectId === fachId),
    [stapel, fachId]);
  const eigene = useMemo(() => stapelImFach(stapel, ordner, fachId, hier).sort(nachTitel),
    [stapel, ordner, fachId, hier]);
  const unterordner = useMemo(() => ordnerImFach(ordner, fachId, hier), [ordner, fachId, hier]);
  const ordnerDesFachs = useMemo(() => ordner
    .filter((o) => o.subjectId === fachId && !o.deleted)
    .sort((a, b) => pfadText(ordner, a.id).localeCompare(pfadText(ordner, b.id), "de")),
  [ordner, fachId]);
  /* Was sich hierher holen lässt: im Fach alles aus anderen Fächern, im
     Ordner alles, was nicht schon in ihm liegt. */
  const andere = useMemo(() => stapel
    .filter((s) => !s.deleted && (hier ? s.folderId !== hier : s.subjectId !== fachId))
    .sort(nachTitel),
  [stapel, fachId, hier]);

  if (!fach || (ordnerId && !derOrdner)) {
    return (
      <div className="mitte">
        <Leer titel={fach ? "Ordner nicht gefunden" : "Fach nicht gefunden"}
          text="Vielleicht wurde er gelöscht oder aufgelöst.">
          <Knopf onClick={() => gehe(fach ? "/fach/" + fach.id : "/faecher")}>
            {fach ? "Zu " + fach.name : "Zu den Fächern"}
          </Knopf>
        </Leer>
      </div>
    );
  }

  const z = fachZaehlung(karten, zustaende, stapelVon, fach.id);
  const alleStapelDesFachs = stapel.filter((s) => !s.deleted && s.subjectId === fach.id);
  /* Was in diesem Ordner (samt Unterordnern) ansteht. */
  const imOrdner = derOrdner ? abrufStapel(stapel, ordner, fach.id, [derOrdner.id]) : null;
  const zOrdner = derOrdner
    ? fachZaehlung(karten, zustaende, (id) => (imOrdner.has(id) ? stapelVon(id) : null), fach.id) : z;
  /* Was das Abrufen hier heute bringt: Fälliges und neue bis zum Tageslimit
     des Fachs — nicht alle nie gesehenen. */
  const heute = heuteAnstehend({
    karten, zustaende, faecherVon: () => faecher, fach,
    stapelVon: derOrdner ? (id) => (imOrdner.has(id) ? stapelVon(id) : null) : stapelVon,
  });
  const offen = heute.gesamt;
  const profilZustaende = zustaendeImPlan(karten, zustaende,
    derOrdner ? (id) => (imOrdner.has(id) ? stapelVon(id) : null) : stapelVon, fach.id);
  const profilZaehlung = tiefenprofil(profilZustaende).zaehlung;
  /* Die Marke „Klausur in 6 Tagen“ an den Stapeln (core/klausuren.js). */
  const klausurJe = klausurJeStapel([fach], stapel, ordner);
  const punkte = punkteZuLernfach(notenfaecher, fach.id);
  const fachName = (id) => faecher.find((f) => f.id === id)?.name;
  const ordnerName = (id) => ordner.find((o) => o.id === id)?.name;
  const pfad = derOrdner ? fachordnerPfad(ordner, derOrdner.id) : [];
  const leer = eigene.length === 0 && unterordner.length === 0;
  const zumOrdner = (kennung) => gehe("/fach/" + fach.id + (kennung ? "/ordner/" + kennung : ""));

  /* Ein neuer Stapel gehoert sofort zum Fach und zum Ordner, in dem man
     steht — sonst muesste man ihn danach erst suchen und einsortieren. */
  const neuerStapel = async () => {
    const s = await stapelAnlegen("Neuer Stapel", hier);
    await stapelAendern(s.id, { subjectId: fach.id });
    gehe("/stapel/" + s.id + "/bearbeiten");
  };

  const neuerOrdner = async () => {
    const name = await erfragen({
      titel: "Neuer Ordner in " + (derOrdner ? derOrdner.name : fach.name),
      platzhalter: "etwa Analysis oder Klausur 1", ja: "Anlegen",
    });
    if (name) await ordnerAnlegen(name, hier, fach.id);
  };

  const umbenennen = async (o) => {
    const name = await erfragen({ titel: "Ordner umbenennen", vorgabe: o.name, ja: "Umbenennen" });
    if (name) await ordnerAendern(o.id, { name });
  };

  const aufloesen = async (o) => {
    const drin = stapel.filter((s) => !s.deleted && s.folderId === o.id).length;
    const ok = await bestaetigen({
      titel: "„" + o.name + "“ auflösen?",
      text: (drin ? anzahl(drin, "Stapel rückt", "Stapel rücken") + " eine Ebene hinauf. " : "")
        + "Kein Stapel und keine Karte wird gelöscht, nur der Ordner verschwindet.",
      ja: "Auflösen",
    });
    if (!ok) return;
    await ordnerAufloesen(o.id);
    if (o.id === hier) zumOrdner(o.parentId || null);
  };

  /* Stapel auf eine Ordnerkachel ziehen (am Rechner). */
  const ablegen = (e, zielOrdner) => {
    e.preventDefault();
    const kennung = e.dataTransfer.getData("text/kk");
    if (kennung) stapelAendern(kennung, { subjectId: fach.id, folderId: zielOrdner });
  };

  const verschieben = (zielOrdner) => {
    stapelAendern(verschiebt.id, { folderId: zielOrdner });
    setVerschiebt(null);
  };

  const inNeuenOrdner = async () => {
    const s = verschiebt;
    const name = await erfragen({ titel: "Neuer Ordner in " + fach.name,
      platzhalter: "etwa Analysis oder Klausur 1", ja: "Anlegen und verschieben" });
    if (!name) return;
    const o = await ordnerAnlegen(name, null, fach.id);
    await stapelAendern(s.id, { folderId: o.id });
    setVerschiebt(null);
  };

  const menue = (s) => (
    <>
      <MenuePunkt symbol="blitz" onClick={() => gehe("/stapel/" + s.id + "/lernen")}>Lernen</MenuePunkt>
      <MenuePunkt symbol="stift" onClick={() => gehe("/stapel/" + s.id + "/bearbeiten")}>Bearbeiten</MenuePunkt>
      <MenuePunkt symbol="ordner" onClick={() => setVerschiebt(s)}>In Ordner verschieben …</MenuePunkt>
      <hr />
      <MenuePunkt symbol="kreuz" onClick={() => stapelAendern(s.id, { subjectId: null })}>
        Aus diesem Fach nehmen
      </MenuePunkt>
    </>
  );

  const restTage = tageBisPruefung(fach);
  const pensum = restTage !== null && restTage > 0 ? pensumPruefen(karten, zustaende, stapelVon, fach) : null;
  const kal = kalAlle[fach.id];

  return (
    <div className="mitte">
      <div className="kopfzeile">
        {/* Der runde Zurück-Knopf wie überall; der Pfad nur am Rechner. */}
        <ZurueckKnopf onClick={() => zurueck(derOrdner
          ? "/fach/" + fach.id + (derOrdner.parentId && ordner.some((o) => o.id === derOrdner.parentId && o.subjectId === fach.id)
            ? "/ordner/" + derOrdner.parentId : "")
          : "/faecher")} />
        <nav className="pfad klein matt nur-breit" aria-label="Ablage">
          <button type="button" className="pfad-verweis" onClick={() => gehe("/faecher")}>Fächer</button>
          <span aria-hidden="true">›</span>
          {derOrdner
            ? <button type="button" className="pfad-verweis" onClick={() => zumOrdner(null)}>{fach.name}</button>
            : <span className="pfad-hier" aria-current="page">{fach.name}</span>}
          {pfad.map((o, i) => (
            <React.Fragment key={o.id}>
              <span aria-hidden="true">›</span>
              {i === pfad.length - 1
                ? <span className="pfad-hier" aria-current="page">{o.name}</span>
                : <button type="button" className="pfad-verweis" onClick={() => zumOrdner(o.id)}>
                  {o.name}</button>}
            </React.Fragment>
          ))}
        </nav>
        {derOrdner ? <Symbol name="ordner" groesse={24} /> : <FachPunkt farbe={fach.farbe} gross />}
        <h1 className={titelKlasse(derOrdner ? derOrdner.name : fach.name)}>{derOrdner ? derOrdner.name : fach.name}</h1>
        <div className="kopf-mehr">
          {/* Erstellen (17.12.2026): statt des runden +-Knopfs unten. */}
          <SymbolKnopf symbol="plus" titel="Erstellen" art="" onClick={erstellenOeffnen} />
          {derOrdner ? (
            <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" art="" />}>
              <MenuePunkt symbol="stift" onClick={() => umbenennen(derOrdner)}>Umbenennen</MenuePunkt>
              <MenuePunkt symbol="ordner" onClick={() => aufloesen(derOrdner)}>
                Ordner auflösen …</MenuePunkt>
            </Menue>
          ) : (
            /* Das Menü des Fachs (17.12.2026: aus der Fächerliste hierher). */
            <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr zum Fach" art="" />}>
              <MenuePunkt symbol="zahnrad" onClick={() => setEinstellungen(true)}>Einstellungen …</MenuePunkt>
              <hr />
              <MenuePunkt symbol="muell" gefahr onClick={async () => {
                const ja = await bestaetigen({
                  titel: "Fach löschen?",
                  text: "„" + fach.name + "“ verschwindet. Die Stapel darin bleiben erhalten und sind danach ohne Fach, der Lernstand der Karten bleibt ebenfalls.",
                  ja: "Fach löschen", gefahr: true,
                });
                if (ja) { await fachLoeschen(fach.id); gehe("/faecher"); }
              }}>Fach löschen …</MenuePunkt>
            </Menue>
          )}
        </div>
      </div>

      {/* ---------------------------- Zum Lernen --------------------------- */}
      {/* Das Tiefenprofil (17.12.2026), daneben immer der Klartext. Im Ordner
          zeigt es nur diesen Ordner. */}
      {(derOrdner ? zOrdner : z).gesamt > 0 && (
        <div className="profil-block">
          <Tiefenprofil zustaende={profilZustaende} merk={"fach:" + fach.id + ":" + (hier || "")} />
          <p className="profil-text">
            <ProfilZeile zaehlung={profilZaehlung} neuHeute={heute.neu} />
            {z.gesperrtKarten > 0 && (
              <>{", "}<button type="button" className="text-knopf text-fehler" title="Im Fehlerheft ansehen"
                onClick={() => gehe("/fehler/" + fach.id)}>{z.gesperrtKarten} hängt</button></>
            )}
          </p>
          {/* Aus der Fächerliste hierher (17.12.2026): Pensum bis zur Prüfung
              und die Kalibrierung in Worten. */}
          {!derOrdner && pensum && pensum.offen > 0 && (
            <p className="klein" style={{ color: pensum.machbar ? "var(--schrift-matt)" : "var(--rot)", margin: 0 }}>
              {pensum.text}</p>
          )}
          {!derOrdner && kal && kal.ueberschaetzung !== null && (
            <p className="klein matt erklaerung" style={{ margin: 0 }}>{kalibrierungInWorten(kal)}</p>
          )}
        </div>
      )}
      {/* Im Ordner ruft „Abrufen“ nur diesen Ordner ab (samt Unterordnern);
          oben im Fach das ganze Fach, oder über „Auswahl“ bestimmte Ordner. */}
      <div className="oben-16">
        <Knopf art="voll gross breit" symbol="blitz" disabled={(derOrdner ? zOrdner.faellig + zOrdner.neu : offen) === 0}
          onClick={() => gehe("/abrufen/" + fach.id + (derOrdner ? "/ordner/" + derOrdner.id : ""))}>
          {derOrdner ? "Abrufen: " + derOrdner.name : "Abrufen"}
          {offen > 0 && <span className="knopf-zusatz">{offen} heute</span>}
        </Knopf>
      </div>
      <div className="reihe umbruch oben-8 unten-12" style={{ gap: "var(--a-2)" }}>
        {!derOrdner && alleStapelDesFachs.length > 1 && (
          <Knopf art="klein" symbol="haken" onClick={() => setWaehltAbruf(true)}>Auswahl …</Knopf>
        )}
        <Knopf art="klein" symbol="wuerfel" disabled={alleImFach.length === 0}
          onClick={() => gehe("/fragen/" + fach.id)}>
          Fragen aus {fach.name}
        </Knopf>
      </div>
      {punkte && !derOrdner && (
        <div className="klein matt unten-16">
          Deine Punkte: <strong>{punkteText(punkte.juengste.punkte)}</strong>
          {" "}(zuletzt {punkte.juengste.halbjahr})
        </div>
      )}

      {/* ----------------------------- Klausuren --------------------------- */}
      {!derOrdner && <KlausurenTeil fach={fach} />}

      {/* Im Fach Chemie: die Reaktionsgleichung des Tages (01.12.2026). */}
      {!derOrdner && chemieFach([fach]) && <div className="oben-16"><ReaktionDesTages /></div>}

      {/* ------------------------------ Material --------------------------- */}
      {/* Solange hier nichts liegt, stehen dieselben Knoepfe gross in der Mitte. */}
      {!leer && (
        <div className="reihe abschnitt" style={{ gap: "var(--a-2)", marginBottom: "var(--a-2)" }}>
          <h2 className="dehnen abschnitt-titel">
            {[
              unterordner.length ? anzahl(unterordner.length, "Ordner", "Ordner") : null,
              eigene.length ? anzahl(eigene.length, "Stapel", "Stapel") : null,
            ].filter(Boolean).join(", ") + (derOrdner ? " in diesem Ordner" : " in diesem Fach")}
          </h2>
          <Knopf art="klein" symbol="plus" onClick={neuerStapel}>Neuer Stapel</Knopf>
          <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr zum Material" />}>
            <MenuePunkt symbol="ordner" onClick={neuerOrdner}>Neuer Ordner …</MenuePunkt>
            {andere.length > 0 && (
              <MenuePunkt symbol="stapel" onClick={() => setHinzufuegen(true)}>Stapel hinzufügen …</MenuePunkt>
            )}
            <MenuePunkt symbol="hinauf" onClick={() => setLiestEin(true)}>Stapeldatei einlesen …</MenuePunkt>
          </Menue>
        </div>
      )}

      {leer ? (
        <Leer symbol={derOrdner ? "ordner" : "stapel"}
          titel={derOrdner ? "Dieser Ordner ist leer" : "Noch kein Material in " + fach.name}
          text={derOrdner
            ? "Leg hier einen Stapel an oder verschieb einen hierher."
            : "Leg einen Stapel an oder nimm einen vorhandenen dazu."}>
          <div className="reihe" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf art="voll gross" symbol="plus" onClick={neuerStapel}>Neuer Stapel</Knopf>
            {andere.length > 0 && (
              <Knopf art="gross" symbol="stapel" onClick={() => setHinzufuegen(true)}>
                Vorhandenen Stapel hinzufügen
              </Knopf>
            )}
            <Knopf art="gross" symbol="ordner" onClick={neuerOrdner}>Ordner anlegen</Knopf>
            <Knopf art="gross" symbol="hinauf" onClick={() => setLiestEin(true)}>
              Stapeldatei einlesen
            </Knopf>
          </div>
        </Leer>
      ) : (
        <>
          {unterordner.length > 0 && (
            <div className="liste" style={{ marginBottom: eigene.length ? "var(--a-4)" : 0 }}>
              {unterordner.map((o) => (
                <OrdnerKachel key={o.id} ordner={o} alleOrdner={ordner} stapel={stapel}
                  kartenNachStapel={kartenNachStapel} zustaende={zustaende}
                  oeffnen={() => zumOrdner(o.id)} ablegen={(e) => ablegen(e, o.id)}
                  umbenennen={() => umbenennen(o)} aufloesen={() => aufloesen(o)} />
              ))}
            </div>
          )}
          {eigene.length > 0 && (
            <div className="liste">
              {eigene.map((s) => (
                <StapelKachel key={s.id} stapel={s} karten={kartenNachStapel.get(s.id) || []}
                  zustaende={zustaende} aufMenue={menue} klausur={klausurJe.get(s.id) || null} />
              ))}
            </div>
          )}
        </>
      )}

      {liestEin && (
        <StapeldateiEinfuhr fachId={fach.id} ordnerId={hier} aufSchliessen={() => setLiestEin(false)} />
      )}

      {!derOrdner && (
        <p className="klein blass" style={{ marginTop: "var(--a-5)", maxWidth: "62ch" }}>
          „Abrufen“ nimmt das ganze Fach; was drankommt, entscheidet der Plan. Über
          „Auswahl“ oder in einem Ordner rufst du nur einen Teil ab — der Rest bleibt fällig.
          Was du länger nicht brauchst, lässt du im Menü des Stapels ruhen.
        </p>
      )}

      {/* ------------------------- Auswahl zum Abrufen ------------------------ */}
      {/* Einzelne Stapel, nach Ordnern gegliedert; ein Haken am Ordner nimmt
          alle seine Stapel. Ruhende stehen dabei, lassen sich aber nicht
          wählen — erst zurückholen. */}
      {waehltAbruf && (() => {
        const waehlbar = alleStapelDesFachs.filter((s) => !ruht(s));
        const gewaehlt = abrufWahl.filter((id) => waehlbar.some((s) => s.id === id));
        const setzen = (ids, an) => setAbrufWahl((alt) => {
          const rest = alt.filter((x) => !ids.includes(x));
          return an ? [...rest, ...ids] : rest;
        });
        const bereich = new Set(gewaehlt);
        const zw = heuteAnstehend({ karten, zustaende, faecherVon: () => faecher, fach,
          stapelVon: (id) => (bereich.has(id) ? stapelVon(id) : null) });
        const fachOrdnerIds = new Set(ordnerDesFachs.map((o) => o.id));
        const gruppen = [
          ...ordnerDesFachs.map((o) => ({ id: o.id, name: pfadText(ordner, o.id),
            liste: alleStapelDesFachs.filter((s) => s.folderId === o.id) })),
          { id: OBEN, name: ordnerDesFachs.length ? "Ohne Ordner" : "",
            liste: alleStapelDesFachs.filter((s) => !fachOrdnerIds.has(s.folderId)) },
        ].filter((g) => g.liste.length).map((g) => ({ ...g, liste: g.liste.sort(nachTitel) }));
        return (
          <Dialog titel={"Abrufen aus " + fach.name} aufSchliessen={() => setWaehltAbruf(false)}
            fuss={<>
              <Knopf onClick={() => setWaehltAbruf(false)}>Abbrechen</Knopf>
              <Knopf art="voll" symbol="blitz" disabled={!gewaehlt.length || zw.faellig + zw.neu === 0}
                onClick={() => gehe("/abrufen/" + fach.id + "/stapel/" + gewaehlt.join(","))}>
                Abrufen{gewaehlt.length ? " (" + zw.faellig + " fällig, " + zw.neu + " neu)" : ""}
              </Knopf>
            </>}>
            <p className="klein matt" style={{ marginTop: 0 }}>
              Nur diese Stapel abrufen, etwa für eine Arbeit. Was in den übrigen fällig ist, bleibt
              fällig und kommt beim nächsten Abrufen des ganzen Fachs dran.
            </p>
            <div className="reihe unten-8" style={{ gap: "var(--a-2)" }}>
              <Knopf art="klein" onClick={() => setAbrufWahl(waehlbar.map((s) => s.id))}>Alle</Knopf>
              <Knopf art="klein" onClick={() => setAbrufWahl([])}>Keine</Knopf>
            </div>
            {gruppen.map((g) => {
              const frei = g.liste.filter((s) => !ruht(s)).map((s) => s.id);
              const alle = frei.length > 0 && frei.every((id) => gewaehlt.includes(id));
              return (
                <div key={g.id} className="unten-12">
                  {g.name && (
                    <label className="schalter" style={{ cursor: "pointer" }}>
                      <input type="checkbox" checked={alle} disabled={!frei.length}
                        onChange={() => setzen(frei, !alle)} />
                      <strong className="klein">{g.name}</strong>
                    </label>
                  )}
                  <div className="liste">
                    {g.liste.map((s) => (
                      <label key={s.id} className="schalter listenzeile"
                        style={{ cursor: ruht(s) ? "default" : "pointer", opacity: ruht(s) ? 0.55 : 1 }}>
                        <input type="checkbox" checked={gewaehlt.includes(s.id)} disabled={ruht(s)}
                          onChange={() => setzen([s.id], !gewaehlt.includes(s.id))} />
                        <span className="dehnen">{s.title || "Ohne Titel"}</span>
                        {ruht(s) && <span className="klein blass">ruht</span>}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </Dialog>
        );
      })()}

      {/* -------------------------- In Ordner verschieben --------------------- */}
      {verschiebt && (
        <Dialog titel={"„" + (verschiebt.title || "Ohne Titel") + "“ verschieben"}
          aufSchliessen={() => setVerschiebt(null)}
          fuss={<Knopf symbol="plus" onClick={inNeuenOrdner}>Neuer Ordner …</Knopf>}>
          <div className="liste">
            <button type="button" className="listenzeile" onClick={() => verschieben(null)}>
              <FachPunkt farbe={fach.farbe} />
              <span className="dehnen">Oben in {fach.name}</span>
              {!ordnerDesFachs.some((o) => o.id === verschiebt.folderId)
                && <span className="klein blass">liegt hier</span>}
            </button>
            {ordnerDesFachs.map((o) => (
              <button type="button" key={o.id} className="listenzeile" onClick={() => verschieben(o.id)}>
                <Symbol name="ordner" groesse={16} />
                <span className="dehnen">{pfadText(ordner, o.id)}</span>
                {verschiebt.folderId === o.id && <span className="klein blass">liegt hier</span>}
              </button>
            ))}
          </div>
        </Dialog>
      )}

      {/* -------------------------- Stapel hinzufügen ------------------------ */}
      {hinzufuegen && (
        <Dialog weit titel={"Stapel zu " + (derOrdner ? derOrdner.name : fach.name) + " hinzufügen"}
          aufSchliessen={() => setHinzufuegen(false)}
          fuss={<Knopf art="voll" onClick={() => setHinzufuegen(false)}>Fertig</Knopf>}>
          <p className="klein matt oben-0">
            {derOrdner
              ? "Der Stapel wandert in diesen Ordner und gehört danach zu " + fach.name + "."
              : "Gehört ein Stapel schon zu einem anderen Fach, wechselt er hierher."}
          </p>
          <div style={{ display: "grid", gap: "var(--a-2)" }}>
            {andere.map((s) => (
              <div key={s.id} className="reihe" style={{ gap: "var(--a-3)" }}>
                <Symbol name="stapel" groesse={16} />
                <span className="dehnen">
                  {s.title || "Ohne Titel"}
                  <span className="klein blass">
                    {" · "}{s.subjectId ? fachName(s.subjectId) || "anderes Fach" : "ohne Fach"}
                    {s.folderId && ordnerName(s.folderId) ? " › " + ordnerName(s.folderId) : ""}
                    {" · "}{anzahl((kartenNachStapel.get(s.id) || []).length, "Karte", "Karten")}
                  </span>
                </span>
                <Knopf art="klein" onClick={() => stapelAendern(s.id,
                  hier ? { subjectId: fach.id, folderId: hier } : { subjectId: fach.id })}>
                  Hinzufügen
                </Knopf>
              </div>
            ))}
            {andere.length === 0 && (
              <div className="klein blass">Alle Stapel liegen schon hier.</div>
            )}
          </div>
        </Dialog>
      )}

      {einstellungen && (
        <FachEinstellungen fach={fach} aufSchliessen={() => setEinstellungen(false)} />
      )}
    </div>
  );
}

/* ----------------------------- Ordnerkachel ----------------------------- */

/* Ein Ordner im Fach: Name, wie viele Stapel darin liegen (auch in
   Unterordnern) und wie viel davon heute ansteht. */
function OrdnerKachel({ ordner: o, alleOrdner, stapel, kartenNachStapel, zustaende,
  oeffnen, ablegen, umbenennen, aufloesen }) {
  const [ziel, setZiel] = useState(false);
  const zweig = fachordnerZweig(alleOrdner, o.id);
  const drin = stapel.filter((s) => !s.deleted && s.subjectId === o.subjectId && zweig.has(s.folderId));
  let faellig = 0;
  let neu = 0;
  for (const s of drin) {
    const st = stapelStand(kartenNachStapel.get(s.id) || [], zustaende, s);
    faellig += st.faellig;
    neu += st.neu;
  }
  return (
    <div {...KLICKBAR} className={"listenzeile ordner-zeile" + (ziel ? " gewaehlt" : "")} onClick={oeffnen}
      onDragOver={(e) => { e.preventDefault(); setZiel(true); }}
      onDragLeave={() => setZiel(false)}
      onDrop={(e) => { setZiel(false); ablegen(e); }}>
      <Symbol name="ordner" groesse={20} />
      <div className="dehnen">
        <span className="zeile-name">{o.name}</span>
        {/* Je Stapel kein Tageslimit — es gilt fürs Fach. Darum „ungesehen“,
            nicht „neu“: Die Summe wäre sonst größer als „neu“ im Kopf des Fachs. */}
        <span className="zeile-unter klein matt">
          {[anzahl(drin.length, "Stapel", "Stapel"),
            faellig > 0 ? faellig + " fällig" : null,
            neu > 0 ? neu + " ungesehen" : null].filter(Boolean).join(", ")}
        </span>
      </div>
      <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" />}>
        <MenuePunkt symbol="stift" onClick={umbenennen}>Umbenennen</MenuePunkt>
        <MenuePunkt symbol="ordner" onClick={aufloesen}>Ordner auflösen …</MenuePunkt>
      </Menue>
    </div>
  );
}
