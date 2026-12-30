# PPM Web · Quy ước làm việc cho FE

Thiết kế theo [PRODUCT.md](./PRODUCT.md) và [DESIGN.md](./DESIGN.md). Giữ màu, chữ và component hiện có, bố cục từng màn được làm mới. Không cần giống bản Power Apps cũ.

[Thiết lập local](./README.md) · [Quy ước kỹ thuật của repo](./CLAUDE.md) · [Tra cứu design tokens](./DESIGN-TOKENS.md) · [Trang Việc của tôi](./src/app/%28app%29/page.tsx)

## Bắt đầu song song

| Người phụ trách | Việc đầu tiên | Phần tiếp theo |
|---|---|---|
| FE chính | Quản lý globals.css, AppShell, sidebar, menu và biểu mẫu | My Actions, Demand Inbox, wizard, phê duyệt và danh mục |
| FE hỗ trợ | Dựng bảng, phân trang, bộ lọc, thẻ KPI, nhãn trạng thái và phản hồi UI | Ghép vào Project Overview để review, sau đó phụ trách IT Finance, Projects và Resources |

Hai người thống nhất trước các cột, dữ liệu mẫu, trạng thái hiển thị và callback cần cho Demand Inbox và Project Overview. FE hỗ trợ đưa ví dụ sử dụng vào MR đầu tiên. FE chính kiểm tra trên cả hai màn trước khi mở rộng bộ component.

## Đặt file ở đâu?

| Đường dẫn trong src | Trách nhiệm |
|---|---|
| app/(app)/<module>/page.tsx | Chọn bản cũ hoặc bản mới bằng `versioned()` |
| app/(app)/<module>/screen.tsx | Bản mới: kiểm quyền và render màn nghiệp vụ bên trong AppShell hiện có |
| classic/ | Bản giao diện cũ, đóng băng, không sửa |
| ui-version/ | Cookie và nút chuyển hai bản giao diện |
| features/<module>/ | Màn hình, component, hook và logic riêng của module |
| theme/ | Theme, CSS và provider của Mantine, chỉ cho bản mới |
| components/shared/data-table/ | DataTable, TableFrame, Pagination, RowOpener, RowMenu, RowAction, định nghĩa cột dùng chung |
| components/shared/filters/ | FilterBar, FilterChips, ViewToggle |
| components/shared/overlays/ | AppDialog |
| components/shared/interaction/ | Bấm cả thẻ, cả dòng; IconAction |
| components/shared/forms/ | FormField, DecisionForm và các điều khiển nhập liệu dùng lại |
| components/shared/feedback/ | LoadingState, EmptyState, ErrorState, ConfirmDialog |
| components/shared/display/ | Section, StatStrip, StatCard, StatusBadge, HealthBadge, HealthCount, FlaggedDate, NewsDot, CheckProgress, PageHeader |
| components/shared/charts/ | Biểu đồ dùng chung khi có nhu cầu |
| hooks/ | Hook dùng ở nhiều module, không phụ thuộc một feature cụ thể |
| lib/formatters/ | Hàm thuần định dạng tiền, phần trăm và ngày |
| api-types/ | Kiểu sinh từ OpenAPI theo [hướng dẫn](./src/api-types/README.md) |
| types/ | Kiểu dùng chung của Web |

My Actions dùng route `/` tại `src/app/(app)/page.tsx`, với nghiệp vụ trong `src/features/my-actions/`. Các module còn lại có thư mục tương ứng dưới `app/(app)` và `features`, gồm `demands`, `business-cases`, `approvals`, `finance`, `projects`, `resources`, `portfolio` và `admin`. Đây là khung dự kiến. Chỉ thêm page.tsx và đăng ký menu khi có màn hình để sử dụng. Xóa .gitkeep khi thêm file thực đầu tiên vào thư mục đó.

### Ví dụ khi làm Project Overview

