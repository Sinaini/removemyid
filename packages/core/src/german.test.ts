import { describe, expect, it } from "vitest";
import { findAges } from "./patterns";
import { findGermanPeople } from "./german";
import { findDocumentMatches, redactText } from "./redact";
import { createVault } from "./vault";

const people = (text: string) =>
  findDocumentMatches(text)
    .filter((m) => m.category === "person")
    .map((m) => m.text);

// Each sentence, then every name that has to be hidden in it, in order.
const NAMED: [string, string[]][] = [
  ["Der Vertrag wurde von Katrin Schröder unterschrieben.", ["Katrin Schröder"]],
  ["Überweisung an Jürgen Krämer -120,00", ["Jürgen Krämer"]],
  ["Sehr geehrte Frau Schröder, vielen Dank für Ihre Nachricht.", ["Schröder"]],
  ["Sehr geehrter Herr Dr. Krüger, wir bestätigen den Termin.", ["Krüger"]],
  ["Das Gespräch mit Herrn Koch findet am Montag statt.", ["Koch"]],
  ["Bitte senden Sie die Unterlagen an Wolfgang Schäfer und Ute Lehmann.", ["Wolfgang Schäfer", "Ute Lehmann"]],
  ["Hans-Peter Müller wohnt seit 2019 in der Wohnung.", ["Hans-Peter Müller"]],
  ["Die Mieterin Annegret von der Heide hat gekündigt.", ["Annegret von der Heide"]],
  ["Zeugin war Heike Müller-Lüdenscheidt aus Köln.", ["Heike Müller-Lüdenscheidt"]],
  ["Der Patient wurde von Dr. med. Uwe Brandt behandelt.", ["Uwe Brandt"]],
  ["KONTOINHABER SABINE HOFFMANN", ["SABINE HOFFMANN"]],
  ["Gutschrift von JUERGEN KRAEMER für die Miete", ["JUERGEN KRAEMER"]],
  ["Hoffmann, Sabine\nPersonalnummer 4711 für das Jahr 2026", ["Hoffmann, Sabine"]],
  ["Die Klage von Mehmet Yıldırım wurde beim Gericht eingereicht.", ["Mehmet Yıldırım"]],
  ["Ansprechpartnerin ist Ayşe Demir, nicht die Zentrale.", ["Ayşe Demir"]],
  ["Der Antrag von Dieter Kowalczyk ist bei der Behörde eingegangen.", ["Dieter Kowalczyk"]],
  ["Liebe Katrin, danke für das Dokument und bis bald.", ["Katrin"]],
  ["Katrins Vertrag ist noch nicht beim Amt.", ["Katrin"]],
  ["Frau Schröder kam zu spät. Später hat Schröder sich entschuldigt.", ["Schröder", "Schröder"]],
  ["Vermieterin ist Frau Roswitha Oberländer, Mieter ist Herr Tarek Haddad.", ["Roswitha Oberländer", "Tarek Haddad"]],
  ["Wir berichten über Ihre Patientin Xenia Vossberg und den Befund.", ["Xenia Vossberg"]],
  ["Kontoauszug Nr. 11\nDauerauftrag Miete an Bernd Achterberg -790,00", ["Bernd Achterberg"]],
  ["Der Beschuldigte Radoslav Petkov soll den Zeugen Xaverius Rademacher bedroht haben.", ["Radoslav Petkov", "Xaverius Rademacher"]],
  ["Rückfragen an Herrn Direktor Wiese oder an Frau Richter im Büro.", ["Wiese", "Richter"]],
  ["Bitte an Frau von Arnim und Herrn von der Tann schicken.", ["Arnim", "Tann"]],
  ["Mit freundlichen Grüßen\nGünther Weiß", ["Günther Weiß"]],
];

