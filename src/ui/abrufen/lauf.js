/*
 * Verbindet den Ablauf des Abrufens (core/abruflauf.js) mit dem Bestand:
 * beginnen oder fortsetzen, Uhren, verbuchen, merken, rückgängig. Gezeichnet
 * wird hier nichts (modes/Abrufen.jsx).
 *
 * Nach dem Bewerten steht die nächste Frage sofort da; gespeichert wird im
 * Hintergrund. Rückgängig wartet, bis das Speichern durch ist.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useDaten, useMaskenVerzeichnis } from "../../core/store.jsx";
import * as ablauf from "../../core/abruflauf.js";
import { rundeBauen, rundeBeginnen, rundeNachziehen, mitAugenblick, endspurtStapel } from "../../core/rundenbau.js";
import { rundeSchnappschuss, rundenOrt, anderswoBeantwortet } from "../../core/runde.js";
import { erinnerungVorbei, hinweisFrei, HINWEIS_NACH_MS } from "../../core/ablauf.js";
import { aufgabeTeile, frageText } from "../../core/aufgabenteile.js";
import { baueWeitere, weitereZaehlung, heuteAnstehend, morgenAnstehend, tageBisPruefung, CRAM_AB_TAGEN } from "../../core/warteschlange.js";
import { zeitenAusVerlauf, stapelMedian, referenz, kappen, ersterVersuch, werteFuer, istProblemkarte } from "../../core/wiedervorlage.js";
import { NOTEN, KONFIDENZ, neuerZustand } from "../../core/fsrs.js";
import { vorschau, standNachAenderung } from "../../core/lernstand.js";
import { id as neueId, neuesReview } from "../../core/model.js";
import { kernpunkte, ohneLeicht, kernpunktDaten } from "../../core/kernpunkte.js";
import { ausMehreren } from "../../core/ueberfrage.js";
import { istPlausibel } from "../../core/kalibrierung.js";
import { maskenAntwort } from "../../core/masken.js";
import { wannUnterNote } from "../../core/rundenende.js";
import { endeDerKarte, gewichtNachKlausur, klausurHoechst } from "../../core/klausuren.js";
import { abrufStapel } from "../../core/fachordner.js";
import { aktiv } from "../../core/massnahmen.js";
import { VORGABE_MENGE, umfangVon } from "../../core/rundenwahl.js";
import { gewuenschteGroesse, groesseVergessen } from "../rundenwahl.js";
import { rundeLaden, rundeSpeichern, rundeLoeschen } from "../runde.js";
import { STELLEN_EREIGNIS } from "../stellen.js";
import { bereitlegen, bereitNehmen, zurueckgeben } from "./bereit.js";
import { stapelGeoeffnet, stapelStelle } from "../zuletzt.js";
import { erstesMal } from "../bedienung.js";
import { tagesSchluessel } from "../../core/util.js";
import { useStoppuhr } from "../stoppuhr.js";
import { useMerker } from "../basis.jsx";
import { bestaetigen } from "../Rueckfragen.jsx";
import { gehe, ersetze } from "../wege.js";

/** So lange steht die Meldung nach einer Bewertung; mit einem Hinweis länger. */
const MELDUNG_MS = 5000;
const MELDUNG_LANG_MS = 14000;
const GRUND_MS = 2600;
/** Nach einem Abgleich kommen erst die Lernstände, gleich darauf die Runde: So lange wartet das Nachziehen auf sie. */
const NACHZIEHEN_MS = 300;

/* Was noch gespeichert wird, je Antwort (`zeit`), und was sich daraus am Ergebnis ändert. Schließt das große
   Abrufen vorher, trägt es die Startseite nach. */
const unterwegs = new Map();
function speichert(zeit, was) {
  unterwegs.set(zeit, was);
  const weg = () => { if (unterwegs.get(zeit) === was) unterwegs.delete(zeit); };
  was.then(weg, weg);
}
/** Getipptes wird erst nach dieser Pause gemerkt, nicht bei jedem Zeichen. */
const TIPPEN_MERKEN_MS = 400;

