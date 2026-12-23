/*
 * Fortschritt: wie lange und wie oft du lernst, was davon sitzt, und was sich
 * gerade lohnt. Gezählt wird aus den Antworten selbst, nicht aus Sitzungen:
 * Eine abgebrochene Runde taucht dort nie auf.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { MINDESTTAG, TAGESPENSUM, abrufeJeTag, laengsteStraehne, straehne } from "../../core/straehne.js";
import { reiheText, stapelStaende, tageszeile, zuletztGeuebt } from "../../core/rueckblick.js";
import { eigenleistung } from "../../core/generator.js";
import { fachZaehlung, zustaendeImPlan } from "../../core/warteschlange.js";
import { anteileNachStufe } from "../../core/fsrs.js";
import { punkteText, uebersicht } from "../../core/noten.js";
import { anzahl, datumKurz, zeitLang } from "../../core/util.js";
import { MODI } from "../../modes/modi.js";
import { gehe } from "../wege.js";
import { useBreit } from "../bedienung.js";
import { AnStelle, useStelle } from "../stelle.js";
import { Dialog, Knopf, Leer, Zeile } from "../basis.jsx";
import Seite from "../Seite.jsx";
import Linienfeld from "../Linienfeld.jsx";
import Faeden from "../Faeden.jsx";
import BeispielRest from "../BeispielRest.jsx";
import { useLernzeiten } from "../lernzeiten.js";
import { useLernvorschlaege } from "../vorschlaege.js";
import { Lernzeit, ZeitJeFach } from "./Lernzeit.jsx";

/** So viele Stapel und Übungen stehen auf der Seite, der Rest im Blatt. */
const VORN = 5;
const RUNDEN = 12;
const MODUS_NAME = { ...Object.fromEntries(MODI.map((m) => [m.id, m.name])), aufgabe: "Aufgabe", abrufen: "Abrufen", fragen: "Fragen" };

function Reihe() {
  const { reviews, einstellungen } = useDaten();
  const mindest = Number(einstellungen.mindesttagAbrufe) || MINDESTTAG;
  const stelle = useStelle();
  const amPC = useBreit();
  const { s, beste, tage } = useMemo(() => ({
    s: straehne(reviews, { mindest }), beste: laengsteStraehne(reviews, TAGESPENSUM, mindest),
    tage: tageszeile(abrufeJeTag(reviews), { pensum: TAGESPENSUM, mindest }),
  }), [reviews, mindest]);
  const heute = tage[tage.length - 1];
  const tag = (id) => tage.find((t) => t.id === id) || heute;
  return (
    <section>
      <h2>In Folge</h2>
      <p className="rueck-zahl">{anzahl(s.laenge, "Tag", "Tage")}</p>
      <p className="neben">{reiheText(s, { pensum: TAGESPENSUM, mindest, beste })}</p>
      <Linienfeld name="Die letzten drei Monate durchgehen" klasse="tage" lote={tage} stelle={stelle} ersatz={heute.id} text={(id) => tag(id).text} beimZeigen={amPC} />
      <div className="rueck-tag"><AnStelle stelle={stelle}>{(id) => <><p>{tag(id).tag}</p><p>{tag(id).was}</p></>}</AnStelle></div>
    </section>
  );
}

function WasSitzt() {
  const { karten, zustaende, stapelVon } = useDaten();
  const { stufen, zahl } = useMemo(() => ({
    stufen: anteileNachStufe(zustaendeImPlan(karten, zustaende, stapelVon)), zahl: fachZaehlung(karten, zustaende, stapelVon, null),
  }), [karten, zustaende, stapelVon]);
  if (!zahl.gesamt) return null;
  return (
    <section>
      <h2>Was sitzt</h2>
      {/* Gezählt je Abfragerichtung: Land → Hauptstadt kann sitzen, während der Rückweg hakt. */}
      <p className="neben">{anzahl(stufen[3], "Abfrage sitzt", "Abfragen sitzen")} fest von {zahl.gesamt}, fällig {zahl.faellig === 1 ? "ist eine" : "sind " + zahl.faellig}.</p>
      <Faeden label="Anteil je Stufe" klasse="kurz" bis={Math.max(...stufen) / zahl.gesamt} werte={["Ungesehen", "Im Aufbau", "Vertraut", "Fest"].map((name, i) => ({ name, anteil: stufen[i] / zahl.gesamt, stark: i === 3 }))} />
    </section>
  );
}

const StapelZeile = ({ s }) => (
  <Zeile name={s.stapel.title || "Ohne Titel"} unter={anzahl(s.karten, "Karte", "Karten") + (s.abfragen !== s.karten ? " in " + s.abfragen + " Abfragen" : "") + ", " + s.fest + " fest"}
    wert={Math.round(100 * s.anteil) + " %"} onClick={() => gehe("/stapel/" + s.stapel.id)} />);

