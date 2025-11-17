/**
 * Mock Moodle Server for Testing
 *
 * Simulates Moodle attendance system with:
 * - Login page
 * - Attendance recording
 * - Session management
 */

import express from 'express';
import QRCode from 'qrcode';

const app = express();
const PORT = 3000;

// Store sessions (in-memory for testing)
const sessions = new Map();
const attendanceRecords = new Map();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Generate QR pass (random string)
function generateQRPass() {
  return Math.random().toString(36).substring(2, 15).toUpperCase();
}

// Test accounts
const validAccounts = [
  { username: 'user1@vgu.edu.vn', password: 'password1' },
  { username: 'user2@vgu.edu.vn', password: 'password2' },
  { username: 'user3@vgu.edu.vn', password: 'password3' },
  { username: 'test@vgu.edu.vn', password: 'test123' }
];

// Session ID for testing
let currentSessionId = 1001;
let currentQRPass = generateQRPass();

/**
 * Home page - Shows QR code and test info
 */
app.get('/', (req, res) => {
  const attendanceUrl = `http://localhost:${PORT}/mod/attendance/attendance.php?qrpass=${currentQRPass}&sessid=${currentSessionId}`;

  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Mock Moodle - QR Attendance Testing</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 50px auto;
          padding: 20px;
          background: #f4f4f4;
        }
        .container {
          background: white;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 { color: #333; }
        .qr-section {
          text-align: center;
          margin: 30px 0;
          padding: 20px;
          background: #f9f9f9;
          border-radius: 5px;
        }
        .url-box {
          background: #e8f4f8;
          padding: 15px;
          border-radius: 5px;
          margin: 20px 0;
          word-break: break-all;
          font-family: monospace;
        }
        .accounts-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        .accounts-table th,
        .accounts-table td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #ddd;
        }
        .accounts-table th {
          background: #4CAF50;
          color: white;
        }
        .btn {
          background: #4CAF50;
          color: white;
          padding: 10px 20px;
          border: none;
          border-radius: 5px;
          cursor: pointer;
          text-decoration: none;
          display: inline-block;
          margin: 5px;
        }
        .btn:hover {
          background: #45a049;
        }
        .stats {
          background: #fff3cd;
          padding: 15px;
          border-radius: 5px;
          margin: 20px 0;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🎓 Mock Moodle - QR Attendance System</h1>
        <p>Mock server để test QR attendance automation</p>

        <div class="qr-section">
          <h2>📱 QR Code hiện tại</h2>
          <div id="qrcode"></div>
          <p style="margin-top: 15px;">
            <strong>Session ID:</strong> ${currentSessionId}<br>
            <strong>QR Pass:</strong> ${currentQRPass}
          </p>
        </div>

        <div class="url-box">
          <strong>Attendance URL:</strong><br>
          ${attendanceUrl}
        </div>

        <h2>👥 Test Accounts</h2>
        <table class="accounts-table">
          <tr>
            <th>Username</th>
            <th>Password</th>
          </tr>
          ${validAccounts.map(acc => `
            <tr>
              <td>${acc.username}</td>
              <td>${acc.password}</td>
            </tr>
          `).join('')}
        </table>

        <div class="stats">
          <h3>📊 Thống kê</h3>
          <p>
            <strong>Số tài khoản đã điểm danh:</strong> ${attendanceRecords.get(currentSessionId)?.size || 0}/${validAccounts.length}
          </p>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <button class="btn" onclick="location.reload()">🔄 Refresh QR Code</button>
          <a href="/attendance-records" class="btn">📋 Xem danh sách điểm danh</a>
          <a href="/new-session" class="btn">✨ Tạo session mới</a>
        </div>
      </div>

      <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"></script>
      <script>
        QRCode.toCanvas(document.getElementById('qrcode'), '${attendanceUrl}', {
          width: 300,
          margin: 2
        });
      </script>
    </body>
    </html>
  `);
});

/**
 * New session - Generate new QR code
 */
app.get('/new-session', (req, res) => {
  currentSessionId++;
  currentQRPass = generateQRPass();
  attendanceRecords.set(currentSessionId, new Set());
  res.redirect('/');
});

/**
 * Attendance records
 */
app.get('/attendance-records', (req, res) => {
  const records = attendanceRecords.get(currentSessionId) || new Set();

  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Danh sách điểm danh</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 50px auto;
          padding: 20px;
          background: #f4f4f4;
        }
        .container {
          background: white;
          padding: 30px;
          border-radius: 10px;
        }
        .record {
          padding: 10px;
          margin: 5px 0;
          background: #e8f5e9;
          border-left: 4px solid #4caf50;
        }
        .btn {
          background: #2196F3;
          color: white;
          padding: 10px 20px;
          border: none;
          border-radius: 5px;
          cursor: pointer;
          text-decoration: none;
          display: inline-block;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>📋 Danh sách điểm danh - Session ${currentSessionId}</h1>
        <p><strong>Tổng số:</strong> ${records.size} người</p>

        ${records.size > 0 ? `
          ${Array.from(records).map(username => `
            <div class="record">✅ ${username}</div>
          `).join('')}
        ` : '<p>Chưa có ai điểm danh.</p>'}

        <div style="margin-top: 30px;">
          <a href="/" class="btn">← Quay lại</a>
        </div>
      </div>
    </body>
    </html>
  `);
});

