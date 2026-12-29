/*
 * Die Warteschlange — was als Nächstes drankommt.
 *
 * Der Nutzer wählt Fach und Umfang. Welche Karten das sind, entscheidet der
 * Plan (§3.1): erst was fällig ist, dann so viele neue, wie das Tageslimit des
 * Fachs noch zulässt. Keine Themenauswahl, keine Kartenauswahl.
 *
 * Die Reihenfolge innerhalb der Sitzung ist gemischt — auch das ist Absicht:
 * Beim Verschachteln muss man zuerst erkennen, worum es überhaupt geht, ehe
 * man antwortet. Genau diese Leistung verlangt später auch die Prüfung.
 */

import { istFaellig, istNeu, stufe } from "./fsrs.js";
import { richtungenFuer, istRelevant, ruht } from "./model.js";
import { mische, lerntagBeginn } from "./util.js";
import { ueberfaellig, imRueckstau } from "./flow.js";
import { endeDerKarte } from "./klausuren.js";

const TAG = 24 * 3600 * 1000;

/* Der Lerntag beginnt um 4 Uhr (siehe util.js). */
function tagesBeginn(zeit = Date.now()) {
  return lerntagBeginn(zeit);
}

/**
 * Wie viele Karten heute schon neu eingeführt wurden.
 *
 * Seit Umstellung 1 trägt jeder Zustand, wann er zum ersten Mal gewertet
 * wurde (`eingefuehrt`). Die frühere Näherung — „erste Wiederholungen, heute
 * zuletzt gesehen" — zählte gestern Eingeführtes mit und verlor Karten, die
 * man heute öfter als dreimal nicht konnte. Sie gilt nur noch für Zustände,
 * die das Feld nie bekommen haben.
 */
export function heuteEingefuehrt(zustaende, subjectId = null, zeit = Date.now()) {
  const beginn = tagesBeginn(zeit);
  return zustaende.filter((z) => (!subjectId || z.subjectId === subjectId) && neuSeit(z, beginn)).length;
}

const neuSeit = (z, beginn) => (z.eingefuehrt !== undefined ? Boolean(z.eingefuehrt) && z.eingefuehrt >= beginn
  : z.reps >= 1 && (z.last_review || 0) >= beginn && z.reps <= 3);

/*
 * Dasselbe je Fach, einmal für alle: Die Stapelübersicht fragt je Stapel, und
 * jedes Mal alle Lernstände zu zählen kostete bei 200 Stapeln die halbe
 * Öffnungszeit. Behalten wird die Zählung am Verzeichnis selbst; der Bestand
 * legt nach jeder Änderung ein neues an (core/bestand.js).
 */
const gezaehlt = new WeakMap();
function eingefuehrtJeFach(zustaende, zeit) {
  const beginn = tagesBeginn(zeit);
  let z = gezaehlt.get(zustaende);
  if (z?.beginn !== beginn) {
    z = { beginn, gesamt: 0, jeFach: new Map() };
    for (const s of Object.values(zustaende)) if (neuSeit(s, beginn)) {
      z.gesamt += 1;
      z.jeFach.set(s.subjectId, (z.jeFach.get(s.subjectId) || 0) + 1);
    }
    gezaehlt.set(zustaende, z);
  }
  return z;
}

/**
 * Die Lernstände, die wirklich zu einer Karte im Plan gehören.
 *
 * Gelöschte oder abgehakte Karten, Stapel ohne Fach und Richtungen, die eine
 * Karte nicht mehr hat (etwa nach dem Wechsel zum Lückentext), behalten ihren
 * Lernstand — er soll nur nicht in Prognosen und Pensum mitzählen.
 */
export function zustaendeImPlan(karten, zustaende, stapelVon, fachId = null) {
  const liste = [];
  for (const karte of karten) {
    if (!istRelevant(karte)) continue;
    const stapel = stapelVon(karte.setId);
    if (!stapel || ruht(stapel) || !stapel.subjectId || (fachId && stapel.subjectId !== fachId)) continue;
    for (const richtung of richtungenFuer(karte, stapel)) {
      const z = zustaende[karte.id + ":" + richtung];
      if (z) liste.push(z);
    }
  }
  return liste;
}

/**
 * Stellt eine Sitzung zusammen.
 *
 * `karten`      alle Karten (aus dem Bestand)
 * `zustaende`   Verzeichnis id → Kartenzustand (`<kartenkennung>:<richtung>`)
 * `stapelVon`   Funktion setId → Stapel
 * `fach`        das gewählte Fach (oder null für alle)
 * `umfang`      Höchstzahl der Aufgaben
 */
