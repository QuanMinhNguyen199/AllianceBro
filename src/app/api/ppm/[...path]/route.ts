import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { applySessionCookies, getFreshToken } from "@/lib/auth/session";
import { buildTargetUrl, forwardToApi } from "@/lib/bff/forward";
import { buildMeFixture } from "@/lib/bff/me.fixture";
import { env, optionalEnv } from "@/lib/env";
import { isSameOrigin } from "@/lib/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function error(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

async function handle(req: NextRequest, { params }: RouteContext<"/api/ppm/[...path]">) {
  if (req.method !== "GET" && req.method !== "HEAD" && !isSameOrigin(req)) {
    return error(403, "FORBIDDEN_ORIGIN", "Yêu cầu không hợp lệ.");
  }

  const { token, cookies, unavailable } = await getFreshToken(req);
  if (unavailable) {
    return error(503, "AUTH_UNAVAILABLE", "Hệ thống đăng nhập tạm thời gián đoạn. Vui lòng thử lại.");
  }
  // Every response from here on must carry the refreshed cookies, or a rotated refresh token is lost.
  const reply = (res: NextResponse) => applySessionCookies(res, cookies);
  if (!token?.accessToken || token.error) {
    return reply(error(401, "SESSION_EXPIRED", "Phiên đăng nhập đã hết. Vui lòng đăng nhập lại."));
  }

  const { path } = await params;
  if (optionalEnv("PPM_API_MOCK") === "1") {
    if (req.method === "GET" && path.length === 1 && path[0] === "me") {
      const me = buildMeFixture({ sub: token.sub!, name: token.name, email: token.email });
      return reply(NextResponse.json(me, { headers: { "Cache-Control": "no-store" } }));
    }
    return reply(error(501, "NOT_MOCKED", "Chức năng này chưa có dữ liệu giả lập."));
  }

  const target = buildTargetUrl(env("PPM_API_URL"), path, req.nextUrl.search);
  if (!target) return reply(error(400, "BAD_PATH", "Đường dẫn không hợp lệ."));

  const res = await forwardToApi(req, target, token.accessToken);
  return reply(new NextResponse(res.body, res));
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
