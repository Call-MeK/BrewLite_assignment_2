# BrewLite — Danh mục Test Scenarios

| | |
|---|---|
| **Dự án** | BrewLite — Ứng dụng đặt đồ uống không dùng tiền mặt |
| **Phiên bản tài liệu** | 2.0 (Cập nhật đồng bộ với Sprint 2 & Báo cáo Assignment 2) |
| **Căn cứ** | [SRS](../requirements/srs.md), [UC-ORD-01](../requirements/use-case-uc01.md), [Order State Machine](../order/state-machine.md) |
| **Phạm vi** | Luồng end-to-end (Menu → Chi tiết → Giỏ hàng → Đặt đơn → ZaloPay Sandbox → Lịch sử/Quản trị) |

---

## 1. Mục đích và phạm vi

Tài liệu xác định các kịch bản kiểm thử (`TS-...`) dùng để nghiệm thu hệ thống BrewLite và liên kết trực tiếp trong [Ma trận truy vết](../traceability-matrix.md).

- **Công cụ kiểm thử thực tế:** Node.js built-in test runner (`node:test`) cho cả Backend (`apps/api/test/`, **14 tệp – 48 test** trên `main` hiện tại; tại mốc báo cáo commit `69180eba` là **15 tệp – 49 test** gồm `request-limits.test.cjs`) và Frontend (`apps/web/tests/`, **5 tệp – 10 test**), kèm kịch bản E2E HTTP (`tests/e2e/checkout-flow.test.mjs`, **1 kịch bản**) và PostgreSQL schema cô lập (`PAYMENT_TEST_DATABASE_URL`). Thanh toán kiểm thử qua ZaloPay Sandbox (gateway giả trong unit/integration test CI).
- **Ngoài phạm vi kiểm thử tự động UI:** Kiểm thử trình duyệt E2E (Playwright/Cypress) chưa tích hợp vào CI; các luồng UI admin/responsive được kiểm chứng thủ công theo checklist.

---

## 2. Chiến lược kiểm thử

| Mức | Phạm vi kiểm thử |
|---|---|
| **Unit** | Tính giá, gộp giỏ hàng, lọc menu không dấu, tính điểm/voucher, chuyển trạng thái `assertOrderTransition` |
| **Integration** | API REST, validation DTO, JWT + `tokenVersion`, RBAC (`AdminGuard`), thanh toán ZaloPay idempotent, transaction trừ/hoàn kho BOM & cron 15 phút |
| **E2E HTTP** | Luồng người dùng qua HTTP API (`menu → chi tiết → đặt đơn → lịch sử → hủy`) |
| **Review / Thủ công** | Giao diện responsive (`390×844` & `1440×900`), ZaloPay Sandbox trực tuyến, `docker compose up`, `.env.example`, `README.md` |

---

## 3. Kịch bản bắt buộc theo tiêu chí nghiệm thu lõi

| Tiêu chí nghiệm thu | Scenario | Mức |
|---|---|---|
| (a) Chặn chuyển trạng thái đơn không hợp lệ (`409 Conflict`) | `TS-FR-07-02` | Unit |
| (b) Hai yêu cầu cùng `Idempotency-Key` chỉ tạo một giao dịch | `TS-FR-08-01`, `TS-FR-08-02` | Integration / Concurrency |
| (c) Đặt đồng thời không vượt tồn kho nguyên liệu | `TS-FR-09-01`, `TS-FR-09-03` | Integration / Concurrency |

---

## 4. Danh mục Test Scenarios

### 4.1. Nghiệp vụ đơn hàng, thanh toán, kho & khuyến mãi

