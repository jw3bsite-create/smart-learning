/*
 * Datenmodell.
 *
 * Ordner  → beliebig tief geschachtelt (parentId)
 * Stapel  → gehört in höchstens einen Ordner, enthält Karten
 * Karte   → Vorderseite (term) und Rückseite (definition), je mit Bild
 * Stand   → Lernstand je Karte, getrennt nach Abfragerichtung
 */

/** Kennungen: Zeitanteil vorn, damit sie grob nach Alter sortieren. */
export function id(praefix = "k") {
  return praefix + "_" + Date.now().toString(36) + "_" +
    Math.random().toString(36).slice(2, 8);
}

export const jetzt = () => Date.now();

export function neuerOrdner(name, parentId = null) {
  return { id: id("o"), name, parentId, color: null, updatedAt: jetzt(), deleted: false };
}

export function neuerStapel(title, folderId = null) {
  return {
    id: id("s"), title, description: "", folderId,
    termLang: "de", defLang: "de",          // Sprachen für das Vorlesen
    termLabel: "Begriff", defLabel: "Erklärung",
    updatedAt: jetzt(), deleted: false, createdAt: jetzt(),
  };
}

export function neueKarte(setId, term = "", definition = "", order = 0) {
  return {
    id: id("k"), setId, term, definition, hint: "",
    termImage: null, defImage: null,        // Kennung eines Bildes in der Ablage `media`
    starred: false, order,
    updatedAt: jetzt(), deleted: false,
  };
}

/** Frischer Lernstand. `td` = Begriff → Erklärung, `dt` = Erklärung → Begriff. */
export function neuerStand(cardId, setId) {
  return {
    id: cardId, cardId, setId,
    td: neueRichtung(), dt: neueRichtung(),
    seen: 0, lastSeen: 0,
    updatedAt: jetzt(), deleted: false,
  };
}

function neueRichtung() {
  return { box: 0, ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0, correct: 0, wrong: 0 };
}

/*
 * Die Stufen des alten Fächersystems (Übungsmodi). Der Lernplan rechnet mit
 * FSRS und hat eigene, gleichnamige Funktionen in fsrs.js — darum tragen
 * diese hier „uebungs" im Namen. Wer beides verwechselt, zeigt an zwei
 * Stellen der App zwei verschiedene Wahrheiten über dieselbe Karte.
 */
export function uebungsStufe(stand, richtung = "td") {
  if (!stand) return 0;
  const box = stand[richtung]?.box || 0;
  if (box <= 0) return 0;
  if (box <= 2) return 1;
  if (box <= 4) return 2;
  return 3;
}

/** Karten eines Stapels in ihrer Reihenfolge. */
export function sortiereKarten(karten) {
  return [...karten].sort((a, b) => (a.order - b.order) || a.id.localeCompare(b.id));
}

/** Baut den Ordnerbaum. Verwaiste Ordner hängen an der Wurzel. */
export function baueBaum(ordner) {
  const nachEltern = new Map();
  const bekannt = new Set(ordner.map((o) => o.id));
  for (const o of ordner) {
    const eltern = o.parentId && bekannt.has(o.parentId) ? o.parentId : "__wurzel__";
    if (!nachEltern.has(eltern)) nachEltern.set(eltern, []);
    nachEltern.get(eltern).push(o);
  }
  const bauen = (schluessel) =>
    (nachEltern.get(schluessel) || [])
      .sort((a, b) => a.name.localeCompare(b.name, "de"))
      .map((o) => ({ ...o, kinder: bauen(o.id) }));
  return bauen("__wurzel__");
}

/** Alle Ordnerkennungen unterhalb (und einschließlich) eines Ordners. */
export function ordnerZweig(ordner, wurzelId) {
  const ergebnis = new Set([wurzelId]);
  let gewachsen = true;
  while (gewachsen) {
    gewachsen = false;
    for (const o of ordner)
      if (o.parentId && ergebnis.has(o.parentId) && !ergebnis.has(o.id)) {
        ergebnis.add(o.id); gewachsen = true;
      }
  }
  return ergebnis;
}

/**
 * Verteilt Karten auf die vier Übungsstufen — für den Balken in den
 * Übungsmodi. Gewertet wird die schwächere der beiden Richtungen.
 */
export function uebungsAnteile(karten, staende) {
  const anteile = [0, 0, 0, 0];
  for (const k of karten) {
    const stand = staende[k.id];
    const s = Math.min(uebungsStufe(stand, "td"), uebungsStufe(stand, "dt"));
    anteile[s] += 1;
  }
  return anteile;
}

