/*
 * Der Bestand: alle Daten der App im Arbeitsspeicher, und jede Änderung daran.
 *
 * Bis hierher lebte das alles in einer React-Komponente (store.jsx). Das
 * hatte drei Folgen, die sich nicht wegflicken ließen:
 *
 * 1. Geschrieben wurde „nebenbei", innerhalb einer Zustandsänderung und ohne
 *    auf die Datenbank zu warten. Schlug das Schreiben fehl — Speicher voll,
 *    Browserfehler —, zeigte die App die Änderung trotzdem, und nach dem
 *    Neuladen war sie weg. Niemand erfuhr davon.
 * 2. Was zusammengehört, wurde getrennt geschrieben: die Antwort und der neue
 *    Termin, die verschobene Karte und ihr Lernstand.
 * 3. Ohne Browser ließ sich nichts davon prüfen.
 *
 * Jetzt gilt: Eine Änderung wird im Arbeitsspeicher sofort sichtbar (damit
 * die Oberfläche flüssig bleibt) und im selben Atemzug in einem Zug in die
 * Datenbank geschrieben. Misslingt das, steht es in `speicherfehler`, und die
 * Oberfläche sagt es.
 *
 * React hängt sich über `abonnieren` und `lesen` an (useSyncExternalStore);
 * die Befehle selbst kennen React nicht.
 *
 * Hier stehen Laden, Schreiben und Einstellungen. Die Befehle je Bereich
 * liegen in bestand/ und bekommen von hier, was sie brauchen (`kern`).
 */

import * as dbStandard from "./db.js";
import { stempeln } from "./feldzeit.js";
import { fachWohin, mitHeutigemFach } from "./fachverweis.js";
import { stellenSatz } from "./stellen.js";
import { parameterSetzen } from "./fsrs.js";
import { LERNZEIT_EREIGNIS } from "./lernzeit.js";
import { migrieren } from "./migrationen.js";
import { fehlendeStichtage } from "./massnahmen.js";
import { LADEN, STANDARD_EINSTELLUNGEN } from "./bestand/vorgaben.js";
import { verzeichnis } from "./bestand/muster.js";
import { ordnung } from "./bestand/ordnung.js";
import { karten } from "./bestand/karten.js";
import { antworten } from "./bestand/antworten.js";
import { geschriebenes } from "./bestand/geschriebenes.js";
import { zurueckholen } from "./bestand/zurueckholen.js";
import { zusammenlegenBefehl } from "./bestand/zusammenlegen.js";
import { kopie } from "./bestand/kopie.js";

export { STANDARD_EINSTELLUNGEN };

/* Antworten werden nur angehängt, Sitzungen bleiben im Gerät — beide brauchen
   keinen Vergleich mit dem vorigen Stand. */
const gespiegelt = new Set(dbStandard.SYNCED.filter((a) => a !== "reviews"));
/* Diese beiden liegen als Verzeichnis Kennung → Eintrag vor, nicht als Liste. */
const ALS_VERZEICHNIS = new Set(["staende", "zustaende"]);

/*
 * Der Start wartet nicht auf die ganze Historie. Ab so vielen Antworten kommt
 * zuerst nur die der letzten Wochen: mehr braucht die Startseite nicht, und
 * 60.000 zu lesen dauert zwei Sekunden. Der Rest folgt gleich danach.
 */
export const VERLAUF_SOFORT = 4000;
export const VERLAUF_ANFANG = 35 * 86400000;
/** So oft wird nach alten Grabsteinen gesehen; dafür liest die App alles. */
const AUFRAEUMEN_ALLE = 7 * 86400000;

/** Eine Fehlermeldung, die man versteht. */
export function fehlerText(fehler) {
  const name = fehler?.name || "";
  const text = String(fehler?.message || fehler || "");
  if (name === "QuotaExceededError" || /quota/i.test(text))
    return "Der Speicher des Browsers ist voll. Unter Einstellungen, Daten und Sicherung kannst du "
      + "überflüssige Dateien wegräumen. Sonst hilft nur, Platz auf dem Gerät zu schaffen.";
  if (name === "InvalidStateError" || name === "VersionError" || /closing|closed/i.test(text))
    return "Die Verbindung zum Speicher wurde getrennt, meist durch eine neue Fassung der App "
      + "in einem anderen Fenster. Lade die Seite neu.";
  return text || "Unbekannter Fehler beim Speichern.";
}

const ereignis = (name) => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(name));
};

/* ===================================================================== */