1. Đặt trang ở `src/app/(app)/projects/page.tsx`. Thống nhất permission với BE trước khi kích hoạt mục trong [NAV_GROUPS](./src/lib/nav.ts).
2. Đặt màn ở `src/features/projects/project-overview-screen.tsx`. Định nghĩa cột và thao tác đặc thù tại đây. Dùng DataTable chung để hiển thị.
3. Tạo `queries.ts` cho truy vấn và `mutations.ts` khi có thao tác ghi. Đặt các file này trong `src/features/projects/`. Tạo hooks, utils hoặc types riêng khi cần. Đặt test logic cạnh file nguồn.
4. Giữ trạng thái lọc, sắp xếp và phân trang ở màn hình. Bảng nhận dữ liệu và callback qua props. Nếu phân trang phía server, dùng tổng số bản ghi API trả về và đưa tham số truy vấn vào query key. Đổi bộ lọc thì về trang đầu.

## Màn hình con và điều hướng

### Chọn route hay component

Dùng route riêng khi người dùng cần mở trực tiếp bằng URL, tải lại hoặc chia sẻ màn hình. Đặt `page.tsx` dưới `src/app/(app)/` để dùng chung AppShell. Trang đọc tham số, kiểm quyền và gọi màn hình trong `src/features/<module>/`. Đặt biểu mẫu, hook và logic nghiệp vụ trong module. Hộp thoại xác nhận và ngăn xem nhanh có thể giữ trong `components/` của module.

Các đường dẫn dưới đây là ví dụ cho màn hình sắp triển khai. `(app)` không xuất hiện trong URL.

| Màn hình | File dưới `src/app/(app)/` | URL ví dụ |
|---|---|---|
| Demand Inbox | `demands/page.tsx` | `/demands` |
| Chi tiết nhu cầu | `demands/[id]/page.tsx` | `/demands/DM-001` |
| Tạo hồ sơ đầu tư | `business-cases/new/page.tsx` | `/business-cases/new?step=intake` |
| Chi tiết hồ sơ | `business-cases/[id]/page.tsx` | `/business-cases/BC-001` |
| Sửa hồ sơ | `business-cases/[id]/edit/page.tsx` | `/business-cases/BC-001/edit?step=projects` |
| Chi tiết dự án | `projects/[id]/page.tsx` | `/projects/PRJ-001` |
| Cấp vốn cho dự án | `finance/funding/[id]/page.tsx` | `/finance/funding/PRJ-001` |

Kiểm tra quyền của từng trang kể cả khi người dùng nhập URL trực tiếp. Khi bản ghi không tồn tại hoặc người dùng thiếu quyền, hiển thị trạng thái tương ứng và đường quay về phù hợp. Giữ các đoạn tĩnh đã dành cho menu như `/projects/plan` và `/demands/reviews` tách biệt với giá trị `[id]`.

### Sidebar, tab và quay lại danh sách

- **Hiện có** — Thanh bên là nơi duy nhất nêu tên màn. [getActiveItem](./src/lib/nav.ts) chọn đường dẫn khớp gần nhất trong các mục có quyền. Ví dụ, khi `/projects` đã được kích hoạt, `/projects/PRJ-001` sẽ giữ sáng Project Overview. Mục My Actions chỉ khớp `/`.
- **Khi làm màn con** — Giữ AppShell chung. Chỉ đăng ký mục sidebar cho màn cần truy cập trực tiếp từ menu. Tránh thêm mục riêng cho từng mã hồ sơ, thao tác chỉnh sửa hoặc bước nhập liệu.
- **Tiêu đề** — Màn có trong menu chỉ đặt `h1` ẩn cho trình đọc màn hình. Màn con đặt tên hồ sơ hoặc dự án bằng `PageHeader`, kèm nút quay về danh sách. Không dùng breadcrumb.
- **Tab** — Dùng [PageTabs](./src/components/page-tabs.tsx) trong nội dung trang. Truyền `waiting` cho tab là hàng đợi để hiện chấm đỏ, không ghi số lên nhãn. Truyền `scope` khi tab thuộc một dự án hoặc hồ sơ cụ thể.
- **Menu cha khác nhánh URL** — AppShell ánh xạ `/business-cases/*` về `/demands` để giữ sáng Hộp thư nhu cầu. [CaseHeader](./src/features/business-cases/case-header.tsx) và nút quay lại dùng chung `inboxUrl` để giữ `q`, `status`, `page`. Không nhận URL chuyển hướng tùy ý từ query.
- **Giữ trạng thái danh sách** — Đồng bộ bộ lọc, tìm kiếm, sắp xếp và số trang cần khôi phục vào query của danh sách. Ví dụ, từ `/demands?status=open&page=3` mở chi tiết rồi quay lại phải về đúng trang 3 và bộ lọc cũ. Lưu đường dẫn danh sách kèm query khi mở chi tiết. Khi mở từ liên kết trực tiếp, dùng route cha mặc định. Chỉ chấp nhận đích quay lại nội bộ thuộc các route hợp lệ của luồng.

