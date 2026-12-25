/*
 * Test: ein Blatt mit gemischten Aufgaben, ohne Zwischenrufe. Erst nach dem
 * Abgeben steht da, was stimmt. Bauen und auswerten in core/testbau.js.
 */

import React, { useEffect, useRef, useState } from "react";
import { inStuecke } from "../core/fortschritt.js";
import { istBeantwortet, testAuswerten, testBauen, testStand, TEST_HOECHSTENS } from "../core/testbau.js";
import { ANTWORTFELD } from "../ui/bedienung.js";
import { Bild, Dialog, HakenZeile, Knopf } from "../ui/basis.jsx";
import { ZahlZeile } from "../ui/einstellungen/teile.jsx";
import Formel from "../ui/Formel.jsx";
import { AntwortText, FrageInhalt } from "../ui/Frage.jsx";
import { useBruecke } from "../ui/ueben/Ende.jsx";
import Uebung, { MehrereZeile, NichtsZuUeben, Noch, NurMarkierte, Start, UrteilZeichen, WahlZeile } from "../ui/ueben/Rahmen.jsx";
import { Auswahl, pflichtFuer, SelbstUrteil } from "../ui/ueben/Teile.jsx";
import { gehe } from "../ui/wege.js";
import { RICHTUNGEN, useBrauchbar, useModus } from "./gemeinsam.js";

const NAME = "Test";
const ARTEN = [{ wert: "schreiben", name: "Schreiben" }, { wert: "auswahl", name: "Wählen" }, { wert: "wahrFalsch", name: "Stimmt das?" }, { wert: "zuordnen", name: "Zuordnen" }];

