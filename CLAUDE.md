# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Trước khi thiết kế hoặc sửa giao diện, đọc [PRODUCT.md](./PRODUCT.md) (người dùng chính là Demand manager) và [DESIGN.md](./DESIGN.md) (màu, chữ, bố cục, chuyển động).

Web của PPM (quản lý danh mục dự án, nhiều công ty trên một bản cài). Next.js 16 CSR + BFF, đăng nhập Keycloak qua next-auth v4. Đường gọi: Trình duyệt → APISIX → Next.js (BFF) → `ppm-api` (NestJS). Biến môi trường: xem `README.md`.

## Lệnh

```bash
npm ci
npm run dev                 # tự tạo SESSION_SECRET tạm, tự bật mock khi không có OIDC_CLIENT_SECRET: form tài khoản/mật khẩu, không cần Keycloak
# SSO thật: đặt OIDC_* (gồm OIDC_CLIENT_SECRET) và PPM_API_URL trỏ tới Keycloak và ppm-api có sẵn
# tài khoản thử: an.nguyen / binh.tran, mật khẩu dev

npm run lint
npm run typecheck           # next typegen && tsc --noEmit (cần typegen cho LayoutProps/RouteContext)
npm test                    # vitest run
npm run build
npm run build:pages         # bản demo tĩnh cho GitHub Pages, ra thư mục out/

npm test -- src/lib/bff/forward.test.ts          # một file
npm test -- src/lib/permissions.test.ts -t "getMenu"   # một test theo tên
```

Trước khi commit chạy cả 4 lệnh kiểm tra. Secret truyền inline, không tạo/đọc/sửa `.env*` (trừ `.env.example`).

## Quy tắc giao diện bắt buộc

Chuẩn chung là [../CLAUDE.md](../CLAUDE.md). Các quy tắc dưới đây do chủ dự án chốt, áp dụng cho mọi màn hình và được ưu tiên khi skill gợi ý khác.

1. **Không để một chữ đứng riêng một dòng.** Áp dụng cho tiêu đề, nhãn, nút, ô bảng và đoạn văn, ở mọi khổ màn hình và cả hai ngôn ngữ. Nhãn, nút, trạng thái, tên người, ngày và số nằm trên một dòng (`whitespace-nowrap`). Thiếu chỗ thì rút ngắn chữ, nới cột hoặc bỏ cột ít dùng; không ép chữ xuống dòng.
2. **Không dùng helper text và subtext.** Không có câu giải thích dưới tiêu đề, dưới ô nhập, dưới nút, trong thẻ, và không có dòng chữ nhỏ thứ hai trong ô bảng. Nhãn phải tự rõ nghĩa. Thông tin thật sự cần thì có cột hoặc trường riêng.
3. **Mỗi thông tin xuất hiện một lần trên một màn hình.** Không lặp trạng thái, tên, số lượng, nút hay bộ lọc ở hai chỗ. Hai khối nói cùng một việc thì gộp lại.
4. **Dễ nhìn và dễ thao tác.** Mỗi vùng có một nút chính. Việc cần làm nằm ở đầu danh sách. Thông tin ít dùng thì thu gọn hoặc bỏ. Thêm một phần tử thì phải nói được người dùng cần nó để làm gì.
5. **Không hiện số đếm (n) cạnh tên mục.** Áp dụng cho menu, tab, bộ lọc, tiêu đề nhóm và nút: không viết "Chờ quyết định 3" hay "Rủi ro (3)". Có mục mới chưa xem thì hiện chấm đỏ (`NewsDot`), mở ra xem thì chấm mất. Con số chỉ được hiện khi nó là dữ liệu của màn, như chỉ số, ô bảng hoặc "1–10 trong 24" ở phân trang.
6. **Tên màn chỉ nằm ở thanh bên.** Từ 1024px không có thanh đầu trang. Tab của màn nằm trong nội dung trang, dùng `PageTabs`.
7. **Bấm được cả thẻ, cả dòng.** Thẻ hoặc dòng có một hành động mở hay chuyển trang thì bấm chỗ nào trên đó cũng chạy hành động ấy. Đánh dấu nút hoặc liên kết đó bằng `data-card-action`, thẻ bằng `data-card` (dòng bảng không cần). Không đánh dấu nút làm đổi dữ liệu.
8. **Nhất quán, không lệch thấp cao.** Cùng loại thì cùng kích thước, vị trí và thứ tự ở mọi màn.
   - Card đứng cạnh nhau cao bằng nhau. Lưới card không dùng `items-start`. Một bên là nhiều card xếp chồng thì card cuối giãn ra để hai cột thẳng mép dưới.
   - Ngoại lệ: bên phải là khung dính khi cuộn thì mỗi bên cao theo nội dung của mình. Lưới dùng `items-start`, chính khung đó `sticky`.
   - Gập, mở không làm dịch cột hay nhảy trang. Bảng có nhóm gập được thì dùng `table-fixed` và đặt độ rộng cho cột; vị trí cuộn do `useSteadyScroll` ở khung app giữ.
   - Mọi dòng của mọi bảng cao bằng nhau, theo `--table-row-height`. Không đặt `py-*` hay chiều cao riêng cho ô. Nội dung một ô tối đa hai dòng; dài hơn thì nới cột.
   - Ngoại lệ: dòng xếp thành thẻ trên điện thoại cao theo nội dung, và bảng số nhỏ đặt trong thẻ (dòng tiền theo năm).

