/*
 * Ein Fach in einem Halbjahr: jede Leistung eine Säule, ihre Breite ist ihr
 * Anteil. Ziehen und „Was brauche ich?“ probieren nur aus.
 */

import React, { useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import { faecherIm, halbjahrZiel, leistungsName, ausstehendVon, punkteText, verlaufVon } from "../../core/noten.js";
import { bedarfSatz, eintragsArten, fachLage, gewichtungsText, planBeginn, planPunkte } from "../../core/punkteseite.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe, zurueck } from "../wege.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf, Menue, MenuePunkt, SymbolKnopf, WahlBlatt } from "../basis.jsx";
import { Kopf, useVorbei } from "../Seite.jsx";
import Zusammenlegen, { ZusammenlegenPunkt } from "../faecher/Zusammenlegen.jsx";
import Saeule from "./Saeule.jsx";
import Eintragen, { Arten, Zahlen } from "./Eintragen.jsx";
import Gewichtung, { Sorten } from "./Gewichtung.jsx";
import { PunkteZeile, useStehtDa } from "./Uebersicht.jsx";

const prozent = (x) => Math.round(x * 100) + "\u00a0%";

/** Wie viele Leistungen noch kommen; damit rechnen Verschenktes und Bedarf. */
function Ausstehend({ notenfach, aufSchliessen }) {
  const { notenfachAendern } = useDaten();
  const jetzt = ausstehendVon(notenfach), arten = eintragsArten(notenfach).filter((a) => a.sorte);
  const setzen = (a) => notenfachAendern(notenfach.id, { ausstehend: { anzahl: jetzt.anzahl, sorte: jetzt.sorte?.id || null, ...a } });
  return (
    <Dialog titel="Noch ausstehend" klasse="punkte-blatt" aufSchliessen={aufSchliessen} fuss={<Knopf art="voll" onClick={aufSchliessen}>Fertig</Knopf>}>
      <p className="neben">Wie viele Leistungen kommen in diesem Halbjahr noch?</p>
      {arten.length > 1 && <Arten arten={arten} wert={jetzt.sorte?.id} setzen={(sorte) => setzen({ sorte })} />}
      <Zahlen bis={Math.max(7, jetzt.anzahl)} wert={jetzt.anzahl} setzen={(anzahl) => setzen({ anzahl })} name="Anzahl" />
    </Dialog>
  );
}

function Zeugnis({ notenfach, gerechnet, aufSchliessen }) {
  const { notenfachAendern } = useDaten();
  const steht = notenfach.endpunkte ?? null, [zahl, setZahl] = useState(steht);
  const setzen = (endpunkte) => { notenfachAendern(notenfach.id, { endpunkte }); aufSchliessen(); };
  return (
    <Dialog titel="Punkte auf dem Zeugnis" klasse="punkte-blatt" aufSchliessen={aufSchliessen}
      fuss={<>{steht !== null && <Knopf onClick={() => setzen(null)}>Wieder rechnen</Knopf>}<Knopf art="voll" disabled={zahl === null} onClick={() => setzen(zahl)}>Übernehmen</Knopf></>}>
      <p className="neben">Steht hier eine Zahl, gilt sie statt der Rechnung.{gerechnet !== null && " Gerechnet sind es " + punkteText(gerechnet) + "."}</p>
      <Zahlen wert={zahl} setzen={setZahl} name="Punkte" />
    </Dialog>
  );
}

