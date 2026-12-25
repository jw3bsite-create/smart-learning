/*
 * Die Form der Daten (22.12.2026): was in welchem Feld stehen darf.
 *
 * Alles, was von außen kommt — Sicherungsdatei, anderes Gerät, Erscheinungs-
 * bild —, geht hier durch, ehe es in den Bestand gelangt. Der Rest der App
 * darf sich dann darauf verlassen, dass ein Titel ein Text ist und ein Termin
 * eine Zahl. Ohne das genügte ein einziger falscher Wert in einer Datei, und
 * die Seiten, die ihn lesen, gingen nicht mehr auf.
 *
 * Drei Grundsätze:
 *   - Richtiges bleibt unberührt: Passt ein Eintrag, kommt genau er zurück.
 *   - Repariert wird das Feld, nie der Eintrag verworfen.
 *   - Unbekannte Felder bleiben (eine neuere Fassung kann sie brauchen),
 *     solange sie schlichte Daten sind.
 */

import { AUSSEHEN_FORM } from "./aussehen.js";
import { KARTENARTEN } from "./model.js";

/** Ein Text darf lang sein, aber nicht den Speicher füllen. */
export const TEXT_MAX = 1_000_000;
const LISTE_MAX = 20_000;
const TIEFE_MAX = 12;
const VERBOTEN = new Set(["__proto__", "constructor", "prototype"]);

/* Eine Regel bekommt den Wert und gibt den richtigen zurück. Ist nichts zu
   ändern, dieselbe Referenz — daran erkennt `inForm`, dass alles passt. */
const FEHLT = Symbol("fehlt");
const istObjekt = (w) => Boolean(w) && typeof w === "object" && !Array.isArray(w);

const text = (sonst = "") => (w) => {
  if (typeof w === "string") return w.length > TEXT_MAX ? w.slice(0, TEXT_MAX) : w;
  if (typeof w === "number" && Number.isFinite(w)) return String(w);
  return sonst;
};
/** Wie `text`, aber leer heißt null. */
const kennung = (w) => (w === null || w === undefined ? w : typeof w === "string" && w.length <= 400 ? w : null);
const zahl = (sonst = 0, von = -Infinity, bis = Infinity) => (w) => {
  const n = typeof w === "string" && w.trim() !== "" ? Number(w) : w;
  if (typeof n !== "number" || !Number.isFinite(n)) return sonst;
  return n < von ? von : n > bis ? bis : n;
};
const oderNull = (regel) => (w) => (w === null || w === undefined ? w : regel(w));
const janein = (w) => (typeof w === "boolean" ? w : Boolean(w) && w !== "false");
const eines = (menge, sonst) => (w) => (menge.has(w) ? w : sonst);

const liste = (regel) => (w) => {
  if (!Array.isArray(w)) return [];
  let anders = w.length > LISTE_MAX;
  const raus = [];
  for (const x of anders ? w.slice(0, LISTE_MAX) : w) {
    const y = regel(x);
    if (y === FEHLT) { anders = true; continue; }
    if (y !== x) anders = true;
    raus.push(y);
  }
  return anders ? raus : w;
};
/** Teil einer Liste, der ohne seine Pflichtfelder keinen Sinn ergibt. */
const teil = (felder) => (w) => (istObjekt(w) ? satzRichten(w, felder) : FEHLT);
const textTeil = (w) => { const t = text(FEHLT)(w); return t; };
const verzeichnisVon = (regel) => (w) => {
  if (!istObjekt(w)) return {};
  let anders = false;
  const raus = {};
  for (const [k, x] of Object.entries(w)) {
    const y = VERBOTEN.has(k) ? FEHLT : regel(x);
    if (y === FEHLT) { anders = true; continue; }
    if (y !== x) anders = true;
    raus[k] = y;
  }
  return anders ? raus : w;
};

/** Schlichte Daten: nichts Gefährliches im Namen, nicht endlos tief. */
function schlicht(w, tiefe = 0) {
  if (typeof w === "string") return w.length > TEXT_MAX ? w.slice(0, TEXT_MAX) : w;
  if (typeof w === "number") return Number.isFinite(w) ? w : null;
  if (w === null || w === undefined || typeof w === "boolean") return w;
  if (typeof w !== "object" || tiefe > TIEFE_MAX) return null;
  if (Array.isArray(w)) {
    let anders = false;
    const raus = w.map((x) => { const y = schlicht(x, tiefe + 1); if (y !== x) anders = true; return y; });
    return anders ? raus : w;
  }
  return verzeichnisVon((x) => schlicht(x, tiefe + 1))(w);
}

