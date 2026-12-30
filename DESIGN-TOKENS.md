# PPM Web · Tra cứu design tokens

[globals.css](./src/app/globals.css) khai báo biến CSS và các tiện ích Tailwind v4. Dùng tên class đầy đủ trong JSX để Tailwind nhận diện được. [Quy ước FE](./FE-CONVENTIONS.md) mô tả nơi đặt component.

## Mẫu dùng trong bảng

```tsx
<tr className="border-b border-border hover:bg-row-hover active:bg-row-pressed">
  <td className="px-4 text-body text-foreground">{name}</td>
  <td className="px-4">
    <StatusBadge label={statusLabel} tone="review" />
  </td>
</tr>
```

Bảng nghiệp vụ dùng `DataTable`, mẫu trên chỉ dành cho bảng đặc biệt. Ánh xạ trạng thái sang chuỗi class đầy đủ trong code. Tránh ghép tên động như `bg-${tone}-subtle`. Giữ nhãn chữ cho mọi trạng thái, kể cả mã lạ.

## Màu và tương tác

| Nơi dùng | Class |
|---|---|
| Nền vùng làm việc trong AppShell | `bg-workspace` |
| Nền và chữ chính | `bg-background text-foreground` |
| Card, khung bảng | `bg-card text-card-foreground border border-border` |
| Chữ phụ, chú thích | `text-ink-secondary`, `text-muted-foreground` |
| Nút chính | `bg-primary text-primary-foreground hover:bg-primary-hover` |
| Ô nhập | `h-control border border-input` |
| Hàng bảng | `hover:bg-row-hover active:bg-row-pressed` |
| Mục đang chọn | `bg-selected border border-selected-border` |
| Thanh bên | `bg-sidebar text-sidebar-foreground`, chữ phụ `text-sidebar-muted` |
| Menu đang chọn | `bg-sidebar-accent text-sidebar-accent-foreground`, vạch `bg-sidebar-marker` |
| Có mục mới | `<NewsDot />` (`bg-notify`) |
| Focus bàn phím | `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2` |

### Tông trạng thái

Trong bảng và tiêu đề dùng `StatusBadge` (chữ, chỉ tô màu `warning` và `danger`). Bộ ba dưới đây dành cho khối thông báo và ô ma trận.

| Ý nghĩa | Nền, chữ, viền |
|---|---|
| Thành công | `bg-success-subtle text-success border-success-border` |
| Cảnh báo | `bg-warning-subtle text-warning border-warning-border` |
| Lỗi | `bg-danger-subtle text-danger border-danger-border` |
| Thông tin | `bg-info-subtle text-info border-info-border` |
| Đang xét duyệt | `bg-review-subtle text-review border-review-border` |
| Chưa ánh xạ | `bg-muted text-muted-foreground border-border` |

Thêm `border` để hiện đường viền. Dùng `text-destructive` hoặc `color="red"` của Mantine cho hành động phá hủy. Trạng thái nghiệp vụ và quyền thao tác cần được xác định riêng.

## Kích thước tự thay đổi theo chiều rộng

Giá trị tính bằng px. Dùng trực tiếp class ở cột đầu để kế thừa breakpoint từ CSS.

| Class | Dưới 1024 | 1024–1599 | Từ 1600 |
|---|---:|---:|---:|
| h-header (chỉ dưới 1024) | 52 | 52 | 52 |
| w-sidebar | 240 | 240 | 240 |
| h-nav-row | 34 | 34 | 34 |
| px-page | 16 | 24 | 32 |
| h-control | 36 | 36 | 36 |
| h-table-row | 52 | 52 | 52 |

Bản cũ có giá trị riêng trong khối `:root[data-ui="classic"]`, không sửa. `w-sidebar-collapsed` (64px) chỉ bản cũ dùng.

AppShell quyết định khi nào đóng hoặc thu gọn sidebar. Chỉ áp dụng `px-page` một lần ở biên vùng nội dung.

## Chữ và bo góc

Font mặc định ưu tiên Segoe UI, sau đó dùng font sans do Next.js cung cấp. Kích thước dưới đây quy đổi với 1rem bằng 16px.

| Class | Cỡ chữ / chiều cao dòng | Cách dùng |
|---|---|---|
| text-page-title | 24 / 32 | Tiêu đề trang |
| text-section | 20 / 28 | Tiêu đề nhóm lớn |
| text-card-title | 16 / 24 | Tiêu đề card, bảng |
| text-body | 14 / 20 | Nội dung chính |
| text-caption | 12 / 16 | Chú thích, nhãn nhỏ |

Chọn độ đậm riêng bằng `font-medium`, `font-semibold` hoặc `font-bold` theo mẫu. Các mức bo góc `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl` lần lượt là 4, 6, 8, 12 và 14px ở cỡ gốc mặc định.

## Token và Mantine

[mantine-theme.ts](./src/theme/mantine-theme.ts) nối biến màu của Mantine với các token ở trên, nên đổi màu chỉ sửa `globals.css`. Class Tailwind đặt trên component Mantine thắng style mặc định của Mantine.

| Mantine | Token |
|---|---|
| `color="brand"` (mặc định) | `primary`, `primary-hover`, `accent` |
| `color="red"` | `danger`, `danger-subtle`, `danger-border` |
| `color="gray"` | `muted`, `border`, `foreground` |
| `radius` xs, sm, md, lg | 4, 6, 8, 12px |

## Khi cần thêm token

Kiểm tra [DESIGN.md](./DESIGN.md) trước. Nếu thiếu một giá trị dùng chung, trao đổi với FE chính để bổ sung biến, khai báo trong @theme inline và cập nhật bảng này. Tránh sửa trực tiếp màu của từng màn để giải quyết một sai lệch chung.
