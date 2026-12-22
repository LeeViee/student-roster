import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { loginAccount } from "../login";
import { loadLastLogin } from "../storage";
import { strings } from "../strings";
import { SYNC_TOKEN } from "../syncToken";
import { AppData } from "../types";
import { AuthField } from "./AuthField";
import { CreateUserDialog } from "./CreateUserDialog";

type Props = {
  onEntered: (session: { username: string; password: string; data: AppData }) => void;
};

export function LoginScreen({ onEntered }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    loadLastLogin().then((saved) => {
      if (!saved) return;
      setUsername(saved.username);
      setPassword(saved.password);
    });
  }, []);

  async function login() {
    if (busy) return;
    setBusy(true);
    const result = await loginAccount({ username, password, token: SYNC_TOKEN });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onEntered(result.value);
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.title}>{strings.loginTitle}</Text>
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
        <Pressable style={styles.button} onPress={login}>
          <Text style={styles.buttonText}>{strings.login}</Text>
        </Pressable>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => {
            setError(null);
            setCreateOpen(true);
          }}
        >
          <Text style={styles.secondaryButtonText}>{strings.createUser}</Text>
        </Pressable>
      </View>
      {createOpen ? (
        <CreateUserDialog onCancel={() => setCreateOpen(false)} onCreated={onEntered} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f7", justifyContent: "center", padding: 24 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 8 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
  label: { color: "#8e8e93", fontSize: 12 },
  error: { color: "#ff3b30" },
  button: { backgroundColor: "#007aff", borderRadius: 10, paddingVertical: 12, alignItems: "center", marginTop: 8 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#007aff",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryButtonText: { color: "#007aff", fontSize: 16, fontWeight: "600" },
});
