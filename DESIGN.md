---
name: PPM
description: Giao diện quản lý danh mục dự án, ưu tiên quản lý nhu cầu (Demand manager)
colors:
  primary: "#0b3e85"
  primary-hover: "#0a356f"
  primary-foreground: "#ffffff"
  accent: "#eef3fc"
  background: "#f9f9f7"
  workspace: "#ffffff"
  card: "#ffffff"
  foreground: "#1a2230"
  ink-secondary: "#3f4858"
  muted: "#f3f5f8"
  muted-foreground: "#596273"
  border: "#e3e7ed"
  input: "#868d99"
  success: "#0a5c0a"
  success-subtle: "#eaf8eb"
  success-border: "#cdefd1"
  warning: "#6b5410"
  warning-subtle: "#fff9ec"
  warning-border: "#f7e7bd"
  danger: "#ac2929"
  danger-subtle: "#fdeded"
  danger-border: "#f3c9c9"
  info: "#1d4ed8"
  info-subtle: "#eaf1fe"
  info-border: "#cfe0fb"
  review: "#6b3fa0"
  review-subtle: "#f3edfb"
  review-border: "#dccdf2"
  destructive: "#d03b3b"
  chart-2: "#008300"
  chart-3: "#e34948"
  chart-5: "#fab219"
  sidebar: "#0a2b5e"
  sidebar-foreground: "#d3def0"
  sidebar-muted: "#a3b7d8"
  sidebar-accent: "#1c4282"
  notify: "#fb5047"
typography:
  page-title:
    fontFamily: "Segoe UI, Geist, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "2rem"
  section:
    fontFamily: "Segoe UI, Geist, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: "1.75rem"
  card-title:
    fontFamily: "Segoe UI, Geist, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  body:
    fontFamily: "Segoe UI, Geist, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
  caption:
    fontFamily: "Segoe UI, Geist, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: "1rem"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.primary-foreground}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    height: "36px"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    height: "36px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "16px"
  status-badge:
    typography: "{typography.body}"
  table-header:
    textColor: "{colors.muted-foreground}"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.sidebar-accent}"
    textColor: "#ffffff"
    rounded: "{rounded.lg}"
    height: "34px"
---

# Design System: PPM

Ghi từ code ngày 30/12/2026, cho bản giao diện mới. Bản cũ nằm trong `src/classic/`, đóng băng và không theo tài liệu này. Giá trị gốc nằm trong [globals.css](./src/app/globals.css), tên class để dùng nằm trong [DESIGN-TOKENS.md](./DESIGN-TOKENS.md). Nếu ba nơi khác nhau, `globals.css` đúng. Người dùng và mục tiêu sản phẩm nằm trong [PRODUCT.md](./PRODUCT.md).

**Đã chốt:** giữ xanh thương hiệu và Segoe UI. Bố cục từng màn được thiết kế lại và không cần giống bản Power Apps cũ.

## Overview

**Creative North Star: "Bàn điều phối"** (đề xuất, chờ duyệt)

Giao diện giống một bàn điều phối gọn gàng: thanh bên xanh đậm để định vị, vùng làm việc trắng, chữ rõ, và màu chỉ sáng lên ở chỗ cần người xử lý. Demand manager phải thấy hồ sơ cần xử lý trước khi thấy số liệu.

Mật độ vừa phải, thiên về bảng và thẻ. Xanh đậm giữ vai trò hành động và vị trí hiện tại. Năm tông trạng thái mang nghĩa nghiệp vụ, không dùng để trang trí.

**Key Characteristics:**

- Một màu chính, năm tông trạng thái.
- Thanh bên xanh đậm là nơi duy nhất nêu tên màn. Vùng làm việc trắng, phân lớp bằng viền thay cho bóng.
- Một họ chữ, năm cỡ, hai độ đậm nhấn (500 và 600).
- Số liệu thẳng cột, tiền luôn kèm mã tiền tệ.

## Colors

Một màu xanh đậm nghiêm túc trên nền trung tính, thêm các tông trạng thái có độ tương phản cao.

### Primary

- **Xanh điều phối** (`primary`): nút chính, mục đang chọn, liên kết, vòng focus.
- **Xanh sương** (`accent`): nền mục đang chọn, nền khi rê chuột lên nút viền.

### Secondary

Trạng thái là chấm tròn kèm chữ cùng tông. Bộ ba nền nhạt, chữ đậm và viền chỉ dùng cho khối thông báo và ô ma trận:

