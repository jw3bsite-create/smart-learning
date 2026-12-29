/*
 * Speicher der App: IndexedDB.
 *
 * Warum nicht localStorage — dort fasst ein Browser je nach Hersteller nur
 * wenige Megabyte, und schon ein paar abfotografierte Vokabellisten sprengen
 * das. IndexedDB kennt diese Grenze nicht und nimmt auch Bilddateien roh auf.
 *
 * Jeder Datensatz trägt `updatedAt` (Zeitpunkt der letzten Änderung) und darf
 * `deleted: true` tragen. Gelöschtes wird also nicht sofort entfernt, sondern
 * als Grabstein behalten — sonst käme es beim Abgleich mit der Wolke von einem
 * anderen Gerät wieder zurück.
 *
 * Was zusammengehört, wird in einem Zug geschrieben (`schreibeMehrere`):
 * Eine Antwort und der neue Termin, eine verschobene Karte und ihr Lernstand.
 * Ein Zug gelingt ganz oder gar nicht — bricht er ab, bleibt der alte Stand.
 */

/*
 * Die Namen der Datenbanken bleiben, was sie waren, auch nachdem die App
 * umbenannt wurde. Sie sind kein Titel, sondern eine Adresse: Ein Browser
 * findet die abgelegten Daten allein unter diesem Namen wieder. Ein neuer Name
 * hiesse eine neue, leere Datenbank — und die alte laege unerreichbar daneben.
 */
import { stempeln, zusammenfuehren, inhaltGleich, gleich } from "./feldzeit.js";
import { KONTO_SCHLUESSEL, gleichesKonto, kopieSichtbar } from "./konto.js";

const DB_NAME = "karteikasten";
const SICHERUNG_DB = "karteikasten-sicherung";
const VERSION = 8;

/** So viele automatische Sicherungen bleiben liegen; ältere werden weggeräumt. */
const SICHERUNGEN_HOECHSTENS = 8;
const TAEGLICH_HOECHSTENS = 7;     // tägliche Kopien (core/tagessicherung.js)
const GRABSTEIN_FRIST = 60 * 24 * 3600 * 1000;

/**
 * Alle Ablagen und ihre Verzeichnisse.
 *
 * Fassung 1: folders, sets, cards, progress, media, settings, sessions
 * Fassung 2: subjects (Fächer), cardstates (FSRS je Karte und Richtung),
 *            reviews (jede einzelne Antwort — die Historie)
 * Fassung 3: drafts (Kartenentwürfe, die noch auf ihre Rückseite warten),
 *            kilog (Protokoll der Aufrufe an ein Sprachmodell)
 * Fassung 4: explanations (Erklärungen im Feynman-Modus, versioniert)
 * Fassung 5: exams (Prüfungssimulationen samt Kriterienraster)
 * Fassung 6: noten (Punkte der Kursstufe, ein Satz je Fach und Halbjahr)
 * Fassung 7: lernzeit (Zeitbloecke: wie lange gelernt, wie lange erstellt)
 * Fassung 8: stellen (wo man in einem Stapel oder einer Runde steht),
 *            ausgang (was noch zur Cloud muss), ueberholt (unterlegene
 *            Fassungen nach einem Abgleich)
 *
 * Diese Fassung betrifft nur den Aufbau der Ablagen. Änderungen an der Form
 * der Einträge selbst regelt core/migrationen.js.
 */
const SCHEMA = {
  folders: { keyPath: "id", indexes: { parent: "parentId" } },
  sets: { keyPath: "id", indexes: { folder: "folderId" } },
  cards: { keyPath: "id", indexes: { set: "setId" } },
  progress: { keyPath: "id", indexes: { set: "setId" } },
  media: { keyPath: "id", indexes: {} },
  settings: { keyPath: "key", indexes: {} },
  sessions: { keyPath: "id", indexes: { set: "setId" } },
  subjects: { keyPath: "id", indexes: {} },
  cardstates: { keyPath: "id", indexes: { karte: "cardId", fach: "subjectId", stapel: "setId" } },
  reviews: { keyPath: "id", indexes: { karte: "cardId", fach: "subjectId", zeit: "zeit" } },
  drafts: { keyPath: "id", indexes: { stapel: "setId" } },
  kilog: { keyPath: "id", indexes: { zeit: "zeit" } },
  explanations: { keyPath: "id", indexes: { thema: "themaId", fach: "subjectId" } },
  exams: { keyPath: "id", indexes: { fach: "subjectId", zeit: "zeit" } },
  noten: { keyPath: "id", indexes: { halbjahr: "halbjahr", fach: "subjectId" } },
  lernzeit: { keyPath: "id", indexes: { tag: "tag", fach: "subjectId" } },
  stellen: { keyPath: "id", indexes: {} },
  ausgang: { keyPath: "id", indexes: {} },
  ueberholt: { keyPath: "id", indexes: { zeit: "zeit" } },
};

export const STORES = Object.keys(SCHEMA);
/**
 * Ablagen, die mit der Wolke abgeglichen werden.
 * `reviews` ist nur-anhängend — dort kann es keinen Streit zweier Geräte geben.
 * `kilog` bleibt bewusst auf dem Gerät: Es ist ein Protokoll, kein Bestand.
 * `ausgang` und `ueberholt` gehören zum Abgleich dieses Geräts.
 */
