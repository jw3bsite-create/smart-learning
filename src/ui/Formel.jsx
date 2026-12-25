/*
 * Kartentext mit Formeln anzeigen.
 *
 * Gewöhnlicher Text läuft unverändert durch — kein zusätzliches Element,
 * keine andere Schrift. Nur was zwischen `$…$` oder `$$…$$` steht, setzt KaTeX. So sieht
 * keine der vielen Karten ohne Formel durch diese Komponente anders aus.
 *
 * KaTeX maskiert, was es bekommt, und führt ohne `trust` keine Befehle aus,
 * die Adressen oder Stile einschleusen könnten. Darum ist das Einsetzen als
 * HTML hier unbedenklich, auch bei Karten, die aus fremden Quellen kommen.
 */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { teile } from "../core/formel.js";
import { clozeTeile, kartenArt } from "../core/model.js";

/*
 * KaTeX kommt erst, wenn eine Formel zu sehen ist. Es ist mit Schrift und
 * Stilen der größte Einzelteil der App, und die meisten Seiten — Start,
 * Fächer, Vokabelstapel — zeigen nie eine Formel. Bis es da ist, steht die
 * Formel als schlichter Text da; das dauert einen Augenblick, einmal.
 */
let katex = null;
let laden = null;
function katexLaden() {
  if (!laden) {
    laden = Promise.all([import("katex"), import("katex/dist/katex.min.css")])
      .then(([m]) => { katex = m.default; })
      .catch((e) => { laden = null; throw e; });
  }
  return laden;
}

const gesetzt = new Map();

function setze({ inhalt: formel, block = false }) {
  const schluessel = (block ? "$$" : "$") + formel;
  if (gesetzt.has(schluessel)) return gesetzt.get(schluessel);
  let html;
  try {
    /* throwOnError aus: Eine halb getippte Formel (etwa beim Bearbeiten)
       erscheint rot statt die ganze Karte abstürzen zu lassen. */
    html = katex.renderToString(formel, { throwOnError: false, strict: "ignore", output: "htmlAndMathml", displayMode: block });
  } catch (e) {
    html = formel.replace(/[&<>"]/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[z]));
  }
  if (gesetzt.size > 500) gesetzt.clear();
  gesetzt.set(schluessel, html);
  return html;
}

/*
 * `aufFormel` macht jede Formel antippbar — im Editor, um sie zu ändern.
 * Gezählt wird nur über die Formeln, nicht über den Text dazwischen.
 */
export default function Formel(props) {
  /* Absätze der Karte bleiben stehen (7.12.2026, Nutzer: im Abrufen fehlten
     sie). Der Browser faltet Zeilenumbrüche sonst zu Leerzeichen. */
  const inhalt = <FormelInhalt {...props} />;
  return typeof props.text === "string" && props.text.includes("\n")
    ? <span className="absaetze">{inhalt}</span> : inhalt;
}

/*
 * Eine abgesetzte Formel, die breiter ist als ihr Platz, wird kleiner gesetzt,
 * höchstens bis KLEINSTENS; erst darüber hinaus lässt sie sich schieben. Auf
 * Karten zum Wischen und beim Abrufen ginge das Schieben nämlich unter.
 */
const KLEINSTENS = 0.6;

function Abgesetzt(props) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const passen = () => {
      el.style.fontSize = "";
      const platz = el.clientWidth, breite = el.scrollWidth;
      if (platz && breite > platz) el.style.fontSize = Math.max(KLEINSTENS, platz / breite) + "em";
    };
    passen();
    const beobachter = typeof ResizeObserver === "function" ? new ResizeObserver(passen) : null;
    beobachter?.observe(el);
    document.fonts?.addEventListener("loadingdone", passen);   // erst mit den Schriften stimmt die Breite
    return () => { beobachter?.disconnect(); document.fonts?.removeEventListener("loadingdone", passen); };
  }, [props.dangerouslySetInnerHTML.__html]);
  return <span ref={ref} {...props} />;
}

/* Die abgesetzte Formel steht schon für sich: Der Umbruch davor und danach
   gäbe sonst je eine Leerzeile dazu. */
const ohneRandumbruch = (stuecke) => stuecke.map((s, i) => {
  if (s.formel) return s;
  let inhalt = s.inhalt;
  if (stuecke[i - 1]?.block) inhalt = inhalt.replace(/^[ \t]*\n/, "");
  if (stuecke[i + 1]?.block) inhalt = inhalt.replace(/\n[ \t]*$/, "");
  return { ...s, inhalt };
});

function FormelInhalt({ text, aufFormel = null }) {
  const stuecke = useMemo(() => ohneRandumbruch(teile(text)), [text]);
  const mitFormel = stuecke.some((s) => s.formel);
  const [, setGeladen] = useState(Boolean(katex));
  useEffect(() => {
    if (mitFormel && !katex) katexLaden().then(() => setGeladen(true)).catch(() => {});
  }, [mitFormel]);
  if (!mitFormel) return text ?? null;
  if (!katex) return <span className="formel-wartet">{text}</span>;
  let nummer = -1;
  return (
    <>
      {stuecke.map((s, i) => {
        if (!s.formel) return <React.Fragment key={i}>{s.inhalt}</React.Fragment>;
        nummer += 1;
        const n = nummer;
        const art = s.block ? "formel block" : "formel";
        const Huelle = s.block ? Abgesetzt : "span";
        return aufFormel
          ? <Huelle key={i} className={art + " klickbar"} role="button" tabIndex={0}
              title="Formel bearbeiten"
              onClick={() => aufFormel(n)}
              onKeyDown={(e) => { if (e.key === "Enter") aufFormel(n); }}
              dangerouslySetInnerHTML={{ __html: setze(s) }} />
          : <Huelle key={i} className={art} dangerouslySetInnerHTML={{ __html: setze(s) }} />;
      })}
    </>
  );
}

/**
 * Ein Lückentext zum Ansehen (Stapelseite, Fehlerheft): die Lücken als
 * Marke mit Nummer statt mit {{Klammern}} — wie die Vorschau im Editor.
 */
export function LueckenText({ text }) {
  return (
    <span className="luecken-text">
      {clozeTeile(text).map((t, i) => (t.art === "luecke"
        ? <span key={i} className="luecke-marke"><b>{t.nummer}</b> <Formel text={t.text} /></span>
        : <Formel key={i} text={t.text} />))}
    </span>
  );
}

/** Die Vorderseite einer Karte in Listen: Lückentexte mit Marken, sonst Formel. */
export function Vorderseite({ karte, ersatz = "" }) {
  const text = karte?.term || ersatz;
  return kartenArt(karte) === "cloze" && karte.term ? <LueckenText text={text} /> : <Formel text={text} />;
}