| Tông | Dùng cho |
|---|---|
| `success` | Xanh, hoàn thành, đã duyệt |
| `warning` | Vàng, có rủi ro, bị trả về, tạm hoãn |
| `danger` | Đỏ, quá hạn, trễ mốc, từ chối, dừng |
| `info` | Bản nháp, chờ khởi động, đang lập kế hoạch |
| `review` | Đang xét duyệt, đang thực hiện |

`destructive` chỉ dùng cho hành động phá huỷ. Trạng thái xấu dùng `danger`.

### Tertiary

`chart-2`, `chart-3`, `chart-5` dành cho biểu đồ, cùng với `primary` và `review`. Vàng `chart-5` còn đánh dấu một đối tượng trên nền xanh đậm, như ở trang đăng nhập.

### Neutral

- `workspace`: nền vùng làm việc trong app, màu trắng.
- `sidebar`, `sidebar-accent`: nền thanh bên và nền mục đang mở. Vạch vàng `sidebar-marker` đánh dấu mục đang mở.
- `background`: nền trang ngoài app và nền nút viền.
- `card`: thẻ, bảng.
- `foreground`, `ink-secondary`, `muted-foreground`: chữ chính, chữ phụ, chú thích.
- `border`, `input`: viền khối, viền ô nhập.

### Chấm đỏ

`notify` chỉ dùng cho `NewsDot`: có mục mới người dùng chưa mở xem. Không dùng cho lỗi hoặc quá hạn, hai việc đó dùng `danger`.

### Named Rules

**The Màu Có Nghĩa Rule.** Nếu bỏ màu đi mà người đọc không mất thông tin nào, màu đó không nên có ở đó.

**The Nhãn Đi Kèm Rule.** Mọi trạng thái đều có chữ. Mã lạ dùng tông trung tính và vẫn hiện nhãn.

## Typography

**Display Font:** Segoe UI (dự phòng Geist)
**Body Font:** Segoe UI (dự phòng Geist)

**Character:** Quen mắt trên máy Windows văn phòng, hiển thị dấu tiếng Việt rõ. Thứ bậc đến từ cỡ và độ đậm, không đến từ font thứ hai.

### Hierarchy

- **Page title** (600, 24/32px): tên hồ sơ hoặc dự án ở màn con. Màn có trong menu thì `h1` chỉ dành cho trình đọc màn hình.
- **Section** (600, 20/28px): con số chính của dải chỉ số.
- **Card title** (600, 16/24px): tiêu đề thẻ và nhóm bảng.
- **Body** (400, 14/20px): nội dung chính, ô bảng, ô nhập.
- **Caption** (400 hoặc 500, 12/16px): nhãn trục và chú giải biểu đồ.

Trang đăng nhập là ngoại lệ duy nhất, có chữ lớn tới 44px.

### Named Rules

**The Không Chữ Lẻ Rule.** Không dòng nào chỉ có một chữ. `globals.css` đã đặt `text-wrap-style` cho tiêu đề và đoạn văn. Nhãn, nút, tên người, ngày và số dùng `whitespace-nowrap`. `noOrphan()` nối hai từ đầu và hai từ cuối; `DataTable` tự áp dụng cho tiêu đề cột và ô chữ.

**The Không Chữ Phụ Rule.** Không helper text, không dòng chữ nhỏ thứ hai dưới nội dung chính. Ngoại lệ nằm trong [CLAUDE.md](./CLAUDE.md).

**The Không Số Đếm Rule.** Không ghi số lượng cạnh tên menu, tab, bộ lọc, nhóm hoặc nút. Có mục mới thì hiện chấm đỏ.

**The Số Thẳng Cột Rule.** Cột số và tiền căn phải, dùng chữ số đều chiều rộng.

**The Không 700 Rule.** Độ đậm cao nhất là 600.

## Layout

Khung app gồm thanh bên và vùng làm việc cuộn riêng. Từ 1024px không có thanh đầu trang.

| | Dưới 1024px | 1024–1599px | Từ 1600px |
|---|---:|---:|---:|
| Thanh trên cùng | 52px | không có | không có |
| Thanh bên | ẩn, mở dạng ngăn kéo | 240px | 240px |
| Lề vùng làm việc | 16px | 24px | 32px |
| Ô điều khiển | 36px | 36px | 36px |
| Hàng bảng | 48px | 48px | 48px |

