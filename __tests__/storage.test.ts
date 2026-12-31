import AsyncStorage from "@react-native-async-storage/async-storage";
import { addTab, emptyAppData } from "../src/roster";
import {
  clearSession,
  listLocalUsernames,
  loadAdminPending,
  loadAppData,
  loadGithubToken,
  loadLastLogin,
  loadSession,
  saveAdminPending,
  saveAppData,
  saveGithubToken,
  saveLastLogin,
  saveSession,
  STORAGE_KEY,
} from "../src/storage";

describe("storage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test("returns empty tabs when nothing is stored", async () => {
    await expect(loadAppData()).resolves.toEqual({ tabs: [], history: [] });
  });

  test("returns no last login when nothing is stored", async () => {
    await expect(loadLastLogin()).resolves.toBeNull();
  });

  test("returns an empty GitHub token when nothing is stored", async () => {
    await expect(loadGithubToken()).resolves.toBe("");
  });

  test("saves and reloads the GitHub token", async () => {
    await saveGithubToken("  local-token  ");
    await expect(loadGithubToken()).resolves.toBe("local-token");
  });

  test("saves and reloads the last login username and password", async () => {
    await saveLastLogin({ username: "VIET", password: "AbC" });
    await expect(loadLastLogin()).resolves.toEqual({ username: "VIET", password: "AbC" });
  });

  test("returns empty admin changes when nothing is stored", async () => {
    await expect(loadAdminPending()).resolves.toEqual({ deleted: [], passwords: {} });
  });

  test("saves pending user deletes and password changes", async () => {
    await saveAdminPending({ deleted: ["1"], passwords: { LAN: "NewPass" } });
    await expect(loadAdminPending()).resolves.toEqual({
      deleted: ["1"],
      passwords: { LAN: "NewPass" },
    });
  });

  test("lists usernames that have local class data", async () => {
    await saveAppData(emptyAppData(), "VIET");
    await saveAppData(emptyAppData(), "LAN");
    await expect(listLocalUsernames()).resolves.toEqual(["LAN", "VIET"]);
  });

  test("sign out clears the session and keeps the last login", async () => {
    await saveSession({ username: "LAN", password: "secret" });
    await saveLastLogin({ username: "LAN", password: "secret" });
    await clearSession();
    await expect(loadSession()).resolves.toBeNull();
    await expect(loadLastLogin()).resolves.toEqual({ username: "LAN", password: "secret" });
  });

  test("returns empty tabs when stored data is unreadable", async () => {
    await AsyncStorage.setItem(STORAGE_KEY, "{not-json");
    await expect(loadAppData()).resolves.toEqual({ tabs: [], history: [] });
  });

  test("saves and reloads app data", async () => {
    const created = addTab(emptyAppData(), "Đàn 1");
    if (!created.ok) throw new Error("tab setup failed");
    await saveAppData(created.value);
    await expect(loadAppData()).resolves.toEqual(created.value);
  });

  test("loads older tabs without a class fee as null", async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tabs: [{ id: "tab-1", name: "Đàn 1", students: [] }],
      })
    );
    await expect(loadAppData()).resolves.toEqual({
      tabs: [{ id: "tab-1", name: "Đàn 1", students: [], feePerSession: null, payments: [] }],
      history: [],
    });
  });

  test("loads older students without paid dates as unpaid", async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tabs: [
          {
            id: "tab-1",
            name: "Đàn 1",
            students: [
              {
                id: "student-1",
                fullName: "Nguyễn Minh Anh",
                schoolClass: "5A1",
                phone: "0901234567",
                feePerSession: 50000,
                attendanceDates: ["2026-12-22"],
              },
            ],
          },
        ],
      })
    );
    await expect(loadAppData()).resolves.toEqual({
      tabs: [
        {
          id: "tab-1",
          name: "Đàn 1",
          feePerSession: null,
          payments: [],
          students: [
            {
              id: "student-1",
              fullName: "Nguyễn Minh Anh",
              schoolClass: "5A1",
              phone: "0901234567",
              feePerSession: 50000,
              attendanceDates: ["2026-12-22"],
              paidDates: [],
              prepaidSessions: 0,
            },
          ],
        },
      ],
      history: [],
    });
  });

  test("loads stored history classes", async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tabs: [{ id: "tab-2", name: "Đàn tháng 2", students: [] }],
        history: [{ id: "tab-1", name: "Đàn 1", students: [] }],
      })
    );
    await expect(loadAppData()).resolves.toEqual({
      tabs: [
        { id: "tab-2", name: "Đàn tháng 2", students: [], feePerSession: null, payments: [] },
      ],
      history: [
        { id: "tab-1", name: "Đàn 1", students: [], feePerSession: null, payments: [] },
      ],
    });
  });
});
