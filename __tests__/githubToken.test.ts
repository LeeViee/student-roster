import { normalizeGithubToken, shouldShowGithubTokenField } from "../src/githubToken";

describe("github token field", () => {
  test("shows the token field when no token is saved", () => {
    expect(shouldShowGithubTokenField("")).toBe(true);
    expect(shouldShowGithubTokenField("   ")).toBe(true);
  });

  test("hides the token field when a token is already saved", () => {
    expect(shouldShowGithubTokenField("local-token")).toBe(false);
  });

  test("rejects an empty GitHub token on confirm", () => {
    expect(normalizeGithubToken("")).toBeNull();
    expect(normalizeGithubToken("   ")).toBeNull();
  });

  test("keeps a confirmed GitHub token after trimming spaces", () => {
    expect(normalizeGithubToken("  local-token  ")).toBe("local-token");
  });
});
