import { accountFileName, ADMIN_USERNAME } from "./account";
import { parseAppData } from "./storage";
import { AppData, Result } from "./types";

const OWNER = "LeeViee";
const REPO = "student-roster-data";

export type AccountRecord = {
  username: string;
  password: string;
  data: AppData;
};

type StoredAccount = {
  record: AccountRecord;
  sha: string;
};

export type AccountSummary = {
  username: string;
  sha: string;
};

function headers(token: string): HeadersInit {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
  };
}

function contentsUrl(path = ""): string {
  return `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}?t=${Date.now()}`;
}

function encodeContent(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function decodeContent(value: string): string {
  const binary = atob(value.replace(/\n/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function parseAccount(value: unknown): AccountRecord | null {
  if (!value || typeof value !== "object") return null;
  const record = value as AccountRecord;
  const data = parseAppData(record.data);
  if (typeof record.username !== "string" || typeof record.password !== "string" || !data) {
    return null;
  }
  return { username: record.username, password: record.password, data };
}

export async function listAccounts(token: string): Promise<Result<AccountSummary[]>> {
  try {
    const response = await fetch(contentsUrl(), {
      headers: headers(token),
      cache: "no-store",
    });
    if (response.status === 404) return { ok: true, value: [] };
    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: "Mã GitHub không hợp lệ" };
    }
    if (!response.ok) return { ok: false, error: "Không tải được dữ liệu online" };
    const payload = (await response.json()) as { name?: string; type?: string; sha?: string }[];
    if (!Array.isArray(payload)) return { ok: false, error: "Không tải được dữ liệu online" };
    const accounts = payload
      .filter((item) => item.type === "file" && item.name?.endsWith(".json") && item.sha)
      .map((item) => ({
        username: item.name!.slice(0, -5).toUpperCase(),
        sha: item.sha!,
      }))
      .sort((left, right) => left.username.localeCompare(right.username));
    return { ok: true, value: accounts };
  } catch {
    return { ok: false, error: "Không kết nối được hệ thống" };
  }
}

export async function deleteAccount(
  token: string,
  username: string,
  sha: string
): Promise<Result<true>> {
  if (username === ADMIN_USERNAME) return { ok: false, error: "Không xóa được user VIET" };
  try {
    const response = await fetch(contentsUrl(accountFileName(username)), {
      method: "DELETE",
      headers: {
        ...headers(token),
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({
        message: `Delete ${username}`,
        sha,
      }),
    });
    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: "Mã GitHub không hợp lệ" };
    }
    if (response.status === 404) return { ok: true, value: true };
    if (!response.ok) return { ok: false, error: "Không xóa được user" };
    return { ok: true, value: true };
  } catch {
    return { ok: false, error: "Không kết nối được hệ thống" };
  }
}

export async function updateAccountPassword(
  token: string,
  username: string,
  password: string
): Promise<Result<true>> {
  if (!password) return { ok: false, error: "Hãy nhập mật khẩu" };
  const online = await readAccount(token, username);
  if (!online.ok) return online;
  if (!online.value) return { ok: false, error: "User chưa tồn tại" };
  return writeAccount(
    token,
    { ...online.value.record, password },
    online.value.sha
  );
}

export async function readAccount(
  token: string,
  username: string
): Promise<Result<StoredAccount | null>> {
  try {
    const response = await fetch(contentsUrl(accountFileName(username)), {
      headers: headers(token),
      cache: "no-store",
    });
    if (response.status === 404) return { ok: true, value: null };
    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: "Mã GitHub không hợp lệ" };
    }
    if (!response.ok) return { ok: false, error: "Không tải được dữ liệu online" };
    const payload = (await response.json()) as { content?: string; sha?: string };
    if (!payload.content || !payload.sha) {
      return { ok: false, error: "Không tải được dữ liệu online" };
    }
    const record = parseAccount(JSON.parse(decodeContent(payload.content)));
    if (!record) return { ok: false, error: "Dữ liệu online không hợp lệ" };
    return { ok: true, value: { record, sha: payload.sha } };
  } catch {
    return { ok: false, error: "Không kết nối được hệ thống" };
  }
}

export async function writeAccount(
  token: string,
  record: AccountRecord,
  sha?: string
): Promise<Result<true>> {
  try {
    const response = await fetch(contentsUrl(accountFileName(record.username)), {
      method: "PUT",
      headers: {
        ...headers(token),
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({
        message: `Update ${record.username}`,
        content: encodeContent(JSON.stringify(record)),
        sha,
      }),
    });
    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: "Mã GitHub không hợp lệ" };
    }
    if (!response.ok) return { ok: false, error: "Không cập nhật được dữ liệu online" };
    return { ok: true, value: true };
  } catch {
    return { ok: false, error: "Không kết nối được hệ thống" };
  }
}