/* ===================================================================== */
/*  Fassung 2 — Fächer, Kartenarten, Reviews                             */
/* ===================================================================== */

/**
 * Die Kartenarten (§3.2). Bewusst wenige.
 *
 * frei        Vorderseite zeigen, Antwort tippen — der Standard
 * cloze       Lückentext, jede Lücke wird eigenständig geplant
 * bild        wie `frei`, aber die Frage ist ein Bild
 * mehrschritt Rechenweg oder Mechanismus, Zwischenschritte einzeln
 * aufgabe     Prüfungsaufgabe mit Operator, Zeit und Erwartungshorizont
 *             (M9, core/aufgabe.js) — nur im Modus „Aufgaben“, nie im Abrufen
 */
export const KARTENARTEN = {
  frei: "Freies Abrufen",
  cloze: "Lückentext",
  bild: "Bildkarte",
  mehrschritt: "Mehrschritt",
  aufgabe: "Aufgabe (Prüfung)",
};

/** Karten aus Fassung 1 haben kein `art`-Feld — sie sind freies Abrufen. */
export function kartenArt(karte) {
  return karte?.art && KARTENARTEN[karte.art] ? karte.art : "frei";
}

export function neuesFach(name, farbe = null) {
  return {
    id: id("f"), name, farbe,
    zielRetention: 0.9,        // Ziel-Behaltenswahrscheinlichkeit (§3.1)
    maximalTage: 3650,
    pruefungsdatum: null,      // Zeitstempel oder null
    neuProTag: 15,             // Bremse gegen den Rückstau
    richtungen: ["td"],        // bei Sprachen: ["td", "dt"]
    prioritaet: 2,             // 1 niedrig, 2 normal, 3 hoch — siehe mischen.js
    updatedAt: jetzt(), deleted: false,
  };
}

/** Die drei Stufen, in denen sich ein Fach vordrängeln darf. */
export const PRIORITAETEN = {
  1: { name: "Nebenbei", faktor: 0.6 },
  2: { name: "Normal", faktor: 1 },
  3: { name: "Vordringlich", faktor: 1.8 },
};

export function prioritaetVon(fach) {
  const p = Number(fach?.prioritaet);
  return PRIORITAETEN[p] ? p : 2;
}

/**
 * Zählt diese Karte für den Plan?
 *
 * `nichtRelevant` schließt eine Karte aus — aus der Warteschlange, aus den
 * Übungsmodi, aus den Zahlen. Gedacht ist das für Stoff, der nachweislich
 * nicht drankommt: Der Lehrer sagt, dieses Kapitel wird nicht geprüft, und
 * dann ist es Zeitverschwendung, es weiter zu wiederholen.
 *
 * **Nicht gedacht ist es für „das kann ich schon".** Ob eine Karte sitzt,
 * entscheidet der Planer aus dem, was beim Abrufen tatsächlich geschieht, und
 * nicht das Gefühl beim Ansehen der Vorderseite — das Gefühl täuscht
 * verlässlich, und zwar immer in dieselbe Richtung. Darum steht in der
 * Oberfläche „kommt nicht dran" und nicht „kann ich".
 *
 * Gelöscht wird nichts: Die Karte bleibt, ihr Lernstand bleibt, und wer den
 * Haken wieder wegnimmt, macht dort weiter, wo er aufgehört hat.
 *
 * Eingelesene Karten (`wartet`) kommen erst dran, wenn man sie durchgesehen
 * hat (core/neuekarten.js).
 */
export function istRelevant(karte) {
  return Boolean(karte) && !karte.deleted && karte.nichtRelevant !== true && !karte.wartet;
}

/*
 * Ein leerer Stapel (19.12.2026, Wunsch des Nutzers): angelegt, aber weder
 * benannt noch gefüllt. Verlässt man ihn so, fragt der Editor, ob er weg
 * soll. Leere Kartenzeilen zählen nicht als Inhalt.
 */
export const VORGABE_TITEL = new Set(["", "neuer stapel", "ohne titel"]);
export function istLeererStapel(stapel, karten = [], entwuerfe = 0) {
  if (!stapel || stapel.deleted) return false;
  if (!VORGABE_TITEL.has(String(stapel.title || "").trim().toLowerCase())) return false;
  if (String(stapel.description || "").trim()) return false;
  if ((stapel.abschnitte || []).length || entwuerfe > 0) return false;
  return !karten.some((k) => !k.deleted && (String(k.term || "").trim() || String(k.def || "").trim()
    || k.termImage || k.defImage));
}

