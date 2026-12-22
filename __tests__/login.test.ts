import AsyncStorage from "@react-native-async-storage/async-storage";
import { addTab, emptyAppData } from "../src/roster";
import { createAccount, loginAccount } from "../src/login";
import { loadAppData, loadGithubToken, loadLastLogin, loadSession, saveAppData } from "../src/storage";

function encode(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function isWrite(init?: RequestInit): boolean {
  return init?.method === "PUT";
}

function accountResponse(username: string, password: string, data = emptyAppData()) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      sha: "abc",
      content: encode({ username, password, data }),
    }),
  } as Response;
}

describe("login", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  test("rejects a wrong password", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue(accountResponse("VIET", "secret"));

    await expect(
      loginAccount({ username: "viet", password: "nope", token: "token" })
    ).resolves.toEqual({ ok: false, error: "Sai mật khẩu" });
  });

  test("rejects a password that differs only by letter case", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue(accountResponse("VIET", "Secret"));

    await expect(
      loginAccount({ username: "viet", password: "secret", token: "token" })
    ).resolves.toEqual({ ok: false, error: "Sai mật khẩu" });
  });

  test("keeps local data when the device already has this account", async () => {
    const created = addTab(emptyAppData(), "Đàn máy");
    if (!created.ok) throw new Error("tab setup failed");
    await saveAppData(created.value, "VIET");

    jest.spyOn(globalThis, "fetch").mockResolvedValue(accountResponse("VIET", "secret"));

    const result = await loginAccount({
      username: "viet",
      password: "secret",
      token: "token",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.data.tabs[0].name).toBe("Đàn máy");
    await expect(loadSession()).resolves.toEqual({ username: "VIET", password: "secret" });
    await expect(loadLastLogin()).resolves.toEqual({ username: "VIET", password: "secret" });
    await expect(loadGithubToken()).resolves.toBe("token");
    await expect(loadAppData("VIET")).resolves.toEqual(created.value);
  });

  test("rejects an unknown username without creating an account", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 404,
    } as Response);

    await expect(
      loginAccount({ username: "viet", password: "secret", token: "token" })
    ).resolves.toEqual({ ok: false, error: "User chưa tồn tại" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(isWrite(fetchMock.mock.calls[0][1])).toBe(false);
  });

  test("downloads online data when the device has no local data for that user", async () => {
    const online = addTab(emptyAppData(), "Múa");
    if (!online.ok) throw new Error("tab setup failed");
    jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(accountResponse("VIET", "secret", online.value));

    const result = await loginAccount({
      username: "viet",
      password: "secret",
      token: "token",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.data.tabs[0].name).toBe("Múa");
  });

  test("rejects creating a username that already exists", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(accountResponse("VIET", "secret"));

    await expect(
      createAccount({ username: "viet", password: "secret", token: "token" })
    ).resolves.toEqual({ ok: false, error: "User đã tồn tại" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("creates a new user with empty class data", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (!isWrite(init)) {
        return { ok: false, status: 404 } as Response;
      }
      return { ok: true, status: 201, json: async () => ({}) } as Response;
    });

    const result = await createAccount({
      username: "viet",
      password: "secret",
      token: "token",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.data).toEqual(emptyAppData());
    await expect(loadAppData("VIET")).resolves.toEqual(emptyAppData());
    await expect(loadSession()).resolves.toEqual({ username: "VIET", password: "secret" });
    await expect(loadLastLogin()).resolves.toEqual({ username: "VIET", password: "secret" });
    await expect(loadGithubToken()).resolves.toBe("token");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const putBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    const decoded = new TextDecoder().decode(
      Uint8Array.from(atob(putBody.content), (char) => char.charCodeAt(0))
    );
    expect(JSON.parse(decoded)).toEqual({
      username: "VIET",
      password: "secret",
      data: emptyAppData(),
    });
  });

  test("does not copy existing local class data when creating a user", async () => {
    const created = addTab(emptyAppData(), "Đàn máy");
    if (!created.ok) throw new Error("tab setup failed");
    await saveAppData(created.value);

    jest.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (!isWrite(init)) {
        return { ok: false, status: 404 } as Response;
      }
      return { ok: true, status: 201, json: async () => ({}) } as Response;
    });

    const result = await createAccount({
      username: "viet",
      password: "secret",
      token: "token",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.data).toEqual(emptyAppData());
    await expect(loadAppData("VIET")).resolves.toEqual(emptyAppData());
  });
});