export const SYNCED = ["folders", "sets", "cards", "progress", "subjects",
  "cardstates", "reviews", "drafts", "explanations", "exams", "noten", "lernzeit", "stellen"];
const IST_SYNCED = new Set(SYNCED);

/**
 * Wie die Ablagen in einer Sicherungsdatei heissen.
 *
 * Diese Liste steht hier und nicht dort, wo gesichert wird, weil sie an drei
 * Stellen gebraucht wird: beim Schreiben der Sicherung, beim Einlesen und in
 * der Auffanglinie. Dreimal dieselbe Liste von Hand zu fuehren ist genau die
 * Art Buchhaltung, die stillschweigend auseinanderlaeuft — als die Ablage
 * `noten` dazukam, fehlte sie prompt in allen dreien, und eine Sicherung
 * haette die Punkte kommentarlos nicht enthalten.
 *
 * `sitzungen` fehlte bis Fassung 8 der Sicherungsdatei; ältere Dateien haben
 * das Feld nicht, und das ist in Ordnung.
 *
 * Die Namen sind Teil des Dateiformats und duerfen sich nicht mehr aendern.
 */
export const SICHERUNG_FELDER = {
  folders: "ordner",
  sets: "stapel",
  cards: "karten",
  progress: "staende",
  subjects: "faecher",
  cardstates: "zustaende",
  reviews: "reviews",
  drafts: "entwuerfe",
  explanations: "erklaerungen",
  exams: "pruefungen",
  noten: "notenfaecher",
  lernzeit: "lernzeiten",
  sessions: "sitzungen",
  stellen: "stellen",
};

/* ------------------------------ Meldungen ------------------------------ */

/*
 * Zwei Lagen, die nur die Datenbank bemerkt und die Oberfläche doch zeigen
 * muss:
 *
 *   "blockiert"    Eine neue Fassung will den Speicher umbauen, aber ein
 *                  anderer Reiter hält ihn noch offen. Ohne Meldung stünde
 *                  „wird geöffnet …" für immer da.
 *   "neueFassung"  Umgekehrt: Dieser Reiter ist der alte. Er gibt den
 *                  Speicher frei und bittet ums Neuladen.
 */
const beobachter = new Set();
export function beobachte(fn) {
  beobachter.add(fn);
  return () => beobachter.delete(fn);
}
function melde(art) {
  for (const fn of beobachter) { try { fn(art); } catch (e) { /* weiter */ } }
}

/* ------------------------------ Öffnen --------------------------------- */

let dbPromise = null;
let verbunden = null;          // die Verbindung hinter dbPromise

/* Safari schließt die Verbindung, wenn die App länger im Hintergrund lag
   („Connection to Indexed Database server lost“). Vorher blieb sie trotzdem
   gemerkt, und bis zum Neuladen misslang jedes Speichern (23.12.2026). */
function vergessen(verbindung) {
  if (verbunden === verbindung) { verbunden = null; dbPromise = null; }
}
const verloren = (e) => e?.name === "InvalidStateError"
  || /connection|server lost|closing|closed/i.test(String(e?.message || ""));

/** Mit der Verbindung arbeiten; ist sie weg, einmal mit einer neuen, falls `darf`. */
async function mitVerbindung(arbeit, darf = () => true) {
  const verbindung = await openDb();
  try { return await arbeit(verbindung); } catch (e) {
    if (!verloren(e)) throw e;
    vergessen(verbindung);
    if (!darf()) throw e;
    return arbeit(await openDb());
  }
}

function oeffneRoh(name, version, aufUpgrade) {
  return new Promise((fertig, schief) => {
    const req = version ? indexedDB.open(name, version) : indexedDB.open(name);
    if (aufUpgrade) req.onupgradeneeded = () => aufUpgrade(req);
    req.onblocked = () => melde("blockiert");
    req.onsuccess = () => fertig(req.result);
    req.onerror = () => schief(req.error);
  });
}

function oeffneSicherungsDb() {
  return oeffneRoh(SICHERUNG_DB, 1, (req) => {
    if (!req.result.objectStoreNames.contains("stand"))
      req.result.createObjectStore("stand", { keyPath: "id" });
  });
}

/** Alle Einträge der genannten Ablagen einer offenen Datenbank, in einem Zug. */
function allesLesen(verbindung, namen, ab = {}) {
  const daten = {};
  if (!namen.length) return Promise.resolve(daten);
  return new Promise((fertig, schief) => {
    const t = verbindung.transaction(namen, "readonly");
    for (const name of namen) {
      const ablage = t.objectStore(name);
      const req = ab[name] ? ablage.index("zeit").getAll(IDBKeyRange.lowerBound(ab[name])) : ablage.getAll();
      req.onsuccess = () => { daten[name] = req.result || []; };
    }
    t.oncomplete = () => fertig(daten);
    t.onerror = () => schief(t.error);
    t.onabort = () => schief(t.error);
  });
}

/* Schlüssel stehen in keiner Kopie; wer sie ersetzt oder löscht, will sie los sein. */
const ohneSchluessel = (settings) => settings.filter((s) => !["wolke", "kurzbefehl"].includes(s.key))
  .map((s) => (s.key === "ki" && s.value?.schluessel ? { ...s, value: { ...s.value, schluessel: "" } } : s));
