# Use Case UC-ORD-01 (UC-01): Đặt đơn hàng, thanh toán ZaloPay và Hủy đơn

> Feature: Order + Payment | Mã báo cáo: `UC-ORD-01` (SRS `FR-05`, `FR-07`, `FR-08`, `FR-09`, `FR-10`)
>
> Sơ đồ liên quan:
> - Use Case: [uc-order.svg](../diagrams/uc-order.svg) ([uc-order.puml](../diagrams/uc-order.puml))
> - Sequence Checkout (5 lifeline): [sequence-checkout.svg](../diagrams/sequence-checkout.svg) ([sequence-checkout.puml](../diagrams/sequence-checkout.puml))
> - Activity End-to-End: [activity-end-to-end.svg](../diagrams/activity-end-to-end.svg) ([activity-end-to-end.puml](../diagrams/activity-end-to-end.puml))
> - State Machine: [state-machine-order.svg](../diagrams/state-machine-order.svg) ([state-machine.md](../order/state-machine.md))

---

## 1. Thông tin chung

| Mục | Nội dung |
|---|---|
| **Mã ca sử dụng** | `UC-ORD-01` (UC-01 – Tích hợp luồng Đặt đơn, Thanh toán và Hủy đơn) |
| **Tên ca sử dụng** | Đặt đơn hàng mới, thanh toán ZaloPay Sandbox và hủy đơn hàng |
| **Tác nhân chính** | Khách hàng (`CUSTOMER` sở hữu Bearer JWT hợp lệ) |
| **Tác nhân phụ** | Nhân viên quầy (`ADMIN`/Barista), ZaloPay Sandbox, Cronjob hệ thống (`OrderCleanup`) |
| **Mục tiêu** | Khách đặt mua thành công đồ uống từ giỏ hàng; hệ thống tính giá server-side, trừ kho nguyên liệu theo định lượng (BOM) trong transaction, thanh toán idempotent qua ZaloPay Sandbox và hỗ trợ hủy đơn/hoàn kho an toàn khi chưa pha chế. |
| **Trigger** | Khách nhấn “Tiến hành đặt hàng” từ màn hình giỏ hàng (`/cart`). |

---

## 2. Tiền điều kiện & Hậu điều kiện

### Tiền điều kiện (Pre-conditions)
1. Khách hàng đã đăng nhập và sở hữu JWT hợp lệ (`FR-04`).
2. Giỏ hàng có tối thiểu 1 món; mỗi món có `productId`, `size` (`S`/`M`/`L`), `quantity` (`1–99`) và tối đa 3 `toppingIds` không trùng.
3. Sản phẩm và topping tồn tại, đang mở bán; kho nguyên liệu đáp ứng đủ định lượng BOM cho size đã chọn.
4. Nếu dùng điểm loyalty: số điểm là bội số của `10` và không vượt quá số điểm hiện có của user (`10 điểm = 1.000đ`).
5. Nếu dùng voucher: mã tồn tại, đang kích hoạt, còn hạn sử dụng và đơn đạt `minOrderAmount`.

### Hậu điều kiện (Post-conditions)
- **Thành công:**
  - Tạo bản ghi `Order` trạng thái `PENDING` (chỉ chuyển `PAID` sau khi callback IPN hoặc lệnh `sync` xác thực HMAC thành công với ZaloPay), kèm `OrderItem`, `OrderItemTopping`, `OrderStatusHistory` và ảnh chụp định lượng `OrderIngredient`.
  - Toàn bộ tiền (`totalAmount`, `discountAmount`, `finalAmount`) do backend tính từ PostgreSQL.
  - Có bản ghi `Payment` (`source = ZALOPAY_SANDBOX`, `app_trans_id` / `providerOrderId` duy nhất).
  - Khi đạt `PAID`: ghi `paidAt`, cộng điểm `floor(finalAmount / 1000)` qua `LoyaltyTransaction` (`EARNED`) đúng một lần, xóa giỏ hàng và `pendingOrderId` phía client.
- **Thất bại / Hủy:**
  - Nếu lỗi trước khi tạo đơn: transaction rollback toàn bộ, giữ nguyên kho và giỏ hàng.
  - Nếu thanh toán thất bại: đơn chuyển `PAYMENT_FAILED`, giữ tồn kho & giỏ để khách thử lại với `Idempotency-Key` mới.
  - Nếu khách hủy hoặc cron quá 15 phút: đơn chuyển `CANCELLED`, hoàn tồn kho theo snapshot `OrderIngredient` + hoàn kho topping + hoàn điểm đã dùng (`REFUNDED`).

---

## 3. Luồng sự kiện chính (Main Flow)

