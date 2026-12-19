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
