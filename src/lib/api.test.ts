import { getSession } from "next-auth/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth/react", () => ({ getSession: vi.fn() }));

const FORBIDDEN = "Bạn không có quyền thực hiện thao tác này.";
const reply = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const expired = () => reply(401, { error: { code: "SESSION_EXPIRED", message: "Phiên đã hết." } });

const fetchMock = vi.fn<typeof fetch>();
const submit = vi.fn();
let forms: { method?: string; action?: string; children: { name: string; value: string }[] }[];
let api: typeof import("@/lib/api");

// Fresh module per test: the logout guard and the shared renewal are module state.
beforeEach(async () => {
  vi.resetModules();
  vi.mocked(getSession).mockReset().mockResolvedValue(null);
  fetchMock.mockReset();
  submit.mockReset();
  forms = [];
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("window", { location: { href: "" } });
  vi.stubGlobal("document", {
    createElement: (tag: string) => {
      const el = { children: [] as unknown[], appendChild: (c: unknown) => el.children.push(c), submit };
      if (tag === "form") forms.push(el as unknown as (typeof forms)[number]);
      return el;
    },
    body: { appendChild: vi.fn() },
  });
  api = await import("@/lib/api");
});

describe("ppmFetch", () => {
  it("retries once after renewing the session on 401", async () => {
    fetchMock.mockResolvedValueOnce(expired()).mockResolvedValueOnce(reply(200, { id: 1 }));

    await expect(api.ppmFetch("me")).resolves.toEqual({ id: 1 });
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe("/api/ppm/me");
    expect(submit).not.toHaveBeenCalled();
  });

  it("shares one renewal across concurrent 401s", async () => {
    let calls = 0;
    fetchMock.mockImplementation(async () => (++calls <= 3 ? expired() : reply(200, {})));

    await Promise.all([api.ppmFetch("a"), api.ppmFetch("b"), api.ppmFetch("c")]);
    expect(getSession).toHaveBeenCalledTimes(1);
  });

  it("logs out once when the retry is still 401", async () => {
    fetchMock.mockImplementation(async () => expired());

    const results = await Promise.allSettled([api.ppmFetch("a"), api.ppmFetch("b")]);
    for (const r of results) {
      expect(r.status).toBe("rejected");
      const { reason } = r as PromiseRejectedResult;
      expect(reason).toBeInstanceOf(api.PpmApiError);
      expect(reason).toMatchObject({ status: 401, code: "SESSION_EXPIRED" });
    }
    expect(submit).toHaveBeenCalledTimes(1);
    expect(forms).toHaveLength(1);
    expect(forms[0]).toMatchObject({ method: "post", action: "/api/auth/logout" });
    expect(forms[0].children).toMatchObject([{ type: "hidden", name: "next", value: "/login" }]);
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/auth/logout")).toBe(false);
  });

  it("does not log out on 403", async () => {
    fetchMock.mockResolvedValue(reply(403, { error: { code: "FORBIDDEN", message: "x" } }));

    await expect(api.ppmFetch("a")).rejects.toMatchObject({ status: 403, code: "FORBIDDEN", message: FORBIDDEN });
    expect(submit).not.toHaveBeenCalled();
  });

  it("falls back to a default error when the body is not the API shape", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502 }));

    await expect(api.ppmFetch("a")).rejects.toMatchObject({ code: "UNKNOWN_ERROR", message: "Lỗi yêu cầu (502)" });
  });

  it("returns undefined for 204", async () => {
    fetchMock.mockResolvedValue(reply(204));

    await expect(api.ppmFetch("a")).resolves.toBeUndefined();
  });

  it("sets default headers and keeps the caller's content type", async () => {
    fetchMock.mockImplementation(async () => reply(204));

    await api.ppmFetch("a");
    await api.ppmFetch("a", { method: "POST", body: "{}" });
    await api.ppmFetch("a", { method: "POST", body: "x", headers: { "content-type": "text/plain" } });

    const sent = fetchMock.mock.calls.map(([, init]) => new Headers(init?.headers));
    expect(sent.map((h) => h.get("accept"))).toEqual(Array(3).fill("application/json"));
    expect(sent.map((h) => h.get("content-type"))).toEqual([null, "application/json", "text/plain"]);
    expect(fetchMock.mock.calls[0][1]?.credentials).toBe("same-origin");
  });
});
