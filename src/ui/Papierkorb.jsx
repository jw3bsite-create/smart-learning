/*
 * Papierkorb: Gelöschtes bleibt sechzig Tage liegen und lässt sich zurückholen.
 * Danach räumt der Speicher es beim Start von selbst weg.
 *
 * Seit dem 28.11.2026 lässt sich Gelöschtes auch öffnen (Wunsch des
 * Nutzers): Ordner zeigen ihre Stapel, Stapel ihre gewohnte Ansicht ohne
 * Bearbeiten, Karten Vorder- und Rückseite. Wer dort lernen oder abrufen
 * will, wird einmal gefragt, ob der Stapel zurückkommen soll; „Nein“ läuft
 * als Probe, die nichts speichert (ui/KorbLauf.jsx).
 */

import React, { useEffect, useMemo, useState } from "react";
import { ZurueckKnopf, Symbol, Sinnbild, Knopf, Leer, Dialog, KLICKBAR } from "./basis.jsx";
import { zurueck as zurueckNach, gehe, ersetze } from "./wege.js";
import { MODI } from "../modes/modi.js";
import { useDaten } from "../core/store.jsx";
import { datumKurz, anzahl } from "../core/util.js";
import { stapelImKorb, ordnerImKorb } from "../core/papierkorb.js";
import { baueSitzung, aufgabeAusSchluessel } from "../core/warteschlange.js";
import { seitenFuer } from "../core/kartenseiten.js";
import { istRelevant, richtungenFuer } from "../core/model.js";
import { KONFIDENZ } from "../core/fsrs.js";
import { korb } from "./korbprobe.js";
import Formel, { Vorderseite } from "./Formel.jsx";

export default function Papierkorb({ art = null, kennung = null }) {
  const { papierkorbLesen, stapel } = useDaten();
  const [inhalt, setInhalt] = useState(null);

  const laden = () => papierkorbLesen().then(setInhalt);
  /* Neu gelesen auch, wenn sich der Bestand ändert (Zurückgeholtes). */
  useEffect(() => { laden(); }, [art, kennung, stapel]);

  if (!inhalt) return <div className="mitte"><div className="matt">Wird gelesen …</div></div>;
  if (art === "stapel") return <StapelAnsicht key={kennung} inhalt={inhalt} kennung={kennung} />;
  if (art === "ordner") return <OrdnerAnsicht inhalt={inhalt} kennung={kennung} laden={laden} />;
  return <Uebersicht inhalt={inhalt} laden={laden} />;
}

const Kopf = ({ titel, ersatz = "/papierkorb", children }) => (
  <div className="kopfzeile">
    <ZurueckKnopf onClick={() => zurueckNach(ersatz)} />
    <h1>{titel}</h1>
    {children && <div className="kopf-werkzeuge">{children}</div>}
  </div>
);

/* Eine Zeile mit Gelöschtem: Tippen öffnet, der Knopf holt zurück. */
function Zeile({ art, name, zusatz, rec, aufOeffnen, aufZurueck }) {
  return (
    <div {...KLICKBAR} className="karten-zeile korb-zeile" onClick={aufOeffnen}>
      <div className="seite reihe" style={{ gap: "var(--a-2)" }}>
        <Symbol name={art === "ordner" ? "ordner" : art === "stapel" ? "stapel" : "papier"} groesse={16} />
        <span>{name || "Ohne Titel"}</span>
      </div>
      <div className="seite klein matt">{zusatz}</div>
      <div className="werkzeuge">
        <span className="klein blass">{datumKurz(rec.updatedAt)}</span>
        {aufZurueck && (
          <Knopf art="klein" symbol="zurueckSetzen"
            onClick={(e) => { e.stopPropagation(); aufZurueck(); }}>
            Zurückholen
          </Knopf>
        )}
      </div>
    </div>
  );
}

/** Eine gelöschte Karte: Vorder- und Rückseite. */
function KartenBlatt({ karte, aufZurueck = null, aufSchliessen }) {
  const s = seitenFuer(karte, "td");
  return (
    <Dialog titel="Gelöschte Karte" aufSchliessen={aufSchliessen}
      fuss={<>
        <Knopf onClick={aufSchliessen}>Schließen</Knopf>
        {aufZurueck && <Knopf art="voll" symbol="zurueckSetzen" onClick={aufZurueck}>Zurückholen</Knopf>}
      </>}>
      <div className="klein matt">Vorderseite</div>
      <div className="korb-seite"><Formel text={s.frage || "—"} /></div>
      <div className="klein matt oben-12">Rückseite</div>
      <div className="korb-seite"><Formel text={s.antwort || "—"} /></div>
    </Dialog>
  );
}

