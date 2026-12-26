/* Was unter Fortschritt und Einschätzung steht, ohne Oberfläche. */

import { behaltenskurve, kalibrierung, kalibrierungJeFach, nachReihenfolge } from "./kalibrierung.js";
import { dauerText, jahresBeginn, summe, verlauf, zeitLang } from "./lernzeit.js";
import { tagesArt, zaehltFuerTag } from "./straehne.js";
import { anzahl, kalenderSchluessel, lerntagBeginn, tagesSchluessel } from "./util.js";
import { fachZaehlung, stapelKartenStand } from "./warteschlange.js";

/** Tage, Wochen oder Monate, wie sie nebeneinander passen. */
export const EINHEITEN = [
  { wert: "tag", name: "Tage", zahl: 14 }, { wert: "woche", name: "Wochen", zahl: 12 }, { wert: "monat", name: "Monate", zahl: 12 },
];

/* Linien von 0 bis 1, die längste ganz unten; unter `mindest` am größten Wert wird nichts aufgeblasen. */
const laengenVon = (werte, mindest = 1) => {
  const hoechst = Math.max(mindest, ...werte);
  return werte.map((w) => (w > 0 ? Math.max(0.05, w / hoechst) : 0.015));
};

/**
 * Lernzeit und Abrufe je Zeitraum, das Jüngste zuletzt. Abrufe sind nur, was
 * im Abrufen bewertet wurde, wie überall, wo „Abrufe“ steht; `antworten`
 * zählt auch die aus Übungen.
 */
export function rueckblick(bloecke, reviews, einheit = "tag", jetzt = Date.now()) {
  const { zahl } = EINHEITEN.find((e) => e.wert === einheit) || EINHEITEN[0];
  const raeume = verlauf(bloecke || [], einheit, zahl, jetzt).map((r) => ({ ...r, id: String(r.beginn), abrufe: 0, antworten: 0 }));
  const erste = raeume[0].beginn;
  for (const r of reviews || []) {
    if (!r || r.deleted || !zaehltFuerTag(r) || !(r.zeit >= erste)) continue;
    const raum = raeume.find((x) => r.zeit >= x.beginn && r.zeit < x.ende);
    if (!raum) continue;
    raum.antworten += 1;
    if (r.flag === "normal") raum.abrufe += 1;
  }
  const laengen = laengenVon(raeume.map((r) => r.lernen));
  return raeume.map((r, i) => ({ ...r, laenge: laengen[i] }));
}

/** Wie lange gelernt wurde: nach einem einzigen Abruf „unter 1 Min.“ und nicht „0 Min.“. */
export const raumZeit = (r) => dauerText(r.lernen, r.antworten);

/**
 * Was in der Zeit war, in zwei Zeilen: „24 Abrufe“ und „10 Min. an Karten
 * geschrieben“. Die zweite kann leer sein, ihren Platz behält sie (Regel 257).
 */
export const raumZeilen = (r) => [
  r.abrufe ? anzahl(r.abrufe, "Abruf", "Abrufe") : r.lernen || r.antworten ? "Nur geübt" : "Nichts gelernt",
  r.erstellen ? dauerText(r.erstellen) + " an Karten geschrieben" : "",
];
export const raumText = (r) => raumZeilen(r).filter(Boolean).join(", ");

export function jahrText(bloecke, jetzt = Date.now()) {
  const s = summe(bloecke || [], jahresBeginn(jetzt));
  const teile = [s.lernen && dauerText(s.lernen) + " gelernt", s.erstellen && dauerText(s.erstellen) + " an Karten geschrieben"].filter(Boolean);
  return teile.length ? "Dieses Jahr " + teile.join(" und ") + "." : "";
}

/** So weit reicht die Tageszeile zurück, und so viele Tage zeigt sie mindestens. */
export const TAGE_ZURUECK = 91;
const TAGE_MINDESTENS = 28;

