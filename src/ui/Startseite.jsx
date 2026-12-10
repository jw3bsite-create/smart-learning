/*
 * Die Startseite: ein Blick, was heute ansteht.
 *
 * Sie ist bewusst knapp. Oben steht das Einzige, was jeden Tag zählt — die
 * fälligen Karten und der Weg ins Abrufen. Darunter, was die nächsten Wochen
 * bestimmt (Prüfungen), und die kurzen Wege zu den Fächern und zu dem, woran
 * du zuletzt gesessen hast.
 *
 * Reihenfolge (Wunsch des Nutzers, 01.12.2026): Ziel, Lernsnack, Heute,
 * Nachprüfung, Zuletzt gelernt, anstehende Karten zum Durchblättern,
 * Prüfungen, Fächer, Wochenbild, Lernvorschläge, Schnell.
 */

import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { fachZaehlung, heuteAnstehend, tageBisPruefung } from "../core/warteschlange.js";
import { straehne } from "../core/straehne.js";
import { anzahl, datumKurz, tagesSchluessel } from "../core/util.js";
import { offeneKarteikarten } from "../core/weitermachen.js";
import { gehe } from "../App.jsx";
import { Symbol, Sinnbild, Knopf, Leer, KLICKBAR, FachPunkt } from "./basis.jsx";
import { FlammeZeichen } from "./Flamme.jsx";
import { useLernzeiten } from "./Lernzeit.jsx";
import { summe, tagesBeginn, dauerText, dauerKurz } from "../core/lernzeit.js";
import { wochenbild, lernvorschlaege } from "../core/vorschlaege.js";
import { chemieFach } from "../core/reaktionen.js";
import { aktiv } from "../core/massnahmen.js";
import ReaktionDesTages from "./Reaktion.jsx";
import { UmzugNeu, UmzugHinweis } from "./Umzug.jsx";
import AbrufEinstieg from "./AbrufEinstieg.jsx";
import RundenLeiste from "./RundenLeiste.jsx";
import { sicherAberFalschGestern } from "../core/fehler.js";
import KartenVorschau from "./KartenVorschau.jsx";
import { baueSitzung } from "../core/warteschlange.js";
import { gewichtNachKlausur, klausurHoechst } from "../core/klausuren.js";
import { ZielStreifen } from "./Ziele.jsx";
import { zuletztLesen, NICHT_GEOEFFNET } from "./zuletzt.js";

function gruss(stunde) {
  if (stunde < 5) return "Gute Nacht";
  if (stunde < 11) return "Guten Morgen";
  if (stunde < 18) return "Guten Tag";
  return "Guten Abend";
}

function Abschnitt({ titel, children, rechts }) {
  return (
    <section className="oben-32">
      <div className="reihe unten-12">
        <h3 className="dehnen" style={{ margin: 0 }}>{titel}</h3>
        {rechts}
      </div>
      {children}
    </section>
  );
}

/* Weitermachen: der zuletzt in den Karteikarten offene Stapel, an seiner Stelle. */
function WeiterKarteikarten() {
  const { stapelVon, karten } = useDaten();
  const offen = useMemo(() => {
    try { return offeneKarteikarten((k) => localStorage.getItem(k), tagesSchluessel()); } catch (e) { return null; }
  }, []);
  const s = offen && stapelVon(offen.setId);
  const liste = useMemo(() => {
    if (!offen) return [];
    const nachId = new Map(karten.filter((k) => k.setId === offen.setId && !k.deleted).map((k) => [k.id, k]));
    return offen.ids.map((id) => nachId.get(id)).filter(Boolean);
  }, [offen, karten]);
  if (!s || s.deleted || !liste.length) return null;
  return (
    <Abschnitt titel={"Weitermachen · " + (s.title || "Ohne Titel")}
      rechts={<span className="klein blass">zählt nicht als Abruf</span>}>
      <KartenVorschau karten={liste} reihenfolgeBehalten start={Math.min(offen.start, liste.length - 1)} />
      <div className="oben-8">
        <Knopf onClick={() => gehe("/stapel/" + s.id + "/karten")}>
          Weitermachen · Karte {offen.stelle + 1} von {offen.gesamt}
        </Knopf>
      </div>
    </Abschnitt>
  );
}

/* Karteikarten auf der Startseite: die anstehenden Karten aller Fächer,
   gewichtet nach der Nähe der Klausuren, zum Durchblättern wie im Stapel. */
