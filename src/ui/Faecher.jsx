/*
 * Die Fachübersicht — der Einstieg in das Abrufen.
 *
 * Hier wird nicht ausgewählt, was wiederholt wird, sondern nur, in welchem
 * Fach gearbeitet wird. Was drankommt, entscheidet der Plan. Die Kacheln
 * zeigen darum keine Themen, sondern Zahlen: was fällig ist, was neu wäre,
 * was hängt.
 */

import { retentionVorschlaege, RETENTION_MIN, RETENTION_MAX } from "../core/massnahmen.js";
import KlausurenTeil from "./Klausuren.jsx";
import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import {
  fachZaehlung, faelligJeTag, heuteAnstehend, lastprognose, pensumPruefen, sekundenJeAbfrage, tageBisPruefung,
  zustaendeImPlan,
} from "../core/warteschlange.js";
import { kalibrierungJeFach, kalibrierungInWorten } from "../core/kalibrierung.js";
import { anzahl, datumKurz } from "../core/util.js";
import { dauerText } from "../core/lernzeit.js";
import { prioritaetVon, PRIORITAETEN } from "../core/model.js";
import { punkteText, punkteStufe } from "../core/noten.js";
import { punkteZuLernfach } from "./Noten.jsx";

/* Dieselben Farben wie auf der Punkteseite — fuenf Punkte sind die Schwelle. */
const PUNKTFARBE = {
  gut: "var(--gruen)", solide: "var(--akzent-text)",
  wacklig: "var(--gelb)", schlecht: "var(--rot)", leer: "var(--schrift-blass)",
};
import { gehe, erstellenOeffnen } from "../App.jsx";
import { FaecherNebenbei } from "./Nebenbei.jsx";
import { useZiehen } from "./ziehen.js";
import { TiefenStreifen } from "./Tiefenprofil.jsx";
import Kalenderausfuhr from "./Kalenderausfuhr.jsx";
import { bestaetigen } from "./Rueckfragen.jsx";
import {
  Symbol, SymbolKnopf, Knopf, Menue, MenuePunkt, Leer, Dialog, Rueckfrage, KLICKBAR, FachPunkt,
  EigeneFarbe,
} from "./basis.jsx";

/** Vorschlag beim ersten Mal — Fächer des Technischen Gymnasiums. */
const VORSCHLAG = [
  ["Mathematik", "#5b8bff"],
  ["Deutsch", "#a97bf0"],
  ["Chemie", "#3fbf7f"],
  ["GMT", "#e8b84b"],
  ["Informatik", "#4bc6d8"],
  ["Gemeinschaftskunde", "#ef5b6b"],
];

/*
 * Farben für Fächer. Zehn, die sich auch klein als Punkt in der Seitenleiste
 * noch auseinanderhalten lassen, dazu eine eigene nach Wahl.
 */
export const FACHFARBEN = [
  ["#5b8bff", "Blau"], ["#3fbf7f", "Grün"], ["#e8b84b", "Gelb"], ["#ef5b6b", "Rot"],
  ["#a97bf0", "Violett"], ["#4bc6d8", "Türkis"], ["#f08a5b", "Orange"],
  ["#e36bb3", "Pink"], ["#9ccc65", "Hellgrün"], ["#8b97a8", "Grau"],
];

/** Die erste Farbe, die noch kein Fach trägt — damit ein neues Fach auffällt. */
export function freieFarbe(faecher) {
  const vergeben = new Set(faecher.filter((f) => !f.deleted).map((f) => (f.farbe || "").toLowerCase()));
  return (FACHFARBEN.find(([f]) => !vergeben.has(f)) || FACHFARBEN[0])[0];
}