const neueKennung = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function useAbruflauf(orte) {
  const { fachId = null, faecherIds = null, ordnerAuswahl = null, stapelAuswahl = null, startSchluessel = null,
    brueckeSchluessel = null, ganzerStapel = false, endspurt: alsEndspurt = false, aufStart = false } = orte;
  const daten = useDaten();
  const { karten, zustaende, stapelVon: alleStapelVon, faecher, fachVon, einstellungen, stapel, ordner, reviews, verlaufDa, probe, offen,
    abrufVerbuchen, abrufZuruecknehmen, karteAendern, sitzungMerken, erklaerungAnlegen } = daten;
  const fach = fachId ? fachVon(fachId) : null;
  const danach = aktiv(einstellungen, "m2");
  const einTipp = aktiv(einstellungen, "f1");
  const [vorgabe] = useMerker("abrufGroesse", VORGABE_MENGE);
  const ort = useMemo(() => rundenOrt({ fachId, faecherIds, ordnerAuswahl, stapelAuswahl, bruecke: brueckeSchluessel, ganz: ganzerStapel, endspurt: alsEndspurt }), []);

  /* ------------------------------- Der Plan ------------------------------ */
  const erlaubt = useMemo(() => (stapelAuswahl && fachId ? new Set(stapelAuswahl)
    : ordnerAuswahl && fachId ? abrufStapel(stapel, ordner, fachId, ordnerAuswahl) : null), [stapel, ordner]);
  const stapelVon = useCallback((id) => (!erlaubt || erlaubt.has(id) ? alleStapelVon(id) : null), [erlaubt, alleStapelVon]);
  const plan = (mehr = {}) => ({
    karten, zustaende, stapelVon, faecher, fach, faecherIds, stapel, ordner, reviews, groesse: vorgabe,
    gewicht: gewichtNachKlausur(faecher, stapel, ordner, Date.now(), klausurHoechst(einstellungen)),
    sanft: aktiv(einstellungen, "f5"),
    /* Die Tagesportion gilt nur über alle Fächer. Ist sie geschafft, bekommt,
       wer trotzdem weitermacht, eine gewöhnliche Runde. */
    portion: !fachId && !faecherIds && offen?.portion && offen.heute > 0 ? offen.heute : null, ...mehr,
  });

  const imEndspurt = { endspurt: true, stapelVon: endspurtStapel(stapelVon, fach, stapel, ordner) };

  const [anfang] = useState(() => {
    const gewuenscht = aufStart ? null : gewuenschteGroesse();
    /* Eine mitgegebene Startkarte oder eine gewählte Menge beginnt neu. */
    const neu = probe || (startSchluessel && !aufStart) || gewuenscht;
    const mit = aufStart ? orte.stand : neu ? null : bereitNehmen(ort.basis, { ...daten, menge: vorgabe });
    /* Nur angesehen, nichts getan: Dann liegt die Runde nirgends, und das Mitgegebene ist ihr Schnappschuss. */
    const gespeichert = neu ? null : rundeLaden(ort.basis) || (mit && !mit.id && mit.lauf.aufgaben.length
      ? rundeSchnappschuss({ id: null, ...ort, titel: mit.titel, sitzung: mit.lauf, ...mit.lauf, zeit: mit.uhren.beginn }) : null);
    const beginn = rundeBeginnen(plan({ groesse: gewuenscht || vorgabe, bruecke: brueckeSchluessel, ...(gewuenscht ? { portion: null } : {}),
      ganzerStapel: ganzerStapel && stapelAuswahl?.length === 1 ? alleStapelVon(stapelAuswahl[0]) : null, ...(alsEndspurt && fach ? imEndspurt : {}) }), {
      gespeichert, start: startSchluessel, danach });
    return { titel: gespeichert?.titel || orte.titel, gesichert: gespeichert?.zeit || 0, ...mitAugenblick(beginn, mit, { gespeichert }) };
  });
  useEffect(() => {
    if (aufStart) return;
    groesseVergessen();
    bereitlegen(null);              // ab jetzt führt diese Seite die Runde
    /* Neuladen soll diese Runde fortsetzen, nicht die Startkarte neu fragen. */
    if (startSchluessel && !probe) ersetze(ort.weg);
  }, []);
  const [name, setName] = useState(anfang.titel || fach?.name || "Abrufen");
  const [lauf, setLauf] = useState(anfang.lauf);
  const rundenId = useRef(anfang.id);
  const rundeSeit = useRef(Date.now());

  const aufgabe = lauf.fertig ? null : ablauf.aktuelle(lauf);
  const anderswo = anderswoBeantwortet(lauf, zustaende);
  const teile = useMemo(() => (aufgabe ? aufgabeTeile(aufgabe.karte, aufgabe.richtung) : null), [aufgabe?.schluessel, aufgabe?.karte]);
  const rechenweg = teile?.art === "mehrschritt";
  /* Eindeutig je Erscheinen, auch wenn dieselbe Karte wiederkommt. */
  const wo = aufgabe ? aufgabe.schluessel + "@" + lauf.stelle : null;

  /* ------------------------------- Die Uhren ----------------------------- */
  /* Erinnerungszeit: bis zum Aufdecken, ohne Zeit im Hintergrund. Antwortzeit:
     bis zur Bewertung, sie sagt, ob jemand nur durchklickt. */
  const stoppuhr = useStoppuhr();
  const uhr = useRef({ wo: null, beginn: anfang.uhren?.beginn || 0, erinnert: null, antwort: null });
  const uhrVorgabe = useRef(anfang.uhren);
  useEffect(() => {
    if (!wo || uhr.current.wo === wo) return;
    const v = uhrVorgabe.current;
    uhrVorgabe.current = null;
    uhr.current = { wo, beginn: v?.beginn || Date.now(), erinnert: v?.erinnert ?? null, antwort: v?.antwort ?? null };
    /* Auch die angehaltene Uhr kennt, was gemessen ist: „Weiterschreiben“ setzt sie fort. */
    stoppuhr.starten(uhr.current.erinnert ?? v?.gelaufen);
    if (uhr.current.erinnert !== null) stoppuhr.anhalten();
  }, [wo]);
  useEffect(() => {
    if (wo && erinnerungVorbei(lauf.phase, { danach }) && uhr.current.erinnert === null) uhr.current.erinnert = stoppuhr.anhalten();
  }, [wo, lauf.phase]);

  /* Der Hinweis der Karte: erst nach zehn Sekunden, die man sie sieht. */
  const [hinweisUhr, setHinweisUhr] = useState({ wo: null, ms: 0 });
  const hinweisMs = hinweisUhr.wo === wo ? hinweisUhr.ms : 0;
  const hinweisText = aufgabe?.karte.hint || "";
  const wartetAufHinweis = Boolean(hinweisText) && lauf.phase !== "aufgedeckt" && hinweisMs < HINWEIS_NACH_MS;
  useEffect(() => {
    if (!wartetAufHinweis) return undefined;
    let zuletzt = Date.now();
    const takt = setInterval(() => {
      const plus = document.visibilityState === "visible" ? Date.now() - zuletzt : 0;
      zuletzt = Date.now();
      if (plus) setHinweisUhr((h) => ({ wo, ms: (h.wo === wo ? h.ms : 0) + plus }));
    }, 500);
    return () => clearInterval(takt);
  }, [wo, wartetAufHinweis]);

  /* ----------------------------- Was gewusst war -------------------------- */
  const masken = useMaskenVerzeichnis();
  const getippt = lauf.eingabe.trim() || maskenAntwort(teile?.frageBild ? masken.get(teile.frageBild) ?? [] : [], lauf.masken);
  const punkte = useMemo(() => (teile && !rechenweg && aktiv(einstellungen, "m1") ? kernpunkte(teile.loesung, teile.art, teile.frage) : []), [teile, einstellungen]);
  /* In einer Runde aus nur einem Stapel weiß man, worum es geht; die Startseite sagt es immer. */
  const mehrere = useMemo(() => aufStart || ausMehreren(lauf.aufgaben.map((a) => a.karte)), [lauf.aufgaben]);
  const herkunft = aufgabe && mehrere && lauf.phase !== "aufgedeckt" ? { fach: fachVon(aufgabe.fachId), stapel: aufgabe.stapel,
    loesung: [teile.loesung, teile.zusatz].filter(Boolean).join("\n") } : null;
  const genau = lauf.phase === "aufgedeckt" && ablauf.stimmtGenau(lauf, teile);
  const keinLeicht = ohneLeicht(punkte.length, lauf.haken.length, lauf.mitHinweis);
  /* Wer trotzdem darauf tippt, liest kurz den Grund. */
  const [gefragt, setGefragt] = useState(null);
  useEffect(() => {
    if (!gefragt) return undefined;
    const t = setTimeout(() => setGefragt(null), GRUND_MS);
    return () => clearTimeout(t);
  }, [gefragt]);
  /** Womit die Runde eine Antwort einordnet (wiedervorlage.js); `erinnert` ist die Zeit bis zum Aufdecken. */
  const einordnung = (erinnert, jetzt) => {
    const zeiten = zeitenAusVerlauf(reviews, aufgabe.karte.setId);
    const stapelMs = stapelMedian(zeiten.stapel);
    return { zeitMs: Math.round(kappen(erinnert, stapelMs)), stapelMs, jetzt, danach, werte: werteFuer(aktiv(einstellungen, "m5")),
      referenzMs: referenz(zeiten.jeKarte.get(aufgabe.karte.id) || [], stapelMs) };
  };
  /* Wann die Karte nach jeder Note wiederkommt. Erst nach dem Aufdecken: Vorher
     steht die Einschätzung nicht fest, und an ihr hängt der Aufschlag. */
  const wann = useMemo(() => {
    if (!aufgabe || lauf.phase !== "aufgedeckt") return null;
    const { karte, richtung, fachId: subjectId, schluessel } = aufgabe, jetzt = Date.now();
    const stand = zustaende[schluessel] || neuerZustand(karte.id, richtung, karte.setId, subjectId);
    const termine = vorschau({
      basis: stand, review: neuesReview({ cardId: karte.id, richtung, konfidenz: lauf.konfidenz, zeit: jetzt }),
      historie: reviews.filter((x) => x.cardId === karte.id && x.richtung === richtung),
      fach: fachVon(subjectId), einstellungen,
    });
    const opt = einordnung(uhr.current.erinnert ?? uhrVorgabe.current?.erinnert ?? stoppuhr.gelaufen(), jetzt);
    return Object.fromEntries(Object.values(NOTEN).map((note) => [note, wannUnterNote(lauf, note, { termin: termine[note], stand, opt, ende: endeDerKarte(karte, fachVon(subjectId)) })]));
  }, [wo, lauf.phase, lauf.aufgaben, zustaende[aufgabe?.schluessel], faecher, einstellungen, verlaufDa, tagesSchluessel()]);

  /* ------------------------------- Schritte ------------------------------ */
  const opt = { danach, einTipp, rechenweg };
  const schreiben = (eingabe) => setLauf((l) => ({ ...l, eingabe }));
  const maskeSchreiben = (id, text) => setLauf((l) => ({ ...l, masken: { ...l.masken, [id]: text } }));
  const einschaetzen = (wert) => setLauf((l) => ablauf.einschaetzen(l, wert, opt));
  const antwortFertig = () => setLauf((l) => ablauf.antwortFertig(l, opt));
  const schrittPruefen = () => setLauf((l) => ablauf.schrittPruefen(l, teile.schritte, opt));
  const hakenUm = (i) => setLauf((l) => ablauf.hakenUm(l, i));
  const hinweisZeigen = () => setLauf((l) => ({ ...l, mitHinweis: true }));
  const weiterschreiben = () => {
    if (lauf.phase !== "konfidenz" || !danach || rechenweg) return;
    stoppuhr.fortsetzen();
    uhr.current.erinnert = null;
    setLauf((l) => ablauf.weiterschreiben(l, opt));
  };

  /* Von der Runde davor: Ging die letzte Karte zu schnell, steht es auf der Startseite noch über der nächsten Runde. */
  const [meldung, setMeldung] = useState(orte.meldung || null);
  useEffect(() => {
    if (!meldung) return undefined;
    const t = setTimeout(() => setMeldung(null), meldung.davor && (meldung.text || meldung.umbau || meldung.zuSchnell) ? MELDUNG_LANG_MS : MELDUNG_MS);
    return () => clearTimeout(t);
  }, [meldung]);

  const nachtragen = (zeit, was) => was.then((x) => setLauf((l) => ablauf.ergebnisNachtragen(l, zeit, x)));
  useEffect(() => { for (const e of anfang.lauf.ergebnisse) if (unterwegs.has(e.zeit)) nachtragen(e.zeit, unterwegs.get(e.zeit)); }, []);
  /* Solange eine Antwort neu verbucht wird, wartet die nächste: Es kann dieselbe Karte sein. */
  const neu = useRef(null);

  /* Eine Bewertung je Erscheinen: Ein Doppeltipp verbuchte sonst zweimal. */
  const bewertet = useRef(null);
  const verbuchen = (note) => {
    if (lauf.phase !== "aufgedeckt" || !aufgabe || bewertet.current === wo) return;
    if (anderswo.has(aufgabe.schluessel)) { nachziehen.current(); return; }
    bewertet.current = wo;
    const zeit = Date.now();
    const umbau = note === NOTEN.NOCHMAL && aktiv(einstellungen, "m5b") && istProblemkarte(reviews, aufgabe.schluessel);
    const ordnung = einordnung(uhr.current.erinnert ?? stoppuhr.anhalten(), zeit);
    const angaben = {
      antwortzeit: uhr.current.antwort ?? zeit - uhr.current.beginn, erinnerungszeit: ordnung.zeitMs, eingabeLeer: !getippt,
      mitHinweis: lauf.mitHinweis, flag: ablauf.flagFuer(lauf, note), modus: lauf.cram ? "endspurt" : "abrufen",
      kernpunkte: kernpunktDaten(punkte.length, lauf.haken.length, note),
    };
    const zuSchnell = angaben.flag === "normal" && !istPlausibel(angaben);
    const los = () => abrufVerbuchen({ karte: aufgabe.karte, stapel: aufgabe.stapel, richtung: aufgabe.richtung, bewertung: note,
      konfidenz: lauf.konfidenz, fach: fachVon(aufgabe.fachId), zeit, ...angaben });
    const speichern = neu.current ? neu.current.then(los) : los();
    speichert(zeit, speichern.then((verbucht) => ({ verbucht })));
    const nachher = ablauf.nachBewertung(lauf, note, {
      ...ordnung, angaben: { ...angaben, zuSchnell, stimmtGenau: genau, frage: frageText(teile), loesung: teile.loesung },
    });
    setLauf(nachher);
    const sicherFalsch = note === NOTEN.NOCHMAL && lauf.konfidenz === KONFIDENZ.SICHER;
    const davor = { lauf: { ...lauf, innehalten: null }, wo, uhren: { ...uhr.current, antwort: zuSchnell ? null : angaben.antwortzeit },
      id: rundenId.current, seit: rundeSeit.current };
    setMeldung({ note, zeit, aufgabe, ergebnis: nachher.ergebnisse.at(-1), speichern, davor, sicherFalsch, zuSchnell, umbau: umbau && !zuSchnell ? aufgabe.karte : null,
      text: umbau || zuSchnell ? null : sicherFalsch && erstesMal("sicher-falsch") ? "Morgen steht sie bei den Fehlern von gestern."
        : note === NOTEN.NOCHMAL && erstesMal("nochmal") ? "Die Karte kommt in dieser Runde noch einmal." : null });
    nachtragen(zeit, unterwegs.get(zeit));
    speichern.then((verbucht) => {
      if (verbucht?.zustand?.gesperrt && !verbucht?.vorher?.gesperrt && erstesMal("stillgelegt"))
        setMeldung((m) => (m?.speichern === speichern ? { ...m, text: "Diese Karte ging immer wieder daneben. Sie wartet jetzt im Fehlerheft, bis du sie änderst." } : m));
    });
  };

  const bewerten = async (note) => {
    if (lauf.phase !== "aufgedeckt" || lauf.innehalten) return;
    if (note === NOTEN.LEICHT && keinLeicht) { setGefragt({ wo }); return; }
    /* Sicher, aber falsch: erst lesen, dann verbuchen. Die Antwortzeit gilt
       bis hierher, nicht bis „Weiter“. */
    if (ablauf.haeltInne(lauf, note, aktiv(einstellungen, "f8"))) {
      uhr.current.antwort ??= Date.now() - uhr.current.beginn;
      setLauf((l) => ({ ...l, innehalten: { note, ab: Date.now() + ablauf.INNEHALTEN_MS } }));
      return;
    }
    if (note === NOTEN.SCHWER && lauf.konfidenz === KONFIDENZ.KEINE_AHNUNG && !getippt && erstesMal("schwer-ohne-ahnung")
      && await bestaetigen({ titel: "„Schwer“ heißt: gewusst, mit Mühe", ja: "Nochmal nehmen", nein: "Doch „Schwer“",
        text: "Du hattest keine Ahnung. Wusstest du es nicht, ist „Nochmal“ richtig. „Schwer“ zählt als Erfolg, und die Karte käme erst viel später wieder." }))
      return verbuchen(NOTEN.NOCHMAL);
    return verbuchen(note);
  };
  const nachInnehalten = () => { if (lauf.innehalten && Date.now() >= lauf.innehalten.ab) verbuchen(lauf.innehalten.note); };

  const rueckgaengig = async () => {
    if (!meldung?.davor) return;
    const { speichern, davor, sitzung } = meldung;
    setMeldung(null);
    await abrufZuruecknehmen(await speichern);
    bewertet.current = null;
    /* Sie stammt aus der Runde davor: Die geht weiter, die neue war noch unberührt. */
    if (sitzung !== undefined) {
      if (rundenId.current && rundenId.current !== davor.id) rundeLoeschen(rundenId.current);
      rundenId.current = davor.id;
      rundeSeit.current = davor.seit;
      sitzungsId.current = sitzung;
    }
    uhr.current = { ...davor.uhren, wo: davor.wo };
    setLauf(davor.lauf);
  };

  /**
   * Eine Antwort dieser Runde ersetzen, zur selben Zeit: mit anderer Note, oder
   * damit sie zählt, obwohl sie schnell war. `speichern` ist das erste
   * Verbuchen, falls es noch läuft.
   */
  const [aendert, setAendert] = useState(false);
  const neuVerbuchen = (e, mehr, speichern = null) => {
    const a = [...lauf.aufgaben, meldung?.aufgabe].find((x) => x && x.schluessel === e?.schluessel);
    if (neu.current || !a || !(e.verbucht || speichern) || festWeil(e)) return null;
    const { note, zuSchnell } = { ...e, ...mehr };
    setAendert(true);
    const verbuchen = async () => {
      try {
        const statt = e.verbucht || await speichern;
        const verbucht = await abrufVerbuchen({ karte: a.karte, stapel: a.stapel, richtung: a.richtung, bewertung: note, konfidenz: e.konfidenz,
          fach: fachVon(a.fachId), zeit: e.zeit, antwortzeit: e.antwortzeit, erinnerungszeit: e.erinnerungszeit, zaehlt: !zuSchnell,
          eingabeLeer: e.eingabeLeer, mitHinweis: Boolean(e.mitHinweis), flag: e.flag || "normal", modus: e.modus || "abrufen",
          kernpunkte: e.kernpunkte ? { ...e.kernpunkte, gewaehlt: note } : null, statt });
        return verbucht ? { note, zuSchnell, verbucht } : { verbucht: statt };
      } finally { neu.current = null; setAendert(false); }
    };
    neu.current = verbuchen();
    speichert(e.zeit, neu.current);
    nachtragen(e.zeit, neu.current);
    return neu.current.then((x) => x.verbucht);
  };
  /** Warum sich eine Antwort dieser Runde nicht mehr ändern lässt, oder null. */
  const festWeil = (e) => {
    const i = lauf.ergebnisse.indexOf(e);
    if (i >= 0 && ablauf.spaeterErneut(lauf, i)) return "Kam danach noch einmal.";
    const { review, vorher, schluessel } = e.verbucht || {};
    if (!review || !verlaufDa) return null;
    return standNachAenderung({ stand: zustaende[schluessel], vorher, weg: review, neu: { ...review, flag: "normal" }, einstellungen,
      antworten: reviews.filter((x) => x.cardId === review.cardId && x.richtung === review.richtung) }) ? null
      : "Danach anderswo abgerufen, darum nicht mehr zu ändern.";
  };
  const bewertungAendern = (e, note) => { if (e.note !== note && neuVerbuchen(e, { note })) setMeldung(null); };
  const dochZaehlen = (zeit) => {
    const dabei = meldung?.zeit === zeit ? meldung : null, e = lauf.ergebnisse.find((x) => x.zeit === zeit) || dabei?.ergebnis;
    const speichern = e?.zuSchnell && neuVerbuchen(e, { zuSchnell: false }, dabei?.speichern);
    if (speichern && dabei) setMeldung({ ...dabei, zuSchnell: false, speichern });
  };

  const karteHeraus = (id) => { setMeldung(null); setLauf((l) => ablauf.karteHeraus(l, id, { danach })); };
  const karteErneuert = (karte) => setLauf((l) => ablauf.karteErneuern(l, karte));
  /* „Kommt nicht dran“ sagt etwas über den Stoff, nicht über das Können (Regel 7). */
  const ausnehmen = async () => {
    const k = aufgabe?.karte;
    if (!k || !(await bestaetigen({ titel: "Kommt nicht dran?", ja: "Herausnehmen",
      text: "Für Stoff, der nicht geprüft wird. Die Karte wird dann nirgends mehr gefragt. Nicht für „kann ich schon“, das entscheidet das Abrufen. "
        + "Zurückholen kannst du sie im Stapel." }))) return;
    await karteAendern(k.id, { nichtRelevant: true });
    karteHeraus(k.id);
  };

  /** Mitten in der Runde: wie viele schon beantwortet sind, wie viele es höchstens würden, und auf eine Menge setzen. */
  const umfang = () => {
    const fest = lauf.cram || lauf.zusatz || brueckeSchluessel || ganzerStapel;
    const dazu = fest ? [] : ablauf.nochDazu(lauf, rundeBauen(plan({ groesse: "frei", portion: null })));
    return { schon: ablauf.beantwortet(lauf), alle: new Set(lauf.aufgaben.map((a) => a.schluessel)).size + dazu.length,
      setzen: (groesse) => { setMeldung(null); setLauf((l) => ablauf.umfangSetzen(l, umfangVon(groesse), dazu, groesse)); } };
  };

  /* Selbsterklärung nach „sicher, aber falsch“; die Runde bleibt offen. */
  const warumFalsch = async (a) => {
    const frage = frageText(aufgabeTeile(a.karte, a.richtung)).trim();
    const x = await erklaerungAnlegen({ thema: "Warum? " + (frage.length > 140 ? frage.slice(0, 137) + " …" : frage),
      subjectId: a.fachId || null, setId: a.karte.setId });
    if (x?.id) gehe("/erklaeren/" + x.id);
  };

  /* ------------------------------- Merken -------------------------------- */
  /* Unverändert heißt: nichts zu schreiben. Die Startseite liegt verborgen
     weiter im Speicher und überschriebe beim Wiederkommen sonst den neueren
     Stand des großen Abrufens. Und bloßes Ansehen ist noch keine Runde. */
  const gemerkt = useRef(aufStart ? anfang.lauf : null), gesichert = useRef(anfang.gesichert);
  const merken = useRef(() => {});
  merken.current = () => {
    if (probe || !lauf.aufgaben.length || gemerkt.current === lauf) return;
    gemerkt.current = lauf;
    if (lauf.fertig) { if (rundenId.current) rundeLoeschen(rundenId.current); return; }
    rundenId.current ??= neueKennung();
    const s = rundeSchnappschuss({ id: rundenId.current, ...ort, titel: name, sitzung: lauf, ...lauf, erinnert: uhr.current.erinnert, beginn: uhr.current.beginn });
    gesichert.current = s.zeit;
    rundeSpeichern(s);
  };
  const { eingabe, ...uebriges } = lauf;
  useEffect(() => { merken.current(); }, Object.values(uebriges));
  const tippUhr = useRef(null);
  useEffect(() => {
    if (!eingabe) return undefined;
    tippUhr.current = setTimeout(() => { tippUhr.current = null; merken.current(); }, TIPPEN_MERKEN_MS);
    return () => clearTimeout(tippUhr.current);
  }, [eingabe]);
  /** Alles, womit dieselbe Runde anderswo weitergeht (bereit.js). */
  const stand = () => ({ titel: name, lauf, id: rundenId.current, uhren: { ...uhr.current, gelaufen: stoppuhr.gelaufen() } });

  /* Am anderen Gerät ging es weiter, während die Runde hier offen steht. */
  const nachziehen = useRef(null);
  nachziehen.current = () => {
    const s = rundeLaden(ort.basis);
    const x = probe ? null : rundeNachziehen(plan({ bruecke: brueckeSchluessel }), { mit: stand(), gespeichert: s?.zeit > gesichert.current ? s : null, danach });
    if (!x) return;
    /* Nicht speichern: Hier ist nichts geschehen, und die Geräte schöben sich ihren Stand hin und her. Was gespeichert
       ist, löst `rundeWiederherstellen` genauso auf. */
    if (!x.lauf.fertig) gemerkt.current = x.lauf;
    if (x.vonDort) gesichert.current = s.zeit;
    rundenId.current = x.id;
    uhrVorgabe.current = x.weiter || x.lauf.stelle !== lauf.stelle ? x.uhren : null;
    setLauf(x.lauf);
    if (x.weiter) setMeldung({ zeit: Date.now(), text: "Am anderen Gerät schon beantwortet" });
  };
  useEffect(() => {
    if (!anderswo.size) return undefined;
    const t = setTimeout(() => nachziehen.current(), NACHZIEHEN_MS);
    return () => clearTimeout(t);
  }, [anderswo.size]);
  useEffect(() => {
    const hoeren = (e) => { if (e.detail?.includes("runde:" + rundenId.current)) nachziehen.current(); };
    window.addEventListener(STELLEN_EREIGNIS, hoeren);
    return () => window.removeEventListener(STELLEN_EREIGNIS, hoeren);
  }, []);

  const abgeben = useRef(null);
  abgeben.current = () => { if (!probe && !aufStart) zurueckgeben(lauf.fertig ? null : { basis: ort.basis, bruecke: brueckeSchluessel, stand: stand() }); };
  /* Beim Verlassen ist beides da, bevor die Startseite danach sieht: darum im Layout. */
  useLayoutEffect(() => {
    const sofort = () => { if (tippUhr.current) { clearTimeout(tippUhr.current); tippUhr.current = null; merken.current(); } };
    window.addEventListener("pagehide", sofort);
    return () => { window.removeEventListener("pagehide", sofort); sofort(); abgeben.current(); };
  }, []);

  /* Ein einzeln abgerufener Stapel gilt als geöffnet und merkt sich die Karte. */
  const einStapel = !probe && stapelAuswahl?.length === 1 ? stapelAuswahl[0] : null;
  useEffect(() => { if (einStapel) stapelGeoeffnet(einStapel); }, []);
  useEffect(() => {
    if (einStapel && aufgabe?.karte.setId === einStapel)
      stapelStelle(einStapel, { modus: "abrufen", karteId: aufgabe.karte.id, richtung: aufgabe.richtung, weg: ort.weg });
  }, [aufgabe?.schluessel]);

  /* Nach „Rückgängig“ endet dieselbe Runde ein zweites Mal: Sie ersetzt ihren Eintrag. */
  const gezaehlt = useRef(null), sitzungsId = useRef(null);
  useEffect(() => {
    const letztes = lauf.ergebnisse.at(-1)?.zeit;
    if (!lauf.fertig || !letztes || gezaehlt.current === letztes) return;
    gezaehlt.current = letztes;
    const erste = lauf.ergebnisse.filter(ersterVersuch);
    sitzungsId.current ??= neueId("z");
    sitzungMerken({ id: sitzungsId.current, setId: null, subjectId: fachId, modus: "abrufen", gesamt: erste.length,
      richtig: erste.filter((e) => e.note >= NOTEN.GUT).length, dauer: Date.now() - rundeSeit.current });
  }, [lauf.fertig]);

  /* ----------------------------- Nächste Runde ---------------------------- */
  const beginnen = (sitzung, mehr = {}) => {
    if (!sitzung?.aufgaben.length) return;
    rundenId.current = null;
    sitzungsId.current = null;
    rundeSeit.current = Date.now();
    bewertet.current = null;
    uhr.current = { ...uhr.current, wo: null };
    setMeldung(null);
    setName(fach?.name || "Abrufen");
    setLauf(ablauf.neuerLauf(sitzung, { danach, ...mehr }));
  };
  const nochEineRunde = (groesse) => beginnen(rundeBauen(plan({ groesse, portion: null })), { groesse });
  const weitere = { karten, zustaende, stapelVon, fach, faecherIds };
  const weiterMit = (art) => beginnen(baueWeitere({ ...weitere, art, umfang: 10 }));
  const tageBis = tageBisPruefung(fach);
  const endspurt = tageBis !== null && tageBis >= 0 && tageBis <= CRAM_AB_TAGEN ? {
    tage: tageBis, name: fach.naechsteKlausur?.name || "",
    los: () => beginnen(rundeBauen(plan(imEndspurt)), { cram: true }),
  } : null;
  /** Was nach der Runde noch wartet: heute Fälliges, morgen, Neues und Vorziehbares. */
  const ausblick = useMemo(() => (lauf.fertig || !lauf.aufgaben.length ? {
    offen: heuteAnstehend({ karten, zustaende, stapelVon, faecherVon: () => faecher, fach, faecherIds }).gesamt,
    morgen: morgenAnstehend({ karten, zustaende, stapelVon, faecherVon: () => faecher, fach, faecherIds }).gesamt,
    ...weitereZaehlung(weitere),
  } : null), [lauf.fertig, lauf.aufgaben.length, zustaende]);

  /* Warum diese Karte gerade kommt, wenn es nicht der Plan ist. */
  const anlass = lauf.cram ? "Endspurt, ändert keine Termine" : probe ? "Probe, nichts wird gespeichert"
    : aufgabe?.wiederholung ? (aufgabe.grund === "langsam" ? "Zur Festigung" : "Noch einmal")
      : lauf.zusatz === "vorziehen" || aufgabe?.vorgezogen ? "Vorgezogen, zählt als Übung" : null;

  return {
    lauf, aufgabe, teile, rechenweg, wo, anlass, herkunft, danach, ort, anfang, uebungsRunde: Boolean(lauf.cram || lauf.zusatz === "vorziehen"),
    einTippOffen: ablauf.einTippOffen(lauf, opt), getippt, punkte, genau, wann, keinLeicht: Boolean(keinLeicht), grund: gefragt?.wo === wo ? keinLeicht : null,
    hinweis: hinweisText, hinweisDa: hinweisFrei({ hinweis: hinweisText, sichtbarMs: hinweisMs, phase: lauf.phase, gezeigt: lauf.mitHinweis }),
    uhr, schreiben, maskeSchreiben, einschaetzen, antwortFertig, weiterschreiben, schrittPruefen, hakenUm, hinweisZeigen,
    bewerten, nachInnehalten, meldung, meldungWeg: () => setMeldung(null), rueckgaengig, bewertungAendern, dochZaehlen, festWeil, aendert,
    ausnehmen, karteHeraus, karteErneuert, warumFalsch, nochEineRunde, umfang, weiterMit, endspurt, ausblick,
    stand, meldungMitnehmen: () => meldung && { ...meldung, sitzung: sitzungsId.current },
    markieren: () => aufgabe && karteAendern(aufgabe.karte.id, { starred: !markiert(aufgabe.karte) }),
    markiert: Boolean(aufgabe && markiert(aufgabe.karte)), probe, fach,
  };

  /* Wie die Karte jetzt im Bestand steht, nicht wie beim Bau der Runde. */
  function markiert(k) { return Boolean((karten.find((x) => x.id === k.id) || k).starred); }
}
