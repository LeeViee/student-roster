import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { ADMIN_USERNAME } from "../account";
import { AccountSummary, listAccounts } from "../cloud";
import { loadAdminPending, loadGithubToken, saveAdminPending } from "../storage";
import { strings } from "../strings";
import { ConfirmDialog } from "./ConfirmDialog";
import { UpdateUserDialog } from "./UpdateUserDialog";

type Props = {
  onMessage: (message: string) => void;
  onClose: () => void;
};

function visibleUsers(users: AccountSummary[], deleted: string[]): AccountSummary[] {
  return users.filter((user) => !deleted.includes(user.username));
}

export function UserAdmin({ onMessage, onClose }: Props) {
  const [users, setUsers] = useState<AccountSummary[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AccountSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadGithubToken(), loadAdminPending()]).then(async ([token, pending]) => {
      const result = await listAccounts(token);
      if (cancelled) return;
      if (!result.ok) {
        onMessage(result.error);
        return;
      }
      setUsers(visibleUsers(result.value, pending.deleted));
    });
    return () => {
      cancelled = true;
    };
  }, [onMessage]);

  return (
    <View style={styles.overlay}>
      <View style={styles.wrap}>
        <View style={styles.header}>
          <Text style={styles.title}>{strings.userList}</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.close}>{strings.close}</Text>
          </Pressable>
        </View>
        {users.map((user) => (
          <View key={user.username} style={styles.row}>
            <Text style={styles.name}>{user.username}</Text>
            <View style={styles.actions}>
              <Pressable
                style={styles.action}
                onPress={() => {
                  setError(null);
                  setEditing(user.username);
                }}
              >
                <Text style={styles.actionText}>{strings.updateUser}</Text>
              </Pressable>
              {user.username === ADMIN_USERNAME ? null : (
                <Pressable style={[styles.action, styles.delete]} onPress={() => setDeleting(user)}>
                  <Text style={styles.deleteText}>{strings.deleteUser}</Text>
                </Pressable>
              )}
            </View>
          </View>
        ))}
        <Modal transparent visible={Boolean(editing)} animationType="fade">
          {editing ? (
            <UpdateUserDialog
              username={editing}
              error={error}
              onCancel={() => {
                setEditing(null);
                setError(null);
              }}
              onSave={async (password) => {
                if (!password) {
                  setError("Hãy nhập mật khẩu");
                  return;
                }
                const pending = await loadAdminPending();
                pending.passwords[editing] = password;
                await saveAdminPending(pending);
                setEditing(null);
                setError(null);
                onMessage(strings.userUpdated);
              }}
            />
          ) : null}
        </Modal>
      </View>
      {deleting ? (
        <ConfirmDialog
          message={`${strings.confirmDeleteUser} ${deleting.username}?`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const target = deleting;
            setDeleting(null);
            if (target.username === ADMIN_USERNAME) {
              onMessage("Không xóa được user VIET");
              return;
            }
            const pending = await loadAdminPending();
            if (!pending.deleted.includes(target.username)) {
              pending.deleted.push(target.username);
            }
            delete pending.passwords[target.username];
            await saveAdminPending(pending);
            setUsers((current) => current.filter((user) => user.username !== target.username));
            onMessage(strings.userDeleted);
          }}
        />
      ) : null}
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

  wrap: { backgroundColor: "#f2f2f7", borderRadius: 12, padding: 16, gap: 8 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700" },
  close: { color: "#007aff", fontSize: 16 },
  row: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: { fontSize: 16, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 8 },
  action: {
    borderWidth: 1,
    borderColor: "#007aff",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionText: { color: "#007aff", fontSize: 14, fontWeight: "600" },
  delete: { borderColor: "#ff3b30" },
  deleteText: { color: "#ff3b30", fontSize: 14, fontWeight: "600" },
});
