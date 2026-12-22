import {
  addAttendanceDate,
  addStudent,
  addTab,
  deleteAttendanceDate,
  deleteStudent,
  deleteTab,
  duplicateTab,
  editStudent,
  emptyAppData,
  isPresentOn,
  renameTab,
  classSummary,
  sessionCount,
  setTabFee,
  setClassAttendanceDates,
  studentsWithStt,
  toggleTodayAttendance,
  toggleTodayAttendanceForClass,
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

  test("duplicates a tab with students and cleared attendance", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const marked = addAttendanceDate(data, tabId, data.tabs[0].students[0].id, "2026-12-01");
    if (!marked.ok) throw new Error("attendance setup failed");
    const priced = setTabFee(marked.value, tabId, 1000);
    if (!priced.ok) throw new Error("fee setup failed");

    expect(duplicateTab(priced.value, tabId, "Đàn 1")).toEqual({
      ok: false,
      error: "Tên lớp đã tồn tại",
    });

    const duplicated = duplicateTab(priced.value, tabId, "Đàn tháng 2");
    expect(duplicated.ok).toBe(true);
    if (!duplicated.ok) return;
    expect(duplicated.value.tabs.map((tab) => tab.name)).toEqual(["Đàn tháng 2"]);
    expect(duplicated.value.history.map((tab) => tab.name)).toEqual(["Đàn 1"]);
    expect(duplicated.value.history[0].students[0].attendanceDates).toEqual(["2026-12-01"]);
    expect(duplicated.value.tabs[0].feePerSession).toBe(1000);
    expect(duplicated.value.tabs[0].students[0]).toEqual(
      expect.objectContaining({
        fullName: "Nguyễn Minh Anh",
        schoolClass: "5A1",
        phone: "0901234567",
        feePerSession: 1000,
        attendanceDates: [],
      })
    );
    expect(duplicated.value.tabs[0].students[0].id).not.toBe(
      duplicated.value.history[0].students[0].id
    );

    expect(addTab(duplicated.value, "Đàn 1")).toEqual({
      ok: false,
      error: "Tên lớp đã tồn tại",
    });
    const added = addTab(duplicated.value, "Múa");
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.value.history.map((tab) => tab.name)).toEqual(["Đàn 1"]);
    expect(added.value.tabs.map((tab) => tab.name)).toEqual(["Múa", "Đàn tháng 2"]);
  });

  test("adds a new tab at the beginning", () => {
    const first = addTab(emptyAppData(), "Đàn 1");
    if (!first.ok) throw new Error("tab setup failed");
    const second = addTab(first.value, "Múa");
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.value.tabs.map((tab) => tab.name)).toEqual(["Múa", "Đàn 1"]);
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

  test("does not mark a new day until attendance is checked", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const studentId = data.tabs[0].students[0].id;
    const marked = toggleTodayAttendance(data, tabId, studentId, "2026-12-19");
    expect(marked.ok).toBe(true);
    if (!marked.ok) return;

    const previous = marked.value.tabs[0].students[0];
    expect(isPresentOn(previous, "2026-12-20")).toBe(false);
    expect(sessionCount(previous)).toBe(1);
    expect(previous.attendanceDates).toEqual(["2026-12-19"]);

    const nextDay = toggleTodayAttendance(
      marked.value,
      tabId,
      studentId,
      "2026-12-20"
    );
    expect(nextDay.ok).toBe(true);
    if (!nextDay.ok) return;
    const updated = nextDay.value.tabs[0].students[0];
    expect(isPresentOn(updated, "2026-12-20")).toBe(true);
    expect(sessionCount(updated)).toBe(2);
    expect(updated.attendanceDates).toEqual(["2026-12-19", "2026-12-20"]);
  });

  test("marks or clears today's attendance for the whole class", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const second = addStudent(data, tabId, {
      fullName: "Trần Gia Bảo",
      schoolClass: "4A2",
      phone: "0912888111",
      feeInput: "0",
    });
    if (!second.ok) throw new Error("second student setup failed");
    const oneMarked = toggleTodayAttendance(
      second.value,
      tabId,
      second.value.tabs[0].students[0].id,
      "2026-12-22"
    );
    if (!oneMarked.ok) throw new Error("attendance setup failed");

    const markedAll = toggleTodayAttendanceForClass(oneMarked.value, tabId, "2026-12-22");
    expect(markedAll.ok).toBe(true);
    if (!markedAll.ok) return;
    expect(
      markedAll.value.tabs[0].students.every((student) =>
        isPresentOn(student, "2026-12-22")
      )
    ).toBe(true);
    expect(markedAll.value.tabs[0].students.map(sessionCount)).toEqual([1, 1]);

    const clearedAll = toggleTodayAttendanceForClass(markedAll.value, tabId, "2026-12-22");
    expect(clearedAll.ok).toBe(true);
    if (!clearedAll.ok) return;
    expect(
      clearedAll.value.tabs[0].students.every(
        (student) => !isPresentOn(student, "2026-12-22")
      )
    ).toBe(true);
    expect(clearedAll.value.tabs[0].students.map(sessionCount)).toEqual([0, 0]);
  });

  test("marks the whole class on several past dates without duplicating a day", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const second = addStudent(data, tabId, {
      fullName: "Trần Gia Bảo",
      schoolClass: "4A2",
      phone: "0912888111",
      feeInput: "0",
    });
    if (!second.ok) throw new Error("second student setup failed");
    const oneMarked = addAttendanceDate(
      second.value,
      tabId,
      second.value.tabs[0].students[0].id,
      "2026-12-19"
    );
    if (!oneMarked.ok) throw new Error("attendance setup failed");

    const marked = setClassAttendanceDates(
      oneMarked.value,
      tabId,
      ["2026-12-19", "2026-12-20"],
      "2026-12-22"
    );
    expect(marked.ok).toBe(true);
    if (!marked.ok) return;
    expect(marked.value.tabs[0].students.map((student) => student.attendanceDates)).toEqual([
      ["2026-12-19", "2026-12-20"],
      ["2026-12-19", "2026-12-20"],
    ]);
    expect(marked.value.tabs[0].students.map(sessionCount)).toEqual([2, 2]);

    expect(
      setClassAttendanceDates(marked.value, tabId, ["2026-12-23"], "2026-12-22")
    ).toEqual({
      ok: false,
      error: "Không điểm danh ngày tương lai",
    });

    const unmarked = setClassAttendanceDates(
      marked.value,
      tabId,
      ["2026-12-20"],
      "2026-12-22"
    );
    expect(unmarked.ok).toBe(true);
    if (!unmarked.ok) return;
    expect(unmarked.value.tabs[0].students.map((student) => student.attendanceDates)).toEqual([
      ["2026-12-20"],
      ["2026-12-20"],
    ]);
  });

  test("keeps a partial past date when saving class calendar dates", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const second = addStudent(data, tabId, {
      fullName: "Trần Gia Bảo",
      schoolClass: "4A2",
      phone: "0912888111",
      feeInput: "0",
    });
    if (!second.ok) throw new Error("second student setup failed");
    const oneMarked = addAttendanceDate(
      second.value,
      tabId,
      second.value.tabs[0].students[0].id,
      "2026-12-19"
    );
    if (!oneMarked.ok) throw new Error("attendance setup failed");

    const marked = setClassAttendanceDates(
      oneMarked.value,
      tabId,
      ["2026-12-20"],
      "2026-12-22"
    );
    expect(marked.ok).toBe(true);
    if (!marked.ok) return;
    expect(marked.value.tabs[0].students.map((student) => student.attendanceDates)).toEqual([
      ["2026-12-19", "2026-12-20"],
      ["2026-12-20"],
    ]);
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

  test("summarizes class totals and tuition from class fee", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const second = addStudent(data, tabId, {
      fullName: "Trần Gia Bảo",
      schoolClass: "4A2",
      phone: "0912888111",
      feeInput: "",
    });
    if (!second.ok) throw new Error("second student setup failed");
    const firstMarked = addAttendanceDate(
      second.value,
      tabId,
      second.value.tabs[0].students[0].id,
      "2026-12-01"
    );
    if (!firstMarked.ok) throw new Error("first attendance failed");
    const bothMarked = addAttendanceDate(
      firstMarked.value,
      tabId,
      firstMarked.value.tabs[0].students[1].id,
      "2026-12-01"
    );
    if (!bothMarked.ok) throw new Error("second attendance failed");
    const extraDay = addAttendanceDate(
      bothMarked.value,
      tabId,
      bothMarked.value.tabs[0].students[0].id,
      "2026-12-19"
    );
    if (!extraDay.ok) throw new Error("extra attendance failed");

    expect(extraDay.value.tabs[0].feePerSession).toBeNull();
    expect(classSummary(extraDay.value.tabs[0])).toEqual({
      studentCount: 2,
      teachingSessions: 2,
      attendanceSessions: 3,
      feePerSession: null,
      tuition: 0,
    });

    const priced = setTabFee(extraDay.value, tabId, 1000);
    expect(priced.ok).toBe(true);
    if (!priced.ok) return;
    expect(classSummary(priced.value.tabs[0])).toEqual({
      studentCount: 2,
      teachingSessions: 2,
      attendanceSessions: 3,
      feePerSession: 1000,
      tuition: 3000,
    });
  });

  test("splits the class fee onto each student as fee times sessions", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const second = addStudent(data, tabId, {
      fullName: "Trần Gia Bảo",
      schoolClass: "4A2",
      phone: "0912888111",
      feeInput: "0",
    });
    if (!second.ok) throw new Error("second student setup failed");
    const firstMarked = addAttendanceDate(
      second.value,
      tabId,
      second.value.tabs[0].students[0].id,
      "2026-12-01"
    );
    if (!firstMarked.ok) throw new Error("first attendance failed");
    const bothMarked = addAttendanceDate(
      firstMarked.value,
      tabId,
      firstMarked.value.tabs[0].students[1].id,
      "2026-12-01"
    );
    if (!bothMarked.ok) throw new Error("second attendance failed");
    const extraDay = addAttendanceDate(
      bothMarked.value,
      tabId,
      bothMarked.value.tabs[0].students[0].id,
      "2026-12-19"
    );
    if (!extraDay.ok) throw new Error("extra attendance failed");

    const priced = setTabFee(extraDay.value, tabId, 20000);
    expect(priced.ok).toBe(true);
    if (!priced.ok) return;
    const students = priced.value.tabs[0].students;
    expect(students.map((student) => student.feePerSession)).toEqual([20000, 20000]);
    expect(tuitionAmount(students[0])).toBe(40000);
    expect(tuitionAmount(students[1])).toBe(20000);

    const cleared = setTabFee(priced.value, tabId, null);
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    expect(cleared.value.tabs[0].students.map((student) => student.feePerSession)).toEqual([
      0, 0,
    ]);
  });
});
