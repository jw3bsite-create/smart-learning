/*
 * Ziele: fürs Abi (0–900) und je Halbjahr (Schnitt 0–15), mit einem Balken,
 * der sich füllt, und dem, was ab jetzt nötig ist (core/noten.js, `abiStand`,
 * `halbjahrBedarf`). Vom Nutzer gewünscht am 25. November 2026 — zur
 * Motivation, ausdrücklich auch mit Vorhersage.
 *
 * Gespeichert in den Einstellungen (`ziele`: { abi, "12.1", … }), damit sie
 * mit abgeglichen und gesichert werden. Werte immer als Punkte; die Note
 * daneben ist umgerechnet.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import {
  ABI_MAX, PUNKTE_MAX, HALBJAHRE, abiStand, abiNote, abiPunkteFuer, punkteFuerNote, alsNote,
  noteKomma, punkteText, halbjahrBedarf, faecherIm, halbjahrSchnitt, halbjahrZiel, halbjahrVerschenkt,
} from "../core/noten.js";
import { Knopf, Dialog, HilfeLink, Symbol } from "./basis.jsx";
import ZahlFeld from "./ZahlFeld.jsx";
import { useNotenfaecher } from "./Probe.jsx";

/** Die Ziele aus den Einstellungen und ein Setzer dafür. */
export function useZiele() {
  const { einstellungen, setzeEinstellung } = useDaten();
  const ziele = einstellungen.ziele || {};
  const setzen = (schluessel, wert) => setzeEinstellung("ziele", { ...ziele, [schluessel]: wert });
  return [ziele, setzen];
}

const prozent = (wert, max) => Math.max(0, Math.min(100, (100 * (wert || 0)) / max)) + "%";

/**
 * Ein Balken mit bis zu drei Dingen: was erreicht ist (voll), was
 * hochgerechnet dazukäme (blass) und das Ziel (ein Strich).
 */
/*
 * Dazu rot am rechten Ende: was schon verschenkt ist — Punkte, die mit den
 * eingetragenen Noten nicht mehr zu holen sind (`halbjahrVerschenkt`,
 * Wunsch des Nutzers vom 25./26.11.2026).
 */
/** Muss zu --balken in stil.css passen. */
const BALKEN_PX = 6;

export function ZielBalken({ erreicht, hochgerechnet = null, ziel = null, verschenkt = 0, max, titel }) {
  /* Eine Höhe für alle Balken (--balken in stil.css, DESIGN.md Baustein 4). */
  const hoehe = BALKEN_PX;
  const ueber = ziel !== null && hochgerechnet !== null && hochgerechnet >= ziel;
  /* Jede Schicht ist für sich rund und beginnt links; sehr kleine Werte
     bleiben mindestens ein Punkt, so breit wie der Balken hoch ist. */
  const gruen = erreicht > 0 ? "max(" + prozent(erreicht, max) + ", " + hoehe + "px)" : null;
  /* Rot liegt unter dem Erreichten und beginnt an dessen Rundung — ohne
     Spalt, mit derselben Rundung am eigenen Ende (Nutzer, 28.11.2026). Es
     reicht mindestens ein Stück darüber hinaus, damit das Ende als Rundung
     zu sehen ist, und beginnt erst kurz vor dem Ende des Erreichten: Läge es
     auch unter dessen linker Rundung, schimmerte es dort am Rand durch. */
  const rest = "max(" + prozent(verschenkt, max) + ", " + Math.round(hoehe * 0.65) + "px)";
  const anfang = "max(1px, " + gruen + " - " + hoehe + "px)";
  const rot = gruen
    ? { left: "calc(" + anfang + ")", width: "calc(" + gruen + " + " + rest + " - " + anfang + ")" }
    : { width: "max(" + prozent(verschenkt, max) + ", " + hoehe + "px)" };
  return (
    <div className={"ziel-balken" + (ueber ? " auf-kurs" : "")} style={{ height: "var(--balken)" }}
      role="img" aria-label={titel + (verschenkt > 0 ? ", " + punkteText(verschenkt) + " Punkte verschenkt" : "")}>
      {/* Wunsch des Nutzers (27.11.2026, nach Bild): Der erreichte Balken ist
          ganz, mit beiden Rundungen; der rote liegt darunter und schaut
          rechts hervor. Zuunterst blass die Hochrechnung. */}
      {hochgerechnet !== null && hochgerechnet > erreicht && (
        <span className="ziel-hoch" style={{ width: prozent(hochgerechnet + verschenkt, max) }} />
      )}
      {verschenkt > 0 && <span className="ziel-verloren" style={rot} />}
      {gruen && <span className="ziel-voll" style={{ width: gruen }} />}
      {ziel !== null && <span className="ziel-strich" style={{ left: prozent(ziel, max) }} />}
    </div>
  );
}

