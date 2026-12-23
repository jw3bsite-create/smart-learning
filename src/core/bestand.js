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
 */

import * as dbStandard from "./db.js";
import * as model from "./model.js";
import * as fachordner from "./fachordner.js";
import * as gliedern from "./abschnitte.js";
import * as noten from "./noten.js";
import { bewerte } from "./scheduler.js";
import { stempeln } from "./feldzeit.js";
import { stellenSatz } from "./stellen.js";
import { geloeschtUm, mitgegangen } from "./papierkorb.js";
import { unterlegenesInWorten } from "./unterlegen.js";
import { blobAusDatenUrl } from "./datenurl.js";
import { standNachAntwort, pruefeUndRechne } from "./lernstand.js";
import { neuerZustand, freigeben, parameterSetzen, eigeneParameterAktiv } from "./fsrs.js";
import { istPlausibel } from "./kalibrierung.js";
import { tagesSchluessel } from "./util.js";
import { STANDARD_AUSSEHEN } from "./aussehen.js";
import { LERNZEIT_EREIGNIS } from "./lernzeit.js";
import { kopienVon, naechsteStelle } from "./auswahl.js";
import { tonSchluessel } from "./ton.js";
import { migrieren } from "./migrationen.js";
import { aktiveMassnahmen, fehlendeStichtage } from "./massnahmen.js";
import {
  FASSUNG, planDazulegen, planErsetzen, bilderZusammen, istEintrag,
} from "./sicherung.js";
import { inForm, einstellungenInForm } from "./form.js";

export const STANDARD_EINSTELLUNGEN = {
  /* Das Aussehen (core/aussehen.js) liegt bei den übrigen Einstellungen,
     damit es mit gesichert wird. */
  ...STANDARD_AUSSEHEN,
  schriftGross: false,           // aus Fassung 1, siehe Umstellung 2
  tippfehlerErlauben: true,
  ohneArtikel: true,
  zeichenEgal: true,
  satzzeichenEgal: true,
  rundenGroesse: 7,
  vorlesenAutomatisch: false,
  eigeneStimmeAutomatisch: false,   // eigene Aufnahme abspielen, sobald die Loesung steht
  sprechTempo: 1,
  ocrSprache: "deu+eng",
  zuletztStapel: null,
  punkteAnzeige: "beide",            // Fachpunkte: "beide" (Zeugnis + genau) | "gerundet" | "genau"
  tippSchutz: "normal",          // Tipps nach Zustandswechsel ignorieren: "aus" | "kurz" | "normal" | "lang" (ui/bedienung.js)
  faecherAngelegt: false,        // ob der Vorschlag der sechs Fächer schon kam
  /* Maßnahmen der Recherche vom 1.12.2026 (core/massnahmen.js): je ein
     Schalter, Vorgabe an, mit Stichtag in `massnahmenSeit`. */
  klausurTakt: true,
  einschaetzungDanach: true,
  kernpunkte: true,
  bruecke: true,
  spaeteWiedervorlage: true,
  umbauFrage: true,
  kiNurFragen: true,
  reaktionAufStart: true,        // Reaktionsgleichung des Tages auf der Startseite (nur mit Fach Chemie)
  reaktionStufe: "alle",         // alle | leicht | mittel | schwer
  massnahmenSeit: {},
  /* Eigene FSRS-Parameter (core/optimierer.js): { w, seit, … } oder null. */
  planerParameter: null,
  neuGesamtProTag: 0,            // gemeinsames Tageslimit neuer Karten, 0 = aus (M3)
  mindesttagAbrufe: 5,           // so viele echte Abrufe halten die Strähne (M4)
  letzteSicherung: 0,            // wann zuletzt eine Sicherungsdatei geschrieben wurde
  eigeneErscheinungsbilder: [],  // aus der Zeit vor dem neuen Aussehen, bleiben in der Sicherung
};

/** Was beim Start und nach jedem Abgleich gelesen wird — Ablage → Feld. */
const LADEN = {
  folders: "ordner", sets: "stapel", cards: "karten", progress: "staende",
  sessions: "sitzungen", subjects: "faecher", cardstates: "zustaende",
  reviews: "reviews", drafts: "entwuerfe", explanations: "erklaerungen",
  exams: "pruefungen", noten: "notenfaecher",
};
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

/** Felder, deren Änderung eine Karte „überarbeitet" — sie gibt sie frei. */
const INHALT = ["term", "definition", "schritte", "art", "termImage", "defImage"];

const verzeichnis = (liste) => Object.fromEntries(liste.map((x) => [x.id, x]));

function ersetzeIn(liste, neue) {
  if (!neue.length) return liste;
  const nach = new Map(neue.map((r) => [r.id, r]));
  return liste.map((r) => nach.get(r.id) || r);
}

