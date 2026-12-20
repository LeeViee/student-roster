import { Result } from "./types";

export function parseFeeInput(raw: string): Result<number> {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: 0 };
  const normalized = trimmed.replace(/\./g, "").replace(/\s/g, "");
  if (!/^\d+$/.test(normalized)) {
    return { ok: false, error: "Số tiền không hợp lệ" };
  }
  return { ok: true, value: Number(normalized) };
}

export function formatMoney(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatFeeInput(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "0";
  return formatMoney(Number(digits));
}

export function formatCommaMoney(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatClassFeeInput(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return formatCommaMoney(Number(digits));
}

export function parseClassFeeInput(raw: string): Result<number | null> {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };
  const normalized = trimmed.replace(/,/g, "").replace(/\s/g, "");
  if (!/^\d+$/.test(normalized)) {
    return { ok: false, error: "Số tiền không hợp lệ" };
  }
  return { ok: true, value: Number(normalized) };
}