function StartKarten() {
  const { karten, zustaende, stapelVon, faecher, stapel, ordner, einstellungen } = useDaten();
  const hoechst = klausurHoechst(einstellungen);
  const liste = useMemo(() => {
    const gewicht = gewichtNachKlausur(faecher, stapel, ordner, Date.now(), hoechst);
    const s = baueSitzung({ karten, zustaende, stapelVon, faecherVon: () => faecher, umfang: 100000, gewicht });
    const gesehen = new Set();
    return s.aufgaben.map((a) => a.karte).filter((k) => !gesehen.has(k.id) && gesehen.add(k.id));
  }, [karten, zustaende, stapelVon, faecher, stapel, ordner, hoechst]);
  if (!liste.length) return null;
  /* Die Liste ist die heutige Sitzung (Fälliges und Neues, gewichtet
     gemischt): Jede Karte darin ist heute dran, nicht nur die ersten
     „fälligen“ Stellen. */
  return <KartenVorschau karten={liste} reihenfolgeBehalten alleHeuteDran />;
}

/*
 * Die letzten sieben Lerntage: Abrufe (blau) und Lernzeit (türkis) je Tag,
 * jede Reihe an ihrem eigenen Höchstwert gemessen. Ein Tipp führt zum
 * Fortschritt, wo es das ausführlich gibt.
 */
