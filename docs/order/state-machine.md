# Order State Machine – BrewLite

> Feature: Order | Nguồn đúng trong mã nguồn: [`apps/api/src/modules/orders/order-state.ts`](../../apps/api/src/modules/orders/order-state.ts) và [`orders.service.ts`](../../apps/api/src/modules/orders/orders.service.ts)
>
> Sơ đồ PlantUML: [state-machine-order.svg](../diagrams/state-machine-order.svg) ([state-machine-order.puml](../diagrams/state-machine-order.puml))

---

## 1. Quy tắc thiết kế

1. **Tách tạo đơn và thanh toán:** `POST /api/v1/orders` tạo đơn mới ở trạng thái `PENDING` (trừ kho nguyên liệu theo công thức BOM và chụp định lượng vào `order_ingredients`). Thanh toán được xử lý riêng tại `POST /api/v1/payments/zalopay`.
2. **Một đường chuyển trạng thái duy nhất:** Mọi cập nhật trạng thái đơn đều đi qua `OrderService.transition()` và hàm kiểm tra `assertOrderTransition(from, to)`. Mọi chuyển tiếp không hợp lệ bị chặn với `409 Conflict`.
3. **Optimistic Locking:** Câu lệnh cập nhật trạng thái kiểm tra `WHERE id = :orderId AND status = :fromStatus AND version = :version` và tăng `version + 1` để hai request đồng thời không ghi đè nhau.
4. **Thử lại thanh toán không giới hạn:** Khi giao dịch thất bại (`PENDING → PAYMENT_FAILED`), tồn kho và giỏ hàng được giữ lại; khách hàng có thể thử lại (`PAYMENT_FAILED → PENDING`) bằng `Idempotency-Key` mới.
5. **Hủy đơn & Hoàn kho theo snapshot:** Khách hàng hoặc Admin có thể hủy đơn khi đơn ở `PENDING` hoặc `PAYMENT_FAILED` (`POST /api/v1/orders/:id/cancel`), hoàn nguyên liệu dựa trên bảng snapshot `OrderIngredient`, hoàn kho topping và hoàn điểm loyalty đã chi (`REFUNDED`).
6. **Tự động hủy đơn quá hạn 15 phút:** Tác vụ nền `@Cron(CronExpression.EVERY_MINUTE)` (`handleExpiredPendingOrders`) định kỳ mỗi phút quét các đơn `PENDING` tạo quá 15 phút và tự động hủy + hoàn kho/điểm tương tự hủy thủ công.
7. **Nhánh `PAID → CANCELLED`:** Có trong `assertOrderTransition` theo đặc tả State Machine (khi hủy đơn đã thanh toán hoặc IPN đến sau khi hủy, đơn được đánh dấu `refundStatus = MANUAL_REQUIRED` để đối soát hoàn tiền thủ công); không có endpoint khách hàng hủy trực tiếp đơn `PAID`.

---

## 2. Sơ đồ trạng thái (State Diagram)

![Order State Machine](../diagrams/state-machine-order.svg)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Khách tạo đơn (trừ kho BOM)

    PENDING --> PAID : Callback / Sync thành công (cộng điểm)
    PENDING --> PAYMENT_FAILED : Thanh toán lỗi / hủy tại cổng
    PENDING --> CANCELLED : Khách hủy hoặc Cronjob quá 15 phút

    PAYMENT_FAILED --> PENDING : Thử thanh toán lại (key mới)
    PAYMENT_FAILED --> CANCELLED : Khách hủy đơn

    PAID --> PREPARING : Barista nhận đơn
    PAID --> CANCELLED : Hủy mức State Machine (MANUAL_REQUIRED)

    PREPARING --> READY : Pha chế hoàn tất
    READY --> COMPLETED : Giao đồ uống cho khách

    COMPLETED --> [*]
    CANCELLED --> [*]
```

---

## 3. Danh sách 7 trạng thái

| Trạng thái | Ý nghĩa | Trạng thái kết thúc? |
|---|---|---|
| `PENDING` | Đơn vừa được tạo, đang chờ thanh toán (đã giữ nguyên liệu BOM) | Không |
| `PAYMENT_FAILED` | Lần thanh toán gần nhất thất bại/bị hủy; có thể thử lại hoặc hủy đơn | Không |
| `PAID` | Đã thanh toán thành công qua ZaloPay Sandbox, chờ Barista tiếp nhận | Không |
| `PREPARING` | Barista đang pha chế; không còn được phép hủy từ phía khách | Không |
| `READY` | Đã pha chế xong, chờ khách nhận tại quầy | Không |
| `COMPLETED` | Đã giao cho khách và hoàn tất vòng đời đơn hàng | **Có** |
| `CANCELLED` | Đơn đã bị hủy (chủ động hoặc quá hạn 15 phút), đã hoàn kho/điểm | **Có** |

---

## 4. Bảng 9 chuyển tiếp hợp lệ (`assertOrderTransition`)

| # | Từ (`fromStatus`) | Sang (`toStatus`) | Tác nhân / Sự kiện kích hoạt | Tác động phụ trong Transaction |
|---|---|---|---|---|
| **0** | `(start)` | `PENDING` | Khách hàng (`POST /orders`) | Validate DTO, tính giá server, trừ kho BOM (`OrderIngredient`) + topping, tạo `Order`, ghi `OrderStatusHistory` (`fromStatus = null`) |
| **1** | `PENDING` | `PAID` | ZaloPay Callback / `sync` | Cập nhật `Payment → SUCCESS`, ghi `paidAt`, cộng điểm `floor(finalAmount / 1000)` (`LoyaltyTransaction.EARNED`) |
| **2** | `PENDING` | `PAYMENT_FAILED` | ZaloPay từ chối / khách hủy tại cổng | Ghi `Payment → FAILED`, giữ tồn kho & giỏ để thử lại |
| **3** | `PENDING` | `CANCELLED` | Khách hủy / Admin / Cron 15 phút | Hoàn nguyên liệu theo `OrderIngredient`, hoàn topping, hoàn điểm `SPENT` (`REFUNDED`) |
| **4** | `PAYMENT_FAILED` | `PENDING` | Khách chọn “Thử lại thanh toán” | Cho phép tạo `Payment` mới với `Idempotency-Key` mới |
| **5** | `PAYMENT_FAILED` | `CANCELLED` | Khách hủy đơn / Admin | Hoàn nguyên liệu theo `OrderIngredient`, hoàn topping, hoàn điểm `SPENT` (`REFUNDED`) |
| **6** | `PAID` | `PREPARING` | Admin / Barista (`PATCH /admin/orders/:id/status`) | Chuyển sang trạng thái đang pha chế |
| **7** | `PAID` | `CANCELLED` | State Machine / Đối soát | Đánh dấu `refundStatus = MANUAL_REQUIRED`, hoàn kho & thu hồi điểm (`REVERSED` nếu có) |
| **8** | `PREPARING` | `READY` | Admin / Barista (`PATCH /admin/orders/:id/status`) | Hoàn tất pha chế, sẵn sàng giao món |
| **9** | `READY` | `COMPLETED` | Admin / Barista (`PATCH /admin/orders/:id/status`) | Hoàn tất đơn hàng |

- Mọi lần chuyển trạng thái đều ghi thêm một bản ghi vào `order_status_history` (`fromStatus` là nullable `OrderStatus?`, cho phép `null` ở bước khởi tạo `PENDING`).
- Mọi chuyển tiếp ngoài 9 cạnh trên (ví dụ `PENDING → COMPLETED` hay chuyển tiếp từ `COMPLETED`/`CANCELLED`) đều bị từ chối với `409 Conflict`.