function satzRichten(satz, felder) {
  let raus = satz;
  const setze = (k, w) => {
    if (raus === satz) raus = { ...satz };
    if (w === FEHLT) delete raus[k]; else raus[k] = w;
  };
  for (const k of Object.keys(satz)) {
    if (VERBOTEN.has(k)) { setze(k, FEHLT); continue; }
    const regel = felder[k];
    const w = satz[k];
    /* Fehlt der Inhalt eines Felds, gilt überall der Normalfall. */
    if (w === undefined) continue;
    const neu = regel ? regel(w) : schlicht(w);
    if (neu !== w && !(Number.isNaN(neu) && Number.isNaN(w))) setze(k, neu);
  }
  for (const k of felder[PFLICHT] || [])
    if (raus[k] === undefined || raus[k] === null) setze(k, felder[k](undefined));
  return raus;
}

const PFLICHT = Symbol("pflicht");
const mit = (pflicht, felder) => ({ ...felder, [PFLICHT]: pflicht });

const zeit = zahl(0, 0, 8.64e15);
const zeitOderNull = oderNull((w) => { const n = zahl(NaN, 0, 8.64e15)(w); return Number.isNaN(n) ? null : n; });
const ZAHL_OFFEN = oderNull((w) => { const n = zahl(NaN)(w); return Number.isNaN(n) ? null : n; });
const FARBE = /^#[0-9a-f]{3,8}$/i;
const farbe = (w) => (w === null || w === undefined || (typeof w === "string" && (FARBE.test(w) || /^[a-z-]{1,30}$/i.test(w)
  || /^var\(--[a-z0-9-]{1,40}\)$/i.test(w))) ? w : null);
/** Ein Verweis auf ein Bild. Alles außer einer Kennung ist keiner. */
const bild = kennung;
const richtungen = (w) => {
  const l = liste((x) => (typeof x === "string" && /^(td|dt|c\d{1,3})$/.test(x) ? x : FEHLT))(w);
  return l.length ? l : ["td"];
};
/* Die Zeiten je Feld (core/feldzeit.js) und die Spur (core/lernstand.js) sind
   Rechengrößen: Stimmt daran etwas nicht, gelten sie gar nicht. */
const feldzeit = (w) => (istObjekt(w) && Number.isFinite(w.stand) && (w.felder === undefined || istObjekt(w.felder))
  ? satzRichten(w, { stand: zeit, sonst: zeit, felder: verzeichnisVon(zeit) }) : null);
const verwaltung = { id: kennung, updatedAt: zeit, createdAt: zeit, deleted: janein, beispiel: janein,
  geloescht: zeitOderNull, endgueltig: zeitOderNull, feldzeit };

const MASKE = teil(mit(["x", "y", "b", "h"], { id: kennung, x: zahl(0, 0, 1), y: zahl(0, 0, 1), b: zahl(0, 0, 1), h: zahl(0, 0, 1) }));
const RICHTUNGSSTAND = (w) => (istObjekt(w) ? satzRichten(w, mit(["box", "due"], {
  box: zahl(0, 0, 100), ease: zahl(2.5, 0, 100), interval: zahl(0, 0, 1e9), due: zeit,
  reps: zahl(0, 0, 1e9), lapses: zahl(0, 0, 1e9), correct: zahl(0, 0, 1e9), wrong: zahl(0, 0, 1e9),
})) : { box: 0, ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0, correct: 0, wrong: 0 });
const notenart = eines(new Set(["schriftlich", "muendlich", "praktisch"]), "schriftlich");
const punkte = oderNull((w) => (w === "" ? null : ((n) => (Number.isNaN(n) ? null : n))(zahl(NaN, 0, 15)(w))));
const gewicht = zahl(1, 0, 1000);

const KLAUSUR = teil(mit(["id", "name", "ordnerIds", "stapelIds"], { id: text(), name: text("Klausur"),
  datum: zeitOderNull, ordnerIds: liste(textTeil), stapelIds: liste(textTeil) }));
const LEISTUNG = teil(mit(["id", "art"], { id: text(), art: notenart, punkte, gewicht, sorte: kennung, was: text(), zeit }));

