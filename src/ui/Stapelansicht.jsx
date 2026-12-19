/*
 * Ein einzelner Stapel: Überblick, Wahl des Lernmodus, Liste aller Karten.
 */

import { ZurueckKnopf, titelKlasse, Liste, Zeile } from "./basis.jsx";
import Herkunft from "./Herkunft.jsx";
import { stapelHerkunft } from "../core/fachordner.js";
import React, { useEffect, useMemo, useState } from "react";
import { stapelGeoeffnet } from "./zuletzt.js";
import { useDaten } from "../core/store.jsx";
import { stapelStand, stapelKartenStand, rueckkehrStand } from "../core/warteschlange.js";
import { ruht, richtungenFuer } from "../core/model.js";
import { anzahl, datumKurz, mische } from "../core/util.js";
import { alsCsv, alsText, alsAnkiText, alsCsvMitPlan } from "../core/importer.js";
import { sprich, SPRACHEN } from "../core/speech.js";
import { gehe, zurueck, ersetze, vorigerWeg } from "../App.jsx";
import { modiFuer, modiNachWirkung } from "../modes/modi.js";
import { tiefenprofil } from "../core/tiefenprofil.js";
import { Tiefenprofil, ProfilZeile } from "./Tiefenprofil.jsx";
import { wegName } from "../core/verlauf.js";
import { herunterladen } from "../core/datei.js";
import { alsStapeldatei } from "../core/stapeldatei.js";
import {
  Symbol, Sinnbild, SymbolKnopf, Knopf, Menue, MenuePunkt, Bild, Leer, Dialog, Rueckfrage, KLICKBAR,
  HilfeLink,
} from "./basis.jsx";
import Formel, { Vorderseite } from "./Formel.jsx";
import AbrufEinstieg from "./AbrufEinstieg.jsx";
import Auswahlleiste from "./Kartenauswahl.jsx";
import { useZiehen } from "./ziehen.js";
import { gliederung, folgeVon } from "../core/abschnitte.js";

/* „am 12. Oktober 2026“ — das Jahr nur, wenn es nicht das laufende ist. */
function erstelltText(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  return "Angelegt am " + d.toLocaleDateString("de-DE", {
    day: "numeric", month: "long",
    ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}),
  });
}

