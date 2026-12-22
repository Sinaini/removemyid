import { describe, expect, it } from "vitest";
import { toReadingOrder } from "./visualOrder";

const reverse = (text: string) => [...text].reverse().join("");

describe("toReadingOrder", () => {
  it("restores a reversed line, digits included", () => {
    const line = "תאריך לידה: 22.03.1985 גיל: 40";
    expect(toReadingOrder([reverse(line)])).toEqual([line]);
  });

  it("leaves text that is already in order alone", () => {
    const runs = ["שם המטופלת: מיכל כהן", "מספר דגימה: LAB2024X08834", "Name: Dana Levi", "054-399-0303"];
    expect(toReadingOrder(runs)).toEqual(runs);
  });

  it("never reverses a readable email address", () => {
    const page = ["תאריך: היום", "דוח סיכום"].map(reverse);
    for (const line of ['r.levi@clinic-telaviv.co.il :דוא"ל הרופאה', "michal.cohen85@gmail.com :איש קשר לחיוב"]) {
      expect(toReadingOrder([...page, line]).at(-1)).toBe(line);
    }
  });

  it("handles both kinds on one page", () => {
    const a = "רופאת המשפחה, שלום.";
    const b = "פרטים נוספים: אין";
    expect(toReadingOrder([reverse(a), b])).toEqual([a, b]);
  });

  it("goes with the page when a run has no evidence of its own", () => {
    const page = ["תאריך: היום", "מספר חשבון: 5", "דוח סיכום"].map(reverse);
    expect(toReadingOrder([...page, reverse("לוי")]).at(-1)).toBe("לוי");
    expect(toReadingOrder(["תאריך: היום", "לוי"]).at(-1)).toBe("לוי");
    expect(toReadingOrder([...page, "כולסטרול HDL"]).at(-1)).toBe("כולסטרול HDL");
  });
});
