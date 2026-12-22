import { ADMIN_USERNAME } from "./account";
import { deleteAccount, readAccount, updateAccountPassword, writeAccount } from "./cloud";
import {
  listLocalUsernames,
  loadAdminPending,
  loadAppData,
  removeAppData,
  saveAdminPending,
  saveLastLogin,
  saveSession,
} from "./storage";
import { AppData, Result } from "./types";

async function verifyUploaded(
  token: string,
  username: string,
  data: AppData,
  password?: string
): Promise<Result<true>> {
  const verified = await readAccount(token, username);
  if (!verified.ok) return verified;
  if (!verified.value) return { ok: false, error: "Không cập nhật được dữ liệu online" };
  if (JSON.stringify(verified.value.record.data) !== JSON.stringify(data)) {
    return { ok: false, error: "Không cập nhật được dữ liệu online" };
  }
  if (password && verified.value.record.password !== password) {
    return { ok: false, error: "Không cập nhật được dữ liệu online" };
  }
  return { ok: true, value: true };
}

async function deleteOnlineUser(token: string, username: string): Promise<Result<true>> {
  const online = await readAccount(token, username);
  if (!online.ok) return online;
  if (!online.value) {
    await removeAppData(username);
    return { ok: true, value: true };
  }

  let deleted = await deleteAccount(token, username, online.value.sha);
  if (!deleted.ok) {
    const fresh = await readAccount(token, username);
    if (!fresh.ok) return fresh;
    if (!fresh.value) {
      await removeAppData(username);
      return { ok: true, value: true };
    }
    deleted = await deleteAccount(token, username, fresh.value.sha);
    if (!deleted.ok) return deleted;
  }

  const verified = await readAccount(token, username);
  if (!verified.ok) return verified;
  if (verified.value) return { ok: false, error: "Không xóa được user" };
  await removeAppData(username);
  return { ok: true, value: true };
}

export async function uploadAllLocalData(input: {
  token: string;
  username: string;
  password: string;
  data: AppData;
}): Promise<Result<true>> {
  const pending = await loadAdminPending();
  const deleted = new Set(pending.deleted.filter((name) => name !== ADMIN_USERNAME));
  const names = new Set(await listLocalUsernames());
  names.add(input.username);
  const uploaded = new Set<string>();

  for (const name of [...names].sort((left, right) => left.localeCompare(right))) {
    if (deleted.has(name)) continue;

    const local = name === input.username ? input.data : await loadAppData(name);
    const online = await readAccount(input.token, name);
    if (!online.ok) return online;

    if (!online.value) {
      if (name !== input.username) continue;
      const created = await writeAccount(input.token, {
        username: name,
        password: pending.passwords[name] ?? input.password,
        data: local,
      });
      if (!created.ok) return created;
    } else {
      const password =
        pending.passwords[name] ??
        (name === input.username ? input.password : online.value.record.password);
      const saved = await writeAccount(
        input.token,
        { username: name, password, data: local },
        online.value.sha
      );
      if (!saved.ok) return saved;
    }

    const verified = await verifyUploaded(
      input.token,
      name,
      local,
      pending.passwords[name]
    );
    if (!verified.ok) return verified;
    uploaded.add(name);
  }

  for (const [name, password] of Object.entries(pending.passwords)) {
    if (deleted.has(name) || uploaded.has(name)) continue;
    const updated = await updateAccountPassword(input.token, name, password);
    if (!updated.ok) return updated;
    const verified = await readAccount(input.token, name);
    if (!verified.ok) return verified;
    if (!verified.value || verified.value.record.password !== password) {
      return { ok: false, error: "Không cập nhật được dữ liệu online" };
    }
  }

  for (const name of [...deleted].sort((left, right) => left.localeCompare(right))) {
    const removed = await deleteOnlineUser(input.token, name);
    if (!removed.ok) return removed;
  }

  await saveAdminPending({ deleted: [], passwords: {} });

  const nextPassword = pending.passwords[input.username] ?? input.password;
  if (nextPassword !== input.password) {
    await saveSession({ username: input.username, password: nextPassword });
    await saveLastLogin({ username: input.username, password: nextPassword });
  }

  return { ok: true, value: true };
}
