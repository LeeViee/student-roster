import {
  attendanceMonths,
  formatCollectedOn,
  formatMonthLabel,
  isCollectedOn,
} from "./dates";
import { formatMoney } from "./money";
import { strings } from "./strings";
import {
  AppData,
  Result,
  Student,
  StudentInput,
  Tab,
  TuitionPayment,
  TuitionPaymentKind,
} from "./types";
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
    payments: [],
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
    payments: [],
    students: tab.students.map((student) => ({
      ...student,
      id: createId(),
      attendanceDates: [],
      paidDates: [],
      prepaidSessions: 0,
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
    paidDates: [],
    prepaidSessions: 0,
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
              payments: (item.payments ?? []).filter((payment) => payment.studentId !== studentId),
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
  return replaceStudent(data, tabId, studentId, (current) =>
    withAddedAttendance(current, validated.value)
  );
}

export function deleteAttendanceDate(
  data: AppData,
  tabId: string,
  studentId: string,
  isoDate: string
): Result<AppData> {
  return replaceStudent(data, tabId, studentId, (student) =>
    withRemovedAttendance(student, isoDate)
  );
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
              students: item.students.map((student) =>
                allPresent
                  ? withRemovedAttendance(student, validated.value)
                  : student.attendanceDates.includes(validated.value)
                    ? student
                    : withAddedAttendance(student, validated.value)
              ),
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
                let nextStudent = student;
                for (const date of student.attendanceDates) {
                  if (!kept.includes(date)) {
                    nextStudent = withRemovedAttendance(nextStudent, date);
                  }
                }
                for (const date of uniqueDates) {
                  if (!nextStudent.attendanceDates.includes(date)) {
                    nextStudent = withAddedAttendance(nextStudent, date);
                  }
                }
                return nextStudent;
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

export function prepaidSessionsOf(student: Student): number {
  return typeof student.prepaidSessions === "number" && student.prepaidSessions > 0
    ? student.prepaidSessions
    : 0;
}

export function sessionCount(student: Student): number {
  return unpaidAttendanceDates(student).length - prepaidSessionsOf(student);
}

export function tuitionAmount(student: Student): number {
  return sessionCount(student) * student.feePerSession;
}

export function isPresentOn(student: Student, isoDate: string): boolean {
  return student.attendanceDates.includes(isoDate);
}

export function paidDatesOf(student: Student): string[] {
  return student.paidDates ?? [];
}

export function isDatePaid(student: Student, isoDate: string): boolean {
  return paidDatesOf(student).includes(isoDate);
}

export function unpaidAttendanceDates(student: Student): string[] {
  const paid = new Set(paidDatesOf(student));
  return [...student.attendanceDates].sort().filter((date) => !paid.has(date));
}

export function isTuitionPaid(student: Student): boolean {
  return (
    student.attendanceDates.length > 0 &&
    student.attendanceDates.every((date) => isDatePaid(student, date))
  );
}

export function tuitionStatus(student: Student): "paid" | "partial" | "unpaid" | "prepaid" {
  if (prepaidSessionsOf(student) > 0) return "prepaid";
  if (isTuitionPaid(student)) return "paid";
  const paidCount = student.attendanceDates.filter((date) => isDatePaid(student, date)).length;
  if (paidCount > 0) return "partial";
  return "unpaid";
}

function withAddedAttendance(student: Student, isoDate: string): Student {
  const prepaid = prepaidSessionsOf(student);
  const attendanceDates = [...student.attendanceDates, isoDate].sort();
  if (prepaid > 0) {
    return {
      ...student,
      attendanceDates,
      paidDates: [...paidDatesOf(student), isoDate].sort(),
      prepaidSessions: prepaid - 1,
    };
  }
  return {
    ...student,
    attendanceDates,
    paidDates: paidDatesOf(student),
    prepaidSessions: prepaid,
  };
}

function withRemovedAttendance(student: Student, isoDate: string): Student {
  if (!student.attendanceDates.includes(isoDate)) return student;
  const wasPaid = isDatePaid(student, isoDate);
  return {
    ...student,
    attendanceDates: student.attendanceDates.filter((date) => date !== isoDate),
    paidDates: paidDatesOf(student).filter((date) => date !== isoDate),
    prepaidSessions: prepaidSessionsOf(student) + (wasPaid ? 1 : 0),
  };
}

function withPaidDates(
  student: Student,
  paidDates: string[],
  prepaidSessions = prepaidSessionsOf(student)
): Student {
  const allowed = new Set(student.attendanceDates);
  return {
    ...student,
    paidDates: [...new Set(paidDates.filter((date) => allowed.has(date)))].sort(),
    prepaidSessions,
  };
}

function validatePayment(amount: number, collectedOn: string): Result<{ amount: number; collectedOn: string }> {
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ok: false, error: "Số tiền không hợp lệ" };
  }
  if (!isCollectedOn(collectedOn)) {
    return { ok: false, error: "Ngày thu tiền không hợp lệ" };
  }
  return { ok: true, value: { amount, collectedOn } };
}

function withPayment(
  data: AppData,
  tabId: string,
  studentId: string,
  paidDates: string[],
  kind: TuitionPaymentKind,
  amount: number,
  collectedOn: string,
  detail: { yearMonth?: string; sessionCount?: number },
  prepaidSessions?: number
): Result<AppData> {
  const paid = replaceStudent(data, tabId, studentId, (current) =>
    withPaidDates(current, paidDates, prepaidSessions ?? prepaidSessionsOf(current))
  );
  if (!paid.ok) return paid;
  return {
    ok: true,
    value: withTabs(
      paid.value,
      paid.value.tabs.map((tab) =>
        tab.id === tabId
          ? {
              ...tab,
              payments: [
                ...(tab.payments ?? []),
                {
                  id: createId(),
                  studentId,
                  collectedOn,
                  kind,
                  amount,
                  ...detail,
                },
              ],
            }
          : tab
      )
    ),
  };
}

export function payTuitionByMonth(
  data: AppData,
  tabId: string,
  studentId: string,
  yearMonth: string,
  amount: number,
  collectedOn: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  const student = tab?.students.find((item) => item.id === studentId);
  if (!tab || !student) {
    return { ok: false, error: !tab ? "Không tìm thấy lớp" : "Không tìm thấy học sinh" };
  }
  const payment = validatePayment(amount, collectedOn);
  if (!payment.ok) return payment;
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
    return { ok: false, error: "Tháng đóng học phí không hợp lệ" };
  }
  const monthDates = student.attendanceDates.filter((date) => date.startsWith(yearMonth));
  if (monthDates.length === 0) {
    return { ok: false, error: "Tháng này chưa có ngày điểm danh" };
  }
  if (monthAlreadyCollected(tab, student, yearMonth)) {
    return { ok: false, error: "Tháng này đã thu rồi" };
  }
  return withPayment(
    data,
    tabId,
    studentId,
    [...paidDatesOf(student), ...monthDates],
    "month",
    payment.value.amount,
    payment.value.collectedOn,
    { yearMonth }
  );
}

