# Company Website v1.4 — thương hiệu, SEO và khách hàng

## Quản trị website

- Đăng nhập bằng tài khoản CMS hiện có tại /admin. Không đổi khóa hoặc xóa dữ liệu.
- /admin/settings: tên thương hiệu, tagline, logo, banner trang chủ/trang con, ảnh giới thiệu, hotline, email, địa chỉ, mạng xã hội HTTPS, nội dung thương hiệu, tầm nhìn/sứ mệnh và footer VI/EN/ZH. Để logo trống dùng biểu tượng mặc định; các ảnh tự chuyển WebP và content-addressed. Ảnh tải lên là nội dung công khai; tổng form giới hạn 4 MB, tải từng ảnh lớn.
- /admin/seo: chọn URL trang đã xuất bản và ngôn ngữ, sửa title, description và ảnh Open Graph/Twitter. Bỏ trống để trở về nội dung mặc định. Canonical, hreflang, sitemap và cổng bật index toàn website được giữ nguyên. Demo mặc định noindex.
- /admin/inquiries: xem yêu cầu liên hệ và trạng thái xử lý trên giao diện quản trị. Email SMTP cần cấu hình riêng; ứng dụng không tự giả lập gửi email khi thiếu thông tin.
- Dữ liệu cấu hình nằm trong SQLite volume hiện có, migration tạo bảng bổ sung, không sửa nội dung cũ. Optimistic revision ngăn tab cũ ghi đè. Backup toàn DB bao gồm cấu hình; không xuất thông tin khách hàng ra log.

## Loading và kiểm thử
- Thanh tiến trình chuyển trang, skeleton VI/EN/ZH, hỗ trợ giảm chuyển động và phục hồi khi chờ lâu; không chặn link ngoài, tải file hay điều hướng nội trang.
- CI chạy build, typecheck, audit, 48 route public, CMS, branding/SEO, lead inbox với SMTP TLS giả lập và navigation.
- Xem [hướng dẫn Lead/SMTP](LEADS-V1.4.md).
