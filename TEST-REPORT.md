# Kết quả kiểm thử website mẫu VINA FIBER
Bản 1.0 — ngày 23/12/2026

## Tham chiếu và thiết kế
Đã truy cập nội dung công khai billion.com.vn. Menu thực có trang chủ, giới thiệu, sản phẩm polyester/PET, công nghệ, văn hóa doanh nghiệp, thư viện hình, tin tức, tuyển dụng và liên hệ, cùng lựa chọn Việt/Anh/Trung. Bản mẫu lấy bố cục và phong cách đỏ–navy làm cảm hứng; nội dung, logo SVG và sáu ảnh minh họa được tạo riêng.
 
## Đã chạy thực tế
- Node.js 24.24.0, Next.js 16.5.3, React 19.3.1.
- `npm run typecheck`: PASS.
- `SITE_URL=https://company.example.test npm run build`: PASS, không có cảnh báo build trong lần cuối. 48 trang nội dung SSG; API contact dynamic.
- `npm audit` (bao gồm dev dependencies): 0 advisory được báo tại thời điểm kiểm tra. Không thay thế audit bảo mật ứng dụng.
- `npm run test:e2e`: PASS, 3 nhóm kiểm thử tự động bằng server Next chạy thật, HTTP và Chromium qua Playwright, database SQLite tạm.
  1. Redirect root → /vi, 48 URL 200, lang HTML hợp lệ, meta description, canonical, OpenGraph, hreflang, sitemap, robots, URL không hợp lệ 404.
  2. Hero và hình ảnh hiển thị, 4 danh mục sản phẩm, route detail, JSON-LD Product, đổi VI → EN → 中文 trên cùng sản phẩm.
  3. Mobile 320/390/768px không tràn ngang, menu mobile, form gửi và ghi SQLite, dữ liệu email sai 400, Origin khác 403, body quá lớn 413, honeypot không ghi, giới hạn tốc độ 429, GET contact 405, không có lỗi JavaScript pageerror trong luồng.
- Chạy dev kiểm tra contact trực tiếp trên loopback: POST hợp lệ 201, Origin khác 403, CLI đọc được record fixture.
- Kiểm tra trực quan bản desktop 1440px và mobile 390px từ server build thực tế.

Test ban đầu phát hiện Origin localhost/127.0.0.1 không khớp trong môi trường Next; đã sửa chỉ cho phép Origin cấu hình hoặc loopback tương đương cùng port và kiểm thử lại thành công.

## Giới hạn
Không deploy public hoặc gán domain thật. URL canonical dùng domain giả trong bài test, không đưa website minh họa lên Internet. Không chạy Lighthouse/Web Vitals trên hosting thật và không hứa thứ hạng Google. Cần thay thông tin doanh nghiệp, hình ảnh thật, domain, chính sách dữ liệu và cấu hình bảo mật trước production.


## Bản 1.1 — 24/12/2026

- Khôi phục đúng ZIP bản 1.0, xác minh SHA-256 trước khi chỉnh sửa; không sửa nội dung/hình ảnh/giao diện.
- `npm ci`: PASS với cache riêng; dependency lock giữ nguyên.
- `npm run test:ops`: 2/2 PASS, kiểm tra nhánh SEO opt-in, HTTPS staging không index, URL không hợp lệ, backup online khi SQLite đang ghi WAL, 2 bản backup độc lập, phục hồi thử và lỗi khi DB chưa tồn tại.
- `npm run build` + `npm run typecheck`: PASS. Build staging HTTPS (noindex), và build HTTPS opt-in (index) đều tạo 48 URL public.
- `npm run test:release`: PASS cả hai cấu hình; mỗi lần kiểm tra 48 URL, canonical, meta robots và robots.txt khớp với cấu hình, API contact, Content-Type sai, Origin sai, email sai, honeypot, bản ghi tồn tại khi restart Node, backup/restore vào thư mục mới và ghi dữ liệu sau restore. Chỉ dùng dữ liệu giả lập.
- `npm run test:e2e`: các kiểm tra HTTP đầu tiên PASS; phần Chromium không chạy được ở máy hiện tại (binary hệ thống thiếu, tải trình duyệt trả 403). Kết quả giao diện ở trên là của 1.0, không phải tái kiểm thử 1.1.
- Dockerfile/Compose được cung cấp làm mẫu, chưa build/chạy bằng Docker daemon. Chưa triển khai thật, chưa bật indexing ngoài Internet hoặc kết nối dịch vụ email.

Cần kiểm tra lại giao diện bằng Chromium và chạy Docker trên máy đích, xác nhận HTTPS, domain, người nhận/đọc yêu cầu, lưu trữ và backup ngoài volume trước khi go-live.
