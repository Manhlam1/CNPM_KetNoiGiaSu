# TutorHub

Nền tảng trung gian kết nối học viên với gia sư. Học viên tìm gia sư theo môn, khu vực, mức giá; xem hồ sơ và đánh giá; nhắn tin; chọn khung giờ trống và thanh toán qua cổng của hệ thống. Tiền được hệ thống **giữ hộ (escrow)**, chỉ giải ngân vào ví gia sư (sau khi trừ hoa hồng) khi buổi học đã diễn ra và học viên xác nhận, hoặc tự động sau 48 giờ nếu không có khiếu nại.

Đồ án môn Công nghệ phần mềm (IT3180). Ba vai trò: **Học viên**, **Gia sư**, **Quản trị viên**.

| Thành phần | Công nghệ |
|---|---|
| Backend | NestJS 11 (TypeScript), TypeORM, MySQL 8, JWT, Socket.IO, Swagger |
| Frontend | React 19, Vite, Tailwind CSS v4, shadcn/ui (Radix UI), React Router, Axios |
| Thanh toán | Cổng giả lập (mặc định) hoặc VNPay sandbox |
| Test | Jest (unit) + Supertest (integration trên MySQL thật) |

Lý do chọn NestJS thay vì Spring Boot và các quyết định kỹ thuật khác: xem [docs/DECISIONS.md](docs/DECISIONS.md).

---

## 1. Chạy nhanh bằng Docker

Cần Docker Desktop (hoặc Docker Engine + Compose v2).

```bash
cp .env.example .env        # Windows: copy .env.example .env
# mở .env, đổi MYSQL_ROOT_PASSWORD, DB_PASSWORD, JWT_SECRET
docker compose up --build
```

> **Bắt buộc đổi `JWT_SECRET`.** Backend trong Docker chạy với `NODE_ENV=production` và sẽ **dừng ngay khi khởi động** nếu `JWT_SECRET` trống, ngắn hơn 32 ký tự hoặc vẫn là giá trị mẫu. Tạo khóa: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` rồi dán vào `.env`.

| Địa chỉ | Nội dung |
|---|---|
| http://localhost:5173 | Web |
| http://localhost:9090/api/docs | Swagger |
| http://localhost:5173/dev/mailbox | Hộp thư demo: người vừa đăng ký thấy mã OTP của mình, admin thấy mọi thư |

Lần chạy đầu backend tự tạo bảng và nạp dữ liệu mẫu (khoảng 20–40 giây). MySQL trong compose mở ra ngoài ở cổng **3307** để không đụng MySQL sẵn có trên máy.

> Lệnh `docker compose up` chưa chạy thử được trong môi trường xây dựng (Docker Hub bị chặn ở đó), dù backend bản production và cấu hình nginx đã được chạy kiểm tra riêng. Nếu gặp lỗi, dùng cách chạy thủ công bên dưới — cách này đã được chạy và test đầy đủ.

## 2. Chạy thủ công (không cần Docker)

Cần **Node.js 22** và **MySQL 8**.

**Bước 1. Tạo database** (chạy trong MySQL Workbench hoặc `mysql -u root -p`):

```sql
CREATE DATABASE tutorhub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE tutorhub_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;  -- cho integration test
CREATE USER 'tutorhub'@'localhost' IDENTIFIED BY 'tutorhub';
GRANT ALL PRIVILEGES ON tutorhub.* TO 'tutorhub'@'localhost';
GRANT ALL PRIVILEGES ON tutorhub_test.* TO 'tutorhub'@'localhost';
FLUSH PRIVILEGES;
```

**Bước 2. Backend** (cổng 9090):

```bash
cd backend
cp .env.example .env        # sửa DB_USER/DB_PASSWORD nếu khác, đổi JWT_SECRET
npm install
npm run start:dev
```

Database trống thì backend tự nạp dữ liệu mẫu. Muốn xóa sạch và nạp lại từ đầu: `npm run seed`.

**Bước 3. Frontend** (cổng 5173, tự chuyển `/api` và `/socket.io` sang backend):

```bash
cd frontend
npm install
npm run dev
```

Mở http://localhost:5173.

## 3. Tài khoản mẫu

Mật khẩu của **mọi** tài khoản mẫu là `123456`. Trang đăng nhập có sẵn nút điền nhanh ba tài khoản đầu.

| Email | Vai trò | Ghi chú |
|---|---|---|
| `admin@tutorhub.vn` | Quản trị viên | |
| `giasu@tutorhub.vn` | Gia sư | Nguyễn Thu Trang, Toán + Vật lý, 250.000đ/giờ, đã có buổi học, đánh giá, số dư ví |
| `hocvien@tutorhub.vn` | Học viên | Phạm Minh Khôi, đã có lịch sử học, đang có buổi sắp tới và hội thoại |
| `giasu01` … `giasu49@tutorhub.vn` | Gia sư | 46 hồ sơ đã duyệt, 2 chờ duyệt, 1 bị từ chối, 1 bản nháp |
| `hocvien01` … `hocvien29@tutorhub.vn` | Học viên | `hocvien28` đang bị khóa |

Dữ liệu mẫu gồm 50 gia sư, 30 học viên, các buổi học trong 6 tháng gần nhất ở đủ trạng thái, đánh giá, giao dịch ví, yêu cầu rút tiền, hội thoại. Mọi khoản tiền mẫu đều đi qua `EscrowService` thật nên sổ cái luôn cân.

## 4. Kịch bản demo (khoảng 5 phút)

Luồng chính từ tìm gia sư đến giải ngân. Mở hai cửa sổ (một cửa sổ ẩn danh) để thấy chat và thông báo realtime.

1. **Học viên** đăng nhập `hocvien@tutorhub.vn` → *Tìm gia sư* → lọc môn Toán, Hà Nội → mở hồ sơ một gia sư, xem chứng chỉ, điểm đánh giá, phân bố sao.
2. Bấm **Nhắn tin cho gia sư** để hỏi trước. Ở cửa sổ kia đăng nhập gia sư đó, tin nhắn hiện ngay, chuông thông báo tăng số.
3. Học viên chọn một khung giờ trống → **Giữ chỗ và thanh toán**. Khung giờ được giữ 15 phút, có đồng hồ đếm ngược.
4. Ở cổng thanh toán giả lập bấm **Thanh toán thành công**. Buổi học chuyển *Đã xác nhận*, tiền nằm ở ví giữ hộ, gia sư nhận thông báo.
5. Đăng nhập **admin** → *Công cụ demo* → bấm **+1 ngày** / **+3 giờ** cho tới khi *Giờ hệ thống* đã qua giờ kết thúc buổi học. Buổi học chuyển *Chờ xác nhận* sau tối đa 30 giây, hoặc bấm *Chạy job ngay*.
6. Học viên mở buổi học → **Xác nhận hoàn tất** → viết đánh giá. Tiền giải ngân: gia sư nhận 90%, nền tảng giữ 10% hoa hồng.
7. Gia sư mở **Ví** thấy số dư tăng, gửi yêu cầu rút tiền; admin duyệt ở *Rút tiền*.
8. Admin mở **Dòng tiền**: dòng kiểm tra báo *Sổ sách khớp* (tổng đã thu = đang giữ + đã chi ra cho gia sư, hoa hồng, hoàn tiền; số dư từng ví khớp sổ cái).

Các nhánh nên trình diễn thêm:

- **Hủy**: hủy buổi còn hơn 24 giờ thì hoàn 100% vào ví học viên; gia sư hủy luôn hoàn 100%.
- **Hết hạn giữ chỗ**: giữ chỗ rồi không trả, tua **+30 phút** → buổi *Hết hạn*, khung giờ mở lại.
- **Khiếu nại**: sau giờ học, học viên bấm *Khiếu nại* (kèm ảnh) thay vì xác nhận → tiền bị đóng băng, tua **+48 giờ** vẫn không tự giải ngân → admin xem tin nhắn hai bên làm bằng chứng và quyết định *Chuyển tiền cho gia sư* hoặc *Hoàn tiền cho học viên*.
- **Tự giải ngân**: không xác nhận, tua thêm **+48 giờ** → hệ thống tự hoàn tất và giải ngân.
- **Đăng ký mới**: đăng ký tài khoản → bấm "Mở hộp thư demo" ở trang nhập mã (chỉ hiện mã OTP của email vừa đăng ký) → nhập mã. **Quên mật khẩu**: mã đặt lại chỉ admin xem được, nên đăng nhập admin ở tab khác rồi mở `/dev/mailbox`. Gia sư mới điền hồ sơ, tải chứng chỉ, gửi duyệt; admin duyệt ở *Duyệt gia sư*.
- **Đặt trùng**: hai học viên bấm giữ cùng một khung giờ, chỉ một người thành công (có integration test với 10 request song song).

Bấm **Về giờ thật** ở *Công cụ demo* sau khi demo xong.

## 5. Tham số nghiệp vụ

Admin sửa được ở *Cấu hình hệ thống*, mỗi lần sửa được ghi nhật ký.

| Khóa | Mặc định | Ý nghĩa |
|---|---|---|
| `commission.percent` | 10 | Phần trăm hoa hồng nền tảng giữ lại |
| `booking.holdMinutes` | 15 | Thời gian giữ chỗ chờ thanh toán |
| `booking.maxPendingHolds` | 3 | Một học viên giữ tối đa bao nhiêu buổi chưa thanh toán cùng lúc |
| `escrow.autoReleaseHours` | 48 | Sau giờ học bao lâu thì tự giải ngân (cũng là hạn khiếu nại) |
| `cancel.fullRefundHours` | 24 | Hủy trước giờ học ít nhất bao lâu thì được hoàn 100% |
| `slots.generateWeeks` | 4 | Số tuần sinh sẵn khung giờ từ lịch lặp |

Tiền lưu bằng số nguyên đồng. Múi giờ hiển thị `Asia/Ho_Chi_Minh`, lưu trong DB theo UTC.

### Vòng đời buổi học

```
PENDING_PAYMENT ──trả tiền──▶ CONFIRMED ──hết giờ học──▶ AWAITING_CONFIRMATION ──xác nhận / 48h──▶ COMPLETED
      │                          │                               │
      ├─quá 15 phút─▶ EXPIRED    └─hủy─▶ CANCELLED               └─khiếu nại─▶ DISPUTED ──admin─▶ COMPLETED | REFUNDED
      └─hủy─▶ CANCELLED
