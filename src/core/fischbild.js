/*
 * Der Anglerfisch mit dem Anker, seine Nachbarn in der Tiefe und die Zeichen
 * der App. Die Zeichnungen stammen aus der Vorlage des Nutzers vom 24.12.2026
 * und sind Pfad für Pfad übernommen: Hier wird nichts nachgezeichnet, sonst
 * sieht er an zwei Stellen verschieden aus.
 *
 * Jede Funktion gibt den Inhalt eines SVG als Text zurück, ohne Eingaben des
 * Nutzers. App (ui/Fisch.jsx) und Werkzeug (Symbole, Widgetbilder) zeichnen so
 * mit demselben Strich. Die Farben gehören zur Zeichnung und folgen nicht dem
 * Erscheinungsbild: Unter Wasser ist es immer dunkel.
 */

import { ankerBild } from "./ankerbild.js";

const M = "#6ff5c5", W = "#f7fbfa";
/* Verläufe brauchen je Bild eine eigene Kennung, sonst nimmt das zweite die des ersten. */
let N = 0;

/* Die Nachbarn, gezeichnet in `currentColor` oder der Füllung des Rahmens. */
export const QUALLE_FELD = "0 0 60 80", KALMAR_FELD = "0 0 112 52", SCHWARM_FELD = "0 0 90 44";
export const QUALLE = `<path d="M6 30C6 12 18 3 30 3C42 3 54 12 54 30C48 34 42 29 36 33C32 35.5 28 35.5 24 33C18 29 12 34 6 30Z"/><path d="M14 36C10 46 18 54 13 66M24 38C21 50 28 58 23 76M36 38C39 50 32 60 37 74M46 36C50 46 42 54 47 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`;
export const KALMAR = `<path d="M4 26C10 20 16 14 26 10C24 15 26 17 32 16C48 13 62 15 72 20V32C62 37 48 39 32 36C26 35 24 37 26 42C16 38 10 32 4 26Z"/><circle cx="66" cy="23" r="2.4" fill="#061a21"/><path d="M72 21C84 16 92 22 104 15M73 24.5C86 23 94 28 108 23M73 28C86 29 94 34 107 31M72 31C83 35 90 39 101 39" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`;
export const fischlein = (x,y,k=1)=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0 5C5 0 13 0 18 4L24 0V10L18 6C13 10 5 10 0 5Z"/>`;
export const SCHWARM = fischlein(6,8)+fischlein(36,2,.9)+fischlein(30,20,1.05)+fischlein(62,13,.95)+fischlein(58,30,.85);

const KOPF = 'M50 80C50 56 71 39 100 40C130 41 147 58 160 68V80C146 97 126 115 95 116C66 117 46 105 39 88C45 88 49 85 50 80Z';

/* Ein Band entlang einer Bézierkurve, von der Breite w0 auf w1 schmaler werdend, als gefüllter Pfad. */
const zug=(p,w0,w1,n=36)=>{const L=[],R=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t,b=[u*u*u,3*u*u*t,3*u*t*t,t*t*t],d=[-3*u*u,3*u*u-6*u*t,6*u*t-3*t*t,3*t*t],s=(k,a)=>p.reduce((m,q,j)=>m+q[a]*k[j],0),x=s(b,0),y=s(b,1),dx=s(d,0),dy=s(d,1),h=Math.hypot(dx,dy)||1,w=(w1+(w0-w1)*Math.pow(1-t,1.7))/2;L.push([x-dy/h*w,y+dx/h*w]);R.unshift([x+dy/h*w,y-dx/h*w])}return 'M'+L.concat(R).map(q=>q[0].toFixed(2)+' '+q[1].toFixed(2)).join('L')+'Z'};
/* Die Angel: aus der Stirn heraus, nach vorn schmaler, zuletzt senkrecht in den Ring des Ankers bei (36, 36). */
const ANGEL=zug([[98,50],[92,9],[36,2],[36,36.4]],6.6,2.6);
const mischen=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
/* Körperfarbe an der Stirn, damit die Angel ohne Kante aus dem Kopf wächst. */
const stirn=R=>{const s=[[0,'#b9f7de'],[.2,'#52b3a4'],[.5,'#2a7480'],[.85,'#15454f'],[1,'#0f353f']],d=Math.min(1,62/R);for(let i=1;i<s.length;i++)if(d<=s[i][0])return mischen(s[i-1][1],s[i][1],(d-s[i-1][0])/(s[i][0]-s[i-1][0]));return s[4][1]};

/** Feld des Fisches von der Seite. */
export const FISCH_FELD = "0 0 200 140";
export const MIENEN = ["neugierig", "froh", "strahlt", "muede", "schlaeft"];

/**
 * Der Fisch von der Seite, im Feld 200 × 140.
 *   l       Licht 0 bis 1, wie weit der Anker leuchtet
 *   miene   eine aus MIENEN
 *   lid     0 offen bis 1 zu, nur bei „muede“
 *   koeder  Größe des Ankers
 */
