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
    backgroundColor: "{colors.card}"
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

Trạng thái là chữ, không có chấm. Trạng thái bình thường dùng màu chữ thường; chỉ `warning` và `danger` được tô màu để ngoại lệ nổi lên. Các tông còn lại chỉ dùng cho chú giải biểu đồ. Bộ ba nền nhạt, chữ đậm và viền chỉ dùng cho khối thông báo và ô ma trận:

| Tông | Dùng cho |
|---|---|
| `success` | Đúng kế hoạch, hoàn thành, đã duyệt |
| `warning` | Cần theo dõi, có rủi ro, bị trả về, tạm hoãn |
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

**The Nói Một Lần Rule.** Trạng thái đúng với cả danh sách, đã ghi ở tab hoặc bộ lọc đang chọn, thì không lặp lại ở từng dòng. Trạng thái cần người dùng quyết định thì luôn có chữ. Hai trạng thái nghiệp vụ khác nhau, như "Có rủi ro" và "Chậm", không gộp chung.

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
| Hàng bảng | 52px | 52px | 52px |

- Thanh bên thu gọn thì ẩn hẳn, chỉ còn nút menu nổi 32px, cách mép trái 8px và mép trên 12px. Vùng làm việc chừa thêm 24px bên trái để nút không che nội dung. Xem mục Navigation.
- Khoảng cách theo bội số 4px. Trong nhóm dùng 8 và 12px, giữa các khối dùng 16 và 20px.
- Màn có nhiều nội dung thì chia tab bằng `PageTabs`, nằm trong trang. Phần áp dụng cho mọi tab (chọn dự án, tên hồ sơ) nằm trên hàng tab. Ô tìm kiếm và bộ lọc nằm dưới hàng tab, sát trên bảng, bắt đầu từ lề trái và ô tìm kiếm luôn đứng đầu.
- Bảng rộng cuộn trong khung riêng, cột đầu ghim lại.
- Card đứng cạnh nhau cao bằng nhau và thẳng mép dưới, kể cả khi một bên là nhiều card xếp chồng. Riêng khi bên phải là khung dính lúc cuộn thì mỗi bên cao theo nội dung của mình.

**Thứ tự cho màn của Demand manager:** hồ sơ cần xử lý, danh sách đầy đủ, rồi đến số liệu chi tiết. Màn khác có việc cần xử lý cũng theo thứ tự này: danh sách rủi ro đứng trước biểu đồ, việc cần chú ý của dự án đứng trước dải chỉ số.

**Thứ tự cột, giống nhau ở mọi bảng.** Chuyển tab thì mắt không phải tìm lại:

1. Đối tượng của dòng, chữ đậm. Dự án viết "mã · tên" trong một cột (`ProjectName`). Hồ sơ nhu cầu có tên rồi đến cột mã.
2. Tình trạng, trạng thái hoặc mức độ, kèm nguyên nhân.
3. Hạn và việc sắp tới.
4. Thông tin khác.
5. Số tiền, căn phải. Ghi chú và thao tác của dòng nằm cuối.

Dòng cần xử lý đứng trước. Bảng theo nhóm thì nhóm có dự án cần can thiệp đứng trước, thứ tự này giống nhau ở mọi tab (`needsActionFirst`). Bảng xếp theo lịch hoặc theo số thứ tự công việc thì giữ thứ tự đó. Bảng cho sắp xếp theo cột thì theo cột người dùng chọn.

**Thứ tự khối của màn tổng quan:** việc cần chú ý và mốc sắp tới, bảng chính, rồi số liệu và biểu đồ. Tổng quan dự án và tổng quan danh mục dùng chung hai khối đầu (`overview-cards.tsx`).

**Bố cục mẫu** (đã dựng ở hộp thư nhu cầu và hồ sơ):

