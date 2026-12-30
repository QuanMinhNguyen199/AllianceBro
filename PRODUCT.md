# Product

<!-- impeccable:product-schema 1 -->

Nhãn dùng trong file: **[Đã chốt]** là quyết định của chủ dự án ngày 29/12/2026. **[Từ code]** là điều đọc được trong repo. **[Đề xuất]** và **[Giả định]** chưa được xác nhận.

## Platform

web

## Users

**[Đã chốt] Người dùng chính: quản lý nhu cầu (Demand manager).** Khi nhu cầu của các vai trò mâu thuẫn, ưu tiên vai trò này.

**[Từ code]** Phần của Demand manager trong PPM:

- Hộp thư nhu cầu: tạo, tìm và theo dõi hồ sơ đề xuất đầu tư.
- Hồ sơ 7 bước: tiếp nhận, dự án, nguồn lực, chi phí vận hành, lợi ích, mô phỏng, rà soát.
- Gán dòng chi phí dùng chung ở bước chi phí của hồ sơ.
- Gửi duyệt, xem hồ sơ đang ở bước nào, tạo phiên bản mới khi bị trả lại.

**[Giả định]** Việc hằng ngày là phân loại: sửa hồ sơ bị trả lại, hoàn tất và gửi bản nháp, nhắc những hồ sơ nằm quá lâu ở một bước duyệt. Code chưa có mã vai trò riêng cho Demand manager, quyền đang dùng là `demand.*` và `business-case.read`.

**[Từ code]** Các vai trò khác:

| Vai trò | Việc chính |
|---|---|
| Chủ hồ sơ đề xuất đầu tư | Duyệt bước 1, theo dõi lợi ích sau khi dự án đóng |
| Quản lý dự án (PM) | Khởi động dự án, cập nhật kế hoạch, yêu cầu nhân sự, rủi ro, báo cáo tình trạng, đổi ngân sách, đóng dự án |
| Người rà soát kiến trúc | Đánh giá hồ sơ theo 6 tiêu chí kiến trúc |
| Kiểm soát viên tài chính IT | Rà soát hồ sơ ở bước 2, cấp vốn, ngân sách IT |
| Hội đồng phê duyệt | Duyệt bước 3: duyệt, duyệt có điều kiện, trả về hoặc từ chối |
| Quản lý danh mục | Theo dõi toàn danh mục, quyết định đổi ngân sách và đóng dự án |
| Quản lý nhân sự | Quyết định yêu cầu phân bổ, xem năng lực theo tuần |

**[Giả định]** Demand manager chủ yếu dùng máy tính trong giờ làm và theo dõi hàng chục hồ sơ cùng lúc. Chưa có nghiên cứu người dùng nào xác nhận.

## Product Purpose

PPM quản lý danh mục dự án từ lúc có nhu cầu đến khi dự án đóng và lợi ích được theo dõi.

**[Đã chốt]** Bản mock hiện tại sẽ phát triển thành sản phẩm thật. Code UI phải nối được API sau này mà không viết lại.

**[Đề xuất]** Thành công với Demand manager là trả lời được ba câu hỏi ngay khi mở hộp thư: hồ sơ nào đang kẹt, kẹt ở đâu và vì sao, tôi phải làm gì tiếp. Chưa có chỉ số hay mức đo nào được chốt.

## Positioning

**[Từ code]** Hồ sơ đầu tư, phê duyệt, cấp vốn, triển khai và lợi ích nằm trong một luồng liên tục. Dự án đang chạy vẫn truy được về hồ sơ và quyết định đã duyệt nó.

## Operating Context

**[Từ code]** Luồng chính:

1. Nhu cầu và hồ sơ đề xuất đầu tư
2. Rà soát kiến trúc (có hồ sơ được bỏ qua bước này)
3. Chủ hồ sơ phê duyệt
4. Rà soát tài chính IT
5. Hội đồng phê duyệt
6. Cấp vốn
7. Khởi động và triển khai
8. Đóng dự án
9. Theo dõi lợi ích

