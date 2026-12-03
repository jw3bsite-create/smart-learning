/*
 * Reaktionsgleichung des Tages (Wunsch des Nutzers, 01.12.2026).
 *
 * Jeden Tag eine Gleichung ausgleichen, hin und wieder ein Produkt ergänzen.
 * Geprüft wird nicht gegen eine gespeicherte Lösung, sondern an der Sache:
 * Stehen links und rechts gleich viele Atome jeder Sorte und gleich viel
 * Ladung? Damit gilt jede richtige Lösung — auch eine, an die beim Anlegen
 * niemand dachte. Verlangt wird außerdem die kleinste: „4 · 6 · 4 · 6“ ist
 * ausgeglichen, aber noch zu kürzen.
 *
 * Das ist ein Gerüst mit wenigen Aufgaben (Wunsch des Nutzers: kein großer
 * Vorrat, erst das Gerüst). Es verbucht nichts im Lernstand: Was erledigt
 * ist, merkt sich das Gerät für den Tag.
 */

import { tagesSchluessel } from "./util.js";

/* ------------------------------------------------------------ Formeln */

/*
 * Ladung am Ende abtrennen. Mit „^“ darf sie mehrstellig sein („SO4^2-“,
 * „Cu^{2+}“); ohne „^“ zählt nur die letzte Ziffer — „SO42-“ ist Sulfat
 * mit 2−, nicht SO mit 42−.
 */
function ladungAbtrennen(text) {
  const mit = text.match(/\^\{?(\d*)([+\-−])\}?$/);
  const ohne = text.match(/(\d?)([+\-−])$/);
  const m = mit || ohne;
  if (!m || m.index === 0) return { rumpf: text, ladung: 0, roh: "" };
  const betrag = m[1] ? Number(m[1]) : 1;
  const zeichen = m[2] === "+" ? "+" : "−";
  return {
    rumpf: text.slice(0, m.index),
    ladung: betrag * (zeichen === "+" ? 1 : -1),
    roh: (betrag > 1 ? String(betrag) : "") + zeichen,
  };
}

/**
 * Zerlegt eine Summenformel in Atome und Ladung.
 * Versteht Klammern („Ca(OH)2“), Kristallwasser („CuSO4·5H2O“) und Ladungen
 * am Ende („Fe3+“, „SO4^2-“, „Cl-“, „Cu^{2+}“). Gibt `null` zurück, wenn
 * die Formel nicht lesbar ist.
 */
export function zerlege(formel) {
  let text = String(formel || "").replace(/\s+/g, "").replace(/[₀-₉]/g, (z) => String(z.charCodeAt(0) - 0x2080));
  if (!text) return null;
  const getrennt = ladungAbtrennen(text);
  const ladung = getrennt.ladung;
  text = getrennt.rumpf;
  const atome = {};
  const teile = text.split(/[·*.]/);
  for (const teil of teile) {
    const m = teil.match(/^(\d*)(.*)$/);
    const faktor = m[1] ? Number(m[1]) : 1;
    const einzeln = lies(m[2]);
    if (!einzeln) return null;
    for (const [el, n] of Object.entries(einzeln)) atome[el] = (atome[el] || 0) + n * faktor;
  }
  return Object.keys(atome).length ? { atome, ladung } : null;
}

/* Liest eine Formel ohne Ladung, rekursiv über Klammern. */
function lies(text) {
  const stapel = [{}];
  let i = 0;
  const zahl = () => {
    const m = text.slice(i).match(/^\d+/);
    if (!m) return 1;
    i += m[0].length;
    return Number(m[0]);
  };
  while (i < text.length) {
    const z = text[i];
    if (z === "(" || z === "[") { stapel.push({}); i++; continue; }
    if (z === ")" || z === "]") {
      if (stapel.length < 2) return null;
      i++;
      const n = zahl();
      const innen = stapel.pop();
      const aussen = stapel[stapel.length - 1];
      for (const [el, k] of Object.entries(innen)) aussen[el] = (aussen[el] || 0) + k * n;
      continue;
    }
    const m = text.slice(i).match(/^[A-Z][a-z]?/);
    if (!m) return null;
    i += m[0].length;
    const n = zahl();
    const oben = stapel[stapel.length - 1];
    oben[m[0]] = (oben[m[0]] || 0) + n;
  }
  return stapel.length === 1 && Object.keys(stapel[0]).length ? stapel[0] : null;
}

/** Gleiche Atome und gleiche Ladung? („H2O“ = „OH2“.) */
export function gleicheFormel(a, b) {
  const x = zerlege(a), y = zerlege(b);
  if (!x || !y || x.ladung !== y.ladung) return false;
  const k = new Set([...Object.keys(x.atome), ...Object.keys(y.atome)]);
  for (const el of k) if ((x.atome[el] || 0) !== (y.atome[el] || 0)) return false;
  return true;
}