- **Hộp thư:** một hàng gồm ô tìm kiếm, nút chuyển "Cần xử lý" / "Tất cả", ô chọn trạng thái và nút tạo, rồi một bảng 10 dòng. Hồ sơ cần xử lý luôn đứng đầu bảng. Mỗi ô một dòng chữ.
- **Chi tiết hồ sơ:** tên, trạng thái, mã và các nút nằm trên cùng của trang; rồi tiến độ duyệt đặt cạnh tóm tắt. Số ngày chờ và lý do trả lại nằm ngay tại bước duyệt liên quan, không có khối thông báo riêng.
- **Biểu mẫu nhiều bước:** thanh bước ở trên, thanh nút Quay lại, Lưu nháp, Tiếp tục dính ở đáy. Dưới 640px có thêm dòng "Bước 2/7". Ở bước cuối, các mục còn thiếu nằm cạnh nút gửi.
- **Danh sách và hàng đợi:** ô tìm kiếm và bộ lọc nằm sát trên bảng, số kết quả nằm ở phân trang dưới bảng và luôn viết dạng "1–10 / 24". Dưới 640px mỗi ô lọc chiếm trọn một hàng. Bảng xếp thành thẻ thì tên của dòng làm tiêu đề thẻ.
- **Hàng đợi kèm quyết định** (Đổi ngân sách): danh sách chờ, khung quyết định của mục đang chọn, rồi mục đã quyết định. Từ 1280px khung quyết định nằm bên phải và dính khi cuộn.
- **Rà soát và ra quyết định:** phần nhận diện hồ sơ, checklist, khung quyết định, rồi phần mở tại chỗ cho thông tin bổ sung. Từ 1280px khung quyết định nằm bên phải và dính khi cuộn. Khổ nhỏ hơn thì tiến độ dính ở đầu checklist. Mỗi khổ màn hình chỉ thấy một thanh tiến độ. Dữ liệu trả lời cho tiêu chí nào thì nằm ngay dưới tiêu chí đó. Cả phần trống thì báo một lần, thiếu một phần thì đánh dấu đúng mục.

## Elevation & Depth

Bề mặt phẳng. Lớp được tách bằng thanh bên xanh đậm, nền trắng và viền 1px.

### Shadow Vocabulary

- **Lớp nổi** (`shadow-md`, `shadow-lg`): menu, danh sách chọn, chú giải biểu đồ.
- **Nút menu nổi** (`shadow-sm`, rê chuột `shadow-md`): chỉ có khi thanh bên thu gọn.
- **Thanh bên hé mở** (`8px 0 32px` xanh đậm 18%): lớp nổi duy nhất che lên trang mà không có nền tối.
- **Phần tử đang chọn** (`shadow-sm`): tab và bộ lọc dạng nút.

### Named Rules

**The Phẳng Khi Đứng Yên Rule.** Thẻ và bảng không có bóng. Bóng chỉ dành cho lớp nổi lên trên nội dung.

## Shapes

Góc bo nhẹ và đều. Thẻ, nút, ô nhập dùng 8px. Chi tiết nhỏ bên trong dùng 4 hoặc 6px. Lớp nổi có thể dùng 12px. Bo tròn hoàn toàn chỉ dành cho chấm chú giải biểu đồ, chấm đỏ và ảnh đại diện.

Biểu tượng dùng bộ Lucide, một màu, thường 16px, đi cùng chữ hoặc có tên truy cập.

## Components

Bản mới dùng Mantine. Mật độ, bo góc và trạng thái được đặt một chỗ trong [src/theme](./src/theme/mantine.css), không chỉnh riêng ở từng màn.

### Buttons

- **Shape:** bo 8px, chữ 14px độ đậm 500. Mặc định cao 32px, nút cạnh ô nhập cao bằng ô điều khiển.
- **Primary:** nền xanh đậm, chữ trắng. Mỗi vùng thao tác có một nút chính.
- **Biểu tượng:** chỉ dùng cho thao tác quen thuộc như thêm, đóng, tải, in, quay lại. Bước nghiệp vụ (khởi động dự án, giải phóng nhân sự) chỉ có chữ; không gắn hình minh hoạ như tên lửa.
- **Hover / Focus:** nền đậm hơn khi rê chuột, vòng focus xanh nhìn rõ, nhích 1px khi nhấn.
- **Khác:** `variant="default"` cho hành động phụ, `subtle` cho nút biểu tượng và liên kết trong bảng, `light` màu đỏ cho phá huỷ. Nút xác nhận phá huỷ trong hộp thoại dùng nền đỏ đặc.
- **Cỡ:** `xs` 28px, `sm` 32px (mặc định), `md` bằng ô điều khiển, `lg` 48px (chỉ ở đăng nhập).

