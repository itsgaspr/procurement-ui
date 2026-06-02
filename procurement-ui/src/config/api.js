export const API_BASE_URL = "http://localhost:3001";

export function apiUrl(path) {
    const base = API_BASE_URL.replace(/\/$/, "");
    const route = path.startsWith("/") ? path : `/${path}`;
    return `${base}${route}`;
}