/** Eine Fehlermeldung, die man versteht. */
export function fehlerText(fehler) {
  const name = fehler?.name || "";
  const text = String(fehler?.message || fehler || "");
  if (name === "QuotaExceededError" || /quota/i.test(text))
    return "Der Speicher des Browsers ist voll. Unter Einstellungen, Daten und Sicherung kannst du "
      + "überflüssige Dateien wegräumen. Sonst hilft nur, Platz auf dem Gerät zu schaffen.";
  if (name === "InvalidStateError" || /closing|closed/i.test(text))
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
    wolkeStand: { zustand: "aus", zeit: 0, text: "" },
    /* Fertiger Anfangsstand ohne Laden — für den Probelauf aus dem
       Papierkorb (core/papierkorb.js). */
    ...(anfang ? { ...anfang, bereit: true } : {}),
  };
  const horcher = new Set();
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
    const teil = {};
    for (const [ablage, liste] of Object.entries(saetze)) {
      const feld = LADEN[ablage];
      if (!liste.length) continue;
      if (gespiegelt.has(ablage)) for (const r of liste) spiegelVon(ablage).set(r.id, r);
      if (!feld) continue;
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

  /* ------------------------------ Ordner ------------------------------ */

  /* `fachId` macht ihn zum Ordner in einem Fach (siehe core/fachordner.js). */
  async function ordnerAnlegen(name, parentId = null, fachId = null) {
    const o = { ...model.neuerOrdner(name || "Neuer Ordner", parentId),
      ...(fachId ? { subjectId: fachId } : {}) };
    setze({ ordner: [...zustand.ordner, o] });
    await schreibe({ folders: [o] });
    melde();
    return o;
  }

  async function ordnerAendern(kennung, aenderung) {
    const alt = zustand.ordner.find((o) => o.id === kennung);
    if (!alt) return;
    const neu = { ...alt, ...aenderung, updatedAt: jetzt() };
    setze({ ordner: ersetzeIn(zustand.ordner, [neu]) });
    await schreibe({ folders: [neu] });
    melde();
  }

  /**
   * Löscht einen Ordner samt allem darunter. Alles bekommt denselben
   * Zeitstempel — daran erkennt das Zurückholen, was zusammen weg ist.
   */
  async function ordnerLoeschen(kennung) {
    const zweig = model.ordnerZweig(zustand.ordner, kennung);
    const zeit = jetzt();
    const ordnerWeg = zustand.ordner.filter((o) => zweig.has(o.id));
    const stapelWeg = zustand.stapel.filter((s) => zweig.has(s.folderId));
    const ids = new Set(stapelWeg.map((s) => s.id));
    const kartenWeg = zustand.karten.filter((k) => ids.has(k.setId));
    const tot = (r) => ({ ...r, deleted: true, geloescht: zeit, updatedAt: zeit });
    setze({
      ordner: zustand.ordner.filter((o) => !zweig.has(o.id)),
      stapel: zustand.stapel.filter((s) => !zweig.has(s.folderId)),
      karten: zustand.karten.filter((k) => !ids.has(k.setId)),
    });
    await schreibe({
      folders: ordnerWeg.map(tot), sets: stapelWeg.map(tot), cards: kartenWeg.map(tot),
    });
    melde();
  }

  /**
   * Löst einen Fachordner auf: Seine Stapel und Unterordner rücken eine
   * Ebene hinauf, nur der Ordner selbst geht in den Papierkorb. Anders als
   * `ordnerLoeschen` verschwindet dabei kein Stapel und keine Karte.
   */
  async function ordnerAufloesen(kennung) {
    const plan = fachordner.aufloesenPlan(zustand.ordner, zustand.stapel, kennung, jetzt());
    if (!plan.ordner.length) return;
    const weg = new Set(plan.ordner.filter((o) => o.deleted).map((o) => o.id));
    setze({
      ordner: ersetzeIn(zustand.ordner.filter((o) => !weg.has(o.id)),
        plan.ordner.filter((o) => !o.deleted)),
      stapel: ersetzeIn(zustand.stapel, plan.stapel),
    });
    await schreibe({ folders: plan.ordner, sets: plan.stapel });
    melde();
  }

  /* ------------------------------ Stapel ------------------------------ */

  async function stapelAnlegen(titel, folderId = null) {
    const s = model.neuerStapel(titel || "Neuer Stapel", folderId);
    setze({ stapel: [...zustand.stapel, s] });
    await schreibe({ sets: [s] });
    melde();
    return s;
  }

  /*
   * Kartenzustaende tragen Stapel und Fach mit sich, und Tageslimit, Pensum
   * und Balken der Faecher lesen genau diese Felder. Wechselt eine Karte den
   * Stapel oder ein Stapel das Fach, muessen die Zustaende nachziehen — sonst
   * zaehlt die Karte stillschweigend weiter fuer das alte Fach.
   */
  function zustaendeMit(passt, aenderung, zeit) {
    return Object.values(zustand.zustaende).filter(passt)
      .map((z) => ({ ...z, ...aenderung, updatedAt: zeit }));
  }

  async function stapelAendern(kennung, aenderung) {
    const alt = zustand.stapel.find((s) => s.id === kennung);
    if (!alt) return;
    const zeit = jetzt();
    const neu = { ...alt, ...aenderung, updatedAt: zeit };
    /* Wer das Fach wechselt, verlässt den Fachordner des alten Fachs. */
    if ("subjectId" in aenderung && !("folderId" in aenderung))
      neu.folderId = fachordner.ordnerNachFachwechsel(alt, zustand.ordner, aenderung.subjectId);
    const nach = "subjectId" in aenderung && (aenderung.subjectId || null) !== (alt.subjectId || null)
      ? zustaendeMit((z) => z.setId === kennung, { subjectId: aenderung.subjectId || null }, zeit)
      : [];
    setze({
      stapel: ersetzeIn(zustand.stapel, [neu]),
      ...(nach.length ? { zustaende: { ...zustand.zustaende, ...verzeichnis(nach) } } : {}),
    });
    await schreibe({ sets: [neu], cardstates: nach });
    melde();
  }

  async function stapelLoeschen(kennung) {
    const zeit = jetzt();
    const tot = (r) => ({ ...r, deleted: true, geloescht: zeit, updatedAt: zeit });
    const s = zustand.stapel.find((x) => x.id === kennung);
    const kartenWeg = zustand.karten.filter((k) => k.setId === kennung);
    setze({
      stapel: zustand.stapel.filter((x) => x.id !== kennung),
      karten: zustand.karten.filter((k) => k.setId !== kennung),
    });
    await schreibe({ sets: s ? [tot(s)] : [], cards: kartenWeg.map(tot) });
    melde();
  }

  /* Tonaufnahmen haengen an der Kennung der Karte. Eine Kopie bekaeme ohne
     diesen Schritt die eigene Stimme nicht mit. Nachgesehen wird gezielt je
     Karte und Seite, statt alle Aufnahmen samt Inhalt zu laden. */
  async function toeneMitnehmen(paare) {
    const kopien = [];
    for (const { alt, neu } of paare) {
      for (const seite of ["t", "d"]) {
        const rec = await db.get("media", tonSchluessel(alt, seite)).catch(() => null);
        if (!rec?.blob || rec.deleted) continue;
        kopien.push({ ...rec, id: tonSchluessel(neu, seite), cardId: neu, updatedAt: jetzt() });
      }
    }
    if (kopien.length) await schreibe({ media: kopien });
  }

  /** Legt eine Kopie eines Stapels samt Karten an. */
  async function stapelVervielfaeltigen(kennung) {
    const vorlage = zustand.stapel.find((s) => s.id === kennung);
    if (!vorlage) return null;
    const kopie = {
      ...model.neuerStapel(vorlage.title + " (Kopie)", vorlage.folderId),
      description: vorlage.description, termLang: vorlage.termLang,
      defLang: vorlage.defLang, termLabel: vorlage.termLabel, defLabel: vorlage.defLabel,
      subjectId: vorlage.subjectId || null,
      ...(vorlage.richtungen ? { richtungen: vorlage.richtungen } : {}),
    };
    const alte = model.sortiereKarten(zustand.karten.filter((k) => k.setId === kennung));
    const neueKarten = kopienVon(alte, kopie.id, { start: 0, neueId: () => model.id("k"), jetzt: jetzt() });
    setze({ stapel: [...zustand.stapel, kopie], karten: [...zustand.karten, ...neueKarten] });
    await schreibe({ sets: [kopie], cards: neueKarten });
    await toeneMitnehmen(alte.map((k, i) => ({ alt: k.id, neu: neueKarten[i].id })));
    melde();
    return kopie;
  }

  /* ------------------------------ Karten ------------------------------ */

  const naechste = (setId) => naechsteStelle(zustand.karten, setId);

  /* `abschnitt`: die neue Karte kommt ans Ende dieses Abschnitts. */
  async function karteAnlegen(setId, term = "", definition = "", abschnitt = null) {
    const k = { ...model.neueKarte(setId, term, definition, naechste(setId)),
      ...(abschnitt ? { abschnitt } : {}) };
    setze({ karten: [...zustand.karten, k] });
    await schreibe({ cards: [k] });
    if (abschnitt) await nachAnzeigeOrdnen(setId);
    melde();
    return k;
  }

  /**
   * Eine leere Karte mitten im Stapel, vor dem Eintrag `index` der Liste im
   * Editor (core/abschnitte.js). `angelegt(karte)` läuft sofort, noch vor dem
   * Schreiben — so kann das Feld im selben Tipp den Zeiger bekommen (am
   * iPhone geht sonst die Tastatur nicht auf).
   */
  async function karteEinfuegen(setId, index, angelegt = null) {
    const s = zustand.stapel.find((x) => x.id === setId);
    if (!s) return null;
    const liste = gliedern.gliederung(
      zustand.karten.filter((k) => k.setId === setId && !k.deleted), s.abschnitte || []);
    const { abschnitt, order } = gliedern.einfuegeStelle(liste, index);
    const k = { ...model.neueKarte(setId, "", "", order ?? naechste(setId)),
      ...(abschnitt ? { abschnitt } : {}) };
    setze({ karten: [...zustand.karten, k] });
    /* Kein Platz mehr zwischen den Nachbarn: dann doch alles neu zählen. */
    const folge = order === null ? gliedern.folgeVon(liste) : null;
    folge?.splice(index, 0, k.id);
    const geschrieben = schreibe({ cards: [k] });
    angelegt?.(k);
    await geschrieben;
    if (folge) await kartenGliedern(setId, folge);
    melde();
    return k;
  }

  /** `woher` gesetzt: Die Karten warten, bis sie durchgesehen sind (core/neuekarten.js). */
  async function kartenAnlegenViele(setId, paare, { woher = null } = {}) {
    const start = naechste(setId);
    const wartet = woher === null ? null : { seit: jetzt(), woher };
    const neue = paare.map((p, i) => {
      /* Jeder Einleseweg kommt hier vorbei (Text, Quizlet, Datei, Stapeldatei,
         Sprachmodell): {{…}} auf der Vorderseite heißt Lückentext. */
      const art = model.artBeimEinlesen(p.art, p.term);
      const definition = art === "cloze" && model.nurLueckenLoesungen(p.term, p.definition)
        ? "" : p.definition || "";
      return {
      ...model.neueKarte(setId, p.term || "", definition, start + i),
      termImage: p.termImage || null, defImage: p.defImage || null, hint: p.hint || "",
      // Lückentext, Rechenweg samt Schritten, Aufgabe.
      ...(art !== "frei" ? { art } : {}),
      ...(Array.isArray(p.schritte) ? { schritte: p.schritte } : {}),
      ...(p.starred ? { starred: true } : {}),
      ...(p.created_by ? { created_by: p.created_by } : {}),
      ...(p.abschnitt ? { abschnitt: p.abschnitt } : {}),
      ...(p.pflicht ? { pflicht: p.pflicht } : {}),
      ...(p.operator ? { operator: p.operator } : {}),
      ...(p.minuten ? { minuten: p.minuten } : {}),
      ...(p.masken ? { masken: p.masken } : {}),
      ...(p.diagramm ? { diagramm: p.diagramm } : {}),
      ...(wartet ? { wartet } : {}),
      };
    });
    setze({ karten: [...zustand.karten, ...neue] });
    await schreibe({ cards: neue });
    melde();
    return neue;
  }

  /**
   * Ändert eine Karte. Wird dabei ihr Inhalt überarbeitet, sind ihre
   * gesperrten Richtungen wieder frei — genau dafür ist die Sperre da: Die
   * Karte war zu groß, jetzt ist sie es vielleicht nicht mehr.
   */
  async function karteAendern(kennung, aenderung) {
    const alt = zustand.karten.find((k) => k.id === kennung);
    if (!alt) return;
    const zeit = jetzt();
    const neu = { ...alt, ...aenderung, updatedAt: zeit };
    const ueberarbeitet = INHALT.some((f) => f in aenderung && aenderung[f] !== alt[f]);
    const frei = ueberarbeitet
      ? Object.values(zustand.zustaende)
        .filter((z) => z.cardId === kennung && z.gesperrt).map((z) => freigeben(z, zeit))
      : [];
    setze({
      karten: ersetzeIn(zustand.karten, [neu]),
      ...(frei.length ? { zustaende: { ...zustand.zustaende, ...verzeichnis(frei) } } : {}),
    });
    await schreibe({ cards: [neu], cardstates: frei });
    melde();
  }

  /** Mehrere Karten in einem Zug ändern, `aenderung` als Felder oder als Funktion der Karte; nur für Felder neben dem Inhalt. */
  async function kartenAendernViele(kennungen, aenderung) {
    const menge = new Set(kennungen);
    const zeit = jetzt();
    const neu = zustand.karten.filter((k) => menge.has(k.id)).map((k) => ({ ...k, ...(typeof aenderung === "function" ? aenderung(k) : aenderung), updatedAt: zeit }));
    if (!neu.length) return 0;
    setze({ karten: ersetzeIn(zustand.karten, neu) });
    await schreibe({ cards: neu });
    melde();
    return neu.length;
  }

  async function karteLoeschen(kennung) {
    const alt = zustand.karten.find((k) => k.id === kennung);
    if (!alt) return;
    setze({ karten: zustand.karten.filter((k) => k.id !== kennung) });
    await schreibe({ cards: [{ ...alt, deleted: true, geloescht: undefined, updatedAt: jetzt() }] });
    melde();
  }

  /** Kopien in einen Stapel — derselbe fuers Duplizieren. Lernstand neu. */
  async function kartenKopieren(kennungen, zielSetId) {
    const menge = new Set(kennungen);
    const vorlagen = zustand.karten.filter((k) => menge.has(k.id))
      .sort((a, b) => (a.setId === b.setId ? a.order - b.order : a.setId.localeCompare(b.setId)));
    if (!vorlagen.length) return [];
    const neue = kopienVon(vorlagen, zielSetId, {
      start: naechste(zielSetId), neueId: () => model.id("k"), jetzt: jetzt(),
    });
    setze({ karten: [...zustand.karten, ...neue] });
    await schreibe({ cards: neue });
    await toeneMitnehmen(vorlagen.map((v, i) => ({ alt: v.id, neu: neue[i].id })));
    melde();
    return neue;
  }

  /** Karten wechseln den Stapel. Sie bleiben dieselben, samt Lernstand. */
  async function kartenVerschieben(kennungen, zielSetId) {
    const ziel = zustand.stapel.find((s) => s.id === zielSetId);
    if (!ziel) return 0;
    const menge = new Set(kennungen);
    let stelle = naechste(zielSetId);
    const zeit = jetzt();
    const bewegt = zustand.karten
      .filter((k) => menge.has(k.id) && k.setId !== zielSetId)
      .sort((a, b) => a.order - b.order)
      .map((k) => ({ ...k, setId: zielSetId, order: stelle++, updatedAt: zeit }));
    if (!bewegt.length) return 0;
    const ids = new Set(bewegt.map((k) => k.id));
    const nach = zustaendeMit((z) => ids.has(z.cardId),
      { setId: zielSetId, subjectId: ziel.subjectId || null }, zeit);
    setze({
      karten: ersetzeIn(zustand.karten, bewegt),
      zustaende: { ...zustand.zustaende, ...verzeichnis(nach) },
    });
    await schreibe({ cards: bewegt, cardstates: nach });
    melde();
    return bewegt.length;
  }

  /**
   * Stapel zusammenführen (16.12.2026): Die Karten der Quellen ziehen in den
   * Ziel­stapel um, mit Kennung und Lernstand (Regel 36); jede Quelle wird ein
   * Abschnitt. Die leeren Quellen gehen in den Papierkorb. Ein Zug.
   */
  async function stapelZusammenfuehren(zielSetId, quellIds) {
    const ziel = zustand.stapel.find((s) => s.id === zielSetId);
    if (!ziel) return 0;
    const quellen = quellIds.map((id) => zustand.stapel.find((s) => s.id === id))
      .filter((q) => q && q.id !== zielSetId && !q.deleted);
    if (!quellen.length) return 0;
    const zeit = jetzt();
    const plan = gliedern.zusammenfuehrenPlan(ziel, quellen, zustand.karten, () => model.id("a"));
    const nach = new Map(plan.aenderungen.map((a) => [a.id, a]));
    const bewegt = zustand.karten.filter((k) => nach.has(k.id))
      .map((k) => ({ ...k, ...nach.get(k.id), updatedAt: zeit }));
    const zustaende = zustaendeMit((z) => nach.has(z.cardId),
      { setId: zielSetId, subjectId: ziel.subjectId || null }, zeit);
    const neuesZiel = { ...ziel, abschnitte: plan.abschnitte, updatedAt: zeit };
    const quellIdsWeg = new Set(quellen.map((q) => q.id));
    const graeber = quellen.map((q) => ({ ...q, deleted: true, updatedAt: zeit }));
    setze({
      karten: ersetzeIn(zustand.karten, bewegt),
      zustaende: { ...zustand.zustaende, ...verzeichnis(zustaende) },
      stapel: zustand.stapel.filter((s) => !quellIdsWeg.has(s.id))
        .map((s) => (s.id === zielSetId ? neuesZiel : s)),
    });
    await schreibe({ cards: bewegt, cardstates: zustaende, sets: [neuesZiel, ...graeber] });
    melde();
    return bewegt.length;
  }

  /** Mehrere Karten in den Papierkorb — als Grabsteine, wie eine einzelne. */
  async function kartenLoeschenViele(kennungen) {
    const menge = new Set(kennungen);
    const zeit = jetzt();
    const weg = zustand.karten.filter((k) => menge.has(k.id))
      .map((k) => ({ ...k, deleted: true, updatedAt: zeit }));
    if (!weg.length) return 0;
    setze({ karten: zustand.karten.filter((k) => !menge.has(k.id)) });
    await schreibe({ cards: weg });
    melde();
    return weg.length;
  }

  /** Neue Reihenfolge festlegen (Liste von Kartenkennungen). */
  /* ------------------------------ Abschnitte ----------------------------- */

  /*
   * Reihenfolge und Abschnitt aus der angezeigten Liste übernehmen (nach dem
   * Ziehen). `folge` enthält Karten und Abschnitte, siehe core/abschnitte.js.
   * Alles in einem Schreibvorgang: Eine halb übernommene Umsortierung stünde
   * sonst nach einem Neuladen anders da als zuvor.
   */
  async function kartenGliedern(setId, folge) {
    const { reihenfolge, abschnittVon, abschnitte: abschnittFolge } = gliedern.ausFolge(folge);
    const rang = new Map(reihenfolge.map((k, i) => [k, i]));
    const zeit = jetzt();
    /* Wurde eine Überschrift über eine andere gezogen, ändert sich auch die
       Reihenfolge der Abschnitte am Stapel. */
    const s = zustand.stapel.find((x) => x.id === setId);
    if (s?.abschnitte?.length) {
      const neu = gliedern.abschnitteOrdnen(s.abschnitte, abschnittFolge);
      if (neu.some((a, i) => a.id !== s.abschnitte[i].id)) {
        const stapelNeu = { ...s, abschnitte: neu, updatedAt: zeit };
        setze({ stapel: ersetzeIn(zustand.stapel, [stapelNeu]) });
        await schreibe({ sets: [stapelNeu] });
      }
    }
    const geaendert = zustand.karten
      .filter((k) => k.setId === setId && rang.has(k.id)
        && (k.order !== rang.get(k.id) || (k.abschnitt || null) !== abschnittVon.get(k.id)))
      .map((k) => ({ ...k, order: rang.get(k.id), abschnitt: abschnittVon.get(k.id), updatedAt: zeit }));
    if (!geaendert.length) return;
    setze({ karten: ersetzeIn(zustand.karten, geaendert) });
    await schreibe({ cards: geaendert });
    melde();
  }

  /* Die Reihenfolge an die Anzeige angleichen — nach jeder Änderung an den
     Abschnitten, damit Übungsmodi in derselben Folge abfragen. */
  async function nachAnzeigeOrdnen(setId) {
    const s = zustand.stapel.find((x) => x.id === setId);
    const karten = zustand.karten.filter((k) => k.setId === setId && !k.deleted);
    await kartenGliedern(setId, gliedern.folgeVon(gliedern.gliederung(karten, s?.abschnitte || [])));
  }

  async function abschnitteSetzen(setId, abschnitte) {
    await stapelAendern(setId, { abschnitte });
    await nachAnzeigeOrdnen(setId);
  }

  async function abschnittAnlegen(setId, titel = "") {
    const s = zustand.stapel.find((x) => x.id === setId);
    if (!s) return null;
    const a = { id: model.id("a"), titel };
    await abschnitteSetzen(setId, [...(s.abschnitte || []), a]);
    return a;
  }

  async function abschnittUmbenennen(setId, id, titel) {
    const s = zustand.stapel.find((x) => x.id === setId);
    if (!s) return;
    await stapelAendern(setId, {
      abschnitte: (s.abschnitte || []).map((a) => (a.id === id ? { ...a, titel } : a)),
    });
  }

  async function abschnittRuecken(setId, id, richtung) {
    const s = zustand.stapel.find((x) => x.id === setId);
    if (!s) return;
    await abschnitteSetzen(setId, gliedern.abschnittRuecken(s.abschnitte || [], id, richtung));
  }

  /* Entfernt nur die Überschrift; die Karten gehen in den Abschnitt davor. */
  async function abschnittEntfernen(setId, id) {
    const s = zustand.stapel.find((x) => x.id === setId);
    if (!s) return;
    const { abschnitte, ziel } = gliedern.abschnittEntfernen(s.abschnitte || [], id);
    const zeit = jetzt();
    const umzug = zustand.karten.filter((k) => k.setId === setId && k.abschnitt === id)
      .map((k) => ({ ...k, abschnitt: ziel, updatedAt: zeit }));
    if (umzug.length) {
      setze({ karten: ersetzeIn(zustand.karten, umzug) });
      await schreibe({ cards: umzug });
    }
    await abschnitteSetzen(setId, abschnitte);
  }

  async function kartenOrdnen(reihenfolge) {
    const rang = new Map(reihenfolge.map((k, i) => [k, i]));
    const zeit = jetzt();
    const geaendert = zustand.karten
      .filter((k) => rang.has(k.id) && k.order !== rang.get(k.id))
      .map((k) => ({ ...k, order: rang.get(k.id), updatedAt: zeit }));
    if (!geaendert.length) return;
    setze({ karten: ersetzeIn(zustand.karten, geaendert) });
    await schreibe({ cards: geaendert });
    melde();
  }

  /** Vorder- und Rückseite aller Karten eines Stapels tauschen. */
  async function seitenTauschen(setId) {
    const zeit = jetzt();
    const neu = zustand.karten.filter((k) => k.setId === setId).map((k) => ({
      ...k, term: k.definition, definition: k.term,
      termImage: k.defImage, defImage: k.termImage,
      termImageOriginal: k.defImageOriginal || null, defImageOriginal: k.termImageOriginal || null,
      updatedAt: zeit,
    }));
    setze({ karten: ersetzeIn(zustand.karten, neu) });
    await schreibe({ cards: neu });
    melde();
  }

  /* ------------------------------ Lernstand --------------------------- */

  /**
   * Der Lernstand der sieben Übungsmodi — das alte Fächersystem.
   *
   * Zusätzlich wandert jede Übungsantwort als Review mit dem Vermerk
   * `practice` in die Historie. Sie füllt Statistik und Strähne, verschiebt
   * aber keinen Wiederholungstermin: Üben ist nicht Messen.
   */
  async function antwortVerbuchen(karte, richtung, qualitaet, zusatz = {}) {
    const zeit = jetzt();
    const vorherDa = Boolean(zustand.staende[karte.id]);
    const vorher = zustand.staende[karte.id] || model.neuerStand(karte.id, karte.setId);
    const nachher = bewerte(vorher, richtung === "dt" ? "dt" : "td", qualitaet, zeit);
    const derStapel = zustand.stapel.find((s) => s.id === karte.setId);
    const review = model.neuesReview({
      cardId: karte.id, richtung, setId: karte.setId,
      subjectId: zusatz.subjectId || derStapel?.subjectId || null,
      bewertung: qualitaet >= 2 ? 3 : qualitaet === 1 ? 2 : 1,
      antwortzeit: zusatz.antwortzeit || 0, erinnerungszeit: zusatz.erinnerungszeit || null,
      konfidenz: null, flag: "practice", modus: zusatz.modus || "uebung", zeit,
    });
    setze({
      staende: { ...zustand.staende, [karte.id]: nachher },
      reviews: [...zustand.reviews, review],
    });
    await schreibe({ progress: [nachher], reviews: [review] });
    melde();
    // Für „Rückgängig“ in den Karteikarten: was vorher galt (oder nichts).
    return { review, vorher: vorherDa ? vorher : null, kennung: karte.id };
  }

  /**
   * Nimmt eine Übungsantwort zurück (Karteikarten, 8.12.2026): die Antwort
   * mit Löschvermerk, der alte Übungsstand mit jetziger Zeit — wie
   * `abrufZuruecknehmen`, nur für `progress`. Termine waren nie berührt.
   */
  async function antwortZuruecknehmen({ review, vorher, kennung }) {
    if (!review) return;
    const zeit = jetzt();
    const weg = { ...review, deleted: true, updatedAt: zeit };
    const zurueck = { ...(vorher || model.neuerStand(kennung, review.setId)), updatedAt: zeit };
    setze({
      reviews: zustand.reviews.filter((r) => r.id !== review.id),
      staende: { ...zustand.staende, [kennung]: zurueck },
    });
    await schreibe({ reviews: [weg], progress: [zurueck] });
    melde();
  }

  async function standZuruecksetzen(setId) {
    const zeit = jetzt();
    const leer = Object.entries(zustand.staende)
      .filter(([, s]) => s.setId === setId)
      .map(([kennung]) => ({ ...model.neuerStand(kennung, setId), updatedAt: zeit }));
    setze({ staende: { ...zustand.staende, ...verzeichnis(leer) } });
    await schreibe({ progress: leer });
    melde();
  }

  /* --------------------------- Abrufen (FSRS) --------------------------- */

  /**
   * Verbucht einen Abruf: das Review und — wenn es zählt — den neuen
   * Kartenzustand, beides in einem Zug. Das ist der einzige Weg, auf dem sich
   * Wiederholungstermine ändern.
   */
  async function abrufVerbuchen({
    karte, stapel, richtung = "td", bewertung, konfidenz = null,
    antwortzeit = 0, eingabeLeer = false, flag = "normal", modus = "abrufen",
    fach = null, zeit = jetzt(), erinnerungszeit = null, kernpunkte = null, mitHinweis = false,
  }) {
    // Der Termin rechnet mit allen früheren Antworten dieser Karte.
    if (verlaufKommt) await verlaufKommt;
    const subjectId = fach?.id || stapel?.subjectId || null;
    const schluessel = karte.id + ":" + richtung;

    // Durchklicken wird festgehalten, zählt aber nicht (§5).
    const echt = istPlausibel({ antwortzeit });
    const wirklichesFlag = flag === "normal" && !echt ? "implausible" : flag;

    const review = model.neuesReview({
      cardId: karte.id, richtung, setId: karte.setId, subjectId,
      bewertung, antwortzeit, konfidenz, flag: wirklichesFlag, modus, zeit,
      ohneEingabe: eingabeLeer, erinnerungszeit, mitHinweis,
    });
    // Welche Maßnahmen galten (für die Auswertung, core/massnahmen.js).
    if (wirklichesFlag === "normal" || wirklichesFlag === "implausible")
      review.massnahmen = aktiveMassnahmen(zustand.einstellungen);
    // Mit welchen Parametern geplant wurde (core/optimierer.js).
    if (wirklichesFlag === "normal" && eigeneParameterAktiv()) review.planer = "eigen";
    // Kernpunkt-Abgleich (M1): Zahl, abgehakt, vorbelegt, gewählt.
    if (kernpunkte) review.kernpunkte = { ...kernpunkte, gewaehlt: bewertung };

    const vorher = zustand.zustaende[schluessel];
    let neuerStand = null;
    let zuSchreiben = null;
    if (wirklichesFlag === "normal") {
      const basis = vorher || neuerZustand(karte.id, richtung, karte.setId, subjectId, zeit);
      neuerStand = standNachAntwort({
        basis, review, fach, einstellungen: zustand.einstellungen,
        historie: [...zustand.reviews.filter((r) => r.cardId === karte.id && r.richtung === richtung), review],
      });
      zuSchreiben = neuerStand;
    } else if (!vorher) {
      // Zustand unberührt lassen, aber die Zugehörigkeit festhalten, damit
      // die Karte in Übersichten auftaucht.
      zuSchreiben = neuerZustand(karte.id, richtung, karte.setId, subjectId, zeit);
    }

    setze({
      reviews: [...zustand.reviews, review],
      ...(zuSchreiben ? { zustaende: { ...zustand.zustaende, [schluessel]: zuSchreiben } } : {}),
    });
    await schreibe({ reviews: [review], cardstates: zuSchreiben ? [zuSchreiben] : [] });
    melde();
    // `vorher` für „Rückgängig": der Zustand vor dieser Bewertung (oder keiner).
    return { review, zustand: neuerStand, vorher: vorher || null, schluessel };
  }

  /**
   * Nimmt eine Bewertung zurück — für den Fehlgriff, „Gut" statt „Nochmal".
   *
   * Die Bewertung wird gelöscht (mit Löschvermerk, damit auch andere Geräte
   * sie verwerfen), der Kartenzustand kehrt zu dem davor zurück. War die
   * Karte vorher neu, wird sie wieder neu. Der zurückgeholte Zustand trägt
   * die jetzige Zeit: Er ist die jüngste Fassung, und der Abgleich soll ihn
   * übernehmen, nicht den verworfenen.
   */
  async function abrufZuruecknehmen({ review, schluessel, vorher }) {
    if (!review) return;
    const zeit = jetzt();
    const weg = { ...review, deleted: true, updatedAt: zeit };
    const [cardId, richtung] = schluessel.split(":");
    const zurueck = vorher
      ? { ...vorher, updatedAt: zeit }
      : neuerZustand(cardId, richtung, review.setId, review.subjectId, zeit);
    setze({
      reviews: zustand.reviews.filter((r) => r.id !== review.id),
      zustaende: { ...zustand.zustaende, [schluessel]: zurueck },
    });
    await schreibe({ reviews: [weg], cardstates: [zurueck] });
    melde();
  }

  /**
   * Die Übungsmodi melden hierher. Sie füllen die Historie und die Strähne,
   * verschieben aber keinen Termin — Üben ist nicht Messen.
   */
  function uebungVerbuchen({ karte, stapel, richtung = "td", gewusst, antwortzeit = 0, modus }) {
    return abrufVerbuchen({
      karte, stapel, richtung, bewertung: gewusst ? 3 : 1,
      antwortzeit, flag: "practice", modus,
    });
  }

  /** Eine gesperrte Karte wieder freigeben — alle ihre Richtungen. */
  async function karteEntsperren(cardId, richtung = null) {
    const zeit = jetzt();
    const frei = Object.values(zustand.zustaende)
      .filter((z) => z.cardId === cardId && z.gesperrt && (!richtung || z.richtung === richtung))
      .map((z) => freigeben(z, zeit));
    if (!frei.length) return;
    setze({ zustaende: { ...zustand.zustaende, ...verzeichnis(frei) } });
    await schreibe({ cardstates: frei });
    melde();
  }

  /** Lernstand eines Stapels im neuen Sinne verwerfen. */
  async function zustandZuruecksetzen(setId) {
    const zeit = jetzt();
    const leer = Object.values(zustand.zustaende).filter((z) => z.setId === setId)
      .map((z) => ({ ...neuerZustand(z.cardId, z.richtung, z.setId, z.subjectId, zeit),
        spur: { n: 0, x: 0, ab: zeit } }));
    setze({ zustaende: { ...zustand.zustaende, ...verzeichnis(leer) } });
    await schreibe({ cardstates: leer });
    melde();
  }

  /** Ergebnis einer Sitzung festhalten — Grundlage für die Statistik. */
  async function sitzungMerken(eintrag) {
    const zeit = jetzt();
    const rec = { id: model.id("z"), zeit, tag: tagesSchluessel(zeit), updatedAt: zeit, ...eintrag };
    setze({ sitzungen: [...zustand.sitzungen, rec] });
    await schreibe({ sessions: [rec] });
    return rec;
  }

  /* ------------------------------ Entwürfe ------------------------------ */

  const tot = (r, zeit = jetzt()) => ({ ...r, deleted: true, updatedAt: zeit });

  /** Allgemeines Muster: einen Eintrag einer Liste ändern und schreiben. */
  async function aendereIn(feld, ablage, kennung, aendern) {
    const alt = zustand[feld].find((x) => x.id === kennung);
    if (!alt) return null;
    const neu = { ...aendern(alt), updatedAt: jetzt() };
    setze({ [feld]: ersetzeIn(zustand[feld], [neu]) });
    await schreibe({ [ablage]: [neu] });
    melde();
    return neu;
  }
  async function entferneAus(feld, ablage, kennung) {
    const alt = zustand[feld].find((x) => x.id === kennung);
    if (!alt) return;
    setze({ [feld]: zustand[feld].filter((x) => x.id !== kennung) });
    await schreibe({ [ablage]: [tot(alt)] });
    melde();
  }
  async function fuegeHinzu(feld, ablage, neue) {
    const liste = Array.isArray(neue) ? neue : [neue];
    if (!liste.length) return liste;
    setze({ [feld]: [...zustand[feld], ...liste] });
    await schreibe({ [ablage]: liste });
    melde();
    return neue;
  }

  const entwuerfeAnlegen = (neue) => fuegeHinzu("entwuerfe", "drafts", neue);
  const entwurfAendern = (kennung, aenderung) =>
    aendereIn("entwuerfe", "drafts", kennung, (e) => ({ ...e, ...aenderung }));
  const entwurfVerwerfen = (kennung) => entferneAus("entwuerfe", "drafts", kennung);

  /**
   * Aus einem Entwurf wird eine Karte.
   * `herkunft` hält fest, wer die Rückseite geschrieben hat — das ist die
   * einzige Zahl, an der später abzulesen ist, ob die App noch beim Lernen
   * hilft oder nur noch Decks füllt.
   */
  async function entwurfUebernehmen(entwurf, rueckseite, herkunft, zusatz = {}) {
    const karte = { ...model.karteAusEntwurf(entwurf, rueckseite, herkunft), order: naechste(entwurf.setId), ...zusatz };
    const alt = zustand.entwuerfe.find((e) => e.id === entwurf.id);
    setze({
      karten: [...zustand.karten, karte],
      entwuerfe: zustand.entwuerfe.filter((e) => e.id !== entwurf.id),
    });
    await schreibe({ cards: [karte], drafts: alt ? [tot(alt)] : [] });
    melde();
    return karte;
  }

  /** Doch noch nicht: Der Entwurf ist wieder da, die Karte daraus ganz weg. */
  async function entwurfZurueck(entwurf, karteId = null) {
    const zeit = jetzt();
    const wieder = { ...entwurf, deleted: false, updatedAt: zeit };
    const karte = karteId && zustand.karten.find((k) => k.id === karteId);
    setze({
      karten: karte ? zustand.karten.filter((k) => k !== karte) : zustand.karten,
      entwuerfe: [...zustand.entwuerfe.filter((e) => e.id !== entwurf.id), wieder],
    });
    await schreibe({ drafts: [wieder], cards: karte ? [{ ...tot(karte, zeit), geloescht: zeit, endgueltig: zeit }] : [] });
    melde();
  }

  /* ----------------------------- Erklärungen ---------------------------- */

  const erklaerungAnlegen = ({ thema, subjectId = null, setId = null }) =>
    fuegeHinzu("erklaerungen", "explanations", model.neueErklaerung({ thema, subjectId, setId }));
  /** Hängt eine überarbeitete Fassung an — nichts wird überschrieben. */
  const erklaerungFortschreiben = (kennung, text, luecken) =>
    aendereIn("erklaerungen", "explanations", kennung, (x) => model.mitFassung(x, text, luecken));
  const erklaerungLoeschen = (kennung) => entferneAus("erklaerungen", "explanations", kennung);

  /* --------------------------- Prüfungssimulation ----------------------- */

  const pruefungAnlegen = (angaben) => fuegeHinzu("pruefungen", "exams", model.neuePruefung(angaben));
  const pruefungAendern = (kennung, aenderung) =>
    aendereIn("pruefungen", "exams", kennung, (p) => ({ ...p, ...aenderung }));
  const pruefungLoeschen = (kennung) => entferneAus("pruefungen", "exams", kennung);

  /* ----------------------------- Punkte (Noten) ------------------------- */

  /*
   * Ein Datensatz je Fach und Halbjahr. Die Leistungen liegen als Liste
   * darin — sie gehoeren untrennbar zum Fach, und einzeln abgelegt waeren sie
   * beim Abgleich eine Quelle halber Zustaende.
   */
  const notenfachAnlegen = (angaben) => fuegeHinzu("notenfaecher", "noten", noten.neuesNotenfach(angaben));
  const notenfachAendern = (kennung, aenderung) =>
    aendereIn("notenfaecher", "noten", kennung, (n) => ({ ...n, ...aenderung }));
  const notenfachLoeschen = (kennung) => entferneAus("notenfaecher", "noten", kennung);

  /* Jede Leistung trägt ihren eigenen Stand (`geaendert`), gelöschte stehen
     in `entfernt` — damit der Abgleich zwei Geräte je Leistung
     zusammenführen kann (notenMischen in core/abgleich.js). */
  async function leistungAnlegen(fachId, angaben) {
    const l = { ...noten.neueLeistung(angaben), geaendert: jetzt() };
    await aendereIn("notenfaecher", "noten", fachId,
      (n) => ({ ...n, leistungen: [...(n.leistungen || []), l] }));
    return l;
  }
  const leistungAendern = (fachId, leistungId, aenderung) =>
    aendereIn("notenfaecher", "noten", fachId, (n) => ({
      ...n, leistungen: (n.leistungen || []).map((l) => (l.id === leistungId
        ? { ...l, ...aenderung, geaendert: jetzt() } : l)),
    }));
  const leistungLoeschen = (fachId, leistungId) =>
    aendereIn("notenfaecher", "noten", fachId, (n) => ({
      ...n, leistungen: (n.leistungen || []).filter((l) => l.id !== leistungId),
      entfernt: { ...(n.entfernt || {}), [leistungId]: jetzt() },
    }));
  /* Rückgängig nach dem Löschen: an derselben Stelle, mit neuer Kennung —
     die alte steht schon als gelöscht im Abgleich. */
  const leistungZurueck = (fachId, leistung, stelle) =>
    aendereIn("notenfaecher", "noten", fachId, (n) => {
      const leistungen = [...(n.leistungen || [])];
      leistungen.splice(stelle, 0, { ...noten.neueLeistung(leistung), geaendert: jetzt() });
      return { ...n, leistungen };
    });

  /* ------------------------------- Fächer ------------------------------- */

  async function fachAnlegen(name, farbe = null, zusatz = {}) {
    const f = { ...model.neuesFach(name || "Neues Fach", farbe), ...zusatz };
    await fuegeHinzu("faecher", "subjects", f);
    return f;
  }
  const fachAendern = (kennung, aenderung) =>
    aendereIn("faecher", "subjects", kennung, (f) => ({ ...f, ...aenderung }));

  /**
   * Fächer in eine eigene Reihenfolge bringen (Ziehen auf der Fächerseite,
   * 3.12.2026). Geschrieben wird nur, wessen Platz sich ändert — sonst
   * überschrieben die neuen Zeitstempel beim Abgleich Änderungen anderswo.
   */
  async function faecherOrdnen(reihenfolge) {
    const rang = new Map(reihenfolge.map((k, i) => [k, i]));
    const zeit = jetzt();
    const geaendert = zustand.faecher
      .filter((f) => rang.has(f.id) && f.reihenfolge !== rang.get(f.id))
      .map((f) => ({ ...f, reihenfolge: rang.get(f.id), updatedAt: zeit }));
    if (!geaendert.length) return;
    setze({ faecher: ersetzeIn(zustand.faecher, geaendert) });
    await schreibe({ subjects: geaendert });
    melde();
  }

  /** Das Fach verschwindet; die Stapel darin bleiben und werden fachlos. */
  async function fachLoeschen(kennung) {
    const zeit = jetzt();
    const f = zustand.faecher.find((x) => x.id === kennung);
    const stapelNeu = zustand.stapel.filter((s) => s.subjectId === kennung)
      .map((s) => ({ ...s, subjectId: null, updatedAt: zeit }));
    const nach = zustaendeMit((z) => z.subjectId === kennung, { subjectId: null }, zeit);
    /* Die Ordner des Fachs werden gewöhnliche Ordner: Sie stehen danach im
       Ordnerbaum unter „Stapel verwalten", samt ihren Stapeln. */
    const ordnerNeu = zustand.ordner.filter((o) => o.subjectId === kennung)
      .map((o) => ({ ...o, subjectId: null, updatedAt: zeit }));
    setze({
      faecher: zustand.faecher.filter((x) => x.id !== kennung),
      stapel: ersetzeIn(zustand.stapel, stapelNeu),
      ordner: ersetzeIn(zustand.ordner, ordnerNeu),
      zustaende: { ...zustand.zustaende, ...verzeichnis(nach) },
    });
    await schreibe({ subjects: f ? [tot(f, zeit)] : [], sets: stapelNeu, folders: ordnerNeu,
      cardstates: nach });
    melde();
  }

  /* ----------------------------- Papierkorb --------------------------- */

  async function papierkorbLesen() {
    const { folders, sets, cards } = await db.lesenMehrere(
      ["folders", "sets", "cards"], { mitGeloeschten: true });
    const drin = (x) => x.deleted && x.endgueltig !== geloeschtUm(x);
    return { ordner: folders.filter(drin), stapel: sets.filter(drin), karten: cards.filter(drin) };
  }

  const korbAlles = () => db.lesenMehrere(["folders", "sets", "cards"], { mitGeloeschten: true });

  /**
   * Holt Gelöschtes zurück. Ein Stapel bringt die Karten mit, die mit ihm
   * gelöscht wurden (derselbe Zeitstempel) — nicht aber Karten, die schon
   * vorher einzeln im Papierkorb lagen. Ein Ordner bringt alles mit, was
   * mit ihm ging. Die Antwort nimmt `zurueckInKorb`, falls es ein Versehen war.
   */
  async function wiederherstellen(art, kennung) {
    const alles = await korbAlles();
    const zeit = jetzt();
    const lebt = (r) => ({ ...r, deleted: false, geloescht: undefined, updatedAt: zeit });
    const da = new Set(alles.folders.filter((o) => !o.deleted).map((o) => o.id));
    const faecher = new Set(zustand.faecher.map((f) => f.id));
    const teil = mitgegangen(alles, art, kennung);
    for (const o of teil.ordner) da.add(o.id);
    /* Ist der Ordner darüber oder das Fach weg, steht es danach frei. */
    const frei = (r) => ({ ...lebt(r), subjectId: faecher.has(r.subjectId) ? r.subjectId : null });
    const ordnerNeu = teil.ordner.map((o) => ({ ...frei(o), parentId: da.has(o.parentId) ? o.parentId : null }));
    const stapelNeu = teil.stapel.map((s) => ({ ...frei(s), folderId: da.has(s.folderId) ? s.folderId : null }));
    const kartenNeu = teil.karten.map(lebt);
    setze({
      ordner: [...zustand.ordner, ...ordnerNeu],
      stapel: [...zustand.stapel, ...stapelNeu],
      karten: [...zustand.karten, ...kartenNeu],
    });
    await schreibe({ folders: ordnerNeu, sets: stapelNeu, cards: kartenNeu });
    melde();
    return teil;
  }

  /** Doch nicht zurückholen: Alles liegt wieder im Papierkorb, mit seiner alten Frist. */
  async function zurueckInKorb(teil) {
    const zeit = jetzt();
    const platz = (r) => Object.fromEntries(["folderId", "parentId", "subjectId"].filter((f) => f in r).map((f) => [f, r[f]]));
    const wieder = (jetzige, alte) => {
      const nach = new Map(alte.map((r) => [r.id, r]));
      return jetzige.filter((r) => nach.has(r.id)).map((r) => ({ ...r, ...platz(nach.get(r.id)), deleted: true, geloescht: geloeschtUm(nach.get(r.id)), updatedAt: zeit }));
    };
    const folders = wieder(zustand.ordner, teil.ordner), sets = wieder(zustand.stapel, teil.stapel), cards = wieder(zustand.karten, teil.karten);
    const ohne = (liste, weg) => { const ids = new Set(weg.map((r) => r.id)); return liste.filter((r) => !ids.has(r.id)); };
    setze({ ordner: ohne(zustand.ordner, folders), stapel: ohne(zustand.stapel, sets), karten: ohne(zustand.karten, cards) });
    await schreibe({ folders, sets, cards });
    melde();
  }

  /**
   * Aus dem Papierkorb nehmen, ohne zurückzuholen. Der Grabstein bleibt, bis
   * die Frist um ist: Fehlte er, brächte das nächste Gerät alles wieder.
   * `endgueltig` nennt das Löschen, für das es gilt — kommt der Eintrag über
   * ein anderes Gerät zurück und geht noch einmal, liegt er wieder im Korb.
   */
  async function endgueltigLoeschen(art, kennung) {
    /* Ohne Kennung: alles, der Papierkorb wird geleert. */
    const teil = art === "alles" ? await papierkorbLesen() : mitgegangen(await korbAlles(), art, kennung);
    const zeit = jetzt();
    const weg = (r) => ({ ...r, geloescht: geloeschtUm(r), endgueltig: geloeschtUm(r), updatedAt: zeit });
    await schreibe({ folders: teil.ordner.map(weg), sets: teil.stapel.map(weg), cards: teil.karten.map(weg) });
    melde();
  }

  /* --------------------------- Kontowechsel --------------------------- */

  /* Unterlegene Fassungen aus dem Abgleich (core/unterlegen.js). Zurückgeholt
     werden nur die geschriebenen Felder, als gewöhnliche neue Änderung. */
  const unterlegeneLesen = async () => unterlegenesInWorten(await db.all("ueberholt"));
  async function unterlegeneZurueck(kennung) {
    const u = (await db.all("ueberholt")).find((x) => x.id === kennung);
    const [lesbar] = u ? unterlegenesInWorten([u]) : [];
    const neu = lesbar && await aendereIn(LADEN[u.ablage], u.ablage, u.satzId,
      (alt) => ({ ...alt, ...Object.fromEntries(lesbar.felder.map(({ feld }) => [feld, u.satz[feld]])) }));
    if (!neu) return false;
    await db.remove("ueberholt", kennung);
    return true;
  }

  /*
   * Für ein anderes Konto neu beginnen (core/konto.js, 2.12.2026): erst eine
   * Kopie in die Sicherungsdatenbank, dann alle Daten des Geräts leeren, die
   * zur Person gehören (auch Bilder, Aufnahmen, Sitzungen). Die Einstellungen
   * des Geräts bleiben. Die Datei zum Herunterladen erstellt die Oberfläche
   * vorher über `alsSicherung`.
   */
  async function datenFuerKontowechselLeeren() {
    await db.sicherungAnlegen("kontowechsel");
    await db.ersetzeUndSchreibe({ leeren: [...db.SYNCED, "media", "sessions", "ausgang", "ueberholt"] });
    setze(await einlesen());
  }

  /* ------------------------- Sicherung als Datei ---------------------- */

  /*
   * Die Sicherung, auf Wunsch ohne Medien. Gelesen wird in einem Zug, damit
   * die Datei einen Stand zeigt, der zusammenpasst.
   */
  async function alsSicherung({ mitMedien = true } = {}) {
    const felder = Object.entries(dbStandard.SICHERUNG_FELDER);
    const roh = await db.lesenMehrere(felder.map(([a]) => a), { mitGeloeschten: true });
    const eintraege = Object.fromEntries(felder.map(([ablage, feld]) => [feld, roh[ablage] || []]));
    const medien = mitMedien ? await db.all("media", { mitGeloeschten: true }) : [];
    const eingepackt = await Promise.all(medien.filter((m) => m.blob).map(async ({ blob, ...rest }) => ({
      ...rest,
      daten: await new Promise((fertig) => {
        const leser = new FileReader();
        leser.onload = () => fertig(leser.result);
        leser.onerror = () => fertig(null);
        leser.readAsDataURL(blob);
      }),
    })));
    return {
      fassung: FASSUNG, erzeugt: jetzt(), ...eintraege,
      bilder: eingepackt.filter((b) => b.daten), einstellungen: zustand.einstellungen,
      ohneMedien: !mitMedien,
    };
  }

  /**
   * Liest eine Sicherung ein — `ersetzen` oder dazulegen.
   *
   * Vorher liegt immer eine Kopie des jetzigen Stands in der zweiten
   * Datenbank. Geschrieben wird in einem Zug: Bricht es ab, ist nichts
   * verändert. → Bericht { geschrieben, aelter, ungueltig, medien }
   */
  async function ausSicherung(daten, ersetzen = false) {
    if (!daten || !Array.isArray(daten.stapel)) throw new Error("Unbekanntes Format");
    const zeit = jetzt();

    // Die Bilder erst auspacken — das geht nicht innerhalb eines Zugs.
    const medien = [];
    let kaputt = 0;
    for (const b of daten.bilder || []) {
      if (!istEintrag(b) || typeof b.daten !== "string") continue;
      const blob = blobAusDatenUrl(b.daten);
      if (!blob) { kaputt += 1; continue; }
      const rest = { ...b };
      delete rest.daten;
      medien.push({ ...rest, blob, type: blob.type, updatedAt: b.updatedAt || zeit });
    }

    await db.sicherungAnlegen(ersetzen ? "vor-ersetzen" : "vor-dazulegen");

    const felder = Object.entries(dbStandard.SICHERUNG_FELDER);
    const vorhanden = await db.lesenMehrere(felder.map(([a]) => a), { mitGeloeschten: true });
    const schreiben = {};
    const bericht = { geschrieben: 0, aelter: 0, ungueltig: 0, medien: 0, medienKaputt: kaputt };
    for (const [ablage, feld] of felder) {
      // Fehlt ein Feld (ältere Datei), bleibt die Ablage, wie sie ist —
      // auch beim Ersetzen. Sonst verschwänden etwa alle Lernzeiten, nur
      // weil die Datei älter ist als diese Ablage.
      if (!Array.isArray(daten[feld])) continue;
      const ausDatei = daten[feld].map((r) => inForm(ablage, r));
      const plan = ersetzen
        ? planErsetzen(vorhanden[ablage], ausDatei, zeit)
        : planDazulegen(vorhanden[ablage], ausDatei);
      schreiben[ablage] = plan.schreiben;
      bericht.geschrieben += plan.schreiben.length;
      bericht.aelter += plan.aelter || 0;
      bericht.ungueltig += plan.ungueltig || 0;
    }

    let leeren = [];
    /* Die Bilder hier weichen nur, wenn die aus der Datei vollständig da sind. */
    if (ersetzen && !daten.ohneMedien && !kaputt) {
      leeren = ["media"];
      schreiben.media = medien;
    } else if (medien.length) {
      const da = new Set((await db.all("media", { mitGeloeschten: true })).map((m) => m.id));
      schreiben.media = medien.filter((m) => !da.has(m.id));
    }
    bericht.medien = (schreiben.media || []).length;

    const aus = einstellungenInForm(daten.einstellungen, STANDARD_EINSTELLUNGEN);
    const einstellungen = ersetzen
      ? { ...STANDARD_EINSTELLUNGEN, ...aus, letzteSicherung: zustand.einstellungen.letzteSicherung }
      : { ...zustand.einstellungen,
        eigeneErscheinungsbilder: bilderZusammen(zustand.einstellungen.eigeneErscheinungsbilder,
          aus.eigeneErscheinungsbilder) };
    schreiben.settings = [{ key: "einstellungen", value: einstellungen }];

    await db.ersetzeUndSchreibe({ leeren, schreiben });
    parameterSetzen(einstellungen.planerParameter?.w || null);
    /* Kamen Antworten dazu, die der Lernstand hier noch nicht kennt? */
    const beruehrt = new Set((schreiben.reviews || []).map((r) => r.cardId + ":" + (r.richtung || "td")));
    await db.lernstaendeUmrechnen([...beruehrt], (x) => pruefeUndRechne({ ...x, einstellungen,
      fachVon: (id) => zustand.faecher.find((f) => f.id === id) || null }));
    setze({ einstellungen });
    await neuLaden();
    melde();
    return bericht;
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
  const lernzeitLesen = () => db.all("lernzeit");

  /* ------------------------------ Sonstiges --------------------------- */

  const setWolkeStand = (wolkeStand) => setze({ wolkeStand });
  const setAenderungsMelder = (fn) => { aenderungsMelder = fn || (() => {}); };
  const speicherfehlerVergessen = () => setze({ speicherfehler: null });

  const aktionen = {
    laden, neuLaden, beiNeuGeladen, stellenLesen, stellenSchreiben, setzeEinstellung, setzeEinstellungen,
    ordnerAnlegen, ordnerAendern, ordnerLoeschen, ordnerAufloesen,
    kartenGliedern, abschnittAnlegen, abschnittUmbenennen, abschnittRuecken, abschnittEntfernen,
    stapelAnlegen, stapelAendern, stapelLoeschen, stapelVervielfaeltigen,
    karteAnlegen, karteEinfuegen, kartenAnlegenViele, karteAendern, kartenAendernViele, karteLoeschen, kartenOrdnen,
    kartenKopieren, kartenVerschieben, stapelZusammenfuehren, kartenLoeschenViele, seitenTauschen,
    antwortVerbuchen, antwortZuruecknehmen, standZuruecksetzen, sitzungMerken,
    papierkorbLesen, wiederherstellen, zurueckInKorb, endgueltigLoeschen, unterlegeneLesen, unterlegeneZurueck,
    alsSicherung, ausSicherung, datenFuerKontowechselLeeren,
    setWolkeStand, setAenderungsMelder, speicherfehlerVergessen,
    fachAnlegen, fachAendern, fachLoeschen,
    faecherOrdnen, abrufVerbuchen, abrufZuruecknehmen, uebungVerbuchen, karteEntsperren, zustandZuruecksetzen,
    entwuerfeAnlegen, entwurfAendern, entwurfVerwerfen, entwurfUebernehmen, entwurfZurueck,
    erklaerungAnlegen, erklaerungFortschreiben, erklaerungLoeschen,
    pruefungAnlegen, pruefungAendern, pruefungLoeschen,
    notenfachAnlegen, notenfachAendern, notenfachLoeschen,
    leistungAnlegen, leistungAendern, leistungLoeschen, leistungZurueck,
    lernzeitSpeichern, lernzeitLesen,
  };

  return { lesen, abonnieren, aktionen };
}