Ba loại chữ sau không phải helper text và phải giữ:

- Thông báo lỗi, gồm cả lý do một nút đang bị khoá. Đặt cạnh chỗ lỗi và chỉ hiện khi có lỗi.
- Hậu quả của việc khó hoàn tác, đặt trong hộp thoại xác nhận.
- Nội dung nghiệp vụ do người dùng nhập, như lý do trả lại hồ sơ.

Không gắn nhãn "Dữ liệu mẫu" lên khung app.

Tên truy cập cho trình đọc màn hình (`aria-label`, `sr-only`) vẫn bắt buộc.

## Bố cục và thứ bậc thị giác của bản New

Áp dụng cho mọi màn, tab, hộp thoại và ngăn kéo của bản New. Bố cục cụ thể theo loại màn nằm ở mục Layout của `DESIGN.md`.

1. **Nhóm theo tác vụ.** Mỗi nhóm trả lời một câu hỏi hoặc phục vụ một việc, và đứng đúng thứ tự người dùng cần đọc hay thao tác.
2. **Tạo thứ bậc bằng tiêu đề, vị trí, khoảng cách và độ đậm.** Chỉ thêm viền khi cần tách vùng tương tác. Gộp thông tin trùng; chi tiết bổ sung đặt cạnh nội dung mà nó giải thích.
3. **Giữ tín hiệu định hướng.** Người dùng luôn biết mình đang ở đâu, còn thiếu gì và làm gì tiếp. Tiến độ, lỗi và lý do nút bị khóa nằm gần hành động liên quan.
4. **Icon cho thao tác phụ quen thuộc, chữ cho trạng thái và quyết định.** Nút chỉ có icon phải có tên truy cập và focus nhìn thấy được. Màu không đứng một mình: luôn kèm chữ hoặc icon.
5. **Một cột trên mobile giữ thứ tự đọc theo tác vụ.** Phần đọc sau nằm dưới phần quyết định. Kiểm bằng một luồng thật ở 375px.

## Phân công skill

Tự áp dụng khi nhận việc, không đợi người dùng nhắc. Bảng này chọn tuyến riêng cho dự án; vai trò đầy đủ của tám skill nằm trong `../CLAUDE.md`. Người dùng chỉ định skill khác thì theo người dùng.

| Việc nhận được | Skill, theo thứ tự |
|---|---|
| Màn hoặc luồng mới | `impeccable` (shape) → `modern-web-guidance` → code → `humanizer` cho chữ → `design-ops` |
| Đổi bố cục màn đang có | `design-ops` chụp hiện trạng → `impeccable` (shape phần bị đổi) → `modern-web-guidance` → code → `impeccable` (polish) → `design-ops` |
| Lệch khoảng cách, màu, font, bo góc | `design-ops` đo → `modern-web-guidance` nếu sửa HTML/CSS → sửa theo token → đo lại |
| Bảng, biểu mẫu, hộp thoại, bàn phím, responsive | `modern-web-guidance`, mỗi khả năng một truy vấn |
| Biểu đồ | `dataviz`, dùng màu trong `DESIGN.md`, không dùng bảng màu mặc định của skill |
| Chuyển động | Quy tắc Motion trong `DESIGN.md` → `motion`. Chỉ mở `motion-design` khi `DESIGN.md` chưa có quy tắc cho trường hợp đó |
| Nhãn, thông báo, thông báo lỗi | `impeccable` (clarify) → `humanizer`, sửa cả VI và EN |
| "Trông AI", "chung chung" | `unslop` chủ trì, giữ nguyên tính năng và token |
| Chỉ review giao diện | `impeccable` (critique hoặc audit) + `design-ops`, không sửa code |
| BFF, đăng nhập, quyền, token | Không dùng skill thiết kế. Đọc phần Kiến trúc và Luật bên dưới, viết test |
| Trước khi commit phần bảo mật | `security-review` |