/** Die letzten drei Monate, Tag für Tag, heute zuletzt; leere Tage vor dem ersten Abruf fallen weg. */
export function tageszeile(jeTag, { pensum, mindest, jetzt = Date.now() }) {
  const d = new Date(lerntagBeginn(jetzt));
  d.setDate(d.getDate() - (TAGE_ZURUECK - 1));
  const tage = Array.from({ length: TAGE_ZURUECK }, () => {
    const id = tagesSchluessel(d.getTime());
    const zahl = jeTag.get(id) || 0;
    const art = tagesArt(zahl, pensum, mindest);
    const tag = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
    d.setDate(d.getDate() + 1);
    const was = (zahl ? anzahl(zahl, "Antwort", "Antworten") : "nichts") + (art === "gehalten" ? ", Tag gehalten" : "");
    return { id, zahl, art, tag, was, text: tag + ", " + was };
  });
  const erster = tage.findIndex((t) => t.zahl);
  const ab = erster < 0 ? TAGE_ZURUECK - TAGE_MINDESTENS : Math.min(erster, TAGE_ZURUECK - TAGE_MINDESTENS);
  const da = tage.slice(ab), laengen = laengenVon(da.map((t) => t.zahl), pensum);
  return da.map((t, i) => ({ ...t, laenge: laengen[i] }));
}

/** Wie es heute um die Reihe steht; `s` aus straehne(). */
export function reiheText(s, { pensum, mindest, beste }) {
  const heute = s.heuteGeschafft ? "Heute ist geschafft." : s.heuteGehalten ? "Heute ist gehalten, bis zum vollen Tag fehlen " + s.fehlendHeute + "."
    : "Heute " + s.heuteAbrufe + " von " + pensum + ", ab " + mindest + " zählt der Tag.";
  const ruhe = ["Die Ruhetage sind für diesen Monat verbraucht.", "Ein Ruhetag ist diesen Monat noch frei."][s.ruhetageUebrig]
    || "Zwei Ruhetage sind diesen Monat noch frei.";
  return [heute, beste > s.laenge ? "Deine längste Reihe waren " + anzahl(beste, "Tag", "Tage") + "." : "", ruhe].filter(Boolean).join(" ");
}

/** Die vier Stufen, wie sie heißen (Reihenfolge wie `stufe` in fsrs.js). */
export const STUFEN = ["Ungesehen", "Im Aufbau", "Vertraut", "Fest"];

/**
 * Was sitzt, über alles im Plan: `{ gesamt, stufen: [{ name, anzahl }] }`.
 * Gezählt sind Abfragen, nicht Karten (Regel F8): Der Hinweg kann sitzen,
 * während der Rückweg hakt. Die vier ergeben zusammen genau `gesamt`.
 */
export function wasSitzt(karten, zustaende, stapelVon) {
  const { gesamt, stufen } = fachZaehlung(karten, zustaende, stapelVon, null);
  return { gesamt, stufen: STUFEN.map((name, i) => ({ name, anzahl: stufen[i] })) };
}

/**
 * Je Stapel, wie viele seiner Karten sitzen, das Festeste zuerst:
 * { stapel, gesamt, fest, vertraut }. Eine Karte sitzt so gut wie ihre
 * schwächere Richtung (Regel F8); was nicht drankommt, zählt nicht mit.
 */
export function stapelStaende(stapel, kartenNachStapel, zustaende) {
  return stapel.flatMap((s) => {
    const { gesamt, anteile } = stapelKartenStand(kartenNachStapel.get(s.id) || [], zustaende, s);
    return gesamt ? [{ stapel: s, gesamt, fest: anteile[3], vertraut: anteile[2] }] : [];
  }).sort((a, b) => b.fest / b.gesamt - a.fest / a.gesamt || b.vertraut / b.gesamt - a.vertraut / a.gesamt
    || (a.stapel.title || "").localeCompare(b.stapel.title || "", "de"));
}

/** „0 von 9 fest, 8 vertraut“ */
export const standText = ({ gesamt, fest, vertraut }) => fest + " von " + gesamt + " fest" + (vertraut ? ", " + vertraut + " vertraut" : "");

