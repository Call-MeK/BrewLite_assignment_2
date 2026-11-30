# Danh mục sơ đồ UML & Kiến trúc – BrewLite

Thư mục `docs/diagrams/` lưu trữ toàn bộ mã nguồn **PlantUML** (`.puml`) và bản kết xuất vector **SVG** (`.svg`) của hệ thống BrewLite. Ảnh PNG phục vụ biên dịch báo cáo LaTeX nằm trong [../figures/diagrams/](../figures/diagrams/).

---

## 1. Sơ đồ cốt lõi theo Task 1–3 & Máy trạng thái

| Sơ đồ | Nguồn `.puml` | Bản SVG | Mô tả |
|---|---|---|---|
| Use Case tổng quát | [usecase-overall.puml](usecase-overall.puml) | [usecase-overall.svg](usecase-overall.svg) | Phạm vi toàn hệ thống (Khách vãng lai, Khách hàng, Admin, ZaloPay, Cron) |
| Activity End-to-End | [activity-end-to-end.puml](activity-end-to-end.puml) | [activity-end-to-end.svg](activity-end-to-end.svg) | Luồng 4 làn từ xem thực đơn đến thanh toán và xử lý sự cố |
| Sequence Checkout | [sequence-checkout.puml](sequence-checkout.puml) | [sequence-checkout.svg](sequence-checkout.svg) | 5 lifeline: `Customer → Next.js UI → NestJS API → Database → Payment Service` |
| Class Domain tổng thể | [class-domain.puml](class-domain.puml) | [class-domain.svg](class-domain.svg) | Mô hình lớp miền nghiệp vụ đầy đủ 19 model và 9 enum |
| Order State Machine | [state-machine-order.puml](state-machine-order.puml) | [state-machine-order.svg](state-machine-order.svg) | 7 trạng thái, 9 chuyển tiếp hợp lệ và cơ chế `assertOrderTransition` |
| Database UML (Full Schema) | [../database-uml.puml](../database-uml.puml) | [../database-uml.svg](../database-uml.svg) | Đủ 19 model và 9 enum khớp `apps/api/prisma/schema.prisma` |
| Deployment Diagram | [../architecture/deployment-diagram.puml](../architecture/deployment-diagram.puml) | [../architecture/deployment-diagram.svg](../architecture/deployment-diagram.svg) | Kiến trúc triển khai production: Vercel, Render Docker, Neon PostgreSQL, ZaloPay, GitHub Actions |

---

## 2. Ánh xạ sơ đồ trong Báo cáo Assignment 2 (`docs/report/as2.pdf`)

### Chương 2–4 (Task 1, Task 2, Task 3)
| Hình trong báo cáo | Nội dung | Nguồn `.puml` | Bản `.svg` |
|---|---|---|---|
| Hình 1 | Use Case phân hệ Đặt hàng và Hủy đơn (`UC - Order`) | [uc-order.puml](uc-order.puml) | [uc-order.svg](uc-order.svg) |
| Hình 2, 42 | Use Case Chi tiết sản phẩm và tùy biến món | [uc-product-detail-custom.puml](uc-product-detail-custom.puml) | [uc-product-detail-custom.svg](uc-product-detail-custom.svg) |
| Hình 3 | Activity Đặt đơn hàng và trừ kho nguyên liệu (BOM) | [ad-order-create.puml](ad-order-create.puml) | [ad-order-create.svg](ad-order-create.svg) |
| Hình 4 | Activity Hủy đơn hàng và hoàn trả tồn kho | [ad-order-cancel.puml](ad-order-cancel.puml) | [ad-order-cancel.svg](ad-order-cancel.svg) |
| Hình 5 | Activity End-to-End toàn hệ thống | [activity-end-to-end.puml](activity-end-to-end.puml) | [activity-end-to-end.svg](activity-end-to-end.svg) |
| Hình 6, 45 | Activity Chi tiết món và thêm giỏ hàng | [ad-product-detail-custom.puml](ad-product-detail-custom.puml) | [ad-product-detail-custom.svg](ad-product-detail-custom.svg) |
| Hình 7 | Sequence Yêu cầu đặt đơn hàng | [sd-order-create.puml](sd-order-create.puml) | [sd-order-create.svg](sd-order-create.svg) |
| Hình 8 | Sequence Hủy đơn hàng và hoàn kho theo snapshot | [sd-order-cancel.puml](sd-order-cancel.puml) | [sd-order-cancel.svg](sd-order-cancel.svg) |
| Hình 9 | Sequence Tự động hủy đơn `PENDING` quá hạn 15 phút | [sd-order-cancel-15m.puml](sd-order-cancel-15m.puml) | [sd-order-cancel-15m.svg](sd-order-cancel-15m.svg) |
| Hình 10 | Sequence Cập nhật trạng thái đơn hàng (Admin/Barista) | [sd-order-status-update.puml](sd-order-status-update.puml) | [sd-order-status-update.svg](sd-order-status-update.svg) |
| Hình 11–12, 43–44 | Sequence Chi tiết món, tùy biến và thêm vào giỏ | [sd-product-detail-custom.puml](sd-product-detail-custom.puml) | [sd-product-detail-custom.svg](sd-product-detail-custom.svg) |
| Hình 13, 57 | Sequence Khởi tạo thanh toán ZaloPay Sandbox & Idempotency | [sd-zalopay-create-hd.puml](sd-zalopay-create-hd.puml) | [sd-zalopay-create-hd.svg](sd-zalopay-create-hd.svg) |
| Hình 14, 58 | Sequence Tiếp nhận Callback ZaloPay và ghi nhận thanh toán | [sd-zalopay-callback-hd.puml](sd-zalopay-callback-hd.puml) | [sd-zalopay-callback-hd.svg](sd-zalopay-callback-hd.svg) |
| Hình 15, 62 | Sequence Thay đổi vai trò người dùng bằng Advisory Lock | [sd-user-change-role-hd.puml](sd-user-change-role-hd.puml) | [sd-user-change-role-hd.svg](sd-user-change-role-hd.svg) |
| Hình 16, 67 | Sequence Lưu / làm rỗng công thức pha chế (Atomic BOM) | [sd-recipe-save-hd.puml](sd-recipe-save-hd.puml) | [sd-recipe-save-hd.svg](sd-recipe-save-hd.svg) |
| Hình 17 | Class Diagram phân hệ Đặt hàng và Lịch sử đơn | [cd-order.puml](cd-order.puml) | [cd-order.svg](cd-order.svg) |
| Hình 18 | Class Diagram miền nghiệp vụ tổng thể | [class-domain.puml](class-domain.puml) | [class-domain.svg](class-domain.svg) |
| Hình 19 | Deployment Diagram production (Vercel – Render – Neon) | [../architecture/deployment-diagram.puml](../architecture/deployment-diagram.puml) | [../architecture/deployment-diagram.svg](../architecture/deployment-diagram.svg) |

