import type { PIIMatch } from "./types";

// German names. The NLP model is English-only and misses most of them.
//
// Capital letters are no help: German capitalises every noun, so "Katrin
// Schröder" and "Katrin Urlaub" look alike. What counts instead is evidence:
//
//   strong, used in any text:  a title ("Frau Schröder"), or a known first
//                              name next to a known surname
//   loose, German text only:   a known first name followed by any capitalised
//                              word that isn't a common noun
//
// Known surnames that are also everyday nouns (Koch, Müller, Richter) never
// count on their own.

const words = (list: string) => list.trim().split(/\s+/);

const FIRST_NAMES = words(`
  Achim Adelheid Albrecht Alexandra Alfred Alois Andrea Andreas Angelika Anja Anke Anna Annegret Anneliese Annette
  Annika Antje Armin Arne Astrid Axel Barbara Bastian Beate Benjamin Bernd Bernhard Bettina Birgit Birte Björn Brigitte
  Britta Burkhard Carina Carola Carsten Christa Christian Christiane Christina Christine Christoph Claudia Clemens
  Cornelia Dagmar Daniela Detlef Dieter Dietmar Dietrich Dirk Doris Dorothea Eberhard Eckhard Edeltraud Egon Elfriede
  Elisabeth Elke Ellen Erich Erika Erwin Eva Fabian Felix Ferdinand Florian Franz Franziska Frauke Friederike Friedhelm
  Friedrich Fritz Gabriele Georg Gerda Gerhard Gerlinde Gertrud Gisela Gregor Gudrun Gunther Günter Günther Hannelore
  Hanna Hannes Hans Harald Hartmut Heidemarie Heidi Heike Heiko Heiner Heinrich Heinz Helga Helmut Henning Henrike
  Herbert Hermann Hildegard Holger Horst Hubert Ilse Ina Ines Inga Ingeborg Ingo Ingrid Irene Irmgard Isabell Jana Janina
  Jens Joachim Jochen Johanna Johannes Jonas Jörg Josef Julia Julian Juliane Jürgen Jutta Karin Karl Karla Karsten
  Katarina Katharina Kathrin Katja Katrin Kerstin Klara Klaus Konrad Konstantin Kristina Kurt Lars Lena Leonie Lieselotte
  Lothar Ludwig Luise Lukas Lutz Magdalena Maike Manfred Manuela Marcel Mareike Margarete Margit Margot Maria Marianne
  Marie Marion Markus Marlene Marlies Martin Martina Mathias Matthias Maximilian Meike Melanie Michael Michaela Mirjam
  Monika Nadine Nicole Nils Norbert Olaf Oliver Oskar Oswald Otto Patrick Paula Peter Petra Philipp Rainer Ralf Ralph
  Regina Reiner Reinhard Reinhold Renate Rita Robert Roland Rolf Rosemarie Rüdiger Rudolf Ruth Sabine Sabrina Sandra
  Sebastian Siegfried Sigrid Silke Silvia Simone Sonja Sophie Stefan Stefanie Steffen Stephan Susanne Svenja Sven Tanja
  Theresa Thomas Thorsten Thorben Tilman Tobias Torsten Traudel Udo Ulf Ulrich Ulrike Ursula Ute Uta Uwe Valentin Vanessa
  Verena Veronika Volker Waltraud Walter Werner Wilhelm Wilfried Winfried Wolfgang Yvonne
  Adrian Aileen Alina Amelie Annabell Annalena Anneke Annemarie Ansgar Antonia Antonius Arno Artur Benedikt Benno Bente
  Bernadette Berthold Bianca Bjarne Bodo Carlotta Carolin Caroline Catharina Celina Charlotte Christel Christin
  Christopher Constanze Cordula Corinna Daniel David Denise Dennis Dominik Edith Elena Elias Elsbeth Emilia Erna Ernestine
  Esther Eugen Evelyn Ewald Falk Falko Finn Frederik Frieda Friedericke Gabi Gerald Gereon Gernot Gerrit Gesa Gesine Gitta
  Gottfried Gustav Hanne Hans-Jürgen Hedwig Helene Hendrik Hertha Hilde Hinnerk Ilona Imke Inge Inka Irina Irmtraud Isabel
  Isabella Isabelle Jakob Janine Janna Jannik Jaqueline Jasper Jennifer Jessica Joana Jolanda Jonathan Josefine Judith Jule
  Justus Karoline Käthe Katrina Kevin Kilian Kirsten Korbinian Korinna Kornelia Larissa Lennart Leon Leonhard Leopold Liane
  Liesel Lieselotte Lilli Linus Lorena Lothar Louisa Louise Lucas Lucia Luis Luisa Lydia Madeleine Malte Marc Marcus Margrit
  Marika Marina Marita Marius Marlen Marlon Marta Martha Mathilde Mathis Mechthild Melina Merle Michele Milena Miriam Nadja
  Natalie Natascha Niclas Nico Niklas Nikolaus Nora Ole Olga Ottmar Pascal Pauline Philip Pia Ramona Raphael Rebecca Rebekka
  Regine Renata René Ricarda Richard Romy Ronja Ronny Rosalie Roswitha Ruben Sascha Saskia Selina Siegmund Sigmund
  Sigrun Sina Sönke Sophia Stefania Susann Susanna Swantje Sybille Sylvia Tabea Tamara Tatjana Thea Theodor Thilo
  Timo Tina Tjark Torben Ulla Undine Urs Urte Valerie Veit Vera Viktor Vincent Vivien Volkmar Wendelin Wenzel Wibke Wiebke
  Wieland Wiltrud Xaver Yannick
  Ali Amir Aysel Azra Deniz Dilek Ebru Esra Farid Gül Hamza Karim Khalid Leyla Mahmoud Mariam Mohamed Mohammed Muhammed
  Nasrin Omar Orhan Osman Rana Samir Sevgi Sibel Tarek Tarik Ümit Volkan Zehra
  Aleksandra Andrzej Bogdan Danuta Dariusz Ewa Goran Ivana Jelena Jolanta Magda Marek Mirko Oksana Olena Pawel Slavica
  Stanislaw Svetlana Vladimir Zoran
  Ahmet Ayşe Aylin Burak Cem Derya Elif Emine Emre Fatma Hakan Halil Hasan Hatice Hüseyin Ibrahim İbrahim Kemal Mehmet
  Merve Murat Mustafa Özlem Selin Serkan Yasemin Yusuf Zeynep
  Agnieszka Grzegorz Jarosław Katarzyna Krzysztof Małgorzata Piotr Tomasz Wojciech`);

