/*
 * Bausteine, die überall gebraucht werden: Sinnbilder, Knöpfe, Dialoge,
 * Klappmenüs, Bildanzeige, Fortschrittsbalken.
 *
 * Wichtig: nichts hiervon darf innerhalb der Ausgabe einer anderen Komponente
 * definiert werden — sonst entstehen die Bauteile bei jeder Änderung neu und
 * verlieren ihren Zustand.
 */

import React, { useEffect, useRef, useState, useCallback, useId, useContext, useLayoutEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { NurAnsehen, nurImKopf } from "./korbprobe.js";
import { bildUrl } from "../core/media.js";
import { fachStil } from "../core/aussehen.js";
import { useMaskenVerzeichnis } from "../core/store.jsx";
import Pillen from "./Pillen.jsx";
import { useZuziehen, zugAn } from "./zuziehen.js";
import { auflegen, obenauf, anzahlOffen, fokusZiele, naechstesZiel } from "./dialogstapel.js";
import { menueLage } from "../core/menuelage.js";

export { Pillen };

/* ------------------------------ Sinnbilder ----------------------------- */

const PFADE = {
  ordner: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  stapel: "M4 7h13v11H4zM7 4h13v11",
  plus: "M12 4.5v15M4.5 12h15",
  haus: "M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
  lupe: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5l5 5",
  kalender: "M6 5.5h12a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2zM4 10h16M8.5 3.5v4M15.5 3.5v4",
  regler: "M4 7.5h9M17.5 7.5H20M4 16.5h2.5M11 16.5h9M15.2 9.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM8.7 18.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z",
  sortieren: "M8 5v14M4.5 15.5L8 19l3.5-3.5M16 19V5M12.5 8.5L16 5l3.5 3.5",
  pfeil: "M5 12h14M13 6l6 6-6 6",
  glocke: "M6 9a6 6 0 1 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9M10.3 20.5a2 2 0 0 0 3.4 0",
  ziel: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12.5v-1",
  medaille: "M12 15.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.6 14.4 7 21l5-2.6 5 2.6-1.6-6.6",
  suche: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  zurueck: "M14.5 5L7.5 12l7 7",
  weiter: "M9 6l6 6-6 6",
  teilen: "M5 4h14v6H5zM5 14h6v6H5zM13 14h6v6h-6z",
  tastatur: "M3 6.5h18v11H3zM7 10h.01M10.5 10h.01M14 10h.01M17.5 10h.01M8 14h8",
  hoch: "M6 15l6-6 6 6",
  runter: "M6 9l6 6 6-6",
  stern: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z",
  stift: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z",
  muell: "M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13",
  mehr: "M6 12h.01M12 12h.01M18 12h.01",
  blitz: "M13 3L5 14h6l-1 7 8-11h-6z",
  haken: "M4 12.5l5 5L20 6.5",
  kreuz: "M6 6l12 12M18 6L6 18",
  raster: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  vollbild: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  rakete: "M5 15c-1 2-1 4-1 4s2 0 4-1M9 15l-3-3 1.5-3A11 11 0 0 1 19 4a11 11 0 0 1-5 11.5L11 17z",
  laut: "M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6",
  frage: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z",
  griff: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  sigma: "M18 5H6l6 7-6 7h12",
  mikro: "M12 15a4 4 0 0 0 4-4V7a4 4 0 0 0-8 0v4a4 4 0 0 0 4 4zM5 11a7 7 0 0 0 14 0M12 18v3",
  stopp: "M7 7h10v10H7z",
  abspielen: "M8 5l11 7-11 7z",
  bild: "M4 5h16v14H4zM4 15l4.5-4.5 4 4L16 11l4 4M9 9.5h.01",
  kamera: "M4 8h3l1.5-2h7L17 8h3v11H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  zahnrad: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.2a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.5 14H3a2 2 0 0 1 0-4h.1A1.6 1.6 0 0 0 4.6 7.2l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.8 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.2a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z",
  statistik: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  wolke: "M7 18a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1.5A3.5 3.5 0 0 1 17 18z",
  mischen: "M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5",
  tauschen: "M7 4v13M7 4L4 7M7 4l3 3M17 20V7M17 20l3-3M17 20l-3-3",
  drucken: "M6 9V3h12v6M6 18H4v-6h16v6h-2M8 14h8v7H8z",
  herunter: "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16",
  hinauf: "M12 21V9m0 0L8 13m4-4l4 4M4 3h16",
  sonne: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  mond: "M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z",
  balken: "M4 6h16M4 12h16M4 18h16",
  uhr: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  feuer: "M12 22c4 0 6-2.7 6-6 0-4-3-5-3-9 0 0-3 1.5-3 5 0-1.5-1-2.5-1-2.5S6 12 6 16c0 3.3 2 6 6 6z",
  buch: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 5.5v15",
  schreiben: "M4 20h16M6 16l9.5-9.5a2.1 2.1 0 0 0-3-3L3 13v3h3z",
  buchstaben: "M4 18l5-12 5 12M6 14h6M17 18V9M17 9c2 0 3 1 3 2s-1 2-3 2h-1",
  papier: "M6 2h8l4 4v16H6zM14 2v4h4",
  pfeilLinks: "M20 12H4m0 0l6-6m-6 6l6 6",
  pfeilRechts: "M4 12h16m0 0l-6-6m6 6l-6 6",
  zurueckSetzen: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5",
  auge: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  papierkorb: "M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6",
  abmelden: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  // Ein Wuerfel: Rahmen und drei Augen. Die Augen sind Strecken der Laenge
  // null — mit runden Enden zeichnet der Browser daraus Punkte.
  /* Leer: hält in Menüs den Platz eines Hakens frei. */
  leer: "",
  wuerfel: "M5 5h14v14H5zM8.5 8.5h.01M12 12h.01M15.5 15.5h.01",
  /* Seit dem 19.12.2026 (Icon-Überarbeitung, Wunsch des Nutzers): Fragen als
     Sprechblase mit Fragezeichen, Prüfungen als Klemmbrett mit Haken,
     Kalibrierung als Waage. */
  sprechblase: "M4 4h16v12H9l-5 4zM10 8.5a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2M12 13.5h.01",
  klemmbrett: "M9 3h6v3H9zM9 4.5H6v16.5h12V4.5h-3M9 13.5l2 2 4-4",
  waage: "M12 4v16M8 20h8M4 7h16M7 7l-3 7M7 7l3 7M4 14a3 3 0 0 0 6 0M17 7l-3 7M17 7l3 7M14 14a3 3 0 0 0 6 0",
};

export function Symbol({ name, groesse = 18, fuell = false, ...rest }) {
  const d = name in PFADE ? PFADE[name] : PFADE.stapel;
  return (
    <svg width={groesse} height={groesse} viewBox="0 0 24 24" fill={fuell ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth={name === "mehr" ? 4 : 1.7} strokeLinecap="round" strokeLinejoin="round"
      className={"symbol-" + name} aria-hidden="true" style={{ flex: "none" }} {...rest}>
      <path d={d} />
    </svg>
  );
}

/* -------------------------------- Knöpfe ------------------------------- */

/*
 * Knöpfe sind schlichte Knöpfe, solange niemand ausdrücklich `type="submit"`
 * sagt. Ohne diese Vorgabe schickt der Browser jeden Knopf in einem Formular
 * ab — der Kreuz-Knopf „Abbrechen" neben einem Namensfeld speicherte so den
 * Namen, statt die Eingabe zu verwerfen.
 */
export function Knopf({ art = "", symbol, kinder, children, type = "button", className = "", onClick, ...rest }) {
  /* Solange der erste Tipp noch arbeitet, zählt kein zweiter: Zwei schnelle
     Tipps legten sonst zwei Stapel an. Mit `finally` bleibt ein Fehler
     unbehandelt und landet weiter bei ui/Meldungen.jsx. */
  const arbeitet = useRef(false);
  const klick = onClick && ((e) => {
    if (arbeitet.current) return;
    const lauf = onClick(e);
    if (typeof lauf?.finally !== "function") return;
    arbeitet.current = true;
    lauf.finally(() => { arbeitet.current = false; });
  });
  // Eine mitgegebene Klasse kommt dazu, statt „knopf“ zu ersetzen.
  return (
    <button type={type} className={"knopf " + art + (className ? " " + className : "")} onClick={klick} {...rest}>
      {symbol && <Symbol name={symbol} />}
      {children || kinder}
    </button>
  );
}

export function SymbolKnopf({ symbol, titel, art = "leer", groesse = 24, type = "button",
  className = "", ...rest }) {
  /* Im Probelauf aus dem Papierkorb wird nichts bearbeitet. */
  const nurAnsehen = useContext(NurAnsehen);
  if (nurAnsehen && symbol === "stift") return null;
  /* Ohne eigene Art ist es die runde Symboltaste (48 Punkte). */
  const klasse = art.includes("leer") ? "symbolknopf " + art.replace(/leer|klein/g, "").trim() : "knopf " + art;
  return (
    <button type={type} className={klasse.trim() + (className ? " " + className : "")}
      title={titel} aria-label={titel} {...rest}>
      <Symbol name={symbol} groesse={groesse} />
    </button>
  );
}

/*
 * Die eigene Farbe. Das Farbfeld des Browsers liegt unsichtbar über der
 * ganzen Fläche und wird selbst angetippt. Vorher lag es mit der Größe
 * null daneben und wurde per Programm angeklickt — das iPhone öffnet dafür
 * keinen Farbwähler, am Handy ging die eigene Farbe darum nicht.
 */
export function EigeneFarbe({ wert, setzen, className = "", style, titel = "Eigene Farbe", children }) {
  return (
    <label className={className} title={titel}
      style={{ position: "relative", overflow: "hidden", display: "inline-grid", placeItems: "center", ...style }}>
      {children}
      <input type="color" value={wert} aria-label={titel}
        onChange={(e) => setzen(e.target.value)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0,
          cursor: "pointer", border: 0, padding: 0, margin: 0 }} />
    </label>
  );
}

/*
 * Klickbare Flächen, die keine Knöpfe sein können.
 *
 * Eine Stapelkachel enthält ihr eigenes Menü, eine Ordnerzeile ihren
 * Aufklapp-Pfeil — Knöpfe in Knöpfen erlaubt HTML nicht. Solche Flächen
 * waren darum `div`s mit `onClick`: Mit der Tastatur kam man nicht hin, und
 * Bildschirmleser sagten nicht, dass man sie anklicken kann. `KLICKBAR` macht
 * sie zu Knöpfen im Sinne der Bedienung: erreichbar mit Tab, ausgelöst mit
 * Eingabe oder Leertaste, angesagt als Knopf.
 */
export function tasteWieKlick(e) {
  if (e.target !== e.currentTarget) return;   // Tasten auf Knöpfen darin gelten denen
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    e.currentTarget.click();
  }
}
export const KLICKBAR = { role: "button", tabIndex: 0, onKeyDown: tasteWieKlick };