export function Farbwahl({ wert, setzen }) {
  const eigene = wert && !FACHFARBEN.some(([f]) => f.toLowerCase() === wert.toLowerCase());
  return (
    <div className="reihe umbruch" style={{ gap: "var(--a-2)" }}>
      {FACHFARBEN.map(([farbe, name]) => (
        <button key={farbe} type="button" title={name} aria-label={name}
          aria-pressed={(wert || "").toLowerCase() === farbe}
          className={"farbfeld" + ((wert || "").toLowerCase() === farbe ? " gewaehlt" : "")}
          style={{ background: farbe }}
          onClick={() => setzen(farbe)} />
      ))}
      <EigeneFarbe wert={wert || "#5b8bff"} setzen={setzen}
        className={"farbfeld" + (eigene ? " gewaehlt" : "")}
        style={{ background: eigene ? wert
          : "conic-gradient(#ef5b6b,#e8b84b,#3fbf7f,#4bc6d8,#5b8bff,#a97bf0,#ef5b6b)" }} />
    </div>
  );
}

/* Ein neues Fach: Name und Farbe auf einmal, statt eines kahlen Eingabefensters. */
export function NeuesFach({ aufSchliessen }) {
  const { faecher, fachAnlegen } = useDaten();
  const [name, setName] = useState("");
  const [farbe, setFarbe] = useState(() => freieFarbe(faecher));
  const anlegen = async (e) => {
    e?.preventDefault();
    if (!name.trim()) return;
    await fachAnlegen(name.trim(), farbe);
    aufSchliessen();
  };
  return (
    <Dialog titel="Neues Fach" aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" disabled={!name.trim()} onClick={anlegen}>Anlegen</Knopf>
      </>}>
      <form onSubmit={anlegen}>
        <label className="beschriftung">Name</label>
        <input className="feld" autoFocus value={name} placeholder="etwa Physik oder Spanisch"
          onChange={(e) => setName(e.target.value)} />
        <label className="beschriftung oben-16">Farbe</label>
        <Farbwahl wert={farbe} setzen={setFarbe} />
        <div className="reihe" style={{ gap: "var(--a-2)", marginTop: "var(--a-4)" }}>
          <FachPunkt farbe={farbe} />
          <span className="klein matt">{name.trim() || "So erscheint das Fach"}</span>
        </div>
      </form>
    </Dialog>
  );
}

