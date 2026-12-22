import AsyncStorage from "@react-native-async-storage/async-storage";
import { emptyAppData } from "./roster";
import { AppData, Student, Tab, TuitionPayment } from "./types";

export const STORAGE_KEY = "student-roster-app-data";

function isStudent(value: unknown): value is Student {
  if (!value || typeof value !== "object") return false;
  const student = value as Student;
  return (
    typeof student.id === "string" &&
    typeof student.fullName === "string" &&
    typeof student.schoolClass === "string" &&
    typeof student.phone === "string" &&
    typeof student.feePerSession === "number" &&
    Array.isArray(student.attendanceDates) &&
    student.attendanceDates.every((date) => typeof date === "string") &&
    (student.paidDates === undefined ||
      (Array.isArray(student.paidDates) &&
        student.paidDates.every((date) => typeof date === "string")))
  );
}

function isPayment(value: unknown): value is TuitionPayment {
  if (!value || typeof value !== "object") return false;
  const payment = value as TuitionPayment;
  return (
    typeof payment.id === "string" &&
    typeof payment.studentId === "string" &&
    typeof payment.collectedOn === "string" &&
    (payment.kind === "month" || payment.kind === "session") &&
    typeof payment.amount === "number" &&
    (payment.yearMonth === undefined || typeof payment.yearMonth === "string") &&
    (payment.sessionCount === undefined || typeof payment.sessionCount === "number")
  );
}

function isTab(value: unknown): value is Tab {
  if (!value || typeof value !== "object") return false;
  const tab = value as Tab;
  const feeOk =
    tab.feePerSession === undefined ||
    tab.feePerSession === null ||
    typeof tab.feePerSession === "number";
  const paymentsOk =
    tab.payments === undefined ||
    (Array.isArray(tab.payments) && tab.payments.every(isPayment));
  return (
    typeof tab.id === "string" &&
    typeof tab.name === "string" &&
    Array.isArray(tab.students) &&
    tab.students.every(isStudent) &&
    feeOk &&
    paymentsOk
  );
}

function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== "object") return false;
  const data = value as AppData;
  const historyOk =
    data.history === undefined ||
    (Array.isArray(data.history) && data.history.every(isTab));
  return Array.isArray(data.tabs) && data.tabs.every(isTab) && historyOk;
}

function normalizeStudent(student: Student): Student {
  const paidDates = Array.isArray(student.paidDates)
    ? student.paidDates.filter((date) => student.attendanceDates.includes(date))
    : [];
  return { ...student, paidDates };
}

function withInferredMonth(payment: TuitionPayment, students: Student[]): TuitionPayment {
  if (payment.kind !== "month" || payment.yearMonth) return payment;
  const student = students.find((item) => item.id === payment.studentId);
  const months = [
    ...new Set((student?.paidDates ?? []).map((date) => date.slice(0, 7))),
  ];
  return months.length === 1 ? { ...payment, yearMonth: months[0] } : payment;
}

function normalizeTab(tab: Tab): Tab {
  const studentIds = new Set(tab.students.map((student) => student.id));
  return {
    ...tab,
    feePerSession: typeof tab.feePerSession === "number" ? tab.feePerSession : null,
    payments: Array.isArray(tab.payments)
      ? tab.payments
          .filter((payment) => studentIds.has(payment.studentId))
          .map((payment) => withInferredMonth(payment, tab.students))
      : [],
    students: tab.students.map(normalizeStudent),
  };
}

function normalizeAppData(data: AppData): AppData {
  return {
    tabs: data.tabs.map(normalizeTab),
    history: (data.history ?? []).map(normalizeTab),
  };
}

export async function loadAppData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyAppData();
    const parsed: unknown = JSON.parse(raw);
    return isAppData(parsed) ? normalizeAppData(parsed) : emptyAppData();
  } catch {
    return emptyAppData();
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
