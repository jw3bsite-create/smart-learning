/*
 * Die Übersicht: Ordner und Stapel, dazu die Suche über alle Karten.
 */

import { ZurueckKnopf } from "./basis.jsx";
import { zurueck } from "../App.jsx";
import React, { useMemo, useState } from "react";
import { useDaten } from "../core/store.jsx";
import { anteileNachStufe } from "../core/fsrs.js";
import { stapelStand, heuteAnstehend } from "../core/warteschlange.js";
import { ordnerZweig, ruht } from "../core/model.js";
import { allgemeineOrdner, istFachordner, fachKennungen } from "../core/fachordner.js";
import * as beispiel from "../core/beispiel.js";
import { anzahl, datumKurz } from "../core/util.js";
import { gehe } from "../App.jsx";
import { NeueStapel } from "./Nebenbei.jsx";
import { erfragen } from "./Rueckfragen.jsx";
import {
  Symbol, SymbolKnopf, Knopf, Menue, MenuePunkt, Balken, Leer, Dialog, Rueckfrage, KLICKBAR, useMerker,
} from "./basis.jsx";
import Formel, { Vorderseite } from "./Formel.jsx";
import { klausurJeStapel, stapelSortieren, SORTIERUNGEN, FLACH, tageBis, tageText } from "../core/klausuren.js";
import { klausurMarke } from "./Klausuren.jsx";
import StapeldateiEinfuhr from "./Stapeldatei.jsx";

/* ---------------------------- Eine Stapelkachel ------------------------ */

/*
 * Die Kachel zeigt denselben Stand wie die Warteschlange, nicht den alten
 * Fächerplan: Sonst stünde auf der Startseite „30 neu“, während das Abrufen
 * dieselben Karten längst geplant hat. Dieselbe Karte darf nicht an zwei
 * Stellen zwei Wahrheiten haben.
 */