/** Der Abstand der Behaltenskurve: kurz für die Linie, lang für den Satz. */
export function abstandName(tage) {
  if (tage === 1) return { kurz: "1 Tag", lang: "nach einem Tag" };
  if (tage < 30) return { kurz: tage + " Tage", lang: "nach " + tage + " Tagen" };
  if (tage < 60) return { kurz: "1 Monat", lang: "nach einem Monat" };
  if (tage < 365) return { kurz: Math.round(tage / 30) + " Monate", lang: "nach " + Math.round(tage / 30) + " Monaten" };
  return { kurz: "1 Jahr", lang: "nach einem Jahr" };
}

const TAG_MS = 86400000;
/** Ab so vielen „Sicher“ je Seite lohnt der Vergleich mit früher. */
const VERGLEICH_AB = 6;
const trefferVon = (k) => (k.ueberschaetzung === null ? null : 1 - k.ueberschaetzung);

/**
 * Alles für „Einschätzung“. Vor und nach dem Antworten eingeschätzt ist nicht
 * dasselbe und wird nie gemischt (Regel 119); ohne Wahl gilt die heutige
 * Reihenfolge, sobald es dazu Antworten gibt.
 */
export function einschaetzung(alle, { wahl = null, jetzt = Date.now() } = {}) {
  const teile = nachReihenfolge(alle);
  const hat = (liste) => liste.some((r) => r.konfidenz && r.flag === "normal");
  const beide = hat(teile.danach) && hat(teile.davor);
  const teil = wahl || (hat(teile.danach) ? "danach" : "davor");
  const reviews = teile[teil], gesamt = kalibrierung(reviews), grenze = jetzt - 30 * TAG_MS;
  const frueher = kalibrierung(reviews.filter((r) => r.zeit < grenze)), jung = kalibrierung(reviews.filter((r) => r.zeit >= grenze));
  const genug = frueher.stufen[1].anzahl >= VERGLEICH_AB && jung.stufen[1].anzahl >= VERGLEICH_AB;
  return {
    teil, beide, gesamt: gesamt.gesamt, stufen: gesamt.stufen, treffer: trefferVon(gesamt),
    jeFach: Object.entries(kalibrierungJeFach(reviews)).filter(([, k]) => k.stufen[1].anzahl)
      .map(([id, k]) => ({ id, treffer: trefferVon(k), sicher: k.stufen[1].anzahl })),
    entwicklung: genug ? { frueher: trefferVon(frueher), jetzt: trefferVon(jung) } : null,
    geuebt: alle.filter((r) => r.flag === "practice").length,
    durchgeklickt: alle.filter((r) => r.flag === "implausible").length,
  };
}

/** Auf so vielen Abfragen beruht ein Abstand mindestens, sonst wäre er Zufall. */
export const BEHALTEN_AB = 20;
/* Ab so vielen Prozentpunkten ist es mehr oder weniger und nicht dasselbe. */
const MERKLICH = 5;
const punkteVon = (anteil) => Math.round(anteil * 100);

/** Die Behaltenskurve für die Anzeige, ohne Abstände, zu denen es kaum Antworten gibt. */
export const behalten = (reviews) => behaltenskurve(reviews.filter((r) => !r.deleted)).filter((k) => k.gesamt >= BEHALTEN_AB);

/**
 * Was an der Kurve zu sehen ist, vom kürzesten zum längsten Abstand: `keine`,
 * `eine`, `faellt`, `steigt`, `gleich` oder `schwankt` (dazwischen geht es
 * deutlich gegen die Richtung, die die Enden zeigen). `ausgelesen` heißt: Es steigt, und unter den lange nicht
 * gefragten Karten saßen die meisten schon davor, deutlich mehr als unter den bald
 * wieder gefragten.
 */
