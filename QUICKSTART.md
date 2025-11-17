# 🚀 Hướng dẫn nhanh (Quick Start)

## Bước 1: Cài đặt

```bash
# Cài đặt dependencies
npm install
```

## Bước 2: Cấu hình tài khoản

Tạo file `data/accounts.json` từ mẫu:

```bash
cp data/accounts.example.json data/accounts.json
```

Hoặc tự tạo với nội dung:

```json
[
  {
    "username": "email@vgu.edu.vn",
    "password": "mat_khau_cua_ban",
    "note": "Tài khoản chính"
  }
]
```

## Bước 3: Chạy ứng dụng

```bash
npm start
```

## Bước 4: Quét QR và điểm danh

1. Chọn option **1** (Start Attendance)
2. Paste URL từ QR code (ví dụ: `https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=XXX&sessid=XXX`)
3. Nhấn Enter
4. Chọn **y** để xác nhận
5. Đợi kết quả

## ⚡ One-liner (Quick Test)

Chạy thử với ví dụ:

```bash
node src/example.js
```

*Nhớ sửa username/password trong file `src/example.js` trước khi chạy!*

## 🎯 Tips

### Headless Mode (Chạy ngầm, không hiển thị browser)

Khi được hỏi "Run in headless mode?", chọn **y**

### Kiểm tra URL QR hợp lệ

Chọn option **5** (Test QR URL) để kiểm tra URL có đúng format không

### Xem danh sách tài khoản

Chọn option **2** (List Accounts)

## ⚠️ Lưu ý

- QR code chỉ có hiệu lực vài phút, cần điểm danh ngay
- Đảm bảo kết nối internet ổn định
- Kiểm tra username/password đúng trước khi chạy
- Lần đầu chạy có thể mất thời gian tải Chrome

## 🐛 Gặp lỗi?

### "Failed to launch browser"

```bash
# Cài Chrome/Chromium
sudo apt-get install chromium-browser
```

### "Login failed"

- Kiểm tra lại username/password
- Thử login thủ công trên web để verify

### "Invalid URL"

- Đảm bảo URL có format: `https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=XXX&sessid=XXX`
- Copy đúng toàn bộ URL từ QR code

## 📞 Cần help?

Đọc [README.md](README.md) để biết thêm chi tiết!
