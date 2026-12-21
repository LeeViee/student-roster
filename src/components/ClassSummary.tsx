import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { formatClassFeeInput, formatCommaMoney, parseClassFeeInput } from "../money";
import { classSummary } from "../roster";
import { strings } from "../strings";
import { Tab } from "../types";

type Props = {
  tab: Tab;
  readOnly?: boolean;
  onChangeFee: (feePerSession: number | null) => void;
};

export function ClassSummary({ tab, readOnly = false, onChangeFee }: Props) {
  const summary = classSummary(tab);
  const [feeInput, setFeeInput] = useState(
    tab.feePerSession == null ? "" : formatCommaMoney(tab.feePerSession)
  );

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.label}>{strings.totalStudents}</Text>
        <Text style={styles.value}>{summary.studentCount}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{strings.totalTeachingSessions}</Text>
        <Text style={styles.value}>{summary.teachingSessions}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{strings.totalAttendanceSessions}</Text>
        <Text style={styles.value}>{summary.attendanceSessions}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{strings.classFee}</Text>
        {readOnly ? (
          <Text style={styles.value}>
            {tab.feePerSession == null ? "" : formatCommaMoney(tab.feePerSession)}
          </Text>
        ) : (
          <TextInput
            value={feeInput}
            onChangeText={(text) => {
              const formatted = formatClassFeeInput(text);
              setFeeInput(formatted);
              const parsed = parseClassFeeInput(formatted);
              if (parsed.ok) onChangeFee(parsed.value);
            }}
            placeholder=""
            keyboardType="numeric"
            style={styles.input}
          />
        )}
      </View>
      <View style={styles.row}>
        <Text style={styles.totalLabel}>{strings.classTuition}</Text>
        <Text style={styles.totalValue}>{formatCommaMoney(summary.tuition)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 16,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  label: { color: "#8e8e93", fontSize: 14, flex: 1 },
  value: { fontSize: 16, fontWeight: "600" },
  input: {
    minWidth: 120,
    fontSize: 16,
    textAlign: "right",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#f2f2f7",
  },
  totalLabel: { fontSize: 16, fontWeight: "700" },
  totalValue: { fontSize: 16, fontWeight: "700" },
});