/**
 * Ruht dieser Stapel? Dann kommt er im Abrufen nicht dran und zählt in
 * keiner Zahl als fällig — wie abgehakt, nur für den ganzen Stapel und auf
 * Zeit. `ruht: { seit, tage }`: seit wann, und nach wie vielen Tagen Anchor
 * daran erinnert (core/mitteilungen.js).
 *
 * Vom Nutzer entschieden am 19. November 2026 (siehe CLAUDE.md, Ausnahme
 * zu Regel 7). Der Lernstand bleibt; was in der Zeit fällig wird, wartet.
 */
export function ruht(stapel) {
  return Boolean(stapel?.ruht?.seit);
}

/**
 * Ein einzelnes Review — der wichtigste Datensatz der App.
 *
 * `flag` trennt, was zählt, von dem, was nur geübt wurde:
 *   normal      zählt, verändert den Kartenzustand
 *   practice    aus den Übungsmodi — zählt für die Strähne, nicht für Termine
 *   cram        Endspurt vor der Klausur, lässt den Zustand unberührt
 *   pretest     Fragen vor dem Lernen, fließen in keine Statistik
 *   implausible zu schnell beantwortet, um echt zu sein
 *
 * `fassung` sagt, nach welchen Regeln das Review entstand. Fassung 2: der
 * Fragemodus prüft Antworten richtig (vorher galt dort jede als falsch), und
 * ein leeres Antwortfeld macht ein Abrufen nicht mehr unglaubhaft.
 * `ohneEingabe` hält fest, dass im Kopf statt getippt geantwortet wurde.
 */
export const REVIEW_FASSUNG = 2;

export function neuesReview({
  cardId, richtung = "td", setId = null, subjectId = null,
  bewertung, antwortzeit = 0, konfidenz = null, flag = "normal",
  modus = "abrufen", zeit = Date.now(), ohneEingabe = false, erinnerungszeit = null,
  mitHinweis = false,
}) {
  return {
    id: id("r"), cardId, richtung, setId, subjectId,
    zeit, bewertung, antwortzeit, konfidenz, flag, modus,
    fassung: REVIEW_FASSUNG,
    ...(ohneEingabe ? { ohneEingabe: true } : {}),
    // Der Hinweis der Karte wurde vor dem Aufdecken gezeigt (Abrufen).
    ...(mitHinweis ? { mitHinweis: true } : {}),
    // Vom Erscheinen bis zum Aufdecken, ohne Zeit im Hintergrund, gekappt
    // (core/wiedervorlage.js). Steht nur da, wo gemessen wurde.
    ...(erinnerungszeit > 0 ? { erinnerungszeit: Math.round(erinnerungszeit) } : {}),
    updatedAt: zeit, deleted: false,
  };
}

/**
 * Zerlegt einen Lückentext.
 * „Das {{Ohmsche Gesetz}} lautet U = R · I" → Stücke mit Lücken.
 */
export function clozeTeile(text) {
  const stuecke = [];
  const muster = /\{\{(.+?)\}\}/g;
  let letzte = 0, treffer, nummer = 0;
  while ((treffer = muster.exec(String(text || "")))) {
    if (treffer.index > letzte)
      stuecke.push({ art: "text", text: text.slice(letzte, treffer.index) });
    nummer += 1;
    stuecke.push({ art: "luecke", nummer, text: treffer[1] });
    letzte = treffer.index + treffer[0].length;
  }
  if (letzte < String(text || "").length)
    stuecke.push({ art: "text", text: text.slice(letzte) });
  return stuecke;
}

/**
 * Eine Lücke setzen (Editor, 6.12.2026): die Markierung `von`–`bis` in
 * {{…}} fassen. Leerraum am Rand der Markierung bleibt draußen. Ohne
 * Markierung kommt ein leeres Paar, der Zeiger steht darin. Liegt die
 * Markierung schon in einer Lücke, wird diese aufgelöst.
 * Zurück: { text, von, bis } — die neue Markierung.
 */
