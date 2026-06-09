// Typed fetch wrappers. The API base resolves to a relative path during local
// dev (Vite proxies /api to the backend) and to the deploy proxy path after
// deployment. `__PORT_8000__` is replaced by deploy_website at deploy time.

const PORT_PLACEHOLDER = "__PORT_8000__";

function apiBase(): string {
  // If the placeholder was replaced at deploy time, use it (proxy path).
  if (!PORT_PLACEHOLDER.startsWith("__")) {
    return PORT_PLACEHOLDER as string;
  }
  // Local dev / single-port server: same-origin relative path.
  return "";
}

export const API_BASE = apiBase();

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    let detail = "";
    try {
      detail = JSON.stringify(await res.json());
    } catch {
      /* ignore */
    }
    throw new Error(`${res.status} ${res.statusText} ${detail}`.trim());
  }
  // Some endpoints (DELETE) may return no body.
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
