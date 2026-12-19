import { isIsoDate } from "./dates";
import { parseFeeInput } from "./money";
import { Result, StudentInput } from "./types";

const PHONE_PATTERN = /^[0-9+().\-\s]+$/;

export function normalizeText(value: string): string {
  return value.trim();
}

export function validateTabName(
  name: string,
  existingNames: string[],
  currentName?: string
): Result<string> {
  const trimmed = normalizeText(name);
  if (!trimmed) return { ok: false, error: "Tên lớp không được để trống" };

  const candidate = trimmed.toLocaleLowerCase("vi");
  const current = currentName
    ? normalizeText(currentName).toLocaleLowerCase("vi")
    : null;
  const duplicate = existingNames.some((existing) => {
    const normalized = normalizeText(existing).toLocaleLowerCase("vi");
    return normalized === candidate && normalized !== current;
  });
  if (duplicate) return { ok: false, error: "Tên lớp đã tồn tại" };
  return { ok: true, value: trimmed };
}

export function validateStudentInput(
  input: StudentInput
): Result<{
  fullName: string;
  schoolClass: string;
  phone: string;
  feePerSession: number;
}> {
  const fullName = normalizeText(input.fullName);
  const schoolClass = normalizeText(input.schoolClass);
  const phone = normalizeText(input.phone);
  if (!fullName) return { ok: false, error: "Họ và Tên không được để trống" };
  if (!schoolClass) return { ok: false, error: "Lớp không được để trống" };
  if (!phone) return { ok: false, error: "Số điện thoại không được để trống" };
  if (!PHONE_PATTERN.test(phone) || !/\d/.test(phone)) {
    return { ok: false, error: "Số điện thoại không hợp lệ" };
  }
  const fee = parseFeeInput(input.feeInput);
  if (!fee.ok) return fee;
  return {
    ok: true,
    value: { fullName, schoolClass, phone, feePerSession: fee.value },
  };
}

export function validateAttendanceDate(isoDate: string): Result<string> {
  const trimmed = isoDate.trim();
  if (!trimmed) return { ok: false, error: "Ngày điểm danh không được để trống" };
  if (!isIsoDate(trimmed)) {
    return { ok: false, error: "Ngày điểm danh không hợp lệ" };
  }
  return { ok: true, value: trimmed };
}
