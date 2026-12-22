import { describe, it, expect } from "vitest";
import { createVault } from "./vault";

const TERMS = ["Noa", "Dana Levi", "14 Herzl St", "נועה", "הרצל 12"];
const hide = (text: string) => createVault({ alwaysRedact: TERMS }).pseudonymize(text).text;

describe("names inside identifiers", () => {
  it.each([
    ["light.noa_lamp", "light.term_1_lamp"],
    ["person.noa", "person.term_1"],
    ["person.dana_levi", "person.term_1"],
    ["device_tracker.noas_iphone", "device_tracker.term_1s_iphone"],
    ["sensor.temp_noa", "sensor.temp_term_1"],
    ["Wi-Fi Noa_5G", "Wi-Fi term_1_5G"],
  ])("%s -> %s", (input, expected) => {
    const vault = createVault({ alwaysRedact: TERMS });
    const { text } = vault.pseudonymize(input);
    expect(text).toBe(expected);
    expect(vault.restore(text)).toBe(input);
  });

  it("shares one number between a name and its identifiers, and restores each spelling", () => {
    const vault = createVault({ alwaysRedact: TERMS });
    const input = "light.noa_lamp,Noa's lamp,off";
    const { text } = vault.pseudonymize(input);
    expect(text).toBe("light.term_1_lamp,[TERM_1]'s lamp,off");
    expect(vault.restore(text)).toBe(input);
  });

  it("restores differently spelled identifiers exactly", () => {
    const vault = createVault({ alwaysRedact: TERMS });
    const input = "light.noa_lamp NOA_LAMP Noa_Lamp Noa";
    const { text } = vault.pseudonymize(input);
    expect(text.toLowerCase()).not.toContain("noa");
    expect(vault.restore(text)).toBe(input);
  });

  it("restores an identifier the model wrote with brackets or in upper case", () => {
    const vault = createVault({ alwaysRedact: TERMS });
    vault.pseudonymize("light.noa_lamp");
    expect(vault.restore("light.[TERM_1]_lamp")).toBe("light.noa_lamp");
    expect(vault.restore("light.TERM_1_lamp")).toBe("light.noa_lamp");
    expect(vault.restore("Hi [TERM_1], TERM_1.")).toBe("Hi Noa, Noa.");
  });

  it("does not touch words that merely contain the name", () => {
    expect(hide("light.noah_lamp and genoa_port")).toBe("light.noah_lamp and genoa_port");
  });

  it("hides a whole email that contains the name", () => {
    expect(hide("Write to noa_levi@example.com")).toBe("Write to [EMAIL_1]");
  });

  it("survives a snapshot", () => {
    const a = createVault({ alwaysRedact: TERMS });
    const { text } = a.pseudonymize("light.noa_lamp NOA_LAMP Noa");
    const b = createVault({ alwaysRedact: TERMS }, JSON.parse(JSON.stringify(a.snapshot())));
    expect(b.restore(text)).toBe("light.noa_lamp NOA_LAMP Noa");
    expect(b.pseudonymize("light.noa_lamp NOA_LAMP Noa").text).toBe(text);
  });

  it("restores identifiers streamed in any chunk size, including very long ones", () => {
    const input = "Turn on light.the_big_reading_lamp_next_to_the_window_of_noa_and_dana_levi_upstairs for Noa";
    const vault = createVault({ alwaysRedact: TERMS });
    const { text } = vault.pseudonymize(input);
    expect(text).not.toMatch(/noa|dana/i);
    for (let size = 1; size <= 45; size++) {
      const restorer = vault.createStreamRestorer();
      let out = "";
      for (let i = 0; i < text.length; i += size) out += restorer.push(text.slice(i, i + size));
      expect(out + restorer.flush(), `chunk size ${size}`).toBe(input);
    }
  });
});

describe("Hebrew prefixes", () => {
  it.each([
    ["תגיד לנועה שהאור דולק", "תגיד ל[TERM_1] שהאור דולק"],
    ["אנחנו גרים בהרצל 12, תל אביב", "אנחנו גרים ב[TERM_1], [PLACE_1]"],
    ["ושלנועה יש מנורה", "ושל[TERM_1] יש מנורה"],
    ["האם נועה בבית?", "האם [TERM_1] בבית?"],
    ["תגיד לNoa שלום", "תגיד ל[TERM_1] שלום"],
  ])("%s", (input, expected) => {
    const vault = createVault({ alwaysRedact: TERMS });
    const { text } = vault.pseudonymize(input);
    expect(text).toBe(expected);
    expect(vault.restore(text)).toBe(input);
    expect(vault.restore(text.replace(/[[\]]/g, ""))).toBe(input);
  });

  it("does not match inside an unrelated word", () => {
    expect(hide("תנועה בכביש")).toBe("תנועה בכביש");
  });
});

describe("ordinary words next to a listed name", () => {
  it.each([
    ["Is Noa home?", "Is [TERM_1] home?"],
    ["Question: Is Noa home?", "Question: Is [TERM_1] home?"],
    ["Is Dana Levi home?", "Is [TERM_1] home?"],
    ["Turn on Noa's lamp", "Turn on [TERM_1]'s lamp"],
    ["Turn off the lamp in Noa's room", "Turn off the lamp in [TERM_1]'s room"],
    ["Noa's lamp: off", "[TERM_1]'s lamp: off"],
  ])("%s", (input, expected) => expect(hide(input)).toBe(expected));

  it("still hides an unlisted surname next to a listed first name", () => {
    expect(hide("Call Noa Cohen now")).not.toContain("Cohen");
    expect(hide("Ask Noa Zilberman about it")).not.toContain("Zilberman");
  });
});
