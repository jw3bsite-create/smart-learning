/*
 * Beispielbestand zum Ausprobieren.
 *
 * Legt einen vollständigen, in sich stimmigen Bestand an, passend zu den
 * Fächern, die es schon gibt: Fächer, Ordner, Stapel, alle vier Kartenarten, Bilder, Entwürfe, Erklärungen,
 * Prüfungssimulationen — und, das ist der Kern, eine erfundene Lernhistorie
 * über zwölf Wochen.
 *
 * Warum die Historie mitgerechnet wird und nicht bloß ein paar Zahlen
 * hingeschrieben werden: Strähne, Behaltenskurve, Kalibrierung, Lastprognose
 * und Fälligkeitsplan lesen alle aus denselben Rohdaten. Hingeschriebene
 * Kennzahlen wären untereinander widersprüchlich, und man sähe beim Ausprobieren
 * nicht, ob die Rechnung stimmt. Darum läuft hier der echte Planer über eine
 * erfundene Vergangenheit — Tag für Tag, Karte für Karte, mit denselben
 * Aufrufen, die auch das Abrufen benutzt.
 *
 * Jeder erzeugte Datensatz trägt `beispiel: true`. Daran, und nur daran,
 * erkennt `beispieldatenEntfernen` ihn wieder. Eigene Karten bleiben unberührt.
 */

import * as db from "./db.js";
import * as model from "./model.js";
import { alsDatensatz } from "./lernzeit.js";
import { lerntagBeginn } from "./util.js";
import { neuerZustand, bewerteKarte, NOTEN, KONFIDENZ, State } from "./fsrs.js";
import {
  ENGLISCH, SPANISCH, SPANISCH_LUECKEN, DEUTSCH, DEUTSCH_LUECKEN, DEUTSCH_SCHRITTE, CHEMIE, CHEMIE_LUECKEN, CHEMIE_SCHRITTE,
  EUROPA, SUEDAMERIKA, AFRIKA, ASIEN, NORDAMERIKA, VORGEMERKT, FLAGGEN,
} from "./beispiel-stoff.js";
import { FACHVORSCHLAEGE, gleichesFach } from "./erststart.js";

/**
 * Eine Flagge als Blob.
 *
 * Wird im Browser erzeugt und abgelegt wie ein hochgeladenes Bild auch — der
 * einzige Weg, Bildkarten ohne Dateiauswahl zu prüfen.
 */
function flaggenBlob(inhalt) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 60" width="270" height="180">'
    + '<rect width="90" height="60" fill="#fff"/>' + inhalt
    + '<rect width="90" height="60" fill="none" stroke="#00000022" stroke-width="1"/></svg>';
  return new Blob([svg], { type: "image/svg+xml" });
}

const TAG = 24 * 3600 * 1000;

/** Die Marke, an der Beispieldaten erkannt werden. */
export const MARKE = "beispiel";

/* ===================================================================== */
/*  Zufall mit Gedächtnis                                                */
/* ===================================================================== */

/**
 * Ein kleiner Zufallsgenerator mit festem Startwert (mulberry32).
 *
 * `Math.random` wäre einfacher, aber dann sähe jeder Durchlauf anders aus.
 * Mit festem Startwert bleiben Verlauf, Noten und Termine reproduzierbar — ein
 * Fehler in der Anzeige lässt sich zweimal hintereinander gleich hervorrufen.
 * Die Kennungen selbst sind es nicht: Sie kommen aus `id()` und müssen bei
 * jedem Anlegen neu sein, sonst überschriebe ein zweiter Bestand den ersten.
 */
