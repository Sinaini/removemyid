import { describe, it, expect } from "vitest";
import { createVault } from "./vault";

const hide = (text: string) => createVault({ keepMachineValues: true }).pseudonymize(text).text;

describe("keepMachineValues", () => {
  it.each([
    "Current Time: 2026-12-22 12:15:06.536123+02:00",
    "Current Time: 2026-12-22 12:15:06",
    "Now 2026-12-22 12:15",
    "last_changed 2026-12-22T10:10:06.536Z",
    "at 12:15:06.536123+02:00",
    "sensor.power,Power,1234.5678",
    "sensor.voltage,Voltage,230.123456",
  ])("leaves %s alone", (text) => expect(hide(text)).toBe(text));

  it.each([
    ["Call 052-1234567", "052-1234567"],
    ["Call +1 415 555 2671", "555"],
    ["Call 054.1234567", "1234567"],
    ["Call 555.2671", "2671"],
    ["12:15:06 0521234567", "0521234567"],
    ["2026-12-22 12:15 052-1234567", "1234567"],
    ["2026-12-22 12:15:06.536123 052-1234567", "1234567"],
    ["Born 1990-05-12", "1990"],
    ["zone.home 32.0853123", "0853123"],
  ])("still hides %s", (text, secret) => expect(hide(text)).not.toContain(secret));

  it("is off by default, so documents keep their dates hidden", () => {
    expect(createVault().pseudonymize("Seen 2026-12-22 12:15:06").text).toContain("[DATE_1]");
  });
});
