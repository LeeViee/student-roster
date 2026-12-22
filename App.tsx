import { useEffect, useState } from "react";
import { LoginScreen } from "./src/components/LoginScreen";
import { RosterScreen } from "./src/screens/RosterScreen";
import { loadSession } from "./src/storage";

export default function App() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<{ username: string; password: string } | null>(null);

  useEffect(() => {
    loadSession().then((saved) => {
      setSession(saved);
      setReady(true);
    });
  }, []);

  if (!ready) return null;
  if (!session) {
    return (
      <LoginScreen
        onEntered={(entered) => {
          setSession({ username: entered.username, password: entered.password });
        }}
      />
    );
  }
  return (
    <RosterScreen
      username={session.username}
      password={session.password}
      onSignOut={() => setSession(null)}
      onPasswordChange={(nextPassword) =>
        setSession((current) => (current ? { ...current, password: nextPassword } : current))
      }
    />
  );
}