const mitSchluessel = (settings) => settings.some((s) => s.key === "wolke" || s.key === "kurzbefehl" || (s.key === "ki" && s.value?.schluessel));

const kontoAus = (settings) => (settings || []).find((s) => s.key === KONTO_SCHLUESSEL)?.value || null;
/* Jede Kopie trägt mit den Einstellungen auch das Konto, dem das Gerät gehörte. */
const besitzer = (kopie) => kopie.konto || kontoAus(kopie.daten?.settings);

/**
 * Legt eine vollständige Kopie in eine zweite Datenbank — vor jeder
 * Umstellung, vor dem Einlesen einer Sicherung. Bilder bleiben außen vor,
 * sie sind groß und werden dabei nicht angefasst.
 *
 * Die zweite Datenbank liegt im selben Browser. Gegen einen Browser, der
 * aufräumt, hilft sie nicht (dafür gibt es die Sicherungsdatei), wohl aber
 * gegen eine Umstellung, die schiefgeht.
 */
async function kopieAblegen(verbindung, grund, vonFassung = VERSION, mehr = {}) {
  const namen = [...verbindung.objectStoreNames]
    .filter((n) => !["media", "ausgang"].includes(n) && (n !== "ueberholt" || grund === "kontowechsel"));
  const daten = await allesLesen(verbindung, namen);
  const konto = kontoAus(daten.settings);
  if (daten.settings) daten.settings = ohneSchluessel(daten.settings);
  const sicherung = await oeffneSicherungsDb();
  try {
    await new Promise((fertig, schief) => {
      const t = sicherung.transaction("stand", "readwrite");
      const ablage = t.objectStore("stand");
      const zeit = Date.now();
      ablage.put({
        // Auf die Tausendstel genau und mit Zufallsteil: Zwei Kopien in
        // derselben Sekunde überschrieben sich sonst.
        id: "v" + vonFassung + "-" + new Date(zeit).toISOString().slice(0, 23) + "-" + grund
          + "-" + Math.random().toString(36).slice(2, 6),
        vonFassung, nachFassung: VERSION, grund, zeit, daten, ...mehr,
      });
      // Nur die jüngsten behalten, sonst wächst die zweite Datenbank mit
      // jeder Umstellung um den ganzen Bestand. Die täglichen Kopien zählen
      // für sich: Sieben Tage davon sollen keine Kopie vor einem Umbau
      // verdrängen. Und keine die eines anderen Kontos: Für das ist sie
      // vielleicht die einzige.
      const alle = ablage.getAll();
      alle.onsuccess = () => {
        for (const k of alle.result || []) if (mitSchluessel(k.daten?.settings || [])) {   // aus der Zeit davor
          k.daten.settings = ohneSchluessel(k.daten.settings);
          ablage.put(k);
        }
        const liste = (alle.result || []).filter((k) => kopieSichtbar(besitzer(k), konto))
          .sort((a, b) => (b.zeit || 0) - (a.zeit || 0));
        const taeglich = liste.filter((k) => k.grund === "taeglich");
        const sonst = liste.filter((k) => k.grund !== "taeglich");
        for (const alt of [...taeglich.slice(TAEGLICH_HOECHSTENS), ...sonst.slice(SICHERUNGEN_HOECHSTENS)])
          ablage.delete(alt.id);
      };
      t.oncomplete = () => fertig();
      t.onerror = () => schief(t.error);
      t.onabort = () => schief(t.error);
    });
  } finally {
    sicherung.close();
  }
}

/** Welche Fassung liegt gerade vor? 0, wenn es die Datenbank noch nicht gibt. */
async function vorhandeneFassung() {
  if (indexedDB.databases) {
    const liste = await indexedDB.databases().catch(() => []);
    const treffer = (liste || []).find((d) => d.name === DB_NAME);
    return treffer ? treffer.version || 0 : 0;
  }
  // Ältere Browser kennen databases() nicht: einmal öffnen und nachsehen.
  return new Promise((fertig) => {
    const req = indexedDB.open(DB_NAME);
    req.onsuccess = () => { const v = req.result.version; req.result.close(); fertig(v); };
    req.onerror = () => fertig(0);
  });
}

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    const fassung = await vorhandeneFassung();
    if (fassung > 0 && fassung < VERSION) {
      try {
        const alt = await oeffneRoh(DB_NAME);
        try { await kopieAblegen(alt, "umbau", fassung); } finally { alt.close(); }
      } catch (e) {
        console.warn("Sicherung vor dem Umbau misslungen:", e);
      }
    }
    const verbindung = await oeffneRoh(DB_NAME, VERSION, (req) => {
      const d = req.result;
      for (const [name, def] of Object.entries(SCHEMA)) {
        const store = d.objectStoreNames.contains(name)
          ? req.transaction.objectStore(name)
          : d.createObjectStore(name, { keyPath: def.keyPath });
        for (const [idx, feld] of Object.entries(def.indexes))
          if (!store.indexNames.contains(idx)) store.createIndex(idx, feld);
      }
    });
    await ausgangEinlesen(verbindung);
    // Eine neuere Fassung in einem anderen Reiter will umbauen: freigeben.
    verbindung.onversionchange = () => {
      verbindung.close();
      dbPromise = null;
      melde("neueFassung");
    };
    /* Der Browser hat sie von sich aus geschlossen (`verloren`, unten). */
    verbindung.onclose = () => vergessen(verbindung);
    verbunden = verbindung;
    return verbindung;
  })();
  // Ein misslungenes Öffnen soll beim nächsten Versuch neu probiert werden.
  dbPromise.catch(() => { dbPromise = null; });
  return dbPromise;
}