function JeStapel() {
  const { stapel, kartenNachStapel, zustaende } = useDaten();
  const [alle, setAlle] = useState(false);
  const liste = useMemo(() => stapelStaende(stapel, kartenNachStapel, zustaende).sort((a, b) => b.anteil - a.anteil), [stapel, kartenNachStapel, zustaende]);
  if (!liste.length) return null;
  return (
    <section>
      <h2>Stapel</h2>
      {liste.slice(0, VORN).map((s) => <StapelZeile key={s.stapel.id} s={s} />)}
      {liste.length > VORN && <Zeile name="Alle Stapel" wert={liste.length} onClick={() => setAlle(true)} />}
      {alle && <Dialog titel="Alle Stapel" aufSchliessen={() => setAlle(false)}>{liste.map((s) => <StapelZeile key={s.stapel.id} s={s} />)}</Dialog>}
    </section>
  );
}

const RundeZeile = ({ s, name, uebungen }) => (
  <Zeile name={name} unter={uebungen > 1 ? uebungen + " Übungen" : [MODUS_NAME[s.modus] || s.modus, s.gesamt ? s.richtig + " von " + s.gesamt + " richtig" : "", s.punkte ? s.punkte + " Punkte" : "", zeitLang(s.dauer)].filter(Boolean).join(", ")}
    wert={datumKurz(s.zeit)} />);

function Uebungen() {
  const { sitzungen, stapelVon, fachVon } = useDaten();
  const [alle, setAlle] = useState(false);
  const letzte = useMemo(() => zuletztGeuebt(sitzungen, { stapelVon, fachVon }).slice(0, RUNDEN), [sitzungen, stapelVon, fachVon]);
  if (!letzte.length) return null;
  const zeile = (z) => <RundeZeile key={z.s.id} {...z} />;
  return (
    <section>
      <h2>Zuletzt geübt</h2>
      {letzte.slice(0, VORN).map(zeile)}
      {letzte.length > VORN && <Zeile name="Mehr zeigen" onClick={() => setAlle(true)} />}
      {alle && <Dialog titel="Zuletzt geübt" aufSchliessen={() => setAlle(false)}>{letzte.map(zeile)}</Dialog>}
    </section>
  );
}

/* Ein Stapel aus übernommenen Vorschlägen ist voll, das Gedächtnis leer: Darum steht das hier. */
function Herkunft() {
  const { karten } = useDaten();
  const e = useMemo(() => eigenleistung(karten), [karten]);
  if (!e.ki_uebernommen && !e.ki_vorderseite) return null;
  return (
    <section>
      <h2>Woher deine Karten kommen</h2>
      {e.anteilUebernommen > 0.3 && <p className="unten-12">Mehr als jede dritte Karte hast du unverändert übernommen. Schreib die Antworten öfter selbst, davon bleibt am meisten hängen.</p>}
      {[["Selbst geschrieben", e.selbst], ["Vorschlag, Antwort von dir", e.ki_vorderseite], ["Aus Listen und Dateien", e.einfuhr], ["Vorschlag übernommen", e.ki_uebernommen]]
        .map(([name, zahl]) => <Zeile key={name} name={name} wert={zahl} />)}
    </section>
  );
}

export function Vorschlaege({ titel = "Was sich lohnt" }) {
  const liste = useLernvorschlaege();
  if (!liste.length) return null;
  return <section><h2>{titel}</h2>{liste.map((v) => <Zeile key={v.id} name={v.titel} unter={v.text} onClick={() => gehe(v.weg)} />)}</section>;
}

export default function Fortschritt() {
  const { karten, notenfaecher } = useDaten();
  const bloecke = useLernzeiten();
  const punkte = useMemo(() => uebersicht(notenfaecher).gesamt, [notenfaecher]);
  const zeitDa = Boolean(bloecke?.length);
  return (
    <Seite titel="Fortschritt" zurueck="/mehr" gross className="rueckblick spalten">
      <div className="spalte-links">
        {zeitDa && <><Lernzeit bloecke={bloecke} /><ZeitJeFach bloecke={bloecke} /></>}
        {!karten.length && (
          <Leer titel="Noch nichts gelernt" text="Leg einen Stapel an und ruf ihn ab. Danach siehst du hier, wie viel du lernst und was davon sitzt.">
            <Knopf art="voll breit" onClick={() => gehe("/stapel")}>Zu den Stapeln</Knopf>
          </Leer>)}
        {karten.length > 0 && <Reihe />}
      </div>
      <div className="spalte-rechts">
        {karten.length > 0 && <><WasSitzt /><Vorschlaege /></>}
        <section>
          <h2 className="nur-vorlesen">Weiter</h2>
          <div className="oben-32">
            {punkte && <Zeile name="Punkte" unter="Schnitt über alles" wert={punkteText(punkte.punkte)} onClick={() => gehe("/punkte")} />}
            <Zeile name="Einschätzung" unter="ob dein Gefühl stimmt" onClick={() => gehe("/kalibrierung")} />
            <Zeile name="Auswertung" unter="was dir beim Lernen hilft" onClick={() => gehe("/auswertung")} />
          </div>
        </section>
        {karten.length > 0 && <><JeStapel /><BeispielRest /><Uebungen /><Herkunft /></>}
      </div>
    </Seite>
  );
}
