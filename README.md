# VINA FIBER Industrial — website doanh nghiệp B2B

Website mẫu hiện đại lấy cảm hứng từ cấu trúc website [billion.com.vn](https://billion.com.vn/) (tông đỏ, ảnh nhà máy rộng, menu đa ngôn ngữ, danh mục sợi polyester/PET, công nghệ, văn hóa, thư viện, tin tức, tuyển dụng và liên hệ).

VINA FIBER là tên minh họa, không phải website chính thức của Billion hoặc một cơ sở sản xuất đã xác minh. Nội dung tự viết, logo và ảnh minh họa tạo riêng; không sao chép mã HTML/CSS, logo, ảnh hay nội dung bài viết từ website tham chiếu.

## Stack và kiến trúc

- Node.js 24+, Next.js 16.5.3 App Router, React 19.3.1, TypeScript.
- 48 URL nội dung public được tạo HTML tĩnh lúc build (SSG): 3 ngôn ngữ Việt, English, 中文; trang chủ, 8 mục chính, 4 trang chi tiết sản phẩm và 3 bài tin cho mỗi ngôn ngữ.
- API contact chạy server Node, lưu SQLite, validate dữ liệu, giới hạn kích thước, honeypot, rate limit và kiểm tra Origin. Không gửi email, không public dữ liệu liên hệ.
- Responsive CSS thuần, không tải thư viện giao diện nặng; hình minh họa WebP và next/image tối ưu kích cỡ/phân phối. JavaScript tương tác giới hạn chủ yếu ở form liên hệ; menu mobile dùng details và tự đóng khi chọn liên kết. Khi JavaScript không hoạt động, form gửi POST trực tiếp với Origin cùng nguồn và nhận trang phản hồi bằng ngôn ngữ đã chọn.
- SEO: nội dung server-rendered, title/description riêng, canonical, hreflang vi-VN/en/zh-CN/x-default, Open Graph/Twitter, sitemap.xml, robots.txt, JSON-LD Organization, Product, Article, BreadcrumbList. Không tạo rating, giá bán, chứng nhận hoặc số liệu doanh nghiệp chưa xác nhận.

## Chạy thử trên Windows/macOS/Linux

Cài Node.js 24 LTS trở lên. Giải nén, mở terminal trong thư mục chứa package.json.

```bash
npm ci
npm run dev
```

Mở http://localhost:3000 (chuyển hướng /vi). Menu VN/EN/中文 chuyển đúng trang và bài đang xem.

Để xem các yêu cầu liên hệ đã lưu trên **máy chủ**, không phải website công khai:

```bash
npm run inquiries
npm run inquiries -- 20
```

Dữ liệu nằm trong data/contact.sqlite mặc định; thư mục này không có trong ZIP và không được commit. Không có CMS admin công khai trong bản này; nội dung được quản lý qua tệp TypeScript có cấu trúc. Có thể tích hợp CMS khi cần nhiều người biên tập.

## Cấu hình công ty

- `lib/content.ts`: tên, thông tin liên hệ, menu, slug, nội dung ba ngôn ngữ, nhóm sản phẩm, tin tức, bảng tính năng và thư viện. Thay toàn bộ dữ liệu minh họa bằng thông tin được xác nhận của doanh nghiệp.
- `components/site.tsx`: header/footer, logo SVG, card và icon; dễ thay bằng logo chính thức được cấp phép.
- `app/globals.css`: bảng màu đỏ–navy, typography, khoảng cách, responsive.
- `public/images/`: ảnh minh họa tạo riêng cho demo; thay bằng ảnh nhà máy, sản phẩm, nhân sự thật do doanh nghiệp có quyền sử dụng. Không quảng cáo ảnh tạo AI như chứng cứ về cơ sở sản xuất.
- `public/icon.svg`: favicon minh họa.
- `lib/seo.ts`: metadata, canonical, hreflang và cấu trúc dữ liệu.

## Production và SEO

1. Tạo `.env.local` từ `.env.example`:
   - Windows PowerShell: `Copy-Item .env.example .env.local`.
   - Unix: `cp .env.example .env.local`.
2. Đặt SITE_URL là domain HTTPS chính thức (ví dụ https://tencongty.vn). Không giữ localhost ở production. Cấu hình DATA_DIR vào ổ đĩa bền vững, riêng tư.
3. Xây dựng và chạy:

```bash
npm run typecheck
npm run build
npm run start
```

SITE_URL phải đúng **trước khi build**, vì metadata và sitemap được tạo cùng HTML. Trong chế độ localhost, metadata mặc định noindex để không index website mẫu. Với HTTPS staging hoặc demo, mặc định vẫn noindex, không quảng bá sitemap qua robots.txt. Sau khi kiểm tra nội dung chính thức và domain, đặt `SITE_INDEXABLE=true` trước khi build; chỉ origin HTTPS hợp lệ, không phải địa chỉ local/test/example, mới được bật index. Robots.txt cho crawler đọc meta noindex của preview; đây không phải cơ chế kiểm soát truy cập. Preview riêng tư phải có xác thực hoặc giới hạn mạng.

Triển khai Node.js sau reverse proxy HTTPS (Nginx/Caddy hoặc nền tảng Node server có ổ đĩa persistent). Không expose database. Set TRUST_PROXY_IP=true chỉ khi reverse proxy của bạn xóa header x-real-ip từ client và ghi lại IP thật. API liên hệ giới hạn 8 lượt/phút cho mỗi IP hợp lệ từ proxy tin cậy. Khi không có IP tin cậy, các khách dùng chung 60 lượt/phút trên mỗi tiến trình. Khi vượt giới hạn, API trả 429 và Retry-After. Trong production nên áp dụng rate limit theo IP ở gateway và chống spam phù hợp. SQLite phù hợp một instance; nhiều instance/hạ tầng serverless dùng database chung hoặc managed PostgreSQL. Bảo mật bằng HTTPS, cập nhật dependency, định kỳ backup/rotate log, chính sách dữ liệu liên hệ và lưu giữ/xóa thông tin đúng quy định.

Sau khi có domain thật: kiểm tra canonical, hreflang, sitemap.xml và robots.txt; đăng ký Sitemap tại Google Search Console; thêm ảnh, mô tả và nội dung công ty chính xác. Không cam kết thứ hạng hay điểm Lighthouse khi chưa đo trên hosting thật.

## Vận hành và backup (bản 1.1)

Chạy `npm run backup` trên máy chủ. Công cụ dùng SQLite online backup, bao gồm các thay đổi trong WAL, xác minh integrity_check rồi in đường dẫn và số yêu cầu. Không cần dừng website để backup và tuyệt đối không chỉ copy file SQLite đang mở.

- `DATA_DIR` phải là ổ lưu trữ bền vững; `BACKUP_DIR` mặc định `./backups`. Không đặt cả hai trong public/.
- Sao chép bản backup sang kho lưu trữ riêng, mã hóa, có giới hạn quyền truy cập và chính sách lưu giữ. Cùng một ổ đĩa không bảo vệ khỏi hỏng ổ.
- Kiểm tra khôi phục: dừng website hoặc dựng một instance riêng, sao chép file backup đã xác minh vào **thư mục dữ liệu mới**, đặt tên `contact.sqlite`, đặt DATA_DIR đến thư mục mới, chạy `npm run inquiries` và kiểm tra. Không thay thế tệp cơ sở dữ liệu đang được mở; giữ nguyên thư mục cũ đến khi xác minh xong.
- Chỉ định người chịu trách nhiệm đọc yêu cầu qua `npm run inquiries`. Bản này không gửi email tự động. Không công khai database hoặc kết quả CLI.

### Docker Compose (mẫu triển khai)

Docker Compose cần cài riêng; cấu hình mẫu chưa được chạy qua Docker daemon trong môi trường kiểm thử. Cổng chỉ bind 127.0.0.1; đặt reverse proxy HTTPS phía trước khi đưa lên mạng. Dùng đúng URL môi trường ở thời điểm build.

```bash
docker compose up -d --build
docker compose exec web npm run inquiries
docker compose exec web npm run backup
docker compose ps
```

Để đổi domain hoặc bật SEO, đặt SITE_URL và SITE_INDEXABLE trong `.env` dành cho Compose rồi build lại. Không chạy `docker compose down -v` nếu muốn giữ dữ liệu. Sao lưu bản backup ra nơi độc lập ngoài container/volume. Healthcheck kiểm tra HTTP của trang chủ, không xác nhận database vẫn ghi được; cần gửi một yêu cầu thử nghiệm và kiểm tra sau khi restart.

Trang 404 chung dùng tính năng thử nghiệm globalNotFound của Next.js, hiển thị liên kết về trang chủ cả ba ngôn ngữ. Kiểm tra lại khi nâng cấp Next.js.

## Kiểm thử

```bash
npm run test:ops
npm run typecheck
npm run build
npm run test:release
npx playwright install chromium
npm run test:e2e
```

Test chạy Next production server trên loopback port ngẫu nhiên; dữ liệu liên hệ được tạo trong thư mục tạm. Bài test kiểm tra 48 trang, metadata, sitemap/robots/404, đổi ngôn ngữ ở cùng sản phẩm, responsive 320/390/768px, menu mobile, form contact lưu SQLite, chặn dữ liệu sai, Origin sai, honeypot, body quá lớn và rate limit. Không gửi yêu cầu thật ra ngoài.

Để kiểm thử production metadata bằng domain kiểm thử, build và test cùng SITE_URL (PowerShell `$env:SITE_URL="https://company.example.test"`, Bash `export SITE_URL=https://company.example.test`). Domain .test luôn noindex; để kiểm tra nhánh indexable dùng origin HTTPS dạng tên miền hợp lệ và cùng SITE_INDEXABLE=true cho build/test, chỉ trên môi trường riêng tư. Test API sử dụng Origin loopback độc lập. Có thể đặt BROWSER_EXE là đường dẫn Chromium nếu muốn dùng browser đã cài. Báo cáo thực tế: TEST-REPORT.md.

## Ghi chú về nội dung

Các nhóm POY, FDY, DTY, PET được mô tả ở mức tổng quát. Chưa xác nhận thông số, chứng chỉ, sức chứa, giá, lịch tuyển dụng hay thông tin liên hệ của một công ty thật. Cần người quản trị đưa dữ liệu thực vào trước khi xuất bản.
