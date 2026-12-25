/*
 * Stapeldatei prüfen, bevor sie zum Nutzer geht (9.12.2026).
 *
 * `stapeldateiLesen` sagt, ob die App eine Datei annimmt. Das reicht für
 * Dateien, die ein Sprachmodell schreibt, nicht: Die häufigsten Fehler
 * nimmt die App klaglos an und zeigt sie dann kaputt.
 *
 *  - Ein einfacher Backslash in JSON. `"\frac{1}{2}"` ist gültiges JSON —
 *    `\f` ist ein Seitenvorschub, übrig bleibt „rac{1}{2}“. Ebenso `\t`
 *    (\times, \theta), `\b` (\beta), `\r` (\rho, \right), `\n` (\nu, \neq).
 *    Andere (`\c`, `\s`) machen das JSON ungültig.
 *  - Formeln, die KaTeX nicht setzen kann (der Prüfer nimmt KaTeX, wenn es
 *    übergeben wird; der Kern lädt es nicht selbst).
 *  - Ein `$` oder `$$` ohne Gegenstück, das dann als Zeichen dasteht.
 *  - Ein Erwartungshorizont ohne `• (n)`, Karten doppelt, ein Rechenweg mit
 *    nur einem Schritt — keine Fehler, aber selten gewollt.
 *
 * Ergebnis wie beim Lesen, dazu `warnungen`: Dinge, die die App annimmt, die
 * aber fast sicher falsch sind. Eine gute Datei hat weder Fehler noch
 * Warnungen.
 *
 * Gebraucht von `werkzeug/stapeldatei-pruefen.mjs` und dem Skill
 * `.claude/skills/anchor-stapel`, nicht von der App.
 */

import { stapeldateiLesen } from "./stapeldatei.js";
import { teile } from "./formel.js";
import { kernpunkte } from "./kernpunkte.js";
import { erwartungshorizont } from "./aufgabe.js";
import { clozeTeile } from "./model.js";

/* Geht ein Paar nicht auf? `$$` und `$` je für sich gezählt, ohne `\$`. */
const offen = (t) => {
  const s = String(t).replace(/\\\$/g, "");
  return (s.split("$$").length - 1) % 2 === 1 || (s.replaceAll("$$", "").split("$").length - 1) % 2 === 1;
};

/* Steuerzeichen, die nur aus einem verschluckten Backslash stammen können,
   mit dem Befehl, der wohl gemeint war. */
const VERSCHLUCKT = {
  "\f": "\\f… (etwa \\frac)",
  "\b": "\\b… (etwa \\beta, \\bar)",
  "\t": "\\t… (etwa \\times, \\theta, \\text)",
  "\r": "\\r… (etwa \\rho, \\right, \\rightarrow)",
};