Hồ sơ bị trả về được sửa thành phiên bản mới. Phiên bản đã nộp thì khoá.

- Nhiều công ty dùng chung một bản cài.
- Có tiếng Việt và tiếng Anh, mặc định tiếng Việt.
- Trình duyệt gọi Next.js, Next.js chuyển tiếp sang `ppm-api`. Đăng nhập thật qua Keycloak, bản mock dùng tài khoản thử.
- Có bố cục in cho một số màn hình.

## Capabilities and Constraints

**[Từ code]**

- Quyền chỉ kiểm qua `can()`. Tên vai trò chỉ để hiển thị. Web ẩn hiện giao diện, API mới là nơi kiểm quyền thật.
- NPV, chi phí, tỷ giá và thời gian hoàn vốn do API tính. Web chỉ định dạng.
- Dữ liệu mẫu nằm trong fixture và phải tách khỏi component, để thay bằng API.
- Mỗi màn cần đủ trạng thái: có dữ liệu, đang tải, rỗng, không có kết quả lọc, lỗi, thiếu quyền.

**Thuật ngữ phải giữ:** hồ sơ đề xuất đầu tư, nhu cầu, cấp vốn, mốc, rủi ro và vấn đề, báo cáo tình trạng (Đúng kế hoạch, Cần theo dõi, Cần can thiệp; không dùng tên màu, chủ dự án chốt 30/12/2026), dự báo khi hoàn thành, phân bổ nhân sự. Thuật ngữ gốc nằm trong [src/i18n/messages](./src/i18n/messages/).

**Chưa chốt:**

- Hợp đồng `/me` và `allowedActions` của `ppm-api`.
- "Công ty" là tenant hay pháp nhân.
- Tên sản phẩm chính thức và logo. Hiện dùng chữ "PPM" với biểu tượng ngôi nhà tạm.

## Brand Commitments

**[Đã chốt]** Giữ nền tảng giao diện hiện có, làm mới bố cục từng màn. Không cần giống bản Power Apps cũ. Chi tiết hình thức nằm trong [DESIGN.md](./DESIGN.md).

## Evidence on Hand

- Dữ liệu dự án, tiền và tên người trong repo đều là dữ liệu mẫu. Không dùng làm số liệu thật khi trình bày.
- Chưa có nghiên cứu người dùng, số liệu sử dụng, phản hồi khách hàng hay kết quả thử nghiệm. Không tự tạo ra chúng.

## Product Principles

**[Đề xuất]** Suy ra từ các quyết định trên, cần chủ dự án duyệt:

1. **Việc cần xử lý trước, số liệu sau.** Hồ sơ đang kẹt đứng đầu danh sách.
2. **Nói lý do cùng trạng thái.** Bản nháp nêu phần còn thiếu. Hồ sơ đang duyệt nêu bước và số ngày chờ. Hồ sơ bị trả lại nêu lý do.
3. **Nhập một lần.** Dữ liệu đã có trong phiên bản trước hoặc trong hồ sơ thì điền sẵn, không bắt gõ lại.
4. **Xây như sản phẩm thật.** Không làm nút giả hay luồng chỉ chạy khi demo. Phần chưa có thì ghi rõ là chưa có.

**Cách kiểm chứng:** nhờ 5 Demand manager tìm hồ sơ quá hạn lâu nhất và nói nó đang chờ ai, rồi hoàn tất một bản nháp để gửi duyệt. Ghi tỷ lệ hoàn thành, thời gian và chỗ bị kẹt.

## Accessibility & Inclusion

- Dùng được từ 375px, không cuộn ngang toàn trang.
- Tương phản chữ tối thiểu 4.5:1. Trạng thái luôn có nhãn chữ, không chỉ có màu.
- Thao tác được bằng bàn phím, focus nhìn thấy được, tôn trọng `prefers-reduced-motion`.
- Chữ tiếng Việt có dấu không bị cắt. Kiểm tra cả hai ngôn ngữ vì độ dài nhãn khác nhau.
