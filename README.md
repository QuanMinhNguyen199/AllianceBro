# ppm-web

Web của PPM (quản lý danh mục dự án): Next.js 16, giao diện CSR + BFF. Đăng nhập bằng Keycloak (next-auth v4), trình duyệt gọi `/api/ppm/*`, Next.js chuyển tiếp sang `ppm-api`.

## Yêu cầu

- Node 24

## Chạy dev

Chế độ mock: đăng nhập bằng tài khoản và mật khẩu, dùng dữ liệu mẫu, không cần Keycloak.

```bash
npm ci
npm run dev
```

`npm run dev` tự tạo khoá phiên tạm và tự bật mock khi chưa có `OIDC_CLIENT_SECRET`. Khởi động lại server thì đăng nhập lại. Muốn giữ phiên, tự đặt `SESSION_SECRET`.

Đăng nhập qua Keycloak (SSO): đặt `OIDC_*` (gồm `OIDC_CLIENT_SECRET`) và `PPM_API_URL` trỏ tới Keycloak và ppm-api có sẵn. Repo này không kèm Keycloak để chạy local.

Mở http://localhost:3000. Có thể đặt biến bằng cách copy `.env.example` thành `.env.local` rồi điền giá trị.

Tài khoản thử (chỉ dùng local): `an.nguyen` hoặc `binh.tran`, mật khẩu `dev`.

## Kiểm tra

```bash
npm run lint
npm run typecheck   # next typegen && tsc --noEmit
npm test
npm run build

npm test -- src/lib/permissions.test.ts -t "getMenu"   # chạy một test
```

## Đăng bản demo lên GitHub Pages

Push lên `main` thì workflow `Pages` kiểm tra, dựng và đăng bản demo tại https://quanminhnguyen199.github.io/AllianceBro/. Bản này chỉ có dữ liệu mẫu, không có Keycloak hay ppm-api. Ngày trong dữ liệu mẫu tính từ lúc dựng; muốn mới lại thì chạy lại workflow.

```bash
npm run build:pages   # ra thư mục out/, dùng ở đường dẫn /AllianceBro/
```

## Luật khi viết code

Kiến trúc và luật khi viết code: xem [CLAUDE.md](CLAUDE.md).

## Biến môi trường

Khi chạy production, giá trị mặc định cho dev bị tắt: mọi biến bắt buộc phải được truyền vào.

| Biến | Ý nghĩa | Mặc định khi dev |
|---|---|---|
| `NEXTAUTH_URL` | URL công khai của web | `http://localhost:3000` |
| `SESSION_SECRET` | Khoá mã hoá cookie phiên (`openssl rand -base64 32`) | khoá tạm, đổi mỗi lần chạy `npm run dev` |
| `OIDC_ISSUER` | Issuer công khai của realm Keycloak | `http://localhost:8080/realms/ppm-dev` |
| `OIDC_INTERNAL_ISSUER` | Issuer trong cụm, nếu khác issuer công khai (tuỳ chọn) | không có |
| `OIDC_CLIENT_ID` | Client ID | `ppm-web` |
| `OIDC_CLIENT_SECRET` | Client secret, không cần khi bật mock | không có |
| `PPM_API_URL` | URL gốc của ppm-api, gồm `/api/v1` | `http://localhost:4000/api/v1` |
| `PPM_API_MOCK` | `1`: đăng nhập bằng tài khoản thử thay cho Keycloak, trả dữ liệu mẫu cho `/me` và các màn hình, kể cả production. Chỉ bật ở local và dev | `1`, hoặc `0` khi có `OIDC_CLIENT_SECRET` |
# AllianceBro
