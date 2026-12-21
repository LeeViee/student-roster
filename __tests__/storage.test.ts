import AsyncStorage from "@react-native-async-storage/async-storage";
import { addTab, emptyAppData } from "../src/roster";
import { loadAppData, saveAppData, STORAGE_KEY } from "../src/storage";

describe("storage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test("returns empty tabs when nothing is stored", async () => {
    await expect(loadAppData()).resolves.toEqual({ tabs: [], history: [] });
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
      tabs: [{ id: "tab-1", name: "Đàn 1", students: [], feePerSession: null }],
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
      tabs: [{ id: "tab-2", name: "Đàn tháng 2", students: [], feePerSession: null }],
      history: [{ id: "tab-1", name: "Đàn 1", students: [], feePerSession: null }],
    });
  });
});
