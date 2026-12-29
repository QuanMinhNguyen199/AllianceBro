# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Web của PPM (quản lý danh mục dự án, nhiều công ty trên một bản cài). Next.js 16 CSR + BFF, đăng nhập Keycloak qua next-auth v4. Đường gọi: Trình duyệt → APISIX → Next.js (BFF) → `ppm-api` (NestJS). Biến môi trường: xem `README.md`.

## Lệnh

```bash
npm ci
SESSION_SECRET=$(openssl rand -base64 32) PPM_API_MOCK=1 npm run dev   # mock: form tài khoản/mật khẩu, không cần Keycloak
# SSO thật: bỏ PPM_API_MOCK, đặt OIDC_* và PPM_API_URL trỏ tới Keycloak và ppm-api có sẵn
# tài khoản thử: an.nguyen / binh.tran, mật khẩu dev

npm run lint
npm run typecheck           # next typegen && tsc --noEmit (cần typegen cho LayoutProps/RouteContext)
npm test                    # vitest run
npm run build

npm test -- src/lib/bff/forward.test.ts          # một file
npm test -- src/lib/permissions.test.ts -t "getMenu"   # một test theo tên
```

Trước khi commit chạy cả 4 lệnh kiểm tra. Secret truyền inline, không tạo/đọc/sửa `.env*` (trừ `.env.example`).

## Kiến trúc

**Phiên và token.** Token Keycloak chỉ nằm trong cookie JWE HttpOnly của next-auth (`next-auth.session-token`, có thể chia `.0`, `.1`…; tên `__Secure-` khi `NEXTAUTH_URL` là https). Session trả cho trình duyệt chỉ có `{expires, user:{name,email}, error}`. Có hai đường refresh dùng chung `refreshAccessToken` trong `src/lib/auth/options.ts`:
- jwt callback của next-auth (khi client gọi `/api/auth/session`);
- `getFreshToken` trong `src/lib/auth/session.ts` (khi BFF chuyển tiếp): tự refresh rồi tự encode và ghi lại cookie. File này chép cách next-auth 4.24.15 chia cookie; nâng version next-auth phải kiểm lại.

Refresh chặn trùng theo `refreshToken`. Chỉ Keycloak 400/401 mới thành `error: "RefreshAccessTokenError"` (phiên hỏng). 5xx, lỗi mạng hoặc timeout thì ném `RefreshUnavailableError`: giữ phiên, BFF trả 503 `AUTH_UNAVAILABLE`.

**Đăng nhập mock** (`src/lib/auth/mock-login.ts`): khi `PPM_API_MOCK=1`, provider `mock` (next-auth Credentials) thay hẳn Keycloak, `/login` hiện form mật khẩu và logout về thẳng `/login`. Tắt biến này thì mọi tài khoản thử bị từ chối và SSO dùng lại như cũ.

**`src/proxy.ts`** (Next 16 thay `middleware.ts`) chặn mọi route trừ `/login`, `/api/auth/*`, `/_next/*`, `/favicon.ico`. Chưa đăng nhập: `/api/*` → 401 `SESSION_EXPIRED`, trang → redirect `/login?callbackUrl=…`. File trong `public/` cũng bị chặn.

**BFF `src/app/api/ppm/[...path]/route.ts`**, thứ tự cố định:
1. method ghi phải qua `isSameOrigin` (403);
2. `getFreshToken` (503 / 401);
3. mock khi `PPM_API_MOCK=1` (chỉ `GET me`, chạy cả ở production build; không bật ở môi trường khách hàng);
4. `buildTargetUrl` dưới `PPM_API_URL` (đã gồm `/api/v1`), path lạ → 400;
5. `forwardToApi` (`src/lib/bff/forward.ts`): allowlist header hai chiều, `redirect: "manual"`, stream body nguyên văn.

Timeout 30s chỉ tính tới lúc có header (để tải file và SSE không bị cắt), gộp với `req.signal`. Không đổi lại thành `AbortSignal.timeout`.

**Logout** `POST /api/auth/logout`: kiểm Origin, xoá mọi chunk cookie, trả **303** tới end-session của Keycloak (có `id_token_hint`). Không trả JSON, vì JSON làm lộ id_token cho JS. Client gọi `handleUnauthorizedLogout()` để submit form ẩn.

**Client.** Mọi màn hình là client component dùng React Query (`src/app/providers.tsx`).
- `ppmFetch` (`src/lib/api.ts`) gọi `/api/ppm/<path>`: 401 thì làm mới phiên (dùng chung một `getSession()`), thử lại 1 lần, vẫn 401 thì đăng xuất một lần; 403 báo không có quyền, không đăng xuất.
- `useMe()` (`src/lib/me.ts`) lấy `/me`.
- `AppShell` xử lý các trạng thái đang tải, lỗi, 403 và không có quyền; trạng thái nào cũng có nút đăng xuất.
- Menu: `NAV_ITEMS` (`src/lib/nav.ts`) lọc bằng `getMenu(me)` / `can(me, permission)` theo `me.permissions`.