export function StapelKachel({ stapel, karten, zustaende, aufMenue, klausur = null, aufLoeschen = null }) {
  const stand = stapelStand(karten, zustaende, stapel);
  const anteile = anteileNachStufe(stand.zustaende);
  const { faellig: faellige, neu } = stand;
  return (
    <div {...KLICKBAR} className="kachel" draggable
      onDragStart={(e) => { e.dataTransfer.setData("text/kk", stapel.id); }}
      onClick={() => gehe("/stapel/" + stapel.id)}>
      <div className="reihe">
        <div className="titel dehnen">{stapel.title || "Ohne Titel"}</div>
        {/* Beim Aufräumen (Filter „Ohne Fach“, „Nie gelernt“) direkt sichtbar. */}
        {aufLoeschen && (
          <SymbolKnopf symbol="muell" titel="In den Papierkorb"
            onClick={(e) => { e.stopPropagation(); aufLoeschen(stapel); }} />
        )}
        <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" />}>
          {aufMenue(stapel)}
        </Menue>
      </div>
      {/* Die nächste Klausur, zu der der Stapel gehört (core/klausuren.js). */}
      {klausur && (() => {
        const tage = tageBis(klausur.klausur);
        return (
          <div>
            <span className={klausurMarke(tage)} title={klausur.fach.name + " · " + datumKurz(klausur.klausur.datum)}>
              {(klausur.klausur.name || "Klausur") + " " + tageText(tage)}
            </span>
          </div>
        );
      })()}
      {stapel.description && (
        <div className="klein matt" style={{
          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}>{stapel.description}</div>
      )}
      <div className="dehnen" />
      <Balken anteile={anteile} />
      <div className="reihe klein matt">
        <span>{anzahl(karten.length, "Karte", "Karten")}</span>
        {/* Ein ruhender Stapel ist nicht fällig, auch wenn Karten warten. */}
        {ruht(stapel) ? <span className="marke" title="Kommt im Abrufen nicht dran">ruht</span> : <>
          {faellige > 0 && <span className="marke gelb">{faellige} fällig</span>}
          {neu > 0 && <span className="marke" title="Noch nie abgefragt">{neu} ungesehen</span>}
        </>}
        {/* Gelernt (Wunsch des Nutzers, 1.12.2026): jede Karte schon einmal abgerufen. */}
        {stand.gesamt > 0 && neu === 0 && (
          <span className="marke gruen" title="Jede Karte dieses Stapels wurde schon abgerufen">
            <Symbol name="haken" groesse={12} /> gelernt</span>
        )}
        {/* Wann der Stapel angelegt wurde — ältere Stapel wissen es nicht. */}
        {stapel.createdAt && (
          <span className="blass" style={{ marginLeft: "auto" }} title="Angelegt am">
            {datumKurz(stapel.createdAt)}
          </span>
        )}
      </div>
    </div>
  );
}

/* -------------------------------- Suche -------------------------------- */

function Suchergebnis({ begriff }) {
  const { stapel, karten } = useDaten();
  const treffer = useMemo(() => {
    const b = begriff.toLowerCase();
    const stapelTreffer = stapel.filter((s) =>
      (s.title || "").toLowerCase().includes(b) || (s.description || "").toLowerCase().includes(b));
    const kartenTreffer = karten.filter((k) =>
      (k.term || "").toLowerCase().includes(b) || (k.definition || "").toLowerCase().includes(b))
      .slice(0, 200);
    return { stapelTreffer, kartenTreffer };
  }, [begriff, stapel, karten]);

  const nameVon = (setId) => stapel.find((s) => s.id === setId)?.title || "Ohne Titel";

  return (
    <div className="mitte">
      <div className="kopfzeile">
        <h1>Suche nach „{begriff}“</h1>
      </div>

      {treffer.stapelTreffer.length > 0 && (
        <>
          <h3 className="matt unten-12">Stapel</h3>
          <div className="gitter unten-24">
            {treffer.stapelTreffer.map((s) => (
              <div {...KLICKBAR} key={s.id} className="kachel" onClick={() => gehe("/stapel/" + s.id)}>
                <div className="titel">{s.title}</div>
                <div className="klein matt">{s.description}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {treffer.kartenTreffer.length > 0 ? (
        <>
          <h3 className="matt unten-12">
            Karten ({treffer.kartenTreffer.length})
          </h3>
          <div style={{ display: "grid", gap: "var(--a-2)" }}>
            {treffer.kartenTreffer.map((k) => (
              <div key={k.id} className="karten-zeile" style={{ cursor: "pointer" }}
                onClick={() => gehe("/stapel/" + k.setId)}>
                <div className="seite"><div className="inhalt"><Vorderseite karte={k} /></div></div>
                <div className="seite"><div className="inhalt matt"><Formel text={k.definition} /></div></div>
                <div className="klein blass">{nameVon(k.setId)}</div>
              </div>
            ))}
          </div>
        </>
      ) : treffer.stapelTreffer.length === 0 && (
        <Leer symbol="suche" titel="Nichts gefunden"
          text="Kein Stapel und keine Karte enthält diesen Text." />
      )}
    </div>
  );
}

/* --------------------------- Zum Ausprobieren --------------------------- */

/*
 * Auf einem leeren Bestand steht dieser Knopf neben dem ersten Stapel.
 *
 * Er stand zuerst nur in den Einstellungen — und war damit genau dort
 * versteckt, wo niemand nachsieht, der die App zum ersten Mal öffnet. Wer
 * nichts hat, will als Erstes sehen, was das Ding kann; wer schon Karten hat,
 * sieht diesen Knopf nie wieder.
 */
function BeispielKnopf() {
  const { neuLaden } = useDaten();
  const [laeuft, setLaeuft] = useState(false);
  return (
    <Knopf art="gross" symbol="stapel" disabled={laeuft}
      onClick={async () => {
        setLaeuft(true);
        try {
          await beispiel.beispieldatenAnlegen();
          await neuLaden();
        } finally { setLaeuft(false); }
      }}>
      {laeuft ? "Wird angelegt …" : "Beispieldaten zum Ausprobieren"}
    </Knopf>
  );
}

/* ------------------------------ Übersicht ------------------------------ */

export default function Bibliothek({ ordnerId = null, suchbegriff = null }) {
  const daten = useDaten();
  const {
    ordner, stapel, kartenNachStapel, zustaende, faecher, reviews,
    ordnerAnlegen, ordnerAendern, ordnerLoeschen,
    stapelAnlegen, stapelAendern, stapelLoeschen, stapelVervielfaeltigen,
  } = daten;
  const [verschiebt, setVerschiebt] = useState(null);
  const [liestEin, setLiestEin] = useState(false);
  const [loescht, setLoescht] = useState(null);
  /* Sortierung, gemerkt pro Gerät (Wunsch des Nutzers, 25.11.2026). */
  const [sortierung, setSortierung] = useMerker("stapelSortierung", "geaendert");
  /* Zum Aufräumen (Wunsch des Nutzers, 26.11.2026): Stapel ohne Fach und
     Stapel, aus denen nie etwas gelernt oder abgerufen wurde — etwa
     versehentlich angelegte. Quer durch alle Ordner, mit Papierkorb direkt. */
  const [zeigen, setZeigen] = useState("alle");
  const [alleWeg, setAlleWeg] = useState(false);

  /* Für Sortierung und Marken: nächste Klausur je Stapel, wann zuletzt gelernt. */
  const klausuren = useMemo(() => klausurJeStapel(faecher, stapel, ordner), [faecher, stapel, ordner]);
  const zuletzt = useMemo(() => {
    const m = new Map();
    for (const r of reviews || []) {
      if (r.deleted || !r.setId) continue;
      if ((m.get(r.setId) || 0) < r.zeit) m.set(r.setId, r.zeit);
    }
    return m;
  }, [reviews]);

  if (suchbegriff) return <Suchergebnis begriff={suchbegriff} />;

  const derOrdner = ordnerId ? ordner.find((o) => o.id === ordnerId) : null;
  // Ordner in Fächern stehen beim Fach (siehe core/fachordner.js).
  const unterordner = (ordnerId ? ordner : allgemeineOrdner(ordner, faecher))
    .filter((o) => o.parentId === (ordnerId || null))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
  /* Bei „Fällig“ und „Klausur“ zählt, was oben steht: dann auch die Stapel
     aus Unterordnern, als eine Liste. */
  const flach = FLACH.has(sortierung);
  const zweig = ordnerId ? ordnerZweig(ordner, ordnerId) : null;
  const info = (s) => {
    const k = kartenNachStapel.get(s.id) || [];
    return {
      karten: k.length,
      faellig: sortierung === "faellig" ? stapelStand(k, zustaende, s).faellig : 0,
      gelernt: zuletzt.get(s.id) ?? null,
      klausurDatum: klausuren.get(s.id)?.klausur.datum ?? null,
    };
  };
  const aufraeumen = zeigen !== "alle";
  const auswahl = (aufraeumen
    ? stapel.filter((s) => (zeigen === "ohneFach" ? !s.subjectId : !zuletzt.has(s.id)))
    : ordnerId
      ? stapel.filter((s) => (flach ? zweig.has(s.folderId) : s.folderId === ordnerId))
      : stapel).filter((s) => !s.deleted);
  /* Einmal je Stapel rechnen, nicht bei jedem Vergleich. */
  const infos = new Map(auswahl.map((s) => [s.id, info(s)]));
  const sichtbareStapel = stapelSortieren(auswahl, sortierung, (s) => infos.get(s.id));

  /* Pfad vom obersten Ordner herunter. */
  const pfad = [];
  let lauf = derOrdner;
  while (lauf) {
    pfad.unshift(lauf);
    lauf = lauf.parentId ? ordner.find((o) => o.id === lauf.parentId) : null;
  }

  /* „Heute dran“ führt ins Abrufen (bis zum 28.11.2026 führte es ins Üben,
     das keine Termine bewegt). Darum auch dieselbe Rechnung wie dort
     (`heuteAnstehend`): Stapel ohne Fach und ruhende stehen nicht hier. */
  const zuLernen = !ordnerId ? stapel.map((s) => {
    const karten = kartenNachStapel.get(s.id) || [];
    const fach = faecher.find((f) => f.id === s.subjectId);
    const heute = fach ? heuteAnstehend({
      karten, zustaende, stapelVon: (id) => (id === s.id ? s : null), faecherVon: () => faecher, fach,
    }) : null;
    return { stapel: s, karten, heute };
  }).filter((x) => x.heute?.gesamt > 0)
    .sort((a, b) => b.heute.faellig - a.heute.faellig).slice(0, 4) : [];

  const neuerStapel = async () => {
    const s = await stapelAnlegen("Neuer Stapel", ordnerId);
    gehe("/stapel/" + s.id + "/bearbeiten");
  };

  const neuerUnterordner = async () => {
    const name = await erfragen({ titel: "Neuer Ordner", platzhalter: "Name des Ordners",
      ja: "Anlegen", leerErlaubt: true });
    if (name === null) return;
    await ordnerAnlegen(name || "Neuer Ordner", ordnerId);
  };

  const menuePunkte = (s) => (
    <>
      <MenuePunkt symbol="blitz" onClick={() => gehe("/stapel/" + s.id + "/lernen")}>Lernen</MenuePunkt>
      <MenuePunkt symbol="stift" onClick={() => gehe("/stapel/" + s.id + "/bearbeiten")}>Bearbeiten</MenuePunkt>
      <MenuePunkt symbol="ordner" onClick={() => setVerschiebt(s)}>Verschieben …</MenuePunkt>
      <MenuePunkt symbol="stapel" onClick={() => stapelVervielfaeltigen(s.id)}>Kopie anlegen</MenuePunkt>
      <hr />
      <MenuePunkt symbol="muell" gefahr onClick={() => setLoescht({ art: "stapel", ...s })}>
        In den Papierkorb
      </MenuePunkt>
    </>
  );

  return (
    <div className="mitte">
      <div className="kopfzeile">
        {derOrdner && (
          <ZurueckKnopf onClick={() => zurueck(derOrdner.parentId ? "/ordner/" + derOrdner.parentId : "/")} />
        )}
        {pfad.length > 0 && (
          <nav className="pfad klein matt nur-breit" aria-label="Ablage">
            <button type="button" className="pfad-verweis" onClick={() => gehe("/")}>Alle Stapel</button>
            {pfad.map((o, i) => (
              <React.Fragment key={o.id}>
                <span aria-hidden="true">›</span>
                {i === pfad.length - 1
                  ? <span className="pfad-hier" aria-current="page">{o.name}</span>
                  : <button type="button" className="pfad-verweis"
                    onClick={() => gehe("/ordner/" + o.id)}>{o.name}</button>}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1>{derOrdner ? derOrdner.name : "Alle Stapel"}</h1>
        <div className="kopf-werkzeuge">
          <Knopf symbol="plus" onClick={neuerUnterordner}>Ordner</Knopf>
          <Knopf art="voll" symbol="plus" onClick={neuerStapel}>Stapel</Knopf>
        </div>
        <div className="kopf-mehr">
          <Menue knopf={<SymbolKnopf symbol="mehr" titel="Mehr" art="" />}>
            <MenuePunkt symbol="hinauf" onClick={() => setLiestEin(true)}>
              Stapeldatei einlesen …</MenuePunkt>
            {derOrdner && (
              <>
                <hr />
                <MenuePunkt symbol="stift" onClick={async () => {
                  const name = await erfragen({ titel: "Ordner umbenennen", vorgabe: derOrdner.name,
                    ja: "Umbenennen" });
                  if (name) ordnerAendern(derOrdner.id, { name });
                }}>Umbenennen</MenuePunkt>
                <MenuePunkt symbol="muell" gefahr
                  onClick={() => setLoescht({ art: "ordner", ...derOrdner })}>
                  Ordner löschen
                </MenuePunkt>
              </>
            )}
          </Menue>
        </div>
        {liestEin && (
          <StapeldateiEinfuhr ordnerId={ordnerId} aufSchliessen={() => setLiestEin(false)} />
        )}
      </div>

      {zuLernen.length > 0 && !aufraeumen && (
        <div className="unten-32">
          <h3 className="matt unten-12">Heute dran</h3>
          <div className="gitter">
            {zuLernen.map((x) => (
              <div {...KLICKBAR} key={x.stapel.id} className="kachel"
                onClick={() => gehe("/abrufen/" + x.stapel.subjectId + "/stapel/" + x.stapel.id)}>
                <div className="reihe">
                  <Symbol name="blitz" />
                  <div className="titel dehnen">{x.stapel.title}</div>
                </div>
                <div className="klein matt">
                  {x.heute.faellig > 0 ? x.heute.faellig + " fällig" : ""}
                  {x.heute.faellig > 0 && x.heute.neu > 0 ? " · " : ""}
                  {x.heute.neu > 0 ? x.heute.neu + " neu" : ""}
                </div>
                <div className="dehnen" />
                <Balken anteile={anteileNachStufe(stapelStand(x.karten, zustaende, x.stapel).zustaende)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {unterordner.length > 0 && !aufraeumen && (
        <div className="gitter unten-24">
          {unterordner.map((o) => {
            /* Auch die Stapel in Unterordnern zählen: Ein Ordner, der nur
               weitere Ordner enthält, meldete sonst „0 Stapel“ und sah aus wie
               ein Irrtum. */
            const zweig = ordnerZweig(ordner, o.id);
            const drin = stapel.filter((s) => zweig.has(s.folderId)).length;
            return (
              <div {...KLICKBAR} key={o.id} className="kachel" style={{ minHeight: 90 }}
                onClick={() => gehe("/ordner/" + o.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const nutzlast = e.dataTransfer.getData("text/kk");
                  if (nutzlast) stapelAendern(nutzlast, { folderId: o.id });
                }}>
                <div className="reihe">
                  <Symbol name="ordner" groesse={20} />
                  <div className="titel dehnen">{o.name}</div>
                </div>
                <div className="klein matt">{anzahl(drin, "Stapel", "Stapel")}</div>
              </div>
            );
          })}
        </div>
      )}

      {(sichtbareStapel.length > 0 || aufraeumen) && (
        <div className="reihe umbruch unten-12" style={{ gap: "var(--a-2)" }}>
          <h3 className="dehnen" style={{ margin: 0 }}>{anzahl(sichtbareStapel.length, "Stapel", "Stapel")}</h3>
          <select className="feld" style={{ width: "auto" }} value={zeigen} aria-label="Zeigen"
            onChange={(e) => setZeigen(e.target.value)}>
            <option value="alle">Alle</option>
            <option value="ohneFach">Ohne Fach</option>
            <option value="nieGelernt">Nie gelernt</option>
          </select>
          <select className="feld" style={{ width: "auto" }} value={sortierung} aria-label="Sortieren nach"
            onChange={(e) => setSortierung(e.target.value)}>
            {SORTIERUNGEN.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
      )}
      {aufraeumen && sichtbareStapel.length > 1 && (
        <div className="reihe unten-12" style={{ gap: "var(--a-2)" }}>
          <span className="klein matt dehnen">
            {zeigen === "ohneFach" ? "Stapel ohne Fach kommen im Abrufen nicht vor." : "Aus diesen Stapeln wurde noch nie etwas gelernt oder abgerufen."}
          </span>
          <Knopf art="klein" symbol="muell" onClick={() => setAlleWeg(true)}>Alle in den Papierkorb</Knopf>
        </div>
      )}

      {aufraeumen && sichtbareStapel.length === 0 ? (
        <Leer symbol="haken" titel="Nichts aufzuräumen"
          text={zeigen === "ohneFach" ? "Jeder Stapel gehört zu einem Fach." : "Aus jedem Stapel wurde schon gelernt."} />
      ) : sichtbareStapel.length === 0 ? (
        <Leer titel="Noch nichts hier"
          text="Leg einen Stapel an: von Hand, aus einer Liste oder aus einem Foto.">
          <div className="reihe" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <Knopf art="voll gross" symbol="plus" onClick={neuerStapel}>Ersten Stapel anlegen</Knopf>
            {!ordnerId && <BeispielKnopf />}
          </div>
        </Leer>
      ) : (
        <div className="gitter">
          {sichtbareStapel.map((s) => (
            <StapelKachel key={s.id} stapel={s} karten={kartenNachStapel.get(s.id) || []}
              zustaende={zustaende} aufMenue={menuePunkte} klausur={klausuren.get(s.id) || null}
              aufLoeschen={aufraeumen ? (x) => setLoescht({ art: "stapel", ...x }) : null} />
          ))}
        </div>
      )}

      {verschiebt && (
        <Dialog titel={"„" + verschiebt.title + "“ verschieben"} aufSchliessen={() => setVerschiebt(null)}>
          <div {...KLICKBAR} className="baum-zeile" onClick={() => {
            stapelAendern(verschiebt.id, { folderId: null }); setVerschiebt(null);
          }}>
            <Symbol name="buch" groesse={16} /><span className="name">Ohne Ordner</span>
          </div>
          {/* Ein Fachordner nimmt den Stapel samt Fach auf; er steht mit dem
              Namen des Fachs davor, sonst gäbe es drei „Analysis“. */}
          {[...ordner].map((o) => {
            const imFach = istFachordner(o, fachKennungen(faecher));
            const name = imFach ? (faecher.find((f) => f.id === o.subjectId)?.name + " › " + o.name) : o.name;
            return { o, imFach, name };
          }).sort((a, b) => a.name.localeCompare(b.name, "de")).map(({ o, imFach, name }) => (
            <div {...KLICKBAR} key={o.id} className="baum-zeile" onClick={() => {
              stapelAendern(verschiebt.id, imFach
                ? { folderId: o.id, subjectId: o.subjectId } : { folderId: o.id });
              setVerschiebt(null);
            }}>
              <Symbol name="ordner" groesse={16} /><span className="name">{name}</span>
            </div>
          ))}
        </Dialog>
      )}

      {alleWeg && (
        <Rueckfrage titel={anzahl(sichtbareStapel.length, "Stapel", "Stapel") + " in den Papierkorb?"}
          text="Alle hier gezeigten Stapel wandern in den Papierkorb und lassen sich von dort sechzig Tage lang zurückholen."
          bestaetigung="In den Papierkorb"
          aufNein={() => setAlleWeg(false)}
          aufJa={async () => {
            for (const s of sichtbareStapel) await stapelLoeschen(s.id);
            setAlleWeg(false);
          }} />
      )}

      {/* Von der Startseite hierher (17.12.2026). */}
      {!derOrdner && <NeueStapel />}

      {loescht && (
        <Rueckfrage
          titel={loescht.art === "ordner" ? "Ordner löschen?" : "Stapel löschen?"}
          text={loescht.art === "ordner"
            ? "Der Ordner wandert samt allen Stapeln darin in den Papierkorb. Von dort lässt sich alles zurückholen."
            : "Der Stapel wandert in den Papierkorb und lässt sich von dort zurückholen."}
          aufNein={() => setLoescht(null)}
          aufJa={() => {
            if (loescht.art === "ordner") { ordnerLoeschen(loescht.id); gehe("/"); }
            else stapelLoeschen(loescht.id);
            setLoescht(null);
          }} />
      )}
    </div>
  );
}
