# Bối cảnh và phạm vi – BrewLite

## 1. Bối cảnh và vấn đề nghiệp vụ

Các quán cà phê nhỏ thường nhận đơn qua nhiều kênh rời rạc (lời nói, tin nhắn, sổ tay) và
thu tiền mặt. Cách làm này dễ sai sót khi đông khách, khó theo dõi tồn kho nguyên liệu và
không có dữ liệu để đối soát doanh thu.

| Mã | Vấn đề | Hậu quả | Giải pháp trong BrewLite |
|---|---|---|---|
| **P1** | Khách phải xếp hàng, chờ gọi món vào giờ cao điểm | Mất thời gian, bỏ về, giảm doanh thu | Đặt đơn trực tuyến trên điện thoại (mobile-first / PWA) |
| **P2** | Menu giấy/nói miệng, khó thể hiện size, topping, giá | Nhầm món, nhầm giá | Menu số có chi tiết sản phẩm, size, topping và giá cập nhật tức thì |
| **P3** | Ghi đơn thủ công, thanh toán rời rạc | Sai sót, khó đối soát | Đơn hàng và thanh toán lưu tập trung, có trạng thái |
| **P4** | Khách không biết đơn đã được làm chưa | Hỏi lại nhân viên, trải nghiệm kém | Theo dõi trạng thái đơn hàng thời gian thực |
| **P5** | Quản lý không có dữ liệu bán hàng, tồn kho | Khó ra quyết định nhập kho | Lưu lịch sử đơn, trừ kho theo định lượng (BOM) khi đặt đơn |

BrewLite là ứng dụng web đặt cà phê **không dùng tiền mặt** cho một quán duy nhất theo luồng khép kín:

`Xem menu → Chọn tùy chọn → Giỏ hàng → Đặt đơn → Thanh toán (ZaloPay Sandbox) → Theo dõi đơn`

---

## 2. Mục tiêu

| Mục tiêu | Cách đo |
|---|---|
| Đặt hàng trực tuyến end-to-end | Khách hoàn tất đơn từ menu đến `PAID` không cần tiền mặt |
| Không bán vượt tồn kho | Hai đơn đồng thời chỉ một đơn thành công khi nguyên liệu chỉ đủ một phần |
| Thanh toán có thể kiểm chứng | Mọi giao dịch có mã ZaloPay, MAC callback hợp lệ, đối soát được |
| Vận hành minh bạch | Admin xem được đơn, giao dịch, tồn kho, công thức và lịch sử trạng thái |
| Chất lượng mã nguồn | Build + lint + test chạy tự động trên `main` qua GitHub Actions |

---

## 3. Stakeholder và Actor

| Stakeholder | Vai trò | Mục tiêu & Kỳ vọng |
|---|---|---|
| **Khách hàng** | Người dùng cuối, đặt và thanh toán đơn | Giao diện nhanh, giá rõ ràng, thanh toán an toàn, xem được lịch sử và tiến độ đơn |
| **Nhân viên quầy (Barista)** | Nhận và chuẩn bị đơn hàng | Danh sách đơn rõ ràng, cập nhật trạng thái (`PAID → PREPARING → READY → COMPLETED`) ít nhầm lẫn |
| **Quản lý cửa hàng** | Chủ sở hữu nghiệp vụ, quản trị menu & vận hành | Kiểm soát thực đơn, tồn kho nguyên liệu, công thức BOM, khuyến mãi và đối soát doanh thu |
| **Giảng viên / Khách hàng nghiệm thu** | Đánh giá sản phẩm và quy trình kỹ thuật | Đủ tạo phẩm đúng thứ tự, truy vết rõ, production chạy được qua HTTPS, lịch sử commit minh bạch |
| **Nhóm phát triển** | Phân tích, thiết kế, lập trình, kiểm thử và triển khai | Yêu cầu rõ ràng, phạm vi khả thi, CI/CD ổn định |
| **Đơn vị thanh toán (ZaloPay Sandbox)** | Xử lý thanh toán Ví/Thẻ thử nghiệm | Giao tiếp API chuẩn, hỗ trợ `Idempotency-Key`, trả kết quả thành công/thất bại rõ ràng |

> **Phân biệt Stakeholder và Actor:** Giảng viên và Nhóm phát triển là các bên nghiệm thu/thi công, không tham gia tương tác runtime nên không phải Actor trong sơ đồ Use Case.

### Actor trong hệ thống

| Actor | Quyền chính |
|---|---|
| **Khách vãng lai** | Xem menu, lọc danh mục, tìm kiếm không dấu, xem chi tiết sản phẩm, đăng ký/đăng nhập |
| **Khách hàng (`CUSTOMER`)** | Giỏ hàng, đặt hàng, thanh toán ZaloPay Sandbox, hủy đơn chờ, xem lịch sử & chi tiết đơn, dùng voucher/điểm loyalty |
| **Quản trị viên (`ADMIN`)** | Quản lý sản phẩm/size/nguyên liệu/công thức/nhập kho, cập nhật trạng thái đơn, đối soát thanh toán, quản lý vai trò người dùng |
| **ZaloPay Sandbox** | Tạo giao dịch (`paymentUrl`), gửi callback IPN và trả trạng thái khi truy vấn (`sync`) |
| **Hệ thống (`Cronjob`)** | Định kỳ mỗi phút tự động hủy đơn `PENDING` quá 15 phút và hoàn tồn kho + điểm |

