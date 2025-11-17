# QR Attendance Multi-Account Automation

Công cụ tự động điểm danh qua QR code cho nhiều tài khoản Moodle cùng lúc.

## ⚠️ Disclaimer

**Công cụ này chỉ dành cho mục đích học tập và nghiên cứu.**

- Việc sử dụng công cụ này có thể vi phạm quy định của trường/tổ chức
- Người dùng hoàn toàn chịu trách nhiệm về việc sử dụng
- Tác giả không chịu trách nhiệm về bất kỳ hậu quả nào

## 🚀 Tính năng

- ✅ Tự động điểm danh cho nhiều tài khoản cùng lúc
- ✅ Chạy song song (parallel) để tối ưu tốc độ
- ✅ Mỗi tài khoản có session riêng biệt (sử dụng Browser Context)
- ✅ Tự động login vào Moodle
- ✅ Hỗ trợ headless mode (chạy ngầm)
- ✅ Báo cáo chi tiết kết quả
- ✅ CLI interface thân thiện

## 📋 Yêu cầu

- Node.js 18+
- Chrome/Chromium browser (hoặc sẽ tự động tải xuống)

## 🔧 Cài đặt

### 1. Clone repository

```bash
git clone <repository-url>
cd QR-attendance-checking
```

### 2. Cài đặt dependencies

```bash
npm install
```

## 📝 Cấu hình

### 1. Thêm tài khoản

Sau khi chạy lần đầu, file `data/accounts.json` sẽ được tạo tự động với mẫu:

```json
[
  {
    "username": "user1@vgu.edu.vn",
    "password": "your_password_here",
    "note": "Sample account 1",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  {
    "username": "user2@vgu.edu.vn",
    "password": "your_password_here",
    "note": "Sample account 2",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
]
```

**Chỉnh sửa file này với thông tin tài khoản thực của bạn.**

### 2. Hoặc sử dụng CLI

```bash
npm start
# Chọn option 3 để thêm tài khoản
```

## 🎯 Sử dụng

### Chạy ứng dụng

```bash
npm start
```

### Menu chính

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Main Menu:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  1. Start Attendance (Scan QR)
  2. List Accounts
  3. Add Account
  4. Remove Account
  5. Test QR URL
  6. Exit
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Quy trình điểm danh

1. Quét QR code bằng điện thoại hoặc ứng dụng QR scanner
2. Copy URL từ QR code (ví dụ: `https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=XXX&sessid=XXX`)
3. Chọn option **1** từ menu
4. Paste URL vào
5. Xác nhận để bắt đầu
6. Đợi kết quả

### Ví dụ URL hợp lệ

```
https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=YAMrGhPDBNBXS04&sessid=3569
```

## 🏗️ Kiến trúc

```
QR-attendance-checking/
├── src/
│   ├── bot/
│   │   └── AttendanceBot.js      # Core automation logic
│   ├── utils/
│   │   ├── accountManager.js      # Account CRUD operations
│   │   └── qrParser.js            # QR URL parsing & validation
│   └── index.js                   # CLI entry point
├── data/
│   └── accounts.json              # User accounts (gitignored)
├── package.json
└── README.md
```

## 🔐 Bảo mật

- File `data/accounts.json` **KHÔNG** được commit vào git (đã thêm vào `.gitignore`)
- Không chia sẻ file này với người khác
- Mật khẩu được lưu dạng plaintext - **chỉ dùng cho testing/development**

## 🛠️ Cách hoạt động

### 1. Browser Context Isolation

Mỗi tài khoản được xử lý trong một **Incognito Browser Context** riêng biệt:

```javascript
const context = await browser.createIncognitoBrowserContext();
```

- Cookies và session độc lập
- Không ảnh hưởng lẫn nhau
- Chạy song song (parallel execution)

### 2. Auto-login Flow

```
1. Mở URL điểm danh
   ↓
2. Kiểm tra login form
   ↓
3. Nếu chưa login → Tự động điền username/password
   ↓
4. Submit form
   ↓
5. Verify điểm danh thành công
```

### 3. Parallel Processing

Tất cả tài khoản được xử lý đồng thời:

```javascript
await Promise.allSettled(
  accounts.map(account => attendOne(account, qrUrl))
);
```

## 📊 Ví dụ Output

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📸 Start Attendance Process
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Enter QR URL: https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=XXX&sessid=3569

✅ Valid URL detected!

📍 Host: moodle.vgu.edu.vn
🔑 QR Pass: XXX
📝 Session ID: 3569

📋 Found 5 accounts

⚠️  Proceed with attendance for 5 accounts? (y/n): y

🚀 Starting attendance process...

[1] 🔄 Processing: user1@vgu.edu.vn
[2] 🔄 Processing: user2@vgu.edu.vn
[3] 🔄 Processing: user3@vgu.edu.vn
...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 Results Summary
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ [1] user1@vgu.edu.vn - Attendance recorded
✅ [2] user2@vgu.edu.vn - Attendance recorded
❌ [3] user3@vgu.edu.vn - Login failed: Invalid credentials
...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Success: 4 | ❌ Failed: 1 | Total: 5
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## 🐛 Troubleshooting

### Lỗi: "Failed to launch browser"

**Giải pháp 1**: Cài đặt Chrome/Chromium

```bash
# Ubuntu/Debian
sudo apt-get install chromium-browser

# macOS
brew install --cask chromium
```

**Giải pháp 2**: Chỉ định đường dẫn Chrome thủ công

Sửa file `src/bot/AttendanceBot.js`:

```javascript
const bot = new AttendanceBot({
  executablePath: '/usr/bin/chromium-browser' // Hoặc đường dẫn khác
});
```

### Lỗi: "Login failed"

- Kiểm tra username/password
- Kiểm tra kết nối internet
- Thử login thủ công để verify credentials

### Lỗi: "QR code expired"

- QR code chỉ có hiệu lực trong vài phút
- Quét QR code mới và thử lại ngay

## 🔄 Cập nhật

```bash
git pull
npm install
```

## 📜 License

MIT

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

## 📞 Support

Nếu gặp vấn đề, vui lòng tạo issue trên GitHub.

---

**⚠️ Lưu ý:** Sử dụng công cụ này một cách có trách nhiệm và tuân thủ các quy định của trường/tổ chức.
