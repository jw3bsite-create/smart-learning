import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { DatenSpeicher } from "./core/store.jsx";
import Auffanglinie from "./ui/Auffanglinie.jsx";
import * as wolke from "./core/cloud.js";
import { dienstArbeiterEinrichten } from "./core/aktualisierung.js";
import { probeAusLink, probeMerken, umzugAusLink, umzugMerken, VEROEFFENTLICHT } from "./core/umzug.js";
import { mitnahmeLesen } from "./core/umzugspost.js";
import { ankunftMerken } from "./ui/umzug/lage.js";
import { anwenden, ausVorrat } from "./core/aussehen.js";
import "./ui/schriften.css";
import "./ui/stil/grund.css";
import "./ui/stil/bausteine.css";
import "./ui/stil/seitenleiste.css";
import "./ui/stil/mehr.css";
import "./ui/stil/start.css";
import "./ui/stil/erststart.css";
import "./ui/stil/logbuch.css";
import "./ui/stil/bilder.css";
import "./ui/stil/abrufen.css";
import "./ui/stil/tauchgang.css";
import "./ui/stil/stapel.css";
import "./ui/stil/faecher.css";
import "./ui/stil/punkte.css";
import "./ui/stil/heft.css";
import "./ui/stil/einstellungen.css";
import "./ui/stil/rueckblick.css";
import "./ui/stil/ueben.css";
import "./ui/stil/bearbeiten.css";
import "./ui/stil/einlesen.css";
import "./ui/stil/neuekarten.css";
import "./ui/stil/meldungen.css";
import "./ui/stil/pc.css";
// Früh zuhören: Der Browser meldet „installierbar“ oft vor dem ersten Zeichnen.
import "./ui/installieren.js";
import "./ui/tastatur.js";

/* Die Farben vom letzten Mal, ehe etwas gezeichnet wird — sonst blitzte bei
   hellem Aussehen erst der dunkle Grund auf. */
anwenden(document.documentElement, ausVorrat());

/* Die Auffanglinie liegt außen: Stürzt der Datenspeicher selbst ab, greift sie
   immer noch — und kann die Daten unmittelbar aus der Datenbank sichern. */
/*
 * Rueckkehr aus einer Mail von Supabase (Bestaetigung, Passwort vergessen).
 * Erkannt wird vor dem ersten Zeichnen, solange die Anmeldung noch in der
 * Adresse steht; verarbeitet danach — siehe rueckkehrVerarbeiten in cloud.js.
 */
const rueckkehr = wolke.anmeldeRueckkehrLesen(window.location.hash);
if (rueckkehr) wolke.rueckkehrMerken(rueckkehr, false);

/* Einrichtungs-Link von einem anderen Gerät: Adresse und Schlüssel
   übernehmen, ehe die Einstellungen gezeichnet werden. */
/* Umzug vom PC (core/umzug.js): die mitgebrachten Zahlen merken, damit die
   neue Fassung nach dem Abgleich prüfen kann, ob alles angekommen ist. */
/* Kommt dieses Fenster von der alten Adresse, schickt sie gleich alles herüber. Der Zufallswert gilt einmal und verschwindet sofort aus der Adresse. */
if (/^#mitnahme=/.test(window.location.hash)) {
  ankunftMerken(mitnahmeLesen(window.location.hash, window.location.href, VEROEFFENTLICHT));
  window.history.replaceState(null, "", window.location.pathname + "#/start");
}
const probe = probeAusLink(window.location.search, window.location.href);
if (probe !== null) { probeMerken(probe); window.history.replaceState(null, "", window.location.pathname + "#/start"); }

const umzugSoll = umzugAusLink(window.location.search);
if (umzugSoll) umzugMerken(umzugSoll);

const ausLink = wolke.zugangAusLink(window.location.search);
if (ausLink) wolke.zugangUebernehmen(ausLink);
else if (umzugSoll) window.history.replaceState(window.history.state, "", window.location.pathname + "#/einstellungen");

