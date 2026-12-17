# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Quản đốc xưởng, kỹ sư kế hoạch sản xuất (PPC), và trưởng ca vận hành máy cắt cáp quang tại xưởng sản xuất cáp thông tin. Hệ thống phục vụ việc điều phối công việc giữa 3 ca làm việc liên tục:
- **Ca 1:** 06:00 - 14:00
- **Ca 2:** 14:00 - 22:00
- **Ca 3:** 22:00 - 06:00

## Product Purpose

Hệ thống điều hành và lập kế hoạch cắt cáp quang thông minh (**Web Cắt Cáp**), giúp:
- Tối ưu hóa việc xếp lịch cắt cáp lên từng máy theo 3 ca làm việc trong 5 ngày sản xuất.
- Giảm thiểu hao hụt cáp quang (scrap minimizer) thông qua thuật toán gom cụm chiều dài và ghép cuộn cáp phôi (drum buffer matching).
- Theo dõi tiến độ cắt thực tế theo thời gian thực từ Google Sheets xưởng sản xuất, tự động lọc bỏ các mã Fanout phụ trợ (`f`, `f-`).
- Hỗ trợ xếp lịch cắt bù linh hoạt (1-2 sợi hoặc toàn bộ) cho các đơn hàng WO đã cắt đủ trước đó.
- Quản lý định mức BOM, tra cứu mã cáp (Cable Code) và chiều dài theo Part Number (PN).

## Positioning

Công cụ lập kế hoạch sản xuất trực quan chuẩn công nghiệp (Industrial Operations Cockpit), kết hợp thuật toán tính thời gian cắt chính xác theo tốc độ SWH từng mã cáp, hiển thị trực quan tải công suất 3 ca độc lập theo từng cột ngày của từng máy cắt.

## Operating Context

- Môi trường xưởng sản xuất công nghiệp và văn phòng điều độ kế hoạch.
- Hoạt động mượt mà trên trình duyệt web, màn hình máy tính bàn, laptop và tablet công nghiệp tại xưởng.
- Dữ liệu đồng bộ trực tiếp hai chiều với Google Sheets và Google Cloud Firestore.
- Hỗ trợ nhập liệu nhanh từ file Excel đơn hàng kế hoạch và file BOM kỹ thuật.

## Capabilities and Constraints

- **Lịch cắt 3 ca độc lập:** Mỗi cột ngày trên từng máy cắt được chia thành 3 ô ca độc lập (Ca 1, Ca 2, Ca 3) với thanh tiến độ công suất, kéo thả WO giữa các ca/ngày/máy và cảnh báo quá tải ca.
- **Tiến độ cắt thực tế (Live Cut Progress):** Tự động tổng hợp số sợi đã cắt, số mét đã cắt, người cắt và ca cắt gần nhất từ link Google Sheet CSV công khai, bỏ qua các mã phụ trợ `f` / `f-`.
- **Cắt bù WO hoàn thành:** Cho phép chọn các WO đã hoàn thành để cắt thêm 1 sợi, 2 sợi, 5 sợi hoặc nhập mét tùy chỉnh, hiển thị badge `➕ Bù (+Xs)` nổi bật.
- **Quản lý & Xóa hàng loạt WO:** Thanh công cụ lọc trạng thái (Tất Cả, Chưa Cắt, Đang Cắt, Đã Cắt Đủ), nút `🗑️ Xóa Tất Cả Đã Cắt Đủ`, checkbox chọn nhiều lệnh để xóa, và nút xóa sạch khi reset kế hoạch.
- **Kiến trúc Single-file Web App:** Toàn bộ ứng dụng chạy trực tiếp từ `index.html`, sử dụng Tailwind CSS qua CDN, Font Inter, Lucide Icons, SheetJS, SortableJS và Firebase Web SDK.

## Brand Commitments

- Giao diện tiếng Việt chuẩn thuật ngữ xưởng sản xuất (Lệnh WO, Chiều dài, Sợi, Mét cáp, Cuộn cáp phôi, Máy cắt, Ca làm việc).
- Nhận diện thị giác màu sắc theo 3 ca chuẩn mực:
  - **Ca 1:** Tông màu Vàng hổ phách (Amber - Tươi sáng, khởi đầu ngày mới).
  - **Ca 2:** Tông màu Xanh dương (Blue - Năng động, ca chiều).
  - **Ca 3:** Tông màu Tím thạch anh (Purple - Điềm tĩnh, ca đêm).

## Product Principles

1. **Hiển thị mật độ thông tin cao nhưng rõ ràng (High Density, Zero Ambiguity):** Mọi thông số về mét cáp, số sợi, thời lượng SWH và tải máy đều hiển thị minh bạch, không gây hiểu lầm.
2. **Thao tác nhanh, phản hồi tức thì (Zero Latency Interaction):** Kéo thả mượt mà, tính toán thời gian tự động, bộ lọc và tìm kiếm tức thì trên client.
3. **An toàn dữ liệu vận hành (Operational Safety):** Cảnh báo khi máy quá tải ca, cảnh báo khi kéo WO vào máy không đúng chủng loại cáp cho phép, xác nhận an toàn trước các thao tác xóa hàng loạt.
