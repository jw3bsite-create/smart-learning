/*
 * Schnellrunde: eine Handvoll Fragen, quer durch, gewichtet.
 *
 * Der Unterschied zum Abrufen steht in core/mischen.js; kurz: Dort
 * entscheidet der Plan, was drankommt, und dort entstehen Termine. Hier sagt
 * man „gib mir zwanzig Fragen“ und bekommt zwanzig Fragen, ohne Termine.
 * Sonst wäre dieser Modus eine Hintertür, durch die man sich seine
 * Wiederholungen selbst zusammenstellt.
 *
 * Ein Fach mit naher Klausur, schwachen Punkten oder hoher Priorität kommt
 * öfter dran; warum, steht am Ende der Runde. Der Härtetest (core/haerte.js)
 * ist eine Spielart davon.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { heftLage, sicherVorEinerWoche, ZEITRAEUME } from "../core/fehler.js";
import { haerteZeit, klausurStapel } from "../core/haerte.js";
import { seitenFuer } from "../core/kartenseiten.js";
import { ausMehreren } from "../core/ueberfrage.js";
import { baueFragen, fachGewicht, UMFAENGE } from "../core/mischen.js";
import { ordnerZweig } from "../core/model.js";
import { punkteJeFach } from "../core/punkteseite.js";
import { useDaten } from "../core/store.jsx";
import { Dialog, MenuePunkt, Pillen } from "../ui/basis.jsx";
import { SchalterZeile, ZahlZeile } from "../ui/einstellungen/teile.jsx";
import Herkunft from "../ui/Herkunft.jsx";
import { useKurzmeldung } from "../ui/Kurzmeldung.jsx";
import { erstellenOeffnen, zurueckZu } from "../ui/wege.js";
import UebenEnde, { aufAnhieb, dieFalschen } from "../ui/ueben/Ende.jsx";
import Uebung, { NichtsZuUeben, Noch, Start, WahlZeile } from "../ui/ueben/Rahmen.jsx";
import { useReihe } from "../ui/ueben/reihe.js";
import Schreibfrage from "../ui/ueben/Schreibfrage.jsx";

const KUERZEL = [[["Enter"], "Prüfen, dann weiter"]];
const HAERTE = [
  ["zeit", "Auf Zeit", "Läuft die Uhr ab, gilt, was dasteht."],
  ["schwach", "Nur Schwaches", "Was schon danebenging oder gerade verblasst."],
  ["klausur", "Nur die nächste Klausur", "Je Fach die Stapel der Klausur, die zuerst kommt."],
];
/* Eine Runde quer durch gehört zu keinem Stapel, höchstens zu einem Fach. */
const woher = (aufgaben) => {
  const einzig = (was) => { const alle = new Set(aufgaben.map(was)); return alle.size === 1 ? [...alle][0] || null : null; };
  return { setId: einzig((a) => a.stapel?.id), subjectId: einzig((a) => a.stapel?.subjectId) };
};
const fragen = (n) => (n === 1 ? "Eine Frage" : n + " Fragen");