/**
 * Zerlegt eine Formel für die Anzeige: Indizes tief, Ladung hoch.
 * → [{ text, art: "normal" | "tief" | "hoch" }]
 */
export function anzeigeTeile(formel) {
  const { rumpf, roh } = ladungAbtrennen(String(formel || "").replace(/\s+/g, ""));
  const teile = [];
  let i = 0;
  while (i < rumpf.length) {
    const z = rumpf[i];
    const vorher = rumpf[i - 1];
    // Ziffer nach Buchstabe oder Klammer: Index; am Anfang oder nach „·“: Faktor
    if (/\d/.test(z) && vorher && /[A-Za-z)\]]/.test(vorher)) {
      const m = rumpf.slice(i).match(/^\d+/)[0];
      teile.push({ text: m, art: "tief" });
      i += m.length;
      continue;
    }
    const m = rumpf.slice(i).match(/^(\d+|[^\d]+?)(?=\d|$)/);
    const stueck = m ? m[0] : z;
    teile.push({ text: stueck, art: "normal" });
    i += stueck.length;
  }
  if (roh) teile.push({ text: roh, art: "hoch" });
  return teile;
}

/* ------------------------------------------------------------ Prüfen */

const ggT = (a, b) => (b ? ggT(b, a % b) : a);

/**
 * Liest die Koeffizienten: leeres Feld = 1 (so schreibt man es), sonst
 * eine ganze Zahl ab 1. Unlesbares → null an der Stelle.
 */
export function koeffizientenLesen(eingaben) {
  return eingaben.map((e) => {
    const t = String(e ?? "").trim();
    if (!t) return 1;
    return /^\d+$/.test(t) && Number(t) >= 1 ? Number(t) : null;
  });
}

/**
 * Prüft eine Gleichung.
 * @param links, rechts  Formeln (Texte)
 * @param koeff          Zahlen, erst links, dann rechts
 * → { status: "ausgeglichen" | "kuerzbar" | "ungleich" | "unlesbar",
 *     bilanz: [{ element, links, rechts }], ladung: { links, rechts } }
 */
export function pruefeGleichung(links, rechts, koeff) {
  const formeln = [...links, ...rechts].map(zerlege);
  if (formeln.some((f) => !f) || koeff.length !== formeln.length || koeff.some((k) => !(k >= 1)))
    return { status: "unlesbar", bilanz: [], ladung: { links: 0, rechts: 0 } };
  const seite = (von, bis) => {
    const atome = {}; let ladung = 0;
    for (let i = von; i < bis; i++) {
      for (const [el, n] of Object.entries(formeln[i].atome)) atome[el] = (atome[el] || 0) + n * koeff[i];
      ladung += formeln[i].ladung * koeff[i];
    }
    return { atome, ladung };
  };
  const L = seite(0, links.length), R = seite(links.length, formeln.length);
  const elemente = [...new Set([...Object.keys(L.atome), ...Object.keys(R.atome)])];
  const bilanz = elemente.map((element) => ({ element, links: L.atome[element] || 0, rechts: R.atome[element] || 0 }));
  const gleich = bilanz.every((b) => b.links === b.rechts) && L.ladung === R.ladung;
  const teiler = koeff.reduce(ggT);
  return {
    status: !gleich ? "ungleich" : teiler > 1 ? "kuerzbar" : "ausgeglichen",
    bilanz, ladung: { links: L.ladung, rechts: R.ladung },
  };
}

/* ------------------------------------------------------------ Aufgaben */

/*
 * Der Vorrat. `fehlt`: Stelle (in rechts), deren Formel man selbst ergänzt.
 * `loesung` ist nur für „Lösung zeigen“ da — geprüft wird an der Bilanz.
 * `titel` sagt, um welche Reaktion es geht, `namen` (erst links, dann
 * rechts) was reagiert und was entsteht (Wunsch des Nutzers, 3.12.2026).
 * Der Name des fehlenden Teilchens bleibt verdeckt, bis die Aufgabe gelöst
 * oder aufgegeben ist — sonst stünde die halbe Antwort schon da.
 */
