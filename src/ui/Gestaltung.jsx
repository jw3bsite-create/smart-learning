/*
 * Der Gestaltungsbereich der Einstellungen.
 *
 * Jede Änderung greift sofort in der ganzen App — es gibt kein „Übernehmen".
 * Daneben steht trotzdem eine Vorschau: Sie zeigt die Bauteile, die man beim
 * Verstellen nicht zufällig vor Augen hat (Karteikarte, Knöpfe, Kachel), und
 * erspart das Hin- und Herspringen.
 *
 * Was hier nicht einstellbar ist: Grün, Gelb und Rot. Sie bedeuten in dieser
 * App etwas — richtig, unsicher, falsch. Wer sie frei wählen könnte, könnte
 * sich eine Oberfläche bauen, in der diese Unterscheidung verschwindet.
 */

import React, { useEffect, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import {
  werteZumAnlegen, SCHRIFTEN, SCHRIFT_GRUPPEN, DICHTEN, BREITEN, STANDARD_GESTALTUNG,
  anwenden, schriftenZurWahl, stapelVorhanden, sichtbareBilder, istAktiv, neuesBild, bilderAlsDatei, bilderAusDatei,
  bildAendern, logoVon,
} from "../core/gestaltung.js";
import { Symbol, SymbolKnopf, Knopf, Rueckfrage, useMerker, EigeneFarbe, Sinnbild } from "./basis.jsx";
import * as wolke from "../core/cloud.js";
import { herunterladen } from "../core/datei.js";
import { bestaetigen } from "./Rueckfragen.jsx";

/* Grundtöne zur Wahl (null = wie das Design); daneben ein eigener. */
const GRUNDTOENE = [
  [null, "Wie das Design"],
  ["#0e1725", "Anchor"],         // Grund von „Anchor grün“, der Vorgabe (3.12.2026)
  ["#14171d", "Anthrazit"],
  ["#0f1a2b", "Nachtblau"],
  ["#1c1626", "Aubergine"],
  ["#13211b", "Tannengrün"],
  ["#f3efe6", "Papier"],
  ["#eef3f8", "Eisblau"],
];

const AKZENTE = [
  ["#064237", "Anchor-Grün"],     // Akzent von „Anchor grün“, der Vorgabe (3.12.2026)
  ["#0a9e54", "Kräftiges Grün"], ["#5b8bff", "Blau"], ["#a97bf0", "Violett"], ["#3fbf7f", "Grün"],
  ["#e8b84b", "Gelb"], ["#ef5b6b", "Rot"], ["#4bc6d8", "Türkis"],
  ["#f08a5b", "Orange"], ["#8b97a8", "Grau"],
];

const DESIGNS = [
  ["system", "Wie das System", "zahnrad"],
  ["hell", "Hell", "sonne"],
  ["dunkel", "Dunkel", "mond"],
  ["tief", "Tiefschwarz", "mond"],
];

/* ------------------------------ Bauteile -------------------------------- */

/*
 * Ein ausklappbarer Abschnitt.
 *
 * Alle Stellschrauben auf einmal sind zu viele: Wer die Schrift wechseln
 * will, sucht sie zwischen Farben, Reglern und Schaltern. Zugeklappt steht
 * in der Zeile, was gerade eingestellt ist; das erspart das Aufklappen,
 * wenn man nur nachsehen wollte.
 *
 * Welche Abschnitte offen sind, merkt sich das Gerät (nicht die Wolke) —
 * es ist eine Gewohnheit, keine Einstellung.
 */
/* Deutlicher abgesetzt (Wunsch des Nutzers, 1.12.2026): Jede Klappe ist eine
   eigene Fläche mit Sinnbild und größerem Titel — aufgeklappt gingen die
   Überschriften zwischen den Reglern unter. */
function Klappe({ titel, stand, offen, umschalten, symbol = null, ton = "blau", children }) {
  return (
    <section className={"klappe" + (offen ? " offen" : "")}>
      <button type="button" className="klappe-kopf" aria-expanded={offen}
        onClick={umschalten}>
        {symbol && <Sinnbild name={symbol} ton={ton} />}
        <strong className="dehnen klappe-titel">{titel}</strong>
        <span className="klein blass">{stand}</span>
        <Symbol name={offen ? "runter" : "weiter"} groesse={15} />
      </button>
      {offen && <div className="klappe-inhalt">{children}</div>}
    </section>
  );
}

/*
 * Die Schriftwahl.
 *
 * Jeder Name steht in seiner eigenen Schrift — anders ist eine Schriftliste
 * kaum zu gebrauchen: „Optima" und „Candara" sagen einem nichts, das Bild
 * schon.
 *
 * Darum eine eigene Liste statt eines Auswahlfelds: Native Felder zeigen die
 * Schriften auf dem iPad nicht, und dort wird gelernt.
 */
function SchriftWahl({ beschriftung, wert, setzen }) {
  const [offen, setOffen] = useState(false);
  const feld = useRef(null);
  const gruppen = schriftenZurWahl();
  const gewaehlt = SCHRIFTEN[wert] || SCHRIFTEN.system;
  const da = stapelVorhanden(gewaehlt.stapel);

  /* Ein Klick daneben oder die Esc-Taste schliesst — sonst bliebe die Liste
     offen stehen, wenn man sich anders entscheidet. */
  useEffect(() => {
    if (!offen) return;
    const daneben = (e) => { if (!feld.current?.contains(e.target)) setOffen(false); };
    const taste = (e) => { if (e.key === "Escape") setOffen(false); };
    document.addEventListener("pointerdown", daneben);
    document.addEventListener("keydown", taste);
    return () => {
      document.removeEventListener("pointerdown", daneben);
      document.removeEventListener("keydown", taste);
    };
  }, [offen]);

  const waehlen = (schluessel) => { setzen(schluessel); setOffen(false); };

  return (
    <div className="unten-16" ref={feld}>
      <label className="beschriftung">{beschriftung}</label>
      <div className="schriftwahl">
        <button type="button" className="feld schriftwahl-knopf"
          aria-expanded={offen} aria-haspopup="listbox"
          onClick={() => setOffen((o) => !o)}>
          <span className="dehnen" style={{ fontFamily: gewaehlt.stapel, fontSize: "var(--s-4)" }}>
            {gewaehlt.name}
          </span>
          <Symbol name={offen ? "runter" : "weiter"} groesse={14} />
        </button>

        {offen && (
          <div className="schriftwahl-liste" role="listbox">
            {Object.entries(SCHRIFT_GRUPPEN).map(([schluessel, name]) => (
              <div key={schluessel}>
                <div className="schriftwahl-gruppe">{name}</div>
                {(gruppen[schluessel] || []).map((s) => {
                  const vorhanden = stapelVorhanden(s.stapel);
                  return (
                    <button key={s.schluessel} type="button" role="option"
                      aria-selected={s.schluessel === wert}
                      className={"schriftwahl-zeile" + (s.schluessel === wert ? " aktiv" : "")}
                      onClick={() => waehlen(s.schluessel)}>
                      <span style={{ fontFamily: s.stapel, fontSize: "var(--s-4)" }}>{s.name}</span>
                      {!vorhanden && (
                        <span className="klein blass">nicht auf diesem Gerät</span>
                      )}
                      {s.schluessel === wert && <Symbol name="haken" groesse={14} />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ fontFamily: gewaehlt.stapel, fontSize: "var(--s-4)", marginTop: "var(--a-2)" }}>
        Franz jagt im Taxi quer durch Bayern. 0123
      </div>
      {!da && (
        <div className="klein blass">
          Diese Schrift liegt nicht auf diesem Gerät, oben steht die Rückfallschrift.
          Auf einem anderen Gerät kann sie vorhanden sein.
        </div>
      )}
    </div>
  );
}

/* -------------------------------- Regler -------------------------------- */

function Regler({ beschriftung, wert, min, max, schritt = 1, einheit = "", setzen, hinweis }) {
  return (
    <div className="unten-16">
      <div className="reihe klein unten-4">
        <span className="dehnen matt">{beschriftung}</span>
        <span className="mono">{wert}{einheit}</span>
      </div>
      <input type="range" min={min} max={max} step={schritt} value={wert}
        style={{ width: "100%" }}
        onChange={(e) => setzen(Number(e.target.value))} />
      {hinweis && <div className="klein blass oben-4 erklaerung">{hinweis}</div>}
    </div>
  );
}

function Wahlreihe({ beschriftung, wert, moeglichkeiten, setzen }) {
  return (
    <div className="unten-16">
      <label className="beschriftung">{beschriftung}</label>
      <div className="reihe umbruch" style={{ gap: "var(--a-2)" }}>
        {moeglichkeiten.map(([schluessel, name]) => (
          <button key={schluessel}
            className={"knopf klein" + (wert === schluessel ? " voll" : "")}
            onClick={() => setzen(schluessel)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- Vorschau ------------------------------- */

/**
 * Die Vorschau bekommt dieselben Veränderlichen wie die App, aber auf einem
 * eigenen Element. So lässt sich später auch eine Fassung zeigen, die noch
 * nicht übernommen ist.
 */
function Vorschau({ werte }) {
  const rahmen = useRef(null);
  useEffect(() => { anwenden(rahmen.current, werte); }, [werte]);

  return (
    <div ref={rahmen} style={{
      background: "var(--grund)", color: "var(--schrift)",
      border: "1px solid var(--rand)", borderRadius: "var(--rund)",
      padding: "var(--a-4)", fontFamily: "var(--schrift-oberflaeche)",
      fontSize: "var(--schriftgroesse)", lineHeight: "var(--zeilenhoehe)",
    }}>
      <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-5)",
        fontWeight: 600, marginBottom: "var(--a-1)" }}>
        So sieht es aus
      </div>
      <div style={{ color: "var(--schrift-matt)", fontSize: "var(--s-2)", marginBottom: "var(--a-4)" }}>
        Überschriften und Karten in der einen Schrift, alles Übrige in der anderen.
      </div>

      {/* Eine Karteikarte im Kleinen */}
      <div style={{
        background: "var(--grund-2)", border: "1px solid var(--rand)",
        borderRadius: "calc(var(--rund) * 1.3)", padding: "var(--a-5)", textAlign: "center",
        marginBottom: "var(--a-4)",
      }}>
        <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-6)", lineHeight: 1.35 }}>
          Kettenregel
        </div>
        <div style={{ color: "var(--schrift-blass)", fontSize: "var(--s-1)", marginTop: "var(--a-2)" }}>
          Vorderseite
        </div>
      </div>

      {/* Knöpfe und Marken */}
      <div className="reihe umbruch" style={{ gap: "var(--a-2)", marginBottom: "var(--a-4)" }}>
        <span style={{
          background: "var(--akzent)", color: "var(--akzent-schrift)",
          padding: "var(--a-2) var(--a-4)", borderRadius: "calc(var(--rund) * 0.7)",
          fontSize: "var(--schriftgroesse)",
        }}>Gut</span>
        <span style={{
          background: "var(--grund-2)", border: "1px solid var(--rand)",
          padding: "var(--a-2) var(--a-4)", borderRadius: "calc(var(--rund) * 0.7)",
        }}>Nochmal</span>
        <span style={{
          border: "1px solid rgba(63,191,127,.35)", color: "var(--gruen)",
          padding: "2px var(--a-2)", borderRadius: 999, fontSize: "var(--s-1)",
          display: "inline-flex", alignItems: "center",
        }}>richtig</span>
        <span style={{
          border: "1px solid rgba(239,91,107,.35)", color: "var(--rot)",
          padding: "2px var(--a-2)", borderRadius: 999, fontSize: "var(--s-1)",
          display: "inline-flex", alignItems: "center",
        }}>falsch</span>
      </div>

      {/* Eine Kachel */}
      <div style={{
        background: "var(--grund-2)", border: "1px solid var(--rand)",
        borderRadius: "var(--rund)", padding: "calc(var(--a-4) * var(--dichte))",
      }}>
        <div style={{ fontFamily: "var(--schrift-karten)", fontSize: "var(--s-4)" }}>Mathematik</div>
        <div style={{ color: "var(--schrift-matt)", fontSize: "var(--s-2)", marginTop: "var(--a-1)" }}>
          24 Karten · 6 fällig
        </div>
        <div style={{ height: 8, borderRadius: 999, background: "var(--grund-3)",
          marginTop: "var(--a-3)", overflow: "hidden", display: "flex" }}>
          <span style={{ width: "45%", background: "var(--gruen)" }} />
          <span style={{ width: "25%", background: "var(--akzent-rand)" }} />
          <span style={{ width: "15%", background: "var(--gelb)" }} />
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Zwischen Geräten --------------------------- */

/*
 * Die Gestaltung vom einen Gerät aufs andere. Sie gleicht sich mit Absicht
 * nicht von selbst ab — am Handy will man oft eine andere Schriftgröße als
 * am Rechner. Darum zwei ausdrückliche Schritte: auf dem einen Gerät
 * ablegen, auf dem anderen übernehmen (core/cloud.js).
 */
function ZwischenGeraeten({ einstellungen, paletteAnlegen }) {
  const [lage, setLage] = useState({ stand: "laedt" });
  const [meldung, setMeldung] = useState("");

  const pruefen = async () => {
    try {
      if (!(await wolke.sitzung())) { setLage({ stand: "ohne" }); return; }
      setLage({ stand: "bereit", abgelegt: await wolke.gestaltungHolen() });
    } catch (f) {
      setLage({ stand: "fehler" });
      setMeldung(f.message);
    }
  };
  useEffect(() => { pruefen(); }, []);

  const ablegen = async () => {
    setMeldung("");
    try {
      await wolke.gestaltungAblegen(einstellungen);
      setMeldung("Abgelegt. Auf dem anderen Gerät jetzt „Übernehmen“ wählen.");
      await pruefen();
    } catch (f) { setMeldung(f.message); }
  };

  const uebernehmen = async () => {
    setMeldung("");
    try {
      const a = await wolke.gestaltungHolen();
      if (!a) { setMeldung("In der Cloud liegt noch keine Gestaltung."); return; }
      if (!(await bestaetigen({
        titel: "Gestaltung übernehmen?", ja: "Übernehmen",
        text: "Farben, Schriften, Abstände und eigene Erscheinungsbilder von „" + a.geraet
          + "“ ersetzen die Gestaltung auf diesem Gerät. Karten und Lernstand bleiben unberührt.",
      }))) return;
      paletteAnlegen(a.werte);
      setMeldung("Übernommen.");
    } catch (f) { setMeldung(f.message); }
  };

  if (lage.stand === "laedt") return null;
  const a = lage.abgelegt;
  return (
    <div className="zahl-kachel oben-24">
      <strong>Auf ein anderes Gerät übertragen</strong>
      {lage.stand === "ohne" ? (
        <p className="klein matt" style={{ margin: "var(--a-2) 0 0" }}>
          Dafür muss die Cloud eingerichtet und angemeldet sein (weiter unten in den Einstellungen).
        </p>
      ) : (
        <>
          <p className="klein matt" style={{ margin: "var(--a-2) 0 var(--a-3)" }}>
            Auf dem einen Gerät ablegen, auf dem anderen übernehmen. Von selbst gleicht sich die
            Gestaltung nicht ab — am Handy darf die Schrift ruhig anders sein als am Rechner.
            {a && <> Zuletzt abgelegt: {a.geraet}, {new Date(a.zeit).toLocaleString("de-DE",
              { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.</>}
          </p>
          <div className="reihe umbruch" style={{ gap: "var(--a-2)" }}>
            <Knopf art="klein" symbol="hoch" onClick={ablegen}>Diese Gestaltung ablegen</Knopf>
            <Knopf art="klein" symbol="runter" disabled={!a} onClick={uebernehmen}>
              {a ? "Von „" + a.geraet + "“ übernehmen" : "Übernehmen"}
            </Knopf>
          </div>
        </>
      )}
      {meldung && <div className="klein matt oben-8">{meldung}</div>}
    </div>
  );
}

/* ------------------------- Eigenes Bild benennen ------------------------ */

/*
 * Name, Beschreibung und Logo eines eigenen Erscheinungsbildes — beim
 * Speichern und beim Umbenennen dasselbe Formular (3.12.2026).
 */
function BildFormular({ titel, knopf, anfang, aufFertig, aufAbbrechen }) {
  const [name, setName] = useState(anfang.name);
  const [beschreibung, setBeschreibung] = useState(anfang.beschreibung);
  const [logo, setLogo] = useState(anfang.logo);
  return (
    <form className="zahl-kachel unten-12"
      onSubmit={(e) => { e.preventDefault(); if (name.trim()) aufFertig({ name, beschreibung, logo }); }}>
      <div className="klein matt unten-8">{titel}</div>
      <input className="feld unten-8" autoFocus value={name} aria-label="Name"
        placeholder="Name, etwa Abends oder Prüfungszeit" onChange={(e) => setName(e.target.value)} />
      <input className="feld unten-8" value={beschreibung} aria-label="Beschreibung"
        placeholder="Beschreibung (freiwillig), etwa ruhig für den Abend"
        onChange={(e) => setBeschreibung(e.target.value)} />
      <label className="schalter unten-12">
        <input type="checkbox" checked={logo} onChange={(e) => setLogo(e.target.checked)} />
        <span>Logo auf Grün<span className="klein blass"> · sonst nur der Buchstabe</span></span>
      </label>
      <div className="reihe" style={{ gap: "var(--a-2)" }}>
        <Knopf art="voll" type="submit" disabled={!name.trim()}>{knopf}</Knopf>
        <Knopf onClick={aufAbbrechen}>Abbrechen</Knopf>
      </div>
    </form>
  );
}

/* ------------------------------ Der Bereich ----------------------------- */

export default function Gestaltung() {
  const { einstellungen, setzeEinstellung } = useDaten();
  const [zuruecksetzen, setZuruecksetzen] = useState(false);
  /* Das Formular für ein eigenes Bild: null, "neu" oder die Kennung des
     Bildes, das gerade umbenannt wird (3.12.2026). */
  const [formular, setFormular] = useState(null);
  const [loeschtBild, setLoeschtBild] = useState(null);
  const [offen, setOffen] = useMerker("gestaltungOffen", []);

  const umschalten = (name) => setOffen((alt) =>
    alt.includes(name) ? alt.filter((x) => x !== name) : [...alt, name]);
  const klappe = (name) => ({
    offen: offen.includes(name), umschalten: () => umschalten(name),
  });

  const setzen = (schluessel, wert) => setzeEinstellung(schluessel, wert);

  /** Eine ganze Palette (oder ein Design) auf einmal. */
  const paletteAnlegen = (werte) => {
    for (const [schluessel, wert] of Object.entries(werteZumAnlegen(werte))) setzeEinstellung(schluessel, wert);
  };

  const alleZurueck = () => {
    for (const [schluessel, wert] of Object.entries(STANDARD_GESTALTUNG))
      setzeEinstellung(schluessel, wert);
    setZuruecksetzen(false);
  };

  const eigeneFarbe = !AKZENTE.some(([f]) => f === einstellungen.akzent);
  const eigenerGrundton = Boolean(einstellungen.grundton) && !GRUNDTOENE.some(([f]) => f === einstellungen.grundton);
  const eigene = einstellungen.eigeneErscheinungsbilder || [];
  const [bildFehler, setBildFehler] = useState("");
  const ausgeblendet = einstellungen.ausgeblendeteErscheinungsbilder || [];
  const bilder = sichtbareBilder(eigene, ausgeblendet);

  const bildLoeschen = (b) => {
    if (b.eigenes) setzen("eigeneErscheinungsbilder", eigene.filter((x) => x.id !== b.id));
    else setzen("ausgeblendeteErscheinungsbilder", [...ausgeblendet, b.name]);
    setLoeschtBild(null);
  };

  return (
    <>
      {/* ------------------------ Erscheinungsbilder ---------------------- */}
      <div className="reihe umbruch" style={{ gap: "var(--a-2)", marginBottom: "var(--a-2)" }}>
        <label className="beschriftung dehnen" style={{ margin: 0 }}>Erscheinungsbilder</label>
        {formular !== "neu" && (
          <Knopf art="klein" symbol="plus" onClick={() => setFormular("neu")}>
            Aktuelles speichern
          </Knopf>
        )}
      </div>

      {/* Das Speichern nimmt die Gestaltung, wie sie gerade eingestellt ist —
          erst einstellen, dann benennen. Beschreibung und Logo gehören dazu. */}
      {formular === "neu" && (
        <BildFormular titel="Aktuelles Aussehen speichern" knopf="Speichern"
          anfang={{ name: "", beschreibung: "", logo: einstellungen.logoHintergrund !== false }}
          aufFertig={(f) => {
            setzen("eigeneErscheinungsbilder", [...eigene, neuesBild(f.name, einstellungen, Date.now(), f)]);
            setFormular(null);
          }}
          aufAbbrechen={() => setFormular(null)} />
      )}

      <div className="gitter" style={{ gridTemplateColumns:
        "repeat(auto-fill, minmax(170px, 1fr))", gap: "var(--a-2)", marginBottom: "var(--a-2)" }}>
        {bilder.map((b) => {
          const aktiv = istAktiv(b.werte, einstellungen);
          return (
            <div key={b.id} role="button" tabIndex={0}
              className={"kachel erscheinungsbild" + (aktiv ? " aktiv" : "")}
              style={{ minHeight: 0, padding: "var(--a-3)" }}
              /* Das Logo gehört zum Bild — auch bei älteren ohne Angabe (logoVon). */
              onClick={() => paletteAnlegen({ ...b.werte, logoHintergrund: logoVon(b.werte) })}
              onKeyDown={(e) => { if (e.key === "Enter") paletteAnlegen({ ...b.werte, logoHintergrund: logoVon(b.werte) }); }}>
              <div className="reihe" style={{ gap: "var(--a-2)" }}>
                <span style={{ width: 14, height: 14, borderRadius: "var(--r-1)", flex: "none",
                  background: b.werte.akzent, display: "block" }} />
                <strong className="dehnen">{b.name}</strong>
                {b.eigenes && (
                  <SymbolKnopf symbol="stift" titel={"„" + b.name + "“ umbenennen"} art="leer klein"
                    onClick={(e) => { e.stopPropagation(); setFormular(b.id); }} />
                )}
                <SymbolKnopf symbol="kreuz" titel={"„" + b.name + "“ löschen"} art="leer klein"
                  onClick={(e) => { e.stopPropagation(); setLoeschtBild(b); }} />
              </div>
              <div className="klein blass">
                {aktiv ? "eingestellt" : b.beschreibung || (b.eigenes ? "eigenes" : "")}
              </div>
              <div className="klein blass">{logoVon(b.werte) ? "Logo auf Grün" : "Logo schlicht"}</div>
            </div>
          );
        })}
      </div>
      {formular && formular !== "neu" && (() => {
        const b = eigene.find((x) => x.id === formular);
        if (!b) return null;
        return (
          <BildFormular titel={"„" + b.name + "“ ändern"} knopf="Übernehmen"
            anfang={{ name: b.name, beschreibung: b.beschreibung || "", logo: logoVon(b.werte) }}
            aufFertig={(f) => {
              setzen("eigeneErscheinungsbilder", eigene.map((x) => (x.id === b.id ? bildAendern(x, f) : x)));
              setFormular(null);
            }}
            aufAbbrechen={() => setFormular(null)} />
        );
      })()}
      {ausgeblendet.length > 0 && (
        <button type="button" className="zurueck-verweis klein unten-16"
          onClick={() => setzen("ausgeblendeteErscheinungsbilder", [])}>
          Vorgegebene wiederherstellen ({ausgeblendet.length})
        </button>
      )}
      {/* Als Datei: herunterladen und schicken, dann werden sie zu Vorgaben;
          oder auf einem anderen Gerät einlesen (1.12.2026). */}
      <div className="reihe umbruch unten-8" style={{ gap: "var(--a-2)" }}>
        {eigene.length > 0 && (
          <Knopf art="klein" symbol="herunter"
            onClick={() => herunterladen("anchor-erscheinungsbilder.json", bilderAlsDatei(eigene), "application/json")}>
            Eigene als Datei herunterladen</Knopf>
        )}
        <label className="knopf klein" style={{ cursor: "pointer" }}>
          <Symbol name="hinauf" groesse={15} /> Datei einlesen
          <input type="file" accept=".json,application/json" style={{ display: "none" }}
            onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = "";
              if (!f) return;
              const r = bilderAusDatei(await f.text());
              if (r.fehler) { setBildFehler(r.fehler); return; }
              setBildFehler("");
              setzen("eigeneErscheinungsbilder", [...eigene, ...r.bilder]);
            }} />
        </label>
      </div>
      {bildFehler && <div className="rueckmeldung schlecht klein unten-8">{bildFehler}</div>}
      <p className="klein blass unten-8 erklaerung">
        Wer eigene als Vorgaben haben will: Datei herunterladen und schicken. Die vorgegebenen lassen
        sich mit dem Kreuz ausblenden.
      </p>
      <div className="unten-16" />

      <div className="antwort-gitter" style={{ gap: "var(--a-5)", alignItems: "start" }}>
        {/* ------------------------ Die Stellschrauben ------------------- */}
        <div>
          {/* ----------------------------- Farben ----------------------- */}
          <Klappe titel="Farben" symbol="sonne" ton="gelb" {...klappe("farben")}
            stand={(einstellungen.grundton ? "Eigene Grundfarbe"
              : (DESIGNS.find(([k]) => k === einstellungen.design) || DESIGNS[0])[1])
              + " · " + (AKZENTE.find(([f]) => f === einstellungen.akzent)?.[1]
                || "eigene Farbe")}>
            {/* Mit eigener Grundfarbe ist keine Wahl hervorgehoben; jede
                Wahl nimmt die Grundfarbe wieder weg. */}
            <Wahlreihe beschriftung="Hell oder dunkel" wert={einstellungen.grundton ? null : einstellungen.design}
              setzen={(w) => paletteAnlegen({ design: w })}
              moeglichkeiten={DESIGNS.map(([k, n]) => [k, n])} />

            <label className="beschriftung">Akzentfarbe</label>
            <div className="reihe umbruch" style={{ gap: "var(--a-2)", marginBottom: "var(--a-2)" }}>
              {AKZENTE.map(([farbe, name]) => (
                <button key={farbe} title={name} onClick={() => setzen("akzent", farbe)}
                  style={{ width: 30, height: 30, borderRadius: "var(--r-1)", background: farbe,
                    cursor: "pointer",
                    border: einstellungen.akzent === farbe
                      ? "2px solid var(--schrift)" : "1px solid var(--rand)" }} />
              ))}
              <EigeneFarbe wert={einstellungen.akzent} setzen={(f) => setzen("akzent", f)}
                style={{ width: 30, height: 30, borderRadius: "var(--r-1)",
                  border: eigeneFarbe ? "2px solid var(--schrift)" : "1px solid var(--rand)",
                  background: eigeneFarbe ? einstellungen.akzent
                    : "conic-gradient(#ef5b6b,#e8b84b,#3fbf7f,#4bc6d8,#5b8bff,#a97bf0,#ef5b6b)" }}>
                {eigeneFarbe && <Symbol name="stift" groesse={14}
                  style={{ color: "var(--akzent-schrift)" }} />}
              </EigeneFarbe>
            </div>
            <p className="klein blass erklaerung" style={{ margin: 0 }}>
              Grün, Gelb und Rot bleiben, wie sie sind, sie bedeuten in dieser App
              richtig, unsicher und falsch.
            </p>

            {/* Eigener Grundton: die Hintergrundfarbe selbst wählen (26.11.2026). */}
            <label className="beschriftung oben-16">Grundfarbe</label>
            <div className="reihe umbruch" style={{ gap: "var(--a-2)", marginBottom: "var(--a-1)" }}>
              {GRUNDTOENE.map(([farbe, name]) => (
                <button key={name} title={name} onClick={() => setzen("grundton", farbe)}
                  style={{ width: 30, height: 30, borderRadius: "var(--r-1)", cursor: "pointer",
                    background: farbe || "linear-gradient(135deg, var(--grund) 50%, #f6f7fa 50%)",
                    border: (einstellungen.grundton || null) === farbe
                      ? "2px solid var(--schrift)" : "1px solid var(--rand)" }} />
              ))}
              <EigeneFarbe wert={einstellungen.grundton || "#14171d"} setzen={(f) => setzen("grundton", f)}
                style={{ width: 30, height: 30, borderRadius: "var(--r-1)",
                  border: eigenerGrundton ? "2px solid var(--schrift)" : "1px solid var(--rand)",
                  background: eigenerGrundton ? einstellungen.grundton
                    : "conic-gradient(#2a1f3d,#1d2b3a,#203a2c,#3a2f1d,#f3efe6,#2a1f3d)" }}>
                {eigenerGrundton && <Symbol name="stift" groesse={14} style={{ color: "var(--schrift)" }} />}
              </EigeneFarbe>
            </div>
            <p className="klein blass erklaerung" style={{ margin: 0 }}>
              Färbt den Hintergrund. Eine Wahl unter „Hell oder dunkel“ nimmt sie wieder weg.
            </p>

            <div className="oben-16">
              <Wahlreihe beschriftung="Logo oben links" wert={einstellungen.logoHintergrund !== false}
                setzen={(w) => setzen("logoHintergrund", w)}
                moeglichkeiten={[[true, "Mit grünem Hintergrund"], [false, "Nur der Buchstabe"]]} />
            </div>

            {/* Wem die Töne je Funktion zu bunt sind: alles wieder einheitlich. */}
            <label className="schalter oben-16">
              <input type="checkbox" checked={einstellungen.sinnbilderFarbig !== false}
                onChange={(e) => setzen("sinnbilderFarbig", e.target.checked)} />
              <span>Farbige Sinnbilder
                <span className="klein blass erklaerung"> (aus: alle Zeichen einheitlich, wie früher)</span>
              </span>
            </label>
          </Klappe>

          {/* ---------------------------- Schriften --------------------- */}
          <Klappe titel="Schriften" symbol="buchstaben" ton="tuerkis" {...klappe("schriften")}
            stand={(SCHRIFTEN[einstellungen.schriftOberflaeche] || SCHRIFTEN.system).name
              + " · " + (SCHRIFTEN[einstellungen.schriftKarten] || SCHRIFTEN.georgia).name}>
            <SchriftWahl beschriftung="Schrift der Oberfläche"
              wert={einstellungen.schriftOberflaeche}
              setzen={(w) => setzen("schriftOberflaeche", w)} />

            <SchriftWahl beschriftung="Schrift auf Karten und Überschriften"
              wert={einstellungen.schriftKarten}
              setzen={(w) => setzen("schriftKarten", w)} />

            <Regler beschriftung="Schriftgröße" wert={einstellungen.schriftgroesse}
              min={12} max={22} einheit=" px" setzen={(w) => setzen("schriftgroesse", w)} />

            <Regler beschriftung="Zeilenabstand" wert={einstellungen.zeilenhoehe}
              min={1.3} max={1.9} schritt={0.05}
              setzen={(w) => setzen("zeilenhoehe", w)} />
          </Klappe>

          {/* ------------------------ Abstände und Form ----------------- */}
          <Klappe titel="Abstände und Form" symbol="raster" ton="gruen" {...klappe("abstaende")}
            stand={(DICHTEN[einstellungen.dichte] || DICHTEN.normal).name
              + " · " + (BREITEN[einstellungen.breite] || BREITEN.normal).name
              + " · " + einstellungen.rundung + " px"}>
            <Wahlreihe beschriftung="Abstände" wert={einstellungen.dichte}
              setzen={(w) => setzen("dichte", w)}
              moeglichkeiten={Object.entries(DICHTEN).map(([k, d]) => [k, d.name])} />

            <Wahlreihe beschriftung="Breite der Arbeitsfläche" wert={einstellungen.breite}
              setzen={(w) => setzen("breite", w)}
              moeglichkeiten={Object.entries(BREITEN).map(([k, b]) => [k, b.name])} />

            <Regler beschriftung="Eckenrundung" wert={einstellungen.rundung}
              min={0} max={24} einheit=" px" setzen={(w) => setzen("rundung", w)}
              hinweis="Null ergibt scharfe Ecken." />

            <Regler beschriftung="Höhe der Karteikarte" wert={einstellungen.kartenhoehe}
              min={240} max={520} schritt={10} einheit=" px"
              setzen={(w) => setzen("kartenhoehe", w)}
              hinweis="Gilt für den Karteikarten-Modus." />

            <label className="schalter">
              <input type="checkbox" checked={Boolean(einstellungen.ruhig)}
                onChange={(e) => setzen("ruhig", e.target.checked)} />
              <span>Ruhige Oberfläche
                <span className="klein blass">(ohne Übergänge und Bewegung)</span>
              </span>
            </label>
          </Klappe>

          <Knopf art="klein leer" symbol="zurueckSetzen" style={{ marginTop: "var(--a-4)" }}
            onClick={() => setZuruecksetzen(true)}>
            Auf die Vorgaben zurücksetzen
          </Knopf>

          <ZwischenGeraeten einstellungen={einstellungen} paletteAnlegen={paletteAnlegen} />
        </div>

        {/* ---------------------------- Vorschau ------------------------- */}
        <div style={{ position: "sticky", top: 20 }}>
          <label className="beschriftung">Vorschau</label>
          <Vorschau werte={einstellungen} />
        </div>
      </div>

      {loeschtBild && (
        <Rueckfrage titel={"„" + loeschtBild.name + "“ löschen?"} bestaetigung="Löschen"
          text={loeschtBild.eigenes
            ? "Das Erscheinungsbild verschwindet. Die Gestaltung, die gerade eingestellt ist, bleibt."
            : "Das vorgegebene Erscheinungsbild wird ausgeblendet. Unter „Vorgegebene wiederherstellen“ kommt es zurück."}
          aufNein={() => setLoeschtBild(null)} aufJa={() => bildLoeschen(loeschtBild)} />
      )}

      {zuruecksetzen && (
        <Rueckfrage titel="Gestaltung zurücksetzen?" bestaetigung="Zurücksetzen"
          text="Alle Einstellungen dieses Bereichs gehen auf die Vorgaben zurück. Deine Karten und der Lernstand bleiben unberührt."
          aufNein={() => setZuruecksetzen(false)} aufJa={alleZurueck} />
      )}
    </>
  );
}
