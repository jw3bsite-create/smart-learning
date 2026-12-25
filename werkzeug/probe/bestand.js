/*
 * Ein erfundener Bestand für Bilder, Messungen und die Probeadresse: sechs
 * Fächer, vierzehn Stapel, zwei Monate Historie, Punkte, eine Klausur.
 * Gerechnet wird mit denselben Regeln wie in der App; nichts davon steht im
 * gewöhnlichen Bau.
 */
import * as model from "../../src/core/model.js";
import { neuerZustand } from "../../src/core/fsrs.js";
import { standNachAntwort } from "../../src/core/lernstand.js";
import { alsDatensatz } from "../../src/core/lernzeit.js";
import { lerntagBeginn } from "../../src/core/util.js";
import { neueLeistung, neuesNotenfach } from "../../src/core/noten.js";

const TAG = 86400000;
const FAECHER = [["Mathe", "#5b8bff"], ["GGK", "#8b97a8"], ["Chemie", "#3fbf7f"], ["Deutsch", "#ef5b6b"], ["Spanisch", "#f08a5b"], ["GMT", "#e8b84b"]];

/* [Fach, Stapel, wie gut er sitzt (0–1), Karten] */
const STOFF = [
  ["Mathe", "Differentialrechnung", 0.75, [
    ["Was gibt die Ableitung an einer Stelle an?", "Die Steigung der Tangente, also die momentane Änderungsrate."],
    ["Wie hängen Sekante und Tangente zusammen?", "Rückt der zweite Punkt an den ersten heran, wird aus der Sekante die Tangente."],
    ["Was ist die mittlere Änderungsrate?", "Die Steigung der Sekante durch zwei Punkte."],
    ["Wie leitet man $x^n$ ab?", "$n \\cdot x^{n-1}$"], ["Was ist die Ableitung einer Konstanten?", "Null."],
    ["Was besagt die Faktorregel?", "Ein konstanter Faktor bleibt beim Ableiten stehen."],
    ["Wie lautet der Differenzenquotient im Intervall von a bis b?", "$\\frac{f(b)-f(a)}{b-a}$"],
    ["Was ist die Ableitung von sin x?", "cos x"], ["Was ist die Ableitung von cos x?", "−sin x"],
    ["Wie lautet die Kettenregel in Worten?", "Äußere Ableitung mal innere Ableitung."],
    ["Wie lautet die Produktregel?", "u′ · v + u · v′"], ["Was ist die Ableitung von $e^x$?", "Wieder $e^x$."],
    ["Woran erkennt man einen Hochpunkt?", "• f′ ist dort null\n• f′ wechselt von plus nach minus"],
    ["Woran erkennt man einen Wendepunkt?", "• f″ ist dort null\n• f″ wechselt das Vorzeichen"],
    ["Was ist ein Sattelpunkt?", "Ein Wendepunkt mit waagrechter Tangente."],
    ["Was heißt es für den Graphen, wenn f′ größer als null ist?", "Er steigt."],
    ["Wann ist ein Graph linksgekrümmt?", "Wenn f″ größer als null ist."],
    ["Wie stellt man eine Tangente auf?", "Steigung f′(a) und den Punkt (a | f(a)) in y = mx + c einsetzen."],
    ["Was ist die Normale?", "Die Gerade, die im selben Punkt senkrecht zur Tangente steht."],
    ["Welche Steigung hat die Normale?", "−1 geteilt durch f′(a)."], ["Wie leitet man eine Summe ab?", "Jeden Summanden einzeln."],
    ["Was ist die Ableitung von $\\sqrt{x}$?", "$\\frac{1}{2\\sqrt{x}}$"], ["Was ist die Ableitung von eins durch x?", "$-\\frac{1}{x^2}$"],
    ["Was zeigt f″ an?", "Wie sich die Steigung ändert, also die Krümmung."]]],
  ["Mathe", "Sinus und Cosinus", 0.35, [
    ["Was unterscheidet Sinus und Cosinus?", "Der Cosinus ist der um π/2 nach links verschobene Sinus."], ["Welche Periode hat sin(2x)?", "π"],
    ["Was bewirkt a in a · sin(x)?", "Die Amplitude, also Strecken oder Stauchen in y-Richtung."], ["Wie groß ist cos(0)?", "1"],
    ["Wo hat der Sinus Nullstellen?", "Bei allen ganzzahligen Vielfachen von π."], ["Wie groß ist sin(π/2)?", "1"]]],
  ["Mathe", "Vektoren", 0.95, [
    ["Wie berechnet man die Länge eines Vektors?", "Wurzel aus der Summe der quadrierten Koordinaten."], ["Wann stehen zwei Vektoren senkrecht?", "Wenn ihr Skalarprodukt null ist."],
    ["Was ist ein Ortsvektor?", "Der Vektor vom Ursprung zu einem Punkt."], ["Wie lautet die Parameterform einer Geraden?", "Stützvektor plus t mal Richtungsvektor."],
    ["Wann sind zwei Vektoren linear abhängig?", "Wenn einer ein Vielfaches des anderen ist."], ["Was ist ein Normalenvektor?", "Er steht senkrecht auf einer Ebene."],
    ["Wie berechnet man den Mittelpunkt einer Strecke?", "Die Ortsvektoren addieren und halbieren."], ["Was ist ein Einheitsvektor?", "Ein Vektor der Länge eins."],
    ["Wann sind zwei Geraden windschief?", "Wenn sie sich nicht schneiden und nicht parallel sind."], ["Wie viele Punkte legen eine Ebene fest?", "Drei, die nicht auf einer Geraden liegen."]]],
  ["GGK", "Medien und Öffentlichkeit", 0.5, [
    ["Was ist eine Echokammer und wer erzeugt sie?", "• Gleichgesinnte bestätigen sich gegenseitig, andere Meinungen dringen kaum durch\n• Erzeugt von den Menschen selbst"],
    ["Was ist eine Filterblase?", "Algorithmen zeigen nur noch, was zu den eigenen Vorlieben passt."], ["Was heißt Agenda-Setting?", "Medien bestimmen, worüber gesprochen wird."],
    ["Warum gelten Medien als vierte Gewalt?", "Weil sie die Mächtigen kontrollieren, ohne selbst zum Staat zu gehören."], ["Was ist Framing?", "Ein Thema wird durch die Wortwahl in einen bestimmten Rahmen gestellt."]]],
  ["GGK", "Bundestagswahl", 0.7, [
    ["Welche Aufgabe hat der Bundesrat?", "Durch ihn wirken die Länder an den Gesetzen des Bundes mit."], ["Wofür steht die Zweitstimme?", "Für die Landesliste einer Partei. Sie bestimmt die Sitze im Bundestag."],
    ["Wie hoch ist die Sperrklausel?", "Fünf Prozent der Zweitstimmen."], ["Was ist die Grundmandatsklausel?", "Drei gewonnene Wahlkreise reichen statt der fünf Prozent."],
    ["Welche fünf Wahlgrundsätze gibt es?", "• allgemein\n• unmittelbar\n• frei\n• gleich\n• geheim"], ["Wie lange dauert eine Wahlperiode?", "Vier Jahre."],
    ["Wer wählt die Bundeskanzlerin oder den Bundeskanzler?", "Der Bundestag, auf Vorschlag des Bundespräsidenten."], ["Was ist eine Koalition?", "Parteien schließen sich zu einer Regierung zusammen."],
    ["Was ist ein Misstrauensvotum?", "Der Bundestag wählt einen neuen Kanzler und stürzt so den alten."]]],
  ["GGK", "Lobbyismus", 0.4, [
    ["Was ist ein Lobbyverband?", "Er vertritt die Interessen seiner Mitglieder gegenüber der Politik."], ["Was spricht für Lobbyarbeit?", "Politiker bekommen Fachwissen, Gruppen eine Stimme."],
    ["Was spricht dagegen?", "Wer Geld hat, wird eher gehört."], ["Was regelt das Lobbyregister?", "Es legt offen, wer in wessen Auftrag auf den Bundestag einwirkt."]]],
  ["Chemie", "Chemisches Labor", 0.55, [
    ["Was ist ein Oxidationsmittel?", "Es nimmt Elektronen auf und wird selbst reduziert."], ["Welchen pH-Wert hat eine neutrale Lösung?", "7"],
    ["Was ist ein Katalysator?", "Er senkt die Aktivierungsenergie und wird dabei nicht verbraucht."], ["Was ist die Stoffmenge?", "Die Teilchenzahl in Mol."],
    ["Was misst man bei einer Titration?", "Die unbekannte Konzentration einer Lösung."], ["Wie weist man Sauerstoff nach?", "Mit der Glimmspanprobe."],
    ["Wie weist man Wasserstoff nach?", "Mit der Knallgasprobe."], ["Was ist eine Redoxreaktion?", "Eine Reaktion, bei der Elektronen übertragen werden."],
    ["Was besagt das Prinzip von Le Chatelier?", "Ein Gleichgewicht weicht einem äußeren Zwang aus."]]],
  ["Chemie", "Organische Chemie", 0.3, [
    ["Welche Formel haben Alkane?", "$C_nH_{2n+2}$"], ["Was ist eine funktionelle Gruppe?", "Der Teil eines Moleküls, der seine Reaktionen bestimmt."],
    ["Welche Gruppe haben Alkohole?", "Die Hydroxygruppe, OH."], ["Was entsteht aus Alkohol und Säure?", "Ein Ester und Wasser."], ["Was sind Isomere?", "Gleiche Summenformel, anderer Aufbau."]]],
  ["Deutsch", "Stilmittel", 0.6, [
    ["Was ist eine Anapher?", "Sätze beginnen mit demselben Wort."], ["Was ist eine Metapher?", "Ein Wort wird in übertragener Bedeutung gebraucht."],
    ["Was ist eine Ellipse?", "Ein Satz mit ausgelassenen Wörtern."], ["Was ist ein Chiasmus?", "Satzglieder stehen über Kreuz."],
    ["Was ist eine Hyperbel?", "Eine starke Übertreibung."], ["Was ist eine rhetorische Frage?", "Eine Frage, auf die niemand eine Antwort erwartet."]]],
  ["Deutsch", "Epochen", 0.45, [
    ["Wann war der Sturm und Drang?", "Etwa 1765 bis 1785."], ["Was wollte die Aufklärung?", "Dass die Menschen ihren eigenen Verstand gebrauchen."],
    ["Wofür steht die blaue Blume?", "Für die Sehnsucht der Romantik."], ["Was ist typisch für den Expressionismus?", "Großstadt, Krieg und Zerfall in starken Bildern."]]],
  ["Spanisch", "Indefinido", 0.4, [
    ["„Ir“ im Indefinido, dritte Person Mehrzahl?", "fueron"], ["„Hacer“ im Indefinido, erste Person?", "hice"], ["„Tener“ im Indefinido, zweite Person?", "tuviste"],
    ["„Decir“ im Indefinido, dritte Person Mehrzahl?", "dijeron"], ["Wann steht das Indefinido?", "Bei abgeschlossenen Handlungen in der Vergangenheit."]]],
  ["Spanisch", "Viajar", 0.8, [
    ["la maleta", "der Koffer"], ["el billete de ida y vuelta", "die Hin- und Rückfahrkarte"], ["alojarse", "übernachten"], ["el retraso", "die Verspätung"], ["perder el tren", "den Zug verpassen"], ["la frontera", "die Grenze"]]],
  ["GMT", "Typografie", 0.7, [
    ["Was ist eine Serife?", "Der kleine Querstrich am Ende eines Buchstabens."], ["Was ist der Durchschuss?", "Der Abstand zwischen zwei Zeilen."],
    ["Was heißt Kerning?", "Der Abstand zwischen zwei bestimmten Buchstaben wird ausgeglichen."], ["Wie viele Zeichen soll eine Zeile haben?", "Etwa 45 bis 75."]]],
  ["GMT", "Farbmodelle", 0.5, [
    ["Wofür steht CMYK?", "Cyan, Magenta, Gelb und Schwarz, die Farben im Druck."], ["Wie mischt ein Bildschirm Farben?", "Additiv, aus rotem, grünem und blauem Licht."], ["Was ist ein Farbraum?", "Alle Farben, die ein Gerät zeigen kann."]]],
];
/* Sehr viele Karten, eine einzige: `gross`. */
const GROSS = [["Spanisch", "Zweihundert Vokabeln", 0.6, Array.from({ length: 200 }, (_, i) => ["palabra " + (i + 1), "Wort " + (i + 1)])], ["Deutsch", "Nur eine", 0.5, [["Eine Frage?", "Eine Antwort."]]]];
const PUNKTE = { "12.1": { Chemie: 11, Deutsch: 13, Ethik: 13, GMT: 12, Informatik: 6, Mathe: 11, Spanisch: 15, Sport: 14, Seminarkurs: 10 } };