/**
 * Attendance page - Handles QR code redirect
 */
app.get('/mod/attendance/attendance.php', (req, res) => {
  const { qrpass, sessid } = req.query;

  // Validate QR parameters
  if (qrpass !== currentQRPass) {
    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Lỗi - QR Code không hợp lệ</title>
        <style>
          body { font-family: Arial; max-width: 600px; margin: 100px auto; text-align: center; }
          .error { color: #d32f2f; padding: 20px; background: #ffebee; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="error">
          <h1>❌ QR Code đã hết hạn hoặc không hợp lệ</h1>
          <p>QR pass: ${qrpass} (Expected: ${currentQRPass})</p>
          <a href="/">Quay lại trang chủ</a>
        </div>
      </body>
      </html>
    `);
  }

  if (parseInt(sessid) !== currentSessionId) {
    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Lỗi - Session không đúng</title>
        <style>
          body { font-family: Arial; max-width: 600px; margin: 100px auto; text-align: center; }
          .error { color: #d32f2f; padding: 20px; background: #ffebee; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="error">
          <h1>❌ Session không hợp lệ</h1>
          <p>Session ID: ${sessid} (Expected: ${currentSessionId})</p>
          <a href="/">Quay lại trang chủ</a>
        </div>
      </body>
      </html>
    `);
  }

  // Check if already logged in
  const sessionId = req.query.session || req.headers.cookie?.match(/MOCKSESSION=([^;]+)/)?.[1];

  if (!sessionId || !sessions.has(sessionId)) {
    // Not logged in - show login form
    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Moodle Login</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: #f4f4f4;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
          }
          .login-container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            max-width: 400px;
            width: 100%;
          }
          h1 {
            color: #f98012;
            margin-top: 0;
            font-size: 24px;
          }
          .logo {
            text-align: center;
            margin-bottom: 20px;
          }
          input[type="text"],
          input[name="username"],
          input[name="password"],
          input[type="password"] {
            width: 100%;
            padding: 12px;
            margin: 10px 0;
            border: 1px solid #ddd;
            border-radius: 5px;
            box-sizing: border-box;
          }
          button, input[type="submit"], #loginbtn {
            background: #f98012;
            color: white;
            padding: 12px 30px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            width: 100%;
            font-size: 16px;
            margin-top: 10px;
          }
          button:hover, input[type="submit"]:hover {
            background: #d96d0f;
          }
          .form-group {
            margin: 15px 0;
          }
          label {
            display: block;
            margin-bottom: 5px;
            color: #333;
            font-weight: 500;
          }
          .error {
            color: #d32f2f;
            background: #ffebee;
            padding: 10px;
            border-radius: 5px;
            margin-bottom: 15px;
            display: none;
          }
          .error.show {
            display: block;
          }
        </style>
      </head>
      <body>
        <div class="login-container">
          <div class="logo">
            <h1>🎓 Moodle VGU</h1>
            <p style="color: #666; margin-top: -10px;">Mock Login Page</p>
          </div>

          <div class="error loginerrors" id="error"></div>

          <form id="loginform" method="POST" action="/login">
            <input type="hidden" name="qrpass" value="${qrpass}">
            <input type="hidden" name="sessid" value="${sessid}">

            <div class="form-group">
              <label for="username">Username</label>
              <input type="text" id="username" name="username" required autofocus>
            </div>

            <div class="form-group">
              <label for="password">Password</label>
              <input type="password" id="password" name="password" required>
            </div>

            <button type="submit" id="loginbtn">Log in</button>
          </form>

          <div style="margin-top: 20px; padding: 15px; background: #e3f2fd; border-radius: 5px; font-size: 14px;">
            <strong>💡 Test accounts:</strong><br>
            user1@vgu.edu.vn / password1<br>
            user2@vgu.edu.vn / password2<br>
            test@vgu.edu.vn / test123
          </div>
        </div>
      </body>
      </html>
    `);
  }

  // Already logged in - record attendance
  const username = sessions.get(sessionId);

  if (!attendanceRecords.has(currentSessionId)) {
    attendanceRecords.set(currentSessionId, new Set());
  }

  attendanceRecords.get(currentSessionId).add(username);

  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Attendance Recorded</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: 100px auto;
          text-align: center;
          padding: 20px;
        }
        .success, .alert-success, .successmessage {
          background: #d4edda;
          color: #155724;
          padding: 30px;
          border-radius: 10px;
          border: 2px solid #c3e6cb;
        }
        h1 {
          margin-top: 0;
        }
      </style>
    </head>
    <body>
      <div class="success alert-success successmessage">
        <h1>✅ Attendance Successfully Recorded!</h1>
        <p><strong>User:</strong> ${username}</p>
        <p><strong>Session:</strong> ${currentSessionId}</p>
        <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
        <p style="margin-top: 30px;">Your attendance has been recorded.</p>
      </div>
    </body>
    </html>
  `);
});

