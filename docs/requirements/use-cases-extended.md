# Đặc tả Use Case mở rộng – Chi tiết món & Các phân hệ Backend

Tài liệu này bổ sung đặc tả `UC-PRD-01` và 18 Use Case mở rộng của các phân hệ backend (`ZaloPay Sandbox`, `Quản lý người dùng`, `Quản lý định lượng & công thức`) theo Mục 2.4 và 2.5 của [Báo cáo Assignment 2](../report/as2.pdf).

---

## 1. Use Case `UC-PRD-01`: Xem chi tiết món và tùy biến

- **Sơ đồ Use Case:** [uc-product-detail-custom.svg](../diagrams/uc-product-detail-custom.svg) ([.puml](../diagrams/uc-product-detail-custom.puml))
- **Sequence Diagram:** [sd-product-detail-custom.svg](../diagrams/sd-product-detail-custom.svg) ([.puml](../diagrams/sd-product-detail-custom.puml))
- **Activity Diagram:** [ad-product-detail-custom.svg](../diagrams/ad-product-detail-custom.svg) ([.puml](../diagrams/ad-product-detail-custom.puml))

| Mục | Nội dung |
|---|---|
| **Mã / Tên** | `UC-PRD-01` – Xem chi tiết sản phẩm, tùy biến size/topping và thêm vào giỏ hàng |
| **Tác nhân chính** | Khách hàng (và Khách vãng lai) |
| **Tiền điều kiện** | Người dùng mở trang `/products/:id` từ thực đơn; món có ID hợp lệ và `isAvailable = true`. |
| **Hậu điều kiện** | Món kèm `size`, `toppingIds` (tối đa 3), `quantity` (`1–99`) được lưu vào `localStorage` (`brewlite-cart`); phát sự kiện cập nhật badge giỏ hàng và hiển thị Toast thành công. |

### Luồng chính & Rẽ nhánh chính
1. Giao diện lấy `id` từ URL, gọi `GET /api/v1/products/:id` và kiểm tra dữ liệu bằng `isValidProduct(data)`.
2. Tự động chọn size mặc định (`M` nếu còn hàng hoặc size khả dụng đầu tiên), khởi tạo danh sách topping rỗng.
3. Khi khách đổi size (`S`/`M`/`L`), chọn/bỏ topping (tối đa 3 loại) hoặc đổi số lượng (`1..99`, không vượt `availableQuantity`), UI tính ngay giá tạm tính:
   `estimatedPrice = (basePrice + priceAdjustment(size) + Σ toppingPrice) × quantity`.
4. Nhấn “Thêm vào giỏ hàng”: gộp dòng tự động (`addOrMergeCartItem`) nếu trùng `productId + size + toppingIds` (giới hạn tối đa 99), lưu vào `localStorage`.
5. **Ngoại lệ:** `404` khi ID không tồn tại; báo lỗi nếu dữ liệu API thiếu trường; chặn chọn topping thứ 4 (`Tối đa 3 topping`); vô hiệu nút thêm giỏ khi `isAvailable = false` hoặc hết nguyên liệu; khôi phục mảng rỗng nếu dữ liệu `localStorage` hỏng.

### Tiêu chí chấp nhận (`AC-PRD-01` … `AC-PRD-07`)
- `AC-PRD-01`: Tải chi tiết hợp lệ, hiển thị size mặc định và topping khả dụng (`products.test.cjs`).
- `AC-PRD-02`: Sản phẩm không tồn tại trả `404`, hiển thị màn hình lỗi thân thiện.
- `AC-PRD-03`: Tính giá tạm tính tức thì khi đổi size, topping, số lượng (`TS-FR-02-03/04`).
- `AC-PRD-04`: Chặn chọn quá 3 topping và hiển thị cảnh báo.
- `AC-PRD-05`: Thêm sản phẩm vào giỏ và lưu bền vững vào `localStorage` (`cart-items.test.mjs`).
- `AC-PRD-06`: Gộp số lượng khi trùng cấu hình (`productId + size + toppingIds`).
- `AC-PRD-07`: Đồng bộ badge giỏ hàng và hiển thị thông báo thêm thành công.

---

## 2. Danh mục 18 Use Case mở rộng theo phân hệ Backend

Tổng quan tương tác: [overview-zalopay-users-recipes.svg](../diagrams/overview-zalopay-users-recipes.svg) ([.puml](../diagrams/overview-zalopay-users-recipes.puml))

### 2.1. Phân hệ Cổng thanh toán ZaloPay Sandbox (`ZP01–ZP07`)
- Sơ đồ Use Case: [uc-zalopay-sandbox-hd.svg](../diagrams/uc-zalopay-sandbox-hd.svg) ([.puml](../diagrams/uc-zalopay-sandbox-hd.puml))
- Sequence Diagrams: [sd-zalopay-create-hd](../diagrams/sd-zalopay-create-hd.svg) · [sd-zalopay-callback-hd](../diagrams/sd-zalopay-callback-hd.svg) · [sd-zalopay-sync-hd](../diagrams/sd-zalopay-sync-hd.svg)