/**
 * Klasse für lange Titel (17.12.2026): ein Wort ab 13 Zeichen oder mehr als
 * 24 Zeichen insgesamt. Solche Titel stehen am Telefon in einer eigenen
 * Zeile und eine Stufe kleiner, statt zwischen Knöpfen in Silben zu zerfallen.
 */
export function titelKlasse(text) {
  const t = String(text || "");
  return t.length > 24 || t.split(/\s+/).some((w) => w.length >= 13) ? "langer-titel" : undefined;
}

/* Hält Zeiger, Klicks und Tasten auf, damit sie nicht in umgebende Flächen laufen. */
const halt = (e) => e.stopPropagation();
const HALTEN = {
  onClick: halt, onPointerDown: halt, onPointerMove: halt, onPointerUp: halt, onPointerCancel: halt,
  onMouseDown: halt, onTouchStart: halt, onTouchMove: halt, onTouchEnd: halt, onKeyDown: halt,
};

/* -------------------------------- Dialog ------------------------------- */

/*
 * Die Stelle auf der Seite übersteht jeden Dialog (3.12.2026, Nutzer: nach
 * dem Löschen einer Karte sprang der Stapel nach oben). Solange ein Dialog
 * offen ist, sperrt `html.dialog-offen` das Scrollen mit `overflow: hidden`
 * — und Safari auf dem iPhone setzt dabei die Scrollstellung zurück. Darum
 * merkt sich der erste Dialog die Stelle, und nach dem letzten geht es dorthin
 * zurück. Nur, wenn die Seite dieselbe geblieben ist: Führt der Dialog
 * woandershin, beginnt die neue Seite wie immer oben (`useWeg` in App.jsx).
 */