/** Ein Ziel setzen: Punkte oder Note, das andere rechnet sich mit. */
export function ZielDialog({ titel, art, wert, automatisch = null, aufSpeichern, aufSchliessen }) {
  const abi = art === "abi";
  const [punkte, setPunkte] = useState(wert ?? (abi ? 700 : 12));
  const note = abi ? abiNote(punkte) : alsNote(punkte);
  return (
    <Dialog titel={titel} aufSchliessen={aufSchliessen}
      fuss={<>
        {wert !== null && wert !== undefined && (
          <Knopf onClick={() => { aufSpeichern(null); aufSchliessen(); }}>
            {automatisch !== null ? "Automatisch" : "Kein Ziel"}
          </Knopf>
        )}
        <span className="dehnen" />
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" onClick={() => { aufSpeichern(punkte); aufSchliessen(); }}>Speichern</Knopf>
      </>}>
      <div className="gitter" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <label className="beschriftung">{abi ? "Punkte (von 900)" : "Schnitt in Punkten"}
          <ZahlFeld wert={abi ? punkte : Math.round(punkte * 10) / 10} min={0} max={abi ? ABI_MAX : PUNKTE_MAX}
            autoFocus aufAendern={(p) => setPunkte(abi ? Math.round(p) : p)} />
        </label>
        <label className="beschriftung">Note
          <ZahlFeld wert={note === null ? null : Math.round(note * 10) / 10} min={1} max={6}
            aufAendern={(n) => setPunkte(abi ? abiPunkteFuer(n) : punkteFuerNote(n))} />
        </label>
      </div>
      <p className="klein blass oben-8 erklaerung">
        {abi ? "Umgerechnet mit Note = 17/3 − Punkte/180, ein Richtwert."
          : automatisch !== null
            ? "Gemeint ist der Schnitt aller Fächer. „Automatisch“ nimmt, was dein Abi-Ziel verlangt (jetzt " + punkteText(automatisch) + " P)."
            : "Gemeint ist der Schnitt aller Fächer dieses Halbjahres."}
      </p>
    </Dialog>
  );
}

/** Fürs ganze Abi: welcher Schnitt ab jetzt im Mittel nötig ist. */
function abiNoetigText(noetig) {
  if (noetig === null) return null;
  if (noetig <= 0) return "Abi-Ziel schon sicher";
  if (noetig > PUNKTE_MAX) return "Abi-Ziel mit dieser Rechnung nicht mehr erreichbar";
  return "Fürs Abi-Ziel ab jetzt im Schnitt " + punkteText(noetig) + " P (≈ " + noteKomma(alsNote(noetig)) + ")";
}

/**
 * Was die Fächer ohne Note fürs Halbjahresziel bringen müssen — ehrlich:
 * Liegt das über 15 P, steht da, was mit 15 P überall höchstens geht
 * (statt „mehr als 15 P“, Wunsch des Nutzers vom 25.11.2026).
 */