export function erzeugeBestand({ db = dbStandard, jetzt = () => Date.now(), anfang = null, sofort = VERLAUF_SOFORT } = {}) {
  let zustand = {
    bereit: false,
    ladefehler: null,            // Text, wenn das Laden scheiterte
    speicherfehler: null,        // { text, zeit } nach einem misslungenen Schreiben
    dbHinweis: null,             // "blockiert" | "neueFassung" (siehe db.js)
    dauerhaft: null,             // hat der Browser dauerhaften Speicher gewährt?
    verlaufDa: true,             // sind alle Antworten geladen? (siehe VERLAUF_SOFORT)
    umgestellt: [],              // Namen der Umstellungen, die beim Start liefen
    ordner: [], stapel: [], karten: [], staende: {}, sitzungen: [],
    einstellungen: STANDARD_EINSTELLUNGEN,
    faecher: [], zustaende: {}, reviews: [], entwuerfe: [], erklaerungen: [],
    pruefungen: [], notenfaecher: [],
    /* Fertiger Anfangsstand ohne Laden — für den Probelauf aus dem
       Papierkorb (core/papierkorb.js). */
    ...(anfang ? { ...anfang, bereit: true } : {}),
  };
  const horcher = new Set();
  /* Neben dem Bestand: Der Abgleich meldet sich mehrmals je Lauf, und jede
     Änderung am Bestand zeichnet die ganze App neu (Regel 246). */
  let wolkeStand = { zustand: "aus", zeit: 0, text: "" };
  const wolkeHorcher = new Set();
  let aenderungsMelder = () => {};
  let ladeVersprechen = null;
  let verlaufKommt = null;       // läuft, solange ältere Antworten nachgeladen werden

  /* Der Stand der Datenbank, wie diese App ihn kennt: je Ablage Kennung →
     Satz. Daran misst `schreibe`, was sich wirklich geändert hat. */
  const spiegel = new Map();
  const spiegelVon = (ablage) => {
    if (!spiegel.has(ablage)) spiegel.set(ablage, new Map());
    return spiegel.get(ablage);
  };
  let schreibNummer = 0;
  const unterwegs = new Set();

  const lesen = () => zustand;
  const abonnieren = (fn) => { horcher.add(fn); return () => horcher.delete(fn); };
  function setze(teil) {
    zustand = { ...zustand, ...teil };
    for (const fn of horcher) fn();
  }
  const melde = () => { try { aenderungsMelder(); } catch (e) { /* egal */ } };

  db.beobachte?.((art) => setze({ dbHinweis: art }));

  /**
   * Schreibt in einem Zug und meldet einen Fehler, statt ihn zu verschlucken.
   * → true, wenn es geklappt hat.
   */
  async function schreibe(eintraege) {
    /* Jede Änderung bekommt ihre Zeit je Feld (core/feldzeit.js), gemessen
       an dem Stand, den die App zuletzt gelesen oder geschrieben hat. */
    const vorher = new Map(), hinaus = {}, nachgestellt = {};
    for (const [ablage, liste] of Object.entries(eintraege)) {
      const spiegelJe = gespiegelt.has(ablage) ? spiegelVon(ablage) : null;
      hinaus[ablage] = (liste || []).map((neu) => {
        const alt = spiegelJe?.get(neu.id) || null;
        const satz = alt ? stempeln(ablage, alt, neu) : neu;
        vorher.set(ablage + "|" + neu.id, alt);
        spiegelJe?.set(neu.id, satz);
        // Die Uhr hier geht nach: Der Stempel musste über den vorigen hinaus.
        if (satz.updatedAt !== neu.updatedAt) (nachgestellt[ablage] ||= []).push(satz);
        return satz;
      });
    }
    if (Object.keys(nachgestellt).length) uebernehmen(nachgestellt);
    schreibNummer += 1;
    const auftrag = db.schreibeMehrere(hinaus, { vorher });
    unterwegs.add(auftrag);
    try {
      const berichtigt = await auftrag;
      if (berichtigt && Object.keys(berichtigt).length) uebernehmen(berichtigt);
      return true;
    } catch (fehler) {
      for (const [ablage, liste] of Object.entries(hinaus)) for (const satz of liste) {
        const alt = vorher.get(ablage + "|" + satz.id), m = spiegel.get(ablage);
        if (m?.get(satz.id) !== satz) continue;
        if (alt) m.set(satz.id, alt); else m.delete(satz.id);
      }
      console.error("Speichern misslungen:", fehler);
      setze({ speicherfehler: { text: fehlerText(fehler), zeit: jetzt() } });
      return false;
    } finally {
      unterwegs.delete(auftrag);
    }
  }

  /** Sätze aus der Datenbank in den Arbeitsspeicher übernehmen. */
  function uebernehmen(saetze) {
    for (const [ablage, liste] of Object.entries(saetze))
      if (gespiegelt.has(ablage)) for (const r of liste) spiegelVon(ablage).set(r.id, r);
    zeigen(saetze);
  }

  /** Neue Fassungen anzeigen: Gelöschtes geht, Unbekanntes kommt dazu. */
  function zeigen(saetze) {
    const teil = {};
    for (const [ablage, liste] of Object.entries(saetze)) {
      const feld = LADEN[ablage];
      if (!liste.length || !feld) continue;
      if (ALS_VERZEICHNIS.has(feld)) {
        const v = { ...zustand[feld] };
        for (const r of liste) if (r.deleted) delete v[r.id]; else v[r.id] = r;
        teil[feld] = v;
      } else {
        const nach = new Map(liste.map((r) => [r.id, r]));
        const alte = zustand[feld].filter((r) => !nach.get(r.id)?.deleted)
          .map((r) => { const n = nach.get(r.id); if (n) nach.delete(r.id); return n || r; });
        teil[feld] = [...alte, ...[...nach.values()].filter((r) => !r.deleted)];
      }
    }
    if (Object.keys(teil).length) setze(teil);
  }

  /* ------------------------------ Laden ------------------------------ */

  async function einlesen(verlaufAb = 0) {
    const roh = await ruhigLesen(() => db.lesenMehrere(Object.keys(LADEN), { ab: { reviews: verlaufAb } }));
    const teil = {};
    for (const [ablage, feld] of Object.entries(LADEN)) {
      teil[feld] = ALS_VERZEICHNIS.has(feld) ? verzeichnis(roh[ablage]) : roh[ablage];
      if (gespiegelt.has(ablage)) spiegel.set(ablage, new Map(roh[ablage].map((r) => [r.id, r])));
    }
    return teil;
  }

  /* Lesen, ohne dass eine Änderung des Nutzers dazwischenfällt: Kam während
     des Lesens eine dazu, wäre das Gelesene schon überholt und nähme sie in
     der Anzeige wieder zurück. */
  async function ruhigLesen(holen) {
    for (;;) {
      await Promise.allSettled([...unterwegs]);
      const nummer = schreibNummer;
      const gelesen = await holen();
      if (nummer === schreibNummer && !unterwegs.size) return gelesen;
    }
  }

  /* Der ältere Teil der Historie. Was seit dem Start dazukam oder
     zurückgenommen wurde, liegt nach `ab` und steht schon im Zustand. */
  async function verlaufNachladen(ab) {
    const { reviews } = await db.lesenMehrere(["reviews"]);
    setze({ reviews: [...reviews.filter((r) => !(r.zeit >= ab)), ...zustand.reviews], verlaufDa: true });
  }

  async function aufraeumen() {
    const seit = jetzt() - (Number(await db.getSetting("aufgeraeumt", 0)) || 0);
    if (seit >= 0 && seit < AUFRAEUMEN_ALLE) return;
    await db.pruneTombstones();
    await db.setSetting("aufgeraeumt", jetzt());
  }

  /* Der Browser darf den Speicher einer Seite wegräumen, wenn der Platz knapp
     wird (Safari schon nach sieben Tagen ohne Besuch). Mit dieser Bitte
     behandelt er ihn wie den einer installierten App. */
  async function dauerhaftAnfordern() {
    const s = typeof navigator !== "undefined" ? navigator.storage : null;
    if (!s?.persisted) return;
    let ja = await s.persisted().catch(() => false);
    if (!ja && s.persist) ja = await s.persist().catch(() => false);
    setze({ dauerhaft: Boolean(ja) });
  }

  function laden() {
    if (ladeVersprechen) return ladeVersprechen;
    ladeVersprechen = (async () => {
      try {
        let umgestellt = [];
        try {
          umgestellt = await migrieren(db, { jetzt: jetzt() });
        } catch (e) {
          // Eine gescheiterte Umstellung soll den Start nicht verhindern:
          // Es wird nichts umgestellt, beim nächsten Start neu versucht.
          console.warn("Umstellung übersprungen:", e);
        }
        const ab = (await db.anzahl("reviews")) > sofort ? jetzt() - VERLAUF_ANFANG : 0;
        const teil = await einlesen(ab);
        const e = await db.getSetting("einstellungen", null);
        setze({
          ...teil, einstellungen: { ...STANDARD_EINSTELLUNGEN, ...(e || {}) },
          bereit: true, ladefehler: null, umgestellt, verlaufDa: !ab,
        });
        verlaufKommt = ab ? verlaufNachladen(ab).catch((fehler) => {
          console.error("Verlauf nicht geladen:", fehler);
          setze({ ladefehler: fehlerText(fehler) });
        }).finally(() => { verlaufKommt = null; }) : null;
        parameterSetzen(zustand.einstellungen.planerParameter?.w || null);
        for (const fn of nachLaden) fn();
        /* Stichtage der Maßnahmen, die zum ersten Mal laufen (massnahmen.js). */
        const stichtage = fehlendeStichtage(zustand.einstellungen, jetzt());
        if (stichtage) setzeEinstellung("massnahmenSeit", stichtage).catch(() => {});
        Promise.resolve(verlaufKommt).then(aufraeumen).catch(() => {});
        dauerhaftAnfordern().catch(() => {});
      } catch (fehler) {
        console.error("Laden misslungen:", fehler);
        ladeVersprechen = null;
        setze({ ladefehler: fehlerText(fehler) });
      }
    })();
    return ladeVersprechen;
  }

  /* Die Stellen (core/stellen.js) stehen nicht im Zustand: Sie ändern sich mit
     jeder Karte, und die App soll davon nicht neu gezeichnet werden. */
  const stellenLesen = () => db.all("stellen", { mitGeloeschten: true });
  async function stellenSchreiben(liste) {
    await schreibe({ stellen: liste.map(stellenSatz) });
    melde();
  }
  const nachLaden = new Set();
  const beiNeuGeladen = (fn) => {
    nachLaden.add(fn);
    if (zustand.bereit) fn();
    return () => nachLaden.delete(fn);
  };

  /* Mit `betroffen` ({ ablage: [Kennungen] }, aus dem Abgleich) nur diese
     Einträge — sonst alles. */
  async function neuLaden(betroffen = null) {
    if (verlaufKommt) await verlaufKommt;
    if (betroffen && db.holen) uebernehmen(await ruhigLesen(() => db.holen(betroffen)));
    else setze(await einlesen());
    ereignis(LERNZEIT_EREIGNIS);
    if (!betroffen || betroffen.stellen) for (const fn of nachLaden) fn();
  }

  /* --------------------------- Einstellungen -------------------------- */

  function setzeEinstellung(schluessel, wert) {
    return setzeEinstellungen({ [schluessel]: wert });
  }

  /** Mehrere Einstellungen in einem Zug (etwa Schalter und Stichtag). */
  function setzeEinstellungen(teil) {
    const neu = { ...zustand.einstellungen, ...teil };
    // Eigene Parameter gelten sofort für jede weitere Rechnung (fsrs.js).
    if ("planerParameter" in teil) parameterSetzen(neu.planerParameter?.w || null);
    setze({ einstellungen: neu });
    return schreibe({ settings: [{ key: "einstellungen", value: neu }] });
  }

  /* ------------------------------- Lernzeit ---------------------------- */

  /*
   * Die Zeitbloecke liegen bewusst nicht im gemeinsamen Zustand. Waehrend des
   * Lernens wird alle halbe Minute gesichert; laege das im Zustand, wuerde die
   * ganze App jedes Mal neu gezeichnet — mitten im Tippen einer Antwort.
   * Wer die Zahlen braucht, liest sie und horcht auf das Ereignis.
   */
  async function lernzeitSpeichern(saetze) {
    if (!saetze?.length) return;
    const zeit = jetzt();
    await schreibe({ lernzeit: saetze.map((s) => ({ ...s, updatedAt: zeit })) });
    ereignis(LERNZEIT_EREIGNIS);
    melde();
  }
  const lernzeitLesen = async () => mitHeutigemFach(await db.all("lernzeit"), fachWohin(zustand.faecher));

  /* ------------------------------ Sonstiges --------------------------- */

  const setWolkeStand = (neu) => { wolkeStand = neu; for (const fn of wolkeHorcher) fn(); };
  const wolkeLesen = () => wolkeStand;
  const wolkeAbonnieren = (fn) => { wolkeHorcher.add(fn); return () => wolkeHorcher.delete(fn); };
  const setAenderungsMelder = (fn) => { aenderungsMelder = fn || (() => {}); };
  const speicherfehlerVergessen = () => setze({ speicherfehler: null });

  /** Was die Bereiche in bestand/ von hier brauchen. */
  const kern = { lesen, setze, zeigen, schreibe, melde, jetzt, db, neuLaden, einlesen, verlauf: () => verlaufKommt };

  const ordner = ordnung(kern);
  const aktionen = {
    laden, neuLaden, beiNeuGeladen, stellenLesen, stellenSchreiben, setzeEinstellung, setzeEinstellungen,
    lernzeitSpeichern, lernzeitLesen, setWolkeStand, wolkeLesen, wolkeAbonnieren, setAenderungsMelder, speicherfehlerVergessen,
    ...ordner, ...karten({ ...kern, stapelAendern: ordner.stapelAendern }), ...antworten(kern), ...geschriebenes(kern), ...zurueckholen(kern), ...zusammenlegenBefehl(kern), ...kopie(kern),
  };

  return { lesen, abonnieren, aktionen };
}