let gemerkt = null;
function stelleMerken() {
  gemerkt = { y: window.scrollY, x: window.scrollX, weg: window.location.hash };
}
function stelleZurueck() {
  const g = gemerkt;
  gemerkt = null;
  if (!g) return;
  const hin = () => {
    if (window.location.hash !== g.weg || anzahlOffen() > 0) return;
    if (Math.abs(window.scrollY - g.y) > 1) window.scrollTo(g.x, g.y);
  };
  hin();
  // Nach dem nächsten Zeichnen noch einmal: Erst dann steht die Liste ohne
  // die gelöschte Karte, und erst dann gibt Safari die Sperre ganz frei.
  requestAnimationFrame(() => requestAnimationFrame(hin));
}

/*
 * Ein Dialog.
 *
 * Er führt den Fokus: beim Öffnen hinein (es sei denn, ein Feld darin hat ihn
 * schon), die Tabulatortaste bleibt drinnen, beim Schließen kehrt der Fokus
 * dorthin zurück, wo er vorher war. Solange er offen ist, steht die Seite
 * dahinter still — auf dem Telefon rollte sonst der Hintergrund mit.
 *
 * Escape und Tabulator gelten nur dem obersten Dialog (siehe dialogstapel.js).
 */
export function Dialog({ titel, rechts = null, kinder, children, fuss, aufSchliessen, weit = false, oben = false,
  klasse = "" }) {
  const kasten = useRef(null), tuch = useRef(null), ich = useRef({}).current, zug = useRef(null), eingegeben = useRef(false);
  const titelKennung = useId();
  // Über einen Verweis, damit der Hörer nicht bei jedem Zeichnen neu entsteht
  // und dabei im Stapel nach oben rutscht.
  const schliessen = useRef(aufSchliessen);
  schliessen.current = aufSchliessen;
  const [vorher] = useState(() => (typeof document !== "undefined" ? document.activeElement : null));

  useEffect(() => {
    if (anzahlOffen() === 0) stelleMerken();
    const abnehmen = auflegen(ich);
    const wurzel = document.documentElement;
    wurzel.classList.add("dialog-offen");
    if (kasten.current && !kasten.current.contains(document.activeElement))
      kasten.current.focus({ preventScroll: true });

    const taste = (e) => {
      if (!obenauf(ich)) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        schliessen.current?.();
      } else if (e.key === "Tab") {
        const ziel = naechstesZiel(fokusZiele(kasten.current), document.activeElement,
          e.shiftKey, kasten.current);
        if (ziel) { e.preventDefault(); ziel.focus(); }
      }
    };
    window.addEventListener("keydown", taste, true);
    return () => {
      window.removeEventListener("keydown", taste, true);
      abnehmen();
      if (anzahlOffen() === 0) wurzel.classList.remove("dialog-offen");
      /* Hat der Tipp im Blatt schon weitergeführt, etwa in eine neue Karte, bleiben Fokus und Stelle dort. */
      const jetzt = document.activeElement;
      if (jetzt && jetzt !== document.body && jetzt !== vorher && !jetzt.closest(".schleier")) {
        if (anzahlOffen() === 0) { gemerkt = null; jetzt.scrollIntoView({ block: "nearest" }); }
        return;
      }
      if (vorher?.focus && document.contains(vorher)) vorher.focus({ preventScroll: true });
      if (anzahlOffen() === 0) stelleZurueck();
    };
  }, [vorher]);

  /* Am Handy lässt sich das Blatt nach unten zuziehen (Regel 258). */
  useZuziehen({
    an: Boolean(aufSchliessen), wurzel: () => kasten.current,
    /* Ist schon etwas eingegeben, geht es nur noch am Kopf: Ein Versehen kostete den Text. */
    darf: (ziel) => obenauf(ich) && !zug.current?.geht && (!eingegeben.current || Boolean(ziel.closest(".dialog-kopf"))),
    hoch: () => kasten.current.offsetHeight,
    /* Der obere Rand gibt nach, aber nur, wo es darin nichts zu scrollen gibt. */
    hinauf: () => { const i = kasten.current.querySelector(".dialog-inhalt"); return i.scrollHeight <= i.clientHeight + 1; },
    beginnt: () => {
      const noch = zug.current?.steht() || 0;
      zug.current?.lassen();
      zug.current = zugAn([kasten.current], { tuch: tuch.current, nachgiebig: true });
      kasten.current.style.animation = "none";
      return noch;
    },
    folgen: (d) => zug.current.folgen(d),
    zurueck: (tempo) => zug.current.federn(undefined, tempo),
    schliessen: (tempo) => {
      zug.current.geht = true;
      zug.current.hinaus(() => {
        schliessen.current();
        /* Bleibt es doch, etwa weil gleich die nächste Frage kommt, steigt es wieder herauf. */
        setTimeout(() => {
          if (!kasten.current) return;
          zug.current.geht = false;
          zug.current.lassen();
          zug.current.folgen(kasten.current.offsetHeight);
          zug.current.federn();
        }, 200);
      }, tempo);
    },
  });

  /* Direkt an die Seite gehängt, nicht dort, wo der Dialog im Baum steht
     (3.12.2026): Im Abrufen liegt „Karte bearbeiten“ im Frageblock, und der
     bildet wegen des Seitenübergangs (view-transition-name) eine eigene
     Ebene — die Knopfzone lag dann über dem Dialog. React-Ereignisse und
     -Kontexte gehen durch das Portal wie zuvor. */
  return createPortal(
    <div className={"schleier" + (oben ? " oben" : "") + (klasse ? " " + klasse : "")}
      onMouseDown={(e) => { if (e.target === e.currentTarget) aufSchliessen?.(); }}>
      <i ref={tuch} className="schleier-tuch" aria-hidden="true" />
      <div ref={kasten} className={"dialog" + (weit ? " weit" : "")} role="dialog" aria-modal="true"
        aria-labelledby={titelKennung} tabIndex={-1} onMouseDown={(e) => e.stopPropagation()} onInput={() => { eingegeben.current = true; }}>
        <div className="dialog-kopf">
          <h2 id={titelKennung} className={titelKlasse(titel) ? "lang" : undefined}>{titel}</h2>
          {rechts === null ? <SymbolKnopf symbol="kreuz" titel="Schließen" onClick={aufSchliessen} />
            : <><span className="dialog-rechts">{rechts}</span><button type="button" className="nur-vorlesen" onClick={aufSchliessen}>Schließen</button></>}
        </div>
        <div className="dialog-inhalt">{children || kinder}</div>
        {fuss && <div className="dialog-fuss">{fuss}</div>}
      </div>
    </div>,
    document.body,
  );
}

