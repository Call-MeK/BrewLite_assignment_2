# Ma trận truy vết yêu cầu – BrewLite

Mỗi yêu cầu trong [SRS](requirements/srs.md) được truy vết theo đúng mẫu của đề Assignment 2:
**Mã yêu cầu → Use-case / User story → Thiết kế / Sơ đồ → Code / API → Test**.

Quy ước cột **Test**: mã `TS-...` là kịch bản trong [test-scenarios.md](test-scenarios/test-scenarios.md); tên tệp là kiểm thử tự động (`apps/api/test/`, `apps/web/tests/`, `tests/e2e/`); ghi **thủ công** khi kiểm tra theo checklist.

---

## 1. Truy vết yêu cầu chức năng (`FR-01` … `FR-12`)

| Mã yêu cầu | Use-case / User story | Thiết kế / Sơ đồ (`docs/diagrams/`) | Code / API | Test |
|---|---|---|---|---|
| **FR-01** | `US-01`, `US-02`; UC Menu | `usecase-CAT.puml`, `activity-product-catalog.puml`, `ad-xem-menu.puml`, `ad-loc-san-pham.puml`, `ad-tim-kiem-sp.puml`, `sd-product-catalog.puml` | `GET /products`; `apps/api/src/modules/products/`; `apps/web/src/app/menu/`, `apps/web/src/lib/menu-filter.ts` | `products.test.cjs` (7), `product-access.test.cjs` (1), `menu-filter.test.mjs`; `TS-FR-01-01 → 07` |
| **FR-02** | `US-03`; `UC-PRD-01` | `uc-product-detail-custom.puml`, `ad-product-detail-custom.puml`, `sd-product-detail-custom.puml`, `cd-product.puml` | `GET /products/:id`; `products.service.ts`; `apps/web/src/app/products/[id]/`, `apps/web/src/types/product.ts` | `products.test.cjs` (size hết hàng); `TS-FR-02-01 → 06` |
| **FR-03** | `US-04`; UC Cart | `uc-cart.puml`, `ad-cart.puml`, `cd-cart.puml`, `sd-cart-add.puml`, `sd-cart-edit.puml`, `sd-cart-checkout.puml` | `apps/web/src/lib/cart-items.ts`, `store/useCartStore.ts`, `lib/pending-order.ts`; `apps/api/src/modules/cart/` | `cart-items.test.mjs`, `logout-cart.test.mjs`, `cart.test.cjs` (3); `TS-FR-03-01 → 07` |
| **FR-04** | `US-05`; UC Auth | `usecase-auth.puml`, `activity-auth.puml`, `sequence-jwt-auth.puml`, `sequence-change-password.puml`, `uc-user-mgmt-hd.puml` | `POST /auth/register`, `POST /auth/login`, `GET/PUT /auth/me`, `POST /auth/change-password`; `modules/auth/`, `modules/users/` | `auth-profile.test.cjs` (5), `core-flow.test.cjs` (2); `TS-FR-04-01 → 09` |
| **FR-05** | `UC-ORD-01`, `US-06`, `US-07` | `uc-order.puml`, `activity-end-to-end.puml`, `sequence-checkout.puml`, `ad-order-create.puml`, `sd-order-create.puml`, `cd-order.puml` | `POST /orders`, `POST /payments/zalopay`; `modules/orders/`, `modules/payments/` | `orders.test.cjs`, `orders-integration.test.cjs`, `core-flow.test.cjs`, `tests/e2e/checkout-flow.test.mjs`; `TS-FR-05-01 → 10` |
| **FR-06** | `US-08`; UC Order History | `uc-order-history.puml`, `ad-order-history.puml`, `sd-order-history-list.puml`, `sd-order-history-detail.puml`, `cd-order.puml` | `GET /orders/me`, `GET /orders/:id`; `orders.controller.ts`; `apps/web/src/app/orders/` | `orders-integration.test.cjs`, `orders.test.cjs`; `TS-FR-06-01 → 08` |
| **FR-07** | `US-10`; UC Admin Order | `state-machine-order.puml` (`order/state-machine.md`), `ad-order-cancel.puml`, `sd-order-cancel.puml`, `sd-order-cancel-15m.puml`, `sd-order-status-update.puml` | `PATCH /admin/orders/:id/status`, `POST /orders/:id/cancel`; `orders.service.ts` (`transition`, `cancel`, cron 15 phút) | `orders.test.cjs` (11), `orders-integration.test.cjs` (5), `admin-flow.test.cjs` (3); `TS-FR-07-01 → 09` |
| **FR-08** | `US-07`; `ZP01–ZP07` | `uc-zalopay-sandbox-hd.puml`, `sd-zalopay-create-hd.puml`, `sd-zalopay-callback-hd.puml`, `sd-zalopay-sync-hd.puml`, `usecase-payment.puml` | `POST /payments/zalopay` (`Idempotency-Key`), `/:id/sync`, `/callback`, `/:id/cancel`; `modules/payments/` | `payment-idempotency.test.cjs` (3), `zalopay-change-method.test.cjs` (3); `TS-FR-08-01 → 05` |
| **FR-09** | `US-06`; UC Order + BOM + Inventory | `ad-order-create.puml`, `uc-ingredient-mgmt.puml`, `cd-ingredient.puml`, `sd-ingredient-import.puml`, `ad-ingredient-import.puml`, `class-domain.puml` | `orders.service.ts` (reserve/restore); `modules/ingredients/`, `modules/recipes/`, `modules/stock-imports/` | `ingredient-reservation.test.cjs` (2), `orders.test.cjs`, `orders-integration.test.cjs`, `core-flow.test.cjs`; `TS-FR-09-01, 03, 04` |
| **FR-10** | `US-09`; UC Checkout | `ad-order-create.puml`, `class-domain.puml` (`Promotion`, `LoyaltyTransaction`) | `orders.service.ts` (voucher/points); `apps/web/src/app/checkout/page.tsx` | `promotions.test.cjs` (1), `orders.test.cjs`, `promotion-checkout.test.mjs`; `TS-FR-10-01, 03 → 06` |
| **FR-11** | `US-10..12`; `UM01–05`, `RC01–06` | `usecase-overall.puml`, `uc-user-mgmt-hd.puml`, `sd-user-change-role-hd.puml`, `uc-recipe-mgmt-hd.puml`, `sd-recipe-save-hd.puml`, `cd-product.puml` | `admin/*` (`orders`, `payments`, `users`), `products/`, `ingredients/`, `recipes/`, `stock-imports/`; `apps/web/src/app/admin/` | `admin-flow.test.cjs` (3), `admin-user-integration.test.cjs` (1), `ingredient-integration.test.cjs` (1); `TS-FR-11` |
| **FR-12** | `US-08`; UC Order History | `ad-order-history.puml`, `sd-order-history-detail.puml`, `class-domain.puml` | Polling 15s ở `apps/web/src/app/orders/` & `zalopay-sandbox-panel.tsx`; thông báo tiếng Việt | `TS-FR-12` (thủ công) |