```

Bảng chuyển trạng thái nằm ở `backend/src/modules/m3-booking/booking-state.ts`; mọi thay đổi trạng thái đều đi qua bảng này. Sơ đồ đầy đủ trong [docs/SDD.md](docs/SDD.md).

## 6. Thanh toán VNPay sandbox

Mặc định `PAYMENT_PROVIDER=mock`: cổng giả lập chạy hoàn toàn trên máy, gọi đúng hàm xử lý kết quả mà IPN của VNPay dùng.

Để dùng VNPay sandbox:

1. Đăng ký tài khoản test tại https://sandbox.vnpayment.vn/devreg/ để nhận `vnp_TmnCode` và `vnp_HashSecret`.
2. Chạy `ngrok http 9090` để có URL công khai, ví dụ `https://abcd.ngrok-free.app`.
3. Sửa `backend/.env` (hoặc `.env` ở gốc nếu dùng Docker):
   ```
   PAYMENT_PROVIDER=vnpay
   VNPAY_TMN_CODE=<mã của bạn>
   VNPAY_HASH_SECRET=<secret của bạn>
   VNPAY_RETURN_URL=https://abcd.ngrok-free.app/api/payments/vnpay/return
   VNPAY_PROCESS_ON_RETURN=false
   ```
4. Trong trang quản trị merchant sandbox, khai báo IPN URL: `https://abcd.ngrok-free.app/api/payments/vnpay/ipn`.
5. Thanh toán bằng thẻ test NCB do VNPay cung cấp trong tài liệu sandbox.

Không có ngrok thì để `VNPAY_PROCESS_ON_RETURN=true`: kết quả được xử lý ngay tại Return URL (vẫn kiểm tra chữ ký và chống xử lý hai lần). Khi chạy thật phải đặt `false` và chỉ tin IPN.

## 7. Chạy test

```bash
cd backend
npm test             # 62 unit test: trạng thái, chính sách hủy, sinh slot, hoa hồng, VNPay, Escrow, Wallet, ảnh đại diện, thông báo đẩy, cấu hình, upload
npm run test:e2e     # 29 integration test trên database tutorhub_test (cần MySQL đang chạy)
npm run lint         # kiểm tra kiểu TypeScript

cd frontend
npm run lint         # ESLint
npm run format:check # Prettier (npm run format để tự sửa)
npm run typecheck    # kiểm tra kiểu JS qua JSDoc cho các file có // @ts-check
npm test             # 24 test Vitest: component, form, giao diện sáng/tối, đa ngôn ngữ
npm run e2e          # 18 kịch bản Playwright trên trình duyệt thật (cần backend :9090 chạy với DEMO_MODE=true)
```

Lần đầu chạy `npm run e2e` trên máy mới: `npx playwright install chromium`. Kịch bản e2e tạo một buổi học thật và tua đồng hồ demo, cuối cùng tự **Về giờ thật**; muốn dữ liệu sạch như ban đầu thì `npm run seed` trong `backend/`.

GitHub Actions (`.github/workflows/ci.yml`) chạy toàn bộ các lệnh trên mỗi lần push lên `main` hoặc mở pull request, kể cả e2e với MySQL thật.

Integration test chạy toàn bộ ứng dụng, đi qua API thật: đặt lịch → thanh toán → xác nhận → giải ngân; hủy và hoàn tiền; hết hạn giữ chỗ; tiền tới muộn sau khi hết hạn; IPN gọi lặp; chữ ký sai; khiếu nại; 10 request đặt cùng một khung giờ. Sau mỗi test đều kiểm tra lại bất biến tiền.

Postman: import `docs/postman/TutorHub.postman_collection.json` (89 request, request đăng nhập tự lưu token vào biến `token`). Sinh lại từ Swagger khi API đổi: chạy backend rồi `python3 scripts/gen-postman.py`.

## 8. Tài liệu

| File | Nội dung |
|---|---|
| [docs/SRS.md](docs/SRS.md) | Đặc tả yêu cầu: tác nhân, use case, yêu cầu chức năng, quy tắc nghiệp vụ, phi chức năng |
| [docs/SDD.md](docs/SDD.md) | Thiết kế: kiến trúc, ERD, sơ đồ lớp, sơ đồ trạng thái, sơ đồ tuần tự, bảng API, mã lỗi |
| [docs/MODULES.md](docs/MODULES.md) | File nào thuộc module nào, ai phụ trách |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Các quyết định kỹ thuật và lý do |
| `docs/openapi.json` | Đặc tả OpenAPI xuất từ Swagger |

Sơ đồ viết bằng Mermaid, GitHub hiển thị trực tiếp.

## 9. Cấu trúc thư mục