export default function Fragen({ bereichArt = "alles", bereichId = null, zeitraum = "alles", aufSchliessen }) {
  const { karten, zustaende, stapel, stapelVon, faecher, ordner, notenfaecher, reviews,
    einstellungen, uebungVerbuchen, sitzungMerken, karteAendern } = useDaten();
  const [melden, meldung] = useKurzmeldung();

  /* Aus dem Fehlerheft und bei „Vor einer Woche warst du dir sicher“ steht
     fest, was drankommt: genau diese Abfragen, alle, sofort. */
  const satz = useMemo(() => (bereichArt === "fehler"
    ? heftLage({ reviews, karten, zustaende, stapelVon, fach: bereichId, zeitraum: ZEITRAEUME[zeitraum] ? zeitraum : "alles", weg: einstellungen.heftWeg }).ueben
    : bereichArt === "nachpruefung" ? sicherVorEinerWoche(reviews, { karten, weg: einstellungen.heftWeg }).map((e) => e.schluessel) : null), []);
  const [umfang, setUmfang] = useState(satz ? satz.length : 20);
  const [gewichten, setGewichten] = useState(true);
  const alleHaerten = bereichArt === "haerte";
  const [haerte, setHaerte] = useState({ zeit: alleHaerten, schwach: alleHaerten, klausur: alleHaerten });
  const name = haerte.zeit || haerte.schwach || haerte.klausur ? "Härtetest" : "Schnellrunde";
  const [bereich, setBereich] = useState(satz ? { art: "fehler", id: null, schluessel: new Set(satz) }
    : { art: alleHaerten ? "alles" : bereichArt, id: bereichId });

  const punkte = useMemo(() => punkteJeFach(notenfaecher, faecher), [notenfaecher, faecher]);
  const punkteVon = useCallback((id) => punkte[id] ?? null, [punkte]);
  const zweig = useMemo(() => (bereich.art === "ordner" && bereich.id ? ordnerZweig(ordner, bereich.id) : null), [ordner, bereich]);
  const nurStapel = useMemo(() => (haerte.klausur ? klausurStapel(faecher, stapel, ordner) : null), [haerte.klausur, faecher, stapel, ordner]);
  const ziehen = (wieviele) => baueFragen({ karten, zustaende, stapelVon, faecherVon: () => faecher, punkteVon,
    umfang: wieviele, bereich, gewichten, ordnerZweigIds: zweig, nurSchwach: haerte.schwach, nurStapel });

  const [gezogen, setGezogen] = useState(null);
  const begonnen = useRef(0);
  const r = useReihe({
    verbuchen: (a, richtig) => uebungVerbuchen({ karte: a.karte, stapel: a.stapel, richtung: a.richtung, gewusst: richtig, antwortzeit: 0, modus: "fragen" }),
    amEnde: (b) => { if (b.versuche) sitzungMerken({ ...woher(r.aufgaben), modus: "fragen", gesamt: b.versuche, richtig: b.treffer, dauer: Date.now() - begonnen.current }); },
  });
  const losgehen = () => {
    const neu = ziehen(umfang);
    begonnen.current = Date.now();
    setGezogen(neu);
    r.beginnen(neu.aufgaben);
  };
  useEffect(() => { if (satz) losgehen(); }, []);

  const rahmen = { titel: name, aufSchliessen, kuerzel: KUERZEL };
  if (!r.laeuft) {
    if (satz) return null;
    if (!karten.length) return <NichtsZuUeben uebung={name} titel="Noch keine Karten." text="Gefragt wird quer durch deine Stapel."
      knopf="Stapel anlegen" tun={() => { zurueckZu("/"); setTimeout(erstellenOeffnen, 60); }} aufSchliessen={aufSchliessen} />;
    return <Einstellen {...{ rahmen, name, faecher, stapelVon, ordner, bereich, setBereich, umfang, setUmfang, gewichten, setGewichten, haerte, setHaerte, punkteVon }}
      vorrat={ziehen(0).vorrat} los={losgehen} />;
  }
  if (!gezogen.aufgaben.length) {
    return <NichtsZuUeben uebung={name} titel="Hier gibt es nichts zu fragen." text="Alle Karten sind ausgenommen oder inzwischen gelöscht."
      knopf={satz ? "Zurück" : "Etwas anderes wählen"} tun={() => (satz ? aufSchliessen() : r.verlassen())} aufSchliessen={aufSchliessen} />;
  }
  const b = r.bilanz;
  if (r.fertig) {
    const falsche = gezogen.aufgaben.filter((a) => b.falsch.includes(a.karte.id));
    return (
      <UebenEnde uebung={name} satz={aufAnhieb(b)} karten={b.karten} aufSchliessen={aufSchliessen}
        haupt={dieFalschen(b.falsch.length, () => r.beginnen(falsche))} zweit={{ name: satz ? "Alle noch einmal" : "Neue Fragen", tun: losgehen }}>
        {!satz && gezogen.beteiligt.length > 1 && (
          <div className="ueben-liste">
            {gezogen.beteiligt.map((f) => (
              <div key={f.fach.id} className="listenzeile">
                <span className="dehnen"><span className="zeile-name">{f.fach.name}</span>{f.gruende.length > 0 && <span className="zeile-unter">{f.gruende.join(", ")}</span>}</span>
                <span className="zeile-wert">{f.anzahl}</span>
              </div>
            ))}
          </div>
        )}
      </UebenEnde>
    );
  }

  const a = r.aufgabe, loesung = seitenFuer(a.karte, a.richtung).antwort;
  const ausnehmen = () => {
    const { karte } = a;
    r.ohneKarte(karte.id);
    karteAendern(karte.id, { nichtRelevant: true });
    melden("Die Karte kommt nicht mehr dran", { zurueck: () => karteAendern(karte.id, { nichtRelevant: false }) });
  };
  return (
    <>
      <Schreibfrage wo={a.schluessel} karte={a.karte} richtung={a.richtung} derStapel={a.stapel}
        rahmen={{ ...rahmen, balken: b.balken, rechts: <Noch zahl={b.noch} />, menue: <MenuePunkt symbol="kreuz" onClick={ausnehmen}>Kommt nicht dran</MenuePunkt> }}
        herkunft={ausMehreren(r.aufgaben.map((x) => x.karte)) && <Herkunft fach={a.fach} stapel={a.stapel} loesung={loesung} />} frist={haerte.zeit ? haerteZeit(loesung) : null}
        werten={r.werten} weiter={r.weiter} />
      {meldung}
    </>
  );
}