export function fisch({ l = 1, miene = "froh", lid = 0.5, koeder = 1.35 } = {}) {
  const i = "q" + (N++), R = 44 + l * 150, lx = 36, ly = 52, K = `url(#${i}k)`, E = 84, F = 62;
  /* Die Spitze der Angel hat genau die Farbe des Ankers, auch wenn er kaum leuchtet. */
  const TIP = l > .1 ? M : "#6fb3a4", MIT = l > .1 ? "#b5efda" : "#6aa99d";
  /* Auge: Halbmesser, Verschiebung der Pupille, ihr Halbmesser. 0 heißt geschlossen. */
  const auge = { froh: [8.4, -3, -0.2, 4.8], neugierig: [9.6, -3.4, -0.6, 5.6], muede: [9, -2.4, 1.4 + lid * 1.8, 5.2], schlaeft: [0], strahlt: [0] }[miene];
  const r = auge[0], dun = "#04161d", z = "#eafff7";
  const mund = {
    froh: `<path d="M50 80C66 87 88 88 106 77C99 100 64 104 39 88C45 88 49 85 50 80Z" fill="${dun}"/><path d="M55 82.2L57.6 90L60.6 84.2ZM67 85.4L69.8 92.4L73 86ZM80 86L82.6 92L85.8 85.2ZM59.6 96L62.4 88.6L65.4 97.2ZM74 97.4L76.8 91L79.6 96.4ZM88 93.4L90.4 88L93 90.6Z" fill="${z}"/>`,
    neugierig: `<path d="M42 87.5C60 95 84 93 100 80" fill="none" stroke="${dun}" stroke-width="3.6" stroke-linecap="round"/><path d="M57 92L59.6 84.6L63 92.8ZM76 91.6L79.4 84.4L82 89.6Z" fill="${z}"/>`,
    muede: `<path d="M42.5 88C57 94.4 77 93 92 83.5" fill="none" stroke="${dun}" stroke-width="3.5" stroke-linecap="round"/><path d="M57.4 91.8L59.8 85.4L62.8 92.2Z" fill="${z}"/>`,
    schlaeft: `<path d="M43 88C56 93.6 74 93 88 85" fill="none" stroke="${dun}" stroke-width="3.4" stroke-linecap="round"/><path d="M58 91.6L60.2 86L63 92Z" fill="#cfe9e1"/>`,
  }[miene === "strahlt" ? "froh" : miene];
  return `<defs><radialGradient id="${i}k" gradientUnits="userSpaceOnUse" cx="${lx}" cy="${ly}" r="${R}"><stop offset="0" stop-color="#b9f7de"/><stop offset=".2" stop-color="#52b3a4"/><stop offset=".5" stop-color="#2a7480"/><stop offset=".85" stop-color="#15454f"/><stop offset="1" stop-color="#0f353f"/></radialGradient>
<radialGradient id="${i}g"><stop offset="0" stop-color="${M}" stop-opacity="${.22+.33*l}"/><stop offset=".45" stop-color="${M}" stop-opacity="${.06+.1*l}"/><stop offset="1" stop-color="${M}" stop-opacity="0"/></radialGradient><linearGradient id="${i}r" gradientUnits="userSpaceOnUse" x1="97" y1="0" x2="36" y2="0"><stop offset="0" stop-color="${stirn(R)}"/><stop offset=".3" stop-color="${mischen(stirn(R),MIT,.55)}"/><stop offset=".72" stop-color="${MIT}"/><stop offset="1" stop-color="${TIP}"/></linearGradient><clipPath id="${i}a"><circle cx="${E}" cy="${F}" r="${r||1}"/></clipPath></defs>
<circle class="schein" cx="${lx}" cy="${ly}" r="${28+22*l}" fill="url(#${i}g)"/>
<path d="${ANGEL}" fill="url(#${i}r)"/><g class="koeder">${ankerBild(lx,36,koeder,TIP,2)}</g>
<path class="flosse" d="M154 69C164 61 172 57 181 55C176 67 176 82 182 94C173 91 163 86 154 79Z" fill="${K}" opacity=".88"/>
<path d="M108 43C112 34 119 29 128 27C129 33 133 36 139 36C139 42 141 47 146 50C142 55 141 58 143 63Z" fill="${K}" opacity=".85"/>
<path d="${KOPF}" fill="${K}"/>${mund}
<path class="seitenflosse" d="M116 82C126 76 138 80 143 89C132 95 119 93 116 82Z" fill="#0b2c35" opacity=".42"/>
${r?`<circle cx="${E}" cy="${F}" r="${r}" fill="#f2fffa"/><circle cx="${E+auge[1]}" cy="${F+auge[2]}" r="${auge[3]}" fill="${dun}"/><circle cx="${E+auge[1]-1.7}" cy="${F+auge[2]-1.9}" r="1.7" fill="#fff"/>${miene === "muede"?(() => { const m = F - r + 1.75 * r * lid, c = 2 * m - F, d = `M${E-r-1} ${F-r-1}H${E+r+1}V${F}Q${E} ${c} ${E-r-1} ${F}Z`;return `<g clip-path="url(#${i}a)"><path d="${d}" fill="${K}"/><path d="${d}" fill="#d8fff0" opacity=".13"/></g>`; })():''}`:miene === "strahlt"?`<path d="M${E-9} ${F+3}C${E-6} ${F-7} ${E+6} ${F-7} ${E+9} ${F+3}" fill="none" stroke="${dun}" stroke-width="3.2" stroke-linecap="round"/>`:`<path d="M${E-8.6} ${F}C${E-5} ${F+6} ${E+5} ${F+6} ${E+8.6} ${F}" fill="none" stroke="${dun}" stroke-width="2.8" stroke-linecap="round"/>`}`;
}

