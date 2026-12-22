import { describe, expect, it } from "vitest";
import {
  createVault,
  defaultRedactionOptions,
  findAllMatches,
  hintForField,
  redactText,
} from "./index";

const label = (text: string) => redactText(text, undefined, undefined, "label").redactedText;

describe("street addresses", () => {
  it.each([
    ["Send to 123 Main Street, Springfield, IL 62704 today", "Send to [ADDRESS] today"],
    ["Meet at 221B Baker Street.", "Meet at [ADDRESS]"],
    ["1600 Pennsylvania Avenue NW, Washington, DC 20500", "[ADDRESS]"],
    ["12 Oak Rd, Apt 4B", "[ADDRESS]"],
    ["P.O. Box 1234", "[ADDRESS]"],
    ["Hauptstraße 5, 10115 Berlin", "[ADDRESS]"],
    ["Calle de Alcalá, 45", "[ADDRESS]"],
    ["גר ברחוב הרצל 12, תל אביב", "גר ב[ADDRESS]"],
  ])("%s", (input, expected) => expect(label(input)).toBe(expected));

  it.each([
    "We made 5 changes on the way to release 12",
    "Spring 2024 results: 3 of 10 drives failed",
    "Turn on 2 lights in the living room",
    "I waited 20 minutes down the road",
  ])("leaves prose alone: %s", (text) => expect(label(text)).toBe(text));
});

describe("labelled values", () => {
  it.each([
    ["Name: Xiomara Okonkwo", "Name: [NAME]"],
    ["Patient name: Nkechi Adeyemi DOB: 2024/01/15", "Patient name: [NAME] DOB: [DATE]"],
    ["שם המטופל: נועה כהן", "שם המטופל: [NAME]"],
    ["Insurance ID: XYZ12345", "Insurance ID: [NUMBER]"],
  ])("%s", (input, expected) => expect(label(input)).toBe(expected));

  it.each(["Product name: Blue Widget", "Client: will call back later", "Case number: pending"])(
    "leaves %s alone",
    (text) => expect(label(text)).toBe(text)
  );

  // Every Home Assistant device is listed this way.
  it("does not apply inside a vault", () => {
    const text = "- name: Zorblatt Lamp\n  state: on";
    expect(createVault().pseudonymize(text).text).toBe(text);
  });
});

describe("values that used to leak", () => {
  it.each([
    ["password: hunter2", "password: [SECRET]"],
    ["דרכון: 12345678", "דרכון: [PASSPORT]"],
    ["josé.garcía@example.com", "[EMAIL]"],
    ["né le 15 janvier 1980", "né le [DATE]"],
    ["054\u2011399\u20110303", "[PHONE]"],
    ['{"name":"Dana Levi","x":1}', '{"name":"[NAME]","x":1}'],
    ["Dana\nLevi", "[NAME]\n[NAME]"],
    ["AB 12 34 56 C", "[ID]"],
  ])("%s", (input, expected) => expect(label(input)).toBe(expected));

  it("redacts an age typed under 'only these values'", () => {
    const options = defaultRedactionOptions();
    options.age.exactValue = "42";
    expect(redactText("aged 42, room 142", options).redactedText).toBe("aged [REDACTED], room 142");
  });
});

describe("codes with letters attached", () => {
  it.each([
    ["Member ID:\tBCB778104455X", "Member ID:\t[NUMBER]"],
    ["ref BCB778104455X here", "ref [NUMBER] here"],
  ])("covers all of %s", (input, expected) => expect(label(input)).toBe(expected));
});

describe("over-redaction", () => {
  it.each(["the 2023-2024 season", "password: required", "Your passport expired", "version 2024.12.1"])(
    "leaves %s alone",
    (text) => expect(label(text)).toBe(text)
  );
});

describe("hints", () => {
  const hint = [{ category: "person" as const, start: 0, end: 7, text: "Xiomara" }];

  it("adds to detection", () => {
    expect(redactText("Xiomara", undefined, undefined, "label", undefined, hint).redactedText).toBe("[NAME]");
  });

  it("is ignored when the category is off or narrowed", () => {
    const off = defaultRedactionOptions();
    off.person.enabled = false;
    expect(findAllMatches("Xiomara", off, undefined, 0, hint)).toEqual([]);
    const narrowed = defaultRedactionOptions();
    narrowed.person.exactValue = "Dana";
    expect(findAllMatches("Xiomara", narrowed, undefined, 0, hint)).toEqual([]);
  });

  it.each([
    ["firstName", "person"],
    ["Last Name", "person"],
    ["date_of_birth", "date"],
    ["E-mail", "email"],
    ["Customer's Name", "person"],
    ["product_name", undefined],
    ["amount", undefined],
  ])("reads the field %s", (name, category) => expect(hintForField(name)?.category).toBe(category));
});

describe("Hebrew", () => {
  it.each([
    ["פגשתי את דנה כהן אתמול", "פגשתי את [NAME] אתמול"],
    ["המסמך נמסר לנועה בבוקר", "המסמך נמסר ל[NAME] בבוקר"],
    ['נבדק על ידי ד"ר רונית זילבר', 'נבדק על ידי ד"ר [NAME]'],
    ["הרופאה: ד\"ר אוריאת ברקאי", 'הרופאה: ד"ר [NAME]'],
    ["איש קשר לשעת חירום: לאורה כהן, טלפון: 054-111-2233", "איש קשר לשעת חירום: [NAME], טלפון: [PHONE]"],
    ["נולד בחיפה", "נולד ב[ADDRESS]"],
  ])("%s", (input, expected) => expect(label(input)).toBe(expected));

  it.each(["האור בסלון דולק", "גיל המטופל לא ידוע", "שלום לכולם, הנה הדוח", "דוח מעבדה מסכם"])(
    "leaves ordinary words alone: %s",
    (text) => expect(label(text)).toBe(text)
  );
});

it("does not take German and French function words for places or people", () => {
  expect(label("Der Befund ist gut und wird an den Arzt gesendet")).not.toMatch(/\[/);
  expect(label("un centre de santé")).not.toMatch(/\[/);
});
