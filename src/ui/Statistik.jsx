/*
 * Fortschritt: Strähne, Tagesübersicht der letzten Wochen, Beherrschung je
 * Stapel und die letzten Sitzungen.
 */

import { ZurueckKnopf } from "./basis.jsx";
import { zurueck as zurueckNach } from "./wege.js";
import React, { useMemo } from "react";
import { useDaten } from "../core/store.jsx";
import { anteileNachStufe } from "../core/fsrs.js";
import { fachZaehlung, stapelStand, zustaendeImPlan } from "../core/warteschlange.js";
import { tagesSchluessel, lerntagBeginn, anzahl, datumKurz, zeitLang } from "../core/util.js";
import { behaltenskurve } from "../core/kalibrierung.js";
import { Lernvorschlaege } from "./Nebenbei.jsx";
import { abrufeJeTag, tagesArt, TAGESPENSUM, MINDESTTAG } from "../core/straehne.js";
import { eigenleistung } from "../core/generator.js";
import { uebersicht, punkteText, noteText, punkteStufe } from "../core/noten.js";
import { punkteZuLernfach } from "../core/noten.js";
import { gehe } from "./wege.js";
import { Symbol, Balken, Leer, Knopf } from "./basis.jsx";
import Flamme from "./Flamme.jsx";
import Lernzeit, { useLernzeiten } from "./Lernzeit.jsx";
import Wochenbild from "./Wochenbild.jsx";
import BeispielRest from "./BeispielRest.jsx";

const MODUS_NAME = {
  karten: "Karteikarten", lernen: "Lernen", schreiben: "Schreiben",
  buchstabieren: "Buchstabieren", test: "Test", zuordnen: "Zuordnen", meteor: "Meteor",
  thema: "Thema abrufen", aufgabe: "Aufgabe",
};

/*
 * Punkte neben dem Lernstand.
 *
 * Die eine Zahl sagt, wie gut die Karten sitzen; die andere, ob es ankommt.
 * Erst nebeneinander sieht man den Fall, auf den es ankommt: ein Fach, das
 * fleißig geübt wird und trotzdem abrutscht.
 */
function Punktestand({ faecher, notenfaecher }) {
  const alles = useMemo(() => uebersicht(notenfaecher), [notenfaecher]);
  const jeFach = useMemo(() => faecher
    .map((f) => ({ fach: f, punkte: punkteZuLernfach(notenfaecher, f.id) }))
    .filter((x) => x.punkte), [faecher, notenfaecher]);

  if (!alles.gesamt) return null;

  const farbe = {
    gut: "var(--gruen)", solide: "var(--akzent-text)",
    wacklig: "var(--gelb)", schlecht: "var(--rot)", leer: "var(--schrift-blass)",
  };

  return (
    <>
      <h3 className="unten-4">Wie es ankommt</h3>
      <p className="klein matt" style={{ marginTop: 0, marginBottom: "var(--a-3)" }}>
        Der Lernstand oben sagt, wie gut die Karten sitzen. Diese Zahl sagt,
        ob es ankommt. Sie stammt aus deinen eingetragenen Punkten, nicht aus
        dem Lernen, die App rechnet sie nicht schön.
      </p>
      <div className="zahl-kachel unten-24">
        <div className="reihe unten-12">
          <div className="dehnen">
            <div className="klein matt">Schnitt aller Halbjahresleistungen</div>
            <div className="zahl" style={{ color: farbe[punkteStufe(alles.gesamt.punkte)] }}>
              {punkteText(alles.gesamt.punkte)} <span style={{ fontSize: "var(--s-3)" }}>Punkte</span>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="klein matt">umgerechnet</div>
            <div className="zahl">{noteText(alles.gesamt.punkte)}</div>
          </div>
        </div>

        {alles.halbjahre.some((h) => h.schnitt !== null) && (
          <div className="reihe klein" style={{ gap: "var(--a-4)", flexWrap: "wrap", marginBottom: "var(--a-2)" }}>
            {alles.halbjahre.filter((h) => h.schnitt !== null).map((h) => (
              <span key={h.id} className="matt">
                {h.id}: <strong style={{ color: farbe[punkteStufe(h.schnitt)] }}>
                  {punkteText(h.schnitt)}
                </strong>
              </span>
            ))}
          </div>
        )}

        {jeFach.length > 0 && (
          <div style={{ marginTop: "var(--a-3)", display: "grid", gap: "var(--a-2)" }}>
            <div className="klein matt">Fächer, in denen du auch lernst:</div>
            {jeFach.map(({ fach, punkte }) => (
              <div key={fach.id} className="reihe klein">
                <span className="dehnen">{fach.name}</span>
                <span className="blass">zuletzt {punkte.juengste.halbjahr}</span>
                <strong style={{ color: farbe[punkteStufe(punkte.juengste.punkte)] }}>
                  {punkteText(punkte.juengste.punkte)} P
                </strong>
              </div>
            ))}
          </div>
        )}

        <p className="klein blass" style={{ marginTop: "var(--a-3)", marginBottom: 0 }}>
          Nicht die Abiturnote, der schlichte Durchschnitt der erfassten
          Halbjahresleistungen. Mehr unter „Punkte“.
        </p>
      </div>
    </>
  );
}

