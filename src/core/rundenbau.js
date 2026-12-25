/*
 * Welche Karten eine Runde hat (Abrufen). Fünf Arten, immer aus dem Plan:
 *
 *   gewöhnlich   Fälliges und neue Karten bis zum Tageslimit
 *   Brücke       genau die mitgegebenen Karten (bruecke.js)
 *   Endspurt     der Stoff der nächsten Klausur, ohne Wirkung auf Termine
 *   ganzer Stapel, weitere (wenn nichts mehr fällig ist)
 *
 * Umfang wählt der Mensch, einzelne Karten nie (Regel 7).
 */

import { baueSitzung, baueCramSitzung, baueStapelGanz, aufgabeAusSchluessel } from "./warteschlange.js";
import { sanfterRahmen } from "./flow.js";
import { vorgezogen } from "./bruecke.js";
import { ganzesFach, stapelDerKlausur } from "./klausuren.js";
import { umfangVon } from "./rundenwahl.js";
import { neuerLauf, laufAusRunde, aktuelle, antwortUebernehmen, schluesselHeraus } from "./abruflauf.js";
import { rundeGilt, rundeOffen, rundeWiederherstellen, offeneKarte, anderswoBeantwortet } from "./runde.js";

export const ENDSPURT_UMFANG = 40;

/** Wie oft jede Abfrage im Endspurt der letzten zwei Wochen dran war: Schlüssel → Anzahl. */
export function cramZahl(reviews, zeit = Date.now()) {
  const n = new Map();
  for (const r of reviews || []) if (r.flag === "cram" && !r.deleted && r.zeit > zeit - 14 * 86400000) {
    const s = r.cardId + ":" + (r.richtung || "td");
    n.set(s, (n.get(s) || 0) + 1);
  }
  return n;
}

/** Die Stapel eines Endspurts: nur die der nächsten Klausur, sonst das ganze Fach. */
export function endspurtStapel(stapelVon, fach, stapel, ordner) {
  const klausur = fach?.naechsteKlausur;
  if (!klausur || ganzesFach(klausur)) return stapelVon;
  const dabei = stapelDerKlausur(klausur, fach, stapel, ordner);
  return (id) => (dabei.has(id) ? stapelVon(id) : null);
}

/**
 * `portion`: höchstens so viele, wenn eine Tagesportion gilt (f7).
 */
export function rundeBauen({
  karten, zustaende, stapelVon, faecher, fach = null, faecherIds = null, gewicht, groesse = "klein",
  bruecke = null, ganzerStapel = null, endspurt = false, sanft = false, portion = null, zufall, reviews = null,
}) {
  if (ganzerStapel) return baueStapelGanz({ karten, zustaende, stapel: ganzerStapel });
  if (bruecke) {
    return { faellig: 0, neu: 0, aufgaben: bruecke.map((s) => aufgabeAusSchluessel(s, { karten, zustaende, stapelVon }))
      .filter(Boolean).map((a) => ({ ...a, vorgezogen: vorgezogen(a.zustand) })) };
  }
  if (endspurt && fach) return baueCramSitzung({ karten, zustaende, stapelVon, fach, umfang: ENDSPURT_UMFANG, schon: cramZahl(reviews) });
  const umfang = portion ? Math.min(umfangVon(groesse), portion) : umfangVon(groesse);
  const s = baueSitzung({ karten, zustaende, stapelVon, faecherVon: () => faecher, fach, faecherIds, umfang, gewicht,
    ...(zufall ? { zufall } : {}) });
  return sanft ? { ...s, aufgaben: sanfterRahmen(s.aufgaben) } : s;
}

/**
 * Eine bestimmte Karte nach vorn: die von der Startseite oder die offene
 * Karte einer Runde von gestern. Hat der Plan sie nicht gezogen, wird sie aus
 * ihrem Schlüssel gebaut und ersetzt die letzte. War sie dort vorgezogen und
 * ist sie noch nicht fällig (`alsUebung`), bleibt sie Übung.
 */
export function mitErster(sitzung, schluessel, { karten, zustaende, stapelVon, alsUebung = false }) {
  const i = sitzung.aufgaben.findIndex((a) => a.schluessel === schluessel);
  if (i >= 0) return { ...sitzung, aufgaben: [sitzung.aufgaben[i], ...sitzung.aufgaben.filter((_, j) => j !== i)] };
  const gebaut = aufgabeAusSchluessel(schluessel, { karten, zustaende, stapelVon });
  if (!gebaut) return sitzung;
  const erste = alsUebung && vorgezogen(gebaut.zustand) ? { ...gebaut, vorgezogen: true } : gebaut;
  return { ...sitzung, aufgaben: [erste, ...sitzung.aufgaben.slice(0, Math.max(0, sitzung.aufgaben.length - 1))] };
}

/**
 * Dieselbe Runde geht an einem anderen Platz weiter (Startseite und groß,
 * Regel 251). `beginn` kommt aus `rundeBeginnen`, also aus dem Schnappschuss
 * und dem jetzigen Bestand. Aus dem Augenblick (`mit`) gilt nur, was zur
 * offenen Karte gehört und in keinem Schnappschuss steht, und nur, solange
 * dort noch dieselbe Karte wartet: Ein anderes Gerät kann die Runde inzwischen
 * weitergeführt haben, oder es ist ein neuer Lerntag.
 */