/*
 * Ein kleines „?“, das zur passenden Frage in der Hilfe springt
 * (core/hilfe.js, seit dem 25. November 2026). Steht dort, wo früher ein
 * Erklärtext stand.
 */
export function HilfeLink({ frage, titel = "Hilfe", className = "" }) {
  return (
    <button type="button" className={"hilfe-link" + (className ? " " + className : "")}
      title={titel} aria-label={titel}
      onClick={(e) => { e.stopPropagation(); window.location.hash = "/hilfe/" + frage; }}>
      ?
    </button>
  );
}

/*
 * Der Zurück-Knopf (Wunsch des Nutzers, 26.11.2026): rund, nur ein Pfeil,
 * auf jeder Unterseite an derselben Stelle — links im Seitenkopf, auch in
 * den Vollbild-Modi. Wohin er führt, sagt die Seite selbst (`onClick`).
 */
export function ZurueckKnopf({ onClick, titel = "Zurück" }) {
  return (
    <button type="button" className="symbolknopf" title={titel} aria-label={titel} onClick={onClick}>
      <Symbol name="zurueck" groesse={26} />
    </button>
  );
}

/** Rückfrage vor unwiderruflichen Schritten. */
export function Rueckfrage({ titel, text, bestaetigung = "Löschen", aufJa, aufNein }) {
  return (
    <Dialog titel={titel} aufSchliessen={aufNein}
      fuss={<>
        <Knopf onClick={aufNein}>Abbrechen</Knopf>
        <Knopf art="voll" onClick={aufJa}>{bestaetigung}</Knopf>
      </>}>
      <p className="neben">{text}</p>
    </Dialog>
  );
}

/* ------------------------------- Klappmenü ----------------------------- */

