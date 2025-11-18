# Setup Guide - Windows 11 + WSL2

Hướng dẫn cài đặt và chạy QR Attendance Web App trên Windows 11 với WSL2.

## 📋 Yêu cầu

- Windows 11
- WSL2 với Ubuntu
- 64GB RAM (hoặc ít nhất 8GB)
- Node.js 18+
- Chromium browser

## 🚀 Bước 1: Setup WSL2 (Nếu chưa có)

### 1.1 Cài đặt WSL2

Mở PowerShell **với quyền Administrator**:

```powershell
wsl --install
```

Khởi động lại máy sau khi cài xong.

### 1.2 Cài đặt Ubuntu

```powershell
wsl --install -d Ubuntu
```

Tạo username và password khi được hỏi.

### 1.3 Update Ubuntu

Mở Ubuntu terminal:

```bash
sudo apt update && sudo apt upgrade -y
```

## 🔧 Bước 2: Cài đặt Dependencies

### 2.1 Cài đặt Node.js

```bash
# Install NVM (Node Version Manager)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Reload shell
source ~/.bashrc

# Install Node.js 18
nvm install 18
nvm use 18

# Verify
node --version  # Should show v18.x.x
npm --version
```

### 2.2 Cài đặt Chromium

```bash
sudo apt install -y chromium-browser

# Verify
chromium-browser --version
```

### 2.3 Cài đặt dependencies bổ sung cho Puppeteer

```bash
sudo apt install -y \
  ca-certificates \
  fonts-liberation \
  libappindicator3-1 \
  libasound2 \
  libatk-bridge2.0-0 \
  libatk1.0-0 \
  libc6 \
  libcairo2 \
  libcups2 \
  libdbus-1-3 \
  libexpat1 \
  libfontconfig1 \
  libgbm1 \
  libgcc1 \
  libglib2.0-0 \
  libgtk-3-0 \
  libnspr4 \
  libnss3 \
  libpango-1.0-0 \
  libpangocairo-1.0-0 \
  libstdc++6 \
  libx11-6 \
  libx11-xcb1 \
  libxcb1 \
  libxcomposite1 \
  libxcursor1 \
  libxdamage1 \
  libxext6 \
  libxfixes3 \
  libxi6 \
  libxrandr2 \
  libxrender1 \
  libxss1 \
  libxtst6 \
  lsb-release \
  wget \
  xdg-utils
```

## 📦 Bước 3: Clone và Setup Project

### 3.1 Clone repository

```bash
cd ~
git clone <your-repo-url> QR-attendance-checking
cd QR-attendance-checking
```

### 3.2 Install packages

```bash
PUPPETEER_SKIP_DOWNLOAD=true npm install
```

### 3.3 Tạo file accounts

```bash
cp data/accounts.example.json data/accounts.json
```

**Sau đó edit file `data/accounts.json` với thông tin tài khoản thật của bạn:**

```bash
nano data/accounts.json
```

Hoặc sử dụng VS Code:

```bash
code data/accounts.json
```

Format:

```json
[
  {
    "username": "your_email@vgu.edu.vn",
    "password": "your_password",
    "note": "Main account"
  }
]
```

## 🌐 Bước 4: Cài đặt Ngrok

### 4.1 Tải Ngrok

```bash
cd ~
wget https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-amd64.tgz
tar -xvzf ngrok-v3-stable-linux-amd64.tgz
sudo mv ngrok /usr/local/bin/
```

### 4.2 Đăng ký Ngrok account

1. Truy cập: https://ngrok.com/
2. Sign up (miễn phí)
3. Lấy authtoken từ dashboard

### 4.3 Kích hoạt Ngrok

```bash
ngrok config add-authtoken YOUR_AUTH_TOKEN
```

## 🚀 Bước 5: Chạy Web App

### 5.1 Start Web App Server

Mở terminal Ubuntu thứ nhất:

```bash
cd ~/QR-attendance-checking
npm run web-app
```

Bạn sẽ thấy:

```
╔══════════════════════════════════════════════════════════╗
║      🎓 QR Attendance Web App - Server Running          ║
╚══════════════════════════════════════════════════════════╝

📡 Local: http://localhost:3001
🌐 Network: http://<your-ip>:3001
```

