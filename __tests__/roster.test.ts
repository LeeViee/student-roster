import {
  addAttendanceDate,
  addStudent,
  addTab,
  deleteAttendanceDate,
  deleteStudent,
  deleteTab,
  editStudent,
  emptyAppData,
  isPresentOn,
  renameTab,
  sessionCount,
  studentsWithStt,
  toggleTodayAttendance,
  tuitionAmount,
} from "../src/roster";

function setupStudent() {
  const tabbed = addTab(emptyAppData(), "Đàn 1");
  if (!tabbed.ok) throw new Error("tab setup failed");
  const added = addStudent(tabbed.value, tabbed.value.tabs[0].id, {
    fullName: "Nguyễn Minh Anh",
    schoolClass: "5A1",
    phone: "0901234567",
    feeInput: "50.000",
  });
  if (!added.ok) throw new Error("student setup failed");
  return added.value;
}

describe("roster", () => {
  test("adds a tab and a student", () => {
    const data = setupStudent();
    expect(data.tabs[0].students).toHaveLength(1);
    expect(data.tabs[0].students[0].feePerSession).toBe(50000);
    expect(data.tabs[0].students[0].attendanceDates).toEqual([]);
  });

  test("renames a tab", () => {
    const created = addTab(emptyAppData(), "Đàn 1");
    if (!created.ok) throw new Error("tab setup failed");
    const renamed = renameTab(created.value, created.value.tabs[0].id, "Đàn 2");
    expect(renamed.ok).toBe(true);
    if (!renamed.ok) return;
    expect(renamed.value.tabs[0].name).toBe("Đàn 2");
  });

  test("deletes a tab and its students", () => {
    const data = setupStudent();
    const deleted = deleteTab(data, data.tabs[0].id);
    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(deleted.value.tabs).toEqual([]);
  });

  test("edits a student without changing attendance", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const studentId = data.tabs[0].students[0].id;
    const marked = toggleTodayAttendance(data, tabId, studentId, "2026-12-19");
    if (!marked.ok) throw new Error("attendance setup failed");
    const edited = editStudent(marked.value, tabId, studentId, {
      fullName: "Nguyễn Minh Anh",
      schoolClass: "6A1",
      phone: "0901234567",
      feeInput: "60.000",
    });
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.value.tabs[0].students[0]).toEqual(
      expect.objectContaining({
        schoolClass: "6A1",
        feePerSession: 60000,
        attendanceDates: ["2026-12-19"],
      })
    );
  });

  test("toggles today's attendance and updates tuition", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const studentId = data.tabs[0].students[0].id;
    const marked = toggleTodayAttendance(data, tabId, studentId, "2026-12-19");
    expect(marked.ok).toBe(true);
    if (!marked.ok) return;
    const student = marked.value.tabs[0].students[0];
    expect(isPresentOn(student, "2026-12-19")).toBe(true);
    expect(sessionCount(student)).toBe(1);
    expect(tuitionAmount(student)).toBe(50000);

    const unmarked = toggleTodayAttendance(
      marked.value,
      tabId,
      studentId,
      "2026-12-19"
    );
    expect(unmarked.ok).toBe(true);
    if (!unmarked.ok) return;
    expect(sessionCount(unmarked.value.tabs[0].students[0])).toBe(0);
    expect(tuitionAmount(unmarked.value.tabs[0].students[0])).toBe(0);
  });

  test("adds and deletes attendance dates without duplicates", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const studentId = data.tabs[0].students[0].id;
    const first = addAttendanceDate(data, tabId, studentId, "2026-12-01");
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(addAttendanceDate(first.value, tabId, studentId, "2026-12-01")).toEqual({
      ok: false,
      error: "Ngày điểm danh đã tồn tại",
    });
    const removed = deleteAttendanceDate(
      first.value,
      tabId,
      studentId,
      "2026-12-01"
    );
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.value.tabs[0].students[0].attendanceDates).toEqual([]);
  });

  test("renumbers STT after delete", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const second = addStudent(data, tabId, {
      fullName: "Trần Gia Bảo",
      schoolClass: "4A2",
      phone: "0912888111",
      feeInput: "",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const deleted = deleteStudent(
      second.value,
      tabId,
      second.value.tabs[0].students[0].id
    );
    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(studentsWithStt(deleted.value.tabs[0].students)[0]).toEqual(
      expect.objectContaining({ stt: 1, fullName: "Trần Gia Bảo" })
    );
  });
});
