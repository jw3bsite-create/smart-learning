/*
 * Dienst-Arbeiter für den Offline-Betrieb.
 *
 * Beim ersten Anlauf sammelte er nur ein, was ohnehin gerade über die Leitung
 * kam. Das klang sparsam und war falsch: Die Bausteine der App werden geladen,
 * ehe der Dienst-Arbeit überhaupt die Aufsicht übernimmt — sie landeten also nie
 * im Speicher. Ohne Netz kam die Startseite, und dahinter eine weiße Fläche.
 *
 * Darum wird jetzt beim Einrichten eingelagert, und zwar eine Liste, die das
 * Bauwerkzeug einsetzt (siehe `dienstArbeiter` in vite.config.js). Die Namen
 * der gebauten Dateien tragen ihren Inhalt als Kennung; eine einmal abgelegte
 * Datei kann darum nie veralten, und der Speicher wird bei jedem neuen Bau
 * unter neuem Namen angelegt und der alte weggeräumt.
 */

/* Beides setzt das Bauwerkzeug ein. Im Entwicklungslauf wird dieser
   Dienst-Arbeiter nicht eingetragen, die Platzhalter stören dort also nicht. */
const STAND = "__STAND__";
const DATEIEN = "__DATEIEN__";

const CACHE = "anchor-" + STAND;

/*
 * Die eigene Wurzel, aus dem Geltungsbereich abgeleitet statt fest verdrahtet.
 * Liegt die App in einem Unterordner, ist "/" nicht ihre Startseite, sondern
 * die des ganzen Anbieters.
 */
const WURZEL = new URL("./", self.registration.scope).pathname;
const STARTSEITE = WURZEL + "index.html";

/** Ohne diese Dateien steht die App nicht. Bilder und Schriften dürfen fehlen. */
const NOETIG = /\.(html|js|css)$/;

/** Was beim Einrichten eingelagert wird. */
function vorrat() {
  const liste = Array.isArray(DATEIEN) ? DATEIEN : [];
  return [WURZEL, STARTSEITE, ...liste.map((d) => WURZEL + d)];
}

/*
 * Eine neue Fassung wartet, bis die Seite darum bittet (siehe
 * src/core/aktualisierung.js). Früher übernahm sie sofort und räumte die
 * Dateien der alten weg, während ein offenes Fenster sie noch brauchte.
 */
self.addEventListener("message", (e) => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});

/* Eine Push-Nachricht vom Absender auf GitHub (werkzeug/push-senden.mjs).
   Sie muss immer sichtbar werden — Safari entzieht sonst das Abonnement. */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (f) { d = { text: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titel || "Anchor", {
    body: d.text || "Karten warten auf dich.",
    tag: "karteikasten-tag",
    icon: "./symbol-192.png",
    badge: "./marke-96.png",
  }));
});

/* Tippen auf eine Nachricht holt ein offenes Anchor nach vorn, sonst
   öffnet es eines — beim Abrufen, denn darum ging es in der Nachricht. */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((fenster) => {
    const offen = fenster.find((f) => "focus" in f);
    if (offen) return offen.focus();
    return self.clients.openWindow("./#/abrufen");
  }));
});

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(vorrat().map(async (pfad) => {
    /* Der Name trägt den Inhalt: Was die alte Fassung schon hat, wird nicht noch einmal geladen. */
    const da = pfad.startsWith(WURZEL + "assets/") ? await caches.match(pfad, { ignoreVary: true }) : null;
    try { await (da ? c.put(pfad, da) : c.add(pfad)); }
    catch (f) { if (NOETIG.test(pfad) || pfad === WURZEL) throw f; }
  }))).catch(async (f) => {
    /* Ohne Seite, Skripte oder Stil bliebe die App ohne Netz weiß. Dann gilt
       die alte Fassung weiter, und der Browser versucht es später wieder. */
    await caches.delete(CACHE);
    throw f;
  }));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((namen) =>
      Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const eigen = url.origin === self.location.origin;

  /*
   * `ignoreVary` ist hier kein Beiwerk, sondern der Grund, warum es
   * überhaupt geht.
   *
   * Viele Anbieter setzen `Vary: Origin` auf ihre Antworten. Der Speicher
   * vergleicht dann beim Nachschlagen auch die Origin-Kopfzeile — und die
   * schickt der Browser bei einem `crossorigin`-Skript mit, beim Einlagern
   * durch den Dienst-Arbeiter aber nicht. Ergebnis: Alles liegt im Speicher,
   * und trotzdem findet der Browser nichts. Genau daran ist die erste Fassung
   * gescheitert, und zwar auf die unangenehmste Art — der Abruf aus dem
   * Programm heraus gelang, nur der des Browsers nicht.
   */
  const ausSpeicher = (was) => caches.match(was, { ignoreVary: true });


  // Die Bausteine der Texterkennung kommen von einem fremden Rechner. Sie
  // werden beim ersten Mal eingelagert und danach bevorzugt von dort bedient,
  // sonst bliebe die Texterkennung ohne Netz stehen.
  const texterkennung = /tesseract/i.test(url.href) &&
    /(unpkg|jsdelivr|cdn)/i.test(url.hostname);

  if (!eigen && !texterkennung) return;

  if (texterkennung) {
    e.respondWith(ausSpeicher(req).then((treffer) => treffer || fetch(req).then((antwort) => {
      const kopie = antwort.clone();
      caches.open(CACHE).then((c) => c.put(req, kopie));
      return antwort;
    })));
    return;
  }

  // Seitenaufrufe: erst Netz, sonst die abgelegte Startseite.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => ausSpeicher(STARTSEITE)));
    return;
  }

  /*
   * Alles Übrige zuerst aus dem Speicher. Die gebauten Dateien tragen ihren
   * Inhalt im Namen — was einmal abgelegt ist, kann nicht veralten. Fehlt
   * etwas, wird es geholt und für das nächste Mal behalten.
   */
  e.respondWith(
    ausSpeicher(req).then((treffer) => treffer || fetch(req).then((antwort) => {
      if (antwort && antwort.status === 200 && antwort.type === "basic") {
        const kopie = antwort.clone();
        caches.open(CACHE).then((c) => c.put(req, kopie));
      }
      return antwort;
    }))
  );
});
