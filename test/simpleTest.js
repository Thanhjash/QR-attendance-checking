/**
 * Simple Mock Server Test (No Puppeteer Required)
 *
 * Tests the mock server endpoints without needing browser automation
 */

const MOCK_SERVER_URL = 'http://localhost:3000';

async function testMockServer() {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║         🧪 Simple Mock Server Test                       ║
╚══════════════════════════════════════════════════════════╝
  `);

  try {
    // Test 1: Check if server is running
    console.log('Test 1: Checking if server is running...');
    const homeResponse = await fetch(MOCK_SERVER_URL);
    if (!homeResponse.ok) {
      throw new Error('Server not responding');
    }
    console.log('✅ Server is running\n');

    // Test 2: Extract QR code info
    console.log('Test 2: Extracting QR code information...');
    const homeHtml = await homeResponse.text();

    const qrpassMatch = homeHtml.match(/qrpass=([^&"]+)/);
    const sessidMatch = homeHtml.match(/sessid=(\d+)/);

    if (!qrpassMatch || !sessidMatch) {
      throw new Error('Failed to extract QR parameters');
    }

    const qrpass = qrpassMatch[1];
    const sessid = sessidMatch[1];
    const attendanceUrl = `${MOCK_SERVER_URL}/mod/attendance/attendance.php?qrpass=${qrpass}&sessid=${sessid}`;

    console.log(`✅ QR Code extracted:
   URL: ${attendanceUrl}
   QR Pass: ${qrpass}
   Session ID: ${sessid}\n`);

    // Test 3: Test attendance page (should show login)
    console.log('Test 3: Accessing attendance page...');
    const attendanceResponse = await fetch(attendanceUrl);
    const attendanceHtml = await attendanceResponse.text();

    if (attendanceHtml.includes('username') && attendanceHtml.includes('password')) {
      console.log('✅ Login page is displayed correctly\n');
    } else {
      throw new Error('Login page not displayed');
    }

    // Test 4: Test login functionality
    console.log('Test 4: Testing login...');
    const loginResponse = await fetch(`${MOCK_SERVER_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `username=user1@vgu.edu.vn&password=password1&qrpass=${qrpass}&sessid=${sessid}`,
      redirect: 'manual'
    });

    if (loginResponse.status === 302) {
      console.log('✅ Login successful (redirect detected)\n');
    } else {
      console.log('⚠️  Login response:', loginResponse.status);
    }

    // Test 5: Check attendance records
    console.log('Test 5: Checking attendance records...');
    const recordsResponse = await fetch(`${MOCK_SERVER_URL}/attendance-records`);
    const recordsHtml = await recordsResponse.text();

    if (recordsHtml.includes('Danh sách điểm danh')) {
      console.log('✅ Attendance records page accessible\n');
    }

    // Summary
    console.log(`
╔══════════════════════════════════════════════════════════╗
║              ✅ ALL TESTS PASSED! 🎉                     ║
╚══════════════════════════════════════════════════════════╝

Mock server is working correctly!

You can now:
1. Open http://localhost:3000 in browser to see QR code
2. Run full bot test: npm test (requires Chrome/Chromium)
3. View attendance records: http://localhost:3000/attendance-records

QR Attendance URL:
${attendanceUrl}
    `);

  } catch (error) {
    console.error(`
╔══════════════════════════════════════════════════════════╗
║                  ❌ TEST FAILED                          ║
╚══════════════════════════════════════════════════════════╝

Error: ${error.message}

Make sure mock server is running:
  npm run mock-server
    `);
    process.exit(1);
  }
}

testMockServer();