/** Nur für Prüfungen: Verbindung schließen und vergessen. */
export async function _zuruecksetzen() {
  if (dbPromise) {
    try { (await dbPromise).close(); } catch (e) { /* egal */ }
  }
  dbPromise = null;
  ausgang = new Map();
}

/* ------------------------- Sicherungen im Browser ----------------------- */

/** Eine Kopie des jetzigen Bestands in die zweite Datenbank legen; `mehr` kommt dazu. */
export async function sicherungAnlegen(grund = "hand", mehr = {}) {
  await mitVerbindung((d) => kopieAblegen(d, grund, VERSION, mehr));
}

async function kopienLesen() {
  const d = await oeffneSicherungsDb();
  try { return (await allesLesen(d, ["stand"])).stand; } finally { d.close(); }
}

/**
 * Ein anderes Konto übernimmt das Gerät: Kopien ohne Angabe gehören dem
 * bisherigen, oder, wenn niemand vermerkt war, jedenfalls nicht dem neuen.
 */
export async function kopienZuordnen(bisher, neu) {
  const konto = bisher?.id ? bisher : { id: null, ausser: neu };
  const ohne = (await kopienLesen()).filter((k) => !besitzer(k));
  if (!ohne.length) return;
  const d = await oeffneSicherungsDb();
  try {
    await new Promise((fertig, schief) => {
      const t = d.transaction("stand", "readwrite");
      for (const k of ohne) t.objectStore("stand").put({ ...k, konto });
      t.oncomplete = () => fertig(); t.onerror = () => schief(t.error); t.onabort = () => schief(t.error);
    });
  } finally { d.close(); }
}

/** Was dieses Konto hier zurückließ, als ein anderes das Gerät übernahm; `passt`: noch dieselbe Form. */
export async function wechselkopie(konto) {
  const [k] = (await kopienLesen()).filter((x) => x.grund === "kontowechsel" && gleichesKonto(besitzer(x), konto))
    .sort((a, b) => b.zeit - a.zeit);
  if (!k) return null;
  const wert = (s) => k.daten.settings.find((x) => x.key === s)?.value ?? null;
  return { daten: k.daten, merker: k.merker || {}, wert,
    passt: k.vonFassung === VERSION && wert("datenFassung") === await getSetting("datenFassung", null) };
}

/** Die abgelegten Kopien, die zum Konto dieses Geräts gehören (`kopieSichtbar`). */
export async function sicherungen() {
  try {
    const konto = await getSetting(KONTO_SCHLUESSEL, null);
    return (await kopienLesen()).filter((k) => kopieSichtbar(besitzer(k), konto)).map(({ id, vonFassung, nachFassung, zeit, grund, daten }) => ({
      id, vonFassung, nachFassung, zeit, grund,
      umfang: Object.fromEntries(Object.entries(daten || {}).map(([k, v]) => [k, v.length])),
    })).sort((a, b) => (b.zeit || 0) - (a.zeit || 0));
  } catch (e) {
    return [];
  }
}

/**
 * Eine abgelegte Kopie in der Form einer Sicherungsdatei — zum Zurückholen.
 * Bilder und Aufnahmen sind nicht darin; `ohneMedien` lässt sie beim
 * Ersetzen darum unangetastet.
 */
export async function kopieAlsSicherung(kennung) {
  const d = await oeffneSicherungsDb();
  try {
    const rec = await new Promise((fertig, schief) => {
      const req = d.transaction("stand", "readonly").objectStore("stand").get(kennung);
      req.onsuccess = () => fertig(req.result || null);
      req.onerror = () => schief(req.error);
    });
    if (!rec) return null;
    const datei = { fassung: 8, erzeugt: rec.zeit, ohneMedien: true, bilder: [] };
    for (const [ablage, feld] of Object.entries(SICHERUNG_FELDER))
      if (Array.isArray(rec.daten?.[ablage])) datei[feld] = rec.daten[ablage];
    const e = (rec.daten?.settings || []).find((s) => s.key === "einstellungen");
    if (e) datei.einstellungen = e.value;
    datei.datenFassung = (rec.daten?.settings || []).find((s) => s.key === "datenFassung")?.value || 0;
    return datei;
  } finally {
    d.close();
  }
}

/* ------------------------------ Zugriffe -------------------------------- */

/**
 * Ein Zug über eine oder mehrere Ablagen.
 * `fn` bekommt die Ablage (bei einem Namen) oder ein Verzeichnis Name → Ablage.
 * `abwarten`: `fn` stellt nach dem Lesen noch Aufträge; der Zug schließt dann
 * von selbst, wenn keiner mehr kommt.
 * `nochmal`: `fn` darf nach einer verlorenen Verbindung ein zweites Mal laufen;
 * beim Lesen gilt das immer.
 */
