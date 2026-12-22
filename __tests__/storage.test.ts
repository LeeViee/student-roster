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