export function lueckeSetzen(text, von, bis) {
  const s = String(text || "");
  let a = Math.max(0, Math.min(von, bis, s.length)), b = Math.min(s.length, Math.max(von, bis));
  // Schon in einer Lücke? Dann auflösen.
  for (const m of s.matchAll(/\{\{(.*?)\}\}/g)) {
    const anfang = m.index, ende = m.index + m[0].length;
    if (a >= anfang && b <= ende && (a < ende || a === b)) {
      if (a === b && (a === anfang || a === ende)) continue;
      const neu = s.slice(0, anfang) + m[1] + s.slice(ende);
      return { text: neu, von: anfang, bis: anfang + m[1].length };
    }
  }
  while (a < b && /\s/.test(s[a])) a += 1;
  while (b > a && /\s/.test(s[b - 1])) b -= 1;
  if (a === b) return { text: s.slice(0, a) + "{{}}" + s.slice(a), von: a + 2, bis: a + 2 };
  const neu = s.slice(0, a) + "{{" + s.slice(a, b) + "}}" + s.slice(b);
  return { text: neu, von: a + 2, bis: b + 2 };
}

export function clozeAnzahl(text) {
  return clozeTeile(text).filter((s) => s.art === "luecke").length;
}

/**
 * Welche Art eine eingelesene Karte bekommt (9.12.2026, Nutzer: beim
 * Einlesen standen die {{Klammern}} wörtlich da). Eine Vorderseite mit
 * Lücken ist ein Lückentext, auch wenn die Quelle das nicht dazuschreibt —
 * eine gewöhnliche Karte mit {{…}} ist nie gemeint. Ausdrücklich andere
 * Arten (Rechenweg, Aufgabe) bleiben.
 */
export function artBeimEinlesen(art, term) {
  const a = String(art || "frei").toLowerCase();
  return a === "frei" && clozeAnzahl(term) > 0 ? "cloze" : a;
}

/**
 * Wiederholt die Rückseite nur die Lösungen der Lücken („Ansprache,
 * Zielgruppenadäquanz“)? Dann ist sie beim Lückentext überflüssig — sie
 * stünde nach dem Aufdecken ein zweites Mal da.
 */
export function nurLueckenLoesungen(term, definition) {
  const flach = (t) => String(t).toLocaleLowerCase("de").replace(/\s+/g, " ").trim();
  const luecken = new Set(clozeTeile(term).filter((s) => s.art === "luecke").map((s) => flach(s.text)));
  const teile = String(definition || "").split(/[,;·\n]|\s\/\s/).map(flach).filter(Boolean);
  return luecken.size > 0 && teile.length > 0 && teile.every((t) => luecken.has(t));
}

/**
 * Welche Abfragerichtungen eine Karte hat.
 * Bei Lückentexten ist jede Lücke eine eigene Richtung (`c1`, `c2`, …),
 * sonst entscheidet der Stapel: nur vorwärts oder beide Wege.
 */
export function richtungenFuer(karte, stapel) {
  // Aufgaben werden auf Papier bearbeitet, nicht abgerufen (M9).
  if (kartenArt(karte) === "aufgabe") return [];
  if (kartenArt(karte) === "cloze") {
    const anzahl = clozeAnzahl(karte.term) || 1;
    return Array.from({ length: anzahl }, (_, i) => "c" + (i + 1));
  }
  const eigene = stapel?.richtungen;
  return Array.isArray(eigene) && eigene.length ? eigene : ["td"];
}

/** Menschenlesbarer Name einer Richtung. */
export function richtungName(richtung, stapel) {
  if (richtung?.startsWith("c")) return "Lücke " + richtung.slice(1);
  return richtung === "dt"
    ? (stapel?.defLabel || "Rückseite") + " → " + (stapel?.termLabel || "Vorderseite")
    : (stapel?.termLabel || "Vorderseite") + " → " + (stapel?.defLabel || "Rückseite");
}

/* ===================================================================== */
/*  Fassung 3 — Entwürfe und Herkunft                                    */
/* ===================================================================== */

/**
 * Woher eine Karte stammt. Das ist keine Buchhaltung, sondern ein Warnzeiger:
 * Ein Deck, das überwiegend aus `ki_uebernommen` besteht, ist voll und das
 * Gedächtnis leer. Der Anteil steht darum in der Statistik.
 */
export const HERKUNFT = {
  selbst: "selbst geschrieben",
  ki_vorderseite: "Vorderseite von der KI, Rückseite selbst",
  ki_uebernommen: "Vorschlag der KI übernommen",
  einfuhr: "aus einer Liste übernommen",
};

export function herkunftVon(karte) {
  return karte?.created_by && HERKUNFT[karte.created_by] ? karte.created_by : "selbst";
}