function Uebersicht({ inhalt, laden }) {
  const { wiederherstellen, stapel } = useDaten();
  const [karte, setKarte] = useState(null);
  const leer = !inhalt.ordner.length && !inhalt.stapel.length && !inhalt.karten.length;
  const zurueckholen = async (art, id) => {
    await wiederherstellen(art, id);
    setKarte(null);
    laden();
  };

  return (
    <div className="mitte">
      <Kopf titel="Papierkorb" ersatz="/start" />
      {leer ? (
        <Leer symbol="papierkorb" titel="Nichts gelöscht"
          text="Gelöschtes bleibt hier sechzig Tage." />
      ) : (
        <div style={{ display: "grid", gap: "var(--a-2)", gridTemplateColumns: "minmax(0, 1fr)" }}>
          {inhalt.ordner.map((o) => (
            <Zeile key={o.id} art="ordner" name={o.name} zusatz="Ordner" rec={o}
              aufOeffnen={() => gehe("/papierkorb/ordner/" + o.id)}
              aufZurueck={() => zurueckholen("ordner", o.id)} />
          ))}
          {inhalt.stapel.map((s) => (
            <Zeile key={s.id} art="stapel" name={s.title} zusatz="Stapel" rec={s}
              aufOeffnen={() => gehe("/papierkorb/stapel/" + s.id)}
              aufZurueck={() => zurueckholen("stapel", s.id)} />
          ))}
          {inhalt.karten
            .filter((k) => !inhalt.stapel.some((s) => s.id === k.setId))
            .slice(0, 200)
            .map((k) => (
              <Zeile key={k.id} art="karte" name={k.term} rec={k}
                zusatz={"Karte aus „" + (stapel.find((s) => s.id === k.setId)?.title || "gelöschtem Stapel") + "“"}
                aufOeffnen={() => setKarte(k)} aufZurueck={() => zurueckholen("karte", k.id)} />
            ))}
        </div>
      )}
      {!leer && (
        <p className="klein blass oben-16">
          {anzahl(inhalt.karten.length, "gelöschte Karte", "gelöschte Karten")} insgesamt.
          Karten aus gelöschten Stapeln kommen mit dem Stapel zurück.
        </p>
      )}
      {karte && (
        <KartenBlatt karte={karte} aufSchliessen={() => setKarte(null)}
          aufZurueck={() => zurueckholen("karte", karte.id)} />
      )}
    </div>
  );
}

function Verschwunden() {
  return (
    <div className="mitte">
      <Kopf titel="Papierkorb" />
      <Leer symbol="papierkorb" titel="Nicht mehr im Papierkorb" text="">
        <Knopf art="voll" onClick={() => ersetze("/papierkorb")}>Zum Papierkorb</Knopf>
      </Leer>
    </div>
  );
}

function OrdnerAnsicht({ inhalt, kennung, laden }) {
  const { wiederherstellen } = useDaten();
  const o = ordnerImKorb(inhalt, kennung);
  if (!o) return <Verschwunden />;
  const ordnerZurueck = async () => {
    await wiederherstellen("ordner", kennung);
    ersetze("/ordner/" + kennung);
  };
  return (
    <div className="mitte">
      <Kopf titel={o.ordner.name || "Ordner"}>
        <Knopf art="voll" symbol="zurueckSetzen" onClick={ordnerZurueck}>Ordner zurückholen</Knopf>
      </Kopf>
      <p className="klein matt">Im Papierkorb seit {datumKurz(o.ordner.updatedAt)}.</p>
      {!o.unterordner.length && !o.stapel.length ? (
        <Leer symbol="ordner" titel="Der Ordner war leer" text="" />
      ) : (
        <div style={{ display: "grid", gap: "var(--a-2)", gridTemplateColumns: "minmax(0, 1fr)" }}>
          {o.unterordner.map((u) => (
            <Zeile key={u.id} art="ordner" name={u.name} zusatz="Ordner" rec={u}
              aufOeffnen={() => gehe("/papierkorb/ordner/" + u.id)} />
          ))}
          {o.stapel.map((s) => (
            <Zeile key={s.id} art="stapel" name={s.title} zusatz="Stapel" rec={s}
              aufOeffnen={() => gehe("/papierkorb/stapel/" + s.id)}
              aufZurueck={async () => { await wiederherstellen("stapel", s.id); laden(); }} />
          ))}
        </div>
      )}
    </div>
  );
}

const STUFEN = [
  [KONFIDENZ.SICHER, "Sicher", "haken", "var(--gruen)"],
  [KONFIDENZ.UNSICHER, "Unsicher", "auge", "var(--gelb)"],
  [KONFIDENZ.KEINE_AHNUNG, "Keine Ahnung", "kreuz", "var(--rot)"],
];

