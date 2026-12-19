import AsyncStorage from "@react-native-async-storage/async-storage";
import { emptyAppData } from "./roster";
import { AppData, Student, Tab } from "./types";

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
    student.attendanceDates.every((date) => typeof date === "string")
  );
}

function isTab(value: unknown): value is Tab {
  if (!value || typeof value !== "object") return false;
  const tab = value as Tab;
  return (
    typeof tab.id === "string" &&
    typeof tab.name === "string" &&
    Array.isArray(tab.students) &&
    tab.students.every(isStudent)
  );
}

function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== "object") return false;
  const data = value as AppData;
  return Array.isArray(data.tabs) && data.tabs.every(isTab);
}

export async function loadAppData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyAppData();
    const parsed: unknown = JSON.parse(raw);
    return isAppData(parsed) ? parsed : emptyAppData();
  } catch {
    return emptyAppData();
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
