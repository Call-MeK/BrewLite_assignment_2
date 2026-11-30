# Đặc tả yêu cầu phần mềm (SRS) – BrewLite

Tài liệu này đặc tả các yêu cầu chức năng, phi chức năng và ràng buộc của hệ thống BrewLite.
Mã nhóm yêu cầu `FR-01…12` và `NFR-01…09` dùng xuyên suốt trong [Product Backlog](product-backlog.md),
[Ma trận truy vết](../traceability-matrix.md) và [Kịch bản kiểm thử](../test-scenarios/test-scenarios.md).

**Mức ưu tiên (MoSCoW):** `Must` = bắt buộc cho MVP · `Should` = nên có · `Could` = có thì tốt ·
`Won't` = không thực hiện trong đồ án.

- **Sơ đồ Use Case tổng quát:** [usecase-overall.svg](../diagrams/usecase-overall.svg) ([Nguồn PlantUML](../diagrams/usecase-overall.puml))
- **Đặc tả Use Case trọng tâm:** [use-case-uc01.md](use-case-uc01.md) (`UC-ORD-01`) · [use-cases-extended.md](use-cases-extended.md) (`UC-PRD-01`, `ZP01–07`, `UM01–05`, `RC01–06`)

---

## 1. Yêu cầu chức năng (`FR-01…FR-12`)

### FR-01 – Menu sản phẩm
- Hiển thị sản phẩm đang bán kèm ảnh, giá từ, danh mục, trạng thái còn hàng.
- Tìm kiếm theo tên (không phân biệt hoa/thường, có dấu/không dấu) và lọc theo danh mục.
- Chỉ hiển thị sản phẩm còn đủ nguyên liệu cho ít nhất một size.
- **Ưu tiên:** Must
- **AC:** `GET /products` trả ≥ 8 sản phẩm đang bán; từ khoá `ca phe` và `cà phê` cho cùng tập kết quả; lọc danh mục chỉ trả món thuộc danh mục đó; món hết nguyên liệu ở mọi size không xuất hiện hoặc đánh dấu hết hàng.

### FR-02 – Chi tiết sản phẩm và tùy chọn
- Hiển thị mô tả/thông tin món, size (`S`/`M`/`L`) và topping (tối đa 3 loại) kèm giá cộng thêm.
- Tính giá tạm tính ngay theo `basePrice + sizeAdjustment + Σ toppingPrice`; chặn chọn size/topping hết nguyên liệu.
- Số lượng mỗi dòng từ 1 đến 99.
- **Ưu tiên:** Must
- **AC:** Đổi size/topping cập nhật giá ngay trên UI; size hết nguyên liệu bị vô hiệu; số lượng ngoài `1–99` và chọn quá 3 topping bị chặn; dòng thêm vào giỏ giữ đúng `product + size + topping`.

### FR-03 – Giỏ hàng
- Thêm/sửa/xóa dòng hàng; gộp dòng trùng `product + size + topping`.
- Tính tạm tính, giảm giá, điểm sử dụng và tổng cuối cùng.
- Lưu giỏ bền vững qua `localStorage` (`brewlite-cart`); **không** xóa giỏ khi tạo đơn hoặc thanh toán lỗi; chỉ xóa giỏ và `pendingOrderId` khi đơn đạt `PAID`.
- **Ưu tiên:** Must
- **AC:** Tải lại trang giữ nguyên giỏ; tổng tiền = tạm tính − voucher − điểm; tạo đơn thất bại hoặc thanh toán lỗi vẫn giữ giỏ; giỏ chỉ rỗng sau khi đơn `PAID`.

### FR-04 – Xác thực và phân quyền
- Đăng ký/đăng nhập bằng email + mật khẩu; mật khẩu băm `bcrypt` (salt round 10).
- JWT chứa `sub`, `email`, `ver`; đổi mật khẩu làm tăng `tokenVersion` và vô hiệu token cũ.
- Route khách hàng yêu cầu `JwtAuthGuard`; route admin yêu cầu `AdminGuard` (`UserRole.ADMIN`).
- Không tin `userId` do client gửi; luôn lấy từ `req.user.sub`.
- **Ưu tiên:** Must
- **AC:** Thiếu/sai token trả `401`; role `CUSTOMER` gọi route admin trả `403`; token cũ bị từ chối sau khi đổi mật khẩu; `passwordHash` không xuất hiện trong response.

### FR-05 – Tạo đơn và thanh toán
- `POST /orders` kiểm tra tồn kho, snapshot giá, trừ nguyên liệu theo công thức (BOM) và tạo đơn `PENDING`.
- Thanh toán qua `POST /payments/zalopay`; backend tự lấy `finalAmount` từ đơn.
- Callback/`sync` thành công chuyển đơn `PAID`, cộng điểm một lần.
- Thất bại/hủy chuyển `PAYMENT_FAILED`; khách thử lại với `Idempotency-Key` mới.
- **Ưu tiên:** Must
- **AC:** Đơn tạo trong transaction và trả `201` với `status = PENDING`; `finalAmount` do server tính; callback thành công cộng điểm đúng một lần; thất bại cho phép retry.

