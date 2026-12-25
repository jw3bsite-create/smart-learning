/*
 * Die Lerntage als Strichliste mit Anker: vier Striche, der fünfte quer
 * darüber, die Zahl darunter sagt das Ganze. Gezählt wird nicht hier, sondern
 * in core/straehne.js.
 */

import { ankerBild, ansatzWeg } from "./ankerbild.js";
import { straehne } from "./straehne.js";
import { anzahl, tagesSchluessel } from "./util.js";

const r = (x) => Math.round(x * 100) / 100;
/*
 * Links hängt der Anker, daneben stehen die Striche, leicht
 * gezeichnet, der fünfte quer. Heute noch offen: Der Anker ist aus, alles ist
 * gedämpft. Zählt der Tag, leuchtet er. Aus der Vorlage des Nutzers vom
 * 25.12.2026 (Variante „Anker leuchtet auf“), Maße in ihren Punkten.
 */

/** So breit ist die Zeichnung mit 25 Strichen, so hoch immer. `anker`: Punkt, um den er schwingt, `faden` die Länge der Schnur. */
export const ANKERLISTE = { breite: 340, hoehe: 60, anker: { x: 20, y: 2, faden: 20, k: 2, w: 2, b: 1.9 }, glut: { x: 20, y: 42, r: 46 }, ab: 58 };
/** Wie blass etwas ist, solange heute noch offen ist: die Striche, der von heute, der Anker (in `--neben`). */
export const OFFEN = { striche: 0.5, heute: 0.2, anker: 0.5 };
const HOECHSTENS = 25, OBEN = 8;

/* Ein fester Zufall von −1 bis 1 für einen Tag. */
const z = (tag, k) => { const v = Math.sin(tag * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
const f1 = (x) => x.toFixed(1);
function gezeichnet(tag, x, quer) {
  if (quer) {
    const a = x - 50 + z(tag, 1) * 1.5, b = x - 3 + z(tag, 2) * 1.5, y1 = OBEN + 37 + z(tag, 3) * 2, y2 = OBEN + 19 + z(tag, 4) * 2;
    return `M${f1(a)} ${f1(y1)}Q${f1((a + b) / 2)} ${f1((y1 + y2) / 2 + 1.2 + z(tag, 5))} ${f1(b)} ${f1(y2)}`;
  }
  const o = x + z(tag, 1) * 1.1, u = x + z(tag, 2) * 1.5 - 0.5, a = OBEN + 10 + z(tag, 3) * 1.7, b = OBEN + 46 + z(tag, 4) * 2;
  return `M${f1(o)} ${f1(a)}Q${f1((o + u) / 2 + z(tag, 5) * 1.3)} ${OBEN + 28} ${f1(u)} ${f1(b)}`;
}

/**
 * `nummern`: die Lerntage der Reihe als Tagesnummern (core/straehne.js), der
 * letzte ist heute, ob er schon zählt oder nicht. → { striche, breite, mehr }
 *
 * Wie ein Strich aussieht, hängt nur am Tag selbst: So bleibt er derselbe,
 * wenn links welche wegfallen, eine Reihe reißt oder ein anderes Gerät
 * zeichnet. Ob er quer steht, hängt an seiner Stelle in der Reihe, sonst
 * ergäben die Bündel nicht mehr die Zahl darunter.
 */
export function ankerliste(nummern) {
  const n = nummern.length, ab = n > HOECHSTENS ? Math.ceil((n - HOECHSTENS) / 5) * 5 : 0;
  const striche = [];
  let x = ANKERLISTE.ab;
  for (let i = ab; i < n; i += 1) {
    const quer = i % 5 === 4;
    striche.push({ d: gezeichnet(nummern[i], x, quer), dicke: (2.8 + z(nummern[i], 6) * 0.25).toFixed(2), quer });
    x += quer ? 9 : 11.2;
  }
  return { striche, breite: r(x), mehr: ab > 0 };
}

/**
 * Was die Strichliste zeigt: `{ tag, tage, heute, nummern }`, null, solange ältere
 * Antworten noch laden. Die Zahl aus einem Teil der Antworten wäre falsch.
 */
export function strichStand(reviews, { verlaufDa = true, mindest, jetzt = Date.now() } = {}) {
  if (!verlaufDa) return null;
  const s = straehne(reviews, { mindest, jetzt });
  return { tag: tagesSchluessel(jetzt), tage: s.laenge, heute: s.heuteGeschafft || s.heuteGehalten, nummern: s.nummern };
}

/** Für Vorleseprogramme. */
export const strichSatz = ({ tage, heute }) => anzahl(tage, "Tag", "Tage") + " am Stück, heute " + (heute ? "gelernt" : "noch offen");

/**
 * Dieselbe Zeichnung als Text für ein SVG, ohne Bewegung (werkzeug/widget).
 * `farben`: { an, aus }. `id` unterscheidet mehrere auf einer Seite.
 */
export function ankerlisteBild(nummern, heute, { an, aus }, id = "sl") {
  const { striche, mehr } = ankerliste(nummern), { anker: a, glut, breite, hoehe, ab } = ANKERLISTE, farbe = heute ? an : aus;
  return `<defs><radialGradient id="${id}g"><stop offset="0" stop-color="${an}" stop-opacity=".5"/><stop offset=".45" stop-color="${an}" stop-opacity=".16"/><stop offset="1" stop-color="${an}" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${id}v" gradientUnits="userSpaceOnUse" x1="${ab - 4}" x2="${ab + 52}" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="${mehr ? 0.06 : 1}"/><stop offset="1" stop-color="#fff"/></linearGradient>`
    + `<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${breite}" height="${hoehe}"><rect width="${breite}" height="${hoehe}" fill="url(#${id}v)"/></mask></defs>`
    + (heute ? `<circle cx="${glut.x}" cy="${glut.y}" r="${glut.r}" fill="url(#${id}g)"/>` : "")
    + `<g opacity="${heute ? 1 : OFFEN.anker}"><path d="M${a.x} ${a.y}v${a.faden}" stroke="${farbe}" stroke-width="${a.b}" stroke-linecap="round"/><path transform="translate(${a.x} ${a.y + a.faden})" d="${ansatzWeg(a.k, a.w, a.b)}" fill="${farbe}"/>${ankerBild(a.x, a.y + a.faden, a.k, farbe, a.w)}</g>`
    + `<g mask="url(#${id}m)" fill="none" stroke="${an}" stroke-linecap="round">${striche.map((s, i) => `<path d="${s.d}" stroke-width="${s.dicke}" opacity="${heute ? 1 : i === striche.length - 1 ? OFFEN.heute : OFFEN.striche}"/>`).join("")}</g>`;
}
