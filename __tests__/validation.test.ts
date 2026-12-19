import { formatDisplayDate, parseDisplayDate, todayIso } from "../src/dates";
import { formatFeeInput, formatMoney, parseFeeInput } from "../src/money";
import {
  validateAttendanceDate,
  validateStudentInput,
  validateTabName,
} from "../src/validation";

describe("validateTabName", () => {
  test("rejects empty names", () => {
    expect(validateTabName("   ", [])).toEqual({
      ok: false,
      error: "Tên lớp không được để trống",
    });
  });

  test("rejects duplicate names case-insensitively", () => {
    expect(validateTabName("múa", ["Múa"])).toEqual({
      ok: false,
      error: "Tên lớp đã tồn tại",
    });
  });

  test("allows keeping the current tab name", () => {
    expect(validateTabName("Múa", ["Múa", "Nhảy"], "Múa")).toEqual({
      ok: true,
      value: "Múa",
    });
  });
});

describe("validateStudentInput", () => {
  test("accepts empty fee as 0", () => {
    expect(
      validateStudentInput({
        fullName: "Nguyễn Minh Anh",
        schoolClass: "5A1",
        phone: "0901 234 567",
        feeInput: "",
      })
    ).toEqual({
      ok: true,
      value: {
        fullName: "Nguyễn Minh Anh",
        schoolClass: "5A1",
        phone: "0901 234 567",
        feePerSession: 0,
      },
    });
  });

  test("parses dotted thousands", () => {
    const result = validateStudentInput({
      fullName: "Nguyễn Minh Anh",
      schoolClass: "5A1",
      phone: "0901234567",
      feeInput: "50.000",
    });
    expect(result).toEqual({
      ok: true,
      value: {
        fullName: "Nguyễn Minh Anh",
        schoolClass: "5A1",
        phone: "0901234567",
        feePerSession: 50000,
      },
    });
  });

  test("rejects empty student name", () => {
    expect(
      validateStudentInput({
        fullName: "  ",
        schoolClass: "5A1",
        phone: "0901234567",
        feeInput: "",
      })
    ).toEqual({
      ok: false,
      error: "Họ và Tên không được để trống",
    });
  });
});

describe("money and dates", () => {
  test("formats money with dots", () => {
    expect(formatMoney(250000)).toBe("250.000");
    expect(formatMoney(0)).toBe("0");
  });

  test("defaults empty fee typing to 0", () => {
    expect(formatFeeInput("")).toBe("0");
  });

  test("formats typed fees with thousand separators", () => {
    expect(formatFeeInput("500")).toBe("500");
    expect(formatFeeInput("1000")).toBe("1.000");
    expect(formatFeeInput("50000")).toBe("50.000");
    expect(formatFeeInput("50.000")).toBe("50.000");
  });

  test("rejects invalid fee", () => {
    expect(parseFeeInput("abc")).toEqual({
      ok: false,
      error: "Số tiền không hợp lệ",
    });
  });

  test("formats today and display dates", () => {
    expect(todayIso(new Date("2026-12-19T08:00:00"))).toBe("2026-12-19");
    expect(formatDisplayDate("2026-12-19")).toBe("19/12/2026");
  });

  test("parses Vietnamese display dates", () => {
    expect(parseDisplayDate("19/12/2026")).toEqual({
      ok: true,
      value: "2026-12-19",
    });
  });

  test("rejects invalid attendance dates", () => {
    expect(validateAttendanceDate("19/12/2026")).toEqual({
      ok: false,
      error: "Ngày điểm danh không hợp lệ",
    });
  });
});
