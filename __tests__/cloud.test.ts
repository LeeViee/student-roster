import { deleteAccount, listAccounts, updateAccountPassword } from "../src/cloud";
import { emptyAppData } from "../src/roster";

function encode(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

describe("accounts online", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test("lists user files on the system", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        { name: "viet.json", type: "file", sha: "sha-viet" },
        { name: "lan.json", type: "file", sha: "sha-lan" },
        { name: "README.md", type: "file", sha: "sha-readme" },
      ],
    } as Response);

    await expect(listAccounts("token")).resolves.toEqual({
      ok: true,
      value: [
        { username: "LAN", sha: "sha-lan" },
        { username: "VIET", sha: "sha-viet" },
      ],
    });
  });

  test("asks GitHub for a fresh user list", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    } as Response);

    await listAccounts("token");
    expect(fetchMock.mock.calls[0][1]?.cache).toBe("no-store");
    expect(String(fetchMock.mock.calls[0][0])).toContain("t=");
  });

  test("deletes a user file", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);

    await expect(deleteAccount("token", "LAN", "sha-lan")).resolves.toEqual({
      ok: true,
      value: true,
    });
    expect(fetchMock.mock.calls[0][1]?.method).toBe("DELETE");
    expect(String(fetchMock.mock.calls[0][0])).toContain("lan.json");
    expect(fetchMock.mock.calls[0][1]?.cache).toBe("no-store");
  });

  test("does not delete VIET", async () => {
    const fetchMock = jest.spyOn(globalThis, "fetch");
    await expect(deleteAccount("token", "VIET", "sha-viet")).resolves.toEqual({
      ok: false,
      error: "Không xóa được user VIET",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("updates a user password and keeps class data", async () => {
    const data = emptyAppData();
    const fetchMock = jest.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      if (init?.method === "PUT") {
        return { ok: true, status: 200, json: async () => ({}) } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          sha: "sha-lan",
          content: encode({ username: "LAN", password: "old", data }),
        }),
      } as Response;
    });

    await expect(updateAccountPassword("token", "LAN", "NewPass")).resolves.toEqual({
      ok: true,
      value: true,
    });
    const putBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    const decoded = new TextDecoder().decode(
      Uint8Array.from(atob(putBody.content), (char) => char.charCodeAt(0))
    );
    expect(JSON.parse(decoded)).toEqual({
      username: "LAN",
      password: "NewPass",
      data,
    });
  });
});
