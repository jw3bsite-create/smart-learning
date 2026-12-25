/*
 * Was ein Tageslimit für neue Karten bedeutet: bis wann alles einmal dran war,
 * und welches Limit sich vorschlagen lässt. Hier wird nur gerechnet; das Limit
 * ändert allein der Mensch in den Einstellungen.
 *
 * Es gelten zwei Limits zugleich, das gemeinsame (`neuGesamtProTag`, 0 heißt
 * frei) und das jedes Fachs (`neuProTag`). Ist das gemeinsame kleiner als die
 * Summe, zieht der Plan zufällig daraus (`baueSitzung`). Im Mittel bekommt ein
 * Fach also seinen Anteil an der Summe, und so läuft es hier Tag für Tag durch.
 */

import { istNeu } from "./fsrs.js";
import { stapelDerKlausur } from "./klausuren.js";
import { istRelevant, richtungenFuer, ruht } from "./model.js";
import { lerntagBeginn } from "./util.js";
import { PLAN_VORGABEN, baueSitzung, heuteEingefuehrt } from "./warteschlange.js";

/** Unter so vielen ungesehenen Abfragen lohnt kein Vorschlag. */
export const VORSCHLAG_AB = 100;
export const VORSCHLAGSWERTE = [5, 10, 15, 20, 30];
/** In so vielen Tagen soll alles einmal dran gewesen sein, zwölf Wochen. */
export const HOECHSTENS_TAGE = 84;
/* Danach sagt eine Hochrechnung nichts mehr. */
const WEIT = 3650;

/**
 * Was noch nie dran war, je Fach: [{ fach, rest, limit, schon, stapel }].
 * Gezählt wird genau, was der Plan als neu kennt (`heuteAnstehend`, `ungesehen`).
 * `schon` kam heute schon neu dazu, `stapel` zählt je Stapel.
 */
export function neueJeFach({ karten, zustaende, stapelVon, faecher, zeit = Date.now() }) {
  const nach = new Map(faecher.filter((f) => !f.deleted).map((f) => [f.id, { fach: f, rest: 0, limit: Math.max(0, Number(f.neuProTag) || 0), schon: 0, stapel: new Map() }]));
  for (const karte of karten) {
    if (!istRelevant(karte)) continue;
    const s = stapelVon(karte.setId), f = s && !ruht(s) && nach.get(s.subjectId);
    if (!f) continue;
    for (const richtung of richtungenFuer(karte, s)) {
      const z = zustaende[karte.id + ":" + richtung];
      if (z?.gesperrt || !istNeu(z)) continue;
      f.rest += 1;
      f.stapel.set(s.id, (f.stapel.get(s.id) || 0) + 1);
    }
  }
  const alle = Object.values(zustaende);
  for (const f of nach.values()) if (f.rest) f.schon = heuteEingefuehrt(alle, f.fach.id, zeit);
  return [...nach.values()].filter((f) => f.rest);
}

/**
 * Die Angaben für `dosisSatz` und `dosisVorschlag`. `heuteNeu` gilt für „frei“,
 * auch wenn gerade ein Limit gesetzt ist. `rueckstau`: Ein Fach, in dem noch
 * Neues wartet, bekommt gerade keines, weil zu viel überfällig ist (f7).
 */
export function neueDosis({ karten, zustaende, stapelVon, faecher, stapel = [], ordner = [], limit = 0, zeit = Date.now(), rueckstauPause = PLAN_VORGABEN.rueckstauPause }) {
  const jeFach = neueJeFach({ karten, zustaende, stapelVon, faecher, zeit });
  const s = baueSitzung({ karten, zustaende, stapelVon, faecherVon: () => faecher, umfang: Infinity, zeit, neuGesamt: 0, rueckstauPause });
  return { jeFach, limit, schon: heuteEingefuehrt(Object.values(zustaende), null, zeit), stapel, ordner, zeit,
    heuteNeu: s.aufgaben.length - s.faellig,
    rueckstau: rueckstauPause && jeFach.some((f) => f.limit > 0 && s.rueckstauFaecher.includes(f.fach.id)) };
}

/**
 * Nach wie vielen Tagen ist jedes Fach durch, wenn man jeden Tag lernt?
 * 0 heißt heute, null nie (Limit des Fachs ist 0). `schon`: heute schon neu
 * dazugekommen, über alle Fächer.
 * → { jeFach: Map Fachkennung → Tag | null, ende: Tag | null, nie: [Fach] }
 */
export function durchlauf(jeFach, { gesamt = 0, schon = 0 } = {}) {
  const ergebnis = new Map(jeFach.map((f) => [f.fach.id, null]));
  const offen = jeFach.filter((f) => f.limit > 0).map((f) => ({ ...f }));
  let ende = offen.length ? 0 : null;
  for (let tag = 0; tag < WEIT && offen.some((f) => f.rest > 0); tag += 1) {
    const darf = offen.map((f) => Math.min(f.rest, tag ? f.limit : Math.max(0, f.limit - f.schon)));
    const summe = darf.reduce((a, b) => a + b, 0);
    const grenze = gesamt > 0 ? Math.max(0, gesamt - (tag ? 0 : schon)) : Infinity;
    const teil = summe > grenze ? grenze / summe : 1;
    offen.forEach((f, i) => {
      if (f.rest <= 0) return;
      f.rest -= darf[i] * teil;
      /* Bruchteile sind Mittelwerte: Weniger als eine halbe Abfrage ist keine mehr. */
      if (f.rest < 0.5) { f.rest = 0; ergebnis.set(f.fach.id, tag); ende = tag; }
    });
  }
  if (offen.some((f) => f.rest > 0)) ende = WEIT;
  return { jeFach: ergebnis, ende, nie: jeFach.filter((f) => f.limit <= 0).map((f) => f.fach) };
}

