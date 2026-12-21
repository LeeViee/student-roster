import { Pressable, StyleSheet, Text, View } from "react-native";
import { strings } from "../strings";
import { Tab } from "../types";

type Props = {
  tabs: Tab[];
  selectedTabId: string | null;
  onSelect: (tabId: string) => void;
};

export function HistoryList({ tabs, selectedTabId, onSelect }: Props) {
  if (tabs.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{strings.history}</Text>
      <View style={styles.list}>
        {tabs.map((tab, index) => {
          const selected = tab.id === selectedTabId;
          return (
            <Pressable
              key={tab.id}
              onPress={() => onSelect(tab.id)}
              style={[styles.row, index > 0 && styles.rowBorder, selected && styles.rowSelected]}
            >
              <Text style={[styles.name, selected && styles.nameSelected]}>{tab.name}</Text>
              <Text style={[styles.meta, selected && styles.metaSelected]}>
                {tab.students.length} {strings.historyStudents}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: 16, marginTop: 8, marginBottom: 24 },
  label: { color: "#8e8e93", fontSize: 13, fontWeight: "600", marginBottom: 8 },
  list: { backgroundColor: "#fff", borderRadius: 12, overflow: "hidden" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: "#f2f2f7" },
  rowSelected: { backgroundColor: "#007aff" },
  name: { fontSize: 16, color: "#1c1c1e", flex: 1 },
  nameSelected: { color: "#fff", fontWeight: "600" },
  meta: { fontSize: 13, color: "#8e8e93" },
  metaSelected: { color: "#d6e8ff" },
});