export function mitAugenblick(beginn, mit, { gespeichert, zeit = Date.now() }) {
  const hier = aktuelle(beginn.lauf), dort = aktuelle(mit?.lauf);
  if (!hier || !dort || hier.schluessel !== dort.schluessel || beginn.lauf.stelle !== mit.lauf.stelle
    || beginn.id !== mit.id || !rundeGilt(gespeichert, { zeit })) return beginn;
  return { ...beginn, lauf: antwortUebernehmen(beginn.lauf, mit.lauf), uhren: mit.uhren };
}

/**
 * Womit das Abrufen beginnt: mit der Runde, die heute an diesem Ort offen
 * blieb, sonst mit einer neuen. `plan` sind die Angaben für rundeBauen.
 *
 * `gespeichert`  der Schnappschuss dieses Orts (runde.js) oder null
 * `start`        womit eine neue Runde beginnt (Frage der Startseite)
 *
 * Eine Runde von einem früheren Tag geht mit ihrer offenen Karte weiter,
 * danach gilt der heutige Plan. Ergebnis: Lauf, Kennung der Runde (null: neu)
 * und die schon gelaufenen Uhren.
 */
export function rundeBeginnen(plan, { gespeichert = null, start = null, danach = false, zeit = Date.now() } = {}) {
  if (rundeGilt(gespeichert, { zeit })) {
    const stapelVon = gespeichert.cram ? endspurtStapel(plan.stapelVon, plan.fach, plan.stapel, plan.ordner) : plan.stapelVon;
    const sitzung = rundeWiederherstellen(gespeichert, { karten: plan.karten, zustaende: plan.zustaende, stapelVon });
    if (sitzung) {
      return { lauf: laufAusRunde(sitzung, gespeichert, { danach }), id: gespeichert.id,
        uhren: sitzung.aktuelleFehlt ? { beginn: null, erinnert: null }
          : { beginn: gespeichert.beginn ? Math.min(gespeichert.beginn, zeit) : null, erinnert: gespeichert.erinnert ?? null } };
    }
  }
  const alt = !start && rundeOffen(gespeichert, { zeit }) && !rundeGilt(gespeichert, { zeit }) ? gespeichert : null;
  const offene = alt ? offeneKarte(alt, plan.zustaende) : null;
  const zuerst = start || offene?.schluessel || null;
  let sitzung = rundeBauen(plan);
  if (zuerst) sitzung = mitErster(sitzung, zuerst, { ...plan, alsUebung: !start });
  const erste = sitzung.aufgaben[0]?.schluessel;
  const lauf = neuerLauf(sitzung, { danach, groesse: plan.groesse, eingabe: offene && erste === offene.schluessel ? offene.eingabe : "" });
  return { lauf, id: alt?.id || null, uhren: { beginn: null, erinnert: null } };
}

/**
 * Eine offene Runde nachziehen, während ein anderes Gerät weiterlernt: Sonst
 * stünde hier noch eine Karte, die dort schon beantwortet ist, und sie würde
 * zweimal verbucht.
 *
 * Kennt der neuere Schnappschuss alle Antworten von hier, gilt er, samt dem,
 * was dort noch einmal kommt. Sonst haben beide Geräte weitergemacht: Dann
 * bleibt die Runde von hier, ohne das anderswo Beantwortete. Eine Karte, die
 * dort niemand beantwortet hat, bleibt in jedem Fall stehen, wie sie ist.
 *
 * `mit`          der Stand von hier (`stand` in ui/abrufen/lauf.js); ohne
 *                Kennung ist die Runde nur angesehen und nirgends gespeichert
 * `gespeichert`  ein Schnappschuss, der nicht von hier stammt, oder null
 *
 * → null, wenn sich nichts ändert, sonst Lauf und Uhren; `weiter`: Die offene
 * Karte ist anderswo beantwortet; `vonDort`: Es gilt der Schnappschuss.
 */
export function rundeNachziehen(plan, { mit, gespeichert = null, danach = false, zeit = Date.now() }) {
  const { lauf } = mit, hier = aktuelle(lauf);
  if (!hier || lauf.fertig) return null;
  const weg = anderswoBeantwortet(lauf, plan.zustaende);
  if (gespeichert && (gespeichert.id === mit.id || !mit.id) && rundeGilt(gespeichert, { zeit })) {
    const eigene = lauf.ergebnisse.map((e) => e.zeit), dort = new Set(gespeichert.ergebnisse.map((e) => e.zeit));
    const erledigt = weg.has(hier.schluessel) || gespeichert.ergebnisse.some((e) => e.schluessel === hier.schluessel && !eigene.includes(e.zeit));
    const neu = rundeBeginnen(plan, { gespeichert, danach, zeit }), dieselbe = aktuelle(neu.lauf)?.schluessel === hier.schluessel;
    /* Dieselbe Karte kann dort an anderer Stelle stehen: Kam der Schnappschuss erst nach den Lernständen, fehlt hier schon, was dort beantwortet ist. */
    if (neu.id === gespeichert.id && eigene.every((z) => dort.has(z)) && (erledigt || dieselbe))
      return { ...(erledigt ? neu : { id: neu.id, lauf: antwortUebernehmen(neu.lauf, lauf), uhren: mit.uhren }), weiter: erledigt, vonDort: true };
  }
  return weg.size ? { lauf: schluesselHeraus(lauf, weg, { danach }), id: mit.id, uhren: null, weiter: weg.has(hier.schluessel), vonDort: false } : null;
}