### 5.2 Start Ngrok Tunnel

Mở terminal Ubuntu thứ hai (Ctrl+Shift+T):

```bash
ngrok http 3001
```

Bạn sẽ thấy:

```
Session Status                online
Account                       your_account (Plan: Free)
Version                       3.x.x
Region                        United States (us)
Latency                       -
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123.ngrok.io -> http://localhost:3001
```

**Copy URL `https://abc123.ngrok.io`** - Đây là URL bạn sẽ mở trên điện thoại!

## 📱 Bước 6: Sử dụng trên điện thoại

### 6.1 Mở Web App

1. Mở browser trên điện thoại (Chrome, Safari, etc.)
2. Truy cập URL Ngrok: `https://abc123.ngrok.io`
3. Click "Visit Site" nếu Ngrok warning xuất hiện

### 6.2 Thêm tài khoản (nếu chưa)

1. Click tab "Tài khoản"
2. Thêm username/password
3. Save

### 6.3 Quét QR và điểm danh

1. Click tab "Scanner"
2. Click "Bật Camera"
3. Cho phép truy cập camera
4. Hướng camera vào QR code ở lớp học
5. Tự động validate → Click "Bắt đầu điểm danh"
6. Đợi kết quả!

## 🎯 Tips & Tricks

### Chạy ngầm (Background)

Nếu muốn web app chạy ngầm:

```bash
# Start web app in background
npm run web-app > app.log 2>&1 &

# Start ngrok in background
ngrok http 3001 > ngrok.log 2>&1 &
```

Check logs:

```bash
tail -f app.log
tail -f ngrok.log
```

### Tìm process đang chạy

```bash
# Tìm web app
ps aux | grep "server.js"

# Kill nếu cần
kill <PID>
```

### Ngrok URL cố định

Ngrok free thay đổi URL mỗi lần restart. Để có URL cố định:

1. Upgrade lên Ngrok paid ($8/month)
2. Hoặc dùng Cloudflare Tunnel (free, hơi phức tạp hơn)

### Access từ Windows

Nếu muốn test từ Windows (không qua Ngrok):

1. Tìm WSL IP:

```bash
ip addr show eth0 | grep inet
```

2. Mở trên Windows: `http://<wsl-ip>:3001`

### Environment Variables

Tạo file `.env` để config:

```bash
nano .env
```

Nội dung:

```env
PORT=3001
CHROME_PATH=/usr/bin/chromium-browser
NODE_ENV=production
```

## 🐛 Troubleshooting

### Lỗi: "Cannot find chrome"

```bash
# Check chromium path
which chromium-browser

# Update server config
export CHROME_PATH=/usr/bin/chromium-browser
npm run web-app
```

### Lỗi: "EADDRINUSE: Port already in use"

```bash
# Kill process using port 3001
sudo lsof -ti:3001 | xargs kill -9

# Or change port
PORT=3002 npm run web-app
```

### Ngrok không connect

```bash
# Check authtoken
ngrok config check

# Re-add authtoken
ngrok config add-authtoken YOUR_TOKEN
```

### Camera không hoạt động

- Đảm bảo HTTPS (Ngrok tự động dùng HTTPS)
- Check browser permissions
- Thử browser khác

### Performance chậm

Giảm số accounts chạy cùng lúc bằng cách comment trong `data/accounts.json`.

## 📊 Monitoring

### Check server health

```bash
curl http://localhost:3001/api/health
```

### View accounts

```bash
curl http://localhost:3001/api/accounts
```

### View history

```bash
curl http://localhost:3001/api/attendance/history
```

## 🔒 Security Notes

- **Không** share Ngrok URL công khai
- **Không** commit `data/accounts.json` lên Git
- Đổi password Moodle thường xuyên
- Chỉ dùng trên network tin cậy

## 🎓 Next Steps

- Setup autostart với systemd
- Add authentication cho web app
- Setup monitoring với PM2
- Deploy lên VPS cho 24/7 uptime

---

**Có vấn đề?** Check:
1. Logs trong terminal
2. Browser console (F12)
3. Network tab để xem API calls
4. GitHub Issues

Chúc bạn thành công! 🎉
