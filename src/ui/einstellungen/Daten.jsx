/*
 * Einstellungen › Daten und Sicherung. Die Cloud allein genügt nicht: Sie
 * gleicht auch das Löschen ab. Eine Datei in der Hand ist der einzige Stand,
 * den nichts nachträglich verändert.
 */

import React, { useEffect, useRef, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { verwaisteBilderAufraeumen } from "../../core/media.js";
import { alsAppGeoeffnet } from "../../core/erinnerung.js";
import {
  dateiname, inhaltsangabe, angabeText, groesseText, pruefeSicherung, letzteText, sicherungFaellig,
} from "../../core/sicherung.js";
import { alsCsvMitPlan } from "../../core/importer.js";
import { SICHERUNG_MAX, dateiPruefen, fehlerSatz } from "../../core/grenzen.js";
import { herunterladen } from "../../core/datei.js";
import { anzahl } from "../../core/util.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf, Zeile } from "../basis.jsx";
import Kopien from "./Kopien.jsx";
import { UmzugAlt } from "./Umzug.jsx";
import { Auskunft, Teil } from "./teile.jsx";

export default function Daten({ aufAbgleich }) {
  const { einstellungen, setzeEinstellung, alsSicherung, ausSicherung, stapel, karten, zustaende, stapelVon, fachVon, dauerhaft } = useDaten();
  const [platz, setPlatz] = useState(null);
  const [einlesen, setEinlesen] = useState(null);          // { daten, pruefung }
  const [meldung, setMeldung] = useState(null);            // { gut, text }
  const [laeuft, setLaeuft] = useState("");
  const datei = useRef(null);
  const platzLesen = () => navigator.storage?.estimate?.().then(setPlatz).catch(() => {});
  useEffect(() => { platzLesen(); }, []);

  const tun = async (was, arbeit, schief) => {
    setMeldung(null); setLaeuft(was);
    try { const text = await arbeit(); if (text) setMeldung({ gut: true, text }); }
    catch (f) { setMeldung({ gut: false, text: schief + (f?.message || f) }); } finally { setLaeuft(""); }
  };

  const sichern = (mitMedien) => tun(mitMedien ? "voll" : "daten", async () => {
    const text = JSON.stringify(await alsSicherung({ mitMedien }));
    /* Erst lesen, dann behaupten: Eine Datei, die sich nicht wieder einlesen
       lässt, wäre schlimmer als keine. */
    const geprueft = pruefeSicherung(JSON.parse(text));
    if (!geprueft.gut) throw new Error(geprueft.probleme.join(" "));
    const bytes = herunterladen(dateiname(mitMedien ? "voll" : "daten"), text, "application/json");
    setzeEinstellung("letzteSicherung", Date.now());
    return "Gesichert: " + angabeText(geprueft.angabe) + ", " + groesseText(bytes) + ". Der Papierkorb ist mit dabei" + (mitMedien ? "." : ", Bilder und Aufnahmen nicht.");
  }, "Die Sicherung ist gescheitert: ");

  const alsTabelle = () => {
    const bytes = herunterladen(dateiname("karten"), "\ufeff" + alsCsvMitPlan(karten, zustaende, { stapelVon, fachVon }), "text/csv");
    setMeldung({ gut: true, text: "Tabelle geschrieben: " + anzahl(karten.length, "Karte", "Karten") + ", " + groesseText(bytes) + "." });
  };

  const gewaehlt = async (f) => {
    if (!f) return;
    setMeldung(null);
    try { const daten = JSON.parse(await dateiPruefen(f, SICHERUNG_MAX).text()); setEinlesen({ daten, pruefung: pruefeSicherung(daten) }); }
    catch (e) { setMeldung({ gut: false, text: fehlerSatz(e, "Diese Datei lässt sich nicht lesen. Ist es eine Sicherung von Anchor?") }); }
    datei.current.value = "";
  };

  const uebernehmen = (ersetzen) => tun("einlesen", async () => {
    /* Vor dem Ersetzen der jetzige Stand als Datei, ohne Rückfrage: Wer hier
       irrt, hat sonst nichts mehr. Der Speicher legt dazu selbst eine Kopie an. */
    if (ersetzen) {
      try { herunterladen(dateiname("vorher"), JSON.stringify(await alsSicherung({ mitMedien: true })), "application/json"); } catch { /* die Kopie entsteht trotzdem */ }
    }
    const b = await ausSicherung(einlesen.daten, ersetzen);
    setEinlesen(null);
    const kaputt = b.ungueltig + b.medienKaputt;
    return (ersetzen ? "Ersetzt. Der Stand von vorher liegt unter „Kopien auf diesem Gerät“ und als Datei in deinen Downloads."
      : "Dazugelegt: " + b.geschrieben + " Einträge" + (b.medien ? " und " + b.medien + " Bilder und Aufnahmen" : "") + "." + (b.aelter ? " " + b.aelter + " waren hier schon neuer und sind geblieben." : ""))
      + (kaputt ? " " + kaputt + " unbrauchbare Einträge sind übergangen." : "");
  }, "Das Einlesen ist gescheitert, dein Stand ist unverändert: ");

  const aufraeumen = async () => {
    const vorab = await verwaisteBilderAufraeumen({ trocken: true });
    if (!vorab.anzahl) { setMeldung({ gut: true, text: "Es liegt nichts Überflüssiges herum." }); return; }
    if (!(await bestaetigen({ titel: "Dateien wegräumen?", ja: "Löschen", gefahr: true,
      text: vorab.anzahl + " Bilder und Aufnahmen gehören zu keiner Karte mehr, zusammen " + groesseText(vorab.bytes) + "." }))) return;
    const weg = await verwaisteBilderAufraeumen();
    setMeldung({ gut: true, text: weg.anzahl + " Dateien weggeräumt." });
    platzLesen();
  };

  const letzte = einstellungen.letzteSicherung, faellig = sicherungFaellig(letzte);
  return (
    <>
      <p className="konto-name">{letzte ? letzteText(letzte).replace(/^./, (b) => b.toUpperCase()) + " gesichert" : "Noch nie gesichert"}</p>
      <p className="neben unten-24">{stapel.length} Stapel mit {anzahl(karten.length, "Karte", "Karten")}{platz ? ", " + groesseText(platz.usage || 0) + " auf diesem Gerät" : ""}{faellig && karten.length > 0 ? ". Eine neue Sicherung wäre gut." : ""}</p>
      <div className="knopfbreit unten-12"><Knopf art="voll breit" disabled={laeuft === "voll"} onClick={() => sichern(true)}>{laeuft === "voll" ? "Schreibt …" : "Alles sichern"}</Knopf></div>
      <p className="neben erklaerung unten-24">Eine Datei mit allem, auch Bildern und Aufnahmen. Leg sie an einen zweiten Ort, etwa OneDrive.</p>
      {meldung && <Auskunft gut={meldung.gut} className="unten-24">{meldung.text}</Auskunft>}
      {dauerhaft === false && !alsAppGeoeffnet() && <Auskunft gut={false} className="unten-24">Der Browser darf deine Karten löschen, wenn der Platz knapp wird. Als installierte App passiert das nicht.</Auskunft>}
      <input ref={datei} type="file" accept="application/json,.json" hidden onChange={(e) => gewaehlt(e.target.files[0])} />
      <Zeile name="Sicherung einlesen" onClick={() => datei.current?.click()} />
      <Zeile name="Ohne Bilder sichern" unter="viel kleiner" disabled={laeuft === "daten"} onClick={() => sichern(false)} />
      <Zeile name="Karten als Tabelle" unter="zum Nachlesen in Excel" onClick={alsTabelle} />
      <Zeile name="Überflüssige Dateien wegräumen" onClick={aufraeumen} />
      <Teil titel="Zurückholen">
        <Kopien key={meldung?.text} setMeldung={setMeldung} />
      </Teil>
      <UmzugAlt aufAbgleich={aufAbgleich} />
      {einlesen && (
        <Dialog titel="Sicherung einlesen" aufSchliessen={() => setEinlesen(null)}
          fuss={<><Knopf disabled={!einlesen.pruefung.gut || Boolean(laeuft)} onClick={() => uebernehmen(true)}>Alles ersetzen</Knopf>
            <Knopf art="voll" disabled={!einlesen.pruefung.gut || Boolean(laeuft)} onClick={() => uebernehmen(false)}>Dazulegen</Knopf></>}>
          <p>{angabeText(inhaltsangabe(einlesen.daten))}{einlesen.daten.erzeugt ? ", gesichert am " + new Date(einlesen.daten.erzeugt).toLocaleDateString("de-DE") : ""}.</p>
          {!einlesen.pruefung.gut && <Auskunft gut={false}>{einlesen.pruefung.probleme.join(" ")}</Auskunft>}
          <p className="neben oben-16"><strong>Dazulegen</strong> ergänzt, was fehlt, und nimmt nur, was in der Datei neuer ist.</p>
          <p className="neben oben-12"><strong>Alles ersetzen</strong> macht die Datei zum Stand. Was jetzt da ist, liegt danach unter „Kopien auf diesem Gerät“ und als Datei in deinen Downloads.</p>
        </Dialog>)}
    </>
  );
}
