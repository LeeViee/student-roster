export function normalizeUsername(value: string): string | null {
  const username = value.trim().toUpperCase();
  if (!username) return null;
  if (!/^[A-Z0-9_]+$/.test(username)) return null;
  return username;
}

export function accountFileName(username: string): string {
  return `${username.toLowerCase()}.json`;
}

export function passwordsMatch(saved: string, entered: string): boolean {
  return saved === entered;
}

export const ADMIN_USERNAME = "VIET";

export function isAdmin(username: string): boolean {
  return username === ADMIN_USERNAME;
}
