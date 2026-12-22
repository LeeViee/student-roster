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

export function nowCollectedOn(now: Date = new Date()): string {
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  return `${todayIso(now)}T${hours}:${minutes}:${seconds}`;
}

export function isCollectedOn(value: string): boolean {
  const match = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}):(\d{2}))?$/.exec(value);
  if (!match || !isIsoDate(match[1])) return false;
  if (!match[2]) return true;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  const seconds = Number(match[4]);
  return hours <= 23 && minutes <= 59 && seconds <= 59;
}

export function formatCollectedOn(collectedOn: string): string {
  const [date, time] = collectedOn.split("T");
  return time ? `${formatDisplayDate(date)} ${time}` : formatDisplayDate(date);
}

export function attendanceMonths(dates: string[]): string[] {
  return [...new Set(dates.map((isoDate) => isoDate.slice(0, 7)))].sort();
}

export function formatMonthLabel(yearMonth: string): string {
  const [year, month] = yearMonth.split("-");
  return `Tháng ${Number(month)}/${year}`;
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