### Wizard Business Case

Dùng chung `src/features/business-cases/business-case-wizard.tsx` cho tạo mới và chỉnh sửa. Wizard quản lý dữ liệu biểu mẫu, kiểm tra hợp lệ, lưu nháp và chuyển bước. Đặt mỗi bước trong một component dưới `steps/`.

- Dùng `?step=` với các giá trị `intake`, `projects`, `resources`, `operational-cost`, `benefits`, `simulation`, `review`. Đặt tên file theo bước, ví dụ `steps/intake.tsx`.
- Giữ dữ liệu đã nhập khi tiến hoặc lùi giữa các bước. URL chỉ xác định bước hiển thị. Khi tải lại hồ sơ đã lưu, đọc lại bản nháp theo ID.
- Kiểm tra quyền và điều kiện của bước khi vào từ URL. Nếu thiếu hoặc sai `step`, chọn bước hợp lệ đầu tiên. Nếu chưa đủ dữ liệu cho bước đích, đưa người dùng về bước cần hoàn thiện.

## Quy tắc tích hợp

- Luồng import chính là `app → features → components/shared → @mantine/core`. Shadcn và Radix chỉ còn trong `src/classic/`. Thành phần dùng chung không import ngược từ feature. Để quy tắc riêng như chọn phiên bản BC trong feature tương ứng.
- Giữ [AppShell](./src/components/app-shell.tsx) xử lý phiên và trạng thái chung. Dùng `useMe()` và `can(me, permission)` cho từng trang, trả `<NoAccess />` khi thiếu quyền. Vai trò hiển thị không quyết định quyền. API kiểm tra quyền thực tế.
- Hook React Query gọi [ppmFetch](./src/lib/api.ts) qua BFF. Mã hóa từng đoạn đường dẫn động bằng `encodeURIComponent`. Không đưa token vào props, log hoặc mã client.
- Mock BFF hiện chỉ có GET /me. Dùng fixture qua props để review giao diện khi chưa có API. Ghi rõ dữ liệu mẫu. Hai bên thống nhất hợp đồng trước khi mở rộng BFF. Không sửa tay kiểu sinh từ OpenAPI.
- FE định dạng số do API trả về. Chi phí, tỷ giá, NPV và thời gian hoàn vốn do BE tính. Xác nhận đơn vị phần trăm và mã tiền trước khi định dạng.
- Dùng [DecisionForm](./src/components/shared/forms/decision-form.tsx) cho khung chọn kết quả rồi xác nhận. Truyền `missing` (việc còn thiếu, khóa nút) và `outcome` (bước tiếp theo); điều kiện lấy từ hàm nghiệp vụ của feature.
- Dùng [DatePicker](./src/components/shared/forms/date-picker.tsx) cho trường ngày và tháng. Truyền `id` khớp với `htmlFor` của nhãn, `value` và `onValueChange`. Giá trị ngày dùng `YYYY-MM-DD`, tháng dùng `mode="month"` với `YYYY-MM`. Khi xóa, component trả về chuỗi rỗng. Chỉ định dạng theo VI/EN khi hiển thị.
- Bảng tự dựng dùng `TableFrame` để cuộn trong khung riêng. Hộp thoại dùng `AppDialog` hoặc `ConfirmDialog`. Nhóm nút đổi cách xem dùng `ViewToggle`.
- Cả thẻ hoặc dòng bấm được: thêm `data-card-action` vào nút hoặc liên kết mở chi tiết (`RowOpener` đã có sẵn; `RowAction` chỉ mở dòng khi truyền `opensRow`, không truyền cho nút làm đổi dữ liệu). Thẻ ngoài bảng thêm `data-card`. Không gắn `onClick` vào thẻ.
- Thao tác trên dòng lấy từ [row-actions.tsx](./src/components/shared/data-table/row-actions.tsx): `RowOpener` cho tên đối tượng, `RowMenu` cho sửa, xoá và thao tác phụ. Nút chỉ có biểu tượng dùng [IconAction](./src/components/shared/interaction/icon-action.tsx), không gọi thẳng `ActionIcon`.
- Dùng tên file kebab-case, component PascalCase.
- Thống nhất với team trước khi thêm dependency hoặc thay đổi globals.css, nav.ts và cấu hình dùng chung.

