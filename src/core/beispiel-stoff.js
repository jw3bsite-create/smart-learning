/*
 * Der Stoff des Beispielbestands. Getrennt von `beispiel.js`, weil dort die
 * Maschinerie steht: Zufall, Lernhistorie, Schreiben in die Datenbank.
 *
 * Gewählt ist, was in jeder Klasse jemand brauchen kann: Hauptstädte, ein paar
 * Vokabeln, Grundbegriffe aus Deutsch und Chemie. Je Fach nur eine Handvoll, es
 * sind Beispiele und kein Vorrat (Wunsch vom 26.12.2026; bis dahin standen hier
 * Kant und Analysis). Drittes Feld: der Hinweis.
 */

/* ===================================================================== */
/*  Vokabeln                                                             */
/* ===================================================================== */

export const ENGLISCH = [
  ["to achieve", "erreichen"],
  ["to avoid", "vermeiden"],
  ["to increase", "zunehmen"],
  ["to claim", "behaupten"],
  ["to depend on", "abhängen von"],
  ["to borrow", "sich etwas leihen", "Verleihen heißt „to lend“."],
  ["however", "jedoch"],
  ["although", "obwohl"],
  ["eventually", "schließlich", "Klingt wie „eventuell“, das heißt aber „possibly“."],
  ["actually", "eigentlich", "Klingt wie „aktuell“, das heißt aber „current“."],
  ["reliable", "zuverlässig"],
  ["advantage", "der Vorteil"],
  ["evidence", "der Beleg", "Hat im Englischen keine Mehrzahl."],
  ["society", "die Gesellschaft"],
  ["environment", "die Umwelt"],
];

export const SPANISCH = [
  ["aprender", "lernen"],
  ["buscar", "suchen"],
  ["encontrar", "finden"],
  ["ayudar", "helfen"],
  ["viajar", "reisen"],
  ["siempre", "immer"],
  ["porque", "weil", "Getrennt und mit Akzent, „por qué“, heißt es „warum“."],
  ["entonces", "dann"],
  ["largo", "lang", "Klingt nach „groß“, das heißt aber „grande“."],
  ["la ciudad", "die Stadt"],
  ["el trabajo", "die Arbeit"],
  ["el medio ambiente", "die Umwelt"],
];
export const SPANISCH_LUECKEN = [
  ["Ich bin zu Hause: {{Estoy}} en casa.", "„estar“ sagt, wo jemand ist."],
  ["Ich komme aus Deutschland: {{Soy}} de Alemania.", "„ser“ sagt, woher jemand kommt."],
];

/* ===================================================================== */
/*  Deutsch                                                              */
/* ===================================================================== */

export const DEUTSCH = [
  ["Was ist ein Adverb?", "Ein Umstandswort. Es sagt, wann, wo, wie oder warum etwas geschieht, und wird nicht gebeugt: gestern, dort, gern, deshalb."],
  ["Was ist ein Adjektiv?", "Ein Eigenschaftswort. Es beschreibt, wie etwas ist, und wird vor einem Nomen gebeugt: der alte Baum."],
  ["Was ist eine Präposition?", "Ein Verhältniswort vor einem Nomen oder Pronomen, das dessen Fall bestimmt: mit dem Hund, ohne den Hund."],
  ["Was ist eine Konjunktion?", "Ein Bindewort. Es verbindet Wörter oder Sätze: und, aber, weil, dass."],
  ["Wie findest du das Subjekt?", "Mit der Frage „Wer oder was?“. Es steht im Nominativ."],
  ["Wie findest du das Akkusativobjekt?", "Mit der Frage „Wen oder was?“."],
  ["Wie findest du das Dativobjekt?", "Mit der Frage „Wem?“."],
  ["Wozu brauchst du den Konjunktiv I?", "Vor allem für die indirekte Rede: Sie sagt, er sei krank."],
];
export const DEUTSCH_LUECKEN = [
  ["Nach kurzem Vokal steht {{ss}}, nach langem Vokal oder Doppellaut {{ß}}.", "Fluss, aber Fuß und heiß."],
  ["Vor „aber“ und „sondern“ steht ein {{Komma}}.", "Sie ist müde, aber zufrieden."],
];
export const DEUTSCH_SCHRITTE = [
  ["„Ich hoffe, da… du kommst.“ Schreibst du „das“ oder „dass“?", [
    { frage: "Welche Probe hilft?", antwort: "Setz „dieses“, „jenes“ oder „welches“ ein." },
    { frage: "Passt eines davon?", antwort: "Nein. „Ich hoffe, welches du kommst“ ergibt keinen Sinn." },
    { frage: "Also?", antwort: "„dass“ mit zwei s. Es ist eine Konjunktion." },
  ]],
];