function Einstellen({ rahmen, name, faecher, stapelVon, ordner, bereich, setBereich, umfang, setUmfang, gewichten, setGewichten, haerte, setHaerte, punkteVon, vorrat, los }) {
  const [eigene, setEigene] = useState(false);
  const [gruende, setGruende] = useState(false);
  const orte = [{ wert: "alles", name: "Alles" }, ...faecher.map((f) => ({ wert: "fach:" + f.id, name: f.name }))];
  /* Von einem Stapel oder Ordner aus geöffnet: Der steht mit zur Wahl. */
  const [von] = useState(bereich);
  if (von.art === "stapel" || von.art === "ordner")
    orte.splice(1, 0, { wert: von.art + ":" + von.id, name: (von.art === "stapel" ? stapelVon(von.id)?.title : ordner.find((o) => o.id === von.id)?.name) || "Hier" });
  const wo = bereich.art === "alles" ? "alles" : bereich.art + ":" + bereich.id;
  const n = Math.min(umfang, vorrat);
  return (
    <Uebung {...rahmen} art="blatt">
      <Start titel={name} text="Quer durch deinen Stoff. Deine Termine bleiben, wie sie sind." los={los} gesperrt={!n} losText={n ? fragen(n) : "Nichts vorhanden"}>
        <WahlZeile name="Woraus" wahl={orte} wert={wo} setzen={(w) => { const [art, id = null] = w.split(":"); setBereich({ art, id }); }} />
        <h3 className="wahl-kopf">Wie viele Fragen</h3>
        <Pillen label="Wie viele Fragen" wert={eigene ? "eigene" : umfang} setzen={(w) => { setEigene(w === "eigene"); if (w !== "eigene") setUmfang(w); }}
          wahl={[...UMFAENGE.map((u) => ({ wert: u, name: String(u) })), { wert: "eigene", name: "Eigene" }]} />
        {eigene && <ZahlZeile name="Eigene Zahl" wert={umfang} setzen={setUmfang} von={1} bis={200} />}
        <h3 className="wahl-kopf">Welche Fragen</h3>
        <SchalterZeile name="Wichtiges öfter" unter="Nahe Klausuren, schwache Punkte und wichtige Fächer" an={gewichten} setzen={setGewichten} />
        {gewichten && faecher.length > 1 && (
          <button type="button" className="listenzeile" onClick={() => setGruende(true)}><span className="dehnen">Was gerade öfter kommt</span></button>)}
        {HAERTE.map(([k, titel, unter]) => <SchalterZeile key={k} name={titel} unter={unter} an={haerte[k]} setzen={(an) => setHaerte((h) => ({ ...h, [k]: an }))} />)}
      </Start>
      {gruende && (
        <Dialog titel="Was gerade öfter kommt" aufSchliessen={() => setGruende(false)}>
          {faecher.map((f) => {
            const g = fachGewicht(f, { punkte: punkteVon(f.id) });
            return (
              <div key={f.id} className="listenzeile">
                <span className="dehnen"><span className="zeile-name">{f.name}</span><span className="zeile-unter">{g.gruende.join(", ") || "Wie die anderen"}</span></span>
                <span className="zeile-wert">{g.gewicht.toFixed(1).replace(".", ",")} ×</span>
              </div>
            );
          })}
        </Dialog>
      )}
    </Uebung>
  );
}
