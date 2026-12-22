/*
 * Karteikarten: durchblättern und umdrehen, dazu „Weiß ich“ und „Noch üben“,
 * mit Knöpfen, Tasten oder einem Wisch. Der Ablauf steht in
 * ui/ueben/durchgang.js, hier die Anzeige.
 */

import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { fachStil } from "../core/aussehen.js";
import { fortschrittAnteil, inStuecke } from "../core/fortschritt.js";
import { karteikartenEnde } from "../core/karteikartenende.js";
import { loesungsBild } from "../core/masken.js";
import { TEMPI } from "../core/selbstlauf.js";
import { useDaten, useMaskenVerzeichnis } from "../core/store.jsx";
import { seitenFuerRichtung } from "../core/ton.js";
import { standJeKarte, zusammenfassung } from "../core/wiedervorlage.js";
import { useBreit } from "../ui/bedienung.js";
import { Bild, Dialog, HakenZeile, MenuePunkt, Stern, SymbolKnopf, WahlBlatt, useTastatur } from "../ui/basis.jsx";
import Formel from "../ui/Formel.jsx";
import { AntwortText, FrageInhalt, Passend } from "../ui/Frage.jsx";
import KarteBearbeiten from "../ui/KarteBearbeiten.jsx";
import { STELLEN_EREIGNIS } from "../ui/stellen.js";
import Tonaufnahme from "../ui/Tonaufnahme.jsx";
import { UebungsBereich } from "../ui/ueben/bereich.js";
import { useDurchgang } from "../ui/ueben/durchgang.js";
import UebenEnde from "../ui/ueben/Ende.jsx";
import Uebung, { NichtsZuUeben, Noch } from "../ui/ueben/Rahmen.jsx";
import { Hinweis } from "../ui/ueben/Teile.jsx";
import { useWischen } from "../ui/wischen.js";
import { gehe } from "../ui/wege.js";
import { RICHTUNGEN } from "./gemeinsam.jsx";

const NAME = "Karteikarten";
/* Muss zu den Tasten in `Karte` passen. */
const KUERZEL = [
  [["Leertaste"], "Karte umdrehen"],
  [["↑"], "Weiß ich"],
  [["↓"], "Noch üben"],
  [["M"], "Gewusst, aber mit Mühe"],
  [["←", "→"], "Blättern, ohne zu bewerten"],
  [["Z"], "Letzte Bewertung zurücknehmen"],
  [["E"], "Karte bearbeiten"],
  [["S"], "Karte markieren"],
  [["A"], "Vorlesen"],
];

/*
 * Kommt der Stand vom anderen Gerät, während hier noch nichts getan wurde
 * (App geöffnet, Stapel angetippt, dann erst ist der Abgleich fertig), beginnt
 * die Übung noch einmal, an der neuen Stelle.
 */
export default function Karteikarten(props) {
  const bereich = useContext(UebungsBereich);
  const stelleId = "karteikarten:" + props.setId + (bereich ? "#" + bereich.id : "");
  const [fassung, setFassung] = useState(0);
  const angefasst = useRef(false);
  useEffect(() => {
    const gekommen = (e) => { if (e.detail.includes(stelleId) && !angefasst.current) setFassung((n) => n + 1); };
    window.addEventListener(STELLEN_EREIGNIS, gekommen);
    return () => window.removeEventListener(STELLEN_EREIGNIS, gekommen);
  }, [stelleId]);
  return <Durchgang key={stelleId + "|" + fassung} {...props} stelleId={stelleId} angefasst={angefasst} />;
}

function Durchgang({ setId, aufSchliessen, stelleId, angefasst }) {
  const d = useDurchgang({ setId, stelleId, angefasst });
  useTastatur({ z: d.rueckgaengig, Z: d.rueckgaengig }, Boolean(d.letzte));
  if (!d.brauchbare.length) {
    return d.nurMarkierte
      ? <NichtsZuUeben uebung={NAME} titel="Nichts markiert." text="Gerade zeigst du nur markierte Karten, und hier ist keine markiert." knopf="Alle Karten zeigen" tun={() => d.setNurMarkierte(false)} aufSchliessen={aufSchliessen} />
      : <NichtsZuUeben uebung={NAME} titel="Noch keine Karten." text="Zum Durchblättern braucht der Stapel Karten mit zwei Seiten." knopf="Karten anlegen" tun={() => gehe("/stapel/" + setId + "/bearbeiten")} aufSchliessen={aufSchliessen} />;
  }
  if (d.fertig) return <Geschafft d={d} aufSchliessen={aufSchliessen} />;
  /* Für einen Zug kann die Karte fehlen, wenn sie gerade gelöscht wurde. */
  return d.karte ? <Karte d={d} aufSchliessen={aufSchliessen} /> : null;
}