/** First names that are also words, places or months. They need a known surname or a title. */
const AMBIGUOUS_FIRST = words(`
  Alexander Anton August Bruno Can Nur Till Carl Theo Luca Robin Clara Emil Emma Ernst Frank Gerd Heide Iris Jan Jasmin Kai Kim Laura Leo Linda Linde
  Lisa Lore Marco Mark Max Mia Moritz Nina Noah Paul Rosa Rose Sarah Simon Tim Tom Victoria Viktoria Viola Wolf Wolfram`);

const SURNAMES = words(`
  Ackermann Albrecht Arnold Bachmann Barth Bauer Baumann Beck Becker Behrens Berger Bergmann Beyer Böhm Brandt Braun
  Brinkmann Buchholz Busch Demir Dietrich Döring Ebert Eckert Engel Ernst Fiedler Fischer Franke Frank Friedrich Fuchs
  Funk Gärtner Geiger Gerlach Giese Göbel Graf Groß Günther Haas Hahn Hansen Hartmann Haupt Heinrich Heinze Heller
  Herrmann Hermann Herzog Hesse Heß Hoffmann Hofmann Horn Huber Jäger Jahn Jansen Janssen Jung Kaiser Kaya Keller Kirchner
  Klein Klose Koch Köhler König Konrad Kowalski Krämer Kraft Kraus Krause Krebs Kremer Kröger Krüger Kruse Kuhn Kühn Lang
  Lange Lehmann Lindemann Lindner Lorenz Ludwig Lutz Maier Marx Mayer Meier Meißner Meyer Michel Möller Müller Naumann
  Neubauer Neumann Nowak Otto Paul Peters Petersen Pfeiffer Pohl Reich Reuter Richter Ritter Roth Rudolph Sauer Schäfer
  Scherer Schilling Schmid Schmidt Schmitt Schmitz Schneider Scholz Schreiber Schröder Schröter Schubert Schulte Schultz
  Schulz Schulze Schumacher Schuster Schütz Schwarz Seidel Seifert Simon Sommer Stein Steiner Stephan Thiel Thomas Ulrich
  Vogel Vogt Voigt Volk Wagner Walter Weber Weiß Wendt Werner Wiegand Wilhelm Winkler Winter Witt Wolf Wolff Yılmaz
  Yıldırım Ziegler Zimmer Zimmermann`);