/*
 * Vorgaben, die für jede Zählung gleich gelten müssen (Regel 91: dieselbe
 * Sache, dieselbe Zahl). Der Datenspeicher setzt sie aus den Einstellungen,
 * bevor er zählt; Prüfungen geben sie ausdrücklich mit.
 *
 * `neuGesamt`: gemeinsames Tageslimit neuer Karten über alle Fächer
 * (M3, 1.12.2026), 0 = aus. Es gilt zusätzlich zum Limit je Fach.
 */
export const PLAN_VORGABEN = { neuGesamt: 0, rueckstauPause: false };
export function planVorgabenSetzen({ neuGesamt = 0, rueckstauPause = false } = {}) {
  PLAN_VORGABEN.neuGesamt = Math.max(0, Number(neuGesamt) || 0);
  /* `rueckstauPause` (f7, core/flow.js): Ein Fach im Rückstau bekommt keine
     neuen Karten, bis der abgebaut ist — überall gleich gezählt. */
  PLAN_VORGABEN.rueckstauPause = Boolean(rueckstauPause);
}

export function baueSitzung({
  karten, zustaende, stapelVon, faecherVon, fach = null, faecherIds = null,
  umfang = 30, zeit = Date.now(), nurWiederholung = false, gewicht = null, zufall = Math.random,
  neuGesamt = PLAN_VORGABEN.neuGesamt, rueckstauPause = PLAN_VORGABEN.rueckstauPause,
}) {
  const faellige = [];
  /* Überfällige Abfragen je Fach (seit einem früheren Lerntag fällig). */
  const ueber = new Map();
  const neue = [];
  /* Ohne Fachwahl: nur Stapel eines vorhandenen Fachs. Stapel ohne Fach
     kommen im Abrufen nicht vor (so steht es auf der Fächerseite); vorher
     zogen die Startseite und „alle Fächer“ sie trotzdem mit, und keine Zahl
     der App passte dazu (27.11.2026). */
  const bekannt = !fach && faecherVon ? new Set(faecherVon().map((f) => f.id)) : null;

  for (const karte of karten) {
    // Abgehaktes zählt nirgends mit — weder in der Warteschlange noch
    // in den Zahlen darüber.
    if (!istRelevant(karte)) continue;
    const stapel = stapelVon(karte.setId);
    if (!stapel || ruht(stapel)) continue;               // ruhende Stapel kommen nicht dran
    const fachId = stapel.subjectId || null;
    if (!fachId || (bekannt && !bekannt.has(fachId))) continue;
    if (fach && fachId !== fach.id) continue;
    // Beim Verschachteln über mehrere Fächer: nur die gewählten.
    if (faecherIds && faecherIds.length && !faecherIds.includes(fachId)) continue;

    for (const richtung of richtungenFuer(karte, stapel)) {
      const zustand = zustaende[karte.id + ":" + richtung];
      if (zustand?.gesperrt) continue;         // Leech — wartet auf Überarbeitung
      const eintrag = { karte, stapel, richtung, zustand, fachId,
        schluessel: karte.id + ":" + richtung };
      if (istNeu(zustand)) neue.push(eintrag);
      else if (istFaellig(zustand, zeit)) {
        faellige.push(eintrag);
        if (ueberfaellig(zustand, zeit)) ueber.set(fachId, (ueber.get(fachId) || 0) + 1);
      }
    }
  }

  // Fälliges zuerst und nach Überfälligkeit geordnet — was am längsten wartet,
  // ist am ehesten vergessen.
  faellige.sort((a, b) => (a.zustand?.due || 0) - (b.zustand?.due || 0));

  /* Neue Karten: je Fach höchstens, was sein Tageslimit heute noch zulässt.
     Früher galt ohne Fachwahl die *Summe* der Limits — hatte ein Fach kaum
     neue Karten, ging sein ungenutzter Rest an die anderen, und ein Fach
     bekam über „alle Fächer“ mehr neue, als sein eigenes Limit erlaubt.
     Die Zahlen je Fach passten dann nicht zur Summe (27.11.2026). */
  const schon = eingefuehrtJeFach(zustaende, zeit);
  const frei = (f) => (rueckstauPause && imRueckstau(ueber.get(f.id) || 0) ? 0
    : Math.max(0, (Number(f.neuProTag) || 0) - (schon.jeFach.get(f.id) || 0)));
  /* Was zu einer nahen Klausur gehört, zuerst (`gewicht.zuerst`, klausuren.js). */
  const vorn = (liste) => (gewicht?.zuerst ? [...liste.filter(gewicht.zuerst), ...liste.filter((e) => !gewicht.zuerst(e))] : liste);
  const ziehen = (liste, anzahl) => {
    if (!gewicht) return mische(liste).slice(0, anzahl);
    const eilig = gewicht.zuerst ? liste.filter(gewicht.zuerst) : [];
    if (!eilig.length) return gewichtetZiehen(liste, anzahl, gewicht, zufall);
    const erste = gewichtetZiehen(eilig, anzahl, gewicht, zufall);
    return [...erste, ...gewichtetZiehen(liste.filter((e) => !gewicht.zuerst(e)), anzahl - erste.length, gewicht, zufall)];
  };
  /* Was das gemeinsame Limit heute noch zulässt (unendlich, wenn aus). */
  const restGesamt = neuGesamt > 0
    ? Math.max(0, neuGesamt - schon.gesamt) : Infinity;
  let neuErlaubt = 0;
  let genommenNeu = [];
  if (!nurWiederholung) {
    if (fach) {
      neuErlaubt = Math.min(frei(fach), restGesamt);
      genommenNeu = ziehen(neue, neuErlaubt);
    } else {
      const jeFach = new Map();
      for (const n of neue) {
        if (!jeFach.has(n.fachId)) jeFach.set(n.fachId, []);
        jeFach.get(n.fachId).push(n);
      }
      for (const f of faecherVon()) {
        if (faecherIds && faecherIds.length && !faecherIds.includes(f.id)) continue;
        const erlaubt = frei(f);
        neuErlaubt += erlaubt;
        genommenNeu.push(...ziehen(jeFach.get(f.id) || [], erlaubt));
      }
      /* Gemischt, damit beim Auffüllen kleiner Runden kein Fach vorn steht. */
      genommenNeu = gewicht ? vorn(gewichtetReihen(genommenNeu, gewicht, zufall)) : mische(genommenNeu);
      if (genommenNeu.length > restGesamt) genommenNeu = genommenNeu.slice(0, restGesamt);
      neuErlaubt = Math.min(neuErlaubt, restGesamt);
    }
  }

  /* Mit `gewicht` (Klausurnähe, core/klausuren.js) wird unter den Fälligen
     gewichtet zufällig gezogen statt streng nach Überfälligkeit — so kommen
     die Karten der nächsten Klausur häufiger dran, ohne dass etwas Fälliges
     verloren geht: Was diesmal nicht gezogen wird, bleibt fällig. */
  const genommenFaellig = gewicht ? gewichtetZiehen(faellige, umfang, gewicht, zufall)
    : faellige.slice(0, umfang);

  // Bis zum Umfang auffüllen: erst Wiederholungen, dann Neues.
  const zusammen = [...genommenFaellig];
  for (const n of genommenNeu) {
    if (zusammen.length >= umfang) break;
    zusammen.push(n);
  }

  return {
    /* Mit Gewicht auch die Reihenfolge gewichtet zufällig: Karten einer nahen
       Klausur kommen eher früh, die Runde bleibt trotzdem gemischt. */
    aufgaben: gewicht ? gewichtetReihen(zusammen, gewicht, zufall) : mische(zusammen),
    faellig: faellige.length,
    neu: neue.length,
    neuHeuteMoeglich: neuErlaubt,
    ueberfaellig: [...ueber.values()].reduce((a, b) => a + b, 0),
    rueckstauFaecher: [...ueber].filter(([, n]) => imRueckstau(n)).map(([id]) => id),
  };
}

