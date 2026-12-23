import { Pressable, StyleSheet, Text, View } from "react-native";
import { strings } from "../strings";

type Props = {
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  message,
  confirmLabel = strings.confirm,
  destructive = true,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.actions}>
          <Pressable onPress={onCancel}><Text style={styles.link}>{strings.cancel}</Text></Pressable>
          <Pressable onPress={onConfirm}>
            <Text style={destructive ? styles.delete : styles.confirm}>{confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: 24, zIndex: 20 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 16 },
  message: { fontSize: 16 },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  link: { color: "#007aff", fontSize: 16 },
  delete: { color: "#ff3b30", fontSize: 16, fontWeight: "600" },
  confirm: { color: "#007aff", fontSize: 16, fontWeight: "600" },
});