### FR-06 – Xác nhận và lịch sử đơn
- Khách xem danh sách đơn (phân trang, lọc trạng thái) và chi tiết đơn của mình.
- Chi tiết gồm dòng hàng, topping, giảm giá, điểm, trạng thái, lịch sử chuyển trạng thái và mã giao dịch.
- Khách khác không xem được đơn (trả `404` để không lộ sự tồn tại).
- **Ưu tiên:** Must
- **AC:** Khách chỉ thấy đơn thuộc `userId` của mình; truy cập đơn người khác trả `404`; danh sách có metadata phân trang.

### FR-07 – Order State Machine
- Luồng chính: `PENDING → PAID → PREPARING → READY → COMPLETED`.
- Nhánh ngoại lệ: `PENDING → PAYMENT_FAILED → PENDING` (thử lại); `PENDING/PAYMENT_FAILED → CANCELLED` (khách hủy hoặc cronjob quá 15 phút); `PAID → CANCELLED` (ở mức state machine, đánh dấu `refundStatus = MANUAL_REQUIRED`).
- Dùng optimistic locking (`version`) chống ghi đè đồng thời; mọi chuyển sai trả `409 Conflict`.
- **Ưu tiên:** Must
- **AC:** Chuyển sai thứ tự bị `assertOrderTransition()` chặn với `409`; hai request đồng thời không ghi đè trạng thái; hủy đơn hoàn kho theo snapshot `OrderIngredient` và hoàn điểm đúng một lần.

### FR-08 – Thanh toán idempotent
- `Idempotency-Key` bắt buộc, độ dài `1–255` ký tự.
- Cùng key + cùng payload trả kết quả đã lưu (`200`/`201`); khác payload trả `409 Conflict`.
- Request đồng thời không tạo hai giao dịch và không trả `500`.
- **Ưu tiên:** Must
- **AC:** Thiếu key trả `400`; lặp key + payload trả lại giao dịch cũ; khác payload trả `409`; hai request song song chỉ sinh một bản ghi `Payment`.

### FR-09 – Kiểm soát tồn kho
- Trừ nguyên liệu theo công thức của size (`RecipeIngredient`); cập nhật điều kiện `stock >= qty` và tăng `version` trong transaction.
- Hai đơn đồng thời không bán vượt tồn kho; tồn kho không bao giờ âm.
- Hủy đơn hoàn đúng lượng nguyên liệu đã trừ theo snapshot `OrderIngredient`.
- **Ưu tiên:** Must
- **AC:** Hai đơn tranh chấp phần tồn kho cuối cùng chỉ một đơn thành công; `stock >= 0`; hủy đơn hoàn đúng định lượng snapshot ngay cả khi công thức hiện hành đã đổi.

### FR-10 – Khuyến mãi và loyalty
- Mã giảm giá (`Promotion`) kiểm tra hiệu lực, thời hạn, `minOrderAmount` và mức giảm tối đa.
- Tích điểm `floor(finalAmount / 1000)` khi đơn đạt `PAID` (`EARNED`).
- Đổi điểm khi đặt hàng (`SPENT`, 10 điểm = 1.000đ); hủy đơn hoàn điểm đã dùng (`REFUNDED`) và thu hồi điểm đã tích (`REVERSED` nếu đơn từng `PAID`).
- **Ưu tiên:** Should
- **AC:** Voucher sai điều kiện bị từ chối (`400`) kèm lý do; điểm cộng/hoàn đúng công thức và không trùng lặp.

### FR-11 – Quản trị
- Quản lý sản phẩm, size, topping, nguyên liệu, công thức pha chế (BOM) và phiếu nhập kho.
- Cập nhật trạng thái đơn theo đúng state machine; xem danh sách & chi tiết đơn toàn hệ thống.
- Đối soát thanh toán: lọc theo nguồn/trạng thái/ngày, xem chi tiết, đồng bộ ZaloPay.
- Quản lý danh sách người dùng và đổi vai trò `CUSTOMER`/`ADMIN` (cấm tự đổi quyền, dùng PostgreSQL Advisory Lock).
- **Ưu tiên:** Should
- **AC:** Admin thực hiện đủ CRUD sản phẩm/kho/công thức, đổi trạng thái đơn đúng luật, đồng bộ giao dịch và đổi role an toàn; tài khoản thường gọi bị chặn `403`.

### FR-12 – Thông báo và phản hồi trạng thái
- Mọi thao tác (thêm giỏ, đặt đơn, thanh toán, đổi trạng thái) có thông báo thành công/thất bại rõ ràng bằng tiếng Việt.
- Trang chờ thanh toán/chi tiết đơn tự làm mới định kỳ để cập nhật trạng thái từ server.
- **Ưu tiên:** Could
- **AC:** Mọi lỗi trả thông điệp tiếng Việt thân thiện, không lộ stack trace; giao diện chờ thanh toán/theo dõi đơn tự làm mới định kỳ.