/**
 * Wie lange eine Abfrage bei dir etwa dauert, in Sekunden: der Median der
 * letzten 200 echten Antworten (Durchklicken zählt nicht, Ausreißer über
 * zwei Minuten werden gekappt). Daraus wird „etwa 12 Min.“ neben „Alles
 * abrufen“ (UX-Bericht, 27.11.2026). Unter zehn Antworten: keine Schätzung.
 */
export function sekundenJeAbfrage(reviews, { letzte = 200 } = {}) {
  const echte = (reviews || []).filter((r) => r && !r.deleted && r.flag !== "implausible"
    && r.antwortzeit > 0 && r.zeit);
  if (echte.length < 10) return null;
  const zeiten = echte.sort((a, b) => b.zeit - a.zeit).slice(0, letzte)
    .map((r) => Math.min(r.antwortzeit, 120000)).sort((a, b) => a - b);
  return zeiten[Math.floor(zeiten.length / 2)] / 1000;
}

/**
 * Was heute im Abrufen dran ist — **die** Zahl für alle Stellen, die sagen,
 * wie viel wartet (Navigierleiste, Startseite, „Alles abrufen“, Fachseite).
 *
 * Gerechnet wird mit der Sitzung selbst, damit jede Zahl zu dem passt, was
 * das Abrufen dann bringt: alles Fällige und neue Karten bis zum Tageslimit.
 * Vorher zählte die Startseite alle nie gesehenen Karten mit (101 „offen“),
 * „Alles abrufen“ rechnete mit einer festen 20, das Abrufen selbst mit dem
 * Limit — drei Zahlen für dieselbe Sache (27.11.2026).
 *
 * `neu`        so viele neue kommen heute (nach dem Tageslimit)
 * `ungesehen`  alle nie gesehenen, auch die für die nächsten Tage
 */