/** Surnames nobody would read as an ordinary word, so they stand alone. */
const DISTINCT_SURNAMES = words(`
  Ackermann Albrecht Bachmann Baumann Behrens Bergmann Brinkmann Döring Göbel Hartmann Heinze Hoffmann Hofmann Janssen
  Kirchner Kowalski Krämer Kröger Krüger Lehmann Lindemann Meißner Meier Meyer Möller Naumann Neumann Nowak Petersen
  Pfeiffer Schäfer Schmidt Schmitt Schmitz Schröder Schröter Schubert Schulz Schulze Seifert Voigt Yılmaz Yıldırım
  Zimmermann`);

/** Capitalised words that follow a first name or a title without being a surname. */
const NOT_SURNAMES = words(`
  Der Die Das Den Dem Des Ein Eine Und Oder Aber Sie Ihr Ihre Ihren Ihrem Ihrer Ihnen Er Es Wir Ich Ist Hat War Wird Hier Bitte
  Danke Hallo Liebe Lieber Sehr In Im Am An Auf Aus Bei Für Mit Nach Von Vom Zu Zum Zur Als Wenn Dann Nicht Ab Bis Um
  Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonnabend Sonntag Januar Februar März April Mai Juni Juli August
  September Oktober November Dezember Jan Feb Mär Apr Jun Jul Aug Sep Okt Nov Dez Mo Di Mi Do Fr Sa So
  Herr Herrn Frau Familie Firma Doktor Professor Präsident Präsidentin Minister Ministerin Kollege Kollegin Direktor
  Direktorin Vorsitzende Vorsitzender Kanzler Kanzlerin Bürgermeister Bürgermeisterin Mann Kind Kinder Sohn Tochter Mutter
  Vater Bruder Schwester Patient Patientin Kunde Kundin Mieter Mieterin Vermieter Vermieterin Arzt Ärztin
  Adresse Akte Alter Amt Anfrage Anlage Anruf Antrag Antwort Arbeit Aufgabe Auftrag Bank Bericht Betrag Betreff Brief Buch
  Büro Datei Datum Diagnose Dokument Einkauf Email Mail Fax Fall Fragen Frage Geburtsdatum Gehalt Geld Geburtstag Gespräch
  Gutschrift Handy Haus Hinweis Info Jahr Kaution Konto Kontoauszug Kontonummer Kundennummer Lohn Miete Nachricht Name Nr
  Nummer Ort Person Personalnummer Rechnung Seite Stelle Straße Tag Telefon Tel Termin Text Uhr Unterlagen Unterschrift
  Urlaub Vertrag Woche Wohnung Zahlung Zeit Zeuge Zeugin Bescheid Lastschrift Überweisung Geschäftsführer Geschäftsführerin
  GmbH AG KG OHG UG eV SE Co IBAN BIC PLZ ID EUR Euro`);

/** Words that say "this is German" and are not everyday words in English. */
const GERMAN_MARKERS = new Set(
  words(`und oder der das den dem des ein eine einen einer von vom für mit ist sind nicht auf aus bei nach zur zum im am wurde
    wird werden hat haben laut kontoauszug kontoinhaber kontoinhaberin lastschrift gutschrift dauerauftrag überweisung
    kartenzahlung rechnung rechnungsnummer mietvertrag arbeitsvertrag geburtsdatum anschrift straße ich sie wir ihr ihre ihren über noch bis sehr geehrte geehrter bitte wegen seit durch`)
);