function zufall(saat) {
  let a = saat;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Was den Bildschirm fordert: lange Texte, Formeln, Lücken, Rechenwege, Masken. */
function schwieriges(fach, jetzt) {
  const set = { ...model.neuerStapel("Harte Fälle mit einem Titel, der länger ist als jede Zeile am Handy"), id: "hart", subjectId: fach.id, updatedAt: jetzt - 40 * TAG };
  const lang = "Die Kurvendiskussion untersucht den Verlauf eines Graphen Schritt für Schritt: Definitionsbereich, Symmetrie, Verhalten im Unendlichen, Nullstellen, Extrempunkte, Wendepunkte und zuletzt die Wertemenge.";
  const karten = {
    formel: ["Bestimme $\\int_0^{\\pi} \\sin(x)\\,dx$", "$\\left[-\\cos(x)\\right]_0^{\\pi} = 2$"],
    lang: ["Welche Schritte gehören zu einer vollständigen Kurvendiskussion, in welcher Reihenfolge führt man sie aus und warum ist gerade diese Reihenfolge sinnvoll, wenn die Funktion von einem Parameter abhängt?", lang + "\n\n" + lang + "\n\n" + lang],
    punkte: ["Was gehört zu einer Quellenanalyse?", ["Autor und Adressat", "Entstehungszeit und Anlass", "Textsorte und Form", "Kernaussage in einem Satz", "Aufbau der Argumentation", "Sprachliche Mittel und ihre Wirkung", "Absicht des Verfassers", "Einordnung in den historischen Zusammenhang"].map((t) => "• " + t).join("\n")],
    luecke: ["Die {{Mitochondrien}} sind die Kraftwerke der Zelle, dort läuft die {{Zellatmung}} ab.", "Beides fehlt in Bakterien.", { art: "cloze" }],
    weg: ["Löse $x^2 - 5x + 6 = 0$", "", { art: "mehrschritt", schritte: [{ frage: "Setze in die Lösungsformel ein.", antwort: "$x = \\frac{5 \\pm \\sqrt{25 - 24}}{2}$" }, { frage: "Vereinfache die Wurzel.", antwort: "$x = \\frac{5 \\pm 1}{2}$" }, { frage: "Nenne beide Lösungen.", antwort: "x = 3 oder x = 2" }] }],
    bild: ["Beschrifte die Zelle.", "Zellkern und Membran", { termImage: "zelle", masken: { zelle: [{ id: "m1", x: 0.38, y: 0.42, b: 0.24, h: 0.16 }, { id: "m2", x: 0.04, y: 0.04, b: 0.3, h: 0.14 }] } }],
    hinweis: ["Wie heißt die Hauptstadt von Australien?", "Canberra", { hint: "Nicht die größte Stadt." }],
    aufgabe: ["Der Bundestag berät eine Senkung der Sperrklausel auf drei Prozent.\n\nErörtern Sie, ob die Senkung die Demokratie stärkt. Gehen Sie auf Wahlgleichheit und Regierungsfähigkeit ein.", "• (4) Nennt den Zielkonflikt zwischen Repräsentation und Stabilität\n• (3) Belegt mit einem Beispiel aus der Weimarer Republik\n• (3) Kommt zu einem begründeten Urteil", { art: "aufgabe", operator: "Erörtern", minuten: 30 }],
  };
  return { set, cards: Object.entries(karten).map(([id, [term, definition, mehr]], i) => ({ ...model.neueKarte(set.id, term, definition, i), id: "hart_" + id, ...mehr })),
    media: [{ id: "zelle", svg: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#eef4f1"/><ellipse cx="300" cy="200" rx="270" ry="170" fill="#cfe6da" stroke="#2f6f5b" stroke-width="6"/><circle cx="300" cy="200" r="70" fill="#7fb39d"/><text x="250" y="208" font-size="24">Zellkern</text><text x="40" y="50" font-size="24">Membran</text></svg>', updatedAt: jetzt }] };
}

/** Eingelesenes, das noch zu prüfen ist: ein ganzer Stapel, dazu Entwürfe ohne Antwort. */
function ungeprueftes(fach, jetzt) {
  const set = { ...model.neuerStapel("Wahlrecht"), id: "neu", subjectId: fach.id, updatedAt: jetzt - 3600000 };
  const wartet = { seit: jetzt - 3600000, woher: "Arbeitsblatt Wahlrecht, Seite 2" };
  const cards = [["Wer darf bei der Bundestagswahl wählen?", "Deutsche ab 18 Jahren."], ["Was ist das passive Wahlrecht?", "Das Recht, gewählt zu werden."],
    ["Was ist ein Überhangmandat?", "Eine Partei gewinnt mehr Direktmandate, als ihr nach Zweitstimmen zustehen."], ["Was ist ein Wahlkreis?", "Ein Gebiet, das eine Person direkt in den Bundestag wählt."],
    ["Was bestimmt die Erststimme?", "Wer den Wahlkreis im Bundestag vertritt."], ["Wie viele Wahlkreise gibt es?", "299"]]
    .map(([term, definition], i) => ({ ...model.neueKarte("neu", term, definition, i), id: "neuk" + i, wartet }));
  const drafts = [["Warum gibt es eine Sperrklausel?", "Sie soll verhindern, dass das Parlament in viele kleine Gruppen zerfällt.", "Die Fünf-Prozent-Hürde ist eine Lehre aus der Weimarer Republik. Dort saßen zeitweise mehr als ein Dutzend Parteien im Reichstag, und Mehrheiten kamen kaum zustande."],
    ["Was spricht gegen die Briefwahl?", "", "Bei der Briefwahl lässt sich nicht prüfen, ob jemand allein und frei gewählt hat."]]
    .map(([term, vorschlag, quelle], i) => ({ ...model.neuerEntwurf({ setId: "neu", term, vorschlag, quelle }), id: "neue" + i, createdAt: jetzt - 1000 + i }));
  return { set, cards, drafts };
}

/** `heute`: so viele fällige Karten sind heute schon abgerufen (Ende der Tagesrunde).
    `ungesehen`: so viele Vokabeln warten zusätzlich, die noch nie dran waren.
    `kopien`: so viele Stapel gibt es noch einmal, fünf Tage früher eingelesen.
    `reihe`: genau so viele Tage am Stück bis gestern, davor vier Tage nichts. `frueher`: so viele Antworten liegen Monate zurück. */
export function probebestand({ jetzt = Math.floor(Date.now() / 300000) * 300000, vielfach = 1, heute = 0, schwierig = false, gross = false, neue = false, doppelt = false, ungesehen = 0, kopien = 0, reihe = null, frueher = 0, einstellungen = {} } = {}) {
  const w = zufall(7), vorabend = lerntagBeginn(jetzt) - 12 * 3600000;      // heute ist noch nichts gelernt
  const subjects = FAECHER.map(([n, f], i) => ({ ...model.neuesFach(n, f), id: "f" + i, reihenfolge: i, neuProTag: 4 }));
  const fachVon = (n) => subjects.find((f) => f.name === n);
  fachVon("Deutsch").klausuren = [{ id: "kd", name: "Klausur", datum: jetzt + 30 * TAG, ordnerIds: [], stapelIds: [] }];
  const folders = [{ ...model.neuerOrdner("Wahlen und Parteien"), id: "o1", subjectId: fachVon("GGK").id }];
  const sets = []; const cards = []; const cardstates = []; const reviews = [];
  for (let v = 0; v < vielfach; v += 1) {
    [...STOFF, ...(gross ? GROSS : [])].forEach(([fach, titel, sitzt, karten], s) => {
      const f = fachVon(fach);
      const set = { ...model.neuerStapel(titel + (v ? " " + (v + 1) : ""), fach === "GGK" && s > 3 ? "o1" : null), id: "s" + s + "_" + v, subjectId: f.id,
        updatedAt: jetzt - s * 1.7 * TAG };
      sets.push(set);
      karten.forEach(([term, definition], i) => {
        const karte = { ...model.neueKarte(set.id, term, definition, i), id: set.id + "k" + i };
        cards.push(karte);
        if (w() > 0.75 + sitzt * 0.3) return;                       // noch nie gesehen
        const richtung = "td";
        let zeit = jetzt - (6 + w() * 55) * TAG;
        let stand = neuerZustand(karte.id, richtung, set.id, f.id, zeit);
        const historie = [];
        for (let n = 0; n < 14 && zeit < vorabend - 16 * 3600000; n += 1) {
          const gewusst = w() < 0.45 + sitzt * 0.5;
          const konfidenz = gewusst ? (w() < 0.7 ? 1 : 2) : (w() < 0.25 ? 1 : w() < 0.6 ? 2 : 3);
          const r = { ...model.neuesReview({ cardId: karte.id, richtung, setId: set.id, subjectId: f.id, bewertung: gewusst ? (w() < 0.2 ? 2 : 3) : 1,
            antwortzeit: 3000 + w() * 9000, konfidenz, zeit: Math.round(zeit), erinnerungszeit: 2500 + w() * 7000 }), id: karte.id + "r" + n };
          historie.push(r);
          stand = standNachAntwort({ basis: stand, review: r, historie, fach: f });
          zeit = Math.max(stand.due + w() * 0.9 * TAG, zeit + 0.7 * TAG);
        }
        reviews.push(...historie);
        cardstates.push(stand);
      });
    });
  }
  /* Gestern waren sieben Antworten falsch, drei davon galten als sicher. */
  const gestern = vorabend + 3600000, letzte = new Map();
  for (const r of reviews) letzte.set(r.cardId, Math.max(letzte.get(r.cardId) || 0, r.zeit));
  const alte = cardstates.filter((z) => letzte.get(z.cardId) < gestern - TAG);
  for (let i = 0; i < 7 && alte.length; i += 1) {
    const alt = alte[Math.floor((i * alte.length) / 7)];
    const r = { ...model.neuesReview({ cardId: alt.cardId, richtung: "td", setId: alt.setId, subjectId: alt.subjectId, bewertung: 1,
      antwortzeit: 6000, konfidenz: i % 2 ? 2 : i === 6 ? 3 : 1, zeit: gestern + i * 40000, erinnerungszeit: 5000 }), id: alt.cardId + "gestern" };
    reviews.push(r);
    cardstates[cardstates.indexOf(alt)] = standNachAntwort({ basis: alt, review: r, historie: reviews.filter((x) => x.cardId === alt.cardId), fach: subjects.find((f) => f.id === alt.subjectId) });
  }
  const faellig = cardstates.filter((z) => z.due <= jetzt);
  for (let i = 0; i < heute && i < faellig.length; i += 1) {
    const alt = faellig[Math.floor((i * faellig.length) / heute)];
    const r = { ...model.neuesReview({ cardId: alt.cardId, richtung: "td", setId: alt.setId, subjectId: alt.subjectId, bewertung: i % 5 === 1 ? 1 : 3,
      antwortzeit: 5000, konfidenz: 1, zeit: jetzt - (heute - i) * 60000, erinnerungszeit: 4000 }), id: alt.cardId + "heute" };
    const historie = [...reviews.filter((x) => x.cardId === alt.cardId), r];
    reviews.push(r);
    cardstates[cardstates.indexOf(alt)] = standNachAntwort({ basis: alt, review: r, historie, fach: subjects.find((f) => f.id === alt.subjectId) });
  }
  if (reihe !== null) {
    const uebung = (id, zeit) => ({ ...model.neuesReview({ cardId: cards[0].id, richtung: "td", setId: cards[0].setId, subjectId: "f0", bewertung: 3, antwortzeit: 5000, konfidenz: 1, zeit, flag: "practice" }), id });
    const bleibt = reviews.filter((r) => r.zeit >= lerntagBeginn(jetzt) || r.zeit < vorabend - (reihe + 4) * TAG);
    for (let t = 0; t < reihe; t += 1) for (let i = 0; i < 6; i += 1) bleibt.push(uebung("rt" + t + "_" + i, vorabend - t * TAG + i * 60000));
    for (let i = 0; i < frueher; i += 1) bleibt.push(uebung("alt" + i, vorabend - 200 * TAG - i * 60000));
    reviews.splice(0, reviews.length, ...bleibt);
  }
  /* Was zuletzt offen war, mit der Stelle darin. */
  const stellen = [["s0_0", 5, 1], ["s11_0", 2, 20], ["s4_0", 2, 26], ["s5_0", 1, 30], ["s7_0", 3, 50]].map(([setId, i, stunden]) => {
    const zeit = jetzt - stunden * 3600000;
    return { id: "zuletzt:" + setId, zeit, updatedAt: zeit, inhalt: { setId, zeit, modus: "abrufen", karteId: setId + "k" + i, richtung: "td", weg: "/stapel/" + setId } };
  });
  const noten = Object.entries(PUNKTE).flatMap(([halbjahr, werte]) => Object.entries(werte).map(([fach, p], i) => {
    const n = { ...neuesNotenfach({ halbjahr, fach, subjectId: fachVon(fach)?.id || null }), id: "n" + halbjahr + i };
    n.leistungen = [{ ...neueLeistung({ punkte: p, sorte: n.sorten[0]?.id }), id: "l" + i }, { ...neueLeistung({ punkte: Math.min(15, p + 1), sorte: n.sorten[0]?.id }), id: "m" + i },
      { ...neueLeistung({ art: "muendlich", punkte: p, sorte: n.sorten.find((x) => x.art === "muendlich")?.id }), id: "u" + i }];
    if (fach === "Seminarkurs") n.eingeklammert = true;
    return n;
  }));
  const lernzeit = [];
  for (let t = 0; t < 40; t += 1) {
    if (t % 6 === 4) continue;
    const ende = jetzt - t * TAG - 3600000;
    const beginn = ende - Math.round((20 + w() * 60) * 60000);
    lernzeit.push(alsDatensatz({ id: "z" + t, art: "lernen", bereich: "abrufen", subjectId: subjects[t % 5]?.id, beginn, ende }, ende));
    if (t % 5 === 1) lernzeit.push(alsDatensatz({ id: "ze" + t, art: "erstellen", bereich: "bearbeiten", subjectId: subjects[0]?.id, beginn: beginn - 1200000, ende: beginn - 300000 }, ende));
  }
  /* Zwei Karten bleiben nicht hängen, und im Papierkorb liegt etwas. */
  for (const z of [cardstates.find((x) => x.setId === "s2_0"), cardstates.find((x) => x.setId === "s6_0")].filter(Boolean)) Object.assign(z, { gesperrt: true, lapses: 8, lapsesFreigabe: 0 });
  const weg = (tage) => ({ deleted: true, geloescht: jetzt - tage * TAG, updatedAt: jetzt - tage * TAG });
  const stapelWeg = (id, titel, fach, karten, tage, folderId = null) => {
    sets.push({ ...model.neuerStapel(titel, folderId), id, subjectId: fachVon(fach).id, ...weg(tage) });
    karten.forEach(([term, definition], i) => cards.push({ ...model.neueKarte(id, term, definition, i), id: id + "k" + i, ...weg(tage) }));
  };
  const staedte = [["Berlin", "Alemania"], ["Madrid", "España"], ["Lisboa", "Portugal"], ["París", "Francia"], ["Roma", "Italia"], ["Viena", "Austria"], ["Atenas", "Grecia"]];
  stapelWeg("weg1", "Alte Vokabeln 11", "Spanisch", [...staedte, ...staedte.map(([a, b]) => [b, a])], 19);
  cards.push({ ...model.neueKarte("s3_0", "Was ist Materie?", "Alles, was Masse hat und Raum einnimmt.", 99), id: "weg2", setId: sets.find((s) => s.subjectId === fachVon("Chemie").id).id, ...weg(38) });
  folders.push({ ...model.neuerOrdner("Klausur Oktober"), id: "wegO", subjectId: fachVon("Mathe").id, ...weg(54) });
  ["Ableitungen", "Integrale", "Vektoren"].forEach((n, i) => stapelWeg("wegO" + i, n, "Mathe", [["Was steht hier?", "Ein Beispiel."]], 54, "wegO"));
  /* Zwei Erklärungen, dazu eine Prüfung in jedem Zustand. */
  const erkl = (id, thema, fach, tage, mehr) => ({ ...model.neueErklaerung({ thema, subjectId: fachVon(fach).id }), id, updatedAt: jetzt - tage * TAG, ...mehr });
  const explanations = [
    erkl("x1", "Warum die Kettenregel gilt", "Mathe", 2, { runden: 2,
      fassungen: [{ text: "Man leitet außen ab und multipliziert mit der inneren Ableitung.", zeit: jetzt - 9 * TAG, lueckenZahl: 3 },
        { text: "Hängt eine Größe von einer zweiten ab und die zweite von einer dritten, dann multiplizieren sich die Änderungen. Wächst x ein wenig, ändert sich zuerst das Innere und damit auch das Äußere. Darum leitet man außen ab und rechnet mal die innere Ableitung.", zeit: jetzt - 2 * TAG, lueckenZahl: 2 }],
      offeneLuecken: [{ art: "luecke", stelle: "multiplizieren sich die Änderungen", frage: "Warum werden sie multipliziert und nicht addiert?" },
        { art: "ungenau", stelle: "leitet man außen ab", frage: "An welcher Stelle wird die äußere Ableitung ausgewertet?" }] }),
    erkl("x2", "Gewaltenteilung", "GGK", 16, { runden: 1, erledigt: true, fassungen: [{ text: "Gesetze machen, anwenden und darüber urteilen liegen in verschiedenen Händen, damit niemand allein bestimmt und jede Gewalt die anderen beiden kontrolliert.", zeit: jetzt - 16 * TAG, lueckenZahl: 0 }] }),
  ];
  const pruef = (id, angaben, mehr) => ({ ...model.neuePruefung(angaben), id, zeit: jetzt - TAG, ...mehr });
  const exams = [
    pruef("p1", { titel: "Analysis, Wahlteil", subjectId: fachVon("Mathe").id, minuten: 90, hilfsmittelfrei: true, aufgabe: "Gegeben ist f(x) = x³ − 6x² + 9x.\n\na) Bestimme die Nullstellen.\nb) Berechne die Extrempunkte und weise ihre Art nach.\nc) Bestimme den Wendepunkt.",
      kriterien: ["Nullstellen x = 0 und x = 3", "Erste Ableitung richtig gebildet", "Art der Extrempunkte nachgewiesen", "Wendepunkt mit Funktionswert"] }),
    pruef("p2", { titel: "Erörterung Gewaltenteilung", subjectId: fachVon("GGK").id, minuten: 60, aufgabe: "Erörtere, ob die Verwaltung in Deutschland ausreichend kontrolliert wird.", kriterien: ["Die drei Gewalten benannt", "Eigene Stellungnahme mit Begründung", "Ein Beispiel genannt"] },
      { zeit: jetzt - 6 * TAG, begonnen: jetzt - 6 * TAG, abgegeben: jetzt - 6 * TAG + 52 * 60000, gebrauchteZeit: 52 * 60000, text: "Die Macht im Staat ist auf drei Gewalten verteilt. Gesetze entstehen im Parlament, die Regierung führt sie aus, Gerichte prüfen beides.\n\nIch halte die Kontrolle für ausreichend, weil jeder Bescheid vor Gericht angegriffen werden kann.",
        selbstpruefung: { 0: "ja" }, ergebnis: [{ kriterium: "Eigene Stellungnahme mit Begründung", stand: "ja", stelle: "Ich halte die Kontrolle für ausreichend" }, { kriterium: "Ein Beispiel genannt", stand: "unklar", stelle: "" }] }),
    pruef("p3", { titel: "Redoxreaktionen", subjectId: fachVon("Chemie").id, minuten: 45, aufgabe: "Stelle die Teilgleichungen auf." }, { begonnen: jetzt - 12 * 60000, text: "Zink gibt zwei Elektronen ab" }),
  ];
  let media = [];
  if (schwierig) {
    const hart = schwieriges(fachVon("Mathe"), jetzt);
    sets.push(hart.set); cards.push(...hart.cards); media = hart.media;
  }
  if (doppelt) {        // dasselbe Blatt fünf Tage früher schon einmal eingelesen, anders formuliert
    const von = sets.find((s) => s.title === "Lobbyismus"), set = { ...model.neuerStapel("Lobbyismus"), id: "sd", subjectId: von.subjectId, createdAt: von.createdAt - 5 * TAG };
    sets.push(set);
    [["Was versteht man unter einem Lobbyverband?", "Er vertritt gegenüber der Politik die Interessen seiner Mitglieder."], ["Welche Argumente sprechen für Lobbyarbeit?", "Politiker bekommen Fachwissen, Gruppen bekommen eine Stimme."],
      ["Was spricht dagegen?", "Wer Geld hat, wird eher gehört."], ["Was ist mit der Drehtür gemeint?", "Der schnelle Wechsel zwischen Amt und Wirtschaft."]]
      .forEach(([term, definition], i) => cards.push({ ...model.neueKarte(set.id, term, definition, i), id: "sdk" + i }));
  }
  if (ungesehen) {
    const set = { ...model.neuerStapel("Wortschatz"), id: "su", subjectId: fachVon("Spanisch").id };
    sets.push(set);
    for (let i = 0; i < ungesehen; i += 1) cards.push({ ...model.neueKarte(set.id, "la palabra " + (i + 1), "das Wort " + (i + 1), i), id: "suk" + i });
  }
  for (const von of sets.filter((s) => cards.filter((k) => k.setId === s.id).length > 3).slice(0, kopien)) {
    sets.push({ ...von, id: "k" + von.id, createdAt: von.createdAt - 5 * TAG });
    for (const k of cards.filter((x) => x.setId === von.id)) cards.push({ ...k, id: "k" + k.id, setId: "k" + von.id });
  }
  let drafts = [];
  if (neue) {
    const neues = ungeprueftes(fachVon("GGK"), jetzt);
    sets.push(neues.set); cards.push(...neues.cards); drafts = neues.drafts;
  }
  return { ...(media.length ? { media } : {}), ...(drafts.length ? { drafts } : {}), subjects, folders, sets, cards, cardstates, reviews, noten, lernzeit, stellen, explanations, exams,
    settings: [{ key: "einstellungen", value: { ziele: { abi: 840, "12.1": 14 }, ...einstellungen } }] };
}