/**
 * Login handler
 */
app.post('/login', (req, res) => {
  const { username, password, qrpass, sessid } = req.body;

  // Validate credentials
  const account = validAccounts.find(
    acc => acc.username === username && acc.password === password
  );

  if (!account) {
    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Login Failed</title>
        <style>
          body { font-family: Arial; max-width: 600px; margin: 100px auto; text-align: center; }
          .error, .alert-danger, .loginerrors {
            color: #d32f2f;
            padding: 20px;
            background: #ffebee;
            border-radius: 5px;
            border: 2px solid #f5c6cb;
          }
        </style>
      </head>
      <body>
        <div class="error alert-danger loginerrors">
          <h1>❌ Login Failed</h1>
          <p>Invalid username or password</p>
          <p><a href="/mod/attendance/attendance.php?qrpass=${qrpass}&sessid=${sessid}">← Try again</a></p>
        </div>
      </body>
      </html>
    `);
  }

  // Create session
  const sessionId = Math.random().toString(36).substring(2);
  sessions.set(sessionId, username);

  // Redirect to attendance page with session
  res.redirect(`/mod/attendance/attendance.php?qrpass=${qrpass}&sessid=${sessid}&session=${sessionId}`);
});

/**
 * Start server
 */
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║         🎓 Mock Moodle Server Running                    ║
╚══════════════════════════════════════════════════════════╝

📡 Server: http://localhost:${PORT}
📱 QR Attendance URL:
   http://localhost:${PORT}/mod/attendance/attendance.php?qrpass=${currentQRPass}&sessid=${currentSessionId}

✅ Session ID: ${currentSessionId}
🔑 QR Pass: ${currentQRPass}

👥 Test Accounts:
${validAccounts.map(acc => `   - ${acc.username} / ${acc.password}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 Mở browser và truy cập: http://localhost:${PORT}
   để xem QR code và test
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Press Ctrl+C to stop
  `);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down mock server...');
  process.exit(0);
});
