import { useEffect, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { ClassSummary } from "../components/ClassSummary";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { NamePrompt } from "../components/NamePrompt";
import { StudentForm } from "../components/StudentForm";
import { StudentTable } from "../components/StudentTable";
import { TabBar } from "../components/TabBar";
import { formatDisplayDate, parseDisplayDate, todayIso } from "../dates";
import {
  addAttendanceDate,
  addStudent,
  addTab,
  deleteAttendanceDate,
  deleteStudent,
  deleteTab,
  editStudent,
  emptyAppData,
  renameTab,
  setTabFee,
  toggleTodayAttendance,
} from "../roster";
import { loadAppData, saveAppData } from "../storage";
import { strings } from "../strings";
import { AppData, Result, StudentInput } from "../types";

type FormState =
  | { type: "none" }
  | { type: "add-tab" }
  | { type: "rename-tab" }
  | { type: "add-student" }
  | { type: "edit-student"; studentId: string };

type ConfirmState =
  | { type: "none" }
  | { type: "delete-tab" }
  | { type: "delete-student"; studentId: string };

export function RosterScreen() {
  const today = todayIso();
  const [data, setData] = useState<AppData>(emptyAppData());
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({ type: "none" });
  const [confirm, setConfirm] = useState<ConfirmState>({ type: "none" });
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [draftDates, setDraftDates] = useState<string[]>([]);

  useEffect(() => {
    loadAppData().then((loaded) => {
      setData(loaded);
      setSelectedTabId(loaded.tabs[0]?.id ?? null);
    });
  }, []);

  const selectedTab = useMemo(
    () => data.tabs.find((tab) => tab.id === selectedTabId) ?? null,
    [data.tabs, selectedTabId]
  );
  const editingStudent =
    form.type === "edit-student"
      ? selectedTab?.students.find((student) => student.id === form.studentId) ?? null
      : null;

  async function persist(next: AppData, nextSelectedId: string | null, closeForm = true) {
    try {
      await saveAppData(next);
      setData(next);
      setSelectedTabId(nextSelectedId);
      setBanner(null);
      setError(null);
      if (closeForm) {
        setForm({ type: "none" });
        setConfirm({ type: "none" });
        setDraftDates([]);
      }
    } catch {
      setBanner(strings.storageWriteError);
    }
  }

  async function apply(result: Result<AppData>, nextSelectedId: string | null, closeForm = true) {
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await persist(result.value, nextSelectedId, closeForm);
  }

  if ((form.type === "add-student" || form.type === "edit-student") && selectedTab) {
    const attendanceDates =
      form.type === "edit-student" && editingStudent
        ? editingStudent.attendanceDates
        : draftDates;
    return (
      <View style={styles.screen}>
        <StudentForm
          mode={form.type === "add-student" ? "add" : "edit"}
          initial={editingStudent ?? undefined}
          attendanceDates={attendanceDates}
          error={error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
            setDraftDates([]);
          }}
          onSave={async (input: StudentInput) => {
            if (form.type === "add-student") {
              const created = addStudent(data, selectedTab.id, input);
              if (!created.ok) {
                setError(created.error);
                return;
              }
              const studentId =
                created.value.tabs.find((tab) => tab.id === selectedTab.id)?.students.slice(-1)[0]
                  ?.id ?? "";
              let next = created.value;
              for (const date of draftDates) {
                const added = addAttendanceDate(next, selectedTab.id, studentId, date);
                if (!added.ok) {
                  setError(added.error);
                  return;
                }
                next = added.value;
              }
              await persist(next, selectedTab.id);
              return;
            }
            if (!editingStudent) return;
            await apply(editStudent(data, selectedTab.id, editingStudent.id, input), selectedTab.id);
          }}
          onAddDate={async (displayDate) => {
            const parsed = parseDisplayDate(displayDate);
            if (!parsed.ok) {
              setError(parsed.error);
              return;
            }
            if (form.type === "add-student") {
              if (draftDates.includes(parsed.value)) {
                setError("Ngày điểm danh đã tồn tại");
                return;
              }
              setDraftDates((current) => [...current, parsed.value].sort());
              setError(null);
              return;
            }
            if (!editingStudent) return;
            await apply(
              addAttendanceDate(data, selectedTab.id, editingStudent.id, parsed.value),
              selectedTab.id,
              false
            );
          }}
          onDeleteDate={async (isoDate) => {
            if (form.type === "add-student") {
              setDraftDates((current) => current.filter((date) => date !== isoDate));
              return;
            }
            if (!editingStudent) return;
            await apply(
              deleteAttendanceDate(data, selectedTab.id, editingStudent.id, isoDate),
              selectedTab.id,
              false
            );
          }}
          onDelete={
            form.type === "edit-student" && editingStudent
              ? () => setConfirm({ type: "delete-student", studentId: editingStudent.id })
              : undefined
          }
        />
        {confirm.type === "delete-student" ? (
          <ConfirmDialog
            message={strings.confirmDeleteStudent}
            onCancel={() => setConfirm({ type: "none" })}
            onConfirm={() => apply(deleteStudent(data, selectedTab.id, confirm.studentId), selectedTab.id)}
          />
        ) : null}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{strings.appTitle}</Text>
          <Text style={styles.subtitle}>{strings.todayPrefix} {formatDisplayDate(today)}</Text>
        </View>
        {selectedTab ? (
          <View style={styles.headerActions}>
            <Pressable onPress={() => setForm({ type: "rename-tab" })}>
              <Text style={styles.link}>{strings.renameTab}</Text>
            </Pressable>
            <Pressable onPress={() => setConfirm({ type: "delete-tab" })}>
              <Text style={styles.delete}>{strings.deleteTab}</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      {banner ? <Text style={styles.banner}>{banner}</Text> : null}
      {data.tabs.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{strings.emptyTabs}</Text>
          <Pressable style={styles.primary} onPress={() => setForm({ type: "add-tab" })}>
            <Text style={styles.primaryText}>{strings.createFirstTab}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <TabBar
            tabs={data.tabs}
            selectedTabId={selectedTabId}
            onSelect={setSelectedTabId}
            onAdd={() => setForm({ type: "add-tab" })}
          />
          {selectedTab ? (
            <ScrollView>
              <StudentTable
                students={selectedTab.students}
                today={today}
                onToggleAttendance={(student) =>
                  apply(toggleTodayAttendance(data, selectedTab.id, student.id, today), selectedTab.id, false)
                }
                onEdit={(student) => setForm({ type: "edit-student", studentId: student.id })}
                onAdd={() => {
                  setDraftDates([]);
                  setForm({ type: "add-student" });
                }}
              />
              <ClassSummary
                key={selectedTab.id}
                tab={selectedTab}
                onChangeFee={(feePerSession) =>
                  apply(setTabFee(data, selectedTab.id, feePerSession), selectedTab.id, false)
                }
              />
            </ScrollView>
          ) : null}
        </>
      )}
      {form.type === "add-tab" ? (
        <NamePrompt
          title={strings.addTab}
          error={error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
          }}
          onSave={async (name) => {
            const result = addTab(data, name);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            await persist(result.value, result.value.tabs[result.value.tabs.length - 1].id);
          }}
        />
      ) : null}
      {form.type === "rename-tab" && selectedTab ? (
        <NamePrompt
          title={strings.renameTab}
          initial={selectedTab.name}
          error={error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
          }}
          onSave={(name) => apply(renameTab(data, selectedTab.id, name), selectedTab.id)}
        />
      ) : null}
      {confirm.type === "delete-tab" && selectedTab ? (
        <ConfirmDialog
          message={strings.confirmDeleteTab}
          onCancel={() => setConfirm({ type: "none" })}
          onConfirm={async () => {
            const result = deleteTab(data, selectedTab.id);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            await persist(result.value, result.value.tabs[0]?.id ?? null);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f7", minHeight: "100%" },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  title: { fontSize: 28, fontWeight: "700" },
  subtitle: { color: "#8e8e93", marginTop: 2 },
  headerActions: { flexDirection: "row", gap: 12 },
  link: { color: "#007aff", fontSize: 15 },
  delete: { color: "#ff3b30", fontSize: 15 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  emptyText: { fontSize: 16, textAlign: "center" },
  primary: { backgroundColor: "#007aff", borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  primaryText: { color: "#fff", fontWeight: "600" },
  banner: { color: "#ff3b30", paddingHorizontal: 16, paddingBottom: 8 },
});