/* ---- Zeichen der App ---- */

/** Feld der Zeichen: ein Quadrat, der Grund ist mitgezeichnet. */
export const LOGO_FELD = "0 0 120 120";
export const LOGO_GRUND = "#0a2d38";
/** Der einfarbige Fisch: Mitteilungen, Sperrbildschirm. */
export const EINFARBIG_FELD = "8 0 184 118";
const KAMM = "M104 44C110 30 122 23 137 23C133 33 135 45 147 58Z", SCHWANZ = "M156 68C166 58 176 53 188 50C182 65 182 84 189 98C176 95 165 90 156 80Z";
const verlaeufe = (i) => `<radialGradient id="${i}k" gradientUnits="userSpaceOnUse" cx="56" cy="44" r="80"><stop offset="0" stop-color="#a4f3d8"/><stop offset=".3" stop-color="#4aa9a0"/><stop offset=".68" stop-color="#2b7c86"/><stop offset="1" stop-color="#1a5a66"/></radialGradient><radialGradient id="${i}g"><stop offset="0" stop-color="${M}" stop-opacity=".5"/><stop offset="1" stop-color="${M}" stop-opacity="0"/></radialGradient>`;
const DU = "#06202a", ZW = "#f2fffa";
const augen = (x, y, r, px, py, p) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ZW}"/><circle cx="${x+px}" cy="${y+py}" r="${p}" fill="${DU}"/>`;
const rumpf = (i, k = 0.9, x = 6.5, y = 9) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M91 81C97 67 106 60 117 56C112 69 112 85 118 99C107 96 98 92 91 85Z" fill="url(#${i}k)"/>
<path d="M56 59C62 47 74 41 87 42C83 50 86 59 94 67C88 74 76 74 68 69Z" fill="url(#${i}k)" opacity=".82"/>
<path d="M11 86C11 67 28 57 49 57C72 57 87 70 98 80V85C88 100 73 112 50 112C27 112 11 103 11 86Z" fill="url(#${i}k)"/>
<path d="M16.5 91C28 102 58 103 72 88.5" fill="none" stroke="${DU}" stroke-width="4.4" stroke-linecap="round"/><path d="M25 99L29 88.6L33.8 101.4ZM50 101L55 88.6L60 97.6Z" fill="${ZW}"/>
${augen(24,76,7,1.8,-1.8,3.9)}${augen(56,75,8.8,-1.2,-2.2,4.8)}</g>`;

/** Das Zeichen der App. */
export function logoFisch() {
  const i = "l" + (N++);
  return `<defs>${verlaeufe(i)}</defs><rect width="120" height="120" fill="#0a2d38"/><circle cx="46" cy="33" r="38" fill="url(#${i}g)"/>${rumpf(i)}<path d="M46 0V9" stroke="${W}" stroke-width="4.5"/>${ankerBild(46,8,2.4,W,2.2)}`;
}

/** Android schneidet rund zu: dasselbe Bild kleiner auf demselben Grund, die Linie reicht weiter bis zum Rand. */
export const logoAndroid = () => `<rect width="120" height="120" fill="${LOGO_GRUND}"/><g transform="translate(60 60) scale(.72) translate(-60 -60)">${logoFisch()}<path d="M46 -30V1" stroke="${W}" stroke-width="4.5"/></g>`;

/** Bis 64 Punkte: nur der Anker, der Fisch verschwämme. */
export const logoAnker = () => `<rect width="120" height="120" fill="#0a2d38"/><path d="M60 0V18" stroke="${W}" stroke-width="9.4"/>${ankerBild(60,16,4.7,W,2.35)}`;

export const fischEinfarbig = (farbe = "#fff") => `<g fill="${farbe}"><path d="${SCHWANZ}"/><path d="${KAMM}"/><path fill-rule="evenodd" d="${KOPF}M78 63a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z"/><path d="${zug([[98,48],[92,2],[30,-6],[30,20]],9,5.4)}"/>${ankerBild(30,17,2.4,farbe,2.5)}</g>`;