const PARTICLE = new Set(["von", "van", "vom", "zu", "zur", "zum", "der", "den", "dem", "de", "und"]);
const ARTICLE = new Set(
  words("der die das den dem des ein eine einen einem einer eines kein keine jeder jede dieser diese dieses vom zum zur beim im als")
);
const ACADEMIC = new Set(["dr", "prof", "med", "phil", "jur", "dipl", "ing", "rer", "nat", "habil", "dent", "mag"]);
const TITLES = new Set(["herr", "herrn", "frau", "fr", "hr", "familie", "fam"]);
/** People by role. German rarely puts two nouns side by side, so "Mieter Xy Zed" is a name. */
const ROLES = new Set(
  words(`patient patientin mieter mieterin vermieter vermieterin zeuge zeugin kunde kundin klient klientin mandant mandantin
    kläger klägerin beklagter beklagte bürge bürgin chef chefin kollege kollegin vorgesetzter vorgesetzte nachbar nachbarin
    arzt ärztin oberarzt oberärztin anwalt anwältin rechtsanwalt rechtsanwältin steuerberater steuerberaterin notar notarin
    geschäftsführer geschäftsführerin mitarbeiter mitarbeiterin bewerber bewerberin schüler schülerin lehrer lehrerin
    kontoinhaber kontoinhaberin empfänger empfängerin sachbearbeiter sachbearbeiterin ansprechpartner ansprechpartnerin
    ehemann ehefrau sohn tochter bruder schwester mutter vater versicherter versicherte antragsteller antragstellerin
    patienten zeugen kunden klienten mandanten nachbarn kollegen beklagten vorgesetzten versicherten beschuldigte beschuldigter
    beschuldigten angeklagte angeklagter angeklagten geschädigte geschädigter geschädigten verstorbene verstorbener verstorbenen
    klassenlehrer klassenlehrerin beamter beamtin richter richterin betreuer betreuerin`)
);
/** A job between the title and the name: "Herrn Direktor Wiese". */
const JOBS = new Set(words("direktor direktorin professor professorin doktor rechtsanwalt rechtsanwältin richter richterin pfarrer pfarrerin notar notarin"));
const COMPANY_AFTER = /^\s*(?:&|\+|GmbH|AG|KG|OHG|UG|SE|e\.\s?V)(?![\p{L}])/u;

/** "Krämer", "KRÄMER" and "Kraemer" are one name; OCR and bank systems also write "Kramer". */
const transliterate = (s: string) =>
  s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
const strip = (s: string) =>
  s.replace(/ß/g, "ss").replace(/ı/g, "i").replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "");
const lower = (s: string) => s.normalize("NFC").toLowerCase().normalize("NFC");

function nameSet(...lists: string[][]): Set<string> {
  const set = new Set<string>();
  for (const name of lists.flat()) {
    const key = lower(name);
    for (const form of [key, transliterate(key), strip(key)]) set.add(form);
  }
  return set;
}

const certainFirst = nameSet(FIRST_NAMES);
const anyFirst = nameSet(FIRST_NAMES, AMBIGUOUS_FIRST);
const surnames = nameSet(SURNAMES);
const distinctSurnames = nameSet(DISTINCT_SURNAMES);
const notSurnames = nameSet(NOT_SURNAMES);

const has = (set: Set<string>, word: string) => {
  const key = lower(word);
  return set.has(key) || set.has(strip(key));
};
/** Every part of "Hans-Peter" has to be a first name. */
const isFirst = (set: Set<string>, word: string) => word.split("-").every((part) => has(set, part));
/** One known part is enough for a double surname: "Müller-Lüdenscheidt". */
const isSurname = (word: string) => word.split("-").some((part) => has(surnames, part));

interface Word {
  text: string;
  start: number;
  end: number;
  capital: boolean;
}

