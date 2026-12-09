// Datoer i ukeplanen er kalenderdatoer uten klokkeslett, skrevet "YYYY-MM-DD".
// All regning skjer i UTC, så tidssonen til serveren eller nettleseren aldri
// flytter en dato. Bare «i dag» avhenger av tidssone, og den er alltid norsk.

export type IsoDate = string;

export const TIME_ZONE = "Europe/Oslo";

const DAY_MS = 24 * 60 * 60 * 1000;

const WEEKDAYS = [
  "Mandag",
  "Tirsdag",
  "Onsdag",
  "Torsdag",
  "Fredag",
  "Lørdag",
  "Søndag",
];

const MONTHS = [
  "jan.",
  "feb.",
  "mars",
  "apr.",
  "mai",
  "juni",
  "juli",
  "aug.",
  "sep.",
  "okt.",
  "nov.",
  "des.",
];

function toUtc(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

function fromUtc(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

/** 0 = mandag, 6 = søndag. */
function weekdayIndex(date: IsoDate): number {
  return (toUtc(date).getUTCDay() + 6) % 7;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = toUtc(value);
  return !Number.isNaN(parsed.getTime()) && fromUtc(parsed) === value;
}

/** Dagens dato i Norge. */
export function today(now: Date = new Date()): IsoDate {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtc(new Date(toUtc(date).getTime() + days * DAY_MS));
}

/** Mandagen i uka datoen ligger i. */
export function startOfWeek(date: IsoDate): IsoDate {
  return addDays(date, -weekdayIndex(date));
}

/** De sju datoene fra mandag til søndag. */
export function weekDays(monday: IsoDate): IsoDate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** ISO 8601-uke: uka tilhører året torsdagen ligger i. */
export function isoWeek(date: IsoDate): { year: number; week: number } {
  const thursday = toUtc(addDays(date, 3 - weekdayIndex(date)));
  const year = thursday.getUTCFullYear();
  const dayOfYear = (thursday.getTime() - Date.UTC(year, 0, 1)) / DAY_MS;
  return { year, week: Math.floor(dayOfYear / 7) + 1 };
}

/** Uke som tekst for URL-er, f.eks. "2026-W50". */
export function formatWeekParam(date: IsoDate): string {
  const { year, week } = isoWeek(date);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/** Mandagen i uka, eller null hvis teksten ikke er en gyldig uke. */
export function parseWeekParam(value: string): IsoDate | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  // 4. januar ligger alltid i uke 1.
  const monday = addDays(startOfWeek(`${match[1]}-01-04`), (week - 1) * 7);
  const actual = isoWeek(monday);
  return actual.year === year && actual.week === week ? monday : null;
}

/** "Mandag" */
export function formatWeekday(date: IsoDate): string {
  return WEEKDAYS[weekdayIndex(date)] ?? "";
}

/** "9. des." */
export function formatDayMonth(date: IsoDate): string {
  const d = toUtc(date);
  return `${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]}`;
}

/** "7.–13. des." eller "29. des.–4. jan." */
export function formatWeekRange(monday: IsoDate): string {
  const sunday = addDays(monday, 6);
  const start = toUtc(monday);
  const end = toUtc(sunday);
  if (start.getUTCMonth() === end.getUTCMonth()) {
    return `${start.getUTCDate()}.–${formatDayMonth(sunday)}`;
  }
  return `${formatDayMonth(monday)}–${formatDayMonth(sunday)}`;
}
