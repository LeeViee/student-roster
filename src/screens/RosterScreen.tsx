import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { ClassAttendanceCalendar } from "../components/ClassAttendanceCalendar";
import { ClassSummary } from "../components/ClassSummary";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { HistoryList } from "../components/HistoryList";
import { NamePrompt } from "../components/NamePrompt";
import { StudentForm } from "../components/StudentForm";
import { StudentTable } from "../components/StudentTable";
import { SyncDialog } from "../components/SyncDialog";
import { TuitionDialog } from "../components/TuitionDialog";
import { TabBar } from "../components/TabBar";
import { UserAdmin } from "../components/UserAdmin";
import { isAdmin } from "../account";
import { readAccount } from "../cloud";
import { formatDisplayDate, nowCollectedOn, parseDisplayDate, todayIso } from "../dates";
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
  fullyPresentClassDates,
  isPresentOn,
  latestStudentPayment,
  payTuitionByCourse,
  renameTab,
  setClassAttendanceDates,
  toggleTodayAttendance,
  toggleTodayAttendanceForClass,
} from "../roster";
import { clearSession, loadAppData, loadGithubToken, loadSession, saveAppData } from "../storage";
import { uploadAllLocalData } from "../upload";
import { strings } from "../strings";
import { AppData, Result, StudentInput } from "../types";

type FormState =
  | { type: "none" }
  | { type: "add-tab" }
  | { type: "rename-tab" }
  | { type: "duplicate-tab" }
  | { type: "add-student" }
  | { type: "edit-student"; studentId: string };

type ConfirmState =
  | { type: "none" }
  | { type: "delete-tab" }
  | { type: "delete-student"; studentId: string }
  | { type: "delete-date"; isoDate: string }
  | { type: "attendance-student"; studentId: string; fullName: string; present: boolean }
  | { type: "attendance-all"; allPresent: boolean };

function firstSelection(data: AppData): { id: string | null; viewingHistory: boolean } {
  if (data.tabs[0]) return { id: data.tabs[0].id, viewingHistory: false };
  return { id: null, viewingHistory: false };
}