export function payTuitionByCourse(
  data: AppData,
  tabId: string,
  studentId: string,
  sessionCount: number,
  amount: number,
  collectedOn: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  const student = tab?.students.find((item) => item.id === studentId);
  if (!tab || !student) {
    return { ok: false, error: !tab ? "Không tìm thấy lớp" : "Không tìm thấy học sinh" };
  }
  const payment = validatePayment(amount, collectedOn);
  if (!payment.ok) return payment;
  if (!Number.isInteger(sessionCount) || sessionCount <= 0) {
    return { ok: false, error: "Số buổi không hợp lệ" };
  }
  const unpaid = unpaidAttendanceDates(student);
  const covered = Math.min(unpaid.length, sessionCount);
  return withPayment(
    data,
    tabId,
    studentId,
    [...paidDatesOf(student), ...unpaid.slice(0, covered)],
    "session",
    payment.value.amount,
    payment.value.collectedOn,
    { sessionCount },
    prepaidSessionsOf(student) + (sessionCount - covered)
  );
}

export function classPayments(tab: Tab) {
  return [...(tab.payments ?? [])].sort((left, right) => {
    if (left.collectedOn === right.collectedOn) return right.id.localeCompare(left.id);
    return right.collectedOn.localeCompare(left.collectedOn);
  });
}

export function latestStudentPayment(tab: Tab, studentId: string): TuitionPayment | null {
  return classPayments(tab).find((payment) => payment.studentId === studentId) ?? null;
}

export function paymentKindLabel(payment: TuitionPayment): string {
  if (payment.kind === "month") {
    return payment.yearMonth ? formatMonthLabel(payment.yearMonth) : strings.paymentMonth;
  }
  return payment.sessionCount ? `${payment.sessionCount} buổi` : strings.paymentSession;
}

export function monthAlreadyCollected(tab: Tab, student: Student, yearMonth: string): boolean {
  const paidByMonth = (tab.payments ?? []).some(
    (payment) =>
      payment.studentId === student.id &&
      payment.kind === "month" &&
      payment.yearMonth === yearMonth
  );
  if (paidByMonth) return true;
  const monthDates = student.attendanceDates.filter((date) => date.startsWith(yearMonth));
  return monthDates.length > 0 && monthDates.every((date) => isDatePaid(student, date));
}

export function uncollectedMonths(tab: Tab, studentId: string): string[] {
  const student = tab.students.find((item) => item.id === studentId);
  if (!student) return [];
  return attendanceMonths(student.attendanceDates).filter(
    (yearMonth) => !monthAlreadyCollected(tab, student, yearMonth)
  );
}

export function studentPaymentLine(payment: TuitionPayment): string {
  return `${strings.collectedDate}: ${formatCollectedOn(payment.collectedOn)}  ${strings.collectedAmount}: ${formatMoney(payment.amount)}  ${paymentKindLabel(payment)}`;
}

export function classSummary(tab: Tab): {
  studentCount: number;
  teachingSessions: number;
  attendanceSessions: number;
  tuition: number;
  hasUnpaidStudents: boolean;
} {
  const teachingDates = new Set(
    tab.students.flatMap((student) => student.attendanceDates)
  );
  const attendanceSessions = tab.students.reduce(
    (total, student) => total + student.attendanceDates.length,
    0
  );
  return {
    studentCount: tab.students.length,
    teachingSessions: teachingDates.size,
    attendanceSessions,
    tuition: (tab.payments ?? []).reduce((total, payment) => total + payment.amount, 0),
    hasUnpaidStudents: tab.students.some((student) => sessionCount(student) > 0),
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