## Bản dịch VI/EN theo module

Mỗi nhóm bản dịch có hai file cùng tên trong [messages/vi](./src/i18n/messages/vi/) và [messages/en](./src/i18n/messages/en/). Ứng dụng mặc định dùng tiếng Việt và lưu lựa chọn trong cookie `ppm-locale`. Đổi ngôn ngữ giữ nguyên URL.

| Nội dung | File | Namespace |
|---|---|---|
| Đăng nhập, tài khoản, thông báo chung | `common.json` | `common` |
| Tên màn hình, thao tác trên menu | `navigation.json`, `menu.json` | `nav`, `menu` |
| Phân trang, bộ lọc, hộp thoại, trạng thái dùng chung | `shared.json` | `shared` |
| Việc của tôi | `my-actions.json` | `actions` |
| Thông tin tài khoản, vai trò, quyền | `home.json`, `role.json`, `permission.json` | `home`, `role`, `permission` |

1. Khi sửa một nhãn, thêm hoặc sửa cùng key và tham số ICU trong cả hai file. Ví dụ, `useTranslations("actions")` đọc trực tiếp key `today` trong `my-actions.json`. Không bọc thêm `actions` bên trong JSON.
2. Khi thêm module, tạo cặp file kebab-case và đăng ký cả hai bản dịch trong [messages/index.ts](./src/i18n/messages/index.ts). Ví dụ, với Project Management, tạo `vi/projects.json` và `en/projects.json`, import rồi thêm `projects` vào cả hai object `vi` và `en`.
3. Dùng `useTranslations` trong component. Với ngày và số, dùng `useFormatter` hoặc truyền locale hiện tại vào hàm dùng chung trong `src/lib/formatters`.
4. Chạy `npm test -- src/i18n/locale.test.ts` và kiểm tra màn hình ở cả hai ngôn ngữ trước khi tạo MR.

## Trước khi bàn giao

- [ ] Kiểm tra có dữ liệu, đang tải, không có dữ liệu, không có kết quả lọc, lỗi và thiếu quyền.
- [ ] Với màn con, thử mở URL trực tiếp, tải lại, quay lại danh sách đã lọc và kiểm tra menu cha. Với wizard, thử tiến, lùi và nhập sai bước trên URL.
- [ ] Kiểm tra bàn phím, focus, nhãn dài và thao tác gửi lặp khi áp dụng.
- [ ] Đối chiếu với DESIGN.md tại 375, 1366 và 1600 px, ở cả hai ngôn ngữ. Kèm ảnh chụp.
- [ ] Chạy `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` và `git diff --check`.
- [ ] Review chéo. Ghi rõ phần còn dùng mock hoặc chờ hợp đồng API.