function Wochenbild({ bloecke }) {
  const { reviews } = useDaten();
  const tage = useMemo(() => wochenbild(bloecke, reviews), [bloecke, reviews]);
  const abrufe = tage.reduce((n, t) => n + t.abrufe, 0);
  const sekunden = tage.reduce((n, t) => n + t.sekunden, 0);
  const maxA = Math.max(1, ...tage.map((t) => t.abrufe));
  const maxZ = Math.max(1, ...tage.map((t) => t.sekunden));
  const hoehe = (wert, max) => (wert > 0 ? Math.max(6, Math.round((wert / max) * 100)) : 0) + "%";
  return (
    <div {...KLICKBAR} className="kachel wochenbild" onClick={() => gehe("/statistik")}
      aria-label={"Letzte 7 Tage: " + abrufe + " Abrufe, " + dauerText(sekunden) + " Lernzeit"}>
      <div className="reihe wochenbild-summe">
        <span><i className="wochen-punkt abrufe" /><strong>{abrufe}</strong> <span className="klein matt">Abrufe</span></span>
        {bloecke && <span><i className="wochen-punkt zeit" /><strong>{dauerText(sekunden)}</strong> <span className="klein matt">Lernzeit</span></span>}
      </div>
      <div className="wochenbild-saeulen" aria-hidden="true">
        {tage.map((t, i) => (
          <div key={t.beginn} className={"wochen-tag" + (i === tage.length - 1 ? " heute" : "")}
            title={t.lang + ": " + anzahl(t.abrufe, "Abruf", "Abrufe") + (bloecke ? ", " + dauerKurz(t.sekunden) : "")}>
            <div className="wochen-flaeche">
              <span className="wochen-balken abrufe" style={{ height: hoehe(t.abrufe, maxA) }} />
              {bloecke && <span className="wochen-balken zeit" style={{ height: hoehe(t.sekunden, maxZ) }} />}
            </div>
            <span className="klein blass">{t.kurz}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/*
 * Lernvorschläge (core/vorschlaege.js): welcher Weg gerade lohnt — nie
 * welche Karten. Höchstens drei, nur wenn es etwas zu sagen gibt.
 */
function Lernvorschlaege({ offen }) {
  const { reviews, karten, faecher, stapel } = useDaten();
  const liste = useMemo(() => lernvorschlaege({ reviews, karten, faecher, stapel, offen }),
    [reviews, karten, faecher, stapel, offen]);
  if (!liste.length) return null;
  return (
    <Abschnitt titel="Vorschläge">
      <div className="liste">
        {liste.map((v) => (
          <button type="button" key={v.id} className="listenzeile vorschlag" onClick={() => gehe(v.weg)}>
            <Sinnbild name={v.sinnbild} ton={v.ton} />
            <span className="dehnen">
              <strong>{v.titel}</strong>
              <span className="klein matt vorschlag-text">{v.text}</span>
            </span>
          </button>
        ))}
      </div>
    </Abschnitt>
  );
}

/*
 * „Gestern sicher, aber falsch: 3 Karten · Nachprüfen“ — nur, wenn es solche
 * Karten gibt und sie heute noch nicht gewusst wurden (core/fehler.js).
 * Die Nachprüfung ist Übung: Die Termine bleiben beim Plan.
 */
function Nachpruefung() {
  const { reviews, karten, einstellungen } = useDaten();
  const woche = aktiv(einstellungen, "m2");
  const liste = useMemo(() => sicherAberFalschGestern(reviews, { karten, woche }), [reviews, karten, woche]);
  const ausWoche = liste.filter((e) => e.vorWoche).length;
  if (!liste.length) return null;
  return (
    <div className="kachel nachpruefung oben-12">
      <div className="reihe" style={{ gap: 10 }}>
        <Sinnbild name="kreuz" ton="rot" />
        <span className="dehnen">
          <strong>{ausWoche === liste.length ? "Vor einer Woche sicher, aber falsch"
            : ausWoche ? "Sicher, aber falsch: gestern und vor einer Woche" : "Gestern sicher, aber falsch"}</strong>
          <span className="klein matt"> · {anzahl(liste.length, "Karte", "Karten")}</span>
        </span>
        <Knopf art="klein" onClick={() => gehe("/fragen/nachpruefung")}>Nachprüfen</Knopf>
      </div>
    </div>
  );
}

export default function Startseite() {
  const { faecher, stapel, karten, zustaende, stapelVon, reviews, einstellungen, offen: heute } = useDaten();

  const jetzt = new Date();
  /* „offen“ ist die Zahl am Reiter und im Abrufen: Fälliges plus neue
     Karten bis zum Tageslimit — nicht alle nie gesehenen (vorher 101 statt 47). */
  const offen = heute.gesamt;
  const mindest = Number(einstellungen.mindesttagAbrufe) || 5;
  const stand = useMemo(() => straehne(reviews, { mindest }), [reviews, mindest]);
  const bloecke = useLernzeiten();
  const heuteZeit = bloecke ? summe(bloecke, tagesBeginn(jetzt.getTime())) : null;

  const faecherSortiert = useMemo(() => [...faecher]
    .sort((a, b) => (a.name || "").localeCompare(b.name || "", "de"))
    .map((f) => ({
      fach: f,
      z: fachZaehlung(karten, zustaende, stapelVon, f.id),
      h: heuteAnstehend({ karten, zustaende, stapelVon, faecherVon: () => faecher, fach: f }),
    })),
  [faecher, karten, zustaende, stapelVon]);

  const pruefungen = useMemo(() => faecher
    .map((f) => ({ fach: f, tage: tageBisPruefung(f) }))
    .filter((x) => x.tage !== null && x.tage >= 0)
    .sort((a, b) => a.tage - b.tage)
    .slice(0, 3),
  [faecher]);

  /* Zuletzt gelernt: nur bewusst geöffnete Stapel (ui/zuletzt.js) und
     Übungsantworten — nicht, was im Abrufen eines Fachs zufällig dran war. */
  const zuletzt = useMemo(() => {
    const juengster = new Map();
    const merken = (id, zeit) => { if ((juengster.get(id) || 0) < zeit) juengster.set(id, zeit); };
    for (const r of reviews) {
      if (!r || r.deleted || !r.setId || NICHT_GEOEFFNET.has(r.modus)) continue;
      merken(r.setId, r.zeit);
    }
    for (const x of zuletztLesen()) merken(x.setId, x.zeit);
    return [...juengster.entries()]
      .map(([id, zeit]) => ({ s: stapelVon(id), zeit }))
      .filter((x) => x.s && !x.s.deleted)
      .sort((a, b) => b.zeit - a.zeit)
      .slice(0, 4);
  }, [reviews, stapelVon]);

  const leer = stapel.filter((s) => !s.deleted).length === 0;

  return (
    <div className="mitte">
      {/* Ganz oben, über allem: das Abi-Ziel (Wunsch des Nutzers, 25.11.2026). */}
      <ZielStreifen aufOeffnen={() => gehe("/punkte")} />
      <div className="kopfzeile unten-8">
        <div style={{ flex: 1 }}>
          <div className="klein matt">
            {jetzt.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <h1 style={{ margin: "2px 0 0" }}>{gruss(jetzt.getHours())}</h1>
        </div>
      </div>

      <UmzugNeu knapp />

      {leer ? (
        <Leer symbol="stapel" titel="Willkommen bei Anchor"
          text="Am Anfang steht ein Fach, darin liegen deine Stapel. Oder probier erst die Beispieldaten aus.">
          <div className="reihe" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf art="voll gross" symbol="plus" onClick={() => gehe("/faecher")}>Erstes Fach anlegen</Knopf>
            <Knopf art="gross" symbol="zahnrad" onClick={() => gehe("/einstellungen/erweitert")}>Beispieldaten</Knopf>
          </div>
          <UmzugHinweis />
        </Leer>
      ) : (
        <>
          {/* ------------------------- Gleich abrufen ------------------------- */}
          {/* Die erste Frage steht gleich da, mit „Wie sicher bist du dir?“ —
              gewichtet nach der Nähe der Klausuren (Wunsch des Nutzers, 26.11.2026). */}
          {offen > 0 && (
            <div className="oben-16">
              {/* Abrufen oder Karteikarten — einstellbar unter Lernen (26.11.2026). */}
              {einstellungen.startseiteModus === "karteikarten"
                ? <StartKarten /> : <AbrufEinstieg startseite />}
            </div>
          )}

          {/* Eine offene Runde steht hier im Fluss, nicht schwebend über dem
              Lernsnack (8.12.2026). */}
          <RundenLeiste imFluss />

          {/* ------------------------------ Heute ----------------------------- */}
          {/* Eine schmale Zeile statt einer großen Kachel (Wunsch des Nutzers, 26.11.2026). */}
          <div className="zahl-kachel heute-zeile oben-16">
            {/* Zahlen mit Einheit (UX-Bericht): fällig und neu getrennt, zusammen
                die Zahl am Reiter „Abrufen“. */}
            <span className="heute-wert" title={"Zusammen " + offen + " im Abrufen"}>
              <strong>{heute.faellig}</strong><span className="klein matt">fällig</span>
              {heute.neu > 0 && <><strong>+{heute.neu}</strong><span className="klein matt">neu</span></>}
            </span>
            <span className="heute-wert" title={stand.heuteGeschafft ? "heute geschafft"
              : stand.heuteGehalten ? "heute gehalten, " + anzahl(stand.fehlendHeute, "Abruf fehlt", "Abrufe fehlen") + " zum vollen Tag"
                : anzahl(stand.fehlendGehalten, "Abruf hält", "Abrufe halten") + " die Strähne heute"}>
              <FlammeZeichen an={stand.heuteGeschafft} gehalten={stand.heuteGehalten} groesse={16} />
              <strong>{stand.laenge}</strong><span className="klein matt">Strähne</span>
            </span>
            {heuteZeit && (
              <span {...KLICKBAR} className="heute-wert" onClick={() => gehe("/statistik")} title="Mehr unter Fortschritt">
                <Symbol name="uhr" groesse={14} />
                {/* „heute“ steht für die ganze Zeile — hier nicht noch einmal. */}
                <strong>{dauerText(heuteZeit.lernen)}</strong>
              </span>
            )}
            {offen === 0 && (
              <Knopf art="klein" symbol="wuerfel" onClick={() => gehe("/fragen")}>Fragen üben</Knopf>
            )}
          </div>

          {/* Nachprüfung unter der Heute-Zeile — auch, wenn sonst nichts offen ist. */}
          <Nachpruefung />

          {/* ---------------------------- Zuletzt ----------------------------- */}
          {/* Nach oben gerückt und kompakt, zwei mal zwei (Wunsch des Nutzers,
              26.11.2026): der schnelle Wiedereinstieg. */}
          {zuletzt.length > 0 && (
            <Abschnitt titel="Zuletzt gelernt">
              <div className="zuletzt-raster">
                {zuletzt.map(({ s, zeit }) => (
                  <button type="button" key={s.id} className="zuletzt-kachel"
                    onClick={() => gehe("/stapel/" + s.id)} title={s.title || "Ohne Titel"}>
                    <span className="zuletzt-name">{s.title || "Ohne Titel"}</span>
                    <span className="klein blass">{datumKurz(zeit)}</span>
                  </button>
                ))}
              </div>
            </Abschnitt>
          )}

          {/* ------------------- Weitermachen mit den Karteikarten --------------- */}
          {/* Wo man in den Karteikarten aufgehört hat (Wunsch des Nutzers,
              10.12.2026). Die anstehenden Karten stehen dafür weiter unten. */}
          <WeiterKarteikarten />

          {/* ---------------------------- Prüfungen --------------------------- */}
          {pruefungen.length > 0 && (
            <Abschnitt titel="Nächste Prüfungen">
              <div className="liste">
                {pruefungen.map(({ fach, tage }) => (
                  <button type="button" key={fach.id} className="listenzeile"
                    onClick={() => gehe("/fach/" + fach.id)}>
                    <FachPunkt farbe={fach.farbe} />
                    <span className="dehnen">{fach.name}
                      {fach.naechsteKlausur?.name && <span className="klein blass"> · {fach.naechsteKlausur.name}</span>}
                    </span>
                    <span className="klein" style={{ color: tage < 30 ? "var(--gelb)" : "var(--schrift-matt)" }}>
                      {tage === 0 ? "heute" : tage === 1 ? "morgen" : "in " + tage + " Tagen"}
                    </span>
                    <span className="klein blass nur-breit">{datumKurz(fach.pruefungsdatum)}</span>
                  </button>
                ))}
              </div>
            </Abschnitt>
          )}

          {/* ------------------------------ Fächer ---------------------------- */}
          {faecherSortiert.length > 0 && (
            <Abschnitt titel="Fächer"
              rechts={<Knopf art="klein" onClick={() => gehe("/faecher")}>Übersicht</Knopf>}>
              <div className="start-faecher">
                {faecherSortiert.map(({ fach, z, h }) => (
                  <div {...KLICKBAR} key={fach.id} className="kachel" onClick={() => gehe("/fach/" + fach.id)}>
                    <div className="reihe" style={{ gap: 8 }}>
                      <FachPunkt farbe={fach.farbe} />
                      <span className="titel dehnen">{fach.name}</span>
                    </div>
                    <div className="klein blass">
                      {h.gesamt > 0
                        ? h.faellig + " fällig · " + h.neu + " neu"
                        : z.gesamt > 0 ? "nichts offen" : "noch leer"}
                    </div>
                  </div>
                ))}
              </div>
            </Abschnitt>
          )}

          {/* -------------------- Anstehende Karten zum Blättern ------------------ */}
          {/* Zusätzlich zum Lernsnack (Wunsch des Nutzers, 01.12.2026). Ansehen
              verbucht nichts — der Abruf oben ist, was zählt. */}
          {offen > 0 && einstellungen.startseiteModus !== "karteikarten" && (
            <Abschnitt titel="Anstehende Karten"
              rechts={<span className="klein blass">zählt nicht als Abruf</span>}>
              <StartKarten />
            </Abschnitt>
          )}

          {/* ---------------------- Reaktionsgleichung ----------------------- */}
          {/* Nur mit einem Fach Chemie (Wunsch des Nutzers, 01.12.2026). */}
          {chemieFach(faecher) && einstellungen.reaktionAufStart !== false && (
            <Abschnitt titel="Chemie">
              <ReaktionDesTages />
            </Abschnitt>
          )}

          {/* ---------------------------- Wochenbild -------------------------- */}
          <Abschnitt titel="Letzte 7 Tage">
            <Wochenbild bloecke={bloecke} />
          </Abschnitt>

          {/* -------------------------- Lernvorschläge ------------------------ */}
          <Lernvorschlaege offen={offen} />
        </>
      )}

      {/* ---------------------------- Schnellzugriff -------------------------- */}
      <Abschnitt titel="Schnell">
        <div className="schnell-raster">
          <Knopf onClick={() => gehe("/fragen")}><Sinnbild name="wuerfel" ton="gelb" />Fragen</Knopf>
          <Knopf onClick={() => gehe("/erklaeren")}><Sinnbild name="schreiben" ton="lila" />Erklären</Knopf>
          <Knopf onClick={() => gehe("/pruefung")}><Sinnbild name="papier" ton="orange" />Prüfungen</Knopf>
          <Knopf onClick={() => gehe("/")}><Sinnbild name="stapel" ton="blau" />Alle Stapel</Knopf>
          <Knopf onClick={() => gehe("/statistik")}><Sinnbild name="statistik" ton="tuerkis" />Fortschritt</Knopf>
        </div>
      </Abschnitt>
    </div>
  );
}