/* ===================================================================== */
/*  Chemie                                                               */
/* ===================================================================== */

export const CHEMIE = [
  ["Woraus besteht ein Atomkern?", "Aus Protonen und Neutronen."],
  ["Was gibt die Ordnungszahl an?", "Die Zahl der Protonen im Kern."],
  ["Was sind Isotope?", "Atome desselben Elements mit verschieden vielen Neutronen."],
  ["Wie entsteht eine Ionenbindung?", "Ein Metall gibt Elektronen an ein Nichtmetall ab. Die entgegengesetzt geladenen Ionen ziehen sich an."],
  ["Was ist eine Elektronenpaarbindung?", "Zwei Atome teilen sich ein oder mehrere Elektronenpaare."],
  ["Was ist eine Säure nach Brønsted?", "Ein Stoff, der Protonen (H⁺) abgibt."],
  ["Was bewirkt ein Katalysator?", "Er senkt die Aktivierungsenergie und wird dabei nicht verbraucht."],
  ["Was heißt exotherm?", "Bei der Reaktion wird Wärme frei."],
];
export const CHEMIE_LUECKEN = [
  ["Oxidation heißt Elektronen {{abgeben}}, Reduktion heißt Elektronen {{aufnehmen}}.", "Beides läuft immer zusammen ab."],
  ["Bei 25 °C ist eine Lösung mit dem pH-Wert {{7}} neutral, darunter ist sie {{sauer}}.", "Darüber ist sie basisch."],
];
export const CHEMIE_SCHRITTE = [
  ["Wie viel Mol sind 36 g Wasser?", [
    { frage: "Molare Masse von H₂O", antwort: "2 · 1 g/mol + 16 g/mol = 18 g/mol" },
    { frage: "Formel", antwort: "n = m / M" },
    { frage: "Ergebnis", antwort: "36 g / 18 g/mol = 2 mol" },
  ]],
];

/* ===================================================================== */
/*  Geographie — Hauptstädte                                             */
/* ===================================================================== */

/*
 * Drittes Feld: die Anmerkung fürs Hinweisfeld. Sie steht überall dort, wo
 * die Antwort strittig, mehrfach oder jüngeren Datums ist — also genau bei den
 * Karten, an denen man sonst etwas Falsches lernt.
 */

export const EUROPA = [
  ["Frankreich", "Paris"], ["Italien", "Rom"], ["Spanien", "Madrid"],
  ["Portugal", "Lissabon"], ["Griechenland", "Athen"], ["Polen", "Warschau"],
  ["Tschechien", "Prag"], ["Slowakei", "Bratislava"], ["Ungarn", "Budapest"],
  ["Österreich", "Wien"],
  ["Schweiz", "Bern", "Kein förmlicher Hauptstadttitel — die Verfassung kennt nur die Bundesstadt."],
  ["Belgien", "Brüssel"],
  ["Niederlande", "Amsterdam", "Regierungssitz ist Den Haag; Hauptstadt der Verfassung nach bleibt Amsterdam."],
  ["Dänemark", "Kopenhagen"], ["Schweden", "Stockholm"], ["Norwegen", "Oslo"],
  ["Finnland", "Helsinki"], ["Island", "Reykjavík"], ["Irland", "Dublin"],
  ["Kroatien", "Zagreb"], ["Slowenien", "Ljubljana"], ["Serbien", "Belgrad"],
  ["Bulgarien", "Sofia"], ["Rumänien", "Bukarest"], ["Estland", "Tallinn"],
  ["Lettland", "Riga"], ["Litauen", "Vilnius"], ["Ukraine", "Kiew"],
  ["Albanien", "Tirana"], ["Nordmazedonien", "Skopje"],
  ["Bosnien und Herzegowina", "Sarajevo"], ["Montenegro", "Podgorica",
    "Cetinje gilt als alte königliche Hauptstadt."],
  ["Moldau", "Chișinău"], ["Belarus", "Minsk"], ["Malta", "Valletta"],
  ["Zypern", "Nikosia", "Die Stadt ist seit 1974 geteilt."],
  ["Luxemburg", "Luxemburg"], ["Vereinigtes Königreich", "London"],
];

export const SUEDAMERIKA = [
  ["Argentinien", "Buenos Aires"],
  ["Bolivien", "Sucre", "Verfassungshauptstadt und Sitz des obersten Gerichts. Regierung und Parlament sitzen in La Paz."],
  ["Brasilien", "Brasília", "Seit 1960 eigens dafür gebaut; vorher Rio de Janeiro."],
  ["Chile", "Santiago de Chile", "Der Nationalkongress tagt seit 1990 in Valparaíso."],
  ["Ecuador", "Quito", "Die größte Stadt des Landes ist Guayaquil."],
  ["Guyana", "Georgetown"],
  ["Kolumbien", "Bogotá"],
  ["Paraguay", "Asunción"],
  ["Peru", "Lima"],
  ["Suriname", "Paramaribo"],
  ["Uruguay", "Montevideo"],
  ["Venezuela", "Caracas"],
];