export function FachEinstellungen({ fach, aufSchliessen }) {
  const { fachAendern, notenfaecher } = useDaten();
  const punkte = punkteZuLernfach(notenfaecher, fach.id);

  return (
    <Dialog titel={fach.name} aufSchliessen={aufSchliessen}
      fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      <label className="beschriftung">Name</label>
      <input className="feld" value={fach.name}
        onChange={(e) => fachAendern(fach.id, { name: e.target.value })} />

      <label className="beschriftung oben-16">Farbe</label>
      <Farbwahl wert={fach.farbe} setzen={(farbe) => fachAendern(fach.id, { farbe })} />

      <label className="beschriftung oben-16">
        Ziel-Behaltenswahrscheinlichkeit: {Math.round(fach.zielRetention * 100)} %
      </label>
      <input type="range" min={RETENTION_MIN} max={RETENTION_MAX} step="0.01" style={{ width: "100%" }}
        value={fach.zielRetention}
        onChange={(e) => fachAendern(fach.id, { zielRetention: Number(e.target.value) })} />
      <p className="klein matt oben-4">
        Wie wahrscheinlich du eine Karte im Moment der Wiederholung noch können
        willst. Höher heißt sicherer und deutlich mehr Wiederholungen.
        Empfehlung der Recherche: 90 % für GMT, Deutsch, Mathe und Ethik,
        85 % für Chemie, GGK, Informatik und Spanisch.
      </p>

      <label className="beschriftung oben-16">
        Neue Karten je Tag: {fach.neuProTag}
      </label>
      <input type="range" min="0" max="60" step="1" style={{ width: "100%" }}
        value={fach.neuProTag}
        onChange={(e) => fachAendern(fach.id, { neuProTag: Number(e.target.value) })} />
      <p className="klein matt oben-4">
        Die Bremse gegen den Rückstau: Jede neue Karte kommt über die Monate
        mehrfach zurück. Null heißt: nur wiederholen, nichts Neues.
      </p>

      <div className="oben-16">
        <KlausurenTeil fach={fach} knapp />
      </div>
      <p className="klein matt oben-4 erklaerung">
        Je näher die nächste Klausur rückt, desto dichter rücken die Wiederholungen
        zusammen, und desto häufiger kommt das Fach im Fragemodus dran.
      </p>

      <label className="beschriftung oben-16">Dringlichkeit</label>
      <div className="reihe umbruch">
        {[1, 2, 3].map((stufe) => (
          <Knopf key={stufe}
            art={"klein" + (prioritaetVon(fach) === stufe ? " voll" : "")}
            onClick={() => fachAendern(fach.id, { prioritaet: stufe })}>
            {PRIORITAETEN[stufe].name}
          </Knopf>
        ))}
      </div>
      <p className="klein matt oben-4">
        Wirkt nur im Fragemodus, nicht auf den Plan: Was wann wiederkommt,
        entscheidet weiter das Abrufen. Hier sagst du bloß, worauf du gerade
        deine freien Minuten verwenden willst.
      </p>

      {/* Die Punkte stehen hier und nicht in jeder Übersicht: Wer ein Fach
          aufmacht, um daran zu arbeiten, darf daran erinnert werden. Überall
          sonst wäre es Buchhaltung, die nur Druck macht. */}
      {punkte && (
        <div className="zahl-kachel oben-16">
          <div className="reihe">
            <div className="dehnen">
              <div className="klein matt">Deine Punkte in diesem Fach</div>
              <div className="klein blass">
                zuletzt {punkte.juengste.halbjahr} · Schnitt aus{" "}
                {anzahl(punkte.anzahl, "Halbjahr", "Halbjahren")}
              </div>
            </div>
            <span style={{
              fontFamily: "var(--schrift-karten)", fontSize: "var(--s-6)", fontWeight: 600,
              color: PUNKTFARBE[punkteStufe(punkte.juengste.punkte)],
            }}>
              {punkteText(punkte.juengste.punkte)}
            </span>
          </div>
          {punkte.juengste.punkte < 8 && (
            <p className="klein" style={{ marginTop: "var(--a-2)", marginBottom: 0 }}>
              Hier ist am meisten zu holen. Im Fragemodus kommt dieses Fach
              deshalb von allein häufiger dran.
            </p>
          )}
        </div>
      )}

      <label className="schalter oben-16">
        <input type="checkbox" checked={(fach.richtungen || ["td"]).includes("dt")}
          onChange={(e) => fachAendern(fach.id, {
            richtungen: e.target.checked ? ["td", "dt"] : ["td"],
          })} />
        <span>Beide Richtungen abfragen
          <span className="klein blass">(für Vokabeln sinnvoll, für Definitionen selten)</span>
        </span>
      </label>
      <p className="klein blass">
        Wirkt auf Stapel, die keine eigene Einstellung haben.
      </p>
    </Dialog>
  );
}

/*
 * Einmaliger Vorschlag (M3, 1.12.2026): die empfohlene Zielbehaltung je
 * Fach, erkannt am Namen. Nichts ändert sich ohne „Übernehmen“; danach
 * gilt wieder allein der Regler des Fachs.
 */
function RetentionVorschlag() {
  const { faecher, fachAendern, einstellungen, setzeEinstellung } = useDaten();
  const liste = useMemo(() => retentionVorschlaege(faecher), [faecher]);
  if (einstellungen.retentionEmpfehlungGezeigt || !liste.length) return null;
  const uebernehmen = async () => {
    for (const { fach, neu } of liste) await fachAendern(fach.id, { zielRetention: neu });
    await setzeEinstellung("retentionEmpfehlungGezeigt", true);
  };
  return (
    <div className="kachel oben-12 unten-16">
      <strong>Zielbehaltung nach der Recherche</strong>
      <p className="klein matt oben-4 unten-8">
        Fächer mit viel Prüfungsgewicht 90 %, die übrigen 85 %. Weniger Wiederholungen bei
        Stoff, der ohnehin sitzt. Das würde sich ändern:
      </p>
      <div className="liste unten-12">
        {liste.map(({ fach, bisher, neu }) => (
          <div key={fach.id} className="reihe klein" style={{ gap: "var(--a-2)" }}>
            <FachPunkt farbe={fach.farbe} />
            <span className="dehnen">{fach.name}</span>
            <span className="matt">{Math.round(bisher * 100)} %</span>
            <span aria-hidden="true">→</span>
            <strong>{Math.round(neu * 100)} %</strong>
          </div>
        ))}
      </div>
      <div className="reihe" style={{ gap: "var(--a-2)", flexWrap: "wrap" }}>
        <Knopf art="klein" onClick={uebernehmen}>Übernehmen</Knopf>
        <Knopf art="klein" onClick={() => setzeEinstellung("retentionEmpfehlungGezeigt", true)}>
          Nicht übernehmen</Knopf>
      </div>
    </div>
  );
}

