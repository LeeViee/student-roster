import { Result } from "./types";

export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export function numberedAttendanceDates(
  dates: string[]
): { stt: number; isoDate: string }[] {
  return [...dates].sort().map((isoDate, index) => ({
    stt: index + 1,
    isoDate,
  }));
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function calendarMonthCells(year: number, monthIndex: number): (string | null)[] {
  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(todayIso(new Date(year, monthIndex, day)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function parseDisplayDate(displayDate: string): Result<string> {
  const trimmed = displayDate.trim();
  if (!trimmed) return { ok: false, error: "Ngày điểm danh không được để trống" };
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (!match) return { ok: false, error: "Ngày điểm danh không hợp lệ" };
  const day = match[1].padStart(2, "0");
  const month = match[2].padStart(2, "0");
  const isoDate = `${match[3]}-${month}-${day}`;
  if (!isIsoDate(isoDate)) {
    return { ok: false, error: "Ngày điểm danh không hợp lệ" };
  }
  return { ok: true, value: isoDate };
}