function tx(ablagen, mode, fn, { abwarten = false, nochmal = mode === "readonly" } = {}) {
  const namen = Array.isArray(ablagen) ? ablagen : [ablagen];
  let begonnen = false;
  return mitVerbindung((d) => new Promise((resolve, reject) => {
    let t;
    try { t = d.transaction(namen, mode); begonnen = true; } catch (e) { reject(e); return; }
    let zurueck;
    try {
      const ablageVon = Object.fromEntries(namen.map((n) => [n, t.objectStore(n)]));
      zurueck = fn(Array.isArray(ablagen) ? ablageVon : ablageVon[ablagen], t);
    } catch (e) {
      try { t.abort(); } catch (e2) { /* schon zu */ }
      reject(e);
      return;
    }
    /* Ausdrücklich abschließen: Alle Aufträge sind gestellt. Ohne das wartet
       der Browser, ob noch etwas kommt — und wird die Seite in diesem Moment
       verlassen oder neu geladen, verwirft er den ganzen Zug. Genau das
       geschah mit dem zuletzt Getippten beim Wegwischen der App. */
    if (mode === "readwrite" && !abwarten && typeof t.commit === "function") {
      try { t.commit(); } catch (e) { /* ältere Browser: schließt von selbst */ }
    }
    t.oncomplete = () => resolve(zurueck && "result" in zurueck ? zurueck.result : undefined);
    /* Oft ist `t.error` hier noch leer, dann steht der Grund am Auftrag, der scheiterte. */
    t.onerror = (e) => reject(t.error || e.target?.error || new Error("Das Speichern ist gescheitert."));
    t.onabort = () => reject(t.error || new Error("Der Speichervorgang wurde abgebrochen."));
  }), () => !begonnen || nochmal);
}

/* ------------------------------ Bild und Ton ------------------------------ */

/*
 * Safari legt im privaten Fenster keine Dateien (Blob) in die Datenbank. Lehnt
 * ein Browser sie ab, stehen dort ihre Bytes, und beim Lesen wird wieder eine
 * Datei daraus: Alle übrigen Stellen kennen nur `blob`.
 */
let dateienGehen = true;
const alsDatei = (r) => { if (!r?.roh) return r; const { roh, ...rest } = r; return { ...rest, blob: new Blob([roh], { type: r.type || "" }) }; };
const ausAblage = (store, liste) => (store === "media" ? liste.map(alsDatei) : liste);
const alsBytes = async (r) => { if (!r?.blob) return r; const { blob, ...rest } = r; return { ...rest, type: r.type || blob.type, roh: await blob.arrayBuffer() }; };

/** Schreibt über `schreiben(eintraege)`, nötigenfalls ein zweites Mal ohne Dateien. */
async function mitDateien(eintraege, schreiben) {
  if (!eintraege.media?.some((r) => r?.blob)) return schreiben(eintraege);
  if (dateienGehen) {
    try { return await schreiben(eintraege); }
    catch (e) { if (e?.name === "QuotaExceededError") throw e; }
  }
  const ergebnis = await schreiben({ ...eintraege, media: await Promise.all(eintraege.media.map(alsBytes)) });
  dateienGehen = false;                          // erst jetzt ist sicher, dass es an ihnen lag
  return ergebnis;
}

/** Alles aus einer Ablage; Grabsteine bleiben standardmäßig außen vor. */
export async function all(store, { mitGeloeschten = false } = {}) {
  const liste = await tx(store, "readonly", (s) => s.getAll());
  const daten = ausAblage(store, liste || []);
  return mitGeloeschten ? daten : daten.filter((d) => !d.deleted);
}

/** Wie viele Einträge eine Ablage hat, ohne sie zu lesen. */
export const anzahl = (store) => tx(store, "readonly", (s) => s.count());

/**
 * Mehrere Ablagen in einem Zug lesen — ein Stand, der zusammenpasst.
 * `ab`: { ablage: Zeitpunkt } liest dort nur, was seitdem geschah.
 */
export async function lesenMehrere(ablagen, { mitGeloeschten = false, ab = {} } = {}) {
  const roh = await mitVerbindung((d) => allesLesen(d, ablagen, ab));
  if (roh.media) roh.media = ausAblage("media", roh.media);
  if (mitGeloeschten) return roh;
  return Object.fromEntries(Object.entries(roh).map(([k, v]) => [k, v.filter((x) => !x.deleted)]));
}

export async function get(store, id) {
  const rec = await tx(store, "readonly", (s) => s.get(id));
  return rec === undefined ? null : ausAblage(store, [rec])[0];
}

export async function put(store, rec) {
  if (IST_SYNCED.has(store) || store === "media") await schreibeMehrere({ [store]: [rec] });
  else await tx(store, "readwrite", (s) => { s.put(rec); });
  return rec;
}

export async function putMany(store, recs) {
  if (!recs.length) return;
  await schreibeMehrere({ [store]: recs });
}

/** Einzelne Einträge nach Kennung: { cards: [id, …] } → { cards: [Satz, …] }. */
export async function holen(kennungen) {
  const namen = Object.keys(kennungen).filter((n) => kennungen[n]?.length);
  const daten = Object.fromEntries(Object.keys(kennungen).map((n) => [n, []]));
  if (!namen.length) return daten;
  await tx(namen, "readonly", (ablagen) => {
    for (const n of namen) daten[n] = [];
    for (const n of namen) for (const id of kennungen[n]) {
      const req = ablagen[n].get(id);
      req.onsuccess = () => { if (req.result) daten[n].push(req.result); };
    }
  });
  return daten;
}

