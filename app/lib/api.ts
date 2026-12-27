export const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN || "https://ji-africa-backend.onrender.com";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || `${API_ORIGIN}/api`;

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem("ji_token");
  } catch {
    return null;
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
