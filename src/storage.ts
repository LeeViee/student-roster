import AsyncStorage from "@react-native-async-storage/async-storage";
import { ADMIN_USERNAME } from "./account";
import { emptyAppData } from "./roster";
import { AppData, Student, Tab, TuitionPayment } from "./types";

export const STORAGE_KEY = "student-roster-app-data";
export const SESSION_KEY = "student-roster-session";
export const LAST_LOGIN_KEY = "student-roster-last-login";
export const TOKEN_KEY = "student-roster-github-token";
export const ADMIN_PENDING_KEY = "student-roster-admin-pending";

export type Session = {
  username: string;
  password: string;
};

export type AdminPending = {
  deleted: string[];
  passwords: Record<string, string>;
};

const EMPTY_ADMIN_PENDING: AdminPending = { deleted: [], passwords: {} };

export function userStorageKey(username: string): string {
  return `${STORAGE_KEY}:${username.toLowerCase()}`;
}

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
        student.paidDates.every((date) => typeof date === "string"))) &&
    (student.prepaidSessions === undefined ||
      (typeof student.prepaidSessions === "number" &&
        Number.isInteger(student.prepaidSessions) &&
        student.prepaidSessions >= 0))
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
  const prepaidSessions =
    typeof student.prepaidSessions === "number" &&
    Number.isInteger(student.prepaidSessions) &&
    student.prepaidSessions > 0
      ? student.prepaidSessions
      : 0;
  return { ...student, paidDates, prepaidSessions };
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

export function parseAppData(value: unknown): AppData | null {
  return isAppData(value) ? normalizeAppData(value) : null;
}

async function readStoredData(key: string): Promise<AppData | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return parseAppData(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function hasLocalAppData(username: string): Promise<boolean> {
  const current = await AsyncStorage.getItem(userStorageKey(username));
  if (current) return true;
  const legacy = await AsyncStorage.getItem(STORAGE_KEY);
  return Boolean(legacy);
}

export async function loadAppData(username?: string): Promise<AppData> {
  if (!username) {
    return (await readStoredData(STORAGE_KEY)) ?? emptyAppData();
  }
  const scoped = await readStoredData(userStorageKey(username));
  if (scoped) return scoped;
  const legacy = await readStoredData(STORAGE_KEY);
  if (legacy) {
    await saveAppData(legacy, username);
    return legacy;
  }
  return emptyAppData();
}

export async function saveAppData(data: AppData, username?: string): Promise<void> {
  const key = username ? userStorageKey(username) : STORAGE_KEY;
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export async function listLocalUsernames(): Promise<string[]> {
  const keys = await AsyncStorage.getAllKeys();
  const prefix = `${STORAGE_KEY}:`;
  return keys
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length).toUpperCase())
    .sort((left, right) => left.localeCompare(right));
}

export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (typeof parsed.username === "string" && typeof parsed.password === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveSession(session: Session): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}

export async function loadLastLogin(): Promise<Session | null> {
  try {
    const raw = await AsyncStorage.getItem(LAST_LOGIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (typeof parsed.username === "string" && typeof parsed.password === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveLastLogin(session: Session): Promise<void> {
  await AsyncStorage.setItem(LAST_LOGIN_KEY, JSON.stringify(session));
}

function normalizeAdminPending(value: unknown): AdminPending {
  if (!value || typeof value !== "object") return EMPTY_ADMIN_PENDING;
  const pending = value as AdminPending;
  const deleted = Array.isArray(pending.deleted)
    ? [...new Set(pending.deleted.filter((name) => typeof name === "string").map((name) => name.toUpperCase()))]
        .filter((name) => name !== ADMIN_USERNAME)
        .sort((left, right) => left.localeCompare(right))
    : [];
  const passwords: Record<string, string> = {};
  if (pending.passwords && typeof pending.passwords === "object") {
    for (const [name, password] of Object.entries(pending.passwords)) {
      if (typeof password === "string" && password) {
        passwords[name.toUpperCase()] = password;
      }
    }
  }
  return { deleted, passwords };
}

export async function loadAdminPending(): Promise<AdminPending> {
  try {
    const raw = await AsyncStorage.getItem(ADMIN_PENDING_KEY);
    if (!raw) return EMPTY_ADMIN_PENDING;
    return normalizeAdminPending(JSON.parse(raw));
  } catch {
    return EMPTY_ADMIN_PENDING;
  }
}

export async function saveAdminPending(pending: AdminPending): Promise<void> {
  await AsyncStorage.setItem(ADMIN_PENDING_KEY, JSON.stringify(normalizeAdminPending(pending)));
}

export async function removeAppData(username: string): Promise<void> {
  await AsyncStorage.removeItem(userStorageKey(username));
}

export async function loadGithubToken(): Promise<string> {
  return (await AsyncStorage.getItem(TOKEN_KEY)) ?? "";
}

export async function saveGithubToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token.trim());
}