export default function Fach({ notenfach, farben, melden }) {
  const { notenfaecher, faecher, einstellungen, notenfachAendern, notenfachLoeschen } = useDaten();
  const [werte, setWerte] = useState({}), [plan, setPlan] = useState(null), [gewichte, setGewichte] = useState(null);
  const [gewaehlt, setGewaehlt] = useState(null), [blatt, setBlatt] = useState(null);
  const [marke, vorbei] = useVorbei();
  const da = useStehtDa();
  const gezeigt = useMemo(() => (gewichte ? { ...notenfach, artGewicht: gewichte } : notenfach), [notenfach, gewichte]);
  const lage = useMemo(() => fachLage(gezeigt, { werte, geplant: plan }), [gezeigt, werte, plan]);
  const hier = useMemo(() => faecherIm(notenfaecher, notenfach.halbjahr), [notenfaecher, notenfach.halbjahr]);
  const ziel = useMemo(() => halbjahrZiel(notenfaecher, notenfach.halbjahr, einstellungen.ziele || {}).wert, [notenfaecher, notenfach.halbjahr, einstellungen.ziele]);
  const verlauf = useMemo(() => verlaufVon(notenfaecher, notenfach.fach).filter((v) => v.punkte !== null || v.halbjahr === notenfach.halbjahr), [notenfaecher, notenfach.fach, notenfach.halbjahr]);
  const zu = () => setBlatt(null);
  const ruhe = () => { setWerte({}); setPlan(null); };

  const name = notenfach.fach || "Ohne Namen", klammer = Boolean(notenfach.eingeklammert);
  const punkte = lage.punkte === null ? "–" : klammer ? "(" + punkteText(lage.punkte) + ")" : punkteText(lage.punkte);
  const dran = lage.saeulen.find((s) => s.id === (plan && gewaehlt === null ? "neu" : gewaehlt)) || (plan ? lage.saeulen.find((s) => s.neu) : lage.saeulen[0]);
  const probiert = Object.keys(werte).length > 0;
  const genau = einstellungen.punkteAnzeige === "gerundet" || lage.genau === null ? "" : lage.vonHand !== null && !lage.probiert ? "Zeugnis, gerechnet " + punkteText(lage.genau) : "genau " + punkteText(lage.genau);
  const anders = lage.probiert && lage.punkte !== lage.ohne && lage.ohne !== null;
  const satz = plan ? "Mit " + plan.punkte + (lage.punkte === lage.ohne ? " bleibst" : " stehst") + " du bei " + punkteText(lage.punkte) + "."
    : dran ? dran.name + " zählt " + prozent(dran.anteil) : "Noch nichts eingetragen.";
  const aus = ausstehendVon(notenfach), lernfach = faecher.find((f) => f.id === notenfach.subjectId);

  const planen = () => { setWerte({}); setGewaehlt(null); setPlan(plan ? null : planBeginn(notenfach)); };
  const eintragen = (leistung = null) => { setBlatt({ art: "eintragen", leistung, beginn: leistung ? null : plan }); ruhe(); };
  const gewichtung = () => { ruhe(); window.scrollTo({ top: 0 }); setBlatt({ art: "gewichtung" }); };
  const setzen = (s) => (wert) => { setGewaehlt(s.id); if (s.neu) setPlan((p) => ({ ...p, punkte: wert })); else setWerte((w) => ({ ...w, [s.id]: wert })); };
  const loeschen = async () => {
    if (!(await bestaetigen({ titel: name + " entfernen?", ja: "Entfernen", gefahr: true, text: "Das Fach und seine Punkte in " + notenfach.halbjahr + " verschwinden. Deine Karten bleiben." }))) return;
    zurueck("/punkte");
    await notenfachLoeschen(notenfach.id);
  };

  return (
    <div className={"mitte punkte punkte-fach spalten fach" + (da ? "" : " waechst")} style={fachStil(farben.get(notenfach.id))}>
      <div className="spalte-links">
      <Kopf titel={name + ", " + punkte + (punkte === "1" ? " Punkt" : " Punkte")} sichtbar={vorbei} zurueck={() => zurueck("/punkte")} rechts={
        <Menue titel={name} knopf={<SymbolKnopf symbol="mehr" titel="Mehr zum Fach" groesse={26} />}>
          <MenuePunkt symbol="waage" onClick={() => setBlatt({ art: "sorten" })}>Sorten und genaue Gewichte</MenuePunkt>
          <MenuePunkt symbol="stapel" onClick={() => setBlatt({ art: "lernfach" })}>Mit einem Fach verknüpfen</MenuePunkt>
          {lernfach && <MenuePunkt symbol="weiter" onClick={() => gehe("/fach/" + lernfach.id)}>Zu den Stapeln</MenuePunkt>}
          <ZusammenlegenPunkt onClick={() => { ruhe(); setBlatt({ art: "zusammen" }); }} />
          <hr />
          <MenuePunkt symbol="muell" gefahr onClick={loeschen}>Fach entfernen</MenuePunkt>
        </Menue>} />
      <div className="pf-block">
        <i ref={marke} className="pf-marke" />
        <h1 className={name.length > 18 ? "sehr-lang" : name.length > 11 ? "lang" : undefined}>{name}</h1>
        <span className={"punkte-riesig" + (punkte.length > 3 ? " eng" : "")} aria-live="polite">{punkte}</span>
        <p><span>{genau}</span><b>{anders ? "statt " + lage.ohne : ""}</b></p>
        <div className="saeulen">
          <div className="saeulen-reihe">
            {lage.genau !== null && <i className="saeulen-ziel" style={{ "--bei": lage.genau }} />}
            {lage.saeulen.map((s) => (
              <Saeule key={s.id} name={s.name} kurz={s.kurz} wert={s.punkte} zahl={punkteText(s.punkte)} anteil={s.anteil}
                klasse={(s === dran ? "an " : "") + (s.neu ? "neu" : "")} setzen={setzen(s)} aufTipp={() => setGewaehlt(s.id)} />
            ))}
          </div>
        </div>
      </div>
      <div className="punkte-text">
        <span aria-live="polite">{satz}</span>
        {probiert ? <button type="button" className="textknopf" onClick={() => setWerte({})}>Zurücksetzen</button>
          : <button type="button" className="textknopf" onClick={gewichtung}>Gewichtung</button>}
      </div>
      {plan && <Arten arten={eintragsArten(notenfach)} wert={plan.eintrag.id} setzen={(id) => { const eintrag = eintragsArten(notenfach).find((a) => a.id === id); setPlan({ eintrag, punkte: planPunkte(notenfach, eintrag) }); }} />}
      <div className="knopfbreit">
        <Knopf art="voll breit punkte-haupt" onClick={() => eintragen()}>Punkte eintragen</Knopf>
        <div className="knopf-paar">
          <Knopf art="gross" onClick={planen}>{plan ? "Fertig" : "Was brauche ich?"}</Knopf>
          <Knopf art="gross" onClick={() => notenfachAendern(notenfach.id, { eingeklammert: !klammer })}>{klammer ? "Mitzählen" : "Einklammern"}</Knopf>
        </div>
      </div>
      {/* Beim Ausprobieren stimmt der Satz nicht mehr. Er behält seinen Platz, sonst rutschte alles darunter hoch. */}
      <p className={"neben pf-bedarf" + (lage.probiert ? " unsichtbar" : "")}>{bedarfSatz(notenfach, hier, ziel)}</p>
      </div>

      <div className="spalte-rechts">
      <section>
        <h2>Leistungen</h2>
        {(notenfach.leistungen || []).map((l) => {
          const s = lage.saeulen.find((x) => x.id === l.id), leer = l.punkte === null || l.punkte === undefined;
          return <PunkteZeile key={l.id} name={leistungsName(notenfach, l)} neben={leer ? "noch offen" : s && !plan ? prozent(s.anteil) : ""} zahl={leer ? "–" : punkteText(l.punkte)}
            onClick={() => eintragen(l)} />;
        })}
        {!notenfach.leistungen?.length && <p className="neben">Trag deine erste Leistung ein, dann steht hier, wie viel sie zählt.</p>}
      </section>
      <section>
        <h2>So zählt es</h2>
        <PunkteZeile name="Gewichtung" neben={gewichtungsText(notenfach)} onClick={gewichtung} />
        <PunkteZeile name="Noch ausstehend" neben={aus.anzahl ? aus.anzahl + " × " + (aus.sorte?.name || "Leistung") : "nichts"} onClick={() => setBlatt({ art: "ausstehend" })} />
        <PunkteZeile name="Punkte auf dem Zeugnis" neben={lage.vonHand === null ? "noch offen" : punkteText(notenfach.endpunkte)} onClick={() => setBlatt({ art: "zeugnis" })} />
      </section>
      {verlauf.length > 1 && (
        <section>
          <h2>Über die Halbjahre</h2>
          {verlauf.map((v) => {
            const dort = faecherIm(notenfaecher, v.halbjahr).find((n) => n.fach.trim().toLowerCase() === notenfach.fach.trim().toLowerCase());
            return <PunkteZeile key={v.halbjahr} name={v.halbjahr} zahl={punkteText(v.punkte)} onClick={dort && dort.id !== notenfach.id ? () => gehe("/punkte/fach/" + dort.id) : undefined} />;
          })}
        </section>
      )}
      </div>

      {blatt?.art === "eintragen" && <Eintragen faecher={[notenfach]} fachId={notenfach.id} leistung={blatt.leistung} beginn={blatt.beginn} aufSchliessen={zu} melden={melden} />}
      {blatt?.art === "gewichtung" && <Gewichtung notenfach={notenfach} gezeigt={gezeigt} entwurf={setGewichte} aufSchliessen={zu} melden={melden} />}
      {blatt?.art === "sorten" && <Sorten notenfach={notenfach} aufSchliessen={zu} />}
      {blatt?.art === "ausstehend" && <Ausstehend notenfach={notenfach} aufSchliessen={zu} />}
      {blatt?.art === "zeugnis" && <Zeugnis notenfach={notenfach} gerechnet={lage.genau} aufSchliessen={zu} />}
      {blatt?.art === "zusammen" && <Zusammenlegen notenfachId={notenfach.id} aufSchliessen={zu} />}
      {blatt?.art === "lernfach" && <WahlBlatt titel="Welches Fach gehört dazu?" wert={notenfach.subjectId || null} aufSchliessen={zu}
        wahl={[...faecher.map((f) => ({ wert: f.id, name: f.name })), { wert: null, name: "Keins" }]} setzen={(subjectId) => notenfachAendern(notenfach.id, { subjectId })} />}
    </div>
  );
}
