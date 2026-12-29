import { describe, expect, it, vi } from "vitest";
import { API_TIMEOUT_MS, buildForwardHeaders, buildTargetUrl, forwardToApi } from "./forward";

const BASE = "http://api/api/v1";
const TARGET = new URL(`${BASE}/x`);

function stubFetch(impl: typeof fetch) {
  const fetchMock = vi.fn<typeof fetch>(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const get = () => new Request("http://web/api/ppm/x");

describe("buildTargetUrl", () => {
  it("builds url under base path", () => {
    expect(buildTargetUrl(BASE, ["business-cases", "123"], "?a=1")?.href).toBe(`${BASE}/business-cases/123?a=1`);
    expect(buildTargetUrl(`${BASE}/`, ["me"], "")?.href).toBe(`${BASE}/me`);
  });

  it("rejects traversal and encoded separators", () => {
    for (const segment of ["..", ".", "a/b", "a\\b", ""]) {
      expect(buildTargetUrl(BASE, [segment], "")).toBeNull();
    }
    const url = buildTargetUrl(BASE, ["%2e%2e"], "");
    expect(url?.pathname).toBe("/api/v1/%252e%252e");
  });

  it("keeps the query string verbatim", () => {
    const search = "?q=B%E1%BA%A3o%20hi%E1%BB%83m&x=a%26b";
    expect(buildTargetUrl(BASE, ["demands"], search)?.href).toBe(`${BASE}/demands${search}`);
  });
});

describe("buildForwardHeaders", () => {
  it("forwards only allowed headers", () => {
    const req = new Request("http://web/x", {
      headers: {
        cookie: "next-auth.session-token=secret",
        authorization: "Bearer evil",
        "x-forwarded-for": "1.2.3.4",
        "content-type": "application/json",
      },
    });
    const headers = buildForwardHeaders(req, "server-token");
    expect([...headers.keys()].sort()).toEqual(["authorization", "content-type", "x-request-id"]);
    expect(headers.get("authorization")).toBe("Bearer server-token");
  });

  it("keeps a valid X-Request-Id and replaces an invalid one", () => {
    const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
    const withId = (value: string) =>
      buildForwardHeaders(new Request("http://web/x", { headers: { "x-request-id": value } }), "t").get("x-request-id");
    expect(withId(id)).toBe(id);
    expect(withId("nope")).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("forwardToApi", () => {
  it("returns 204 with an empty body", async () => {
    stubFetch(async () => new Response(null, { status: 204 }));
    const res = await forwardToApi(get(), TARGET, "t");
    expect(res.status).toBe(204);
    expect(res.body).toBeNull();
  });

  it("passes binary response bodies through unchanged", async () => {
    const bytes = new Uint8Array([0, 255, 1, 2]);
    stubFetch(
      async () =>
        new Response(bytes, {
          headers: { "content-disposition": "attachment; filename=a.bin", "set-cookie": "a=1", "x-powered-by": "api" },
        }),
    );
    const res = await forwardToApi(get(), TARGET, "t");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
    expect(res.headers.get("content-disposition")).toBe("attachment; filename=a.bin");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(res.headers.get("x-powered-by")).toBeNull();
  });

  it("forwards the request body and method", async () => {
    const fetchMock = stubFetch(async () => new Response("{}"));
    const req = new Request("http://web/x", { method: "POST", body: "payload" });
    await forwardToApi(req, TARGET, "t");
    const init = fetchMock.mock.calls[0][1]!;
    expect(init.method).toBe("POST");
    expect(await new Response(init.body).text()).toBe("payload");
  });

  it("returns 504 API_TIMEOUT on timeout", async () => {
    stubFetch(async () => Promise.reject(new DOMException("", "TimeoutError")));
    const res = await forwardToApi(get(), TARGET, "t");
    expect(res.status).toBe(504);
    expect((await res.json()).error.code).toBe("API_TIMEOUT");
    expect(API_TIMEOUT_MS).toBe(30_000);
  });

  // Mimics undici: aborting the fetch signal also errors the response body stream.
  function stubSlowBody(delayMs: number) {
    const fetchMock = vi.fn<typeof fetch>(async (_url, init) => {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          const chunk = setTimeout(() => {
            controller.enqueue(new TextEncoder().encode("late"));
            controller.close();
          }, delayMs);
          init!.signal!.addEventListener("abort", () => {
            clearTimeout(chunk);
            controller.error(init!.signal!.reason);
          });
        },
      });
      return new Response(body);
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("does not cut a slow response body after headers arrive", async () => {
    stubSlowBody(50);
    const res = await forwardToApi(get(), TARGET, "t", 10);
    expect(await res.text()).toBe("late");
  });

  it("returns 504 API_TIMEOUT when headers never arrive", async () => {
    stubFetch(
      (_url, init) => new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason))),
    );
    const res = await forwardToApi(get(), TARGET, "t", 10);
    expect(res.status).toBe(504);
  });

  it("stops the upstream body when the client disconnects", async () => {
    stubSlowBody(50);
    const client = new AbortController();
    const res = await forwardToApi(new Request("http://web/x", { signal: client.signal }), TARGET, "t");
    client.abort();
    await expect(res.text()).rejects.toThrow();
  });

  it("returns 502 API_UNREACHABLE on network error", async () => {
    stubFetch(async () => Promise.reject(new TypeError("fetch failed")));
    const res = await forwardToApi(get(), TARGET, "t");
    expect(res.status).toBe(502);
    expect((await res.json()).error.code).toBe("API_UNREACHABLE");
  });

  it("does not follow redirects", async () => {
    const fetchMock = stubFetch(async () => new Response(null, { status: 302, headers: { location: "http://evil" } }));
    const res = await forwardToApi(get(), TARGET, "t");
    expect(fetchMock.mock.calls[0][1]?.redirect).toBe("manual");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBeNull();
  });
});
