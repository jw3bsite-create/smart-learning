/*
 * Punkte der Kursstufe.
 *
 * Vier Halbjahre, je Halbjahr die Fächer, je Fach die einzelnen Leistungen —
 * schriftlich, mündlich, praktisch, jede mit eigenem Gewicht.
 *
 * Warum das in einer Lern-App steht: Der Lernstand sagt, wie gut eine Karte
 * sitzt; die Punkte sagen, ob das Lernen ankommt. Nebeneinander sieht man,
 * was man an keiner der beiden Zahlen allein sieht — dass ein Fach fleißig
 * geübt wird und trotzdem abrutscht, oder dass das Fach ohne eine einzige
 * Karte am besten läuft.
 */

import { ZurueckKnopf } from "./basis.jsx";
import { zurueck as zurueckNach } from "../App.jsx";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDaten } from "../core/store.jsx";
import {
  HALBJAHRE, ARTEN, ART_IDS, PUNKTE_MAX,
  fachPunkte, halbjahrSchnitt, uebersicht, verlaufVon,
  faecherIm, punkteText, noteText, punkteStufe,
  sortenVon, neueSorte, gewichtVon, leistungsName, naechsteArbeit, halbjahrBedarf, halbjahrZiel, ausstehendVon, zahlZeigen, uebernahmeVorschlaege, klammerWirkung, zaehltMit,
  punkteAnzeige, PUNKTE_ANZEIGEN,
  VERHAELTNISSE, verhaeltnisText, hatEigeneGewichte, verhaeltnisAus, gewichteAusVerhaeltnis,
} from "../core/noten.js";
import { SymbolKnopf, Knopf, Leer, Dialog, Rueckfrage, HilfeLink, Menue, MenuePunkt, KLICKBAR } from "./basis.jsx";
import ZahlFeld from "./ZahlFeld.jsx";
import { AbiZiel, HalbjahrZiel, useZiele, laufendesHalbjahr } from "./Ziele.jsx";
import { ProbeAnbieter, useProbe, useNotenfaecher, ProbeHinweis } from "./Probe.jsx";
import { anzahl } from "../core/util.js";

/* ----------------------------- Kleinteile ------------------------------ */

const STUFEN_FARBE = {
  gut: "var(--gruen)",
  solide: "var(--akzent-text)",
  wacklig: "var(--gelb)",
  schlecht: "var(--rot)",
  leer: "var(--schrift-blass)",
};

/** Eine Punktzahl, in der Farbe ihrer Lage; `genau` klein daneben. */
function Punkte({ wert, gross = false, genau = null }) {
  const farbe = STUFEN_FARBE[punkteStufe(wert)];
  return (
    <span style={{
      color: farbe, fontFamily: "var(--schrift-karten)",
      fontSize: gross ? 26 : 17, fontWeight: 600, whiteSpace: "nowrap",
    }}>
      {punkteText(wert)}
      <span className="klein blass" style={{ fontWeight: 400 }}>
        {wert === null ? "" : " P"}
        {genau !== null && wert !== null && " · genau " + punkteText(genau)}
      </span>
    </span>
  );
}

/** Die Punkte eines Fachs, so wie eingestellt (Zeugnis, genau oder beides). */
function FachPunkte({ stand, gross = false }) {
  const { einstellungen } = useDaten();
  const { haupt, neben } = punkteAnzeige(stand, einstellungen.punkteAnzeige || "beide");
  return <Punkte wert={haupt} genau={neben} gross={gross} />;
}

/* Ein Schnitt in der eingestellten Anzeige: aus Zeugnispunkten, aus den
   genauen Fachschnitten, oder beides (Wunsch des Nutzers, 3.12.2026).
   Kein Hook: Die Seite ruft es auch nach ihrem frühen Rücksprung. */
const schnittAnzeige = (einstellungen) => (punkte, genau) =>
  punkteAnzeige({ punkte, genau }, einstellungen.punkteAnzeige || "beide");


/* ------------------------- Ein Fach im Halbjahr ------------------------- */

/**
 * Was das Fach fürs Halbjahresziel braucht: ohne Note den Ausgleich, den das
 * Halbjahr verlangt; mit Note die Punktzahl der nächsten Klassenarbeit.
 */
function Bedarf({ notenfach, ziel, offeneBrauchen }) {
  if (ziel === null || ziel === undefined) return null;
  const stand = fachPunkte(notenfach);
  if (stand.punkte === null) {
    if (offeneBrauchen === null || offeneBrauchen === undefined) return null;
    return (
      <span className="bedarf">
        {offeneBrauchen > PUNKTE_MAX ? "15 P reichen hier nicht ganz"
          : offeneBrauchen <= 0 ? "Ziel auch ohne dieses Fach"
            : "braucht etwa " + punkteText(Math.ceil(offeneBrauchen * 2) / 2) + " P"}
      </span>
    );
  }
  const n = naechsteArbeit(notenfach, ziel);
  if (!n) return null;
  if (n.sicher || stand.punkte >= ziel) return <span className="bedarf gut">auf Kurs</span>;
  /* „Nicht mehr erreichbar“ steht einmal oben über der Liste (17.12.2026). */
  if (n.unerreichbar) return null;
  return <span className="bedarf">{n.anzahl > 1 ? "nächste " + n.anzahl + "×" : "nächste"} {n.name}: {n.anzahl > 1 ? "je " : ""}{n.punkte} P</span>;
}

