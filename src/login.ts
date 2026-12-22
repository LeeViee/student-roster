import { normalizeUsername, passwordsMatch } from "./account";
import { readAccount, writeAccount } from "./cloud";
import { emptyAppData } from "./roster";
import {
  hasLocalAppData,
  loadAppData,
  saveAppData,
  saveGithubToken,
  saveLastLogin,
  saveSession,
} from "./storage";
import { AppData, Result } from "./types";

type AccountInput = {
  username: string;
  password: string;
  token: string;
};

type EnteredAccount = {
  username: string;
  password: string;
  data: AppData;
};

function validateAccountInput(
  input: AccountInput
): Result<{ username: string; password: string; token: string }> {
  const username = normalizeUsername(input.username);
  if (!username) return { ok: false, error: "Tên user không hợp lệ" };
  if (!input.password) return { ok: false, error: "Hãy nhập mật khẩu" };
  const token = input.token.trim();
  if (!token) return { ok: false, error: "Chưa có mã đồng bộ" };
  return { ok: true, value: { username, password: input.password, token } };
}

async function finishEnter(
  username: string,
  password: string,
  token: string,
  data: AppData
): Promise<Result<EnteredAccount>> {
  await saveGithubToken(token);
  await saveSession({ username, password });
  await saveLastLogin({ username, password });
  await saveAppData(data, username);
  return { ok: true, value: { username, password, data } };
}

export async function loginAccount(input: AccountInput): Promise<Result<EnteredAccount>> {
  const parsed = validateAccountInput(input);
  if (!parsed.ok) return parsed;
  const { username, password, token } = parsed.value;

  const online = await readAccount(token, username);
  if (!online.ok) return online;
  if (!online.value) return { ok: false, error: "User chưa tồn tại" };
  if (!passwordsMatch(online.value.record.password, password)) {
    return { ok: false, error: "Sai mật khẩu" };
  }

  const localExists = await hasLocalAppData(username);
  const data = localExists ? await loadAppData(username) : online.value.record.data;
  return finishEnter(username, password, token, data);
}

export async function createAccount(input: AccountInput): Promise<Result<EnteredAccount>> {
  const parsed = validateAccountInput(input);
  if (!parsed.ok) return parsed;
  const { username, password, token } = parsed.value;

  const online = await readAccount(token, username);
  if (!online.ok) return online;
  if (online.value) return { ok: false, error: "User đã tồn tại" };

  const data = emptyAppData();
  const created = await writeAccount(token, { username, password, data });
  if (!created.ok) return created;
  return finishEnter(username, password, token, data);
}