```
tutorhub/
├── docker-compose.yml, .env.example
├── backend/
│   ├── src/
│   │   ├── main.ts, app.module.ts
│   │   ├── config/                  đọc biến môi trường
│   │   ├── common/                  ApiResponse, guard, filter, interceptor, enum, tiền, upload, mail
│   │   ├── database/                dữ liệu mẫu
│   │   └── modules/
│   │       ├── m1-account/          đăng ký, đăng nhập, người dùng, cấu hình, nhật ký, dashboard
│   │       ├── m2-tutor/            hồ sơ gia sư, tìm kiếm, đánh giá
│   │       ├── m3-booking/          lịch trống, slot, đặt lịch, trạng thái, job
│   │       ├── m4-payment/          thanh toán, escrow, ví, sổ cái, rút tiền
│   │       ├── m5-communication/    chat, thông báo, khiếu nại, Socket.IO
│   │       └── demo/                tua thời gian, hộp thư dev
│   └── test/                        integration test
├── frontend/src/
│   ├── api/                         gọi API theo module
│   ├── components/                  UI dùng chung, layout
│   │   ├── ui.jsx                   component TutorHub (Button, Modal, Tabs, Table…), dựng trên shadcn
│   │   └── ui/                      component gốc của shadcn/ui (button, dialog, tabs, table…)
│   ├── lib/utils.js                 hàm cn() gộp class Tailwind
│   ├── context/                     đăng nhập, realtime, toast
│   ├── pages/                       public, auth, app, tutor, admin, payment, dev
│   └── utils/                       định dạng tiền/giờ, nhãn tiếng Việt
├── docs/
└── scripts/
```

## 10. Quy ước API

- Mọi API có tiền tố `/api`. Nhóm theo vai trò: công khai (`/api/tutors`, `/api/meta`…), người dùng đã đăng nhập (`/api/me`, `/api/bookings`…), quản trị (`/api/admin/*`).
- Xác thực: header `Authorization: Bearer <token>` lấy từ `POST /api/auth/login`.
- Mọi phản hồi cùng một dạng:
  ```text
  { "success": true, "data": { }, "message": null, "errorCode": null }
  { "success": false, "data": null, "message": "Bạn cần đăng nhập", "errorCode": "UNAUTHORIZED" }
  ```
- Danh sách có phân trang trả `data` dạng `{ "items": [], "page": 1, "size": 10, "totalElements": 0, "totalPages": 1 }`. Tham số `?page=1&size=10` (tối đa 100), trang bắt đầu từ 1.
- Lỗi có `errorCode` để frontend xử lý, ví dụ `SLOT_TAKEN`, `INVALID_TRANSITION`, `VALIDATION_FAILED`. Bảng đầy đủ ở cuối [docs/SDD.md](docs/SDD.md).

## 11. Phân quyền

| Chức năng | Khách | Học viên | Gia sư | Admin |
|---|:-:|:-:|:-:|:-:|
| Tìm kiếm, xem hồ sơ gia sư, đánh giá | ✓ | ✓ | ✓ | ✓ |
| Nhắn tin | | ✓ | ✓ (với học viên đã đặt/nhắn trước) | |
| Đặt lịch, thanh toán, xác nhận, khiếu nại, đánh giá | | ✓ | | |
| Sửa hồ sơ dạy, mở lịch trống, đánh dấu đã dạy, ví, rút tiền, phản hồi đánh giá/khiếu nại | | | ✓ | |
| Hủy buổi học | | ✓ | ✓ | |
| Duyệt gia sư, quản lý người dùng, cấu hình, dòng tiền, duyệt rút tiền, xử lý khiếu nại, nhật ký, tua thời gian | | | | ✓ |

## 12. Phân công

| Module | Phụ trách |
|---|---|
| M1. Tài khoản & Quản trị | TV1 (nhóm trưởng) |
| M2. Hồ sơ gia sư, Tìm kiếm & Đánh giá | TV2 |
| M3. Lịch trống & Đặt lịch | TV3 |
| M4. Thanh toán, Escrow & Ví | TV4 |
| M5. Nhắn tin, Thông báo & Tranh chấp | TV5 |

Danh sách file của từng module: [docs/MODULES.md](docs/MODULES.md).

## 13. Bảo mật cấu hình

File `.env` chứa mật khẩu DB, `JWT_SECRET`, secret VNPay và đã nằm trong `.gitignore`. Repo chỉ chứa `.env.example`. Trước khi push, chạy `git status` để chắc chắn không có file `.env` nào được thêm vào.
## 14. Nhật ký thay đổi

### Tổng hợp nhanh: đã nâng cấp những gì (30/11/2026)

Đọc bảng này trước (22 dòng); chi tiết từng phần ở các mục "30/11/2026" bên dưới.

| # | Nâng cấp | Thấy ở đâu / dùng thế nào | File chính |
|---|----------|---------------------------|-----------|
| 1 | Giao diện chuyển sang **shadcn/ui**, giữ phong cách vở ô ly | Mọi trang | `frontend/src/components/ui.jsx`, `components/ui/*.jsx`, `index.css` |
| 2 | **Khung chờ** thay vòng xoay, **toast Sonner**, **menu tài khoản** dạng dropdown, **hộp hỏi lại** trước thao tác tiền | Khi tải trang; góc phải trên; admin duyệt rút tiền / xử lý khiếu nại | `context/ToastContext.jsx`, `context/ConfirmContext.jsx`, `layout/AppLayout.jsx` |
| 3 | **Tải trang lười**: JS chính giảm từ 640 KB xuống khoảng 400 KB | Tự động | `App.jsx` |
| 4 | **Trang chủ và thẻ gia sư** mới (điểm bút đỏ, phiếu học phí, 3 bước, dải cam kết) | `/` | `pages/public/HomePage.jsx`, `components/TutorCard.jsx` |
| 5 | **Trang chi tiết gia sư** mới: ảnh lớn, 3 tab, thẻ đặt lịch dính, thanh đặt lịch trên điện thoại | `/tutors/:id` | `pages/public/TutorDetailPage.jsx` |
| 6 | **Bảng admin**: sắp xếp theo cột, tìm nhanh không dấu, chọn 10/20/50 dòng | 7 trang admin | `Table`, `Pagination` trong `ui.jsx` |
| 7 | **Chọn ngày bằng lịch**, giờ theo mốc 15 phút | Lịch trống (gia sư), chọn buổi học | `components/DatePicker.jsx`, `tutor/SchedulePage.jsx`, `SlotPicker.jsx` |
| 8 | **Form báo lỗi ngay dưới từng ô** (react-hook-form + zod) | Đăng nhập, đăng ký, quên mật khẩu, tài khoản, rút tiền | `lib/schemas.js`, `lib/useAppForm.js` |
| 9 | **Chế độ tối** "giấy đêm", nhớ lựa chọn | Nút mặt trăng ở thanh trên / menu tài khoản | `context/ThemeContext.jsx`, `index.css` (`.dark`) |
| 10 | **Tiếng Việt / English** | Nút VI/EN ở thanh trên | `src/i18n/` |
| 11 | **PWA**: cài lên màn hình chính, mở được khi mất mạng | Trình duyệt hiện nút "Cài đặt ứng dụng" | `src/sw.js`, `vite.config.js`, `public/pwa-*.png` |
| 12 | **Thông báo đẩy** tới điện thoại/máy tính kể cả khi đã đóng trang | Trang Thông báo → "Bật thông báo trên thiết bị này" | backend `m5-communication/push/`, frontend `lib/pwa.js`, `components/PushToggle.jsx` |
| 13 | **Ảnh đại diện** tự thu nhỏ còn 320px WebP, xóa EXIF, xóa ảnh cũ; tải ảnh lười | Đổi ảnh ở trang Tài khoản | backend `common/image.ts` |
| 14 | **Truy cập (a11y)**: tooltip nút icon, nhãn ô nhập, độ tương phản; axe 0 lỗi | Mọi trang | `ui.jsx` (`Button`, `Field`) |
| 15 | **ESLint + Prettier** | `npm run lint`, `npm run format` | `frontend/eslint.config.js`, `.prettierrc.json` |
| 16 | **Kiểm tra kiểu JS** (JSDoc + `// @ts-check`) | `npm run typecheck` | `frontend/jsconfig.json` |
| 17 | **Test frontend**: 24 test Vitest + 14 kịch bản e2e Playwright | `npm test`, `npm run e2e` | `frontend/src/**/*.test.*`, `frontend/e2e/` |
| 18 | **CI GitHub Actions** chạy lint, test backend + frontend, e2e mỗi lần push | Tab Actions trên GitHub | `.github/workflows/ci.yml` |
| 19 | **Sửa lỗi**: đăng nhập xong quay lại đúng trang đang mở dở (`?next=`), chặn `?next=` trỏ ra trang ngoài | Mở `/app/bookings` khi chưa đăng nhập | `components/RequireAuth.jsx` |
| 20 | **Bảo mật backend**: giới hạn số lần đăng nhập/OTP, helmet, bắt buộc `JWT_SECRET` khi chạy thật, đổi mật khẩu thì đăng xuất máy khác, kiểm tra file upload thật | Sai mật khẩu quá 10 lần/phút bị chặn 1 phút; đổi mật khẩu ở trang Tài khoản | backend `common/guards/app-throttler.guard.ts`, `common/upload.ts`, `main.ts` (xem phần 5) |
| 21 | **Sửa 7 lỗi nghiệp vụ** (đặt lịch, ví, khóa tài khoản, thanh toán) | Học viên có trang Ví và rút được tiền hoàn; không giữ quá 3 buổi chưa trả tiền; khóa gia sư thì buổi sắp tới tự hoàn tiền | backend `bookings.service.ts`, `users.service.ts`, frontend `WalletPage.jsx`, `PaymentResultPage.jsx` (xem phần 6) |
| 22 | **Đóng lỗ hộp thư demo** (trước đây ai cũng đọc được mã OTP và mã đặt lại mật khẩu của mọi người) | Chạy thật tự tắt demo; khi demo: admin thấy hết, người đăng nhập thấy thư của mình, người vừa đăng ký chỉ thấy mã OTP đăng ký của mình | backend `modules/demo/dev-mail.controller.ts`, `common/mail/mailbox.ts`, frontend `pages/dev/MailboxPage.jsx` (xem phần 7) |