- Thanh bên thu gọn còn dải biểu tượng 56px. Xem mục Navigation.
- Khoảng cách theo bội số 4px. Trong nhóm dùng 8 và 12px, giữa các khối dùng 16 và 20px.
- Màn có nhiều nội dung thì chia tab bằng `PageTabs`, nằm trong trang. Phần áp dụng cho mọi tab (chọn dự án, tên hồ sơ) nằm trên hàng tab; ô tìm kiếm và bộ lọc nằm cùng hàng tab.
- Bảng rộng cuộn trong khung riêng, cột đầu ghim lại.

**Thứ tự cho màn của Demand manager:** hồ sơ cần xử lý, danh sách đầy đủ, rồi đến số liệu chi tiết.

**Bố cục mẫu** (đã dựng ở hộp thư nhu cầu và hồ sơ):

- **Hộp thư:** một hàng gồm ô tìm kiếm và nút tạo, một hàng bộ lọc (đầu tiên là "Cần xử lý"), rồi một bảng 10 dòng. Hồ sơ cần xử lý luôn đứng đầu bảng. Mỗi ô một dòng chữ.
- **Chi tiết hồ sơ:** tên, trạng thái, mã và các nút nằm trên cùng của trang; rồi tiến độ duyệt đặt cạnh tóm tắt. Số ngày chờ và lý do trả lại nằm ngay tại bước duyệt liên quan, không có khối thông báo riêng.
- **Biểu mẫu nhiều bước:** thanh bước ở trên, thanh nút Quay lại, Lưu nháp, Tiếp tục dính ở đáy.

## Elevation & Depth

Bề mặt phẳng. Lớp được tách bằng thanh bên xanh đậm, nền trắng và viền 1px.

### Shadow Vocabulary

- **Lớp nổi** (`shadow-md`, `shadow-lg`): menu, danh sách chọn, chú giải biểu đồ.
- **Thanh bên hé mở** (`shadow-2xl`): lớp nổi duy nhất che lên trang mà không có nền tối.
- **Phần tử đang chọn** (`shadow-sm`): tab và bộ lọc dạng nút.

### Named Rules

**The Phẳng Khi Đứng Yên Rule.** Thẻ và bảng không có bóng. Bóng chỉ dành cho lớp nổi lên trên nội dung.

## Shapes

Góc bo nhẹ và đều. Thẻ, nút, ô nhập dùng 8px. Chi tiết nhỏ bên trong dùng 4 hoặc 6px. Lớp nổi có thể dùng 12px. Bo tròn hoàn toàn chỉ dành cho chấm trạng thái, chấm đỏ và ảnh đại diện.

Biểu tượng dùng bộ Lucide, một màu, thường 16px, đi cùng chữ hoặc có tên truy cập.

## Components

### Buttons

- **Shape:** bo 8px, chữ 14px độ đậm 500. Mặc định cao 32px, nút cạnh ô nhập cao bằng ô điều khiển.
- **Primary:** nền xanh đậm, chữ trắng. Mỗi vùng thao tác có một nút chính.
- **Hover / Focus:** nền đậm hơn khi rê chuột, vòng focus xanh nhìn rõ, nhích 1px khi nhấn.
- **Khác:** `outline` cho hành động phụ, `ghost` cho nút biểu tượng, `destructive` cho phá huỷ.

### Trạng thái và bộ lọc

- `StatusBadge`: chấm 8px và chữ 14px độ đậm 500 cùng tông, không nền, không viền. Chỉ hiển thị.
- `FilterChips`: nhóm nút có `aria-pressed`, mục đang chọn nền xanh đậm.
- `NewsDot`: chấm đỏ 8px kèm chữ ẩn cho trình đọc màn hình.

### Khối và chỉ số

- `Section`: khối trắng, viền 1px, bo 8px, lề trong 16 hoặc 20px. Không lồng khối trong khối.
- `StatStrip`: một dải các chỉ số ngăn bằng nét mảnh, thay cho hàng thẻ rời. Chỉ hiển thị, không bấm được.
- `RowAction`: một hành động cho mỗi hàng bảng.

### Inputs / Fields

- **Style:** nền trắng, viền 1px, bo 8px, nhãn nằm trên ô. Không dùng nền xám cho ô còn nhập được.
- **Chỉ đọc:** nền `muted`, không viền.
- **Focus:** viền xanh kèm vòng 3px.
- **Error:** viền đỏ, thông báo cạnh ô, `aria-invalid` và `aria-describedby`.

### Navigation

Thanh bên có ba dạng:

