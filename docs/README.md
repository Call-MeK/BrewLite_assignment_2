# Tài liệu dự án BrewLite – Assignment 2

BrewLite là ứng dụng đặt đồ uống **không dùng tiền mặt** cho một quán cà phê duy nhất, xây dựng trên kiến trúc Monorepo gồm **Next.js 15** (frontend), **NestJS 11** (backend REST API) và **PostgreSQL 16** (Prisma 6 ORM), tích hợp cổng thanh toán **ZaloPay Sandbox**.

Hướng dẫn cài đặt, chạy local bằng Docker và vận hành tổng quan xem tại [README gốc](../README.md).

---

## 1. Tài liệu đọc nhanh

| Thứ tự | Tài liệu | Nội dung chính |
|---|---|---|
| 1 | [requirements/context-and-scope.md](requirements/context-and-scope.md) | Bối cảnh, 5 vấn đề nghiệp vụ (`P1–P5`), 6 stakeholder, phạm vi In/Out-of-Scope, rủi ro `RK-01..06` |
| 2 | [requirements/srs.md](requirements/srs.md) | Yêu cầu chức năng (`FR-01…12` / chi tiết `FR-01…22`), phi chức năng (`NFR`), MoSCoW và tiêu chí chấp nhận |
| 3 | [requirements/use-case-uc01.md](requirements/use-case-uc01.md) | Đặc tả Use Case trọng tâm `UC-ORD-01` (Đặt đơn, ZaloPay Sandbox, Hủy đơn & Cron 15 phút) |
| 4 | [traceability-matrix.md](traceability-matrix.md) | Ma trận truy vết `FR/NFR → Use-Case/US → Sơ đồ → Code/API → Test` |

---

## 2. Cấu trúc tài liệu theo Task Assignment 2

| Task | Tạo phẩm / Thư mục | Nội dung |
|---|---|---|
| **Task 1 – Yêu cầu** | [requirements/](requirements/) | `context-and-scope.md`, `srs.md`, `use-case-uc01.md`, [use-cases-extended.md](requirements/use-cases-extended.md) (`UC-PRD-01`, `ZP01–07`, `UM01–05`, `RC01–06`), [product-backlog.md](requirements/product-backlog.md) |
| **Task 2 – Mô hình hóa** | [diagrams/](diagrams/) & [order/state-machine.md](order/state-machine.md) | Toàn bộ 86 sơ đồ PlantUML (`.puml` + `.svg`): Use Case, Activity, Sequence, Class Domain, Order State Machine ([xem mục lục sơ đồ](diagrams/README.md)) |
| **Task 3 – Kiến trúc & CSDL** | [architecture/](architecture/) & [database-design.md](database-design.md) | [architecture.md](architecture/architecture.md), 2 ADR ([001-monorepo](architecture/adr/001-monorepo.md), [002-payment-zalopay-sandbox](architecture/adr/002-payment-zalopay-sandbox.md)), [deployment-diagram](architecture/deployment-diagram.puml), [database-uml](database-uml.puml) |
| **Task 4 – Sprint 1 & CI** | [requirements/product-backlog.md](requirements/product-backlog.md) & [git-convention.md](git-convention.md) | Product Backlog 12 User Story (2 Sprint), Definition of Done, Git Flow & Conventional Commits, `.github/workflows/ci.yml` |
| **Task 5 – Sprint 2, CD & Kiểm thử** | [deployment.md](deployment.md) & [test-scenarios/test-scenarios.md](test-scenarios/test-scenarios.md) | Quy trình triển khai Vercel / Render / Neon, `.github/workflows/cd.yml`, danh mục kịch bản kiểm thử và rollback |
| **Truy vết & Báo cáo** | [traceability-matrix.md](traceability-matrix.md) & [report/](report/) | Ma trận truy vết đầy đủ và báo cáo Assignment 2 ([as2.pdf](report/as2.pdf), mã nguồn LaTeX [as2.tex](report/as2.tex)) |
| **Hình ảnh minh họa** | [figures/](figures/) | Ảnh chụp giao diện thực tế (`figures/as2/`) và ảnh PNG phục vụ biên dịch LaTeX (`figures/diagrams/`) |

---

## 3. Quy tắc kiến trúc bất biến

1. **Backend là nguồn sự thật duy nhất về giá và tồn kho:** Toàn bộ tính giá, áp voucher/điểm, trừ kho theo định lượng (BOM) và hoàn kho theo snapshot `OrderIngredient` được thực hiện trong transaction ACID tại backend; client không tự gửi `userId` hoặc `finalAmount`.
2. **Thanh toán idempotent:** `POST /api/v1/payments/zalopay` bắt buộc `Idempotency-Key`; callback IPN xác thực chữ ký HMAC-SHA256 bằng `timingSafeEqual`; lặp callback/`sync` không tạo giao dịch hoặc cộng điểm trùng.
3. **Không commit secret:** Chỉ commit `.env.example`; khóa bí mật thực tế cấu hình qua biến môi trường trên local/CI/Render/Vercel.