export function heuteAnstehend({
  karten, zustaende, stapelVon, faecherVon, fach = null, faecherIds = null, zeit = Date.now(),
  neuGesamt = PLAN_VORGABEN.neuGesamt,
}) {
  const s = baueSitzung({ karten, zustaende, stapelVon, faecherVon, fach, faecherIds, umfang: Infinity, zeit, neuGesamt });
  const gesamt = s.aufgaben.length;
  return { gesamt, faellig: s.faellig, neu: gesamt - s.faellig, ungesehen: s.neu,
    ueberfaellig: s.ueberfaellig, rueckstau: s.rueckstauFaecher.length > 0 };
}

/**
 * Was der nächste Lerntag bringt: was bis dahin neu fällig wird und die neuen
 * Karten, die das Tageslimit dann wieder zulässt. → { faellig, neu, gesamt }
 */
export function morgenAnstehend({ karten, zustaende, stapelVon, faecherVon, fach = null, faecherIds = null, zeit = Date.now(), neuGesamt = PLAN_VORGABEN.neuGesamt }) {
  const morgen = lerntagBeginn(lerntagBeginn(zeit) + 1.2 * 86400000), uebermorgen = lerntagBeginn(morgen + 1.2 * 86400000);
  const wahl = { karten, zustaende, stapelVon, faecherVon, fach, faecherIds, neuGesamt, umfang: Infinity };
  const faellig = baueSitzung({ ...wahl, zeit: uebermorgen - 1 }).faellig - baueSitzung({ ...wahl, zeit }).faellig;
  const neu = heuteAnstehend({ ...wahl, zeit: morgen }).neu;
  return { faellig, neu, gesamt: faellig + neu };
}

/**
 * So heißt es überall, was dran ist: „58 fällig, 74 neu“, ohne den Teil, den
 * es nicht gibt; "", wenn nichts wartet. „Fällig“ ist nie die Summe: Neue
 * Karten waren noch nie dran.
 */
export function dranText({ faellig = 0, neu = 0 }) {
  return [faellig ? faellig + " fällig" : "", neu ? neu + " neu" : ""].filter(Boolean).join(", ");
}

/**
 * Zieht `anzahl` Einträge zufällig, aber gewichtet, ohne Zurücklegen
 * (Efraimidis–Spirakis: Schlüssel = Zufall^(1/Gewicht), die größten gewinnen).
 */