| Mã UC | Tên Use Case | Tác nhân | Endpoint & Ràng buộc chính |
|---|---|---|---|
| **ZP01** | Xem khả năng sử dụng sandbox | Khách hàng, Admin | `GET /payments/zalopay/config` – kiểm tra cổng thử nghiệm đã bật chưa |
| **ZP02** | Tạo yêu cầu thanh toán | Khách hàng (Chủ đơn) | `POST /payments/zalopay` – bắt buộc `Idempotency-Key`, tạo `Payment PENDING` trước khi gọi cổng |
| **ZP03** | Mở cổng / thanh toán thử nghiệm | Khách hàng | Điều hướng sang `paymentUrl` ZaloPay Sandbox; không tự đánh dấu `PAID` khi redirect |
| **ZP04** | Xem giao dịch mới nhất | Khách hàng, Admin | `GET /payments/zalopay/orders/:orderId` & `GET /payments/zalopay/:id` – đọc DB nội bộ; polling mỗi 15s |
| **ZP05** | Đồng bộ kết quả từ ZaloPay | Khách hàng, Admin | `POST /payments/zalopay/:id/sync` – chủ động truy vấn trạng thái từ ZaloPay Server |
| **ZP06** | Tiếp nhận callback thanh toán | ZaloPay Sandbox | `POST /payments/zalopay/callback` – xác thực MAC (HMAC-SHA256 `timingSafeEqual`), chuyển `PAID` trong transaction |
| **ZP07** | Tạo lượt thanh toán lại | Khách hàng (Chủ đơn) | `POST /payments/zalopay` – cho phép thử lại khi đơn ở `PENDING` hoặc `PAYMENT_FAILED` với key mới |

### 2.2. Phân hệ Quản lý người dùng và phân quyền (`UM01–UM05`)
- Sơ đồ Use Case: [uc-user-mgmt-hd.svg](../diagrams/uc-user-mgmt-hd.svg) ([.puml](../diagrams/uc-user-mgmt-hd.puml))
- Sequence Diagrams: [sd-user-me-list-hd](../diagrams/sd-user-me-list-hd.svg) · [sd-user-change-role-hd](../diagrams/sd-user-change-role-hd.svg)

| Mã UC | Tên Use Case | Tác nhân | Endpoint & Ràng buộc chính |
|---|---|---|---|
| **UM01** | Xem ID và vai trò bản thân | Người dùng đã đăng nhập | `GET /admin/users/me` – đọc thông tin phiên qua `JwtAuthGuard` |
| **UM02** | Xem danh sách người dùng | Admin | `GET /admin/users` – đọc danh sách kèm số đơn trong transaction `RepeatableRead` |
| **UM03** | Tìm kiếm / lọc theo vai trò | Admin | Tìm kiếm theo tên/email, lọc theo `ALL`/`CUSTOMER`/`ADMIN` |
| **UM04** | Phân trang danh sách | Admin | Phân trang an toàn (mặc định 10, tối đa 50 dòng/trang), sắp xếp theo thời gian tạo |
| **UM05** | Đổi vai trò `CUSTOMER`/`ADMIN` | Admin | `PATCH /admin/users/:id/role` – cấm tự đổi quyền (`400`), dùng PostgreSQL `pg_advisory_xact_lock` chống race condition |

### 2.3. Phân hệ Quản lý định lượng và công thức (`RC01–RC06`)
- Sơ đồ Use Case: [uc-recipe-mgmt-hd.svg](../diagrams/uc-recipe-mgmt-hd.svg) ([.puml](../diagrams/uc-recipe-mgmt-hd.puml))
- Sequence Diagrams: [sd-recipe-catalog-hd](../diagrams/sd-recipe-catalog-hd.svg) · [sd-recipe-ingredient-add-edit-hd](../diagrams/sd-recipe-ingredient-add-edit-hd.svg) · [sd-recipe-ingredient-delete-hd](../diagrams/sd-recipe-ingredient-delete-hd.svg) · [sd-recipe-save-hd](../diagrams/sd-recipe-save-hd.svg)

| Mã UC | Tên Use Case | Tác nhân | Endpoint & Ràng buộc chính |
|---|---|---|---|
| **RC01** | Xem danh mục sản phẩm / nguyên liệu | Admin | `GET /admin/recipes/catalog` – liệt kê sản phẩm, size và nguyên liệu kèm `recipeCount` |
| **RC02** | Thêm nguyên liệu | Admin | `POST /admin/recipes/ingredients` – chuẩn hóa Unicode NFC, kiểm tra `nameKey` không trùng hoa/thường |
| **RC03** | Sửa tên / đơn vị nguyên liệu | Admin | `PATCH /admin/recipes/ingredients/:id` – cấm đổi đơn vị nếu đang dùng trong công thức (`409 Conflict`) |
| **RC04** | Xóa nguyên liệu chưa sử dụng | Admin | `DELETE /admin/recipes/ingredients/:id` – chỉ xóa khi `recipeCount == 0`; cấm xóa cascade (`409`) |
| **RC05** | Xem công thức theo sản phẩm / size | Admin | `GET /admin/recipes/:productId/:size` – trả bảng định lượng BOM hiện hành |
| **RC06** | Lưu / làm rỗng công thức | Admin | `PUT /admin/recipes/:productId/:size` – thay thế nguyên tử toàn bộ BOM; khóa `FOR SHARE` & `FOR UPDATE` |