// Ordinary German, full of capitalised nouns that are also surnames or look like one.
const UNNAMED = [
  "Die Frau von der Post war hier und hat das Paket für Sie.",
  "Der Koch und der Bäcker arbeiten in der Küche.",
  "Die Rechnung vom Montag wurde nicht bezahlt. Bitte überweisen Sie den Betrag auf das Konto.",
  "Im August und im Mai ist das Büro für Besucher geschlossen.",
  "Der Richter hat den Antrag auf Schadensersatz nach dem Gesetz abgelehnt.",
  "Die Frau hat das Haus verkauft und der Mann ist nach Berlin gezogen.",
  "Das Ernst zu nehmende Problem ist der Wolf im Wald.",
  "Laut Vertrag ist die Kaution mit der ersten Miete zur Zahlung fällig.",
  "Der Müller mahlt das Korn, der Schneider näht und der Fischer ist auf dem See.",
  "Mo. Di. Mi. Do. Fr. Sa. sind Arbeitstage und der Sonntag ist frei.",
  "Sehr geehrte Damen und Herren, anbei erhalten Sie die Unterlagen.",
  "Die Hämoglobin Werte sind normal, der Blutdruck ist zu hoch.",
];

describe("German names", () => {
  it.each(NAMED)("finds the names in: %s", (text, names) => {
    expect(people(text)).toEqual(names);
  });

  it.each(UNNAMED)("leaves alone: %s", (text) => {
    expect(people(text)).toEqual([]);
  });

  it("works in chat prompts and restores the answer", () => {
    const vault = createVault();
    const { text } = vault.pseudonymize("Schreibe eine Antwort an Katrin Schröder wegen der Rechnung.");
    expect(text).toBe("Schreibe eine Antwort an [PERSON_1] wegen der Rechnung.");
    expect(vault.restore("Hallo [PERSON_1]")).toBe("Hallo Katrin Schröder");
  });

  it("does not use the loose German rules on English text", () => {
    expect(findGermanPeople("Heike Station opens on Monday and the Dieter Protocol is final.")).toEqual([]);
  });
});

describe("German ages", () => {
  it.each([
    ["Geburtsdatum: 22.03.1985 Alter: 40 Jahre", ["40"]],
    ["Alter (Jahre): 7", ["7"]],
    ["Sie verstarb im Alter von 72 Jahren.", ["72"]],
    ["Der Patient ist 58 Jahre alt.", ["58"]],
    ["Die Patientin ist eine 40-jährige Frau, die sich vorstellt.", ["40"]],
    ["Ein 63-jähriger Patient mit Husten", ["63"]],
    ["Der 34-Jährige wurde verletzt.", ["34"]],
  ])("finds the age in: %s", (text, ages) => {
    expect(findAges(text).map((m) => m.text)).toEqual(ages);
  });

  it.each([
    "Er arbeitet seit 40 Jahren im Betrieb.",
    "Alter: 3 Monate",
    "Ein Alter von 10 Tagen",
    "Eine 5-jährige Garantie und eine 10-jährige Laufzeit",
    "Im Alter Hof 12 wohnt niemand.",
    "Der Vertrag läuft 5 Jahre.",
  ])("leaves alone: %s", (text) => {
    expect(findAges(text)).toEqual([]);
  });
});

describe("German reference numbers", () => {
  const redact = (text: string) => redactText(text).redactedText;

  it.each([
    ["Steuernummer: 21/815/08150", "Steuernummer: [REDACTED]"],
    ["Steuer-ID: 86 095 742 719", "Steuer-ID: [REDACTED]"],
    ["Sozialversicherungsnummer: 65 170839 J 003", "Sozialversicherungsnummer: [REDACTED]"],
    ["Rentenversicherungsnummer 65170839J003", "Rentenversicherungsnummer [REDACTED]"],
    ["Kundennummer: 123D456789, bitte angeben", "Kundennummer: [REDACTED], bitte angeben"],
    ["BG-Nummer: 12345//0012345", "BG-Nummer: [REDACTED]"],
    ["Personalausweis L01X00T47", "Personalausweis [REDACTED]"],
    ["Aktenzeichen 12 C 345/26 vom Montag", "Aktenzeichen [REDACTED] vom Montag"],
  ])("hides all of: %s", (text, expected) => {
    expect(redact(text)).toBe(expected);
  });

  it.each(["Bitte die Kundennummer immer angeben.", "Ihr Personalausweis ist 10 Jahre gültig.", "Kontonummer und BLZ fehlen."])(
    "leaves alone: %s",
    (text) => expect(redact(text)).toBe(text)
  );
});