/** Ablage → Felder. Was hier nicht steht, wird nur auf schlichte Daten geprüft. */
export const FORMEN = {
  folders: mit(["name"], { ...verwaltung, name: text("Ordner"), parentId: kennung, subjectId: kennung, color: farbe }),
  sets: mit(["title"], {
    ...verwaltung, title: text("Ohne Titel"), description: text(), folderId: kennung, subjectId: kennung,
    termLang: text("de"), defLang: text("de"), termLabel: text("Begriff"), defLabel: text("Erklärung"),
    richtungen: oderNull(richtungen),
    ruht: oderNull((w) => (istObjekt(w) ? satzRichten(w, mit(["seit"], { seit: zeit, tage: zahl(14, 0, 3650) })) : null)),
    abschnitte: oderNull(liste(teil(mit(["id", "titel"], { id: text(), titel: text() })))),
  }),
  cards: mit(["term", "definition", "order"], {
    ...verwaltung, setId: kennung, term: text(), definition: text(), hint: text(), quelle: text(),
    termImage: bild, defImage: bild, termImageOriginal: bild, defImageOriginal: bild,
    starred: janein, nichtRelevant: janein, order: zahl(0), abschnitt: kennung, pflicht: oderNull(text()),
    zweck: eines(new Set(["abi", "klausur", null, undefined]), null), zweckKlausur: kennung,
    wartet: oderNull((w) => (istObjekt(w) ? satzRichten(w, { seit: zeit, woher: text() }) : w ? { seit: 0, woher: "" } : null)),
    art: (w) => (w === null || w === undefined || (typeof w === "string" && Object.hasOwn(KARTENARTEN, w)) ? w : "frei"),
    schritte: oderNull(liste((s) => (typeof s === "string" ? { frage: "", antwort: s }
      : teil(mit(["frage", "antwort"], { frage: text(), antwort: text() }))(s)))),
    operator: oderNull(text()), minuten: oderNull(zahl(0, 0, 10000)), created_by: kennung,
    masken: oderNull(verzeichnisVon(liste(MASKE))),
    diagramm: oderNull((w) => (istObjekt(w) ? satzRichten(w, { maske: kennung, nummer: zahl(1, 0, 1000) }) : null)),
  }),
  progress: mit(["td", "dt"], { ...verwaltung, cardId: kennung, setId: kennung, td: RICHTUNGSSTAND, dt: RICHTUNGSSTAND,
    seen: zahl(0, 0, 1e9), lastSeen: zeit }),
  subjects: mit(["name", "richtungen"], {
    ...verwaltung, name: text("Fach"), farbe, zielRetention: zahl(0.9, 0.7, 0.99), maximalTage: zahl(3650, 1, 36500),
    pruefungsdatum: zeitOderNull, neuProTag: zahl(15, 0, 9999), richtungen, prioritaet: zahl(2, 1, 3),
    reihenfolge: ZAHL_OFFEN,
    klausuren: oderNull(liste(KLAUSUR)), klausurenWeg: oderNull(verzeichnisVon(zeit)), vereintMit: kennung, geloeschtMit: oderNull(liste(textTeil)),
    heimgekehrt: oderNull(verzeichnisVon(KLAUSUR)), frueher: oderNull(liste(textTeil)),
  }),
  cardstates: mit(["due", "stability", "difficulty", "reps", "lapses", "state"], {
    ...verwaltung, cardId: kennung, richtung: text("td"), setId: kennung, subjectId: kennung,
    due: zeit, stability: zahl(0, 0, 36500), difficulty: zahl(0, 0, 10), elapsed_days: zahl(0, 0, 1e6),
    scheduled_days: zahl(0, 0, 1e6), learning_steps: zahl(0, 0, 1000), reps: zahl(0, 0, 1e9), lapses: zahl(0, 0, 1e9),
    state: eines(new Set([0, 1, 2, 3]), 0), last_review: zeitOderNull, aufschlag: ZAHL_OFFEN, gesperrt: janein,
    nochmalGesamt: zahl(0, 0, 1e9), nochmalZaehler: zahl(0, 0, 1e9), lapsesFreigabe: zahl(0, 0, 1e9), eingefuehrt: zeitOderNull,
  }),
  reviews: mit(["zeit", "richtung"], {
    ...verwaltung, cardId: kennung, richtung: text("td"), setId: kennung, subjectId: kennung, zeit,
    bewertung: oderNull(zahl(0, 0, 4)), antwortzeit: zahl(0, 0, 1e10), erinnerungszeit: oderNull(zahl(0, 0, 1e10)),
    konfidenz: ZAHL_OFFEN, flag: text("normal"), modus: text("abrufen"), fassung: zahl(1, 0, 1000),
    massnahmen: oderNull(liste(textTeil)),
  }),
  drafts: mit(["term", "eigene"], { ...verwaltung, setId: kennung, term: text(), quelle: text(), vorschlag: text(),
    eigene: text(), termImage: bild, gesehen: janein, herkunft: text("ki_vorderseite") }),
  explanations: mit(["thema", "fassungen", "offeneLuecken", "runden"], {
    ...verwaltung, themaId: kennung, thema: text("Ohne Thema"), subjectId: kennung, setId: kennung,
    fassungen: liste(teil(mit(["text", "zeit"], { text: text(), zeit, lueckenZahl: oderNull(zahl(0, 0, 1e6)) }))),
    offeneLuecken: liste(teil({ art: text(), stelle: text(), frage: text() })), runden: zahl(0, 0, 1e6), erledigt: janein,
  }),
  exams: mit(["titel", "kriterien", "text"], {
    ...verwaltung, subjectId: kennung, titel: text("Prüfung"), aufgabe: text(), kriterien: liste(textTeil),
    minuten: zahl(0, 0, 10000), hilfsmittelfrei: janein, text: text(), begonnen: zeit, abgegeben: zeit,
    gebrauchteZeit: zahl(0, 0, 1e10), zeit, selbstpruefung: verzeichnisVon(textTeil),
    ergebnis: oderNull(liste(teil(mit(["kriterium", "stand"], { kriterium: text(), stand: text(), stelle: oderNull(text()) })))),
  }),
  noten: mit(["halbjahr", "fach", "leistungen"], {
    ...verwaltung, halbjahr: text(), fach: text("Fach"), subjectId: kennung, endpunkte: punkte, eingeklammert: janein,
    leistungen: liste(LEISTUNG),
    artGewicht: oderNull((w) => (istObjekt(w) ? satzRichten(w, { schriftlich: gewicht, muendlich: gewicht, praktisch: gewicht }) : null)),
    artGewichtEigen: janein,
    sorten: oderNull(liste(teil(mit(["id", "name", "art"], { id: text(), name: text(), art: notenart, gewicht })))),
    ausstehend: oderNull((w) => (istObjekt(w) ? satzRichten(w, { anzahl: zahl(0, 0, 100), sorte: kennung }) : null)),
    entfernt: oderNull(verzeichnisVon(zeit)), vereintMit: kennung, geloeschtMit: oderNull(liste(textTeil)),
    heimgekehrt: oderNull(verzeichnisVon(LEISTUNG)), kurz: oderNull(text()),
  }),
  lernzeit: mit(["beginn", "ende"], { ...verwaltung, art: text("lernen"), bereich: text(), setId: kennung, subjectId: kennung,
    beginn: zeit, ende: zeit, sekunden: zahl(0, 0, 1e7), tag: text() }),
  sessions: mit(["zeit"], { ...verwaltung, setId: kennung, modus: text(), zeit, tag: text(), gesamt: zahl(0, 0, 1e7),
    richtig: zahl(0, 0, 1e7), dauer: zahl(0, 0, 1e10), punkte: ZAHL_OFFEN }),
  stellen: mit(["zeit"], { ...verwaltung, zeit, inhalt: (w) => (istObjekt(w) ? schlicht(w) : null) }),
};

