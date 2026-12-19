import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { strings } from "../strings";

type Props = {
  title: string;
  initial?: string;
  error: string | null;
  onCancel: () => void;
  onSave: (name: string) => void;
};

export function NamePrompt({ title, initial, error, onCancel, onSave }: Props) {
  const [name, setName] = useState(initial ?? "");
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <TextInput value={name} onChangeText={setName} placeholder={strings.tabName} style={styles.input} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <Pressable onPress={onCancel}><Text style={styles.link}>{strings.cancel}</Text></Pressable>
          <Pressable onPress={() => onSave(name)}><Text style={styles.link}>{strings.save}</Text></Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: 24, zIndex: 20 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 12 },
  title: { fontSize: 17, fontWeight: "700" },
  input: { borderWidth: 1, borderColor: "#e5e5ea", borderRadius: 8, padding: 10, fontSize: 16 },
  error: { color: "#ff3b30" },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  link: { color: "#007aff", fontSize: 16 },
});
