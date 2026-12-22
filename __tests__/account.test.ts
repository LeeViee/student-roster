import { accountFileName, isAdmin, normalizeUsername, passwordsMatch } from "../src/account";

describe("account", () => {
  test("normalizes a username for display and file name", () => {
    expect(normalizeUsername("  viet  ")).toBe("VIET");
    expect(accountFileName("VIET")).toBe("viet.json");
  });

  test("rejects an empty username", () => {
    expect(normalizeUsername("   ")).toBeNull();
  });

  test("treats only VIET as the admin", () => {
    expect(isAdmin("VIET")).toBe(true);
    expect(isAdmin("LAN")).toBe(false);
  });

  test("matches the saved password exactly", () => {
    expect(passwordsMatch("abc", "abc")).toBe(true);
    expect(passwordsMatch("abc", "ABC")).toBe(false);
  });
});