export function RosterScreen({
  username,
  password,
  onSignOut,
  onPasswordChange,
}: {
  username: string;
  password: string;
  onSignOut: () => void;
  onPasswordChange: (password: string) => void;
}) {
  const [today, setToday] = useState(todayIso);
  const [data, setData] = useState<AppData>(emptyAppData());
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);
  const [viewingHistory, setViewingHistory] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [form, setForm] = useState<FormState>({ type: "none" });
  const [confirm, setConfirm] = useState<ConfirmState>({ type: "none" });
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [draftDates, setDraftDates] = useState<string[]>([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarTabId, setCalendarTabId] = useState<string | null>(null);
  const [tuitionOpen, setTuitionOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const [uploadOk, setUploadOk] = useState(false);
  const [syncOk, setSyncOk] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncConfirming, setSyncConfirming] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [waitKind, setWaitKind] = useState<"sync" | "upload" | null>(null);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const titleTap = useRef(0);

  useEffect(() => {
    if (!waitKind) return;
    const timer = setInterval(() => {
      setWaitSeconds((current) => current + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [waitKind]);

  useEffect(() => {
    loadAppData(username).then((loaded) => {
      const selection = firstSelection(loaded);
      setData(loaded);
      setSelectedTabId(selection.id);
      setViewingHistory(selection.viewingHistory);
      setHistoryOpen(false);
    });
  }, [username]);

  useEffect(() => {
    const refreshToday = () => {
      const next = todayIso();
      setToday((current) => (current === next ? current : next));
    };
    refreshToday();
    const timer = setInterval(refreshToday, 30000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshToday();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  const selectedTab = useMemo(() => {
    const source = viewingHistory ? data.history : data.tabs;
    return source.find((tab) => tab.id === selectedTabId) ?? null;
  }, [data.history, data.tabs, selectedTabId, viewingHistory]);
  const editingStudent =
    form.type === "edit-student"
      ? selectedTab?.students.find((student) => student.id === form.studentId) ?? null
      : null;
  const calendarTab = data.tabs.find((tab) => tab.id === calendarTabId) ?? null;

  function beginWait(kind: "sync" | "upload") {
    setWaitSeconds(1);
    setWaitKind(kind);
  }

  function endWait() {
    setWaitKind(null);
  }

  function openHistory() {
    setHistoryOpen(true);
    setViewingHistory(false);
    setForm({ type: "none" });
    setConfirm({ type: "none" });
    setCalendarOpen(false);
    setCalendarTabId(null);
    setError(null);
  }

  async function persist(
    next: AppData,
    nextSelectedId: string | null,
    closeForm = true,
    nextViewingHistory = false
  ) {
    try {
      await saveAppData(next, username);
      setData(next);
      setSelectedTabId(nextSelectedId);
      setViewingHistory(nextViewingHistory);
      setHistoryOpen(nextViewingHistory);
      setBanner(null);
      setError(null);
      if (closeForm) {
        setForm({ type: "none" });
        setConfirm({ type: "none" });
        setCalendarOpen(false);
        setCalendarTabId(null);
        setDraftDates([]);
      }
    } catch {
      setBanner(strings.storageWriteError);
    }
  }

  async function apply(
    result: Result<AppData>,
    nextSelectedId: string | null,
    closeForm = true,
    nextViewingHistory = viewingHistory
  ) {
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await persist(result.value, nextSelectedId, closeForm, nextViewingHistory);
  }

  if (
    (form.type === "add-student" || form.type === "edit-student") &&
    selectedTab &&
    !viewingHistory
  ) {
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
          paidDates={editingStudent?.paidDates ?? []}
          payment={
            form.type === "edit-student" && editingStudent
              ? latestStudentPayment(selectedTab, editingStudent.id)
              : null
          }
          error={tuitionOpen ? null : error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
            setDraftDates([]);
            setTuitionOpen(false);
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
          onDeleteDate={(isoDate) => setConfirm({ type: "delete-date", isoDate })}
          onPayTuition={
            form.type === "edit-student"
              ? () => {
                  setError(null);
                  setTuitionOpen(true);
                }
              : undefined
          }
          onDelete={
            form.type === "edit-student" && editingStudent
              ? () => setConfirm({ type: "delete-student", studentId: editingStudent.id })
              : undefined
          }
        />
        {tuitionOpen && form.type === "edit-student" && editingStudent ? (
          <TuitionDialog
            error={error}
            onCancel={() => {
              setTuitionOpen(false);
              setError(null);
            }}
            onPay={async (sessionCount, amount) => {
              const result = payTuitionByCourse(
                data,
                selectedTab.id,
                editingStudent.id,
                sessionCount,
                amount,
                nowCollectedOn()
              );
              if (!result.ok) {
                setError(result.error);
                return;
              }
              await persist(result.value, selectedTab.id, false);
              setTuitionOpen(false);
            }}
          />
        ) : null}
        {confirm.type === "delete-student" ? (
          <ConfirmDialog
            message={strings.confirmDeleteStudent}
            onCancel={() => setConfirm({ type: "none" })}
            onConfirm={() => apply(deleteStudent(data, selectedTab.id, confirm.studentId), selectedTab.id)}
          />
        ) : null}
        {confirm.type === "delete-date" ? (
          <ConfirmDialog
            message={`${strings.confirmDeleteDate} ${formatDisplayDate(confirm.isoDate)}?`}
            onCancel={() => setConfirm({ type: "none" })}
            onConfirm={async () => {
              const isoDate = confirm.isoDate;
              setConfirm({ type: "none" });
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
          />
        ) : null}
      </View>
    );
  }

  const showActiveActions = Boolean(selectedTab && !viewingHistory && !historyOpen);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <Pressable
            onPress={() => {
              const now = Date.now();
              if (now - titleTap.current < 500) {
                titleTap.current = 0;
                setSyncError(null);
                setSyncConfirming(false);
                setSyncOpen(true);
                return;
              }
              titleTap.current = now;
            }}
          >
            <View style={styles.titleRow}>
              {syncOk ? <Text style={styles.uploadCheck}>✓</Text> : null}
              <Text style={styles.title} numberOfLines={1}>
                {strings.appTitle} ({username})
              </Text>
            </View>
          </Pressable>
          <Text style={styles.subtitle}>{strings.todayPrefix} {formatDisplayDate(today)}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable onPress={openHistory} style={[styles.actionButton, historyOpen && styles.actionButtonOn]}>
            <Text style={[styles.actionButtonText, historyOpen && styles.actionButtonTextOn]}>{strings.history}</Text>
          </Pressable>
          {showActiveActions ? (
            <>
              <Pressable onPress={() => setForm({ type: "rename-tab" })} style={styles.actionButton}>
                <Text style={styles.actionButtonText}>{strings.renameTab}</Text>
              </Pressable>
              <Pressable onPress={() => setForm({ type: "duplicate-tab" })} style={styles.actionButton}>
                <Text style={styles.actionButtonText}>{strings.duplicateTab}</Text>
              </Pressable>
              <Pressable onPress={() => setConfirm({ type: "delete-tab" })} style={[styles.actionButton, styles.deleteButton]}>
                <Text style={styles.deleteButtonText}>{strings.deleteTab}</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
      {banner ? (
        <Text style={banner === strings.updateDone || banner === strings.syncDone || banner === strings.userUpdated || banner === strings.userDeleted ? styles.okBanner : styles.banner}>
          {banner}
        </Text>
      ) : null}
      {data.tabs.length === 0 ? (
        <View style={styles.empty}>
          {isAdmin(username) ? (
            <Pressable style={styles.usersButton} onPress={() => setUsersOpen(true)}>
              <Text style={styles.usersButtonText}>{strings.usersButton}</Text>
            </Pressable>
          ) : null}
          <Text style={styles.emptyText}>{strings.emptyTabs}</Text>
          <Pressable style={styles.primary} onPress={() => setForm({ type: "add-tab" })}>
            <Text style={styles.primaryText}>{strings.createFirstTab}</Text>
          </Pressable>
        </View>
      ) : (
        <TabBar
          tabs={data.tabs}
          selectedTabId={historyOpen ? null : selectedTabId}
          onSelect={(tabId) => {
            setHistoryOpen(false);
            setViewingHistory(false);
            setCalendarOpen(false);
            setCalendarTabId(null);
            setSelectedTabId(tabId);
          }}
          onAdd={historyOpen ? undefined : () => setForm({ type: "add-tab" })}
          onUsers={isAdmin(username) ? () => setUsersOpen(true) : undefined}
          usersLabel={strings.usersButton}
        />
      )}
      <ScrollView>
        {historyOpen && !viewingHistory ? (
          data.history.length === 0 ? (
            <Text style={styles.historyEmpty}>{strings.historyEmpty}</Text>
          ) : (
            <HistoryList
              tabs={data.history}
              selectedTabId={null}
              onSelect={(tabId) => {
                setHistoryOpen(true);
                setViewingHistory(true);
                setSelectedTabId(tabId);
              }}
            />
          )
        ) : selectedTab ? (
          <>
            {viewingHistory ? <Text style={styles.historyNote}>{strings.historyReadOnly}</Text> : null}
            <StudentTable
              students={selectedTab.students}
              today={today}
              readOnly={viewingHistory}
              onToggleAttendance={(student) => {
                const currentToday = todayIso();
                setToday(currentToday);
                setConfirm({
                  type: "attendance-student",
                  studentId: student.id,
                  fullName: student.fullName,
                  present: isPresentOn(student, currentToday),
                });
              }}
              onToggleAllAttendance={() => {
                const currentToday = todayIso();
                setToday(currentToday);
                setConfirm({
                  type: "attendance-all",
                  allPresent:
                    selectedTab.students.length > 0 &&
                    selectedTab.students.every((student) => isPresentOn(student, currentToday)),
                });
              }}
              onOpenClassCalendar={() => {
                setError(null);
                setCalendarTabId(selectedTab.id);
                setCalendarOpen(true);
              }}
              onEdit={(student) => setForm({ type: "edit-student", studentId: student.id })}
              onAdd={() => {
                setDraftDates([]);
                setForm({ type: "add-student" });
              }}
            />
            <ClassSummary key={selectedTab.id} tab={selectedTab} />
          </>
        ) : null}
        {viewingHistory || historyOpen ? null : (
          <Pressable
            style={styles.updateOnline}
            onPress={async () => {
              if (waitKind) return;
              setUploadOk(false);
              beginWait("upload");
              try {
                await saveAppData(data, username);
                const token = await loadGithubToken();
                const saved = await uploadAllLocalData({
                  token,
                  username,
                  password,
                  data,
                });
                if (!saved.ok) {
                  setBanner(saved.error);
                  return;
                }
                const session = await loadSession();
                if (session && session.password !== password) {
                  onPasswordChange(session.password);
                }
                setUploadOk(true);
                setBanner(strings.updateDone);
              } finally {
                endWait();
              }
            }}
          >
            <View style={styles.updateOnlineRow}>
              {uploadOk ? <Text style={styles.uploadCheck}>✓</Text> : null}
              <Text style={styles.updateOnlineText}>{strings.updateOnline}</Text>
            </View>
          </Pressable>
        )}
        {viewingHistory || historyOpen ? null : (
          <Pressable
            style={styles.signOut}
            onPress={async () => {
              await clearSession();
              onSignOut();
            }}
          >
            <Text style={styles.signOutText}>{strings.signOut}</Text>
          </Pressable>
        )}
      </ScrollView>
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
            await persist(result.value, result.value.tabs[0].id);
          }}
        />
      ) : null}
      {form.type === "duplicate-tab" && selectedTab && !viewingHistory ? (
        <NamePrompt
          title={strings.duplicateTab}
          initial={selectedTab.name}
          error={error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
          }}
          onSave={async (name) => {
            const result = duplicateTab(data, selectedTab.id, name);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            await persist(result.value, result.value.tabs[0].id);
          }}
        />
      ) : null}
      {form.type === "rename-tab" && selectedTab && !viewingHistory ? (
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
      {calendarOpen && calendarTab && !viewingHistory ? (
        <ClassAttendanceCalendar
          today={today}
          initialDates={fullyPresentClassDates(calendarTab)}
          error={error}
          onCancel={() => {
            setCalendarOpen(false);
            setCalendarTabId(null);
            setError(null);
          }}
          onSave={async (dates) => {
            const currentToday = todayIso();
            setToday(currentToday);
            const result = setClassAttendanceDates(
              data,
              calendarTab.id,
              dates,
              currentToday
            );
            if (!result.ok) {
              setError(result.error);
              return;
            }
            await persist(result.value, calendarTab.id, false);
            setCalendarOpen(false);
            setCalendarTabId(null);
          }}
        />
      ) : null}
      {syncOpen ? (
        <SyncDialog
          confirming={syncConfirming}
          error={syncError}
          onCancel={() => {
            setSyncOpen(false);
            setSyncConfirming(false);
            setSyncError(null);
          }}
          onAskConfirm={() => setSyncConfirming(true)}
          onConfirm={async () => {
            if (waitKind) return;
            setSyncOk(false);
            beginWait("sync");
            try {
              const token = await loadGithubToken();
              const online = await readAccount(token, username);
              if (!online.ok) {
                setSyncError(online.error);
                return;
              }
              if (!online.value) {
                setSyncError("Chưa có dữ liệu online");
                return;
              }
              await saveAppData(online.value.record.data, username);
              const loaded = online.value.record.data;
              const selection = firstSelection(loaded);
              setData(loaded);
              setSelectedTabId(selection.id);
              setViewingHistory(false);
              setHistoryOpen(false);
              setSyncOpen(false);
              setSyncConfirming(false);
              setSyncOk(true);
              setBanner(strings.syncDone);
            } finally {
              endWait();
            }
          }}
        />
      ) : null}
      {confirm.type === "delete-tab" && selectedTab && !viewingHistory ? (
        <ConfirmDialog
          message={strings.confirmDeleteTab}
          onCancel={() => setConfirm({ type: "none" })}
          onConfirm={async () => {
            const result = deleteTab(data, selectedTab.id);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            const selection = firstSelection(result.value);
            await persist(result.value, selection.id, true, selection.viewingHistory);
          }}
        />
      ) : null}
      {confirm.type === "attendance-student" && selectedTab && !viewingHistory ? (
        <ConfirmDialog
          message={`${confirm.present ? strings.confirmUnmarkAttendance : strings.confirmMarkAttendance} ${confirm.fullName} ${strings.confirmAttendanceToday}`}
          confirmLabel={strings.confirmAttendance}
          destructive={false}
          onCancel={() => setConfirm({ type: "none" })}
          onConfirm={async () => {
            const studentId = confirm.studentId;
            const currentToday = todayIso();
            setToday(currentToday);
            setConfirm({ type: "none" });
            await apply(
              toggleTodayAttendance(data, selectedTab.id, studentId, currentToday),
              selectedTab.id,
              false
            );
          }}
        />
      ) : null}
      {confirm.type === "attendance-all" && selectedTab && !viewingHistory ? (
        <ConfirmDialog
          message={
            confirm.allPresent
              ? strings.confirmUnmarkAllAttendance
              : strings.confirmMarkAllAttendance
          }
          confirmLabel={strings.confirmAttendance}
          destructive={false}
          onCancel={() => setConfirm({ type: "none" })}
          onConfirm={async () => {
            const currentToday = todayIso();
            setToday(currentToday);
            setConfirm({ type: "none" });
            await apply(
              toggleTodayAttendanceForClass(data, selectedTab.id, currentToday),
              selectedTab.id,
              false
            );
          }}
        />
      ) : null}
      {usersOpen && isAdmin(username) ? (
        <UserAdmin onMessage={setBanner} onClose={() => setUsersOpen(false)} />
      ) : null}
      {waitKind ? (
        <View style={styles.waitOverlay} pointerEvents="none">
          <Text style={styles.waitTime}>{waitSeconds} giây</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f7", minHeight: "100%" },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: { flexShrink: 0 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 28, fontWeight: "700" },
  waitOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 50,
  },
  waitTime: {
    color: "#007aff",
    fontSize: 28,
    fontWeight: "700",
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  subtitle: { color: "#8e8e93", marginTop: 2 },
  headerActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  actionButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#007aff",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  actionButtonOn: { backgroundColor: "#007aff", borderColor: "#007aff" },
  actionButtonText: { color: "#007aff", fontSize: 14, fontWeight: "600" },
  actionButtonTextOn: { color: "#fff" },
  deleteButton: { borderColor: "#ff3b30" },
  deleteButtonText: { color: "#ff3b30", fontSize: 14, fontWeight: "600" },
  empty: { alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  usersButton: {
    alignSelf: "flex-start",
    backgroundColor: "#fff",
    borderColor: "#007aff",
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  usersButtonText: { color: "#007aff", fontSize: 15, fontWeight: "600" },
  emptyText: { fontSize: 16, textAlign: "center" },
  primary: { backgroundColor: "#007aff", borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  primaryText: { color: "#fff", fontWeight: "600" },
  banner: { color: "#ff3b30", paddingHorizontal: 16, paddingBottom: 8 },
  okBanner: { color: "#34c759", paddingHorizontal: 16, paddingBottom: 8 },
  historyNote: { paddingHorizontal: 16, paddingBottom: 8, color: "#8e8e93", fontSize: 13 },
  historyEmpty: { paddingHorizontal: 16, paddingTop: 24, color: "#8e8e93", fontSize: 16, textAlign: "center" },
  updateOnline: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#007aff",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  updateOnlineText: { color: "#007aff", fontSize: 16, fontWeight: "600" },
  updateOnlineRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  uploadCheck: { color: "#34c759", fontSize: 14, fontWeight: "700" },
  signOut: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 24,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#8e8e93",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  signOutText: { color: "#8e8e93", fontSize: 16, fontWeight: "600" },
});
