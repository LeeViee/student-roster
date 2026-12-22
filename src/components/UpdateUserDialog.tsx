import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { strings } from "../strings";
import { AuthField } from "./AuthField";

type Props = {
  username: string;
  error: string | null;
  onCancel: () => void;
  onSave: (password: string) => void;
};

export function UpdateUserDialog({ username, error, onCancel, onSave }: Props) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>{strings.updateUser}</Text>
        <Text style={styles.label}>{strings.username}</Text>
        <Text style={styles.username}>{username}</Text>
        <Text style={styles.label}>{strings.password}</Text>
        <AuthField
          icon="key"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          trailing={{
            label: showPassword ? "🙈" : "👁",
            onPress: () => setShowPassword((current) => !current),
          }}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <Pressable onPress={onCancel}>
            <Text style={styles.link}>{strings.cancel}</Text>
          </Pressable>
          <Pressable onPress={() => onSave(password)}>
            <Text style={styles.confirm}>{strings.confirmLogin}</Text>
          </Pressable>
        </View>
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
    zIndex: 20,
  },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 8 },
  title: { fontSize: 17, fontWeight: "700", marginBottom: 4 },
  label: { color: "#8e8e93", fontSize: 12 },
  username: { fontSize: 16, fontWeight: "600" },
  error: { color: "#ff3b30" },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  link: { color: "#007aff", fontSize: 16 },
  confirm: { color: "#007aff", fontSize: 16, fontWeight: "600" },
});
