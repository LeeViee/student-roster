import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { normalizeGithubToken, shouldShowGithubTokenField } from "../githubToken";
import { loginAccount } from "../login";
import { loadGithubToken, loadLastLogin, saveGithubToken } from "../storage";
import { strings } from "../strings";
import { AppData } from "../types";
import { AuthField } from "./AuthField";
import { CreateUserDialog } from "./CreateUserDialog";

type Props = {
  onEntered: (session: { username: string; password: string; data: AppData }) => void;
};

export function LoginScreen({ onEntered }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [savedToken, setSavedToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [tokenReady, setTokenReady] = useState(false);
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
    loadGithubToken().then((saved) => {
      setSavedToken(saved);
      setToken("");
      setShowToken(shouldShowGithubTokenField(saved));
      setTokenReady(true);
    });
  }, []);

  async function confirmToken() {
    const next = normalizeGithubToken(token);
    if (!next) {
      setError("Hãy nhập mã GitHub");
      return;
    }
    await saveGithubToken(next);
    setSavedToken(next);
    setToken("");
    setShowToken(false);
    setError(null);
  }

  function requireSavedToken(): string | null {
    if (!savedToken.trim()) {
      setError("Hãy nhập mã GitHub");
      setShowToken(true);
      return null;
    }
    return savedToken;
  }

  async function login() {
    if (busy) return;
    const current = requireSavedToken();
    if (!current) return;
    setBusy(true);
    const result = await loginAccount({ username, password, token: current });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      if (result.error === "Mã GitHub không hợp lệ") {
        setSavedToken("");
        setShowToken(true);
      }
      return;
    }
    onEntered(result.value);
  }

  if (!tokenReady) return null;

  return (
    <View style={styles.screen}>
      <View style={styles.stack}>
        {showToken ? (
          <View style={styles.tokenBlock}>
            <View style={styles.tokenRow}>
              <View style={styles.tokenField}>
                <AuthField
                  icon="key"
                  value={token}
                  onChangeText={setToken}
                  secureTextEntry
                  placeholder={strings.githubToken}
                />
              </View>
              <Pressable style={styles.tokenConfirm} onPress={confirmToken}>
                <Text style={styles.secondaryButtonText}>{strings.confirmLogin}</Text>
              </Pressable>
            </View>
            {error === "Hãy nhập mã GitHub" ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        ) : null}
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
          {error && error !== "Hãy nhập mã GitHub" ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={styles.button} onPress={login}>
            <Text style={styles.buttonText}>{strings.login}</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => {
              if (!requireSavedToken()) return;
              setError(null);
              setCreateOpen(true);
            }}
          >
            <Text style={styles.secondaryButtonText}>{strings.createUser}</Text>
          </Pressable>
        </View>
      </View>
      {createOpen ? (
        <CreateUserDialog
          token={savedToken}
          onCancel={() => setCreateOpen(false)}
          onCreated={onEntered}
          onInvalidToken={() => {
            setSavedToken("");
            setShowToken(true);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f7", justifyContent: "center", padding: 24 },
  stack: { gap: 12 },
  tokenBlock: { gap: 6 },
  tokenRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tokenField: { flex: 1 },
  tokenConfirm: {
    borderWidth: 1,
    borderColor: "#007aff",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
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
