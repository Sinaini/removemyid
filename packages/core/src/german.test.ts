import { describe, expect, it } from "vitest";
import { findGermanPeople } from "./german";
import { findDocumentMatches } from "./redact";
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
