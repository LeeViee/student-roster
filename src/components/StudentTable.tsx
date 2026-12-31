import { useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { isPresentOn, sessionCount, studentsWithStt, tuitionStatus } from "../roster";
import { strings } from "../strings";
import { Student } from "../types";

type Props = {
  students: Student[];
  today: string;
  readOnly?: boolean;
  onToggleAttendance: (student: Student) => void;
  onToggleAllAttendance: () => void;
  onOpenClassCalendar: () => void;
  onEdit: (student: Student) => void;
  onAdd: () => void;
};

function StudentName({
  student,
  onEdit,
}: {
  student: Student;
  onEdit: (student: Student) => void;
}) {
  const lastTap = useRef(0);

  return (
    <Pressable
      onPress={() => {
        const now = Date.now();
        if (now - lastTap.current < 500) {
          lastTap.current = 0;
          onEdit(student);
          return;
        }
        lastTap.current = now;
      }}
      style={styles.name}
    >
      <Text style={[styles.cell, styles.nameText]}>{student.fullName}</Text>
    </Pressable>
  );
}

function tuitionStatusLabel(student: Student): string {
  const status = tuitionStatus(student);
  if (status === "paid") return strings.paid;
  if (status === "prepaid") return strings.prepaid;
  if (status === "partial") return strings.partialPaid;
  return strings.unpaid;
}

function tuitionStatusStyle(student: Student) {
  const status = tuitionStatus(student);
  if (status === "paid") return styles.paidText;
  if (status === "prepaid") return styles.prepaidText;
  if (status === "partial") return styles.partialText;
  return styles.unpaidText;
}

function ClassAttendanceToggle({
  allPresent,
  onToggle,
  onOpenCalendar,
}: {
  allPresent: boolean;
  onToggle: () => void;
  onOpenCalendar: () => void;
}) {
  const skipPress = useRef(false);

  return (
    <Pressable
      onLongPress={() => {
        skipPress.current = true;
      }}
      onPressOut={() => {
        if (!skipPress.current) return;
        onOpenCalendar();
        setTimeout(() => {
          skipPress.current = false;
        }, 0);
      }}
      onPress={() => {
        if (skipPress.current) {
          skipPress.current = false;
          return;
        }
        onToggle();
      }}
      delayLongPress={450}
      hitSlop={8}
      style={styles.attendanceHeader}
    >
      <View style={[styles.box, allPresent && styles.boxOn]}>
        {allPresent ? <Text style={styles.boxMark}>✓</Text> : null}
      </View>
      <Text style={styles.cell}>{strings.attendance}</Text>
    </Pressable>
  );
}

function StudentAttendanceToggle({
  present,
  onToggle,
}: {
  present: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable onPress={onToggle} style={styles.attendance}>
      <View style={[styles.check, present && styles.checkOn]}>
        <Text style={[styles.checkText, present && styles.checkTextOn]}>✓</Text>
      </View>
    </Pressable>
  );
}

export function StudentTable({
  students,
  today,
  readOnly = false,
  onToggleAttendance,
  onToggleAllAttendance,
  onOpenClassCalendar,
  onEdit,
  onAdd,
}: Props) {
  const rows = studentsWithStt(students);
  const allPresent =
    students.length > 0 && students.every((student) => isPresentOn(student, today));
  return (
    <ScrollView horizontal>
      <View style={styles.table}>
        <View style={[styles.row, styles.header]}>
          <Text style={[styles.cell, styles.stt]}>{strings.stt}</Text>
          <Text style={[styles.cell, styles.name]}>{strings.fullName}</Text>
          {readOnly || students.length === 0 ? (
            <View style={styles.attendanceHeader}>
              <Text style={styles.cell}>{strings.attendance}</Text>
            </View>
          ) : (
            <ClassAttendanceToggle
              allPresent={allPresent}
              onToggle={onToggleAllAttendance}
              onOpenCalendar={onOpenClassCalendar}
            />
          )}
          <Text style={[styles.cell, styles.school]}>{strings.schoolClass}</Text>
          <Text style={[styles.cell, styles.phone]}>{strings.phone}</Text>
          <Text style={[styles.cell, styles.sessions]}>{strings.sessions}</Text>
          <Text style={[styles.cell, styles.paid]} />
          {readOnly ? null : <Text style={[styles.cell, styles.edit]} />}
        </View>
        {rows.map((student) => {
          const present = isPresentOn(student, today);
          const check = (
            <View style={[styles.check, present && styles.checkOn]}>
              <Text style={[styles.checkText, present && styles.checkTextOn]}>✓</Text>
            </View>
          );
          return (
            <View key={student.id} style={styles.row}>
              <Text style={[styles.cell, styles.stt]}>{student.stt}</Text>
              {readOnly ? (
                <Text style={[styles.cell, styles.name]}>{student.fullName}</Text>
              ) : (
                <StudentName student={student} onEdit={onEdit} />
              )}
              {readOnly ? (
                <View style={styles.attendance}>{check}</View>
              ) : (
                <StudentAttendanceToggle
                  present={present}
                  onToggle={() => onToggleAttendance(student)}
                />
              )}
              <Text style={[styles.cell, styles.school]}>{student.schoolClass}</Text>
              <Text style={[styles.cell, styles.phone]}>{student.phone}</Text>
              <Text style={[styles.cell, styles.sessions]}>{sessionCount(student)}</Text>
              {readOnly ? (
                <Text style={[styles.paid, tuitionStatusStyle(student)]}>
                  {tuitionStatusLabel(student)}
                </Text>
              ) : (
                <Pressable onPress={() => onEdit(student)} style={styles.paid}>
                  <Text style={tuitionStatusStyle(student)}>{tuitionStatusLabel(student)}</Text>
                </Pressable>
              )}
              {readOnly ? null : (
                <Pressable onPress={() => onEdit(student)} style={styles.edit}>
                  <Text style={styles.editText}>{strings.edit}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
        {readOnly ? null : (
          <Pressable onPress={onAdd} style={styles.row}>
            <Text style={styles.add}>{strings.addRow}</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  table: { minWidth: 880, backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", marginHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "#f2f2f7", paddingVertical: 12, paddingHorizontal: 8 },
  header: { backgroundColor: "#f9f9fb", borderTopWidth: 0 },
  cell: { fontSize: 14, color: "#1c1c1e" },
  stt: { width: 48 },
  name: { width: 180 },
  nameText: { color: "#007aff" },
  school: { width: 70 },
  phone: { width: 140 },
  sessions: { width: 80 },
  attendance: { width: 130 },
  attendanceHeader: { width: 130, flexDirection: "row", alignItems: "center", gap: 6 },
  paid: { width: 96 },
  paidText: { color: "#ff3b30", fontWeight: "600" },
  prepaidText: { color: "#ff9500", fontWeight: "600" },
  partialText: { color: "#af52de", fontWeight: "600", opacity: 1 },
  unpaidText: { color: "#007aff", fontWeight: "600", opacity: 0.45 },
  edit: { width: 56 },
  editText: { color: "#007aff", fontWeight: "600" },
  add: { color: "#007aff", fontSize: 22, fontWeight: "600" },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: "#c7c7cc", alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: "#34c759", borderColor: "#34c759" },
  checkText: { color: "#c7c7cc", fontWeight: "700" },
  checkTextOn: { color: "#fff" },
  box: { width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: "#007aff", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: "#34c759", borderColor: "#34c759" },
  boxMark: { color: "#fff", fontWeight: "700", fontSize: 14, lineHeight: 16 },
});