/** Am Telefon öffnet sich ein Menü als Blatt von unten, am PC an der Taste. */
export const schmal = () => typeof window !== "undefined" && window.matchMedia("(max-width: 860px)").matches;

/**
 * Ein offenes Menü am PC. `anker` sagt, woran es hängt: an einer Taste oder an
 * der Stelle der Maus. Es hängt an der Seite, nicht an seiner Taste (Regel 289):
 * Eine Zeile oder ein Dialog, der seinen Inhalt beschneidet, schnitt es sonst ab.
 */
export function MenueListe({ anker, rechts = true, aufSchliessen, children }) {
  const liste = useRef(null), ich = useRef({}).current;
  const zu = useRef(aufSchliessen), wo = useRef(anker);
  zu.current = aufSchliessen; wo.current = anker;
  useLayoutEffect(() => {
    const el = liste.current;
    const legen = () => {
      const a = wo.current(), fenster = { width: document.documentElement.clientWidth, height: window.innerHeight };
      if (!a || a.bottom < 0 || a.top > fenster.height) { zu.current(); return; }
      const { left, top } = menueLage({ anker: a, menue: { width: el.offsetWidth, height: el.offsetHeight }, fenster, rechts });
      Object.assign(el.style, { left: left + "px", top: top + "px" });
    };
    legen();
    /* Es geht mit, wenn darunter gescrollt wird. */
    const rollen = (e) => { if (!el.contains(e.target)) legen(); };
    window.addEventListener("scroll", rollen, true);
    window.addEventListener("resize", legen);
    return () => { window.removeEventListener("scroll", rollen, true); window.removeEventListener("resize", legen); };
  }, [rechts]);
  useEffect(() => {
    /* Es liegt oben: Escape und Tabulator gelten ihm, nicht der Seite oder dem Dialog dahinter (Regel 50). */
    const abnehmen = auflegen(ich);
    const daneben = (e) => { if (!liste.current?.contains(e.target)) zu.current(e); };
    const taste = (e) => {
      if (!obenauf(ich)) return;
      const schritt = e.key === "Tab" ? (e.shiftKey ? -1 : 1) : { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (e.key !== "Escape" && !schritt) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === "Escape") { zu.current(e); return; }
      const ziele = fokusZiele(liste.current), i = ziele.indexOf(document.activeElement);
      ziele[i < 0 ? (schritt > 0 ? 0 : ziele.length - 1) : (i + schritt + ziele.length) % ziele.length]?.focus();
    };
    document.addEventListener("mousedown", daneben, true);
    window.addEventListener("keydown", taste, true);
    return () => { abnehmen(); document.removeEventListener("mousedown", daneben, true); window.removeEventListener("keydown", taste, true); };
  }, []);
  /* Ein Tipp auf einen Punkt schließt; ohne das Anhalten liefe er weiter an
     die Zeile darunter und öffnete sie. */
  return createPortal(
    <div ref={liste} className="menue" onClick={(e) => { e.stopPropagation(); if (e.target.closest?.("button, a")) aufSchliessen(); }}
      onContextMenu={(e) => e.stopPropagation()}>
      {children}
    </div>, document.body);
}

export function Menue({ knopf, titel = "Mehr", kinder, children, ausrichtung = "rechts", klasse }) {
  const [offen, setOffen] = useState(null);      // null | "blatt" | "menue"
  const huelle = useRef(null);
  /* Der Druck auf die eigene Taste schließt nicht, das tut gleich ihr Klick. Nach Escape hat sie wieder den Fokus. */
  const zu = (e) => {
    if (e?.type === "mousedown" && huelle.current?.contains(e.target)) return;
    setOffen(null);
    if (e?.type === "keydown") huelle.current?.querySelector("button")?.focus();
  };
  return (
    <span ref={huelle} className={klasse} style={klasse ? undefined : { display: "inline-flex" }}>
      <span onClick={(e) => { e.stopPropagation(); setOffen(offen ? null : schmal() ? "blatt" : "menue"); }}>{knopf}</span>
      {offen === "menue" && (
        <MenueListe anker={() => (huelle.current?.isConnected ? huelle.current.getBoundingClientRect() : null)} rechts={ausrichtung === "rechts"} aufSchliessen={zu}>
          {children || kinder}
        </MenueListe>)}
      {offen === "blatt" && (
        <span onClick={(e) => e.stopPropagation()}>
          <Dialog titel={titel} aufSchliessen={() => setOffen(null)}>
            <div className="blatt-zeilen" onClick={(e) => { e.stopPropagation(); if (e.target.closest?.("button, a")) setOffen(null); }}>{children || kinder}</div>
          </Dialog>
        </span>
      )}
    </span>
  );
}

/**
 * Rechtsklick mit der Maus öffnet ein Menü an ihrer Stelle, statt das des
 * Browsers. Nicht in Textfeldern, und nicht beim Halten mit dem Finger.
 * → [Eigenschaften für die Fläche, Menü]; `inhalt` sind die Punkte.
 */
