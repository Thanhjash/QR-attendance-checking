# 📱 QR Attendance Web App

Web-based QR attendance automation system với camera scanner và mobile-responsive UI.

## ✨ Features

### 🎯 Core Features
- **📸 QR Scanner**: Quét QR code bằng camera điện thoại
- **👥 Account Management**: Thêm/xóa tài khoản ngay trên web
- **📊 History Tracking**: Xem lịch sử điểm danh chi tiết
- **📈 Statistics**: Thống kê thành công/thất bại
- **🚀 Real-time Processing**: Xử lý song song nhiều accounts
- **📱 Mobile-First**: Responsive design, tối ưu cho điện thoại

### 🔐 Technical Features
- Express.js backend với REST API
- HTML5 QR Code scanner
- Browser context isolation (Puppeteer)
- In-memory history storage
- Mobile-responsive UI
- Toast notifications
- Real-time progress tracking

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│           Web App (Mobile Browser)              │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐       │
│  │ Scanner  │ │ Accounts │ │  History  │       │
│  └────┬─────┘ └────┬─────┘ └─────┬─────┘       │
│       └────────────┼─────────────┘              │
└────────────────────┼────────────────────────────┘
                     │ HTTPS (Ngrok)
┌────────────────────┼────────────────────────────┐
│            Express Server (WSL2)                │
│  ┌─────────────────┴─────────────────┐          │
│  │         REST API Endpoints         │          │
│  ├─────────────┬──────────────────────┤          │
│  │ /api/health │ /api/accounts        │          │
│  │ /api/attendance/start              │          │
│  │ /api/attendance/history            │          │
│  └─────────────┬──────────────────────┘          │
│                │                                 │
│  ┌─────────────┴─────────────────┐              │
│  │     AttendanceBot Service      │              │
│  │   (Puppeteer Multi-Context)    │              │
│  └────────────────────────────────┘              │
└─────────────────────────────────────────────────┘
                     │
         ┌───────────┴───────────┐
         │   Moodle VGU System    │
         └───────────────────────┘
```

## 📂 Project Structure

```
QR-attendance-checking/
├── server/
│   ├── server.js              # Express server + API routes
│   └── api/                   # API modules (future)
├── public/
│   ├── index.html             # QR Scanner page
│   ├── accounts.html          # Account management
│   ├── history.html           # Attendance history
│   ├── css/
│   │   └── style.css          # Responsive styles
│   └── js/
│       ├── app.js             # Scanner logic
│       ├── accounts.js        # Account management
│       └── history.js         # History display
├── src/
│   ├── bot/
│   │   └── AttendanceBot.js   # Core automation
│   └── utils/
│       ├── accountManager.js  # Account CRUD
│       └── qrParser.js        # QR validation
└── data/
    └── accounts.json          # User accounts (gitignored)
```

## 🚀 Quick Start

### Prerequisites

- Windows 11 + WSL2 với Ubuntu
- Node.js 18+
- Chromium browser
- Ngrok account (free)

### Installation

```bash
# 1. Clone repo
git clone <repo-url>
cd QR-attendance-checking

# 2. Install dependencies
PUPPETEER_SKIP_DOWNLOAD=true npm install

# 3. Setup accounts
cp data/accounts.example.json data/accounts.json
nano data/accounts.json  # Edit with your credentials
```

### Running

**Terminal 1 - Web App:**
```bash
npm run web-app
```

**Terminal 2 - Ngrok:**
```bash
ngrok http 3001
```

**Mobile:**
1. Copy Ngrok URL (e.g., `https://abc.ngrok.io`)
2. Open on phone browser
3. Allow camera permission
4. Scan QR & Go! 🎉

## 📱 Usage Guide

### 1. Scanner Tab (Trang chủ)

**Scan QR Code:**
1. Click "Bật Camera"
2. Allow camera permission
3. Point camera at QR code
4. Auto-validates and shows info

