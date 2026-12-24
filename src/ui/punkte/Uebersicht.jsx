/* Ein Halbjahr oder das Abi: große Zahl, Zielbalken, Säulen, darunter Zeilen. */

import React, { useEffect, useMemo, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import {
  ABI_MAX, HALBJAHR_IDS, PUNKTE_MAX, abiStand, faecherIm, fachPunkte, halbjahrBedarf, punkteAnzeige, punkteText, uebernahmeVorschlaege,
} from "../../core/noten.js";
import { abiLage, abiSatz, halbjahrLage, mitKomma, mitProbe, offeneSatz, schnittSatz } from "../../core/punkteseite.js";
import { aufzaehlung, ausVorigem, fehlendeFaecher, gefragtKennung, ohneKennung, ohneSatz, vorigesHalbjahr } from "../../core/halbjahrwechsel.js";
import { fachStil } from "../../core/aussehen.js";
import { gehe, zurueck } from "../wege.js";
import { HilfeLink, Knopf, Leer, Menue, MenuePunkt, Pillen, SymbolKnopf, ZurueckKnopf, useMerker } from "../basis.jsx";
import Balken from "../Balken.jsx";
import { useKurzmeldung } from "../Kurzmeldung.jsx";
import { stellenGelesen } from "../stellen.js";
import { beantworten, useBeantwortet } from "./beantwortet.js";
import Saeule from "./Saeule.jsx";
import Eintragen from "./Eintragen.jsx";
import { Anzeige, FachAnlegen, FaecherUebernehmen, GewichtungAlle, ZielBlatt, Ziele, ausVorlage } from "./Blaetter.jsx";

const NAME = (h) => (h === "abi" ? "Abi" : h);

/** Eine Zeile unter den Säulen; mit Farbe trägt sie vorn einen Strich. */
export function PunkteZeile({ name, neben, zahl, farbe, art = "", onClick }) {
  const Was = onClick ? "button" : "div";
  return (
    <Was {...(onClick ? { type: "button", onClick } : {})} className="listenzeile punkte-zeile">
      {farbe && <i className="fach punkte-strich" style={fachStil(farbe)} />}
      <span className="dehnen zeile-name">{name}</span>
      {neben && <span className="zeile-wert">{neben}</span>}
      {zahl !== undefined && <span className={"punkte-zahl " + art}>{zahl}</span>}
    </Was>
  );
}

/** Die Säulen wachsen beim Öffnen vom Boden herauf. */
export function useStehtDa() {
  const [da, setDa] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDa(true), 40); return () => clearTimeout(t); }, []);
  return da;
}