- **Ghim:** rộng 240px, luôn hiện. Nút ở góc để thu gọn.
- **Thu gọn:** dải biểu tượng 56px. Rê chuột vào thì menu đầy đủ trượt ra, nổi trên trang và không đẩy nội dung. Rời chuột hoặc nhấn Esc thì đóng. Bấm nút góc để ghim lại. Trình duyệt nhớ dạng đang chọn (`ppm:sidebar`).
- **Ngăn kéo:** dưới 1024px, mở từ thanh trên cùng.

Nút thu gọn và nút ghim nhấc lên 2px kèm bóng khi rê chuột. Bàn phím dùng thẳng các biểu tượng trên dải, mỗi biểu tượng có tên truy cập.

Mục đang mở có nền `sidebar-accent`, chữ trắng và vạch vàng. Mục có việc mới hiện chấm đỏ, mở ra thì chấm mất.

`PageTabs` là nhóm nút trong trang, tab đang chọn nền trắng trên nền xám nhạt.

### Data table

Đầu bảng cao 40px, chữ `muted-foreground` độ đậm 500, không nền. Hàng cao 48px và có thể cao thêm khi nội dung xuống dòng. `footer` là hàng tổng. Bảng tự lo bốn trạng thái: đang tải, lỗi, rỗng và không có kết quả lọc.

### Feedback

`LoadingState` dùng khung xương, `EmptyState` có một câu ngắn và nút nếu có việc để làm, `ErrorState` có nút thử lại, `ConfirmDialog` cho hành động khó hoàn tác.

### Motion

Chuyển động chỉ để giải thích trạng thái hoặc quan hệ. Phong cách theo nhóm Corporate của skill `motion-design`: gọn, không nảy.

| Việc | Thời lượng |
|---|---|
| Rê chuột, menu, hộp thoại nhỏ | 100ms |
| Đóng ngăn kéo | 150ms |
| Mở vùng gập | 200ms |
| Mở ngăn kéo | 250ms |
| Thanh bên hé mở: chờ, trượt ra, chờ đóng, trượt vào | 120, 200, 220, 150ms |
| Giới hạn trên cho app (đề xuất) | 400ms |

- Đường cong chính: `cubic-bezier(0.2, 0, 0, 1)`. Vào thì chậm dần, ra thì nhanh dần.
- Hình minh hoạ ở trang đăng nhập chạy một lần trong 1,4 giây. Đây là ngoại lệ duy nhất.
- Bật giảm chuyển động thì bỏ dịch chuyển, nội dung hiện ngay.
- CSS đang đủ dùng. Thêm thư viện chuyển động phải hỏi trước.

## Do's and Don'ts

### Do:

- **Do** dùng token có sẵn. Thiếu giá trị thì thêm vào `globals.css` và cập nhật tài liệu.
- **Do** đặt hồ sơ cần xử lý lên đầu màn của Demand manager.
- **Do** kèm lý do cho mọi trạng thái bị trả lại, quá hạn, Vàng hoặc Đỏ.
- **Do** thiết kế đủ trạng thái rỗng, đang tải, lỗi và thiếu quyền.
- **Do** kiểm tra cả tiếng Việt và tiếng Anh ở 375, 1366 và 1600px.

### Don't:

- **Don't** ghi mã màu trực tiếp trong component.
- **Don't** dùng màu trạng thái để trang trí.
- **Don't** thêm bóng cho thẻ hoặc bảng.
- **Don't** thêm hiệu ứng nền chạy liên tục, nảy hoặc rung trong màn làm việc.
- **Don't** viết câu giải thích dưới tiêu đề, ô nhập, nút hoặc trong thẻ.
- **Don't** nói một thông tin hai lần trên cùng màn hình.
- **Don't** ghi số đếm cạnh tên menu, tab, bộ lọc hoặc nút.
- **Don't** nhắc lại tên màn trong nội dung khi thanh bên đã nêu.
- **Don't** xếp hàng thẻ chỉ số đầu trang nếu chúng không dẫn tới hành động nào.

### Điểm hở đã biết

- `globals.css` có bộ màu tối nhưng app chưa có chỗ bật, và chưa được kiểm tra.
- Vòng focus có hai kiểu: component nền dùng vòng 3px mờ, component dùng chung dùng vòng 2px có khoảng hở. Cần chọn một.
- Chấm đỏ so số mục đang chờ với lần xem gần nhất, lưu trong trình duyệt. Nếu một mục xong đúng lúc mục khác tới thì chấm không hiện. Cần API trả trạng thái chưa đọc để chính xác.