export default function Statistik() {
  const {
    stapel, karten, kartenNachStapel, zustaende, stapelVon, sitzungen, reviews,
    faecher, notenfaecher, einstellungen,
  } = useDaten();

  /* Gezählt wird aus den Reviews, nicht aus den Sitzungen: Eine Sitzung wird
     erst am Ende festgehalten, ein abgebrochener Durchgang taucht also nie
     auf. Die Strähne rechnet ohnehin aus den Reviews — stünden hier andere
     Zahlen, widerspräche sich die Seite selbst. */
  const tage = useMemo(() => abrufeJeTag(reviews), [reviews]);
  const mindest = Number(einstellungen.mindesttagAbrufe) || MINDESTTAG;



  /* Die letzten 91 Tage als Streifen, beginnend am ältesten. */
  const streifen = useMemo(() => {
    const liste = [];
    const d = new Date(lerntagBeginn());
    d.setDate(d.getDate() - 90);
    for (let i = 0; i < 91; i++) {
      const schluessel = tagesSchluessel(d.getTime());
      const zahl = tage.get(schluessel) || 0;
      liste.push({ schluessel, zahl, art: tagesArt(zahl, TAGESPENSUM, mindest),
        stufe: zahl === 0 ? 0 : zahl < 10 ? 1 : zahl < 30 ? 2 : 3 });
      d.setDate(d.getDate() + 1);
    }
    return liste;
  }, [tage, mindest]);

  const gesamt = useMemo(() => {
    /* Nur Lernstände von Karten im Plan — die gelöschter Karten bleiben im
       Speicher, und „Beherrscht“ zählte sie mit, „von N Abfragen“ nicht. */
    const anteile = anteileNachStufe(zustaendeImPlan(karten, zustaende, stapelVon));
    const zaehlung = fachZaehlung(karten, zustaende, stapelVon, null);
    return { anteile, ...zaehlung, beherrscht: anteile[3] };
  }, [karten, zustaende, stapelVon]);

  const letzte = [...sitzungen].sort((a, b) => b.zeit - a.zeit).slice(0, 12);
  const kurve = useMemo(() => behaltenskurve(reviews), [reviews]);
  const eigen = useMemo(() => eigenleistung(karten), [karten]);
  const heute = tage.get(tagesSchluessel()) || 0;
  const bloecke = useLernzeiten();

  /*
   * Ohne Karten gibt es keinen Lernstand — Punkte aber schon. Wer seine
   * Zeugnisnoten fuehrt und noch keine Karteikarten angelegt hat, bekaeme
   * sonst „Noch nichts zu zeigen" zu sehen, obwohl er gerade etwas eingetragen
   * hat. Genau das waere mir mit dem neuen Abschnitt beinahe passiert.
   */
  if (!karten.length) {
    return (
      <div className="mitte">
        <div className="kopfzeile"><ZurueckKnopf onClick={() => zurueckNach("/start")} /><h1>Fortschritt</h1></div>
        <Punktestand faecher={faecher} notenfaecher={notenfaecher} />
        <Lernzeit />
        <Leer symbol="statistik" titel="Noch nichts gelernt"
          text="Hier sammeln sich bald deine Zahlen.">
          <Knopf art="voll" onClick={() => gehe("/")}>Zur Übersicht</Knopf>
        </Leer>
      </div>
    );
  }

  return (
    <div className="mitte">
      <div className="kopfzeile"><ZurueckKnopf onClick={() => zurueckNach("/start")} /><h1>Fortschritt</h1></div>

      <div className="unten-24"><Flamme /></div>

      <Lernzeit />

      {/* Von der Startseite hierher (Design Phase 2, 15.12.2026). */}
      <h3 className="unten-12">Letzte 7 Tage</h3>
      <div className="unten-24"><Wochenbild bloecke={bloecke} /></div>

      <div className="gitter" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", marginBottom: "var(--a-5)" }}>
        <div className="zahl-kachel">
          <div className="reihe klein matt"><Symbol name="haken" groesse={15} /> Beherrscht</div>
          <div className="zahl">{gesamt.beherrscht}</div>
          {/* Gezählt wird je Abfragerichtung, nicht je Karte: Land → Hauptstadt
              kann sitzen, während der Rückweg hakt. „von 102 Karten“ wäre
              darum falsch — die Zahl kann die Kartenzahl übersteigen. */}
          <div className="klein blass">von {gesamt.gesamt} Abfragen</div>
        </div>
        <div className="zahl-kachel">
          <div className="reihe klein matt"><Symbol name="uhr" groesse={15} /> Heute fällig</div>
          <div className="zahl">{gesamt.faellig}</div>
          <div className="klein blass">{heute} Antworten heute</div>
        </div>
        <div className="zahl-kachel">
          <div className="reihe klein matt"><Symbol name="stapel" groesse={15} /> Bestand</div>
          <div className="zahl">{stapel.length}</div>
          <div className="klein blass">{anzahl(karten.length, "Karte", "Karten")}</div>
        </div>
      </div>

      <h3 className="unten-12">Die letzten drei Monate</h3>
      <div className="streifen unten-8">
        {streifen.map((t) => (
          <i key={t.schluessel} data-stufe={t.stufe} data-art={t.art}
            title={t.schluessel + ": " + t.zahl + " Antworten"} />
        ))}
      </div>
      {/* Legende als Skala statt „je dunkler“: Im dunklen Design wären volle
          Tage sonst die hellsten (17.12.2026). */}
      <div className="reihe klein blass unten-32 streifen-legende" style={{ gap: "var(--a-2)" }}>
        <span>weniger</span>
        <span className="streifen" aria-hidden="true">
          {[0, 1, 2, 3].map((n) => <i key={n} data-stufe={n} />)}
        </span>
        <span>mehr beantwortete Karten am Tag</span>
      </div>

      {/* ------------------------- Behaltenskurve ------------------------- */}
      {kurve.some((k) => k.gesamt > 2) && (
        <>
          <h3 className="unten-4">Wie gut du behältst</h3>
          <p className="klein matt" style={{ marginTop: 0, marginBottom: "var(--a-3)" }}>
            Gemessen, nicht geschätzt: Wie oft du eine Karte nach diesem Abstand
            noch wusstest. Das ist die ehrlichste Zahl dieser App, und die
            einzige, die etwas darüber sagt, ob das Lernen hält.
          </p>
          <div className="zahl-kachel unten-24">
            {kurve.filter((k) => k.gesamt > 0).map((k) => (
              <div className="unten-12" key={k.tage}>
                <div className="reihe klein unten-4">
                  <span className="dehnen">
                    {k.tage === 1 ? "nach einem Tag"
                      : k.tage < 30 ? "nach " + k.tage + " Tagen"
                        : k.tage < 60 ? "nach einem Monat"
                          : k.tage < 365 ? "nach " + Math.round(k.tage / 30) + " Monaten"
                            : "nach einem Jahr"}
                  </span>
                  <span className="mono">
                    {k.quote === null ? "—" : Math.round(k.quote * 100) + " %"}
                  </span>
                  <span className="blass">({k.gesamt})</span>
                </div>
                <div className="balken">
                  <span style={{ width: (k.quote || 0) * 100 + "%",
                    background: (k.quote || 0) >= 0.85 ? "var(--gruen)"
                      : (k.quote || 0) >= 0.7 ? "var(--akzent-rand)" : "var(--gelb)" }} />
                </div>
              </div>
            ))}
            <p className="klein blass oben-4">
              Ein Abfall über die Zeit ist normal und eingeplant, deshalb kommen
              die Karten wieder. Fällt es unter zwei Drittel, ist die
              Ziel-Sicherheit des Fachs zu niedrig eingestellt.
            </p>
          </div>
        </>
      )}

      {/* ----------------------------- Punkte ----------------------------- */}
      <Punktestand faecher={faecher} notenfaecher={notenfaecher} />

      {/* -------------------------- Eigenleistung ------------------------- */}
      {eigen.gesamt > 0 && (eigen.ki_uebernommen > 0 || eigen.ki_vorderseite > 0) && (
        <>
          <h3 className="unten-4">Woher deine Karten kommen</h3>
          <p className="klein matt" style={{ marginTop: 0, marginBottom: "var(--a-3)" }}>
            Ein Deck, das überwiegend aus übernommenen Vorschlägen besteht, ist
            voll und das Gedächtnis leer. Darum steht die Zahl hier.
          </p>
          <div className="zahl-kachel unten-24">
            <div className="balken">
              <span className="fest" style={{ width: 100 * eigen.selbst / eigen.gesamt + "%" }} />
              <span className="vertraut" style={{ width: 100 * eigen.ki_vorderseite / eigen.gesamt + "%" }} />
              <span className="lernen" style={{ width: 100 * eigen.einfuhr / eigen.gesamt + "%" }} />
              <span className="neu" style={{ width: 100 * eigen.ki_uebernommen / eigen.gesamt + "%" }} />
            </div>
            <div className="reihe klein matt" style={{ marginTop: "var(--a-3)", flexWrap: "wrap", gap: "var(--a-4)" }}>
              <span>selbst geschrieben: {eigen.selbst}</span>
              <span>Rückseite selbst: {eigen.ki_vorderseite}</span>
              <span>aus Listen: {eigen.einfuhr}</span>
              <span style={{ color: eigen.anteilUebernommen > 0.3 ? "var(--gelb)" : undefined }}>
                Vorschlag übernommen: {eigen.ki_uebernommen}
              </span>
            </div>
            {eigen.anteilUebernommen > 0.3 && (
              <p className="klein" style={{ color: "var(--gelb)", marginTop: "var(--a-2)", marginBottom: 0 }}>
                Über ein Drittel deiner Karten hast du unverändert übernommen.
                Schreib die Rückseiten öfter selbst, der Unterschied ist genau
                das, was hängen bleibt.
              </p>
            )}
          </div>
        </>
      )}

      <h3 className="unten-12">Nach Stapel</h3>
      <BeispielRest className="unten-12" />
      <div style={{ display: "grid", gap: "var(--a-3)", marginBottom: "var(--a-6)" }}>
        {stapel.map((s) => {
          const eigene = kartenNachStapel.get(s.id) || [];
          if (!eigene.length) return null;
          const stand = stapelStand(eigene, zustaende, s);
          const anteile = anteileNachStufe(stand.zustaende);
          const anteil = Math.round(100 * (anteile[3] + anteile[2] * 0.6)
            / Math.max(1, stand.gesamt));
          return (
            <div key={s.id} className="zahl-kachel" style={{ cursor: "pointer" }}
              onClick={() => gehe("/stapel/" + s.id)}>
              <div className="reihe unten-8">
                <div className="dehnen">{s.title}</div>
                <span className="klein matt mono">{anteil} %</span>
              </div>
              <Balken anteile={anteile} />
              <div className="klein blass oben-8">
                {anzahl(eigene.length, "Karte", "Karten")}
                {stand.gesamt !== eigene.length && " in " + stand.gesamt + " Abfragen"}
                {" · " + anteile[3] + " beherrscht"}
              </div>
            </div>
          );
        })}
      </div>

      {letzte.length > 0 && (
        <>
          <h3 className="unten-12">Zuletzt gelernt</h3>
          <div style={{ display: "grid", gap: "var(--a-2)" }}>
            {letzte.map((s) => {
              const name = stapel.find((x) => x.id === s.setId)?.title || "Gelöschter Stapel";
              return (
                <div key={s.id} className="karten-zeile" style={{ padding: "var(--a-3) var(--a-4)" }}>
                  <div className="seite">
                    <div>{name}</div>
                    <div className="klein blass">{MODUS_NAME[s.modus] || s.modus}</div>
                  </div>
                  <div className="seite klein matt">
                    {s.gesamt ? `${s.richtig} von ${s.gesamt} richtig` : ""}
                    {s.dauer ? ` · ${zeitLang(s.dauer)}` : ""}
                    {s.punkte ? ` · ${s.punkte} Punkte` : ""}
                  </div>
                  <div className="klein blass">{datumKurz(s.zeit)}</div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {/* Alle Lernvorschläge; auf der Startseite steht höchstens einer (17.12.2026). */}
      <Lernvorschlaege />
    </div>
  );
}