/** Ein Eintrag in seiner Form. Passt er schon, kommt genau er zurück. */
export function inForm(ablage, satz) {
  if (!istObjekt(satz)) return satz;
  return satzRichten(satz, FORMEN[ablage] || {});
}

/* ===================================================================== */
/*  Einstellungen und Aussehen                                           */
/* ===================================================================== */

/** FSRS-Parameter: 17 bis 21 endliche Zahlen, sonst gelten die Vorgaben. */
const planer = (w) => (istObjekt(w) && Array.isArray(w.w) && w.w.length >= 17 && w.w.length <= 21
  && w.w.every((x) => typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= 1000) ? schlicht(w) : null);

/**
 * Einstellungen aus einer Datei. `vorgaben` sagt, von welcher Art ein Wert
 * sein muss: Weicht er davon ab, gilt die Vorgabe.
 */
export function einstellungenInForm(aus, vorgaben = {}) {
  if (!istObjekt(aus)) return {};
  const raus = {};
  for (const [k, w] of Object.entries(aus)) {
    if (VERBOTEN.has(k) || w === undefined) continue;
    if (Object.hasOwn(AUSSEHEN_FORM, k)) raus[k] = AUSSEHEN_FORM[k](w);
    else if (k === "planerParameter") raus[k] = planer(w);
    else if (k === "massnahmenSeit") raus[k] = verzeichnisVon((x) => (typeof x === "number" && Number.isFinite(x) ? x : FEHLT))(w);
    else {
      const soll = vorgaben[k];
      const passt = soll === undefined || soll === null || w === null
        || (typeof w === typeof soll && Array.isArray(w) === Array.isArray(soll) && !(typeof w === "number" && !Number.isFinite(w)));
      raus[k] = passt ? schlicht(w) : soll;
    }
  }
  return raus;
}