| Bước | Tác nhân | Hành động |
|---|---|---|
| 1 | Khách hàng | Mở trang Giỏ hàng (`/cart`), rà soát danh sách món, size, topping, số lượng và tổng tiền tạm tính. |
| 2 | Khách hàng | Nhấn “Tiến hành đặt hàng” → chuyển sang `/checkout` (nếu chưa đăng nhập chuyển `/login?next=/checkout` và giữ giỏ). |
| 3 | Khách hàng | Chọn số điểm tích lũy muốn dùng (bội số của 10), nhập mã giảm giá (nếu có) và nhấn “Đặt hàng và thanh toán”. |
| 4 | Next.js UI | Kiểm tra `pendingOrderId` trong `localStorage` để tránh tạo trùng; gửi `POST /api/v1/orders` kèm `Authorization: Bearer <JWT>`. |
| 5 | NestJS API | `JwtAuthGuard` xác thực JWT và trích xuất `req.user.sub`; `ValidationPipe` kiểm tra `CreateOrderDto`. |
| 6 | NestJS API | Mở transaction ACID (`Serializable`): đọc sản phẩm, công thức BOM (`RecipeIngredient`), `Ingredient`, `Topping`, `Promotion`, `User`. |
| 7 | NestJS API | Trừ kho từng nguyên liệu theo thứ tự ID tăng dần bằng atomic conditional update (`WHERE id = ? AND version = ? AND stock >= qty`, tăng `version + 1`); trừ kho topping có điều kiện. |
| 8 | NestJS API | Tính giá đơn hàng từ bảng giá DB, áp voucher/điểm (nếu dùng điểm trừ `loyaltyPoints` và ghi `LoyaltyTransaction` `SPENT`). |
| 9 | NestJS API | Tạo `Order` (`PENDING`), `OrderItem`, `OrderItemTopping`, snapshot `OrderIngredient`, `OrderStatusHistory` (`null → PENDING`); commit và trả `201 Created`. |
| 10 | Next.js UI | Lưu `pendingOrderId`, giữ nguyên giỏ hàng và điều hướng sang `/orders/:id/payment`. |
| 11 | Khách hàng | Chọn phương thức và nhấn “Tạo thanh toán ZaloPay Sandbox”; UI gửi `POST /api/v1/payments/zalopay` kèm header `Idempotency-Key`. |
| 12 | NestJS API | Kiểm tra quyền chủ đơn, trạng thái hợp lệ và `Idempotency-Key`; tạo bản ghi `Payment` (`PENDING`, `ZALOPAY_SANDBOX`) trước khi gọi mạng; ký HMAC-SHA256 (`key1`) gọi ZaloPay `/v2/create` và trả `paymentUrl`. |
| 13 | Khách hàng | Thanh toán trên cổng ZaloPay Sandbox. |
| 14 | ZaloPay / UI | ZaloPay gửi `POST /api/v1/payments/zalopay/callback` (xác thực MAC bằng `timingSafeEqual`) hoặc UI polling mỗi 15s / bấm “Kiểm tra kết quả” gọi `POST /api/v1/payments/zalopay/:id/sync`. |
| 15 | NestJS API | Trong transaction: `Payment → SUCCESS`, `Order → PAID` (`paidAt = now()`), cộng điểm `EARNED`, ghi `OrderStatusHistory`. UI xóa giỏ hàng và `pendingOrderId`. |

---

## 4. Luồng rẽ nhánh & Ngoại lệ (Alternative & Exception Flows)

### Luồng rẽ nhánh (Alternative Flows)
- **Alt-1 (Dùng voucher / điểm):** Tại bước 3 & 8, `PromotionsService` kiểm tra điều kiện mã và khấu trừ `discountAmount`; điểm dùng quy đổi `10 điểm = 1.000đ`.
- **Alt-2 (Thanh toán thất bại / hủy tại cổng):** `sync` hoặc kết quả cổng ghi `Payment → FAILED` và `Order → PAYMENT_FAILED` (tồn kho vẫn được giữ chỗ). Khách bấm “Thử lại thanh toán” chuyển `PAYMENT_FAILED → PENDING` và tạo lượt `Payment` mới với `Idempotency-Key` mới.
- **Alt-3 (Khách chủ động hủy đơn):** Khi đơn ở `PENDING` hoặc `PAYMENT_FAILED`, khách gọi `POST /api/v1/orders/:id/cancel`. Backend kiểm tra quyền chủ đơn, chuyển `CANCELLED`, đọc `OrderIngredient` hoàn kho nguyên liệu, hoàn topping và hoàn điểm `SPENT` (`REFUNDED`).
- **Alt-4 (Cronjob tự động hủy quá 15 phút):** `@Cron(CronExpression.EVERY_MINUTE)` (`handleExpiredPendingOrders`) quét đơn `PENDING` tạo quá 15 phút, tự động gọi luồng hủy đơn chuyển `CANCELLED` và hoàn kho/điểm tương tự Alt-3.