const VERBUCHT = (l) => (l.muehe ? "Mit Mühe" : l.kann ? "Weiß ich" : "Noch üben");
const Rueckgaengig = ({ d }) => <button type="button" className="textknopf" onClick={d.rueckgaengig}>Rückgängig</button>;

function Karte({ d, aufSchliessen }) {
  const { karte, seiten, gedreht, wv, stelle, derStapel, probe } = d;
  const { fachVon, karteAendern } = useDaten();
  const masken = useMaskenVerzeichnis();
  const breit = useBreit();
  const [fenster, setFenster] = useState(null);     // "bearbeiten" | "abfrage" | "selbstlauf" | "ton"
  const bearbeiten = () => { d.setSelbstlauf(null); setFenster("bearbeiten"); };
  const markieren = () => karteAendern(karte.id, { starred: !karte.starred });
  useTastatur({
    " ": d.umdrehen, ArrowRight: () => d.weiter(), ArrowLeft: d.zurueck,
    ArrowUp: () => d.urteilen(true), ArrowDown: () => d.urteilen(false), m: () => d.urteilen(true, true),
    s: markieren, e: () => { if (!probe) bearbeiten(); }, a: d.vorlesen,
  });
  const wisch = useWischen({
    rechts: () => d.urteilen(true), links: () => d.urteilen(false), oben: () => d.urteilen(true, true),
    aktiv: fenster === null, schluessel: karte.id + ":" + stelle,
  });
  /* Der Balken zeigt, was sitzt: „Weiß ich“ ganz, „Noch üben“ halb, je Karte
     nur ihr bester Stand. Die Folge wächst mit den Wiedervorlagen. */
  const gesamt = new Set(wv.folge.map((e) => e.id)).size;
  const balken = useMemo(() => inStuecke(gesamt * fortschrittAnteil(d.urteile, gesamt), gesamt), [d.urteile, gesamt]);
  const stand = standJeKarte(wv.verlauf);
  const farbe = fachVon(derStapel.subjectId)?.farbe;
  const namen = d.seite === "dt" ? [derStapel.defLabel || "Rückseite", derStapel.termLabel || "Vorderseite"]
    : [derStapel.termLabel || "Vorderseite", derStapel.defLabel || "Rückseite"];
  const abfragen = RICHTUNGEN(derStapel).map(([wert, name]) => ({ wert, name: wert === "beide" ? "Zufällig je Karte" : name }));
  const kopf = (name, wieder) => (
    <div className="karteikarte-kopf">
      <span>{wieder || name}</span>
      <SymbolKnopf symbol="laut" titel="Vorlesen" onClick={(e) => { e.stopPropagation(); d.vorlesen(); }} />
      <Stern an={karte.starred} aufKlick={markieren} groesse={24} />
    </div>
  );
  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} balken={balken} rechts={<Noch zahl={wv.folge.length - stelle} />} kuerzel={KUERZEL}
      className={farbe ? "fach" : ""} menue={<>
        {!probe && <MenuePunkt symbol="stift" onClick={bearbeiten}>Karte bearbeiten</MenuePunkt>}
        {!probe && gedreht && <MenuePunkt symbol="mikro" onClick={() => setFenster("ton")}>Selbst sprechen</MenuePunkt>}
        <MenuePunkt symbol="mischen" onClick={() => d.setGemischt(!d.gemischt)}>{d.gemischt ? "In der Reihenfolge des Stapels" : "Mischen"}</MenuePunkt>
        <MenuePunkt symbol="uhr" onClick={() => setFenster("selbstlauf")}>Von allein weiter</MenuePunkt>
        <MenuePunkt symbol="pfeilRechts" onClick={() => setFenster("abfrage")}>Welche Seite zuerst</MenuePunkt>
        <MenuePunkt symbol="stern" onClick={() => d.setNurMarkierte(!d.nurMarkierte)}>{d.nurMarkierte ? "Alle Karten zeigen" : "Nur markierte"}</MenuePunkt>
        {d.fehlerliste.length > 0 && <MenuePunkt symbol="ziel" onClick={() => d.beginnen(d.fehlerliste)}>{"Falsche der letzten Wochen (" + d.fehlerliste.length + ")"}</MenuePunkt>}
      </>}>
      {d.selbstlauf && (
        <div className={"ueben-uhr" + (gedreht ? " lesen" : "") + (d.sichtbar ? "" : " steht")} aria-hidden="true">
          <i key={stelle + (gedreht ? "l" : "d") + d.dauer} style={{ animationDuration: d.dauer + "ms" }} />
        </div>
      )}
      <main className="karten-buehne" ref={wisch.ref} {...wisch.griffe}>
        <div className={"karte-wisch" + (farbe ? " fach" : "")} style={farbe ? fachStil(farbe) : undefined} ref={wisch.karte}>
          <div className="wisch-marke gut" aria-hidden="true">Weiß ich</div>
          <div className="wisch-marke ueben" aria-hidden="true">Noch üben</div>
          <div className="wisch-marke muehe" aria-hidden="true">Mit Mühe</div>
          {/* Je Karte neu aufgebaut: Sonst dreht sie sich beim Weiterblättern
              sichtbar zurück und zeigt kurz die Antwort der nächsten. */}
          <div key={karte.id + ":" + stelle} className={"karteikarte" + (gedreht ? " gedreht" : "")} onClick={d.umdrehen}>
            <section className="karteikarte-seite" aria-hidden={gedreht} inert={gedreht ? "" : undefined}>
              {kopf(namen[0], d.eintrag?.grund === "falsch" ? "Noch einmal" : d.eintrag?.grund === "erst" ? null : "Zum Festigen noch einmal")}
              <Passend gross={breit ? 46 : 38} klein={19}><FrageInhalt teile={seiten} bild={{ vergroessern: true }} /></Passend>
              <div className="karteikarte-fuss"><Hinweis text={karte.hint} wo={stelle} /></div>
            </section>
            <section className="karteikarte-seite rueck" aria-hidden={!gedreht} inert={gedreht ? undefined : ""}>
              {kopf(namen[1])}
              <Passend gross={breit ? 40 : 34} klein={19}>
                <AntwortText text={seiten.antwort} />
                {/* Trägt das Fragebild Masken, zeigt die Rückseite es offen. */}
                <Bild kennung={loesungsBild(seiten, masken)} aufgedeckt vergroessern />
              </Passend>
              <div className="karteikarte-fuss">
                <Tonaufnahme nurWennDa cardId={karte.id} seite={seitenFuerRichtung(d.seite).loesung} autoAbspielen={gedreht && d.einstellungen.eigeneStimmeAutomatisch} />
              </div>
            </section>
          </div>
        </div>
      </main>
      <footer className="abruf-unten">
        <div className="karten-zeile-stand">
          <SymbolKnopf symbol="pfeilLinks" titel="Zurück" onClick={d.zurueck} disabled={stelle === 0} />
          {d.letzte ? <span role="status">{VERBUCHT(d.letzte)} <Rueckgaengig d={d} /></span>
            : d.fortgesetzt ? <span>Weiter, wo du warst <button type="button" className="textknopf" onClick={() => d.beginnen()}>Von vorn</button></span>
              : <span className="neben">{stand.richtig + stand.falsch ? stand.richtig + " gewusst, " + stand.falsch + " noch üben" : "Tippen dreht um"}</span>}
          <SymbolKnopf symbol="pfeilRechts" titel="Weiter, ohne zu bewerten" onClick={() => d.weiter()} />
        </div>
        <div className="antwortpille" role="group" aria-label="Wusstest du es?">
          <button type="button" onClick={() => d.urteilen(false)}>Noch üben</button>
          <button type="button" onClick={() => d.urteilen(true, true)}>Mit Mühe</button>
          <button type="button" onClick={() => d.urteilen(true)}>Weiß ich</button>
        </div>
        <button type="button" className="nur-vorlesen" onClick={d.umdrehen}>Karte umdrehen</button>
      </footer>
      {fenster === "bearbeiten" && <KarteBearbeiten karte={karte} aufSchliessen={() => setFenster(null)} />}
      {fenster === "abfrage" && <WahlBlatt titel="Welche Seite zuerst" wahl={abfragen} wert={d.richtung} setzen={d.setRichtung} aufSchliessen={() => setFenster(null)} />}
      {fenster === "selbstlauf" && (
        <WahlBlatt titel="Von allein weiter" wert={d.selbstlauf} setzen={d.setSelbstlauf} aufSchliessen={() => setFenster(null)}
          wahl={[{ wert: null, name: "Aus" }, ...Object.entries(TEMPI).map(([wert, t]) => ({ wert, name: t.name }))]} />
      )}
      {fenster === "ton" && (
        <Dialog titel="Selbst sprechen" aufSchliessen={() => setFenster(null)}>
          <p className="neben unten-16">Lies die Lösung laut vor. Deine eigene Stimme bleibt besser haften.</p>
          <Tonaufnahme knapp cardId={karte.id} seite={seitenFuerRichtung(d.seite).loesung} />
        </Dialog>
      )}
    </Uebung>
  );
}

