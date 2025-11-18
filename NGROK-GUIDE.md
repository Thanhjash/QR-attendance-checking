# Ngrok Quick Guide

Hướng dẫn nhanh sử dụng Ngrok để expose web app ra internet.

## 🎯 Ngrok là gì?

Ngrok tạo một **secure tunnel** từ internet public → localhost của bạn.

```
Internet (https://abc.ngrok.io)
    ↓
Ngrok Tunnel
    ↓
Your Computer (http://localhost:3001)
```

**Lợi ích:**
- ✅ Không cần port forwarding
- ✅ HTTPS miễn phí (cần cho camera)
- ✅ Truy cập từ bất kỳ đâu
- ✅ Share với người khác dễ dàng

## 🚀 Quick Start

### 1. Cài đặt Ngrok

**Ubuntu/WSL:**
```bash
wget https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-amd64.tgz
tar -xvzf ngrok-v3-stable-linux-amd64.tgz
sudo mv ngrok /usr/local/bin/
```

**Windows:**
1. Download: https://ngrok.com/download
2. Giải nén vào thư mục (VD: `C:\ngrok`)
3. Add vào PATH

**Mac:**
```bash
brew install ngrok/ngrok/ngrok
```

### 2. Đăng ký Account

1. Vào https://ngrok.com/
2. Sign up (FREE)
3. Vào Dashboard → "Your Authtoken"
4. Copy authtoken

### 3. Kích hoạt

```bash
ngrok config add-authtoken YOUR_AUTH_TOKEN_HERE
```

### 4. Start Tunnel

```bash
ngrok http 3001
```

Output:

```
Session Status                online
Account                       your@email.com (Plan: Free)
Version                       3.5.0
Region                        United States (us)
Latency                       45ms
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc-123-xyz.ngrok-free.app -> http://localhost:3001

Connections                   ttl     opn     rt1     rt5     p50     p90
                              0       0       0.00    0.00    0.00    0.00
```

**Copy URL:** `https://abc-123-xyz.ngrok-free.app`

## 📱 Sử dụng

### Workflow đầy đủ

**Terminal 1 - Start Web App:**
```bash
cd ~/QR-attendance-checking
npm run web-app
```

**Terminal 2 - Start Ngrok:**
```bash
ngrok http 3001
```

**Điện thoại:**
1. Mở browser
2. Paste URL Ngrok
3. Click "Visit Site" nếu có warning
4. Sử dụng app!

## 🎛️ Ngrok Web Interface

Ngrok cung cấp một dashboard local tại: http://127.0.0.1:4040

Mở trong browser để xem:
- **Traffic Inspector**: Xem tất cả HTTP requests
- **Status**: Connection status
- **Replay**: Replay requests để debug

## 🔧 Advanced Usage

### Custom Subdomain (Paid)

```bash
ngrok http --domain=myapp.ngrok.io 3001
```

### Config File

Tạo file `~/.ngrok2/ngrok.yml`:

```yaml
version: "2"
authtoken: YOUR_AUTH_TOKEN
tunnels:
  qr-attendance:
    proto: http
    addr: 3001
    bind_tls: true
```

Sử dụng:

```bash
ngrok start qr-attendance
```

### Multiple Tunnels

```bash
# Terminal 1
ngrok http 3001 --log=stdout > ngrok-web.log

# Terminal 2
ngrok http 3002 --log=stdout > ngrok-api.log
```

### Region Selection

```bash
# US
ngrok http 3001 --region=us

# EU
ngrok http 3001 --region=eu

# Asia Pacific
ngrok http 3001 --region=ap
```

### Basic Auth

```bash
ngrok http 3001 --basic-auth="username:password"
```

## 🐛 Troubleshooting

### ERR_NGROK_3200

**Lỗi:** "Tunnel not found"

**Fix:**
```bash
ngrok config check
ngrok config add-authtoken YOUR_TOKEN
```

### ERR_NGROK_108

**Lỗi:** "Session limit exceeded"

**Nguyên nhân:** Ngrok free chỉ cho 1 tunnel cùng lúc.

**Fix:** Kill tunnel cũ hoặc upgrade plan.

### Connection timeout

**Fix:**
1. Check firewall
2. Restart ngrok
3. Thử region khác

### Too many connections

Free tier giới hạn 40 req/min.

**Fix:** Upgrade hoặc optimize app (cache, reduce API calls).

## 🔒 Security Best Practices

### 1. Không share URL public

