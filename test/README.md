# Testing Guide

Hướng dẫn test ứng dụng điểm danh QR.

## 🎯 Tổng quan

Test suite bao gồm:
- **Mock Moodle Server**: Server giả lập hệ thống Moodle để test
- **Automated Test**: Test tự động với bot

## 🚀 Cách test

### Bước 1: Start Mock Server

Mở terminal thứ nhất và chạy:

```bash
npm run mock-server
```

Server sẽ chạy tại: `http://localhost:3000`

Bạn sẽ thấy:
- QR code hiện tại
- Danh sách test accounts
- URL điểm danh

### Bước 2: Run Test

Mở terminal thứ hai và chạy:

```bash
npm test
```

Test sẽ tự động:
1. Kiểm tra mock server có chạy không
2. Lấy QR code hiện tại
3. Khởi động bot
4. Điểm danh cho tất cả test accounts
5. Báo cáo kết quả

## 📊 Test Accounts

Mock server có sẵn các tài khoản test:

```
user1@vgu.edu.vn / password1
user2@vgu.edu.vn / password2
user3@vgu.edu.vn / password3
test@vgu.edu.vn / test123
```

## 🔍 Xem kết quả

Trong khi test chạy hoặc sau khi test xong:

1. Mở browser: `http://localhost:3000`
2. Click "Xem danh sách điểm danh"
3. Kiểm tra các accounts đã điểm danh

## 🎬 Demo flow

### Terminal 1 (Mock Server):
```bash
$ npm run mock-server

╔══════════════════════════════════════════════════════════╗
║         🎓 Mock Moodle Server Running                    ║
╚══════════════════════════════════════════════════════════╝

📡 Server: http://localhost:3000
📱 QR Attendance URL:
   http://localhost:3000/mod/attendance/attendance.php?qrpass=ABC123&sessid=1001

✅ Session ID: 1001
🔑 QR Pass: ABC123

👥 Test Accounts:
   - user1@vgu.edu.vn / password1
   - user2@vgu.edu.vn / password2
   - user3@vgu.edu.vn / password3
   - test@vgu.edu.vn / test123

Press Ctrl+C to stop
```

### Terminal 2 (Test):
```bash
$ npm test

╔══════════════════════════════════════════════════════════╗
║         🧪 Attendance Bot Test Suite                     ║
╚══════════════════════════════════════════════════════════╝

📡 Step 1: Checking mock server...
✅ Mock server is running

📱 Step 2: Getting current QR code from server...
✅ Got QR code:
   URL: http://localhost:3000/mod/attendance/attendance.php?qrpass=ABC123&sessid=1001
   QR Pass: ABC123
   Session ID: 1001

🤖 Step 3: Initializing attendance bot...
🚀 Launching browser...
✅ Browser launched successfully
✅ Bot initialized

🎯 Step 4: Testing attendance for 3 accounts...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[1] 🔄 Processing: user1@vgu.edu.vn
[1] 📡 Navigating to attendance page...
[1] 🔐 Login required, logging in...
[1] ✅ user1@vgu.edu.vn - Attendance successful!

[2] 🔄 Processing: user2@vgu.edu.vn
[2] 📡 Navigating to attendance page...
[2] 🔐 Login required, logging in...
[2] ✅ user2@vgu.edu.vn - Attendance successful!

[3] 🔄 Processing: user3@vgu.edu.vn
[3] 📡 Navigating to attendance page...
[3] 🔐 Login required, logging in...
[3] ✅ user3@vgu.edu.vn - Attendance successful!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Step 5: Test Results

✅ [1] user1@vgu.edu.vn - SUCCESS
    Message: Attendance recorded

✅ [2] user2@vgu.edu.vn - SUCCESS
    Message: Attendance recorded

✅ [3] user3@vgu.edu.vn - SUCCESS
    Message: Attendance recorded

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📈 Summary:
   ✅ Success: 3
   ❌ Failed: 0
   📝 Total: 3
   ⏱️  Duration: 12.45s
   🚀 Avg time per account: 4.15s
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

╔══════════════════════════════════════════════════════════╗
║              ✅ ALL TESTS PASSED! 🎉                     ║
╚══════════════════════════════════════════════════════════╝

The attendance bot is working correctly!
All 3 accounts were successfully processed.
```

## 🛠️ Troubleshooting

### Error: "Mock server is not running"

**Solution**: Start mock server first
```bash
npm run mock-server
```

### Error: "Failed to launch browser"

**Solution 1**: Install Chromium
```bash
sudo apt-get install chromium-browser
```

**Solution 2**: Update executablePath in `test/runTest.js`:
```javascript
const bot = new AttendanceBot({
  headless: false,
  executablePath: '/path/to/your/chrome'  // Update this
});
```

### Test failed với một vài accounts

Check console log để xem error cụ thể. Có thể:
- Timeout quá ngắn
- Selector không match
- Network issue

## 🧪 Advanced Testing

### Test với headless mode

Edit `test/runTest.js`:
```javascript
const bot = new AttendanceBot({
  headless: true,  // Change to true
  timeout: 30000
});
```

### Test với custom timeout

```javascript
const bot = new AttendanceBot({
  headless: false,
  timeout: 60000  // 60 seconds
});
```

### Tạo session mới để test lại

Mở browser: `http://localhost:3000/new-session`

Hoặc restart mock server.

## 📝 Notes

- Mock server lưu data trong memory, sẽ mất khi restart
- Mỗi lần test tạo browser contexts mới
- Test accounts là hard-coded trong mock server
- QR code tự động sinh khi server start

## 🎯 Next Steps

Sau khi test với mock server thành công, bạn có thể:

1. Test với Moodle thật (nếu có quyền)
2. Adjust timeout/settings cho production
3. Add thêm test cases
4. Integrate CI/CD

## ⚠️ Lưu ý khi test với Moodle thật

Nếu muốn test với Moodle thật của VGU:

1. Cần có tài khoản thật
2. Cần QR code thật (quét từ lớp học)
3. QR code có thời hạn ngắn (vài phút)
4. Cẩn thận với rate limiting
5. Đảm bảo tuân thủ quy định của trường
