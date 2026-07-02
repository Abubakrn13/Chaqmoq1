/* Thin API client. Same-origin in production; Vite proxies /api in dev. */
const TOKEN_KEY = "chaqmoq.token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

async function req(method, path, body) {
  const res = await fetch("/api" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: "Bearer " + getToken() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    /* empty body */
  }
  if (res.status === 402) {
    // Subscription became inactive mid-session — tell the app to re-check.
    if (typeof window !== "undefined")
      window.dispatchEvent(new CustomEvent("chaqmoq:sub-inactive"));
  }
  if (!res.ok) {
    const err = new Error(data.error || "Server bilan bog'lanishda xatolik");
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (p) => req("GET", p),
  post: (p, b) => req("POST", p, b),
  put: (p, b) => req("PUT", p, b),
  del: (p) => req("DELETE", p),
};
