# Thiết kế Cơ sở dữ liệu & Sơ đồ UML Database – BrewLite

Tài liệu này đặc tả toàn bộ lược đồ cơ sở dữ liệu PostgreSQL của BrewLite, đồng bộ trực tiếp với
[`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) (**19 model** và **9 enum**).

- **Sơ đồ UML Database đầy đủ:** [database-uml.svg](database-uml.svg) ([database-uml.puml](database-uml.puml))
- **Class Diagram miền nghiệp vụ (Báo cáo Task 2):** [class-domain.svg](diagrams/class-domain.svg) ([class-domain.puml](diagrams/class-domain.puml))

---

## 1. Danh sách 9 Enum

| Enum | Giá trị | Mục đích |
|---|---|---|
| `OrderStatus` | `PENDING`, `PAID`, `PREPARING`, `READY`, `COMPLETED`, `PAYMENT_FAILED`, `CANCELLED` | Vòng đời 7 trạng thái đơn hàng |
| `PaymentMethod` | `E_WALLET`, `BANK_CARD` | Phương thức thanh toán chọn trên giao diện |
| `PaymentStatus` | `PENDING`, `SUCCESS`, `FAILED` | Trạng thái từng lượt giao dịch |
| `PaymentSource` | `MOCK`, `ZALOPAY_SANDBOX` | Nguồn thanh toán (`MOCK` chỉ giữ cho dữ liệu lịch sử; mặc định `ZALOPAY_SANDBOX`) |
| `RefundStatus` | `NONE`, `MANUAL_REQUIRED` | Đánh dấu đơn cần đối soát hoàn tiền thủ công |
| `ProductSize` | `S`, `M`, `L` | Kích cỡ ly đồ uống |
| `LoyaltyTransactionType` | `EARNED`, `SPENT`, `REFUNDED`, `REVERSED` | Loại biến động điểm tích lũy |
| `UserRole` | `CUSTOMER`, `ADMIN` | Vai trò phân quyền RBAC |
| `IngredientUnit` | `G`, `ML`, `PIECE` | Đơn vị tính chuẩn của nguyên liệu (`g`, `ml`, `cái`) |

---

## 2. Danh sách 19 Bảng (Models) theo nhóm nghiệp vụ

### 2.1. Người dùng & Giỏ hàng
| Model | Bảng DB | Khóa & Trường trọng yếu | Vai trò |
|---|---|---|---|
| `User` | `users` | `id` (PK), `email` (UK), `password_hash`, `token_version`, `role` (`UserRole?`), `full_name?`, `loyalty_points` | Tài khoản khách/admin, đổi mật khẩu tăng `tokenVersion` vô hiệu JWT cũ |
| `Cart` | `carts` | `id` (PK), `user_id?` (UK, FK → `users.id`) | Lưu cấu trúc giỏ hàng gắn người dùng phía server |
| `CartItem` | `cart_items` | `id` (PK), `cart_id` (FK), `product_id` (FK), `size`, `quantity`, `topping_ids` (`String[]`) | Các dòng món trong giỏ server |

### 2.2. Thực đơn, Nguyên liệu & Công thức (BOM)
| Model | Bảng DB | Khóa & Trường trọng yếu | Vai trò |
|---|---|---|---|
| `Category` | `categories` | `id` (PK), `name` (UK), `slug` (UK), `display_order` | Phân loại đồ uống (`Cà phê`, `Trà & Trái cây`) |
| `Product` | `products` | `id` (PK), `category_id?` (FK), `name`, `base_price` (`Decimal(12,0)`), `image_url?`, `is_available` | Danh mục món uống và giá gốc |
| `ProductSizePrice` | `product_size_prices` | `id` (PK), `[product_id, size]` (UK), `price_adjustment` (`Decimal(12,0)`) | Phụ thu theo size `S`/`M`/`L` |
| `Topping` | `toppings` | `id` (PK), `name` (UK), `price` (`Decimal(12,0)`), `stock`, `is_available` | Danh mục topping chọn thêm (quản lý `stock` riêng) |
| `Ingredient` | `ingredients` | `id` (PK), `name`, `name_key` (UK), `unit` (`IngredientUnit`), `stock`, `version`, `price` | Nguyên liệu kho; dùng `version` cho optimistic locking |
| `RecipeIngredient` | `recipe_ingredients` | `[product_id, size, ingredient_id]` (PK), `quantity` (`Decimal(12,3)`) | Định lượng BOM cho mỗi cặp `(product, size)` |
| `StockImport` | `stock_imports` | `id` (PK), `import_number` (UK, auto), `supplier?`, `note?`, `total_amount`, `created_by?` | Phiếu nhập kho nguyên liệu |
| `StockImportItem` | `stock_import_items` | `id` (PK), `import_id` (FK), `ingredient_id` (FK), `quantity`, `unit_price`, `line_total` | Chi tiết từng nguyên liệu trong phiếu nhập |

### 2.3. Đơn hàng, Thanh toán, Khuyến mãi & Loyalty
| Model | Bảng DB | Khóa & Trường trọng yếu | Vai trò |
|---|---|---|---|
| `Promotion` | `promotions` | `id` (PK), `code` (UK), `discount_percent?`, `discount_amount?`, `max_discount?`, `min_order_amount`, `start_date`, `end_date?`, `is_active` | Mã giảm giá và điều kiện áp dụng |
| `Order` | `orders` | `id` (PK), `order_number` (UK, auto), `user_id` (FK), `promotion_id?` (FK), `status`, `refund_status`, `total_amount`, `discount_amount`, `final_amount`, `points_earned`, `paid_at?`, `version` | Đơn hàng trung tâm kèm optimistic lock `version` |
| `OrderItem` | `order_items` | `id` (PK), `order_id` (FK), `product_id` (FK), `size`, `quantity`, `unit_price`, `line_total` | Chi tiết từng món trong đơn với giá đã chốt lúc đặt |
| `OrderItemTopping` | `order_item_toppings` | `id` (PK), `order_item_id` (FK), `topping_id` (FK), `price` | Snapshot topping và đơn giá tại thời điểm đặt |
| `OrderIngredient` | `order_ingredients` | `[order_id, ingredient_id]` (PK), `quantity` | Snapshot định lượng nguyên liệu đã trừ để hoàn kho chính xác khi hủy đơn |
| `Payment` | `payments` | `id` (PK), `order_id` (FK, 1–N), `idempotency_key` (UK), `request_hash?`, `amount`, `method`, `status`, `source`, `provider_order_id?` (UK), `provider_transaction_id?` (UK), `payment_url?`, `provider_amount?`, `review_reason?`, `expires_at?` | Giao dịch ZaloPay Sandbox; hỗ trợ retry 1-N và idempotency |
| `OrderStatusHistory` | `order_status_history` | `id` (PK), `order_id` (FK), `from_status?` (`OrderStatus?`), `to_status`, `changed_by?`, `reason?`, `created_at` | Nhật ký kiểm toán mọi chuyển tiếp trạng thái |
| `LoyaltyTransaction` | `loyalty_transactions` | `id` (PK), `user_id` (FK), `order_id?` (FK), `points`, `type`, `reason`, `created_at` | Sổ cái tích/đổi/hoàn/thu hồi điểm thưởng |

---

## 3. Cơ chế toàn vẹn dữ liệu chính

- **Atomic BOM Stock Reservation:** Khi tạo đơn, `OrdersService` cộng gộp định lượng nguyên liệu theo `RecipeIngredient`, sắp xếp theo `ingredientId` tăng dần (tránh deadlock) và cập nhật có điều kiện `WHERE id = ? AND version = ? AND stock >= qty`.
- **Snapshot hoàn kho:** Lượng nguyên liệu đã trừ được ghi vào `order_ingredients`; khi hủy đơn (thủ công hoặc cronjob 15 phút), hệ thống đọc từ snapshot này chứ không đọc lại công thức hiện hành.
- **Idempotency thanh toán:** `payments.idempotency_key`, `provider_order_id` và `provider_transaction_id` có ràng buộc `UNIQUE`, kết hợp kiểm tra `request_hash` để chặn thu tiền/ghi giao dịch trùng.
- **Migration forward-only:** Mọi thay đổi lược đồ quản lý tại `apps/api/prisma/migrations/` và áp dụng qua `npx prisma migrate deploy`.