const EIGENES_MENUE = "input, textarea, select, math-field, [contenteditable='true'], a[href], .menue";
export function useRechtsklick(inhalt) {
  const [stelle, setStelle] = useState(null);     // { el, x, y }, gemessen von der Ecke der Fläche
  const oeffnen = (e) => {
    if (!inhalt || e.nativeEvent.pointerType === "touch" || !window.matchMedia("(pointer: fine)").matches || e.target.closest?.(EIGENES_MENUE)) return;
    e.preventDefault();
    const el = e.currentTarget, r = el.getBoundingClientRect();
    setStelle({ el, x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const anker = () => {
    if (!stelle.el.isConnected) return null;
    const r = stelle.el.getBoundingClientRect(), x = r.left + stelle.x, y = r.top + stelle.y;
    return { left: x, right: x, top: y, bottom: y };
  };
  return [{ onContextMenu: oeffnen }, stelle && <MenueListe key={stelle.x + ":" + stelle.y} anker={anker} rechts={false} aufSchliessen={() => setStelle(null)}>{inhalt}</MenueListe>];
}

export function MenuePunkt({ symbol, children, gefahr = false, ...rest }) {
  return (
    <button type="button" className={gefahr ? "warnt" : undefined} {...rest}>
      {symbol && symbol !== "leer" && <Symbol name={symbol} groesse={22} />}
      <span>{children}</span>
    </button>
  );
}

/** Eine Zeile zum Ankreuzen auf einem Blatt; `tief` rückt sie ein. */
export function HakenZeile({ name, unter, an, tun, tief = 0, ...rest }) {
  return (
    <button type="button" aria-pressed={an} className={tief ? "eingerueckt" : undefined} style={tief > 1 ? { paddingLeft: 14 + tief * 18 } : undefined} onClick={tun} {...rest}>
      <span className="dehnen">{name}{unter && <span className="zeile-unter">{unter}</span>}</span>
      {an && <Symbol name="haken" groesse={24} className="farbe" strokeWidth={2} />}
    </button>
  );
}

/** Ein Regler zwischen zwei Werten; `links` und `rechts` beschriften die Enden. */
export function Regler({ wert, setzen, von, bis, schritt = 1, name, text, links, rechts }) {
  return (
    <div className="regler-zeile">
      {links && <span aria-hidden="true">{links}</span>}
      <input type="range" className="regler" min={von} max={bis} step={schritt} value={wert} aria-label={name} aria-valuetext={text}
        style={{ "--anteil": (100 * (wert - von)) / (bis - von) + "%" }} onChange={(e) => setzen(Number(e.target.value))} />
      {rechts && <span aria-hidden="true">{rechts}</span>}
    </div>
  );
}

/** Ein Blatt mit Zeilen zum Wählen; das Gewählte trägt einen Haken. */
export function WahlBlatt({ titel, wahl, wert, setzen, aufSchliessen }) {
  return (
    <Dialog titel={titel} aufSchliessen={aufSchliessen}>
      <div className="blatt-zeilen">
        {wahl.map((w) => (
          <HakenZeile key={String(w.wert)} name={w.name} an={w.wert === wert} tun={() => { setzen(w.wert); aufSchliessen(); }} />
        ))}
      </div>
    </Dialog>
  );
}

/** Der Punkt in der Farbe eines Fachs. */
export function FachPunkt({ farbe }) {
  return <span className="fach fach-punkt" aria-hidden="true" style={fachStil(farbe)} />;
}

/* --------------------------------- Bild -------------------------------- */

const MASKENFELD = { autoComplete: "off", autoCorrect: "off", autoCapitalize: "off", spellCheck: false };

/**
 * Zeigt ein Bild aus der Ablage anhand seiner Kennung.
 *
 * Trägt das Bild Masken (core/masken.js), liegen sie darüber — zugedeckt,
 * solange nicht `aufgedeckt` gesetzt ist; aufgedeckt bleibt nur ihr Rahmen,
 * damit man sieht, wo die Lösung stand. Die Masken kommen aus allen Karten
 * (`useMaskenVerzeichnis`), so decken sie in jedem Modus zu, ohne dass jede
 * Stelle davon wissen muss. `masken` von außen geht vor.
 */
export function Bild({ kennung, klasse = "karte-bild", stil, alt = "", masken, aufgedeckt = false,
  eingaben, aufEingabe, vergroessern = false }) {
  const [url, setUrl] = useState(null);
  const [gross, setGross] = useState(null);   // Seitenverhältnis, solange vergrößert
  const verzeichnis = useMaskenVerzeichnis();
  useEffect(() => {
    let lebt = true;
    if (!kennung) { setUrl(null); return; }
    bildUrl(kennung).then((u) => { if (lebt) setUrl(u); });
    return () => { lebt = false; };
  }, [kennung]);
  if (!url) return null;
  const inhalt = (() => {
    const liste = masken ?? verzeichnis.get(kennung) ?? [];
    if (!liste.length) return <img src={url} className={klasse} style={stil} alt={alt} />;
    return (
      <span className={"maskiert" + (aufgedeckt ? " offen" : "")}>
        <img src={url} className={klasse} style={stil} alt={alt} />
        {liste.map((m, i) => (
          <span key={m.id} className="maske" aria-hidden="true"
            style={{ left: m.x * 100 + "%", top: m.y * 100 + "%", width: m.b * 100 + "%", height: m.h * 100 + "%" }}>
            {!aufgedeckt && !aufEingabe && liste.length > 1 && <span className="maske-nummer">{i + 1}</span>}
          </span>
        ))}
        {/* Antworten über den Masken (Abrufen): vor dem Aufdecken ein Feld je
            Maske, danach steht das Getippte zum Vergleich darüber. */}
        {liste.map((m, i) => {
          const lage = { left: m.x * 100 + "%", top: m.y * 100 + "%", width: m.b * 100 + "%", minHeight: m.h * 100 + "%" };
          if (aufEingabe && !aufgedeckt) {
            return (
              <input key={"e" + m.id} className="maske-feld" style={lage} {...MASKENFELD}
                aria-label={"Antwort für Stelle " + (i + 1)}
                placeholder={liste.length > 1 ? String(i + 1) : "?"}
                value={eingaben?.[m.id] ?? ""} onChange={(e) => aufEingabe(m.id, e.target.value)}
                onKeyDown={(e) => {
                  /* Enter springt ins nächste Feld; im letzten geht es weiter
                     an die Seite (Abrufen: Antwort fertig). */
                  if (e.key !== "Enter") return;
                  const felder = [...(e.currentTarget.parentNode?.querySelectorAll(".maske-feld") || [])];
                  const naechstes = felder[felder.indexOf(e.currentTarget) + 1];
                  if (!naechstes) return;
                  e.preventDefault(); e.stopPropagation();
                  naechstes.focus();
                }} />
            );
          }
          const t = (eingaben?.[m.id] || "").trim();
          return aufgedeckt && t ? <span key={"e" + m.id} className="maske-getippt"
            style={{ left: lage.left, top: lage.top, maxWidth: "100%" }}>{t}</span> : null;
        })}
      </span>
    );
  })();
  if (!vergroessern) return inhalt;
  /* Vergrößern (7.12.2026, Wunsch des Nutzers): Ein Tipp aufs Bild öffnet es
     bildschirmgroß. Die Masken kommen mit und bleiben zu, solange sie es hier
     sind — sonst wäre das Vergrößern ein Weg an der Lösung vorbei. Der Klick
     geht nicht weiter an die Karte, sonst drehte sie sich mit um. */
  return (
    <>
      <span className="bild-tippbar" {...KLICKBAR} title="Bild vergrößern" aria-label="Bild vergrößern"
        onClick={(e) => {
          e.stopPropagation();
          const b = e.currentTarget.querySelector("img");
          setGross(b?.naturalWidth && b?.naturalHeight ? b.naturalWidth / b.naturalHeight : 1.5);
        }}
        onKeyDown={(e) => { e.stopPropagation(); tasteWieKlick(e); }}>
        {inhalt}
      </span>
      {/* React-Ereignisse laufen durch das Portal zurück in die Karte: Ohne
          diese Hülle drehte jeder Tipp im Fenster die Karte und ein Zug darin
          finge ein Wischen an. */}
      {gross && (
        <span className="bild-huelle" {...HALTEN}>
          <Dialog titel="Bild" klasse="bild-schleier" aufSchliessen={() => setGross(null)}>
            <div className="bild-gross" style={{ "--verh": gross }} onClick={() => setGross(null)}>
              <Bild kennung={kennung} klasse="bild-gross-bild" alt={alt} masken={masken}
                aufgedeckt={aufgedeckt} eingaben={aufEingabe ? undefined : eingaben} />
            </div>
          </Dialog>
        </span>
      )}
    </>
  );
}

/* ------------------------------ Bausteine ------------------------------ */

/** Liste aus Zeilen mit feiner Trennlinie, mit optionalem Titel darüber. */
export function Liste({ titel, rechts, className = "", children }) {
  return (
    <>
      {titel && (
        <div className="liste-kopf">
          <h2 className="dehnen">{titel}</h2>{rechts}
        </div>
      )}
      <div className={"liste " + className}>{children}</div>
    </>
  );
}

/**
 * Eine Zeile der Liste: vorn (Punkt, Symbol), Name, höchstens eine graue
 * Zeile darunter, rechts ein Wert. Mit onClick ein Knopf, sonst ein Feld.
 * `pfeil` zeigt, dass es weitergeht; `hinten` nimmt eine eigene Taste auf
 * (die dann den Klick selbst aufhält).
 */
export function Zeile({ vorn, name, unter, wert, hinten, pfeil = false, onClick, geschachtelt = false, className = "", ...rest }) {
  const inhalt = (
    <>
      {vorn != null && <span className="zeile-vorn">{vorn}</span>}
      <span className="dehnen">
        <span className="zeile-name">{name}</span>
        {unter != null && unter !== "" && <span className="zeile-unter">{unter}</span>}
      </span>
      {wert != null && wert !== "" && <span className="zeile-wert">{wert}</span>}
      {hinten}
      {pfeil && <Symbol name="weiter" groesse={18} className="neben" />}
    </>
  );
  if (!onClick) return <div className={"listenzeile " + className} {...rest}>{inhalt}</div>;
  /* Mit Verweisen darin (`geschachtelt`, etwa Fach › Ordner) darf die Zeile
     kein Knopf sein: Ein Verweis in einem Knopf ist kein gültiges HTML. */
  if (hinten || geschachtelt) {
    return <div className={"listenzeile " + className} {...KLICKBAR} onClick={onClick} {...rest}>{inhalt}</div>;
  }
  return <button type="button" className={"listenzeile " + className} onClick={onClick} {...rest}>{inhalt}</button>;
}

export function Stern({ an, aufKlick, groesse = 18 }) {
  /* Ein kurzer Sprung beim Markieren — nur beim Antippen, nicht bei jedem
     Zeichnen eines schon markierten Sterns. */
  const [hupf, setHupf] = useState(false);
  const nurAnsehen = useContext(NurAnsehen);
  if (nurAnsehen) return null;
  return (
    <button type="button" className={"stern" + (an ? " an" : "") + (hupf ? " hupf" : "")}
      title={an ? "Markierung entfernen" : "Markieren"}
      onAnimationEnd={() => setHupf(false)}
      onClick={(e) => { e.stopPropagation(); if (!an) setHupf(true); aufKlick?.(); }}>
      <Symbol name="stern" groesse={groesse} fuell={an} />
    </button>
  );
}

export function Leer({ symbol = "stapel", titel, text, kinder, children }) {
  return (
    <div className="leerer-zustand">
      <Symbol name={symbol} groesse={40} />
      <h2>{titel}</h2>
      {text && <p>{text}</p>}
      {children || kinder}
    </div>
  );
}

/* ------------------------------ Tastatur ------------------------------- */

/**
 * Lauscht auf Tasten. `karte` ist ein Verzeichnis von Taste zu Handlung.
 * Eingabefelder werden ausgespart, damit Tippen nicht zu Befehlen wird.
 */
export function useTastatur(karte, aktiv = true) {
  const merker = useRef(karte);
  merker.current = karte;
  useEffect(() => {
    if (!aktiv) return;
    const hoeren = (e) => {
      const ziel = e.target;
      /* In einem Dialog (etwa dem Formel-Editor) gelten die Tasten dem Dialog,
         nicht der Seite dahinter — sonst deckte Enter im Formelfeld die Karte auf. */
      if (ziel?.closest?.(".schleier")) return;
      const tippt = ziel && (ziel.tagName === "INPUT" || ziel.tagName === "TEXTAREA" ||
        ziel.isContentEditable);
      /* Ein mit der Tastatur angesteuerter Knopf bekommt seine Taste selbst. */
      if ((e.key === "Enter" || e.key === " ") && ziel?.matches?.("button:focus-visible, a[href]:focus-visible, summary:focus-visible, [role=button]:focus-visible")) return;
      const handlung = merker.current[e.key] || merker.current[e.code];
      if (!handlung) return;
      if (tippt && !handlung.auchBeimTippen) return;
      /* `wenn` entscheidet im Einzelfall; sagt es nein, bleibt die Taste,
         was sie ist — ein Leerzeichen bleibt ein Leerzeichen. */
      if (handlung.wenn && !handlung.wenn(e, tippt)) return;
      const fn = typeof handlung === "function" ? handlung : handlung.fn;
      if (!fn) return;
      e.preventDefault();
      fn(e);
    };
    window.addEventListener("keydown", hoeren);
    return () => window.removeEventListener("keydown", hoeren);
  }, [aktiv]);
}

/*
 * Merkt sich einen Wert im Browser, für Kleinigkeiten wie zuletzt genutzte
 * Modi. Je Schlüssel gibt es genau einen Wert, den alle Stellen lesen: Ändert
 * eine ihn, sehen es die anderen sofort, und eine Seite, die verborgen im
 * Speicher lag, zeigt beim Wiederkommen den heutigen (Regel 244).
 */
const merker = new Map();              // Schlüssel → { roh, wert, nurHier }
const merkerHorcher = new Map();

function merkerLesen(schluessel) {
  const da = merker.get(schluessel);
  if (da?.nurHier) return da;          // der Browser nahm es nicht an, etwa weil der Speicher voll ist
  let roh = null, wert;
  try { roh = localStorage.getItem("kk:" + schluessel); } catch (e) { /* gesperrt */ }
  if (da && da.roh === roh) return da;
  try { wert = roh === null ? undefined : JSON.parse(roh); } catch (e) { /* unlesbar: die Vorgabe */ }
  const neu = { roh, wert };
  merker.set(schluessel, neu);
  return neu;
}

export function useMerker(schluessel, standard) {
  const vorgabe = useRef(standard).current;
  const [imKopf, setImKopf] = useState(standard);
  const hoeren = useCallback((fn) => {
    const alle = merkerHorcher.get(schluessel) || new Set();
    merkerHorcher.set(schluessel, alle.add(fn));
    return () => alle.delete(fn);
  }, [schluessel]);
  const satz = useSyncExternalStore(hoeren, () => merkerLesen(schluessel));
  const setzen = useCallback((neu) => {
    if (nurImKopf(schluessel)) { setImKopf(neu); return; }
    const alt = merkerLesen(schluessel).wert;
    const wert = typeof neu === "function" ? neu(alt === undefined ? vorgabe : alt) : neu;
    const roh = JSON.stringify(wert);
    let nurHier = false;
    try { localStorage.setItem("kk:" + schluessel, roh); } catch (e) { nurHier = true; }
    merker.set(schluessel, { roh, wert, nurHier });
    for (const fn of [...(merkerHorcher.get(schluessel) || [])]) fn();
  }, [schluessel]);
  return [nurImKopf(schluessel) ? imKopf : satz.wert === undefined ? vorgabe : satz.wert, setzen];
}
