import { calendarMonthCells, formatCollectedOn, formatDisplayDate, nowCollectedOn, numberedAttendanceDates, parseDisplayDate, todayIso } from "../src/dates";
import {
  formatClassFeeInput,
  formatCommaMoney,
  formatFeeInput,
  formatMoney,
  parseClassFeeInput,
  parseFeeInput,
} from "../src/money";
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

  test("keeps empty class fee as blank", () => {
    expect(formatClassFeeInput("")).toBe("");
    expect(parseClassFeeInput("")).toEqual({ ok: true, value: null });
  });

  test("formats class fees with comma thousand separators", () => {
    expect(formatCommaMoney(1000)).toBe("1,000");
    expect(formatClassFeeInput("1000")).toBe("1,000");
    expect(formatClassFeeInput("1,000")).toBe("1,000");
    expect(parseClassFeeInput("1,000")).toEqual({ ok: true, value: 1000 });
  });

  test("formats today and display dates", () => {
    expect(todayIso(new Date("2026-12-19T08:00:00"))).toBe("2026-12-19");
    expect(formatDisplayDate("2026-12-19")).toBe("19/12/2026");
    expect(nowCollectedOn(new Date(2026, 11, 22, 9, 5, 3))).toBe("2026-12-22T09:05:03");
    expect(formatCollectedOn("2026-12-22T09:05:03")).toBe("22/12/2026 09:05:03");
    expect(formatCollectedOn("2026-12-22")).toBe("22/12/2026");
  });

  test("numbers attendance dates in chronological order", () => {
    expect(numberedAttendanceDates(["2026-12-19", "2026-12-01", "2026-12-05"])).toEqual([
      { stt: 1, isoDate: "2026-12-01" },
      { stt: 2, isoDate: "2026-12-05" },
      { stt: 3, isoDate: "2026-12-19" },
    ]);
  });

  test("builds a Monday-first calendar month", () => {
    const cells = calendarMonthCells(2000, 8);
    expect(cells.slice(0, 7)).toEqual([
      null,
      null,
      null,
      null,
      "2000-09-01",
      "2000-09-02",
      "2000-09-03",
    ]);
    expect(cells.filter(Boolean)).toHaveLength(30);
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