export default function Faecher() {
  const daten = useDaten();
  const {
    faecher, karten, zustaende, stapel, stapelVon, reviews,
    fachAnlegen, fachLoeschen, stapelAendern, stapelLoeschen, setzeEinstellung, faecherOrdnen,
  } = daten;
  /* Fächer umordnen: am PC mit der Maus ziehen, am Telefon kurz halten und
     ziehen (ui/ziehen.js, im Raster). Der Hook steht vor jedem frühen Ende. */
  /* Fächer ohne Karten stehen ruhig am Ende (17.12.2026); gezogen wird in
     der Folge, die man sieht. */
  const faecherReihe = useMemo(() => {
    const mitKarten = new Set(karten.filter((k) => !k.deleted).map((k) => stapelVon(k.setId)?.subjectId));
    return [...faecher.filter((f) => mitKarten.has(f.id)), ...faecher.filter((f) => !mitKarten.has(f.id))];
  }, [faecher, karten, stapelVon]);
  const { zeile: ziehZeile, anfassen } = useZiehen({
    kennungen: faecherReihe.map((f) => f.id), aufOrdnen: faecherOrdnen,
  });
  const [einstellungenFuer, setEinstellungenFuer] = useState(null);
  const [loescht, setLoescht] = useState(null);
  const [zuordnen, setZuordnen] = useState(false);
  const [lageErklaert, setLageErklaert] = useState(false);
  const [neuesFach, setNeuesFach] = useState(false);
  const [kalenderAus, setKalenderAus] = useState(false);

  const alleZustaende = useMemo(
    () => zustaendeImPlan(karten, zustaende, stapelVon), [karten, zustaende, stapelVon]);
  const kalibrierungen = useMemo(() => kalibrierungJeFach(reviews), [reviews]);

  const zaehlungen = useMemo(() => {
    const ergebnis = {};
    for (const f of faecher)
      ergebnis[f.id] = fachZaehlung(karten, zustaende, stapelVon, f.id);
    return ergebnis;
  }, [faecher, karten, zustaende, stapelVon]);
  /* Was heute je Fach drankommt — „neu“ nach dem Tageslimit des Fachs. Die
     Marke „19 neu“ neben „Abrufen“ versprach sonst Karten, die heute gar
     nicht kommen. */
  const heuteJeFach = useMemo(() => {
    const ergebnis = {};
    for (const f of faecher)
      ergebnis[f.id] = heuteAnstehend({ karten, zustaende, stapelVon, faecherVon: () => faecher, fach: f });
    return ergebnis;
  }, [faecher, karten, zustaende, stapelVon]);
  const { offen: heute } = daten;
  /* Wie lange das etwa dauert — aus deinen eigenen Antwortzeiten. */
  const sekunden = useMemo(() => sekundenJeAbfrage(reviews), [reviews]);
  const dauer = sekunden && heute.gesamt ? dauerText(sekunden * heute.gesamt) : null;

  const gesamt = useMemo(() => {
    const summe = { faellig: 0, neu: 0, gesperrt: 0, gesperrtKarten: 0, gesamt: 0 };
    for (const z of Object.values(zaehlungen))
      for (const schluessel of Object.keys(summe)) summe[schluessel] += z[schluessel];
    return summe;
  }, [zaehlungen]);

  const ohneFach = stapel.filter((s) => !s.subjectId);
  /* Neue Karten am Tag: die Summe der Fachlimits, höchstens das gemeinsame
     Limit (M3), wenn eines gesetzt ist — sonst rechnete die Prognose mit
     Karten, die gar nicht kommen. */
  const neuGesamt = Number(daten.einstellungen?.neuGesamtProTag) || 0;
  const last = useMemo(() => {
    const summe = faecher.reduce((n, f) => n + (Number(f.neuProTag) || 0), 0);
    return lastprognose(alleZustaende, neuGesamt > 0 ? Math.min(summe, neuGesamt) : summe);
  }, [alleZustaende, faecher, neuGesamt]);
  const kalender = useMemo(() => faelligJeTag(alleZustaende, 30), [alleZustaende]);

  const faecherAnlegen = async () => {
    for (const [name, farbe] of VORSCHLAG) await fachAnlegen(name, farbe);
    setzeEinstellung("faecherAngelegt", true);
  };

  const zustaendeVonFach = (fachId) =>
    alleZustaende.filter((z) => z.subjectId === fachId);

  if (!faecher.length) {
    return (
      <div className="mitte">
        <div className="kopfzeile"><h1>Fächer</h1></div>
        <Leer symbol="buch" titel="Noch keine Fächer"
          text="Ein Fach bündelt Stapel und gibt dem Plan einen Prüfungstermin.">
          <div className="reihe" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf art="voll gross" symbol="plus" onClick={faecherAnlegen}>
              Die sechs Schulfächer anlegen
            </Knopf>
            <Knopf art="gross" symbol="plus" onClick={() => setNeuesFach(true)}>
              Einzelnes Fach</Knopf>
          </div>
        </Leer>
        {neuesFach && <NeuesFach aufSchliessen={() => setNeuesFach(false)} />}
      </div>
    );
  }

  return (
    <div className="mitte">
      <div className="kopfzeile">
        <h1>Fächer</h1>
        {/* Hinzufügen und Kalender oben rechts (17.12.2026): Die Seite hat
            nur eine gefüllte Taste, „Alles abrufen“. */}
        <div className="kopf-mehr">
          <SymbolKnopf symbol="plus" titel="Erstellen" art="" onClick={erstellenOeffnen} />
          <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" art="" />}>
            <MenuePunkt symbol="plus" onClick={() => setNeuesFach(true)}>Fach hinzufügen …</MenuePunkt>
            <MenuePunkt symbol="papier" onClick={() => setKalenderAus(true)}>Termine in den Kalender …</MenuePunkt>
            <MenuePunkt symbol="stapel" onClick={() => setZuordnen(true)}>Stapel zuordnen …</MenuePunkt>
          </Menue>
        </div>
      </div>

      {heute.gesamt > 0 ? (
        <Knopf art="voll gross breit" symbol="blitz" onClick={() => gehe("/abrufen")}
          title={dauer ? "etwa " + dauer : undefined}>
          {/* Aufgeschlüsselt, damit „Alles abrufen“ und „Heute fällig“
              sich nicht zu widersprechen scheinen (UX-Bericht). */}
          Alles abrufen
          <span className="knopf-zusatz">{heute.faellig} fällig{heute.neu > 0 ? ", " + heute.neu + " neu" : ""}</span>
        </Knopf>
      ) : (
        <p className="matt oben-0">Für heute ist nichts mehr fällig.</p>
      )}

      <RetentionVorschlag />

      {/* ----------------------------- Fächer ---------------------------- */}
      <div className="liste oben-16 faecher-liste">
        {faecherReihe.map((f, i) => {
          const z = zaehlungen[f.id] || { faellig: 0, neu: 0, gesamt: 0, gesperrt: 0, gesperrtKarten: 0 };
          const k = kalibrierungen[f.id];
          const restTage = tageBisPruefung(f);
          const pensum = restTage !== null && restTage > 0
            ? pensumPruefen(karten, zustaende, stapelVon, f) : null;
          const neuHeute = heuteJeFach[f.id]?.neu || 0;
          const status = [
            z.faellig > 0 ? z.faellig + " fällig" : null,
            neuHeute > 0 ? neuHeute + " neu" : null,
          ].filter(Boolean).join(", ") || (z.gesamt > 0 ? "nichts offen" : "noch keine Karten");
          const zieh = ziehZeile(f.id, i);
          return (
            /* Ein Tipp öffnet das Fach; ins Abrufen führt die Symboltaste rechts. */
            <div {...KLICKBAR} key={f.id} {...anfassen(f.id)} {...zieh}
              className={"listenzeile fach-zeile" + (z.gesamt === 0 ? " ruhig" : "")
                + (window.location.hash.startsWith("#/fach/" + f.id) ? " gewaehlt" : "")
                + (zieh.className ? " " + zieh.className : "")}
              onClick={() => gehe("/fach/" + f.id)}>
              <FachPunkt farbe={f.farbe} />
              <div className="dehnen">
                <span className="zeile-name">{f.name}</span>
                <span className="zeile-unter klein matt">
                  <span className={z.faellig > 0 ? "text-faellig" : undefined}>{status}</span>
                  {z.gesperrtKarten > 0 && (
                    <>{", "}<button type="button" className="text-knopf text-fehler" title="Im Fehlerheft ansehen"
                      onClick={(e) => { e.stopPropagation(); gehe("/fehler/" + f.id); }}>
                      {z.gesperrtKarten} hängt</button></>
                  )}
                  {restTage !== null && (
                    <span className={restTage < 30 ? "text-faellig" : undefined}>
                      {", Prüfung " + (restTage > 0 ? "in " + restTage + " Tagen" : datumKurz(f.pruefungsdatum))}
                    </span>
                  )}
                  {/* In „Minimal“ fällt die Kalibrierung weg. */}
                  {k && k.ueberschaetzung !== null && (
                    <span className="erklaerung">{", " + kalibrierungInWorten(k)}</span>
                  )}
                </span>
                {pensum && pensum.offen > 0 && (
                  <span className="zeile-unter klein" style={{ color: pensum.machbar ? "var(--schrift-matt)" : "var(--rot)" }}>
                    {pensum.text}
                  </span>
                )}
              </div>
              {z.gesamt > 0 && <TiefenStreifen zustaende={zustaendeVonFach(f.id)} />}
              {z.faellig + z.neu > 0 && (
                <SymbolKnopf symbol="blitz" titel={"Abrufen: " + f.name}
                  onClick={(e) => { e.stopPropagation(); gehe("/abrufen/" + f.id); }} />
              )}
              <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" />}>
                <MenuePunkt symbol="zahnrad" onClick={() => setEinstellungenFuer(f)}>
                  Einstellungen …</MenuePunkt>
                <MenuePunkt symbol="stapel" onClick={() => setZuordnen(true)}>
                  Stapel zuordnen …</MenuePunkt>
                <hr />
                <MenuePunkt symbol="muell" gefahr onClick={() => setLoescht(f)}>
                  Fach löschen</MenuePunkt>
              </Menue>
            </div>
          );
        })}
      </div>

      {/* --------------------------- Tageslage --------------------------- */}
      {/* Vier Zahlen in einem festen Raster, die Vorschau darunter über die
          ganze Breite (Nutzer, 28.11.2026: vorher ungleich versetzt, viel Leere). */}
      <section className="abschnitt lage-abschnitt" style={{ position: "relative" }}>
        <h2 className="abschnitt-titel unten-8">Ausblick</h2>
        {/* Was die Zahlen bedeuten, erst auf ein „?“ — und gleich hier, nicht
            auf der Hilfeseite (Wunsch des Nutzers, 26.11.2026). */}
        <button type="button" className={"hilfe-link lage-hilfe" + (lageErklaert ? " aktiv" : "")}
          aria-expanded={lageErklaert} title="Was heißen die Zahlen?" onClick={() => setLageErklaert((x) => !x)}>?</button>
        <div className="lage-zahlen">
          <div>
            <div className="klein matt">Heute fällig</div>
            <div className="zahl">{gesamt.faellig}</div>
          </div>
          {/* Fällig + neu heute = „Alles abrufen“ = die Zahl am Reiter. */}
          <div>
            <div className="klein matt">Neu heute</div>
            <div className="zahl">{heute.neu}</div>
            {heute.ungesehen > heute.neu && (
              <div className="klein blass nur-breit">von {heute.ungesehen} ungesehenen</div>
            )}
          </div>
          <div>
            {/* Gezählt wird je Abfragerichtung — bei zwei Richtungen sind aus
                einer Karte zwei Aufgaben geworden. */}
            <div className="klein matt">Abfragen im Plan</div>
            <div className="zahl">{gesamt.gesamt}</div>
          </div>
          {gesamt.gesperrtKarten > 0 && (
            <div>
              <div className="klein matt">Hängengeblieben</div>
              <div className="zahl" style={{ color: "var(--rot)" }}>{gesamt.gesperrtKarten}</div>
            </div>
          )}
        </div>
        <div className="lage-vorschau">
            <div className="klein matt">Nächste 30 Tage</div>
            {kalender.eimer.some((n) => n > 0) ? (
              <>
                <div className="vorschau-balken oben-8" role="img"
                  aria-label={"Fällig in den nächsten 30 Tagen: " + kalender.eimer.join(", ")}>
                  {kalender.eimer.map((n, i) => (
                    <i key={i} title={(i === 0 ? "heute" : "in " + i + (i === 1 ? " Tag" : " Tagen")) + ": " + n}
                      style={{ height: Math.max(n ? 8 : 2, Math.round(100 * n / Math.max(...kalender.eimer))) + "%" }} />
                  ))}
                </div>
                <div className="klein blass oben-4">
                  {[[0, 7, "diese Woche"], [7, 14, "nächste"], [14, 30, "danach"]].map(([von, bis, name], j) => (
                    <span key={name}>{j > 0 ? " · " : ""}{name} {kalender.eimer.slice(von, bis).reduce((a, b) => a + b, 0)}</span>
                  ))}
                </div>
              </>
            ) : (
              <div className="klein blass oben-8">Noch keine Termine: Sie entstehen, sobald du Karten abrufst.</div>
            )}
        </div>
        {lageErklaert && (
          <div className="klein matt oben-12 lage-text">
            <strong>Heute fällig</strong>: Karten, deren Termin heute oder früher ist.{" "}
            <strong>Neu heute</strong>: so viele nie gesehene Karten, wie die Tageslimits der
            Fächer heute noch zulassen; der Rest kommt an den nächsten Tagen. Fällig und neu
            zusammen ergeben „Alles abrufen“. <strong>Abfragen im Plan</strong>: alle Abfragen, je Richtung gezählt.
            {gesamt.gesperrtKarten > 0 && <> <strong>Hängengeblieben</strong>: Karten, die immer wieder
              falsch waren und im Fehlerheft warten.</>}
            {" "}Der Streifen zeigt, wie viel an den nächsten 30 Tagen fällig wird.
            {last.heute > 0 && <> Schöpfst du die Tageslimits aus, sind auf Dauer rund {last.heute} Abrufe
              am Tag zu erwarten, etwa {Math.max(1, last.minutenHeute)} Minuten, als grobe Größenordnung.</>}
          </div>
        )}
        {/* Nur nach „?“ — die Zeile darunter stand sonst immer da (16.12.2026, Nutzer). */}
        {kalender.ueberfaellig > 20 && lageErklaert && (
          <div className="klein oben-12" style={{ color: "var(--gelb)" }}>
            <strong>{kalender.ueberfaellig} überfällig</strong>
            {" — nimm das Tageslimit für neue Karten zurück, bis der Rückstand weg ist."}
          </div>
        )}
      </section>

      {/* ------------------------ Stapel ohne Fach ----------------------- */}
      {ohneFach.length > 0 && (
        <>
          <hr className="trennlinie" />
          {/* Untereinander: Nebeneinander wurde die Überschrift am Handy
              auf drei Zeilen gequetscht. */}
          <div className="unten-12">
            <h3 style={{ margin: 0 }}>Stapel ohne Fach ({ohneFach.length})</h3>
            <div className="klein matt erklaerung">Ohne Fach kommen sie im Abrufen nicht vor.</div>
          </div>
          <div style={{ display: "grid", gap: "var(--a-2)" }}>
            {/* Der Stapel lässt sich von hier aus öffnen und wegwerfen
                (Wunsch des Nutzers, 27.11.2026); Auswahlfeld und Papierkorb
                behalten ihre eigene Wirkung. */}
            {ohneFach.map((s) => (
              <div key={s.id} className="karten-zeile zeile-tippbar ohne-fach-zeile" style={{ padding: "var(--a-3) var(--a-4)" }}
                {...KLICKBAR} title="Stapel öffnen" onClick={() => gehe("/stapel/" + s.id)}>
                <div className="seite reihe" style={{ gap: "var(--a-2)" }}>
                  <Symbol name="stapel" groesse={16} />
                  <span>{s.title || "Ohne Titel"}</span>
                </div>
                <div className="seite klein matt">
                  {anzahl((daten.kartenNachStapel.get(s.id) || []).length, "Karte", "Karten")}
                </div>
                <select className="feld" style={{ width: "auto" }} value=""
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    e.stopPropagation();
                    if (e.target.value) stapelAendern(s.id, { subjectId: e.target.value });
                  }}>
                  <option value="">Fach wählen …</option>
                  {faecher.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
                <SymbolKnopf symbol="muell" titel="In den Papierkorb"
                  onClick={async (e) => {
                    e.stopPropagation();
                    const ja = await bestaetigen({
                      titel: "„" + (s.title || "Ohne Titel") + "“ in den Papierkorb?",
                      text: "Der Stapel lässt sich von dort sechzig Tage lang zurückholen.",
                      ja: "In den Papierkorb", gefahr: true,
                    });
                    if (ja) await stapelLoeschen(s.id);
                  }} />
              </div>
            ))}
          </div>
        </>
      )}

      {einstellungenFuer && (
        <FachEinstellungen fach={faecher.find((f) => f.id === einstellungenFuer.id) || einstellungenFuer}
          aufSchliessen={() => setEinstellungenFuer(null)} />
      )}

      {/* Von der Startseite hierher (17.12.2026): Prüfungen, zuletzt
          gelernt, anstehende Karten, Reaktionsgleichung. */}
      <FaecherNebenbei />

      {kalenderAus && <Kalenderausfuhr aufSchliessen={() => setKalenderAus(false)} />}
      {neuesFach && <NeuesFach aufSchliessen={() => setNeuesFach(false)} />}

      {zuordnen && (
        <Dialog weit titel="Stapel den Fächern zuordnen" aufSchliessen={() => setZuordnen(false)}
          fuss={<Knopf art="voll" onClick={() => setZuordnen(false)}>Fertig</Knopf>}>
          <div style={{ display: "grid", gap: "var(--a-2)" }}>
            {stapel.map((s) => (
              <div key={s.id} className="reihe" style={{ gap: "var(--a-3)" }}>
                <span className="dehnen">{s.title || "Ohne Titel"}</span>
                <select className="feld" style={{ width: 200 }} value={s.subjectId || ""}
                  onChange={(e) => stapelAendern(s.id, { subjectId: e.target.value || null })}>
                  <option value="">(ohne Fach)</option>
                  {faecher.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
            ))}
          </div>
        </Dialog>
      )}

      {loescht && (
        <Rueckfrage titel="Fach löschen?"
          text={`„${loescht.name}" verschwindet. Die Stapel darin bleiben erhalten und sind danach ohne Fach, der Lernstand der Karten bleibt ebenfalls.`}
          aufNein={() => setLoescht(null)}
          aufJa={() => { fachLoeschen(loescht.id); setLoescht(null); }} />
      )}
    </div>
  );
}