/**
 * Ein Kartenentwurf.
 *
 * Der Kern der Sache steht in `vorschlag` und `gesehen`: Die vorgeschlagene
 * Rückseite bleibt verborgen, bis der Nutzer seine eigene geschrieben hat.
 * Wer sie sich vorher zeigen lässt, kann das tun — es wird nur vermerkt.
 * Ohne diesen Umweg wäre der Generator eine Maschine, die Decks füllt und
 * nichts lernt.
 */
export function neuerEntwurf({
  setId, term = "", quelle = "", vorschlag = "", termImage = null,
  herkunft = "ki_vorderseite",
}) {
  return {
    id: id("e"), setId, term, quelle, vorschlag, termImage,
    eigene: "",           // was der Nutzer selbst schreibt
    gesehen: false,       // wurde der Vorschlag schon eingeblendet?
    herkunft,
    createdAt: jetzt(), updatedAt: jetzt(), deleted: false,
  };
}

/** Aus einem fertig bearbeiteten Entwurf wird eine Karte. */
export function karteAusEntwurf(entwurf, rueckseite, herkunft) {
  return {
    ...neueKarte(entwurf.setId, entwurf.term, rueckseite, 0),
    termImage: entwurf.termImage || null,
    quelle: entwurf.quelle || "",
    created_by: herkunft,
  };
}

/* ===================================================================== */
/*  Fassung 4 — Erklärungen (Feynman)                                    */
/* ===================================================================== */

/**
 * Eine Erklärung zu einem Thema, in Fassungen.
 *
 * Aufgehoben wird jede Überarbeitung, nicht nur die letzte. Wie sich eine
 * Erklärung über Wochen verändert, sagt mehr über den Lernfortschritt als
 * jede Prozentzahl: Wer im Oktober vier Sätze schrieb und im Januar zwölf,
 * mit den richtigen Begriffen darin, hat etwas gelernt.
 */
export function neueErklaerung({ thema, subjectId = null, setId = null }) {
  return {
    id: id("x"), themaId: id("t"), thema, subjectId, setId,
    fassungen: [],          // [{ text, zeit, lueckenZahl }]
    offeneLuecken: [],      // die letzte Rückmeldung
    runden: 0,
    erledigt: false,
    createdAt: jetzt(), updatedAt: jetzt(), deleted: false,
  };
}

/** Hängt eine überarbeitete Fassung an; `luecken` null heißt: nicht geprüft. */
export function mitFassung(erklaerung, text, luecken) {
  return {
    ...erklaerung,
    fassungen: [...erklaerung.fassungen,
      { text, zeit: jetzt(), lueckenZahl: luecken ? luecken.length : null }],
    offeneLuecken: luecken || [],
    runden: erklaerung.runden + 1,
    erledigt: Array.isArray(luecken) && luecken.length === 0,
    updatedAt: jetzt(),
  };
}

/** Wie viele Wörter die jüngste Fassung hat — ein grober Wachstumsmesser. */
export function umfangDerErklaerung(erklaerung) {
  const letzte = erklaerung?.fassungen?.[erklaerung.fassungen.length - 1];
  if (!letzte) return 0;
  return letzte.text.trim().split(/\s+/).filter(Boolean).length;
}

/* ===================================================================== */
/*  Fassung 5 — Prüfungssimulationen                                     */
/* ===================================================================== */

/**
 * Die Formate der schriftlichen Abiturprüfung.
 *
 * **Die Zeiten sind Platzhalter.** Der Agent kennt die gültigen Vorgaben für
 * den Jahrgang 2027 nicht und rät sie nicht. Der Nutzer trägt sie ein, sobald
 * er sie hat — bis dahin steht in der Oberfläche ein Hinweis darauf.
 */
export function neuesFormat(name, minuten = 0) {
  return { id: id("fm"), name, minuten, hilfsmittelfrei: false, geprueft: false };
}

export const FORMAT_VORLAGEN = [
  { fach: "Mathematik", teile: [
    { name: "Pflichtteil (hilfsmittelfrei)", minuten: 0, hilfsmittelfrei: true },
    { name: "Wahlteil", minuten: 0, hilfsmittelfrei: false }] },
  { fach: "Deutsch", teile: [{ name: "nach Aufgabenart", minuten: 0 }] },
  { fach: "GMT", teile: [{ name: "Profilprüfung", minuten: 0 }] },
  { fach: "Chemie", teile: [{ name: "schriftlich", minuten: 0 }] },
  { fach: "Informatik", teile: [{ name: "schriftlich", minuten: 0 }] },
  { fach: "Gemeinschaftskunde", teile: [{ name: "schriftlich", minuten: 0 }] },
];

