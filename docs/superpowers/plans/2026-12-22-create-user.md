# Create User Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split login and account creation so a new username is created only by **Tạo user**, and login never creates an account.

**Architecture:** `src/login.ts` exposes `loginAccount` and `createAccount`. Both validate username, password, and token, then talk to the private GitHub account file. Login loads local or online class data. Create writes an empty class list. `LoginScreen` keeps one User/Pass form and adds two buttons.

**Tech Stack:** Expo SDK 58, React Native Web, TypeScript, AsyncStorage, Jest, jest-expo

## Global Constraints

- UI language: Vietnamese
- Username rules: letters, numbers, underscore; stored in uppercase
- New user always starts with an empty class list
- Create user does not copy class data already stored on the device
- Login prefers local data for that username when it exists
- GitHub token stays hidden and auto-filled
- Do not commit unless the user asks
- Do not deploy unless the user asks
- Project path: `D:\IOS`

## File Structure

- Modify: `src/login.ts` — replace auto-create `enterAccount` with `loginAccount` and `createAccount`
- Modify: `src/components/LoginScreen.tsx` — two buttons on the same form
- Modify: `src/strings.ts` — button and error copy
- Modify: `__tests__/login.test.ts` — login and create-user cases

---

### Task 1: Login and create-user account functions

**Files:**
- Modify: `__tests__/login.test.ts`
- Modify: `src/login.ts`

**Interfaces:**
- Consumes: `normalizeUsername`, `passwordsMatch`, `readAccount`, `writeAccount`, `emptyAppData`, `hasLocalAppData`, `loadAppData`, `saveAppData`, `saveGithubToken`, `saveSession`
- Produces:
  - `loginAccount(input: { username: string; password: string; token: string }): Promise<Result<{ username: string; password: string; data: AppData }>>`
  - `createAccount(input: { username: string; password: string; token: string }): Promise<Result<{ username: string; password: string; data: AppData }>>`

- [ ] **Step 1: Write the failing tests**

Replace `__tests__/login.test.ts` with tests that call `loginAccount` and `createAccount`. Cover wrong password, prefer local data, unknown user, existing user on create, empty data on create, and ignore existing local class data on create.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx jest --watchAll=false __tests__/login.test.ts`
Expected: FAIL because `loginAccount` and `createAccount` are not exported

- [ ] **Step 3: Implement `loginAccount` and `createAccount`**

In `src/login.ts`, share input validation. `loginAccount` returns `User chưa tồn tại` when the online file is missing and never calls `writeAccount`. `createAccount` returns `User đã tồn tại` when the online file exists, otherwise writes `{ username, password, data: emptyAppData() }` and saves that empty data locally.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest --watchAll=false __tests__/login.test.ts`
Expected: PASS

### Task 2: Login screen buttons

**Files:**
- Modify: `src/strings.ts`
- Modify: `src/components/LoginScreen.tsx`

**Interfaces:**
- Consumes: `loginAccount`, `createAccount`, `SYNC_TOKEN`
- Produces: login screen with **Đăng nhập** and **Tạo user**

- [ ] **Step 1: Update strings and screen**

Add `login`, `createUser`. Keep User, Pass, and the eye toggle. Replace **Xác nhận** with **Đăng nhập**. Add **Tạo user**. Each button calls the matching account function and shows the returned error.

- [ ] **Step 2: Verify lint, types, and tests**

Run: `npx expo lint`
Run: `npx tsc --noEmit`
Run: `npx jest --watchAll=false`
Expected: all pass

- [ ] **Step 3: Browser check**

Open `http://localhost:8081/student-roster/`. Confirm the login screen shows **Đăng nhập** and **Tạo user**, and that login of an unknown user shows `User chưa tồn tại`.
