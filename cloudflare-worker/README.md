# Triển khai AI Proxy MIỄN PHÍ bằng Cloudflare Workers (Gemini Free + GPT)

Chạy hoàn toàn **0 đồng**, không cần gói Firebase Blaze, không cần thẻ ngân hàng, và **ẩn hoàn toàn API Key trên server Cloudflare**.

## 5 bước làm trực tiếp trên trình duyệt

1. **Lấy Gemini API Key miễn phí:**
   - Vào https://aistudio.google.com/apikey → đăng nhập Google → bấm **Create API key** → copy chuỗi bắt đầu bằng `AIza...`.
2. **Dán code vào Cloudflare Worker:**
   - Mở Worker của bạn trên https://dash.cloudflare.com → bấm **Edit code** → xóa code cũ → copy toàn bộ [worker.js](./worker.js) dán vào → bấm **Deploy**.
3. **Thêm Secret `GEMINI_API_KEY`:**
   - Vào tab **Settings** → **Runtime variables and secrets** → bấm **+ Add variable**:
     - **Key:** `GEMINI_API_KEY`
     - **Value:** dán key `AIza...` vừa lấy
     - **Tích ô `Secret`** → bấm **Add variable and deploy**.
   - *(Sau này nếu muốn dùng thêm GPT, chỉ cần thêm Secret `OPENAI_API_KEY` dạng `sk-proj-...` là Worker tự hỗ trợ cả 2).*
4. **Cấu hình trên Web Cắt Cáp:**
   - Mở web → **Cài Đặt Hệ Thống** → mục **🤖 Trợ Lý Điều Độ AI**:
     - **Chọn Engine AI:** `AI qua Proxy bảo mật (Cloudflare)` (hoặc `Tự động`)
     - **Model qua Proxy:** `gemini-2.5-flash (Miễn phí - Khuyên dùng)`
     - **URL AI Proxy:** dán link Worker (`https://<tên-worker>.quanlmht236.workers.dev`)
5. Bấm **🧪 Kiểm tra kết nối** (hiện xanh `✓ Kết nối thành công (Cloudflare Proxy (Gemini Free))`) → bấm **Lưu Cấu Hình** là xong!