function FachZeile({ notenfach, aufOeffnen, ziel = null, offeneBrauchen = null, halbjahrFaecher = [] }) {
  const stand = fachPunkte(notenfach);
  const klammer = Boolean(notenfach.eingeklammert);
  const wirkung = klammer ? klammerWirkung(halbjahrFaecher, notenfach) : null;
  /* Eine Zeile (17.12.2026): links Name und was zählt, rechts die Punkte. */
  return (
    <div {...KLICKBAR} className={"listenzeile noten-zeile" + (klammer ? " eingeklammert" : "")}
      onClick={aufOeffnen}>
      <div className="dehnen">
        <span className="zeile-name">
          {notenfach.fach || "Ohne Namen"}
          {stand.vonHand !== null && <> <span className="marke klein" title="Von Hand gesetzt: sticht die Rechnung">Zeugnis</span></>}
          {klammer && <> <span className="marke lila klein" title="Zählt in keinem Schnitt mit">eingeklammert</span></>}
        </span>
        <span className="zeile-unter klein blass">
          {ART_IDS.filter((a) => stand.proArt[a] !== null)
            .map((a) => ARTEN[a].name + " " + punkteText(stand.proArt[a])).join(", ")}
          {stand.anzahl === 0 && "noch keine Leistung eingetragen"}
          {!klammer && <> <Bedarf notenfach={notenfach} ziel={ziel} offeneBrauchen={offeneBrauchen} /></>}
        </span>
        {/* Was es mitgezählt bewirkte (eingeklammert, 1.12.2026). */}
        {wirkung && wirkung.differenz !== null && (
          <span className="zeile-unter klein" style={{ color: "var(--ton-lila)" }}>
            Mitgezählt: Halbjahresschnitt {punkteText(wirkung.mit)} statt {punkteText(wirkung.ohne)}
            {" "}({wirkung.differenz >= 0 ? "+" : "−"}{zahlZeigen(Math.abs(Math.round(wirkung.differenz * 100) / 100))})
          </span>
        )}
      </div>
      <span className={"noten-zahl" + (klammer ? " punkte-klammer" : "")}><FachPunkte stand={stand} /></span>
    </div>
  );
}

/* --------------------------- Eine Leistung ----------------------------- */

/**
 * Eine Leistung. Frisch eingetragen steht sie gleich offen, mit dem Finger
 * im Punktefeld. Die Sorte (Klassenarbeit, Test …) bringt das Gewicht mit;
 * nur ohne Sorte gibt es ein eigenes Gewichtsfeld. Die Bezeichnung zählt
 * sich selbst durch, solange man keine eigene einträgt.
 */
