import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Setzt in den fertigen Dienst-Arbeiter ein, was er einlagern soll.
 *
 * Die gebauten Dateien heissen nach ihrem Inhalt — `index-BgQ1IhB_.js` und so
 * fort. Diese Namen kennt niemand im Voraus, auch der Dienst-Arbeiter nicht.
 * Ohne Liste sammelte er nur ein, was ohnehin gerade ueber die Leitung kam, und
 * das ist zu spaet: Die Bausteine der App werden geladen, ehe er die Aufsicht
 * uebernimmt. Ohne Netz kam dann die Startseite und dahinter eine weisse
 * Flaeche — nachgeprueft, genau so war es.
 *
 * Ein fertiges Werkzeug dafuer gaebe es (vite-plugin-pwa). Es bringt ein
 * Dutzend weiterer Pakete mit, von denen wir keines braeuchten; diese
 * zwanzig Zeilen tun dasselbe und sind zu lesen.
 */
function dienstArbeiter() {
  return {
    name: "dienst-arbeiter-vorrat",
    apply: "build",
    closeBundle() {
      const wurzel = "dist";
      const sammeln = (ordner) => readdirSync(ordner).flatMap((name) => {
        const pfad = join(ordner, name);
        return statSync(pfad).isDirectory() ? sammeln(pfad) : [pfad];
      });

      const dateien = sammeln(wurzel)
        .map((pfad) => relative(wurzel, pfad).split("\\").join("/"))
        // Der Dienst-Arbeiter selbst gehoert nicht in seinen eigenen Vorrat,
        // die Startseite steht schon fest darin, und Dateien mit einem Punkt
        // vorn (etwa .nojekyll fuer GitHub Pages) sind Anweisungen an den
        // Anbieter, nicht Teil der App.
        .filter((d) => d !== "sw.js" && d !== "index.html" && !d.startsWith("."))
        // pdf.js (1,8 MB) nur für das Einlesen einer Quizlet-PDF — das geschieht
        // selten und mit Netz. Im Vorrat machte es jede Aktualisierung um die
        // Hälfte größer. Gebraucht, holt der Dienst-Arbeiter es nach.
        .filter((d) => !/^assets\/pdf[.-]/.test(d) && !d.startsWith("ocr/"))
        // Die Formelschriften gibt es dreifach; jeder heutige Browser nimmt .woff2.
        .filter((d) => !/\.(ttf|woff)$/.test(d));

      const ziel = join(wurzel, "sw.js");
      const stand = Date.now().toString(36);
      const text = readFileSync(ziel, "utf8")
        .replace('"__STAND__"', JSON.stringify(stand))
        .replace('"__DATEIEN__"', JSON.stringify(dateien, null, 2));
      writeFileSync(ziel, text);
      console.log(`Dienst-Arbeiter: ${dateien.length} Dateien im Vorrat (Stand ${stand}).`);
    },
  };
}

/**
 * Sicherheitsregel für den Browser (Content-Security-Policy, 4.12.2026).
 *
 * Wenn andere die App benutzen, kommen fremde Inhalte herein: Stapeldateien,
 * Quizlet-Seiten, Karten aus dem Abgleich. Sollte je ein Weg entstehen, auf
 * dem daraus HTML ins Dokument gelangt, verhindert diese Regel, dass darin
 * Skripte laufen — Skripte nur von der eigenen Adresse, keine eingebetteten,
 * kein eval (der Bau braucht keines), keine Plugins, kein fremdes <base>.
 * Die Anmeldung bei der Cloud liegt im Browser; ein eingeschleustes Skript
 * könnte sie sonst samt allen Karten und Noten mitnehmen.
 *
 * Verbindungen gehen verschlüsselt überallhin, denn die Adressen von Cloud und
 * Sprachmodell trägt jeder selbst ein; unverschlüsselt nur zum eigenen Rechner
 * (LM Studio). Bilder kommen nie aus dem Netz: Eine Karte könnte sonst beim
 * Ansehen verraten, wann und wo gelernt wird. Stile dürfen eingebettet sein,
 * weil KaTeX und MathLive sie so setzen. Nur im Bau: Der Entwicklungsserver
 * braucht ein eingebettetes Skript für das Neuladen.
 */
export const SICHERHEITSREGEL = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https: http://localhost:* http://127.0.0.1:*",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function sicherheitsregel() {
  return {
    name: "sicherheitsregel",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace('<meta charset="utf-8" />',
        '<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="' + SICHERHEITSREGEL + '" />'
        + '\n    <meta name="referrer" content="strict-origin-when-cross-origin" />');
    },
  };
}