#### FR-07 — Order State Machine & Hủy đơn
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-07-01` | Luồng trạng thái thành công | Positive | Unit | High | Chấp nhận chuỗi `PENDING → PAID → PREPARING → READY → COMPLETED` theo đúng thứ tự. |
| `TS-FR-07-02` | Chặn chuyển trạng thái không hợp lệ | Negative | Unit | High | `assertOrderTransition` ném `ConflictException` (`409`) cho mọi cạnh ngoài 9 chuyển tiếp hợp lệ. |
| `TS-FR-07-03` | `COMPLETED` là trạng thái kết thúc | Boundary | Unit | High | Đơn `COMPLETED` không thể chuyển sang trạng thái khác (`409`). |
| `TS-FR-07-04` | `CANCELLED` là trạng thái kết thúc | Boundary | Unit | High | Đơn `CANCELLED` không thể chuyển sang trạng thái khác (`409`). |
| `TS-FR-07-05` | Nhánh `PAYMENT_FAILED` | Negative | Integration | High | Thanh toán lỗi chuyển đơn `PENDING → PAYMENT_FAILED`, giữ tồn kho & giỏ hàng. |
| `TS-FR-07-06` | Thử lại sau `PAYMENT_FAILED` | Positive | Integration | High | Cho phép thử lại (`PAYMENT_FAILED → PENDING`) với `Idempotency-Key` mới, không giới hạn số lần. |
| `TS-FR-07-07` | Chuyển `PAID → CANCELLED` ở mức State Machine | Boundary | Unit | High | State machine cho phép `PAID → CANCELLED` (đánh dấu `refundStatus = MANUAL_REQUIRED`); endpoint khách hàng không cho hủy trực tiếp đơn `PAID`. |
| `TS-FR-07-08` | Hủy đơn qua `POST /orders/:id/cancel` & Cron 15 phút | Positive | Integration | High | Chủ đơn (hoặc `OrderCleanupCron` sau 15 phút) hủy đơn `PENDING`/`PAYMENT_FAILED → CANCELLED`, hoàn nguyên liệu theo `OrderIngredient`, hoàn topping và hoàn điểm trong transaction. |
| `TS-FR-07-09` | Từ chối hủy đơn sai quyền hoặc sai trạng thái | Negative | Integration | High | Trả `404` nếu không phải chủ đơn; trả `409` nếu đơn đã `PAID`, `PREPARING`, `READY`, `COMPLETED` hoặc `CANCELLED`. |

#### FR-08 — Thanh toán idempotent (ZaloPay Sandbox)
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-08-01` | Gửi lại yêu cầu cùng `Idempotency-Key` | Positive | Integration | High | Cùng key + cùng `requestHash` trả lại giao dịch đã lưu; cùng key nhưng khác payload trả `409 Conflict`. |
| `TS-FR-08-02` | Gửi đồng thời cùng `Idempotency-Key` | Concurrency | Integration | High | Hai request song song chỉ sinh 1 giao dịch; request thua trả kết quả đã lưu, không trả `500`. |
| `TS-FR-08-03` | Xác thực callback MAC & idempotency callback | Security | Integration | High | Callback sai MAC trả `return_code = -1`; callback lặp cùng giao dịch đã `SUCCESS` trả `return_code = 1`, không cộng điểm trùng. |
| `TS-FR-08-04` | Tạo giao dịch ZaloPay Sandbox | Positive | Integration | High | `POST /payments/zalopay` ghi `Payment PENDING` (`source = ZALOPAY_SANDBOX`) trước khi gọi cổng và trả `paymentUrl` hợp lệ. |
| `TS-FR-08-05` | Kết quả ZaloPay không xác định / Timeout | Negative | Integration | High | Lỗi mạng/timeout trả `503`, `Payment` giữ `PENDING` để đồng bộ lại (`sync`), không tự đánh dấu `PAYMENT_FAILED`. |

#### FR-09 — Kiểm soát tồn kho BOM khi đặt đồng thời
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-09-01` | Đặt đồng thời nguyên liệu sắp hết | Concurrency | Integration | High | Transaction `Serializable` + optimistic lock đảm bảo tổng lượng tiêu hao không vượt `stock`; đơn thiếu hàng bị `409 Conflict`. |
| `TS-FR-09-03` | Xung đột `version` tồn kho | Concurrency | Integration | High | Atomic conditional update (`WHERE id = ? AND version = ? AND stock >= qty`) ngăn ghi đè và không làm âm kho. |
| `TS-FR-09-04` | Hoàn kho theo snapshot `OrderIngredient` | Positive | Integration | High | Hủy đơn hoàn đúng số lượng nguyên liệu đã trừ lúc đặt ngay cả khi công thức `RecipeIngredient` hiện tại đã bị sửa đổi. |

#### FR-10 — Khuyến mãi và điểm thưởng (Loyalty)
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-10-01` | Áp mã giảm giá hợp lệ | Positive | Integration | High | `POST /orders` kiểm tra `Promotion` và tính `discountAmount`, `finalAmount` hoàn toàn ở backend. |
| `TS-FR-10-03` | Cộng điểm sau khi đơn `PAID` | Positive | Integration | High | Cộng `floor(finalAmount / 1000)` điểm (`LoyaltyTransaction.EARNED`) trong cùng transaction chuyển `PAID`. |
| `TS-FR-10-04` | Đổi điểm khi đặt đơn & Hoàn điểm khi hủy | Positive | Integration | High | Cho phép đổi điểm (bội số của 10) tạo bản ghi `SPENT`; hủy đơn hoàn điểm qua `REFUNDED`; không cộng điểm trùng khi callback lặp. |
| `TS-FR-10-05` | Không cộng điểm cho đơn chưa `PAID` | Negative | Integration | High | Đơn `PENDING`, `PAYMENT_FAILED` hoặc `CANCELLED` không được cộng điểm `EARNED`. |
| `TS-FR-10-06` | Mã giảm giá hoặc số điểm không hợp lệ | Negative | Integration | Medium | Mã hết hạn/không đạt `minOrderAmount` hoặc điểm không là bội số 10/vượt số dư bị từ chối `400 Bad Request`. |

