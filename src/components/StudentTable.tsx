import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { isPresentOn, sessionCount, studentsWithStt } from "../roster";
import { strings } from "../strings";
import { Student } from "../types";

type Props = {
  students: Student[];
  today: string;
  readOnly?: boolean;
  onToggleAttendance: (student: Student) => void;
  onEdit: (student: Student) => void;
  onAdd: () => void;
};

export function StudentTable({
  students,
  today,
  readOnly = false,
  onToggleAttendance,
  onEdit,
  onAdd,
}: Props) {
  const rows = studentsWithStt(students);
  return (
    <ScrollView horizontal>
      <View style={styles.table}>
        <View style={[styles.row, styles.header]}>
          <Text style={[styles.cell, styles.stt]}>{strings.stt}</Text>
          <Text style={[styles.cell, styles.name]}>{strings.fullName}</Text>
          <Text style={[styles.cell, styles.school]}>{strings.schoolClass}</Text>
          <Text style={[styles.cell, styles.phone]}>{strings.phone}</Text>
          <Text style={[styles.cell, styles.sessions]}>{strings.sessions}</Text>
          <Text style={[styles.cell, styles.attendance]}>{strings.attendance}</Text>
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
              <Text style={[styles.cell, styles.name]}>{student.fullName}</Text>
              <Text style={[styles.cell, styles.school]}>{student.schoolClass}</Text>
              <Text style={[styles.cell, styles.phone]}>{student.phone}</Text>
              <Text style={[styles.cell, styles.sessions]}>{sessionCount(student)}</Text>
              {readOnly ? (
                <View style={styles.attendance}>{check}</View>
              ) : (
                <Pressable onPress={() => onToggleAttendance(student)} style={styles.attendance}>
                  {check}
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
  table: { minWidth: 760, backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", marginHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "#f2f2f7", paddingVertical: 12, paddingHorizontal: 8 },
  header: { backgroundColor: "#f9f9fb", borderTopWidth: 0 },
  cell: { fontSize: 14, color: "#1c1c1e" },
  stt: { width: 48 },
  name: { width: 180 },
  school: { width: 70 },
  phone: { width: 140 },
  sessions: { width: 80 },
  attendance: { width: 90 },
  edit: { width: 56 },
  editText: { color: "#007aff", fontWeight: "600" },
  add: { color: "#007aff", fontSize: 22, fontWeight: "600" },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: "#c7c7cc", alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: "#34c759", borderColor: "#34c759" },
  checkText: { color: "#c7c7cc", fontWeight: "700" },
  checkTextOn: { color: "#fff" },
});