**Test.** Vitest env node, không có DOM, nên component UI chưa có test. Alias `@` → `src`, `server-only` → stub; env và global tự gỡ sau mỗi test. Route/session/proxy test dựng `NextRequest` thật, tạo cookie bằng `encode` của `next-auth/jwt`, và mock `fetch` hoặc `@/lib/auth/session`.

## Luật khi viết code

**Token và đường gọi** (vi phạm là hỏng, dù vẫn chạy)
- Trình duyệt chỉ gọi Route Handler của Next.js, không gọi thẳng `ppm-api`, không tự `fetch("/api/ppm/...")`: dùng `ppmFetch`.
- Đoạn động trong path của `ppmFetch` phải qua `encodeURIComponent`, vì `../` thô sẽ thoát khỏi `/api/ppm`.
- Không đưa access/refresh/id token vào session callback, JSON trả về, props hay log.
- File phía server đọc env hoặc token thì dòng đầu là `import "server-only"`.

**BFF**
- Giữ nguyên kiểm path và origin trong `buildTargetUrl`.
- Header gửi sang API chỉ gồm `Authorization`, `Content-Type`, `Accept`, `X-Request-Id`. Không chuyển `Cookie`/`Authorization` của client.
- Header trả về trình duyệt chỉ gồm `Content-Type`, `Content-Disposition`, `X-Request-Id`, kèm `Cache-Control: no-store`.

**Quyền và màn hình**
- Kiểm quyền chỉ qua `can()`. `roleCode`/`scopeType` chỉ dùng để hiển thị. Không hard-code tên role hay thứ tự gate.
- Màn hình mới:
  1. Trang ở `src/app/(app)/<route>/page.tsx`.
  2. Thêm mục vào `NAV_ITEMS`, kèm `permission`.
  3. Trong trang: `!can(me, …)` thì render `<NoAccess />` (mẫu: `src/app/(app)/page.tsx`).
- Web chỉ ẩn/hiện giao diện; kiểm quyền thật ở API. Công thức (NPV, chi phí, tỷ giá) chỉ tính ở API.
- Dùng next-intl cho chữ giao diện. Thêm cùng key và tham số ICU vào cặp `src/i18n/messages/{vi,en}/<module>.json`. Nhãn của component dùng chung đặt trong `shared.json`.
- Khi thêm module, đăng ký namespace cho cả VI và EN trong `src/i18n/messages/index.ts`. Xem ví dụ trong [FE-CONVENTIONS.md](./FE-CONVENTIONS.md). Kiểm tra bằng `npm test -- src/i18n/locale.test.ts`.
- Dùng shadcn ở `src/components/ui`. Trang `/login` không dùng ảnh `public/`.

**Dữ liệu, lỗi, env**
- API nghiệp vụ của ppm-api là GraphQL, một endpoint: `POST /api/ppm/graphql` qua BFF. Không thêm lời gọi REST cho nghiệp vụ; chỉ tải file và SSE dùng HTTP thường.
- Lỗi GraphQL nằm trong `errors[].extensions.code` và có thể đi kèm HTTP 200: luôn kiểm `errors`. `ppmFetch` chưa đọc `errors`, phải có hàm gọi GraphQL trước khi nối API thật.
- Kiểu dữ liệu sinh từ `schema.graphql` của ppm-api vào `src/api-types`, không sửa tay. `src/lib/me.ts` đang viết tay tạm. Server import nó bằng `import type`, vì file có hook phía client.
- Route Handler trả lỗi dạng `{ "error": { "code": string, "message": string } }`, message tiếng Việt.
- Đọc env qua `env()` / `optionalEnv()` (`src/lib/env.ts`), không dùng `process.env`. Biến mới thêm vào `EnvName` và `.env.example`. Secret không có giá trị mặc định.
- Log không ghi token, mật khẩu, số tiền, nội dung hồ sơ.

**Tooling**
- Next 16 khác bản cũ (`proxy.ts`, `params` là Promise, không có `next lint`): đọc `node_modules/next/dist/docs/` trước khi dùng API lạ. Khối `<!-- BEGIN:nextjs-… -->` trong `AGENTS.md` do `next dev` quản lý, không sửa tay.
- Ghim version: `next-auth` 4.24.15, `typescript` 6.0.3 (eslint-config-next cần `<6.1`), `eslint` ^9. Cài bằng `npm ci`; thêm gói mới phải hỏi trước.
- Test đặt cạnh file nguồn (`*.test.ts`). Logic có rẽ nhánh, nhất là phần bảo mật, phải có test.
- Comment và commit message: tiếng Anh, 1 dòng.

## Chưa chốt (hỏi trước khi làm)

- Hợp đồng `/me` và `allowedActions` của ppm-api; "công ty" là tenant hay legal entity.
- Refresh token rotation khi chạy nhiều pod (chặn trùng hiện chỉ trong một process).
- Kích thước cookie phiên so với giới hạn header của APISIX.
