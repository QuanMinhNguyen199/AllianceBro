# PPM Web · Tra cứu design tokens

[globals.css](./src/app/globals.css) khai báo biến CSS và các tiện ích Tailwind v4. Dùng tên class đầy đủ trong JSX để Tailwind nhận diện được. [Quy ước FE](./FE-CONVENTIONS.md) mô tả nơi đặt component.

## Mẫu dùng trong bảng

```tsx
<tr className="h-table-row border-b border-border hover:bg-row-hover active:bg-row-pressed">
  <td className="px-4 text-body text-foreground">{name}</td>
  <td className="px-4">
    <span className="inline-flex rounded-full border border-review-border bg-review-subtle px-2 text-caption font-medium text-review">
      {statusLabel}
    </span>
  </td>
</tr>
```

Dùng hàng trong tbody. Cho phép hàng cao thêm khi nội dung xuống dòng. Khi tạo StatusBadge, ánh xạ trạng thái sang chuỗi class đầy đủ trong code. Tránh ghép tên động như `bg-${tone}-subtle`. Giữ nhãn chữ cho mọi trạng thái, kể cả mã lạ.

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
| KPI đang chọn | `bg-selected border border-selected-border` |
| Menu đang chọn | `bg-sidebar-accent text-sidebar-accent-foreground` |
| Focus bàn phím | `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2` |

### Nhãn trạng thái

| Ý nghĩa | Nền, chữ, viền |
|---|---|
| Thành công | `bg-success-subtle text-success border-success-border` |
| Cảnh báo | `bg-warning-subtle text-warning border-warning-border` |
| Lỗi | `bg-danger-subtle text-danger border-danger-border` |
| Thông tin | `bg-info-subtle text-info border-info-border` |
| Đang xét duyệt | `bg-review-subtle text-review border-review-border` |
| Chưa ánh xạ | `bg-muted text-muted-foreground border-border` |

Thêm `border` để hiện đường viền. Dùng `text-destructive` theo convention shadcn cho hành động phá hủy. Trạng thái nghiệp vụ và quyền thao tác cần được xác định riêng.

## Kích thước tự thay đổi theo chiều rộng

Giá trị tính bằng px. Dùng trực tiếp class ở cột đầu để kế thừa breakpoint từ CSS.

| Class | Dưới 1024 | 1024–1599 | Từ 1600 |
|---|---:|---:|---:|
| h-header | 54 | 54 | 58 |
| w-sidebar | 252 | 252 | 272 |
| w-sidebar-collapsed | 64 | 64 | 64 |
| h-nav-row | 34 | 34 | 36 |
| px-page | 16 | 22 | 28 |
| h-control | 38 | 38 | 40 |
| h-table-row | 56 | 56 | 56 |

AppShell quyết định khi nào đóng hoặc thu gọn sidebar. Chỉ áp dụng `px-page` một lần ở biên vùng nội dung. Đối chiếu bảng đặc thù với màn Canvas tương ứng trước khi chọn chiều cao hàng.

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

## Khi cần thêm token

So sánh Power Apps cùng vai trò và độ rộng. Kiểm tra công thức trong App.pa.yaml và màn tương ứng. Nếu thiếu một giá trị dùng chung, trao đổi với FE chính để bổ sung biến, khai báo trong @theme inline và cập nhật bảng này. Tránh sửa trực tiếp màu của từng màn để giải quyết một sai lệch chung.