export function behaltenVerlauf(kurve) {
  if (kurve.length < 2) return { art: kurve.length ? "eine" : "keine", ausgelesen: false };
  const erste = kurve[0], letzte = kurve[kurve.length - 1], werte = kurve.map((k) => punkteVon(k.quote));
  const mehr = werte[werte.length - 1] - werte[0];
  /* Der größte Sprung nach oben und nach unten, von einer Linie zu irgendeiner späteren. */
  const hinauf = Math.max(...werte.map((w, i) => Math.max(...werte.slice(i)) - w));
  const hinab = Math.max(...werte.map((w, i) => w - Math.min(...werte.slice(i))));
  const dagegen = mehr <= -MERKLICH ? hinauf : mehr >= MERKLICH ? hinab : Math.max(hinauf, hinab);
  const art = dagegen >= 2 * MERKLICH ? "schwankt" : mehr <= -MERKLICH ? "faellt" : mehr >= MERKLICH ? "steigt" : "gleich";
  const sass = [erste, letzte].map((k) => punkteVon(k.sass / k.gesamt));
  return { art, ausgelesen: art === "steigt" && sass[1] > 50 && sass[1] - sass[0] >= MERKLICH };
}

/** Der Satz über der Kurve. Er sagt nur, was die Linien zeigen. */
export function behaltenText(kurve) {
  const { art, ausgelesen } = behaltenVerlauf(kurve);
  if (art === "keine") return "Wie viel du nach Tagen, Wochen und Monaten noch weißt, steht hier, sobald es zu einem Abstand " + BEHALTEN_AB + " Abfragen gibt.";
  const erste = kurve[0], letzte = kurve[kurve.length - 1];
  const satz = "So oft wusstest du eine Karte " + abstandName(letzte.tage).lang + " noch: " + punkteVon(letzte.quote) + " %. ";
  if (art === "eine") return satz + "Für andere Abstände gibt es noch zu wenige Abfragen.";
  return satz + "N" + abstandName(erste.tage).lang.slice(1) + " waren es " + punkteVon(erste.quote) + " %. " + {
    faellt: "Dass es weniger wird, ist eingeplant.",
    gleich: "Es bleibt also etwa gleich.",
    schwankt: "Dazwischen schwankt es.",
    steigt: ausgelesen ? "Besser wird es durch das Warten nicht: Nach langer Pause kommen vor allem Karten dran, die schon gut saßen."
      : "Woran das liegt, zeigen deine Abfragen nicht.",
  }[art];
}

/** Was die eigene Einschätzung taugt: Anteil der „Sicher“, die stimmten. */
export function gefuehlText(treffer) {
  if (treffer === null) return "Du hast dich noch nie sicher gefühlt.";
  if (treffer >= 0.9) return "Auf dein Gefühl ist Verlass.";
  if (treffer >= 0.75) return "Meist stimmt dein Gefühl. Schau, in welchem Fach es dich täuscht.";
  return "Du hältst dich für sicherer, als du bist. Horch genauer hin, ehe du aufdeckst.";
}

/** Ab so vielen „Sicher“ sagt ein Fach etwas über das Gefühl, darunter wäre es Zufall. */
export const GEFUEHL_AB = 20;

/**
 * Wo das Gefühl täuscht: je Fach `{ fach, treffer, sicher, falsch }`, das
 * schwächste zuerst, getrennt in `genug` und `wenig`. `taeuscht` ist das
 * schwächste mit genug Antworten, wenn es merklich unter dem Schnitt liegt.
 */
export function gefuehlJeFach(e, faecher) {
  const alle = e.jeFach.map((k) => ({ ...k, fach: faecher.find((f) => f.id === k.id), falsch: k.sicher - Math.round(k.treffer * k.sicher) }))
    .filter((k) => k.fach).sort((a, b) => a.treffer - b.treffer || b.sicher - a.sicher);
  const genug = alle.filter((k) => k.sicher >= GEFUEHL_AB), erstes = genug[0];
  return {
    genug, wenig: alle.filter((k) => k.sicher < GEFUEHL_AB),
    taeuscht: erstes && punkteVon(e.treffer) - punkteVon(erstes.treffer) >= MERKLICH ? erstes : null,
  };
}