/* ------------------------------ Der Ausgang ------------------------------ */

/*
 * Was noch zur Cloud muss, steht als Liste in der Datenbank (22.12.2026).
 *
 * Vorher entschied die Uhr: Hinaus ging, was jünger war als das letzte
 * Schicken. Eine dazugelegte Sicherung (alte Zeiten) oder eine verstellte
 * Uhr fielen durch dieses Raster und kamen auf dem anderen Gerät nie an.
 * Jetzt entsteht der Vermerk im selben Zug wie die Änderung und verschwindet
 * erst, wenn der Server genau diese Fassung angenommen hat.
 *
 *   { id: "<ablage>|<kennung>", ablage, satz, zeit, grund, gesendet }
 *
 * `grund` ist der Stand vor der ersten noch nicht geschickten Änderung —
 * der letzte, den alle Geräte kennen konnten.
 */
let ausgang = new Map();
/* Ohne Cloud wird kein Ausgang geführt. Wer sie später einrichtet, bekommt
   beim ersten Abgleich eine volle Bestandsaufnahme (core/abgleichlauf.js). */
let ausgangFuehren = false;
const imAusgang = (ablage, id) => ablage + "|" + id;
/* Antworten werden nur angehängt; ein gemeinsamer Stand hülfe dort nichts. */
const OHNE_GRUND = new Set(["reviews", "lernzeit", "stellen"]);

async function ausgangEinlesen(verbindung) {
  const { ausgang: liste, settings } = await allesLesen(verbindung, ["ausgang", "settings"]);
  const wert = (k) => settings.find((s) => s.key === k)?.value;
  ausgangFuehren = Boolean(wert("wolkeKonto") || wert("wolkeGesendet"));
  ausgang = new Map(liste.map((e) => [e.id, e]));
}

function vormerken(ablageAusgang, ablage, id, grund = null) {
  if (!ausgangFuehren) return;
  const kennung = imAusgang(ablage, id);
  const da = ausgang.get(kennung);
  const e = {
    id: kennung, ablage, satz: id, zeit: da?.zeit || Date.now(),
    grund: da ? da.grund : (OHNE_GRUND.has(ablage) ? null : grund), gesendet: 0,
  };
  ausgang.set(kennung, e);
  ablageAusgang.put(e);
}

/** Alle Vermerke; `offen`: nur die noch nicht angenommenen. */
export async function ausgangLesen({ offen = true } = {}) {
  const liste = await tx("ausgang", "readonly", (s) => s.getAll());
  for (const e of liste) if (!ausgang.has(e.id)) ausgang.set(e.id, e);   // aus einem zweiten Fenster
  return offen ? liste.filter((e) => !e.gesendet) : liste;
}

/**
 * Der Server hat diese Fassungen angenommen: [{ id, updatedAt }] je Vermerk.
 * Wurde der Eintrag inzwischen wieder geändert, bleibt der Vermerk stehen.
 * Bei Lernständen bleibt der gemeinsame Stand noch `behalten` ms liegen: Hat
 * ein anderes Gerät im selben Augenblick geschickt, wird daraus nachgerechnet.
 */
export async function ausgangAbhaken(angenommen, { behalten = 24 * 3600 * 1000, jetzt = Date.now() } = {}) {
  if (!angenommen.length) return;
  const namen = [...new Set(angenommen.map((a) => a.ablage))];
  await tx([...namen, "ausgang"], "readwrite", (ablagen) => {
    for (const { ablage, satz, updatedAt } of angenommen) {
      const kennung = imAusgang(ablage, satz);
      const req = ablagen[ablage].get(satz);
      req.onsuccess = () => {
        if (req.result && req.result.updatedAt !== updatedAt) return;
        const e = ausgang.get(kennung);
        if (ablage === "cardstates" && e?.grund && req.result) {
          const n = { ...e, gesendet: jetzt };
          ausgang.set(kennung, n);
          ablagen.ausgang.put(n);
        } else {
          ausgang.delete(kennung);
          ablagen.ausgang.delete(kennung);
        }
      };
    }
    for (const e of ausgang.values())
      if (e.gesendet && e.gesendet < jetzt - behalten) {
        ausgang.delete(e.id);
        ablagen.ausgang.delete(e.id);
      }
  }, { abwarten: true });
}

/** Alles hier Vorhandene vormerken, was `fehlt(ablage, satz)` bejaht. */
export async function ausgangFuellen(fehlt) {
  const alles = await lesenMehrere(SYNCED, { mitGeloeschten: true });
  const offen = [];
  for (const [ablage, liste] of Object.entries(alles)) for (const r of liste) if (fehlt(ablage, r)) offen.push([ablage, r.id]);
  /* In Stücken: Beim ersten Mal sind es Tausende, und so lange reagierte sonst
     nichts. Bricht es ab, beginnt die Inventur beim nächsten Mal von vorn. */
  for (let i = 0; i < offen.length; i += 200)
    await tx("ausgang", "readwrite", (s) => { for (const [ablage, id] of offen.slice(i, i + 200)) vormerken(s, ablage, id); });
  return offen.length;
}