### Trạng thái và bộ lọc

- `StatusBadge`: chữ 14px, không nền, không viền. Chỉ `warning` và `danger` có màu và độ đậm 500. `dot` thêm chấm 8px bên trái, cùng hàng với chữ, chỉ dùng cho chú giải biểu đồ.
- `HealthBadge`: tình trạng dự án, luôn bằng chữ, không ghi tên màu: "Cần can thiệp", "Cần theo dõi", "Đúng kế hoạch", "Chưa báo cáo". Hai mức đầu kèm tối đa hai nguyên nhân, như "Cần can thiệp · Rủi ro, Ngân sách". Chú giải xếp từ mức xấu nhất.
- `HealthCount`: tình trạng của một nhóm, như "1 dự án cần can thiệp". Không có gì bất thường thì để trống.
- Bảng nhiều chỉ số ghi thẳng vấn đề vào ô, chỉ số bình thường để "—".
- `ProjectTable`: danh sách dự án dùng chung cho màn Dự án và Danh mục.
- `FlaggedDate`: ngày hoặc số tiền kèm chữ khi quá hạn, chậm, vượt mức hoặc có rủi ro. Bảng hẹp dùng `compact`: khổ rộng thay chữ bằng biểu tượng cảnh báo. Trạng thái bình thường chỉ đọc bằng trình đọc màn hình.
- **Chọn kiểu lọc:** hai hoặc ba cách xem dùng hằng ngày thì dùng `ViewToggle`. Trạng thái hoặc danh sách từ bốn mục thì dùng `Select`, đứng cạnh ô tìm kiếm. Không trải nhiều nút lọc thành một hàng riêng. Lựa chọn "Tất cả" luôn đứng đầu, kể cả khi mặc định là mục khác.
- `NewsDot`: chấm đỏ 8px kèm chữ ẩn cho trình đọc màn hình.

### Khối và chỉ số

- `Section`: khối trắng, viền 1px, bo 8px, lề trong 16 hoặc 20px. Không lồng khối trong khối.
- `StatStrip`: một dải các chỉ số ngăn bằng nét mảnh, thay cho hàng thẻ rời. Chỉ hiển thị, không bấm được.
- `RowOpener`: tên đối tượng là điểm mở của dòng. Chuyển trang thì là liên kết, mở hộp thoại thì là nút. Không thêm nút "Mở", "Xem" hay "Chi tiết" ở cuối dòng. Mũi tên cuối dòng nếu có chỉ để trang trí và không nhận Tab.
- `RowMenu`: thao tác phụ của dòng nằm trong menu "⋯", mỗi mục có biểu tượng và chữ.
- `RowAction`: nút có chữ cho bước nghiệp vụ cần thấy ngay trên dòng.
- `IconAction`: nút chỉ có biểu tượng, luôn kèm tên truy cập và tooltip khi rê chuột hoặc focus. Chỉ dùng cho thao tác quen thuộc, gồm thu gọn và mở tất cả nhóm. Màn cảm ứng không có tooltip, nên thao tác khó đoán phải nằm trong `RowMenu` hoặc có chữ. Tạo, gửi duyệt, phê duyệt, trả về và từ chối luôn có chữ.

### Bấm cả thẻ

Thẻ hoặc dòng có hành động mở thì bấm vào đâu cũng mở. Khi rê chuột, dòng đổi nền, thẻ đổi màu viền, con trỏ thành bàn tay. Giữ Ctrl hoặc bấm chuột giữa thì mở tab mới nếu hành động là liên kết. Bôi đen chữ để chép không mở thẻ. Nút khác trong thẻ vẫn chạy việc của nó. Bàn phím và trình đọc màn hình dùng nút hoặc liên kết thật, thẻ không nhận Tab. Hành động làm đổi dữ liệu không được gắn vào thẻ.

### Inputs / Fields