export default function Stapelansicht({ setId }) {
  const {
    stapel, ordner, kartenVon, karteAendern, stapelAendern,
    stapelLoeschen, stapelVervielfaeltigen, kartenOrdnen, seitenTauschen, kartenGliedern,
    zustandZuruecksetzen, stapelZusammenfuehren, wiederherstellen,
    faecher, zustaende, stapelVon, fachVon, karteLoeschen,
  } = useDaten();
  /* Für „Zuletzt gelernt“ auf der Startseite (ui/zuletzt.js). */
  useEffect(() => { if (stapel.some((s) => s.id === setId)) stapelGeoeffnet(setId); }, [setId]);
  const [sortierung, setSortierung] = useState("eigen");
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const [loescht, setLoescht] = useState(false);
  const [setztZurueck, setSetztZurueck] = useState(false);
  const [angaben, setAngaben] = useState(false);
  const [waehlt, setWaehlt] = useState(false);
  const [ausgewaehlt, setAusgewaehlt] = useState(() => new Set());
  const [uebtAbschnitt, setUebtAbschnitt] = useState(null);
  const [ruhenWahl, setRuhenWahl] = useState(false);
  const [alleModi, setAlleModi] = useState(false);
  const [fuehrtZusammen, setFuehrtZusammen] = useState(false);
  const [offeneKarte, setOffeneKarte] = useState(null);
  /* Gelöscht wird ohne Rückfrage, dafür zehn Sekunden widerrufbar. */
  const [geloescht, setGeloescht] = useState(null);
  useEffect(() => {
    if (!geloescht) return;
    const t = setTimeout(() => setGeloescht(null), 10000);
    return () => clearTimeout(t);
  }, [geloescht]);

  const derStapel = stapel.find((s) => s.id === setId);
  const karten = kartenVon(setId);

  const sortiert = useMemo(() => {
    let liste = nurMarkierte ? karten.filter((k) => k.starred) : karten;
    if (sortierung === "alphabetisch")
      liste = [...liste].sort((a, b) => (a.term || "").localeCompare(b.term || "", "de"));
    else if (sortierung === "schwierig") {
      /* Die schwächste Richtung zählt, auch bei Lückentexten (c1, c2 …);
         vorher galt nur „vorwärts“, und Lückentexte standen immer vorn. */
      const halt = (k) => Math.min(...richtungenFuer(k, derStapel).map((r) => zustaende[k.id + ":" + r]?.stability ?? -1), Infinity);
      liste = [...liste].sort((a, b) => halt(a) - halt(b));
    }
    return liste;
  }, [karten, sortierung, nurMarkierte, zustaende, derStapel]);

  /* In der eigenen Reihenfolge stehen die Karten unter ihren Abschnitten
     (core/abschnitte.js); sortiert oder gefiltert als schlichte Liste. */
  const gegliedert = sortierung === "eigen" && !nurMarkierte;
  const eintraege = useMemo(() => (gegliedert
    ? gliederung(karten, derStapel?.abschnitte || [])
    : sortiert.map((karte) => ({ art: "karte", karte }))),
  [gegliedert, karten, derStapel?.abschnitte, sortiert]);

  /* Ziehen zum Umordnen — nur in der eigenen Reihenfolge und ohne Filter:
     In einer alphabetischen Liste hiesse Verschieben nichts. Gezogen wird
     über die Abschnitte hinweg; wer eine Karte unter eine andere
     Überschrift zieht, ordnet sie dort ein. Der Hook steht vor der
     Pruefung unten, weil React Hooks in fester Zahl erwartet. */
  const { zeile, anfassen } = useZiehen({
    kennungen: gegliedert ? folgeVon(eintraege) : karten.map((k) => k.id),
    aufOrdnen: (folge) => (gegliedert ? kartenGliedern(setId, folge) : kartenOrdnen(folge)),
    abstand: 8,
  });
  const ziehbar = gegliedert && !waehlt;

  if (!derStapel) {
    return <div className="mitte"><Leer titel="Stapel nicht gefunden"
      text="Vielleicht wurde er gelöscht."><Knopf onClick={() => gehe("/")}>Zur Übersicht</Knopf></Leer></div>;
  }

  const stand = stapelStand(karten, zustaende, derStapel);
  /* Fortschritt in Karten, nicht in Richtungen — er steht neben „38 Karten“
     und über den Zeilen, die je Karte ihre Stufe zeigen. */
  const jeKarte = stapelKartenStand(karten, zustaende, derStapel);
  const vorherName = wegName(vorigerWeg(), {
    fach: (id) => fachVon(id)?.name,
    ordner: (id) => ordner.find((o) => o.id === id)?.name,
    stapel: (id) => stapel.find((x) => x.id === id)?.title,
  });
  /* Ohne Vorgänger zurück in die nächste Stufe darüber: Fachordner, Fach,
     allgemeiner Ordner (19.12.2026, `stapelHerkunft`; vorher führte ein
     Fachordner in den allgemeinen Ordnerbaum). */
  const herkunft = stapelHerkunft(derStapel, ordner, faecher);
  const naechste = herkunft[herkunft.length - 1] || null;
  const ersatzWeg = naechste ? naechste.weg : "/";
  const ersatzName = naechste ? naechste.name : "Alle Stapel";
  const markierte = karten.filter((k) => k.starred).length;

  const ausfuhr = (art) => {
    const name = (derStapel.title || "stapel").replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "stapel";
    if (art === "csv") herunterladen(name + ".csv", alsCsv(karten), "text/csv");
    else if (art === "text") herunterladen(name + ".txt", alsText(karten));
    else if (art === "anki")
      herunterladen(name + "-anki.txt", alsAnkiText(karten, { stapelName: derStapel.title }));
    else if (art === "plan")
      herunterladen(name + "-lernstand.csv",
        alsCsvMitPlan(karten, zustaende, { stapelVon, fachVon }), "text/csv");
    else herunterladen(name + ".json",
      alsStapeldatei(derStapel, karten, fachVon(derStapel.subjectId)), "application/json");
  };

  return (
    <div className="mitte">
      <div className="kopfzeile">
        {/* Zurueck dorthin, wo man herkam — Fach, Ordner, Start, Fehlerheft.
            Ohne bekannten Vorgaenger (etwa nach dem Neuladen) zum Ordner des
            Stapels, sonst zu seinem Fach, sonst zu allen Stapeln. */}
        <ZurueckKnopf titel={"Zurück zu " + (vorherName || ersatzName)}
          onClick={() => (vorherName ? zurueck(ersatzWeg) : ersetze(ersatzWeg))} />
        <h1 className={titelKlasse(derStapel.title)}>{derStapel.title || "Ohne Titel"}</h1>
        {/* Am Rechner als Knopf, auf dem Telefon im Menü „···“: Dort stand
            er sonst als breiter Balken ganz oben, vor allem anderen. */}
        <div className="kopf-werkzeuge nur-breit">
          <Knopf symbol="stift" onClick={() => gehe("/stapel/" + setId + "/bearbeiten")}>
            Bearbeiten</Knopf>
        </div>
        <div className="kopf-mehr">
          <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" art="" />}>
            <MenuePunkt symbol="stift" onClick={() => gehe("/stapel/" + setId + "/bearbeiten")}>
              Bearbeiten</MenuePunkt>
            <hr />
            <MenuePunkt symbol="mischen" onClick={() => kartenOrdnen(mische(karten).map((k) => k.id))}>
              Reihenfolge mischen</MenuePunkt>
            <MenuePunkt symbol="tauschen" onClick={() => seitenTauschen(setId)}>
              Vorder- und Rückseite tauschen</MenuePunkt>
            <MenuePunkt symbol="auge" onClick={() => gehe("/vorab/" + setId)}>
              Vorab abfragen …</MenuePunkt>
            <MenuePunkt symbol="zahnrad" onClick={() => setAngaben(true)}>
              Titel und Sprachen …</MenuePunkt>
            {derStapel.subjectId && (ruht(derStapel)
              ? <MenuePunkt symbol="blitz" onClick={() => stapelAendern(setId, { ruht: null })}>
                Zurück ins Abrufen holen</MenuePunkt>
              : <MenuePunkt symbol="uhr" onClick={() => setRuhenWahl(true)}>
                Im Abrufen ruhen lassen …</MenuePunkt>)}
            <hr />
            <MenuePunkt symbol="herunter" onClick={() => ausfuhr("stapeldatei")}>
              Als Stapeldatei sichern</MenuePunkt>
            <MenuePunkt symbol="herunter" onClick={() => ausfuhr("csv")}>Als CSV sichern</MenuePunkt>
            <MenuePunkt symbol="herunter" onClick={() => ausfuhr("anki")}>Für Anki sichern</MenuePunkt>
            <MenuePunkt symbol="herunter" onClick={() => ausfuhr("plan")}>
              Mit Lernstand sichern</MenuePunkt>
            <MenuePunkt symbol="drucken" onClick={() => window.print()}>Drucken</MenuePunkt>
            <MenuePunkt symbol="ordner" onClick={() => setFuehrtZusammen(true)}>
              Andere Stapel hierher holen …</MenuePunkt>
            <MenuePunkt symbol="stapel" onClick={async () => {
              const kopie = await stapelVervielfaeltigen(setId);
              if (kopie) gehe("/stapel/" + kopie.id);
            }}>Kopie anlegen</MenuePunkt>
            <hr />
            <MenuePunkt symbol="zurueckSetzen" onClick={() => setSetztZurueck(true)}>
              Lernstand zurücksetzen</MenuePunkt>
            <MenuePunkt symbol="muell" gefahr onClick={() => setLoescht(true)}>
              In den Papierkorb</MenuePunkt>
          </Menue>
        </div>
      </div>

      {/* Solange er ruht, steht das hier — mit dem, was beim Zurückholen wartet. */}
      {ruht(derStapel) && (() => {
        const r = rueckkehrStand(karten, zustaende, derStapel);
        const seit = Math.max(0, Math.floor((Date.now() - derStapel.ruht.seit) / 86400000));
        return (
          <div className="rueckmeldung klein unten-16">
            <div>
              <strong>Ruht seit {seit === 0 ? "heute" : seit === 1 ? "gestern" : seit + " Tagen"}</strong>
              {" "}— kommt im Abrufen nicht dran
              {derStapel.ruht.tage ? ", Erinnerung nach " + derStapel.ruht.tage + " Tagen" : ""}.
              {" "}Holst du ihn zurück, {r.faellig === 1 ? "ist eine Karte" : "sind " + r.faellig + " Karten"} fällig.
            </div>
            <Knopf art="klein" symbol="blitz" className="oben-8"
              onClick={() => stapelAendern(setId, { ruht: null })}>Zurück ins Abrufen holen</Knopf>
          </div>
        );
      })()}

      {/* Fach › Ordner zum Antippen (19.12.2026, Nutzer: aus dem Stapel kam
          man nicht zurück in Ordner und Fach). */}
      {herkunft.length > 0 && (
        <nav className="stapel-pfad klein unten-8" aria-label="Wo dieser Stapel liegt">
          <Herkunft stufen={herkunft} farbe={fachVon(derStapel.subjectId)?.farbe} />
        </nav>
      )}
      {derStapel.description && (
        <p className="matt" style={{ marginTop: herkunft.length ? 0 : "calc(-1 * var(--a-2))", marginBottom: "var(--a-1)" }}>{derStapel.description}</p>
      )}
      {derStapel.createdAt && (
        <p className="klein blass" style={{ marginTop: derStapel.description ? 0 : -8 }}>
          {erstelltText(derStapel.createdAt)}
        </p>
      )}

      {karten.length === 0 ? (
        <Leer titel="Dieser Stapel ist noch leer"
          text="Karten eintragen, einfügen oder aus einem Foto lesen.">
          <Knopf art="voll gross" symbol="plus"
            onClick={() => gehe("/stapel/" + setId + "/bearbeiten")}>Karten anlegen</Knopf>
        </Leer>
      ) : (
        <>
          {/* ------------------------- Der Lernweg ---------------------- */}
          {(() => {
            const fachWahl = (
              <select className="feld" style={{ width: "auto" }} value={derStapel.subjectId || ""}
                aria-label="Fach dieses Stapels"
                onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
                onChange={(e) => stapelAendern(setId, { subjectId: e.target.value || null })}>
                <option value="">(ohne Fach)</option>
                {faecher.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            );
            /* Die Abruf-Kachel wie auf der Startseite (ui/AbrufEinstieg.jsx) —
               oben, oder unter den Karteikarten, wenn die oben stehen sollen
               (28.11.2026: vorher dort nur ein Verweis). */
            if (derStapel.subjectId) {
              /* Den ganzen Stapel abrufen, nicht nur das Fällige (1.12.2026, nach
                 Rückfrage): Noch nicht Fälliges zählt als Übung, die Termine bleiben. */
              const alle = stand.gesamt - stand.gesperrt;
              return (
                <>
                  <AbrufEinstieg setId={setId} derStapel={derStapel} auswahlFach={fachWahl} />
                  {alle > 0 && (
                    <div className="reihe oben-8 unten-16" style={{ gap: "var(--a-2)", flexWrap: "wrap" }}>
                      <Knopf art="klein" symbol="blitz" onClick={() => gehe("/abrufen/" + derStapel.subjectId + "/stapel/" + setId + "/ganz")}>
                        Ganzen Stapel abrufen ({alle})
                      </Knopf>
                      <span className="klein blass erklaerung">Was noch nicht fällig ist, zählt als Übung; die Termine bleiben.</span>
                    </div>
                  )}
                </>
              );
            }
            return (
              <div {...KLICKBAR} className="kachel lernweg-kachel"
                onClick={() => gehe("/faecher")}>
                <div className="lernweg-raster">
                  <Sinnbild name="blitz" ton="blau" groesse={18} className="gross" />
                  <div>
                    <div className="titel">Abrufen</div>
                    <div className="klein matt">
                      Noch keinem Fach zugeordnet. Ohne Fach kann der Plan nicht rechnen.
                    </div>
                  </div>
                  {fachWahl}
                </div>
              </div>
            );
          })()}

          {/* --------------------------- Übungsmodi --------------------- */}
          {/* Nach Wirkung (17.12.2026): erst was zum freien Abrufen zwingt,
              dann das Wiedererkennen. Alles Übung, keine Termine. */}
          <section className="abschnitt">
            <div className="reihe abschnitt-kopf-zeile">
              <h2 className="abschnitt-titel dehnen">Üben</h2>
              <span className="klein blass erklaerung">verschiebt keine Termine</span>
              <HilfeLink frage="uebung" titel="Warum zählen die Übungen nicht für den Plan?" />
            </div>
            <Liste>
              {modiNachWirkung(karten).vorn.map((m) => (
                <Zeile key={m.id} className="modus-zeile" vorn={<Sinnbild name={m.symbol} ton={m.ton} />}
                  name={m.name} pfeil onClick={() => gehe("/stapel/" + setId + "/" + m.id)} />
              ))}
              {/* Alle übrigen Modi hinter einer Zeile; keiner fällt weg. */}
              <Zeile className="modus-zeile" vorn={<Sinnbild name="raster" ton="grau" />}
                name="Alle Modi" unter={modiNachWirkung(karten).weitere.map((m) => m.name).join(", ")}
                aria-expanded={alleModi} onClick={() => setAlleModi((x) => !x)}
                hinten={<Symbol name={alleModi ? "runter" : "weiter"} groesse={16} className="blass" />} />
              {alleModi && modiNachWirkung(karten).weitere.map((m) => (
                <Zeile key={m.id} className="modus-zeile eingerueckt" vorn={<Sinnbild name={m.symbol} ton={m.ton} />}
                  name={m.name} pfeil onClick={() => gehe("/stapel/" + setId + "/" + m.id)} />
              ))}
            </Liste>
          </section>

          {/* Das Tiefenprofil (17.12.2026), daneben immer der Klartext. */}
          {stand.gesamt > 0 && (
            <div className="profil-block abschnitt">
              <Tiefenprofil zustaende={stand.zustaende} merk={"stapel:" + setId} />
              <p className="profil-text">
                <ProfilZeile zaehlung={tiefenprofil(stand.zustaende).zaehlung} />
                {jeKarte.faellig === 0 && stand.naechste && stand.naechste > Date.now()
                  && <>{", nächste Wiederholung " + datumKurz(stand.naechste)}</>}
              </p>
            </div>
          )}

          {/* -------------------------- Karten -------------------------- */}
          <div className="reihe umbruch abschnitt unten-8">
            <h2 className="dehnen abschnitt-titel">{anzahl(karten.length, "Karte", "Karten")}
              {karten.length > 1 && <HilfeLink frage="umordnen" titel="Wie ordne ich Karten um?" />}</h2>
            {/* Sichtbar, solange etwas markiert ist — oder der Filter an ist:
                Sonst verschwand der Weg zurück mit der letzten Markierung. */}
            {(markierte > 0 || nurMarkierte) && (
              <Knopf art={"klein" + (nurMarkierte ? " voll" : "")} symbol="stern"
                onClick={() => setNurMarkierte((x) => !x)}>
                {markierte} markiert
              </Knopf>
            )}
            {karten.length > 0 && (
              <Knopf art={"klein" + (waehlt ? " voll" : "")} symbol="haken"
                aria-pressed={waehlt}
                onClick={() => { setWaehlt((w) => !w); setAusgewaehlt(new Set()); }}>
                Auswählen
              </Knopf>
            )}
            <select className="feld" style={{ width: "auto" }} value={sortierung}
              onChange={(e) => setSortierung(e.target.value)}>
              <option value="eigen">Eigene Reihenfolge</option>
              <option value="alphabetisch">Alphabetisch</option>
              <option value="schwierig">Schwerste zuerst</option>
            </select>
          </div>

          {/* Der Bedienhinweis zum Umordnen steht seit dem 25.11.2026 unter
              „Fragen zur App“ (das „?“ an der Kartenzahl). */}

          {waehlt && (
            <Auswahlleiste setId={setId} ausgewaehlt={ausgewaehlt}
              alleKennungen={sortiert.map((k) => k.id)}
              setAusgewaehlt={setAusgewaehlt}
              aufBeenden={() => { setWaehlt(false); setAusgewaehlt(new Set()); }} />
          )}

          {nurMarkierte && !sortiert.length && (
            <div className="leerer-zustand" style={{ padding: "var(--a-5) var(--a-4)" }}>
              <p className="unten-12">Keine Karte ist markiert.</p>
              <Knopf art="voll" symbol="stapel" onClick={() => setNurMarkierte(false)}>Alle Karten zeigen</Knopf>
            </div>
          )}

          <div style={{ display: "grid", gap: 0, gridTemplateColumns: "minmax(0, 1fr)" }}>
            {eintraege.map((eintrag, i) => {
              if (eintrag.art === "abschnitt") {
                const a = eintrag.abschnitt;
                const zugA = ziehbar ? zeile(folgeVon([eintrag])[0], i) : {};
                const drin = karten.filter((x) => x.abschnitt === a.id).length;
                return (
                  <div key={"a" + a.id} data-zieh={zugA["data-zieh"]} className="abschnitt-kopf"
                    style={zugA.style}>
                    <span className="abschnitt-titel">{a.titel || "Ohne Titel"}</span>
                    <span className="klein blass">{anzahl(drin, "Karte", "Karten")}</span>
                    {drin > 0 && !waehlt && (
                      <Knopf art="klein" symbol="blitz" onClick={() => setUebtAbschnitt(a)}>Üben</Knopf>
                    )}
                  </div>
                );
              }
              const k = eintrag.karte;
              const zug = ziehbar ? zeile(k.id, i) : {};
              return (
                <div key={k.id} data-zieh={zug["data-zieh"]} {...(ziehbar ? anfassen(k.id) : {})}
                  className={"karten-zeile nur-ansehen" + (waehlt ? " waehlbar" : "")
                    + (ausgewaehlt.has(k.id) ? " gewaehlt" : "")
                    + (zug.className ? " " + zug.className : "")}
                  style={{ ...(k.nichtRelevant && !waehlt ? { opacity: 0.45 } : {}), ...(zug.style || {}) }}
                  role={waehlt ? "checkbox" : undefined}
                  aria-checked={waehlt ? ausgewaehlt.has(k.id) : undefined}
                  {...(!waehlt ? KLICKBAR : {})}
                  onClick={waehlt ? () => setAusgewaehlt((alt) => {
                    const neu = new Set(alt);
                    if (neu.has(k.id)) neu.delete(k.id); else neu.add(k.id);
                    return neu;
                  }) : () => setOffeneKarte(k.id)}>
                  {waehlt && (
                    <span className="auswahl-haken" aria-hidden="true">
                      {ausgewaehlt.has(k.id) && <Symbol name="haken" groesse={16} />}
                    </span>
                  )}
                  <div className="seite">
                    <div className="inhalt"
                      style={k.nichtRelevant ? { textDecoration: "line-through" } : undefined}>
                      <Vorderseite karte={k} />
                    </div>
                    {k.termImage && <Bild kennung={k.termImage} klasse="" stil={{ maxHeight: 90, borderRadius: 8, marginTop: 8 }} />}
                  </div>
                  <div className="seite">
                    <div className="inhalt matt"><Formel text={k.definition} /></div>
                    {k.defImage && <Bild kennung={k.defImage} klasse="" stil={{ maxHeight: 90, borderRadius: 8, marginTop: 8 }} />}
                    {k.hint && <div className="klein blass oben-8">Hinweis: {k.hint}</div>}
                  </div>
                  {/* Nur Frage und Antwort (17.12.2026). Bearbeiten, Markieren,
                      Vorlesen, Abhaken und Löschen per Tipp auf die Karte. Ein
                      Stern bleibt als Zustand sichtbar. */}
                  {!waehlt && k.starred && <div className="werkzeuge"><Symbol name="stern" groesse={14} fuell /></div>}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Was man mit einer Karte tun kann — per Tipp auf die Karte. */}
      {offeneKarte && (() => {
        const k = karten.find((x) => x.id === offeneKarte);
        if (!k) return null;
        const zu = () => setOffeneKarte(null);
        return (
          <Dialog titel="Karte" aufSchliessen={zu}>
            <div className="karte-vorschau unten-16">
              <div className="inhalt"><Vorderseite karte={k} /></div>
              <div className="inhalt matt oben-4"><Formel text={k.definition} /></div>
            </div>
            <div className="liste">
              <button type="button" className="listenzeile" onClick={() => { zu(); gehe("/stapel/" + setId + "/bearbeiten/" + k.id); }}>
                <Symbol name="stift" /><span className="dehnen">Bearbeiten</span></button>
              <button type="button" className="listenzeile" onClick={() => karteAendern(k.id, { starred: !k.starred })}>
                <Symbol name="stern" fuell={k.starred} /><span className="dehnen">{k.starred ? "Markierung entfernen" : "Markieren"}</span></button>
              <button type="button" className="listenzeile" onClick={() => sprich(k.term, derStapel.termLang)}>
                <Symbol name="laut" /><span className="dehnen">Vorlesen</span></button>
              {/* Abhaken heißt: kommt nicht dran. Nicht: kann ich schon. */}
              <button type="button" className="listenzeile" onClick={() => { karteAendern(k.id, { nichtRelevant: !k.nichtRelevant }); zu(); }}>
                <Symbol name={k.nichtRelevant ? "zurueckSetzen" : "haken"} />
                <span className="dehnen">{k.nichtRelevant ? "Wieder mitlernen" : "Abhaken, kommt nicht dran"}</span></button>
            </div>
            <div className="abgesetzt">
              <Knopf art="klein gefahr" symbol="muell" onClick={async () => {
                zu();
                await karteLoeschen(k.id);
                setGeloescht({ id: k.id, text: String(k.term || "").slice(0, 40) });
              }}>Karte löschen</Knopf>
            </div>
          </Dialog>
        );
      })()}
      {geloescht && (
        <div className="rueckgaengig-leiste geloescht-leiste" role="status">
          <span className="dehnen">Karte gelöscht</span>
          <Knopf art="klein" symbol="zurueckSetzen" onClick={async () => {
            const id = geloescht.id;
            setGeloescht(null);
            await wiederherstellen("karte", id);
          }}>Rückgängig</Knopf>
        </div>
      )}

      {/* Nur einen Abschnitt üben: der Modus sieht dann nur dessen Karten. */}
      {uebtAbschnitt && (
        <Dialog titel={"„" + (uebtAbschnitt.titel || "Abschnitt") + "“ üben"}
          aufSchliessen={() => setUebtAbschnitt(null)}>
          <p className="klein matt oben-0">
            Zum Üben, wie oben. Das Abrufen bleibt beim ganzen Fach.
          </p>
          <div className="modus-raster unten-0">
            {modiFuer(karten).map((m) => (
              <Knopf key={m.id} title={m.text}
                onClick={() => gehe("/stapel/" + setId + "/" + m.id + "/" + uebtAbschnitt.id)}>
                <Sinnbild name={m.symbol} ton={m.ton} />{m.name}
              </Knopf>
            ))}
          </div>
        </Dialog>
      )}

      {angaben && (
        <Dialog titel="Angaben zum Stapel" aufSchliessen={() => setAngaben(false)}
          fuss={<Knopf art="voll" onClick={() => setAngaben(false)}>Fertig</Knopf>}>
          <label className="beschriftung">Titel</label>
          <input className="feld" value={derStapel.title}
            onChange={(e) => stapelAendern(setId, { title: e.target.value })} />
          <label className="beschriftung oben-16">Beschreibung</label>
          <textarea className="feld" value={derStapel.description || ""} style={{ minHeight: 70 }}
            onChange={(e) => stapelAendern(setId, { description: e.target.value })} />
          <div className="antwort-gitter oben-16">
            <div>
              <label className="beschriftung">Sprache der Vorderseite</label>
              <select className="feld" value={derStapel.termLang}
                onChange={(e) => stapelAendern(setId, { termLang: e.target.value })}>
                {SPRACHEN.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="beschriftung">Sprache der Rückseite</label>
              <select className="feld" value={derStapel.defLang}
                onChange={(e) => stapelAendern(setId, { defLang: e.target.value })}>
                {SPRACHEN.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </div>
          </div>
          <p className="klein matt oben-12">
            Die Sprachen bestimmen, welche Stimme vorliest, wichtig für Vokabeln
            und für den Modus „Buchstabieren“.
          </p>
        </Dialog>
      )}

      {ruhenWahl && (
        <RuhenDialog titel={derStapel.title || "Ohne Titel"} aufSchliessen={() => setRuhenWahl(false)}
          aufRuhen={(tage) => { stapelAendern(setId, { ruht: { seit: Date.now(), tage } }); setRuhenWahl(false); }} />
      )}

      {fuehrtZusammen && (
        <ZusammenDialog ziel={derStapel} stapel={stapel} faecher={faecher}
          aufSchliessen={() => setFuehrtZusammen(false)}
          aufJa={async (ids) => { await stapelZusammenfuehren(setId, ids); setFuehrtZusammen(false); }} />
      )}

      {loescht && (
        <Rueckfrage titel="Stapel löschen?"
          text="Der Stapel wandert in den Papierkorb und lässt sich von dort zurückholen."
          aufNein={() => setLoescht(false)}
          aufJa={() => { stapelLoeschen(setId); gehe("/"); }} />
      )}

      {setztZurueck && (
        <Rueckfrage titel="Lernstand zurücksetzen?" bestaetigung="Zurücksetzen"
          text="Alle Fächer und Wiederholungstermine dieses Stapels beginnen wieder von vorn. Die Karten selbst bleiben."
          aufNein={() => setSetztZurueck(false)}
          aufJa={() => { zustandZuruecksetzen(setId); setSetztZurueck(false); }} />
      )}
    </div>
  );
}

/*
 * Stapel zusammenführen (16.12.2026, Quizlet-Funktion aus der Liste des
 * Nutzers). Die Karten ziehen mit Lernstand um, jede Quelle wird ein
 * Abschnitt, die leeren Quellen gehen in den Papierkorb (dort zurückholbar,
 * aber ohne Karten — die stehen dann hier).
 */
function ZusammenDialog({ ziel, stapel, faecher, aufSchliessen, aufJa }) {
  const [gewaehlt, setGewaehlt] = useState(() => new Set());
  const fachName = (id) => faecher.find((f) => f.id === id)?.name || "Ohne Fach";
  const andere = stapel.filter((s) => !s.deleted && s.id !== ziel.id)
    .sort((a, b) => (a.subjectId === ziel.subjectId ? 0 : 1) - (b.subjectId === ziel.subjectId ? 0 : 1)
      || String(a.title).localeCompare(String(b.title), "de"));
  const umschalten = (id) => setGewaehlt((alt) => {
    const neu = new Set(alt); if (neu.has(id)) neu.delete(id); else neu.add(id); return neu;
  });
  return (
    <Dialog titel={"In „" + (ziel.title || "Ohne Titel") + "“ zusammenführen"} aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" disabled={!gewaehlt.size} onClick={() => aufJa([...gewaehlt])}>
          {gewaehlt.size === 1 ? "Einen Stapel zusammenführen" : gewaehlt.size + " Stapel zusammenführen"}</Knopf>
      </>}>
      <p className="klein matt unten-8 erklaerung">
        Die Karten ziehen hierher um und behalten ihren Lernstand. Jeder Stapel wird ein Abschnitt;
        die leeren Stapel gehen in den Papierkorb.
      </p>
      {!andere.length && <p className="matt">Es gibt keine anderen Stapel.</p>}
      <div style={{ display: "grid", gap: "var(--a-1)" }}>
        {andere.map((s) => (
          <label key={s.id} className="schalter">
            <input type="checkbox" checked={gewaehlt.has(s.id)} onChange={() => umschalten(s.id)} />
            <span>{s.title || "Ohne Titel"}<span className="klein blass">{" · " + fachName(s.subjectId)}</span></span>
          </label>
        ))}
      </div>
    </Dialog>
  );
}

/*
 * Einen Stapel im Abrufen ruhen lassen (core/model.js, `ruht`). Vom Nutzer
 * entschieden am 19. November 2026: etwa für eine Arbeit, für die der
 * frühere Stoff gerade nicht gebraucht wird. Die Folge steht im Dialog.
 */
const RUHE_TAGE = [14, 30, 50, 90];

function RuhenDialog({ titel, aufSchliessen, aufRuhen }) {
  const [tage, setTage] = useState(50);
  return (
    <Dialog titel={"„" + titel + "“ ruhen lassen?"} aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Abbrechen</Knopf>
        <Knopf art="voll" symbol="uhr" onClick={() => aufRuhen(tage)}>Ruhen lassen</Knopf>
      </>}>
      <p className="klein matt oben-0">
        Der Stapel kommt im Abrufen nicht mehr dran und zählt nicht mehr als fällig. Sein Lernstand
        bleibt. Was in der Zeit fällig wird, wartet — und ist danach eher vergessen. Zurückholen
        kannst du ihn jederzeit über dasselbe Menü.
      </p>
      <label className="beschriftung">Erinnern nach</label>
      <div className="reihe umbruch" style={{ gap: "var(--a-2)" }}>
        {RUHE_TAGE.map((t) => (
          <button key={t} type="button" className={"knopf klein" + (tage === t ? " voll" : "")}
            onClick={() => setTage(t)}>{t} Tagen</button>
        ))}
      </div>
      <p className="klein blass oben-8 unten-0">
        Dann steht oben bei der Glocke eine Mitteilung, dass er noch ruht.
      </p>
    </Dialog>
  );
}
