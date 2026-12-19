# Student Roster Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Vietnamese personal web app for class rosters, daily attendance, session counts, and per-student tuition, then publish it to free GitHub Pages.

**Architecture:** Pure `validation` and `roster` functions own data changes. `storage` saves the full `AppData` JSON in browser storage through AsyncStorage. One `RosterScreen` renders tabs, the attendance table, add/edit forms, and confirm dialogs. Expo exports a static web app for GitHub Pages.

**Tech Stack:** Expo SDK 58, React Native Web, TypeScript, AsyncStorage, Jest, jest-expo, gh-pages

## Global Constraints

- Developer machine: Windows
- Daily use devices: iPhone 14 Pro Max and iPad Air 2, opened in Safari
- iPad Air 2 runs iPadOS 15; the web build must work in Safari on that device
- Hosting: free GitHub Pages
- No Apple Developer account for the first usable version
- Data stays in the browser on each device; no server database, login, or sync
- UI language: Vietnamese
- First working version is previewed on Windows in the browser, then published to GitHub Pages
- Expo with TypeScript, exported as a static web app
- Local persistence in the browser
- Native App Store or TestFlight install is out of scope
- Apple Developer paid account is out of scope
- Login, multi-device sync, Excel export are out of scope
- Shared student records across tabs are out of scope
- Private GitHub Pages hosting is out of scope
- Project path: `D:\IOS`
- GitHub repository name: `student-roster`
- GitHub Pages base path: `/student-roster`

## File Structure

- Create: `src/types.ts`
- Create: `src/dates.ts`
- Create: `src/money.ts`
- Create: `src/validation.ts`
- Create: `src/roster.ts`
- Create: `src/storage.ts`
- Create: `src/strings.ts`
- Create: `src/components/TabBar.tsx`
- Create: `src/components/StudentTable.tsx`
- Create: `src/components/StudentForm.tsx`
- Create: `src/components/NamePrompt.tsx`
- Create: `src/components/ConfirmDialog.tsx`
- Create: `src/screens/RosterScreen.tsx`
- Create: `__tests__/validation.test.ts`
- Create: `__tests__/roster.test.ts`
- Create: `__tests__/storage.test.ts`
- Create: `__mocks__/@react-native-async-storage/async-storage.js`
- Create: `public/.nojekyll`
- Modify: `App.tsx`
- Modify: `app.json`
- Modify: `package.json`
- Modify: `tsconfig.json`
- Modify: `.gitignore`

---

### Task 1: Scaffold Expo web app and Jest

**Files:**
- Create: Expo app files in `D:\IOS` without deleting `docs/`
- Modify: `package.json`
- Modify: `tsconfig.json`
- Modify: `app.json`
- Modify: `.gitignore`
- Test: `__tests__/smoke.test.ts`

**Interfaces:**
- Consumes: existing `docs/` folder
- Produces: Expo TypeScript app that can run on web, plus `npx jest`

- [ ] **Step 1: Confirm Node.js 22 or newer**

Expo SDK 58 requires Node.js 22.13 or newer. This machine currently reports Node `v20.19.4`.

Install Node.js 22 LTS from `https://nodejs.org`, reopen the terminal, then run:

```powershell
node -v
```

Expected: `v22.13.0` or newer.

- [ ] **Step 2: Scaffold Expo into a temp folder and copy into `D:\IOS`**

```powershell
npx create-expo-app@latest "$env:TEMP\student-roster-scaffold" --template blank-typescript --yes
robocopy "$env:TEMP\student-roster-scaffold" "D:\IOS" /E /XD .git node_modules /NFL /NDL /NJH /NJS
if ($LASTEXITCODE -ge 8) { throw "robocopy failed with code $LASTEXITCODE" }
Remove-Item -Path "$env:TEMP\student-roster-scaffold" -Recurse -Force
cd D:\IOS
npm install
```

Expected: `package.json`, `App.tsx`, `app.json`, and `tsconfig.json` exist. `docs\superpowers\specs\2026-12-19-student-roster-design.md` still exists.

- [ ] **Step 3: Install web, storage, and test packages**

```powershell
if (-not (Test-Path .git)) { git init }
npx expo install react-dom react-native-web @expo/metro-runtime @react-native-async-storage/async-storage
npx expo install jest-expo jest @types/jest "--" --dev
npm install --save-dev gh-pages
```

- [ ] **Step 4: Configure Jest, web export, app name, and gitignore**

Keep generated dependency blocks. Set scripts and Jest config to:

```json
{
  "scripts": {
    "start": "expo start",
    "web": "expo start --web",
    "test": "jest",
    "predeploy": "expo export -p web",
    "deploy": "gh-pages --nojekyll -d dist"
  },
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|standard-navigation|@react-native-async-storage/)"
    ]
  }
}
```

Set `app.json` to:

```json
{
  "expo": {
    "name": "Danh sách học sinh",
    "slug": "student-roster",
    "version": "1.0.0",
    "orientation": "portrait",
    "userInterfaceStyle": "light",
    "ios": {
      "supportsTablet": true
    },
    "web": {
      "output": "single"
    },
    "experiments": {
      "baseUrl": "/student-roster"
    }
  }
}
```

Keep extra generated keys such as `icon` if present.

Add `"jest"` to `compilerOptions.types` in `tsconfig.json`.

Append to `.gitignore`:

```
.superpowers/
coverage/
dist/
```

Create `__mocks__/@react-native-async-storage/async-storage.js`:

```js
module.exports = require("@react-native-async-storage/async-storage/jest");
```

Create `public/.nojekyll` as an empty file.

- [ ] **Step 5: Write and run a smoke test**

Create `__tests__/smoke.test.ts`:

```ts
test("jest runs", () => {
  expect(1 + 1).toBe(2);
});
```

Run:

```powershell
npx jest --watchAll=false
```

Expected: PASS, 1 test.

- [ ] **Step 6: Commit**

```powershell
git add -A
git commit -m "chore: scaffold Expo web app with Jest"
```

---

### Task 2: Validation, dates, and money