---

## 2. Ánh xạ nhóm yêu cầu SRS sang mã chi tiết trong Báo cáo Assignment 2

Trong [Báo cáo Assignment 2](../report/as2.pdf) (Mục 2.2 Bảng 6–7 và Mục 7 Bảng 32), các yêu cầu được tách chi tiết thành 22 FR và 8 NFR:

| Mã chi tiết (Báo cáo) | Mã SRS tương ứng | Phạm vi |
|---|---|---|
| `FR-01` đến `FR-03` | `FR-04`, `FR-11` | Đăng ký, JWT và phân quyền truy cập (RBAC) |
| `FR-04` đến `FR-06` | `FR-01` | Danh mục, danh sách và tìm kiếm món không dấu |
| `FR-07` đến `FR-09` | `FR-02`, `FR-05` | Chi tiết món, tùy biến size/topping và xác minh giá server |
| `FR-10` đến `FR-12` | `FR-03` | Thao tác giỏ hàng, tính tổng tiền và lưu giỏ cục bộ |
| `FR-13` / `FR-14` / `FR-15` | `FR-05` / `FR-09` / `FR-10` | Tạo đơn transaction, trừ kho BOM và khuyến mãi/điểm |
| `FR-16` | `FR-07`, `FR-11` | Vòng đời trạng thái đơn hàng (State Machine) |
| `FR-17` đến `FR-20` | `FR-05`, `FR-08`, `FR-12` | Thanh toán ZaloPay Sandbox, idempotency, xử lý lỗi và biên nhận |
| `FR-21`, `FR-22` | `FR-06`, `FR-07`, `FR-12` | Lịch sử đơn hàng và theo dõi trạng thái thời gian thực |
| `NFR-01` / `NFR-02` | `NFR-01` / `NFR-02`, `NFR-08` | Hiệu năng, bảo mật và quản lý cấu hình |
| `NFR-03`, `NFR-04` | `NFR-04` | Toàn vẹn dữ liệu transaction, tồn kho và idempotency |
| `NFR-05` / `NFR-06` | `NFR-03` / `NFR-09` | Tương thích PWA và đóng gói container triển khai |
| `NFR-07` / `NFR-08` | `NFR-07` / `NFR-09` | Tự động hóa CI và khả năng phục hồi (rollback) |

---

## 3. Yêu cầu phi chức năng (`NFR-01…NFR-09`)

| Mã | Yêu cầu | MoSCoW | Tiêu chí chấp nhận |
|---|---|---|---|
| **NFR-01** | Hiệu năng | Must | API đọc dữ liệu mẫu phản hồi `< 500 ms` (đo thực tế trên production sau khi thức: trung vị `81–182 ms`, tối đa `194 ms`) |
| **NFR-02** | Bảo mật | Must | Mật khẩu băm `bcrypt` (salt 10), JWT HS256 (7 ngày) + role guard, validate DTO, không lộ stack trace, MAC ZaloPay so sánh `timingSafeEqual` |
| **NFR-03** | Tương thích | Must | Giao diện responsive đạt chuẩn mobile `390×844` và desktop `1440×900`, không cuộn ngang |
| **NFR-04** | Toàn vẹn dữ liệu | Must | Transaction ACID cho tạo đơn/tồn kho/điểm/thanh toán; optimistic lock (`version`); unique `Idempotency-Key` |
| **NFR-05** | Khả dụng | Must | Trạng thái loading/empty/error rõ ràng; thao tác nguy hiểm có hộp thoại xác nhận |
| **NFR-06** | Bảo trì | Must | TypeScript strict, modular monolith 9 module nghiệp vụ, tài liệu API/DB/ADR/UML đồng bộ trong `docs/` |
| **NFR-07** | Kiểm thử | Must | Build + test chạy tự động trong CI (`.github/workflows/ci.yml`) trên push/PR vào `main` |
| **NFR-08** | Cấu hình | Must | Không commit secret; mọi cấu hình qua biến môi trường, có `.env.example` |
| **NFR-09** | Khả năng triển khai | Should | Chạy cục bộ bằng `docker compose up --build -d`; production truy cập HTTPS (Vercel + Render + Neon); có `/api/v1/health` và CD tự động |

---

## 4. Tiêu chí nghiệm thu tổng thể

1. Khách hoàn tất luồng end-to-end từ xem menu → chọn size/topping → giỏ hàng → đặt đơn → ZaloPay Sandbox → `PAID`.
2. Đặt đồng thời không bán vượt tồn kho nguyên liệu; tồn kho không bao giờ âm.
3. Retry thanh toán và callback lặp không tạo giao dịch hoặc cộng điểm trùng.
4. Admin quản lý được thực đơn, nguyên liệu, công thức, nhập kho, đơn hàng, người dùng và đối soát thanh toán.
5. `npm run build` (web + api) và toàn bộ test (`49 backend + 10 frontend`) chạy xanh trong CI.
