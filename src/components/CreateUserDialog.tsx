import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { createAccount } from "../login";
import { strings } from "../strings";
import { AppData } from "../types";
import { AuthField } from "./AuthField";

type Props = {
  token: string;
  onCancel: () => void;
  onCreated: (session: { username: string; password: string; data: AppData }) => void;
  onInvalidToken: () => void;
};

export function CreateUserDialog({ token, onCancel, onCreated, onInvalidToken }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    const result = await createAccount({ username, password, token });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      if (result.error === "Mã GitHub không hợp lệ") onInvalidToken();
      return;
    }
    onCreated(result.value);
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>{strings.createUser}</Text>
        <Text style={styles.label}>{strings.username}</Text>
        <AuthField
          icon="user"
          value={username}
          onChangeText={(value) => setUsername(value.toUpperCase())}
          autoCapitalize="characters"
        />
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
          <Pressable onPress={confirm}>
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
  error: { color: "#ff3b30" },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  link: { color: "#007aff", fontSize: 16 },
  confirm: { color: "#007aff", fontSize: 16, fontWeight: "600" },
});