/** Die Antwort in einem Satz, als [davor, Fach, danach]; dieselben Grenzen wie `gefuehlText`. */
export function gefuehlSatz(e, taeuscht) {
  if (e.treffer === null) return [gefuehlText(null), "", ""];
  if (e.stufen[1].anzahl < GEFUEHL_AB) return ["Ob du deinem Gefühl trauen kannst, zeigt sich ab " + GEFUEHL_AB + " sicheren Antworten.", "", ""];
  const kopf = e.treffer >= 0.9 ? "Auf dein Gefühl ist Verlass" : e.treffer >= 0.75 ? "Meist kannst du deinem Gefühl trauen" : "Du hältst dich für sicherer, als du bist";
  if (!taeuscht) return [kopf + ".", "", ""];
  return e.treffer >= 0.75 ? [kopf + ", in ", taeuscht.fach.name, " täuscht es dich am ehesten."] : [kopf + ", am ehesten in ", taeuscht.fach.name, "."];
}

/**
 * Zuletzt Geübtes, das Jüngste zuerst. Gleiche Runden eines Kalendertags
 * stehen in einer Zeile, sonst hinge viermal dasselbe untereinander. Eine
 * Runde im Abrufen gehört zu einem Fach oder zu allen, nicht zu einem Stapel.
 * Was Stapel oder Fächer betraf, die es nicht mehr gibt, steht in je einer
 * Zeile, da, wo das Jüngste stünde.
 * → [{ id, zeit, name, modus, runden, richtig, gesamt, punkte, dauer, geloescht }]
 */
export function zuletztGeuebt(sitzungen, { stapelVon, fachVon }) {
  const zeilen = new Map();
  for (const s of [...sitzungen].sort((a, b) => b.zeit - a.zeit)) {
    const art = s.setId ? "stapel" : "fach", ort = s.setId || s.subjectId;
    const ziel = !ort ? { name: "Alle Fächer" } : art === "stapel" ? stapelVon(ort) : fachVon(ort);
    const schluessel = ziel ? [art, ort, s.modus, kalenderSchluessel(s.zeit)].join("|") : art;
    let z = zeilen.get(schluessel);
    if (!z) {
      z = { id: s.id, zeit: s.zeit, name: ziel?.name || ziel?.title || "Ohne Titel", modus: s.modus, runden: 0, richtig: 0, gesamt: 0, punkte: s.punkte, dauer: s.dauer, geloescht: ziel ? null : { art, orte: new Set() } };
      zeilen.set(schluessel, z);
    }
    z.runden += 1;
    if (s.gesamt) { z.richtig += s.richtig || 0; z.gesamt += s.gesamt; }
    z.geloescht?.orte.add(ort);
  }
  return [...zeilen.values()].map((z) => {
    if (!z.geloescht) return z;
    const [eins, viele] = z.geloescht.art === "stapel" ? ["Gelöschter Stapel", " gelöschte Stapel"] : ["Gelöschtes Fach", " gelöschte Fächer"];
    return { ...z, name: z.geloescht.orte.size > 1 ? z.geloescht.orte.size + viele : eins };
  });
}

/** „Abrufen, 5 von 6 richtig, 34 Sek.“, mehrere zusammen „Abrufen, 4 Runden, 18 von 21 richtig“; `namen`: Modus → Name. */
export function uebungText(z, namen) {
  if (z.geloescht && z.runden > 1) return z.runden + " Übungen";
  const allein = z.runden === 1;
  return [namen[z.modus] || z.modus, !allein && z.runden + " Runden", z.gesamt > 0 && z.richtig + " von " + z.gesamt + " richtig",
    allein && z.punkte > 0 && anzahl(z.punkte, "Punkt", "Punkte"), allein && zeitLang(z.dauer)].filter(Boolean).join(", ");
}
