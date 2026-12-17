---
name: Web Cắt Cáp Quang
description: Hệ thống điều hành và lập kế hoạch cắt cáp quang thông minh 3 ca xưởng sản xuất
colors:
  primary: "#2563eb"
  primary-hover: "#1d4ed8"
  primary-light: "#eff6ff"
  shift1-accent: "#d97706"
  shift1-bg: "#fffbeb"
  shift1-border: "#fde68a"
  shift2-accent: "#2563eb"
  shift2-bg: "#eff6ff"
  shift2-border: "#bfdbfe"
  shift3-accent: "#7c3aed"
  shift3-bg: "#faf5ff"
  shift3-border: "#e9d5ff"
  success: "#10b981"
  success-bg: "#ecfdf5"
  warning: "#f59e0b"
  warning-bg: "#fffbeb"
  danger: "#ef4444"
  danger-bg: "#fef2f2"
  neutral-bg: "#f8fafc"
  surface: "#ffffff"
  text-primary: "#0f172a"
  text-secondary: "#475569"
  text-muted: "#94a3b8"
  border-default: "#e2e8f0"
typography:
  fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  fontMono: "'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', monospace"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  card-shift1:
    backgroundColor: "{colors.shift1-bg}"
    textColor: "{colors.shift1-accent}"
    rounded: "{rounded.lg}"
  card-shift2:
    backgroundColor: "{colors.shift2-bg}"
    textColor: "{colors.shift2-accent}"
    rounded: "{rounded.lg}"
  card-shift3:
    backgroundColor: "{colors.shift3-bg}"
    textColor: "{colors.shift3-accent}"
    rounded: "{rounded.lg}"
---

# Design System

## Overview

Giao diện hệ thống **Web Cắt Cáp** được thiết kế theo chế độ **Operate (Vận hành B2B Công nghiệp)**. Trọng tâm của hệ thống là cung cấp cái nhìn toàn diện, mật độ dữ liệu cao nhưng phân lớp thông tin cực kỳ mạch lạc cho người điều độ xưởng và trưởng ca máy cắt.

## Colors

Hệ thống sử dụng bảng màu phân định chức năng rõ ràng:
- **Màu sắc phân định 3 ca (Tri-Shift Palette):**
  - **Ca 1 (06h - 14h):** Hổ phách (`#d97706`), nền gradient vàng kem (`#fffbeb`), viền hổ phách nhạt (`#fde68a`).
  - **Ca 2 (14h - 22h):** Xanh dương công nghệ (`#2563eb`), nền gradient xanh thanh mát (`#eff6ff`), viền xanh dịu (`#bfdbfe`).
  - **Ca 3 (22h - 06h):** Tím huyền bí (`#7c3aed`), nền gradient tím oải hương (`#faf5ff`), viền tím phấn (`#e9d5ff`).
- **Trạng thái tiến độ & cắt bù:**
  - **Đã cắt đủ:** Xanh lá ngọc lục bảo (`#10b981`, badge `✓ Đã cắt`).
  - **Đang cắt dở:** Hổ phách sáng (`#f59e0b`, badge `⏳ XX%`).
  - **Cắt bù WO hoàn thành:** Nhãn vàng cam nổi bật (`#78350f` trên nền `#fef3c7`, badge `➕ Bù (+Xs)`).
  - **Quá tải ca:** Đỏ báo động (`#ef4444`, badge `⚠️ Xh / Yh (+Zh)`).

## Typography

- **Phông chữ giao diện chính:** `Inter`, Sans-serif chuẩn hóa quốc tế với khả năng đọc tuyệt vời ở các kích thước micro-text (9px - 11px) trên bảng số liệu.
- **Phông chữ mã kỹ thuật (Monospace):** `font-mono` áp dụng cho:
  - Mã WO (Work Order): ví dụ `WO 423289`
  - Mã thành phẩm PN: ví dụ `942-97918-F0156`
  - Mã cáp nguyên liệu: ví dụ `CABLE-12F-SM`
  - Số mét chiều dài và thời lượng: ví dụ `10,000m`, `3.2h`

## Layout

- **Lưới lịch sản xuất (Schedule Matrix Grid):**
  - Cột đầu tiên cố định thông tin máy cắt, công suất 3 ca (`C1`, `C2`, `C3`), hiệu suất `%` và các mã cáp được phép gia công.
  - 5 cột ngày tiếp theo (Hôm Nay, Ngày Mai, Ngày Mốt, Thứ 5, Thứ 6) với độ rộng tối thiểu `210px`.
  - Trong mỗi ô ngày, 3 ca làm việc được bố trí dạng **3 ô xếp tầng dọc** (`Ca 1`, `Ca 2`, `Ca 3`). Mỗi ô ca là một vùng thả độc lập (Drop Zone) kèm theo thanh đo tải giờ của ca đó và nút `+ Thêm WO Ca X`.
- **Thanh công cụ tác vụ nhanh:** Bố trí ngay trên các bảng biểu (Lọc trạng thái, nút xóa hàng loạt, tìm kiếm theo từ khóa).

## Elevation & Depth

- Sử dụng shadow tinh tế của Tailwind CSS v3 (`shadow-2xs`, `shadow-xs`, `shadow-sm`) để giữ cho các bảng điều khiển công nghiệp phẳng, sắc nét và không gây mỏi mắt.
- Thẻ WO có hiệu ứng nâng nhẹ (`hover:shadow-md`, `border-blue-400`) khi hover hoặc khi kéo thả (drag & drop).

## Shapes

- Bán kính bo góc card lịch: `rounded-xl` (12px) cho các ô ca và thẻ WO.
- Nút bấm và input: `rounded-lg` (8px).
- Badges và nhãn trạng thái: `rounded` (4px) hoặc `rounded-full` (cho pill tag).

## Components

- **Shift Box Container:** Khối viền bo tròn có tiêu đề hiển thị tên ca, khung giờ (06h - 14h), thanh mini progress tải giờ, danh sách thẻ WO và nút thêm nhanh.
- **WO Schedule Card:** Thẻ công việc có thể kéo thả, hiển thị mã WO, PN, mét cáp, mã cáp, thời gian cắt SWH, nhãn trạng thái cắt và nút xóa nhanh khỏi lịch.
- **Bulk Action Bar:** Thanh màu xanh nổi bật xuất hiện khi người dùng tích chọn ít nhất 1 dòng WO trong bảng, cho phép xóa đồng loạt hoặc bỏ chọn nhanh.

## Do's and Don'ts

### Do's
- Luôn giữ 3 ô ca tách biệt rõ ràng theo chiều dọc trong từng ngày của máy.
- Luôn kiểm tra tính tương thích của máy cắt (Allowed Cables) trước khi cho phép xếp WO.
- Luôn tính toán chính xác số mét tương ứng với số sợi khi người dùng chọn cắt bù 1-2 sợi.
- Sử dụng font-mono cho toàn bộ các số liệu đo lường kỹ thuật và mã hiệu.

### Don'ts
- Không gộp chung 3 ca thành 1 khối không phân định khiến quản đốc khó theo dõi ca nào đang chịu tải bao nhiêu.
- Không tự ý xóa các trường ghi chú hay dữ liệu tiến độ thực tế khi đồng bộ từ Google Sheets.
- Không chặn việc xếp lịch đối với các đơn hàng đã cắt đủ khi người dùng có nhu cầu cắt bù.