**Files:**
- Create: `src/types.ts`
- Create: `src/dates.ts`
- Create: `src/money.ts`
- Create: `src/validation.ts`
- Test: `__tests__/validation.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `Student`, `Tab`, `AppData`, `StudentInput`, `Result<T>`
  - `todayIso(now?: Date): string`
  - `formatDisplayDate(isoDate: string): string`
  - `parseFeeInput(raw: string): Result<number>`
  - `formatMoney(value: number): string`
  - `validateTabName(...)`
  - `validateStudentInput(...)`
  - `validateAttendanceDate(isoDate: string): Result<string>`

- [ ] **Step 1: Write types and failing validation tests**

Create `src/types.ts`:

```ts
export type Student = {
  id: string;
  fullName: string;
  schoolClass: string;
  phone: string;
  feePerSession: number;
  attendanceDates: string[];
};

export type Tab = {
  id: string;
  name: string;
  students: Student[];
};

export type AppData = {
  tabs: Tab[];
};

export type StudentInput = {
  fullName: string;
  schoolClass: string;
  phone: string;
  feeInput: string;
};

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };
```

Create `__tests__/validation.test.ts`:

```ts
import { formatDisplayDate, todayIso } from "../src/dates";
import { formatMoney, parseFeeInput } from "../src/money";
import {
  validateAttendanceDate,
  validateStudentInput,
  validateTabName,
} from "../src/validation";

describe("validateTabName", () => {
  test("rejects empty names", () => {
    expect(validateTabName("   ", [])).toEqual({
      ok: false,
      error: "Tên lớp không được để trống",
    });
  });

  test("rejects duplicate names case-insensitively", () => {
    expect(validateTabName("múa", ["Múa"])).toEqual({
      ok: false,
      error: "Tên lớp đã tồn tại",
    });
  });
});

describe("validateStudentInput", () => {
  test("accepts empty fee as 0", () => {
    expect(
      validateStudentInput({
        fullName: "Nguyễn Minh Anh",
        schoolClass: "5A1",
        phone: "0901 234 567",
        feeInput: "",
      })
    ).toEqual({
      ok: true,
      value: {
        fullName: "Nguyễn Minh Anh",
        schoolClass: "5A1",
        phone: "0901 234 567",
        feePerSession: 0,
      },
    });
  });

  test("parses dotted thousands", () => {
    const result = validateStudentInput({
      fullName: "Nguyễn Minh Anh",
      schoolClass: "5A1",
      phone: "0901234567",
      feeInput: "50.000",
    });
    expect(result).toEqual({
      ok: true,
      value: {
        fullName: "Nguyễn Minh Anh",
        schoolClass: "5A1",
        phone: "0901234567",
        feePerSession: 50000,
      },
    });
  });
});