### Phụ lục A–H (Chi tiết từng phân hệ)
| Phụ lục | Phân hệ | Các sơ đồ (`.puml` & `.svg`) |
|---|---|---|
| **A** | Thực đơn (`Product Catalog`) | [usecase-CAT](usecase-CAT.puml), [sd-product-catalog](sd-product-catalog.puml), [sd-loc-san-pham](sd-loc-san-pham.puml), [sd-tim-kiem-sp](sd-tim-kiem-sp.puml), [ad-xem-menu](ad-xem-menu.puml), [ad-loc-san-pham](ad-loc-san-pham.puml), [ad-tim-kiem-sp](ad-tim-kiem-sp.puml) |
| **B** | Giỏ hàng (`Cart`) | [uc-cart](uc-cart.puml), [ad-cart](ad-cart.puml), [cd-cart](cd-cart.puml), [sd-cart-add](sd-cart-add.puml), [sd-cart-edit](sd-cart-edit.puml), [sd-cart-checkout](sd-cart-checkout.puml) |
| **C** | Chi tiết món & Admin BOM | [uc-product-detail-custom](uc-product-detail-custom.puml), [sd-product-detail-custom](sd-product-detail-custom.puml), [ad-product-detail-custom](ad-product-detail-custom.puml), [cd-product](cd-product.puml) |
| **D** | Nguyên liệu & Nhập kho | [uc-ingredient-mgmt](uc-ingredient-mgmt.puml), [cd-ingredient](cd-ingredient.puml), [sd-ingredient-import](sd-ingredient-import.puml), [ad-ingredient-import](ad-ingredient-import.puml) |
| **E** | Lịch sử đơn hàng | [uc-order-history](uc-order-history.puml), [sd-order-history-list](sd-order-history-list.puml), [sd-order-history-detail](sd-order-history-detail.puml), [ad-order-history](ad-order-history.puml) |
| **F** | ZaloPay Sandbox | [overview-zalopay-users-recipes](overview-zalopay-users-recipes.puml), [uc-zalopay-sandbox-hd](uc-zalopay-sandbox-hd.puml), [sd-zalopay-create-hd](sd-zalopay-create-hd.puml), [sd-zalopay-callback-hd](sd-zalopay-callback-hd.puml), [sd-zalopay-sync-hd](sd-zalopay-sync-hd.puml) |
| **G** | Quản lý người dùng (RBAC) | [uc-user-mgmt-hd](uc-user-mgmt-hd.puml), [sd-user-me-list-hd](sd-user-me-list-hd.puml), [sd-user-change-role-hd](sd-user-change-role-hd.puml) |
| **H** | Quản lý định lượng & Công thức | [uc-recipe-mgmt-hd](uc-recipe-mgmt-hd.puml), [sd-recipe-catalog-hd](sd-recipe-catalog-hd.puml), [sd-recipe-ingredient-add-edit-hd](sd-recipe-ingredient-add-edit-hd.puml), [sd-recipe-ingredient-delete-hd](sd-recipe-ingredient-delete-hd.puml), [sd-recipe-save-hd](sd-recipe-save-hd.puml) |

---

## 3. Sơ đồ bổ sung theo phân hệ

Ngoài các hình nhúng trực tiếp trong báo cáo, thư mục còn lưu đầy đủ nguồn `.puml` và `.svg` cho các thao tác chi tiết khác của các module:
- **Auth & Payment:** `usecase-auth`, `activity-auth`, `sequence-jwt-auth`, `sequence-change-password`, `usecase-payment`, `activity-payment`.
- **Order & Catalog tổng hợp:** `usecase-order`, `activity-order`, `usecase-cart`, `activity-cart`, `usecase-order-history`, `activity-order-history`, `activity-product-catalog`.
- **Admin Products & Ingredients & Cart chi tiết:** `uc-product-mgmt`, `ad-product-*`, `sd-product-*`, `ad-ingredient-*`, `sd-ingredient-*`, `sd-cart-detail`, `sd-cart-qty`, `sd-cart-delete`.

---

## 4. Kết xuất lại SVG từ PlantUML

Khi chỉnh sửa một tệp `.puml`, chạy lệnh sau để cập nhật `.svg` tương ứng:

```powershell
& 'C:\Program Files\Java\jdk-25\bin\java.exe' -jar .tools\plantuml.jar -charset UTF-8 -tsvg docs\diagrams\<ten-file>.puml
```