export const AUFGABEN = [
  { id: "knallgas", titel: "Knallgasreaktion", links: ["H2", "O2"], rechts: ["H2O"], loesung: [2, 1, 2],
    namen: ["Wasserstoff", "Sauerstoff", "Wasser"] },
  { id: "rost", titel: "Eisen verbrennt (Oxidation)", links: ["Fe", "O2"], rechts: ["Fe2O3"], loesung: [4, 3, 2],
    namen: ["Eisen", "Sauerstoff", "Eisen(III)-oxid"] },
  { id: "methan", titel: "Verbrennung von Erdgas", links: ["CH4", "O2"], rechts: ["CO2", "H2O"], loesung: [1, 2, 1, 2], fehlt: 1,
    namen: ["Methan", "Sauerstoff", "Kohlenstoffdioxid", "Wasser"] },
  { id: "propan", titel: "Verbrennung von Propan", links: ["C3H8", "O2"], rechts: ["CO2", "H2O"], loesung: [1, 5, 3, 4],
    namen: ["Propan", "Sauerstoff", "Kohlenstoffdioxid", "Wasser"] },
  { id: "aluminium", titel: "Aluminium in Salzsäure", links: ["Al", "HCl"], rechts: ["AlCl3", "H2"], loesung: [2, 6, 2, 3], fehlt: 1,
    namen: ["Aluminium", "Chlorwasserstoff", "Aluminiumchlorid", "Wasserstoff"] },
  { id: "haber", titel: "Ammoniaksynthese (Haber-Bosch)", links: ["N2", "H2"], rechts: ["NH3"], loesung: [1, 3, 2],
    namen: ["Stickstoff", "Wasserstoff", "Ammoniak"] },
  { id: "natrium", titel: "Natrium in Wasser", links: ["Na", "H2O"], rechts: ["NaOH", "H2"], loesung: [2, 2, 2, 1],
    namen: ["Natrium", "Wasser", "Natriumhydroxid", "Wasserstoff"] },
  { id: "neutralisation", titel: "Neutralisation", links: ["Ca(OH)2", "HCl"], rechts: ["CaCl2", "H2O"], loesung: [1, 2, 1, 2], fehlt: 1,
    namen: ["Calciumhydroxid", "Chlorwasserstoff", "Calciumchlorid", "Wasser"] },
  { id: "ethanol", titel: "Verbrennung von Ethanol", links: ["C2H5OH", "O2"], rechts: ["CO2", "H2O"], loesung: [1, 3, 2, 3],
    namen: ["Ethanol", "Sauerstoff", "Kohlenstoffdioxid", "Wasser"] },
  { id: "hochofen", titel: "Hochofen: Eisenoxid wird reduziert", links: ["Fe2O3", "CO"], rechts: ["Fe", "CO2"], loesung: [1, 3, 2, 3],
    namen: ["Eisen(III)-oxid", "Kohlenstoffmonoxid", "Eisen", "Kohlenstoffdioxid"] },
  { id: "silber", titel: "Kupfer in Silbernitratlösung", links: ["Cu", "Ag+"], rechts: ["Cu2+", "Ag"], loesung: [1, 2, 1, 2],
    namen: ["Kupfer", "Silber-Ion", "Kupfer(II)-Ion", "Silber"] },
];

/**
 * Die Namen zur Anzeige, erst links, dann rechts; `null` an einer Stelle,
 * deren Name (noch) nicht gezeigt wird. Fehlen Namen ganz, kommt `null`.
 */
export function namenZeigen(aufgabe, offen = false) {
  const n = aufgabe.links.length + aufgabe.rechts.length;
  if (!Array.isArray(aufgabe.namen) || aufgabe.namen.length !== n) return null;
  const fehlt = aufgabe.fehlt === undefined ? -1 : aufgabe.links.length + aufgabe.fehlt;
  return aufgabe.namen.map((name, i) => (i === fehlt && !offen ? null : name));
}

/**
 * Prüft eine Aufgabe, etwa aus einem geschickten Aufgabenpool. Gibt die
 * Mängel als Sätze zurück; leer heißt brauchbar.
 */
export function aufgabePruefen(a) {
  const m = [];
  if (!a || typeof a !== "object") return ["keine Aufgabe"];
  if (!a.id || typeof a.id !== "string") m.push("id fehlt");
  if (!Array.isArray(a.links) || !a.links.length) m.push("links fehlt");
  if (!Array.isArray(a.rechts) || !a.rechts.length) m.push("rechts fehlt");
  if (m.length) return m;
  const alle = [...a.links, ...a.rechts];
  alle.forEach((f) => { if (!zerlege(f)) m.push("Formel nicht lesbar: " + f); });
  if (!Array.isArray(a.loesung) || a.loesung.length !== alle.length) m.push("loesung hat nicht " + alle.length + " Zahlen");
  else {
    const e = pruefeGleichung(a.links, a.rechts, a.loesung);
    if (e.status !== "ausgeglichen") m.push("Lösung ist " + e.status);
  }
  if (a.fehlt !== undefined && !(Number.isInteger(a.fehlt) && a.fehlt >= 0 && a.fehlt < a.rechts.length))
    m.push("fehlt zeigt auf keine Stelle rechts");
  if (!Array.isArray(a.namen) || a.namen.length !== alle.length || a.namen.some((x) => !x || typeof x !== "string"))
    m.push("namen hat nicht " + alle.length + " Einträge");
  if (!a.titel || typeof a.titel !== "string") m.push("titel fehlt");
  return m;
}