function LeistungZeile({ notenfach, leistung, anfangsOffen = false, aufAendern, aufLoeschen }) {
  const [offen, setOffen] = useState(anfangsOffen);
  /* Die Zeile erscheint oft, bevor sie als neu markiert ist — dann erst jetzt öffnen. */
  const zeile = useRef(null);
  useEffect(() => {
    if (!anfangsOffen) return;
    setOffen(true);
    requestAnimationFrame(() => zeile.current?.scrollIntoView?.({ block: "center", behavior: "smooth" }));
  }, [anfangsOffen]);
  const sorten = sortenVon(notenfach);
  const passend = sorten.filter((x) => x.art === leistung.art);
  const sorte = sorten.find((x) => x.id === leistung.sorte) || null;
  const gewicht = gewichtVon(leistung, sorten);
  const name = leistungsName(notenfach, leistung);
  const vorschlag = leistungsName(notenfach, { ...leistung, was: "" });

  return (
    <div ref={zeile} className="karten-zeile" style={{ display: "block", padding: "var(--a-3) var(--a-4)" }}>
      <div className="reihe" onClick={() => setOffen((w) => !w)} style={{ cursor: "pointer" }}>
        <span className="marke">{ARTEN[leistung.art]?.kurz || "?"}</span>
        {leistung.probe && <span className="marke gelb" title="Nur zum Ausprobieren">Probe</span>}
        <div className="dehnen klein">
          {name}
          {gewicht !== 1 && <span className="blass"> · Gewicht {zahlZeigen(gewicht)}</span>}
        </div>
        {leistung.punkte === null || leistung.punkte === undefined
          ? <span className="klein blass">offen</span>
          : <Punkte wert={leistung.punkte} />}
        <SymbolKnopf symbol={offen ? "haken" : "stift"} titel={offen ? "Fertig" : "Ändern"} art="leer klein"
          onClick={(e) => { e.stopPropagation(); setOffen((w) => !w); }} />
        <SymbolKnopf symbol="muell" titel="Entfernen" art="leer klein"
          onClick={(e) => { e.stopPropagation(); aufLoeschen(); }} />
      </div>
      {offen && (
        <div className="oben-12">
          <div className="reihe umbruch unten-12" style={{ gap: "var(--a-2)" }}>
            {passend.map((x) => (
              <button key={x.id} type="button"
                className={"knopf klein" + (sorte?.id === x.id ? " voll" : "")}
                onClick={() => aufAendern({ sorte: x.id, gewicht: x.gewicht })}>
                {x.name || "Ohne Namen"}
                <span style={{ opacity: 0.7 }}> · {zahlZeigen(x.gewicht)}</span>
              </button>
            ))}
            <button type="button" className={"knopf klein" + (!sorte ? " voll" : "")}
              onClick={() => aufAendern({ sorte: null })}>
              {passend.length ? "Andere" : ARTEN[leistung.art]?.name}
            </button>
          </div>
          <div className="gitter" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
            <label className="beschriftung">Punkte (0–15)
              <ZahlFeld wert={leistung.punkte} min={0} max={PUNKTE_MAX} leerErlaubt
                placeholder="—" autoFocus={anfangsOffen}
                aufAendern={(p) => aufAendern({ punkte: p })} />
            </label>
            {!sorte && (
              <label className="beschriftung">Gewicht
                <ZahlFeld wert={leistung.gewicht} min={0}
                  aufAendern={(g) => aufAendern({ gewicht: g })} />
              </label>
            )}
            <label className="beschriftung">Bezeichnung
              <input className="feld" value={leistung.was} placeholder={vorschlag}
                onChange={(e) => aufAendern({ was: e.target.value })} />
            </label>
            <label className="beschriftung">Art
              <select className="feld" value={leistung.art}
                onChange={(e) => {
                  const art = e.target.value;
                  const erste = sorten.find((x) => x.art === art);
                  aufAendern(erste ? { art, sorte: erste.id, gewicht: erste.gewicht } : { art, sorte: null });
                }}>
                {ART_IDS.map((a) => <option key={a} value={a}>{ARTEN[a].name}</option>)}
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------- Klassenarbeit, Test & Co. ------------------------ */

/**
 * Die Sorten eines Fachs mit ihren Gewichten. Ein geändertes Gewicht wirkt
 * auf alle Leistungen dieser Sorte. Wird eine Sorte gelöscht, behalten ihre
 * Leistungen Gewicht und Namen.
 */
function SortenTeil({ notenfach }) {
  const { notenfaecher, notenfachAendern } = useDaten();
  const [verteilt, setVerteilt] = useState(null);
  const sorten = sortenVon(notenfach);
  const andere = faecherIm(notenfaecher, notenfach.halbjahr).filter((f) => f.id !== notenfach.id);

  const setzen = (neu) => notenfachAendern(notenfach.id, { sorten: neu });
  const aendern = (sid, aend) => setzen(sorten.map((x) => (x.id === sid ? { ...x, ...aend } : x)));
  const loeschen = (sid) => {
    const weg = sorten.find((x) => x.id === sid);
    notenfachAendern(notenfach.id, {
      sorten: sorten.filter((x) => x.id !== sid),
      leistungen: (notenfach.leistungen || []).map((l) => (l.sorte === sid
        ? { ...l, sorte: null, gewicht: weg.gewicht, was: leistungsName(notenfach, l) }
        : l)),
    });
  };
  const fuerAlle = async () => {
    for (const f of andere) await notenfachAendern(f.id, { sorten: sorten.map((x) => ({ ...x })) });
    setVerteilt(andere.length);
  };

  return (
    <>
      <h3 className="unten-4">Klassenarbeit, Test &amp; Co. <HilfeLink frage="sorten" /></h3>
      <p className="klein matt oben-0 erklaerung">
        Jede Sorte hat ein Gewicht innerhalb ihrer Art. Klassenarbeit 1 und
        Test 0,5 heißt: Zwei Tests zählen so viel wie eine Klassenarbeit.
        Ändern wirkt auf alle Leistungen dieser Sorte.
      </p>
      {ART_IDS.map((art) => {
        const eigene = sorten.filter((x) => x.art === art);
        return (
          <div key={art} className="unten-12">
            <div className="reihe unten-4">
              <span className="dehnen klein matt">{ARTEN[art].name}</span>
              {eigene.length > 0 && <span className="klein blass" style={{ width: 76 }}>Gewicht</span>}
              <SymbolKnopf symbol="plus" titel={"Sorte für " + ARTEN[art].name} art="leer klein"
                onClick={() => setzen([...sorten, neueSorte({ art })])} />
            </div>
            <div style={{ display: "grid", gap: "var(--a-2)" }}>
              {eigene.map((x) => (
                <div key={x.id} className="reihe" style={{ gap: "var(--a-2)" }}>
                  <input className="feld dehnen" style={{ minWidth: 0 }} value={x.name}
                    placeholder="z. B. GFS" aria-label="Name der Sorte"
                    onChange={(e) => aendern(x.id, { name: e.target.value })} />
                  <div style={{ flex: "0 0 76px" }}>
                    <ZahlFeld wert={x.gewicht} min={0} aria-label={"Gewicht " + (x.name || "der Sorte")}
                      aufAendern={(g) => aendern(x.id, { gewicht: g })} />
                  </div>
                  <SymbolKnopf symbol="muell" titel="Sorte entfernen" art="leer klein"
                    onClick={() => loeschen(x.id)} />
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <div className="reihe umbruch unten-24" style={{ gap: "var(--a-2)" }}>
        {andere.length > 0 && (
          <Knopf art="klein leer" onClick={fuerAlle}>
            {verteilt !== null ? "Für " + anzahl(verteilt, "Fach", "Fächer") + " übernommen"
              : "Für alle Fächer dieses Halbjahres übernehmen"}
          </Knopf>
        )}
      </div>
    </>
  );
}

/* --------------------------- Ein Fach im Ganzen ------------------------- */

function FachAnsicht({ notenfach, aufSchliessen }) {
  const {
    faecher, notenfachAendern, notenfachLoeschen, einstellungen,
    leistungAnlegen: echtAnlegen, leistungAendern: echtAendern, leistungLoeschen: echtLoeschen,
  } = useDaten();
  const notenfaecher = useNotenfaecher();
  /* Im Probe-Modus landet Neues als Probe; Probenoten ändert und löscht der
     Probe-Modus, echte Noten bleiben echt. */
  const probe = useProbe();
  const leistungAnlegen = (fid, angaben) => (probe?.aktiv ? probe.anlegen(fid, angaben) : echtAnlegen(fid, angaben));
  const istProbe = (lid) => (notenfach.leistungen || []).some((l) => l.id === lid && l.probe);
  const leistungAendern = (fid, lid, aend) => (istProbe(lid) ? probe.aendern(fid, lid, aend) : echtAendern(fid, lid, aend));
  const leistungLoeschen = (fid, lid) => (istProbe(lid) ? probe.loeschen(fid, lid) : echtLoeschen(fid, lid));
  const [loeschen, setLoeschen] = useState(false);
  const [neu, setNeu] = useState(null);

  /* Neu eintragen: mit der ersten passenden Sorte (schriftlich also
     Klassenarbeit), ohne Punkte, und gleich offen zum Eintippen. */
  const eintragen = async (art) => {
    const erste = sortenVon(notenfach).find((x) => x.art === art);
    const l = await leistungAnlegen(notenfach.id, erste ? { art, sorte: erste.id, gewicht: erste.gewicht } : { art });
    setNeu(l.id);
  };

  const stand = fachPunkte(notenfach);
  const verlauf = useMemo(
    () => verlaufVon(notenfaecher, notenfach.fach), [notenfaecher, notenfach.fach]);
  const halbjahr = HALBJAHRE.find((h) => h.id === notenfach.halbjahr);

  return (
    <div className="mitte">
      <div className="kopfzeile">
        <ZurueckKnopf onClick={aufSchliessen} />
        <div className="dehnen">
          <h1 className="unten-4">{notenfach.fach}</h1>
          <div className="klein matt">{halbjahr?.name}</div>
        </div>
        <FachPunkte stand={stand} gross />
      </div>

      <ProbeHinweis />

      {/* Einklammern (1.12.2026): Note sichtbar, aber in keinem Schnitt. */}
      <div className={"zahl-kachel unten-24" + (notenfach.eingeklammert ? " eingeklammert" : "")}>
        <label className="schalter">
          <input type="checkbox" checked={Boolean(notenfach.eingeklammert)}
            onChange={(e) => notenfachAendern(notenfach.id, { eingeklammert: e.target.checked })} />
          <span>Einklammern
            <span className="klein blass" style={{ display: "block" }}>
              Die Punkte zählen in keinem Schnitt und keinem Ziel mit, etwa solange offen ist, ob
              die Note eingebracht wird. Angezeigt wird, was sie mitgezählt bewirkte.
            </span>
          </span>
        </label>
      </div>

      {/* ------------------------- Der Verlauf --------------------------- */}
      {verlauf.some((v) => v.punkte !== null) && (
        <div className="zahl-kachel unten-24">
          <div className="klein matt unten-12">
            Dieses Fach über die Halbjahre
          </div>
          <div className="reihe" style={{ gap: "var(--a-4)", flexWrap: "wrap" }}>
            {verlauf.map((v) => (
              <div key={v.halbjahr} style={{ minWidth: 74 }}>
                <div className="klein blass">{v.halbjahr}</div>
                <FachPunkte stand={v} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ------------------------- Die Leistungen ------------------------ */}
      {ART_IDS.map((art) => {
        const eigene = (notenfach.leistungen || []).filter((l) => l.art === art);
        return (
          <div className="unten-24" key={art}>
            <div className="reihe unten-8">
              <h3 className="dehnen">{ARTEN[art].name}</h3>
              {stand.proArt[art] !== null && <Punkte wert={stand.proArt[art]} />}
              <Knopf art="klein" symbol="plus" onClick={() => eintragen(art)}>
                Eintragen
              </Knopf>
            </div>
            {eigene.length === 0 ? (
              <div className="klein blass">Nichts eingetragen.</div>
            ) : (
              <div style={{ display: "grid", gap: "var(--a-2)" }}>
                {eigene.map((l) => (
                  <LeistungZeile key={l.id} leistung={l} notenfach={notenfach}
                    anfangsOffen={l.id === neu}
                    aufAendern={(aend) => leistungAendern(notenfach.id, l.id, aend)}
                    aufLoeschen={() => leistungLoeschen(notenfach.id, l.id)} />
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Noch ausstehend (26.11.2026): wie viele Leistungen in diesem Fach
          noch kommen — dann rechnen verschenkte Punkte und „nächste Arbeit“
          damit, statt anzunehmen, das Fach stehe schon fest. */}
      {(() => {
        const aus = ausstehendVon(notenfach);
        const sorten = sortenVon(notenfach);
        return (
          <div className="unten-24">
            <h3 className="unten-4">Noch ausstehend <HilfeLink frage="ziele" /></h3>
            <div className="reihe umbruch" style={{ gap: "var(--a-2)" }}>
              <div style={{ width: 80 }}>
                <ZahlFeld wert={aus.anzahl} min={0} max={20} aria-label="Anzahl ausstehender Leistungen"
                  aufAendern={(x) => notenfachAendern(notenfach.id, {
                    ausstehend: { anzahl: Math.round(x), sorte: aus.sorte?.id || null } })} />
              </div>
              <select className="feld" style={{ width: "auto" }} value={aus.sorte?.id || ""}
                aria-label="Welche Sorte"
                onChange={(e) => notenfachAendern(notenfach.id, {
                  ausstehend: { anzahl: aus.anzahl, sorte: e.target.value || null } })}>
                {sorten.map((x) => <option key={x.id} value={x.id}>{x.name || "Ohne Namen"}</option>)}
              </select>
            </div>
            <p className="klein blass oben-4 erklaerung">
              Zum Beispiel 2 Klassenarbeiten oder 1 GFS, die noch kommen. Null heißt: Das Fach steht so, wie es eingetragen ist.
            </p>
          </div>
        );
      })()}

      <SortenTeil notenfach={notenfach} />

      {/* -------------------------- Gewichtung --------------------------- */}
      <h3 className="unten-4">Schriftlich zu mündlich <HilfeLink frage="punkte-schnitt" /></h3>
      {(() => {
        const vorgabe = einstellungen.notenVerhaeltnis ?? null;
        const eigen = hatEigeneGewichte(notenfach);
        const prozent = eigen ? verhaeltnisAus(notenfach.artGewicht) : null;
        const setze = (p) => notenfachAendern(notenfach.id, {
          artGewicht: gewichteAusVerhaeltnis(p), artGewichtEigen: true });
        return (
          <>
            <div className="reihe umbruch" style={{ gap: "var(--a-2)" }} role="group"
              aria-label="Schriftlich zu mündlich in diesem Fach">
              <button type="button" aria-pressed={!eigen}
                className={"knopf klein" + (!eigen ? " gewaehlt" : "")}
                onClick={() => notenfachAendern(notenfach.id, {
                  artGewicht: { schriftlich: 1, muendlich: 1, praktisch: 1 }, artGewichtEigen: false })}>
                Wie alle Fächer
              </button>
              {VERHAELTNISSE.map((v) => {
                const an = prozent !== null && Math.abs(prozent - v.prozent) < 0.5;
                return (
                  <button key={v.name} type="button" aria-pressed={an}
                    className={"knopf klein" + (an ? " gewaehlt" : "")}
                    onClick={() => setze(v.prozent)}>{v.name}</button>
                );
              })}
            </div>
            <div className="reihe oben-8" style={{ gap: "var(--a-2)" }}>
              <span className="klein matt">Schriftlich in Prozent</span>
              <div style={{ width: 80 }}>
                <ZahlFeld wert={prozent === null ? null : Math.round(prozent)} min={0} max={100} leerErlaubt
                  placeholder="—" aria-label="Anteil schriftlich in diesem Fach"
                  aufAendern={(p) => (p === null ? null : setze(p))} />
              </div>
            </div>
            <p className="klein matt oben-8">
              {!eigen
                ? (vorgabe === null ? "Zählt wie alle Fächer: alle Arten gleich."
                  : "Zählt wie alle Fächer: " + verhaeltnisText(vorgabe) + ".")
                : prozent !== null
                  ? "Dieses Fach zählt schriftlich zu mündlich " + verhaeltnisText(prozent) + "."
                  : "Dieses Fach hat eigene Gewichte je Art."}
            </p>
          </>
        );
      })()}
      <details className="oben-8 unten-24">
        <summary className="klein matt" style={{ cursor: "pointer" }}>Genauer, je Art</summary>
        <p className="klein matt oben-8 erklaerung">
          Erst wird je Art gemittelt, dann werden die Arten nach diesen Zahlen
          zusammengefasst. Hier lässt sich auch praktisch anders gewichten als
          mündlich. Eine Art ohne Leistungen zählt nicht mit.
        </p>
        <div className="reihe umbruch">
          {ART_IDS.map((art) => (
            <label key={art} className="beschriftung" style={{ minWidth: 110 }}>
              {ARTEN[art].name}
              <ZahlFeld wert={Math.round((notenfach.artGewicht?.[art] ?? 1) * 100) / 100} min={0}
                aufAendern={(g) => notenfachAendern(notenfach.id, {
                  artGewicht: { ...notenfach.artGewicht, [art]: g }, artGewichtEigen: true,
                })} />
            </label>
          ))}
        </div>
      </details>

      {/* ------------------------- Zeugnispunkte ------------------------- */}
      <h3 className="unten-4">Punkte auf dem Zeugnis</h3>
      <p className="klein matt oben-0 erklaerung">
        Steht hier eine Zahl, gilt sie statt der Rechnung, am Ende zählt, was
        der Lehrer eingetragen hat, nicht was wir uns ausgerechnet haben.
        {stand.gerechnet !== null && (
          <> Gerechnet wären es <strong>{punkteText(stand.gerechnet)}</strong>.</>
        )}
      </p>
      <div className="reihe unten-24">
        <div style={{ width: 120 }}>
          <ZahlFeld wert={notenfach.endpunkte ?? null} min={0} max={PUNKTE_MAX} leerErlaubt
            placeholder="—"
            aufAendern={(p) => notenfachAendern(notenfach.id, { endpunkte: p })} />
        </div>
        {notenfach.endpunkte !== null && notenfach.endpunkte !== undefined && (
          <Knopf art="klein leer"
            onClick={() => notenfachAendern(notenfach.id, { endpunkte: null })}>
            Wieder rechnen lassen
          </Knopf>
        )}
      </div>

      {/* ------------------------- Lernfach dazu ------------------------- */}
      {faecher.length > 0 && (
        <>
          <h3 className="unten-4">Zugehöriges Lernfach</h3>
          <p className="klein matt oben-0 erklaerung">
            Verknüpft, erscheinen die Punkte auch beim Fortschritt neben dem
            Lernstand, dort sieht man, ob das Üben ankommt.
          </p>
          <select className="feld" style={{ maxWidth: 320, marginBottom: "var(--a-5)" }}
            value={notenfach.subjectId || ""}
            onChange={(e) => notenfachAendern(notenfach.id,
              { subjectId: e.target.value || null })}>
            <option value="">(keines)</option>
            {faecher.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </>
      )}

      <div className="reihe">
        <Knopf symbol="muell" onClick={() => setLoeschen(true)}>Fach entfernen</Knopf>
      </div>

      {loeschen && (
        <Rueckfrage titel={"„" + notenfach.fach + "“ entfernen?"}
          text="Die eingetragenen Leistungen dieses Halbjahres gehen mit."
          bestaetigung="Entfernen"
          aufNein={() => setLoeschen(false)}
          aufJa={async () => {
            await notenfachLoeschen(notenfach.id);
            aufSchliessen();
          }} />
      )}
    </div>
  );
}

/* ------------------------------ Übersicht ------------------------------ */

export default function Noten() {
  return <ProbeAnbieter><NotenSeite /></ProbeAnbieter>;
}

function NotenSeite() {
  const { notenfachAnlegen, faecher } = useDaten();
  const notenfaecher = useNotenfaecher();
  const probe = useProbe();
  const { einstellungen, setzeEinstellung } = useDaten();
  /* Öffnet beim laufenden Halbjahr. Ein Tipp auf ein Halbjahr legt es als
     laufendes fest — für Ziele, Startseite und das nächste Öffnen. */
  const [halbjahr, setHalbjahrLokal] = useState(() =>
    laufendesHalbjahr(notenfaecher, einstellungen.aktuellesHalbjahr).id);
  const setHalbjahr = (id) => { setHalbjahrLokal(id); setzeEinstellung("aktuellesHalbjahr", id); };
  const [ziele] = useZiele();
  const [offen, setOffen] = useState(null);
  const [anlegen, setAnlegen] = useState(false);
  const [neuerName, setNeuerName] = useState("");
  const [uebernahme, setUebernahme] = useState(null);
  const [gewichtung, setGewichtung] = useState(false);   // Set der gewählten Namen, offen = nicht null

  const alles = useMemo(() => uebersicht(notenfaecher), [notenfaecher]);
  const vorschlaege = useMemo(() => uebernahmeVorschlaege(notenfaecher, halbjahr, faecher),
    [notenfaecher, halbjahr, faecher]);
  const dasFach = offen ? notenfaecher.find((n) => n.id === offen) : null;

  if (dasFach) {
    return <FachAnsicht notenfach={dasFach} aufSchliessen={() => setOffen(null)} />;
  }

  const gewaehlt = alles.halbjahre.find((h) => h.id === halbjahr);
  const schnittZeige = schnittAnzeige(einstellungen);
  const gesamtZeige = schnittZeige(alles.gesamt?.punkte ?? null, alles.gesamt?.genau ?? null);
  const gewaehltZeige = schnittZeige(gewaehlt?.schnitt ?? null, gewaehlt?.schnittGenau ?? null);
  const halbjahrZielWert = halbjahrZiel(notenfaecher, halbjahr, ziele).wert;
  const bedarf = gewaehlt ? halbjahrBedarf(gewaehlt.faecher, halbjahrZielWert) : null;
  /* Fächer, in denen das Halbjahresziel mit der nächsten Arbeit nicht mehr geht. */
  const unerreichbar = halbjahrZielWert === null || !gewaehlt ? [] : gewaehlt.faecher
    .filter((f) => zaehltMit(f) && fachPunkte(f).punkte !== null && fachPunkte(f).punkte < halbjahrZielWert
      && naechsteArbeit(f, halbjahrZielWert)?.unerreichbar && !naechsteArbeit(f, halbjahrZielWert)?.sicher)
    .map((f) => f.fach || "Ohne Namen");
  const herkunftText = (v) => (v.herkunft === "lernfach" ? "aus deinen Lernfächern"
    : "aus " + (HALBJAHRE.find((h) => h.id === v.herkunft)?.name || v.herkunft));

  /* Ein Fach anlegen — aus einem Vorschlag samt Sorten und Gewichten, oder
     nur mit Namen; dann wird es mit dem gleichnamigen Lernfach verknüpft. */
  const ausVorlage = (v) => notenfachAnlegen({
    halbjahr, fach: v.fach, subjectId: v.subjectId, sorten: v.sorten, artGewicht: v.artGewicht,
  });
  const anlegenAusfuehren = async (name) => {
    const sauber = String(name || "").trim();
    if (!sauber) return;
    const vorlage = vorschlaege.find((v) => v.fach.toLowerCase() === sauber.toLowerCase());
    const n = vorlage ? await ausVorlage(vorlage) : await notenfachAnlegen({ halbjahr, fach: sauber,
      subjectId: faecher.find((f) => !f.deleted && (f.name || "").trim().toLowerCase() === sauber.toLowerCase())?.id || null });
    setAnlegen(false); setNeuerName("");
    setOffen(n.id);
  };
  const uebernehmenAusfuehren = async () => {
    for (const v of vorschlaege) if (uebernahme.has(v.fach)) await ausVorlage(v);
    setUebernahme(null);
  };
  const uebernahmeOeffnen = () => setUebernahme(new Set(
    vorschlaege.filter((v) => v.herkunft !== "lernfach" || !vorschlaege.some((w) => w.herkunft !== "lernfach"))
      .map((v) => v.fach)));

  return (
    <div className="mitte">
      {/* Im Probe-Modus ist der ganze Kopf getönt — echte und geprobte Noten
          sollen nie verwechselt werden (17.12.2026). */}
      <div className={"kopfzeile" + (probe.aktiv ? " probe-kopf" : "")}>
        <ZurueckKnopf onClick={() => zurueckNach("/start")} />
        <h1>{probe.aktiv ? "Probe" : "Punkte"}</h1>
        <div className="kopf-mehr">
          <SymbolKnopf symbol="plus" art="" titel="Fach anlegen" onClick={() => setAnlegen(true)} />
          <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" art="" />}>
            {/* Probe-Modus: „Was wäre mein Schnitt, wenn …?“ (ui/Probe.jsx) */}
            <MenuePunkt symbol="wuerfel" onClick={() => (probe.aktiv ? probe.aus() : probe.an())}>
              {probe.aktiv ? "Probe beenden, Probenoten löschen" : "Probe: Noten ausprobieren"}</MenuePunkt>
            {vorschlaege.length > 0 && (
              <MenuePunkt symbol="herunter" onClick={uebernahmeOeffnen}>Fächer übernehmen …</MenuePunkt>
            )}
            <MenuePunkt symbol="zahnrad" onClick={() => setGewichtung(true)}>Gewichtung und Anzeige …</MenuePunkt>
          </Menue>
        </div>
      </div>

      <ProbeHinweis />

      {/* ------------------------ Das große Ziel ------------------------- */}
      <AbiZiel />

      {/* -------------------------- Die Halbjahre ------------------------- */}
      {/* Eine Reihe: je Halbjahr Schnitt und Ziel; ein Tipp wählt es. */}
      <div className="halbjahr-reihe unten-8" role="group" aria-label="Halbjahr">
        {alles.halbjahre.map((h) => {
          const zielH = halbjahrZiel(notenfaecher, h.id, ziele).wert;
          return (
            <button type="button" key={h.id} aria-pressed={h.id === halbjahr}
              className={"halbjahr-zelle" + (h.id === halbjahr ? " gewaehlt" : "")}
              onClick={() => setHalbjahr(h.id)}>
              <span className="klein blass">{h.id}</span>
              <span className="halbjahr-ziel">
                {h.schnitt !== null ? punkteText(schnittZeige(h.schnitt, h.schnittGenau).haupt) : "–"}
              </span>
              <span className="klein blass">
                {zielH === null ? "kein Ziel" : "Ziel " + (zielH > PUNKTE_MAX ? "> 15" : punkteText(zielH))}
              </span>
            </button>
          );
        })}
      </div>
      {/* „Nicht mehr erreichbar“ einmal, nicht in jeder Zeile (17.12.2026). */}
      {unerreichbar.length > 0 && (
        <p className="klein unten-8" style={{ color: "var(--rot)" }}>
          Ziel nicht mehr erreichbar in {unerreichbar.join(", ")}: auch 15 P in der nächsten Arbeit reichen nicht.
        </p>
      )}

      {!gewaehlt || gewaehlt.faecher.length === 0 ? (
        <Leer symbol="statistik" titel="Noch keine Fächer in diesem Halbjahr"
          text={vorschlaege.length ? "Übernimm deine Fächer oder leg sie einzeln an." : "Leg deine Fächer an."}>
          <div className="reihe umbruch" style={{ justifyContent: "center", gap: "var(--a-2)" }}>
            {vorschlaege.length > 0 && (
              <Knopf art="voll gross" symbol="herunter" onClick={uebernahmeOeffnen}>
                Fächer übernehmen
              </Knopf>
            )}
            <Knopf art={vorschlaege.length ? "gross" : "voll gross"} symbol="plus" onClick={() => setAnlegen(true)}>
              {vorschlaege.length ? "Einzeln anlegen" : "Erstes Fach anlegen"}
            </Knopf>
          </div>
        </Leer>
      ) : (
        <div className="liste">
          {gewaehlt.faecher.map((f) => (
            <FachZeile key={f.id} notenfach={f} aufOeffnen={() => setOffen(f.id)} halbjahrFaecher={gewaehlt.faecher}
              ziel={halbjahrZielWert} offeneBrauchen={bedarf?.offeneBrauchen ?? null} />
          ))}
        </div>
      )}

      {gewaehlt && (gewaehlt.faecher.length > 0 || halbjahrZielWert !== null) && (
        <section className="abschnitt">
          <div className="reihe starr">
            <div className="dehnen klein matt">
              {gewaehlt.faecher.length > 0
                ? <>Schnitt in {gewaehlt.stufe}, {gewaehlt.teil || gewaehlt.kurz}, {anzahl(gewaehlt.faecher.filter(zaehltMit).length, "Fach", "Fächer")}
                  {gewaehlt.faecher.some((f) => f.eingeklammert) && <span className="blass">
                    {" "}({gewaehlt.faecher.filter((f) => f.eingeklammert).length} eingeklammert)</span>}</>
                : gewaehlt.name}
            </div>
            {gewaehlt.faecher.length > 0 && <>
              <Punkte wert={gewaehltZeige.haupt} genau={gewaehltZeige.neben} />
              <span className="klein blass">≙ {noteText(gewaehltZeige.haupt)}</span>
            </>}
          </div>
          <HalbjahrZiel halbjahr={gewaehlt.id} schnitt={gewaehlt.schnitt} />
        </section>
      )}

      {alles.gesamt && (
        <p className="klein matt oben-16">
          Schnitt über alles <strong>{punkteText(gesamtZeige.haupt)} P</strong>
          {gesamtZeige.neben !== null && gesamtZeige.neben !== undefined
            ? <> (genau {punkteText(gesamtZeige.neben)})</> : null}, umgerechnet {noteText(gesamtZeige.haupt)},
          aus {alles.gesamt.leistungen} Halbjahresleistungen
        </p>
      )}

      {/* ---------------------------- Der Hinweis ------------------------- */}
      <p className="klein blass" style={{ marginTop: "var(--a-6)" }}>
        Ein Richtwert, <strong>nicht</strong> die Abiturnote.
        <HilfeLink frage="punkte-schnitt" titel="Wie werden die Punkte gerechnet?" />
      </p>

      {/* Gewichtung und Anzeige (17.12.2026): im „···“, nicht mehr am
          Seitenende zwischen den Zahlen. */}
      {gewichtung && (
        <Dialog titel="Gewichtung und Anzeige" aufSchliessen={() => setGewichtung(false)}
          fuss={<Knopf art="voll" onClick={() => setGewichtung(false)}>Fertig</Knopf>}>
      {/* ------------- Schriftlich zu mündlich, für alle Fächer ------------ */}
      <div className="unten-16">
        <div className="klein matt unten-8">Schriftlich zu mündlich</div>
        <div className="reihe umbruch" style={{ gap: "var(--a-2)" }} role="group" aria-label="Schriftlich zu mündlich">
          {[{ prozent: null, name: "Alle gleich" }, ...VERHAELTNISSE].map((v) => {
            const jetzt = einstellungen.notenVerhaeltnis ?? null;
            const an = v.prozent === null ? jetzt === null : jetzt !== null && Math.abs(jetzt - v.prozent) < 0.01;
            return (
              <button key={v.name} type="button" aria-pressed={an}
                className={"knopf klein" + (an ? " gewaehlt" : "")}
                onClick={() => setzeEinstellung("notenVerhaeltnis", v.prozent)}>{v.name}</button>
            );
          })}
        </div>
        <div className="reihe oben-8" style={{ gap: "var(--a-2)" }}>
          <span className="klein matt">Schriftlich in Prozent</span>
          <div style={{ width: 80 }}>
            <ZahlFeld wert={einstellungen.notenVerhaeltnis == null ? null : Math.round(einstellungen.notenVerhaeltnis)}
              min={0} max={100} leerErlaubt placeholder="—" aria-label="Anteil schriftlich in Prozent"
              aufAendern={(p) => setzeEinstellung("notenVerhaeltnis", p === null ? null : p)} />
          </div>
        </div>
        <p className="klein blass oben-8 erklaerung">
          Gilt für jedes Fach ohne eigene Gewichte. Praktische Leistungen zählen wie mündliche.
          Ein Fach, das anders zählt, stellst du im Fach selbst unter „Schriftlich zu mündlich“ ein.
        </p>
      </div>

      {/* ---------------- Wie die Fachpunkte erscheinen (3.12.2026) -------- */}
      <div className="unten-16">
        <div className="klein matt unten-8">Fachpunkte anzeigen</div>
        <div className="reihe umbruch" style={{ gap: "var(--a-2)" }} role="group" aria-label="Fachpunkte anzeigen">
          {PUNKTE_ANZEIGEN.map((a) => (
            <button key={a.id} type="button" aria-pressed={(einstellungen.punkteAnzeige || "beide") === a.id}
              className={"knopf klein" + ((einstellungen.punkteAnzeige || "beide") === a.id ? " gewaehlt" : "")}
              onClick={() => setzeEinstellung("punkteAnzeige", a.id)}>{a.name}</button>
          ))}
        </div>
        <p className="klein blass oben-8 erklaerung">
          Gerundet heißt wie auf dem Zeugnis: ab ,5 aufgerundet, 12,5 sind 13 Punkte. „Genau“ zeigt
          die Fächer und die Schnitte aus den ungerundeten Fachschnitten. Abi und Ziele rechnen immer
          mit den Zeugnispunkten, denn so zählt es.
        </p>
      </div>

        </Dialog>
      )}

      {anlegen && (
        <Dialog titel={"Fach in " + (gewaehlt?.name || "")}
          aufSchliessen={() => setAnlegen(false)}
          fuss={<>
            <Knopf onClick={() => setAnlegen(false)}>Abbrechen</Knopf>
            <Knopf art="voll" onClick={() => anlegenAusfuehren(neuerName)}>Anlegen</Knopf>
          </>}>
          <label className="beschriftung">Name des Fachs</label>
          <input className="feld" autoFocus value={neuerName}
            placeholder="Mathematik"
            onChange={(e) => setNeuerName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") anlegenAusfuehren(neuerName); }} />
          {vorschlaege.length > 0 && (
            <>
              <div className="klein matt" style={{ margin: "var(--a-4) 0 var(--a-2)" }}>
                Oder antippen:
              </div>
              <div className="reihe umbruch">
                {vorschlaege.map((v) => (
                  <Knopf key={v.fach} art="klein" onClick={() => anlegenAusfuehren(v.fach)}>{v.fach}</Knopf>
                ))}
              </div>
            </>
          )}
        </Dialog>
      )}

      {uebernahme && (
        <Dialog titel={"Fächer übernehmen in " + (gewaehlt?.name || "")}
          aufSchliessen={() => setUebernahme(null)}
          fuss={<>
            <Knopf onClick={() => setUebernahme(null)}>Abbrechen</Knopf>
            <Knopf art="voll" disabled={!uebernahme.size} onClick={uebernehmenAusfuehren}>
              {uebernahme.size ? anzahl(uebernahme.size, "Fach", "Fächer") + " übernehmen" : "Übernehmen"}
            </Knopf>
          </>}>
          <p className="klein matt oben-0">
            Übernommen werden Name, Sorten mit ihren Gewichten und die
            Verknüpfung zum Lernfach, keine Punkte.
          </p>
          <div className="reihe unten-8" style={{ gap: "var(--a-2)" }}>
            <Knopf art="klein leer" onClick={() => setUebernahme(new Set(vorschlaege.map((v) => v.fach)))}>Alle</Knopf>
            <Knopf art="klein leer" onClick={() => setUebernahme(new Set())}>Keines</Knopf>
          </div>
          <div style={{ display: "grid", gap: 2 }}>
            {vorschlaege.map((v) => (
              <label key={v.fach} className="schalter">
                <input type="checkbox" checked={uebernahme.has(v.fach)}
                  onChange={(e) => setUebernahme((alt) => {
                    const neu = new Set(alt);
                    if (e.target.checked) neu.add(v.fach); else neu.delete(v.fach);
                    return neu;
                  })} />
                <span>{v.fach} <span className="klein blass">· {herkunftText(v)}</span></span>
              </label>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}

/* ===================================================================== */
/*  Für andere Seiten                                                    */
/* ===================================================================== */

/**
 * Die Punkte eines Lernfachs, über alle Halbjahre und im jüngsten.
 * Wird auf der Fortschrittsseite neben den Lernstand gestellt.
 */
export function punkteZuLernfach(notenfaecher, subjectId) {
  const eigene = (notenfaecher || [])
    .filter((n) => n && !n.deleted && n.subjectId === subjectId);
  if (!eigene.length) return null;
  const mitPunkten = eigene
    .map((n) => ({ halbjahr: n.halbjahr, punkte: fachPunkte(n).punkte }))
    .filter((x) => x.punkte !== null)
    .sort((a, b) => a.halbjahr.localeCompare(b.halbjahr));
  if (!mitPunkten.length) return null;
  return {
    schnitt: mitPunkten.reduce((s, x) => s + x.punkte, 0) / mitPunkten.length,
    juengste: mitPunkten[mitPunkten.length - 1],
    anzahl: mitPunkten.length,
  };
}

export { halbjahrSchnitt };