Backend: thêm xử lý ảnh đại diện (`sharp`), thông báo đẩy (`web-push`, bảng `push_subscriptions`, API `/api/push/*`), cache `/uploads`. Thêm **4 lớp bảo mật** (giới hạn số lần gọi API, helmet, bắt buộc `JWT_SECRET` khi chạy thật, đăng xuất phiên cũ khi đổi mật khẩu, kiểm tra nội dung file upload): xem phần 5 bên dưới. API cũ giữ nguyên; bảng `users` thêm cột `tokenVersion`; `PUT /api/me/password` trả thêm token mới.

### 30/11/2026: Chuyển giao diện sang shadcn/ui

**Đã làm**

- Cài [shadcn/ui](https://github.com/shadcn-ui/ui) cho frontend ở chế độ JavaScript (`components.json` đặt `"tsx": false`). Thêm alias `@` trỏ tới `src/` trong `vite.config.js` và `jsconfig.json`.
- Thêm thư viện: `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`.
- Thêm component gốc của shadcn vào `frontend/src/components/ui/`: button, input, textarea, native-select, label, badge, alert, dialog, tabs, table, avatar, card, separator, skeleton, tooltip, dropdown-menu.
- Viết lại `frontend/src/components/ui.jsx` để dùng các component shadcn bên dưới nhưng **giữ nguyên cách gọi cũ** (`<Button variant="secondary">`, `<Modal open onClose>`, `<Tabs tabs value onChange>`, `<Table columns rows>`…). Vì vậy không phải sửa trang nào trong `pages/`.
  - `Modal` nay dùng Radix Dialog: khóa focus trong hộp thoại, Esc để đóng, có tiêu đề cho trình đọc màn hình.
  - `Tabs` dùng Radix Tabs: chuyển tab bằng phím mũi tên.
  - `Select` vẫn là select gốc của trình duyệt (vẫn dùng `<option>`), chỉ đổi giao diện.
  - `cx()` nay là `cn()` của shadcn (gộp class Tailwind đúng thứ tự, class truyền sau sẽ thắng).
- Giữ nhận diện TutorHub (giấy ô ly, mực tím, bút đỏ). Trong `frontend/src/index.css`, các token của shadcn (`--primary`, `--border`, `--ring`…) được ánh xạ sang bảng màu sẵn có, nên component shadcn tự mang màu TutorHub chứ không bị màu xám mặc định. `GradeMark`, `EmptyState` (vở ô ly) và font Be Vietnam Pro / Patrick Hand giữ nguyên.
- Đã thêm vào component shadcn: nút `variant="ok"` (xanh lá), các tông badge `ok / warn / bad / info / violet / neutral`, chiều cao ô nhập 40px, bo góc 6px như cũ.
- `npm run build` chạy được. Đã xem thử trang chủ, đăng nhập, đăng ký, tìm gia sư, cùng nút, tab, bảng, hộp thoại.

**Cần làm sau khi kéo code về**

```bash
cd frontend
npm install
npm run dev
```

**Lưu ý cho cả nhóm**

- Trang mới có thể dùng thẳng component shadcn, ví dụ `import { Button } from '@/components/ui/button'`. Muốn thêm component khác, chạy `npx shadcn@latest add <tên>` trong thư mục `frontend/`.
- Trong token của TutorHub, `muted` là màu **chữ** xám. Vì vậy trong các file shadcn, `bg-muted` đã được đổi thành `bg-wash`. Khi thêm component shadcn mới, nhớ đổi tương tự.
- Bước tiếp theo nên làm: trang chủ, trang tìm gia sư và dashboard dùng thêm `Card` và `Tooltip`. Dark mode, Calendar và kiểm tra form bằng react-hook-form + zod để sau.

### 30/11/2026 (phần 2): Gói nâng cấp giao diện 1

- **Khung chờ (skeleton) thay vòng xoay.** `PageLoader` trong `components/ui.jsx` giờ vẽ khung xám có dạng tiêu đề, ô số liệu và danh sách, nên trang không "nhảy" khi dữ liệu về. Thêm `components/ui/skeleton.jsx`; muốn vẽ khung riêng thì dùng `<Skeleton className="h-4 w-32" />`.
- **Toast bằng Sonner.** `context/ToastContext.jsx` dùng thư viện `sonner` (toast chuẩn của shadcn): xếp chồng, có nút đóng, vuốt để tắt. Cách gọi giữ nguyên: `const toast = useToast(); toast.success('…')`.
- **Menu tài khoản dạng dropdown.** Ở `AppLayout`, bấm vào avatar góc phải sẽ ra menu gồm Hồ sơ cá nhân, Ví (gia sư) hoặc Lịch sử thanh toán (học viên), và Đăng xuất.
- **Hỏi lại trước thao tác tiền.** Thêm `context/ConfirmContext.jsx` với hook `useConfirm()`:
  ```js
  const confirm = useConfirm();
  if (!(await confirm({ title: 'Duyệt rút tiền?', description: '…', confirmText: 'Duyệt', tone: 'ok' }))) return;
  ```
  Đã gắn vào: admin duyệt rút tiền (`WithdrawalsPage`) và admin xử lý khiếu nại hoàn tiền hoặc chuyển tiền (`DisputeDetailPage`). Hủy buổi học và xác nhận buổi học vốn đã có hộp thoại riêng.
- **Tải trang lười (lazy-load).** `App.jsx` dùng `React.lazy` cho từng trang, còn layout dùng `<Suspense>` nên khung trang giữ nguyên khi trang con đang tải. File JS chính giảm từ khoảng **640 KB xuống 360 KB** (gzip từ 193 KB xuống 112 KB).
- Thêm thư viện `sonner`. Thêm component shadcn `alert-dialog.jsx`, `sonner.jsx`. Sau khi kéo code về, nhớ chạy `npm install` trong `frontend/`.

### 30/11/2026 (phần 3): Làm lại trang chủ và thẻ gia sư

- **Thẻ gia sư mới** `components/TutorCard.jsx`, dạng lưới. Đầu thẻ là mẩu giấy ô ly, avatar "dán" lên trang vở, điểm đánh giá viết tay trong vòng tròn bút đỏ ở góc (gia sư chưa có đánh giá thì ghi "Gia sư mới"). Thẻ còn có môn học, thành phố, hình thức dạy, giờ trống gần nhất, học phí mỗi giờ. Bấm vào chỗ nào trên thẻ cũng mở hồ sơ. Trang tìm gia sư vẫn dùng `TutorRow` dạng danh sách.
- **Trang chủ** (`pages/public/HomePage.jsx`):
  - Thêm dải cam kết dưới hero: hoàn 100% nếu hủy trước X giờ, Y giờ để khiếu nại, Z% phí nền tảng. Số liệu lấy từ `/policies` nên admin sửa cấu hình là trang chủ đổi theo.
  - "Gia sư được chấm điểm cao": 8 thẻ dạng lưới 4 cột (điện thoại chỉ hiện 4 thẻ).
  - Mục mới "Học với TutorHub trong ba bước", số thứ tự viết tay bằng bút đỏ.
  - Mục "Tiền học phí luôn ở một trong ba chỗ" chuyển sang 3 thẻ có viền màu tím, xanh, đỏ.
  - Cuối trang có lời mời gia sư trên nền trang vở ô ly lớn.
- Đã kiểm tra trên máy tính (1280px) và điện thoại (390px): không bị tràn ngang.



### 30/11/2026 (phần 4): Làm hết 15 mục nâng cấp

Mỗi mục một commit trên nhánh `ui-upgrade`. Sau khi kéo code về: chạy `npm install` trong **cả** `backend/` và `frontend/` (thêm `sharp`, `web-push`, `react-i18next`, `vite-plugin-pwa`, `@playwright/test`...).

- **Chất lượng code.** ESLint + Prettier (`npm run lint`, `npm run format`); Vitest + Testing Library (24 test); kiểm tra kiểu JS bằng `jsconfig.json` + JSDoc (`npm run typecheck`, áp cho 10 file lõi có `// @ts-check` như `api/client.js`, `utils/format.js`, `lib/schemas.js`, `context/AuthContext.jsx`). Không chuyển sang TypeScript theo lựa chọn của nhóm.
- **Bảng admin.** `Table` trong `components/ui.jsx` có `sortable`/`sortValue` cho từng cột (sắp xếp đúng tiếng Việt), `searchable` (tìm không dấu), `Pagination` có ô chọn 10/20/50 dòng. Đã gắn cho 7 trang admin.
- **Tooltip và a11y.** Nút chỉ có icon tự có tooltip theo `aria-label`. `Field` tự nối nhãn với ô nhập và gắn `aria-invalid`/`aria-describedby`. Sửa độ tương phản chữ xám và chữ đỏ. Kiểm tra bằng axe: 0 lỗi ở cả giao diện sáng và tối.
- **Chọn ngày bằng Calendar.** `components/DatePicker.jsx` (Popover + Calendar, tiếng Việt, tuần bắt đầu thứ Hai) dùng ở trang lịch dạy và ô nhảy tới ngày có giờ trống trong `SlotPicker`. Giờ chọn theo mốc 15 phút, đổi giờ bắt đầu thì giờ kết thúc tự dời theo.
- **Form dùng react-hook-form + zod.** Luật viết một lần trong `lib/schemas.js` (khớp DTO backend), dùng qua hook `lib/useAppForm.js`. Đã áp dụng: đăng nhập, đăng ký, quên mật khẩu, thông tin tài khoản, đổi mật khẩu, rút tiền. Hồ sơ gia sư và khiếu nại vẫn kiểm tra kiểu cũ (backend vẫn chặn đúng), làm tiếp khi cần.
- **Trang chi tiết gia sư** làm lại: ảnh lớn, 3 tab Giới thiệu / Lịch trống / Đánh giá (tab ghi lên URL `?tab=` nên gửi link được), thẻ đặt lịch dính bên phải; trên điện thoại là thanh đặt lịch dính đáy màn hình.
- **Chế độ tối "giấy đêm".** Bảng màu tối dưới `.dark` trong `index.css`, nút mặt trăng/mặt trời ở thanh trên và trong menu tài khoản, nhớ lựa chọn (mặc định theo hệ điều hành), không nháy trắng khi tải trang. Thêm token `bg-surface` (thay `bg-white`) và `text-on-accent` (chữ trên nền màu nhấn).
- **Ảnh đại diện.** Backend dùng `sharp`: xoay đúng chiều, cắt vuông 320px, lưu WebP, xóa EXIF (vị trí GPS), xóa ảnh cũ khi đổi ảnh; `/uploads` được cache 30 ngày. Ảnh 4–5MB từ điện thoại còn khoảng 15–30KB. Frontend tải ảnh lười (`loading="lazy"`).
- **E2E Playwright** (`frontend/e2e/`): kịch bản demo mục 4 từ đầu tới cuối (học viên đặt và trả tiền, admin tua giờ, học viên xác nhận và chấm điểm, ví gia sư tăng, sổ sách khớp), cộng đăng nhập, giao diện tối, đổi ngôn ngữ, PWA. Lúc viết test phát hiện và sửa một lỗi: đăng nhập từ trang cần quyền luôn về `/app` thay vì quay lại đúng trang (`?next=`); đồng thời chặn `?next=` trỏ ra trang ngoài.
- **Đa ngôn ngữ Việt/Anh** (react-i18next, file dịch ở `src/i18n/locales/`). Nút VI/EN ở thanh trên, trang đăng nhập và khung ứng dụng; nhớ lựa chọn. **Đã dịch:** menu, thanh trên, chân trang, trang chủ, đăng nhập, đăng ký, quên mật khẩu, mọi câu báo lỗi form. **Chưa dịch:** các trang bên trong ứng dụng (lịch học, ví, admin...) và dữ liệu từ backend (tên môn, thông báo). Dịch thêm: thêm khóa vào `vi.json`/`en.json` rồi gọi `t('khoa')`.
- **PWA + thông báo đẩy.** Cài được lên màn hình chính điện thoại/máy tính (manifest + biểu tượng), mở nhanh và vẫn mở được khung trang khi mất mạng (service worker `src/sw.js`). Trang **Thông báo** có nút "Bật thông báo trên thiết bị này": sau khi bật, mọi thông báo của TutorHub (đặt lịch, thanh toán, tin nhắn, khiếu nại) hiện ra cả khi đã đóng trang; bấm vào là mở đúng trang. Backend: bảng `push_subscriptions`, API `/api/push/*`, khóa VAPID tự sinh và lưu trong DB (hoặc đặt `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` trong `.env`). Phần mã hóa và gửi đã có unit test; nhận thông báo thật cần Chrome, Edge hoặc Firefox bản thường (trình duyệt chạy test tự động không có dịch vụ đẩy).
- **CI GitHub Actions**: xem mục 7.

### 30/11/2026 (phần 5): Bốn lớp bảo mật cho backend

Sau khi kéo code về: `npm install` trong `backend/` (thêm `@nestjs/throttler`, `helmet`). Bảng `users` có thêm cột `tokenVersion` (mặc định 0); `DB_SYNC=true` tự thêm cột, không mất dữ liệu.

| Việc | Hoạt động thế nào | File |
|---|---|---|
| **Giới hạn số lần gọi API** | Đăng nhập, đăng ký, xác thực/gửi lại OTP, quên/đặt lại mật khẩu, đổi mật khẩu: tối đa **10 lần/phút cho mỗi IP + email**, vượt thì bị chặn 1 phút và nhận lỗi 429 "Bạn thao tác quá nhanh. Vui lòng thử lại sau X giây." Mọi API khác: 300 request/phút mỗi IP. Tính theo IP + email nên một bạn gõ sai không làm khóa cả phòng máy dùng chung mạng. Chỉnh trong `.env`: `RATE_LIMIT_ENABLED`, `RATE_LIMIT_AUTH_PER_MINUTE`, `RATE_LIMIT_GLOBAL_PER_MINUTE`. | `common/guards/app-throttler.guard.ts`, `app.module.ts`, `auth.controller.ts` (`@AuthRateLimit()`) |
| **Header bảo mật (helmet)** | Mọi response có `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security`, `Referrer-Policy`...; bỏ `X-Powered-By: Express`. Ảnh `/uploads` vẫn hiện được ở frontend khác cổng; Swagger vẫn chạy. | `main.ts` |
| **Bắt buộc `JWT_SECRET` khi chạy thật** | Khi `NODE_ENV=production` (Docker đặt sẵn), backend **không khởi động** nếu `JWT_SECRET` trống, dưới 32 ký tự hoặc còn là giá trị mẫu, và in ra lệnh tạo khóa mới. Chạy dev/test không bị ảnh hưởng. | `config/configuration.ts` (`assertProductionConfig`) |
| **Đổi mật khẩu thì đăng xuất phiên cũ** | Mỗi tài khoản có `tokenVersion`, ghi vào JWT. Đổi mật khẩu hoặc đặt lại mật khẩu bằng OTP thì số này tăng: mọi token cũ (máy khác, token bị lộ) nhận 401 `TOKEN_REVOKED`, kể cả kết nối realtime. Thiết bị đang đổi mật khẩu nhận token mới nên không bị đăng xuất. Token phát hành trước bản cập nhật vẫn dùng được (coi như phiên bản 0). | `entities/user.entity.ts`, `auth.service.ts`, `guards/jwt-auth.guard.ts`, `realtime.gateway.ts`, frontend `ProfilePage.jsx` |
| **Kiểm tra nội dung file upload** | Không tin loại file trình duyệt khai nữa: đọc byte đầu file để chắc chắn là JPEG/PNG/GIF/WebP/PDF thật. File giả (HTML, SVG, .exe đổi đuôi .jpg) bị xóa ngay và trả lỗi 400 `INVALID_FILE`. Đuôi file được sửa theo nội dung thật. Ảnh JPEG/PNG/WebP được ghi lại để **xóa EXIF** (vị trí GPS, máy chụp). Áp dụng cho ảnh đại diện, chứng chỉ gia sư, bằng chứng khiếu nại. | `common/upload.ts` (`VerifyUploads`, `detectFileType`) |

Test thêm: 8 unit test (`configuration.spec.ts`, `upload.spec.ts`) và 4 integration test (`test/security.e2e-spec.ts`: bị chặn 429 sau 3 lần sai, header helmet, token cũ bị thu hồi, file giả bị từ chối). Tổng cộng backend có **60 unit test + 16 integration test**, đều qua; 14 kịch bản e2e Playwright vẫn qua. Integration test tắt giới hạn (`test/setup-env.ts`), riêng `security.e2e-spec.ts` bật lại; CI cho e2e đặt `RATE_LIMIT_AUTH_PER_MINUTE=100` vì Playwright đăng nhập cùng tài khoản nhiều lần.

### 30/11/2026 (phần 6): Rà soát logic và sửa 7 lỗi nghiệp vụ

Rà lại toàn bộ luồng đặt lịch, thanh toán, ví, rút tiền, khiếu nại, đánh giá, chat, phân quyền. Phần lõi vẫn chắc (sổ cái có khóa dòng và kiểm tra bất biến, chống đặt trùng 2 lớp, duyệt rút tiền không xử lý 2 lần, mỗi buổi 1 khiếu nại và 1 đánh giá). Đã sửa 7 lỗi sau. Không thêm bảng hay thư viện; không cần `npm install` lại.

| # | Lỗi | Đã sửa thế nào | File |
|---|---|---|---|
| 1 | Tiền hoàn của học viên nằm trong ví nhưng không rút được (chỉ gia sư được rút) | Học viên cũng rút được (tối thiểu 100.000đ, admin duyệt như gia sư). Menu học viên có mục **Ví**; trang Thanh toán có link "Rút về ngân hàng". Trang admin Rút tiền đổi cột "Gia sư" thành "Người rút". | `payments.controller.ts` (`WithdrawalsController`), `wallet.service.ts` (`summary`), frontend `WalletPage.jsx`, `PaymentsPage.jsx`, `navigation.js`, `App.jsx` |
| 2 | Một học viên giữ được mọi khung giờ của gia sư mà không trả tiền | Tối đa **3 buổi chưa thanh toán** cùng lúc (lỗi `TOO_MANY_HOLDS`); admin chỉnh ở `booking.maxPendingHolds`. Các lượt đặt của cùng một học viên khóa dòng `users` nên bấm nhiều tab cùng lúc cũng không lọt. | `bookings.service.ts` (`create`), `system-config.service.ts` |
| 3 | Khóa tài khoản gia sư nhưng buổi đã trả tiền vẫn giữ nguyên, sau đó còn tự giải ngân cho người bị khóa | Khóa hoặc xóa tài khoản phát sự kiện `user.deactivated`. Buổi **đã trả tiền chưa diễn ra** của gia sư đó: hoàn 100% cho học viên, hủy, báo email. Buổi **chưa trả tiền** (của gia sư hoặc học viên bị khóa): hủy và nhả khung giờ. Buổi đã dạy xong vẫn để học viên xác nhận hoặc khiếu nại như thường. | `users.service.ts`, `common/events.ts`, `bookings.service.ts` (`onUserDeactivated`) |
| 4 | Học viên đặt được 2 buổi trùng giờ với 2 gia sư khác nhau | Chặn khi trùng với buổi đã trả tiền hoặc đang giữ chỗ (lỗi 409 `STUDENT_TIME_CLASH`, báo mã buổi bị trùng). | `bookings.service.ts` (`create`) |
| 5 | Mỗi lần bấm "Thanh toán" tạo thêm 1 dòng PENDING, không bao giờ hết hạn | Thêm trạng thái thanh toán `EXPIRED` ("Bỏ dở"): khi buổi học rời trạng thái chờ thanh toán (đã trả bằng lần khác, hết giờ giữ chỗ, bị hủy) thì các lần bỏ dở chuyển sang `EXPIRED`. Nếu tiền của lần bỏ dở vẫn tới (cổng đã trừ tiền) thì vẫn ghi nhận rồi tự hoàn, không bị mất. | `common/enums.ts`, `bookings.service.ts` (`move`), `payments.service.ts`, frontend `utils/labels.js` |
| 6 | Trang kết quả thanh toán chỉ đọc `?status=` trên URL | Trang hỏi lại backend trạng thái buổi học: đã trả, đã hoàn, hết giữ chỗ, hoặc "đang chờ cổng xác nhận" (tự kiểm tra lại 3 giây/lần, tối đa 10 lần). Sửa URL thành `status=success` cũng không hiện sai nữa. | frontend `pages/payment/PaymentResultPage.jsx` |
| 7 | Thống kê trạng thái buổi học: lọc cả học viên và gia sư thì điều kiện sau ghi đè điều kiện trước | Dùng `andWhere`. | `bookings.service.ts` (`statusCounts`) |

Chưa đổi: gia sư đã được duyệt vẫn đổi giá và môn dạy mà không cần duyệt lại (buổi đã đặt giữ giá cũ). Đây là quy định của nhóm, ghi ở mục 15 nếu muốn làm.

Test thêm: 7 integration test (`test/logic-fixes.e2e-spec.ts`), 1 kịch bản Playwright (ví học viên) và 1 bước kiểm tra trang kết quả trong `demo-flow.spec.js`. Tổng cộng: backend **60 unit + 23 integration**, frontend **24 Vitest + 15 Playwright**, đều qua; bất biến tiền đúng sau mọi kịch bản.

### 30/11/2026 (phần 7): Đóng lỗ hộp thư demo

**Lỗi cũ:** `GET /api/dev/mails` không cần đăng nhập, trả 30 email mới nhất của **mọi người**, và bật sẵn kể cả khi chạy Docker (`DEMO_MODE` mặc định `true`). Người lạ chỉ cần bấm "Quên mật khẩu" với email admin, mở `/dev/mailbox` lấy mã rồi đặt mật khẩu mới là chiếm được tài khoản admin.

**Đã sửa (đóng mọi đường lộ):**

| Lớp | Hoạt động thế nào | File |
|---|---|---|
| Chạy thật thì tắt demo | `NODE_ENV=production` mà không ghi `DEMO_MODE` thì demo **tắt**: hộp thư trả 403 `MAILBOX_DISABLED`, tua thời gian bị chặn. Khi khởi động, backend in cảnh báo nếu production mà vẫn bật demo hoặc chưa có SMTP. Muốn demo bằng Docker thì ghi rõ `DEMO_MODE=true` trong `.env` (file mẫu đã có sẵn). | `config/configuration.ts` (`demoMode`, `productionWarnings`), `main.ts` |
| Không lưu, không in mã khi không demo | Hết demo thì email không vào bảng `dev_mails` nữa, và log chỉ ghi tiêu đề, không ghi nội dung (có mã OTP). | `common/mail/mail.service.ts` |
| Mỗi người chỉ thấy thư của mình | **Admin** đăng nhập: thấy mọi thư (để demo quên mật khẩu). **Người đã đăng nhập**: chỉ thư gửi tới email của mình. **Chưa đăng nhập**: cần *vé hộp thư* và chỉ thấy **mã OTP đăng ký** của đúng email đó trong 30 phút gần nhất. Không có vé thì 401 `MAILBOX_TICKET_REQUIRED`. | `modules/demo/dev-mail.controller.ts` |
| Vé hộp thư | Chỉ phát trong response của **đăng ký** và **gửi lại mã đăng ký** (chỉ khi đang demo). Không bao giờ phát cho quên mật khẩu, nên **mã đặt lại mật khẩu không ai chưa đăng nhập xem được**. Vé ký bằng khóa riêng, hết hạn 30 phút, không dùng được như token đăng nhập (và token đăng nhập cũng không dùng được như vé). Email thư có thêm cột `purpose` (REGISTER / RESET_PASSWORD) để lọc. | `common/mail/mailbox.ts`, `auth.service.ts`, `otp.service.ts`, `dev-mail.entity.ts` |
| Giao diện | Trang đăng ký lưu vé; trang hộp thư gửi kèm vé và ghi rõ đang xem phạm vi nào. Trang quên mật khẩu hướng dẫn "đăng nhập admin ở tab khác để xem mã". Trang Công cụ demo của admin có link tới hộp thư. | frontend `lib/mailbox.js`, `pages/dev/MailboxPage.jsx`, `components/DevMailHint.jsx`, `RegisterPage.jsx`, `VerifyOtpPage.jsx`, `admin/DemoToolsPage.jsx` |

**Thay đổi khi demo:** quên mật khẩu bằng tài khoản mẫu giờ cần mở hộp thư bằng tài khoản admin (`admin@tutorhub.vn`). Đăng ký mới vẫn tự xem được mã như cũ. Bảng `dev_mails` thêm cột `purpose`; `DB_SYNC=true` tự thêm, thư cũ không còn hiện cho người vừa đăng ký (chỉ admin thấy).

Test thêm: 2 unit test (`configuration.spec.ts`: production mặc định tắt demo, cảnh báo), 6 integration test (`test/mailbox.e2e-spec.ts`: không vé thì 401, vé chỉ mở mã đăng ký của đúng email, vé giả bị từ chối, không ai xem được mã đặt lại mật khẩu, vé không dùng làm token, tắt demo thì đóng hẳn) và 3 kịch bản Playwright (`e2e/mailbox.spec.js`). Đã chạy thử production thật: `/api/dev/mails` trả 403 và log có cảnh báo thiếu SMTP. Tổng cộng: backend **62 unit + 29 integration**, frontend **24 Vitest + 18 Playwright**, đều qua.

## 15. Việc nâng cấp tiếp theo

Danh sách việc còn lại, xếp theo thứ tự nên làm. Công sức ước lượng cho một người: **nhỏ** khoảng nửa ngày, **vừa** 1–2 ngày, **lớn** từ 3 ngày trở lên. Làm xong mục nào thì đánh dấu `[x]` và ghi vào mục 14. **Cả 15 mục đã xong ngày 30/11/2026** (xem mục 14, phần 4).

**Giao diện và trải nghiệm**

- [x] **Chọn ngày bằng Calendar** (vừa). Dùng `calendar` và `popover` của shadcn cho trang lịch dạy (`SchedulePage`) và chọn ngày trong `SlotPicker`, thay cho ô nhập ngày của trình duyệt.
- [x] **Kiểm tra form bằng react-hook-form + zod** (vừa). Áp dụng cho đăng ký, hồ sơ, hồ sơ gia sư, khiếu nại và rút tiền. Lỗi hiện ngay dưới từng ô, còn các luật (độ dài, số tiền tối thiểu) viết một lần trong schema.
- [x] **Dark mode** (vừa). Token đã sẵn trong `index.css`, chỉ cần thêm bảng màu tối dưới class `.dark`, nút chuyển trong menu tài khoản, và lưu lựa chọn vào localStorage. Nhớ chỉnh nền giấy ô ly và điểm bút đỏ cho dễ đọc trên nền tối.
- [x] **Bảng dữ liệu xịn hơn** (vừa). Thêm sắp xếp theo cột, tìm nhanh và ô "Hiện 10/20/50 dòng" cho các trang admin (người dùng, buổi học, dòng tiền, rút tiền).
- [x] **Trang chi tiết gia sư** (vừa). Làm lại theo phong cách thẻ mới: ảnh lớn, tab Giới thiệu, Lịch trống, Đánh giá, và nút đặt lịch dính ở cạnh màn hình.
- [x] **Tooltip và trạng thái trống** (nhỏ). Thêm tooltip cho các nút chỉ có icon (chuông, phân trang, đóng). Thêm minh họa ô ly cho các danh sách đang trống.
- [x] **Kiểm tra truy cập (a11y)** (nhỏ). Chạy Lighthouse hoặc axe, sửa độ tương phản chữ xám, nhãn cho icon, thứ tự Tab.
- [x] **Tối ưu ảnh đại diện** (nhỏ). Backend resize ảnh khi upload, frontend thêm `loading="lazy"`.

**Chất lượng code**

- [x] **ESLint + Prettier cho frontend** (nhỏ). Hiện mỗi file mỗi kiểu (dấu chấm phẩy, độ dài dòng). Thêm `npm run lint` và `npm run format`.
- [x] **Test frontend bằng Vitest + Testing Library** (vừa). Bắt đầu với `components/ui.jsx` (Button, Modal, Tabs), `utils/format.js`, `ConfirmContext`, rồi đến luồng đặt lịch trong `SlotPicker`.
- [x] **Test end-to-end bằng Playwright** (lớn). Chạy kịch bản demo ở mục 4 (học viên đặt lịch, thanh toán, xác nhận; gia sư nhận tiền) để không bị hỏng trước buổi bảo vệ.
- [x] **CI trên GitHub Actions** (nhỏ). Mỗi lần push sẽ chạy lint, test backend, build frontend.
- [x] **Chuyển frontend sang TypeScript** (lớn, không bắt buộc). Nhóm chọn cách nhẹ hơn: giữ `.jsx`, bật kiểm tra kiểu bằng JSDoc + `// @ts-check` (`npm run typecheck`). Muốn đi tiếp thì đổi dần từng file sang `.tsx`.

**Tính năng**

- [x] **PWA và thông báo đẩy** (vừa). Cài được lên điện thoại, nhận thông báo khi có tin nhắn hoặc buổi học sắp bắt đầu.
- [x] **Đa ngôn ngữ Việt/Anh** (vừa). Gom chữ trong `utils/labels.js` và các trang vào file dịch (react-i18next).

**Còn có thể làm tiếp** (chưa có trong danh sách trên; phần backend xem mục 16)

- [ ] Dịch nốt các trang bên trong ứng dụng sang tiếng Anh (đang dịch phần khung, trang chủ và đăng nhập/đăng ký).
- [ ] Chuyển form hồ sơ gia sư và mở khiếu nại sang `useAppForm` + zod.
- [ ] Nhắc trước giờ học bằng thông báo đẩy (job chạy mỗi 15 phút, báo trước 1 giờ).
- [ ] Cho học viên dùng số dư ví để trả buổi học sau (hiện chỉ rút về ngân hàng được).
- [ ] Gia sư đổi giá hoặc môn dạy sau khi đã duyệt thì cần admin duyệt lại (tùy quy định của nhóm).
- [ ] Thêm e2e Playwright cho luồng khiếu nại và rút tiền (đã có integration test ở backend).

## 16. Đề xuất nâng cấp backend

Rà lại `backend/` ngày 30/11/2026. Nền tảng đã tốt: tiền tính bằng số nguyên và có kiểm tra bất biến sổ cái, khóa dòng khi đặt lịch, OTP băm bằng bcrypt và giới hạn 5 lần nhập sai, `ValidationPipe` chặn trường lạ. Bốn việc bảo mật đầu tiên đã làm xong cùng ngày (xem mục 14, phần 5). Những việc dưới đây giúp hệ thống an toàn và dễ vận hành hơn khi chạy thật. Công sức: **nhỏ** khoảng nửa ngày, **vừa** 1–2 ngày, **lớn** từ 3 ngày.

**Bảo mật (nên làm trước khi đưa lên mạng)**

- [x] **Giới hạn số lần gọi API** (nhỏ). Đã làm: `@nestjs/throttler`, 10 lần/phút cho mỗi IP + email ở đăng nhập, đăng ký, OTP, quên/đặt lại/đổi mật khẩu; 300 request/phút mỗi IP cho mọi API.
- [x] **Header bảo mật bằng `helmet`** (nhỏ). Đã làm. Một dòng trong `main.ts`; ẩn `X-Powered-By`, thêm `X-Content-Type-Options`, chống nhúng iframe.
- [x] **Bắt buộc `JWT_SECRET` khi chạy thật** (nhỏ). Đã làm. `config/configuration.ts` đang có giá trị mặc định; khi `NODE_ENV=production` mà thiếu `JWT_SECRET` (hoặc còn giá trị mẫu) thì dừng khởi động và báo lỗi.
- [x] **Đổi mật khẩu thì đăng xuất các phiên cũ** (nhỏ). Đã làm bằng cột `users.tokenVersion` và claim `tv` trong JWT.
- [x] **Kiểm tra nội dung file upload** (nhỏ). Đã làm: đọc byte đầu file (tự viết, không thêm thư viện), xóa EXIF ảnh chứng chỉ và bằng chứng khiếu nại.
- [ ] **Tắt Swagger và công cụ demo khi chạy thật** (nhỏ). `/api/docs` luôn bật; `DEMO_MODE` mặc định `true`. Nên mặc định tắt khi `NODE_ENV=production`.

**Dữ liệu và vận hành**

- [ ] **Dùng migration thay cho `DB_SYNC=true`** (vừa). `synchronize` có thể xóa cột khi entity đổi tên. Sinh migration bằng TypeORM CLI (`typeorm migration:generate`), chạy `migration:run` khi khởi động, tắt `DB_SYNC` ở môi trường thật.
- [ ] **Endpoint kiểm tra sức khỏe** (nhỏ). `GET /api/health` (dùng `@nestjs/terminus`) kiểm tra DB; docker-compose và CI dùng nó thay cho gọi `/api/tutors`.
- [ ] **Job nền an toàn khi chạy nhiều bản backend** (vừa). `booking-jobs.service.ts` chạy `@Interval(30s)` trong mọi tiến trình; chạy 2 bản sẽ xử lý trùng. Thêm khóa MySQL (`GET_LOCK('tutorhub_jobs', 0)`) quanh `runAll()` để mỗi lúc chỉ một bản chạy.
- [ ] **Log có cấu trúc** (nhỏ). Dùng `nestjs-pino`: log JSON, gắn mã request cho mỗi lần gọi, ẩn token và mật khẩu, dễ tìm lỗi khi demo.
- [ ] **Lưu file trên dịch vụ lưu trữ** (vừa, khi deploy). Thư mục `uploads/` trên đĩa sẽ mất khi container bị tạo lại; chuyển sang S3/Cloudinary/MinIO hoặc ít nhất gắn volume trong docker-compose.
- [ ] **Sao lưu database tự động** (nhỏ). Script `mysqldump` hằng ngày trong docker-compose (giữ 7 bản).

**Tính năng**

- [ ] **Nhắc trước giờ học** (nhỏ). Job mỗi 15 phút tìm buổi học bắt đầu trong 1 giờ tới, gửi thông báo + thông báo đẩy cho cả học viên và gia sư (đánh dấu đã nhắc để không gửi lặp).
- [ ] **Hàng đợi email** (vừa). Email đang gửi ngay trong request; SMTP chậm làm API chậm theo. Đưa vào hàng đợi (BullMQ + Redis, hoặc bảng `outbox` trong MySQL và job gửi).
- [ ] **Tìm kiếm gia sư nhanh hơn** (vừa). Thêm FULLTEXT index cho tên, tiêu đề, giới thiệu; cache kết quả `/api/meta` và `/api/policies` vài phút.
- [ ] **Báo cáo doanh thu theo tháng cho admin** (vừa). API tổng hợp hoa hồng, tiền giữ, hoàn tiền theo tháng; xuất CSV.

**Test**

- [ ] **Đo độ phủ test** (nhỏ). `npm test -- --coverage`, đặt ngưỡng trong `jest.config.js` và cho CI chạy.
- [ ] **Integration test cho phần còn thiếu** (vừa). Rút tiền (gửi, duyệt, từ chối, cộng lại tiền), đánh giá, chat qua Socket.IO, phân quyền (học viên gọi API admin phải bị 403).
- [ ] **Test tải** (nhỏ). Script `k6` cho tìm gia sư và đặt lịch để biết hệ thống chịu được bao nhiêu người dùng cùng lúc.

# CNPM_KetNoiGiaSu