- URL Ngrok là **public** - ai có link đều truy cập được
- Chỉ share với người tin cậy
- Xóa URL sau khi xong

### 2. Sử dụng Basic Auth

```bash
ngrok http 3001 --basic-auth="admin:secure_password_123"
```

### 3. IP Whitelisting (Paid)

```yaml
tunnels:
  qr-attendance:
    proto: http
    addr: 3001
    ip_restriction:
      allow_cidrs:
        - 1.2.3.4/32
```

### 4. Monitor Traffic

Luôn mở Web Interface (http://127.0.0.1:4040) để monitor requests.

### 5. Rotate Authtoken

Định kỳ regenerate authtoken trong Ngrok dashboard.

## 💰 Free vs Paid

### Free Tier

- ✅ 1 tunnel online cùng lúc
- ✅ HTTPS
- ✅ 40 requests/minute
- ❌ URL random (thay đổi mỗi lần restart)
- ❌ Không custom domain

### Paid ($8-10/month)

- ✅ Nhiều tunnels
- ✅ Custom domains
- ✅ Reserved domains
- ✅ Không giới hạn requests
- ✅ IP whitelisting

## 🔄 Alternatives

### 1. Cloudflare Tunnel (FREE)

**Pros:**
- Hoàn toàn miễn phí
- Không giới hạn
- URL cố định

**Cons:**
- Setup phức tạp hơn
- Cần domain name

### 2. LocalTunnel (FREE)

```bash
npx localtunnel --port 3001
```

**Pros:**
- Không cần account
- Dễ sử dụng

**Cons:**
- Kém stable
- Tốc độ chậm

### 3. Serveo (FREE)

```bash
ssh -R 80:localhost:3001 serveo.net
```

**Pros:**
- Không cần cài đặt
- Dùng SSH

**Cons:**
- Không reliable

## 📊 Monitoring

### Check tunnel status

```bash
curl http://127.0.0.1:4040/api/tunnels
```

### Logs

```bash
ngrok http 3001 --log=stdout --log-level=info
```

### Metrics

Ngrok Dashboard: https://dashboard.ngrok.com/

Xem:
- Total requests
- Bandwidth usage
- Uptime
- Errors

## 🎯 Tips & Tricks

### 1. Save URL to file

```bash
ngrok http 3001 --log=stdout | tee ngrok.log &
```

Parse URL:

```bash
grep -o 'https://[a-z0-9-]*\.ngrok-free\.app' ngrok.log
```

### 2. Auto-restart

Script `start-ngrok.sh`:

```bash
#!/bin/bash
while true; do
  ngrok http 3001
  echo "Ngrok died, restarting in 5 seconds..."
  sleep 5
done
```

```bash
chmod +x start-ngrok.sh
./start-ngrok.sh
```

### 3. QR Code for URL

```bash
npm install -g qrcode-terminal
ngrok http 3001 --log=stdout | grep -o 'https://[^[:space:]]*' | head -1 | xargs qrcode-terminal
```

### 4. Notification when URL changes

```bash
ngrok http 3001 --log=stdout | grep --line-buffered -o 'https://[^[:space:]]*' | while read url; do
  echo "New URL: $url"
  # Send to phone, Telegram, Discord, etc.
done
```

## 📱 Mobile Testing Tips

### 1. Bookmark URL

Ngrok free URL thay đổi → Save bookmark trên phone, update khi cần.

### 2. QR Code

Generate QR cho Ngrok URL:

```bash
# Install qrencode
sudo apt install qrencode

# Generate
ngrok http 3001 --log=stdout | grep -o 'https://[^[:space:]]*' | head -1 | xargs qrencode -t UTF8
```

### 3. Home Screen Shortcut

iOS/Android: "Add to Home Screen" để truy cập nhanh.

## 🎓 Summary

**Workflow chuẩn:**

```bash
# 1. Start web app
npm run web-app

# 2. Start ngrok (terminal mới)
ngrok http 3001

# 3. Copy URL từ Ngrok output
# Output: https://abc-123.ngrok-free.app

# 4. Mở trên phone
# Browser → Paste URL → Use app!
```

**That's it!** 🎉

---

**Pro Tips:**
- Luôn giữ 2 terminals: 1 cho app, 1 cho ngrok
- Monitor Web Interface (http://127.0.0.1:4040)
- Bookmark Ngrok URL trên phone
- Restart ngrok khi cần URL mới

Chúc bạn thành công! 🚀