---

### 4.2. Đặt hàng, thanh toán, xác thực & lịch sử đơn

#### FR-05 — Tạo đơn và thanh toán không tiền mặt
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-05-01` | Tạo đơn hợp lệ | Positive | Integration | High | `POST /orders` lấy `userId` từ JWT, tạo đơn `PENDING` (`201 Created`); giỏ hàng giữ `pendingOrderId` và chưa xóa món. |
| `TS-FR-05-02` | Thanh toán Ví ZaloPay thành công | Positive | Integration | High | Callback/`sync` thành công chuyển đơn `PAID`; UI xóa giỏ hàng và `pendingOrderId`. |
| `TS-FR-05-03` | Thanh toán Thẻ qua ZaloPay Sandbox | Positive | Integration | High | `POST /payments/zalopay` với `method = BANK_CARD` hoàn tất và chuyển `PAID` khi xác thực thành công. |
| `TS-FR-05-04` | Thanh toán thất bại | Negative | Integration | High | `Payment → FAILED`, `Order → PAYMENT_FAILED`, giỏ hàng client giữ nguyên. |
| `TS-FR-05-05` | Validate payload tạo đơn | Negative | Integration | High | Số lượng ngoài `1–99`, size sai, topping trùng/quá 3 bị `ValidationPipe` từ chối `400`. |
| `TS-FR-05-06` | Đối chiếu tổng tiền đơn | Positive | Integration | High | Backend tự tính `lineTotal` và `finalAmount`, bỏ qua giá client gửi. |
| `TS-FR-05-07` | Hoàn tất luồng đặt đơn E2E | Positive | E2E | High | Luồng từ chọn món đến đặt đơn, xác nhận lịch sử & hủy đơn hoạt động thông suốt. |
| `TS-FR-05-08` | Giỏ hàng rỗng | Negative | Integration | High | `items: []` bị từ chối `400`, không tạo đơn. |
| `TS-FR-05-09` | Hiển thị nút đặt hàng trên `/checkout` | Positive | E2E | High | Giỏ có ≥ 1 món hiển thị nút đặt hàng và tổng tiền tạm tính. |
| `TS-FR-05-10` | Giữ giỏ hàng khi tạo đơn/thanh toán lỗi | Negative | E2E | High | Giỏ hàng không bị xóa khi API trả lỗi hoặc thanh toán `PAYMENT_FAILED`. |

#### FR-04 — Xác thực, JWT và phân quyền
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-04-01` | Đăng ký hợp lệ | Positive | Integration | High | `POST /auth/register` tạo user mới với mật khẩu băm `bcrypt`. |
| `TS-FR-04-02` | Dữ liệu đăng ký không hợp lệ | Negative | Integration | High | Email/mật khẩu sai chuẩn bị từ chối `400`. |
| `TS-FR-04-03` | Email đã đăng ký | Negative | Integration | High | Trả `409 Conflict`, không tạo tài khoản trùng. |
| `TS-FR-04-04` | Đăng nhập và nhận JWT | Positive | Integration | High | `POST /auth/login` trả JWT hợp lệ cho các route cần xác thực. |
| `TS-FR-04-05` | Đăng nhập sai mật khẩu | Negative | Integration | High | Trả `401 Unauthorized`. |
| `TS-FR-04-06` | Đổi mật khẩu vô hiệu hóa token cũ | Security | Integration | High | `POST /auth/change-password` tăng `tokenVersion`; token cũ bị từ chối `401`. |
| `TS-FR-04-07` | Bảo vệ route đặt đơn & hồ sơ | Security | Integration | High | Thiếu JWT trả `401`; tài khoản thường gọi `/admin/*` trả `403`. |
| `TS-FR-04-08` | JWT hết hạn hoặc sai chữ ký | Security | Integration | High | Trả `401 Unauthorized`. |
| `TS-FR-04-09` | Điều hướng đăng nhập trước khi checkout | Positive | E2E | High | Khách chưa đăng nhập chuyển `/login?next=/checkout`, giữ nguyên giỏ hàng. |