---

## 4. Phạm vi chức năng

### Trong phạm vi (In-Scope)

1. **Product Catalog** – danh sách, tìm kiếm không dấu, lọc theo danh mục.
2. **Product Detail** – size (`S`/`M`/`L`), tối đa 3 topping, giá tùy chọn, số ly khả dụng theo nguyên liệu.
3. **Cart** – thêm/sửa/xóa, gộp món trùng cấu hình, tính tiền tạm tính, lưu `localStorage`, giữ giỏ khi tạo đơn/thanh toán lỗi.
4. **Auth & RBAC** – đăng ký, đăng nhập JWT, đổi mật khẩu tăng `tokenVersion`, phân quyền `CUSTOMER`/`ADMIN`.
5. **Order** – tạo đơn trong transaction, snapshot giá & định lượng `OrderIngredient`, state machine 7 trạng thái, hủy đơn và hoàn kho/điểm, cron tự hủy sau 15 phút.
6. **Payment** – ZaloPay Sandbox, callback HMAC-SHA256, `sync`, hủy thanh toán, `Idempotency-Key`, đối soát.
7. **Order History** – danh sách phân trang, lọc trạng thái và chi tiết đơn của khách (tự làm mới khi chờ).
8. **Admin** – sản phẩm, nguyên liệu, công thức (BOM), nhập kho, đơn hàng, thanh toán, quản lý người dùng.
9. **Promotion & Loyalty** – mã giảm giá, tích/đổi điểm (10 điểm = 1.000đ), hoàn điểm khi hủy đơn.

### Ngoài phạm vi (Out-of-Scope)

- Thanh toán tiền thật, hoàn tiền tự động qua ngân hàng.
- Tích hợp giao hàng bên thứ ba (Ahamove, GrabExpress) hoặc ứng dụng mobile native.
- Quản trị chuỗi đa chi nhánh, đa ngôn ngữ, đa tiền tệ.
- Chat, thông báo push/email/SMS, đồng bộ POS/kế toán hoặc AI gợi ý món.
- Mock payment: đã bị gỡ (xem [ADR-002](../architecture/adr/002-payment-zalopay-sandbox.md)); `PaymentSource.MOCK` chỉ giữ trong enum để đọc dữ liệu lịch sử.

---

## 5. Giả định, ràng buộc và rủi ro ban đầu

### Giả định & Ràng buộc

- **Kỹ thuật:** NestJS 11 + Prisma 6 + PostgreSQL 16; Next.js 15 App Router; Node.js 22.
- **Môi trường người dùng:** Trình duyệt hiện đại có kết nối Internet và hỗ trợ `localStorage`.
- **Thanh toán:** Chỉ ZaloPay Sandbox (`ZALOPAY_SANDBOX_ENABLED=true`); không phát sinh tiền thật.
- **Triển khai:** Frontend (Vercel) và Backend (Render Docker) tách tiến trình; backend chạy dài do có `@Cron` mỗi phút.
- **Dữ liệu:** Toàn bộ tính giá do backend quyết định; mọi thay đổi tồn kho/điểm/trạng thái đơn nằm trong transaction ACID.
- **Nhóm thực hiện:** Nhóm 05 gồm **6 thành viên**, đồ án học kỳ I năm học 2026–2027.
- **Quyền quản trị:** Phân quyền qua `User.role = ADMIN` (`AdminGuard`) và hỗ trợ cấu hình thêm danh sách ID qua `PAYMENT_ADMIN_USER_IDS`.

### Rủi ro ban đầu và biện pháp giảm thiểu

| Mã | Rủi ro | Ảnh hưởng | Giải pháp kỹ thuật |
|---|---|---|---|
| **RK-01** | Nhiều khách đặt cùng lúc | Có thể bán vượt tồn kho nguyên liệu | Database Transaction + Atomic Conditional Update (`version` + `stock >= qty`) |
| **RK-02** | Yêu cầu thanh toán gửi lặp | Phát sinh giao dịch hoặc trạng thái trùng | `Idempotency-Key` bắt buộc, `requestHash`, xác minh MAC callback bằng `timingSafeEqual` |
| **RK-03** | API/DB gặp sự cố gián đoạn | Menu hoặc đơn hàng không tải được | Trạng thái Loading/Empty/Error rõ ràng, endpoint `/api/v1/health`, logging NestJS |
| **RK-04** | Lệch pha giữa thiết kế và code | Lỗi nghiệm thu, mất tính truy vết | Rà soát Acceptance Criteria định kỳ, PR review đối chiếu hợp đồng API & ma trận truy vết |
| **RK-05** | CI/CD hoặc deploy thất bại | Mất liên kết bàn giao, gián đoạn demo | Quality gate CI trên PR/main, smoke test sau deploy và rollback tự động trong `cd.yml` |
| **RK-06** | Rò rỉ thông tin cấu hình nhạy cảm | Nguy cơ bảo mật và lộ credential | Quản lý secrets qua biến môi trường Render/Vercel/Actions, `.gitignore` chặn `.env`, không lưu secret trong repo |
