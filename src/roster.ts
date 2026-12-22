import { AppData, Result, Student, StudentInput, Tab } from "./types";
import {
  validateAttendanceDate,
  validateStudentInput,
  validateTabName,
} from "./validation";

let idCounter = 0;

export function emptyAppData(): AppData {
  return { tabs: [], history: [] };
}

export function createId(): string {
  idCounter += 1;
  return `${Date.now()}-${idCounter}`;
}

function tabNames(data: AppData): string[] {
  return [...data.tabs, ...data.history].map((tab) => tab.name);
}

function withTabs(data: AppData, tabs: Tab[]): AppData {
  return { tabs, history: data.history };
}

function findTab(data: AppData, tabId: string): Tab | undefined {
  return data.tabs.find((tab) => tab.id === tabId);
}

function replaceStudent(
  data: AppData,
  tabId: string,
  studentId: string,
  updater: (student: Student) => Student
): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  if (!tab.students.some((student) => student.id === studentId)) {
    return { ok: false, error: "Không tìm thấy học sinh" };
  }
  return {
    ok: true,
    value: withTabs(
      data,
      data.tabs.map((item) =>
        item.id === tabId
          ? {
              ...item,
              students: item.students.map((student) =>
                student.id === studentId ? updater(student) : student
              ),
            }
          : item
      )
    ),
  };
}

export function addTab(data: AppData, name: string): Result<AppData> {
  const validated = validateTabName(name, tabNames(data));
  if (!validated.ok) return validated;
  const tab: Tab = {
    id: createId(),
    name: validated.value,
    students: [],
    feePerSession: null,
  };
  return { ok: true, value: withTabs(data, [tab, ...data.tabs]) };
}

export function renameTab(data: AppData, tabId: string, name: string): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  const validated = validateTabName(name, tabNames(data), tab.name);
  if (!validated.ok) return validated;
  return {
    ok: true,
    value: withTabs(
      data,
      data.tabs.map((item) =>
        item.id === tabId ? { ...item, name: validated.value } : item
      )
    ),
  };
}

export function deleteTab(data: AppData, tabId: string): Result<AppData> {
  if (!findTab(data, tabId)) return { ok: false, error: "Không tìm thấy lớp" };
  return { ok: true, value: withTabs(data, data.tabs.filter((tab) => tab.id !== tabId)) };
}

export function duplicateTab(
  data: AppData,
  tabId: string,
  newName: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  const validated = validateTabName(newName, tabNames(data));
  if (!validated.ok) return validated;
  const copy: Tab = {
    id: createId(),
    name: validated.value,
    feePerSession: tab.feePerSession,
    students: tab.students.map((student) => ({
      ...student,
      id: createId(),
      attendanceDates: [],
    })),
  };
  return {
    ok: true,
    value: {
      tabs: [copy, ...data.tabs.filter((item) => item.id !== tabId)],
      history: [tab, ...data.history],
    },
  };
}

export function addStudent(
  data: AppData,
  tabId: string,
  input: StudentInput
): Result<AppData> {
  if (!findTab(data, tabId)) return { ok: false, error: "Không tìm thấy lớp" };
  const validated = validateStudentInput(input);
  if (!validated.ok) return validated;
  const student: Student = {
    id: createId(),
    ...validated.value,
    attendanceDates: [],
  };
  return {
    ok: true,
    value: withTabs(
      data,
      data.tabs.map((item) =>
        item.id === tabId ? { ...item, students: [...item.students, student] } : item
      )
    ),
  };
}

export function editStudent(
  data: AppData,
  tabId: string,
  studentId: string,
  input: StudentInput
): Result<AppData> {
  const validated = validateStudentInput(input);
  if (!validated.ok) return validated;
  return replaceStudent(data, tabId, studentId, (student) => ({
    ...student,
    ...validated.value,
  }));
}

export function deleteStudent(
  data: AppData,
  tabId: string,
  studentId: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  if (!tab.students.some((student) => student.id === studentId)) {
    return { ok: false, error: "Không tìm thấy học sinh" };
  }
  return {
    ok: true,
    value: withTabs(
      data,
      data.tabs.map((item) =>
        item.id === tabId
          ? {
              ...item,
              students: item.students.filter((student) => student.id !== studentId),
            }
          : item
      )
    ),
  };
}

export function addAttendanceDate(
  data: AppData,
  tabId: string,
  studentId: string,
  isoDate: string
): Result<AppData> {
  const validated = validateAttendanceDate(isoDate);
  if (!validated.ok) return validated;
  const tab = findTab(data, tabId);
  const student = tab?.students.find((item) => item.id === studentId);
  if (!tab || !student) {
    return { ok: false, error: !tab ? "Không tìm thấy lớp" : "Không tìm thấy học sinh" };
  }
  if (student.attendanceDates.includes(validated.value)) {
    return { ok: false, error: "Ngày điểm danh đã tồn tại" };
  }
  return replaceStudent(data, tabId, studentId, (current) => ({
    ...current,
    attendanceDates: [...current.attendanceDates, validated.value].sort(),
  }));
}

