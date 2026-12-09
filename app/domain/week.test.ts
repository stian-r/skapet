import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDayMonth,
  formatWeekday,
  formatWeekParam,
  formatWeekRange,
  isIsoDate,
  isoWeek,
  parseWeekParam,
  startOfWeek,
  today,
  weekDays,
} from "./week";

describe("today", () => {
  it("bruker norsk tid, ikke UTC", () => {
    // 23:30 UTC 31. desember er 00:30 1. januar i Norge.
    expect(today(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("tar hensyn til sommertid", () => {
    // 22:30 UTC i juli er 00:30 neste dag i Norge (UTC+2).
    expect(today(new Date("2026-07-14T22:30:00Z"))).toBe("2026-07-15");
    expect(today(new Date("2026-07-14T21:30:00Z"))).toBe("2026-07-14");
  });
});

describe("isIsoDate", () => {
  it("godtar gyldige datoer", () => {
    expect(isIsoDate("2026-12-09")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
  });

  it("avviser datoer som ikke finnes eller har feil form", () => {
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("2026-12-9")).toBe(false);
    expect(isIsoDate("i dag")).toBe(false);
  });
});

describe("uker", () => {
  it("starter uka på mandag", () => {
    expect(startOfWeek("2026-12-09")).toBe("2026-12-07"); // onsdag
    expect(startOfWeek("2026-12-07")).toBe("2026-12-07"); // mandag
    expect(startOfWeek("2026-12-13")).toBe("2026-12-07"); // søndag
  });

  it("gir sju dager fra mandag til søndag", () => {
    expect(weekDays("2026-12-28")).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
  });

  it("legger til dager over månedsskifte og skuddår", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("regner ISO-ukenummer, også rundt nyttår", () => {
    expect(isoWeek("2026-12-09")).toEqual({ year: 2026, week: 50 });
    expect(isoWeek("2026-12-31")).toEqual({ year: 2026, week: 53 });
    expect(isoWeek("2027-01-03")).toEqual({ year: 2026, week: 53 });
    expect(isoWeek("2027-01-04")).toEqual({ year: 2027, week: 1 });
    expect(isoWeek("2024-12-30")).toEqual({ year: 2025, week: 1 });
  });

  it("gjør uke om til URL-tekst og tilbake", () => {
    expect(formatWeekParam("2026-12-09")).toBe("2026-W50");
    expect(formatWeekParam("2027-01-01")).toBe("2026-W53");
    expect(parseWeekParam("2026-W50")).toBe("2026-12-07");
    expect(parseWeekParam("2026-W53")).toBe("2026-12-28");
    expect(parseWeekParam("2025-W01")).toBe("2024-12-30");
  });

  it("avviser uker som ikke finnes", () => {
    expect(parseWeekParam("2027-W53")).toBeNull();
    expect(parseWeekParam("2026-W00")).toBeNull();
    expect(parseWeekParam("2026-50")).toBeNull();
  });
});

describe("visning", () => {
  it("viser ukedag og dato på norsk", () => {
    expect(formatWeekday("2026-12-07")).toBe("Mandag");
    expect(formatWeekday("2026-12-13")).toBe("Søndag");
    expect(formatDayMonth("2026-12-09")).toBe("9. des.");
    expect(formatDayMonth("2026-05-17")).toBe("17. mai");
  });

  it("viser ukas datoer kort, også over månedsskifte", () => {
    expect(formatWeekRange("2026-12-07")).toBe("7.–13. des.");
    expect(formatWeekRange("2026-12-28")).toBe("28. des.–3. jan.");
  });
});