/**
 * Schreibt in mehrere Ablagen in einem Zug: { cards: [...], cardstates: [...] }.
 * Gelingt ganz oder gar nicht. Was abgeglichen wird, steht danach im Ausgang.
 *
 * `vorher` (Schlüssel wie im Ausgang → voriger Stand oder null) sagt, von
 * welchem Stand die Änderungen ausgingen. Steht in der Datenbank inzwischen
 * etwas anderes, weil ein Abgleich oder ein zweites Fenster dazwischenkam,
 * werden nur die wirklich geänderten Felder übernommen. Geschrieben wird
 * trotzdem zuerst und sofort: Schließt sich das Fenster im selben Moment, ist
 * das Getippte gesichert. → { ablage: [berichtigte Sätze] }
 */
export const schreibeMehrere = (eintraege, wahl) => mitDateien(eintraege, (e) => schreibeAlle(e, wahl));

async function schreibeAlle(eintraege, { vorher = null } = {}) {
  const namen = Object.keys(eintraege).filter((n) => eintraege[n]?.length);
  if (!namen.length) return {};
  const abzugleichen = namen.some((n) => IST_SYNCED.has(n));
  const berichtigen = [];
  await tx([...namen, ...(abzugleichen ? ["ausgang"] : [])], "readwrite", (ablagen) => {
    berichtigen.length = 0;
    for (const n of namen) for (const r of eintraege[n]) {
      const alt = vorher?.get(imAusgang(n, r.id)) ?? null;
      if (vorher && IST_SYNCED.has(n)) {
        const req = ablagen[n].get(r.id);
        req.onsuccess = () => {
          const da = req.result;
          if (da && da.updatedAt !== alt?.updatedAt) berichtigen.push({ ablage: n, alt, neu: r, da });
        };
      }
      ablagen[n].put(r);
      if (IST_SYNCED.has(n)) vormerken(ablagen.ausgang, n, r.id, alt);
    }
  }, { nochmal: true });
  if (!berichtigen.length) return {};
  const ergebnis = {};
  await tx([...new Set(berichtigen.map((b) => b.ablage))], "readwrite", (ablagen) => {
    for (const { ablage, alt, neu, da } of berichtigen) {
      const req = ablagen[ablage].get(neu.id);
      req.onsuccess = () => {
        let satz = stempeln(ablage, alt, neu, da);
        if (req.result && req.result.updatedAt !== neu.updatedAt)
          satz = zusammenfuehren(ablage, req.result, satz).satz;
        ablagen[ablage].put(satz);
        (ergebnis[ablage] ||= []).push(satz);
      };
    }
  }, { abwarten: true });
  return ergebnis;
}

/**
 * Geholtes einspielen: { ablage: [Sätze] }. Lesen, Zusammenführen und
 * Schreiben geschehen in einem Zug — was der Nutzer währenddessen ändert,
 * kommt davor oder danach, aber nie unter die Räder. Vorher war der Stand
 * hier zu Beginn des Abgleichs einmal gelesen und später blind überschrieben
 * worden.
 *
 * `mische(ablage, hier, droben)` → { satz, wieDroben, verworfen }
 * → { ablage: [Kennungen der geänderten Einträge] }
 */
export async function einspielen(geholt, mische, { jetzt = Date.now() } = {}) {
  const namen = Object.keys(geholt).filter((n) => geholt[n]?.length);
  const geaendert = {};
  if (!namen.length) return geaendert;
  await tx([...namen, "ausgang", "ueberholt"], "readwrite", (ablagen) => {
    for (const n of namen) for (const droben of geholt[n]) {
      const req = ablagen[n].get(droben.id);
      req.onsuccess = () => {
        const hier = req.result;
        // Alte Grabsteine, die hier schon weggeräumt sind, nicht zurückholen.
        if (!hier && droben.deleted && (droben.updatedAt || 0) < jetzt - GRABSTEIN_FRIST) return;
        const { satz, wieDroben, verworfen } = mische(n, hier || null, droben);
        const vermerk = ausgang.get(imAusgang(n, droben.id));
        const offen = vermerk && !vermerk.gesendet;
        if (hier && offen) aufheben(ablagen.ueberholt, n, hier, droben, vermerk.grund, verworfen, jetzt);
        if (!wieDroben) { if (!offen) vormerken(ablagen.ausgang, n, droben.id, hier || null); }
        else if (offen) {
          if (n === "cardstates" && vermerk.grund) {   // zum Nachrechnen aufheben
            const e = { ...vermerk, gesendet: jetzt };
            ausgang.set(e.id, e); ablagen.ausgang.put(e);
          } else { ausgang.delete(vermerk.id); ablagen.ausgang.delete(vermerk.id); }
        }
        if (hier && hier.updatedAt === satz.updatedAt && inhaltGleich(hier, satz)) return;
        ablagen[n].put(satz);
        (geaendert[n] ||= []).push(droben.id);
      };
    }
  }, { abwarten: true });
  return geaendert;
}

/**
 * Lernstände gegen ihre Antworten prüfen und wo nötig neu rechnen, in einem
 * Zug. `rechne({ stand, grund, antworten })` → neuer Stand oder null
 * (core/lernstand.js). → geänderte Kennungen
 */
