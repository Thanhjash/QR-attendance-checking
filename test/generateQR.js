/**
 * QR Code Generator
 *
 * Generates QR code for current mock server session
 */

import QRCode from 'qrcode';
import { writeFile } from 'fs/promises';

const MOCK_SERVER_URL = 'http://localhost:3000';

async function generateQRCode() {
  console.log('🔍 Fetching current QR URL from mock server...\n');

  try {
    // Get current QR info from server
    const response = await fetch(MOCK_SERVER_URL);
    const html = await response.text();

    const qrpassMatch = html.match(/qrpass=([^&"]+)/);
    const sessidMatch = html.match(/sessid=(\d+)/);

    if (!qrpassMatch || !sessidMatch) {
      throw new Error('Failed to extract QR parameters from server');
    }

    const qrpass = qrpassMatch[1];
    const sessid = sessidMatch[1];
    const attendanceUrl = `${MOCK_SERVER_URL}/mod/attendance/attendance.php?qrpass=${qrpass}&sessid=${sessid}`;

    console.log('📋 Current Session Info:');
    console.log(`   QR Pass: ${qrpass}`);
    console.log(`   Session ID: ${sessid}`);
    console.log(`   URL: ${attendanceUrl}\n`);

    // Generate QR code as PNG
    console.log('🎨 Generating QR code image...');

    const qrOptions = {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      quality: 0.92,
      margin: 1,
      width: 400,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    };

    const qrImagePath = 'test/qrcode.png';
    await QRCode.toFile(qrImagePath, attendanceUrl, qrOptions);
    console.log(`✅ QR code saved to: ${qrImagePath}\n`);

    // Generate QR code as text/ASCII (for terminal)
    console.log('📱 QR Code (ASCII - scan with phone):\n');
    const qrText = await QRCode.toString(attendanceUrl, { type: 'terminal', small: true });
    console.log(qrText);

    // Generate QR code as SVG
    const svgPath = 'test/qrcode.svg';
    await QRCode.toFile(svgPath, attendanceUrl, { type: 'svg' });
    console.log(`\n✅ SVG QR code saved to: ${svgPath}`);

    // Generate HTML page with QR code
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>QR Attendance Test</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 600px;
      margin: 50px auto;
      padding: 20px;
      text-align: center;
      background: #f4f4f4;
    }
    .container {
      background: white;
      padding: 40px;
      border-radius: 10px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    h1 {
      color: #333;
      margin-top: 0;
    }
    .qr-code {
      margin: 30px 0;
      padding: 20px;
      background: #f9f9f9;
      border-radius: 10px;
    }
    .info {
      background: #e8f4f8;
      padding: 20px;
      border-radius: 5px;
      text-align: left;
      margin: 20px 0;
    }
    .info p {
      margin: 10px 0;
      font-family: monospace;
    }
    .btn {
      background: #4CAF50;
      color: white;
      padding: 12px 24px;
      border: none;
      border-radius: 5px;
      text-decoration: none;
      display: inline-block;
      margin: 10px;
      cursor: pointer;
    }
    .btn:hover {
      background: #45a049;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>📱 QR Attendance Test</h1>
    <p>Scan this QR code with your phone to test the attendance system</p>

    <div class="qr-code">
      <img src="qrcode.png" alt="QR Code" style="max-width: 400px; width: 100%;">
    </div>

    <div class="info">
      <h3>📋 Session Information:</h3>
      <p><strong>QR Pass:</strong> ${qrpass}</p>
      <p><strong>Session ID:</strong> ${sessid}</p>
      <p><strong>URL:</strong> <br><small>${attendanceUrl}</small></p>
    </div>

    <h3>👥 Test Accounts:</h3>
    <div class="info">
      <p>user1@vgu.edu.vn / password1</p>
      <p>user2@vgu.edu.vn / password2</p>
      <p>user3@vgu.edu.vn / password3</p>
      <p>test@vgu.edu.vn / test123</p>
    </div>

    <div>
      <a href="${attendanceUrl}" class="btn">Open Attendance Page</a>
      <a href="http://localhost:3000" class="btn">Mock Server Home</a>
    </div>
  </div>
</body>
</html>
    `;

    const htmlPath = 'test/qrcode.html';
    await writeFile(htmlPath, htmlContent);
    console.log(`✅ HTML page saved to: ${htmlPath}\n`);

    console.log(`
╔══════════════════════════════════════════════════════════╗
║              ✅ QR Code Generated! 🎉                    ║
╚══════════════════════════════════════════════════════════╝

Files created:
  • test/qrcode.png  - PNG image (scan with phone)
  • test/qrcode.svg  - SVG vector image
  • test/qrcode.html - HTML page with QR code

To use:
  1. Open test/qrcode.html in browser
  2. Scan QR code with phone
  3. Or click "Open Attendance Page" to test manually

Attendance URL:
${attendanceUrl}
    `);

  } catch (error) {
    console.error(`
❌ Error: ${error.message}

Make sure mock server is running:
  npm run mock-server
    `);
    process.exit(1);
  }
}

generateQRCode();