function zufall(startwert = 20270601) {
  let a = startwert >>> 0;
  return function naechste() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ===================================================================== */
/*  Die erfundene Vergangenheit                                          */
/* ===================================================================== */

/**
 * Spielt für eine Karte und eine Richtung eine Lernhistorie durch.
 *
 * Gerechnet wird mit `bewerteKarte`, also mit demselben Planer wie im Betrieb.
 * Was hier herauskommt, ist deshalb kein geschätzter, sondern ein tatsächlich
 * erreichbarer Zustand.
 *
 * `koennen` ist die Wahrscheinlichkeit, die Karte zu wissen — je Karte fest,
 * damit sich zähe und leichte Karten voneinander unterscheiden.
 */
function historieFuer({ karte, richtung, setId, subjectId, fach, beginn, ende, koennen,
  ueberschaetzt, wuerfel, zaeh = false }) {
  const reviews = [];
  let zustand = neuerZustand(karte.id, richtung, setId, subjectId, beginn);
  let zeit = beginn;
  let runden = 0;

  while (zeit <= ende && runden < 60) {
    runden += 1;
    const w = wuerfel();
    /* Eine zähe Karte wird gelernt und immer wieder vergessen: in den
       Lernschritten gewusst, bei der Wiederholung nicht mehr. So entstehen
       die Rückfälle, nach denen die App eine Karte stilllegt. */
    const note = zaeh ? (zustand.state === State.Review ? NOTEN.NOCHMAL : NOTEN.GUT)
      : w < koennen * 0.3 ? NOTEN.LEICHT
      : w < koennen ? NOTEN.GUT
        : w < koennen + (1 - koennen) * 0.55 ? NOTEN.SCHWER
          : NOTEN.NOCHMAL;

    /* Die Selbsteinschätzung hängt mit der Note zusammen, aber nicht starr —
       sonst wäre die Kalibrierungsseite eine gerade Linie und zeigte nichts.
       Ein Fach ist absichtlich überschätzt: dort wird öfter „sicher" gesagt,
       als es die Trefferquote hergibt. */
    const s = wuerfel();
    let konfidenz;
    if (note >= NOTEN.GUT)
      konfidenz = s < 0.78 ? KONFIDENZ.SICHER
        : s < 0.96 ? KONFIDENZ.UNSICHER
          : KONFIDENZ.KEINE_AHNUNG;   // geraten und getroffen — kommt vor
    else if (ueberschaetzt) konfidenz = s < 0.45 ? KONFIDENZ.SICHER
      : s < 0.85 ? KONFIDENZ.UNSICHER : KONFIDENZ.KEINE_AHNUNG;
    else konfidenz = s < 0.12 ? KONFIDENZ.SICHER
      : s < 0.7 ? KONFIDENZ.UNSICHER : KONFIDENZ.KEINE_AHNUNG;

    // Antwortzeit: gewusste Karten gehen schneller. Nie unter der
    // Plausibilitätsschwelle — sonst würde die App die eigenen Beispieldaten
    // zu Recht als Durchklicken verwerfen.
    const antwortzeit = Math.round(2200 + wuerfel() * (note >= NOTEN.GUT ? 6000 : 13000));

    // Innerhalb des Tages eine Uhrzeit zwischen 15 und 21 Uhr.
    const tagesBeginn = new Date(zeit); tagesBeginn.setHours(15, 0, 0, 0);
    const zeitpunkt = Math.min(ende, Math.max(zeit,
      tagesBeginn.getTime() + Math.round(wuerfel() * 6 * 3600 * 1000)));

    reviews.push({
      ...model.neuesReview({
        cardId: karte.id, richtung, setId, subjectId,
        bewertung: note, antwortzeit, konfidenz, flag: "normal",
        modus: "abrufen", zeit: zeitpunkt,
      }),
      // Ohne diese Marke bliebe die Historie beim Entfernen liegen und
      // fütterte Strähne, Kalibrierung und Behaltenskurve weiter mit
      // Antworten auf Karten, die es nicht mehr gibt.
      [MARKE]: true,
    });

    zustand = bewerteKarte(zustand, note, {
      zielRetention: fach.zielRetention, maximalTage: fach.maximalTage,
      zeit: zeitpunkt,
    });

    const naechste = zustand.due;
    if (!naechste || naechste <= zeitpunkt) break;
    zeit = naechste;
  }

  // Kein Zustand ohne Review — sonst stünde eine Karte als „gelernt" da,
  // ohne dass je etwas geschehen wäre.
  if (!reviews.length) return null;
  return { zustand: { ...zustand, [MARKE]: true }, reviews };
}

/* ===================================================================== */
/*  Anlegen                                                              */
/* ===================================================================== */

const mitMarke = (rec) => ({ ...rec, [MARKE]: true });

/**
 * Karten, die im Beispielverlauf immer wieder danebengehen.
 *
 * Sie erreichen dadurch die Leech-Schwelle und werden von der App
 * stillgelegt. Das ist Absicht: Die Sperre ist eine der nützlichsten
 * Vorrichtungen des Systems — sie sagt, dass eine Karte zu groß geschnitten
 * ist — und wäre sonst am Beispielbestand nie zu sehen.
 */
const ZAEH = new Set([
  "Benin", "Eswatini", "Elfenbeinküste", "Äquatorialguinea",
]);

/**
 * Baut den ganzen Beispielbestand — ohne ihn zu schreiben.
 *
 * Getrennt vom Schreiben, damit sich das Ergebnis ohne Browser prüfen lässt.
 * Genau daran fehlte es zuerst: Die Reviews trugen die Marke nicht, und beim
 * Entfernen blieben tausend Antworten auf Karten liegen, die es nicht mehr
 * gab. Eine Prüfung hätte das in einer Sekunde gezeigt.
 *
 * `vorhandene`: die Fächer des Nutzers. Gibt es eines schon, kommen die Stapel
 * dorthin, ein zweites „Englisch“ entsteht nicht. Spanisch und Chemie gibt es
 * nur für den, der das Fach hat; die anderen könnten damit nichts anfangen.
 */
export function baueBeispieldaten({ jetzt = Date.now(), vorhandene = [] } = {}) {
  /* Heute ist noch nichts gelernt: Sonst begrüßte die Startseite mit „Genug für heute“. */
  const gesternSpaet = lerntagBeginn(jetzt) - 5 * 3600 * 1000;
  const wuerfel = zufall();
  const stapelListe = [];
  const kartenListe = [];
  const bilder = [];

  /* ------------------------------ Fächer ------------------------------- */
  const faecher = [];
  const farbe = (name) => FACHVORSCHLAEGE.find((f) => f.name === name)?.farbe;
  const meines = (name) => vorhandene.find((f) => !f.deleted && gleichesFach(f.name, name));
  const fachFuer = (name, zusatz) => {
    const da = meines(name);
    if (da) return da;
    const neu = mitMarke({ ...model.neuesFach(name, farbe(name) || "#3a8f5f"), ...zusatz });
    faecher.push(neu);
    return neu;
  };
  const geographie = fachFuer("Geographie", {
    zielRetention: 0.88, neuProTag: 20, richtungen: ["td", "dt"],
    // Ein Termin in sechs Wochen: daran lässt sich die Verdichtung vor der
    // Prüfung ansehen, ohne auf sie warten zu müssen.
    pruefungsdatum: jetzt + 42 * TAG,
  });
  const englisch = fachFuer("Englisch", { zielRetention: 0.9, neuProTag: 10 });
  /* Der Termin liegt in vier Tagen. Damit steht dieses Fach im Endspurt: Die
     App bietet dann alles quer durch an, ohne Rücksicht auf Termine und ohne
     Wirkung auf den Lernstand. Sonst bekäme man das nie zu Gesicht. */
  const deutsch = fachFuer("Deutsch", { zielRetention: 0.9, neuProTag: 8, pruefungsdatum: jetzt + 4 * TAG });
  const spanisch = meines("Spanisch"), chemie = meines("Chemie");

  /* ------------------------------ Ordner ------------------------------- */
  const wurzel = mitMarke(model.neuerOrdner("Beispiele"));
  const oGeo = mitMarke(model.neuerOrdner("Geographie", wurzel.id));
  const ordner = [wurzel, oGeo];

  /** Legt einen Stapel an und merkt ihn vor. */
  const neuerStapel = (titel, ordnerId, fach, zusatz = {}) => {
    const s = mitMarke({
      ...model.neuerStapel(titel, ordnerId),
      subjectId: fach.id,
      ...zusatz,
    });
    stapelListe.push(s);
    return s;
  };

  /** Legt eine Karte an und merkt sie vor. */
  const neueKarte = (stapel, felder) => {
    const k = mitMarke({
      ...model.neueKarte(stapel.id, felder.term || "", felder.definition || "",
        kartenListe.filter((x) => x.setId === stapel.id).length),
      ...felder,
    });
    kartenListe.push(k);
    return k;
  };

  /* ----------------------- Je Fach eine Handvoll ------------------------ */
  const kleinerStapel = (titel, fach, zusatz, { frei = [], luecken = [], wege = [] }) => {
    const st = neuerStapel(titel, wurzel.id, fach, zusatz);
    for (const [term, definition, hint = ""] of frei) neueKarte(st, { term, definition, hint });
    for (const [term, definition] of luecken) neueKarte(st, { term, definition, art: "cloze" });
    for (const [term, schritte] of wege) neueKarte(st, { term, definition: "", art: "mehrschritt", schritte });
    return st;
  };
  const vokabeln = (sprache, kuerzel) => ({ description: "Ein paar Wörter, in beide Richtungen.",
    termLabel: sprache, defLabel: "Deutsch", termLang: kuerzel, richtungen: ["td", "dt"] });
  const sEnglisch = kleinerStapel("Englisch-Vokabeln", englisch, vokabeln("Englisch", "en"), { frei: ENGLISCH });
  if (spanisch) kleinerStapel("Spanisch-Vokabeln", spanisch, vokabeln("Spanisch", "es"), { frei: SPANISCH, luecken: SPANISCH_LUECKEN });
  const sDeutsch = kleinerStapel("Deutsch: Grundregeln", deutsch, { description: "Wortarten, Satzglieder und Rechtschreibung.", termLabel: "Frage", defLabel: "Antwort" },
    { frei: DEUTSCH, luecken: DEUTSCH_LUECKEN, wege: DEUTSCH_SCHRITTE });
  if (chemie) kleinerStapel("Chemie: Grundlagen", chemie, { description: "Atome, Bindungen, Säuren, Stoffmenge.", termLabel: "Frage", defLabel: "Antwort" },
    { frei: CHEMIE, luecken: CHEMIE_LUECKEN, wege: CHEMIE_SCHRITTE });

  /* --------------------------- Hauptstädte ------------------------------ */
  /*
   * Fünf Stapel nach Erdteilen. Afrika ist mit vierundfünfzig Staaten der
   * größte — und darum der eigentliche Prüfstein: An ihm zeigt sich, ob
   * Zuordnen, Meteor und die Warteschlange auch dann noch brauchbar sind,
   * wenn ein Stapel nicht mehr an einem Abend durchzugehen ist.
   */
  const geoStapel = [
    ["Hauptstädte Europas", "Achtunddreißig Staaten. Die strittigen Fälle stehen im Hinweisfeld.", EUROPA],
    ["Hauptstädte Südamerikas", "Zwölf Staaten — überschaubar genug für einen Abend.", SUEDAMERIKA],
    ["Hauptstädte Afrikas", "Alle vierundfünfzig Staaten der Afrikanischen Union. Der größte Stapel des Bestands.", AFRIKA],
    ["Hauptstädte Asiens und Ozeaniens", "Von der Türkei bis Fidschi.", ASIEN],
    ["Hauptstädte Nord- und Mittelamerikas", "Festland und Inseln.", NORDAMERIKA],
  ].map(([name, beschreibung, stoff]) => {
    const st = neuerStapel(name, oGeo.id, geographie, {
      description: beschreibung,
      termLabel: "Land", defLabel: "Hauptstadt",
      richtungen: ["td", "dt"],
    });
    for (const [land, stadt, anmerkung] of stoff)
      neueKarte(st, {
        term: land, definition: stadt, hint: anmerkung || "",
        starred: VORGEMERKT.has(land),
      });
    return st;
  });
  const sAfrika = geoStapel[2];

  /* ----------------------------- Flaggen -------------------------------- */
  const sFlaggen = neuerStapel("Flaggen erkennen", oGeo.id, geographie, {
    description: "Bildkarten: Die Frage ist das Bild.",
    termLabel: "Flagge", defLabel: "Land und Hauptstadt",
  });
  for (const [land, stadt, svg] of FLAGGEN) {
    const kennung = model.id("b");
    bilder.push({ id: kennung, blob: flaggenBlob(svg), type: "image/svg+xml",
      breite: 270, hoehe: 180, updatedAt: jetzt, [MARKE]: true });
    neueKarte(sFlaggen, {
      term: "", definition: land + " — " + stadt,
      termImage: kennung, art: "bild",
    });
  }

  /* ----------------------------- Papierkorb ----------------------------- */
  /*
   * Auch der Papierkorb soll etwas enthalten. Gelöschtes bleibt vierzehn Tage
   * als Grabstein liegen und lässt sich zurückholen — das kann man nur
   * ausprobieren, wenn etwas darin liegt. Die Grabsteine bekommen keinen
   * Lernstand: Sie sind gelöscht, nicht bloß verborgen.
   */
  const verworfen = neuerStapel("Hauptstädte Ozeaniens", oGeo.id, geographie, {
    description: "Versehentlich gelöscht — liegt im Papierkorb und lässt sich zurückholen.",
    termLabel: "Land", defLabel: "Hauptstadt",
    deleted: true, updatedAt: jetzt - 2 * TAG,
  });
  for (const [land, stadt] of [["Samoa", "Apia"], ["Tonga", "Nukuʻalofa"],
    ["Vanuatu", "Port Vila"], ["Salomonen", "Honiara"]])
    neueKarte(verworfen, {
      term: land, definition: stadt,
      deleted: true, updatedAt: jetzt - 2 * TAG,
    });

  // Dazu zwei einzeln verworfene Karten aus einem lebenden Stapel.
  for (const [land, stadt] of [["Westsahara", "El Aaiún"], ["Somaliland", "Hargeysa"]])
    neueKarte(sAfrika, {
      term: land, definition: stadt,
      hint: "Kein Mitglied der Afrikanischen Union in eigenem Recht — darum verworfen.",
      deleted: true, updatedAt: jetzt - 5 * TAG,
    });

  /* ========================== Die Vergangenheit ========================= */

  const zustaende = [];
  const reviews = [];
  /* Welches Fach zu welchem Stapel gehört — aus den Stapeln selbst gelesen,
     damit ein neuer Stapel nicht vergessen werden kann. */
  const fachNachId = Object.fromEntries([geographie, englisch, deutsch, spanisch, chemie].filter(Boolean).map((f) => [f.id, f]));
  const fachNach = Object.fromEntries(
    stapelListe.map((st) => [st.id, fachNachId[st.subjectId]]));
  const stapelNach = Object.fromEntries(
    stapelListe.filter((st) => !st.deleted).map((st) => [st.id, st]));

  for (const karte of kartenListe) {
    // Verworfenes bekommt keinen Lernstand — es ist gelöscht, nicht verborgen.
    if (karte.deleted) continue;
    const stapel = stapelNach[karte.setId];
    const fach = fachNach[karte.setId];
    if (!stapel || !fach) continue;

    // Ein Sechstel bleibt unangetastet: In jedem Fach soll auch Neues warten.
    if (wuerfel() < 0.17) continue;

    /* Ein paar Karten sind ausdrücklich zäh angelegt. Nach sechsmal „Nochmal"
       legt die App eine Karte still — die Sperre und das Entsperren lassen
       sich sonst nicht ansehen, weil man dafür wochenlang scheitern müsste. */
    const koennen = ZAEH.has(karte.term) ? 0.12 : 0.66 + wuerfel() * 0.3;
    // Wie weit die Karte zurückliegt — verteilt über zwölf Wochen.
    const zaeh = ZAEH.has(karte.term);
    const beginn = zaeh ? jetzt - 84 * TAG : jetzt - Math.round((10 + wuerfel() * 74) * TAG);
    /* Vier von zehn Karten wurden zuletzt vor einigen Tagen gesehen. Dadurch
       ist heute etwas fällig — sonst stünde die Warteschlange leer da und man
       könnte den Abrufmodus gar nicht ausprobieren. */
    const ende = !zaeh && wuerfel() < 0.42 ? jetzt - Math.round((1 + wuerfel() * 11) * TAG) : gesternSpaet;

    for (const richtung of model.richtungenFuer(karte, stapel)) {
      const ergebnis = historieFuer({
        karte, richtung, setId: karte.setId, subjectId: fach.id, fach,
        beginn, ende, koennen,
        ueberschaetzt: fach.id === deutsch.id,
        wuerfel, zaeh,
      });
      if (!ergebnis) continue;
      zustaende.push(ergebnis.zustand);
      reviews.push(...ergebnis.reviews);
    }
  }

  /* ---------------------- Übung auffüllen, Strähne ---------------------- */
  /*
   * Die Strähne verlangt ein Tagespensum. Das Abrufen allein erreicht es an
   * vielen Tagen nicht — im Betrieb kommt die Übung dazu. Also wird sie hier
   * ebenfalls erzeugt: als `practice`, das heißt ohne jede Wirkung auf Termine
   * und Kennzahlen. Zwei Lücken bleiben absichtlich stehen, damit sich die
   * Ruhetagsregel ansehen lässt.
   */
  const sitzungen = [];
  const uebbar = kartenListe.filter((k) =>
    !k.deleted && model.kartenArt(k) !== "cloze");
  const proTag = new Map();
  for (const r of reviews) {
    const tag = new Date(r.zeit); tag.setHours(0, 0, 0, 0);
    const s = tag.getTime();
    proTag.set(s, (proTag.get(s) || 0) + 1);
  }

  const MODI = ["lernen", "schreiben", "zuordnen", "karten", "meteor", "test",
    "buchstabieren"];
  /* Das Tagespensum der Strähne. Steht auch in straehne.js; hier noch einmal,
     damit der Bestand nicht von einer Einstellung abhängt, die der Nutzer
     später verstellen kann. */
  const PENSUM = 15;
  const heute = new Date(gesternSpaet + TAG); heute.setHours(0, 0, 0, 0);
  const lueckenTage = new Set([9, 23]);      // zwei Ruhetage

  for (let vor = 1; vor < 60; vor++) {
    if (lueckenTage.has(vor)) continue;
    const tag = heute.getTime() - vor * TAG;
    const vorhanden = proTag.get(tag) || 0;

    /*
     * Zwei Gründe, an einem Tag zu üben, und sie sind verschieden:
     *
     * Der eine ist Neigung — an gut der Hälfte der Tage wird zusätzlich geübt,
     * gleichgültig ob das Abrufen schon genug hergab. Ohne das stünde in
     * „Zuletzt gelernt" und unter „Nur geübt" nichts.
     *
     * Der andere ist das Pensum: An einem Tag, den die Strähne zählen soll,
     * müssen genug Karten zusammenkommen. Diese Bedingung ausdrücklich
     * hinzuschreiben ist besser, als sie aus dem Auffüllen hervorgehen zu
     * lassen — beim ersten Anlauf hing die Strähne unbemerkt daran, wie viele
     * Karten der Bestand gerade hatte, und fiel von achtundfünfzig auf drei
     * Tage, als er wuchs.
     */
    const geuebt = wuerfel() < 0.55;
    const untermPensum = vorhanden < PENSUM + 2;
    if (!geuebt && !untermPensum) continue;

    const ziel = Math.max(PENSUM + 3,
      vorhanden + (geuebt ? 12 + Math.round(wuerfel() * 14) : 0));
    const fehlen = Math.max(0, ziel - vorhanden);
    if (fehlen <= 0) continue;

    const modus = MODI[Math.floor(wuerfel() * MODI.length)];
    const lebende = stapelListe.filter((st) => !st.deleted);
    const stapelWahl = lebende[Math.floor(wuerfel() * lebende.length)];
    const auswahl = uebbar.filter((k) => k.setId === stapelWahl.id);
    if (!auswahl.length) continue;

    const frueh = tag + 8 * 3600 * 1000;
    const spaet = tag + 21 * 3600 * 1000;
    const spanne = Math.max(60000, spaet - frueh);
    const wann = () => frueh + Math.round(wuerfel() * spanne);

    let richtig = 0;
    for (let i = 0; i < fehlen; i++) {
      const karte = auswahl[Math.floor(wuerfel() * auswahl.length)];
      const gewusst = wuerfel() < 0.76;
      if (gewusst) richtig += 1;
      reviews.push(mitMarke(model.neuesReview({
        cardId: karte.id, richtung: "td", setId: karte.setId,
        subjectId: fachNach[karte.setId].id,
        bewertung: gewusst ? NOTEN.GUT : NOTEN.NOCHMAL,
        antwortzeit: Math.round(2000 + wuerfel() * 7000),
        konfidenz: null, flag: "practice", modus,
        zeit: wann(),
      })));
    }
    sitzungen.push(mitMarke({
      id: model.id("z"), setId: stapelWahl.id, modus,
      zeit: spaet,
      tag: new Date(tag).toISOString().slice(0, 10),
      gesamt: fehlen, richtig, dauer: fehlen * 9000,
      ...(modus === "meteor" ? { punkte: richtig * 12 } : {}),
    }));
  }

  /* ------------------------------ Entwürfe ------------------------------ */
  /*
   * Entwürfe sind Karten ohne Rückseite. Der Vorschlag bleibt verborgen, bis
   * der Nutzer seine eigene Fassung geschrieben hat — wer ihn sich vorher
   * zeigen lässt, kann das, es wird nur vermerkt. Ohne diesen Umweg wäre der
   * Generator eine Maschine, die Stapel füllt und nichts lernt.
   */
  const entwuerfe = [
    [sEnglisch, "to improve", "Englisch, Vokabeln", "verbessern"],
    [sAfrika, "Sahelzone",
      "Erdkunde, Klimazonen",
      "Der Übergangsgürtel zwischen Sahara und Feuchtsavanne — von Mauretanien bis in den Sudan."],
    [sAfrika, "Afrikanische Union",
      "Erdkunde, Staatenbünde",
      "Zusammenschluss von 55 Mitgliedern mit Sitz in Addis Abeba, 2002 aus der Organisation für Afrikanische Einheit hervorgegangen."],
  ].map(([stapel, term, quelle, vorschlag], i) => mitMarke({
    ...model.neuerEntwurf({
      setId: stapel.id, term, quelle, vorschlag, herkunft: "ki_vorderseite",
    }),
    createdAt: jetzt - (3 - i) * 3600 * 1000,
  }));

  /* ----------------------------- Erklärungen ---------------------------- */
  const erklaerungen = [
    mitMarke({
      ...model.neueErklaerung({ thema: "Woran man „das“ und „dass“ unterscheidet", subjectId: deutsch.id, setId: sDeutsch.id }),
      fassungen: [
        { text: "„Dass“ mit zwei s steht nach dem Komma, „das“ mit einem s ist der Artikel.", zeit: jetzt - 9 * TAG, lueckenZahl: 2 },
        { text: "„Das“ ist ein Artikel oder ein Pronomen und lässt sich durch „dieses“ oder „welches“ ersetzen. „Dass“ ist eine Konjunktion und leitet einen Nebensatz ein. Die Probe entscheidet: Passt keines der Ersatzwörter, schreibt man zwei s.", zeit: jetzt - 2 * TAG, lueckenZahl: 1 },
      ],
      offeneLuecken: [{ art: "luecke", stelle: "leitet einen Nebensatz ein",
        frage: "Auch „das“ kann einen Nebensatz einleiten. Woran erkennst du dann den Unterschied?" }],
      runden: 2, createdAt: jetzt - 9 * TAG,
    }),
  ];

  /* ---------------------------- Prüfungen ------------------------------- */
  const aufgabe = "Erörtern Sie, ob Handys an Schulen verboten werden sollten.";
  const kriterien = ["Einleitung führt zum Thema hin", "Mindestens zwei Argumente dafür, mit Beispiel", "Mindestens zwei Argumente dagegen, mit Beispiel", "Eigene Stellungnahme mit Begründung"];
  const pruefungen = [
    mitMarke({ ...model.neuePruefung({ subjectId: deutsch.id, titel: "Erörterung: Handyverbot", aufgabe, kriterien, minuten: 45 }), zeit: jetzt }),
    mitMarke({
      ...model.neuePruefung({ subjectId: deutsch.id, titel: "Erörterung: Handyverbot, erster Versuch", aufgabe, kriterien, minuten: 45 }),
      text: "Fast jeder hat heute ein Handy in der Tasche, auch im Unterricht. Darum wird oft über ein Verbot gestritten.\n\nDafür spricht, dass Handys ablenken: Wer eine Nachricht bekommt, hört nicht mehr zu. Außerdem reden Schüler in der Pause mehr miteinander, wenn alle Geräte weg sind.\n\nDagegen spricht, dass man Handys im Unterricht gut gebrauchen kann, etwa zum Nachschlagen.\n\nIch bin gegen ein ganzes Verbot, weil man den richtigen Umgang nur lernt, wenn man ihn üben darf.",
      begonnen: jetzt - 6 * TAG, abgegeben: jetzt - 6 * TAG + 41 * 60000, gebrauchteZeit: 41 * 60000,
      ergebnis: [
        { kriterium: kriterien[0], stand: "ja", stelle: "Darum wird oft über ein Verbot gestritten" },
        { kriterium: kriterien[1], stand: "ja", stelle: "Dafür spricht, dass Handys ablenken" },
        { kriterium: kriterien[2], stand: "unklar", stelle: "etwa zum Nachschlagen" },
        { kriterium: kriterien[3], stand: "ja", stelle: "Ich bin gegen ein ganzes Verbot, weil" },
      ],
      selbstpruefung: { 2: "nein" },
      zeit: jetzt - 6 * TAG,
    }),
  ];

  /* ---------------------------- KI-Protokoll ---------------------------- */
  const tagText = (ms) => new Date(ms).toISOString().slice(0, 10);
  const kilog = [
    { id: model.id("p"), zeit: jetzt - 2 * TAG, tag: tagText(jetzt - 2 * TAG),
      zweck: "Lücken in einer Erklärung", prompt: "feynman (Fassung 1)",
      modell: "lokal (LM Studio)", zeichenHin: 1180, zeichenZurueck: 460,
      [MARKE]: true },
    { id: model.id("p"), zeit: jetzt - 5 * TAG, tag: tagText(jetzt - 5 * TAG),
      zweck: "Kartenvorschläge aus einem Text", prompt: "kartengenerator (Fassung 1)",
      modell: "lokal (LM Studio)", zeichenHin: 2960, zeichenZurueck: 1240,
      [MARKE]: true },
    { id: model.id("p"), zeit: jetzt - 6 * TAG, tag: tagText(jetzt - 6 * TAG),
      zweck: "Abgleich mit dem Erwartungshorizont", prompt: "kriterien (Fassung 1)",
      modell: "lokal (LM Studio)", zeichenHin: 2140, zeichenZurueck: 720,
      [MARKE]: true },
  ];

  /* ------------------------------ Lernzeit ------------------------------ */
  /*
   * Aus den Antworten abgeleitet: je Tag und Stapel ein Block, so lang wie die
   * Antworten zusammen plus ein paar Sekunden je Karte zum Lesen. Dazu je
   * Stapel ein Block Erstellen, einige Wochen zurueck — damit die Seite
   * Fortschritt beide Arten zeigen kann.
   */
  const lernzeit = [];
  const gruppen = new Map();
  for (const r of reviews) {
    const schluessel = tagText(r.zeit) + "|" + r.setId;
    const g = gruppen.get(schluessel)
      || { beginn: r.zeit, dauer: 0, setId: r.setId, subjectId: r.subjectId,
        bereich: r.flag === "practice" ? r.modus : "abrufen" };
    g.beginn = Math.min(g.beginn, r.zeit);
    g.dauer += (r.antwortzeit || 4000) + 4000;
    gruppen.set(schluessel, g);
  }
  for (const g of gruppen.values()) {
    const beginn = Math.min(g.beginn, jetzt - g.dauer);
    lernzeit.push(mitMarke(alsDatensatz({
      id: model.id("lz"), art: "lernen", bereich: g.bereich,
      setId: g.setId, subjectId: g.subjectId, beginn, ende: beginn + g.dauer,
    }, jetzt)));
  }
  stapelListe.forEach((st, i) => {
    const tag = new Date(jetzt - (40 - i * 3) * TAG);
    tag.setHours(17, 0, 0, 0);
    const beginn = Math.min(tag.getTime(), jetzt - 3600 * 1000);
    lernzeit.push(mitMarke(alsDatensatz({
      id: model.id("lz"), art: "erstellen", bereich: "bearbeiten",
      setId: st.id, subjectId: st.subjectId || null,
      beginn, ende: beginn + (8 + (i * 7) % 20) * 60 * 1000,
    }, jetzt)));
  });

  return {
    subjects: faecher, folders: ordner, sets: stapelListe, cards: kartenListe,
    media: bilder, cardstates: zustaende, reviews, sessions: sitzungen,
    drafts: entwuerfe, explanations: erklaerungen, exams: pruefungen, kilog,
    lernzeit,
  };
}

/**
 * Legt den Beispielbestand an.
 * → Zusammenfassung dessen, was geschrieben wurde.
 */
export async function beispieldatenAnlegen({ jetzt = Date.now() } = {}) {
  const bestand = baueBeispieldaten({ jetzt, vorhandene: await db.all("subjects") });
  /* In einem Zug: Scheitert etwas, bleibt nichts Halbes stehen. */
  await db.schreibeMehrere(bestand);

  return {
    faecher: bestand.subjects.length, ordner: bestand.folders.length,
    stapel: bestand.sets.length, karten: bestand.cards.length,
    bilder: bestand.media.length, zustaende: bestand.cardstates.length,
    reviews: bestand.reviews.length, sitzungen: bestand.sessions.length,
    entwuerfe: bestand.drafts.length, erklaerungen: bestand.explanations.length,
    pruefungen: bestand.exams.length,
  };
}

/* ===================================================================== */
/*  Entfernen                                                            */
/* ===================================================================== */

/** Ablagen, in denen Beispieldaten liegen können. */
const ABLAGEN = ["subjects", "folders", "sets", "cards", "media", "cardstates",
  "reviews", "sessions", "drafts", "explanations", "exams", "kilog", "progress",
  "noten", "lernzeit"];

/**
 * Fächer, Ordner und Stapel des Beispiels, in denen inzwischen Eigenes liegt:
 * Wer in „Englisch“ einen eigenen Stapel anlegt, verlöre sonst mit den
 * Beispielen sein Fach. Sie bleiben und gelten ab da als eigene.
 */
async function selbstBenutzt() {
  const lese = async (ablage) => (await db.all(ablage)).filter((r) => r && !r.deleted);
  const [karten, stapel, ordner, ...uebrige] = await Promise.all(["cards", "sets", "folders", "noten", "exams", "explanations"].map(lese));
  const eigen = (r) => r[MARKE] !== true;
  const behalten = new Set(karten.filter(eigen).map((k) => k.setId));
  const meine = stapel.filter((s) => eigen(s) || behalten.has(s.id));
  for (const r of [...meine, ...uebrige.flat().filter(eigen)]) if (r.subjectId) behalten.add(r.subjectId);
  const nachId = new Map(ordner.map((o) => [o.id, o]));
  const hinauf = (id) => { for (let o = nachId.get(id); o && !behalten.has(o.id); o = nachId.get(o.parentId)) behalten.add(o.id); };
  for (const s of meine) hinauf(s.folderId);
  for (const o of ordner.filter(eigen)) hinauf(o.parentId);
  return behalten;
}

/**
 * Entfernt alles Angelegte wieder — endgültig, ohne Grabstein.
 *
 * Ohne Grabstein deshalb, weil Beispieldaten nie in der Wolke sein sollten und
 * ein Grabstein sie nur unnötig durch jeden Abgleich schleifen würde. `trocken`
 * zählt bloß, ohne zu löschen.
 */
export async function beispieldatenEntfernen({ trocken = false } = {}) {
  let anzahl = 0;
  const jeAblage = {};
  const zeit = Date.now();
  const behalten = await selbstBenutzt();

  for (const ablage of ABLAGEN) {
    const alle = await db.all(ablage, { mitGeloeschten: true });
    // Was schon einen Grabstein hat, ist weg — es noch einmal zu zaehlen
    // ergaebe die Meldung, es sei etwas entfernt worden, wo nichts mehr war.
    const markiert = alle.filter((r) => r && r[MARKE] === true && !r.deleted);
    const treffer = markiert.filter((r) => !behalten.has(r.id));
    if (!trocken) for (const rec of markiert) if (behalten.has(rec.id)) await db.put(ablage, { ...rec, [MARKE]: false, updatedAt: zeit });
    jeAblage[ablage] = treffer.length;
    anzahl += treffer.length;
    if (trocken) continue;

    /*
     * Abzugleichende Ablagen bekommen einen Grabstein statt einer Loeschung.
     *
     * Der Grund ist derselbe wie ueberall sonst in dieser App: Wer auf einem
     * Geraet ersatzlos loescht, hat es beim naechsten Abgleich wieder da —
     * das andere Geraet kennt die Zeile ja noch und schickt sie zurueck. Beim
     * Beispielbestand faellt das besonders auf, weil es dreitausend Zeilen
     * sind und niemand versteht, warum sie wiederkommen.
     *
     * Was nicht abgeglichen wird — Bilder, das Protokoll, Sitzungen —, kann
     * ersatzlos weg. Die Grabsteine selbst raeumt `pruneTombstones` nach
     * sechzig Tagen fort.
     */
    const abgeglichen = db.SYNCED.includes(ablage);
    for (const rec of treffer) {
      if (abgeglichen)
        await db.put(ablage, { ...rec, deleted: true, updatedAt: zeit });
      else
        await db.remove(ablage, rec.id ?? rec.key);
    }
  }
  return { anzahl, jeAblage };
}

/** Liegt schon ein Beispielbestand vor? */
export async function beispieldatenVorhanden() {
  // Ohne `mitGeloeschten` — ein Grabstein ist kein vorhandener Bestand.
  const stapel = await db.all("sets");
  return stapel.some((s) => s[MARKE] === true);
}
