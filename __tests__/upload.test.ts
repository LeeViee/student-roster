import AsyncStorage from "@react-native-async-storage/async-storage";
import { addTab, emptyAppData } from "../src/roster";
import { loadAdminPending, saveAdminPending, saveAppData } from "../src/storage";
import { uploadAllLocalData } from "../src/upload";

function encode(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

describe("upload all local data", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  test("uploads every local user account on the device", async () => {
    const viet = addTab(emptyAppData(), "Đàn máy");
    const lan = addTab(emptyAppData(), "Múa");
    if (!viet.ok || !lan.ok) throw new Error("tab setup failed");
    await saveAppData(viet.value, "VIET");
    await saveAppData(lan.value, "LAN");

    const online = {
      VIET: { username: "VIET", password: "viet-pass", data: emptyAppData(), sha: "sha-viet" },
      LAN: { username: "LAN", password: "lan-pass", data: emptyAppData(), sha: "sha-lan" },
    };

    const fetchMock = jest.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const path = String(url);
      const username = path.includes("lan.json") ? "LAN" : "VIET";
      if (init?.method === "PUT") {
        const body = JSON.parse(String(init.body));
        const decoded = new TextDecoder().decode(
          Uint8Array.from(atob(body.content), (char) => char.charCodeAt(0))
        );
        const record = JSON.parse(decoded) as {
          username: string;
          password: string;
          data: typeof viet.value;
        };
        online[username] = { ...record, sha: `${online[username].sha}-next` };
        return { ok: true, status: 200, json: async () => ({}) } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          sha: online[username].sha,
          content: encode({
            username: online[username].username,
            password: online[username].password,
            data: online[username].data,
          }),
        }),
      } as Response;
    });

    await expect(
      uploadAllLocalData({
        token: "token",
        username: "VIET",
        password: "viet-pass",
        data: viet.value,
      })
    ).resolves.toEqual({ ok: true, value: true });

    const puts = fetchMock.mock.calls.filter((call) => call[1]?.method === "PUT");
    expect(puts).toHaveLength(2);
    expect(online.LAN.data.tabs[0].name).toBe("Múa");
    expect(online.VIET.data.tabs[0].name).toBe("Đàn máy");
  });

  test("applies pending password changes and deletes on upload", async () => {
    const viet = addTab(emptyAppData(), "Đàn máy");
    if (!viet.ok) throw new Error("tab setup failed");
    await saveAppData(viet.value, "VIET");
    await saveAdminPending({ deleted: ["1"], passwords: { LAN: "NewPass" } });

    const online: Record<string, { username: string; password: string; data: typeof viet.value; sha: string }> = {
      VIET: { username: "VIET", password: "viet-pass", data: emptyAppData(), sha: "sha-viet" },
      LAN: { username: "LAN", password: "lan-pass", data: emptyAppData(), sha: "sha-lan" },
      "1": { username: "1", password: "one", data: emptyAppData(), sha: "sha-1" },
    };

    jest.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      const path = String(url);
      const username = path.includes("lan.json") ? "LAN" : path.includes("1.json") ? "1" : "VIET";
      if (init?.method === "DELETE") {
        delete online[username];
        return { ok: true, status: 200, json: async () => ({}) } as Response;
      }
      if (init?.method === "PUT") {
        const body = JSON.parse(String(init.body));
        const decoded = new TextDecoder().decode(
          Uint8Array.from(atob(body.content), (char) => char.charCodeAt(0))
        );
        const record = JSON.parse(decoded) as {
          username: string;
          password: string;
          data: typeof viet.value;
        };
        online[username] = { ...record, sha: `${online[username]?.sha ?? "sha"}-next` };
        return { ok: true, status: 200, json: async () => ({}) } as Response;
      }
      if (!online[username]) {
        return { ok: false, status: 404 } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          sha: online[username].sha,
          content: encode({
            username: online[username].username,
            password: online[username].password,
            data: online[username].data,
          }),
        }),
      } as Response;
    });

    await expect(
      uploadAllLocalData({
        token: "token",
        username: "VIET",
        password: "viet-pass",
        data: viet.value,
      })
    ).resolves.toEqual({ ok: true, value: true });

    expect(online.LAN.password).toBe("NewPass");
    expect(online["1"]).toBeUndefined();
    await expect(loadAdminPending()).resolves.toEqual({ deleted: [], passwords: {} });
  });
});
