export const API_BASE_URL = "http://localhost:3001";

export function apiUrl(path) {
  const base = API_BASE_URL.replace(/\/$/, "");
  const route = path.startsWith("/") ? path : `/${path}`;
  return `${base}${route}`;
}

export function fileUrl(path) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return apiUrl(path);
}