- **Style:** nền trắng, viền 1px, bo 8px, nhãn nằm trên ô. Không dùng nền xám cho ô còn nhập được.
- **Chỉ đọc:** nền `muted`, không viền.
- **Focus:** viền xanh kèm vòng 3px.
- **Error:** viền đỏ, thông báo cạnh ô, `aria-invalid` và `aria-describedby`.

### Khung quyết định và tiến độ

- `DecisionForm`: lựa chọn một đáp án, ô lý do, một dòng trạng thái và một nút chính "Xác nhận quyết định". Dòng trạng thái nằm sát nút: còn thiếu thì nêu đúng việc thiếu của lựa chọn hiện tại, đủ rồi thì nêu bước tiếp theo.
- Ô lý do chỉ hiện khi kết quả đang chọn có lưu lý do. Hộp thoại xét duyệt phân bổ cũng dùng khung này.
- Mọi bước phê duyệt đều chọn kết quả rồi mới xác nhận (chủ dự án chốt 30/12/2026). Không thêm nút duyệt một chạm.
- `CheckProgress`: thanh mảnh 6px kèm chữ như "Đã kiểm tra 3/6 mục". Chỉ dùng cho checklist có tổng xác định. Quy trình nhiều chặng dùng tên bước hiện tại.
- Thanh tiến độ chỉ đếm. Điều kiện xác nhận lấy từ hàm nghiệp vụ, không suy ra từ thanh.

### Navigation

Thanh bên có ba dạng:

- **Ghim:** rộng 240px, luôn hiện. Nút ở góc để thu gọn.
- **Thu gọn:** không còn dải biểu tượng, chỉ còn nút menu nổi. Rê chuột vào nút thì menu đầy đủ trượt ra sát mép trái, cao hết màn, nổi trên trang và không đẩy nội dung. Rời chuột hoặc nhấn Esc thì đóng. Bấm nút nổi hoặc nút góc để ghim lại. Có việc mới thì nút nổi hiện chấm đỏ. Trình duyệt nhớ dạng đang chọn (`ppm:sidebar`).
- **Ngăn kéo:** dưới 1024px, mở từ thanh trên cùng.

Nút nổi và nút góc dùng chung biểu tượng `PanelLeft`, nhấc lên 1px kèm bóng khi rê chuột, thu còn 94% khi nhấn. Bàn phím nhấn Enter ở nút nổi để ghim menu, focus chuyển sang nút góc và ngược lại.

Mục đang mở có nền `sidebar-accent`, chữ trắng và vạch vàng. Mục có việc mới hiện chấm đỏ, mở ra thì chấm mất.

`PageTabs` là nhóm nút trong trang, tab đang chọn nền trắng trên nền xám nhạt. Tab và `ViewToggle` có lề ngang 16px mỗi nhãn, các nhãn cách nhau 4px, nhóm nút lọc cách nhau 8px.

### Record header

Màn chi tiết của một hồ sơ hay dự án mở đầu bằng `RecordHeader`: tên (hoặc ô chọn dự án) và nút ở trên, thông tin nhận diện ở dưới. Mỗi thông tin là một cột, nhãn 12px ở trên, giá trị 14px đậm 500 ở dưới, các cột cách nhau bằng vạch mảnh. Chỗ hẹp thì xếp hai cột. Không viết nhãn và giá trị nối nhau thành một dòng chữ.

### Rà soát tài chính

Thứ tự: `RecordHeader`, một dải chỉ số, rồi tab. Bảng dòng tiền là một tab. Số liệu dùng màu chữ thường, số âm nhận biết bằng dấu trừ; chỉ cột năm hoàn vốn có nền `selected`. Trong tab chất lượng dữ liệu, tiêu chí chưa đạt nằm trên và là chỗ duy nhất dùng màu đỏ; tiêu chí đã đạt gập lại.

### Data table

Đầu bảng cao 40px, chữ `muted-foreground` độ đậm 500, không nền. Mọi hàng cao 52px, vừa cho hai dòng chữ, nên hàng một dòng và hàng hai dòng cao bằng nhau. Chiều cao đặt một lần trong `src/theme/mantine.css`; bảng không tự đặt lề dọc cho ô. Nội dung cần ba dòng thì nới cột. `footer` là hàng tổng. Bảng tự lo bốn trạng thái: đang tải, lỗi, rỗng và không có kết quả lọc.