#### FR-06 — Xác nhận đơn và lịch sử đơn
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-06-01` | Xem xác nhận đơn sau thanh toán | Positive | E2E | High | Hiển thị `orderNumber`, `finalAmount` và trạng thái `PAID`. |
| `TS-FR-06-02` | Xem danh sách lịch sử đơn | Positive | Integration | High | `GET /api/v1/orders/me` trả danh sách đơn thuộc tài khoản hiện tại. |
| `TS-FR-06-03` | Phân trang lịch sử | Positive | Integration | High | Hỗ trợ `page`, `limit` kèm `pagination` metadata. |
| `TS-FR-06-04` | Lọc đơn theo trạng thái | Positive | Integration | High | Lọc chính xác theo 7 trạng thái `OrderStatus`. |
| `TS-FR-06-05` | Xem chi tiết đơn hàng | Positive | Integration | High | `GET /api/v1/orders/:id` trả món, size, topping, giảm giá, giao dịch & lịch sử trạng thái. |
| `TS-FR-06-06` | Cô lập dữ liệu theo người dùng (IDOR) | Security | Integration | High | Truy vấn đơn của user khác trả `404 Not Found`. |
| `TS-FR-06-07` | Tài khoản chưa có đơn hàng | Boundary | Integration | Medium | Trả `200 OK` với danh sách rỗng và Empty State trên UI. |
| `TS-FR-06-08` | Truy cập lịch sử khi chưa xác thực | Security | Integration | High | Trả `401 Unauthorized`. |

---

### 4.3. Menu, chi tiết sản phẩm, giỏ hàng & quản trị

#### FR-01 — Menu đồ uống (`Product Catalog`)
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-01-01` | Hiển thị danh sách sản phẩm | Positive | E2E | High | `GET /api/v1/products` trả danh sách món kèm giá, ảnh, `sizePrices`. |
| `TS-FR-01-02` | Phân loại Category dạng tabs | Positive | E2E | High | Lọc đúng các món thuộc danh mục đã chọn. |
| `TS-FR-01-03` | Gom món không danh mục vào tab “Khác” | Boundary | E2E | Medium | Món `categoryName = null` hiển thị ở tab cuối. |
| `TS-FR-01-04` | Tìm kiếm không dấu tiếng Việt | Positive | Unit | High | `filterMenu()` chuẩn hóa tiếng Việt không dấu, không phân biệt hoa/thường. |
| `TS-FR-01-05` | Đánh dấu khả dụng theo nguyên liệu BOM | Integration | High | Size thiếu nguyên liệu trả `isAvailable = false`, `availableQuantity = 0`. |
| `TS-FR-01-06` | Trạng thái loading và empty menu | Boundary | E2E | Medium | Hiển thị Skeleton khi tải và Empty State khi không có kết quả. |
| `TS-FR-01-07` | Xử lý lỗi tải menu | Negative | E2E | Medium | Hiển thị thông báo lỗi thân thiện và nút thử lại. |