export default function Test({ setId, aufSchliessen }) {
  const { derStapel, karten, einstellungen, antwortVerbuchen, sitzungMerken } = useModus(setId);
  const [richtung, setRichtung] = useState("td");
  const [nurMarkierte, setNurMarkierte] = useState(false);
  const [wieViele, setWieViele] = useState(20);
  const [arten, setArten] = useState({ schreiben: true, auswahl: true, wahrFalsch: true, zuordnen: true });
  const [fragen, setFragen] = useState(null);
  const [antworten, setAntworten] = useState({});
  const [urteile, setUrteile] = useState(null);

  const brauchbare = useBrauchbar(karten, nurMarkierte);
  const anzahl = Math.min(wieViele, brauchbare.length);
  const stand = urteile && testStand(urteile);

  /* Vermerkt wird der Test, wenn alles bewertet ist, oder beim Verlassen. */
  const merken = useRef(null);
  merken.current = stand ? () => sitzungMerken({ setId, modus: "test", gesamt: stand.gesamt, richtig: stand.richtig }) : null;
  const gemerkt = useRef(false);
  const jetztMerken = () => { if (merken.current && !gemerkt.current) { gemerkt.current = true; merken.current(); } };
  useEffect(() => { if (stand && !stand.offen) jetztMerken(); }, [stand?.offen]);
  useEffect(() => jetztMerken, []);

  const beginnen = () => {
    jetztMerken();
    gemerkt.current = false;
    setFragen(testBauen(brauchbare, { anzahl, arten, richtung }));
    setAntworten({}); setUrteile(null);
    window.scrollTo({ top: 0 });
  };
  const verbuchen = (u) => antwortVerbuchen(u.karte, u.richtung, u.gut ? 2 : 0);
  const abgeben = () => {
    const neu = testAuswerten(fragen, antworten, { regeln: einstellungen, pflichtFuer });
    Object.values(neu).forEach((u) => { if (u.gut !== null) verbuchen(u); });
    setUrteile(neu);
    window.scrollTo({ top: 0 });
  };
  /* Eine offene lange Antwort selbst bewerten: zählt dann wie jede andere. */
  const selbst = (id, gut) => {
    if (urteile[id].gut !== null) return;
    verbuchen({ ...urteile[id], gut });
    setUrteile((alt) => ({ ...alt, [id]: { ...alt[id], gut } }));
  };

  if (!fragen) {
    if (brauchbare.length < 2 && !nurMarkierte) {
      return <NichtsZuUeben uebung={NAME} setId={setId} titel="Zu wenige Karten." text="Ein Test braucht mindestens zwei Karten." aufSchliessen={aufSchliessen} />;
    }
    return (
      <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt">
        <Start titel={NAME} worum={derStapel.title} text="Alle Aufgaben auf einem Blatt. Was stimmt, siehst du nach dem Abgeben."
          gesperrt={anzahl < 2} los={beginnen} losText={anzahl < 2 ? "Zu wenig markiert" : anzahl + " Aufgaben beginnen"}>
          <ZahlZeile name="Wie viele Aufgaben" unter={"höchstens " + Math.min(TEST_HOECHSTENS, brauchbare.length)} wert={anzahl} setzen={setWieViele} von={2} bis={Math.max(2, Math.min(TEST_HOECHSTENS, brauchbare.length))} />
          <WahlZeile name="Gefragt wird" wahl={RICHTUNGEN(derStapel)} wert={richtung} setzen={setRichtung} />
          <MehrereZeile name="Aufgabenarten" wahl={ARTEN} werte={arten} setzen={setArten} />
          <NurMarkierte an={nurMarkierte} setzen={setNurMarkierte} />
        </Start>
      </Uebung>
    );
  }

  const offen = fragen.filter((f) => !istBeantwortet(f, antworten[f.id])).length;
  return (
    <Uebung titel={NAME} aufSchliessen={aufSchliessen} art="blatt"
      balken={urteile ? null : inStuecke(fragen.length - offen, fragen.length)} rechts={!urteile && <Noch zahl={offen} />}>
      <main className="ueben-seite">
        {stand && <Ergebnis setId={setId} stand={stand} urteile={urteile} neu={beginnen} />}
        {fragen.map((f, i) => (
          <Aufgabe key={f.id} f={f} nummer={i + 1} antwort={antworten[f.id]} setzen={(w) => setAntworten((alt) => ({ ...alt, [f.id]: w }))}
            urteile={urteile} selbst={(gut) => selbst(f.id, gut)} regeln={einstellungen} />
        ))}
      </main>
      {!urteile && (
        <footer className="ueben-unten"><Knopf art="voll breit" onClick={abgeben}>{offen ? "Abgeben, " + offen + " offen" : "Abgeben"}</Knopf></footer>)}
    </Uebung>
  );
}

function Ergebnis({ setId, stand, urteile, neu }) {
  const [ids] = useState(() => Object.values(urteile).filter((u) => u.gut).map((u) => u.karte.id));
  const bruecke = useBruecke({ modus: "test", richtig: stand.richtig, gesamt: stand.gesamt, richtigIds: ids });
  return (
    <section className="test-ergebnis">
      <h1>{stand.prozent} Prozent</h1>
      <p>{stand.richtig} von {stand.gesamt} richtig.{stand.offen > 0 && " " + (stand.offen === 1 ? "Eine lange Antwort bewertest" : stand.offen + " lange Antworten bewertest") + " du unten selbst."}</p>
      {bruecke && <p className="neben ueben-angebot">{bruecke.warum}</p>}
      <div className="knopf-paar">
        {bruecke ? <Knopf art="voll" onClick={bruecke.tun}>{bruecke.name}</Knopf>
          : <Knopf art="voll" onClick={() => gehe("/stapel/" + setId + "/lernen")}>Weiter lernen</Knopf>}
        <Knopf onClick={neu}>Neuer Test</Knopf>
      </div>
    </section>
  );
}

