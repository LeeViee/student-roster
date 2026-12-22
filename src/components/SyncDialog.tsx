import { Pressable, StyleSheet, Text, View } from "react-native";
import { strings } from "../strings";

type Props = {
  confirming: boolean;
  error: string | null;
  onCancel: () => void;
  onAskConfirm: () => void;
  onConfirm: () => void;
};

export function SyncDialog({ confirming, error, onCancel, onAskConfirm, onConfirm }: Props) {
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>{strings.appTitle}</Text>
        {confirming ? <Text style={styles.message}>{strings.confirmSyncDown}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable onPress={confirming ? onConfirm : onAskConfirm} style={styles.button}>
          <Text style={styles.buttonText}>{strings.syncFromSystem}</Text>
        </Pressable>
        <Pressable onPress={onCancel}>
          <Text style={styles.link}>{strings.cancel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 24,
    zIndex: 30,
  },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 12 },
  title: { fontSize: 17, fontWeight: "700" },
  message: { fontSize: 16 },
  error: { color: "#ff3b30" },
  button: { backgroundColor: "#007aff", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  link: { color: "#007aff", fontSize: 16, textAlign: "center" },
});
