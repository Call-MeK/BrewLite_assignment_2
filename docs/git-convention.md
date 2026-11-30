# Quy chuẩn Git & Quy trình làm việc (Git Convention)

Tài liệu này là quy chuẩn làm việc cho **6 thành viên** Nhóm 05 dự án BrewLite nhằm đảm bảo mã nguồn đồng nhất và lịch sử commit minh bạch khi nghiệm thu.

---

## 1. Mô hình nhánh (Git Branching Model)

Dự án áp dụng mô hình Git Flow rút gọn:

- **`main`:** Nhánh ổn định, lưu mã nguồn đã kiểm thử và nghiệm thu (CI chạy trên mọi push/PR vào `main`, làm nguồn deploy Vercel/Render).
- **`develop`:** Nhánh tích hợp công việc của các thành viên trong Sprint.
- **`feat/<scope>`:** Nhánh phát triển tính năng mới (ví dụ: `feat/product-menu`, `feat/auth-jwt`, `feat/cart-state`, `feat/payment`).
- **`fix/<scope>`:** Nhánh sửa lỗi phát sinh (ví dụ: `fix/cart-total-price`).
- **`docs/<scope>`:** Nhánh cập nhật tài liệu, sơ đồ UML và báo cáo.

Quy tắc đặt tên: chữ thường, nối bằng dấu gạch ngang (`-`), ngắn gọn bằng tiếng Anh.

---

## 2. Quy chuẩn Commit (Conventional Commits)

Cú pháp:

```text
<type>(<scope>): <mô tả ngắn gọn>
```

Các loại commit chính:
- **`feat:`** Thêm tính năng mới (ví dụ: `feat: add GET /products API`).
- **`fix:`** Sửa lỗi (ví dụ: `fix: resolve stock quantity validation on checkout`).
- **`docs:`** Cập nhật tài liệu, README, sơ đồ UML, báo cáo.
- **`refactor:`** Tối ưu cấu trúc code không làm thay đổi hành vi nghiệp vụ.
- **`test:`** Bổ sung hoặc cập nhật unit, integration, E2E test.
- **`chore:`** Cấu hình CI/CD, Prisma, dependencies, Docker.

---

## 3. Quy trình Pull Request (PR) & Review

1. Đồng bộ thay đổi mới nhất từ nhánh tích hợp (`develop` hoặc `main`) trước khi mở PR:
   ```powershell
   git checkout develop
   git pull origin develop
   git checkout feat/<scope>
   git merge develop
   ```
2. Đảm bảo build, lint và test đều đạt ở cả `apps/web` và `apps/api`.
3. Tạo Pull Request kèm mô tả phạm vi, cách kiểm chứng và cập nhật tài liệu trong `docs/` nếu thay đổi yêu cầu/API/sơ đồ.
4. Mỗi PR cần ít nhất **1 thành viên khác review** và **CI (`Frontend CI` + `Backend CI`) đạt trạng thái xanh** trước khi merge.
