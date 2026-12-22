export function shouldShowGithubTokenField(savedToken: string): boolean {
  return savedToken.trim() === "";
}

export function normalizeGithubToken(token: string): string | null {
  const value = token.trim();
  return value ? value : null;
}
