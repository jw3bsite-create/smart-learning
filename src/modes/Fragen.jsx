/*
 * Fragemodus — eine Handvoll Fragen, quer durch, gewichtet.
 *
 * Der Unterschied zum Abrufen steht in `mischen.js` ausführlich; kurz: Dort
 * entscheidet der Plan, was drankommt, und dort entstehen Termine. Hier sagt
 * man „gib mir zwanzig Fragen" und bekommt zwanzig Fragen — und es entstehen
 * keine Termine. Sonst wäre dieser Modus eine Hintertür, durch die man sich
 * seine Wiederholungen selbst zusammenstellt.
 *
 * Was er darf, ist die Auswahl gewichten: Ein Fach mit naher Prüfung, mit
 * schwachen Punkten oder mit hoher Priorität kommt öfter dran. Warum es das
 * tut, steht am Ende der Runde — eine Gewichtung, die man nicht nachvollziehen
 * kann, ist von Willkür nicht zu unterscheiden.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import {
  fehlerListe, von as fehlerVon, schluessel as fehlerSchluessel, sicherAberFalschGestern,
} from "../core/fehler.js";
import { aktiv } from "../core/massnahmen.js";
import { baueFragen, UMFAENGE, fachGewicht } from "../core/mischen.js";
import { haerteZeit, klausurStapel } from "../core/haerte.js";
import { ordnerZweig } from "../core/model.js";
import {
  seitenFuer, sprachenFuer, ModusRahmen, Seite, Ergebnis, SelbstUrteil, PflichtZeile, pflichtFuer,
} from "./gemeinsam.jsx";
import { fachPunkte } from "../core/noten.js";
import { urteilen } from "../core/text.js";
import { anzahl } from "../core/util.js";
import { Knopf, SymbolKnopf, Symbol, Leer } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";

/** Die Punkte eines Lernfachs — für die Gewichtung und den Hinweis. */
function punkteJeFach(notenfaecher) {
  const nach = new Map();
  for (const n of notenfaecher || []) {
    if (!n || n.deleted || !n.subjectId) continue;
    const p = fachPunkte(n).punkte;
    if (p === null) continue;
    if (!nach.has(n.subjectId)) nach.set(n.subjectId, []);
    nach.get(n.subjectId).push(p);
  }
  const schnitt = {};
  for (const [id, werte] of nach)
    schnitt[id] = werte.reduce((a, b) => a + b, 0) / werte.length;
  return schnitt;
}