/** Alle 54 Mitgliedstaaten der Afrikanischen Union. */
export const AFRIKA = [
  ["Ägypten", "Kairo"],
  ["Algerien", "Algier"],
  ["Angola", "Luanda"],
  ["Äquatorialguinea", "Malabo", "Malabo liegt auf einer Insel. Auf dem Festland entsteht mit Ciudad de la Paz eine neue Hauptstadt."],
  ["Äthiopien", "Addis Abeba", "Sitz der Afrikanischen Union."],
  ["Benin", "Porto-Novo", "Regierung und Verwaltung sitzen in Cotonou."],
  ["Botsuana", "Gaborone"],
  ["Burkina Faso", "Ouagadougou"],
  ["Burundi", "Gitega", "Seit 2019 politische Hauptstadt; Bujumbura blieb Wirtschaftszentrum."],
  ["Dschibuti", "Dschibuti", "Stadt und Staat tragen denselben Namen."],
  ["Elfenbeinküste", "Yamoussoukro", "Seit 1983 amtlich; Regierung und Botschaften blieben in Abidjan."],
  ["Eritrea", "Asmara"],
  ["Eswatini", "Mbabane", "Verwaltungssitz. Parlament und Königshaus sitzen in Lobamba. Das Land hieß bis 2018 Swasiland."],
  ["Gabun", "Libreville"],
  ["Gambia", "Banjul"],
  ["Ghana", "Accra"],
  ["Guinea", "Conakry"],
  ["Guinea-Bissau", "Bissau"],
  ["Kamerun", "Jaunde", "Französisch Yaoundé; die größte Stadt ist Douala."],
  ["Kap Verde", "Praia"],
  ["Kenia", "Nairobi"],
  ["Komoren", "Moroni"],
  ["Demokratische Republik Kongo", "Kinshasa", "Nicht mit der Republik Kongo verwechseln — beide Hauptstädte liegen einander am Fluss gegenüber."],
  ["Republik Kongo", "Brazzaville"],
  ["Lesotho", "Maseru"],
  ["Liberia", "Monrovia"],
  ["Libyen", "Tripolis"],
  ["Madagaskar", "Antananarivo"],
  ["Malawi", "Lilongwe"],
  ["Mali", "Bamako"],
  ["Marokko", "Rabat", "Die größte Stadt ist Casablanca."],
  ["Mauretanien", "Nouakchott"],
  ["Mauritius", "Port Louis"],
  ["Mosambik", "Maputo"],
  ["Namibia", "Windhoek"],
  ["Niger", "Niamey"],
  ["Nigeria", "Abuja", "Seit 1991; vorher Lagos, das die größte Stadt geblieben ist."],
  ["Ruanda", "Kigali"],
  ["Sambia", "Lusaka"],
  ["São Tomé und Príncipe", "São Tomé"],
  ["Senegal", "Dakar"],
  ["Seychellen", "Victoria"],
  ["Sierra Leone", "Freetown"],
  ["Simbabwe", "Harare", "Bis 1982 Salisbury."],
  ["Somalia", "Mogadischu"],
  ["Südafrika", "Pretoria", "Regierungssitz. Das Parlament tagt in Kapstadt, das oberste Berufungsgericht sitzt in Bloemfontein."],
  ["Sudan", "Khartum"],
  ["Südsudan", "Juba", "Jüngster Staat Afrikas, unabhängig seit 2011."],
  ["Tansania", "Dodoma", "Seit 1996 Regierungssitz; Daressalam blieb die größte Stadt."],
  ["Togo", "Lomé"],
  ["Tschad", "N’Djamena"],
  ["Tunesien", "Tunis"],
  ["Uganda", "Kampala"],
  ["Zentralafrikanische Republik", "Bangui"],
];

