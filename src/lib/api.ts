import { getSession } from "next-auth/react";

export class PpmApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "PpmApiError";
  }
}

let isLoggingOut = false;

// One session renewal shared by every request that got 401 at the same moment.
let sessionRenewal: Promise<unknown> | null = null;

function renewSession(): Promise<unknown> {
  // /api/auth/session runs NextAuth's jwt callback, which renews the access token and the cookie.
  sessionRenewal ??= getSession()
    .catch(() => null)
    .finally(() => {
      sessionRenewal = null;
    });
  return sessionRenewal;
}

export async function handleUnauthorizedLogout(): Promise<void> {
  if (typeof window === "undefined" || isLoggingOut) return;
  isLoggingOut = true;

  // A form, not fetch: the 303 target carries the id_token, which scripts must never read.
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/api/auth/logout";
  const next = document.createElement("input");
  next.type = "hidden";
  next.name = "next";
  next.value = "/login";
  form.appendChild(next);
  document.body.appendChild(form);
  form.submit();
}

/** Calls the BFF, retrying once after a 401; callers must encodeURIComponent dynamic path segments (a raw `../` escapes /api/ppm). */
export async function ppmFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("accept")) headers.set("accept", "application/json");
  if (typeof init?.body === "string" && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const send = () => fetch(`/api/ppm/${path}`, { ...init, headers, credentials: "same-origin" });

  let res = await send();
  if (res.status === 401 && typeof window !== "undefined" && !init?.signal?.aborted) {
    await renewSession();
    res = await send();
  }

  if (!res.ok) {
    const error = (await res.json().catch(() => null))?.error;
    const code: string = error?.code || "UNKNOWN_ERROR";
    let message: string = error?.message || `Lỗi yêu cầu (${res.status})`;
    if (res.status === 401) void handleUnauthorizedLogout();
    if (res.status === 403) message = "Bạn không có quyền thực hiện thao tác này.";
    throw new PpmApiError(code, message, res.status);
  }

  return (res.status === 204 ? undefined : await res.json()) as T;
}