export function gewichtetZiehen(liste, anzahl, gewicht, zufall = Math.random) {
  if (anzahl >= liste.length) return [...liste];
  return liste
    .map((e) => ({ e, s: Math.pow(Math.max(1e-12, zufall()), 1 / Math.max(1e-6, gewicht(e))) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, Math.max(0, anzahl))
    .map((x) => x.e);
}

/** Alle Einträge in gewichtet zufälliger Reihenfolge (schwere eher vorn). */
export function gewichtetReihen(liste, gewicht, zufall = Math.random) {
  return liste
    .map((e) => ({ e, s: Math.pow(Math.max(1e-12, zufall()), 1 / Math.max(1e-6, gewicht(e))) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.e);
}

/**
 * Was in einem Fach ansteht — für die Übersicht. `stufen` teilt dieselben
 * Abfragen danach auf, wie fest sie sitzen (`stufe` in fsrs.js); auch die nie
 * gesehenen, die noch gar keinen Lernstand haben.
 */
export function fachZaehlung(karten, zustaende, stapelVon, fachId, zeit = Date.now()) {
  let faellig = 0, neu = 0, gesperrt = 0, gesamt = 0;
  const stufen = [0, 0, 0, 0];
  /* „hängt“ zählt Karten — wie das Fehlerheft. Hängen beide Richtungen
     einer Karte, ist es trotzdem eine (vorher 10 hier, 6 dort). */
  const gesperrteKarten = new Set();
  for (const karte of karten) {
    // Abgehaktes zählt nirgends mit — weder in der Warteschlange noch
    // in den Zahlen darüber.
    if (!istRelevant(karte)) continue;
    const stapel = stapelVon(karte.setId);
    if (!stapel || ruht(stapel) || (fachId && stapel.subjectId !== fachId)) continue;
    if (!fachId && !stapel.subjectId) continue;          // ohne Fach nie im Abrufen
    for (const richtung of richtungenFuer(karte, stapel)) {
      const z = zustaende[karte.id + ":" + richtung];
      gesamt += 1;
      stufen[stufe(z)] += 1;
      if (z?.gesperrt) { gesperrt += 1; gesperrteKarten.add(karte.id); }
      else if (istNeu(z)) neu += 1;
      else if (istFaellig(z, zeit)) faellig += 1;
    }
  }
  return { faellig, neu, gesperrt, gesamt, stufen, gesperrtKarten: gesperrteKarten.size };
}

/**
 * Wie viele Karten in den nächsten Tagen terminiert sind.
 *
 * Das ist eine Untergrenze: Folgewiederholungen, die aus den heutigen
 * Antworten erst entstehen, sind naturgemäß noch nicht terminiert. Für die
 * Frage „staut es sich?" reicht die Zahl trotzdem — sie zeigt den Bestand,
 * der bereits auf dem Kalender steht.
 */
export function faelligJeTag(zustaende, tage = 30, zeit = Date.now()) {
  const beginn = tagesBeginn(zeit);
  const eimer = new Array(tage).fill(0);
  let ueberfaellig = 0;
  for (const z of zustaende) {
    if (!z || z.gesperrt || istNeu(z)) continue;
    const versatz = Math.floor(((z.due || 0) - beginn) / TAG);
    if (versatz < 0) ueberfaellig += 1;
    else if (versatz < tage) eimer[versatz] += 1;
  }
  return { eimer, ueberfaellig };
}

/**
 * Grobe Hochrechnung der täglichen Last (§3.1).
 *
 * Faustformel, keine Simulation: Eine Karte im Wiederholungsstand erzeugt im
 * Mittel etwa 1/Stabilität Abrufe pro Tag; frisch eingeführte Karten liegen in
 * den ersten Wochen deutlich darüber. Die Zahl soll eine Größenordnung geben
 * und vor dem Rückstau warnen, nicht eine Vorhersage sein.
 */
export function lastprognose(zustaende, neuProTagGesamt, tage = 180) {
  let bestandslast = 0;
  for (const z of zustaende) {
    if (!z || z.gesperrt || istNeu(z)) continue;
    bestandslast += 1 / Math.max(1, z.stability || 1);
  }
  // Jede neue Karte bringt erfahrungsgemäß rund acht Abrufe im ersten Halbjahr.
  const neueLast = (neuProTagGesamt * 8) / 30;
  const inTagen = bestandslast + neueLast;
  const spaeter = bestandslast + neuProTagGesamt * tage / Math.max(30, tage) * 0.5 + neueLast;
  return {
    heute: Math.round(inTagen),
    inHalbjahr: Math.round(spaeter),
    minutenHeute: Math.round(inTagen * 8 / 60),   // rund acht Sekunden je Karte
  };
}

/* ===================================================================== */
/*  Klausur-Modus                                                        */
/* ===================================================================== */

/**
 * Zwei getrennte Mechanismen, damit die Historie sauber bleibt:
 *
 * **Verdichtung** — je näher der Termin, desto höher die Ziel-Retention des
 * Fachs. Die Termine rücken zusammen, aber alles läuft weiter durch FSRS und
 * die Reviews bleiben gewöhnliche Reviews. Das ist kein Pauken, sondern
 * dichteres Wiederholen.
 *
 * **Cram-Warteschlange** — nur in den letzten Tagen. Sie geht den ganzen Stoff
 * durch, ohne Rücksicht auf Termine, verändert den Kartenzustand *nicht* und
 * schreibt Reviews mit dem Vermerk `cram`. Was hier geschieht, verfälscht die
 * Messung nicht: Sie ist Notbehelf, nicht Lernen.
 */

/** Ab so vielen Tagen vor dem Termin beginnt die Verdichtung. */
export const VERDICHTUNG_AB_TAGEN = 60;
/** Ab so vielen Tagen davor ist die Cram-Warteschlange sinnvoll. */
export const CRAM_AB_TAGEN = 7;

/**
 * Die wirksame Ziel-Retention eines Fachs, innerhalb der Grenzen von FSRS
 * (0,70 bis 0,99).
 *
 * Früher stieg sie in den 60 Tagen vor einer Prüfung bis auf 0,97 — das
 * schaltet der Klausur-Takt ab (M3, 1.12.2026): Eine pauschale Anhebung
 * kostet viele Wiederholungen bei hoher Abrufwahrscheinlichkeit, die dem
 * Langzeitgedächtnis wenig bringen. `anheben: true` stellt das alte
 * Verhalten wieder her (Schalter `klausurTakt` aus).
 */
export function wirksameRetention(fach, zeit = Date.now(), { anheben = false } = {}) {
  const grund = Math.min(0.99, Math.max(0.7, Number(fach?.zielRetention) || 0.9));
  if (!anheben || !fach?.pruefungsdatum) return grund;
  const tage = (fach.pruefungsdatum - zeit) / TAG;
  if (tage <= 0 || tage > VERDICHTUNG_AB_TAGEN) return grund;
  const naehe = 1 - tage / VERDICHTUNG_AB_TAGEN;     // 0 weit weg, 1 am Termin
  return Math.min(0.97, grund + (0.97 - grund) * naehe);
}

/** Wie viele Tage bleiben — oder null, wenn kein Termin hinterlegt ist. */
export function tageBisPruefung(fach, zeit = Date.now()) {
  if (!fach?.pruefungsdatum) return null;
  return Math.ceil((fach.pruefungsdatum - zeit) / TAG);
}

/**
 * Reicht die Zeit?
 *
 * Gerechnet wird schlicht: Wie viele Karten sind noch nie in einen stabilen
 * Zustand gekommen, und wie viele Tage bleiben? Bei mehr als dreißig Karten
 * am Tag wird es unrealistisch — das sagt die App dann auch.
 */
export function pensumPruefen(karten, zustaende, stapelVon, fach, zeit = Date.now()) {
  const tage = tageBisPruefung(fach, zeit);
  if (tage === null) return null;

  const { gesamt, neu, faellig } = fachZaehlung(karten, zustaende, stapelVon, fach.id, zeit);
  let wacklig = 0;
  for (const z of zustaendeImPlan(karten, zustaende, stapelVon, fach.id)) {
    if (z.gesperrt) continue;
    if (!istNeu(z) && (z.stability || 0) < 7) wacklig += 1;
  }

  const offen = neu + wacklig;
  const jeTag = tage > 0 ? offen / tage : offen;
  /* Mehr neue, als das Tageslimit gibt, kommen nicht dran, auch wenn man wollte. */
  const grenze = Number(fach.neuProTag) || 0, kommen = Math.min(neu, grenze * Math.max(0, tage));

  return {
    tage, gesamt, neu, faellig, wacklig, offen,
    jeTag: Math.ceil(jeTag),
    machbar: tage > 0 && jeTag <= 30 && kommen >= neu,
    text: tage <= 0
      ? "Der Termin ist da."
      : offen === 0
        ? "Alles steht, es geht nur noch ums Halten."
        : jeTag <= 30 && kommen < neu
          ? (grenze ? `Bei ${grenze} neuen am Tag kommen bis dahin ${kommen} von ${neu} neuen Karten dran. Erlaub mehr am Tag oder kürze den Stoff.`
            : "Dieses Fach bringt keine neuen Karten, " + (neu === 1 ? "eine bleibt" : neu + " bleiben") + " bis dahin ungesehen.")
        : jeTag <= 30
          ? (Math.ceil(jeTag) === 1
            ? "Eine Karte am Tag, dann steht bis dahin alles."
            : `${Math.ceil(jeTag)} Karten am Tag, dann steht bis dahin alles.`)
          : `${offen} Karten in ${tage} Tagen wären ${Math.ceil(jeTag)} am Tag, das geht `
            + "sich nicht aus. Kürze den Stoff oder fang bei dem an, was am meisten zählt.",
  };
}

/**
 * Eine einzelne Aufgabe zu einem Schlüssel (`<karte>:<richtung>`).
 *
 * Gebraucht, wenn eine bestimmte Karte vorn in der Runde stehen soll — die
 * Frage, die auf der Startseite oder oben im Stapel stand. Sie in einer
 * gebauten Sitzung zu suchen genügte nicht: Neue Karten werden nur bis zum
 * Tageslimit und dabei zufällig gezogen, die gesuchte fehlte also oft, und
 * im Abrufen kam dann eine andere Frage (Nutzer, 27.11.2026).
 *
 * Abgehaktes, ruhende Stapel und stillgelegte Karten gibt es auch hier
 * nicht: null heißt, die Karte kommt nicht dran.
 */
export function aufgabeAusSchluessel(schluessel, { karten, zustaende, stapelVon }) {
  const trenner = String(schluessel || "").lastIndexOf(":");
  if (trenner <= 0) return null;
  const karteId = schluessel.slice(0, trenner);
  const richtung = schluessel.slice(trenner + 1);
  const karte = karten.find((k) => k.id === karteId);
  if (!karte || !istRelevant(karte)) return null;
  const stapel = stapelVon(karte.setId);
  if (!stapel || ruht(stapel)) return null;
  if (!richtungenFuer(karte, stapel).includes(richtung)) return null;
  const zustand = zustaende[schluessel];
  if (zustand?.gesperrt) return null;
  return { karte, stapel, richtung, zustand, fachId: stapel.subjectId || null, schluessel };
}

/**
 * Wenn alles Fällige durch ist und man weitermachen will (Rundengröße
 * „Frei“, seit dem 25. November 2026). Gefragt wird der Nutzer, ob er
 * weitermacht, nicht welche Karten: Die nimmt weiter der Plan.
 *
 * `art: "neu"`        neue Karten über das Tageslimit hinaus, zufällig; sie
 *                     zählen ganz normal und kommen ab jetzt in den Plan.
 * `art: "vorziehen"`  gelernte Karten, die noch nicht fällig sind, die
 *                     nächstfälligen zuerst. Zählen als Übung (`practice`):
 *                     Ein vorgezogener Abruf soll den Abstand nicht künstlich
 *                     verkürzen, der Plan bleibt, wie er ist.
 */
export function baueWeitere({
  karten, zustaende, stapelVon, fach = null, faecherIds = null, art = "neu",
  umfang = 10, zeit = Date.now(),
}) {
  const liste = [];
  for (const karte of karten) {
    if (!istRelevant(karte)) continue;
    const stapel = stapelVon(karte.setId);
    if (!stapel || ruht(stapel)) continue;
    const fachId = stapel.subjectId || null;
    if (!fachId) continue;                       // ohne Fach nie im Abrufen
    if (fach && fachId !== fach.id) continue;
    if (faecherIds && faecherIds.length && !faecherIds.includes(fachId)) continue;
    for (const richtung of richtungenFuer(karte, stapel)) {
      const zustand = zustaende[karte.id + ":" + richtung];
      if (zustand?.gesperrt) continue;
      const neu = istNeu(zustand);
      if (art === "neu" ? !neu : neu || istFaellig(zustand, zeit)) continue;
      liste.push({ karte, stapel, richtung, zustand, fachId, schluessel: karte.id + ":" + richtung });
    }
  }
  const geordnet = art === "neu" ? mische(liste)
    : liste.sort((a, b) => (a.zustand?.due || 0) - (b.zustand?.due || 0));
  return {
    aufgaben: mische(geordnet.slice(0, umfang)),
    gesamt: liste.length,
    zusatz: art,
  };
}

/** Wie viele Karten für „weitermachen“ noch da wären, je Art. */
export function weitereZaehlung(eingaben) {
  return {
    neu: baueWeitere({ ...eingaben, art: "neu", umfang: 0 }).gesamt,
    vorziehen: baueWeitere({ ...eingaben, art: "vorziehen", umfang: 0 }).gesamt,
  };
}

/**
 * Die Warteschlange für den Endspurt: alles, quer durch, ohne Rücksicht auf
 * Termine. Verändert nichts — die Reviews tragen den Vermerk `cram`.
 */
export function baueCramSitzung({ karten, zustaende, stapelVon, fach, umfang = 40, schon = null }) {
  const alle = [];
  for (const karte of karten) {
    // Abgehaktes zählt nirgends mit — weder in der Warteschlange noch
    // in den Zahlen darüber.
    if (!istRelevant(karte)) continue;
    const stapel = stapelVon(karte.setId);
    if (!stapel || ruht(stapel) || (fach && stapel.subjectId !== fach.id)) continue;
    for (const richtung of richtungenFuer(karte, stapel)) {
      const zustand = zustaende[karte.id + ":" + richtung];
      if (zustand?.gesperrt) continue;
      alle.push({ karte, stapel, richtung, zustand, fachId: stapel.subjectId,
        schluessel: karte.id + ":" + richtung });
    }
  }
  /* Was im Endspurt schon dran war (`schon`: Schlüssel → wie oft), kommt nach dem
     Übrigen: Der Endspurt ändert keine Festigkeit, sonst kämen immer dieselben.
     Darunter das Wackligste zuerst, denn zuletzt zählt, was am ehesten fehlt. */
  const oft = (a) => schon?.get(a.schluessel) || 0;
  alle.sort((a, b) => oft(a) - oft(b) || (a.zustand?.stability || 0) - (b.zustand?.stability || 0));
  return {
    aufgaben: alle.slice(0, umfang),
    gesamt: alle.length,
    cram: true,
  };
}

/**
 * Einen ganzen Stapel abrufen (Wunsch des Nutzers, 1.12.2026, nach Rückfrage):
 * alle Karten in allen Richtungen, auch die noch nicht fälligen. Fälliges
 * und Neues zählt normal, noch nicht Fälliges als Übung (`vorgezogen`) —
 * sonst schrumpften die Abstände künstlich. Stillgelegte bleiben draußen,
 * abgehakte („kommt nicht dran“) auch. Ein ruhender Stapel kommt hier dran,
 * weil man ihn ausdrücklich gewählt hat.
 *
 * Reihenfolge: erst Fälliges (das am längsten Wartende zuerst), dann Neues,
 * dann der Rest gemischt.
 */
export function baueStapelGanz({ karten, zustaende, stapel, zeit = Date.now(), zufall = Math.random }) {
  const faellig = [], neu = [], rest = [];
  for (const karte of karten) {
    if (!istRelevant(karte) || karte.setId !== stapel?.id) continue;
    for (const richtung of richtungenFuer(karte, stapel)) {
      const schluessel = karte.id + ":" + richtung;
      const zustand = zustaende[schluessel];
      if (zustand?.gesperrt) continue;
      const a = { karte, stapel, richtung, zustand, fachId: stapel.subjectId || null, schluessel };
      if (istNeu(zustand)) neu.push(a);
      else if (istFaellig(zustand, zeit)) faellig.push(a);
      else rest.push({ ...a, vorgezogen: true });
    }
  }
  faellig.sort((a, b) => (a.zustand?.due || 0) - (b.zustand?.due || 0));
  const gemischt = (liste) => {
    const l = [...liste];
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  };
  return { aufgaben: [...faellig, ...gemischt(neu), ...gemischt(rest)], faellig: faellig.length, neu: neu.length,
    vorgezogen: rest.length };
}

/**
 * Der Stand eines einzelnen Stapels — für die Stapelseite.
 *
 * Wichtig: Gerechnet wird mit den FSRS-Zuständen, nicht mit dem alten
 * Fächerplan. Sonst zeigt dieselbe Karte an zwei Stellen der App zwei
 * verschiedene Wahrheiten, und keine davon ist die, nach der gelernt wird.
 *
 * Mit `fach` nennt `naechste` keinen Termin nach der Klausur, für die allein eine Karte da ist (222).
 */
export function stapelStand(karten, zustaende, stapel, zeit = Date.now(), fach = null) {
  let faellig = 0, neu = 0, gesperrt = 0, gesamt = 0;
  let naechste = null;
  const alle = [];

  for (const karte of karten) {
    // Abgehaktes zählt nirgends mit — weder in der Warteschlange noch
    // in den Zahlen darüber.
    if (!istRelevant(karte)) continue;
    for (const richtung of richtungenFuer(karte, stapel)) {
      const z = zustaende[karte.id + ":" + richtung];
      gesamt += 1;
      alle.push(z || null);
      if (z?.gesperrt) { gesperrt += 1; continue; }
      if (istNeu(z)) { neu += 1; continue; }
      if (istFaellig(z, zeit)) faellig += 1;
      else if ((naechste === null || z.due < naechste) && !(fach && z.due >= endeDerKarte(karte, fach))) naechste = z.due;
    }
  }
  return { faellig, neu, gesperrt, gesamt, naechste, zustaende: alle };
}

/**
 * Der Stand eines Stapels **je Karte** (Fallstrick 8): Neben „38 Karten“
 * standen vorher Stufen, die zusammen 76 ergaben, weil jede Richtung zählte.
 * Eine Karte steht so da wie ihre schwächere Richtung — wie in den Zeilen
 * der Stapelseite. Fällig ist eine Karte, wenn eine Richtung fällig ist.
 * Karten ohne Richtung (Aufgaben) zählen nicht mit.
 */
export function stapelKartenStand(karten, zustaende, stapel, zeit = Date.now()) {
  const anteile = [0, 0, 0, 0];
  let faellig = 0, neu = 0, gesamt = 0;
  for (const karte of karten) {
    if (!istRelevant(karte)) continue;
    const richtungen = richtungenFuer(karte, stapel);
    if (!richtungen.length) continue;
    const z = richtungen.map((r) => zustaende[karte.id + ":" + r]);
    gesamt += 1;
    anteile[Math.min(...z.map((x) => stufe(x)))] += 1;
    if (z.some((x) => x && !x.gesperrt && !istNeu(x) && istFaellig(x, zeit))) faellig += 1;
    else if (z.every((x) => !x?.gesperrt && istNeu(x))) neu += 1;
  }
  return { anteile, faellig, neu, gesamt };
}

/**
 * Was ein ruhender Stapel beim Zurückholen mitbringt: wie viele seiner
 * Karten dann fällig sind. Steht vor dem Zurückholen da, damit niemand von
 * einem Berg überrascht wird.
 */
export function rueckkehrStand(karten, zustaende, stapel, zeit = Date.now()) {
  const { faellig, neu } = stapelStand(karten.filter((k) => k.setId === stapel.id), zustaende,
    stapel, zeit);
  return { faellig, neu };
}