#### FR-02 — Chi tiết sản phẩm, size và topping
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-02-01` | Xem chi tiết sản phẩm hợp lệ | Positive | Integration | High | `GET /api/v1/products/:id` trả đủ `sizePrices` và `toppings` (cà phê không trả topping). |
| `TS-FR-02-02` | Món ngừng bán hoặc size hết nguyên liệu | Boundary | E2E | High | Hiển thị trạng thái hết hàng và vô hiệu hóa nút thêm vào giỏ. |
| `TS-FR-02-03` | Chọn size tính đúng phụ thu | Positive | Unit | High | Cộng đúng `priceAdjustment` (`S: +0đ`, `M: +5.000đ`, `L: +10.000đ`). |
| `TS-FR-02-04` | Chọn topping cộng dồn giá & chặn quá 3 loại | Positive | Unit | High | Tính đúng `(basePrice + sizeAdjustment + Σ toppingPrice) × quantity` và khóa khi đủ 3 topping. |
| `TS-FR-02-05` | Chặn topping trùng lặp | Negative | Unit | High | Không cho chọn trùng topping trên một ly. |
| `TS-FR-02-06` | Sản phẩm không tồn tại | Negative | Integration | Medium | `GET /api/v1/products/:id` trả `404 Not Found`. |

#### FR-03 — Giỏ hàng (`Cart`)
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-03-01` | Thêm sản phẩm vào giỏ | Positive | Unit | High | Lưu vào Zustand store (`brewlite-cart`) và cập nhật badge. |
| `TS-FR-03-02` | Gộp dòng trùng cấu hình | Positive | Unit | High | Trùng `productId + size + toppingIds` tự động cộng dồn số lượng. |
| `TS-FR-03-03` | Tăng/giảm số lượng trong `1..99` | Positive | Unit | High | Giới hạn biên `1..99` và tính lại tổng tiền tạm tính. |
| `TS-FR-03-04` | Xóa dòng món khỏi giỏ | Positive | Unit | Medium | Xóa đúng item và cập nhật badge. |
| `TS-FR-03-05` | Khóa nút đặt hàng khi giỏ rỗng | Boundary | E2E | High | Hiển thị Empty Cart UI khi `items.length === 0`. |
| `TS-FR-03-06` | Bảo vệ giá phía server | Security | Integration | High | Server tính lại toàn bộ giá khi `POST /orders`. |
| `TS-FR-03-07` | Giữ giỏ hàng khi điều hướng & đăng xuất | Positive | Unit | Medium | Giỏ hàng lưu cục bộ nhất quán qua `logout-cart.test.mjs` và `cart-items.test.mjs`. |

#### FR-11 & FR-12 — Quản trị & Phản hồi trạng thái
| Mã | Kịch bản | Loại | Mức | Ưu tiên | Kết quả mong đợi |
|---|---|---|---|---|---|
| `TS-FR-11` | CRUD sản phẩm/nguyên liệu/công thức/nhập kho, đổi trạng thái đơn, đổi role user, đối soát ZaloPay | Integration / UI | High | Admin thao tác đầy đủ và bảo toàn ràng buộc (khóa xóa nguyên liệu đang dùng `409`, cấm tự đổi role `400`, chặn user thường `403`). |
| `TS-FR-12` | Thông báo lỗi tiếng Việt & tự động polling | UI / Thủ công | Medium | Mọi lỗi hiển thị tiếng Việt không lộ stack trace; màn hình chờ thanh toán tự làm mới mỗi 15 giây. |

---

### 4.4. Phi chức năng & Bàn giao (`NFR`, `DEL`)

| Mã | Kịch bản | Loại | Mức | Kết quả / Ghi chú |
|---|---|---|---|---|
| `TS-NFR-01` | Đo hiệu năng endpoint đọc (`/products`, `/products/:id`, `/orders/me`) | Performance | Thủ công | Trung vị `81–182 ms`, tối đa `194 ms` (`< 500 ms`) trên production sau khi dịch vụ đã thức. |
| `TS-NFR-02-04/05` | Validate input, không lộ `passwordHash`, RBAC, `timingSafeEqual` | Security | Integration | Phủ bởi `auth-profile.test.cjs`, `orders-integration.test.cjs`, `core-flow.test.cjs`. |
| `TS-NFR-03-01` | Responsive `390×844` & `1440×900` | Compatibility | Thủ công | Đã kiểm chứng trên Chromium (16 ảnh chụp giao diện trong `docs/figures/as2/`). |
| `TS-NFR-05` | Trạng thái loading/empty/error & xác nhận thao tác | Usability | Thủ công | Kiểm tra trực tiếp trên giao diện khách & admin. |
| `TS-DEL-01-01..04` | `docker compose up --build -d`, `README.md`, `.env.example`, demo end-to-end | Delivery | Review / E2E | Hệ thống khởi chạy cục bộ bằng Docker và truy cập được qua HTTPS trên Vercel/Render/Neon. |