function Geschafft({ d, aufSchliessen }) {
  const z = zusammenfassung(d.wv);
  const ende = useMemo(() => karteikartenEnde({ verlauf: d.wv.verlauf, da: (id) => d.nachId.has(id), fehlerliste: d.fehlerliste }), [d.wv, d.fehlerliste]);
  const [fenster, setFenster] = useState(null);     // "runde" | "umbauen"
  const [bearbeitet, setBearbeitet] = useState(null);
  const n = ende.karten.length;
  const [erste] = ende.gruppen;
  const mittel = z.mittel[0];
  const problem = z.problem.map((id) => d.nachId.get(id)).filter(Boolean);
  const satz = n === 0 ? "Du bist einmal durch den Stapel geblättert."
    : (ende.gewusst === n ? (n === 1 ? "Du wusstest sie" : "Du wusstest alle " + n) : ende.gewusst + " von " + n + " hast du gewusst")
      + (mittel ? ", im Schnitt nach " + (mittel.ms / 1000).toFixed(1).replace(".", ",") + " Sekunden." : ".");
  const nochEine = () => (ende.gruppen.length ? setFenster("runde") : d.beginnen());
  return (
    <>
      <UebenEnde uebung={NAME} satz={satz} karten={ende.karten} aufSchliessen={aufSchliessen}
        haupt={erste && ["offen", "muehe"].includes(erste.id) ? { name: erste.name + " noch einmal", tun: () => d.beginnen(erste.ids) } : null}
        zweit={{ name: "Noch eine Runde", tun: nochEine }}
        bruecke={{ modus: "karten", richtig: z.ersteRichtig, gesamt: z.ersteGesamt || n, richtigIds: [...new Set(d.urteile.filter((u) => u.richtig).map((u) => u.schluessel))] }}
        meldung={d.letzte && <div className="abruf-meldung" role="status"><span>{VERBUCHT(d.letzte)}</span><Rueckgaengig d={d} /></div>}>
        {problem.length > 0 && (
          <p className="ueben-angebot">{problem.length === 1 ? "Eine Karte fiel" : problem.length + " Karten fielen"} immer wieder durch.{" "}
            <button type="button" className="textknopf" onClick={() => setFenster("umbauen")}>Umbauen</button></p>
        )}
      </UebenEnde>
      {fenster === "runde" && (
        <Dialog titel="Noch eine Runde" aufSchliessen={() => setFenster(null)}>
          <div className="blatt-zeilen">
            {ende.gruppen.map((g) => <HakenZeile key={g.id} name={g.name} unter={/\d|gewusste$/.test(g.name) ? null : g.ids.length === 1 ? "Eine Karte" : g.ids.length + " Karten"} an={false} tun={() => d.beginnen(g.ids)} />)}
            <HakenZeile name="Der ganze Stapel" unter={d.brauchbare.length + " Karten"} an={false} tun={() => d.beginnen()} />
          </div>
        </Dialog>
      )}
      {fenster === "umbauen" && (
        <Dialog titel="Karten umbauen" aufSchliessen={() => setFenster(null)}>
          <p className="neben unten-8">Oft steckt zu viel in einer Karte, oder die Frage ist nicht eindeutig.</p>
          <div className="blatt-zeilen">
            {problem.map((k) => <HakenZeile key={k.id} name={<Formel text={k.term} />} an={false} tun={() => { setFenster(null); setBearbeitet(k); }} />)}
          </div>
        </Dialog>
      )}
      {bearbeitet && <KarteBearbeiten karte={bearbeitet} aufSchliessen={() => setBearbeitet(null)} />}
    </>
  );
}