export default function Fragen({ bereichArt = "alles", bereichId = null, aufSchliessen }) {
  const {
    karten, zustaende, stapel, stapelVon, faecher, ordner, notenfaecher, reviews,
    einstellungen, uebungVerbuchen, sitzungMerken, karteAendern,
  } = useDaten();

  /* „Gestern sicher, aber falsch“ (von der Startseite): genau diese Karten,
     alle, sofort — eine kleine Übungsrunde ohne Terminwirkung. */
  const nachpruefung = useMemo(() => (bereichArt === "nachpruefung"
    ? fehlerSchluessel(sicherAberFalschGestern(reviews, { karten, woche: aktiv(einstellungen, "m2") })) : null), [bereichArt]);
  const [umfang, setUmfang] = useState(nachpruefung?.size || 20);
  const [eigeneZahl, setEigeneZahl] = useState("");
  const [gewichten, setGewichten] = useState(true);
  /* Härtetest (core/haerte.js): drei Schalter, über /fragen/haerte alle an. */
  const [haerte, setHaerte] = useState(() => bereichArt === "haerte"
    ? { zeit: true, schwach: true, klausur: true } : { zeit: false, schwach: false, klausur: false });
  const haerteAn = haerte.zeit || haerte.schwach || haerte.klausur;
  /*
   * Aus dem Fehlerheft kommt der Bereich als Menge von Schluesseln herein.
   * Er wird hier gebildet und nicht durchgereicht, damit ein Verweis wie
   * /fragen/fehler auch nach dem Neuladen der Seite noch etwas ergibt.
   */
  const fehlerSatz = useMemo(() => (bereichArt === "fehler"
    ? fehlerSchluessel(fehlerListe(reviews, { seit: fehlerVon("monat") })
      .filter((e) => !bereichId || e.subjectId === bereichId))
    : null), [reviews, bereichArt, bereichId]);

  const [bereich, setBereich] = useState(bereichArt === "fehler"
    ? { art: "fehler", id: bereichId, schluessel: fehlerSatz }
    : nachpruefung ? { art: "fehler", id: null, schluessel: nachpruefung }
      : { art: bereichArt === "haerte" ? "alles" : bereichArt, id: bereichId });
  const [runde, setRunde] = useState(null);

  const [nummer, setNummer] = useState(0);
  const [eingabe, setEingabe] = useState("");
  const [auf, setAuf] = useState(false);
  const [ergebnisse, setErgebnisse] = useState([]);
  const [begonnen, setBegonnen] = useState(0);

  const punkte = useMemo(() => punkteJeFach(notenfaecher), [notenfaecher]);
  const punkteVon = useCallback((id) => (id in punkte ? punkte[id] : null), [punkte]);

  const zweig = useMemo(() => (bereich.art === "ordner" && bereich.id
    ? ordnerZweig(ordner, bereich.id) : null), [ordner, bereich]);
  const nurStapel = useMemo(() => (haerte.klausur ? klausurStapel(faecher, stapel, ordner) : null),
    [haerte.klausur, faecher, stapel, ordner]);

  /* Zeitdruck: je Frage eine Uhr. Läuft sie ab, wird aufgedeckt; ein
     leeres Feld zählt als nicht gewusst. Der Hook steht vor jedem return. */
  const [frist, setFrist] = useState(null);
  const ablauf = useRef(null);
  useEffect(() => {
    if (!runde || !haerte.zeit || auf || nummer >= runde.aufgaben.length) { setFrist(null); return undefined; }
    const a = runde.aufgaben[nummer];
    const ms = haerteZeit(seitenFuer(a.karte, a.richtung).antwort);
    setFrist({ ms, nummer });
    const t = setTimeout(() => ablauf.current?.(), ms);
    return () => clearTimeout(t);
  }, [runde, nummer, auf, haerte.zeit]);

  const losgehen = () => {
    const r = baueFragen({
      karten, zustaende, stapelVon,
      faecherVon: () => faecher,
      punkteVon,
      umfang, bereich, gewichten,
      ordnerZweigIds: zweig, nurSchwach: haerte.schwach, nurStapel,
    });
    setRunde(r);
    setNummer(0); setEingabe(""); setAuf(false); setErgebnisse([]);
    setBegonnen(Date.now());
  };

  /* Die Nachprüfung beginnt gleich — es gibt nichts zu wählen. */
  useEffect(() => {
    if (nachpruefung?.size && !runde) losgehen();
  }, []);

  /* --------------------------- Die Auswahl ----------------------------- */

  if (!runde) {
    const bereiche = [
      { art: "alles", id: null, name: "Alles" },
      ...(fehlerSatz && fehlerSatz.size
        ? [{ art: "fehler", id: bereichId, name: "Fehlerheft", schluessel: fehlerSatz }]
        : []),
      ...faecher.map((f) => ({ art: "fach", id: f.id, name: f.name })),
    ];
    const vorschau = baueFragen({
      karten, zustaende, stapelVon, faecherVon: () => faecher, punkteVon,
      umfang: 0, bereich, gewichten, ordnerZweigIds: zweig,
      nurSchwach: haerte.schwach, nurStapel,
    });

    return (
      <ModusRahmen titel={haerteAn ? "Härtetest" : "Fragen"} symbol="sprechblase" aufSchliessen={aufSchliessen}>
        <h1 className="unten-8">{haerteAn ? "Härtetest" : "Ein paar Fragen"}</h1>
        <p className="matt" style={{ marginTop: 0, maxWidth: "62ch" }}>
          {haerteAn
            ? "Unter erschwerten Bedingungen, ohne den Plan zu verstellen: Was hier geschieht, zählt für die Strähne, verschiebt aber keine Termine."
            : "Quer durch, ohne Rücksicht auf den Plan, und ohne ihn zu verstellen: Was hier geschieht, zählt für die Strähne, verschiebt aber keine Termine. Zum Zwischendurchfragen, wenn du fünf Minuten hast."}
        </p>

        <label className="beschriftung oben-24">Woraus?</label>
        <div className="reihe umbruch">
          {bereiche.map((b) => (
            <Knopf key={b.art + (b.id || "")}
              art={"klein" + (bereich.art === b.art && bereich.id === b.id ? " voll" : "")}
              onClick={() => setBereich({ art: b.art, id: b.id, schluessel: b.schluessel })}>
              {b.name}
            </Knopf>
          ))}
        </div>

        <label className="beschriftung oben-16">Wie viele?</label>
        <div className="reihe umbruch">
          {UMFAENGE.map((n) => (
            <Knopf key={n} art={"klein" + (umfang === n && !eigeneZahl ? " voll" : "")}
              onClick={() => { setUmfang(n); setEigeneZahl(""); }}>
              {n}
            </Knopf>
          ))}
          <input className="feld klein" type="number" min="1" max="200"
            style={{ width: 90 }} placeholder="eigene"
            value={eigeneZahl}
            onChange={(e) => {
              setEigeneZahl(e.target.value);
              const n = Number(e.target.value);
              if (n >= 1) setUmfang(Math.min(200, n));
            }} />
        </div>

        <label className="schalter oben-16">
          <input type="checkbox" checked={gewichten}
            onChange={(e) => setGewichten(e.target.checked)} />
          <span>
            Gewichten
            <span className="klein blass">
              {" "}(nahe Prüfung, schwache Punkte und vordringliche Fächer öfter)
            </span>
          </span>
        </label>

        {/* Was die Gewichtung gerade bewirkt — sonst ist sie Willkür. */}
        {gewichten && faecher.length > 0 && (
          <div className="zahl-kachel oben-16">
            <div className="klein matt unten-8">
              So stehen deine Fächer gerade zueinander:
            </div>
            <div style={{ display: "grid", gap: "var(--a-2)" }}>
              {faecher.map((f) => {
                const g = fachGewicht(f, { punkte: punkteVon(f.id) });
                return (
                  <div key={f.id} className="reihe klein">
                    <span className="dehnen">{f.name}</span>
                    {g.gruende.length > 0 && (
                      <span className="blass">{g.gruende.join(" · ")}</span>
                    )}
                    <span className="mono" style={{ minWidth: 46, textAlign: "right" }}>
                      ×{g.gewicht.toFixed(1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <label className="beschriftung oben-24">Härtetest</label>
        <div style={{ display: "grid", gap: "var(--a-2)" }}>
          {[["zeit", "Zeitdruck", "je Frage eine Uhr; läuft sie ab, wird aufgedeckt"],
            ["schwach", "Nur Schwaches", "was schon mehrmals danebenging oder zu verblassen droht"],
            ["klausur", "Nur die nächste Klausur", "die Stapel der jeweils nächsten Klausur je Fach"]]
            .map(([k, name, text]) => (
              <label key={k} className="schalter">
                <input type="checkbox" checked={haerte[k]}
                  onChange={(e) => setHaerte((h) => ({ ...h, [k]: e.target.checked }))} />
                <span>{name}<span className="klein blass erklaerung">{" "}({text})</span></span>
              </label>
            ))}
        </div>

        <div className="reihe oben-24">
          <Knopf art="voll gross" symbol="blitz"
            disabled={vorschau.vorrat === 0}
            onClick={losgehen}>
            {vorschau.vorrat === 0 ? "Nichts vorhanden" : "Losgehen"}
          </Knopf>
          <span className="klein blass">
            {anzahl(vorschau.vorrat, "Frage steht bereit", "Fragen stehen bereit")}
            {vorschau.abgehakt > 0 && ` · ${vorschau.abgehakt} abgehakt`}
          </span>
        </div>
      </ModusRahmen>
    );
  }

  /* --------------------------- Der Durchgang --------------------------- */

  if (!runde.aufgaben.length) {
    return (
      <ModusRahmen titel={haerteAn ? "Härtetest" : "Fragen"} symbol="sprechblase" aufSchliessen={aufSchliessen}>
        <Leer symbol="haken" titel="Nichts zum Fragen"
          text="In diesem Bereich gibt es keine Karten, die nicht abgehakt sind.">
          <Knopf art="voll" onClick={() => setRunde(null)}>Zurück</Knopf>
        </Leer>
      </ModusRahmen>
    );
  }

  const fertig = nummer >= runde.aufgaben.length;

  if (fertig) {
    const richtig = ergebnisse.filter(Boolean).length;
    return (
      <ModusRahmen titel={haerteAn ? "Härtetest" : "Fragen"} symbol="sprechblase" aufSchliessen={aufSchliessen}>
        <Ergebnis titel="Runde vorbei" richtig={richtig} gesamt={ergebnisse.length}
          setId={runde.aufgaben[0]?.stapel?.id}
          aufNochmal={() => { setRunde(null); setTimeout(losgehen, 0); }}>
          {runde.beteiligt.length > 0 && (
            <div className="zahl-kachel" style={{ marginTop: "var(--a-4)", textAlign: "left" }}>
              <div className="klein matt unten-8">
                Woher die Fragen kamen und warum:
              </div>
              {runde.beteiligt.map((b) => (
                <div key={b.fach.id} className="reihe klein unten-4">
                  <span className="dehnen">{b.fach.name}</span>
                  <span className="blass">{b.gruende.join(" · ") || "gleichmäßig"}</span>
                  <strong>{b.anzahl}</strong>
                </div>
              ))}
            </div>
          )}
          <p className="klein blass oben-16">
            Diese Runde hat keine Termine verschoben. Was wann wiederkommt,
            entscheidet weiter das Abrufen.
          </p>
        </Ergebnis>
      </ModusRahmen>
    );
  }

  const jetzt = runde.aufgaben[nummer];
  const seiten = seitenFuer(jetzt.karte, jetzt.richtung);
  const sprachen = sprachenFuer(jetzt.stapel, jetzt.richtung);
  /* `pruefe` meldet `status`, nicht `art`. Hier stand `.art` — damit galt
     jede Antwort als falsch, und das Fehlerheft füllte sich mit Fehlern, die
     keine waren. Ein Tippfehler zählt wie in den übrigen Modi als gewusst. */
  const pruefung = urteilen(eingabe, seiten.antwort,
    { ...einstellungen, pflicht: pflichtFuer(jetzt.karte, jetzt.richtung) });
  const urteil = auf ? pruefung.status : null;
  const stimmt = urteil === "richtig" || urteil === "fast";

  /* Verbuchen erst, wenn feststeht, ob gewusst — bei langen Antworten
     entscheidet der Mensch (SelbstUrteil). */
  const werten = (richtig) => {
    setErgebnisse((alt) => [...alt, richtig]);
    uebungVerbuchen({
      karte: jetzt.karte, stapel: jetzt.stapel, richtung: jetzt.richtung,
      gewusst: richtig, antwortzeit: 0, modus: "fragen",
    });
  };
  const aufdecken = () => {
    if (auf) return;
    setAuf(true);
    if (pruefung.status !== "selbst") werten(pruefung.status !== "falsch");
  };

  ablauf.current = () => {
    if (auf) return;
    if (eingabe.trim()) aufdecken();
    else { setAuf(true); werten(false); }
  };

  const weiter = () => {
    if (nummer + 1 >= runde.aufgaben.length) {
      sitzungMerken({
        setId: jetzt.stapel.id, modus: "fragen",
        gesamt: ergebnisse.length,
        richtig: ergebnisse.filter(Boolean).length,
        dauer: Date.now() - begonnen,
      });
    }
    setNummer((n) => n + 1);
    setEingabe(""); setAuf(false);
  };

  return (
    <ModusRahmen titel={haerteAn ? "Härtetest" : "Fragen"} symbol="sprechblase" aufSchliessen={aufSchliessen}
      anteil={nummer / runde.aufgaben.length}
      rechts={<>
        <span className="klein matt">{nummer + 1} / {runde.aufgaben.length}</span>
        <SymbolKnopf symbol={jetzt.karte.nichtRelevant ? "haken" : "kreuz"}
          titel="Diese Karte abhaken, kommt nicht dran"
          art="leer klein"
          onClick={() => karteAendern(jetzt.karte.id,
            { nichtRelevant: !jetzt.karte.nichtRelevant })} />
      </>}>

      {frist && frist.nummer === nummer && !auf && (
        <div className="selbstlauf-uhr unten-8" aria-hidden="true">
          <i key={nummer} style={{ animationDuration: frist.ms + "ms" }} />
        </div>
      )}
      <div className="frage-karte">
        {jetzt.fach && (
          <div className="karte-ecke" style={{ left: 14 }}>
            {jetzt.fach.name} · {jetzt.stapel.title}
          </div>
        )}
        <Seite text={seiten.frage} bild={seiten.frageBild} sprache={sprachen.frage} />
      </div>

      <input className="feld" autoFocus value={eingabe}
        placeholder="Antwort schreiben"
        onChange={(e) => setEingabe(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          if (auf) { if (urteil !== "selbst") weiter(); } else aufdecken();
        }} />

      {urteil === "selbst" && (
        <SelbstUrteil eingabe={eingabe} loesung={seiten.antwort}
          aufGewusst={() => { werten(true); weiter(); }}
          aufNicht={() => { werten(false); weiter(); }} />
      )}
      {auf && urteil !== "selbst" && (
        <div className={"rueckmeldung " + (stimmt ? "gut" : "schlecht")}
          style={{ marginTop: "var(--a-4)" }}>
          <div className="reihe">
            <Symbol name={stimmt ? "haken" : "kreuz"} />
            <strong>{urteil === "richtig" ? "Richtig"
              : urteil === "fast" ? "Fast richtig, ein Tippfehler" : "Die Antwort lautet"}</strong>
          </div>
          <div style={{ marginTop: "var(--a-2)", whiteSpace: "pre-wrap" }}><Formel text={seiten.antwort} /></div>
          <PflichtZeile pflicht={pruefung.pflicht} />
          {jetzt.karte.hint && (
            <div className="klein blass oben-8">{jetzt.karte.hint}</div>
          )}
        </div>
      )}

      <div className="reihe" style={{ marginTop: "var(--a-4)", justifyContent: "flex-end" }}>
        {urteil === "selbst" ? null : auf
          ? <Knopf art="voll" onClick={weiter}>Weiter</Knopf>
          : <Knopf art="voll" onClick={aufdecken}>Aufdecken</Knopf>}
      </div>

      <p className="klein blass oben-24">
        Kommt eine Karte im Abitur sicher nicht dran, kannst du sie oben rechts
        abhaken. Sie verschwindet dann aus allen Modi und aus den Zahlen, der
        Lernstand bleibt erhalten, und das Abhaken lässt sich zurücknehmen.
      </p>
    </ModusRahmen>
  );
}