Giới hạn trong dự án này:

- Hướng hình ảnh đã chốt trong `DESIGN.md`. Không chạy `style.mjs`, không đổi màu, font hay component theo gợi ý của skill. `design-taste-frontend` chỉ dùng cho trang ngoài app như `/login`, hoặc khi người dùng yêu cầu hướng mới.
- Bộ component của bản mới là Mantine. Không cài `motion`, `gsap` hay thư viện khác theo skill; CSS đang đủ. Cần thêm gói thì hỏi trước.
- Skill không được tự thêm số liệu, tính năng hay nút chưa có luồng. Công thức vẫn do API tính.
- Skill gợi ý thêm mô tả, chú thích, eyebrow hay thẻ số liệu thì bỏ qua, theo mục Quy tắc giao diện bắt buộc.
- Mỗi việc có một skill chủ trì phần hình ảnh. Sửa nhỏ không chạy lại `shape`.
- Xong giao diện thì kiểm VI và EN ở 375, 1366 và 1600px, bàn phím, các trạng thái, rồi chạy 4 lệnh kiểm tra. Sửa tối đa một lượt và xác nhận một lượt.
- Đổi quy tắc bố cục hoặc token thì cập nhật `DESIGN.md` trong cùng lượt.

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

**Hai bản giao diện** (`src/ui-version/`). Cookie `ppm-ui` chọn `new` (mặc định) hoặc `classic`; nút chuyển nằm cuối thanh bên. Mỗi route: `page.tsx` = `versioned(Classic, Modern)`, bản mới ở `screen.tsx` cạnh nó. `/login` cũng vậy.
- Bản mới dùng Mantine. `NewUiProvider` (`src/theme/`) chỉ bọc khung app và `/login` của bản mới; component Mantine nằm ngoài nó sẽ lỗi khi render, nên không dùng Mantine trong phần chung cho cả hai bản (`ui-switch.tsx`, `src/app/layout.tsx`).
- Màu Mantine trỏ về token của `globals.css` trong `mantine-theme.ts`. CSS Mantine nằm ở layer `mantine`, sau `base` và trước `utilities`, nên class Tailwind trên component luôn thắng. Component Mantine mới phải thêm file `*.layer.css` vào `src/theme/mantine.css`. Không nạp `baseline.css`, vì nó sửa cả bản cũ.
- `src/classic/` là bản gốc đóng băng: không sửa, không import từ bản mới. Chữ của bản cũ đè lên bằng `withClassic` (`src/i18n/classic-messages.ts`), nên đổi hoặc xoá key ở bản mới không ảnh hưởng bản cũ.
- Token của bản cũ nằm trong khối `:root[data-ui="classic"]` của `globals.css`; đổi token ở `:root` chỉ ảnh hưởng bản mới. `--spacing-*` khai báo số cứng trong `@theme` thì dùng chung, đổi là đổi cả hai.
- Bản cũ có bản shadcn riêng ở `src/classic/components/ui`. Hai bản dùng chung dữ liệu, BFF, quyền và các file logic. Sửa phần dùng chung phải mở lại cả hai. Bản cũ là mốc để đội dev đối chiếu: không đổi giá trị mà bản cũ đang đọc (màu trạng thái, công thức, thứ tự); bản mới cần khác thì đặt riêng ở bản mới.

