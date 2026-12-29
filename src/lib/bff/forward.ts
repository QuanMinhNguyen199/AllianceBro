import "server-only";

export const API_TIMEOUT_MS = 30_000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESPONSE_HEADERS = ["content-type", "content-disposition", "x-request-id"];

export function buildTargetUrl(base: string, segments: string[], search: string): URL | null {
  if (segments.some((s) => s === "" || s === "." || s === ".." || s.includes("/") || s.includes("\\"))) return null;
  const root = new URL(base.replace(/\/+$/, ""));
  const url = new URL(`${base.replace(/\/+$/, "")}/${segments.map(encodeURIComponent).join("/")}${search}`);
  const rootPath = root.pathname.replace(/\/+$/, "");
  return url.origin === root.origin && url.pathname.startsWith(`${rootPath}/`) ? url : null;
}

// Allowlist only: the browser's Cookie and Authorization must never reach the API.
export function buildForwardHeaders(req: Request, accessToken: string): Headers {
  const headers = new Headers({ Authorization: `Bearer ${accessToken}` });
  for (const name of ["Content-Type", "Accept"]) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  const requestId = req.headers.get("x-request-id");
  headers.set("X-Request-Id", requestId && UUID.test(requestId) ? requestId : crypto.randomUUID());
  return headers;
}

function apiError(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function forwardToApi(req: Request, target: URL, accessToken: string, timeoutMs = API_TIMEOUT_MS): Promise<Response> {
  const hasBody = req.method !== "GET" && req.method !== "HEAD" && req.body !== null;
  // Covers only the wait for headers: a download or SSE body may run longer.
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(new DOMException("", "TimeoutError")), timeoutMs);
  let res: Response;
  try {
    res = await fetch(target, {
      method: req.method,
      headers: buildForwardHeaders(req, accessToken),
      body: hasBody ? req.body : undefined,
      duplex: "half",
      redirect: "manual",
      signal: AbortSignal.any([req.signal, timeout.signal]),
    } as RequestInit & { duplex: "half" });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      return apiError(504, "API_TIMEOUT", "Máy chủ phản hồi quá lâu. Vui lòng thử lại.");
    }
    return apiError(502, "API_UNREACHABLE", "Không kết nối được máy chủ PPM.");
  } finally {
    clearTimeout(timer);
  }

  const headers = new Headers({ "Cache-Control": "no-store" });
  for (const name of RESPONSE_HEADERS) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  const body = [204, 205, 304].includes(res.status) ? null : res.body;
  return new Response(body, { status: res.status, headers });
}
