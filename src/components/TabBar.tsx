import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { Tab } from "../types";

type Props = {
  tabs: Tab[];
  selectedTabId: string | null;
  onSelect: (tabId: string) => void;
  onAdd?: () => void;
  onUsers?: () => void;
  usersLabel?: string;
};

export function TabBar({ tabs, selectedTabId, onSelect, onAdd, onUsers, usersLabel }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {onUsers ? (
        <Pressable onPress={onUsers} style={styles.users}>
          <Text style={styles.usersText}>{usersLabel}</Text>
        </Pressable>
      ) : null}
      {onAdd ? (
        <Pressable onPress={onAdd} style={styles.add}>
          <Text style={styles.addText}>+</Text>
        </Pressable>
      ) : null}
      {tabs.map((tab) => {
        const selected = tab.id === selectedTabId;
        return (
          <Pressable key={tab.id} onPress={() => onSelect(tab.id)} style={[styles.tab, selected && styles.tabSelected]}>
            <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{tab.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { gap: 8, paddingHorizontal: 16, paddingBottom: 12, alignItems: "center" },
  tab: { backgroundColor: "#fff", borderColor: "#e5e5ea", borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  tabSelected: { backgroundColor: "#007aff", borderColor: "#007aff" },
  tabText: { fontSize: 15, color: "#1c1c1e" },
  tabTextSelected: { color: "#fff", fontWeight: "600" },
  add: { backgroundColor: "#fff", borderColor: "#e5e5ea", borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  addText: { color: "#007aff", fontSize: 18, fontWeight: "600" },
  users: { backgroundColor: "#fff", borderColor: "#007aff", borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  usersText: { color: "#007aff", fontSize: 15, fontWeight: "600" },
});