/** „Ende Februar“, ab elf Monaten mit Jahr. */
export function wannEtwa(tage, zeit = Date.now()) {
  const heute = new Date(lerntagBeginn(zeit)), d = new Date(heute);
  d.setDate(d.getDate() + tage);
  const teil = d.getDate() <= 10 ? "Anfang " : d.getDate() <= 20 ? "Mitte " : "Ende ";
  const monate = (d.getFullYear() - heute.getFullYear()) * 12 + d.getMonth() - heute.getMonth();
  return teil + d.toLocaleDateString("de-DE", { month: "long", ...(monate >= 11 ? { year: "numeric" } : {}) });
}

const und = (liste) => (liste.length < 2 ? liste.join("") : liste.slice(0, -1).join(", ") + " und " + liste[liste.length - 1]);

export const PAUSE_SATZ = " Solange viel Überfälliges wartet, pausiert Neues.";

/** Die Folge eines Limits in einem Satz; bei Rückstau in zweien, denn das Datum rechnet ihn nicht ein. */
export function dosisSatz({ rueckstau = false, ...angaben }) {
  return folge(angaben) + (rueckstau ? PAUSE_SATZ : "");
}

function folge({ jeFach, limit = 0, schon = 0, heuteNeu = 0, zeit = Date.now() }) {
  if (!jeFach.length) return "Gerade ist jede Karte schon einmal dran gewesen.";
  if (!(limit > 0)) {
    return heuteNeu === 1 ? "So kommt heute eine neue Karte dazu."
      : heuteNeu ? "So kommen heute " + heuteNeu + " neue Karten auf einmal dazu."
        : "So gilt nur, was in jedem Fach eingestellt ist. Heute kommt nichts Neues mehr dazu.";
  }
  const { ende, nie } = durchlauf(jeFach, { gesamt: limit, schon });
  if (ende === null) return "In deinen Fächern ist eingestellt, dass nichts Neues dazukommt.";
  const alles = "alles" + (nie.length ? " außer " + und(nie.map((f) => f.name)) : "");
  return "Bei " + limit + " am Tag hast du " + alles + (ende === 0 ? " heute gesehen." : ende === 1 ? " morgen gesehen." : " bis " + wannEtwa(ende, zeit) + " gesehen.");
}

/**
 * Das kleinste Limit, mit dem alles in zwölf Wochen und der Stoff der nächsten
 * Klausur vorher einmal dran war. Geht das eine oder das andere mit keinem der
 * Werte, zählt es nicht mit: Sonst hieße eine Klausur in drei Tagen immer 30.
 * Reicht keiner für zwölf Wochen, ist es der kleinste, der am frühesten fertig ist.
 * null, wenn das Limit schon gewählt ist oder wenig Neues wartet.
 * → { wert, satz, rueckstau, klausur: { fach, reicht } | null }
 */
export function dosisVorschlag({ jeFach, limit = 0, schon = 0, stapel = [], ordner = [], rueckstau = false, zeit = Date.now() }) {
  if (limit > 0 || jeFach.reduce((n, f) => n + f.rest, 0) <= VORSCHLAG_AB) return null;
  const laeufe = VORSCHLAGSWERTE.map((wert) => ({ wert, ...durchlauf(jeFach, { gesamt: wert, schon }) }));
  if (laeufe[0].ende === null) return null;

  const klausur = jeFach.filter(({ fach, stapel: neu }) => fach.naechsteKlausur?.datum > zeit
    && [...stapelDerKlausur(fach.naechsteKlausur, fach, stapel, ordner)].some((id) => neu.get(id)))
    .map((f) => f.fach).sort((a, b) => a.naechsteKlausur.datum - b.naechsteKlausur.datum)[0] || null;
  /* Gezogen wird quer durch das Fach: Sicher dran war der Stoff erst, wenn das Fach durch ist. */
  const tageBis = klausur && Math.round((lerntagBeginn(klausur.naechsteKlausur.datum + 12 * 3600000) - lerntagBeginn(zeit)) / 86400000);
  const vorher = (l) => { const tag = l.jeFach.get(klausur.id); return tag !== null && tag < tageBis; };

  const reicht = Boolean(klausur) && laeufe.some(vorher);
  const frueh = Math.max(HOECHSTENS_TAGE, Math.min(...laeufe.map((l) => l.ende)));
  const { wert } = laeufe.find((l) => l.ende <= frueh && (!reicht || vorher(l))) || laeufe[laeufe.length - 1];
  return { wert, satz: folge({ jeFach, limit: wert, schon, zeit }), rueckstau, klausur: klausur && { fach: klausur, reicht } };
}