export const ASIEN = [
  ["Japan", "Tokio"], ["China", "Peking"], ["Indien", "Neu-Delhi"],
  ["Indonesien", "Jakarta", "Ein Umzug nach Nusantara ist beschlossen, aber noch nicht vollzogen."],
  ["Südkorea", "Seoul"], ["Vietnam", "Hanoi"], ["Thailand", "Bangkok"],
  ["Kasachstan", "Astana", "Zwischen 2019 und 2022 hieß die Stadt Nur-Sultan."],
  ["Türkei", "Ankara", "Nicht Istanbul — das ist die größte Stadt, nicht die Hauptstadt."],
  ["Saudi-Arabien", "Riad"], ["Iran", "Teheran"], ["Irak", "Bagdad"],
  ["Pakistan", "Islamabad", "Seit 1967; vorher Karatschi."],
  ["Bangladesch", "Dhaka"], ["Nepal", "Kathmandu"],
  ["Sri Lanka", "Sri Jayawardenepura Kotte", "Regierungssitz; Colombo ist die größte Stadt und wird oft irrig genannt."],
  ["Malaysia", "Kuala Lumpur", "Regierung und Justiz sitzen in Putrajaya."],
  ["Myanmar", "Naypyidaw", "Seit 2005 eigens angelegt; vorher Rangun."],
  ["Philippinen", "Manila"], ["Usbekistan", "Taschkent"],
  ["Mongolei", "Ulaanbaatar"], ["Afghanistan", "Kabul"],
  ["Kambodscha", "Phnom Penh"], ["Laos", "Vientiane"],
  ["Australien", "Canberra", "Ein Kompromiss zwischen Sydney und Melbourne."],
  ["Neuseeland", "Wellington", "Die größte Stadt ist Auckland."],
  ["Papua-Neuguinea", "Port Moresby"], ["Fidschi", "Suva"],
];

export const NORDAMERIKA = [
  ["Vereinigte Staaten", "Washington, D. C."],
  ["Kanada", "Ottawa", "Nicht Toronto und nicht Montreal."],
  ["Mexiko", "Mexiko-Stadt"],
  ["Guatemala", "Guatemala-Stadt"], ["Belize", "Belmopan", "Seit 1970; vorher Belize City."],
  ["Honduras", "Tegucigalpa"], ["El Salvador", "San Salvador"],
  ["Nicaragua", "Managua"], ["Costa Rica", "San José"],
  ["Panama", "Panama-Stadt"], ["Kuba", "Havanna"],
  ["Jamaika", "Kingston"], ["Haiti", "Port-au-Prince"],
  ["Dominikanische Republik", "Santo Domingo"],
];

/** Länder, die erfahrungsgemäß verwechselt werden — vorgemerkt. */
export const VORGEMERKT = new Set([
  "Schweiz", "Niederlande", "Montenegro", "Türkei", "Kasachstan", "Sri Lanka",
  "Malaysia", "Myanmar", "Indonesien", "Pakistan", "Australien", "Neuseeland",
  "Kanada", "Belize", "Bolivien", "Brasilien", "Chile", "Ecuador",
  "Benin", "Burundi", "Elfenbeinküste", "Eswatini", "Äquatorialguinea",
  "Nigeria", "Südafrika", "Tansania", "Demokratische Republik Kongo",
]);

/* ===================================================================== */
/*  Flaggen — Bildkarten                                                 */
/* ===================================================================== */

/** Drittes Feld: der Inhalt des Bildes, gezeichnet auf 90 × 60. */
export const FLAGGEN = [
  ["Frankreich", "Paris", '<rect width="30" height="60" fill="#002654"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#ce1126"/>'],
  ["Italien", "Rom", '<rect width="30" height="60" fill="#009246"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#ce2b37"/>'],
  ["Belgien", "Brüssel", '<rect width="30" height="60" fill="#000"/><rect x="30" width="30" height="60" fill="#fae042"/><rect x="60" width="30" height="60" fill="#ed2939"/>'],
  ["Japan", "Tokio", '<rect width="90" height="60" fill="#fff"/><circle cx="45" cy="30" r="17" fill="#bc002d"/>'],
  ["Schweden", "Stockholm", '<rect width="90" height="60" fill="#006aa7"/><rect y="25" width="90" height="10" fill="#fecc00"/><rect x="28" width="10" height="60" fill="#fecc00"/>'],
  ["Nigeria", "Abuja", '<rect width="30" height="60" fill="#008751"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#008751"/>'],
  ["Botsuana", "Gaborone", '<rect width="90" height="60" fill="#75aadb"/><rect y="22" width="90" height="16" fill="#fff"/><rect y="25" width="90" height="10" fill="#000"/>'],
  ["Gabun", "Libreville", '<rect width="90" height="20" fill="#009e60"/><rect y="20" width="90" height="20" fill="#fcd116"/><rect y="40" width="90" height="20" fill="#3a75c4"/>'],
  ["Kolumbien", "Bogotá", '<rect width="90" height="30" fill="#fcd116"/><rect y="30" width="90" height="15" fill="#003893"/><rect y="45" width="90" height="15" fill="#ce1126"/>'],
  ["Peru", "Lima", '<rect width="30" height="60" fill="#d91023"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#d91023"/>'],
];