function Aufgabe({ f, nummer, antwort, setzen, urteile, selbst }) {
  const gezeigt = Boolean(urteile);
  const gut = urteile?.[f.id]?.gut;
  return (
    <section className="test-aufgabe" aria-label={"Aufgabe " + nummer}>
      <div className="test-kopf">
        <span className="neben">{nummer}{f.art === "zuordnen" && ". Was gehört zusammen?"}{f.art === "wahrFalsch" && ". Stimmt das?"}</span>
        {gezeigt && f.art !== "zuordnen" && gut !== null && (
          <span className={gut ? "gut" : "falsch"}><UrteilZeichen gut={gut} /><span className="nur-vorlesen">{gut ? "Richtig" : "Falsch"}</span></span>)}
      </div>
      {f.art === "zuordnen" ? <Paare f={f} antwort={antwort || {}} setzen={setzen} urteile={urteile} /> : (
        <>
          <div className="test-frage"><FrageInhalt ganz teile={f.seiten} bild={{ vergroessern: true }} /></div>
          {f.behauptung && <div className="test-behauptung"><AntwortText text={f.behauptung.text} art={f.behauptung.art} frage={f.seiten.frage} />{f.behauptung.bild && <Bild kennung={f.behauptung.bild} vergroessern />}</div>}
          {f.wahl && <Auswahl wahl={f.wahl} gewaehlt={antwort} gezeigt={gezeigt} waehlen={(m) => setzen(m.id)} mitZiffern={false} />}
          {f.art === "schreiben" && (gezeigt ? (
            <div className="test-loesung">
              {antwort && <p className="neben">Deine Antwort: <Formel text={antwort} /></p>}
              {gut !== true && <AntwortText text={f.seiten.antwort} art={f.seiten.art} frage={f.seiten.frage} />}
              {gut !== true && f.seiten.antwortBild && <Bild kennung={f.seiten.antwortBild} aufgedeckt vergroessern />}
              {gut === null && <SelbstUrteil mitEnter={false} aufGewusst={() => selbst(true)} aufNicht={() => selbst(false)} />}
            </div>
          ) : <input className="feld" value={antwort || ""} onChange={(e) => setzen(e.target.value)} {...ANTWORTFELD} aria-label="Deine Antwort" placeholder="Deine Antwort" />)}
        </>
      )}
    </section>
  );
}

/** Zuordnen: je Zeile ein Begriff, die Antwort kommt aus einem Blatt. */
function Paare({ f, antwort, setzen, urteile }) {
  const [offen, setOffen] = useState(null);
  const text = (id) => f.optionen.find((o) => o.id === id);
  const paar = f.paare.find((p) => p.karte.id === offen);
  return (
    <>
      {f.paare.map((p) => {
        const id = p.karte.id, wahl = text(antwort[id]);
        const gut = urteile?.[f.id + ":" + id].gut;
        return (
          <div key={id} className="test-paar">
            <div>{p.frageBild && <Bild kennung={p.frageBild} vergroessern />}<Formel text={p.frage} /></div>
            <button type="button" className={"auswahl-zeile" + (!urteile ? "" : gut ? " richtig" : wahl ? " falsch" : " offen-gelassen")} disabled={Boolean(urteile)} onClick={() => setOffen(id)}>
              <span className={"dehnen" + (wahl || urteile ? "" : " neben")}>{wahl ? <Inhalt o={wahl} /> : urteile ? "Offen gelassen" : "Wählen"}</span>
              {urteile && <UrteilZeichen gut={gut} />}
            </button>
            {urteile && !gut && <p className="neben">Richtig ist: <Formel text={p.antwort} /></p>}
          </div>
        );
      })}
      {paar && (
        <Dialog titel="Was gehört dazu?" aufSchliessen={() => setOffen(null)}>
          <p className="neben unten-8"><Formel text={paar.frage} /></p>
          <div className="blatt-zeilen">
            {f.optionen.map((o) => <HakenZeile key={o.id} name={<Inhalt o={o} />} an={antwort[offen] === o.id} tun={() => { setzen({ ...antwort, [offen]: o.id }); setOffen(null); }} />)}
          </div>
        </Dialog>
      )}
    </>
  );
}

const Inhalt = ({ o }) => <>{o.text && <Formel text={o.text} />}{o.bild && <Bild kennung={o.bild} klasse="auswahl-bild" />}</>;