---

## 2. Truy vết yêu cầu phi chức năng (`NFR-01` … `NFR-09`)

| Mã yêu cầu | Thuộc tính | Thiết kế / Cách kiểm chứng | Bằng chứng |
|---|---|---|---|
| **NFR-01** | Hiệu năng | Index Prisma; đo 5 lượt trên production sau khi dịch vụ đã thức | Trung vị `81–182 ms`, tối đa `194 ms` (`< 500 ms`); đo thủ công bằng Postman |
| **NFR-02** | Bảo mật | JWT + role guard (`JwtAuthGuard`, `AdminGuard`), `bcrypt`, DTO validation, `timingSafeEqual` cho MAC ZaloPay | `auth-profile.test.cjs`, `orders-integration.test.cjs` (`401`/`403`/`404`), `core-flow.test.cjs` (`request-limits.test.cjs` ở mốc `69180eba`) |
| **NFR-03** | Tương thích | Tailwind responsive; kiểm tra `390×844` và `1440×900` | 14 ảnh trong báo cáo (16 ảnh nguồn tại `docs/figures/as2/`); kiểm thủ công trên Chromium |
| **NFR-04** | Toàn vẹn dữ liệu | Transaction `Serializable`, optimistic lock (`version`), UNIQUE `Idempotency-Key` | `orders.test.cjs`, `orders-integration.test.cjs`, `payment-idempotency.test.cjs`, `ingredient-reservation.test.cjs` |
| **NFR-05** | Khả dụng | Trạng thái Loading/Empty/Error; hộp thoại xác nhận thao tác nguy hiểm | Ảnh giao diện trong báo cáo & `TS-NFR-05` (thủ công) |
| **NFR-06** | Bảo trì | TypeScript strict, 9 domain module, tài liệu DB/Kiến trúc/ADR/UML | `npm run build` (type check), `docs/` (`architecture/`, `diagrams/`, `database-design.md`) |
| **NFR-07** | Kiểm thử | 48 test backend (`14` tệp trên `main`; `49` test / `15` tệp ở mốc `69180eba`) + 10 test frontend + 1 E2E HTTP; build/lint trong CI; CD chạy sau CI xanh | `.github/workflows/ci.yml`, `.github/workflows/cd.yml` |
| **NFR-08** | Cấu hình | Biến môi trường, `.env.example`, `.gitignore` chặn commit secret | `.gitignore`, `.env.example`; review thủ công |
| **NFR-09** | Khả năng triển khai | `docker compose up --build -d`; HTTPS; `/api/v1/health`; CD tự động | `docker-compose.yml`, [deployment.md](deployment.md), `.github/workflows/cd.yml`, URL production |