describe("money and dates", () => {
  test("formats money with dots", () => {
    expect(formatMoney(250000)).toBe("250.000");
    expect(formatMoney(0)).toBe("0");
  });

  test("rejects invalid fee", () => {
    expect(parseFeeInput("abc")).toEqual({
      ok: false,
      error: "Số tiền không hợp lệ",
    });
  });

  test("formats today and display dates", () => {
    expect(todayIso(new Date("2026-12-19T08:00:00"))).toBe("2026-12-19");
    expect(formatDisplayDate("2026-12-19")).toBe("19/12/2026");
  });

  test("rejects invalid attendance dates", () => {
    expect(validateAttendanceDate("19/12/2026")).toEqual({
      ok: false,
      error: "Ngày điểm danh không hợp lệ",
    });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```powershell
npx jest __tests__/validation.test.ts --watchAll=false
```

Expected: FAIL because the modules do not exist.

- [ ] **Step 3: Implement dates, money, and validation**

Create `src/dates.ts`:

```ts
export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}
```

Create `src/money.ts`:

```ts
import { Result } from "./types";

export function parseFeeInput(raw: string): Result<number> {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: 0 };
  const normalized = trimmed.replace(/\./g, "").replace(/\s/g, "");
  if (!/^\d+$/.test(normalized)) {
    return { ok: false, error: "Số tiền không hợp lệ" };
  }
  return { ok: true, value: Number(normalized) };
}

export function formatMoney(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
```

Create `src/validation.ts`:

```ts
import { isIsoDate } from "./dates";
import { parseFeeInput } from "./money";
import { Result, StudentInput } from "./types";

const PHONE_PATTERN = /^[0-9+().\-\s]+$/;

export function normalizeText(value: string): string {
  return value.trim();
}

export function validateTabName(
  name: string,
  existingNames: string[],
  currentName?: string
): Result<string> {
  const trimmed = normalizeText(name);
  if (!trimmed) return { ok: false, error: "Tên lớp không được để trống" };

  const candidate = trimmed.toLocaleLowerCase("vi");
  const current = currentName
    ? normalizeText(currentName).toLocaleLowerCase("vi")
    : null;
  const duplicate = existingNames.some((existing) => {
    const normalized = normalizeText(existing).toLocaleLowerCase("vi");
    return normalized === candidate && normalized !== current;
  });
  if (duplicate) return { ok: false, error: "Tên lớp đã tồn tại" };
  return { ok: true, value: trimmed };
}

export function validateStudentInput(
  input: StudentInput
): Result<{
  fullName: string;
  schoolClass: string;
  phone: string;
  feePerSession: number;
}> {
  const fullName = normalizeText(input.fullName);
  const schoolClass = normalizeText(input.schoolClass);
  const phone = normalizeText(input.phone);
  if (!fullName) return { ok: false, error: "Họ và Tên không được để trống" };
  if (!schoolClass) return { ok: false, error: "Lớp không được để trống" };
  if (!phone) return { ok: false, error: "Số điện thoại không được để trống" };
  if (!PHONE_PATTERN.test(phone) || !/\d/.test(phone)) {
    return { ok: false, error: "Số điện thoại không hợp lệ" };
  }
  const fee = parseFeeInput(input.feeInput);
  if (!fee.ok) return fee;
  return {
    ok: true,
    value: { fullName, schoolClass, phone, feePerSession: fee.value },
  };
}

export function validateAttendanceDate(isoDate: string): Result<string> {
  const trimmed = isoDate.trim();
  if (!trimmed) return { ok: false, error: "Ngày điểm danh không được để trống" };
  if (!isIsoDate(trimmed)) {
    return { ok: false, error: "Ngày điểm danh không hợp lệ" };
  }
  return { ok: true, value: trimmed };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```powershell
npx jest __tests__/validation.test.ts --watchAll=false
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/types.ts src/dates.ts src/money.ts src/validation.ts __tests__/validation.test.ts
git commit -m "feat: validate tabs, students, fees, and attendance dates"
```

---

### Task 3: Roster, attendance, and tuition

**Files:**
- Create: `src/roster.ts`
- Test: `__tests__/roster.test.ts`

**Interfaces:**
- Consumes: types, validation, dates
- Produces:
  - `emptyAppData`, `createId`
  - `addTab`, `renameTab`, `deleteTab`
  - `addStudent`, `editStudent`, `deleteStudent`
  - `toggleTodayAttendance(data, tabId, studentId, today)`
  - `addAttendanceDate`, `deleteAttendanceDate`
  - `studentsWithStt`, `sessionCount`, `tuitionAmount`, `isPresentOn`

- [ ] **Step 1: Write failing roster tests**

Create `__tests__/roster.test.ts`:

```ts
import {
  addAttendanceDate,
  addStudent,
  addTab,
  deleteAttendanceDate,
  deleteStudent,
  emptyAppData,
  isPresentOn,
  sessionCount,
  studentsWithStt,
  toggleTodayAttendance,
  tuitionAmount,
} from "../src/roster";

function setupStudent() {
  const tabbed = addTab(emptyAppData(), "Đàn 1");
  if (!tabbed.ok) throw new Error("tab setup failed");
  const added = addStudent(tabbed.value, tabbed.value.tabs[0].id, {
    fullName: "Nguyễn Minh Anh",
    schoolClass: "5A1",
    phone: "0901234567",
    feeInput: "50.000",
  });
  if (!added.ok) throw new Error("student setup failed");
  return added.value;
}

describe("roster", () => {
  test("adds a tab and a student", () => {
    const data = setupStudent();
    expect(data.tabs[0].students).toHaveLength(1);
    expect(data.tabs[0].students[0].feePerSession).toBe(50000);
    expect(data.tabs[0].students[0].attendanceDates).toEqual([]);
  });

  test("toggles today's attendance and updates tuition", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const studentId = data.tabs[0].students[0].id;
    const marked = toggleTodayAttendance(data, tabId, studentId, "2026-12-19");
    expect(marked.ok).toBe(true);
    if (!marked.ok) return;
    const student = marked.value.tabs[0].students[0];
    expect(isPresentOn(student, "2026-12-19")).toBe(true);
    expect(sessionCount(student)).toBe(1);
    expect(tuitionAmount(student)).toBe(50000);

    const unmarked = toggleTodayAttendance(
      marked.value,
      tabId,
      studentId,
      "2026-12-19"
    );
    expect(unmarked.ok).toBe(true);
    if (!unmarked.ok) return;
    expect(sessionCount(unmarked.value.tabs[0].students[0])).toBe(0);
    expect(tuitionAmount(unmarked.value.tabs[0].students[0])).toBe(0);
  });

  test("adds and deletes attendance dates without duplicates", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const studentId = data.tabs[0].students[0].id;
    const first = addAttendanceDate(data, tabId, studentId, "2026-12-01");
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(addAttendanceDate(first.value, tabId, studentId, "2026-12-01")).toEqual({
      ok: false,
      error: "Ngày điểm danh đã tồn tại",
    });
    const removed = deleteAttendanceDate(
      first.value,
      tabId,
      studentId,
      "2026-12-01"
    );
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(removed.value.tabs[0].students[0].attendanceDates).toEqual([]);
  });

  test("renumbers STT after delete", () => {
    const data = setupStudent();
    const tabId = data.tabs[0].id;
    const second = addStudent(data, tabId, {
      fullName: "Trần Gia Bảo",
      schoolClass: "4A2",
      phone: "0912888111",
      feeInput: "",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const deleted = deleteStudent(
      second.value,
      tabId,
      second.value.tabs[0].students[0].id
    );
    expect(deleted.ok).toBe(true);
    if (!deleted.ok) return;
    expect(studentsWithStt(deleted.value.tabs[0].students)[0]).toEqual(
      expect.objectContaining({ stt: 1, fullName: "Trần Gia Bảo" })
    );
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```powershell
npx jest __tests__/roster.test.ts --watchAll=false
```

Expected: FAIL with `Cannot find module '../src/roster'`.

- [ ] **Step 3: Implement roster functions**

Create `src/roster.ts`:

```ts
import { AppData, Result, Student, StudentInput, Tab } from "./types";
import {
  validateAttendanceDate,
  validateStudentInput,
  validateTabName,
} from "./validation";

let idCounter = 0;

export function emptyAppData(): AppData {
  return { tabs: [] };
}

export function createId(): string {
  idCounter += 1;
  return `${Date.now()}-${idCounter}`;
}

function tabNames(data: AppData): string[] {
  return data.tabs.map((tab) => tab.name);
}

function findTab(data: AppData, tabId: string): Tab | undefined {
  return data.tabs.find((tab) => tab.id === tabId);
}

function replaceStudent(
  data: AppData,
  tabId: string,
  studentId: string,
  updater: (student: Student) => Student
): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  if (!tab.students.some((student) => student.id === studentId)) {
    return { ok: false, error: "Không tìm thấy học sinh" };
  }
  return {
    ok: true,
    value: {
      tabs: data.tabs.map((item) =>
        item.id === tabId
          ? {
              ...item,
              students: item.students.map((student) =>
                student.id === studentId ? updater(student) : student
              ),
            }
          : item
      ),
    },
  };
}

export function addTab(data: AppData, name: string): Result<AppData> {
  const validated = validateTabName(name, tabNames(data));
  if (!validated.ok) return validated;
  const tab: Tab = { id: createId(), name: validated.value, students: [] };
  return { ok: true, value: { tabs: [...data.tabs, tab] } };
}

export function renameTab(data: AppData, tabId: string, name: string): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  const validated = validateTabName(name, tabNames(data), tab.name);
  if (!validated.ok) return validated;
  return {
    ok: true,
    value: {
      tabs: data.tabs.map((item) =>
        item.id === tabId ? { ...item, name: validated.value } : item
      ),
    },
  };
}

export function deleteTab(data: AppData, tabId: string): Result<AppData> {
  if (!findTab(data, tabId)) return { ok: false, error: "Không tìm thấy lớp" };
  return { ok: true, value: { tabs: data.tabs.filter((tab) => tab.id !== tabId) } };
}

export function addStudent(
  data: AppData,
  tabId: string,
  input: StudentInput
): Result<AppData> {
  if (!findTab(data, tabId)) return { ok: false, error: "Không tìm thấy lớp" };
  const validated = validateStudentInput(input);
  if (!validated.ok) return validated;
  const student: Student = {
    id: createId(),
    ...validated.value,
    attendanceDates: [],
  };
  return {
    ok: true,
    value: {
      tabs: data.tabs.map((item) =>
        item.id === tabId ? { ...item, students: [...item.students, student] } : item
      ),
    },
  };
}

export function editStudent(
  data: AppData,
  tabId: string,
  studentId: string,
  input: StudentInput
): Result<AppData> {
  const validated = validateStudentInput(input);
  if (!validated.ok) return validated;
  return replaceStudent(data, tabId, studentId, (student) => ({
    ...student,
    ...validated.value,
  }));
}

export function deleteStudent(
  data: AppData,
  tabId: string,
  studentId: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  if (!tab) return { ok: false, error: "Không tìm thấy lớp" };
  if (!tab.students.some((student) => student.id === studentId)) {
    return { ok: false, error: "Không tìm thấy học sinh" };
  }
  return {
    ok: true,
    value: {
      tabs: data.tabs.map((item) =>
        item.id === tabId
          ? {
              ...item,
              students: item.students.filter((student) => student.id !== studentId),
            }
          : item
      ),
    },
  };
}

export function addAttendanceDate(
  data: AppData,
  tabId: string,
  studentId: string,
  isoDate: string
): Result<AppData> {
  const validated = validateAttendanceDate(isoDate);
  if (!validated.ok) return validated;
  const tab = findTab(data, tabId);
  const student = tab?.students.find((item) => item.id === studentId);
  if (!tab || !student) {
    return { ok: false, error: !tab ? "Không tìm thấy lớp" : "Không tìm thấy học sinh" };
  }
  if (student.attendanceDates.includes(validated.value)) {
    return { ok: false, error: "Ngày điểm danh đã tồn tại" };
  }
  return replaceStudent(data, tabId, studentId, (current) => ({
    ...current,
    attendanceDates: [...current.attendanceDates, validated.value].sort(),
  }));
}

export function deleteAttendanceDate(
  data: AppData,
  tabId: string,
  studentId: string,
  isoDate: string
): Result<AppData> {
  return replaceStudent(data, tabId, studentId, (student) => ({
    ...student,
    attendanceDates: student.attendanceDates.filter((date) => date !== isoDate),
  }));
}

export function toggleTodayAttendance(
  data: AppData,
  tabId: string,
  studentId: string,
  today: string
): Result<AppData> {
  const tab = findTab(data, tabId);
  const student = tab?.students.find((item) => item.id === studentId);
  if (!tab || !student) {
    return { ok: false, error: !tab ? "Không tìm thấy lớp" : "Không tìm thấy học sinh" };
  }
  return student.attendanceDates.includes(today)
    ? deleteAttendanceDate(data, tabId, studentId, today)
    : addAttendanceDate(data, tabId, studentId, today);
}

export function studentsWithStt(students: Student[]): Array<Student & { stt: number }> {
  return students.map((student, index) => ({ ...student, stt: index + 1 }));
}

export function sessionCount(student: Student): number {
  return student.attendanceDates.length;
}

export function tuitionAmount(student: Student): number {
  return sessionCount(student) * student.feePerSession;
}

export function isPresentOn(student: Student, isoDate: string): boolean {
  return student.attendanceDates.includes(isoDate);
}
```

- [ ] **Step 4: Run tests to verify they pass**

```powershell
npx jest __tests__/roster.test.ts --watchAll=false
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/roster.ts __tests__/roster.test.ts
git commit -m "feat: add attendance dates, session counts, and tuition"
```

---

### Task 4: Browser storage

**Files:**
- Create: `src/storage.ts`
- Test: `__tests__/storage.test.ts`

**Interfaces:**
- Consumes: `AppData`
- Produces: `STORAGE_KEY`, `loadAppData()`, `saveAppData(data)`

- [ ] **Step 1: Write failing storage tests**

Create `__tests__/storage.test.ts`:

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { addTab, emptyAppData } from "../src/roster";
import { loadAppData, saveAppData, STORAGE_KEY } from "../src/storage";

describe("storage", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test("returns empty tabs when nothing is stored", async () => {
    await expect(loadAppData()).resolves.toEqual({ tabs: [] });
  });

  test("returns empty tabs when stored data is unreadable", async () => {
    await AsyncStorage.setItem(STORAGE_KEY, "{not-json");
    await expect(loadAppData()).resolves.toEqual({ tabs: [] });
  });

  test("saves and reloads app data", async () => {
    const created = addTab(emptyAppData(), "Đàn 1");
    if (!created.ok) throw new Error("tab setup failed");
    await saveAppData(created.value);
    await expect(loadAppData()).resolves.toEqual(created.value);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```powershell
npx jest __tests__/storage.test.ts --watchAll=false
```

Expected: FAIL with `Cannot find module '../src/storage'`.

- [ ] **Step 3: Implement storage**

Create `src/storage.ts`:

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { emptyAppData } from "./roster";
import { AppData, Student, Tab } from "./types";

export const STORAGE_KEY = "student-roster-app-data";

function isStudent(value: unknown): value is Student {
  if (!value || typeof value !== "object") return false;
  const student = value as Student;
  return (
    typeof student.id === "string" &&
    typeof student.fullName === "string" &&
    typeof student.schoolClass === "string" &&
    typeof student.phone === "string" &&
    typeof student.feePerSession === "number" &&
    Array.isArray(student.attendanceDates) &&
    student.attendanceDates.every((date) => typeof date === "string")
  );
}

function isTab(value: unknown): value is Tab {
  if (!value || typeof value !== "object") return false;
  const tab = value as Tab;
  return (
    typeof tab.id === "string" &&
    typeof tab.name === "string" &&
    Array.isArray(tab.students) &&
    tab.students.every(isStudent)
  );
}

function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== "object") return false;
  const data = value as AppData;
  return Array.isArray(data.tabs) && data.tabs.every(isTab);
}

export async function loadAppData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyAppData();
    const parsed: unknown = JSON.parse(raw);
    return isAppData(parsed) ? parsed : emptyAppData();
  } catch {
    return emptyAppData();
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
```

- [ ] **Step 4: Run tests to verify they pass**

```powershell
npx jest __tests__/storage.test.ts --watchAll=false
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/storage.ts __tests__/storage.test.ts
git commit -m "feat: persist roster data in browser storage"
```

---

### Task 5: Vietnamese UI and screen wiring

**Files:**
- Create: `src/strings.ts`
- Create: `src/components/TabBar.tsx`
- Create: `src/components/StudentTable.tsx`
- Create: `src/components/StudentForm.tsx`
- Create: `src/components/NamePrompt.tsx`
- Create: `src/components/ConfirmDialog.tsx`
- Create: `src/screens/RosterScreen.tsx`
- Modify: `App.tsx`

**Interfaces:**
- Consumes: roster, storage, dates, money, strings
- Produces: working web UI with attendance, fees, and persistence

- [ ] **Step 1: Add Vietnamese copy**

Create `src/strings.ts`:

```ts
export const strings = {
  appTitle: "Danh sách lớp",
  todayPrefix: "Hôm nay:",
  emptyTabs: "Chưa có lớp. Hãy tạo lớp đầu tiên.",
  createFirstTab: "Tạo lớp",
  addTab: "Thêm lớp",
  renameTab: "Đổi tên",
  deleteTab: "Xóa tab",
  tabName: "Tên lớp",
  save: "Lưu",
  cancel: "Hủy",
  addStudent: "Thêm học sinh",
  editStudent: "Sửa học sinh",
  deleteStudent: "Xóa học sinh",
  confirmDeleteStudent: "Xóa học sinh này?",
  confirmDeleteTab: "Xóa lớp này và toàn bộ học sinh trong lớp?",
  confirm: "Xóa",
  stt: "STT",
  fullName: "Họ và Tên",
  schoolClass: "Lớp",
  phone: "Số điện thoại",
  sessions: "Số buổi",
  attendance: "Điểm danh",
  attendanceDates: "Ngày điểm danh",
  addDate: "+ Thêm ngày",
  fee: "Số tiền",
  tuition: "Thành tiền:",
  edit: "Edit",
  addRow: "+",
  noDates: "Chưa có ngày nào",
  storageWriteError: "Không lưu được dữ liệu",
};
```

- [ ] **Step 2: Create presentational components**

Create `src/components/TabBar.tsx`:

```tsx
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { Tab } from "../types";

type Props = {
  tabs: Tab[];
  selectedTabId: string | null;
  onSelect: (tabId: string) => void;
  onAdd: () => void;
};

export function TabBar({ tabs, selectedTabId, onSelect, onAdd }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {tabs.map((tab) => {
        const selected = tab.id === selectedTabId;
        return (
          <Pressable key={tab.id} onPress={() => onSelect(tab.id)} style={[styles.tab, selected && styles.tabSelected]}>
            <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{tab.name}</Text>
          </Pressable>
        );
      })}
      <Pressable onPress={onAdd} style={styles.add}>
        <Text style={styles.addText}>+</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  tab: { backgroundColor: "#fff", borderColor: "#e5e5ea", borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  tabSelected: { backgroundColor: "#007aff", borderColor: "#007aff" },
  tabText: { fontSize: 15, color: "#1c1c1e" },
  tabTextSelected: { color: "#fff", fontWeight: "600" },
  add: { backgroundColor: "#fff", borderColor: "#e5e5ea", borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  addText: { color: "#007aff", fontSize: 18, fontWeight: "600" },
});
```

Create `src/components/StudentTable.tsx`:

```tsx
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { isPresentOn, sessionCount, studentsWithStt } from "../roster";
import { strings } from "../strings";
import { Student } from "../types";

type Props = {
  students: Student[];
  today: string;
  onToggleAttendance: (student: Student) => void;
  onEdit: (student: Student) => void;
  onAdd: () => void;
};

export function StudentTable({ students, today, onToggleAttendance, onEdit, onAdd }: Props) {
  const rows = studentsWithStt(students);
  return (
    <ScrollView horizontal>
      <View style={styles.table}>
        <View style={[styles.row, styles.header]}>
          <Text style={[styles.cell, styles.stt]}>{strings.stt}</Text>
          <Text style={[styles.cell, styles.name]}>{strings.fullName}</Text>
          <Text style={[styles.cell, styles.school]}>{strings.schoolClass}</Text>
          <Text style={[styles.cell, styles.phone]}>{strings.phone}</Text>
          <Text style={[styles.cell, styles.sessions]}>{strings.sessions}</Text>
          <Text style={[styles.cell, styles.attendance]}>{strings.attendance}</Text>
          <Text style={[styles.cell, styles.edit]} />
        </View>
        {rows.map((student) => {
          const present = isPresentOn(student, today);
          return (
            <View key={student.id} style={styles.row}>
              <Text style={[styles.cell, styles.stt]}>{student.stt}</Text>
              <Text style={[styles.cell, styles.name]}>{student.fullName}</Text>
              <Text style={[styles.cell, styles.school]}>{student.schoolClass}</Text>
              <Text style={[styles.cell, styles.phone]}>{student.phone}</Text>
              <Text style={[styles.cell, styles.sessions]}>{sessionCount(student)}</Text>
              <Pressable onPress={() => onToggleAttendance(student)} style={styles.attendance}>
                <View style={[styles.check, present && styles.checkOn]}>
                  <Text style={[styles.checkText, present && styles.checkTextOn]}>✓</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => onEdit(student)} style={styles.edit}>
                <Text style={styles.editText}>{strings.edit}</Text>
              </Pressable>
            </View>
          );
        })}
        <Pressable onPress={onAdd} style={styles.row}>
          <Text style={styles.add}>{strings.addRow}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  table: { minWidth: 760, backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", marginHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "#f2f2f7", paddingVertical: 12, paddingHorizontal: 8 },
  header: { backgroundColor: "#f9f9fb", borderTopWidth: 0 },
  cell: { fontSize: 14, color: "#1c1c1e" },
  stt: { width: 48 },
  name: { width: 180 },
  school: { width: 70 },
  phone: { width: 140 },
  sessions: { width: 80 },
  attendance: { width: 90 },
  edit: { width: 56 },
  editText: { color: "#007aff", fontWeight: "600" },
  add: { color: "#007aff", fontSize: 22, fontWeight: "600" },
  check: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: "#c7c7cc", alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: "#34c759", borderColor: "#34c759" },
  checkText: { color: "#c7c7cc", fontWeight: "700" },
  checkTextOn: { color: "#fff" },
});
```

Create `src/components/StudentForm.tsx`:

```tsx
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { formatDisplayDate } from "../dates";
import { formatMoney, parseFeeInput } from "../money";
import { strings } from "../strings";
import { Student, StudentInput } from "../types";

type Props = {
  mode: "add" | "edit";
  initial?: Student;
  attendanceDates: string[];
  error: string | null;
  onCancel: () => void;
  onSave: (input: StudentInput) => void;
  onAddDate: (displayDate: string) => void;
  onDeleteDate: (isoDate: string) => void;
  onDelete?: () => void;
};

export function StudentForm({
  mode,
  initial,
  attendanceDates,
  error,
  onCancel,
  onSave,
  onAddDate,
  onDeleteDate,
  onDelete,
}: Props) {
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [schoolClass, setSchoolClass] = useState(initial?.schoolClass ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [feeInput, setFeeInput] = useState(
    initial ? formatMoney(initial.feePerSession) : ""
  );
  const [newDate, setNewDate] = useState("");
  const fee = parseFeeInput(feeInput);
  const tuition = (fee.ok ? fee.value : 0) * attendanceDates.length;
  const sortedDates = useMemo(() => [...attendanceDates].sort(), [attendanceDates]);

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable onPress={onCancel}><Text style={styles.link}>{strings.cancel}</Text></Pressable>
        <Text style={styles.title}>{mode === "add" ? strings.addStudent : strings.editStudent}</Text>
        <Pressable onPress={() => onSave({ fullName, schoolClass, phone, feeInput })}>
          <Text style={styles.link}>{strings.save}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>{strings.fullName}</Text>
        <TextInput value={fullName} onChangeText={setFullName} style={styles.input} />
        <Text style={styles.label}>{strings.schoolClass}</Text>
        <TextInput value={schoolClass} onChangeText={setSchoolClass} style={styles.input} />
        <Text style={styles.label}>{strings.phone}</Text>
        <TextInput value={phone} onChangeText={setPhone} style={styles.input} />
        <Text style={styles.label}>{strings.sessions}</Text>
        <Text style={styles.readonly}>{attendanceDates.length}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>{strings.attendanceDates}</Text>
        {sortedDates.length === 0 ? <Text style={styles.muted}>{strings.noDates}</Text> : null}
        {sortedDates.map((isoDate) => (
          <View key={isoDate} style={styles.dateRow}>
            <Text>{formatDisplayDate(isoDate)}</Text>
            <Pressable onPress={() => onDeleteDate(isoDate)}>
              <Text style={styles.deleteText}>Xóa</Text>
            </Pressable>
          </View>
        ))}
        <TextInput
          value={newDate}
          onChangeText={setNewDate}
          placeholder="YYYY-MM-DD"
          style={styles.input}
        />
        <Pressable
          onPress={() => {
            onAddDate(newDate);
            setNewDate("");
          }}
        >
          <Text style={styles.link}>{strings.addDate}</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>{strings.fee}</Text>
        <TextInput value={feeInput} onChangeText={setFeeInput} style={styles.input} placeholder="50.000" />
        <Text style={styles.tuition}>{strings.tuition} {formatMoney(tuition)}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {mode === "edit" && onDelete ? (
        <Pressable onPress={onDelete} style={styles.delete}>
          <Text style={styles.deleteText}>{strings.deleteStudent}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#f2f2f7" },
  content: { paddingTop: 56, paddingBottom: 32 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 16 },
  title: { fontSize: 17, fontWeight: "700" },
  link: { color: "#007aff", fontSize: 16 },
  card: { backgroundColor: "#fff", marginHorizontal: 16, marginBottom: 12, borderRadius: 12, padding: 14, gap: 8 },
  label: { color: "#8e8e93", fontSize: 12 },
  input: { fontSize: 16, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: "#f2f2f7" },
  readonly: { fontSize: 16 },
  muted: { color: "#8e8e93" },
  dateRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  tuition: { marginTop: 8, fontWeight: "700", fontSize: 16 },
  error: { color: "#ff3b30", marginHorizontal: 16 },
  delete: { backgroundColor: "#fff", marginHorizontal: 16, marginTop: 8, borderRadius: 12, padding: 14, alignItems: "center" },
  deleteText: { color: "#ff3b30", fontSize: 16, fontWeight: "600" },
});
```

Create `src/components/NamePrompt.tsx` and `src/components/ConfirmDialog.tsx` with the same structure as a centered overlay: title or message, **Hủy**, and **Lưu** or **Xóa**. Use these exact files:

`src/components/NamePrompt.tsx`:

```tsx
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { strings } from "../strings";

type Props = {
  title: string;
  initial?: string;
  error: string | null;
  onCancel: () => void;
  onSave: (name: string) => void;
};

export function NamePrompt({ title, initial, error, onCancel, onSave }: Props) {
  const [name, setName] = useState(initial ?? "");
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <TextInput value={name} onChangeText={setName} placeholder={strings.tabName} style={styles.input} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.actions}>
          <Pressable onPress={onCancel}><Text style={styles.link}>{strings.cancel}</Text></Pressable>
          <Pressable onPress={() => onSave(name)}><Text style={styles.link}>{strings.save}</Text></Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: 24 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 12 },
  title: { fontSize: 17, fontWeight: "700" },
  input: { borderWidth: 1, borderColor: "#e5e5ea", borderRadius: 8, padding: 10, fontSize: 16 },
  error: { color: "#ff3b30" },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  link: { color: "#007aff", fontSize: 16 },
});
```

`src/components/ConfirmDialog.tsx`:

```tsx
import { Pressable, StyleSheet, Text, View } from "react-native";
import { strings } from "../strings";

type Props = {
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({ message, onCancel, onConfirm }: Props) {
  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.actions}>
          <Pressable onPress={onCancel}><Text style={styles.link}>{strings.cancel}</Text></Pressable>
          <Pressable onPress={onConfirm}><Text style={styles.delete}>{strings.confirm}</Text></Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: 24 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 16 },
  message: { fontSize: 16 },
  actions: { flexDirection: "row", justifyContent: "space-between" },
  link: { color: "#007aff", fontSize: 16 },
  delete: { color: "#ff3b30", fontSize: 16, fontWeight: "600" },
});
```

- [ ] **Step 3: Wire `RosterScreen` and `App.tsx`**

Create `src/screens/RosterScreen.tsx` that:

- loads `AppData` on start
- shows today's date with `todayIso()` and `formatDisplayDate`
- saves after every successful mutation
- toggles today's attendance from the table
- lets the form add a date typed as `YYYY-MM-DD` and delete a date
- keeps in-memory data if save fails and shows `Không lưu được dữ liệu`

Use this file:

```tsx
import { useEffect, useMemo, useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { NamePrompt } from "../components/NamePrompt";
import { StudentForm } from "../components/StudentForm";
import { StudentTable } from "../components/StudentTable";
import { TabBar } from "../components/TabBar";
import { formatDisplayDate, todayIso } from "../dates";
import {
  addAttendanceDate,
  addStudent,
  addTab,
  deleteAttendanceDate,
  deleteStudent,
  deleteTab,
  editStudent,
  emptyAppData,
  renameTab,
  toggleTodayAttendance,
} from "../roster";
import { loadAppData, saveAppData } from "../storage";
import { strings } from "../strings";
import { AppData, Result, Student, StudentInput } from "../types";

type FormState =
  | { type: "none" }
  | { type: "add-tab" }
  | { type: "rename-tab" }
  | { type: "add-student" }
  | { type: "edit-student"; studentId: string };

type ConfirmState =
  | { type: "none" }
  | { type: "delete-tab" }
  | { type: "delete-student"; studentId: string };

export function RosterScreen() {
  const today = todayIso();
  const [data, setData] = useState<AppData>(emptyAppData());
  const [selectedTabId, setSelectedTabId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({ type: "none" });
  const [confirm, setConfirm] = useState<ConfirmState>({ type: "none" });
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [draftDates, setDraftDates] = useState<string[]>([]);

  useEffect(() => {
    loadAppData().then((loaded) => {
      setData(loaded);
      setSelectedTabId(loaded.tabs[0]?.id ?? null);
    });
  }, []);

  const selectedTab = useMemo(
    () => data.tabs.find((tab) => tab.id === selectedTabId) ?? null,
    [data.tabs, selectedTabId]
  );
  const editingStudent =
    form.type === "edit-student"
      ? selectedTab?.students.find((student) => student.id === form.studentId) ?? null
      : null;

  async function persist(next: AppData, nextSelectedId: string | null, closeForm = true) {
    try {
      await saveAppData(next);
      setData(next);
      setSelectedTabId(nextSelectedId);
      setBanner(null);
      setError(null);
      if (closeForm) {
        setForm({ type: "none" });
        setConfirm({ type: "none" });
        setDraftDates([]);
      }
    } catch {
      setBanner(strings.storageWriteError);
    }
  }

  async function apply(result: Result<AppData>, nextSelectedId: string | null, closeForm = true) {
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await persist(result.value, nextSelectedId, closeForm);
  }

  if ((form.type === "add-student" || form.type === "edit-student") && selectedTab) {
    const attendanceDates =
      form.type === "edit-student" && editingStudent
        ? editingStudent.attendanceDates
        : draftDates;
    return (
      <>
        <StudentForm
          mode={form.type === "add-student" ? "add" : "edit"}
          initial={editingStudent ?? undefined}
          attendanceDates={attendanceDates}
          error={error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
            setDraftDates([]);
          }}
          onSave={async (input: StudentInput) => {
            if (form.type === "add-student") {
              const created = addStudent(data, selectedTab.id, input);
              if (!created.ok) {
                setError(created.error);
                return;
              }
              const studentId =
                created.value.tabs.find((tab) => tab.id === selectedTab.id)?.students.slice(-1)[0]
                  ?.id ?? "";
              let next = created.value;
              for (const date of draftDates) {
                const added = addAttendanceDate(next, selectedTab.id, studentId, date);
                if (!added.ok) {
                  setError(added.error);
                  return;
                }
                next = added.value;
              }
              await persist(next, selectedTab.id);
              return;
            }
            if (!editingStudent) return;
            await apply(editStudent(data, selectedTab.id, editingStudent.id, input), selectedTab.id);
          }}
          onAddDate={async (isoDate) => {
            if (form.type === "add-student") {
              if (draftDates.includes(isoDate)) {
                setError("Ngày điểm danh đã tồn tại");
                return;
              }
              if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
                setError("Ngày điểm danh không hợp lệ");
                return;
              }
              setDraftDates((current) => [...current, isoDate].sort());
              setError(null);
              return;
            }
            if (!editingStudent) return;
            await apply(
              addAttendanceDate(data, selectedTab.id, editingStudent.id, isoDate),
              selectedTab.id,
              false
            );
          }}
          onDeleteDate={async (isoDate) => {
            if (form.type === "add-student") {
              setDraftDates((current) => current.filter((date) => date !== isoDate));
              return;
            }
            if (!editingStudent) return;
            await apply(
              deleteAttendanceDate(data, selectedTab.id, editingStudent.id, isoDate),
              selectedTab.id,
              false
            );
          }}
          onDelete={
            form.type === "edit-student" && editingStudent
              ? () => setConfirm({ type: "delete-student", studentId: editingStudent.id })
              : undefined
          }
        />
        {confirm.type === "delete-student" ? (
          <ConfirmDialog
            message={strings.confirmDeleteStudent}
            onCancel={() => setConfirm({ type: "none" })}
            onConfirm={() => apply(deleteStudent(data, selectedTab.id, confirm.studentId), selectedTab.id)}
          />
        ) : null}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{strings.appTitle}</Text>
          <Text style={styles.subtitle}>{strings.todayPrefix} {formatDisplayDate(today)}</Text>
        </View>
        {selectedTab ? (
          <View style={styles.headerActions}>
            <Pressable onPress={() => setForm({ type: "rename-tab" })}>
              <Text style={styles.link}>{strings.renameTab}</Text>
            </Pressable>
            <Pressable onPress={() => setConfirm({ type: "delete-tab" })}>
              <Text style={styles.delete}>{strings.deleteTab}</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      {banner ? <Text style={styles.banner}>{banner}</Text> : null}
      {data.tabs.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{strings.emptyTabs}</Text>
          <Pressable style={styles.primary} onPress={() => setForm({ type: "add-tab" })}>
            <Text style={styles.primaryText}>{strings.createFirstTab}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <TabBar
            tabs={data.tabs}
            selectedTabId={selectedTabId}
            onSelect={setSelectedTabId}
            onAdd={() => setForm({ type: "add-tab" })}
          />
          {selectedTab ? (
            <StudentTable
              students={selectedTab.students}
              today={today}
              onToggleAttendance={(student) =>
                apply(toggleTodayAttendance(data, selectedTab.id, student.id, today), selectedTab.id, false)
              }
              onEdit={(student) => setForm({ type: "edit-student", studentId: student.id })}
              onAdd={() => {
                setDraftDates([]);
                setForm({ type: "add-student" });
              }}
            />
          ) : null}
        </>
      )}
      {form.type === "add-tab" ? (
        <NamePrompt
          title={strings.addTab}
          error={error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
          }}
          onSave={async (name) => {
            const result = addTab(data, name);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            await persist(result.value, result.value.tabs[result.value.tabs.length - 1].id);
          }}
        />
      ) : null}
      {form.type === "rename-tab" && selectedTab ? (
        <NamePrompt
          title={strings.renameTab}
          initial={selectedTab.name}
          error={error}
          onCancel={() => {
            setForm({ type: "none" });
            setError(null);
          }}
          onSave={(name) => apply(renameTab(data, selectedTab.id, name), selectedTab.id)}
        />
      ) : null}
      {confirm.type === "delete-tab" && selectedTab ? (
        <ConfirmDialog
          message={strings.confirmDeleteTab}
          onCancel={() => setConfirm({ type: "none" })}
          onConfirm={async () => {
            const result = deleteTab(data, selectedTab.id);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            await persist(result.value, result.value.tabs[0]?.id ?? null);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f7" },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  title: { fontSize: 28, fontWeight: "700" },
  subtitle: { color: "#8e8e93", marginTop: 2 },
  headerActions: { flexDirection: "row", gap: 12 },
  link: { color: "#007aff", fontSize: 15 },
  delete: { color: "#ff3b30", fontSize: 15 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  emptyText: { fontSize: 16, textAlign: "center" },
  primary: { backgroundColor: "#007aff", borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  primaryText: { color: "#fff", fontWeight: "600" },
  banner: { color: "#ff3b30", paddingHorizontal: 16, paddingBottom: 8 },
});
```

Replace `App.tsx` with:

```tsx
import { RosterScreen } from "./src/screens/RosterScreen";

export default function App() {
  return <RosterScreen />;
}
```

- [ ] **Step 4: Run unit tests**

```powershell
npx jest --watchAll=false
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add App.tsx src
git commit -m "feat: add attendance roster screens with local persistence"
```

---

### Task 6: Windows preview check

**Files:**
- Modify: none unless a bug is found

**Interfaces:**
- Consumes: completed web app
- Produces: verified Windows browser preview

- [ ] **Step 1: Start the web preview**

```powershell
npx expo start --web
```

Expected: a localhost URL opens.

- [ ] **Step 2: Manually check the spec flows**

1. Create the first class from the empty state.
2. Create `Đàn 1`, `Múa`, and `Nhảy`. Duplicate `múa` is blocked.
3. Add a student, mark attendance, confirm `Số buổi` becomes 1 and the check turns green.
4. Tap the check again and confirm `Số buổi` returns to 0.
5. Open Edit, add date `2026-12-01`, enter `50.000`, confirm `Thành tiền: 50.000`.
6. Delete that date and confirm tuition returns to `0`.
7. Reload the page and confirm data remains.

- [ ] **Step 3: Stop the preview**

Stop Expo with `Ctrl+C`.

---

### Task 7: Publish to GitHub Pages

**Files:**
- Modify: `app.json` only if the repository name is not `student-roster`
- Create: GitHub repository `student-roster`

**Interfaces:**
- Consumes: working web app and the user's GitHub account
- Produces: public URL `https://USERNAME.github.io/student-roster/`

- [ ] **Step 1: Read the GitHub username**

The user is already logged in at `https://github.com`. Ask for the username shown on the GitHub profile, then use that exact value as `USERNAME`.

- [ ] **Step 2: Create the public repository**

Open `https://github.com/new`, set repository name `student-roster`, visibility Public, and create it with no README.

- [ ] **Step 3: Push source code**

```powershell
git remote add origin https://github.com/USERNAME/student-roster.git
git branch -M main
git add -A
git commit -m "chore: prepare GitHub Pages deploy"
git push -u origin main
```

If `origin` already exists, skip `git remote add`. If there is nothing new to commit, skip the commit and still push.

- [ ] **Step 4: Export and deploy**

```powershell
npm run deploy
```

Expected: `gh-pages` publishes `dist` to the `gh-pages` branch.

- [ ] **Step 5: Enable GitHub Pages**

In the repository: Settings → Pages → Source: Deploy from a branch → Branch: `gh-pages` / `/ (root)` → Save.

- [ ] **Step 6: Verify the live site**

Open `https://USERNAME.github.io/student-roster/` on Windows first.

Expected: the Vietnamese roster app loads. Create a class, reload, and confirm the class remains in that browser.

Then open the same URL in Safari on iPhone 14 Pro Max or iPad Air 2, use Add to Home Screen, reload, and confirm data remains on that device.

If assets 404, confirm `app.json` has `"baseUrl": "/student-roster"` and redeploy.