export async function lernstaendeUmrechnen(schluessel, rechne) {
  const geaendert = [];
  if (!schluessel.length) return geaendert;
  await tx(["cardstates", "reviews", "ausgang"], "readwrite", (ablagen) => {
    for (const id of schluessel) {
      const req = ablagen.cardstates.get(id);
      req.onsuccess = () => {
        const stand = req.result;
        const grund = ausgang.get(imAusgang("cardstates", id))?.grund || null;
        if (!stand || (!stand.spur && !grund)) return;
        const frage = ablagen.reviews.index("karte").getAll(stand.cardId);
        frage.onsuccess = () => {
          const neu = rechne({ stand, grund,
            antworten: frage.result.filter((r) => r.richtung === stand.richtung) });
          if (!neu) return;
          const satz = stempeln("cardstates", stand, { ...neu, updatedAt: Date.now() });
          ablagen.cardstates.put(satz);
          vormerken(ablagen.ausgang, "cardstates", id, stand);
          geaendert.push(id);
        };
      };
    }
  }, { abwarten: true });
  return geaendert;
}

/*
 * Haben zwei Geräte dasselbe Feld geändert, gewinnt die jüngere Änderung.
 * Die unterlegene Fassung bleibt neunzig Tage in `ueberholt` liegen, damit
 * nichts Geschriebenes spurlos verschwindet. Lernstände und Zeiten gehören
 * nicht dazu: Die werden gerechnet, nicht geschrieben.
 */
const AUFGEHOBEN = new Set(["folders", "sets", "cards", "subjects", "drafts", "explanations", "exams", "noten"]);
export const UEBERHOLT_FRIST = 90 * 24 * 3600 * 1000;

function aufheben(ablageUeberholt, ablage, hier, droben, grund, verworfen, jetzt) {
  if (!AUFGEHOBEN.has(ablage)) return;
  const strittig = (felder, verlierer, sieger) => felder.filter((f) =>
    !grund || (!gleich(verlierer[f], grund[f]) && !gleich(sieger[f], grund[f])));
  const weg = [
    [hier, strittig(verworfen.hier, hier, droben), "hier"],
    [droben, strittig(verworfen.droben, droben, hier), "droben"],
  ];
  for (const [satz, felder, woher] of weg)
    if (felder.length) ablageUeberholt.put({
      id: jetzt.toString(36) + "-" + Math.random().toString(36).slice(2, 10),
      ablage, satzId: satz.id, felder, woher, satz, zeit: jetzt,
    });
}

/**
 * Leert Ablagen und schreibt neu, in einem Zug. Für das Einlesen einer
 * Sicherung: Bricht es ab, ist nichts gelöscht. `ohneAusgang`: Das Geschriebene
 * geht nicht als Änderung hinaus, die Inventur findet, was in der Cloud fehlt.
 */
export async function ersetzeUndSchreibe({ leeren = [], schreiben = {}, ohneAusgang = false }) {
  const namen = [...new Set([...leeren, ...Object.keys(schreiben)])];
  if (!namen.length) return;
  const vergessen = leeren.includes("ausgang");
  await tx([...new Set([...namen, "ausgang"])], "readwrite", (ablagen) => {
    for (const n of leeren) ablagen[n].clear();
    if (vergessen) ausgang = new Map();
    for (const [n, recs] of Object.entries(schreiben)) for (const r of recs) {
      ablagen[n].put(r);
      if (IST_SYNCED.has(n) && !ohneAusgang) vormerken(ablagen.ausgang, n, r.id);
    }
  });
}

/** Endgültig entfernen (ohne Grabstein) — nur für Bilder und Sitzungen. */
export async function remove(store, id) {
  await tx(store, "readwrite", (s) => { s.delete(id); });
}

export async function clear(store) {
  await tx(store, "readwrite", (s) => { s.clear(); });
}

/** Einstellung lesen; `standard`, wenn nichts hinterlegt ist. */
export async function getSetting(key, standard = null) {
  const rec = await get("settings", key);
  return rec ? rec.value : standard;
}

export async function setSetting(key, value) {
  await put("settings", { key, value });
  if (key === "wolkeKonto") ausgangFuehren = Boolean(value);
  return value;
}

/** Grabsteine, die älter als 60 Tage sind, endgültig wegräumen. */
export async function pruneTombstones() {
  const grenze = Date.now() - GRABSTEIN_FRIST;
  await ueberholtAufraeumen();
  const alles = await lesenMehrere(SYNCED, { mitGeloeschten: true });
  const weg = Object.fromEntries(Object.entries(alles).map(([ablage, liste]) =>
    [ablage, liste.filter((r) => r.deleted && (r.updatedAt || 0) < grenze
      && !ausgang.has(imAusgang(ablage, r.id))).map((r) => r.id)]));
  const namen = Object.keys(weg).filter((n) => weg[n].length);
  if (!namen.length) return;
  await tx(namen, "readwrite", (ablagen) => {
    for (const n of namen) for (const id of weg[n]) ablagen[n].delete(id);
  });
}

async function ueberholtAufraeumen(jetzt = Date.now()) {
  const alt = (await tx("ueberholt", "readonly", (s) => s.getAll()))
    .filter((u) => (u.zeit || 0) < jetzt - UEBERHOLT_FRIST);
  if (alt.length) await tx("ueberholt", "readwrite", (s) => { for (const u of alt) s.delete(u.id); });
}