### Luồng ngoại lệ (Exception Flows)
- **Exc-1 (`401 Unauthorized`):** JWT thiếu, hết hạn hoặc sai → từ chối request trước khi chạm giỏ/kho.
- **Exc-2 (`400 Bad Request`):** DTO sai (giỏ rỗng, `quantity` ngoài `1–99`, size sai, topping trùng/quá 3) → `ValidationPipe` trả lỗi.
- **Exc-3 (`409 Conflict` – Hết nguyên liệu / Race Condition):** Không đủ nguyên liệu (`stock < qty`) hoặc `version` thay đổi do request đồng thời → rollback toàn bộ transaction, trả `409 Conflict`, kho giữ nguyên vẹn.
- **Exc-4 (`400 Bad Request` – Voucher / điểm không hợp lệ):** Mã hết hạn, chưa đạt `minOrderAmount` hoặc vượt điểm hiện có → từ chối tạo đơn.
- **Exc-5 (Nhấn đúp đặt hàng / thanh toán):** Client chặn tạo đơn trùng bằng `pendingOrderId` trong `localStorage`; API thanh toán áp dụng `Idempotency-Key` (cùng key + cùng payload trả kết quả cũ; khác payload trả `409 Conflict`).
- **Exc-6 (Callback lặp hoặc sai MAC):** Callback sai chữ ký `mac` trả `return_code = -1`, không đổi trạng thái; callback lặp cùng giao dịch đã `SUCCESS` trả `return_code = 1`, không cộng điểm lần hai.
- **Exc-7 (`409 Conflict` – Hủy sau khi pha chế hoặc chuyển trạng thái sai):** Đơn đã `PREPARING`/`READY`/`COMPLETED`/`PAID` bị `assertOrderTransition` chặn khi hủy qua API khách hàng.
- **Exc-8 (IPN thành công đến sau khi đơn `CANCELLED`):** Payment ghi `SUCCESS`, đơn giữ `CANCELLED`, đánh dấu `refundStatus = MANUAL_REQUIRED` để Admin đối soát hoàn tiền thủ công và không cộng điểm loyalty.

---

## 5. Ánh xạ tiêu chí chấp nhận (`AC-UC-01` … `AC-UC-13`)

| Mã AC | Kịch bản kiểm chứng | Loại test | Tệp / kịch bản kiểm chứng |
|---|---|---|---|
| `AC-UC-01` | Luồng chính: tạo đơn, trừ kho BOM, thanh toán `PAID`, cộng điểm | E2E / Int | `core-flow.test.cjs`, `orders.test.cjs`, `checkout-flow.test.mjs` |
| `AC-UC-02` | Chưa đăng nhập: trả `401 Unauthorized`, không tạo đơn | Integration | `orders-integration.test.cjs`, `auth-profile.test.cjs` |
| `AC-UC-03` | Dữ liệu không hợp lệ (`size`/`topping`/`quantity`): trả `400` | Integration | `orders.test.cjs`, `TS-FR-05-05` |
| `AC-UC-04` | Thiếu nguyên liệu: rollback toàn bộ, kho không đổi | Integration | `ingredient-reservation.test.cjs`, `orders.test.cjs` |
| `AC-UC-05` | Tranh chấp ly cuối: 2 request đồng thời → 1 thành công, 1 `409` | Concurrency | `orders-integration.test.cjs`, `ingredient-reservation.test.cjs` |
| `AC-UC-06` | Voucher không đủ điều kiện: từ chối `400`, không trừ kho | Integration | `promotions.test.cjs`, `TS-FR-10-06` |
| `AC-UC-07` | Thanh toán lỗi: đơn sang `PAYMENT_FAILED`, giữ giỏ và kho | Int / UI | `zalopay-change-method.test.cjs`, `TS-FR-05-04/10` |
| `AC-UC-08` | Thử lại thanh toán: `PAYMENT_FAILED → PENDING`, giữ kho | Integration | `zalopay-change-method.test.cjs`, `TS-FR-07-06` |
| `AC-UC-09` | Hủy đơn hợp lệ: `CANCELLED`, hoàn kho đúng snapshot BOM | Integration | `orders.test.cjs`, `ingredient-reservation.test.cjs` |
| `AC-UC-10` | Hủy lần hai hoặc hủy đơn `PAID`/`PREPARING`: trả `409` | Integration | `orders.test.cjs`, `orders-integration.test.cjs` |
| `AC-UC-11` | Cronjob hủy đơn quá 15 phút: tự động `CANCELLED` và hoàn kho | Unit / Int | `orders-integration.test.cjs` (`expiry`) |
| `AC-UC-12` | Idempotency: lặp cùng key trả kết quả cũ; khác payload `409` | Concurrency | `payment-idempotency.test.cjs` |
| `AC-UC-13` | IPN thành công sau `CANCELLED`: `refundStatus = MANUAL_REQUIRED` | Integration | `zalopay-change-method.test.cjs` |