export function offeneText(bedarf) {
  if (!bedarf || !bedarf.offen) return null;
  const eins = bedarf.offen === 1;
  const wer = eins ? "Das Fach ohne Note" : "Die " + bedarf.offen + " Fächer ohne Note";
  if (bedarf.offeneBrauchen <= 0) return <>Ziel schon erreicht, egal was in {eins ? "dem Fach ohne Note" : "den Fächern ohne Note"} kommt.</>;
  if (bedarf.offeneBrauchen > PUNKTE_MAX) {
    return <>Auch mit 15 P in {eins ? "dem Fach ohne Note" : "allen " + bedarf.offen + " Fächern ohne Note"} kommst du
      höchstens auf <strong>{punkteText(bedarf.bestfall)} P</strong>.</>;
  }
  return <>{wer} {eins ? "braucht" : "brauchen im Schnitt"} <strong>{punkteText(bedarf.offeneBrauchen)} P</strong>.</>;
}

/** Das Halbjahr, das gerade läuft: das jüngste mit Fächern, sonst das erste. */
export function laufendesHalbjahr(alle, gewaehlt = null) {
  /* Selbst gewählt (Tipp auf das Halbjahr bei den Punkten, 25.11.2026) —
     sonst das jüngste mit eingetragenen Punkten, sonst das erste mit Fächern. */
  const selbst = HALBJAHRE.find((x) => x.id === gewaehlt);
  if (selbst) return selbst;
  return [...HALBJAHRE].reverse().find((x) => halbjahrSchnitt(faecherIm(alle, x.id)) !== null)
    || HALBJAHRE.find((x) => faecherIm(alle, x.id).length) || HALBJAHRE[0];
}

/**
 * Der Satz, auf den es ankommt (Wunsch des Nutzers, 25.11.2026): was im
 * laufenden Halbjahr als Schnitt nötig ist — nicht ein Schnitt „über alles
 * ab jetzt“, der sich mit den Halbjahreszielen ohnehin auflöst.
 */
function BrauchstDu({ alle, ziele, klasse = "klein oben-4" }) {
  const { einstellungen } = useDaten();
  const h = laufendesHalbjahr(alle, einstellungen.aktuellesHalbjahr);
  const ziel = halbjahrZiel(alle, h.id, ziele).wert;
  if (ziel === null) return null;
  const schnitt = halbjahrSchnitt(faecherIm(alle, h.id));
  if (ziel > PUNKTE_MAX) {
    return <div className={klasse} style={{ color: "var(--rot)" }}>
      Fürs Abi-Ziel bräuchtest du ab {h.name} im Schnitt mehr als 15 P, das geht nicht mehr. Ein
      niedrigeres Ziel passt besser.</div>;
  }
  return (
    <div className={klasse}>
      In {h.name} brauchst du einen Schnitt von <strong>{punkteText(ziel)} P</strong> (≈ {noteKomma(alsNote(ziel))})
      {schnitt !== null && (schnitt >= ziel ? <>, mit {punkteText(schnitt)} P liegst du darüber.</>
        : <>, gerade stehst du bei {punkteText(schnitt)} P.</>)}
      {schnitt === null && "."}
    </div>
  );
}