/*
 * iPhone: Nach dem Schließen der Tastatur bleibt die sichtbare Fläche manchmal
 * verschoben, und feste Leisten (unten die Fußleiste) stehen zu hoch, bis man
 * scrollt. Ein Schubs ohne Bewegung rückt sie zurück (25.11.2026, gemeldet
 * aus den Einstellungen).
 */
document.addEventListener("focusout", (e) => {
  const t = e.target;
  if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  setTimeout(() => {
    const aktiv = document.activeElement;
    if (aktiv && /^(INPUT|TEXTAREA|SELECT)$/.test(aktiv.tagName)) return;   // nächstes Feld
    window.scrollTo(window.scrollX, window.scrollY);
  }, 120);
});

/*
 * Antippen abbrechen, indem man den Finger wegzieht (Wunsch des Nutzers,
 * 26.11.2026): Gedrückt gibt eine Kachel nach — zieht man den Finger von ihr
 * weg und lässt los, soll sie sich nicht öffnen, wie bei echten Knöpfen.
 * Gilt für Berührungen; ein Klick mit der Maus bleibt, wie er ist.
 */
let druck = null;
document.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") { druck = null; return; }
  const ziel = e.target.closest?.("button, a, [role=button], .kachel, .listenzeile, .baum-zeile");
  druck = ziel ? { ziel, x: e.clientX, y: e.clientY, weg: false } : null;
}, true);
document.addEventListener("pointermove", (e) => {
  if (!druck || e.pointerType !== "touch") return;
  const r = druck.ziel.getBoundingClientRect();
  const rand = 10;
  const draussen = e.clientX < r.left - rand || e.clientX > r.right + rand
    || e.clientY < r.top - rand || e.clientY > r.bottom + rand;
  if (draussen) { druck.weg = true; druck.ziel.classList.add("druck-weg"); }
}, true);
document.addEventListener("click", (e) => {
  if (druck?.weg && druck.ziel.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
  if (druck) druck.ziel.classList.remove("druck-weg");
  druck = null;
}, true);
document.addEventListener("pointerup", () => {
  const d = druck;
  /* Kommt nach dem Loslassen kein Klick (weil der Finger woanders war), räumen. */
  setTimeout(() => { if (d && druck === d) { d.ziel.classList.remove("druck-weg"); druck = null; } }, 400);
}, true);
document.addEventListener("pointercancel", () => { if (druck) druck.ziel.classList.remove("druck-weg"); druck = null; }, true);

/*
 * Nicht in fremden Seiten laufen (4.12.2026). Eine fremde Seite könnte Anchor
 * sonst unsichtbar einbetten und Tipps darauf lenken („Konto löschen“,
 * „Umstellen“). Ein Server würde das mit frame-ancestors verbieten; GitHub
 * Pages setzt keine Kopfzeilen, und im Meta-Tag gilt die Angabe nicht.
 */
const PROBE = import.meta.env.MODE === "probe";   // Probeadresse mit erfundenem Bestand (werkzeug/probe/start.js)
let eingebettet = false;
try { eingebettet = !PROBE && window.top !== window.self; } catch { eingebettet = !PROBE; }

const zeichnen = () => createRoot(document.getElementById("wurzel")).render(
  <React.StrictMode>
    <Auffanglinie>
      <DatenSpeicher>
        <App />
      </DatenSpeicher>
    </Auffanglinie>
  </React.StrictMode>
);

if (eingebettet) {
  const wurzel = document.getElementById("wurzel");
  wurzel.textContent = "Anchor läuft nur in einem eigenen Fenster. Öffne die Adresse direkt.";
  wurzel.style.padding = "24px";
} else if (PROBE) import("../werkzeug/probe/start.js").then((m) => m.vorbereiten()).finally(zeichnen);
else zeichnen();

if (rueckkehr) wolke.rueckkehrVerarbeiten();

if (!PROBE) dienstArbeiterEinrichten();
