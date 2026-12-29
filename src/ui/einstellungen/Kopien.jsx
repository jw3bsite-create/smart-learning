/*
 * Ältere Stände zurückholen: die Kopien, die Anchor selbst anlegt (auf dem
 * Gerät und in der Cloud), und was beim Abgleich gegen eine jüngere Änderung
 * verloren hat.
 */

import React, { useEffect, useState } from "react";
import { useDaten } from "../../core/store.jsx";
import * as tagessicherung from "../../core/tagessicherung.js";
import { sicherungen, kopieAlsSicherung } from "../../core/db.js";
import { anzahl } from "../../core/util.js";
import { bestaetigen } from "../Rueckfragen.jsx";
import { Dialog, Knopf, Zeile } from "../basis.jsx";

/* Wofür eine Kopie angelegt wurde. */
const GRUND = { umbau: "vor einem Umbau", "vor-ersetzen": "vor dem Ersetzen", "vor-dazulegen": "vor dem Dazulegen", taeglich: "tägliche Kopie" };
const grundVon = (g) => GRUND[g] || (String(g || "").startsWith("vor-umstellung") ? "vor einer Umstellung" : "Kopie");
const datum = (zeit, mitUhr = true) => new Date(zeit).toLocaleString("de-DE", { weekday: "short", day: "numeric", month: "long", ...(mitUhr ? { hour: "2-digit", minute: "2-digit" } : {}) });

export default function Kopien({ setMeldung }) {
  const { ausSicherung, unterlegeneLesen, unterlegeneZurueck } = useDaten();
  const [hier, setHier] = useState(null);              // null: noch nicht gelesen, dann steht auch nicht „keine“ da
  const [cloud, setCloud] = useState([]);
  const [unterlegen, setUnterlegen] = useState([]);
  const [offen, setOffen] = useState(null);
  const lesen = () => {
    sicherungen().then(setHier).catch(() => {});
    tagessicherung.wolkenSicherungen().then(setCloud).catch(() => {});
    unterlegeneLesen().then(setUnterlegen).catch(() => {});
  };
  useEffect(lesen, []);

  const zurueck = async (wann, holen) => {
    if (!(await bestaetigen({ titel: "Diesen Stand zurückholen?", ja: "Zurückholen",
      text: "Du bekommst den Stand vom " + wann + ". Was seither dazukam, auch Antworten und Punkte, ist dann weg. Der jetzige Stand liegt danach hier unter den Kopien, Bilder und Aufnahmen bleiben." }))) return;
    setOffen(null);
    try {
      const stand = await holen();
      if (!stand) throw new Error("Diese Kopie ist nicht mehr da.");
      await ausSicherung(stand, true);
      setMeldung({ gut: true, text: "Zurückgeholt: der Stand vom " + wann + "." });
      lesen();
    } catch (f) { setMeldung({ gut: false, text: "Das ist gescheitert, dein Stand ist unverändert: " + (f?.message || f) }); }
  };
  const fassung = async (u) => {
    const ja = await unterlegeneZurueck(u.id);
    setMeldung(ja ? { gut: true, text: "„" + u.name + "“ steht wieder so da." } : { gut: false, text: "Das ging nicht, " + u.art + " „" + u.name + "“ gibt es nicht mehr." });
    if (unterlegen.length === 1) setOffen(null);
    lesen();
  };
  const zu = () => setOffen(null);

  return (
    <>
      <Zeile name="Kopien auf diesem Gerät" wert={hier && (hier.length || "keine")} disabled={!hier?.length} onClick={() => setOffen("hier")} />
      {cloud.length > 0 && <Zeile name="Kopien in der Cloud" wert={cloud.length} onClick={() => setOffen("cloud")} />}
      {unterlegen.length > 0 && <Zeile name="Überschriebene Änderungen" wert={unterlegen.length} onClick={() => setOffen("unterlegen")} />}
      {offen === "hier" && (
        <Dialog titel="Kopien auf diesem Gerät" aufSchliessen={zu}>
          <p className="neben unten-12">Jeden Tag und vor jedem Einlesen legt Anchor eine Kopie an, ohne Bilder und Aufnahmen.</p>
          {hier.map((k) => <Zeile key={k.id} name={datum(k.zeit)} unter={anzahl(k.umfang?.cards ?? 0, "Karte", "Karten") + ", " + grundVon(k.grund)} onClick={() => zurueck(datum(k.zeit), () => kopieAlsSicherung(k.id))} />)}
        </Dialog>)}
      {offen === "cloud" && (
        <Dialog titel="Kopien in der Cloud" aufSchliessen={zu}>
          <p className="neben unten-12">Eine am Tag, die letzten {tagessicherung.WOLKE_TAGE} bleiben, auch wenn der Browser alles vergisst.</p>
          {cloud.map((s) => { const d = datum(s.tag + "T12:00", false); return <Zeile key={s.name} name={d} onClick={() => zurueck(d, () => tagessicherung.wolkenSicherungLaden(s.name))} />; })}
        </Dialog>)}
      {offen === "unterlegen" && (
        <Dialog titel="Überschriebene Änderungen" aufSchliessen={zu}>
          <p className="neben unten-12">Zwei Geräte haben dasselbe geändert, die spätere Änderung gilt. Die frühere bleibt 90 Tage hier.</p>
          {unterlegen.map((u) => (
            <div key={u.id} className="listenzeile unterlegen">
              <span className="dehnen">
                <span className="zeile-name">{u.name}</span>
                {u.felder.map((f) => <span key={f.feld} className="zeile-unter">{f.name}: {f.wert}</span>)}
                <span className="zeile-unter">{u.art}, {datum(u.zeit)}</span>
              </span>
              <Knopf art="klein" onClick={() => fassung(u)}>Zurückholen</Knopf>
            </div>))}
        </Dialog>)}
    </>
  );
}