/** Alle vier Halbjahre auf einen Blick: Ziel und, wo es ihn gibt, der Schnitt. */
function HalbjahrReihe({ alle, ziele }) {
  const { einstellungen } = useDaten();
  const jetzt = laufendesHalbjahr(alle, einstellungen.aktuellesHalbjahr).id;
  return (
    <div className="halbjahr-reihe oben-12">
      {HALBJAHRE.map((h) => {
        const ziel = halbjahrZiel(alle, h.id, ziele).wert;
        const schnitt = halbjahrSchnitt(faecherIm(alle, h.id));
        const erreicht = ziel !== null && schnitt !== null && schnitt >= ziel;
        return (
          <div key={h.id} className={"halbjahr-zelle" + (h.id === jetzt ? " jetzt" : "")}>
            <div className="klein blass">{h.id}</div>
            <div className={"halbjahr-ziel" + (erreicht ? " gut" : "")}>
              {ziel === null ? "—" : ziel > PUNKTE_MAX ? "> 15" : punkteText(ziel)}
            </div>
            <div className="klein blass">{schnitt !== null ? "ist " + punkteText(schnitt) : "Ziel"}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------- Abitur -------------------------------- */

/** Die große Kachel auf der Punkte-Seite. */
export function AbiZiel() {
  const { einstellungen } = useDaten();
  const notenfaecher = useNotenfaecher();
  const [ziele, setzen] = useZiele();
  const [dialog, setDialog] = useState(false);
  const laufend = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id;
  const stand = useMemo(() => abiStand(notenfaecher, ziele.abi ?? null, laufend),
    [notenfaecher, ziele.abi, laufend]);
  /* Ist das Halbjahresziel aus dem Abi-Ziel gerechnet, sagen beide Sätze
     dasselbe — dann nur einer. */
  const halbjahrEigen = ziele[laufend] !== null && ziele[laufend] !== undefined;

  /* Eine große Zahl (17.12.2026, Auftrag „Tiefe“): hochgerechnet, sonst
     erreicht. Darunter der Balken mit Zielmarke und ein Satz, was nötig ist.
     Die vier Halbjahre stehen als eine Reihe auf der Seite darunter. */
  const haupt = stand.hochgerechnet !== null ? stand.hochgerechnet : stand.erreicht;
  return (
    <section className="punkte-kopf unten-24">
      <div className="reihe starr" style={{ alignItems: "flex-end" }}>
        <div className="dehnen">
          <div className="punkte-gross">
            {Math.round(haupt)}<span className="punkte-von"> von {ABI_MAX}</span>
          </div>
          <div className="klein matt">
            {stand.hochgerechnet !== null
              ? <>hochgerechnet, ≈ {noteKomma(stand.note)}, erreicht {Math.round(stand.erreicht)}</>
              : "Abiturpunkte"}
            <HilfeLink frage="ziele" titel="Wie wird das Abi-Ziel gerechnet?" />
          </div>
        </div>
        <button type="button" className="text-knopf ziel-knopf" onClick={() => setDialog(true)}>
          {stand.ziel === null ? "Ziel setzen" : <>Ziel <strong>{stand.ziel}</strong></>}
        </button>
      </div>
      <div className="oben-12">
        <ZielBalken erreicht={stand.erreicht} hochgerechnet={stand.hochgerechnet} ziel={stand.ziel}
          verschenkt={stand.verschenkt} max={ABI_MAX} titel="Abiturpunkte" />
      </div>
      {stand.hochgerechnet === null
        ? <p className="klein matt oben-8">Noch keine Punkte eingetragen.</p>
        : stand.ziel !== null || Object.keys(ziele).some((k) => k !== "abi" && ziele[k] !== null)
          ? <BrauchstDu alle={notenfaecher} ziele={ziele} klasse="oben-8" />
          : <p className="klein matt oben-8">Setz dir ein Ziel, dann steht hier, was du dafür brauchst.</p>}
      {stand.ziel !== null && halbjahrEigen && <div className="klein matt oben-4">{abiNoetigText(stand.noetig)}</div>}
      {stand.verschenkt > 0 && (
        <div className="klein oben-4"><span className="verloren-text">{Math.round(stand.verschenkt)} Punkte verschenkt</span></div>
      )}
      <p className="klein blass oben-4 erklaerung">Grob: jedes Halbjahr gleich, Prüfungen mit deinem Schnitt geschätzt.</p>
      {dialog && (
        <ZielDialog titel="Ziel fürs Abitur" art="abi" wert={stand.ziel}
          aufSpeichern={(p) => setzen("abi", p)} aufSchliessen={() => setDialog(false)} />
      )}
    </section>
  );
}

/* ------------------------------ Halbjahr ------------------------------- */

/** Ziel und Bedarf eines Halbjahres — in der Schnitt-Kachel des Halbjahres. */
export function HalbjahrZiel({ halbjahr, schnitt }) {
  const notenfaecher = useNotenfaecher();
  const [ziele, setzen] = useZiele();
  const [dialog, setDialog] = useState(false);
  const gilt = halbjahrZiel(notenfaecher, halbjahr, ziele);
  const ziel = gilt.wert;
  const eigenes = ziele[halbjahr] ?? null;
  const ausAbi = halbjahrZiel(notenfaecher, halbjahr, { abi: ziele.abi }).wert;
  const bedarf = halbjahrBedarf(faecherIm(notenfaecher, halbjahr), ziel);
  const name = HALBJAHRE.find((h) => h.id === halbjahr)?.name || halbjahr;

  return (
    <div className="oben-12">
      {/* Ohne Ziel-Strich (Wunsch des Nutzers, 26.11.): das Ziel steht darunter in Worten. */}
      <ZielBalken erreicht={schnitt ?? 0} verschenkt={halbjahrVerschenkt(faecherIm(notenfaecher, halbjahr))}
        max={PUNKTE_MAX} titel={"Schnitt " + name} />
      <div className="reihe klein oben-8" style={{ gap: "var(--a-2)", flexWrap: "wrap" }}>
        <span className="dehnen matt">
          {ziel === null ? "Kein Ziel für dieses Halbjahr"
            : ziel > PUNKTE_MAX ? <>Fürs Abi-Ziel wären hier über 15 P nötig</>
              : <>Ziel <strong>{punkteText(ziel)} P</strong> (≈ {noteKomma(alsNote(ziel))})
                {gilt.automatisch && <span className="blass"> aus dem Abi-Ziel</span>}
                {schnitt !== null && (schnitt >= ziel ? " · erreicht" : " · noch " + punkteText(ziel - schnitt) + " P")}</>}
        </span>
        <Knopf art="klein leer" onClick={() => setDialog(true)}>{ziel === null ? "Ziel setzen" : "Ändern"}</Knopf>
      </div>
      {bedarf?.offen > 0 && <div className="klein oben-4">{offeneText(bedarf)}</div>}
      {dialog && (
        <ZielDialog titel={"Ziel für " + name} art="halbjahr" wert={eigenes ?? ziel} automatisch={ausAbi}
          aufSpeichern={(p) => setzen(halbjahr, p)} aufSchliessen={() => setDialog(false)} />
      )}
    </div>
  );
}

/* ----------------------------- Startseite ------------------------------ */

/**
 * Ganz oben auf der Startseite: der Abi-Balken, der Schnitt in Punkten und
 * Note, das Ziel. Ein Tipp führt zu den Punkten. Ohne Punkte und ohne Ziel
 * steht hier nichts.
 */
export function ZielStreifen({ aufOeffnen }) {
  const { einstellungen } = useDaten();
  const notenfaecher = useNotenfaecher();
  const [ziele] = useZiele();
  /* Auf der Startseite nur Zahlen und Balken; die Sätze dazu erst nach einem
     Tipp (Wunsch des Nutzers, 26.11.2026: sonst wirkt es überladen). */
  const [auf, setAuf] = useState(false);
  const laufend = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id;
  const stand = useMemo(() => abiStand(notenfaecher, ziele.abi ?? null, laufend),
    [notenfaecher, ziele.abi, laufend]);
  if (stand.schnitt === null && stand.ziel === null) return null;
  return (
    <div className={"ziel-streifen unten-16" + (auf ? " offen" : "")}>
      <button type="button" className="ziel-streifen-kopf" aria-expanded={auf} onClick={() => setAuf((x) => !x)}>
        <div className="reihe" style={{ gap: "var(--a-3)", marginBottom: "var(--a-2)" }}>
          <span className="klein dehnen" style={{ textAlign: "left" }}>
            <span className="matt">Abi {Math.round(stand.erreicht)} / {ABI_MAX}</span>
            {stand.ziel !== null && <> · Ziel <strong>{stand.ziel}</strong>
              <span className="matt"> (≈ {noteKomma(stand.zielNote)})</span></>}
          </span>
          {stand.schnitt !== null && (
            <span className="klein">
              <strong>{punkteText(stand.schnitt)} P</strong>
              <span className="matt"> · {noteKomma(alsNote(stand.schnitt))}</span>
            </span>
          )}
        </div>
        {/* Ohne Ziel-Strich: Er stand unter dem Schnitt und sah aus, als gehöre er dazu. */}
        <ZielBalken erreicht={stand.erreicht} hochgerechnet={stand.hochgerechnet} verschenkt={stand.verschenkt}
          max={ABI_MAX} titel="Abiturpunkte" />
        <LaufendesHalbjahr ziele={ziele} kopf />
      </button>
      {auf && (
        <div className="ziel-streifen-mehr klein">
          <div className="matt">
            {stand.hochgerechnet !== null && <>Hochgerechnet <strong>{Math.round(stand.hochgerechnet)}</strong> (≈ {noteKomma(stand.note)})</>}
            {stand.verschenkt > 0 && <> · <span className="verloren-text">{Math.round(stand.verschenkt)} verschenkt</span></>}
          </div>
          {stand.ziel !== null && <div className="matt oben-4">{abiNoetigText(stand.noetig)}</div>}
          <LaufendesHalbjahr ziele={ziele} />
          {Object.values(ziele).some((z) => z !== null && z !== undefined) && (
            <HalbjahrReihe alle={notenfaecher} ziele={ziele} />
          )}
          <div className="reihe oben-12" style={{ justifyContent: "flex-end" }}>
            <Knopf art="klein" onClick={aufOeffnen}>Zu den Punkten</Knopf>
          </div>
        </div>
      )}
    </div>
  );
}

/*
 * Das Abi-Ziel als eine Zeile (17.12.2026, „Tiefe“): Ziel, Hochrechnung,
 * ein feiner Balken. Ein Tipp öffnet die Punkte, dort steht alles Weitere.
 * Der Streifen darüber bleibt für andere Stellen erhalten.
 */
export function ZielZeile({ aufOeffnen }) {
  const { einstellungen } = useDaten();
  const notenfaecher = useNotenfaecher();
  const [ziele] = useZiele();
  const laufend = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id;
  const stand = useMemo(() => abiStand(notenfaecher, ziele.abi ?? null, laufend),
    [notenfaecher, ziele.abi, laufend]);
  if (stand.schnitt === null && stand.ziel === null) return null;
  return (
    <button type="button" className="ziel-zeile" onClick={aufOeffnen}>
      <span className="reihe ziel-zeile-text">
        {stand.ziel !== null
          ? <span>Abi-Ziel <strong className="zahlen">{stand.ziel}</strong></span>
          : <span>Abi <strong className="zahlen">{Math.round(stand.erreicht)}</strong> von {ABI_MAX}</span>}
        {stand.hochgerechnet !== null && (
          <span className="matt">hochgerechnet <strong className="zahlen">{Math.round(stand.hochgerechnet)}</strong></span>)}
        <span className="dehnen" />
        <Symbol name="weiter" groesse={16} />
      </span>
      <ZielBalken erreicht={stand.erreicht} hochgerechnet={stand.hochgerechnet} verschenkt={stand.verschenkt}
        max={ABI_MAX} titel="Abiturpunkte" />
    </button>
  );
}

/*
 * Zwei Zielbalken für die Startseite (17.12.2026, Auftrag des Nutzers): Abi
 * und laufendes Halbjahr, je mit Stand und Hochrechnung, auf einer Fläche.
 * Ohne Rot und ohne „verschenkt“ — das steht nur unter „Punkte“. Fürs
 * Halbjahr ist der Schnitt der bisherigen Punkte zugleich die Hochrechnung
 * (bleibt es so, steht er am Ende im Zeugnis).
 */
export function ZielFlaeche({ aufOeffnen }) {
  const { einstellungen } = useDaten();
  const notenfaecher = useNotenfaecher();
  const [ziele] = useZiele();
  const h = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr);
  const stand = useMemo(() => abiStand(notenfaecher, ziele.abi ?? null, h.id),
    [notenfaecher, ziele.abi, h.id]);
  const faecher = faecherIm(notenfaecher, h.id);
  const schnitt = halbjahrSchnitt(faecher);
  const hjZiel = halbjahrZiel(notenfaecher, h.id, ziele).wert;
  if (stand.schnitt === null && stand.ziel === null && schnitt === null && hjZiel === null) return null;
  return (
    <button type="button" className="flaeche ziel-flaeche" onClick={aufOeffnen}>
      <span className="ziel-flaeche-zeile">
        <span className="dehnen">Abi{stand.ziel !== null && <span className="matt"> · Ziel {stand.ziel}</span>}</span>
        <span className="matt">Stand <strong className="zahlen">{Math.round(stand.erreicht)}</strong></span>
        {stand.hochgerechnet !== null && (
          <span className="matt">hochgerechnet <strong className="zahlen">{Math.round(stand.hochgerechnet)}</strong></span>)}
      </span>
      <ZielBalken erreicht={stand.erreicht} hochgerechnet={stand.hochgerechnet} ziel={stand.ziel}
        max={ABI_MAX} titel="Abiturpunkte" />
      <span className="ziel-flaeche-zeile oben-12">
        <span className="dehnen">{h.name}{hjZiel !== null && <span className="matt"> · Ziel {punkteText(hjZiel)}</span>}</span>
        <span className="matt">Stand <strong className="zahlen">{schnitt === null ? "–" : punkteText(schnitt)}</strong></span>
        {schnitt !== null && <span className="matt">hochgerechnet <strong className="zahlen">{punkteText(schnitt)}</strong></span>}
      </span>
      <ZielBalken erreicht={schnitt ?? 0} hochgerechnet={schnitt} ziel={hjZiel}
        max={PUNKTE_MAX} titel={"Schnitt " + h.name} />
    </button>
  );
}

/* Das jüngste Halbjahr mit Fächern — das, das gerade läuft — mit seinem Ziel. */
function LaufendesHalbjahr({ ziele, kopf = false }) {
  const { einstellungen } = useDaten();
  const notenfaecher = useNotenfaecher();
  const h = laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr);
  const faecher = faecherIm(notenfaecher, h.id);
  const schnitt = halbjahrSchnitt(faecher);
  const ziel = halbjahrZiel(notenfaecher, h.id, ziele).wert;
  if (schnitt === null && ziel === null) return null;
  if (kopf) {
    return (
      <div className="oben-12">
        <div className="reihe klein" style={{ gap: "var(--a-3)", marginBottom: "var(--a-2)" }}>
          <span className="matt dehnen" style={{ textAlign: "left" }}>
            {h.name}{ziel !== null && <> · Ziel {punkteText(ziel)} P</>}
          </span>
          {schnitt !== null && <strong>{punkteText(schnitt)} P</strong>}
        </div>
        <ZielBalken erreicht={schnitt ?? 0} verschenkt={halbjahrVerschenkt(faecher)}
          max={PUNKTE_MAX} titel={"Schnitt " + h.name} />
      </div>
    );
  }
  const bedarf = halbjahrBedarf(faecher, ziel);
  const verloren = halbjahrVerschenkt(faecher);
  return (
    <div className="oben-8">
      <BrauchstDu alle={notenfaecher} ziele={ziele} klasse="matt" />
      {bedarf?.offen > 0 && <div className="blass oben-4">{offeneText(bedarf)}</div>}
      {verloren > 0 && (
        <div className="blass oben-4">
          In {h.name} <span className="verloren-text">{punkteText(verloren)} P verschenkt</span>
          {" "}(was die Noten unter 15 liegen, aufs Halbjahr umgelegt).
        </div>
      )}
    </div>
  );
}