/* Die gewohnte Stapelansicht, nur ohne Bearbeiten. */
function StapelAnsicht({ inhalt, kennung }) {
  const { wiederherstellen, zustaende, faecher, fachVon } = useDaten();
  const gefunden = useMemo(() => stapelImKorb(inhalt, kennung), [inhalt, kennung]);
  const [frage, setFrage] = useState(null);      // wohin, sobald beantwortet
  const [karte, setKarte] = useState(null);
  const fach = gefunden ? fachVon(gefunden.stapel.subjectId) : null;

  /* Die erste Frage, wie oben im Stapel: aus dem Plan; steht nichts an, die
     erste Karte. */
  const aufgabe = useMemo(() => {
    if (!gefunden || !fach) return null;
    const s = { ...gefunden.stapel, ruht: null };
    const karten = gefunden.karten.map((k) => ({ ...k, deleted: false })).filter(istRelevant);
    const stapelVon = (id) => (id === kennung ? s : null);
    const sitzung = baueSitzung({ karten, zustaende, fach, stapelVon, faecherVon: () => faecher, umfang: 1 });
    return sitzung.aufgaben[0]
      || (karten[0] ? aufgabeAusSchluessel(karten[0].id + ":" + (richtungenFuer(karten[0], s)[0] || "td"), { karten, zustaende, stapelVon }) : null);
  }, [gefunden, fach]);

  if (!gefunden) return <Verschwunden />;
  const { stapel, karten } = gefunden;
  const seiten = aufgabe ? seitenFuer(aufgabe.karte, aufgabe.richtung) : null;

  /* Wohin es nach dem Zurückholen geht — der echte Weg zum selben Ziel. */
  const echterWeg = (ziel) => (ziel.startsWith("abrufen")
    ? "/abrufen/" + stapel.subjectId + "/stapel/" + kennung + ziel.slice("abrufen".length)
    : "/stapel/" + kennung + (ziel ? "/" + ziel : ""));
  const probeWeg = (ziel) => "/papierkorb/stapel/" + kennung + "/" + ziel;

  /* Einmal fragen; nach „Nein“ geht es ohne Rückfrage weiter. */
  const wollen = (ziel) => (korb.erlaubt.has(kennung) ? gehe(probeWeg(ziel)) : setFrage(ziel));
  const zurueckholen = async (ziel = "") => {
    setFrage(null);
    await wiederherstellen("stapel", kennung);
    ersetze(echterWeg(ziel));
  };

  return (
    <div className="mitte">
      <Kopf titel={stapel.title || "Ohne Titel"}>
        <Knopf art="voll" symbol="zurueckSetzen" onClick={() => zurueckholen()}>Zurückholen</Knopf>
      </Kopf>
      <p className="klein matt">
        Im Papierkorb seit {datumKurz(stapel.updatedAt)} · {anzahl(karten.length, "Karte", "Karten")}
      </p>
      {stapel.description && <p className="matt">{stapel.description}</p>}

      {karten.length === 0 ? <Leer titel="Keine Karten" text="" /> : (
        <>
          {aufgabe && (
            <div className="kachel abruf-einstieg">
              <div className="reihe unten-8" style={{ gap: "var(--a-2)" }}>
                <Sinnbild name="blitz" ton="blau" />
                <span className="dehnen klein matt">Wie sicher bist du dir?</span>
              </div>
              <div className="korb-frage">
                <div className="frage-text"><Formel text={seiten.frage || "…"} /></div>
              </div>
              <div className="korb-stufen">
                {STUFEN.map(([wert, name, symbol, farbe]) => (
                  <button key={wert} type="button" className="antwort"
                    onClick={() => wollen("abrufen/start/" + encodeURIComponent(aufgabe.schluessel) + "/" + wert)}>
                    <Symbol name={symbol} groesse={17} style={{ color: farbe }} />
                    <span>{name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="modus-raster unten-24">
            {MODI.map((m) => (
              <Knopf key={m.id} title={m.text} onClick={() => wollen(m.id)}>
                <Sinnbild name={m.symbol} ton={m.ton} />{m.name}
              </Knopf>
            ))}
          </div>

          <div style={{ display: "grid", gap: "var(--a-2)", gridTemplateColumns: "minmax(0, 1fr)" }}>
            {karten.map((k) => (
              <button key={k.id} type="button" className="listenzeile korb-karte" onClick={() => setKarte(k)}>
                <span className="dehnen eine-zeile"><Vorderseite karte={k} ersatz="—" /></span>
                <span className="dehnen eine-zeile matt"><Formel text={k.definition || ""} /></span>
              </button>
            ))}
          </div>
        </>
      )}

      {karte && <KartenBlatt karte={karte} aufSchliessen={() => setKarte(null)} />}
      {frage !== null && (
        <Dialog titel="Stapel zurückholen?" aufSchliessen={() => setFrage(null)}
          fuss={<>
            <Knopf onClick={() => { korb.erlaubt.add(kennung); setFrage(null); gehe(probeWeg(frage)); }}>
              Nein, trotzdem weiter
            </Knopf>
            <Knopf art="voll" symbol="zurueckSetzen" onClick={() => zurueckholen(frage)}>Zurückholen</Knopf>
          </>}>
          <p style={{ marginTop: 0 }}>
            „{stapel.title || "Ohne Titel"}“ liegt im Papierkorb.
          </p>
          <p className="matt" style={{ marginBottom: 0 }}>
            Ohne Zurückholen kannst du weitermachen, aber nichts wird gespeichert: kein Lernstand,
            keine Strähne, keine Statistik.
          </p>
        </Dialog>
      )}
    </div>
  );
}