**Manual Input:**
1. Paste URL: `https://moodle.vgu.edu.vn/mod/attendance/attendance.php?qrpass=XXX&sessid=XXX`
2. Click "Xác nhận"

**Start Attendance:**
1. Review QR info
2. Click "Bắt đầu điểm danh"
3. Wait for processing
4. View results!

### 2. Accounts Tab (Tài khoản)

**Add Account:**
1. Fill in username (email@vgu.edu.vn)
2. Fill in password
3. Optional: Add note
4. Click "Thêm tài khoản"

**Remove Account:**
1. Click trash icon 🗑️ next to account
2. Confirm deletion

### 3. History Tab (Lịch sử)

**View History:**
- See all past attendance sessions
- Success/failure counts
- Duration per session
- Detailed account results

**Clear History:**
- Click "Xóa lịch sử"
- Confirm action

## 🔧 API Reference

### Health Check

```http
GET /api/health
```

Response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "botActive": false
}
```

### Get Accounts

```http
GET /api/accounts
```

Response:
```json
{
  "success": true,
  "accounts": [
    {
      "username": "user@vgu.edu.vn",
      "note": "Main account",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Add Account

```http
POST /api/accounts
Content-Type: application/json

{
  "username": "user@vgu.edu.vn",
  "password": "password123",
  "note": "Optional note"
}
```

### Delete Account

```http
DELETE /api/accounts/:username
```

### Validate QR

```http
POST /api/validate-qr
Content-Type: application/json

{
  "url": "https://moodle.vgu.edu.vn/mod/attendance/..."
}
```

Response:
```json
{
  "success": true,
  "valid": true,
  "info": {
    "host": "moodle.vgu.edu.vn",
    "qrpass": "ABC123",
    "sessid": "1001",
    "url": "..."
  }
}
```

### Start Attendance

```http
POST /api/attendance/start
Content-Type: application/json

{
  "qrUrl": "https://moodle.vgu.edu.vn/...",
  "headless": true
}
```

Response:
```json
{
  "success": true,
  "message": "Attendance process started",
  "accountCount": 3,
  "jobId": "1234567890"
}
```

### Get History

```http
GET /api/attendance/history
```

### Clear History

```http
DELETE /api/attendance/history
```

## 🎨 UI Screenshots

### Scanner Page
- Camera view with QR detection
- Manual URL input option
- QR info display
- Real-time progress
- Results summary

### Accounts Page
- Add account form
- Accounts list with delete option
- Account count display

### History Page
- Session list with timestamps
- Success/fail statistics
- Expandable details
- Clear history option

## 🔒 Security

### Best Practices

1. **HTTPS Only**: Ngrok provides HTTPS automatically
2. **No Password Display**: Passwords never sent to frontend
3. **Input Validation**: All inputs validated server-side
4. **XSS Prevention**: HTML escaping on all user inputs
5. **CORS**: Configure if needed for production

### Data Storage

- **Passwords**: Stored in `data/accounts.json` (gitignored)
- **History**: In-memory only (lost on restart)
- **No Cloud**: All data stays on your machine

## 🐛 Troubleshooting

### Camera not working

**Issue**: Permission denied or black screen

**Fix:**
- Ensure HTTPS (Ngrok provides this)
- Check browser permissions
- Try different browser
- Restart phone

### Server not responding

**Issue**: Cannot connect to Ngrok URL

**Fix:**
```bash
# Check server is running
curl http://localhost:3001/api/health

# Restart server
npm run web-app

# Check Ngrok tunnel
curl http://127.0.0.1:4040/api/tunnels
```

### Attendance fails for all accounts

**Issue**: All accounts show failed status

**Fix:**
- Check account credentials
- Verify QR code is still valid (expires quickly!)
- Check Chromium is installed
- View server logs for details

### Performance issues

**Issue**: Slow processing or timeout

**Fix:**
- Reduce concurrent accounts
- Increase timeout in server.js
- Check RAM usage (64GB should be plenty!)
- Close other applications

## ⚙️ Configuration

### Environment Variables

Create `.env`:

```env
PORT=3001
CHROME_PATH=/usr/bin/chromium-browser
NODE_ENV=production
```

### Server Config

Edit `server/server.js`:

```javascript
const PORT = process.env.PORT || 3001;

const bot = new AttendanceBot({
  headless: true,      // true for server, false for debugging
  timeout: 30000,      // 30 seconds
  executablePath: '/usr/bin/chromium-browser'
});
```

## 📊 Performance

### Metrics (64GB RAM)

- **Concurrent Accounts**: 10-20 recommended
- **Processing Time**: ~5-10s per account
- **Total Time**: ~30-60s for 10 accounts (parallel)
- **RAM Usage**: ~50-100MB per browser context
- **Max Accounts**: 50+ possible with 64GB RAM

### Optimization Tips

1. **Batch Processing**: Process 5-10 accounts at a time
2. **Headless Mode**: Always use headless on server
3. **Close Contexts**: Bot auto-closes to free RAM
4. **Monitor**: Check RAM usage with `htop`

## 🚀 Production Deployment

### Option 1: Self-host + Ngrok (Recommended for you)

Already covered! Use your Windows 11 + WSL2.

### Option 2: VPS Deployment

```bash
# 1. Rent VPS (DigitalOcean, Linode, etc.)
# 2. Install dependencies
# 3. Setup PM2
npm install -g pm2
pm2 start server/server.js --name qr-attendance
pm2 save
pm2 startup

# 4. Setup Nginx reverse proxy
# 5. Get SSL cert (Let's Encrypt)
```

### Option 3: Cloud (Render, Railway)

Not recommended due to RAM requirements.

## 📝 Development

### Run in Dev Mode

```bash
# Auto-restart on file changes
nodemon server/server.js
```

### Debug Mode

```bash
# Non-headless to see browser
# Edit server.js: headless: false
DEBUG=* npm run web-app
```

### Test with Mock Server

```bash
# Terminal 1
npm run mock-server

# Terminal 2
npm run web-app

# Use localhost:3000 for QR, localhost:3001 for app
```

## 🎓 Tips & Best Practices

### For Students

1. **QR Expires Fast**: Quét và điểm danh ngay, QR code chỉ có hiệu lực vài phút
2. **Backup Accounts**: Chỉ add accounts thật của bạn
3. **Check History**: Verify điểm danh thành công
4. **Close Browser**: Đóng app khi không dùng để save RAM

### For Developers

1. **Error Handling**: All API calls wrapped in try-catch
2. **Logging**: Use `console.log` with timestamps
3. **Monitoring**: Check Ngrok Web Interface
4. **Testing**: Test with mock server first
5. **Security**: Never commit `data/accounts.json`

## 📚 Related Documentation

- [Main README](README.md) - Overview & CLI usage
- [SETUP-WINDOWS.md](SETUP-WINDOWS.md) - Detailed Windows setup
- [NGROK-GUIDE.md](NGROK-GUIDE.md) - Ngrok configuration
- [QUICKSTART.md](QUICKSTART.md) - Quick start guide
- [test/README.md](test/README.md) - Testing guide

## 🤝 Contributing

Ideas for improvements:
- [ ] WebSocket for real-time progress
- [ ] Account groups (batch management)
- [ ] Export history to CSV
- [ ] Desktop app with Electron
- [ ] PWA support
- [ ] Multi-language support
- [ ] Dark mode
- [ ] Authentication system

## 📄 License

MIT - See [LICENSE](LICENSE)

## ⚠️ Disclaimer

This tool is for educational purposes only. Use responsibly and follow your institution's policies.

---

**Made with ❤️ for VGU students**

Questions? Open an issue on GitHub! 🚀