/**
 * Eine Prüfungssimulation.
 *
 * Der Erwartungshorizont kommt vom Nutzer, nicht vom Modell: eine Liste von
 * Kriterien, wie sie im Unterricht besprochen oder aus einer Musterlösung
 * abgeschrieben wurde. Die KI prüft nur, ob ein Kriterium im Text vorkommt —
 * Punkte vergibt niemand.
 */
export function neuePruefung({ subjectId = null, titel, aufgabe = "",
  kriterien = [], minuten = 0, hilfsmittelfrei = false }) {
  return {
    id: id("pr"), subjectId, titel, aufgabe,
    kriterien: kriterien.map((k) => (typeof k === "string" ? k : k.text)).filter(Boolean),
    minuten, hilfsmittelfrei,
    text: "",                   // was der Nutzer geschrieben hat
    begonnen: 0, abgegeben: 0,
    gebrauchteZeit: 0,
    ergebnis: null,             // [{ kriterium, stand, stelle }]
    selbstpruefung: {},         // was der Nutzer selbst abgehakt hat
    zeit: jetzt(), updatedAt: jetzt(), deleted: false,
  };
}

/** Wie viele Kriterien der Nutzer selbst als erfüllt ansieht. */
export function pruefungsStand(pruefung) {
  const gesamt = (pruefung?.kriterien || []).length;
  if (!gesamt) return { gesamt: 0, ja: 0, unklar: 0, nein: 0, anteil: 0 };
  const eintraege = pruefung.kriterien.map((k, i) => {
    const eigen = pruefung.selbstpruefung?.[i];
    if (eigen) return eigen;
    const gefunden = (pruefung.ergebnis || []).find((e) => e.kriterium === k);
    return gefunden ? gefunden.stand : "offen";
  });
  const zaehle = (was) => eintraege.filter((e) => e === was).length;
  return {
    gesamt, ja: zaehle("ja"), unklar: zaehle("unklar"), nein: zaehle("nein"),
    anteil: zaehle("ja") / gesamt, eintraege,
  };
}

/* ===================================================================== */
/*  Mehrschritt-Karten (Mathematik, Chemie)                              */
/* ===================================================================== */

/**
 * Eine Karte mit Zwischenschritten.
 *
 * Der Sinn: Ein Rechenweg besteht aus Entscheidungen, nicht aus einem
 * Ergebnis. Wer nur die Lösung abfragt, merkt nicht, an welcher Stelle es
 * hakt — und lernt genau die Stelle nicht.
 *
 * `schritte` ist eine Folge von `{ frage, antwort }`. Die Frage darf leer
 * bleiben, dann steht nur „Nächster Schritt" da.
 */
export function neueMehrschrittKarte(setId, aufgabe, schritte = [], order = 0) {
  return {
    ...neueKarte(setId, aufgabe, "", order),
    art: "mehrschritt",
    schritte: schritte.map((s) => (typeof s === "string"
      ? { frage: "", antwort: s }
      : { frage: s.frage || "", antwort: s.antwort || "" })),
  };
}

/** Die Schritte einer Karte, immer als brauchbare Liste. */
export function schritteVon(karte) {
  if (kartenArt(karte) !== "mehrschritt") return [];
  // Beschädigte Daten — aus einer misslungenen Einfuhr oder einem Abgleich —
  // dürfen die App nicht umwerfen. Was keine Liste ist, gilt als leer.
  if (!Array.isArray(karte.schritte)) return [];
  return karte.schritte
    .filter((s) => s && typeof s === "object" && (s.antwort || "").trim())
    .map((s) => ({ frage: String(s.frage || ""), antwort: String(s.antwort) }));
}

/**
 * Wie viel eines Rechenwegs gelungen ist.
 * Für die Rückmeldung nach der Karte — nicht für die Bewertung, die bleibt
 * beim Menschen.
 */
export function schrittBilanz(ergebnisse) {
  const gesamt = ergebnisse.length;
  const richtig = ergebnisse.filter(Boolean).length;
  const erstesFalsch = ergebnisse.findIndex((e) => e === false);
  return {
    gesamt, richtig,
    erstesFalsch: erstesFalsch < 0 ? null : erstesFalsch,
    alleRichtig: gesamt > 0 && richtig === gesamt,
  };
}