Rê chuột lên một dòng thì cả dòng có nền xanh rất nhạt `row-hover`, bo 8px ở hai đầu; nhấn thì đậm hơn một bậc (`row-pressed`). Dòng đang chọn có thêm vạch xanh bên trái. Quy tắc nằm một chỗ trong `src/theme/mantine.css`, không đặt màu hover riêng cho từng bảng. Tên bản ghi không gạch chân khi rê chuột, vì cả dòng đã đổi nền. Dòng không phải bản ghi thì gắn `data-static`.

Bảng có nhóm gập được dùng độ rộng cột cố định, nên gập hay mở nhóm không làm dịch cột.

### Feedback

`LoadingState` dùng khung xương, `EmptyState` có một câu ngắn và nút nếu có việc để làm, `ErrorState` có nút thử lại, `ConfirmDialog` cho hành động khó hoàn tác, `AppDialog` cho biểu mẫu và chi tiết. Hộp thoại bắt đầu ở ô nhập đầu tiên; nếu phía trên còn nút hoặc nội dung khác thì bắt đầu ở nút đóng. Đóng lại thì focus về nơi đã mở.

### Motion

Chuyển động chỉ để giải thích trạng thái hoặc quan hệ. Phong cách theo nhóm Corporate của skill `motion-design`: gọn, không nảy.

| Việc | Thời lượng |
|---|---|
| Rê chuột (nút, dòng, tab, menu) | 100ms |
| Menu, danh sách thả xuống: mở, đóng | 120, 80ms |
| Hộp thoại: mở, đóng | 180, 120ms |
| Vào màn, đổi nội dung tab, thông báo hiện ra | 200ms |
| Nền trắng của tab trượt sang tab mới | 200ms |
| Chờ trước khi hiện skeleton | 120ms |
| Đóng ngăn kéo | 150ms |
| Mở vùng gập | 200ms |
| Mở ngăn kéo | 250ms |
| Thanh bên hé mở: chờ, trượt ra, chờ đóng, trượt vào | 120, 220, 240, 160ms |
| Rê chuột và nhấn nút menu | 150, 100ms |
| Giới hạn trên cho app (đề xuất) | 400ms |

- Đường cong chính: `cubic-bezier(0.2, 0, 0, 1)`. Vào thì chậm dần, ra thì nhanh dần.
- Hình minh hoạ ở trang đăng nhập chạy một lần trong 1,4 giây. Đây là ngoại lệ duy nhất.
- Bật giảm chuyển động thì bỏ dịch chuyển, nội dung hiện ngay. Mantine theo cùng quy tắc này (`respectReducedMotion`).
- Vào màn thì nội dung mờ dần và nhích lên 6px, chạy một lần. Dòng của nhóm vừa mở chỉ mờ dần, không đẩy dòng khác.
- Bấm menu thì mục đó sáng ngay. Màn mới chưa tới sau 120ms thì hiện `PageSkeleton` đúng dạng màn sắp mở (danh sách, tổng quan, chi tiết). Không dùng dòng chữ "Đang tải" cho cả màn.
- Quy tắc nằm một chỗ trong `src/theme/motion.css`. Thêm chuyển động bằng `data-reveal`, `data-fold`, `data-chevron`; nhóm tab dùng `TabList`.
- CSS đang đủ dùng. Thêm thư viện chuyển động phải hỏi trước.

## Do's and Don'ts

### Do:

- **Do** dùng token có sẵn. Thiếu giá trị thì thêm vào `globals.css` và cập nhật tài liệu.
- **Do** đặt hồ sơ cần xử lý lên đầu màn của Demand manager.
- **Do** kèm lý do cho mọi trạng thái bị trả lại, quá hạn, cần theo dõi hoặc cần can thiệp.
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
- Vòng focus có hai kiểu: ô nhập dùng vòng 3px mờ, nút và liên kết dùng vòng 2px có khoảng hở. Cần chọn một.
- Chấm đỏ so số mục đang chờ với lần xem gần nhất, lưu trong trình duyệt. Nếu một mục xong đúng lúc mục khác tới thì chấm không hiện. Cần API trả trạng thái chưa đọc để chính xác.