const WORD_RE = /(?<![\p{L}\p{M}\p{N}_@.\-/])\p{L}[\p{L}\p{M}]*(?:[-’'][\p{L}][\p{L}\p{M}]*)*(?![\p{L}\p{M}\p{N}_@])/gu;

function tokenize(text: string): Word[] {
  return Array.from(text.matchAll(WORD_RE), (m) => ({
    text: m[0],
    start: m.index,
    end: m.index + m[0].length,
    capital: /^\p{Lu}/u.test(m[0]),
  }));
}

/** At least two different marker words: one alone also turns up in names and other languages. */
export function looksGerman(text: string): boolean {
  const seen = new Set<string>();
  for (const [word] of text.matchAll(/\p{L}+/gu)) {
    const key = word.toLowerCase();
    if (GERMAN_MARKERS.has(key) && seen.add(key).size >= 2) return true;
  }
  return false;
}

/** Is this noun-like word introduced as a thing ("der Koch") and not as a person? */
export function followsArticle(text: string, start: number): boolean {
  const before = /(\p{L}+)\s+$/u.exec(text.slice(Math.max(0, start - 20), start));
  return before !== null && ARTICLE.has(before[1].toLowerCase());
}

export function findGermanPeople(text: string, german = looksGerman(text)): PIIMatch[] {
  const tokens = tokenize(text);
  const matches: PIIMatch[] = [];
  /** Surnames seen in a full or titled name, to hide when they come up again alone. */
  const mentioned = new Set<string>();

  const gap = (i: number) => (i + 1 < tokens.length ? text.slice(tokens[i].end, tokens[i + 1].start) : "\0");
  const sameLine = (i: number) => /^[ \u00A0]{1,3}$/.test(gap(i));
  /** Forms and PDFs put the halves of a name on two lines. Trusted only for a known surname. */
  const nextLine = (i: number) => /^[ \u00A0]*\r?\n[ \u00A0]*$/.test(gap(i));
  const couldBeSurname = (w: Word) => w.capital && w.text.length > 1 && !has(notSurnames, w.text);

  /** Index of the last word of the surname that starts after word i, or i if there is none. */
  const surnameEnd = (i: number, loose: boolean): number => {
    let j = i;
    // "von der Heide": particles only count if a capitalised word follows.
    while (sameLine(j) && !tokens[j + 1].capital && PARTICLE.has(tokens[j + 1].text) && tokens[j + 1].text !== "und" && j - i < 3) j++;
    const next = tokens[j + 1];
    if (!next) return i;
    if (sameLine(j) && couldBeSurname(next) && (loose || isSurname(next.text))) return j + 1;
    if (j === i && nextLine(j) && couldBeSurname(next) && isSurname(next.text)) return j + 1;
    return i;
  };

  const push = (from: number, to: number) => {
    matches.push({ category: "person", start: tokens[from].start, end: tokens[to].end, text: text.slice(tokens[from].start, tokens[to].end) });
  };

  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];

    // Frau Schröder, Herrn Dr. med. Uwe Brandt
    if (word.capital && TITLES.has(word.text.toLowerCase())) {
      let at = i;
      const titleGap = (k: number) => /^\.?[ \u00A0]{1,3}$/.test(gap(k)) || /^\.-?$/.test(gap(k));
      while (titleGap(at) && (ACADEMIC.has(lower(tokens[at + 1].text)) || JOBS.has(lower(tokens[at + 1].text)))) at++;
      // "Frau Richter" with nothing after it: Richter is the name.
      if (at > i && JOBS.has(lower(tokens[at].text)) && isSurname(tokens[at].text) && !(titleGap(at) && couldBeSurname(tokens[at + 1]))) at--;
      // "Frau von Arnim": the particle stays in the text, the name goes.
      // After an article it is no title: "die Frau von der Post".
      const isTitle = !followsArticle(text, word.start);
      for (let k = at; isTitle && k < at + 3 && titleGap(k) && !tokens[k + 1].capital && PARTICLE.has(tokens[k + 1].text) && tokens[k + 1].text !== "und"; k++) {
        if (tokens[k + 2]?.capital && sameLine(k + 1)) at = k + 1;
      }
      if (titleGap(at) && couldBeSurname(tokens[at + 1]) && tokens[at + 1].text.length > 2) {
        const from = at + 1;
        let to = from;
        while (sameLine(to) && tokens[to + 1].capital && isFirst(anyFirst, tokens[to].text) && isFirst(anyFirst, tokens[to + 1].text)) to++;
        // An unlisted first name still has a surname after it: "Frau Roswitha
        // Oberländer". A known surname ends the name: "Herr Koch".
        if (isFirst(anyFirst, tokens[to].text) || !isSurname(tokens[to].text)) to = surnameEnd(to, true);
        push(from, to);
        mentioned.add(lower(tokens[to].text));
        i = to;
        continue;
      }
    }

    if (!word.capital) continue;

    // "Patientin Mechthild Vossberg", "Dr. Nasrin Tehrani"
    const role = german && ROLES.has(lower(word.text)) && /^:?[ \u00A0]{1,3}$/.test(gap(i));
    const academic = ACADEMIC.has(lower(word.text)) && /^\.[ \u00A0]{1,3}$/.test(gap(i));
    if ((role || (german && academic)) && couldBeSurname(tokens[i + 1]) && !ACADEMIC.has(lower(tokens[i + 1].text))) {
      const to = surnameEnd(i + 1, true);
      if (to > i + 1) {
        push(i + 1, to);
        mentioned.add(lower(tokens[to].text));
        i = to;
        continue;
      }
    }

    // Hoffmann, Sabine
    if (isSurname(word.text) && /^,[ \u00A0]?$/.test(gap(i)) && tokens[i + 1].capital && isFirst(certainFirst, tokens[i + 1].text)) {
      push(i, i + 1);
      mentioned.add(lower(word.text));
      i += 1;
      continue;
    }

    if (isFirst(anyFirst, word.text)) {
      let to = i;
      let certain = isFirst(certainFirst, word.text);
      while (sameLine(to) && tokens[to + 1].capital && isFirst(anyFirst, tokens[to + 1].text)) {
        to++;
        certain ||= isFirst(certainFirst, tokens[to].text);
      }
      // "Hans P. Müller"
      if (/^[ \u00A0]\p{Lu}\.[ \u00A0]$/u.test(gap(to)) && isSurname(tokens[to + 1].text)) to++;
      else if (sameLine(to) && /^\p{Lu}$/u.test(tokens[to + 1].text) && /^\.[ \u00A0]$/.test(gap(to + 1)) && tokens[to + 2]?.capital) to += 2;
      const end = to > i && !isFirst(anyFirst, tokens[to].text) ? to : surnameEnd(to, german && certain);
      if (end > to || (end > i && !isFirst(anyFirst, tokens[end].text))) {
        push(i, end);
        if (isSurname(tokens[end].text)) mentioned.add(lower(tokens[end].text));
        i = end;
        continue;
      }
      // "Otto Friedrich": two first names, the second of them a surname.
      if (to > i && isSurname(tokens[to].text)) {
        push(i, to);
        i = to;
        continue;
      }
      if (certain && german) {
        push(i, to);
        i = to;
        continue;
      }
    }

    if (german && word.text.split("-").some((p) => has(distinctSurnames, p)) && !COMPANY_AFTER.test(text.slice(word.end))) {
      push(i, i);
      continue;
    }

    // "Katrins Vertrag", "Schröders Konto": hide the name, keep the ending.
    if (german && word.text.length > 4 && word.text.endsWith("s")) {
      const base = word.text.slice(0, -1);
      if (isFirst(certainFirst, base) || has(distinctSurnames, base)) {
        matches.push({ category: "person", start: word.start, end: word.end - 1, text: base });
      }
    }
  }

  if (mentioned.size > 0) {
    for (const word of tokens) {
      if (!word.capital || !mentioned.has(lower(word.text)) || followsArticle(text, word.start)) continue;
      if (COMPANY_AFTER.test(text.slice(word.end))) continue;
      if (matches.some((m) => m.start < word.end && word.start < m.end)) continue;
      matches.push({ category: "person", start: word.start, end: word.end, text: word.text });
    }
  }

  return matches;
}