---

## 3. Ánh xạ mã yêu cầu trong Báo cáo (`FR-01..22` / `NFR-01..08`) ↔ SRS (`FR-01..12` / `NFR-01..09`)

| Mã trong Chương 2 Báo cáo | Mã SRS liên quan | Phạm vi |
|---|---|---|
| `FR-01` đến `FR-03` | `FR-04`, `FR-11` | Đăng ký, JWT và phân quyền quản trị |
| `FR-04` đến `FR-06` | `FR-01` | Danh mục, danh sách và tìm kiếm món |
| `FR-07` đến `FR-09` | `FR-02`, `FR-05` | Chi tiết, tùy chọn và xác minh giá khi đặt đơn |
| `FR-10` đến `FR-12` | `FR-03` | Thao tác giỏ, tổng tiền và lưu giỏ |
| `FR-13` / `FR-14` / `FR-15` | `FR-05` / `FR-09` / `FR-10` | Tạo đơn, trừ kho BOM và khuyến mãi/điểm |
| `FR-16` | `FR-07`, `FR-11` | Chuyển trạng thái và quyền thao tác đơn |
| `FR-17` đến `FR-20` | `FR-05`, `FR-08`, `FR-12` | Thanh toán ZaloPay Sandbox, gửi lặp, xử lý lỗi và biên nhận |
| `FR-21`, `FR-22` | `FR-06`, `FR-07`, `FR-12` | Lịch sử đơn, trạng thái và phản hồi cho khách |
| `NFR-01` / `NFR-02` | `NFR-01` / `NFR-02`, `NFR-08` | Hiệu năng / bảo mật và cấu hình |
| `NFR-03`, `NFR-04` | `NFR-04` | Transaction, tồn kho và chống ghi trùng |
| `NFR-05` / `NFR-06` | `NFR-03` / `NFR-09` | Tương thích PWA / đóng gói, triển khai |
| `NFR-07` / `NFR-08` | `NFR-07` / `NFR-09` | CI / khả năng phục hồi khi triển khai |

---

## 4. Bàn giao và triển khai (Assignment 2 Delivery)

| Mã | Nội dung | Tài liệu / Mã nguồn | Kiểm chứng | Trạng thái |
|---|---|---|---|---|
| **DEL-01** | Hướng dẫn chạy, tài khoản demo, dữ liệu seed | `README.md`; `apps/api/prisma/seed.ts`; `docker-compose.yml` | Chạy `docker compose up --build -d` từ máy sạch | Đạt |
| **DEL-02** | Quy trình triển khai và rollback | [deployment.md](deployment.md); [deployment-diagram.puml](architecture/deployment-diagram.puml) | Vercel + Render + Neon chạy thật qua HTTPS | Đạt |
| **DEL-03** | CI trên nhánh `main` | `.github/workflows/ci.yml` | GitHub Actions (2 job `Frontend CI` và `Backend CI`) | Đạt |
| **DEL-04** | CD sau CI xanh trên `main` | `.github/workflows/cd.yml` | Deploy đúng commit, smoke `/health` & web, rollback tự động | Đạt một phần (chưa đẩy image lên registry/tag; Render build từ Git) |

---

## 5. Khoảng trống đã biết

| Khoảng trống | Ảnh hưởng | Hướng xử lý |
|---|---|---|
| Chưa có E2E trình duyệt (Playwright/Cypress) | Luồng UI kiểm theo checklist thủ công; CI chạy E2E HTTP qua `tests/e2e/` | Bổ sung Playwright vào CI khi mở rộng |
| Chưa đóng gói/đẩy image lên GHCR & gắn git tag | Render build trực tiếp từ `apps/api/Dockerfile` theo commit SHA | Thêm bước build/push registry & tag phát hành |
| Render/Vercel vẫn bật Auto-Deploy | Có thể deploy song song trước khi CI xong nếu không tắt | Tắt Auto-Deploy để `cd.yml` là cổng duy nhất |
| Smoke test CD mới phủ `/health` và trang chủ | Lỗi ở đăng nhập/tạo đơn chưa bị chặn tự động sau deploy | Mở rộng smoke test sang API đọc dữ liệu & luồng sandbox |
| Render Free ngủ sau ~15 phút | Cold start `30–60 giây` | Giảm thiểu bằng `.github/workflows/keepalive.yml` mỗi 5 phút |