export function deleteAttendanceDate(
  data: AppData,
  tabId: string,
  studentId: string,
  isoDate: string
): Result<AppData> {
  return replaceStudent(data, tabId, studentId, (student) => ({
    ...student,
    attendanceDates: student.attendanceDates.filter((date) => date !== isoDate),
  }));
}

export function toggleTodayAttendance(
  data: AppData,
  tabId: string,
  studentId: string,
  today: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  const student = tab?.students.find((item) => item.id === studentId);
  if (!tab || !student) {
    return { ok: false, error: !tab ? "Không tìm thấy lớp" : "Không tìm thấy học sinh" };
  }
  return student.attendanceDates.includes(today)
    ? deleteAttendanceDate(data, tabId, studentId, today)
    : addAttendanceDate(data, tabId, studentId, today);
}

export function toggleTodayAttendanceForClass(
  data: AppData,
  tabId: string,
  today: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  const validated = validateAttendanceDate(today);
  if (!validated.ok) return validated;
  const allPresent =
    tab.students.length > 0 &&
    tab.students.every((student) => student.attendanceDates.includes(validated.value));
  return {
    ok: true,
    value: withTabs(
      data,
      data.tabs.map((item) =>
        item.id === tabId
          ? {
              ...item,
              students: item.students.map((student) => ({
                ...student,
                attendanceDates: allPresent
                  ? student.attendanceDates.filter((date) => date !== validated.value)
                  : student.attendanceDates.includes(validated.value)
                    ? student.attendanceDates
                    : [...student.attendanceDates, validated.value].sort(),
              })),
            }
          : item
      )
    ),
  };
}

export function fullyPresentClassDates(tab: Tab): string[] {
  if (tab.students.length === 0) return [];
  const [first, ...rest] = tab.students;
  return first.attendanceDates
    .filter((date) => rest.every((student) => student.attendanceDates.includes(date)))
    .sort();
}

export function setClassAttendanceDates(
  data: AppData,
  tabId: string,
  selectedDates: string[],
  today: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  const uniqueDates: string[] = [];
  for (const isoDate of selectedDates) {
    const validated = validateAttendanceDate(isoDate);
    if (!validated.ok) return validated;
    if (validated.value > today) {
      return { ok: false, error: "Không điểm danh ngày tương lai" };
    }
    if (!uniqueDates.includes(validated.value)) uniqueDates.push(validated.value);
  }
  uniqueDates.sort();
  const previouslyFull = fullyPresentClassDates(tab);
  return {
    ok: true,
    value: withTabs(
      data,
      data.tabs.map((item) =>
        item.id === tabId
          ? {
              ...item,
              students: item.students.map((student) => {
                const kept = student.attendanceDates.filter(
                  (date) => uniqueDates.includes(date) || !previouslyFull.includes(date)
                );
                const next = [...kept];
                for (const date of uniqueDates) {
                  if (!next.includes(date)) next.push(date);
                }
                return { ...student, attendanceDates: next.sort() };
              }),
            }
          : item
      )
    ),
  };
}

export function studentsWithStt(students: Student[]): (Student & { stt: number })[] {
  return students.map((student, index) => ({ ...student, stt: index + 1 }));
}

export function sessionCount(student: Student): number {
  return student.attendanceDates.length;
}

export function tuitionAmount(student: Student): number {
  return sessionCount(student) * student.feePerSession;
}

export function isPresentOn(student: Student, isoDate: string): boolean {
  return student.attendanceDates.includes(isoDate);
}

export function classSummary(tab: Tab): {
  studentCount: number;
  teachingSessions: number;
  attendanceSessions: number;
  feePerSession: number | null;
  tuition: number;
} {
  const teachingDates = new Set(
    tab.students.flatMap((student) => student.attendanceDates)
  );
  const attendanceSessions = tab.students.reduce(
    (total, student) => total + student.attendanceDates.length,
    0
  );
  const feePerSession = tab.feePerSession ?? null;
  return {
    studentCount: tab.students.length,
    teachingSessions: teachingDates.size,
    attendanceSessions,
    feePerSession,
    tuition: (feePerSession ?? 0) * attendanceSessions,
  };
}

export function setTabFee(
  data: AppData,
  tabId: string,
  feePerSession: number | null
): Result<AppData> {
  if (!findTab(data, tabId)) return { ok: false, error: "Không tìm thấy lớp" };
  return {
    ok: true,
    value: withTabs(
      data,
      data.tabs.map((tab) =>
        tab.id === tabId
          ? {
              ...tab,
              feePerSession,
              students: tab.students.map((student) => ({
                ...student,
                feePerSession: feePerSession ?? 0,
              })),
            }
          : tab
      )
    ),
  };
}