**Bản demo tĩnh** (`scripts/build-pages.mjs`, `pages-demo/`). GitHub Pages không có server, nên script chép mã nguồn sang `.pages/`, bỏ proxy, BFF và đăng nhập thật, rồi chép đè các file trong `pages-demo/`. Mỗi cặp bản giao diện và ngôn ngữ là một bản dựng riêng: `/`, `/en`, `/classic`, `/classic/en`. Workflow `.github/workflows/pages.yml` dựng và đăng khi push lên `main`.
- Chỉ dùng dữ liệu mẫu và tài khoản thử. Trang công khai, nên không đưa dữ liệu thật vào các file demo.
- Đổi `src/lib/api.ts`, `use-callback-url.ts`, `src/ui-version/`, `src/i18n/request.ts` hoặc thêm route `[id]` thì sửa file tương ứng trong `pages-demo/` và chạy lại `npm run build:pages`.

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
  1. Trang ở `src/app/(app)/<route>/page.tsx`. Màn mới không có bản cũ thì không cần `versioned`.
  2. Thêm mục vào `NAV_ITEMS`, kèm `permission`.
  3. Trong trang: `!can(me, …)` thì render `<NoAccess />` (mẫu: `src/app/(app)/screen.tsx`).
- Web chỉ ẩn/hiện giao diện; kiểm quyền thật ở API. Công thức (NPV, chi phí, tỷ giá) chỉ tính ở API.
- Dùng next-intl cho chữ giao diện. Thêm cùng key và tham số ICU vào cặp `src/i18n/messages/{vi,en}/<module>.json`. Nhãn của component dùng chung đặt trong `shared.json`.
- Khi thêm module, đăng ký namespace cho cả VI và EN trong `src/i18n/messages/index.ts`. Xem ví dụ trong [FE-CONVENTIONS.md](./FE-CONVENTIONS.md). Kiểm tra bằng `npm test -- src/i18n/locale.test.ts`.
- Dùng Mantine qua component chung trong `src/components/shared` trước, thiếu mới gọi thẳng `@mantine/core`. Không import `radix-ui` hay shadcn vào bản mới. Trang `/login` không dùng ảnh `public/`.

**Dữ liệu, lỗi, env**
- API nghiệp vụ của ppm-api là GraphQL, một endpoint: `POST /api/ppm/graphql` qua BFF. Không thêm lời gọi REST cho nghiệp vụ; chỉ tải file và SSE dùng HTTP thường.
- Lỗi GraphQL nằm trong `errors[].extensions.code` và có thể đi kèm HTTP 200: luôn kiểm `errors`. `ppmFetch` chưa đọc `errors`, phải có hàm gọi GraphQL trước khi nối API thật.
- Kiểu dữ liệu sinh từ `schema.graphql` của ppm-api vào `src/api-types`, không sửa tay. `src/lib/me.ts` đang viết tay tạm. Server import nó bằng `import type`, vì file có hook phía client.
- Route Handler trả lỗi dạng `{ "error": { "code": string, "message": string } }`, message tiếng Việt.
- Đọc env qua `env()` / `optionalEnv()` (`src/lib/env.ts`), không dùng `process.env`. Biến mới thêm vào `EnvName` và `.env.example`. Secret không có giá trị mặc định trong code; riêng `next dev` tự sinh `SESSION_SECRET` tạm trong `next.config.ts`.
- Log không ghi token, mật khẩu, số tiền, nội dung hồ sơ.

**Tooling**
- Next 16 khác bản cũ (`proxy.ts`, `params` là Promise, không có `next lint`): đọc `node_modules/next/dist/docs/` trước khi dùng API lạ. Khối `<!-- BEGIN:nextjs-… -->` trong `AGENTS.md` do `next dev` quản lý, không sửa tay.
- Ghim version: `next-auth` 4.24.15, `typescript` 6.0.3 (eslint-config-next cần `<6.1`), `eslint` ^9. `@mantine/core` và `@mantine/hooks` phải cùng version. Cài bằng `npm ci`; thêm gói mới phải hỏi trước.
- Test đặt cạnh file nguồn (`*.test.ts`). Logic có rẽ nhánh, nhất là phần bảo mật, phải có test.
- Comment và commit message: tiếng Anh, 1 dòng.

## Chưa chốt (hỏi trước khi làm)

- Hợp đồng `/me` và `allowedActions` của ppm-api; "công ty" là tenant hay legal entity.
- Refresh token rotation khi chạy nhiều pod (chặn trùng hiện chỉ trong một process).
- Kích thước cookie phiên so với giới hạn header của APISIX.
