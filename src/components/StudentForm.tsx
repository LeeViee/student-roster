import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { formatDisplayDate, numberedAttendanceDates } from "../dates";
import { formatFeeInput, formatMoney, parseFeeInput } from "../money";
import { strings } from "../strings";
import { Student, StudentInput } from "../types";

type Props = {
  mode: "add" | "edit";
  initial?: Student;
  defaultFee?: number;
  attendanceDates: string[];
  error: string | null;
  onCancel: () => void;
  onSave: (input: StudentInput) => void;
  onAddDate: (displayDate: string) => void;
  onDeleteDate: (isoDate: string) => void;
  onDelete?: () => void;
};

export function StudentForm({
  mode,
  initial,
  defaultFee = 0,
  attendanceDates,
  error,
  onCancel,
  onSave,
  onAddDate,
  onDeleteDate,
  onDelete,
}: Props) {
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [schoolClass, setSchoolClass] = useState(initial?.schoolClass ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [feeInput, setFeeInput] = useState(
    initial ? formatMoney(initial.feePerSession) : formatMoney(defaultFee)
  );
  const [newDate, setNewDate] = useState("");
  const fee = parseFeeInput(feeInput);
  const tuition = (fee.ok ? fee.value : 0) * attendanceDates.length;
  const numberedDates = useMemo(
    () => numberedAttendanceDates(attendanceDates),
    [attendanceDates]
  );

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={onCancel}><Text style={styles.link}>{strings.cancel}</Text></Pressable>
        <Text style={styles.title}>{mode === "add" ? strings.addStudent : strings.editStudent}</Text>
        <Pressable onPress={() => onSave({ fullName, schoolClass, phone, feeInput })}>
          <Text style={styles.link}>{strings.save}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>{strings.fullName}</Text>
        <TextInput value={fullName} onChangeText={setFullName} style={styles.input} />
        <Text style={styles.label}>{strings.schoolClass}</Text>
        <TextInput value={schoolClass} onChangeText={setSchoolClass} style={styles.input} />
        <Text style={styles.label}>{strings.phone}</Text>
        <TextInput value={phone} onChangeText={setPhone} style={styles.input} />
        <Text style={styles.label}>{strings.sessions}</Text>
        <Text style={styles.readonly}>{attendanceDates.length}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>{strings.attendanceDates}</Text>
        {numberedDates.length === 0 ? <Text style={styles.muted}>{strings.noDates}</Text> : null}
        {numberedDates.map(({ stt, isoDate }) => (
          <View key={isoDate} style={styles.dateRow}>
            <View style={styles.dateLabel}>
              <Text style={styles.dateStt}>{stt}</Text>
              <Text>{formatDisplayDate(isoDate)}</Text>
            </View>
            <Pressable onPress={() => onDeleteDate(isoDate)}>
              <Text style={styles.deleteText}>Xóa</Text>
            </Pressable>
          </View>
        ))}
        <TextInput
          value={newDate}
          onChangeText={setNewDate}
          placeholder={strings.datePlaceholder}
          style={styles.input}
        />
        <Pressable
          onPress={() => {
            onAddDate(newDate);
            setNewDate("");
          }}
        >
          <Text style={styles.link}>{strings.addDate}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>{strings.fee}</Text>
        <TextInput
          value={feeInput}
          onChangeText={(text) => setFeeInput(formatFeeInput(text))}
          style={styles.input}
          placeholder="0"
          keyboardType="numeric"
        />
        <Text style={styles.tuition}>{strings.tuition} {formatMoney(tuition)}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {mode === "edit" && onDelete ? (
        <Pressable onPress={onDelete} style={styles.delete}>
          <Text style={styles.deleteText}>{strings.deleteStudent}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#f2f2f7" },
  content: { paddingTop: 56, paddingBottom: 32 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 16 },
  title: { fontSize: 17, fontWeight: "700" },
  link: { color: "#007aff", fontSize: 16 },
  card: { backgroundColor: "#fff", marginHorizontal: 16, marginBottom: 12, borderRadius: 12, padding: 14, gap: 8 },
  label: { color: "#8e8e93", fontSize: 12 },
  input: { fontSize: 16, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#f2f2f7" },
  readonly: { fontSize: 16 },
  muted: { color: "#8e8e93" },
  dateRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 },
  dateLabel: { flexDirection: "row", alignItems: "center", gap: 12 },
  dateStt: { width: 24, color: "#8e8e93", fontSize: 16 },
  tuition: { marginTop: 8, fontWeight: "700", fontSize: 16 },
  error: { color: "#ff3b30", marginHorizontal: 16 },
  delete: { backgroundColor: "#fff", marginHorizontal: 16, marginTop: 8, borderRadius: 12, padding: 14, alignItems: "center" },
  deleteText: { color: "#ff3b30", fontSize: 16, fontWeight: "600" },
});