/** Tage seit dem 1.1.2026, nach Lerntag (ab 4 Uhr). */
function tagNummer(zeit) {
  const [j, m, t] = tagesSchluessel(zeit).split("-").map(Number);
  return Math.round((Date.UTC(j, m - 1, t) - Date.UTC(2026, 0, 1)) / 86400000);
}

/** Die Aufgabe des Tages; `versatz` blättert weiter („Noch eine“). */
export function aufgabeDesTages(zeit = Date.now(), versatz = 0, vorrat = AUFGABEN) {
  const n = vorrat.length;
  const i = (((tagNummer(zeit) + versatz) % n) + n) % n;
  return vorrat[i];
}

/** Gibt es ein Fach Chemie? Nur dann erscheint die Aufgabe. */
export function chemieFach(faecher) {
  return (faecher || []).find((f) => f && !f.deleted && /chemie/i.test(f.name || "")) || null;
}

/* ------------------------------------------------ Hinweise und Lösungsweg */

const VORRANG_HINTEN = new Set(["O", "H"]);     // Sauerstoff und Wasserstoff zuletzt

/**
 * Gestufte Hinweise (Wunsch des Nutzers, 1.12.2026), vom allgemeinen zum
 * genauen. Der letzte verrät eine Zahl — mehr nicht; die ganze Lösung gibt es
 * nur über „Ich komme nicht drauf“. Aus der Aufgabe gerechnet, nicht von
 * Hand geschrieben: So hat jede künftige Aufgabe sie ohne Zutun.
 */
export function hinweise(aufgabe) {
  const alle = [...aufgabe.links, ...aufgabe.rechts];
  const formeln = alle.map(zerlege);
  const liste = [];
  if (aufgabe.fehlt !== undefined) {
    const fehlt = zerlege(aufgabe.rechts[aufgabe.fehlt]);
    const elemente = Object.keys(fehlt?.atome || {});
    liste.push("Das fehlende Teilchen besteht aus " + elemente.join(" und ") + "."
      + (fehlt?.ladung ? " Es ist geladen." : ""));
  }
  liste.push("Zähle jede Atomsorte links und rechts. Ändern darfst du nur die großen Zahlen davor, nie die kleinen in den Formeln.");
  // Mit dem Element anfangen, das in den wenigsten Stoffen steckt (O und H zuletzt).
  const vorkommen = {};
  formeln.forEach((f, i) => {
    if (!f || i === aufgabe.links.length + (aufgabe.fehlt ?? -99)) return;
    for (const el of Object.keys(f.atome)) vorkommen[el] = (vorkommen[el] || 0) + 1;
  });
  const start = Object.keys(vorkommen)
    .sort((a, b) => (VORRANG_HINTEN.has(a) - VORRANG_HINTEN.has(b)) || vorkommen[a] - vorkommen[b])[0];
  if (start) liste.push("Fang mit " + start + " an: Es steckt in den wenigsten Stoffen. Sauerstoff und Wasserstoff kommen zuletzt.");
  if (formeln.some((f) => f?.ladung)) liste.push("Hier sind Ionen dabei: Auch die Ladung muss links und rechts gleich sein.");
  // Eine Zahl verraten: die größte, sie ist am schwersten zu finden.
  const i = aufgabe.loesung.indexOf(Math.max(...aufgabe.loesung));
  liste.push("Vor " + (i === aufgabe.links.length + (aufgabe.fehlt ?? -99) ? "das fehlende Teilchen" : alle[i])
    + " gehört eine " + aufgabe.loesung[i] + ".");
  return liste;
}

/**
 * Der Lösungsweg zum Nachlesen: je Element, wie es mit den Zahlen der Lösung
 * links und rechts aufgeht. → [{ element, links: "4 · 1", rechts: "2 · 2", summe }]
 */
export function loesungsweg(aufgabe) {
  const alle = [...aufgabe.links, ...aufgabe.rechts];
  const formeln = alle.map(zerlege);
  const elemente = [...new Set(formeln.flatMap((f) => Object.keys(f?.atome || {})))];
  const seite = (von, bis, el) => {
    const teile = [];
    let summe = 0;
    for (let i = von; i < bis; i++) {
      const n = formeln[i]?.atome[el];
      if (!n) continue;
      teile.push(aufgabe.loesung[i] + " · " + n);
      summe += aufgabe.loesung[i] * n;
    }
    return { text: teile.join(" + "), summe };
  };
  return elemente.map((element) => {
    const l = seite(0, aufgabe.links.length, element);
    const r = seite(aufgabe.links.length, alle.length, element);
    return { element, links: l.text, rechts: r.text, summe: l.summe };
  });
}
