# Firebase Cloud Function Proxy cho GPT (OpenAI API)

Proxy này giữ `OPENAI_API_KEY` an toàn trên **Google Cloud Secret Manager** (không bao giờ lộ trên trình duyệt) và cung cấp endpoint `gptCopilot` cho tab **Trợ Lý Sự Cố AI**.

## Yêu cầu
- Project Firebase `web-cat-cap` đã nâng lên gói **Blaze (Pay as you go)**.
- Máy tính đã cài Node.js 20+ và Firebase CLI (`npm install -g firebase-tools`).

## Các bước triển khai (làm 1 lần)

1. Đăng nhập Firebase và chọn project:
   ```bash
   firebase login
   firebase use web-cat-cap
   ```

2. Cài package cho thư mục `functions`:
   ```bash
   cd functions
   npm install
   cd ..
   ```

3. Lưu API Key OpenAI lên Secret Manager:
   ```bash
   firebase functions:secrets:set OPENAI_API_KEY
   ```
   *(Tùy chọn: nếu muốn khóa thêm bằng mã token nội bộ cho xưởng, thêm `PROXY_SHARED_TOKEN=ma_bi_mat` vào file `functions/.env` rồi nhập cùng mã đó vào ô **Proxy Token** trên web).*

4. Deploy Cloud Function:
   ```bash
   firebase deploy --only functions
   ```

5. Sau khi deploy xong, Firebase sẽ in ra URL dạng:
   `https://gptcopilot-xxxx-as.a.run.app` (hoặc `https://asia-southeast1-web-cat-cap.cloudfunctions.net/gptCopilot`).

6. Mở web -> **Cài Đặt Hệ Thống** -> mục **Trợ Lý AI** -> Chọn **GPT (OpenAI qua Proxy)** -> Dán URL vừa nhận được -> bấm **Kiểm tra kết nối** -> **Lưu Cấu Hình**.