export default function Uebersicht({ halbjahr, waehlen, laufend, farben }) {
  const { notenfaecher: alle, faecher, einstellungen, setzeEinstellung, notenfaecherAnlegen, notenfaecherZuruecknehmen } = useDaten();
  const ziele = einstellungen.ziele || {}, anzeige = einstellungen.punkteAnzeige || "beide", abi = halbjahr === "abi";
  const [probe, setProbe] = useState({}), [zuletzt, setZuletzt] = useState(null), [blatt, setBlatt] = useState(null);
  const [melden, meldung] = useKurzmeldung();
  const da = useStehtDa();
  const zu = () => setBlatt(null);
  const beantwortet = useBeantwortet();
  const wechseln = (h) => {
    setProbe({}); setZuletzt(null); waehlen(h);
    /* Ein leeres Halbjahr fragt beim ersten Mal, ob die Fächer mitkommen. Erst
       wenn der Bestand gelesen ist: Vielleicht kam die Antwort vom anderen Gerät. */
    if (h !== "abi" && stellenGelesen() && !beantwortet[gefragtKennung(h)] && !faecherIm(alle, h).length && vorigesHalbjahr(alle, h)) setBlatt("mitnehmen");
  };
  /* Der Satz unter den Säulen steht nur, bis man beides einmal getan hat. */
  const [getan, setGetan] = useMerker("saeulenHinweis", {});
  const merken = (was) => { if (!abi && !getan[was]) setGetan((g) => ({ ...g, [was]: true })); };
  const probieren = (id) => (wert) => { merken("gezogen"); setZuletzt(id); setProbe((p) => { const neu = { ...p, [id]: wert }; if (wert === null) delete neu[id]; return neu; }); };

  const lage = useMemo(() => (abi ? null : halbjahrLage({ alle, halbjahr, ziele, probe })), [abi, alle, halbjahr, ziele, probe]);
  const stand = useMemo(() => (abi ? abiLage({ alle, ziele, laufend, probe }) : abiStand(mitProbe(alle, probe), ziele.abi ?? null, laufend)), [abi, alle, ziele, laufend, probe]);
  const vorher = useMemo(() => (abi ? abiLage({ alle, ziele, laufend }).wert : lage.vorher), [abi, alle, ziele, laufend, lage]);
  const hier = useMemo(() => (abi ? [] : faecherIm(alle, halbjahr).sort((a, b) => Boolean(a.eingeklammert) - Boolean(b.eingeklammert))), [abi, alle, halbjahr]);
  const vorschlaege = useMemo(() => (abi ? [] : uebernahmeVorschlaege(alle, halbjahr, faecher)), [abi, alle, halbjahr, faecher]);

  const fehlt = useMemo(() => (abi ? [] : fehlendeFaecher(alle, halbjahr, faecher, beantwortet)), [abi, alle, halbjahr, faecher, beantwortet]);
  const ohne = useMemo(() => ohneSatz(alle, beantwortet), [alle, beantwortet]);

  /* Beginnt damit ein Halbjahr, ist auch das Abgewählte beantwortet: Es fehlt dann nicht. */
  const uebernehmen = async (vorlagen) => {
    const war = einstellungen.aktuellesHalbjahr, abgewaehlt = hier.length ? [] : ausVorigem(alle, halbjahr, faecher)
      .filter((v) => !vorlagen.some((x) => x.fach === v.fach)).map((v) => ohneKennung(halbjahr, v.fach)).filter((id) => !beantwortet[id]);
    zu();
    beantworten([...(hier.length ? [] : [gefragtKennung(halbjahr)]), ...abgewaehlt]);
    const neu = await notenfaecherAnlegen(vorlagen.map((v) => ausVorlage(halbjahr, v)));
    waehlen(halbjahr, true);
    melden((neu.length === 1 ? neu[0].fach : neu.length + " Fächer") + " übernommen", { knopf: "Zurücknehmen", zurueck: async () => {
      await notenfaecherZuruecknehmen(neu.map((n) => n.id));
      beantworten(abgewaehlt, false);
      if (war !== halbjahr) await setzeEinstellung("aktuellesHalbjahr", war);
    } });
  };
  const gehoertNicht = () => {
    const ids = fehlt.map((v) => ohneKennung(halbjahr, v.fach));
    beantworten(ids);
    melden(aufzaehlung(fehlt.map((v) => v.fach), 2) + (ids.length === 1 ? " gehört" : " gehören") + " nicht zu " + halbjahr, { knopf: "Zurücknehmen", zurueck: () => beantworten(ids, false) });
  };

  const hoch = Math.round(abi ? stand.wert ?? 0 : stand.hochgerechnet ?? stand.erreicht);
  const saeulen = abi ? stand.saeulen : lage.saeulen;
  const probiert = saeulen.some((s) => s.probiert), dran = saeulen.find((s) => s.id === zuletzt) || null;
  const ziel = abi ? null : lage.ziel.wert, leer = !abi && lage.leer;
  const gar = !alle.some((n) => !n.deleted);

  let gross, unter = null;
  if (abi) { gross = stand.wert === null ? "–" : String(hoch); unter = stand.ziel === null ? "Ziel setzen" : "Ziel " + stand.ziel; }
  else if (leer) { gross = ziel === null ? "–" : ziel > PUNKTE_MAX ? "> 15" : mitKomma(ziel); unter = ziel === null ? "Ziel setzen" : "brauchst du"; }
  else {
    gross = mitKomma(anzeige === "genau" ? lage.genau : lage.schnitt);
    unter = ziel === null ? "Ziel setzen" : "Ziel " + (ziel > PUNKTE_MAX ? "über 15" : punkteText(ziel));
  }
  const jetzt = abi ? stand.wert : lage.schnitt, d = leer || jetzt === null || vorher === null ? 0 : jetzt - vorher;
  const delta = Math.abs(d) < (abi ? 0.5 : 0.05) ? "" : (d > 0 ? "+" : "−") + (abi ? Math.abs(Math.round(jetzt) - Math.round(vorher)) : mitKomma(Math.abs(d)));

  /* Im Abi ist immer eine Säule gewählt, anfangs die nächste offene. */
  const wo = abi ? dran?.id ?? Math.min(4, HALBJAHR_IDS.indexOf(laufend) + 1) : null, linie = abi ? stand.noetig : ziel;
  let text;
  if (abi) {
    const s = saeulen[wo];
    text = s.name + (s.probiert ? ", ausprobiert" : s.lage === "fest" ? (s.id === 4 ? " stehen fest" : " steht fest") : s.lage === "laufend" ? " läuft noch" : ", hochgerechnet");
    if (stand.wert === null) text = "Noch keine Punkte eingetragen.";
  } else if (leer) text = lage.hinter ? "Blass dahinter: " + lage.hinter : "Noch keine Punkte in " + halbjahr + ".";
  else text = dran?.probiert ? dran.name + ", " + dran.punkte + (dran.sonst === null ? "" : " statt " + dran.sonst) : probiert ? "Nur ausprobiert" : fehlt.length || (getan.gezogen && getan.getippt) ? "" : "Halten und ziehen probiert aus, Tippen öffnet.";

  const zumBalken = [ohne, Math.round(stand.verschenkt) > 0 && "Rot holst du auch mit lauter 15 nicht mehr."].filter(Boolean);
  const eintragen = () => { setProbe({}); setBlatt("eintragen"); };
  const zielBlatt = { art: abi ? "abi" : halbjahr };
  const bedarf = abi || !hier.length ? "" : offeneSatz(halbjahrBedarf(faecherIm(alle, halbjahr), ziel));

  const kopf = (
    <header className="kopf punkte-kopfzeile">
      <ZurueckKnopf onClick={() => zurueck("/mehr")} />
      <Pillen label="Halbjahr" wahl={[...HALBJAHR_IDS, "abi"].map((h) => ({ wert: h, name: NAME(h) }))} wert={halbjahr} setzen={wechseln} />
      <Menue titel="Punkte" knopf={<SymbolKnopf symbol="mehr" titel="Gewichtung, Ziele und Fächer" />}>
        {!abi && <MenuePunkt symbol="plus" onClick={() => setBlatt("anlegen")}>Fach hinzufügen</MenuePunkt>}
        {vorschlaege.length > 0 && <MenuePunkt symbol="herunter" onClick={() => setBlatt("uebernehmen")}>Fächer übernehmen</MenuePunkt>}
        {!abi && <hr />}
        <MenuePunkt symbol="ziel" onClick={() => setBlatt("ziele")}>Ziele</MenuePunkt>
        <MenuePunkt symbol="waage" onClick={() => setBlatt("gewichtung")}>Gewichtung für alle Fächer</MenuePunkt>
        <MenuePunkt symbol="regler" onClick={() => setBlatt("anzeige")}>Gerundet oder genau</MenuePunkt>
        <hr />
        <MenuePunkt symbol="frage" onClick={() => gehe("/hilfe/punkte-schnitt")}>Wie das gerechnet wird</MenuePunkt>
      </Menue>
    </header>
  );
  const blaetter = (
    <>
      {blatt === "eintragen" && <Eintragen faecher={hier} fachId={typeof zuletzt === "string" ? zuletzt : hier[0]?.id} farben={farben} aufSchliessen={zu} melden={melden} />}
      {blatt === "anlegen" && <FachAnlegen halbjahr={halbjahr} vorschlaege={vorschlaege} aufFertig={(id) => { waehlen(halbjahr, true); zu(); if (id) gehe("/punkte/fach/" + id); }} aufSchliessen={zu} />}
      {blatt === "uebernehmen" && <FaecherUebernehmen halbjahr={halbjahr} vorschlaege={vorschlaege} aufFertig={uebernehmen} aufSchliessen={zu} />}
      {blatt === "fehlende" && <FaecherUebernehmen halbjahr={halbjahr} vorschlaege={fehlt} aufFertig={uebernehmen} aufSchliessen={zu} />}
      {blatt === "mitnehmen" && <FaecherUebernehmen halbjahr={halbjahr} vorschlaege={ausVorigem(alle, halbjahr, faecher)} titel={"Fächer aus " + vorigesHalbjahr(alle, halbjahr) + " übernehmen?"}
        aufFertig={uebernehmen} aufSchliessen={() => { beantworten([gefragtKennung(halbjahr)]); zu(); }} />}
      {blatt === "ziel" && <ZielBlatt {...zielBlatt} aufSchliessen={zu} />}
      {blatt === "ziele" && <Ziele aufSchliessen={zu} />}
      {blatt === "gewichtung" && <GewichtungAlle aufSchliessen={zu} />}
      {blatt === "anzeige" && <Anzeige aufSchliessen={zu} />}
      {meldung}
    </>
  );

  if (gar) {
    return (
      <div className="mitte punkte">
        {kopf}
        <h1 className="seite-titel">Punkte</h1>
        <Leer titel="Noch keine Fächer" text="Trag ein, was du an Punkten bekommst. Dann siehst du hier deinen Schnitt, dein Ziel fürs Abi und was du dafür noch brauchst.">
          {!abi && vorschlaege.length > 0 && <Knopf art="voll breit" onClick={() => setBlatt("uebernehmen")}>Fächer übernehmen</Knopf>}
          <Knopf art={(vorschlaege.length ? "" : "voll ") + "breit"} onClick={() => { if (abi) wechseln(laufend); setBlatt("anlegen"); }}>Fach anlegen</Knopf>
        </Leer>
        {blaetter}
      </div>
    );
  }

  return (
    <div className={"mitte punkte spalten" + (da ? "" : " waechst")}>
      <div className="spalte-links">
      {kopf}
      <h1 className="nur-vorlesen">Punkte, {NAME(halbjahr)}</h1>
      <div className="punkte-stand">
        <span className={"punkte-riesig" + (leer ? " neben" : "")} aria-live="polite">{gross}</span>
        <button type="button" onClick={() => setBlatt("ziel")}><b>{delta}</b><span className="neben">{unter}</span></button>
      </div>
      <button type="button" className={"punkte-abi" + (abi ? " dick" : "")} onClick={() => (abi ? setBlatt("ziel") : wechseln("abi"))}>
        <span><span className="neben">Abi</span><span><b>{hoch}</b><span className="neben">{stand.ziel === null ? " von " + ABI_MAX : ", Ziel " + stand.ziel}</span></span></span>
        <Balken max={ABI_MAX} erreicht={stand.erreicht} verschenkt={stand.verschenkt} hochgerechnet={abi ? stand.wert : stand.hochgerechnet} ziel={stand.ziel} />
      </button>
      {zumBalken.map((satz) => <p key={satz} className="neben punkte-balkentext">{satz}</p>)}

      {saeulen.length > 0 && (
        <div className={"saeulen" + (abi ? " weit" : "") + (leer ? " leer" : "")} style={{ "--n": saeulen.length }}>
          <div className="saeulen-reihe">
            {linie !== null && linie > 0 && linie <= PUNKTE_MAX && <i className="saeulen-ziel" style={{ "--bei": linie }} />}
            {saeulen.map((s) => (
              <Saeule key={s.id ?? s.name} name={s.name + (s.klammer ? ", eingeklammert" : "")} kurz={s.kurz} wert={leer ? null : s.punkte}
                geist={s.klammer ? null : s.sonst ?? 0} zahl={leer || s.punkte === null ? "" : abi ? mitKomma(s.punkte) : s.klammer ? "(" + s.punkte + ")" : s.punkte}
                klasse={(s.probiert ? "an " : "") + (s.klammer ? "klammer " : "") + (abi ? s.lage + (s.id === wo ? " gewaehlt" : "") : "fach")}
                stil={abi ? null : fachStil(farben.get(s.id))}
                setzen={leer || (abi && (s.lage === "fest" || stand.wert === null)) ? null : probieren(s.id)}
                aufTipp={abi ? () => setZuletzt(s.id) : s.id ? () => { merken("getippt"); gehe("/punkte/fach/" + s.id); } : undefined} />
            ))}
          </div>
        </div>
      )}
      {fehlt.length > 0 && (
        <div className="punkte-fehlt">
          <p>{aufzaehlung(fehlt.map((v) => v.fach))} {fehlt.length === 1 ? "fehlt" : "fehlen"} hier</p>
          <button type="button" className="textknopf" onClick={() => (fehlt.length > 1 || fehlt[0].aehnlich ? setBlatt("fehlende") : uebernehmen(fehlt))}>Übernehmen</button>
          <button type="button" className="textknopf ruhig" onClick={gehoertNicht}>Gehört nicht dazu</button>
        </div>
      )}
      {(text || !fehlt.length) && <div className="punkte-text">
        <span aria-live="polite">{text}</span>
        {probiert && <button type="button" className="textknopf" onClick={() => setProbe({})}>Zurücksetzen</button>}
      </div>}
      <div className="knopfbreit">
        {abi ? <Knopf art="voll breit punkte-haupt" onClick={() => setBlatt("ziel")}>{stand.ziel === null ? "Ziel setzen" : "Ziel ändern"}</Knopf>
          : hier.length ? <Knopf art="voll breit punkte-haupt" onClick={eintragen}>Punkte eintragen</Knopf>
            : <Knopf art="voll breit punkte-haupt" onClick={() => setBlatt(vorschlaege.length ? "uebernehmen" : "anlegen")}>{vorschlaege.length ? "Fächer übernehmen" : "Fach anlegen"}</Knopf>}
      </div>
      </div>

      <div className="spalte-rechts">
      {abi && (
        <section>
          <h2>So steht es</h2>
          <PunkteZeile name="Schon sicher" zahl={Math.round(stand.erreicht)} art="sicher" />
          <PunkteZeile name="Verschenkt" zahl={Math.round(stand.verschenkt)} art="verschenkt" />
          <PunkteZeile name="Hochgerechnet" zahl={stand.wert === null ? "–" : hoch} art="hoch" />
          <PunkteZeile name="Ziel" zahl={stand.ziel ?? "–"} onClick={() => setBlatt("ziel")} />
          <p className="neben">{abiSatz(stand)} <HilfeLink frage="ziele" titel="Wie wird das gerechnet?" /></p>
        </section>
      )}
      {leer && (
        <section>
          <h2>Halbjahr {halbjahr}</h2>
          {ziel !== null && <PunkteZeile name="Nötig im Schnitt" zahl={ziel > PUNKTE_MAX ? "> 15" : mitKomma(ziel)} />}
          {lage.hinter && <PunkteZeile name={"In " + lage.hinter + " geschafft"} zahl={mitKomma(lage.davorSchnitt)} art="neben" />}
          <p className="neben">{ziel === null ? "Setz dir ein Ziel, dann steht hier, was du dafür brauchst."
            : ziel > PUNKTE_MAX ? "Dein Abi-Ziel ist mit dieser Rechnung nicht mehr erreichbar, ein niedrigeres passt besser."
              : lage.ziel.automatisch ? "Damit kommst du am Ende auf " + ziele.abi + " Punkte." : "Das ist dein Ziel für dieses Halbjahr."}</p>
        </section>
      )}
      {!abi && hier.length > 0 && (
        <section>
          <h2>Fächer</h2>
          {hier.map((n) => {
            const s = fachPunkte(n), z = punkteAnzeige(s, anzeige), zahl = s.punkte === null ? "–" : punkteText(z.haupt);
            return <PunkteZeile key={n.id} name={n.fach || "Ohne Namen"} farbe={farben.get(n.id)} onClick={() => gehe("/punkte/fach/" + n.id)}
              neben={n.eingeklammert ? "zählt nicht" : s.punkte === null ? "noch nichts" : s.vonHand !== null ? "vom Zeugnis" : anzeige === "beide" ? "genau " + punkteText(s.genau) : ""}
              zahl={n.eingeklammert && s.punkte !== null ? "(" + zahl + ")" : zahl} />;
          })}
          {(bedarf || !leer) && <p className="neben">{[bedarf, leer ? "" : schnittSatz(alle, halbjahrLage({ alle, halbjahr, ziele }))].filter(Boolean).join(" ")}</p>}
        </section>
      )}
      </div>
      {blaetter}
    </div>
  );
}