/** Wo im JSON-Text ein Backslash steht, den JSON nicht kennt (`\c`, `\s` …). */
function falscherBackslash(roh) {
  const m = /(^|[^\\])((?:\\\\)*)\\([^"\\/bfnrtu])/.exec(roh);
  if (!m) return null;
  const stelle = m.index + m[1].length + m[2].length;
  const zeile = roh.slice(0, stelle).split("\n").length;
  return { zeile, auszug: roh.slice(stelle, stelle + 12).split("\n")[0] };
}

/** Alle Texte einer Karte der Datei, mit Namen des Felds. */
function texteDerKarte(k) {
  const felder = [];
  const nimm = (name, w) => { if (typeof w === "string" && w) felder.push([name, w]); };
  nimm("vorderseite", k.vorderseite ?? k.term);
  nimm("rueckseite", k.rueckseite ?? k.definition);
  nimm("hinweis", k.hinweis ?? k.hint);
  nimm("abschnitt", k.abschnitt);
  (Array.isArray(k.schritte) ? k.schritte : []).forEach((s, i) => {
    if (typeof s === "string") nimm("schritt " + (i + 1), s);
    else if (s && typeof s === "object") {
      nimm("schritt " + (i + 1) + " frage", s.frage);
      nimm("schritt " + (i + 1) + " antwort", s.antwort);
    }
  });
  return felder;
}

/** Ein Text auf verschluckte Backslashes, halbe Formeln und Satzfehler. */
function textPruefen(wo, inhalt, katex, warnungen) {
  for (const [zeichen, gemeint] of Object.entries(VERSCHLUCKT)) {
    if (inhalt.includes(zeichen)) {
      warnungen.push(wo + ": enthält ein Steuerzeichen — wohl " + gemeint
        + " mit einfachem Backslash. In JSON jeden Backslash doppelt schreiben (\\\\).");
      return; // der Rest der Prüfung sähe nur Folgefehler
    }
  }
  const stuecke = teile(inhalt);
  for (const s of stuecke) {
    if (!s.formel) continue;
    /* In einer abgesetzten Formel sind Umbrüche erlaubt, ein verschlucktes \nu nicht. */
    if (s.block ? /\n(u|eq|abla|ot|otin)(?![a-zA-Z])/.test(s.inhalt) : s.inhalt.includes("\n"))
      warnungen.push(wo + ": Zeilenumbruch in einer Formel — wohl \\n… (\\nu, \\neq, \\not) mit einfachem Backslash.");
    else if (katex) {
      try { katex.renderToString(s.inhalt, { throwOnError: true, strict: "ignore", displayMode: !!s.block }); }
      catch (e) {
        const grund = String(e?.message || e).replace(/^KaTeX parse error:\s*/, "").split("\n")[0];
        const zeichen = s.block ? "$$" : "$";
        warnungen.push(wo + ": Formel " + zeichen + s.inhalt + zeichen + " lässt sich nicht setzen (" + grund + ").");
      }
    }
  }
  /* Übrige Dollarzeichen: `teile` lässt sie als Text stehen. */
  const uebrig = teile(inhalt.replace(/\\\$/g, "")).filter((s) => !s.formel).map((s) => s.inhalt).join("");
  if (uebrig.includes("$$"))
    warnungen.push(wo + ": $$ ohne Gegenstück. Eine abgesetzte Formel steht zwischen $$ und $$.");
  else if (offen(inhalt) && uebrig.includes("$"))
    warnungen.push(wo + ": ein einzelnes $ ohne Gegenstück. Formeln stehen zwischen zwei $, ein echtes Dollarzeichen ist \\$.");
}

/**
 * Prüft den Inhalt einer Stapeldatei (JSON oder Tabelle) gründlicher als die
 * App beim Einlesen.
 * @param {string} inhalt
 * @param {{ dateiname?: string, katex?: { renderToString: Function } }} [optionen]
 * @returns {{ stapel: object|null, fehler: string[], hinweise: string[], warnungen: string[] }}
 */
export function stapelPruefen(inhalt, { dateiname = "", katex = null } = {}) {
  const warnungen = [];
  const gelesen = stapeldateiLesen(inhalt, { dateiname });

  /* Ungültiges JSON: sagen, wo der Backslash steht, wenn es daran liegt. */
  const roh = String(inhalt || "").trim().replace(/^```[a-z]*\s*/i, "").replace(/\s*```$/, "");
  if (!gelesen.stapel && /^[{[]/.test(roh)) {
    try { JSON.parse(roh); } catch (e) {
      const stelle = falscherBackslash(roh);
      if (stelle)
        gelesen.fehler.push("Zeile " + stelle.zeile + ": „" + stelle.auszug + "“ — ein Backslash, den JSON nicht kennt. "
          + "Jeden Backslash doppelt schreiben, also \\\\cdot statt \\cdot.");
      else gelesen.fehler.push("JSON: " + String(e?.message || e));
    }
  }
  if (!gelesen.stapel) return { ...gelesen, warnungen };

  /* Die rohen Karten, so wie sie in der Datei stehen (für die Feldnamen). */
  let rohKarten = null;
  try { rohKarten = JSON.parse(roh).karten; } catch { /* Tabelle */ }
  const karten = gelesen.stapel.karten;

  karten.forEach((k, i) => {
    const wo = "Karte " + (i + 1);
    const felder = rohKarten?.[i] ? texteDerKarte(rohKarten[i])
      : [["vorderseite", k.term], ["rueckseite", k.definition], ["hinweis", k.hint]].filter(([, w]) => w);
    for (const [feld, w] of felder) textPruefen(wo + " (" + feld + ")", w, katex, warnungen);

    if (k.art === "aufgabe") {
      const horizont = erwartungshorizont(k.definition);
      if (!horizont.length)
        warnungen.push(wo + ": Erwartungshorizont ohne Liste — dann gibt es nichts abzuhaken.");
      else if (!kernpunkte(k.definition, "aufgabe").some((z) => /^\(\s*\d/.test(z)))
        warnungen.push(wo + ": Erwartungshorizont ohne Punkte. Schreibweise: „• (3) …“.");
      if (!k.operator) warnungen.push(wo + ": Aufgabe ohne Operator (nenne, erläutere, berechne …).");
    }
    /* Eine Lücke mitten in einer Formel zerreißt sie: Text und Lücke werden
       getrennt gesetzt, beide Hälften erscheinen als roher Text. */
    if (k.art === "cloze" && clozeTeile(k.term).some((s) => offen(s.text)))
      warnungen.push(wo + ": eine Lücke steht mitten in einer Formel. Die ganze Formel in die Lücke: {{$…$}}.");
    if (k.art === "mehrschritt" && k.schritte.length < 2)
      warnungen.push(wo + ": Rechenweg mit nur einem Schritt — dann besser eine gewöhnliche Karte.");
  });

  /* Dieselbe Frage zweimal: eine davon ist fast immer ein Versehen. */
  const gesehen = new Map();
  karten.forEach((k, i) => {
    const schluessel = (k.term || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("de");
    if (!schluessel) return;
    if (gesehen.has(schluessel))
      warnungen.push("Karte " + (i + 1) + " hat dieselbe Vorderseite wie Karte " + gesehen.get(schluessel) + ".");
    else gesehen.set(schluessel, i + 1);
  });

  return { ...gelesen, warnungen };
}