/**
 * Die Texterkennung (Tesseract) liefert Anchor selbst aus (22.12.2026).
 *
 * Von sich aus lädt sie ihr Programm von einem fremden Server, und das
 * verbietet die Sicherheitsregel zu Recht — in der veröffentlichten App ging
 * sie darum nicht. Die Dateien liegen ohnehin im Paket. Sie kommen nach
 * `ocr/` und stehen nicht im Vorrat des Dienst-Arbeiters (8 MB, selten
 * gebraucht). Zwei Kerne: mit und ohne SIMD, der Browser nimmt einen.
 */
const OCR_DATEIEN = {
  "worker.min.js": "tesseract.js/dist/worker.min.js",
  "tesseract-core-simd-lstm.wasm.js": "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "tesseract-core-lstm.wasm.js": "tesseract.js-core/tesseract-core-lstm.wasm.js",
};
function texterkennung() {
  const lies = (name) => readFileSync(join("node_modules", OCR_DATEIEN[name]));
  return {
    name: "texterkennung",
    configureServer(server) {
      server.middlewares.use("/ocr", (anfrage, antwort, weiter) => {
        const name = (anfrage.url || "").split("?")[0].slice(1);
        if (!Object.hasOwn(OCR_DATEIEN, name)) return weiter();
        antwort.setHeader("Content-Type", "text/javascript");
        antwort.end(lies(name));
      });
    },
    generateBundle() {
      for (const name of Object.keys(OCR_DATEIEN)) this.emitFile({ type: "asset", fileName: "ocr/" + name, source: lies(name) });
    },
  };
}

/**
 * Die Probeadresse (werkzeug/probe/start.js): derselbe Bau mit erfundenem
 * Bestand, eingebettet in eine fremde Seite. Dort gibt es keinen
 * Dienst-Arbeiter, keine Texterkennung und keine eigene Sicherheitsregel.
 */
const probekopf = {
  name: "probekopf",
  transformIndexHtml: (html) => html
    .replace(/\s*<link rel="manifest"[^>]*>/, "")
    .replace("<title>Anchor</title>", '<title>Anchor zum Ausprobieren</title>\n    <meta name="claude:search" content="Anchor, eine Lernkarten-App zum Abrufen aus dem Gedächtnis, mit erfundenen Fächern und Karten. Man beantwortet Fragen, bewertet sich, blättert Karteikarten, sieht Stapel, Fächer, Punkte und Einstellungen. Dunkle, ruhige Oberfläche mit feinen Linien für jede Karte." />'),
};

export default defineConfig(({ mode }) => ({
  plugins: mode === "probe" ? [react(), probekopf] : [react(), dienstArbeiter(), sicherheitsregel(), texterkennung()],
  /*
   * Alle Verweise relativ zur Seite, nicht zur Wurzel des Rechners.
   *
   * Liegt die App spaeter in einem Unterordner — was bei den meisten kostenlosen
   * Anbietern der Fall ist —, zeigt ein Verweis auf `/assets/…` ins Leere. Mit
   * `./` traegt derselbe Bau an jeder Stelle.
   */
  base: "./",
  // 5180 ist der gewohnte Platz; PORT setzt ihn um, wenn er schon belegt ist.
  // strictPort: Weicht der Server bei belegtem Port still auf einen anderen
  // aus, wartet der Starter auf 5180 und findet dort nie etwas.
  server: { port: Number(process.env.PORT) || 5180, strictPort: true, open: false },
  build: mode === "probe"
    ? { target: "es2020", outDir: "dist-probe", cssCodeSplit: false, rollupOptions: { output: { codeSplitting: false, entryFileNames: "assets/app.js", assetFileNames: "assets/[name][extname]" } } }
    : { target: "es2020" },
  /*
   * Pfade nicht auf ihr „wirkliches“ Ziel auflösen.
   *
   * Der Ordner liegt in OneDrive, und OneDrive macht aus `node_modules` mit
   * der Zeit Platzhalter (Analysepunkte, „Dateien bei Bedarf“). Rolldown
   * folgt beim Auflösen diesen Platzhaltern und findet danach kein einziges
   * Paket mehr — „Rolldown failed to resolve import react“, im Bau wie im
   * Entwicklungsserver, obwohl Node alles findet. Verknüpfte Pakete
   * (npm link) gibt es hier nicht; das Abschalten kostet nichts.
   */
  resolve: { preserveSymlinks: true },
}));
