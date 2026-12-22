import { StyleSheet, Text, View } from "react-native";
import { formatCollectedOn } from "../dates";
import { formatCommaMoney } from "../money";
import { classPayments, classSummary, paymentKindLabel } from "../roster";
import { strings } from "../strings";
import { Tab } from "../types";

type Props = {
  tab: Tab;
};

export function ClassSummary({ tab }: Props) {
  const summary = classSummary(tab);
  const payments = classPayments(tab);
  const names = new Map(tab.students.map((student) => [student.id, student.fullName]));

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
        <Text style={styles.totalLabel}>{strings.classTuition}</Text>
        <Text style={styles.totalValue}>{formatCommaMoney(summary.tuition)}</Text>
      </View>
      {summary.hasUnpaidStudents ? (
        <Text style={styles.warning}>{strings.unpaidWarning}</Text>
      ) : null}
      <View style={styles.grid}>
        <View style={[styles.gridRow, styles.gridHeader]}>
          <Text style={[styles.gridCell, styles.nameCell]}>{strings.fullName}</Text>
          <Text style={[styles.gridCell, styles.dateCell]}>{strings.collectedOn}</Text>
          <Text style={[styles.gridCell, styles.kindCell]}>{strings.paymentKind}</Text>
          <Text style={[styles.gridCell, styles.amountCell]}>{strings.collectedAmount}</Text>
        </View>
        {payments.length === 0 ? (
          <Text style={styles.empty}>{strings.noPayments}</Text>
        ) : (
          payments.map((payment) => (
            <View key={payment.id} style={styles.gridRow}>
              <Text style={[styles.gridCell, styles.nameCell]}>
                {names.get(payment.studentId) ?? ""}
              </Text>
              <Text style={[styles.gridCell, styles.dateCell]}>
                {formatCollectedOn(payment.collectedOn)}
              </Text>
              <Text style={[styles.gridCell, styles.kindCell]}>
                {paymentKindLabel(payment)}
              </Text>
              <Text style={[styles.gridCell, styles.amountCell]}>
                {formatCommaMoney(payment.amount)}
              </Text>
            </View>
          ))
        )}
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
  totalLabel: { fontSize: 16, fontWeight: "700" },
  totalValue: { fontSize: 16, fontWeight: "700" },
  warning: { color: "#ff3b30", fontSize: 14, fontWeight: "600" },
  grid: { marginTop: 4, borderTopWidth: 1, borderTopColor: "#f2f2f7", paddingTop: 8, gap: 6 },
  gridRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  gridHeader: { paddingBottom: 4 },
  gridCell: { fontSize: 13, color: "#1c1c1e" },
  nameCell: { flex: 1.4 },
  dateCell: { width: 148 },
  kindCell: { width: 92 },
  amountCell: { width: 78, textAlign: "right", fontWeight: "600" },
  empty: { color: "#8e8e93", fontSize: 13, paddingVertical: 4 },
});
